// SPDX-License-Identifier: MIT
pragma solidity ^0.8.29;

/// @notice One user's opening discipline. Exits never call authorizeOpen.
contract RiskManager {
    error NotOwner();
    error NotVault();
    error AlreadyBound();
    error DailyOpenLimit();
    error DailyLossLimit();
    error LossStreakLock();
    error InvalidCooldown();

    uint256 public constant MAX_OPENS_PER_DAY = 3;
    uint256 public constant MAX_DAILY_LOSS = 5e6; // test USDC, 6 decimals
    uint256 public constant PLANNED_STOP_LOSS = 2e6; // 10% of 20 USDC
    uint256 public constant MAX_CONSECUTIVE_LOSSES = 2;
    address public immutable owner;
    /// @notice Cooldown after two consecutive losing final closes. Configurable at deploy.
    uint256 public immutable cooldown;
    address public vault;
    uint256 public day;
    uint256 public opensToday;
    uint256 public lossToday;
    uint256 public consecutiveLosses;
    /// @notice New opens are rejected while block.timestamp < lockUntil.
    uint256 public lockUntil;

    event VaultBound(address indexed vault);
    event OpenAuthorized(uint256 indexed day, uint256 count);
    event ExitRecorded(int256 realizedDelta, bool finalClose, int256 positionPnl, uint256 dailyLoss, uint256 streak);
    event Locked(uint256 streak);
    event CooldownStarted(uint256 unlockAt);

    constructor(address owner_, uint256 cooldown_) {
        require(owner_ != address(0), "owner-zero");
        if (cooldown_ == 0 || cooldown_ > 30 days) revert InvalidCooldown();
        owner = owner_;
        cooldown = cooldown_;
    }

    function bindVault(address vault_) external {
        if (msg.sender != owner) revert NotOwner();
        if (vault != address(0)) revert AlreadyBound();
        require(vault_ != address(0), "vault-zero");
        vault = vault_;
        emit VaultBound(vault_);
    }

    function _rollDay() private {
        uint256 currentDay = block.timestamp / 1 days;
        if (currentDay != day) {
            day = currentDay;
            opensToday = 0;
            lossToday = 0;
        }
    }

    function authorizeOpen() external {
        if (msg.sender != vault) revert NotVault();
        _rollDay();
        if (block.timestamp < lockUntil) revert LossStreakLock();
        // The cooldown has been served: clear the expired lock and the streak
        // so a single loss after re-entry does not immediately re-lock.
        if (lockUntil != 0) {
            lockUntil = 0;
            consecutiveLosses = 0;
        }
        if (opensToday >= MAX_OPENS_PER_DAY) revert DailyOpenLimit();
        // Reserve the planned 2 USDC stop budget before a new 20 USDC entry.
        if (lossToday + PLANNED_STOP_LOSS > MAX_DAILY_LOSS) revert DailyLossLimit();
        opensToday++;
        emit OpenAuthorized(day, opensToday);
    }

    function locked() public view returns (bool) {
        return block.timestamp < lockUntil;
    }

    function recordExit(int256 realizedDelta, bool finalClose, int256 positionPnl) external {
        if (msg.sender != vault) revert NotVault();
        _rollDay();
        if (realizedDelta < 0) lossToday += uint256(-realizedDelta);
        if (finalClose) {
            if (positionPnl < 0) consecutiveLosses++;
            else consecutiveLosses = 0;
            if (consecutiveLosses >= MAX_CONSECUTIVE_LOSSES && block.timestamp >= lockUntil) {
                lockUntil = block.timestamp + cooldown;
                emit Locked(consecutiveLosses);
                emit CooldownStarted(lockUntil);
            }
        }
        emit ExitRecorded(realizedDelta, finalClose, positionPnl, lossToday, consecutiveLosses);
    }
}
