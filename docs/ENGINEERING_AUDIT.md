# P0 Engineering Audit — TradeGuard MVP

Date: 2026-11-30 (Asia/Shanghai)  
Repo: `tradelock` (`tradeguard/`)  
Scope: current Sepolia/Lasna MVP only. No mainnet funds. No contract rewrite before this audit.

## 1. Baseline and commands

```powershell
cd tradeguard
forge build
forge test --summary
```

Baseline result:

- Solidity `0.8.29`, Foundry `1.9.0`, `evm_version = cancun`, optimizer on, 200 runs.
- `forge build`: succeeds.
- `forge test --summary`: **14 passed, 0 failed, 0 skipped** in the baseline `TradeGuard.t.sol`. P1 adds nine security/price tests and the cooldown change adds one; the current total is **24 passed** (see `docs/SECURITY_MATRIX.md`).
- Existing tests cover: take-profit callback, two-loss lock, third-open rejection, locked close/withdraw, duplicate callback, price reversal, callback slippage failure, daily cap, in-kind exit, total exposure, Reactive source/duplicate filtering, real emitted logs, subscriptions/auth.
- No contract source was changed in P0.

## 2. Files reviewed

| File | Purpose |
| --- | --- |
| `src/TradeGuardVault.sol` | Single-owner custody, fixed test pair, open/close/reduce/in-kind, callback-only auto exit |
| `src/RiskManager.sol` | Daily opens, daily loss budget, two-loss cooldown (`lockUntil`) |
| `src/TradeGuardReactive.sol` | Lasna subscriptions; watches `PositionOpened`, `PositionClosed`, `Sync`; requests Sepolia callbacks |
| `src/TradeGuardCallback.sol` | Omni destination; authenticates proxy + Reactive sender; rechecks live state |
| `src/Interfaces.sol` | Minimal `IERC20` and `IV2Pair` |
| `src/TestV2Pair.sol` | Self-owned V2-compatible test pool; admin `rebalance` |
| `src/TestTokens.sol` | Mintable, valueless test USDC/Meme |
| `test/TradeGuard.t.sol` | 14-test Foundry suite |
| `script/Deploy.s.sol` | Four-step Sepolia/Lasna deployment |
| `lib/reactive-lib-omni/src/base/AbstractCallback.sol` | `onlyCallbackSender` |
| `lib/reactive-lib-omni/src/base/AbstractReactive.sol` | `onlySystem` |
| `lib/reactive-lib-omni/src/base/AbstractPayer.sol` | `onlyServiceProvider`/proxy auth |

## 3. The ten required answers

### Q1. Can a user directly call a DEX Router and spend Vault funds?

**No, for funds inside the Vault.**

- The Vault has no `call`, `delegatecall`, `approve`, or arbitrary target entry.
- Its only token spends are hard-coded to the immutable `pair`:
  - `openPosition` transfers tUSDC to `pair`, then calls `pair.swap`.
  - `_sell` transfers tMeme to `pair`, then calls `pair.swap`.
- There is no Vault-to-Router allowance. A Router could only pull Vault funds if the Vault had approved it, and it never calls `approve`.
- The opposite direction — a third party calling `usdc.transferFrom(vault, ...)` — fails because there is no allowance from the Vault. `testInsufficientBalanceDailyLimitAndRouterBypass` covers this.

**Boundary:** the user's external wallet is not controlled. The user can withdraw idle `freeUsdc` or take tMeme in kind and trade those elsewhere; that is outside the Vault and outside RiskManager. The product does not claim to control another wallet.

### Q2. Can a user bypass RiskManager?

**No for a new position inside the Vault.**

- `openPosition` is the only function that creates a position, and it calls `risk.authorizeOpen()` before transferring tUSDC / swapping.
- `authorizeOpen` and `recordExit` are `onlyVault`; the user cannot write risk state directly.
- There is no second `open` path, no admin `forceOpen`, and no arbitrary call.
- External funds remain outside this guarantee (see Q1 boundary).

### Q3. Is there an arbitrary contract-call entry?

**No.** The Vault and callback do not expose `call`/`delegatecall`/target+calldata. The Vault's external interactions are `IERC20.transfer`, `IERC20.transferFrom`, `IERC20.balanceOf`, `IV2Pair.getReserves`, and `IV2Pair.swap` against the immutable pair. This is a deliberately narrow surface, not a generic account.

### Q4. Is there an arbitrary token approval?

**No.** The Vault never calls `approve`. Deposits use `transferFrom` from the owner after the owner separately approves the Vault. Buys and sells use direct `transfer` to the fixed pair. There is no “approve Router for max” path.

### Q5. Does the callback validate both the Reactive Proxy and Reactive sender?

**Yes.**

- `TradeGuardCallback` extends `AbstractCallback(proxy_, reactive_)`.
- `executeExit` is guarded by:
  - `onlyServiceProvider` — the call must come through the configured Omni proxy.
  - `onlyCallbackSender(reactive_)` — the injected first ABI argument must equal the configured Reactive address.
- `testSubscriptionsAndAuthentication` proves:
  - a direct call to `executeExit` fails;
  - delivery through the proxy with the wrong Reactive address fails.
- The Reactive payload uses `address(0)` as a placeholder; the Omni proxy overwrites that argument with the real sender before delivery.

### Q6. Can duplicate callbacks sell twice?

**No.** The Vault checks `active` and `remaining` at the start of `_sell`, and `exitFromCallback` calls `thresholdReached` first. After a full exit, `remaining = 0`, `active = false`; a duplicate callback sees inactive/zero and emits `ExitSkipped` without selling. `testRepeatedCallbackSellsOnce` asserts the free USDC balance does not change on the second delivery.

### Q7. Is position state correct after a failed callback?

**Yes, atomically.**

- `TradeGuardCallback.executeExit` wraps `vault.exitFromCallback` in `try/catch`.
- On a sell revert (for example >3% slippage), it emits `ExitFailed` and returns; the position is still active.
- `_sell` is one transaction: any revert rolls back token transfers, position changes, free-USDC changes, and risk records. `testCallbackSlippageFailureLeavesPositionOpen` verifies `active == true` and `consecutiveLosses == 0`.
- A later `Sync` can request another callback; manual close remains available.

### Q8. Can positions still close and funds still withdraw while locked?

**Yes.** `locked` is checked only in `RiskManager.authorizeOpen`, which is called only from `openPosition`. The following remain callable by the owner:

- `closePosition`
- `reducePosition`
- `withdrawPositionInKind`
- `withdraw` (free USDC only)

`testLockedAllowsReductionCloseAndWithdrawal` covers partial close, full close, and withdrawal while the cooldown is active. The current `RiskManager` uses a time-based cooldown (`lockUntil = now + cooldown`); after it expires, `authorizeOpen` clears the expired lock and the streak. The old deployed RiskManager is permanently locked and cannot be changed; a fresh deployment is required to exercise this behavior. A profitable final close resets `consecutiveLosses` but does not shorten an active cooldown.

### Q9. Is there a daily-count concurrency bypass?

**No in the current single-Vault EVM model.**

- EVM transactions are sequential; there is no interleaving.
- `openPosition` is `nonReentrant`.
- `authorizeOpen` increments `opensToday` before the external `pair.swap`; if the swap reverts, the whole transaction (including the increment) reverts.
- There is no second entry point that opens a position.
- The current limit is per Vault/owner and per UTC day, not per wallet globally; a user can deploy another Vault or use external funds. That is outside the single-Vault guarantee.

### Q10. Are price and PnL calculations correct?

For the fixed test pair, yes, with the stated limitations.

- Constructor enforces `pair.token0 == usdc` (6 decimals) and `pair.token1 == meme` (18 decimals).
- `spotPriceE6 = reserve0 * 1e18 / reserve1` → tUSDC(6) per tMeme(18), scaled 1e6.
- `remaining * spotPriceE6 / 1e18` → tUSDC value with 6 decimals.
- Stop: `value * 10000 <= costRemaining * 9000`; take: `value * 10000 >= costRemaining * 15000`.
- Buy/sell output uses the V2 constant-product fee formula and then measures the actual balance delta.
- Cost basis for a partial sell is `costRemaining * amount / remaining`; realized delta is `received - cost`.
- `minAmountOut` is enforced on open and manual close; the callback applies a 3% slippage floor against current spot.
- `withdrawPositionInKind` writes off the full remaining cost as a loss; conservative, but not a market exit.

**Limitations, not hidden:** this is **spot price from an admin-controlled V2 test double**, not a production TWAP/oracle. It can be manipulated by the test admin and is not suitable for real money. The 5 tUSDC daily budget is a pre-trade reserve check, not an absolute maximum loss; a gap/slippage can exceed it. The test deployment uses a 300-second cooldown; the constructor is configurable (1 s–30 d) and production should use a longer value. The old P3 deployment is permanently locked and is not reused.

## 4. Findings

### Critical within Vault scope

**None found** in the current single-owner test Vault for the stated goal: funds inside the Vault cannot be moved through an arbitrary Router or bypass RiskManager.

### High — product-boundary finding (not a contract bug)

The Vault cannot control the owner's external wallet. The user can use other funds to trade elsewhere, and can withdraw idle funds from the Vault (which is explicitly allowed). Any claim that TradeLock “prevents all bypass” is false. It prevents bypass **for capital that remains inside the Vault and uses the Vault's only open path**.

### Medium

1. **Spot price / test pool.** `TradeGuardReactive` and the Vault use current reserves. The test pool admin can rebalance; this is a reproducible harness, not a reliable oracle. Production needs TWAP/oracle, staleness and deviation checks.
2. **Daily loss budget is not an absolute cap.** The 5 tUSDC threshold reserves the planned 2 tUSDC stop before each 20 tUSDC open. A price gap or slippage can exceed 5. Exits are never blocked to enforce the budget.
3. **Cooldown / old lock.** The new source uses a deploy-configurable cooldown (test deployment default 300s; production recommended 24h); it is not a permanent lock. The old deployed RiskManager is permanent and immutable; it must not be reused for the cooldown demo. Expiring the cooldown does not clear the separate daily loss budget.
4. **Single-user/single-Vault.** No factory, no multi-user isolation, no upgrade path.

### Low / informational

- `withdrawPositionInKind` converts to tMeme and writes off cost; it is an emergency/manual path, not an automatic market exit.
- `TradeGuardReactive` has 16 watch slots; a missed `PositionClosed` could leave a slot stale, although Vault `MAX_ACTIVE` is also 16. Not reachable in the tested flow.
- `processedLog` is append-only (one storage write per processed log); acceptable for the demo, not a scalable indexer.
- The owner is immutable; no ownership transfer or pause. Good for a single-user MVP, insufficient for production.
- `TradeGuardVault` calls `risk.recordExit` before emitting `PositionClosed`; the event ordering is covered by tests but should be documented for off-chain consumers.
- The Vault uses `require(token.transfer(...))`; the test tokens return `true`. A non-standard token should be rejected by deployment policy.

## 5. What is actually proven

- Real Sepolia/Lasna testnet deployment with a real callback path (see `deployments/` and `evidence/P3_FINAL_REPORT.md`).
- Real transaction hashes for take-profit, two loss exits, `Locked(2)`, failed third open (`status 0`, `LossStreakLock()`), and locked close/withdraw.
- Local Foundry 24/24.
- The **test pool is not Uniswap**, the **tokens are not real USDC**, and the **spot price is not a production oracle**. These caveats are repeated in the runbook and must remain in the demo.

## 6. P0 conclusion

The current Vault/RiskManager/Reactive/Callback split is coherent for the single-user testnet MVP. No contract rewrite is warranted before the security tests. The next work should be tests and evidence, not a new architecture; the external-wallet bypass and spot-price limitations must be stated in the product and demo rather than hidden.
