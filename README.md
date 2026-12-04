# TradeLock

**Discipline by design — an on-chain risk layer that rejects the next open after two losses.**

TradeLock is a working testnet prototype. A vault opens positions through a
controlled test pool; a [Reactive Network](https://reactive.network) contract on
Lasna watches Sepolia events and requests a cross-chain callback; the Sepolia
callback re-validates the live position and price before exiting. No keeper bot,
no off-chain cron — the risk checks run because an on-chain event happened.

The contracts keep their working name **TradeGuard** (`tradeguard/`,
`TradeGuard*`); **TradeLock** is the product name. Everything here is
**testnet-only**: the tokens have no value, the pool is a self-built
V2-compatible test double, and nothing is audited.

[![TradeLock storyboard](media/TradeLock-storyboard.jpg)](media/TradeLock-demo-20261204-bilingual.mp4)

▶ **[Watch the 55.9-second demo](media/TradeLock-demo-20261204-bilingual.mp4)**
(1920×1080, 30 fps, English voice-over, English + Chinese subtitles burned in).
SRT files: [bilingual](media/TradeLock-demo-20261204-bilingual.srt) ·
[English](media/TradeLock-demo-20261204-en.srt).

Current deployment: **`20261204-022816`** (Sepolia + Lasna, 300-second cooldown).
The P3 deployment from 2026-11-28 is kept as historical evidence and is
permanently locked; it is not the instance the console reads.

## Reproduce

Requirements: **Node.js 20+**, npm, and [Foundry](https://book.getfoundry.sh/).

```bash
# 1. contracts — 24 local tests, vendored deps (no submodule init)
cd tradeguard
forge test --summary

# 2. console — source build (optional; site/app is prebuilt)
cd ../frontend
npm install
npm run build

# 3. run the showcase + console
cd ../site
node serve.mjs
```

Open <http://127.0.0.1:8124/>. Run the page through `serve.mjs`: `site/chain.js`
uses the local `/rpc/*` read-only proxy because public RPCs are not guaranteed
to allow browser CORS. Opening the HTML from `file://` does not work (ES modules
need HTTP).

For frontend development: `cd frontend && npm install && npm run dev` →
<http://127.0.0.1:5174/>. Vite proxies `/rpc/*` to the public testnets.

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

The Reactive side subscribes to `PositionOpened`, `PositionClosed` and pool
`Sync` logs. The callback authenticates both the Omni proxy and the Reactive
sender, then re-reads the position and pool state before selling — a stale or
duplicated callback cannot force an exit twice.

## Safety rails（三条基本保护）

| Protection | Where it lives | Test that proves it |
| --- | --- | --- |
| **只在该触发时触发；只认指定地址** | `TradeGuardReactive` subscribes only to the Sepolia Vault and the fixed pool/topic, and validates `chainId` / `contractAddress` / `topic0` / `opCode` / `data.length`; `TradeGuardCallback` validates both the Omni proxy and the Reactive sender; `TradeGuardVault.exitFromCallback` re-checks the 90% / 150% bands | `testSubscriptionsAndAuthentication`, `testReactiveRejectsForeignAndDuplicateSync`, `testPriceReversalSkipsExit` |
| **同一件事不做两次** | The Reactive side dedupes by `keccak(chainId, source, txHash, logIndex)`; after an exit `active=false`, so a repeated callback emits `ExitSkipped` and cannot sell twice | `testReactiveRejectsForeignAndDuplicateSync`, `testRepeatedCallbackSellsOnce` |
| **金额上限** | Fixed `TRADE_USDC = 20e6` per open; at most `MAX_ACTIVE = 16` positions (≤ 320 tUSDC exposure); 3 opens per UTC day; 5 tUSDC daily loss budget; callbacks accept only a `positionId`, never an amount or recipient | `testOpeningAndManualExitSlippage`, `testInsufficientBalanceDailyLimitAndRouterBypass`, `testDailyLossCapAndInKindExit`, `testTwoLossesLockThirdOpen`, `testMaxActivePositionsCapsTotalExposure` |

## Repository layout

```text
tradeguard/          Foundry project: contracts, tests, deploy scripts (vendored deps)
  src/               TradeGuardVault, TradeGuardReactive, TradeGuardCallback, RiskManager, test tokens/pool
  test/              TradeGuard.t.sol — 24 local tests
  script/            Deploy.s.sol (Sepolia + Lasna; hard-stops on other chains)
  scripts/           deploy-demo.ps1 (one-command fresh instance)
deployments/         Deployed addresses, logs and broadcast receipts
  demo/              Latest successful instance: 20261204-022816
frontend/            React/Vite Account / Trade Plan / Position Monitor
site/                Static showcase (P3 five-screen page) + prebuilt console
docs/                Architecture, security matrix, engineering audit, runbooks
evidence/            Historical P3/P4 testnet reports and verification scripts
media/               Demo video, SRTs, storyboard
video/               ARCHIVE: previous 108-second concept film
```

## Current deployment — `20261204-022816`

Deployed 2026-12-04 on Sepolia (11155111) and Lasna (5318007). Cooldown: 300 s.
Full receipts: [`deployments/demo/20261204-022816/`](deployments/demo/20261204-022816/).

| Network | Contract | Address |
| --- | --- | --- |
| Sepolia | tUSDC (valueless) | `0x682F95a08C03BE80e0adc2BC019A763409c7ebF2` |
| Sepolia | tMEME (valueless) | `0x890Cc659c5832EBc22DCC60D330ef20cb79DBB29` |
| Sepolia | V2-compatible test pool | `0x1e0aD595C16931AEE4F9F14808aDdDA16EEA0247` |
| Sepolia | RiskManager | `0x8Fe1796f60d544611daA476E38cbb2DfDF6E20Fc` |
| Sepolia | TradeGuardVault | `0x1c3e5d14224e37967967FAcEE9f72Bd7d4cAEca4` |
| Sepolia | TradeGuardCallback | `0x2CE97682f582cde5430965FC7269590A20301cf0` |
| Lasna | TradeGuardReactive | `0x3010077E0ddcdaDd7C2dBA47e453529F1d9F8083` |
| Sepolia | operator wallet | `0xAFDF23f148BFaA585418F02d1DD120Fd81211C7f` |

The console's committed `.env.production` and `.env.development` point at this
instance. Addresses are required; there is no silent fallback to an older
deployment.

## What the demo records

The 55.9 s recording uses the current instance and a real browser wallet:

1. Plan screen: 20 tUSDC entry, 90% stop / 150% take, 0/3 opens, 0/5 budget, free 100.
2. First open at spot ≈ 0.07; two more opens after the test pool is rebalanced to 0.10.
3. Two losing closes trigger `Locked(2)` and a **300 s cooldown**; the remaining position stays open.
4. A forced third open is rejected on-chain: receipt `status 0`, `LossStreakLock()` — not a disabled button.
5. The surviving position closes after the cooldown, and free USDC is withdrawn (final free `0.716896`).

The pool is a **test harness**, not Uniswap; the price is moved by an admin
`rebalance` call to produce reproducible events. The video labels this.

## Historical evidence — P3 acceptance (2026-11-28)

The five-screen showcase in `site/scroll/v4-en/` documents the earlier P3
deployment. Its `onchain.json` is a historical snapshot; the page labels itself
**P3 SNAPSHOT · 2026-11-28** and falls back to the snapshot when RPC is
unavailable. The old deployment is permanently locked; do not confuse it with
the current 2026-12-04 instance.

Full write-up: [`evidence/P3_FINAL_REPORT.md`](evidence/P3_FINAL_REPORT.md).
All links below are real testnet transactions.

| # | Check | Result | Receipts |
| --- | --- | --- | --- |
| 1 | Independent take-profit callback | Position 1 closed, **+11.682129 tUSDC** | [source](https://sepolia.etherscan.io/tx/0x095a1dd430f1ec5bd302b209cd4c03ed536b6c7427931621e1969ed105416608) → [Lasna](https://lasna.reactscan.net/tx/0xc3ee9f90c67a1e2c9262e233c3745128d96e42cc260441f8c97f2c2ed021242d) → [callback](https://sepolia.etherscan.io/tx/0x011ead4e1357a0d24b64ab561df1d203c52c3cdd0aedd9ff93045dcd133d9795) |
| 2 | First losing position auto-exit | Position 3 closed, **−2.178803 tUSDC** | [source](https://sepolia.etherscan.io/tx/0x6f8d43f0eaf4d20d3bca7e8ae3d7a8dae7eca921697c904dbeb463f5241b9218) → [Lasna](https://lasna.reactscan.net/tx/0xd7bd4d1a288d407fea67751e10b74e0444928ce99d8d54a8a249672445cb7a04) → [callback](https://sepolia.etherscan.io/tx/0xd53db9faa9c50a486cd77320b1dbeac483128bcb8e8f5f88534d0dc7017cf3dc) |
| 3 | Second losing position auto-exit | Position 4 closed, **−2.319821 tUSDC** | same seed → [callback](https://sepolia.etherscan.io/tx/0x19a1708b8c93894199d1515c2df6de1312081e98b2400b6004c8ed98c7e4f351) |
| 4 | Loss-streak rule | P3 deployment: `locked=true` (permanent). Current source: `lockUntil = now + cooldown` | `Locked(2)` in the callback above |
| 5 | Third open rejected on-chain | `status=0`, gas 48,925, `LossStreakLock()` | [failed tx](https://sepolia.etherscan.io/tx/0x0119a5542a200bfecca07dbf8fc6ddaab1e0b3d875b5851b57dd0c70877086c7) |
| 6 | Safe exit while locked | Position 2 closed **+5.215520 tUSDC**, `freeUsdc=0` | [close](https://sepolia.etherscan.io/tx/0xb2293eef94ab75507139c5d0e2c2bf1c98bdf6a3d97c1692d07a2db6c809da18) / [withdraw](https://sepolia.etherscan.io/tx/0x142d9b81ea5edd188f22498afb84b6894e4b0afa72e2a718384416f433e12d05) |

## Frontend

The wallet-facing MVP is in [`frontend/`](frontend/). It reads the Vault,
RiskManager, test pair, token balances, Lasna watch slots and Callback logs
directly from the configured contracts; it does not use mock data.

```bash
cd frontend
npm install
npm run dev      # http://127.0.0.1:5174/
npm run build    # dist/ (base: './')
```

See [`frontend/README.md`](frontend/README.md). `site/app/` is a prebuilt copy
of `frontend/dist/` used by the showcase's console links.

## Showcase site

`site/` is a small static site:

- `site/index.html` redirects to the five-screen page;
- `site/scroll/v4-en/` is the P3 historical showcase;
- `site/app/` is the current console build;
- `site/chain.js` uses the local server's `/rpc/*` read-only proxy;
- `site/scroll/v4-en/assets/orb.mp4` is the local H.264 orb motion (10 s loop);
- `site/scripts/verify-onchain.ps1` re-checks the P3 snapshot with `cast`.

```bash
cd site
node serve.mjs   # http://127.0.0.1:8124/
```

## Fresh demo deploy

After funding a test wallet with Sepolia ETH and Lasna REACT:

```powershell
cd tradeguard
powershell -ExecutionPolicy Bypass -File .\scripts\deploy-demo.ps1 -Cooldown 300
```

The script lists local keystores if `-Account` is omitted, prompts for the
password locally, validates both chain IDs/balances, runs the four deployment
steps, saves receipts under `deployments/demo/<timestamp>/`, and writes
`frontend/.env.production`. It does not store the password and does not
overwrite old deployments.

## Build and test

```bash
git clone https://github.com/jianzhenyuan8-collab/tradelock.git
cd tradelock/tradeguard
forge build
forge test --summary
```

Solidity 0.8.29, Cancun EVM. The local suite is **24/24 passing**; it covers
Omni-style subscriptions, dual callback authentication, two consecutive loss
callbacks, the rejected third open, cooldown expiry, take-profit, duplicate
callbacks, slippage failures and retry, the daily-open limit, the daily
pre-trade loss budget, partial-exit cost basis, token order/decimals, and
in-kind exit. Tests run against mock Omni system/proxy contracts in one local
EVM — they do not substitute for a testnet run.

Current report: [`evidence/P1_P2_TEST_REPORT.md`](evidence/P1_P2_TEST_REPORT.md).
Deployment steps and environment variables: [`docs/TESTNET_RUNBOOK.md`](docs/TESTNET_RUNBOOK.md).

## Scope and limits

- Testnet only. No real USDC, no mainnet funds. Do not reuse these contracts with real money.
- The pool is a self-built V2-compatible double, **not Uniswap**; its admin can
  rebalance reserves with valueless test tokens to produce reproducible price events.
- The 5 tUSDC daily figure is a **pre-trade loss budget**: an open is rejected
  when realised losses plus the planned 2 tUSDC stop would exceed it. Price gaps
  and slippage can still push a realised loss past 5 tUSDC; exits are never
  blocked to enforce the budget.
- 3 opens per UTC day, 20 tUSDC each; two closed losing positions start a
  **cooldown** (test deploy default **300 s**; production recommended 24 h;
  deploy-configurable). The 300 s cooldown does **not** reset the daily loss
  budget.
- Not audited. Hackathon-grade prototype, not production infrastructure.

## When things go wrong（常见故障）

- **Reactive 侧余额用完，自动化会停**：`TradeGuardReactive` 在 Lasna 用 lREACT
  支付 `react()`。余额不足时系统记 `debt`，后续事件不再投递。向
  `0x3010077E0ddcdaDd7C2dBA47e453529F1d9F8083` 转 lREACT 即恢复；停机期间漏掉的
  源事件不会自动补发，等下一次 `Sync`，或由 owner 手动 `closePosition`。
- **目标链回调合约没 ETH**：`TradeGuardCallback` 自己付 callback gas。余额不足时
  回调交易失败，仓位保持 open。向 Sepolia 的
  `0x2CE97682f582cde5430965FC7269590A20301cf0` 转测试 ETH；用官方 Proxy
  `0xAa14d9Cd0f788Ca23d11805986C1d8bd035D23b4` 的 `debt(callback)` 查欠费。失败的
  那一次不会自动重试，等下一次 `Sync` 或手动平仓。
- **目标链动作失败**：`executeExit` 用 `try/catch` 包住 Vault。滑点超过 3%、价格回到
  90%–150% 区间、仓位已平，都只发 `ExitFailed` / `ExitSkipped`，回调交易本身不回滚，
  也不会二次卖出；owner 仍可 `closePosition` / `reducePosition` / `withdrawPositionInKind`。
- **重复或伪造事件**：只接受订阅的 Vault/pool 和固定 topic；同一
  `(chainId, source, txHash, logIndex)` 只处理一次；重复 callback 第二次 `ExitSkipped`。
- **额度用尽**：`DailyOpenLimit` / `DailyLossLimit` 在下一个 UTC 日重置；两连亏进入
  **可配置冷静期**（测试部署 300 s，生产建议 24 h）。冷静期内 `LossStreakLock`
  拒绝新开仓；冷静期结束后下一笔开仓会清零 streak 并恢复。注意：300 s 只解除冷静期，
  **不会重置每日 5 tUSDC 亏损预算**；同一 UTC 日内若预算已用完，仍会被
  `DailyLossLimit` 拒绝。`TooManyPositions` 需要先平掉一个仓位。

## Archive film

`video/final_TradeLock_108s.mp4` — *The Fourth Tap*, 108.1 s, 1920×1080, 30 fps,
16 shots, drawn in code (DrawAI / Remotion). It is a **concept film**, not a
recording of the product; do not present it as the current demo. Credits:
[`video/CREDITS.md`](video/CREDITS.md), QA: [`video/QA.md`](video/QA.md).

## License

Code is [MIT](LICENSE). Third-party libraries and film assets keep their own
licences — see [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) and
[`video/CREDITS.md`](video/CREDITS.md), including the CC-BY music and SFX.
