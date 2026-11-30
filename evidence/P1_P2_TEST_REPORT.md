# P1/P2 Local Test Report

Date: 2026-11-30 (Asia/Shanghai)  
Command: `cd tradeguard && forge test --summary`  
Result: **23 passed, 0 failed, 0 skipped**.

```
Suite result: ok. 23 passed; 0 failed; 0 skipped
```

| # | Test | Area |
| --- | --- | --- |
| 1 | `testCallbackSlippageFailureLeavesPositionOpen` | callback failure |
| 2 | `testCallbackSlippageFailureThenRetry` | retry after failed callback |
| 3 | `testDailyLimitResetsOnNextUtcDay` | day rollover |
| 4 | `testDailyLossCapAndInKindExit` | daily budget / in-kind |
| 5 | `testDuplicateOpenLogIgnored` | duplicate open log |
| 6 | `testFullDemoSequenceAcrossTwoDays` | two-day flow |
| 7 | `testInsufficientBalanceDailyLimitAndRouterBypass` | no Vault allowance / daily cap |
| 8 | `testLockedAllowsInKindEmergencyExit` | locked in-kind exit |
| 9 | `testLockedAllowsReductionCloseAndWithdrawal` | locked exits |
| 10 | `testMaxActivePositionsCapsTotalExposure` | exposure cap |
| 11 | `testOnlyOwnerCanOperateVault` | owner permissions |
| 12 | `testOnlyVaultCanWriteRisk` | RiskManager auth |
| 13 | `testOpeningAndManualExitSlippage` | minAmountOut |
| 14 | `testPartialExitCostBasis` | cost basis / PnL |
| 15 | `testPriceReversalSkipsExit` | recheck live price |
| 16 | `testReactiveRejectsForeignAndDuplicateSync` | source/duplicate filtering |
| 17 | `testRealEmittedLogsDriveSubscriptions` | real log path |
| 18 | `testRepeatedCallbackSellsOnce` | callback idempotence |
| 19 | `testSpotPriceAndQuoteAgainstReserves` | reserve price / quote |
| 20 | `testSubscriptionsAndAuthentication` | proxy/Reactive auth |
| 21 | `testTakeProfitCallbackIndependent` | independent TP callback |
| 22 | `testTokenOrderAndDecimals` | token order/decimals |
| 23 | `testTwoLossesLockThirdOpen` | consecutive-loss lock |

These are local Foundry tests, not a new chain deployment. The existing testnet evidence remains `evidence/P3_FINAL_REPORT.md`.
