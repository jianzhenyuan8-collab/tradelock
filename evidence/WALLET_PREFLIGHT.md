# TradeGuard 测试钱包预检

2026-11-28，北京时间。用户提供公开地址 `0xAFDF23f148BFaA585418F02d1DD120Fd81211C7f`，并选定本机 `reactive-bounce-test` Foundry keystore。旧 Bounce 文档也将此地址标为测试钱包。用户报告：在自己的 PowerShell 解锁查询后，该 keystore 输出地址与目标地址相同；代理未接触密码或独立观察解锁过程。广播后仍须核对每笔回执的 `from` 地址。

此前成功的只读 RPC 快照：Sepolia `1.421932575892465005` 测试 ETH、nonce `31`；Lasna `8.718649599993286496` 测试 REACT、nonce `28`。两链 `cast code` 均返回 `0x`，即该地址当时无合约字节码。快照未固定到单一区块，部署前必须重查。

已完成无广播预演：Sepolia `DeploySepoliaCore` 对真实 RPC 预演成功，Lasna `DeployLasnaReactive` 对真实 RPC（使用占位源合约地址、0 REACT 部署金额）预演成功。预演输出的地址**不是链上部署地址**，不得填入 `deployments/`。这两次预演只检查执行路径，不能证明实际钱包签名、资金充足或回调送达。

进一步重查两个余额及 nonce 的请求被自动审批系统拒绝：审批用量上限，**请求未执行**，不是链上查询失败，也不是地址风险判定。当前无代理发起的交易广播或 keystore 解锁记录。
