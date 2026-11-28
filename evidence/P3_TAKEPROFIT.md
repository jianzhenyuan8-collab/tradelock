# P3 独立止盈链路核验（仓位 1）

核验时间：2026-11-28 05:02（北京时间）/ 2026-11-27 21:02 UTC。只读核验，无签名、无广播。
复现命令：`python evidence/p3_verify_takeprofit.py`（脚本只调用公开 RPC 和本地 `cast`，退出码 0 = 全部断言通过）。

## 结论

仓位 1 的独立止盈 **已由 Sepolia Callback 真实执行并关闭**，不是“只发出 Sync”：

- 卖出 199.003187643838186655 tMEME，收回 31.682129 tUSDC；成本 20 tUSDC；已实现 PnL **+11.682129 tUSDC**。
- `positions(1) = (0, 0, 11682129, false)`；`freeUsdc = 111682129`；`activeCount = 0`；`nextPositionId = 2`。
- Lasna `slotPlusOne(1) = 0`，`WatchClosed(1)` 已发出。
- 风险状态未锁定：`consecutiveLosses = 0`、`locked = false`、`lossToday = 0`、`opensToday = 1`（day 20784）。

## 三段链路

| 段 | 交易 | 区块 / 时间（UTC） | 关键事件 |
| --- | --- | --- | --- |
| 开仓（前置） | [Sepolia `0xac0b…9321`](https://sepolia.etherscan.io/tx/0xac0ba6642ff236e93a8ec9553a099090c2535ec90134a72b44086f134c8d9321) | 12225665 / 2026-11-27 20:51:00 | `PositionOpened(1, 20000000, 199003187643838186655)`，log 108 |
| Lasna 开始监听 | [Lasna `0x84e8…4934`](https://lasna.reactscan.net/tx/0x84e8147e87a58461ccbd031f35552f98d9842c0d7fea9ac6ee9193599bb24934) | 9404081 | `WatchOpened(1, 100500)`；`refTx = 0xac0b…9321`，`refEventIndex = 108` |
| 源事件 | [Sepolia `0x095a…6608`](https://sepolia.etherscan.io/tx/0x095a1dd430f1ec5bd302b209cd4c03ed536b6c7427931621e1969ed105416608) | 12225673 / 2026-11-27 20:52:36 | `Sync(16000000000, 100000000000000000000000)`，log 50；测试池 16,000 tUSDC / 100,000 tMEME |
| Lasna 反应 | [Lasna `0xc3ee…242d`](https://lasna.reactscan.net/tx/0xc3ee9f90c67a1e2c9262e233c3745128d96e42cc260441f8c97f2c2ed021242d) | 9404169 / 2026-11-27 20:52:36 | `CallbackRequested(1, 160000, 0x095a…6608, 50)`；`refEventIndex = 50` |
| Sepolia 回调 | [Sepolia `0x011e…7975`](https://sepolia.etherscan.io/tx/0x011ead4e1357a0d24b64ab561df1d203c52c3cdd0aedd9ff93045dcd133d9795) | 12225674 / 2026-11-27 20:53:12 | `PositionReduced(1, 199003187643838186655, 31682129, 11682129)`；`PositionClosed(1, 11682129)`；`ExitRecorded(11682129, true, 11682129, 0, 0)`；`ExitSucceeded(1, 160000, 199003187643838186655)` |
| Lasna 关闭监听 | [Lasna `0x6597…365b`](https://lasna.reactscan.net/tx/0x6597b16b0d858597f196b96e4a359fd737b0bb6183168b8d5e89b096053f365b) | 9404203 / 2026-11-27 20:53:13 | `WatchClosed(1)`；`refTx = 0x011e…7975`，`refEventIndex = 662` |

Sepolia 回调交易由官方 Proxy（`0xAa14…23b4`）的 service provider 发出，实际执行 Callback `0x079B…080`；回调 gas 324,662。Proxy 支付给 service provider 的收据事件与 `debt = 0` 读回均正常。

## 重复回调的处理（重要但不影响结论）

回调卖出 Meme 本身改变了池储备，因此回调交易里又产生了一条 `Sync`（log 659，储备 15,968.317871 / 100,199.003187643838186655，价格 159,366）。Lasna 先处理这条 `Sync`、后处理 `PositionClosed`，于是又发了一次回调请求：

- Lasna 第二次请求：[`0xfd4e…be7a`](https://lasna.reactscan.net/tx/0xfd4e6216b6615cc1030d7368c0abf0d80e03d6155c81515f69b715bef24dbe7a)，`CallbackRequested(1, 159366, 0x011e…7975, 659)`。
- Sepolia 第二次回调：[`0x1313…3bce`](https://sepolia.etherscan.io/tx/0x1313f2c8831749a930b5b1a2a1ad0ac79de305e62a60ed67ac82b07e727d3bce)，`ExitSkipped(1, 159366, 0)`，未发生第二次卖出。

这证明回调具备幂等保护：仓位已关闭时返回 `ExitSkipped`，不会重复卖出。代价是每次自动卖出会让 Lasna 多收到一次价格事件并可能多发一次回调请求（消耗 Proxy gas）；MVP 可接受，后续可在 `react` 中先处理 `PositionClosed` 或让 Watch 在请求后立即删除。

## 状态读回（2026-11-27 21:02 UTC）

| 项目 | 读回值 |
| --- | --- |
| `Vault.positions(1)` | `(0, 0, 11682129, false)` |
| `Vault.freeUsdc()` | `111682129`（111.682129 tUSDC） |
| `Vault.activeCount()` / `nextPositionId()` | `0` / `2` |
| Vault 的 tUSDC / tMEME 余额 | `111682129` / `0` |
| 测试池储备 | `15968317871` / `100199003187643838186655`（回调后） |
| `RiskManager.day` / `opensToday` / `lossToday` | `20784` / `1` / `0` |
| `RiskManager.consecutiveLosses` / `locked` | `0` / `false` |
| Lasna `slotPlusOne(1)` / `debt` | `0` / `0` |
| Callback ETH 余额 / Proxy `debt(Callback)` | `19999999988689333` wei / `0` |

## 解释边界

- 价格事件来自**管理员控制的 V2 兼容测试池** `TestV2Pair.rebalance`，不是 Uniswap 或真实 DEX 行情；tUSDC/tMEME 均无价值。
- 止盈触发条件是仓位剩余价值达到成本 150%。入场价 0.1005，Sync 后价格 0.16，仓位价值约为成本 159.2%，触发卖出。
- 本阶段只证明“独立止盈回调”一项。两笔连续亏损自动退出、RiskManager 锁定、锁定后第三次开仓链上拒绝、锁定后安全退出仍待执行。
- 本文件与 `DEMO_EVIDENCE.md` 的数字来自 2026-11-27 21:02 UTC 的读回；后续开仓会改变 `freeUsdc` 和仓位状态，届时以新证据覆盖表格中的动态值。
