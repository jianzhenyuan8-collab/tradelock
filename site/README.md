# TradeLock static site

This folder is the runnable showcase + console bundle.

## Run

```bash
cd site
node serve.mjs
```

Open:

- <http://127.0.0.1:8124/> 鈥?redirects to the five-screen showcase
- <http://127.0.0.1:8124/scroll/v4-en/> 鈥?English showcase
- <http://127.0.0.1:8124/app/> 鈥?React console

`serve.mjs` also exposes the read-only `/rpc/sepolia` and `/rpc/lasna` proxy.
The showcase needs it because public RPCs do not guarantee browser CORS; this
is the only reason a Node process is required.

## Read-only verifier

The showcase's Verify chapter runs:

```text
cd site
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/verify-onchain.ps1
```

It needs Foundry's `cast` on PATH. It only calls `eth_call` and
`eth_getTransactionReceipt`; it never signs or broadcasts.

## Historical note

`scroll/v4-en/` is the **P3 historical showcase** (`onchain.json`, November 2026)
and is labeled as such in the page copy. The current deployment is served by
`/app/` and is configured in `frontend/.env.production`.

## Layout

```text
site/
鈹溾攢 chain.js
鈹溾攢 onchain.json
鈹溾攢 serve.mjs
鈹溾攢 scripts/verify-onchain.ps1
鈹溾攢 app/                    # built React console
鈹斺攢 scroll/v4-en/           # five-screen showcase
```

