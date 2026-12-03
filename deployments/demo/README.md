# Demo deployments

## Latest: `20261204-022816`

Sepolia + Lasna, deployed 2026-12-04. Cooldown: 300 seconds.
Addresses: [`20261204-022816/addresses.json`](20261204-022816/addresses.json).
Deploy logs and broadcast receipts are in the same folder.

| Contract | Address |
| --- | --- |
| TEST_USDC | `0x682F95a08C03BE80e0adc2BC019A763409c7ebF2` |
| TEST_MEME | `0x890Cc659c5832EBc22DCC60D330ef20cb79DBB29` |
| TEST_V2_PAIR | `0x1e0aD595C16931AEE4F9F14808aDdDA16EEA0247` |
| RISK_MANAGER | `0x8Fe1796f60d544611daA476E38cbb2DfDF6E20Fc` |
| TRADEGUARD_VAULT | `0x1c3e5d14224e37967967FAcEE9f72Bd7d4cAEca4` |
| TRADEGUARD_REACTIVE | `0x3010077E0ddcdaDd7C2dBA47e453529F1d9F8083` |
| TRADEGUARD_CALLBACK | `0x2CE97682f582cde5430965FC7269590A20301cf0` |
| Deployer / Vault owner | `0xAFDF23f148BFaA585418F02d1DD120Fd81211C7f` |

The 55.9-second demo recording in `media/` was made against this instance. The
console's committed `.env.production` points here.

## Historical

- `20261202-034440` — P4 deployment, position #1 take-profit only. See
  [`evidence/demo/P4_DEPLOYMENT.md`](../../evidence/demo/P4_DEPLOYMENT.md).
- P3 (2026-11-28) — the permanently locked first acceptance deployment. See
  [`evidence/P3_FINAL_REPORT.md`](../../evidence/P3_FINAL_REPORT.md).

## Failed / partial attempts

`20261204-020212`, `20261204-022403` and `20261204-022606` are preflight or
partial attempts; do not reuse their addresses. They are kept locally as
history and are not part of the current instance.
