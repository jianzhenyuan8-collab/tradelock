# Fresh demo evidence

**P4 deployment: complete (2026-12-02). P4 transaction sequence and P5 recording: pending.**

- Deployment evidence: [`P4_DEPLOYMENT.md`](P4_DEPLOYMENT.md)
- Addresses: `deployments/demo/20261202-034440/addresses.json`
- Broadcast snapshots: `deployments/demo/20261202-034440/*-broadcast.json`
- Frontend readback: `frontend/screenshots/new-demo-1440.png`
- Cooldown: 300s
- Vault free: 100 tUSDC; active: 0; Risk `locked=false`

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
