# P3 Day 1 保留仓位（已完成）

本文件记录“止盈之后、两连亏之前”的 Day 1 步骤。UTC 日已在北京时间 2026-11-28 08:00 切换到 `20785`，因此仓位 2/3/4 都会落在 `day 20785`；这与 runbook 的严格双日结构不同，但锁定检查先于每日开仓数检查，第四次开仓仍应回退 `LossStreakLock()`。验收时须如实写明这一点。

## 1. 调价至 7,000 / 100,000（已核验）

- 交易：[Sepolia `0x74bd…0c24`](https://sepolia.etherscan.io/tx/0x74bd3a244839a2b19939ff1ea9f141f67f8668c924b87307238a53a33d270c24)
- 区块 `12228046`，时间 `2026-11-28 05:21:48 UTC`（13:21:48 北京时间）
- `status=1`，`from=0xAFDF23f148BFaA585418F02d1DD120Fd81211C7f`，`gasUsed=98181`
- 日志：
  - tUSDC `Transfer(pair → wallet, 8968317871)`（8,968.317871 tUSDC）
  - tMEME `Transfer(pair → wallet, 199003187643838186655)`
  - `Sync(7000000000, 100000000000000000000000)`

读回：

- 池子储备 `7000000000 / 100000000000000000000000`（7,000 / 100,000）
- `spotPriceE6 = 70000`
- `quoteBuy(20000000) = 284048011806368715402`
- 钱包 tUSDC `12988317871`（12,988.317871）、tMEME `100000000000000000000000`
- Vault `freeUsdc = 111682129`、`activeCount = 0`、`positions(2)` 不存在
- `RiskManager.day = 20784`、`opensToday = 1`（下一次 `authorizeOpen` 会滚到 `20785`）

只读预演：`openPosition(281207531688305028247)` 返回 `2`，gas 估算 `844155`；`281207531688305028247` 是实时报价的 99%。

## 2. 开仓位 2（已核验）

- 交易：[Sepolia `0xb138…49ac`](https://sepolia.etherscan.io/tx/0xb1385fd12b3aa663ec5f1ec49618460ddf81e68337e923ba5e225a85b72d49ac)
- 区块 `12228068`，时间 `2026-11-28 05:26:36 UTC`（13:26:36 北京时间）
- `status=1`，`from=0xAFDF23f148BFaA585418F02d1DD120Fd81211C7f`，`gasUsed=706336`
- 日志：
  - `OpenAuthorized(20785, 1)`（topic1 = `0x5131` = 20785，data = 1）
  - tUSDC `Transfer(vault → pair, 20000000)`
  - tMEME `Transfer(pair → vault, 284048011806368715402)`
  - `Sync(7020000000, 99715951988193631284598)`（买入后）
  - `PositionOpened(2, 20000000, 284048011806368715402)`，log 63

Lasna 监听：

- 交易：[`0x812b…1d1c`](https://lasna.reactscan.net/tx/0x812ba5edee73611ca52ca99759b970f95cfa869f055e0f127273f43b8a711d1c)，区块 `9432660`
- `status=1`，`refTx=0xb138…49ac`，`refEventIndex=63`
- `WatchOpened(2, 70410)`

读回：

- `positions(2) = (284048011806368715402, 20000000, 0, true)`
- `activeCount = 1`、`freeUsdc = 91682129`
- `day = 20785`、`opensToday = 1`
- `spotPriceE6 = 70399`、`thresholdReached(2) = (false, false)`
- Lasna `slotPlusOne(2) = 1`

## 3. 调回 10,000 / 100,000（已核验）

- 交易：[Sepolia `0x4315…c075`](https://sepolia.etherscan.io/tx/0x4315c9a67ba582b0c4ef7508263d25dfc594acbf5af9f7ec4d2ef7f129d2c075)
- 区块 `12228091`，时间 `2026-11-28 05:31:48 UTC`（13:31:48 北京时间）
- `status=1`，`gasUsed=103019`
- 日志：
  - tUSDC `Transfer(wallet → pair, 2980000000)`（2,980 tUSDC）
  - tMEME `Transfer(wallet → pair, 284048011806368715402)`
  - `Sync(10000000000, 100000000000000000000000)`

读回：

- 池子储备 `10000000000 / 100000000000000000000000`（10,000 / 100,000）
- `spotPriceE6 = 100000`
- `positions(2)` 仍为 `(284048011806368715402, 20000000, 0, true)`，`thresholdReached(2)=(false,false)`
- 仓位 2 价值约为成本的 **142.03%**，低于 150% 止盈线
- `freeUsdc = 91682129`，`activeCount = 1`
- 钱包 tUSDC `10008317871`（10,008.317871）、tMEME `99715951988193631284598`
- 该 `Sync` 之后，Lasna Reactive 合约没有发出新的 `CallbackRequested`（查到的最后一条仍是仓位 2 的 `WatchOpened`）
