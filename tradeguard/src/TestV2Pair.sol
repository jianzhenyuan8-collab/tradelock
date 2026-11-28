// SPDX-License-Identifier: MIT
pragma solidity ^0.8.29;

import {IERC20} from "./Interfaces.sol";

/// @notice Self-owned demo pool with Uniswap V2-compatible Sync/Swap surface.
/// @dev Admin can rebalance reserves by depositing/withdrawing real test tokens. This is NOT a real DEX.
contract TestV2Pair {
    address public immutable token0; // test USDC, 6 decimals
    address public immutable token1; // test Meme, 18 decimals
    address public immutable admin;
    uint112 private reserve0;
    uint112 private reserve1;
    uint32 private blockTimestampLast;
    bool private entered;

    event Sync(uint112 reserve0, uint112 reserve1);
    event Swap(
        address indexed sender,
        uint256 amount0In,
        uint256 amount1In,
        uint256 amount0Out,
        uint256 amount1Out,
        address indexed to
    );

    modifier lock() {
        require(!entered, "reentrant");
        entered = true;
        _;
        entered = false;
    }

    constructor(address usdc_, address meme_, address admin_) {
        require(usdc_ != address(0) && meme_ != address(0) && usdc_ != meme_ && admin_ != address(0), "bad-config");
        token0 = usdc_;
        token1 = meme_;
        admin = admin_;
    }

    function getReserves() external view returns (uint112, uint112, uint32) {
        return (reserve0, reserve1, blockTimestampLast);
    }

    /// @notice Test controller sets a new funded reserve ratio and emits a real Sync log.
    function rebalance(uint112 target0, uint112 target1) external lock {
        require(msg.sender == admin && target0 > 0 && target1 > 0, "not-admin-or-empty");
        _target(token0, target0);
        _target(token1, target1);
        _update();
    }

    function _target(address token, uint112 target) private {
        uint256 current = IERC20(token).balanceOf(address(this));
        if (target > current) {
            require(IERC20(token).transferFrom(admin, address(this), target - current), "fund-failed");
        }
        if (target < current) require(IERC20(token).transfer(admin, current - target), "withdraw-failed");
    }

    function swap(uint256 amount0Out, uint256 amount1Out, address to, bytes calldata data) external lock {
        require(data.length == 0 && to != token0 && to != token1 && to != address(0), "unsupported");
        require(amount0Out > 0 || amount1Out > 0, "zero-output");
        require(amount0Out < reserve0 && amount1Out < reserve1, "liquidity");
        if (amount0Out > 0) require(IERC20(token0).transfer(to, amount0Out), "out0-failed");
        if (amount1Out > 0) require(IERC20(token1).transfer(to, amount1Out), "out1-failed");
        uint256 balance0 = IERC20(token0).balanceOf(address(this));
        uint256 balance1 = IERC20(token1).balanceOf(address(this));
        uint256 in0 = balance0 > uint256(reserve0) - amount0Out ? balance0 - (uint256(reserve0) - amount0Out) : 0;
        uint256 in1 = balance1 > uint256(reserve1) - amount1Out ? balance1 - (uint256(reserve1) - amount1Out) : 0;
        require(in0 > 0 || in1 > 0, "zero-input");
        require(
            (balance0 * 1000 - in0 * 3) * (balance1 * 1000 - in1 * 3) >= uint256(reserve0) * reserve1 * 1_000_000,
            "invariant"
        );
        emit Swap(msg.sender, in0, in1, amount0Out, amount1Out, to);
        _update();
    }

    function _update() private {
        uint256 b0 = IERC20(token0).balanceOf(address(this));
        uint256 b1 = IERC20(token1).balanceOf(address(this));
        require(b0 <= type(uint112).max && b1 <= type(uint112).max, "overflow");
        reserve0 = uint112(b0);
        reserve1 = uint112(b1);
        blockTimestampLast = uint32(block.timestamp);
        emit Sync(reserve0, reserve1);
    }
}
