# Fresh demo deployment — status

**Status: BLOCKED — not deployed.** No new addresses are invented. The existing deployment under `deployments/` remains the only real deployment.

The workspace has no signing key/password for a new instance. The operator should follow `docs/DEMO_RUNBOOK.md`, then replace the placeholders below with actual broadcast receipts. The new RiskManager constructor takes a cooldown; the deploy script defaults to **300 seconds** for the current test phase; production should set `TRADEGUARD_COOLDOWN=86400` (24h).

| Field | Value |
| --- | --- |
| Deployer (public) | PENDING |
| Sepolia chain / block | 11155111 / PENDING |
| TEST_USDC | PENDING |
| TEST_MEME | PENDING |
| TEST_V2_PAIR | PENDING |
| RISK_MANAGER | PENDING |
| TRADEGUARD_VAULT | PENDING |
| Lasna Reactive | PENDING |
| Sepolia Callback | PENDING |
| Deployment tx hashes | PENDING |

Rules:

- Do not overwrite the existing `SEPOLIA_CORE.md`, `LASNA_REACTIVE.md`, `SEPOLIA_CALLBACK.md`, or any old tx hash.
- Add actual receipts only after `--broadcast`.
- Update `frontend/.env.production` only from these receipts.
- The test pool is not Uniswap; `rebalance` is TEST HARNESS.
