# Credits & sources

## Status note (2026-11-28 16:10 UTC+8)

This credit sheet was written for the v3 cut, before the P3 acceptance run. The stop-loss exits,
the `RiskManager` lock and the rejected third open listed below as "not yet verified" were
subsequently verified on-chain; see [`../evidence/P3_FINAL_REPORT.md`](../evidence/P3_FINAL_REPORT.md).
The film keeps its `PENDING` discipline-lock frame **by design**: what was verified is automatic
exit plus a loss-streak lock, not click-level blocking of a trading app.

## On-chain facts used in the film

| Item | Value | Source |
| --- | --- | --- |
| TradeGuardVault (Sepolia) | `0x6006d3a6a3fd973A01665374797498615F90FC49` | `deployments/SEPOLIA_CORE.md`, deployment receipt `0xee81…09cb` |
| RiskManager (Sepolia) | `0x8a8DD298F0167b368792E98D710b2E5ecC1f84AE` | `deployments/SEPOLIA_CORE.md`, receipt `0x4e12…6df5` |
| Test pool (Sepolia, self-built V2-compatible) | `0x310ec3712542f47b3dc0FCf28203329d754cc041` | `deployments/SEPOLIA_CORE.md` |
| TradeGuardReactive (Lasna) | `0x87CAb0b71dbE4514e9232a2494fC1B2fb9de24dF` | `deployments/LASNA_REACTIVE.md`, receipt `0x83d3…4346c` |
| TradeGuardCallback (Sepolia) | `0x079B95Ed4721fCAccB327d71a4fa51FcCed5A080` | `deployments/SEPOLIA_CALLBACK.md`, receipt `0xcbe5…5419` |
| First position open | tx `0xac0ba6642ff236e93a8ec9553a099090c2535ec90134a72b44086f134c8d9321` | `DEMO_EVIDENCE.md`; not used as an exit receipt |

The film's ACT 05 receipt card is a UI rebuilt from the real receipts, not a block-explorer
screenshot. The three exit/callback receipts shown in the film come from the P3 run documented in
`evidence/P3_FINAL_REPORT.md`; no hash, address or successful-transaction record was invented.

## Music & SFX

| Asset | Author | License | Use |
| --- | --- | --- | --- |
| “Dark Pulse” (Freesound 789282) | Matio888 | CC-BY-4.0 | BGM bed, trimmed and ducked under VO |
| “Riser Quick 2” (Freesound 376576) | original_sound | CC-BY-3.0 | transitions into evidence / lock / rejection / close |
| “Metal Lock - Oven” (Freesound 672747) | DaniloSFX | CC0-1.0 | RiskManager lock clunk |
| “19_UI_Game_Error_SFX” (Freesound 869284) | SignatureSoundsOrg | CC0-1.0 | rejection buzz |
| DrawAI built-in `whoosh.wav` / `impact.wav` | DrawAI | MIT | scene cuts / low hits |
| Procedural UI ticks | this project | generated | rule rows, table rows, receipt scan |

## Voices

- Reference: user-supplied `031-doomer-dan.wav` (9.76 s, “Doomer Dan” character).
- Base TTS: `en-US-EricNeural` / `zh-CN-YunjianNeural` (Microsoft Edge TTS).
- Voice conversion: **ChatterboxVC** (Resemble AI, MIT) — S3 speech tokens from the base track are
  re-synthesised with the reference speaker embedding. This preserves sentence timing and content;
  it is a zero-shot conversion, not a trained clone.
- The uploader is responsible for having the rights to reuse the reference voice.

## v2 additional SFX

| Asset | Author | License | Use |
| --- | --- | --- | --- |
| “Glass Shattering and Falling” (Freesound 336425) | 221Beimesche | CC0-1.0 | fourth-tap glass break |
| “Cell Notification Vibrate” (Freesound 688629) | CoryCoolguy | CC0-1.0 | loss notifications / phone buzz |
| “SLOW HEARTBEAT” (Freesound 249716) | daandraait | CC0-1.0 | opening tension bed |

## Fonts

- Noto Sans SC / Noto Serif SC — bundled with the DrawAI motion asset pack (SIL OFL).
- Inter, JetBrains Mono, Space Grotesk — SIL OFL.
- Segoe UI / Consolas — Windows system fonts used for the UI.

## Film variants

| File | Description |
| --- | --- |
| `final_TradeLock_108s.mp4` | Verified cut: English burned-in captions, real receipts in the evidence act |
| `final_TradeLock_108s_bilingual.mp4` | Chinese/English burned-in variant, produced from a separate scene project; its evidence act keeps on-screen `SAMPLE` identifiers, so it is a presentation variant only. Matching subtitles: `final_TradeLock_108s_bilingual.srt` |

## Licence of the film itself

The film and its stills are published here for demonstration purposes as part of the TradeLock
project. The CC-BY tracks above require attribution when the film is re-published; the credits in
this file satisfy that requirement.
