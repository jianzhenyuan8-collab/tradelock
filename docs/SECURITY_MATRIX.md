# Security Matrix — TradeGuard MVP

Date: 2026-11-30 (Asia/Shanghai)  
Scope: `tradeguard/` current contracts and tests. Testnet only.

## Verdict

**24/24 local Foundry tests pass.** The critical claim is deliberately narrow:

> Capital held by the Vault cannot be spent through an arbitrary Router, and a new Vault position cannot bypass RiskManager.

It does **not** claim control over the owner's external wallet. The owner can withdraw idle `freeUsdc` and can take tMeme in kind; that capital is then outside the Vault guarantee. No external wallet can be forced to follow these rules.

## Permission matrix

| Requirement | Contract control | Test | Status |
| --- | --- | --- | --- |
| Only owner can deposit/withdraw/open/close/reduce/in-kind/bind callback | `onlyOwner` on all owner entry points; `owner` immutable | `testOnlyOwnerCanOperateVault` | pass |
| Non-owner cannot move Vault funds via token allowance | No Vault `approve`; fixed pair transfers only | `testInsufficientBalanceDailyLimitAndRouterBypass` | pass |
| Only Vault can authorize an open / record an exit | `RiskManager.authorizeOpen` and `recordExit` are `onlyVault` | `testOnlyVaultCanWriteRisk` | pass |
| Vault/Risk binding is one-time | `bindVault` / `bindCallback` reject second bind | `testOnlyVaultCanWriteRisk` + `testOnlyOwnerCanOperateVault` | pass |
| Only the bound Callback can request an automatic exit | `exitFromCallback` checks `msg.sender == callback` | `testOnlyOwnerCanOperateVault` | pass |
| Callback must come through the Omni proxy and the bound Reactive | `onlyServiceProvider` + `onlyCallbackSender` | `testSubscriptionsAndAuthentication` | pass |
| Direct/wrong-Reactive callback is rejected | constructor-bound `_CALLBACK_SENDER` | `testSubscriptionsAndAuthentication` | pass |
| No arbitrary contract call / delegatecall / Router target | no generic call surface; fixed `pair` only | code review; bypass test | pass |
| No arbitrary token approval | no `approve` in Vault; direct transfers to pair | code review | pass |

## Trading-risk matrix

| Requirement | Behaviour | Test | Status |
| --- | --- | --- | --- |
| Max 3 opens per UTC day | `opensToday` + `_rollDay` | `testDailyLimitResetsOnNextUtcDay`, `testInsufficientBalanceDailyLimitAndRouterBypass` | pass |
| Daily loss budget is checked before a new open | `lossToday + 2e6 <= 5e6`; pre-trade budget, not absolute guarantee | `testDailyLossCapAndInKindExit` | pass |
| Two consecutive losing *final closes* start a cooldown | `consecutiveLosses`; `lockUntil = now + cooldown` | `testTwoLossesLockThirdOpen`, `testCooldownExpiresAndAllowsOpen` | pass |
| Cooldown expires and new opens resume | `locked()` is time-based; `authorizeOpen` clears expired lock/streak | `testCooldownExpiresAndAllowsOpen` | pass |
| Third open during cooldown reverts on-chain | `LossStreakLock()` | `testTwoLossesLockThirdOpen` | pass |
| Locked/cooldown state still allows partial close | no lock check in `reducePosition` | `testLockedAllowsReductionCloseAndWithdrawal` | pass |
| Locked/cooldown state still allows full close | no lock check in `closePosition` | `testLockedAllowsReductionCloseAndWithdrawal` | pass |
| Locked/cooldown state still allows free-USDC withdrawal | no lock check in `withdraw` | `testLockedAllowsReductionCloseAndWithdrawal` | pass |
| Locked/cooldown state still allows emergency in-kind exit | `withdrawPositionInKind` has no lock check | `testLockedAllowsInKindEmergencyExit` | pass |
| No concurrency/reentrancy bypass of daily count | EVM sequential; `nonReentrant`; increment before swap; revert rolls back | code review + all open tests | pass |
| Max 16 active positions caps total exposure | `MAX_ACTIVE` in Vault | `testMaxActivePositionsCapsTotalExposure` | pass |

## Automatic execution matrix

| Requirement | Behaviour | Test | Status |
| --- | --- | --- | --- |
| Duplicate callback cannot sell twice | callback re-reads active/remaining; duplicate emits `ExitSkipped` | `testRepeatedCallbackSellsOnce` | pass |
| Duplicate Sync cannot request twice for the same log | `processedLog` keyed by chain/address/txHash/logIndex | `testReactiveRejectsForeignAndDuplicateSync` | pass |
| Price reversal after request must not sell | callback rechecks `thresholdReached` | `testPriceReversalSkipsExit` | pass |
| Slippage/illiquidity must not be marked closed | `try/catch` emits `ExitFailed`; Vault `_sell` is atomic | `testCallbackSlippageFailureLeavesPositionOpen` | pass |
| Failed callback can retry after a new Sync | watch remains; next Sync requests again | `testCallbackSlippageFailureThenRetry` | pass |
| Failed callback can still be manually closed | position stays active; owner close works | `testCallbackSlippageFailureThenRetry` + manual close tests | pass |
| Foreign contract cannot fake a Sync | `react` checks chain, source, topic0 and opCode | `testReactiveRejectsForeignAndDuplicateSync` | pass |
| Duplicate open log does not allocate a second watch | `slotPlusOne` guard | `testDuplicateOpenLogIgnored` | pass |
| Real emitted logs drive subscriptions | feed actual EVM logs through mock system/proxy | `testRealEmittedLogsDriveSubscriptions` | pass |

## Price / execution matrix (P2)

| Check | Implementation | Test / evidence |
| --- | --- | --- |
| Token order | constructor requires `pair.token0 == tUSDC`, `pair.token1 == tMeme` | `testTokenOrderAndDecimals` |
| Decimals | tUSDC 6, tMeme 18 | `testTokenOrderAndDecimals` |
| Reserves → spot | `reserve0 * 1e18 / reserve1`, 1e6 scale | `testSpotPriceAndQuoteAgainstReserves` |
| Buy quote and actual received | V2 constant-product fee formula; balance delta measured | `testRealEmittedLogsDriveSubscriptions`, open tests |
| Sell quote and actual received | symmetric formula; balance delta measured | `testPartialExitCostBasis`, close tests |
| Partial-exit cost allocation | `costRemaining * amount / remaining` | `testPartialExitCostBasis` |
| Realized PnL | `received - allocatedCost`; final close uses total position PnL | `testPartialExitCostBasis`, `testFullDemoSequenceAcrossTwoDays` |
| Callback minAmountOut | 3% below current spot; reject otherwise | `testCallbackSlippageFailureLeavesPositionOpen` |
| Price reversal / duplicate trigger | re-read live state; idempotent | `testPriceReversalSkipsExit`, `testRepeatedCallbackSellsOnce` |
| Spot price caveat | admin-controlled test pool; not a production oracle | docs and README repeated |

## Residual risks

1. **External wallet bypass** — outside Vault scope; cannot be fixed by this contract. If the product needs account-level enforcement, a Safe Guard / ERC-4337 validator must own the trading account.
2. **Spot price** — test-pool spot can be moved by the admin; production needs TWAP + Chainlink/Pyth + staleness/deviation checks.
3. **Daily loss budget** — pre-trade reservation only; a gap/slippage can exceed 5 tUSDC.
4. **Cooldown** — deploy-configurable; test deployment default 300s, production recommended 24h (constructor allows 1s–30d); the old deployed RiskManager is permanently locked and cannot be changed. A fresh deployment is required to exercise the cooldown. The daily loss budget is separate and is not cleared when the cooldown expires.
5. **Single-user/single-Vault** — no factory, multi-user isolation or upgradeability.
6. **In-kind exit** — writes off full remaining cost; conservative and not a market exit.
7. **Reactive watch capacity** — 16 slots, matching Vault `MAX_ACTIVE`; a missed close is an operational edge, not a normal path.

## Evidence classification

- **Local tests**: 24/24, Foundry, not a chain proof.
- **Testnet**: existing 6/6 receipts in `deployments/` and `evidence/P3_FINAL_REPORT.md`; not rerun in this phase.
- **Not real**: tUSDC/tMeme, the test pool, and the spot price. These must remain labelled.
