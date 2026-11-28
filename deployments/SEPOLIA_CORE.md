# Sepolia 核心部署：已完成并读回

2026-11-28（北京时间）。广播文件：`tradeguard/broadcast/Deploy.s.sol/11155111/run-latest.json`（被 `.gitignore` 排除）。13 笔交易中，广播文件保存 12 个成功回执；第 13 笔 `deposit(100000000)` 的失败由用户的 Forge 控制台输出报告，广播文件中尚无其回执。以下地址是**实际部署交易的成功回执**，非 dry-run 地址。

| 合约 | 地址 | Sepolia 部署交易 | 回执状态 |
| --- | --- | --- | --- |
| Test USDC（无价值） | `0xE7734D7812a6A44A8F50656F7fAC7d24E9eA880b` | [0x5d5e…671c](https://sepolia.etherscan.io/tx/0x5d5e33daa9e11fb42c375b16bb277ead0290a6db19fcaac888d20f24b550671c) | `0x1` |
| Test Meme（无价值） | `0x3010077E0ddcdaDd7C2dBA47e453529F1d9F8083` | [0x462c…c909](https://sepolia.etherscan.io/tx/0x462cc08836b1b2770d618164c8756f3aea377241b9a884bb91e2ac50e9d2c909) | `0x1` |
| 管理员控制的 V2 兼容测试池（非 Uniswap） | `0x310ec3712542f47b3dc0FCf28203329d754cc041` | [0xe668…12c3](https://sepolia.etherscan.io/tx/0xe668703affab318ba26f7ed6a29e637c1f111dd5b6193f93ba0eb6c17da6123c) | `0x1` |
| RiskManager | `0x8a8DD298F0167b368792E98D710b2E5ecC1f84AE` | [0x4e12…6df5](https://sepolia.etherscan.io/tx/0x4e12815838eb508199e2d0de799915f92c3d8422bd9f4744b16b3c5ca08b6df5) | `0x1` |
| TradeGuardVault | `0x6006d3a6a3fd973A01665374797498615F90FC49` | [0xee81…9cb](https://sepolia.etherscan.io/tx/0xee81f08057db90842003530643a0ff2c44a750b3560963a683ac266495b309cb) | `0x1` |

所有 12 个成功回执的 `from` 均为用户给出的 `0xAFDF23f148BFaA585418F02d1DD120Fd81211C7f`，记录区块 `12225614`。`bindVault`、两次 mint、两次池授权、池 `rebalance` 和 Vault 授权的交易在广播文件中均为 `0x1`。这些初始化后的链上状态还需逐项读回确认。

失败交易：[deposit `0x94ba…ac5e`](https://sepolia.etherscan.io/tx/0x94ba653b550b7f58337b3ba0e440926ac9716c6ed268d68ebe6b179d0bf1ac5e)。用户 Forge 输出标为 Failed、区块 `12225614`，消耗 `379139` gas；广播计划中的 gas limit 正好也是 `379139`。用户随后从目标钱包地址以 `1000000` gas 对同一 `deposit(100000000)` 执行只读 `cast call`，报告结果 `0x`（模拟成功）。合起来强烈提示原交易 gas 不足，但未取得完整执行跟踪。

用户只重发了存款交易，显式设置 gas limit `1000000`；[补存款交易 `0x593b…7596`](https://sepolia.etherscan.io/tx/0x593b5562bc24c4410ef1a9aca5fa714c3cabdabaaf107c7428f88535f2807596) 在区块 `12225624` 的回执为 `status 1`，实际消耗 `259241` gas。回执日志包含 tUSDC 从目标钱包转至 Vault 的 `Transfer(100000000)`，以及 Vault 的 `Deposited(100000000)`。

用户随后从 Sepolia RPC 读回：`TradeGuardVault.freeUsdc() = 100000000`；测试 USDC 的 `balanceOf(Vault) = 100000000`；`RiskManager.vault() = 0x6006d3a6a3fd973A01665374797498615F90FC49`；测试池 `getReserves() = (10000000000, 100000000000000000000000)`，即 10,000 tUSDC / 100,000 tMEME。以上读回由用户提供命令输出，代理尚未独立重查。Sepolia 核心初始化门槛已通过；Lasna Reactive 和 Sepolia Callback 尚未部署。
