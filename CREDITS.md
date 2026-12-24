# Credits & Licenses

本项目中的礼盒、缎带、飞屑以及 28 件礼物里的 24 件由代码程序化生成；另有 4 件礼物使用 Poly Haven 的 CC0 高清扫描模型。其余贴图、HDRI 与字体为第三方免费素材，来源与授权如下。

## 3D 模型（Poly Haven，CC0）

| 文件 | 素材 | 用在哪里 | 来源 | 授权 |
| --- | --- | --- | --- | --- |
| `public/assets/gifts/apple/*` | Food Apple 01 (1K) | 套网套的平安果（N） | [Poly Haven](https://polyhaven.com/a/food_apple_01) | CC0 |
| `public/assets/gifts/sweetpotato/*` | Sweet Potato (1K) | 街头热烤红薯（N） | [Poly Haven](https://polyhaven.com/a/sweet_potato) | CC0 |
| `public/assets/gifts/coal/*` | Rock 07 (1K) | 圣诞老人的差评煤块（N） | [Poly Haven](https://polyhaven.com/a/rock_07) | CC0 |
| `public/assets/gifts/camera/*` | Camera 01 (1K) | 徕卡复古旁轴相机（SR） | [Poly Haven](https://polyhaven.com/a/camera_01) | CC0 |

以上模型均直接下载自 Poly Haven（1K glTF + 贴图），未做额外修改，仅在运行时做缩放与摆位。

## HDRI

| 文件 | 素材 | 来源 | 授权 |
| --- | --- | --- | --- |
| `public/assets/hdri/christmas_studio_01_2k.hdr` | Christmas Photo Studio 01 (2K HDR) | [Poly Haven](https://polyhaven.com/a/christmas_photo_studio_01) | CC0 |

## PBR 贴图（Poly Haven）

| 文件 | 素材 | 来源 | 授权 |
| --- | --- | --- | --- |
| `public/assets/wood/*` | Wood Table 001 | [Poly Haven](https://polyhaven.com/a/wood_table_001) | CC0 |
| `public/assets/velvet/*` | Velour Velvet | [Poly Haven](https://polyhaven.com/a/velour_velvet) | CC0 |
| `public/assets/satin/*` | Crepe Satin | [Poly Haven](https://polyhaven.com/a/crepe_satin) | CC0 |

## PBR 贴图（ambientCG）

| 文件 | 素材 | 来源 | 授权 |
| --- | --- | --- | --- |
| `public/assets/paper/liner_*` | Paper 001 | [ambientCG](https://ambientcg.com/view?id=Paper001) | CC0 |
| `public/assets/paper/crease_*` | Paper 003 | [ambientCG](https://ambientcg.com/view?id=Paper003) | CC0 |
| `public/assets/ornaments/o001/*` | Christmas Tree Ornament 001（桌面静态装饰） | [ambientCG](https://ambientcg.com/view?id=ChristmasTreeOrnament001) | CC0 |
| `public/assets/ornaments/o002/*` | Christmas Tree Ornament 002（桌面静态装饰） | [ambientCG](https://ambientcg.com/view?id=ChristmasTreeOrnament002) | CC0 |
| `public/assets/ornaments/o013/*` | Christmas Tree Ornament 013（桌面静态装饰） | [ambientCG](https://ambientcg.com/view?id=ChristmasTreeOrnament013) | CC0 |

## 包装纸图案（Solflare）

| 文件 | 图案 | 来源 | 说明 |
| --- | --- | --- | --- |
| `public/assets/wrap/evergreen.jpg` | Evergreen Ornaments | [Solflare Wrapping Paper](https://www.solflare.com/wrapping-paper/) | 免费可下载 / 打印的无缝图案（300 dpi 原图缩至 1400 px 宽） |
| `public/assets/wrap/midnight.jpg` | Midnight Blue | 同上 | 同上 |
| `public/assets/wrap/snowday.jpg` | Snow Day Ornaments | 同上 | 同上 |
| `public/assets/wrap/fairylights.jpg` | Fairy Lights | 同上 | 同上 |

> 注意：Solflare 提供这些包装纸免费下载与打印，但页面未给出明确的开放许可（如 CC0 / 商用授权）。个人 / 学习 / 演示用途没有问题；如需商用发布，请先向 Solflare 确认授权，或替换为自有 / CC0 图案。

## 字体（Google Fonts，SIL Open Font License 1.1）

| 字体 | 文件 | 来源 |
| --- | --- | --- |
| Cinzel（500–700） | `src/assets/fonts/cinzel-normal.woff2` | [Google Fonts](https://fonts.google.com/specimen/Cinzel) |
| Cormorant Garamond Italic（500–600） | `src/assets/fonts/cormorant-italic.woff2` | [Google Fonts](https://fonts.google.com/specimen/Cormorant+Garamond) |
| Noto Serif SC（600–900） | `src/assets/fonts/notoserif-normal.woff2` | [Google Fonts](https://fonts.google.com/noto/specimen/Noto+Serif+SC) |
| Noto Sans SC（400–700） | `src/assets/fonts/notosans-normal.woff2` | [Google Fonts](https://fonts.google.com/noto/specimen/Noto+Sans+SC) |

仅包含游戏用到的字符子集，可用 `python3 scripts/fetch_fonts.py src/assets/fonts src/fonts.css .` 重新生成。

## 代码依赖

| 依赖 | 授权 |
| --- | --- |
| [three.js](https://threejs.org/) 0.174 | MIT |
| [Vite](https://vite.dev/) 6 | MIT |

## 音效

全部音效由 `src/audio.js` 使用 WebAudio API 实时合成，未使用任何外部音频素材。
