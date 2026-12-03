# 2026-12-04 录制 + 调价完整流程

新实例：

```text
Vault       0x1c3e5d14224e37967967FAcEE9f72Bd7d4cAEca4
RiskManager 0x8Fe1796f60d544611daA476E38cbb2DfDF6E20Fc
Pair        0x1e0aD595C16931AEE4F9F14808aDdDA16EEA0247
Reactive    0x3010077E0ddcdaDd7C2dBA47e453529F1d9F8083
Callback    0x2CE97682f582cde5430965FC7269590A20301cf0
```

当前状态：

```text
freeUsdc     100.000000
active      0
opensToday  0 / 3
lossToday   0 / 5
locked      false
cooldown    300s
```

> 页面上的 “New UTC day” 是正常的：新 RiskManager 初始 day=0，第一笔开仓会执行 `_rollDay()`。

---

## 0. 录前 2 分钟

- [ ] 开录屏（先录，再连钱包）
- [ ] 浏览器全屏，关闭侧栏/通知
- [ ] 终端字体放大
- [ ] 不录密码/私钥
- [ ] 打开英文 V4：
  `http://127.0.0.1:8124/scroll/v4-en/?v=20261204b`
- [ ] 打开英文 app：
  `http://127.0.0.1:8124/app/?v=20261204b`
- [ ] 设置 RPC：

```powershell
$env:TRADEGUARD_SEPOLIA_RPC='https://ethereum-sepolia-rpc.publicnode.com'
```

---

## 1. 录开场

- [ ] V4-en 事件流页停 5–10 秒
- [ ] 点击 `Open console`
- [ ] app 的 Account / Plan 停 5–8 秒
- [ ] 连接 owner 钱包：`0xAFDF…1C7f`
- [ ] 确认页面显示 `OWNER`
- [ ] 确认 `0 / 3`、`0 / 5`、free 100

---

## 2. 第一次调价：7,000，然后开 B

### 调价

```powershell
cast send 0x1e0aD595C16931AEE4F9F14808aDdDA16EEA0247 `
  'rebalance(uint112,uint112)' `
  7000000000 100000000000000000000000 `
  --account reactive-bounce-test `
  --rpc-url $env:TRADEGUARD_SEPOLIA_RPC
```

- [ ] 录到命令
- [ ] 回 app，确认 spot ≈ 0.07
- [ ] 点 `Open 20 tUSDC position`
- [ ] 钱包签名
- [ ] 等确认
- [ ] **确认 B 的 entry ≈ 0.07**

> 如果 B 不是 0.07，**停止录制**。不要继续。

---

## 3. 第二次调价：10,000，然后开 C/D

### 调价

```powershell
cast send 0x1e0aD595C16931AEE4F9F14808aDdDA16EEA0247 `
  'rebalance(uint112,uint112)' `
  10000000000 100000000000000000000000 `
  --account reactive-bounce-test `
  --rpc-url $env:TRADEGUARD_SEPOLIA_RPC
```

- [ ] 录到命令
- [ ] 回 app，确认 spot ≈ 0.10
- [ ] 开 C
- [ ] 开 D
- [ ] 确认：
  - `Daily opens 3 / 3`
  - `3 active`
  - B 仍 active
  - **C/D entry ≈ 0.10**

> 如果 C/D 不是 0.10，**停止录制**，不要调 9k。

---

## 4. 第三次调价：9,000

```powershell
cast send 0x1e0aD595C16931AEE4F9F14808aDdDA16EEA0247 `
  'rebalance(uint112,uint112)' `
  9000000000 100000000000000000000000 `
  --account reactive-bounce-test `
  --rpc-url $env:TRADEGUARD_SEPOLIA_RPC
```

- [ ] 录到命令
- [ ] 回 app 等 Callback
- [ ] 确认 C/D 变成 `CLOSED`
- [ ] 确认 B 仍 `OPEN`
- [ ] 确认 `Consecutive losses 2`
- [ ] 确认 `Locked true` / cooldown 倒计时

口播：

> “This pool is a TEST HARNESS, not a real DEX.”

---

## 5. cooldown 内：第 4 笔真实 status 0

```powershell
cast send 0x1c3e5d14224e37967967FAcEE9f72Bd7d4cAEca4 `
  'openPosition(uint256)' 1 `
  --gas-limit 500000 `
  --async `
  --account reactive-bounce-test `
  --rpc-url $env:TRADEGUARD_SEPOLIA_RPC
```

- [ ] 复制 tx hash
- [ ] 查 receipt：

```powershell
cast receipt <HASH> --rpc-url $env:TRADEGUARD_SEPOLIA_RPC
```

- [ ] 确认 `status 0`
- [ ] Etherscan 打开，放大 `LossStreakLock`
- [ ] 录 hash 和 status 2–3 秒

---

## 6. 关闭 B + Withdraw

- [ ] 回 app
- [ ] 点 B 的 `Close at market`
- [ ] 钱包签名
- [ ] 确认 B 变 `CLOSED`
- [ ] 点 Withdraw
- [ ] 确认 free USDC 变化
- [ ] 录 2 秒

口播：

> “Entries blocked. Exits stay open.”

---

## 7. 收尾

- [ ] 回 V4-en / footer
- [ ] 停录
- [ ] 原始文件放：

```text
<footage-dir>\
```

---

## 三个调价点，只有这三个

```text
开 B 前     7,000
开 C/D 前   10,000
三笔开完后   9,000
```

其他时间不要调价。

## 关键防错

- B 必须在 7k 开；
- C/D 必须在 10k 开；
- 9k 只能在 3/3 之后；
- 9k 后 C/D 会自动退出，B 必须还在；
- 第 4 笔必须在 300s cooldown 内用 `--gas-limit` 发。
