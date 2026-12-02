# TradeLock

**Discipline by design — an on-chain risk layer that rejects the next open after two losses.**

TradeLock is a concept and a working testnet prototype. A vault opens leveraged-style positions
through a controlled test pool; a [Reactive Network](https://reactive.network) contract on Lasna
watches the Sepolia events and requests a cross-chain callback; the Sepolia callback re-validates
the live position and price before exiting. No keeper bot, no off-chain cron — the risk checks run
because an on-chain event happened.

The contracts keep their working name **TradeGuard** (`tradeguard/`, `TradeGuard*`); **TradeLock**
is the product and film name. Everything here is **testnet-only**: the tokens have no value, the
pool is a self-built V2-compatible test double, and nothing is audited.

[![TradeLock — The Fourth Tap](video/poster.png)](video/final_TradeLock_108s.mp4)

▶ **[Watch the 108-second film](video/final_TradeLock_108s.mp4)** (1920×1080, 30 fps, English VO,
burned-in English captions; Chinese subtitles in `video/captions.zh.srt`).

A **bilingual cut** (Chinese and English burned in) is also included:
[`video/final_TradeLock_108s_bilingual.mp4`](video/final_TradeLock_108s_bilingual.mp4), with the
matching [`final_TradeLock_108s_bilingual.srt`](video/final_TradeLock_108s_bilingual.srt). Its
evidence act uses on-screen `SAMPLE` identifiers instead of the real receipts (see
[`video/CREDITS.md`](video/CREDITS.md)), so it is a presentation variant — the cut above is the
receipt-accurate master.

## How it works

```mermaid
sequenceDiagram
    autonumber
    participant T as Trader
    participant V as TradeGuardVault (Sepolia)
    participant P as V2-compatible test pool (Sepolia)
    participant R as TradeGuardReactive (Lasna)
    participant C as TradeGuardCallback (Sepolia)

    T->>V: openPosition(minMemeOut)
    V->>P: swap 20 tUSDC -> tMEME
    P-->>R: Sync / PositionOpened event
    R->>C: Omni callback (requestCallbackV_1_0)
    C->>V: executeExit(address(0), positionId)
    V->>V: re-check position, spot price, slippage
    V->>P: sell tMEME -> tUSDC (auto exit)
```

The Reactive side subscribes to `PositionOpened`, `PositionClosed` and pool `Sync` logs. The
callback authenticates both the Omni proxy and the Reactive sender, then re-reads the position and
pool state before selling — a stale or duplicated callback cannot force an exit twice.

## Safety rails（三条基本保护）

| Protection | Where it lives | Test that proves it |
| --- | --- | --- |
| **只在该触发时触发；只认指定地址** | `TradeGuardReactive` 只订阅 Sepolia 的 Vault 与固定 pool/topic，并校验 `chainId` / `contractAddress` / `topic0` / `opCode` / `data.length`；`TradeGuardCallback` 同时校验 Omni Proxy 与 Reactive sender；`TradeGuardVault.exitFromCallback` 再查 90% / 150% 阈值 | `testSubscriptionsAndAuthentication`、`testReactiveRejectsForeignAndDuplicateSync`、`testPriceReversalSkipsExit` |
| **同一件事不做两次** | Reactive 用 `processedLog[keccak(chainId, source, txHash, logIndex)]` 去重；Vault 平仓后 `active=false`，重复 callback 走 `ExitSkipped`，不会二次卖出 | `testReactiveRejectsForeignAndDuplicateSync`、`testRepeatedCallbackSellsOnce` |
| **金额上限** | 单次开仓固定 `TRADE_USDC = 20e6`；同时最多 `MAX_ACTIVE = 16` 个仓位（敞口 ≤ 320 tUSDC）；每天最多 3 次（≤ 60 tUSDC）；日亏损预算 5 tUSDC；callback 只接受 `positionId`，不能指定金额或收款地址 | `testOpeningAndManualExitSlippage`、`testInsufficientBalanceDailyLimitAndRouterBypass`、`testDailyLossCapAndInKindExit`、`testTwoLossesLockThirdOpen`、`testMaxActivePositionsCapsTotalExposure` |

## What is in this repository

```
tradeguard/          Foundry project: contracts, tests, deploy scripts (vendored deps, no submodules)
  src/               TradeGuardVault, TradeGuardReactive, TradeGuardCallback, RiskManager, test tokens/pool
  test/              TradeGuard.t.sol — 24 local tests after P1/P2/cooldown
  script/            Deploy.s.sol (Sepolia + Lasna, hard-stops on other chains)
deployments/         Deployed addresses and binding parameters
  demo/              Fresh demo deployment template — PENDING signing key
docs/                Engineering audit, security matrix, architecture, runbooks
evidence/            Local test reports and P3 on-chain acceptance reports + verification scripts
  demo/              Fresh demo evidence checklist — PENDING
frontend/            React/Vite Account / Trade Plan / Position Monitor
PHASE_STATUS.md      Current phase and blockers
video/               ARCHIVE: previous concept film, not the P5 real recording
```

## Frontend (P3)

The wallet-facing MVP is in [`frontend/`](frontend/). It reads the Vault, RiskManager, test pair, token balances, Lasna watch slots and Callback logs directly from the configured contracts; it does not use mock data.

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
# open http://127.0.0.1:5174/
```

Default addresses point at the existing **locked** deployment, so the page shows `LOCKED`, `3/3` opens and `0` active positions. Replace the `VITE_*` addresses after a fresh deployment. Write actions require the connected wallet to equal `Vault.owner()`; a fresh demo needs a new owner key.

Screenshots: [`frontend/screenshots/account-1440.png`](frontend/screenshots/account-1440.png), [`account-390.png`](frontend/screenshots/account-390.png).

## Fresh demo deploy (one command)

After funding a test wallet with Sepolia ETH and Lasna REACT:

```powershell
cd "D:\IT\project\Reactive Builder Camp\.tmp\tradelock-publish\tradeguard"
powershell -ExecutionPolicy Bypass -File .\scripts\deploy-demo.ps1 -Cooldown 300
```

The script lists local keystores if `-Account` is omitted, prompts for the password locally, validates both chain IDs/balances, runs the four deployment steps, saves receipts under `deployments/demo/<timestamp>/`, and writes `frontend/.env.production`. It does not store the password and does not overwrite old deployments.

## Fresh demo status (P4/P5)

- A fresh instance is deployed: **20261202-034440**; Vault `0x3b69D229Ea949830711fFaC3e196418B8558E77E`; after position #1 take-profit, free 111.682129 tUSDC; position #1 realized +11.682129.
- Two losing positions have also auto-closed; see [`evidence/demo/P4_TAKEPROFIT.md`](evidence/demo/P4_TAKEPROFIT.md) and the latest readback.
- Full addresses/readback: [`evidence/demo/P4_DEPLOYMENT.md`](evidence/demo/P4_DEPLOYMENT.md).
- Showcase (old read-only five-screen proof): `http://127.0.0.1:8124/scroll/v3/`
- New app (Account / Plan / Monitor): `http://127.0.0.1:8124/app/`; the showcase topbar/home links to it.
- Submission checklist: [`docs/SUBMISSION.md`](docs/SUBMISSION.md).
- The P4 retained-position/cooldown/exit sequence and P5 real recording are still pending.
- The previous film is concept/animation and must not be presented as the new real recording.


## Deployed on testnets (valueless assets)

| Network | Contract | Address |
| --- | --- | --- |
| Sepolia | tUSDC (valueless) | `0xE7734D7812a6A44A8F50656F7fAC7d24E9eA880b` |
| Sepolia | tMEME (valueless) | `0x3010077E0ddcdaDd7C2dBA47e453529F1d9F8083` |
| Sepolia | V2-compatible test pool | `0x310ec3712542f47b3dc0FCf28203329d754cc041` |
| Sepolia | RiskManager | `0x8a8DD298F0167b368792E98D710b2E5ecC1f84AE` |
| Sepolia | TradeGuardVault | `0x6006d3a6a3fd973A01665374797498615F90FC49` |
| Sepolia | TradeGuardCallback | `0x079B95Ed4721fCAccB327d71a4fa51FcCed5A080` |
| Lasna | TradeGuardReactive | `0x87CAb0b71dbE4514e9232a2494fC1B2fb9de24dF` |
| Sepolia | operator wallet | `0xAFDF23f148BFaA585418F02d1DD120Fd81211C7f` |

## What was actually verified on-chain (6/6)

Full write-up and read-backs: [`evidence/P3_FINAL_REPORT.md`](evidence/P3_FINAL_REPORT.md).
All links below are real testnet transactions.

| # | Check | Result | Receipts |
| --- | --- | --- | --- |
| 1 | Independent take-profit callback | Position 1 closed, **+11.682129 tUSDC** | [source](https://sepolia.etherscan.io/tx/0x095a1dd430f1ec5bd302b209cd4c03ed536b6c7427931621e1969ed105416608) → [Lasna](https://lasna.reactscan.net/tx/0xc3ee9f90c67a1e2c9262e233c3745128d96e42cc260441f8c97f2c2ed021242d) → [callback](https://sepolia.etherscan.io/tx/0x011ead4e1357a0d24b64ab561df1d203c52c3cdd0aedd9ff93045dcd133d9795) |
| 2 | First losing position auto-exit | Position 3 closed, **−2.178803 tUSDC** | [source](https://sepolia.etherscan.io/tx/0x6f8d43f0eaf4d20d3bca7e8ae3d7a8dae7eca921697c904dbeb463f5241b9218) → [Lasna](https://lasna.reactscan.net/tx/0xd7bd4d1a288d407fea67751e10b74e0444928ce99d8d54a8a249672445cb7a04) → [callback](https://sepolia.etherscan.io/tx/0xd53db9faa9c50a486cd77320b1dbeac483128bcb8e8f5f88534d0dc7017cf3dc) |
| 3 | Second losing position auto-exit | Position 4 closed, **−2.319821 tUSDC** | same seed → [callback](https://sepolia.etherscan.io/tx/0x19a1708b8c93894199d1515c2df6de1312081e98b2400b6004c8ed98c7e4f351) |
| 4 | Loss-streak cooldown armed | old deployment `locked=true`; new source `lockUntil = now + cooldown` | `Locked(2)` in callback above; old deployment is historical |
| 5 | Third open rejected on-chain | `status=0`, gas 48,925, `LossStreakLock()` | [failed tx](https://sepolia.etherscan.io/tx/0x0119a5542a200bfecca07dbf8fc6ddaab1e0b3d875b5851b57dd0c70877086c7) |
| 6 | Safe exit while locked | Position 2 closed **+5.215520 tUSDC**, `freeUsdc=0` | [close](https://sepolia.etherscan.io/tx/0xb2293eef94ab75507139c5d0e2c2bf1c98bdf6a3d97c1692d07a2db6c809da18) / [withdraw](https://sepolia.etherscan.io/tx/0x142d9b81ea5edd188f22498afb84b6894e4b0afa72e2a718384416f433e12d05) |

## Build and test

Requires [Foundry](https://book.getfoundry.sh/). Dependencies are vendored, so no submodule init
is needed.

```bash
git clone https://github.com/jianzhenyuan8-collab/tradelock.git
cd tradelock/tradeguard
forge build
forge test --summary
```

Solidity 0.8.29, Cancun EVM. The local suite is **24/24 passing** after P1/P2 plus the cooldown change; it covers Omni-style
subscriptions, dual callback authentication, two consecutive loss callbacks, the rejected third
open, cooldown expiry, take-profit, duplicate callbacks, slippage failures and retry, the daily-open limit, the daily
pre-trade loss budget, partial-exit cost basis, token order/decimals, and in-kind exit. Tests run
against mock Omni system/proxy contracts in one local EVM — they do not substitute for a testnet run.

Current report: [`evidence/P1_P2_TEST_REPORT.md`](evidence/P1_P2_TEST_REPORT.md). The older
`evidence/forge-test.png` is the historical 14-test baseline, not the current 24-test run.

Deployment steps and required environment variables are in
[`docs/TESTNET_RUNBOOK.md`](docs/TESTNET_RUNBOOK.md); the deploy script refuses any chain other
than Sepolia or Lasna.

## The film (archive)

`video/final_TradeLock_108s.mp4` — *The Fourth Tap*, 108.1 s, 1920×1080, 30 fps, 16 shots.
Every frame is drawn in code (DrawAI / Remotion scene project); there is no stock footage and no
recorded product UI. The narration is a single unmodified VO track; loudness is −16.0 LUFS-I,
true peak −3.1 dBTP. QA record: [`video/QA.md`](video/QA.md); music, SFX and voice credits:
[`video/CREDITS.md`](video/CREDITS.md).

**Archive only.** This is the previous concept film, not the P5 real recording. Do not use it as
the demo for DoraHacks or claim it shows a live user flow. P5 requires a real browser/wallet
recording after the fresh P4 deployment.

**Truth boundary.** The 3:12 AM / $5,000 → $4,400 opening is a scenario simulation and is labelled
as such in the film. Only the receipts in the table above are presented as on-chain facts. The
bilingual cut's evidence act uses `SAMPLE` identifiers (labelled on screen) and is not the
receipt-accurate master. The film's "discipline lock" frame stays `PENDING` by design: what the
testnet run proves is automatic exit plus a loss-streak lock that blocks *new positions* — not
click-level blocking of a real brokerage app.

## 出问题怎么办（When things go wrong）

- **Reactive 侧余额用完，自动化会停**：`TradeGuardReactive` 在 Lasna 用 lREACT 支付 `react()`。余额不足时系统记 `debt`，后续事件不再投递，等于自动停。向 `0x87CAb0b71dbE4514e9232a2494fC1B2fb9de24dF` 转 lREACT 即恢复；停机期间漏掉的源事件不会自动补发，等下一次 `Sync`，或由 owner 手动 `closePosition`。
- **目标链回调合约没 ETH**：`TradeGuardCallback` 自己付 callback gas。余额不足时回调交易失败，仓位保持 open。向 Sepolia 的 `0x079B95Ed4721fCAccB327d71a4fa51FcCed5A080` 转测试 ETH；用官方 Proxy `0xAa14d9Cd0f788Ca23d11805986C1d8bd035D23b4` 的 `debt(callback)` 查欠费。失败的那一次不会自动重试，等下一次 `Sync` 或手动平仓。
- **目标链动作失败**：`executeExit` 用 `try/catch` 包住 Vault。滑点超过 3%、价格回到 90%–150% 区间、仓位已平，都只发 `ExitFailed` / `ExitSkipped`，回调交易本身不回滚，也不会二次卖出；owner 仍可 `closePosition` / `reducePosition` / `withdrawPositionInKind`。
- **重复或伪造事件**：只接受订阅的 Vault/pool 和固定 topic；同一 `(chainId, source, txHash, logIndex)` 只处理一次；重复 callback 第二次 `ExitSkipped`。见 `testReactiveRejectsForeignAndDuplicateSync`、`testRepeatedCallbackSellsOnce`。
- **额度用尽**：`DailyOpenLimit` / `DailyLossLimit` 在下一个 UTC 日重置；两连亏进入 **可配置冷静期**（生产建议 24h，测试部署默认 300s），冷静期内 `LossStreakLock` 拒绝新开仓，冷静期结束后下一笔开仓会清零 streak 并恢复；旧部署是永久锁定，不能复用。注意：300s 只解除冷静期，**不会重置每日 5 tUSDC 亏损预算**；同一 UTC 日内若预算已用完，仍会被 `DailyLossLimit` 拒绝。`TooManyPositions` 需要先平掉一个仓位。

## Scope and limits

- Testnet only. No real USDC, no mainnet funds. Do not reuse these contracts with real money.
- The pool is a self-built V2-compatible double, **not Uniswap**; its admin can rebalance reserves
  with valueless test tokens to produce reproducible price events.
- The 5 tUSDC daily figure is a **pre-trade loss budget**: an open is rejected when realised losses
  plus the planned 2 tUSDC stop would exceed it. Price gaps and slippage can still push a realised
  loss past 5 tUSDC; exits are never blocked to enforce the budget.
- 3 opens per UTC day, 20 tUSDC each; two closed losing positions start a **cooldown** (test deploy default **300s**, production recommended 24h, deploy-configurable; old deployment is permanently locked).
- Not audited. This is a hackathon-grade prototype, not production infrastructure.

## License

Code is [MIT](LICENSE). Third-party libraries and film assets keep their own licences — see
[`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) and [`video/CREDITS.md`](video/CREDITS.md),
including the CC-BY music and SFX.
