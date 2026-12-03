# TradeGuard — Phase Status

Updated: 2026-12-04 (Asia/Shanghai)

| Phase | Status | Evidence |
| --- | --- | --- |
| P0 Audit | complete | `docs/ENGINEERING_AUDIT.md`; `forge build`; baseline 14/14 |
| P1 Security tests | complete | `tradeguard/test/TradeGuard.t.sol`; `docs/SECURITY_MATRIX.md`; 24/24 |
| P2 Price/execution | complete (documented + tested) | `docs/SECURITY_MATRIX.md`; price/PnL tests |
| P2.5 Cooldown | complete and deployed | `RiskManager.cooldown/lockUntil`; deployment `20261204-022816` uses 300 s; frontend cooldown UI |
| P3 Frontend | complete (wallet write path exercised in the P4/P5 demo) | `frontend/`; React/Vite; direct chain reads; screenshots |
| P4 Fresh demo deploy | complete | `deployments/demo/20261204-022816`; two-loss/cooldown/reject/exit sequence recorded |
| P5 Real recording | complete | `media/TradeLock-demo-20261204-bilingual.mp4` (55.9 s, bilingual) |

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
