# TradeLock — 90 秒真实录屏脚本

状态：2026-12-03 晚，演示前版本  
产品名：**TradeLock**  
链上引擎：TradeGuard contracts  
当前前端：<http://127.0.0.1:8124/scroll/v4/> + <http://127.0.0.1:8124/app/>

## 一句话定位

> **TradeLock 把交易计划写进合约：两次亏损后新开仓被拒绝，但旧仓位仍然可以退出。**

这不是“策略平台”，是 **commitment account / enforcement layer**。

---

## 这个 demo 适合黑客松吗

**适合，但必须这样定位：**

- 适合证明：链上规则强制执行、跨链异步回调、旧仓退出、真实 failed tx。
- 不适合宣称：生产级价格源、用户自定义计划、账户级防绕过、真实 DEX 流动性。
- 当前是 **testnet MVP**，价格来自 **TEST HARNESS**，必须口播说明。

评委最想看的不是功能列表，而是：

1. 新开仓真的被链上拒绝；
2. 旧仓位真的还能平；
3. 不是前端按钮变灰，是 status 0 的交易。

---

## 录屏前状态

当前 UI 应显示：

- 新 UTC 日，`Daily opens 0 / 3`
- `Loss budget 0.00 / 5`
- `Opens left today 3`
- `Vault free 94.02`
- `active 0`
- owner 钱包：`0xAFDF…1C7f`
- 冷静期未激活，`Cooldown` 显示“设置 5m”

演示序列：

```text
B：7k 开仓，保留
C/D：10k 开两仓
9k：C/D 自动止损
两连亏 → 300s 冷静期
强行第 4 笔开仓 → status 0
关闭 B → 提款
```

这样 B 是“旧仓位”，C/D 是两次亏损。

---

## 90 秒分镜

### 0–7s｜Hook

**画面**：V4 事件流页，停在时序图；然后鼠标点右上 `Vault 控制台`。

**画面文字**：

> Your plan, enforced on-chain.

**口播**：

> “Traders don't need another dashboard. They need a plan they can't break in the moment.”

不要在这里讲架构，不要放完整五屏。

### 7–17s｜Account / Plan

**画面**：`/app/`，连接 owner 钱包后的 Account + Plan。

**要展示**：

- Vault free
- Single entry 20
- Stop / Take 90 / 150
- Daily opens 0 / 3
- Loss budget 0 / 5
- Test pair badge：`not Uniswap · test pool`

**口播**：

> “This is a live testnet Vault on Sepolia. The plan is fixed in the contract: 20 USDC, 90 percent stop, 150 percent take, three opens, five USDC daily loss.”

### 17–32s｜开 B / C / D

**画面**：钱包签名；交易确认；三个 position 出现。

**操作**：

1. 测试池调到 7,000 / 100,000，开 B；
2. 调到 10,000 / 100,000，开 C、D。

**口播**：

> “I open three positions. The third one fills the daily limit. B is the one I keep open; C and D are the ones that will lose.”

**证据**：每次开仓的 tx hash 出现在页面；鼠标指向 hash。

### 32–45s｜跨链退出

**画面**：Terminal 执行 9,000 rebalance；切回 app，C/D 自动退出。

**终端命令**：

```powershell
$env:TRADEGUARD_SEPOLIA_RPC='https://ethereum-sepolia-rpc.publicnode.com'

cast send 0xDFa429BeEc30231FE7ef7F62f2b0fd6FB27C6524 `
  'rebalance(uint112,uint112)' `
  9000000000 100000000000000000000000 `
  --account reactive-bounce-test `
  --rpc-url $env:TRADEGUARD_SEPOLIA_RPC
```

**口播**：

> “Price moves. Lasna Reactive sees the event; the callback comes back to Sepolia; the Vault rechecks the price and exits C and D. B stays open because its entry is lower.”

**必须说**：

> “This pool is a TEST HARNESS, not a real DEX trade.”

### 45–57s｜两连亏 / 冷静期

**画面**：Position Monitor：C/D 已平仓，`Consecutive losses 2`，cooldown active。

**口播**：

> “Two losing closes. The contract starts a 300-second cooldown.”

**画面**：Plan card 显示 blocking reason，Open 按钮被禁用。

### 57–68s｜真实 status 0

**画面**：Terminal 强制发送第 4 笔开仓；切到 Etherscan 显示 status 0。

```powershell
cast send 0x3b69D229Ea949830711fFaC3e196418B8558E77E `
  'openPosition(uint256)' 1 `
  --gas-limit 500000 `
  --async `
  --account reactive-bounce-test `
  --rpc-url $env:TRADEGUARD_SEPOLIA_RPC
```

**口播**：

> “This is not a disabled button. This is a rejected transaction: status zero, LossStreakLock.”

**画面**：放大 `status 0` 和 reason。

### 68–80s｜旧仓仍能退出

**画面**：回到 app，关闭 B；B 变成 closed；提款。

**口播**：

> “The new entry is frozen, but B can still close, and free USDC can still be withdrawn. That's the point: block entries, not exits.”

### 80–88s｜边界

**画面**：footer / 简短字幕。

**口播**：

> “Today this is Vault-level enforcement on a test harness. Next: real oracle, user-defined plans, and Safe / 4337 for account-level enforcement.”

### 88–90s｜结尾

**画面**：

> TradeLock — the plan is the contract.

---

## 录制镜头清单

- 1440×900 或 1920×1080，浏览器全屏，关闭侧栏和聊天。
- 终端字体放大到录屏可读。
- 不显示私钥、助记词、keystore 密码。
- 显示钱包地址和链：Sepolia 11155111 / Lasna 5318007。
- 每个关键交易停 2 秒，让 hash 和 status 可读。
- status 0 交易要单独放大。
- 测试池操作必须标注 TEST HARNESS。

## 不要录

- 旧概念动画片；
- 20 笔回执的长列表；
- 代码编辑器；
- 把 test pool 说成真实 DEX；
- 把“页面按钮变灰”说成链上拒绝；
- 把 Vault 限制说成能控制用户所有钱包。

## 备选方案

如果 C/D 的 cooldown 窗口错过：

- 不要伪造；
- 可以在下一 UTC 日重跑，或部署新实例再录；
- 如果只差一条“旧仓保留”镜头，可以先用历史仓位 #2 的真实回执做插入，但要明确标注是另一实例，不要混剪成同一笔。

## 提交材料

- 90 秒真实录屏
- app 地址
- 合约地址
- 关键 tx hashes
- 已知限制：fixed plan / test harness / Vault-level enforcement

---

## 当前核心台词（背这句就够）

> “The plan is on-chain. After two losses, the next open reverts; the existing position can still exit.”
