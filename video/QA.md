# FINAL_QA — TradeLock「THE FOURTH TAP」108.1 s · v4

验收对象：`package-v4/`（交付文件在本仓库 `video/` 目录，主片为 `final_TradeLock_108s.mp4`）。v4 用 TradeLock `tk` 材质/物理/镜头层 + shotcraft 共享 fixtures 重做 16 镜；旁白、混音、字幕时码不变。

## 0. 结论

| 项 | 结果 |
| --- | --- |
| 片长与旁白同步 | **通过** — 3243 帧 = 108.100 s；旁白 108.049 s 放在 0.000 s，尾部 0.05 s |
| 旁白完整性 | **通过** — 与最终混音 0.5–20 s 互相关 **r = 0.9867**，lag 0.000 ms；未裁剪/变速/重生成 |
| 响度与真峰 | **通过** — **−16.0 LUFS-I**，True Peak **−3.1 dBTP**（限 −1.0） |
| 字幕 | **通过** — SRT/ASS 39 条；主片烧录 **38 条**（末条 `DISCIPLINE BY DESIGN.` 与片尾字标重复，不烧） |
| 真值边界 | **通过** — 三段真实回执哈希/区块号；纪律锁全片 `PENDING`；开场 `SCENARIO SIMULATION · NOT ON-CHAIN` |
| 画面 | **通过（设计停顿型）** — 16 镜均有 Stage/Camera；关键动作 Punch、快速段 SpeedWrap；逐镜抽帧核对 |

## 1. 旁白

| 项 | 实测 |
| --- | --- |
| 原始文件 | `TRADELOCK_VO_EN_slow.mp3`（2,594,942 B，SHA-256 `9cb8abec…ac3c`） |
| 时长 | **108.049 s**（5,186,366 采样 @48 k） |
| 处理 | **无**；混音里只有 −0.4 dB 电平微调 |
| 入片 | 0.000 s，单轨居中 |
| 完整性 | 最终混音 vs 原 VO 在 0.5–20 s：**r = 0.9867** |

## 2. 混音

| 项 | 实测 |
| --- | --- |
| `final_mix.wav` | 48 kHz / 24-bit / 2 ch / 108.100 s |
| 综合响度 | **−16.0 LUFS-I** |
| True Peak | **−3.1 dBTP** |
| 无 BGM 版 | `final_mix_nobgm.wav`，**−16.0 LUFS-I / −3.3 dBTP** |
| 结构 | 0:00–0:23.3 无 BGM；23.3 淡入；1:35.42 硬切；旁白自动闪避最深 −7 dB |

## 3. 字幕

| 项 | 实测 |
| --- | --- |
| `captions.en.srt` | 39 条，首条 0:00.400，末条 1:46.449 |
| `captions.en.ass` | 1920×1080，Inter 52 px，白 `#F4F7FA`，描边 2.2 + 阴影 1.6，MarginV 80，`\fad(140,140)` |
| `captions.en.burn.ass` | **38 条**（去掉与片尾字标重复的末条） |
| `captions.zh.srt` | 39 条中文对译，不烧录 |
| 对齐 | 39 条窗口内均有语音，最低 −20.4 dBFS，无空窗；五处 2.000 s 间隙落在幕间 |

## 4. 画面

| 项 | 实测 |
| --- | --- |
| 帧数 / 时长 | 3243 帧 / 108.100 s（容器 108.16 s，AAC 补齐） |
| 分辨率 / 帧率 | 1920×1080 / 30 fps / H.264 High / yuv420p / bt709 |
| 实现 | 16 镜全部 `tk` + `components/shotcraft`；每镜 `Stage` + `Camera`；`Punch` / `SpeedWrap` / `Num` |
| 字体 | Inter（正文）/ JetBrains Mono（读数）/ Space Grotesk（大字与品牌） |
| 抽检 | 0–108 s 每幕至少一帧：开场 $5,000 账户、账本刹车、票根定格、准星咬合、glitch、DISCIPLINE、TradeLock 聚光、三表、规则卡、终端、飞线、收据、+11.682129、证据扫描、前后对比、片尾字标 |

### 已知取舍

- 开场 $5,000 是 4,940→5,000 的短计数（约 3.2 s 落定）；旁白 1.7 s 说 "Five thousand dollars"，画面 2 s 时约 4,978。保留计数手感，不改成硬切。
- 主片用 **clean film + ASS 38 烧录**；`film-subs.mp4` 是「字幕已在画面内」的备用版，不参与 v4 主交付。
- 片内 `Subs` 默认关闭（`SUBS_ON=false`），避免与 ASS 烧录重复。
- 没有加 whisper 层；没有 live 产品页录屏；ACT 05 收据是按真实回执重绘的 UI，不是浏览器截图。

## 5. 真值边界

- source `0x095a1dd4…416608` @12225673；relay `0xc3ee9f90…21242d` @9404169；callback `0x011ead4e…3d9795` @12225674。
- 纪律锁全片 `PENDING`；第 14 镜第四行括号不合。
- 无新增/编造哈希、地址、交易成功记录；无收益承诺。

## 6. 交付文件实测

| 文件 | 帧数 / 时长 | 视频 | 音频 | 实测 |
| --- | --- | --- | --- | --- |
| `final_TradeLock_108s.mp4` | 3243 / 108.100 s | 1920×1080 · 30 fps · H.264 | AAC 48 kHz 2 ch | 52,105,217 B · −16.0 LUFS · −3.1 dBTP · 烧 38 条字幕 |
| `final_TradeLock_108s_no-bgm.mp4` | 3243 / 108.100 s | 同上 | 同上 | 52,039,104 B · −16.0 LUFS · −3.3 dBTP · 烧 38 条字幕 |
| `final_TradeLock_108s_master.mp4` | 3243 / 108.100 s | 同上（crf 16） | 同上 | 88,596,667 B · −16.0 LUFS · −3.1 dBTP · 无字幕 |
| `final_mix.wav` | 108.100 s | — | 48 kHz / 24-bit / 2 ch | 31,132,902 B |
| `TRADELOCK_VO_EN_slow.mp3` | 108.049 s | — | 44.1 kHz / 192 kbps | 2,594,942 B · 与原件同一文件 |
