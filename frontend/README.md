# TradeGuard Frontend (MVP)

Minimal React + Vite frontend for the existing single-user TradeGuard deployment. It is intentionally not the read-only V3 proof page: this is the wallet-facing Account / Trade Plan / Position Monitor surface.

## Run

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

Open <http://127.0.0.1:5174/>. Development uses `vite.config.js` to proxy Sepolia/Lasna RPC and avoid browser CORS.

Production:

```powershell
copy .env.example .env.production
# edit VITE_* addresses and absolute RPC URLs
npm.cmd run build
```

## What it does

- **Account**: connects a browser wallet, shows Vault owner/free USDC/wallet USDC, deposits and withdraws only through the Vault. All writes require the connected wallet to equal `Vault.owner()`.
- **Trade Plan**: fixed 20 tUSDC entry, 90% stop, 150% take, 3 opens/day, 5 tUSDC budget. `openPosition(minMemeOut)` quotes the fixed test pair and uses 99% of the quote as the minimum.
- **Position Monitor**: reads every active `positions(id)` directly from the Vault; shows remaining Meme, cost, current spot value, unrealized PnL, 90/150 thresholds, RiskManager cooldown/lock/counters, Lasna `slotPlusOne` watch state, and recent Callback events.
- **No mock data**: if the RPC or Lasna read fails, the UI reports the failure instead of inventing numbers.
- **No factory**: the current contract has one immutable owner and one Vault. The UI shows the configured Vault and does not pretend to create one.

## Fresh instance

The one-click deploy script writes `frontend/.env.production` and `frontend/.env.local` for the new instance. The latest deployed instance is `20261202-034440`; see `../evidence/demo/P4_DEPLOYMENT.md`.

## Important boundaries

- Test-only tUSDC/tMEME and an admin-controlled V2-compatible test pool; **not Uniswap**.
- Spot price is not a production oracle.
- The Vault cannot control the user's external wallet; it only constrains funds inside the Vault and the Vault's single open path.
- The existing deployment is permanently locked and has `freeUsdc = 0`; a fresh demo needs a new deployment and updated VITE_* addresses. The new source uses a 24h default cooldown (deploy-configurable).

## Environment

See `.env.example`. The default addresses point at the existing locked demo so the read-only state can be inspected. Replace them after a fresh deployment. `VITE_FROM_BLOCK` controls the Callback log range.
