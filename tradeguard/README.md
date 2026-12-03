# TradeGuard MVP — testnet only

One owner, one mintable `tUSDC`, one mintable `tMEME`, one administrator-controlled **V2-compatible test pool**. This pool is not Uniswap and the tokens have no value. The Vault buys 20 tUSDC of Meme per position through this fixed pair; no Router receives a Vault allowance. The Lasna contract watches `PositionOpened`, `PositionClosed`, and `Sync`, then asks for a Sepolia callback. The callback authenticates the Omni proxy and Reactive sender and rechecks the live position and pool price before selling.

## Local verification

Run `forge test --summary` from this directory. Tests use an Omni `MockSystem` at `0x8888…8888` and a `MockProxy`; they do not prove network deployment. `testRealEmittedLogsDriveSubscriptions` feeds real EVM logs into the local simulator. See `../evidence/LOCAL_TEST_REPORT.md`.

Dependencies are vendored under `lib/`: `reactive-lib-omni` at upstream commit `3ade0dcf1d27e67e5783ef807e73a1b9e0c0cce8` (Reactive-Network/reactive-lib-omni) and `forge-std`. No submodule initialization is required; `forge build` works from a fresh clone.

## Operational limits

- Opens: at most three per UTC day; exactly 20 tUSDC each; the owner must set a nonzero minimum Meme output.
- Loss lock: two *closed positions* with negative total realized PnL start a cooldown (`Locked`, then `CooldownStarted`); `RiskManager.cooldown` is fixed at deploy time. The old P3 deployment was permanent; the current test deployment uses 300 seconds. Partial exits affect daily realized loss but only a final close affects the streak.
- Daily loss: an open is rejected if realized losses today plus the planned 2 tUSDC stop budget exceed 5 tUSDC. A price gap or slippage can make realized loss exceed 5; exits are never blocked to enforce the budget. This is a pre-trade risk rule, not an absolute loss guarantee.
- Auto exit: spot value of remaining Meme reaches 90% or 150% of its remaining cost. Callback checks price and remaining quantity again. It rejects execution with over 3% slippage against current spot; it emits `ExitFailed` and leaves the position open if execution fails.
- Manual close, partial reduction and free tUSDC withdrawal work while locked. This MVP has atomic swaps and no pending order, so there is no order to cancel. Emergency in-kind withdrawal writes off the remaining cost as loss before returning Meme to the owner.
- The test-pool admin can rebalance reserves using test tokens. This is deliberate for reproducible price events and is unsuitable for real money.

## Deployment

See `../docs/TESTNET_RUNBOOK.md`. Deployment scripts hard stop on any chain other than Sepolia or Lasna. Do not use real USDC or mainnet funds.
