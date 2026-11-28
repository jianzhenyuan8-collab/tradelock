// SPDX-License-Identifier: MIT
pragma solidity ^0.8.29;

import {AbstractReactive} from "@reactive/src/base/AbstractReactive.sol";
import {ISystemContract} from "@reactive/src/interfaces/ISystemContract.sol";

/// @notice Lasna detector for one Sepolia Vault and one V2-compatible test pair.
contract TradeGuardReactive is AbstractReactive {
    error NotOwner();
    error AlreadyBound();

    uint256 public constant SEPOLIA = 11155111;
    uint256 public constant OPEN_TOPIC = uint256(keccak256("PositionOpened(uint256,uint256,uint256)"));
    uint256 public constant CLOSE_TOPIC = uint256(keccak256("PositionClosed(uint256,int256)"));
    uint256 public constant SYNC_TOPIC = uint256(keccak256("Sync(uint112,uint112)"));
    uint64 public constant CALLBACK_GAS_LIMIT = 1_500_000;
    uint256 public constant MAX_ACTIVE = 16;

    struct Watch {
        uint256 positionId;
        uint256 entryPriceE6;
    }

    address public immutable owner;
    address public immutable vault;
    address public immutable pair;
    address public recipient;
    Watch[16] public watches;
    mapping(uint256 => uint256) public slotPlusOne;
    mapping(bytes32 => bool) public processedLog;

    event RecipientBound(address indexed recipient);
    event WatchOpened(uint256 indexed positionId, uint256 entryPriceE6);
    event WatchClosed(uint256 indexed positionId);
    event CallbackRequested(uint256 indexed positionId, uint256 priceE6, uint256 txHash, uint256 logIndex);

    constructor(address vault_, address pair_) payable {
        require(vault_ != address(0) && pair_ != address(0), "zero-address");
        owner = msg.sender;
        vault = vault_;
        pair = pair_;
        SYSTEM.subscribe(SEPOLIA, vault_, OPEN_TOPIC, REACTIVE_IGNORE, REACTIVE_IGNORE, REACTIVE_IGNORE);
        SYSTEM.subscribe(SEPOLIA, vault_, CLOSE_TOPIC, REACTIVE_IGNORE, REACTIVE_IGNORE, REACTIVE_IGNORE);
        SYSTEM.subscribe(SEPOLIA, pair_, SYNC_TOPIC, REACTIVE_IGNORE, REACTIVE_IGNORE, REACTIVE_IGNORE);
    }

    function bindRecipient(address recipient_) external {
        if (msg.sender != owner) revert NotOwner();
        if (recipient != address(0)) revert AlreadyBound();
        require(recipient_ != address(0), "recipient-zero");
        recipient = recipient_;
        emit RecipientBound(recipient_);
    }

    function react(LogRecord calldata log_) external onlySystem {
        if (log_.chainId != SEPOLIA) return;
        bool opened =
            log_.contractAddress == vault && log_.topic0 == OPEN_TOPIC && log_.opCode == 2 && log_.data.length == 64;
        bool closed =
            log_.contractAddress == vault && log_.topic0 == CLOSE_TOPIC && log_.opCode == 2 && log_.data.length == 32;
        bool synced =
            log_.contractAddress == pair && log_.topic0 == SYNC_TOPIC && log_.opCode == 1 && log_.data.length == 64;
        if (!opened && !closed && !synced) return;
        bytes32 logId = keccak256(abi.encode(log_.chainId, log_.contractAddress, log_.txHash, log_.logIndex));
        if (processedLog[logId]) return;
        processedLog[logId] = true;
        if (opened) {
            uint256 positionId = log_.topic1;
            if (positionId == 0 || slotPlusOne[positionId] != 0) return;
            (uint256 cost, uint256 amount) = abi.decode(log_.data, (uint256, uint256));
            if (cost == 0 || amount == 0) return;
            for (uint256 i; i < MAX_ACTIVE; i++) {
                if (watches[i].positionId == 0) {
                    watches[i] = Watch(positionId, cost * 1e18 / amount);
                    slotPlusOne[positionId] = i + 1;
                    emit WatchOpened(positionId, watches[i].entryPriceE6);
                    break;
                }
            }
        } else if (closed) {
            uint256 positionId = log_.topic1;
            uint256 slot = slotPlusOne[positionId];
            if (slot == 0) return;
            delete watches[slot - 1];
            delete slotPlusOne[positionId];
            emit WatchClosed(positionId);
        } else {
            if (recipient == address(0)) return;
            (uint256 r0, uint256 r1) = abi.decode(log_.data, (uint256, uint256));
            if (r1 == 0) return;
            uint256 price = r0 * 1e18 / r1;
            for (uint256 i; i < MAX_ACTIVE; i++) {
                Watch memory w = watches[i];
                if (w.positionId == 0) continue;
                if (price * 10_000 > w.entryPriceE6 * 9_000 && price * 10_000 < w.entryPriceE6 * 15_000) continue;
                bytes memory payload = abi.encodeWithSignature("executeExit(address,uint256)", address(0), w.positionId);
                SYSTEM.requestCallbackV_1_0(
                    ISystemContract.CallbackConfiguration_V_1_0({
                        chainId: SEPOLIA, recipient: recipient, gasLimit: CALLBACK_GAS_LIMIT, payload: payload
                    })
                );
                emit CallbackRequested(w.positionId, price, log_.txHash, log_.logIndex);
            }
        }
    }
}
