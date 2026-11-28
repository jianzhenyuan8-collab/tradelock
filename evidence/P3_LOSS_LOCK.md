# P3 两连亏、锁定与锁定后退出

本文件记录仓位 3/4 的止损回调、`RiskManager` 锁定、第三次开仓链上拒绝，以及锁定后关闭仓位 2 并提款。UTC 日已切到 `20785`，仓位 2/3/4 都在同一天；第四次开仓仍应先命中 `locked` 而回退 `LossStreakLock()`，不是 `DailyOpenLimit()`。

## 1. 开仓位 3（已核验）

- 交易：[Sepolia `0xc946…4859`](https://sepolia.etherscan.io/tx/0xc9465ecba1038f1addf7a9da29281bba68ee63339820b35b1703e03d2a3c4859)
- 区块 `12228106`，时间 `2026-11-28 05:35:24 UTC`（13:35:24 北京时间）
- `status=1`，`gasUsed=510173`
- 日志：`OpenAuthorized(20785, 2)`、tUSDC `Transfer(vault → pair, 20000000)`、tMEME `Transfer(pair → vault, 199003187643838186655)`、`Sync(10020000000, 99800996812356161813345)`、`PositionOpened(3, 20000000, 199003187643838186655)`

Lasna 监听：

- 交易：[`0x84f9…e13d`](https://lasna.reactscan.net/tx/0x84f94408a6a3a58e9ba724cf53a4fed0fb4b8ab67af6f7d728ceafe89ab4e13d)，区块 `9433150`
- `WatchOpened(3, 100500)`

读回：`positions(3)=(199003187643838186655, 20000000, 0, true)`、`activeCount=2`、`freeUsdc=71682129`、`day=20785`、`opensToday=2`。

## 2. 开仓位 4（已核验）

- 交易：[Sepolia `0x0cb2…c121`](https://sepolia.etherscan.io/tx/0x0cb2d5f5071689c28ca72e0b914b104a48dc9efdb8dd01098bf449cd7cf6c121)
- 区块 `12228123`，时间 `2026-11-28 05:38:48 UTC`（13:38:48 北京时间）
- `status=1`，`gasUsed=510173`
- 日志：`OpenAuthorized(20785, 3)`、tUSDC `Transfer(vault → pair, 20000000)`、tMEME `Transfer(pair → vault, 198211530789863471948)`、`Sync(10040000000, 99602785281566298341397)`、`PositionOpened(4, 20000000, 198211530789863471948)`

Lasna 监听：

- 交易：[`0x10b7…9383`](https://lasna.reactscan.net/tx/0x10b7c6970ebb761f3fbe85636e675a0c4da60af6517c12b856cc52f656789383)，区块 `9433338`
- `WatchOpened(4, 100902)`

读回：`positions(4)=(198211530789863471948, 20000000, 0, true)`、`activeCount=3`、`freeUsdc=51682129`、`spotPriceE6=100800`、三个仓位的 `thresholdReached` 均为 `(false,false)`。`day=20785`、`opensToday=3`（来自 `OpenAuthorized(20785,3)` 事件）。

## 3. 调价至 9,000 / 100,000（已核验）

- 交易：[Sepolia `0x6f8d…9218`](https://sepolia.etherscan.io/tx/0x6f8d43f0eaf4d20d3bca7e8ae3d7a8dae7eca921697c904dbeb463f5241b9218)
- 区块 `12228159`，时间 `2026-11-28 05:46:24 UTC`（13:46:24 北京时间）
- `status=1`，`gasUsed=100600`
- 日志：
  - tUSDC `Transfer(pair → wallet, 1040000000)`（1,040 tUSDC）
  - tMEME `Transfer(wallet → pair, 397214718433701658603)`
  - `Sync(9000000000, 100000000000000000000000)`，log 45

调价后 `spotPriceE6=90000`，仓位 3/4 的 `thresholdReached=(true,false)`，仓位 2 仍为 `(false,false)`。

## 4. 两笔止损回调与锁定（已核验）

Lasna 对同一个 `Sync`（log 45）一次性请求了两笔回调：

- 交易：[`0xd7bd…7a04`](https://lasna.reactscan.net/tx/0xd7bd4d1a288d407fea67751e10b74e0444928ce99d8d54a8a249672445cb7a04)，区块 `9433760`
- `status=1`，`refTx=0x6f8d…9218`，`refEventIndex=45`
- `CallbackRequested(3, 90000, 0x6f8d…9218, 45)`
- `CallbackRequested(4, 90000, 0x6f8d…9218, 45)`

### 仓位 3 止损

- 回调交易：[Sepolia `0xd53d…f3dc`](https://sepolia.etherscan.io/tx/0xd53db9faa9c50a486cd77320b1dbeac483128bcb8e8f5f88534d0dc7017cf3dc)
- 区块 `12228160`，时间 `2026-11-28 05:46:48 UTC`，`status=1`，`gasUsed=557356`
- `PositionReduced(3, 199003187643838186655, 17821197, -2178803)`
- `ExitRecorded(-2178803, true, -2178803, 2178803, 1)`
- `PositionClosed(3, -2178803)`
- `ExitSucceeded(3, 90000, 199003187643838186655)`

### 仓位 4 止损与锁定

- 回调交易：[Sepolia `0x19a1…f351`](https://sepolia.etherscan.io/tx/0x19a1708b8c93894199d1515c2df6de1312081e98b2400b6004c8ed98c7e4f351)
- 区块 `12228160`，时间 `2026-11-28 05:46:48 UTC`，`status=1`，`gasUsed=472946`
- `PositionReduced(4, 198211530789863471948, 17680179, -2319821)`
- `Locked(2)`（topic `0x032bc66b…`，data `2`）
- `ExitRecorded(-2319821, true, -2319821, 4498624, 2)`
- `PositionClosed(4, -2319821)`
- `ExitSucceeded(4, 89643, 198211530789863471948)`

### 读回

- `positions(3)=(0,0,-2178803,false)`、`positions(4)=(0,0,-2319821,false)`
- `positions(2)` 仍为 `(284048011806368715402, 20000000, 0, true)`，仓位 2 保留
- `activeCount=1`、`freeUsdc=87183505`
- `consecutiveLosses=2`、`locked=true`、`lossToday=4498624`、`day=20785`、`opensToday=3`
- `spotPriceE6=89290`；池子 `8964498624 / 100397214718433701658603`
- 钱包 tUSDC `11048317871`、tMEME `99318737269759929625995`；Vault 仍持有仓位 2 的 `284048011806368715402` tMEME

### 重复回调（幂等保护）

两笔止损的卖出各自产生新的 `Sync`，Lasna 又请求了额外回调：

- [`0x8b9a…fbbb`](https://lasna.reactscan.net/tx/0x8b9a16be865e1532681e2a53dcd313c2b31cf3caa3756aaebfae603e8b77fbbb)（refTx = 仓位 3 回调，`refEventIndex=139`）请求了 3 和 4，价格 89,643
- [`0x45c3…9934`](https://lasna.reactscan.net/tx/0x45c3e00c3bef455e6e8f94d6b0d9fe83f932fd955cbccf5bd3c9dea80fb29934)（refTx = 仓位 4 回调，`refEventIndex=149`）请求了 4，价格 89,290
- `WatchClosed(3)`：[`0x62c2…aa6e`](https://lasna.reactscan.net/tx/0x62c2c5323528205eb2a1940c3a5d9de672131bfc3d7b59035619eb7499aaaa6e)，`refEventIndex=142`
- `WatchClosed(4)`：[`0xa240…bf43`](https://lasna.reactscan.net/tx/0xa24042cf1899f2e25f1e07d9fbdf99d5b9148818080ca90b8ace7d33114cbf43)，`refEventIndex=153`

额外回调都在 Sepolia 返回 `ExitSkipped(..., 89290, 0)`，没有重复卖出：

- [`0x5d79…819f`](https://sepolia.etherscan.io/tx/0x5d79cc8d4aacec8c534d2874ea93db4bf61804dc227d2e48b4d66c582438819f)：仓位 3
- [`0xae91…474a`](https://sepolia.etherscan.io/tx/0xae91170cd9c39ad5821f1559c8246cda9d034e6e2d62ee8a98a4e165b425474a)：仓位 4
- [`0x39ba…9736`](https://sepolia.etherscan.io/tx/0x39baa40f3d4804ab1a4de1ced0f516dccacbb839273119e20f094baf91559736)：仓位 4

## 5. 第三次开仓链上拒绝（已核验）

- 失败交易：[Sepolia `0x0119…86c7`](https://sepolia.etherscan.io/tx/0x0119a5542a200bfecca07dbf8fc6ddaab1e0b3d875b5851b57dd0c70877086c7)
- 区块 `12228258`，时间 `2026-11-28 06:08:24 UTC`（14:08:24 北京时间）
- `status=0`（failed），`gasUsed=48925`，`to=TradeGuardVault`，无日志
- 参数：`openPosition(220592664696544131120)`（实时 `quoteBuy` 的 99%，先通过 slippage 检查）

`cast run 0x0119…86c7` 的关键 trace：

```
[131545] 0x6006…FC49::openPosition(220592664696544131120)
  ├─ 0x310e…c041::getReserves() [staticcall]
  ├─ 0x8a8D…84AE::authorizeOpen()
  │   └─ ← [Revert] custom error 0x00128108
  └─ ← [Revert] custom error 0x00128108
```

`0x00128108` 是 `LossStreakLock()` 的 selector（不是 `DailyOpenLimit()` 的 `0x1bcea2b8`，也不是 `DailyLossLimit()` 的 `0x5c8b3eb2`）。失败后 `activeCount` 仍为 `1`、`positions(5)` 不存在、`locked` 仍为 `true`。

## 6. 锁定后关闭仓位 2 并提款（已核验）

### 关闭仓位 2

- 交易：[Sepolia `0xb229…da18`](https://sepolia.etherscan.io/tx/0xb2293eef94ab75507139c5d0e2c2bf1c98bdf6a3d97c1692d07a2db6c809da18)
- 区块 `12228818`，时间 `2026-11-28 08:06:36 UTC`（16:06:36 北京时间）
- `status=1`，`gasUsed=267033`
- `PositionReduced(2, 284048011806368715402, 25215520, 5215520)`
- `ExitRecorded(5215520, true, 5215520, 4498624, 0)`：正 PnL 把 `consecutiveLosses` 从 2 重置为 0，但 `locked` 不解除
- `PositionClosed(2, 5215520)`

### 提款

- 交易：[Sepolia `0x142d…2d05`](https://sepolia.etherscan.io/tx/0x142d9b81ea5edd188f22498afb84b6894e4b0afa72e2a718384416f433e12d05)
- 区块 `12228820`，时间 `2026-11-28 08:07:00 UTC`（16:07:00 北京时间）
- `status=1`，`gasUsed=57900`
- tUSDC `Transfer(vault → wallet, 112399025)`；`Withdrawn(112399025)`

### 最终状态

- `positions(1)=(0,0,11682129,false)`、`positions(2)=(0,0,5215520,false)`、`positions(3)=(0,0,-2178803,false)`、`positions(4)=(0,0,-2319821,false)`
- `activeCount=0`、`freeUsdc=0`
- `locked=true`、`consecutiveLosses=0`、`lossToday=4498624`、`day=20785`、`opensToday=3`
- 钱包 tUSDC `11160716896`、tMEME `99318737269759929625995`
- 测试池 `8939283104 / 100681262730240070374005`，`spotPriceE6=88787`

最终只读检查：`python evidence/p3_verify_final.py` 全部 PASS，输出见 `evidence/P3_FINAL_VERIFY.txt`；完整总结见 `evidence/P3_FINAL_REPORT.md`。
