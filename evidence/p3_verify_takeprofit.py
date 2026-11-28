"""Read-only verification of the TradeGuard P3 take-profit callback chain.

No signing, no broadcasting. Requires the local `cast` binary and public RPCs.
Exit code 0 = every assertion passed; 1 = at least one mismatch was printed.
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

CAST = str(Path.home() / ".foundry" / "bin" / "cast.exe")
if not Path(CAST).exists():
    CAST = "cast"

SEPOLIA_RPC = "https://ethereum-sepolia-rpc.publicnode.com"
LASNA_RPC = "https://lasna-rpc.rnk.dev/"

VAULT = "0x6006d3a6a3fd973A01665374797498615F90FC49"
RISK = "0x8a8DD298F0167b368792E98D710b2E5ecC1f84AE"
PAIR = "0x310ec3712542f47b3dc0FCf28203329d754cc041"
CALLBACK = "0x079B95Ed4721fCAccB327d71a4fa51FcCed5A080"
PROXY = "0xAa14d9Cd0f788Ca23d11805986C1d8bd035D23b4"
REACTIVE = "0x87CAb0b71dbE4514e9232a2494fC1B2fb9de24dF"
SYSTEM = "0x8888888888888888888888888888888888888888"

SYNC_TX = "0x095a1dd430f1ec5bd302b209cd4c03ed536b6c7427931621e1969ed105416608"
LASNA_REQUEST_TX = "0xc3ee9f90c67a1e2c9262e233c3745128d96e42cc260441f8c97f2c2ed021242d"
CALLBACK_TX = "0x011ead4e1357a0d24b64ab561df1d203c52c3cdd0aedd9ff93045dcd133d9795"
LASNA_CLOSE_TX = "0x6597b16b0d858597f196b96e4a359fd737b0bb6183168b8d5e89b096053f365b"
LASNA_SECOND_REQUEST_TX = "0xfd4e6216b6615cc1030d7368c0abf0d80e03d6155c81515f69b715bef24dbe7a"
SECOND_CALLBACK_TX = "0x1313f2c8831749a930b5b1a2a1ad0ac79de305e62a60ed67ac82b07e727d3bce"
OPEN_TX = "0xac0ba6642ff236e93a8ec9553a099090c2535ec90134a72b44086f134c8d9321"
WATCH_OPEN_TX = "0x84e8147e87a58461ccbd031f35552f98d9842c0d7fea9ac6ee9193599bb24934"

SYNC_TOPIC = "0x1c411e9a96e071241c2f21f7726b17ae89e3cab4c78be50e062b03a9fffbbad1"
CALLBACK_REQUESTED_TOPIC = "0x7429f9d5f0a46167756717fbf41729eea8541016941c496cbf6be528ea894dde"
WATCH_OPENED_TOPIC = "0x0a24e7cbd7d442df639c03f6bc17ec90bcf29d6d6a8cf57edb228b16b16ed687"
WATCH_CLOSED_TOPIC = "0x01993aaa55c308522ccaeff2967a9013883354c26893616d75277e9c7fcc0189"
POSITION_REDUCED_TOPIC = "0xdd336c670d6fa365e61ec87b4ca07000706c5715cbb66d63af0c26da65d6b544"
POSITION_CLOSED_TOPIC = "0x33fe89afd23cab21b9e7372fefbd5f105f651931b65a97a5164898f3a723c48d"
EXIT_RECORDED_TOPIC = "0x01304dde0c6a077f22fc88990f72927bc5bebc1a24094c9edb1bf75f631d2c63"
EXIT_SUCCEEDED_TOPIC = "0x3c789a4f6c05c45b0d3ef348ac941248a869724fc55fb686f8992ef9540ee8c2"
EXIT_SKIPPED_TOPIC = "0xc80caa3b894ed0a126f2e952aa16e1c5367434bfc99487232e78aad3716cdfdb"

FAILURES: list[str] = []


def run(*args: str) -> str:
    proc = subprocess.run([CAST, *args], capture_output=True, text=True, encoding="utf-8")
    if proc.returncode != 0:
        raise RuntimeError(f"cast {' '.join(args)} failed: {proc.stderr.strip()}")
    return proc.stdout.strip()


def call(rpc: str, to: str, sig: str, *args: str) -> list:
    out = run("call", to, sig, *args, "--rpc-url", rpc, "--json")
    return json.loads(out)


def receipt(rpc: str, tx: str) -> dict:
    return json.loads(run("receipt", tx, "--rpc-url", rpc, "--json"))


def ints(data: str) -> list[int]:
    body = data[2:] if data.startswith("0x") else data
    return [int(body[i : i + 64], 16) for i in range(0, len(body), 64)]


def hexword(value: int) -> str:
    return "0x" + value.to_bytes(32, "big").hex()


def check(label: str, actual, expected) -> None:
    ok = actual == expected
    print(f"[{'PASS' if ok else 'FAIL'}] {label}: {actual!r}" + ("" if ok else f" != {expected!r}"))
    if not ok:
        FAILURES.append(label)


def find_log(rec: dict, address: str, topic0: str, topic1: str | None = None) -> dict:
    for log in rec["logs"]:
        if log["address"].lower() != address.lower():
            continue
        topics = [t.lower() for t in log["topics"]]
        if topics[0] != topic0.lower():
            continue
        if topic1 is not None and (len(topics) < 2 or topics[1] != hexword(int(topic1, 16))):
            continue
        return log
    raise AssertionError(f"log not found: address={address} topic0={topic0} topic1={topic1}")


def main() -> int:
    # --- live state -------------------------------------------------------
    pos = call(SEPOLIA_RPC, VAULT, "positions(uint256)(uint256,uint256,int256,bool)", "1")
    check("Vault.positions(1)", pos, ["0", "0", "11682129", False])
    check("Vault.freeUsdc()", call(SEPOLIA_RPC, VAULT, "freeUsdc()(uint256)"), ["111682129"])
    check("Vault.activeCount()", call(SEPOLIA_RPC, VAULT, "activeCount()(uint256)"), ["0"])
    check("Vault.nextPositionId()", call(SEPOLIA_RPC, VAULT, "nextPositionId()(uint256)"), ["2"])
    check(
        "Vault tUSDC balance",
        call(SEPOLIA_RPC, "0xE7734D7812a6A44A8F50656F7fAC7d24E9eA880b", "balanceOf(address)(uint256)", VAULT),
        ["111682129"],
    )
    check("Risk.consecutiveLosses()", call(SEPOLIA_RPC, RISK, "consecutiveLosses()(uint256)"), ["0"])
    check("Risk.locked()", call(SEPOLIA_RPC, RISK, "locked()(bool)"), [False])
    check("Risk.lossToday()", call(SEPOLIA_RPC, RISK, "lossToday()(uint256)"), ["0"])
    check("Risk.opensToday()", call(SEPOLIA_RPC, RISK, "opensToday()(uint256)"), ["1"])
    check("Reactive.slotPlusOne(1)", call(LASNA_RPC, REACTIVE, "slotPlusOne(uint256)(uint256)", "1"), ["0"])
    check("Reactive debt", call(LASNA_RPC, SYSTEM, "debt(address)(uint256)", REACTIVE), ["0"])
    check("Proxy debt(Callback)", call(SEPOLIA_RPC, PROXY, "debt(address)(uint256)", CALLBACK), ["0"])

    # --- source event -----------------------------------------------------
    sync_rec = receipt(SEPOLIA_RPC, SYNC_TX)
    check("Sync tx status", sync_rec["status"], "0x1")
    check("Sync tx block", int(sync_rec["blockNumber"], 16), 12225673)
    sync_log = find_log(sync_rec, PAIR, SYNC_TOPIC)
    check("Sync logIndex", int(sync_log["logIndex"], 16), 50)
    r0, r1 = ints(sync_log["data"])
    check("Sync reserve0", r0, 16_000_000_000)
    check("Sync reserve1", r1, 100_000 * 10**18)

    # --- Lasna watch open and first callback request ----------------------
    watch_rec = receipt(LASNA_RPC, WATCH_OPEN_TX)
    check("WatchOpened tx status", watch_rec["status"], "0x1")
    watch_log = find_log(watch_rec, REACTIVE, WATCH_OPENED_TOPIC, "0x1")
    check("WatchOpened entryPriceE6", ints(watch_log["data"])[0], 100_500)
    check("WatchOpened refEventIndex", int(watch_rec["refEventIndex"], 16), 108)
    check("WatchOpened refTx", watch_rec["refTx"].lower(), OPEN_TX.lower())

    req_rec = receipt(LASNA_RPC, LASNA_REQUEST_TX)
    check("Lasna request tx status", req_rec["status"], "0x1")
    check("Lasna request refEventIndex", int(req_rec["refEventIndex"], 16), 50)
    check("Lasna request refTx", req_rec["refTx"].lower(), SYNC_TX.lower())
    req_log = find_log(req_rec, REACTIVE, CALLBACK_REQUESTED_TOPIC, "0x1")
    price, source_tx, source_index = ints(req_log["data"])
    check("CallbackRequested priceE6", price, 160_000)
    check("CallbackRequested source tx", hexword(source_tx), SYNC_TX.lower())
    check("CallbackRequested source logIndex", source_index, 50)

    # --- Sepolia callback -------------------------------------------------
    cb_rec = receipt(SEPOLIA_RPC, CALLBACK_TX)
    check("Callback tx status", cb_rec["status"], "0x1")
    check("Callback tx block", int(cb_rec["blockNumber"], 16), 12225674)
    reduced = find_log(cb_rec, VAULT, POSITION_REDUCED_TOPIC, "0x1")
    amount, received, delta = ints(reduced["data"])
    check("PositionReduced amount", amount, 199_003_187_643_838_186_655)
    check("PositionReduced received", received, 31_682_129)
    check("PositionReduced delta", delta, 11_682_129)
    closed = find_log(cb_rec, VAULT, POSITION_CLOSED_TOPIC, "0x1")
    check("PositionClosed totalPnl", ints(closed["data"])[0], 11_682_129)
    recorded = find_log(cb_rec, RISK, EXIT_RECORDED_TOPIC)
    pnl, final, position_pnl, daily_loss, streak = ints(recorded["data"])
    check("ExitRecorded realizedDelta", pnl, 11_682_129)
    check("ExitRecorded finalClose", final, 1)
    check("ExitRecorded positionPnl", position_pnl, 11_682_129)
    check("ExitRecorded dailyLoss", daily_loss, 0)
    check("ExitRecorded streak", streak, 0)
    succeeded = find_log(cb_rec, CALLBACK, EXIT_SUCCEEDED_TOPIC, "0x1")
    exit_price, exit_remaining = ints(succeeded["data"])
    check("ExitSucceeded priceE6", exit_price, 160_000)
    check("ExitSucceeded remaining", exit_remaining, 199_003_187_643_838_186_655)

    # --- WatchClosed and idempotent second callback ----------------------
    close_rec = receipt(LASNA_RPC, LASNA_CLOSE_TX)
    check("WatchClosed tx status", close_rec["status"], "0x1")
    check("WatchClosed refEventIndex", int(close_rec["refEventIndex"], 16), 662)
    check("WatchClosed refTx", close_rec["refTx"].lower(), CALLBACK_TX.lower())
    find_log(close_rec, REACTIVE, WATCH_CLOSED_TOPIC, "0x1")

    req2_rec = receipt(LASNA_RPC, LASNA_SECOND_REQUEST_TX)
    check("Second request refEventIndex", int(req2_rec["refEventIndex"], 16), 659)
    check("Second request refTx", req2_rec["refTx"].lower(), CALLBACK_TX.lower())
    req2 = find_log(req2_rec, REACTIVE, CALLBACK_REQUESTED_TOPIC, "0x1")
    price2, source_tx2, source_index2 = ints(req2["data"])
    check("Second request priceE6", price2, 159_366)
    check("Second request source tx", hexword(source_tx2), CALLBACK_TX.lower())
    check("Second request source logIndex", source_index2, 659)

    cb2_rec = receipt(SEPOLIA_RPC, SECOND_CALLBACK_TX)
    check("Second callback status", cb2_rec["status"], "0x1")
    skipped = find_log(cb2_rec, CALLBACK, EXIT_SKIPPED_TOPIC, "0x1")
    skip_price, skip_remaining = ints(skipped["data"])
    check("ExitSkipped priceE6", skip_price, 159_366)
    check("ExitSkipped remaining", skip_remaining, 0)

    print()
    if FAILURES:
        print(f"RESULT: FAIL ({len(FAILURES)} mismatch(es))")
        return 1
    print("RESULT: PASS - position 1 take-profit was executed by the Sepolia callback")
    return 0


if __name__ == "__main__":
    sys.exit(main())
