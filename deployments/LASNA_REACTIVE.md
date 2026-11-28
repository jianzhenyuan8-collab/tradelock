# Lasna TradeGuardReactive 部署

2026-11-28（北京时间）。实际广播文件 `tradeguard/broadcast/Deploy.s.sol/5318007/run-latest.json` 的唯一交易及回执：

- 合约：[TradeGuardReactive `0x87CAb0b71dbE4514e9232a2494fC1B2fb9de24dF`](https://lasna.reactscan.net/address/0x87CAb0b71dbE4514e9232a2494fC1B2fb9de24dF)
- [部署交易 `0x83d34b…4346c`](https://lasna.reactscan.net/tx/0x83d34bb490204edb5e6ff0154ddf0ba3148edcd83e0efc2741b43b89f644346c)，区块 `9403717`，回执 `status 0x1`，`from = 0xAFDF23f148BFaA585418F02d1DD120Fd81211C7f`，`gasUsed = 959356`。
- 构造参数：Sepolia Vault `0x6006d3a6a3fd973A01665374797498615F90FC49`；Sepolia V2 兼容测试池 `0x310ec3712542f47b3dc0FCf28203329d754cc041`；部署交易 value `0.5` 测试 REACT。

部署成功回执已核对。部署回执还包含 3 条来自 Omni System `0x8888…8888` 的同一 topic 日志，与三项订阅数一致；尚未单独解码为订阅状态。用户通过 Lasna RPC 读回：`vault()` 和 `pair()` 与上述构造参数相符；部署后 `recipient() = address(0)`；合约余额 `500000000000000000` 测试 REACT；Omni System `debt(address) = 0`。

随后 [Lasna `bindRecipient` 交易 `0x2e21…76a4`](https://lasna.reactscan.net/tx/0x2e21f0e8e3775656c314600a7e6189865a82035555bb25c45dd6dc7feed376a4) 在区块 `9403950` 成功（回执 `status 0x1`、`from` 为目标钱包），参数为 Sepolia Callback `0x079B95Ed4721fCAccB327d71a4fa51FcCed5A080`。用户随后读回 `recipient()` 为该 Callback，Omni System `debt(address) = 0`。状态读回来自用户提供的命令输出，代理未独立重查。自动退出的真实链路仍须通过源事件、Lasna 反应和目标 Callback 三段交易证明。
