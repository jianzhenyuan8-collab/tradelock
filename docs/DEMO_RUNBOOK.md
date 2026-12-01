# P4/P5 Demo Runbook 鈥?fresh instance + real recording

Status: **P4 deployment complete (2026-12-02 03:44); transaction sequence and P5 recording pending.** The fresh instance is `deployments/demo/20261202-034440`, Vault `0x3b69D229Ea949830711fFaC3e196418B8558E77E`, free 100 tUSDC, cooldown 300s, `locked=false`. The old deployment remains permanently locked and is not reused.

## One-click deployment

A PowerShell orchestrator now exists:

```powershell
cd "D:\IT\project\Reactive Builder Camp\.tmp\tradelock-publish\tradeguard"
powershell -ExecutionPolicy Bypass -File .\scripts\deploy-demo.ps1 -Account camp-deployer -Cooldown 300
```

It prompts for the keystore password locally, checks both chain IDs and balances, runs the four deploy scripts in order, parses the actual broadcast addresses, writes a dated folder under `deployments/demo/`, and writes `frontend/.env.production`. No password or private key is stored by the script. If no account is passed, it lists local keystores and prompts for the name.

The deploy calls use `--gas-estimate-multiplier 300`: the original core `deposit(100e6)` was estimated at 379,139 gas, which is enough for the transfer/event but not for the `nonReentrant` exit, producing `ReentrancySentryOOG` and status 0. Note that forge script `--gas-limit` is an alias for the **block** gas limit, not a per-transaction limit; do not use it to fix this. The multiplier is the correct knob.

## 0. Preconditions and guardrails

- Sepolia ETH and Lasna REACT only; no mainnet funds.
- Use a dedicated Foundry keystore (`TRADEGUARD_ACCOUNT`) or a private local `TRADEGUARD_PRIVATE_KEY`; never commit or paste the password/key.
- The existing evidence and addresses are immutable. This runbook creates a new independent instance under a fresh set of test tokens/pool/Vault/Risk/Reactive/Callback.
- The test pool is an admin-controlled V2-compatible test double, **not Uniswap**. `rebalance` is **TEST HARNESS**, never a real DEX trade.
- The Vault only controls capital inside it. It cannot control the user's external wallet.

## 1. Preflight

```powershell
cd tradeguard
forge fmt --check
forge build
forge test --summary   # must be 24 passed
```

```powershell
$env:TRADEGUARD_SEPOLIA_RPC = 'https://ethereum-sepolia-rpc.publicnode.com'
$env:TRADEGUARD_LASNA_RPC   = 'https://lasna-rpc.rnk.dev/'
$env:TRADEGUARD_ACCOUNT     = '<dedicated-keystore-name>'
$env:TRADEGUARD_USER        = '<public-address>'
$env:TRADEGUARD_COOLDOWN    = '300'    # 5 min test default; production can override 86400 (24h)

cast chain-id --rpc-url $env:TRADEGUARD_SEPOLIA_RPC  # 11155111
cast chain-id --rpc-url $env:TRADEGUARD_LASNA_RPC    # 5318007
```

Confirm the deployer has Sepolia ETH and Lasna REACT, and both official system/proxy addresses have code. The operator enters the keystore password locally when Foundry prompts; this runbook never handles it.

## 2. Deploy a fresh instance

Run these in order and copy the **actual transaction output** (not simulation addresses) into `deployments/demo/ADDRESSES.md`:

```powershell
forge script script/Deploy.s.sol:DeploySepoliaCore --rpc-url $env:TRADEGUARD_SEPOLIA_RPC --account $env:TRADEGUARD_ACCOUNT --broadcast
# Read back: TEST_USDC, TEST_MEME, TEST_V2_PAIR, RISK_MANAGER, TRADEGUARD_VAULT.

forge script script/Deploy.s.sol:DeployLasnaReactive --rpc-url $env:TRADEGUARD_LASNA_RPC --account $env:TRADEGUARD_ACCOUNT --broadcast
# Set TRADEGUARD_REACTIVE.

forge script script/Deploy.s.sol:DeploySepoliaCallback --rpc-url $env:TRADEGUARD_SEPOLIA_RPC --account $env:TRADEGUARD_ACCOUNT --broadcast
# Set TRADEGUARD_CALLBACK.

forge script script/Deploy.s.sol:ActivateLasnaReactive --rpc-url $env:TRADEGUARD_LASNA_RPC --account $env:TRADEGUARD_ACCOUNT --broadcast
```

Verify before using the frontend:

```powershell
cast call $env:TRADEGUARD_VAULT 'owner()(address)' --rpc-url $env:TRADEGUARD_SEPOLIA_RPC
cast call $env:TRADEGUARD_VAULT 'freeUsdc()(uint256)' --rpc-url $env:TRADEGUARD_SEPOLIA_RPC
cast call $env:RISK_MANAGER 'vault()(address)' --rpc-url $env:TRADEGUARD_SEPOLIA_RPC
cast call $env:TRADEGUARD_VAULT 'callback()(address)' --rpc-url $env:TRADEGUARD_SEPOLIA_RPC
cast call $env:TEST_V2_PAIR 'getReserves()(uint112,uint112,uint32)' --rpc-url $env:TRADEGUARD_SEPOLIA_RPC
```

Update `frontend/.env.production` (or `.env.local` for dev) with the six new addresses and the deployment block as `VITE_FROM_BLOCK`.

## 3. Demo sequence

Use two UTC days if possible. The exact acceptance is: **new open rejected, existing position still exitable**.

| Step | Action | Must capture |
| --- | --- | --- |
| 1 | Open position A at the base price; raise the test-pool ratio for take-profit | `PositionOpened`, `Sync`, Lasna `CallbackRequested`, Callback `ExitSucceeded`, `PositionClosed`; positive PnL |
| 2 | Keep position B open; move price back below its +50% trigger | B remains active; no fake close |
| 3 | Next UTC day: open C and D at the base ratio | opens count goes 1鈫?; `lossToday` changes |
| 4 | Move TEST HARNESS pool to the stop ratio | separate callbacks; C/D close negative; `Locked(2)`; `lockUntil = now + cooldown` |
| 5 | Attempt a fourth/new open while cooling | real Sepolia transaction with **status 0**; decode `LossStreakLock()`; keep the hash |
| 6 | Close B manually | `PositionClosed`; cooldown/`lockUntil` remains |
| 7 | Withdraw free USDC | `Withdrawn`; `freeUsdc` decreases |
| 8 | Optional after cooldown | after 300s `locked()` is false; daily loss budget is a separate rule, so a same-day reopen may still be rejected by `DailyLossLimit`; next UTC day / a clean test scenario allows the reopen. Label the timing and test pool clearly. |

The third open may be the 鈥渘ext attempted open鈥?after the two losses; the exact count label must match the deployment鈥檚 `opensToday`, not the narrative. Never show a local `cast call` revert as if it were a mined failed transaction.

For each transaction, record:

- chain, block, tx hash, status, gas used;
- explorer URL (Etherscan / Reactscan);
- relevant event names and arguments;
- before/after reads (`locked`, `lockUntil`, `cooldown`, `opensToday`, `lossToday`, `consecutiveLosses`, `positions(id)`, `freeUsdc`).

## 4. Frontend

```powershell
cd frontend
npm.cmd install
copy .env.example .env.production
# set VITE_* to the new instance; use absolute RPC URLs for production
npm.cmd run build
```

For local review, `npm.cmd run dev` uses the Vite RPC proxy and opens <http://127.0.0.1:5174/>. The UI reads directly from the chain; if RPC/Lasna reads fail it reports the failure, it does not fabricate numbers. The current deployment is shown as LOCKED with 0 active positions, which is expected; use the new addresses for the live demo.

## 5. Real recording (P5)

Record a real browser, not a concept film. 60鈥?0 seconds:

1. **0鈥?0s** 鈥?connect wallet, show the Vault owner and the plan.
2. **10鈥?0s** 鈥?open a position; show the real tx hash and pending/confirmed state.
3. **20鈥?5s** 鈥?show the TEST HARNESS pool rebalance + Lasna `CallbackRequested` + Sepolia callback; overlay 鈥淭EST HARNESS 鈥?not a real DEX trade.鈥?4. **35鈥?0s** 鈥?two losses, `Locked(2)` / cooldown, then attempt a new open: wallet error + Etherscan status 0 + decoded `LossStreakLock()`.
5. **50鈥?5s** 鈥?close the existing position while cooling; withdraw free USDC.
6. **65鈥?0s** 鈥?show contract addresses, tx hashes, RiskManager state, and the frontend monitor鈥檚 chain reads.
7. **80鈥?0s** 鈥?state the boundary: Vault funds only; external wallets are not controlled.

Do not edit the chain data, do not fake the failed transaction, and do not present the test pool as Uniswap.

## 6. Blocker record

- No `TRADEGUARD_PRIVATE_KEY` in the environment.
- Foundry keystores are password-protected; no password in the repo.
- The old deployer `0xAFDF23f148BFaA585418F02d1DD120Fd81211C7f` has Sepolia ETH, but signing requires the operator.
- No new addresses or hashes are written until the operator runs the deploy steps.
