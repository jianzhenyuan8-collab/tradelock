# TradeGuard contracts

Solidity contracts for the TradeLock testnet MVP.

- `TradeGuardVault.sol` 鈥?holds tUSDC, opens and closes positions, keeps exit paths open.
- `RiskManager.sol` 鈥?3 opens/day, 5 tUSDC daily loss budget, 300 s cooldown after two losing final closes in the test deployment.
- `TradeGuardReactive.sol` 鈥?Lasna subscription/forwarding.
- `TradeGuardCallback.sol` 鈥?Sepolia callback authentication and execution.
- `TestV2Pair.sol` / `TestTokens.sol` 鈥?admin-controlled test harness, **not Uniswap**.

## Verify

```bash
forge test --summary
```

The repository vendors `forge-std` and `reactive-lib-omni` under `lib/`; no
submodule initialization is required.

## Important limits

- Testnet only; tUSDC/tMEME have no value.
- The price is an admin-controlled test-pool spot, not a production oracle.
- The daily loss budget is a pre-trade reserve check, not an absolute loss cap.
- The cooldown is deploy-configurable; the checked-in deployment evidence uses 300 s.
- The Vault controls only funds inside itself, not the user's external wallet.

## Deployment

The latest successful evidence is in `../deployments/demo/20261204-022816/`.
Deployment scripts are under `scripts/`; they hard stop outside Sepolia/Lasna.

