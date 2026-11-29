# TradeGuard 证据

本目录保存本地测试输出、测试网回执和链上状态核验。

| 文件 | 内容 |
| --- | --- |
| `LOCAL_TEST_REPORT.md` | 本地 Foundry 14/14 测试报告 |
| `forge-test.png` | `forge test --summary` 14/14 通过的截图 |
| `forge-test.txt` | `forge test --summary` 原始输出 |
| `CHAIN_PREFLIGHT.md` | Lasna/Sepolia 链 ID、System/Proxy 字节码预检 |
| `WALLET_PREFLIGHT.md` | 测试钱包公开地址与无广播预演记录 |
| `P3_TAKEPROFIT.md` | 仓位 1 独立止盈三段链路、重复回调幂等与状态读回 |
| `P3_DAY1.md` | 止盈后调价至 7,000/100,000、开仓位 2 与调回 10,000/100,000 的进度 |
| `P3_LOSS_LOCK.md` | 仓位 3/4 开仓、两笔止损、锁定、第三次开仓拒绝与锁定后退出 |
| `P3_FINAL_REPORT.md` | P3 六项验收最终报告、地址、哈希、最终状态与边界 |
| `P3_FORK_REHEARSAL.md` | 剩余 Day 1/Day 2 流程的本地 Anvil fork 预演（**不是链上证据**） |
| `P3_TAKEPROFIT_VERIFY.txt` | `p3_verify_takeprofit.py` 的逐项 PASS 输出 |
| `P3_FINAL_VERIFY.txt` | `p3_verify_final.py` 的最终逐项 PASS 输出 |
| `p3_verify_takeprofit.py` | 止盈链路只读复核脚本（公开 RPC + 本地 `cast`，无签名） |
| `p3_verify_final.py` | 最终状态与失败交易只读复核脚本（无签名） |
