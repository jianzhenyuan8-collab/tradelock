# 今天拍摄任务清单（2026-12-03）

目标：录一条 **60–90 秒真实屏幕 Demo**，证明：

> 新开仓被链上拒绝，旧仓位仍然可以退出。

不要用概念片、旧实例 status 0 或 UI 按钮变灰代替真实交易。

---

## 0. 开始前 15 分钟：只检查，不签交易

- [ ] 8124 服务在跑：
  - 展示页 <http://127.0.0.1:8124/scroll/v4/>
  - 钱包 <http://127.0.0.1:8124/app/>
- [ ] `/app` 显示新 UTC 日：
  - Daily opens **0 / 3**
  - Loss budget **0.00 / 5**
  - Opens left **3**
  - Vault free **94.02**
  - active **0**
- [ ] 钱包连的是 Sepolia，地址是 owner：
  - `0xAFDF23f148BFaA585418F02d1DD120Fd81211C7f`
- [ ] 页面显示 `OWNER`，Open 按钮可用
- [ ] 准备终端：
  ```powershell
  $env:TRADEGUARD_SEPOLIA_RPC='https://ethereum-sepolia-rpc.publicnode.com'
  ```
- [ ] 打开 Etherscan / Reactscan 两个标签页
- [ ] OBS/录屏软件 1440×900 或 1920×1080，终端字体放大
- [ ] 关闭聊天侧栏、通知、无关窗口
- [ ] 准备一个 `tx.txt` 记录 hash

**不要做 B/C/D 彩排**：会消耗今天的 3 次开仓和亏损预算。  
只点页面、看文案，不签交易。

---

## 1. 录开场（5 分钟）

- [ ] 开录
- [ ] V4 事件流页停 3–5 秒
- [ ] 点右上 `Vault 控制台`
- [ ] Account / Plan 停 5–8 秒
- [ ] 口播：
  > “Traders don't need another dashboard. They need a plan they can't break in the moment.”

---

## 2. 开 B（保留仓）

- [ ] 测试池调到 **7,000 / 100,000**：
  ```powershell
  cast send 0xDFa429BeEc30231FE7ef7F62f2b0fd6FB27C6524 `
    'rebalance(uint112,uint112)' `
    7000000000 100000000000000000000000 `
    --account reactive-bounce-test `
    --rpc-url $env:TRADEGUARD_SEPOLIA_RPC
  ```
- [ ] 回 app，点 `Open 20 tUSDC position`
- [ ] 钱包签名
- [ ] 等确认
- [ ] 记录 B 的 open tx hash
- [ ] 确认 Position 出现，watch slot 正常

---

## 3. 开 C / D（用满 3/3）

- [ ] 测试池调到 **10,000 / 100,000**：
  ```powershell
  cast send 0xDFa429BeEc30231FE7ef7F62f2b0fd6FB27C6524 `
    'rebalance(uint112,uint112)' `
    10000000000 100000000000000000000000 `
    --account reactive-bounce-test `
    --rpc-url $env:TRADEGUARD_SEPOLIA_RPC
  ```
- [ ] 在 app 连开两笔
- [ ] 钱包签名两次
- [ ] 确认：
  - Daily opens **3 / 3**
  - 3 个 active positions
- [ ] 记录 C、D 的 open tx hashes

---

## 4. 触发 9k：C/D 自动止损

- [ ] 确认 B 仍然 active
- [ ] 执行：
  ```powershell
  cast send 0xDFa429BeEc30231FE7ef7F62f2b0fd6FB27C6524 `
    'rebalance(uint112,uint112)' `
    9000000000 100000000000000000000000 `
    --account reactive-bounce-test `
    --rpc-url $env:TRADEGUARD_SEPOLIA_RPC
  ```
- [ ] 回 app 等 C/D 自动退出
- [ ] 确认：
  - C/D 变成 CLOSED
  - B 仍然 active
  - consecutive losses **2**
  - locked **true**
  - cooldown 剩余时间出现
- [ ] 记录 callback hashes

口播：
> “Price moves. Lasna Reactive sees the event; the callback comes back to Sepolia; the Vault exits C and D. B stays open.”

必须说：
> “This pool is a TEST HARNESS, not a real DEX.”

---

## 5. 300 秒内：真实 status 0

**这步要在冷静期内完成，过时就没有 LossStreakLock。**

- [ ] 开新 terminal，强制发第 4 笔：
  ```powershell
  cast send 0x3b69D229Ea949830711fFaC3e196418B8558E77E `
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
- [ ] Etherscan 打开该 hash，放大 status 和 `LossStreakLock`
- [ ] 记录 hash

口播：
> “This is not a disabled button. This is a rejected transaction: status zero, LossStreakLock.”

---

## 6. 别错过：关闭 B + 提款

- [ ] 在冷静期结束前，回 app
- [ ] 点 B 的 `Close at market`
- [ ] 钱包签名
- [ ] 等确认
- [ ] 确认 B 变成 CLOSED
- [ ] 点 Withdraw，提出空闲 USDC
- [ ] 确认 free USDC 变化
- [ ] 记录 close / withdraw hash

口播：
> “The new entry is frozen, but B can still close, and free USDC can still be withdrawn. Block entries, not exits.”

---

## 7. 录结尾（2 分钟）

- [ ] 回 footer / 或 V4
- [ ] 口播：
  > “Today this is Vault-level enforcement on a test harness. Next: real oracle, user-defined plans, and Safe / 4337 for account-level enforcement.”
- [ ] 最后一句：
  > “TradeLock — the plan is the contract.”
- [ ] 停止录制

---

## 8. 证据归档（10 分钟）

- [ ] 把以下 hash 写进 `evidence/demo/P4_SEQUENCE_20261203.md`：
  - B open
  - C/D open
  - 9k rebalance
  - C/D callback
  - failed 4th open status 0
  - B close
  - withdraw
- [ ] 截图：
  - 3/3 + cooldown
  - status 0
  - B closed while lock
- [ ] 保存录屏原文件，不要只留剪辑版

---

## 9. 剪辑（30–45 分钟）

- [ ] 60–90 秒，不要超过 90
- [ ] 开头 7 秒内出现“plan on-chain”或“new open rejected”
- [ ] 保留：
  - 3/3
  - C/D 自动退出
  - cooldown
  - status 0
  - B 关闭
- [ ] 字幕标注 `TEST HARNESS / TESTNET ONLY`
- [ ] 结尾保留边界，不要宣称生产级
- [ ] 导出 1080p MP4

---

## 10. 提交（15 分钟）

- [ ] 上传视频
- [ ] 填 DoraHacks
- [ ] 放：
  - V4 展示页
  - `/app` 链接
  - 合约地址
  - 关键 tx hashes
  - 已知限制
- [ ] GitHub 本地 commits 记得 push
- [ ] 最后看一遍：没有私钥/密码入镜，没有旧概念片，没有把按钮变灰当失败交易

---

## 失败时的规则

- C/D 没跑成：**不要剪辑出“两连亏”**；
- 错过 300 秒：**不要伪造 status 0**；等下一 UTC 日或部署新实例；
- B 被 9k 误触发：重新跑一轮，或换新实例；
- 任何失败交易：保留 hash 和 receipt，不掩盖。

## 一句话

**今天只做一条真实序列：B 保留 → C/D 两连亏 → cooldown → status 0 → B 平仓。**
