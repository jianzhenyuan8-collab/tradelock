# P3 全流程本地 fork 预演（不是链上证据）

> **性质说明：本文件是 Sepolia 状态的本地 Anvil fork 预演，使用 `--auto-impersonate` 模拟 owner 和官方 Proxy。它不是测试网交易，不得填入 `DEMO_EVIDENCE.md` 的验收表，也不能替代真实回执。** 目的只是验证后续步骤的参数、预期损失和合约行为，减少用户签名后的返工。

- 预演时间：2026-11-28 05:05–05:12 北京时间。
- Fork：`anvil --fork-url https://ethereum-sepolia-rpc.publicnode.com --chain-id 11155111 --port 8546 --auto-impersonate`，起始区块 `12225731`。
- 真实链上状态在预演期间未改变：仓位 1 已关闭，仓位 2 未开，池子仍为 15,968.317871 / 100,199.003187643838186655。

## 预演结果

| 步骤 | 结果 |
| --- | --- |
| 调价至 7,000 / 100,000 | 成功；`quoteBuy(20000000) = 284048011806368715402`；入场价 `70,410` |
| 开仓位 2 | `positions(2) = (284048011806368715402, 20000000, 0, true)`；`freeUsdc = 91,682,129` |
| 调回 10,000 / 100,000 | 成功；仓位 2 仍活跃；`thresholdReached(2) = (false, false)`；价值约成本 **142.03%** |
| UTC 日切换（day 20785） | 第一次开仓触发 `_rollDay`，`opensToday` 从 0 开始 |
| 开仓位 3 | `quoteBuy = 199003187643838186655`；入场价 `100,500`；`opensToday = 1` |
| 开仓位 4 | `quoteBuy = 198211530789863471948`；入场价 `100,902`；`opensToday = 2` |
| 调价至 9,000 / 100,000 | 成功；仓位 3/4 的 `thresholdReached = (true, false)`；仓位 2 仍为 `(false, false)`（价值约 127.82%） |
| 模拟仓位 3 回调 | 卖出 `199003187643838186655` tMEME，得 `17,821,197`；PnL **-2,178,803**；`lossToday = 2,178,803`；`streak = 1` |
| 模拟仓位 4 回调 | 卖出 `198211530789863471948` tMEME，得 `17,680,179`；PnL **-2,319,821**；`lossToday = 4,498,624`；`streak = 2`；`locked = true` |
| 第三次开仓（仓位 5） | `eth_call` 回退 `LossStreakLock()`，selector `0x00128108`；不是 `DailyOpenLimit` 或 `DailyLossLimit` |
| 锁定后关闭仓位 2 | 卖出全部 B，得 `25,215,520`；PnL **+5,215,520**；`locked` 仍为 `true`，`streak` 被正 PnL 重置为 `0`，`lossToday` 仍为 `4,498,624` |
| 提款 | `freeUsdc = 112,399,025` 全部提出；`activeCount = 0`；`freeUsdc = 0` |

最终 fork 状态：`day=20785`、`opensToday=2`、`lossToday=4,498,624`、`consecutiveLosses=0`、`locked=true`、`activeCount=0`；钱包 tUSDC `11,160,716,896`（11,160.716896 tUSDC），tMEME `99,318,737,269,759,929,625,995`。

## 关键发现

1. **两笔真实亏损合计 4.498624 tUSDC，低于 5 tUSDC 开仓预算门槛**；这是深池 9,000/100,000 下的结果。若实际成交滑点更大，仍须按真实回执记录，不能改写。
2. **回调 gas 必须给足**。第一次用普通 `cast send`（约 30 万 gas 上限）模拟时，`vault.exitFromCallback` 内部的 `risk.recordExit` 在 72,257 gas 处 `OutOfGas`，整个卖出被回滚，Callback 只发出 `ExitFailed(3, 90000, ..., "")`。改成 `--gas-limit 1500000`（与链上 `CALLBACK_GAS_LIMIT` 一致）后成功。真实 Proxy 会转发 1.5M，因此这不是合约缺陷；但本地复现时必须显式给 1.5M，否则会误判。
3. **关闭盈利的保留仓位会重置 `consecutiveLosses`，但不会解锁**。最终 `locked=true` 仍满足“锁定后安全退出”的验收要求；如果希望锁定后 `consecutiveLosses` 保持 2，可以不关闭仓位 2，只做减仓。当前计划选择完整关闭并提款，验收时明确记录 `streak` 被正 PnL 重置这一点。
4. 第三次开仓失败原因是 `LossStreakLock()`，不是当日开仓次数或每日亏损上限；这与“连续两笔亏损后锁定”的验收目标一致。

## 对应的真实链上执行顺序

1. Day 1：`rebalance(7000000000, 100000000000000000000000)` → `openPosition(≥281207531688305028247)` → `rebalance(10000000000, 100000000000000000000000)`。
2. 等 UTC 日切换（北京时间约 08:00）后：`openPosition` 仓位 3、4（每次用实时 `quoteBuy` 设置约 99% 的 `minMemeOut`）。
3. `rebalance(9000000000, 100000000000000000000000)`，等待 Lasna 为仓位 3/4 发出真实回调。
4. 验证 `consecutiveLosses=2`、`locked=true`、`lossToday`；广播第三次 `openPosition` 并保留失败回执与 `cast run` 中的 `LossStreakLock`。
5. `closePosition(2, minOut)` → `withdraw(freeUsdc)`；验证 `locked` 仍为 `true`。

以上每一步仍以真实回执、Lasna 反应交易和 Sepolia Callback 交易为准；本文件只提供预期值。
