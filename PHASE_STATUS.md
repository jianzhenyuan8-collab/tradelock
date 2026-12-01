# TradeGuard — Phase Status

Updated: 2026-11-30 (Asia/Shanghai)

| Phase | Status | Evidence |
| --- | --- | --- |
| P0 Audit | complete | `docs/ENGINEERING_AUDIT.md`; `forge build`; baseline 14/14 |
| P1 Security tests | complete | `tradeguard/test/TradeGuard.t.sol`; `docs/SECURITY_MATRIX.md`; 24/24 |
| P2 Price/execution | complete (documented + tested) | `docs/SECURITY_MATRIX.md`; price/PnL tests |
| P2.5 Cooldown | complete in source, not deployed | `RiskManager.cooldown/lockUntil`; test default 300s; `testCooldownExpiresAndAllowsOpen`; frontend cooldown UI |
| P3 Frontend | complete (read-only QA; wallet write path not executed) | `frontend/`; React/Vite; direct chain reads; screenshots |
| P4 Fresh demo deploy | blocked pending signing key + test funds; one-click script ready | `tradeguard/scripts/deploy-demo.ps1`; existing deployment is locked; no key/password in repo |
| P5 Real recording | pending P4 | `docs/DEMO_RUNBOOK.md`; no fake recording |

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
