# TradeGuard frontend (MVP)

Wallet-facing Account / Trade Plan / Position Monitor for the TradeGuard
contracts. It reads the Vault, RiskManager, test pair, token balances, Lasna
watch slots and Callback logs directly from the configured contracts; it does
not use mock data. If the RPC or Lasna read fails, the UI reports the failure
instead of inventing numbers.

## Run

```bash
cd frontend
npm install
npm run dev
```

Open <http://127.0.0.1:5174/>. Development uses the Vite proxy in
`vite.config.js` so the browser stays same-origin; the addresses come from
`.env.development` (committed, public testnet values).

## Build

```bash
cd frontend
npm install
npm run build
```

`vite.config.js` sets `base: './'`, so `dist/` works from any static path. The
committed `.env.production` points at deployment `20261204-022816`; replace the
`VITE_*` addresses (or copy `.env.example`) for your own instance.

To publish the console as part of the showcase site, replace `site/app/` with
`frontend/dist/` after building.

## What it does

- **Account**: connects a browser wallet, shows Vault owner/free USDC/wallet
  USDC, deposits and withdraws only through the Vault. Writes require the
  connected wallet to equal `Vault.owner()`.
- **Trade Plan**: fixed 20 tUSDC entry, 90% stop, 150% take, 3 opens/day,
  5 tUSDC pre-trade loss budget. `openPosition(minMemeOut)` quotes the fixed
  test pair and uses 99% of the quote as the minimum.
- **Position Monitor**: reads every active `positions(id)` from the Vault;
  shows remaining Meme, cost, current spot value, unrealized PnL, 90/150
  thresholds, RiskManager cooldown/lock/counters, Lasna `slotPlusOne` watch
  state, and recent Callback events.
- **No factory**: the current contract has one immutable owner and one Vault.
  The UI shows the configured Vault and does not pretend to create one.

## Current instance

`20261204-022816` — Vault `0x1c3e5d14224e37967967FAcEE9f72Bd7d4cAEca4`,
RiskManager `0x8Fe1796f60d544611daA476E38cbb2DfDF6E20Fc`, cooldown 300 s.
See `deployments/demo/20261204-022816/addresses.json`. The earlier `P3`
deployment is historical and permanently locked; it is not used by the console.

## Boundaries

- Test-only tUSDC/tMEME and an admin-controlled V2-compatible test pool; **not
  Uniswap**.
- Spot price is not a production oracle.
- The Vault cannot control the user's external wallet; it only constrains funds
  inside the Vault and the Vault's single open path.
- Not audited. Hackathon-grade prototype, not production infrastructure.
