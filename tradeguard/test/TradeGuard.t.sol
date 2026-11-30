// SPDX-License-Identifier: MIT
pragma solidity ^0.8.29;

import {Test, Vm} from "forge-std/Test.sol";
import {IReactive} from "@reactive/src/interfaces/IReactive.sol";
import {ISystemContract} from "@reactive/src/interfaces/ISystemContract.sol";
import {IPayable} from "@reactive/src/interfaces/IPayable.sol";
import {IERC20, IV2Pair} from "../src/Interfaces.sol";
import {TestToken} from "../src/TestTokens.sol";
import {TestV2Pair} from "../src/TestV2Pair.sol";
import {RiskManager} from "../src/RiskManager.sol";
import {TradeGuardVault} from "../src/TradeGuardVault.sol";
import {TradeGuardReactive} from "../src/TradeGuardReactive.sol";
import {TradeGuardCallback} from "../src/TradeGuardCallback.sol";

contract MockOmniSystem {
    struct Subscription {
        uint256 chainId;
        address source;
        uint256 topic0;
    }
    Subscription[] public subscriptions;
    ISystemContract.CallbackConfiguration_V_1_0[] private requests;

    function subscribe(uint256 c, address a, uint256 t0, uint256, uint256, uint256) external {
        subscriptions.push(Subscription(c, a, t0));
    }

    function requestCallbackV_1_0(ISystemContract.CallbackConfiguration_V_1_0 memory config) external {
        requests.push(config);
    }

    function requestCount() external view returns (uint256) {
        return requests.length;
    }

    function request(uint256 i) external view returns (ISystemContract.CallbackConfiguration_V_1_0 memory) {
        return requests[i];
    }

    function debt(address) external pure returns (uint256) {
        return 0;
    }
    receive() external payable {}
}

contract MockOmniProxy {
    function debt(address) external pure returns (uint256) {
        return 0;
    }
    receive() external payable {}

    function deliver(address recipient, address reactive, bytes memory payload)
        external
        returns (bool ok, bytes memory result)
    {
        assembly { mstore(add(payload, 36), reactive) }
        (ok, result) = recipient.call(payload);
    }
}

contract TradeGuardTest is Test {
    address constant SYSTEM_ADDR = 0x8888888888888888888888888888888888888888;
    address constant USER = address(0xA11CE);
    address constant ATTACKER = address(0xBEEF);
    TestToken usdc;
    TestToken meme;
    TestV2Pair pair;
    RiskManager risk;
    TradeGuardVault vault;
    TradeGuardReactive reactive;
    TradeGuardCallback callback;
    MockOmniSystem system;
    MockOmniProxy proxy;
    uint256 private nonce;

    function setUp() public {
        vm.warp(1_800_000_000);
        MockOmniSystem impl = new MockOmniSystem();
        vm.etch(SYSTEM_ADDR, address(impl).code);
        system = MockOmniSystem(payable(SYSTEM_ADDR));
        proxy = new MockOmniProxy();
        usdc = new TestToken("TEST USDC - NO VALUE", "tUSDC", 6, address(this));
        meme = new TestToken("TEST MEME - NO VALUE", "tMEME", 18, address(this));
        usdc.mint(address(this), 20_000e6);
        meme.mint(address(this), 200_000e18);
        usdc.mint(USER, 100e6);
        pair = new TestV2Pair(address(usdc), address(meme), address(this));
        usdc.approve(address(pair), type(uint256).max);
        meme.approve(address(pair), type(uint256).max);
        pair.rebalance(10_000e6, 100_000e18);
        risk = new RiskManager(USER, 300);
        vault = new TradeGuardVault(USER, IERC20(address(usdc)), IERC20(address(meme)), IV2Pair(address(pair)), risk);
        vm.prank(USER);
        risk.bindVault(address(vault));
        reactive = new TradeGuardReactive(address(vault), address(pair));
        callback = new TradeGuardCallback(IPayable(payable(address(proxy))), address(reactive), vault);
        reactive.bindRecipient(address(callback));
        vm.startPrank(USER);
        vault.bindCallback(address(callback));
        usdc.approve(address(vault), 100e6);
        vault.deposit(100e6);
        vm.stopPrank();
    }

    function _log(address source, uint256 topic, uint256 topic1, bytes memory data, uint256 opCode)
        private
        returns (IReactive.LogRecord memory l)
    {
        l.chainId = 11155111;
        l.contractAddress = source;
        l.topic0 = topic;
        l.topic1 = topic1;
        l.data = data;
        l.opCode = opCode;
        l.txHash = ++nonce;
        l.logIndex = 0;
    }

    function _feed(IReactive.LogRecord memory l) private {
        vm.prank(SYSTEM_ADDR);
        reactive.react(l);
    }

    function _open() private returns (uint256 id) {
        uint256 quote = vault.quoteBuy(20e6);
        vm.prank(USER);
        id = vault.openPosition(quote);
        (uint256 remaining, uint256 cost,,) = vault.positions(id);
        _feed(_log(address(vault), reactive.OPEN_TOPIC(), id, abi.encode(cost, remaining), 2));
    }

    function _sync() private {
        (uint112 r0, uint112 r1,) = pair.getReserves();
        _feed(_log(address(pair), reactive.SYNC_TOPIC(), 0, abi.encode(r0, r1), 1));
    }

    function _closeWatch(uint256 id) private {
        (,, int256 pnl,) = vault.positions(id);
        _feed(_log(address(vault), reactive.CLOSE_TOPIC(), id, abi.encode(pnl), 2));
    }

    function _deliver(uint256 requestIndex) private returns (bool ok) {
        ISystemContract.CallbackConfiguration_V_1_0 memory request = system.request(requestIndex);
        (ok,) = proxy.deliver(request.recipient, address(reactive), request.payload);
    }

    function _feedRecorded(Vm.Log[] memory logs) private {
        uint256 txHash = ++nonce;
        for (uint256 i; i < logs.length; i++) {
            if (logs[i].emitter != address(vault) && logs[i].emitter != address(pair)) continue;
            IReactive.LogRecord memory l;
            l.chainId = 11155111;
            l.contractAddress = logs[i].emitter;
            l.topic0 = uint256(logs[i].topics[0]);
            if (logs[i].topics.length > 1) l.topic1 = uint256(logs[i].topics[1]);
            l.data = logs[i].data;
            l.opCode = logs[i].topics.length;
            l.logIndex = i;
            l.txHash = txHash;
            _feed(l);
        }
    }

    function testRealEmittedLogsDriveSubscriptions() public {
        vm.recordLogs();
        uint256 quote = vault.quoteBuy(20e6);
        vm.prank(USER);
        uint256 id = vault.openPosition(quote);
        _feedRecorded(vm.getRecordedLogs());
        assertGt(reactive.slotPlusOne(id), 0);
        vm.recordLogs();
        pair.rebalance(9_000e6, 100_000e18);
        _feedRecorded(vm.getRecordedLogs());
        assertEq(system.requestCount(), 1);
        vm.recordLogs();
        assertTrue(_deliver(0));
        _feedRecorded(vm.getRecordedLogs());
        assertEq(reactive.slotPlusOne(id), 0);
        assertFalse(_positionActive(id));
    }

    function testSubscriptionsAndAuthentication() public {
        (uint256 chainId, address source,) = system.subscriptions(0);
        assertEq(chainId, 11155111);
        assertEq(source, address(vault));
        (,, uint256 closeTopic) = system.subscriptions(1);
        assertEq(closeTopic, reactive.CLOSE_TOPIC());
        (, address pairSource,) = system.subscriptions(2);
        assertEq(pairSource, address(pair));
        IReactive.LogRecord memory badLog =
            _log(address(pair), reactive.SYNC_TOPIC(), 0, abi.encode(uint256(1), uint256(1)), 1);
        vm.expectRevert();
        reactive.react(badLog);
        bytes memory payload = abi.encodeWithSignature("executeExit(address,uint256)", address(reactive), 1);
        (bool direct,) = address(callback).call(payload);
        assertFalse(direct);
        (bool wrongReactive,) = proxy.deliver(address(callback), ATTACKER, payload);
        assertFalse(wrongReactive);
    }

    function testTwoLossesLockThirdOpen() public {
        uint256 first = _open();
        uint256 second = _open();
        pair.rebalance(9_000e6, 100_000e18);
        _sync();
        assertEq(system.requestCount(), 2);
        assertTrue(_deliver(0));
        assertEq(risk.consecutiveLosses(), 1);
        assertTrue(_deliver(1));
        assertEq(risk.consecutiveLosses(), 2);
        assertTrue(risk.locked());
        assertLe(risk.lossToday(), 5e6);
        assertFalse(_positionActive(first));
        assertFalse(_positionActive(second));
        vm.prank(USER);
        vm.expectRevert(RiskManager.LossStreakLock.selector);
        vault.openPosition(1);
    }

    function testLockedAllowsReductionCloseAndWithdrawal() public {
        _open();
        _open();
        uint256 third = _open();
        pair.rebalance(9_000e6, 100_000e18);
        _sync();
        assertTrue(_deliver(0));
        assertTrue(_deliver(1));
        assertTrue(risk.locked());
        (uint256 remaining,,,) = vault.positions(third);
        vm.prank(USER);
        vault.reducePosition(third, remaining / 2, 1);
        assertTrue(_positionActive(third));
        vm.prank(USER);
        vault.closePosition(third, 1);
        assertFalse(_positionActive(third));
        assertTrue(risk.locked());
        uint256 balance = vault.freeUsdc();
        vm.prank(USER);
        vault.withdraw(balance);
        assertEq(vault.freeUsdc(), 0);
    }

    function testTakeProfitCallbackIndependent() public {
        uint256 id = _open();
        pair.rebalance(16_000e6, 100_000e18);
        _sync();
        assertEq(system.requestCount(), 1);
        assertTrue(_deliver(0));
        (,, int256 pnl, bool active) = vault.positions(id);
        assertFalse(active);
        assertGt(pnl, 0);
        assertEq(risk.consecutiveLosses(), 0);
    }

    function testFullDemoSequenceAcrossTwoDays() public {
        uint256 takeProfitId = _open();
        pair.rebalance(16_000e6, 100_000e18);
        _sync();
        assertTrue(_deliver(0));
        (,, int256 profit, bool stillActive) = vault.positions(takeProfitId);
        assertGt(profit, 0);
        assertFalse(stillActive);
        _closeWatch(takeProfitId);

        pair.rebalance(7_000e6, 100_000e18);
        uint256 held = _open();
        pair.rebalance(10_000e6, 100_000e18);
        _sync();
        assertEq(system.requestCount(), 1);

        vm.warp(block.timestamp + 1 days);
        uint256 loss1 = _open();
        uint256 loss2 = _open();
        pair.rebalance(9_000e6, 100_000e18);
        _sync();
        assertEq(system.requestCount(), 3);
        assertTrue(_deliver(1));
        assertTrue(_deliver(2));
        assertFalse(_positionActive(loss1));
        assertFalse(_positionActive(loss2));
        assertTrue(_positionActive(held));
        assertTrue(risk.locked());
        assertLe(risk.lossToday(), 5e6);
        vm.prank(USER);
        vm.expectRevert(RiskManager.LossStreakLock.selector);
        vault.openPosition(1); // third opening attempt on day two
        vm.prank(USER);
        vault.closePosition(held, 1);
        assertFalse(_positionActive(held));
        assertTrue(risk.locked());
    }

    function testRepeatedCallbackSellsOnce() public {
        uint256 id = _open();
        pair.rebalance(9_000e6, 100_000e18);
        _sync();
        assertTrue(_deliver(0));
        uint256 balance = vault.freeUsdc();
        assertTrue(_deliver(0));
        assertEq(vault.freeUsdc(), balance);
        assertEq(risk.consecutiveLosses(), 1);
        assertFalse(_positionActive(id));
    }

    function testPriceReversalSkipsExit() public {
        uint256 id = _open();
        pair.rebalance(9_000e6, 100_000e18);
        _sync();
        pair.rebalance(10_000e6, 100_000e18);
        assertTrue(_deliver(0));
        assertTrue(_positionActive(id));
        assertEq(risk.consecutiveLosses(), 0);
    }

    function testCallbackSlippageFailureLeavesPositionOpen() public {
        uint256 id = _open();
        pair.rebalance(90e6, 1_000e18);
        _sync();
        assertEq(system.requestCount(), 1);
        vm.recordLogs();
        assertTrue(_deliver(0)); // callback catches vault failure and emits ExitFailed
        Vm.Log[] memory logs = vm.getRecordedLogs();
        bool sawFailure;
        for (uint256 i; i < logs.length; i++) {
            if (
                logs[i].emitter == address(callback)
                    && logs[i].topics[0] == keccak256("ExitFailed(uint256,uint256,uint256,bytes)")
            ) sawFailure = true;
        }
        assertTrue(sawFailure);
        assertTrue(_positionActive(id));
        assertEq(risk.consecutiveLosses(), 0);
    }

    function testOpeningAndManualExitSlippage() public {
        vm.prank(USER);
        vm.expectRevert(TradeGuardVault.Slippage.selector);
        vault.openPosition(type(uint256).max);
        assertEq(risk.opensToday(), 0);
        uint256 id = _open();
        vm.prank(USER);
        vm.expectRevert(TradeGuardVault.Slippage.selector);
        vault.closePosition(id, type(uint256).max);
        assertTrue(_positionActive(id));
    }

    function testInsufficientBalanceDailyLimitAndRouterBypass() public {
        vm.prank(ATTACKER);
        vm.expectRevert();
        usdc.transferFrom(address(vault), ATTACKER, 1);
        vm.prank(USER);
        vault.withdraw(90e6);
        vm.prank(USER);
        vm.expectRevert(TradeGuardVault.InsufficientFreeBalance.selector);
        vault.openPosition(1);
        vm.prank(USER);
        usdc.approve(address(vault), 90e6);
        vm.prank(USER);
        vault.deposit(90e6);
        _open();
        _open();
        _open();
        vm.prank(USER);
        vm.expectRevert(RiskManager.DailyOpenLimit.selector);
        vault.openPosition(1);
    }

    function testDailyLossCapAndInKindExit() public {
        uint256 id = _open();
        vm.prank(USER);
        vault.withdrawPositionInKind(id);
        assertEq(risk.lossToday(), 20e6);
        assertEq(risk.consecutiveLosses(), 1);
        vm.prank(USER);
        vm.expectRevert(RiskManager.DailyLossLimit.selector);
        vault.openPosition(1);
        vm.warp(block.timestamp + 1 days);
        vm.prank(USER);
        vault.openPosition(1);
    }

    function testMaxActivePositionsCapsTotalExposure() public {
        usdc.mint(USER, 400e6);
        vm.prank(USER);
        usdc.approve(address(vault), 400e6);
        vm.prank(USER);
        vault.deposit(400e6);
        for (uint256 i; i < 16; i++) {
            if (i != 0 && i % 3 == 0) vm.warp(block.timestamp + 1 days);
            _open();
        }
        assertEq(vault.activeCount(), 16);
        vm.prank(USER);
        vm.expectRevert(TradeGuardVault.TooManyPositions.selector);
        vault.openPosition(1);
    }

    function testReactiveRejectsForeignAndDuplicateSync() public {
        _open();
        pair.rebalance(9_000e6, 100_000e18);
        IReactive.LogRecord memory l =
            _log(ATTACKER, reactive.SYNC_TOPIC(), 0, abi.encode(uint256(9_000e6), uint256(100_000e18)), 1);
        _feed(l);
        assertEq(system.requestCount(), 0);
        l.contractAddress = address(pair);
        _feed(l);
        _feed(l);
        assertEq(system.requestCount(), 1);
    }

    function testCooldownExpiresAndAllowsOpen() public {
        _open();
        _open();
        pair.rebalance(9_000e6, 100_000e18);
        _sync();
        assertTrue(_deliver(0));
        assertTrue(_deliver(1));
        assertTrue(risk.locked());
        assertEq(risk.cooldown(), 300);

        uint256 unlockAt = risk.lockUntil();
        assertGt(unlockAt, block.timestamp);
        vm.warp(unlockAt);
        assertFalse(risk.locked());

        // At 300s the cooldown is over, but the daily loss budget (a separate
        // rule) still blocks an open in this UTC day. Do not confuse the two.
        vm.prank(USER);
        vm.expectRevert(RiskManager.DailyLossLimit.selector);
        vault.openPosition(1);

        // The next UTC day resets the daily budget; the cooldown is already
        // served, so the next open is allowed and the streak is cleared.
        vm.warp((block.timestamp / 1 days + 1) * 1 days);
        _open();
        assertEq(risk.consecutiveLosses(), 0);
        assertEq(risk.lockUntil(), 0);
    }

    function testOnlyOwnerCanOperateVault() public {
        uint256 id = _open();

        vm.startPrank(ATTACKER);
        vm.expectRevert(TradeGuardVault.NotOwner.selector);
        vault.deposit(1);
        vm.expectRevert(TradeGuardVault.NotOwner.selector);
        vault.withdraw(1);
        vm.expectRevert(TradeGuardVault.NotOwner.selector);
        vault.openPosition(1);
        vm.expectRevert(TradeGuardVault.NotOwner.selector);
        vault.closePosition(id, 1);
        vm.expectRevert(TradeGuardVault.NotOwner.selector);
        vault.reducePosition(id, 1, 1);
        vm.expectRevert(TradeGuardVault.NotOwner.selector);
        vault.withdrawPositionInKind(id);
        vm.expectRevert(TradeGuardVault.NotOwner.selector);
        vault.bindCallback(address(0xCA11));
        vm.stopPrank();

        vm.prank(USER);
        vm.expectRevert(TradeGuardVault.NotCallback.selector);
        vault.exitFromCallback(id);
    }

    function testOnlyVaultCanWriteRisk() public {
        vm.prank(USER);
        vm.expectRevert(RiskManager.NotVault.selector);
        risk.authorizeOpen();

        vm.prank(USER);
        vm.expectRevert(RiskManager.NotVault.selector);
        risk.recordExit(-1, false, -1);

        vm.prank(ATTACKER);
        vm.expectRevert(RiskManager.NotVault.selector);
        risk.authorizeOpen();

        vm.prank(USER);
        vm.expectRevert(RiskManager.AlreadyBound.selector);
        risk.bindVault(address(vault));
    }

    function testCallbackSlippageFailureThenRetry() public {
        uint256 id = _open();

        // Thin, wrong-ratio pool: the callback can request, but the Vault's
        // 3% minAmountOut check fails atomically. The position must stay open.
        pair.rebalance(90e6, 1_000e18);
        _sync();
        assertEq(system.requestCount(), 1);
        assertTrue(_deliver(0));
        assertTrue(_positionActive(id));
        assertEq(risk.consecutiveLosses(), 0);

        // Restore a deep pool at the same trigger price and let a new Sync retry.
        pair.rebalance(9_000e6, 100_000e18);
        _sync();
        assertEq(system.requestCount(), 2);
        assertTrue(_deliver(1));
        assertFalse(_positionActive(id));
        assertEq(risk.consecutiveLosses(), 1);
    }

    function testLockedAllowsInKindEmergencyExit() public {
        _open();
        _open();
        uint256 held = _open();
        pair.rebalance(9_000e6, 100_000e18);
        _sync();
        assertTrue(_deliver(0));
        assertTrue(_deliver(1));
        assertTrue(risk.locked());

        (uint256 remaining,,,) = vault.positions(held);
        uint256 ownerMemeBefore = meme.balanceOf(USER);
        vm.prank(USER);
        vault.withdrawPositionInKind(held);
        assertEq(meme.balanceOf(USER), ownerMemeBefore + remaining);
        assertFalse(_positionActive(held));
        assertTrue(risk.locked());
        assertEq(vault.activeCount(), 0);
    }

    function testTokenOrderAndDecimals() public view {
        assertEq(usdc.decimals(), 6);
        assertEq(meme.decimals(), 18);
        assertEq(pair.token0(), address(usdc));
        assertEq(pair.token1(), address(meme));
        assertEq(address(vault.usdc()), address(usdc));
        assertEq(address(vault.meme()), address(meme));
        assertEq(address(vault.pair()), address(pair));
    }

    function testSpotPriceAndQuoteAgainstReserves() public view {
        (uint112 r0, uint112 r1,) = pair.getReserves();
        uint256 expected = uint256(r0) * 1e18 / r1;
        assertEq(vault.spotPriceE6(), expected);

        uint256 quote = vault.quoteBuy(20e6);
        assertGt(quote, 0);
        // The V2 fee means the quote is below the no-fee constant-product result.
        uint256 noFee = uint256(20e6) * r1 / (uint256(r0) + 20e6);
        assertLt(quote, noFee);
        assertGt(vault.quoteSell(quote), 0);
    }

    function testPartialExitCostBasis() public {
        uint256 id = _open();
        (uint256 remainingBefore, uint256 costBefore,,) = vault.positions(id);
        assertEq(costBefore, 20e6);

        uint256 half = remainingBefore / 2;
        vm.prank(USER);
        vault.reducePosition(id, half, 1);
        (uint256 remainingAfter, uint256 costAfter, int256 pnl, bool active) = vault.positions(id);
        assertEq(remainingAfter, remainingBefore - half);
        assertEq(costAfter, costBefore - (costBefore * half / remainingBefore));
        assertTrue(active);
        assertLt(pnl, 0); // same spot, but the V2 fee makes the partial exit a loss

        vm.prank(USER);
        vault.closePosition(id, 1);
        (,, int256 finalPnl, bool finalActive) = vault.positions(id);
        assertFalse(finalActive);
        assertEq(risk.consecutiveLosses(), finalPnl < 0 ? 1 : 0);
    }

    function testDailyLimitResetsOnNextUtcDay() public {
        _open();
        _open();
        _open();
        vm.prank(USER);
        vm.expectRevert(RiskManager.DailyOpenLimit.selector);
        vault.openPosition(1);

        vm.warp(block.timestamp + 1 days);
        _open();
        assertEq(risk.opensToday(), 1);
    }

    function testDuplicateOpenLogIgnored() public {
        uint256 quote = vault.quoteBuy(20e6);
        vm.prank(USER);
        uint256 id = vault.openPosition(quote);
        IReactive.LogRecord memory l = _log(
            address(vault), reactive.OPEN_TOPIC(), id, abi.encode(uint256(20e6), quote), 2
        );
        _feed(l);
        _feed(l);
        assertGt(reactive.slotPlusOne(id), 0);
        // Duplicate open log cannot allocate a second watch.
        assertEq(reactive.slotPlusOne(id), 1);
    }

    function _positionActive(uint256 id) private view returns (bool active) {
        (,,, active) = vault.positions(id);
    }
}
