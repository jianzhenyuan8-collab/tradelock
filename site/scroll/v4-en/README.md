# TradeLock V4 showcase

Five-screen English product showcase: gate, positions, Reactive event flow,
on-chain evidence, and terminal verification.

This is the **P3 historical snapshot** from November 2026. It is intentionally
kept separate from the live console so the old receipts and the current
2026-12-04 deployment are not mixed.

Run it through the parent server:

```bash
cd site
node serve.mjs
```

Then open <http://127.0.0.1:8124/scroll/v4-en/>.

The page imports `../../chain.js`; do not copy this folder out of `site/`
without also copying `site/chain.js` and preserving the relative layout.
