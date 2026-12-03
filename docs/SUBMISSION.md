# DoraHacks submission pack — TradeLock / TradeGuard

Last updated: 2026-12-04 (Asia/Shanghai)

## What this project is

**TradeLock puts a trader's risk plan on-chain and enforces it.** The current
MVP is one fixed plan template:

- 20 tUSDC per entry
- 90% stop / 150% take
- 3 opens per UTC day
- 5 tUSDC daily loss budget
- two consecutive losing final closes → **300-second cooldown**
- existing positions can still close and free USDC can still be withdrawn

It is **not** a strategy engine, not a real DEX, and not a production oracle.
The current price comes from an admin-controlled V2-compatible test pool. The
Vault only controls funds inside it; it cannot control the user's external
wallets.

## What is already real

- Fresh Sepolia/Lasna deployment: `deployments/demo/20261204-022816`
- Full demo sequence recorded against it: opening, two losses → cooldown,
  rejected third open (`status 0`, `LossStreakLock()`), exit after cooldown,
  withdraw
- 55.9-second real screen recording: `media/TradeLock-demo-20261204-bilingual.mp4`
- Real source, Lasna/Callback, exit and duplicate-callback receipts (P3
  historical evidence); Foundry: **24/24 local tests**
- React Account / Trade Plan / Position Monitor reads the new deployment
- Reproducible locally: contracts (`forge test`), frontend (`npm run build`),
  site (`node site/serve.mjs`)

## What to submit in the DoraHacks BUIDL form

Check the exact live form fields; the typical set is:

| Field | What to provide |
| --- | --- |
| Project name | TradeLock (engine: TradeGuard contracts) |
| Tagline | On-chain enforcement for a trader's risk plan |
| Track | Reactive Network / DeFi risk & automation (choose the live track) |
| Logo | use the existing TradeLock/TradeGuard mark or a clean square logo |
| Description | problem, solution, architecture, what is real, limitations, roadmap |
| GitHub | `https://github.com/jianzhenyuan8-collab/tradelock` — push before submitting |
| Demo video | `media/TradeLock-demo-20261204-bilingual.mp4` (55.9 s, bilingual) |
| Live demo | run locally per `README.md`; the repo is the reproducible artifact |
| Contract addresses | Vault, RiskManager, Reactive, Callback, tokens, test pair (see README) |
| Tx evidence | P3 take-profit/losses/cooldown/failed-open receipts in `evidence/`; current demo shown in the recording |
| Team | names, roles, contact/socials |
| Roadmap | plan builder, real oracle, account-level enforcement, multi-user factory |
| License | MIT for code; third-party notices retained |

Do **not** use the old 108-second concept film as the real demo. It is archived
under `video/` and is not the P5 recording.

## 60–90 second demo script

1. **0–10s** — one-line problem + plan: “Your plan in a contract, not a dashboard.”
2. **10–20s** — show the Account/Plan/Monitor frontend and Vault free balance.
3. **20–40s** — open a position; show real tx hash and the Reactive watch.
4. **40–55s** — TEST HARNESS price move → Lasna/Callback → auto exit; label
   “TEST HARNESS, not a real DEX trade.”
5. **55–70s** — two losses → cooldown; force a next open with `--gas-limit`;
   show **status 0 / LossStreakLock** (or `DailyLossLimit`, label the reason
   exactly).
6. **70–85s** — existing position closes while cooling; withdraw.
7. **85–90s** — boundary: Vault funds only; external wallets are not
   controlled; real oracle/Safe are next.

## Required before submitting

- [x] Push local commits to GitHub.
- [x] Capture the two-loss/cooldown/rejected-open/exit sequence.
- [x] Record the real 55.9 s screen video (no concept footage).
- [x] Provide a reproducible local run path in `README.md`.
- [ ] Fill the DoraHacks form and attach screenshots/links.

## Honest limitations to state

- Fixed plan template; user-defined plan is not implemented yet.
- Admin-controlled test pool; spot price; not production TWAP/oracle.
- Test tokens only; no real USDC.
- Vault cannot control the owner's external wallet.
- No account-level Safe/ERC-4337 enforcement yet.
- No multi-user factory; single owner/Vault.
- Local tests are not a new chain proof; old deployment evidence is historical.
