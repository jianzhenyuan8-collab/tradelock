# Fresh demo evidence

**P4 deployment: complete. First take-profit: complete. P4 two-loss/cooldown sequence and P5 recording: pending.**

- Deployment evidence: [`P4_DEPLOYMENT.md`](P4_DEPLOYMENT.md)
- Take-profit evidence: [`P4_TAKEPROFIT.md`](P4_TAKEPROFIT.md)
- Addresses: `deployments/demo/20261202-034440/addresses.json`
- Broadcast snapshots: `deployments/demo/20261202-034440/*-broadcast.json`
- Frontend readbacks: `frontend/screenshots/new-demo-1440.png`, `frontend/screenshots/p4-takeprofit-clean.png`
- Cooldown: 300s
- Vault free: 111.682129 tUSDC after position #1; active: 0; Risk `locked=false`

Still to capture with a real wallet:

- `01-deposit` (already funded by deployment; optional)
- `02-open`
- `03-sync-lasna`
- `04-callback`
- `05-loss-a`, `06-loss-b`
- `07-cooldown`
- `08-next-open-while-cooling` — status 0 + `LossStreakLock()`
- `09-existing-close`, `10-withdraw`
- `recording.mp4` — real browser capture, no concept animation

Do not fabricate hashes. The test pool is a TEST HARNESS, not Uniswap.
