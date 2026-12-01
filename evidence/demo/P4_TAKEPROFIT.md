# P4 first position — take-profit proof

Date: 2026-12-02 (Asia/Shanghai)  
Instance: `20261202-034440`  
Status: **position #1 opened and auto-closed at take-profit; two-loss cooldown and the rest of the sequence are still pending.**

## Result

| Field | Value |
| --- | --- |
| Position | `#1` |
| Entry | 20.000000 tUSDC |
| tMEME received | `199.003187643838186655` |
| Trigger | 150% take-profit |
| Realized PnL | **+11.682129 tUSDC** |
| Vault free after exit | `111.682129 tUSDC` |
| Active positions after exit | `0` |
| Risk opens today | `1 / 3` |
| Consecutive losses | `0` |
| Locked | `false` (cooldown 300s is the next-loss rule, not active) |

## Transactions

All links are Sepolia Etherscan unless noted. The pool is an admin-controlled V2-compatible **TEST HARNESS**, not Uniswap.

| Step | Tx / block | Event or read |
| --- | --- | --- |
| Open position #1 | [`0x9d9a875d…66ae53`](https://sepolia.etherscan.io/tx/0x9d9a875d0f5da9098935a9de0fe792ea2b495720bc14ad0cd865105da766ae53) · block `12252359` | `PositionOpened(1, 20000000, 199003187643838186655)`; pair swapped 20 tUSDC → 199.003187643838186655 tMEME; Reactive watch registered |
| TEST HARNESS price move | [`0x3956beea…9fc231`](https://sepolia.etherscan.io/tx/0x3956beea1bd627b0587593e6dc74826e2d36c4835c2bb5a3b59b0dc1099fc231) · block `12252366` | `TestV2Pair.rebalance(16000000000, 100000000000000000000000)` → price 0.160000; this is not a real DEX trade |
| Callback auto-exit success | [`0xeeff843a…126d63`](https://sepolia.etherscan.io/tx/0xeeff843a7099d4ee201f965b5b4e023d1526d6a4031e2ce0c980a766b4126d63) · block `12252367` | `ExitSucceeded(1, 160000, 199003187643838186655)`; Vault position reduced/closed; realized **+11.682129** |
| Duplicate/late callback | [`0x51accb9c…4a131`](https://sepolia.etherscan.io/tx/0x51accb9c87aefec43521a52bd2e576218b9b3f9a1cea0a6d381a2cea0184a131) · block `12252368` | `ExitSkipped(1, 159366, 0)`; no second sale |

## Final on-chain readback

```text
Vault.freeUsdc()              = 111682129
Vault.activeCount()           = 0
Vault.nextPositionId()        = 2
Vault.positions(1)            = (0, 0, 11682129, false)
RiskManager.opensToday()      = 1
RiskManager.lossToday()       = 0
RiskManager.consecutiveLosses()= 0
RiskManager.locked()          = false
RiskManager.cooldown()        = 300
RiskManager.lockUntil()       = 0
Pair reserves                 = 15,968.317871 tUSDC / 100,199.003187643838186655 tMEME
```

## Frontend evidence

- Clean monitor screenshot: [`frontend/screenshots/p4-takeprofit-clean.png`](../../frontend/screenshots/p4-takeprofit-clean.png)
- User-supplied screenshot: [`frontend/screenshots/p4-takeprofit-user.png`](../../frontend/screenshots/p4-takeprofit-user.png)
- UI readback: `Opens left today = 2`, `Vault free = 111.68`, `active = 0`, `ExitSucceeded` and `ExitSkipped` both visible.

## Next sequence

1. Open two more positions at the base ratio (use `TestV2Pair.rebalance` back to `10000000000 / 100000000000000000000000`).
2. Trigger the stop ratio (`9000000000 / 100000000000000000000000`).
3. Verify two `ExitSucceeded` callbacks, `consecutiveLosses=2`, `locked/cooldown`, and the next open rejection.
4. Close any retained position; withdraw free USDC.
5. Record the real 300s cooldown / rejection / exit sequence.

Note: the 300s cooldown does **not** reset the separate 5 tUSDC daily loss budget. After two max losses, a same-day open may still fail `DailyLossLimit` even after the cooldown.
