// SPDX-License-Identifier: MIT
pragma solidity ^0.8.29;

import {Script, console} from "forge-std/Script.sol";
import {IPayable} from "@reactive/src/interfaces/IPayable.sol";
import {IERC20, IV2Pair} from "../src/Interfaces.sol";
import {TestToken} from "../src/TestTokens.sol";
import {TestV2Pair} from "../src/TestV2Pair.sol";
import {RiskManager} from "../src/RiskManager.sol";
import {TradeGuardVault} from "../src/TradeGuardVault.sol";
import {TradeGuardReactive} from "../src/TradeGuardReactive.sol";
import {TradeGuardCallback} from "../src/TradeGuardCallback.sol";

abstract contract SignedScript is Script {
    /// @dev Use a local Foundry account when TRADEGUARD_PRIVATE_KEY is unset.
    function _start() internal returns (address user) {
        uint256 key = vm.envOr("TRADEGUARD_PRIVATE_KEY", uint256(0));
        if (key == 0) {
            user = vm.envAddress("TRADEGUARD_USER");
            vm.startBroadcast(user);
        } else {
            user = vm.addr(key);
            vm.startBroadcast(key);
        }
    }
}

/// @notice Step 1. Sepolia only. All mints and pool funding use worthless test tokens.
contract DeploySepoliaCore is SignedScript {
    function run() external {
        require(block.chainid == 11155111, "Sepolia only");
        address user = _start();
        TestToken usdc = new TestToken("TEST USDC - NO VALUE", "tUSDC", 6, user);
        TestToken meme = new TestToken("TEST MEME - NO VALUE", "tMEME", 18, user);
        TestV2Pair pair = new TestV2Pair(address(usdc), address(meme), user);
        uint256 cooldown = vm.envOr("TRADEGUARD_COOLDOWN", uint256(1 days));
        RiskManager risk = new RiskManager(user, cooldown);
        TradeGuardVault vault =
            new TradeGuardVault(user, IERC20(address(usdc)), IERC20(address(meme)), IV2Pair(address(pair)), risk);
        risk.bindVault(address(vault));
        usdc.mint(user, 20_100e6);
        meme.mint(user, 200_000e18);
        usdc.approve(address(pair), type(uint256).max);
        meme.approve(address(pair), type(uint256).max);
        pair.rebalance(10_000e6, 100_000e18);
        usdc.approve(address(vault), 100e6);
        vault.deposit(100e6);
        vm.stopBroadcast();
        console.log("TEST_USDC=", address(usdc));
        console.log("TEST_MEME=", address(meme));
        console.log("TEST_V2_PAIR=", address(pair));
        console.log("RISK_MANAGER=", address(risk));
        console.log("RISK_COOLDOWN=", cooldown);
        console.log("TRADEGUARD_VAULT=", address(vault));
    }
}

/// @notice Step 2. Lasna only. The RC subscribes to the Sepolia addresses.
contract DeployLasnaReactive is SignedScript {
    function run() external {
        require(block.chainid == 5318007, "Lasna only");
        address vault = vm.envAddress("TRADEGUARD_VAULT");
        address pair = vm.envAddress("TEST_V2_PAIR");
        uint256 fund = vm.envOr("TRADEGUARD_REACTIVE_FUND", uint256(0.5 ether));
        _start();
        TradeGuardReactive reactive = new TradeGuardReactive{value: fund}(vault, pair);
        vm.stopBroadcast();
        console.log("TRADEGUARD_REACTIVE=", address(reactive));
    }
}

/// @notice Step 3. Sepolia only. Bind the callback in the Vault.
contract DeploySepoliaCallback is SignedScript {
    address constant OMNI_SEPOLIA_PROXY = 0xAa14d9Cd0f788Ca23d11805986C1d8bd035D23b4;

    function run() external {
        require(block.chainid == 11155111, "Sepolia only");
        require(OMNI_SEPOLIA_PROXY.code.length > 0, "Omni proxy has no code");
        address reactive = vm.envAddress("TRADEGUARD_REACTIVE");
        TradeGuardVault vault = TradeGuardVault(vm.envAddress("TRADEGUARD_VAULT"));
        uint256 fund = vm.envOr("TRADEGUARD_CALLBACK_FUND", uint256(0.02 ether));
        _start();
        TradeGuardCallback callback =
            new TradeGuardCallback{value: fund}(IPayable(payable(OMNI_SEPOLIA_PROXY)), reactive, vault);
        vault.bindCallback(address(callback));
        vm.stopBroadcast();
        console.log("TRADEGUARD_CALLBACK=", address(callback));
    }
}

/// @notice Step 4. Lasna only. Activation is last to avoid early undeliverable callbacks.
contract ActivateLasnaReactive is SignedScript {
    function run() external {
        require(block.chainid == 5318007, "Lasna only");
        address callback = vm.envAddress("TRADEGUARD_CALLBACK");
        _start();
        TradeGuardReactive(payable(vm.envAddress("TRADEGUARD_REACTIVE"))).bindRecipient(callback);
        vm.stopBroadcast();
    }
}
