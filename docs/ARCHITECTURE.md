# TradeGuard Architecture and State Model

Scope: current single-user testnet MVP. Diagrams are implementation descriptions, not a production security claim.

## 1. System architecture

```mermaid
flowchart LR
  subgraph Browser["Browser"]
    UI["React frontend\nAccount / Plan / Monitor"]
    Wallet["Browser wallet"]
  end

  subgraph Sepolia["Sepolia (11155111)"]
    Vault["TradeGuardVault\nimmutable owner / pair / risk"]
    Risk["RiskManager\n3 opens/day / 5 tUSDC budget\n2-loss cooldown (test 300s; prod 24h)"]
    Callback["TradeGuardCallback\nproxy + Reactive auth"]
    Pair["TestV2Pair\nadmin-controlled TEST HARNESS\nNOT Uniswap"]
    USDC["TestToken tUSDC\n6 decimals, no value"]
    Meme["TestToken tMEME\n18 decimals, no value"]
    Proxy["Omni Callback Proxy"]
  end

  subgraph Lasna["Lasna (5318007)"]
    Reactive["TradeGuardReactive\nsubscriptions + watches"]
    System["Omni System"]
  end

  UI -->|read: positions / risk / spot| Vault
  UI -->|read| Risk
  UI -->|read reserves| Pair
  UI -->|read watch| Reactive
  UI -->|write: deposit / withdraw / open / close| Wallet
  Wallet --> Vault
  Vault -->|authorizeOpen / recordExit| Risk
  Vault -->|buy/sell| Pair
  Pair --> USDC
  Pair --> Meme
  Vault -->|PositionOpened / PositionClosed| System
  Pair -->|Sync| System
  System --> Reactive
  Reactive -->|requestCallbackV_1_0| Proxy
  Proxy -->|executeExit(reactive, id)| Callback
  Callback -->|exitFromCallback| Vault
```

The test pool is deliberately a controlled dummy: the admin can call `rebalance` to produce reproducible prices. It is **not** a real AMM and its price is **not** a production oracle.

## 2. Permission graph

```mermaid
flowchart TD
  Owner["Owner (single user)"] -->|onlyOwner| Vault
  Owner -->|onlyOwner| RiskBind["RiskManager.bindVault\none-time"]
  Owner -->|onlyOwner| VaultBind["Vault.bindCallback\none-time"]
  Vault -->|onlyVault| Risk["RiskManager.authorizeOpen\nRiskManager.recordExit"]
  Reactive["Bound Reactive"] -->|payload sender auth| Proxy["Omni Proxy"]
  Proxy -->|onlyServiceProvider + onlyCallbackSender| Callback["TradeGuardCallback.executeExit"]
  Callback -->|onlyCallback| VaultExit["Vault.exitFromCallback"]
  Pair["Immutable TestV2Pair"] -->|only fixed transfer/swap target| Vault
  Token["Immutable tUSDC / tMEME"] -->|transfer / transferFrom| Vault

  External["User's other wallets"] -. "NOT controlled" .-> OtherDEX["Other DEX / venue"]
```

Boundaries:

- `Vault.owner` is immutable; there is no factory, upgrade, pause, or ownership transfer.
- No generic `call`/`delegatecall` and no `approve` exist in the Vault.
- The owner can withdraw idle `freeUsdc`, close/reduce, or take tMeme in kind; those are allowed exits, not bypasses of the Vault's open rule.
- The Vault cannot control the user's external wallet.

## 3. Open / auto-exit sequence

```mermaid
sequenceDiagram
  autonumber
  participant U as Owner
  participant V as TradeGuardVault
  participant R as RiskManager
  participant P as TestV2Pair
  participant O as Omni System (Sepolia/Lasna)
  participant X as TradeGuardReactive
  participant C as TradeGuardCallback

  U->>V: openPosition(minMemeOut)
  V->>R: authorizeOpen()
  R-->>V: day/opens/loss/lock checks; opensToday++
  V->>P: transfer tUSDC + swap(0, memeOut, vault)
  P-->>V: tMeme received; Sync
  V-->>O: PositionOpened(id, cost, meme)
  O-->>X: react(PositionOpened)
  X->>X: create watch(id, entryPrice)
  P-->>O: Sync(reserve0, reserve1)
  O-->>X: react(Sync)
  X->>X: compute price; 90% / 150% band
  X->>O: requestCallbackV_1_0(executeExit(address(0), id))
  O-->>C: proxy delivery with injected Reactive sender
  C->>C: onlyServiceProvider + onlyCallbackSender
  C->>V: thresholdReached(id) + exitFromCallback(id)
  V->>P: transfer tMeme + swap(usdcOut, 0, vault)
  P-->>V: tUSDC received
  V->>R: recordExit(delta, finalClose, positionPnl)
  V-->>O: PositionReduced / PositionClosed
  O-->>X: react(PositionClosed)
  X->>X: remove watch
```

Failure behavior: the Callback catches Vault revert, emits `ExitFailed`, and leaves the position active. A later `Sync` can retry; the owner can close manually. Duplicate callbacks see `remaining=0` / `active=false` and emit `ExitSkipped`.

## 4. Risk / position state machine

```mermaid
stateDiagram-v2
  [*] --> Armed
  Armed --> Open: openPosition\nRiskManager.authorizeOpen
  Open --> Open: reducePosition (partial)
  Open --> Closed: final close\n(profit)
  Open --> Closed: final close\n(loss)
  Closed --> Armed: day rollover / no cooldown
  Closed --> LossStreak1: final close with loss\n(consecutiveLosses=1)
  LossStreak1 --> Armed: profitable final close\n(reset streak)
  LossStreak1 --> LossStreak2: another losing final close
  LossStreak2 --> Cooling: lockUntil = now + cooldown
  Cooling --> Armed: cooldown expires\nnext open clears streak
  Cooling --> Cooling: openPosition reverts LossStreakLock
  Cooling --> Exiting: close / reduce / in-kind / withdraw free
  Exiting --> Cooling: exits do not shorten the cooldown
```

`opensToday`, `lossToday`, and `consecutiveLosses` reset on UTC day rollover. `lockUntil` is time-based: new opens are rejected while `block.timestamp < lockUntil`; after expiry, the next open clears the expired lock and the streak. The P3 historical RiskManager used a permanent boolean; the current `20261204-022816` deployment uses the 300-second cooldown described here.

## 5. Main contracts

| Contract | Network | Role |
| --- | --- | --- |
| `TradeGuardVault` | Sepolia | Holds tUSDC/tMeme; fixed pair; only open/close paths |
| `RiskManager` | Sepolia | UTC day, opens, loss budget, time-based cooldown after two losing final closes |
| `TradeGuardCallback` | Sepolia | Omni destination; authenticates proxy + Reactive; rechecks state |
| `TradeGuardReactive` | Lasna | Subscribes to open/close/Sync; watches; requests callback |
| `TestV2Pair` | Sepolia | Reproducible V2-compatible test harness, not Uniswap |
| `TestToken` | Sepolia | Valueless tUSDC/tMeme |

The current deployment and receipts are in
[`deployments/demo/20261204-022816/`](../deployments/demo/20261204-022816/);
the recorded flow is complete (open B at 7k, C/D at 10k, 9k exits, cooldown,
failed fourth open, close B and withdraw). The P3 deployment and its historical
receipts are documented in [`evidence/P3_FINAL_REPORT.md`](../evidence/P3_FINAL_REPORT.md).
