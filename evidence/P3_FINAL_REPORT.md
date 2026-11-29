# TradeGuard MVP — P3 链上验收最终报告

状态：**P3 六项链上验收全部通过（2026-11-28，北京时间）**。
范围：Sepolia 源链 / 目标链 + Lasna Reactive；只使用自建无价值测试代币和管理员控制的 V2 兼容测试池，**不是 Uniswap，也不是真实 USDC**，未接触主网资金。

## 部署地址

| 网络 | 合约 | 地址 |
| --- | --- | --- |
| Sepolia | tUSDC（无价值） | `0xE7734D7812a6A44A8F50656F7fAC7d24E9eA880b` |
| Sepolia | tMEME（无价值） | `0x3010077E0ddcdaDd7C2dBA47e453529F1d9F8083` |
| Sepolia | V2 兼容测试池 | `0x310ec3712542f47b3dc0FCf28203329d754cc041` |
| Sepolia | RiskManager | `0x8a8DD298F0167b368792E98D710b2E5ecC1f84AE` |
| Sepolia | TradeGuardVault | `0x6006d3a6a3fd973A01665374797498615F90FC49` |
| Lasna | TradeGuardReactive | `0x87CAb0b71dbE4514e9232a2494fC1B2fb9de24dF` |
| Sepolia | TradeGuardCallback | `0x079B95Ed4721fCAccB327d71a4fa51FcCed5A080` |
| Sepolia | 操作钱包 | `0xAFDF23f148BFaA585418F02d1DD120Fd81211C7f` |

## 验收矩阵（6/6）

| # | 验收项 | 结果 | 源交易 | Lasna 反应 | Sepolia 回调/目标交易 | 关键读回 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 独立止盈 Callback | 通过 | [`0x095a…6608`](https://sepolia.etherscan.io/tx/0x095a1dd430f1ec5bd302b209cd4c03ed536b6c7427931621e1969ed105416608) | [`0xc3ee…242d`](https://lasna.reactscan.net/tx/0xc3ee9f90c67a1e2c9262e233c3745128d96e42cc260441f8c97f2c2ed021242d) | [`0x011e…7975`](https://sepolia.etherscan.io/tx/0x011ead4e1357a0d24b64ab561df1d203c52c3cdd0aedd9ff93045dcd133d9795) | 仓位 1 关闭，PnL **+11.682129** |
| 2 | 第 1 笔亏损自动退出 | 通过 | [`0x6f8d…9218`](https://sepolia.etherscan.io/tx/0x6f8d43f0eaf4d20d3bca7e8ae3d7a8dae7eca921697c904dbeb463f5241b9218) | [`0xd7bd…7a04`](https://lasna.reactscan.net/tx/0xd7bd4d1a288d407fea67751e10b74e0444928ce99d8d54a8a249672445cb7a04) | [`0xd53d…f3dc`](https://sepolia.etherscan.io/tx/0xd53db9faa9c50a486cd77320b1dbeac483128bcb8e8f5f88534d0dc7017cf3dc) | 仓位 3 关闭，PnL **-2.178803** |
| 3 | 第 2 笔亏损自动退出 | 通过 | [`0x6f8d…9218`](https://sepolia.etherscan.io/tx/0x6f8d43f0eaf4d20d3bca7e8ae3d7a8dae7eca921697c904dbeb463f5241b9218) | [`0xd7bd…7a04`](https://lasna.reactscan.net/tx/0xd7bd4d1a288d407fea67751e10b74e0444928ce99d8d54a8a249672445cb7a04) | [`0x19a1…f351`](https://sepolia.etherscan.io/tx/0x19a1708b8c93894199d1515c2df6de1312081e98b2400b6004c8ed98c7e4f351) | 仓位 4 关闭，PnL **-2.319821** |
| 4 | RiskManager 锁定 | 通过 | 同上 | 同上 | 同上 | `locked=true`、`consecutiveLosses=2`、`lossToday=4498624`；`Locked(2)` |
| 5 | 第 3 笔开仓链上拒绝 | 通过 | — | — | [`0x0119…86c7`](https://sepolia.etherscan.io/tx/0x0119a5542a200bfecca07dbf8fc6ddaab1e0b3d875b5851b57dd0c70877086c7)（失败交易） | `status=0`、gas `48925`；trace `authorizeOpen` → `LossStreakLock()` `0x00128108` |
| 6 | 锁定后安全退出 | 通过 | — | — | 关闭 [`0xb229…da18`](https://sepolia.etherscan.io/tx/0xb2293eef94ab75507139c5d0e2c2bf1c98bdf6a3d97c1692d07a2db6c809da18) / 提款 [`0x142d…2d05`](https://sepolia.etherscan.io/tx/0x142d9b81ea5edd188f22498afb84b6894e4b0afa72e2a718384416f433e12d05) | 仓位 2 关闭 PnL **+5.215520**；`freeUsdc=0`；`locked=true` |

## 最终状态

- `positions(1)=(0,0,11682129,false)`
- `positions(2)=(0,0,5215520,false)`
- `positions(3)=(0,0,-2178803,false)`
- `positions(4)=(0,0,-2319821,false)`
- `activeCount=0`、`freeUsdc=0`
- `RiskManager.locked=true`、`consecutiveLosses=0`、`lossToday=4498624`、`day=20785`、`opensToday=3`
- 钱包 tUSDC `11160716896`（11,160.716896）、tMEME `99318737269759929625995`
- 测试池 `8939283104 / 100681262730240070374005`，`spotPriceE6=88787`
- Vault 四笔已实现盈亏合计：`11,682,129 + 5,215,520 - 2,178,803 - 2,319,821 = +12,399,025`（测试 tUSDC；初始入库 100,000,000，最终提出 112,399,025）
- Callback ETH 余额 `19999999955693335` wei；Lasna Reactive REACT 余额 `99291200000000000` wei

## 必须如实记录的边界

1. **B/C/D 都在 UTC day 20785**。止盈在 day 20784；UTC 日切换后仓位 2/3/4 同一天开仓。不是 runbook 的严格双日结构。第四次开仓仍因 `locked` 先于每日次数检查而回退 `LossStreakLock()`，不是 `DailyOpenLimit()`。
2. **5 tUSDC 是开仓前预算门槛，不是绝对亏损保证**。本次两笔实际亏损合计 `4.498624 tUSDC`，低于 5；若价格跳空或滑点更大，实际亏损可能超过 5。
3. **关闭盈利的仓位 2 会把 `consecutiveLosses` 从 2 重置为 0，但不会解除 `locked`**。最终 `locked=true`，这是“锁定后安全退出”的验收依据。
4. **重复回调被幂等保护**。止盈卖出、两笔止损卖出各自产生新的 `Sync`，Lasna 因此多发了回调；Sepolia 返回 `ExitSkipped`，没有重复卖出。完整哈希见 `P3_TAKEPROFIT.md` 和 `P3_LOSS_LOCK.md`。
5. **测试池由管理员 `rebalance` 调价**，不是真实 DEX 行情；tUSDC/tMEME 无市场价值。
6. `cast run` 的失败交易 trace 已在本会话捕获；公共 RPC 的 archive 访问偶尔需要 token，最终验证脚本会把无法重放的情况标为 WARN，但本次最终运行成功匹配到 `0x00128108`。

## 复现与测试

- `python evidence/p3_verify_takeprofit.py` — 2026-11-28 05:02 时点运行全部断言通过（其中的余额/风险读回是当时快照）；输出保存在 `evidence/P3_TAKEPROFIT_VERIFY.txt`。当前最终状态以 `p3_verify_final.py` 为准。
- `python evidence/p3_verify_final.py` — 最终状态、失败交易与 trace 全部通过；输出在 `evidence/P3_FINAL_VERIFY.txt`。
- `cd tradeguard && forge test --summary` — 本地 **14/14** 通过（Solidity 0.8.29）。
- 部署证据：`deployments/SEPOLIA_CORE.md`、`LASNA_REACTIVE.md`、`SEPOLIA_CALLBACK.md`。
- 过程证据：`DEMO_EVIDENCE.md`、`PHASE_STATUS.md`、`evidence/P3_DAY1.md`、`evidence/P3_LOSS_LOCK.md`。

## 结论

TradeGuard MVP 在 Sepolia + Lasna 测试网上完成了：独立止盈回调、两笔连续亏损自动退出、`RiskManager` 锁定、锁定后第三次开仓链上拒绝、锁定后关闭保留仓位并提款。所有验收项都有真实交易哈希、回执事件和最终状态读回。
