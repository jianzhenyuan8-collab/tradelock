# Read-only Omni chain preflight

Checked 2026-11-28 (Beijing) by `cast` against the public RPCs below. These are **existing Reactive Network infrastructure contracts**, not TradeGuard deployments.

| Network | RPC | Chain ID | Read block | Address | Runtime code hash |
| --- | --- | ---: | ---: | --- | --- |
| Reactive Lasna | `https://lasna-rpc.rnk.dev/` | 5318007 | 9402737 | System `0x8888888888888888888888888888888888888888` | `0xcd91126ed666997bcf1522fd3f502aea129c440b353b8a8f3aa73636938010ad` |
| Ethereum Sepolia | `https://ethereum-sepolia-rpc.publicnode.com` | 11155111 | 12225555 | Omni Callback Proxy `0xAa14d9Cd0f788Ca23d11805986C1d8bd035D23b4` | `0xe9180319ff981b2d5933544a0ae074e451a6e82a7e1da45c1452539e15338f52` |

Commands: `cast chain-id`, `cast block-number`, `cast code`, and `cast codehash` with each RPC URL. Both `cast code` results were nonempty; Sepolia proxy code was 438 hex characters. The default sandbox could not connect (`os error 10013`); the read-only calls succeeded using the approved network execution path. The snapshots are not pinned to one block per network, so the listed block is the nearby latest height. Recheck immediately before broadcast. These checks do not prove subscriptions, funding, or any TradeGuard deployment.
