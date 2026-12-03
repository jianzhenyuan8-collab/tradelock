# TradeLock site

Static showcase and console bundle. No build step is required to view the site.

```text
index.html          redirects to scroll/v4-en/
chain.js            read-only on-chain client (direct public RPC, CORS)
serve.mjs           optional static server (also exposes /rpc/* read-only proxy)
scroll/v4-en/       five-screen P3 historical showcase
app/                prebuilt React console (copy of frontend/dist)
scripts/            verify-onchain.ps1 — read-only receipt check
```

## Run

```bash
cd site
node serve.mjs
```

Open <http://127.0.0.1:8124/>. `serve.mjs` is only a convenience: the page also
works from any static HTTP server because `chain.js` talks to the public RPCs
directly. Opening `index.html` from `file://` does not work (ES modules and
`fetch` need HTTP).

## Live reads and the snapshot

`scroll/v4-en/` is the **P3 historical showcase** (2026-11-28). Its
`onchain.json` is the acceptance snapshot. When the RPC is reachable the page
cross-checks that snapshot against the old contracts and labels the result;
when it is not, the page falls back to the snapshot and says so.

The current deployment (20261204-022816) is shown by the React console in
`app/`, not by the P3 showcase.

## Optional RPC override

To use a private endpoint or the bundled proxy, define this before `app.js`
loads:

```html
<script>window.TRADELOCK_RPC = { sepolia: '/rpc/sepolia', lasna: '/rpc/lasna' };</script>
```

## Verify receipts

```powershell
cd site
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/verify-onchain.ps1
```

Requires Foundry's `cast`. The script reads `scroll/v4-en/onchain.json` and
exits 0 only when every expected value and receipt matches. It never signs.
