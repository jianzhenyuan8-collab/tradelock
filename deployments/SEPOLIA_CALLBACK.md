# Sepolia TradeGuardCallback 部署

2026-11-28（北京时间）。实际广播文件 `tradeguard/broadcast/Deploy.s.sol/11155111/run-latest.json` 的两笔交易及回执均为 `status 0x1`，`from = 0xAFDF23f148BFaA585418F02d1DD120Fd81211C7f`。

| 步骤 | 地址 / 交易 | 区块 |
| --- | --- | ---: |
| 部署 Callback | [合约 `0x079B95Ed4721fCAccB327d71a4fa51FcCed5A080`](https://sepolia.etherscan.io/address/0x079B95Ed4721fCAccB327d71a4fa51FcCed5A080)、[交易 `0xcbe5…5419`](https://sepolia.etherscan.io/tx/0xcbe5ff1addb35e010e2a9e23eaddefdb8adee4f3a42b5df3dc4206903c835419) | 12225645 |
| Vault `bindCallback` | [交易 `0x47b5…3916`](https://sepolia.etherscan.io/tx/0x47b5a02a83eeb6299c61f1f90a8a60277c42585e100df04233c9f5f7cf0f3916) | 12225646 |

构造参数：官方 Omni Sepolia Proxy `0xAa14d9Cd0f788Ca23d11805986C1d8bd035D23b4`；授权 Lasna Reactive `0x87CAb0b71dbE4514e9232a2494fC1B2fb9de24dF`；Sepolia Vault `0x6006d3a6a3fd973A01665374797498615F90FC49`。部署交易 value `0.02` 测试 ETH。

用户从 Sepolia RPC 读回 `_SERVICE_PROVIDER`、`_CALLBACK_SENDER`、`vault()`、Vault 的 `callback()`，均与上述地址双向匹配；Callback 余额 `20000000000000000` wei，官方 Proxy `debt(Callback) = 0`。代理尚未独立重查。Lasna recipient 尚未激活。
