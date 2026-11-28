// SPDX-License-Identifier: MIT
pragma solidity ^0.8.29;

import {IERC20, IV2Pair} from "./Interfaces.sol";
import {RiskManager} from "./RiskManager.sol";

/// @notice Single-user custody of test USDC and Meme positions in one fixed test pair.
contract TradeGuardVault {
    error NotOwner();
    error NotCallback();
    error AlreadyBound();
    error InsufficientFreeBalance();
    error InvalidPosition();
    error InvalidAmount();
    error Slippage();
    error TriggerNotMet();
    error TooManyPositions();
    error Reentrant();

    uint256 public constant TRADE_USDC = 20e6;
    uint256 public constant BPS = 10_000;
    uint256 public constant STOP_BPS = 9_000;
    uint256 public constant TAKE_BPS = 15_000;
    uint256 public constant CALLBACK_SLIPPAGE_BPS = 300;
    uint256 public constant MAX_ACTIVE = 16;

    struct Position {
        uint256 remaining;
        uint256 costRemaining;
        int256 realizedPnl;
        bool active;
    }

    address public immutable owner;
    IERC20 public immutable usdc;
    IERC20 public immutable meme;
    IV2Pair public immutable pair;
    RiskManager public immutable risk;
    address public callback;
    uint256 public freeUsdc;
    uint256 public nextPositionId = 1;
    uint256 public activeCount;
    bool private entered;
    mapping(uint256 => Position) public positions;

    event Deposited(uint256 amount);
    event Withdrawn(uint256 amount);
    event PositionOpened(uint256 indexed positionId, uint256 costUsdc, uint256 memeAmount);
    event PositionReduced(uint256 indexed positionId, uint256 memeSold, uint256 usdcReceived, int256 realizedDelta);
    event PositionClosed(uint256 indexed positionId, int256 totalPnl);
    event InKindExit(uint256 indexed positionId, uint256 memeWithdrawn, uint256 costWrittenOff);
    event CallbackBound(address indexed callback);

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    modifier nonReentrant() {
        if (entered) revert Reentrant();
        entered = true;
        _;
        entered = false;
    }

    constructor(address owner_, IERC20 usdc_, IERC20 meme_, IV2Pair pair_, RiskManager risk_) {
        require(owner_ != address(0) && address(usdc_) != address(0) && address(meme_) != address(0), "zero-address");
        require(pair_.token0() == address(usdc_) && pair_.token1() == address(meme_), "pair-mismatch");
        owner = owner_;
        usdc = usdc_;
        meme = meme_;
        pair = pair_;
        risk = risk_;
    }

    function bindCallback(address callback_) external onlyOwner {
        if (callback != address(0)) revert AlreadyBound();
        require(callback_ != address(0), "callback-zero");
        callback = callback_;
        emit CallbackBound(callback_);
    }

    function deposit(uint256 amount) external onlyOwner nonReentrant {
        if (amount == 0) revert InvalidAmount();
        require(usdc.transferFrom(owner, address(this), amount), "deposit-failed");
        freeUsdc += amount;
        emit Deposited(amount);
    }

    function withdraw(uint256 amount) external onlyOwner nonReentrant {
        if (amount == 0 || amount > freeUsdc) revert InsufficientFreeBalance();
        freeUsdc -= amount;
        require(usdc.transfer(owner, amount), "withdraw-failed");
        emit Withdrawn(amount);
    }

    function spotPriceE6() public view returns (uint256) {
        (uint112 r0, uint112 r1,) = pair.getReserves();
        if (r1 == 0) return 0;
        return uint256(r0) * 1e18 / r1; // USDC(6) per Meme(18), scaled 1e6
    }

    function quoteBuy(uint256 amountIn) public view returns (uint256) {
        (uint112 r0, uint112 r1,) = pair.getReserves();
        return _getAmountOut(amountIn, r0, r1);
    }

    function quoteSell(uint256 memeIn) public view returns (uint256) {
        (uint112 r0, uint112 r1,) = pair.getReserves();
        return _getAmountOut(memeIn, r1, r0);
    }

    function _getAmountOut(uint256 input, uint256 reserveIn, uint256 reserveOut) private pure returns (uint256) {
        if (input == 0 || reserveIn == 0 || reserveOut == 0) return 0;
        uint256 feeInput = input * 997;
        return feeInput * reserveOut / (reserveIn * 1000 + feeInput);
    }

    function openPosition(uint256 minMemeOut) external onlyOwner nonReentrant returns (uint256 id) {
        if (activeCount >= MAX_ACTIVE) revert TooManyPositions();
        if (freeUsdc < TRADE_USDC) revert InsufficientFreeBalance();
        uint256 out = quoteBuy(TRADE_USDC);
        if (out == 0 || minMemeOut == 0 || out < minMemeOut) revert Slippage();
        risk.authorizeOpen();
        freeUsdc -= TRADE_USDC;
        uint256 beforeBalance = meme.balanceOf(address(this));
        require(usdc.transfer(address(pair), TRADE_USDC), "buy-transfer-failed");
        pair.swap(0, out, address(this), "");
        uint256 received = meme.balanceOf(address(this)) - beforeBalance;
        if (received < minMemeOut) revert Slippage();
        id = nextPositionId++;
        positions[id] = Position(received, TRADE_USDC, 0, true);
        activeCount++;
        emit PositionOpened(id, TRADE_USDC, received);
    }

    function thresholdReached(uint256 id) public view returns (bool stop, bool take) {
        Position storage p = positions[id];
        if (!p.active || p.remaining == 0) return (false, false);
        uint256 value = p.remaining * spotPriceE6() / 1e18;
        stop = value * BPS <= p.costRemaining * STOP_BPS;
        take = value * BPS >= p.costRemaining * TAKE_BPS;
    }

    function closePosition(uint256 id, uint256 minUsdcOut) external onlyOwner nonReentrant {
        _sell(id, positions[id].remaining, minUsdcOut);
    }

    function reducePosition(uint256 id, uint256 memeAmount, uint256 minUsdcOut) external onlyOwner nonReentrant {
        if (!positions[id].active || memeAmount == 0 || memeAmount >= positions[id].remaining) revert InvalidAmount();
        _sell(id, memeAmount, minUsdcOut);
    }

    /// @notice Only the separately authenticated Callback may invoke automatic exits.
    function exitFromCallback(uint256 id) external nonReentrant {
        if (msg.sender != callback) revert NotCallback();
        (bool stop, bool take) = thresholdReached(id);
        if (!stop && !take) revert TriggerNotMet();
        Position storage p = positions[id];
        uint256 spotValue = p.remaining * spotPriceE6() / 1e18;
        uint256 minOut = spotValue * (BPS - CALLBACK_SLIPPAGE_BPS) / BPS;
        _sell(id, p.remaining, minOut);
    }

    function _sell(uint256 id, uint256 amount, uint256 minUsdcOut) private {
        Position storage p = positions[id];
        if (!p.active || amount == 0 || amount > p.remaining) revert InvalidPosition();
        uint256 out = quoteSell(amount);
        if (out == 0 || out < minUsdcOut) revert Slippage();
        uint256 cost = amount == p.remaining ? p.costRemaining : p.costRemaining * amount / p.remaining;
        uint256 beforeBalance = usdc.balanceOf(address(this));
        require(meme.transfer(address(pair), amount), "sell-transfer-failed");
        pair.swap(out, 0, address(this), "");
        uint256 received = usdc.balanceOf(address(this)) - beforeBalance;
        if (received < minUsdcOut) revert Slippage();
        p.remaining -= amount;
        p.costRemaining -= cost;
        int256 delta = int256(received) - int256(cost);
        p.realizedPnl += delta;
        freeUsdc += received;
        bool finalClose = p.remaining == 0;
        if (finalClose) {
            p.active = false;
            activeCount--;
        }
        risk.recordExit(delta, finalClose, p.realizedPnl);
        emit PositionReduced(id, amount, received, delta);
        if (finalClose) emit PositionClosed(id, p.realizedPnl);
    }

    /// @notice Emergency in-kind exit if pool execution is unavailable; writes off the remaining cost conservatively.
    function withdrawPositionInKind(uint256 id) external onlyOwner nonReentrant {
        Position storage p = positions[id];
        if (!p.active) revert InvalidPosition();
        uint256 amount = p.remaining;
        uint256 cost = p.costRemaining;
        p.remaining = 0;
        p.costRemaining = 0;
        p.active = false;
        activeCount--;
        p.realizedPnl -= int256(cost);
        risk.recordExit(-int256(cost), true, p.realizedPnl);
        require(meme.transfer(owner, amount), "in-kind-failed");
        emit InKindExit(id, amount, cost);
        emit PositionClosed(id, p.realizedPnl);
    }
}
