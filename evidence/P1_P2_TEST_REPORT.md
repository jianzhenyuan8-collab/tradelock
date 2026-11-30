# P1/P2 Local Test Report

Date: 2026-11-30 (Asia/Shanghai)  
Command: `cd tradeguard && forge test --summary`  
Result: **24 passed, 0 failed, 0 skipped**.

```
Suite result: ok. 24 passed; 0 failed; 0 skipped
```

| # | Test | Area |
| --- | --- | --- |
| 1 | `testCallbackSlippageFailureLeavesPositionOpen` | callback failure |
| 2 | `testCallbackSlippageFailureThenRetry` | retry after failed callback |
| 3 | `testCooldownExpiresAndAllowsOpen` | 300s cooldown + daily budget interaction |
| 4 | `testDailyLimitResetsOnNextUtcDay` | day rollover |
| 5 | `testDailyLossCapAndInKindExit` | daily budget / in-kind |
| 6 | `testDuplicateOpenLogIgnored` | duplicate open log |
| 7 | `testFullDemoSequenceAcrossTwoDays` | two-day flow |
| 8 | `testInsufficientBalanceDailyLimitAndRouterBypass` | no Vault allowance / daily cap |
| 9 | `testLockedAllowsInKindEmergencyExit` | locked in-kind exit |
| 10 | `testLockedAllowsReductionCloseAndWithdrawal` | locked exits |
| 11 | `testMaxActivePositionsCapsTotalExposure` | exposure cap |
| 12 | `testOnlyOwnerCanOperateVault` | owner permissions |
| 13 | `testOnlyVaultCanWriteRisk` | RiskManager auth |
| 14 | `testOpeningAndManualExitSlippage` | minAmountOut |
| 15 | `testPartialExitCostBasis` | cost basis / PnL |
| 16 | `testPriceReversalSkipsExit` | recheck live price |
| 17 | `testReactiveRejectsForeignAndDuplicateSync` | source/duplicate filtering |
| 18 | `testRealEmittedLogsDriveSubscriptions` | real log path |
| 19 | `testRepeatedCallbackSellsOnce` | callback idempotence |
| 20 | `testSpotPriceAndQuoteAgainstReserves` | reserve price / quote |
| 21 | `testSubscriptionsAndAuthentication` | proxy/Reactive auth |
| 22 | `testTakeProfitCallbackIndependent` | independent TP callback |
| 23 | `testTokenOrderAndDecimals` | token order/decimals |
| 24 | `testTwoLossesLockThirdOpen` | consecutive-loss lock |

These are local Foundry tests, not a new chain deployment. The existing testnet evidence remains `evidence/P3_FINAL_REPORT.md`.
