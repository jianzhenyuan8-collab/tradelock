# TradeGuard demo deployment 20261204-022816

- Sepolia: 11155111
- Lasna: 5318007
- Deployer: 0xAFDF23f148BFaA585418F02d1DD120Fd81211C7f
- Cooldown: 300 seconds
- Core block: 12264648

| Contract | Address |
| --- | --- |
| TEST_USDC | 0x682F95a08C03BE80e0adc2BC019A763409c7ebF2 |
| TEST_MEME | 0x890Cc659c5832EBc22DCC60D330ef20cb79DBB29 |
| TEST_V2_PAIR | 0x1e0aD595C16931AEE4F9F14808aDdDA16EEA0247 |
| RISK_MANAGER | 0x8Fe1796f60d544611daA476E38cbb2DfDF6E20Fc |
| TRADEGUARD_VAULT | 0x1c3e5d14224e37967967FAcEE9f72Bd7d4cAEca4 |
| TRADEGUARD_REACTIVE | 0x3010077E0ddcdaDd7C2dBA47e453529F1d9F8083 |
| TRADEGUARD_CALLBACK | 0x2CE97682f582cde5430965FC7269590A20301cf0 |

Broadcast receipts: `sepolia-core-broadcast.json`,
`lasna-reactive-broadcast.json`, `sepolia-callback-broadcast.json`,
`lasna-activate-broadcast.json`.

Deploy logs: `deploy.log`, `01-sepolia-core.log` through
`04-lasna-activate.log`. The raw logs were written as UTF-16LE by PowerShell;
they are stored here as UTF-8, and the original absolute workspace path prefix
has been normalized to a repo-relative path. Nothing else in the logs was
changed.
