# Fresh demo deployment

## Latest successful instance

`20261202-034440`

See [`evidence/demo/P4_DEPLOYMENT.md`](../../evidence/demo/P4_DEPLOYMENT.md) for the full readback and transaction list.

| Contract | Address |
| --- | --- |
| TEST_USDC | `0x25A9EE71127daE3099bD0e6F18d84af00fDe6FF5` |
| TEST_MEME | `0x55e25557EFc56077d740ba093E7952Bf3EeBC92C` |
| TEST_V2_PAIR | `0xDFa429BeEc30231FE7ef7F62f2b0fd6FB27C6524` |
| RISK_MANAGER | `0x94db7AE8a00e7ccE9A0125c54BB024933Bf04A55` |
| TRADEGUARD_VAULT | `0x3b69D229Ea949830711fFaC3e196418B8558E77E` |
| TRADEGUARD_REACTIVE | `0x73f3ab2f32553F35e0050796F28c5e30e0c437B2` |
| TRADEGUARD_CALLBACK | `0xE57cB16a56F0F2cF86189D0ebe4D48Bbed5e9a02` |
| Deployer / Vault owner | `0xAFDF23f148BFaA585418F02d1DD120Fd81211C7f` |

- Cooldown: **300 seconds**
- Vault free: **111.682129 tUSDC** after position #1 take-profit
- Active positions: **0**
- Risk: `locked=false`, `opensToday=1`, `lossToday=0`
- Frontend readback: **ARMED**
- Take-profit evidence: [`evidence/demo/P4_TAKEPROFIT.md`](../../evidence/demo/P4_TAKEPROFIT.md)

## Pending

The deployment and position #1 take-profit are complete. The two-loss/cooldown sequence and P5 real recording have **not** been executed yet. A browser wallet that controls the Vault owner is required for the remaining frontend/recording steps.

## Older attempts

The previous failed preflight/partial attempts are not part of the live instance; do not reuse their addresses. The old original deployment and its evidence remain untouched.
