# P4 fresh demo deployment — 2026-12-02 03:44 (Asia/Shanghai)

Status: **deployment complete; take-profit position #1 complete; two-loss/cooldown sequence and recording pending**. This is a new independent instance; old deployments/evidence are untouched.

Take-profit evidence: [`P4_TAKEPROFIT.md`](P4_TAKEPROFIT.md).

## Addresses

| Contract | Address |
| --- | --- |
| TEST_USDC (valueless) | `0x25A9EE71127daE3099bD0e6F18d84af00fDe6FF5` |
| TEST_MEME (valueless) | `0x55e25557EFc56077d740ba093E7952Bf3EeBC92C` |
| TEST_V2_PAIR (TEST HARNESS, not Uniswap) | `0xDFa429BeEc30231FE7ef7F62f2b0fd6FB27C6524` |
| RiskManager | `0x94db7AE8a00e7ccE9A0125c54BB024933Bf04A55` |
| TradeGuardVault | `0x3b69D229Ea949830711fFaC3e196418B8558E77E` |
| TradeGuardReactive (Lasna) | `0x73f3ab2f32553F35e0050796F28c5e30e0c437B2` |
| TradeGuardCallback | `0xE57cB16a56F0F2cF86189D0ebe4D48Bbed5e9a02` |
| Deployer / Vault owner | `0xAFDF23f148BFaA585418F02d1DD120Fd81211C7f` |

- Cooldown: **300 seconds**
- Sepolia core deploy block: **12252259**
- Lasna: 5318007; Sepolia: 11155111

## On-chain readback

| Read | Value |
| --- | --- |
| `Vault.owner()` | `0xAFDF23f148BFaA585418F02d1DD120Fd81211C7f` |
| `Vault.freeUsdc()` | `100000000` (100 tUSDC) |
| `Vault.activeCount()` | `0` |
| `Vault.nextPositionId()` | `1` |
| `Vault.callback()` | `0xE57cB16a56F0F2cF86189D0ebe4D48Bbed5e9a02` |
| `RiskManager.locked()` | `false` |
| `RiskManager.cooldown()` | `300` |
| `RiskManager.lockUntil()` | `0` |
| `RiskManager.opensToday()` / `lossToday()` / `consecutiveLosses()` | `0` / `0` / `0` |
| Pair reserves | `10000000000 / 100000000000000000000000` (10,000 tUSDC / 100,000 tMEME) |
| Reactive `vault` / `pair` / `recipient` | correct (see deployment JSON/logs) |
| Callback `_CALLBACK_SENDER` / `_SERVICE_PROVIDER` | Reactive / `0xAa14d9Cd0f788Ca23d11805986C1d8bd035D23b4` |

## Transactions

All hashes below are from the Foundry broadcast snapshots saved in this folder. The old `run-latest.json` is overwritten by later scripts; the timestamped snapshots were recovered from the broadcast directory.

| Step | Chain | Tx | Contract | Address |
| --- | --- | --- | --- | --- |
| Sepolia core | sepolia | [0x848324bc…6abd2f](https://sepolia.etherscan.io/tx/0x848324bca97787b5c66b3c295738d9510d89d92e51bdb3cc980007ee696abd2f) | TestToken | `0x25a9ee71127dae3099bd0e6f18d84af00fde6ff5` |
| Sepolia core | sepolia | [0x2f69c9cb…9039d6](https://sepolia.etherscan.io/tx/0x2f69c9cb5923888e91e7b7f9abec100cbcc5cf34f918c2bfbb2731a0919039d6) | TestToken | `0x55e25557efc56077d740ba093e7952bf3eebc92c` |
| Sepolia core | sepolia | [0xbaeff852…419ced](https://sepolia.etherscan.io/tx/0xbaeff852c0ede95cfa13ac6eefd00ca416f2a809e784a8b487379fc3f5419ced) | TestV2Pair | `0xdfa429beec30231fe7ef7f62f2b0fd6fb27c6524` |
| Sepolia core | sepolia | [0xa242d301…6ab652](https://sepolia.etherscan.io/tx/0xa242d301113bfaac658efdb26284df32110740529c778cb34d664825f16ab652) | RiskManager | `0x94db7ae8a00e7cce9a0125c54bb024933bf04a55` |
| Sepolia core | sepolia | [0xf5a1ca2b…5842b5](https://sepolia.etherscan.io/tx/0xf5a1ca2bc850aa624041aa009565e05c9442334decfb2e75a91933acb85842b5) | TradeGuardVault | `0x3b69d229ea949830711ffac3e196418b8558e77e` |
| Sepolia core | sepolia | [0x8e0abcb9…cd3fd8](https://sepolia.etherscan.io/tx/0x8e0abcb902780a0bcf4dd7312995ac0450b742c5cc5c1b735eb32ad41ccd3fd8) | RiskManager | `0x94db7ae8a00e7cce9a0125c54bb024933bf04a55` |
| Sepolia core | sepolia | [0xda311cc2…82f56a](https://sepolia.etherscan.io/tx/0xda311cc2c2ecff3840264952f5cc467fc424be12aee46d9683cebd510882f56a) | TestToken | `0x25a9ee71127dae3099bd0e6f18d84af00fde6ff5` |
| Sepolia core | sepolia | [0x12918586…0f509b](https://sepolia.etherscan.io/tx/0x1291858606a048fd0582ae68fc3549efabe948fb597364fe41b169d7b30f509b) | TestToken | `0x55e25557efc56077d740ba093e7952bf3eebc92c` |
| Sepolia core | sepolia | [0x2ffb4601…e9ea34](https://sepolia.etherscan.io/tx/0x2ffb4601e86efab8ac72c68966530dc5642104393cea05abbfee7f5eebe9ea34) | TestToken | `0x25a9ee71127dae3099bd0e6f18d84af00fde6ff5` |
| Sepolia core | sepolia | [0x58996440…55a8b1](https://sepolia.etherscan.io/tx/0x58996440c3a64e24e42081011cee0c6f81ed59383c71716834edb32cab55a8b1) | TestToken | `0x55e25557efc56077d740ba093e7952bf3eebc92c` |
| Sepolia core | sepolia | [0xd56049f9…37298e](https://sepolia.etherscan.io/tx/0xd56049f9fae3726b4e109d8c89146168dfd5aedbe4de4824e2bdfffe9137298e) | TestV2Pair | `0xdfa429beec30231fe7ef7f62f2b0fd6fb27c6524` |
| Sepolia core | sepolia | [0xd57f2081…20c1ce](https://sepolia.etherscan.io/tx/0xd57f2081f4a2bfe1bb90f4cb6fbb5a9271ffe7e441143a9d0f469dce9a20c1ce) | TestToken | `0x25a9ee71127dae3099bd0e6f18d84af00fde6ff5` |
| Sepolia core | sepolia | [0x5ba88773…ac7711](https://sepolia.etherscan.io/tx/0x5ba88773da385bf65b34b84ceb9eae2df1c68a1c2604212273a743e4d7ac7711) | TradeGuardVault | `0x3b69d229ea949830711ffac3e196418b8558e77e` |
| Lasna Reactive | lasna | [0xae575685…313419](https://lasna.reactscan.net/tx/0xae575685136881c81b88248d455780f8306bf5cf9e82ba620893e884d4313419) | TradeGuardReactive | `0x73f3ab2f32553f35e0050796f28c5e30e0c437b2` |
| Sepolia Callback | sepolia | [0x389b7fb5…64fe4c](https://sepolia.etherscan.io/tx/0x389b7fb5af14d8188ef52f1c1a1449a5e417b1031176496ca6ac53e42564fe4c) | TradeGuardCallback | `0xe57cb16a56f0f2cf86189d0ebe4d48bbed5e9a02` |
| Sepolia Callback | sepolia | [0x5a782bac…56fa71](https://sepolia.etherscan.io/tx/0x5a782bacde7f96fb09e874e74a537d18651a72bedf4ed959303c34981456fa71) | — | `0x3b69d229ea949830711ffac3e196418b8558e77e` |
| Lasna Activate | lasna | [0xdecfcfcb…140274](https://lasna.reactscan.net/tx/0xdecfcfcbc5284cdea8b8d7b56c80c261c7aece3f317e867ebd217d776e140274) | — | `0x73f3ab2f32553f35e0050796f28c5e30e0c437b2` |

## Frontend readback

The React frontend (production env from the deploy script) reads this instance as:

- `ARMED`, Vault free `100.000000`, active `0`, owner `0xAFDF…1C7f`
- opens `0 / 3`, loss `0.00 / 5`, cooldown `5m`
- no active positions; callback events `0`
- screenshot: `frontend/screenshots/new-demo-1440.png`

## Boundaries and next step

- The test pool is an admin-controlled V2-compatible harness, **not Uniswap**; tokens have no value; the price is spot, not a production oracle.
- No open/close/deposit transaction has been executed on this new instance yet; the frontend write path still needs a browser wallet matching the Vault owner.
- P4 sequence and P5 real recording are pending. The first open should succeed; after two losing final closes the 300s cooldown applies. The separate 5 tUSDC daily loss budget may still reject a same-day open after the cooldown.
- Old deployment/evidence is untouched.