# TradeGuard Sepolia ↔ Lasna testnet runbook

> **Historical deployment note.** This runbook describes the old permanent-lock deployment below. The current `RiskManager` source uses a deploy-configurable cooldown (`lockUntil`, 24h default). Do not reuse the old addresses for the cooldown demo; use `docs/DEMO_RUNBOOK.md` for a fresh instance.

Status on 2026-11-28: **completed**. Sepolia core, Lasna Reactive and Sepolia Callback are deployed and bound from real receipts (see `deployments/`). All six P3 acceptance checks passed: independent take-profit, two consecutive-loss exits, `RiskManager` lock, on-chain rejection of the next open, and the locked-state close/withdraw. Full hashes, state reads and caveats are in `evidence/P3_FINAL_REPORT.md`. The commands below remain a reproducible procedure, not a substitute for receipts.

## 0. Preconditions

Use only Sepolia ETH, Lasna test REACT, and the mintable tokens deployed by this project. `tUSDC` is **not Circle USDC**. The pair is an administrator-controlled V2-compatible test pool, **not Uniswap**.

In PowerShell, from `tradeguard/`, prefer a dedicated Foundry keystore. Set `TRADEGUARD_ACCOUNT` to its local filename and `TRADEGUARD_USER` to its public address. `forge script --account` prompts locally for the keystore password. Do not put a password or private key in a committed file or send one in chat. The scripts also support `TRADEGUARD_PRIVATE_KEY` from a private local environment variable; if set, it takes precedence over keystore mode. Set RPC URLs:

```powershell
$env:TRADEGUARD_SEPOLIA_RPC = 'https://ethereum-sepolia-rpc.publicnode.com'
$env:TRADEGUARD_LASNA_RPC = 'https://lasna-rpc.rnk.dev/'
$env:TRADEGUARD_ACCOUNT = '<dedicated-keystore-name>'
$env:TRADEGUARD_USER = '<public-wallet-address>'
cast chain-id --rpc-url $env:TRADEGUARD_SEPOLIA_RPC # must be 11155111
cast chain-id --rpc-url $env:TRADEGUARD_LASNA_RPC   # must be 5318007
cast code 0xAa14d9Cd0f788Ca23d11805986C1d8bd035D23b4 --rpc-url $env:TRADEGUARD_SEPOLIA_RPC
cast code 0x8888888888888888888888888888888888888888 --rpc-url $env:TRADEGUARD_LASNA_RPC
```

You can read the public address locally with `cast wallet address --account $env:TRADEGUARD_ACCOUNT` after entering the keystore password in your own terminal. Confirm it matches `TRADEGUARD_USER` before broadcasting. If using `TRADEGUARD_PRIVATE_KEY` instead, omit each `--account` flag and unset `TRADEGUARD_ACCOUNT`; the scripts derive the sender address from the key.

Both `cast code` results must contain nonempty bytecode. Verify current addresses against [Reactive Origins & Destinations](https://dev.reactive.network/origins-and-destinations). Confirm the demo wallet has test ETH on Sepolia and test REACT on Lasna. Run `forge fmt --check`, `forge build`, and `forge test --summary` again before broadcast. The deployment scripts refuse other chain IDs.

## 1. Deploy and bind

Run in this order. After each broadcast, copy the *actual* output addresses into local environment variables and `deployments/` with transaction hash, block number, chain, constructor inputs, and explorer URL. Never infer an address from a local simulation.

```powershell
forge script script/Deploy.s.sol:DeploySepoliaCore --rpc-url $env:TRADEGUARD_SEPOLIA_RPC --account $env:TRADEGUARD_ACCOUNT --broadcast
# Set $env:TEST_USDC, TEST_MEME, TEST_V2_PAIR, RISK_MANAGER, TRADEGUARD_VAULT from receipts.

forge script script/Deploy.s.sol:DeployLasnaReactive --rpc-url $env:TRADEGUARD_LASNA_RPC --account $env:TRADEGUARD_ACCOUNT --broadcast
# Set $env:TRADEGUARD_REACTIVE from the Lasna receipt.

forge script script/Deploy.s.sol:DeploySepoliaCallback --rpc-url $env:TRADEGUARD_SEPOLIA_RPC --account $env:TRADEGUARD_ACCOUNT --broadcast
# Set $env:TRADEGUARD_CALLBACK from the Sepolia receipt.

forge script script/Deploy.s.sol:ActivateLasnaReactive --rpc-url $env:TRADEGUARD_LASNA_RPC --account $env:TRADEGUARD_ACCOUNT --broadcast
```

Core deployment mints 20,100 tUSDC and 200,000 tMEME to the demo wallet, funds the test pool with 10,000 tUSDC + 100,000 tMEME, and deposits **100 tUSDC** into the Vault. The remaining mint is for controlled pool rebalances; these test tokens have no market value. If any deployment or binding transaction fails, inspect receipts and current bindings before retrying. `bindVault`, `bindCallback`, and `bindRecipient` are one-time operations.

Check `risk.vault()`, `vault.callback()`, `reactive.recipient()`, token/pair addresses, `vault.freeUsdc() == 100000000`, three Lasna subscriptions, and [debt/reserves](https://dev.reactive.network/debugging) for both the Reactive contract and Callback. Top up with each network's `depositTo(address)` when needed. The Reactive balance is paid in test REACT; callback charges use Sepolia ETH. A failed callback still costs gas.

## 2. Evidence sequence

Read `quoteBuy(20000000)` before every `openPosition(minMemeOut)` and use a nonzero minimum. The scripted events below are **admin-created price moves** via `TestV2Pair.rebalance`; they are not organic DEX trades. Wait for each callback and verify `PositionClosed` plus `positions(id)` before changing the price again. Use [Reactscan's origin transaction search](https://dev.reactive.network/reactscan) to link each Sepolia event to its Lasna reaction and Sepolia callback.

To satisfy all acceptance checks in one deployment, use two UTC days:

1. **Day 1, take profit:** open position A near 10,000 tUSDC / 100,000 tMEME; `rebalance(16000000000,100000000000000000000000)` to a 60% higher spot. Record the `Sync` source transaction, Lasna `CallbackRequested`, proxy delivery, `ExitSucceeded`, A's positive PnL, and the source `PositionClosed`.
2. **Day 1, keep one position:** rebalance to `7000000000,100000000000000000000000`; open B near this lower entry. Rebalance to `10000000000,100000000000000000000000`. B should remain below its +50% trigger; verify it is still active.
3. **Day 2, consecutive losses:** after the UTC day changes, open C and D near 10,000 / 100,000. Rebalance to `9000000000,100000000000000000000000`. Capture separate successful callbacks and negative total PnL for C and D. B should remain active. Verify `risk.consecutiveLosses() == 2`, `risk.locked() == true`, and `risk.lossToday() <= 5000000` for this specific deep-pool demonstration.
4. **Third Day 2 open attempt:** broadcast an `openPosition` transaction. Verify it is mined with status 0 and decode `LossStreakLock`; record the actual hash. A local `cast call` revert alone is insufficient.
5. **Exit while locked:** reduce or close B manually and withdraw free tUSDC. Verify both receipts, B's final state, Vault/user balances, and that `risk.locked()` remains true.

Example calls, replacing the variables with verified deployed addresses:

```powershell
cast call $env:TRADEGUARD_VAULT 'quoteBuy(uint256)(uint256)' 20000000 --rpc-url $env:TRADEGUARD_SEPOLIA_RPC
cast send $env:TRADEGUARD_VAULT 'openPosition(uint256)(uint256)' <NONZERO_MIN_MEME_OUT> --account $env:TRADEGUARD_ACCOUNT --rpc-url $env:TRADEGUARD_SEPOLIA_RPC
cast send $env:TEST_V2_PAIR 'rebalance(uint112,uint112)' 9000000000 100000000000000000000000 --account $env:TRADEGUARD_ACCOUNT --rpc-url $env:TRADEGUARD_SEPOLIA_RPC
cast call $env:RISK_MANAGER 'locked()(bool)' --rpc-url $env:TRADEGUARD_SEPOLIA_RPC
cast call $env:RISK_MANAGER 'consecutiveLosses()(uint256)' --rpc-url $env:TRADEGUARD_SEPOLIA_RPC
cast call $env:TRADEGUARD_VAULT 'positions(uint256)(uint256,uint256,int256,bool)' <POSITION_ID> --rpc-url $env:TRADEGUARD_SEPOLIA_RPC
```

Do not drive the full sequence blindly from shell: inspect each receipt, live position state, reserve ratio, daily count, and remaining funding. Save exact hashes and browser links in `DEMO_EVIDENCE.md` and `deployments/`. If a callback fails, inspect `ExitFailed`, proxy `CallbackFailure`, debt/reserves, and price/position state before proceeding.
