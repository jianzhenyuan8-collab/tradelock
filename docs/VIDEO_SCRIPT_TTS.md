# TradeLock — 80 秒英文 Demo 成片脚本

状态：2026-12-03  
语言：**English voiceover + Chinese subtitles**  
画面：真实录屏，不使用概念片  
展示页：<http://127.0.0.1:8124/scroll/v4-en/>  
控制台：<http://127.0.0.1:8124/app/>

## 成片规格

- 1920×1080 或 1440×900，30fps
- 80 秒成片（英文旁白 75.832 秒，尾部留 4 秒 end card）
- 浏览器 + 终端真实录屏
- 字幕：中文；画面关键标签：英文
- 不要加伪造交易、伪造价格或概念动画

## 旁白音频

- Voice: `en-US-AndrewNeural`
- Rate: `+2%`
- Pitch: `-1Hz`
- 分场景文件：`docs/tts/en/scene-01.mp3` … `scene-09.mp3`
- 完整音轨：`docs/tts/en/voiceover_en_full.mp3`
- 实际总时长：**75.832s**
- 场景之间：0.5s 空隙

TTS 文本在 `docs/tts/en/scene-XX.txt`，可直接重生成：

```powershell
$env:PYTHONPATH='D:\IT\project\Reactive Builder Camp\.tmp\tts'

python -m edge_tts `
  -f docs/tts/en/scene-01.txt `
  -v en-US-AndrewNeural `
  --rate=+2% --pitch=-1Hz `
  --write-media docs/tts/en/scene-01.mp3 `
  --no-progress
```

## 旁白与镜头时间轴

| 时间 | 画面 | 动作 | 英文旁白 | 中文字幕 | 画面标签 |
| --- | --- | --- | --- | --- | --- |
| 0.000–4.512 | `/scroll/v4-en/` | 停在英文时序图 | Traders don't need another dashboard. They need a plan they can't break in the moment. | 交易者需要的不是又一个仪表盘，而是一个当下无法打破的计划。 | THE PLAN IS THE CONTRACT |
| 5.012–19.892 | `/app/` | Account + Plan；连接 owner 后展示 `0/3`、`0/5`、free | This is TradeLock, a live testnet Vault on Sepolia. The plan is fixed in the contract: twenty USDC per entry, a ninety percent stop, a one hundred fifty percent take-profit, three opens per day, and a five USDC daily loss budget. | 这是 TradeLock，一个跑在 Sepolia 测试网上的 Vault。计划写死在合约里：每笔 20 USDC、90% 止损、150% 止盈、每天 3 次开仓、每日亏损预算 5 USDC。 | TESTNET · FIXED PLAN |
| 20.392–28.576 | app 仓位 | 快速剪接：开 B（7k）、开 C/D（10k）、3/3 | I connect the Vault owner and open three positions. Position B is the one I keep open. Positions C and D are the ones that will lose. | 连接 Vault owner，开三个仓位。B 留着不动；C 和 D 用来制造两次亏损。 | 3 POSITIONS · B HELD OPEN |
| 29.076–39.036 | 终端 + app | 9k rebalance；C/D 自动退出；B 仍 active | The test pool moves to nine thousand. Lasna Reactive sees the price event, and the callback returns to Sepolia. The Vault rechecks the live price and exits C and D. | 测试池价格来到 9,000。Lasna Reactive 收到事件，Callback 回到 Sepolia。Vault 重新检查价格，平掉 C 和 D。 | TEST HARNESS · NOT UNISWAP |
| 39.536–46.976 | app 仓位 | 两连亏、locked、cooldown 倒计时 | B stays open. Two losing closes trigger a three hundred second cooldown. A fourth open is now blocked by the contract. | B 仍然开着。两笔亏损触发 300 秒冷静期。第四笔开仓被合约拒绝。 | 2 LOSSES · 300s COOLDOWN |
| 47.476–56.428 | 终端 → Etherscan | 强制第 4 笔；hash；status 0；LossStreakLock | This is not a disabled button. I force the transaction. The receipt is status zero, with Loss Streak Lock. The new entry is rejected on-chain. | 这不是按钮变灰。我强制发出交易，回执 status 0，错误是 LossStreakLock。新开仓在链上被拒绝。 | STATUS 0 · LOSSSTREAKLOCK |
| 56.928–63.648 | app 仓位 | 关闭 B；Withdraw；B 仍可在锁定期退出 | But B can still close, and free USDC can still be withdrawn. The rule blocks new entries, not exits. | 但 B 仍然可以平仓，空闲 USDC 仍然可以提款。规则锁的是新开仓，不是退出。 | ENTRIES BLOCKED · EXITS OPEN |
| 64.148–72.500 | footer / proof | 边界字幕 | Today this is Vault-level enforcement on a test harness. Next: a real price oracle, user-defined plans, and account-level enforcement. | 今天这是测试环境里的 Vault 级限制。下一步是真实预言机、用户自定义计划，以及账户级约束。 | VAULT-LEVEL ENFORCEMENT |
| 73.000–75.832 | end card / V4 | 定格 | TradeLock. The plan is the contract. | TradeLock。计划就是合约。 | TRADELOCK |
| 75.832–80.000 | end card | 静帧 | — | — | SEPOLIA + LASNA · TESTNET |

## 录制镜头清单

录制时不必按 80 秒实时录，先完整录真实序列，剪辑时压缩等待。

- `SHOT-01`：V4-en 英文时序图，静止 5 秒。
- `SHOT-02`：app 顶部 + Account + Plan，connect owner 后。
- `SHOT-03`：开 B（7k），钱包签名 + 确认。
- `SHOT-04`：开 C、D（10k），最终 3/3。
- `SHOT-05`：终端 9k rebalance。
- `SHOT-06`：C/D 自动退出，B 仍 active。
- `SHOT-07`：cooldown / consecutive 2 / blocked reason。
- `SHOT-08`：`cast send --gas-limit` 发第 4 笔。
- `SHOT-09`：tx hash；Etherscan status 0 + `LossStreakLock`。
- `SHOT-10`：关闭 B；B 变 CLOSED。
- `SHOT-11`：Withdraw，free USDC 变化。
- `SHOT-12`：footer / V4-en proof 区。
- `SHOT-13`：end card。

## 剪辑逻辑

### 0–5s
V4-en 时序图，慢慢推到标题；不要先放五屏。

### 5–20s
app 全屏。先用 1 秒展示 owner/连接状态，再切 Plan。
字幕 `0/3`、`0/5`、`free 94.02` 各停 1 秒。

### 20–29s
开仓过程不要完整放等待；用跳切：

```text
B 签名 → B 确认
切到 10k → C 签名 → C 确认
D 签名 → D 确认
停 2 秒在 3/3 和 3 active
```

保留每笔 hash 的半秒，不要伪造。

### 29–39s
终端和 app 分屏或快切：

```text
终端命令 2 秒
→ app 等待 1 秒
→ C/D 变 CLOSED
→ B 仍 active
```

### 39–47s
cooldown 是重点，停足 3 秒。  
画面显示 `Locked true`、`Consecutive losses 2`、剩余时间。

### 47–56s
status 0 是第二个重点：

```text
终端发出 tx → hash → Etherscan
→ 放大 status 0
→ 放大 LossStreakLock
```

这一段不要加花哨转场，让证据自己说话。

### 56–64s
关闭 B、Withdraw。  
画面上同时保留 `Locked true` 或 cooldown，证明是“锁定期退出”。

### 64–72s
边界字幕；不要回避 test harness / Vault-level。

### 72–80s
end card：

```text
TradeLock
The plan is the contract.
Testnet · Sepolia + Lasna
```

## 画面标签

- `THE PLAN IS THE CONTRACT`
- `TESTNET · FIXED PLAN`
- `3 POSITIONS · B HELD OPEN`
- `TEST HARNESS · NOT UNISWAP`
- `2 LOSSES · 300s COOLDOWN`
- `STATUS 0 · LOSSSTREAKLOCK`
- `ENTRIES BLOCKED · EXITS OPEN`
- `VAULT-LEVEL ENFORCEMENT`
- 结束时：`TRADELOCK · SEPOLIA + LASNA`

## 不要做

- 不要把旧概念片当真实录屏；
- 不要把 UI 按钮变灰当 status 0；
- 不要把 `ExitSkipped` 当最终平仓；
- 不要展示私钥、密码、助记词；
- 不要用旧实例的失败交易冒充当前实例；
- 不要说“真实 DEX”或“生产级预言机”。

## 中文 SRT

已附：`docs/tts/zh.srt`
