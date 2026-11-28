# P0 审计：TradeGuard MVP

日期：2026-11-28（北京时间）

## 证据与范围

- 当前工作树 `C:/Users/Administrator/.codex/worktrees/26eb/Reactive Builder Camp`：只有 `starter/` 的 CampOrigin、CampReactive、CampCallback 和本地测试；`git status` 为干净的 detached HEAD。
- Bounce 原型在 `C:/Users/Administrator/.codex/worktrees/da49/Reactive Builder Camp/reactive-bounce/`。只读审阅了 `BounceSyncReactive.sol`、`RiskManager.sol`、`StrategyVaultV2.sol`、`RealV2Adapter.sol` 和其本地 Omni 库源码。旧目录没有改动。
- 初次检查时 `starter/lib/reactive-lib-omni` 为空；`git ls-tree HEAD` 和 `starter/foundry.lock` 均将官方 `reactive-lib-omni` v0.1.0 锁定到 `3ade0dcf1d27e67e5783ef807e73a1b9e0c0cce8`。P1 起初临时使用从旧 worktree 只读复制的八个源码文件，逐一对照官方固定提交、规范化 Windows 换行后文本完全相同。随后无广播 Lasna 预演促使 Foundry 初始化了原始子模块；TradeGuard 已改为直接引用该固定子模块，不再保留临时副本。

## 当前官方 Omni 接口

| 项目 | 已核对内容 | 来源 |
| --- | --- | --- |
| Lasna | chain ID `5318007`，System `0x8888888888888888888888888888888888888888` | [Origins & Destinations](https://dev.reactive.network/origins-and-destinations) |
| Ethereum Sepolia | chain ID `11155111`，Omni Callback Proxy `0xAa14d9Cd0f788Ca23d11805986C1d8bd035D23b4` | [Origins & Destinations](https://dev.reactive.network/origins-and-destinations) |
| Reactive 入口 | `react(LogRecord)` 加 `onlySystem`；`SYSTEM.subscribe(...)`；`SYSTEM.requestCallbackV_1_0(CallbackConfiguration_V_1_0)` | [Reactive Contracts](https://dev.reactive.network/reactive-contracts)、[迁移说明](https://dev.reactive.network/education/module-1/how-subscriptions-work) |
| Callback 入口 | `AbstractCallback(proxy, reactive)`；第一个 ABI 参数为 `address(0)` 占位；目标函数同时加 `onlyServiceProvider` 和 `onlyCallbackSender(reactive_)` | [Callback Contracts](https://dev.reactive.network/callback-contracts) |
| V2 Sync | `keccak256("Sync(uint112,uint112)")`；从事件的两项储备量计算价格，目标链必须重新读池状态 | 本地 Bounce `BounceSyncReactive.sol` 与 Uniswap V2 兼容事件定义 |

本地旧 Omni 库的 `ISystemContract`、`AbstractReactive`、`AbstractCallback` 与上述调用形式一致；这只是源码对照，不是链上运行证明。**不得复制 legacy API**：旧 `reactive-lib` 使用 `vmOnly`、旧 System 地址和 `emit Callback`，与 Omni 路径不同。

## 只读链上核验结果

默认沙箱中执行 `cast chain-id` 和 `cast code` 访问 `https://lasna-rpc.rnk.dev/`、`https://ethereum-sepolia-rpc.publicnode.com`，两者均报 `tcp connect error ... (os error 10013)`。随后通过获批的只读网络执行路径重新运行：Lasna 为 `5318007`，Sepolia 为 `11155111`，两处官方地址均返回非空字节码，并记录 code hash 与附近区块号到 `evidence/CHAIN_PREFLIGHT.md`。**这仅核验基础设施地址，不证明 TradeGuard 已部署。**

## 安全边界和待测风险

1. Vault 是唯一受控资金出口：用户只能用 Vault 的开仓方法投入固定 20 USDC；任何外部 Router 调用都无法从 Vault 花费余额。合约不得给任意 Router 无限授权。
2. RiskManager 每次新增仓位同步检查当天开仓数、已实现累计亏损、连续亏损；亏损锁定只阻止开仓。平仓、减仓、撤单和提款不能依赖开仓许可。
3. 触发事件只是提示。Callback 必须在 Sepolia 重新读取实际池储备、仓位活跃状态和剩余数量；满足阈值才卖出。重复事件须无害，价格反转须跳过。
4. 真实收益按卖出收到的 USDC 与剩余成本计算。限价/滑点失败、池余额不足、重复回调不能伪造已实现亏损或多次卖出。
5. 测试池要公开标记为自建、价格可被测试账户控制的 V2 兼容池；其回放结果不能宣称真实 DEX 成交。
6. Reactive 订阅三个事件时须按来源合约、链 ID、topic0 和 `opCode` 过滤。每次 Sync 都可能消耗 Lasna 余额，需限制测试频次和回调预算。
7. 100 USDC 是测试资金；所有部署仅允许 Sepolia 和 Lasna。未有回执时任何地址、hash 均保持空缺。

## 可复用与不可复用

- 可复用思路：Bounce 的 `Sync` 储备价读取、Omni 订阅/回调编码、本地 MockSystem/MockProxy 的三段链路模拟、失败用事件呈现。
- 不直接复制：Bounce 的策略、已有 RiskManager 的价格带/冷却限制、交易适配器的信号型执行，以及任何旧部署地址。TradeGuard 的亏损账本、仓位所有权和退出规则均需专门实现。
