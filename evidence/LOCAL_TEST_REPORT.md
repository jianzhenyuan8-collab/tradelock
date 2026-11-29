# TradeGuard local Foundry report

Date: 2026-11-29 (Beijing). Project directory: `tradeguard/`. Solidity 0.8.29, Cancun EVM.

Commands: `forge fmt --check`; `forge build --skip test`; `forge test --summary`.

Final local run: **14/14 passed, 0 failed**. These covered official-style Omni subscriptions and dual callback authentication; two consecutive loss callbacks and rejected opening attempt; a separate take-profit callback; locked-state reduction, close, and withdrawal; duplicate callbacks; price reversal; a callback that catches slippage failure and emits `ExitFailed`; opening/closing slippage; insufficient free balance; daily three-opening limit; daily loss pre-trade rule; the max-active total-exposure cap (the 17th open is rejected); in-kind exit; Router-style `transferFrom` bypass attempt; foreign/duplicate Sync logs; real EVM event logs fed through the mock subscription flow; and the two-day combined demo sequence.

The local pool uses 10,000 tUSDC / 100,000 tMEME initial reserves. The two-loss test asserts realized loss `<= 5 tUSDC` for that controlled demo. An earlier 1,000 / 10,000 shallow pool produced **6.857133 tUSDC** loss for two automatic exits; that failed assertion prompted the deeper demo pool. This demonstrates why the 5 tUSDC policy cannot be presented as an unconditional loss guarantee.

`testFullDemoSequenceAcrossTwoDays` passed in the final full run: take profit on day one, preserve a lower-entry position, two losses on day two, third day-two attempt rejected, then close the held position while locked.

Limit: `MockOmniSystem` and `MockOmniProxy` operate in one local EVM; logical chain IDs and callback delivery are simulated. No Sepolia or Lasna transaction, fee, subscription, bytecode, or wallet balance was verified here. TestToken and TestV2Pair are self-created test assets, not real USDC or a real DEX. Foundry also warned that its signature-cache file under the user profile was not writable; compilation and assertions completed.
