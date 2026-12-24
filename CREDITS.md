# Credits & Licenses

本项目的 3D 模型（礼盒、缎带、飞屑等）由代码程序化生成；贴图、HDRI 与字体为第三方免费素材，来源与授权如下。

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
| `public/assets/ornaments/o001/*` | Christmas Tree Ornament 001 | [ambientCG](https://ambientcg.com/view?id=ChristmasTreeOrnament001) | CC0 |
| `public/assets/ornaments/o002/*` | Christmas Tree Ornament 002 | [ambientCG](https://ambientcg.com/view?id=ChristmasTreeOrnament002) | CC0 |
| `public/assets/ornaments/o006/*` | Christmas Tree Ornament 006 | [ambientCG](https://ambientcg.com/view?id=ChristmasTreeOrnament006) | CC0 |
| `public/assets/ornaments/o007/*` | Christmas Tree Ornament 007 | [ambientCG](https://ambientcg.com/view?id=ChristmasTreeOrnament007) | CC0 |
| `public/assets/ornaments/o013/*` | Christmas Tree Ornament 013 | [ambientCG](https://ambientcg.com/view?id=ChristmasTreeOrnament013) | CC0 |
| `public/assets/ornaments/o014/*` | Christmas Tree Ornament 014 | [ambientCG](https://ambientcg.com/view?id=ChristmasTreeOrnament014) | CC0 |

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
