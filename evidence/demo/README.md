# Fresh demo evidence

## Current instance (2026-12-04)

- Deployment: [`deployments/demo/20261204-022816/`](../../deployments/demo/20261204-022816/)
- Demo recording: [`media/TradeLock-demo-20261204-bilingual.mp4`](../../media/TradeLock-demo-20261204-bilingual.mp4)
- The recording covers opening, two losses → cooldown, a rejected third open
  (`status 0`), the surviving position's exit, and withdrawal.

## P4 historical (2026-12-02)

**P4 deployment: complete. First take-profit: complete.** The remaining
two-loss/cooldown sequence and the P5 recording were completed later on the
2026-12-04 instance, not on this one.

- Deployment evidence: [`P4_DEPLOYMENT.md`](P4_DEPLOYMENT.md)
- Take-profit evidence: [`P4_TAKEPROFIT.md`](P4_TAKEPROFIT.md)
- Addresses: `deployments/demo/20261202-034440/addresses.json`
- Broadcast snapshots: `deployments/demo/20261202-034440/*-broadcast.json`
- Frontend readbacks: `frontend/screenshots/new-demo-1440.png`, `frontend/screenshots/p4-takeprofit-clean.png`
- Cooldown: 300s
- Vault free: 111.682129 tUSDC after position #1; active: 0; Risk `locked=false`

Do not fabricate hashes. The test pool is a TEST HARNESS, not Uniswap.
