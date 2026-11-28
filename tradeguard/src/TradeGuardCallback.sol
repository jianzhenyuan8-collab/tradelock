// SPDX-License-Identifier: MIT
pragma solidity ^0.8.29;

import {IPayable} from "@reactive/src/interfaces/IPayable.sol";
import {AbstractCallback} from "@reactive/src/base/AbstractCallback.sol";
import {TradeGuardVault} from "./TradeGuardVault.sol";

/// @notice Sepolia destination: authenticates the proxy and Reactive sender, then checks live state.
contract TradeGuardCallback is AbstractCallback {
    TradeGuardVault public immutable vault;

    event ExitSkipped(uint256 indexed positionId, uint256 livePriceE6, uint256 remaining);
    event ExitSucceeded(uint256 indexed positionId, uint256 livePriceE6, uint256 remaining);
    event ExitFailed(uint256 indexed positionId, uint256 livePriceE6, uint256 remaining, bytes reason);

    constructor(IPayable proxy_, address reactive_, TradeGuardVault vault_)
        payable
        AbstractCallback(proxy_, reactive_)
    {
        require(address(vault_) != address(0), "vault-zero");
        vault = vault_;
    }

    function executeExit(address reactive_, uint256 positionId)
        external
        onlyServiceProvider
        onlyCallbackSender(reactive_)
    {
        // Read all destination facts afresh; the Lasna event is only a wake-up call.
        (uint256 remaining,,, bool active) = vault.positions(positionId);
        uint256 price = vault.spotPriceE6();
        if (!active || remaining == 0) {
            emit ExitSkipped(positionId, price, remaining);
            return;
        }
        (bool stop, bool take) = vault.thresholdReached(positionId);
        if (!stop && !take) {
            emit ExitSkipped(positionId, price, remaining);
            return;
        }
        try vault.exitFromCallback(positionId) {
            emit ExitSucceeded(positionId, price, remaining);
        } catch (bytes memory reason) {
            emit ExitFailed(positionId, price, remaining, reason);
        }
    }
}
