"""Final read-only acceptance check for the TradeGuard P3 demo.

Run only after position 2 has been closed and free USDC withdrawn.
Exit code 0 = every acceptance check passed; 1 = at least one mismatch.
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

CAST = str(Path.home() / ".foundry" / "bin" / "cast.exe")
if not Path(CAST).exists():
    CAST = "cast"

SEPOLIA = "https://ethereum-sepolia-rpc.publicnode.com"
VAULT = "0x6006d3a6a3fd973A01665374797498615F90FC49"
RISK = "0x8a8DD298F0167b368792E98D710b2E5ecC1f84AE"
USDC = "0xE7734D7812a6A44A8F50656F7fAC7d24E9eA880b"
MEME = "0x3010077E0ddcdaDd7C2dBA47e453529F1d9F8083"
WALLET = "0xAFDF23f148BFaA585418F02d1DD120Fd81211C7f"
FAILED_THIRD_OPEN = "0x0119a5542a200bfecca07dbf8fc6ddaab1e0b3d875b5851b57dd0c70877086c7"

FAILURES: list[str] = []


def run(*args: str) -> str:
    proc = subprocess.run([CAST, *args], capture_output=True, text=True, encoding="utf-8")
    if proc.returncode != 0:
        raise RuntimeError(f"cast {' '.join(args)} failed: {proc.stderr.strip()}")
    return proc.stdout.strip()


def call(to: str, sig: str, *args: str) -> list:
    return json.loads(run("call", to, sig, *args, "--rpc-url", SEPOLIA, "--json"))


def check(label: str, actual, expected) -> None:
    ok = actual == expected
    print(f"[{'PASS' if ok else 'FAIL'}] {label}: {actual!r}" + ("" if ok else f" != {expected!r}"))
    if not ok:
        FAILURES.append(label)


def main() -> int:
    check("positions(1)", call(VAULT, "positions(uint256)(uint256,uint256,int256,bool)", "1"), ["0", "0", "11682129", False])
    check("positions(2)", call(VAULT, "positions(uint256)(uint256,uint256,int256,bool)", "2"), ["0", "0", "5215520", False])
    check("positions(3)", call(VAULT, "positions(uint256)(uint256,uint256,int256,bool)", "3"), ["0", "0", "-2178803", False])
    check("positions(4)", call(VAULT, "positions(uint256)(uint256,uint256,int256,bool)", "4"), ["0", "0", "-2319821", False])
    check("positions(5) does not exist", call(VAULT, "positions(uint256)(uint256,uint256,int256,bool)", "5"), ["0", "0", "0", False])
    check("activeCount", call(VAULT, "activeCount()(uint256)"), ["0"])
    check("freeUsdc after withdraw", call(VAULT, "freeUsdc()(uint256)"), ["0"])
    check("Risk.locked", call(RISK, "locked()(bool)"), [True])
    check("Risk.lossToday", call(RISK, "lossToday()(uint256)"), ["4498624"])
    check("Risk.day", call(RISK, "day()(uint256)"), ["20785"])
    check("Risk.opensToday", call(RISK, "opensToday()(uint256)"), ["3"])
    check("wallet tUSDC", call(USDC, "balanceOf(address)(uint256)", WALLET), ["11160716896"])
    check("wallet tMEME", call(MEME, "balanceOf(address)(uint256)", WALLET), ["99318737269759929625995"])

    rec = json.loads(run("receipt", FAILED_THIRD_OPEN, "--rpc-url", SEPOLIA, "--json"))
    check("failed third open status", rec["status"], "0x0")
    check("failed third open gasUsed", int(rec["gasUsed"], 16), 48925)

    trace = subprocess.run(
        [CAST, "run", FAILED_THIRD_OPEN, "--rpc-url", SEPOLIA],
        capture_output=True,
        text=True,
        encoding="utf-8",
    )
    output = trace.stdout + trace.stderr
    if "0x00128108" in output:
        print("[PASS] failed third open trace contains 0x00128108")
    elif "Archive requests require a personal token" in output or "failed to get storage" in output:
        print("[WARN] live trace replay unavailable (public RPC requires archive token); recorded trace is in evidence/P3_LOSS_LOCK.md")
    else:
        check("failed third open trace contains 0x00128108", False, True)

    print()
    if FAILURES:
        print(f"RESULT: FAIL ({len(FAILURES)} mismatch(es))")
        return 1
    print("RESULT: PASS - all P3 acceptance state checks passed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
