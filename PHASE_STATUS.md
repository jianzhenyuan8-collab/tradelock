# TradeGuard — Phase Status

Updated: 2026-11-30 (Asia/Shanghai)

| Phase | Status | Evidence |
| --- | --- | --- |
| P0 Audit | complete | `docs/ENGINEERING_AUDIT.md`; `forge build`; baseline 14/14 |
| P1 Security tests | complete | `tradeguard/test/TradeGuard.t.sol`; `docs/SECURITY_MATRIX.md`; 24/24 |
| P2 Price/execution | complete (documented + tested) | `docs/SECURITY_MATRIX.md`; price/PnL tests |
| P2.5 Cooldown | complete in source, not deployed | `RiskManager.cooldown/lockUntil`; test default 300s; `testCooldownExpiresAndAllowsOpen`; frontend cooldown UI |
| P3 Frontend | complete (read-only QA; wallet write path not executed) | `frontend/`; React/Vite; direct chain reads; screenshots |
| P4 Fresh demo deploy | deployment + position #1 take-profit complete; two-loss/cooldown sequence pending | `deployments/demo/20261202-034440`; `evidence/demo/P4_DEPLOYMENT.md`; `P4_TAKEPROFIT.md`; Vault free 111.68, active 0, ARMED |
| P5 Real recording | pending P4 sequence | real browser wallet + TEST HARNESS sequence needed; no concept footage |

## Guardrails

- Existing deployment evidence is untouched.
- No contract rewrite; current contracts remain the baseline.
- No mainnet funds.
- Local tests are not chain proof.
- The test pool is not Uniswap; the tokens are value-less; the price is spot, not a production oracle.
- The Vault cannot control the owner's external wallet.

## Current commands

```powershell
cd tradeguard
forge build
forge test --summary
# 24 passed, 0 failed
```
