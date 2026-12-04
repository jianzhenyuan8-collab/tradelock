# TradeLock console

React + Vite wallet console for the TradeLock / TradeGuard testnet MVP.

## Configuration

Copy `.env.example` to `.env.production` (or set the same `VITE_*` variables in
the build environment). Addresses are intentionally **required**; the app no
longer falls back to an older deployment.

The checked-in `.env.production` points at the public testnet instance:

```text
2026-12-04 testnet deployment
Vault       0x1c3e5d14224e37967967FAcEE9f72Bd7d4cAEca4
RiskManager 0x8Fe1796f60d544611daA476E38cbb2DfDF6E20Fc
```

## Development

```bash
npm install
npm run dev
```

Open <http://127.0.0.1:5174/>.

The Vite dev server proxies read-only RPC calls to Sepolia and Lasna because
public RPCs do not guarantee browser CORS. This proxy is development-only.

## Production build

```bash
npm run build
```

The build is written to `dist/`. The repository's `site/app/` is the built copy
served by `site/serve.mjs` from the parent directory.

## Scope

This is testnet-only. The pool is an administrator-controlled V2 test harness,
not Uniswap; tUSDC/tMEME have no value. The Vault controls only funds inside
itself. Existing positions can close and free USDC can be withdrawn while new
opens are locked.
