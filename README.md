# TradeLock

**Discipline by design — an on-chain risk layer that can stop the fourth tap.**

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
    C->>V: onSwapRisk(...)
    V->>V: re-check position, spot price, slippage
    V->>P: sell tMEME -> tUSDC (auto exit)
```

The Reactive side subscribes to `PositionOpened`, `PositionClosed` and pool `Sync` logs. The
callback authenticates both the Omni proxy and the Reactive sender, then re-reads the position and
pool state before selling — a stale or duplicated callback cannot force an exit twice.

## What is in this repository

```
tradeguard/          Foundry project: contracts, tests, deploy scripts (vendored deps, no submodules)
  src/               TradeGuardVault, TradeGuardReactive, TradeGuardCallback, RiskManager, test tokens/pool
  test/              TradeGuard.t.sol — 13 local tests
  script/            Deploy.s.sol (Sepolia + Lasna, hard-stops on other chains)
deployments/         Deployed addresses and binding parameters
docs/                P0 security/API audit, testnet runbook
evidence/            Local test report and P3 on-chain acceptance reports + verification scripts
video/               108 s concept film, poster, subtitles, QA record, credits
```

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
| 4 | Loss-streak lock armed | `locked=true`, `consecutiveLosses=2`, `lossToday=4498624` | `Locked(2)` in callback above |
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

Solidity 0.8.29, Cancun EVM. The local suite is **13/13 passing**; it covers Omni-style
subscriptions, dual callback authentication, two consecutive loss callbacks, the rejected third
open, take-profit, duplicate callbacks, slippage failures, the daily-open limit, the daily
pre-trade loss budget, and in-kind exit. Tests run against mock Omni system/proxy contracts in one
local EVM — they do not substitute for a testnet run.

Deployment steps and required environment variables are in
[`docs/TESTNET_RUNBOOK.md`](docs/TESTNET_RUNBOOK.md); the deploy script refuses any chain other
than Sepolia or Lasna.

## The film

`video/final_TradeLock_108s.mp4` — *The Fourth Tap*, 108.1 s, 1920×1080, 30 fps, 16 shots.
Every frame is drawn in code (DrawAI / Remotion scene project); there is no stock footage and no
recorded product UI. The narration is a single unmodified VO track; loudness is −16.0 LUFS-I,
true peak −3.1 dBTP. QA record: [`video/QA.md`](video/QA.md); music, SFX and voice credits:
[`video/CREDITS.md`](video/CREDITS.md).

**Truth boundary.** The 3:12 AM / $5,000 → $4,400 opening is a scenario simulation and is labelled
as such in the film. Only the receipts in the table above are presented as on-chain facts. The
bilingual cut's evidence act uses `SAMPLE` identifiers (labelled on screen) and is not the
receipt-accurate master. The film's "discipline lock" frame stays `PENDING` by design: what the
testnet run proves is automatic exit plus a loss-streak lock that blocks *new positions* — not
click-level blocking of a real brokerage app.

## Scope and limits

- Testnet only. No real USDC, no mainnet funds. Do not reuse these contracts with real money.
- The pool is a self-built V2-compatible double, **not Uniswap**; its admin can rebalance reserves
  with valueless test tokens to produce reproducible price events.
- The 5 tUSDC daily figure is a **pre-trade loss budget**: an open is rejected when realised losses
  plus the planned 2 tUSDC stop would exceed it. Price gaps and slippage can still push a realised
  loss past 5 tUSDC; exits are never blocked to enforce the budget.
- 3 opens per UTC day, 20 tUSDC each; two closed losing positions permanently block new opens.
- Not audited. This is a hackathon-grade prototype, not production infrastructure.

## License

Code is [MIT](LICENSE). Third-party libraries and film assets keep their own licences — see
[`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) and [`video/CREDITS.md`](video/CREDITS.md),
including the CC-BY music and SFX.
