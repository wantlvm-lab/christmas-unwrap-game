# Credits & Licenses

本项目中的礼盒、缎带、飞屑以及 57 件礼物里的 50 件由代码程序化生成（含重新制作的劳力士绿水鬼、PS5、打死结的数据线、只剩 2 厘米的铅笔、6 张无限使用卡 / 头等舱黑卡，新增的 15 件普通款与 5 件稀有款，以及 Grok 4.8 预告图标 / Neon 2 泄露图标两件彩蛋图标模型——图标与字样全部用 Canvas 现场绘制，不含第三方图片素材）；4 件礼物使用 Poly Haven 的 CC0 扫描模型；10 克拉无瑕钻石使用 Grab3D 的 CC0 宝石模型；赛博皮卡与星舰飞船（仅二级飞船本体）使用 CC BY 4.0 的现成 GLB 模型。其余贴图、HDRI 与字体为第三方免费素材，来源与授权如下。

## 3D 模型（Poly Haven，CC0）

| 文件 | 素材 | 用在哪里 | 来源 | 授权 |
| --- | --- | --- | --- | --- |
| `public/assets/gifts/apple/*` | Food Apple 01 (1K) | 套网套的平安果（N） | [Poly Haven](https://polyhaven.com/a/food_apple_01) | CC0 |
| `public/assets/gifts/sweetpotato/*` | Sweet Potato (1K) | 街头热烤红薯（N） | [Poly Haven](https://polyhaven.com/a/sweet_potato) | CC0 |
| `public/assets/gifts/coal/*` | Rock 07 (1K) | 圣诞老人的差评煤块（N） | [Poly Haven](https://polyhaven.com/a/rock_07) | CC0 |
| `public/assets/gifts/camera/*` | Camera 01 (1K) | 徕卡复古旁轴相机（SR） | [Poly Haven](https://polyhaven.com/a/camera_01) | CC0 |

以上模型均直接下载自 Poly Haven（1K glTF），未改动网格；为了减小首屏体积，18 张贴图在下载后统一由 1024 压缩到 512 × 512 JPEG（文件名仍保留 `_1k` 后缀），运行时只做缩放与摆位。

## 3D 模型（Grab3D，CC0）

| 文件 | 素材 | 用在哪里 | 来源 | 授权 |
| --- | --- | --- | --- | --- |
| `public/assets/gifts/diamond/diamond.glb`（附 `LICENSE.txt`） | Fantasy Diamond | 10 克拉无瑕钻石（SSR） | [Grab3D](https://grab3d.com/models/props/fantasy-diamond/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |

**10 克拉无瑕钻石（`diamond.glb`）**：Grab3D 的 “Fantasy Diamond”（CC0 1.0，原包 `LICENSE.txt` 一并放在同目录）。glTF 共 1262 个三角面，包含宝石（圆形明亮式切工 57 个切面，腰围直径约 10 cm，默认使用 glTF 透射 + IOR 2.4 材质）与金色边饰两个网格；模型由 Blender 脚本程序化建模，未使用生成式 AI 直接生成几何或贴图（Grab3D 官方 AI 披露）。本项目在 `src/gifts/diamond.js` 中只保留宝石网格、丢弃金色边饰，运行时把材质替换为自建的冰蓝高透 + 虹彩材质（离线时退回代码生成的 16 边明亮式 lathe）；黑漆展台、红丝绒垫、铭牌、光晕与粒子均为代码生成。文件本身未作修改。

## 3D 模型（CC BY 4.0）

| 文件 | 素材 | 用在哪里 | 作者 / 整理 | 来源 | 授权 |
| --- | --- | --- | --- | --- | --- |
| `public/assets/gifts/starship/starship-v3-ship.glb` | SpaceX Starship Block 3（仅飞船 / 二级本体） | SpaceX 星舰飞船（隐藏） | [Clarence365](https://sketchfab.com/clarence365)，经 [uchusen-rockets](https://github.com/johnmorrisdotca/uchusen-rockets) 整理 | [Sketchfab](https://sketchfab.com/3d-models/spacex-starship-block-3-6f6c6f88a3eb4b4d822fdca66733fbb2) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `public/assets/gifts/cybertruck/cybertruck.glb` | Tesla Cybertruck 2025 | 特斯拉 Cybertruck（SSR） | [Nieve5677](https://sketchfab.com/niev)，经 [aditano/tesla-studio](https://github.com/aditano/tesla-studio) 整理 | [Sketchfab](https://sketchfab.com/3d-models/tesla-cybertruck-2025-0fe4980c8cbc441382bfb7d4cf9f092e) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

**星舰飞船（`starship-v3-ship.glb`）**：原作者 Clarence365 的 “SpaceX Starship Block 3”（CC BY 4.0）。uchusen-rockets 项目将其减面（原始 913,217 三角面）、去掉 logo / 字样 / 序列号、按公开尺寸缩放，并拆分为助推器与飞船两个文件，移除不可见的载荷舱内部、合并重命名材质。本项目**只使用其中的飞船（二级）文件** `starship-v3-ship.glb`（637 KB），不含助推器；运行时在 `src/gifts/hidden.js` 中调整朝向与缩放（`STARSHIP_TARGET_H`），并叠加程序化尾焰、灯光与粒子。

> 本作品基于 “SpaceX Starship Block 3” (https://sketchfab.com/3d-models/spacex-starship-block-3-6f6c6f88a3eb4b4d822fdca66733fbb2) by Clarence365 (https://sketchfab.com/clarence365) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)，并经 uchusen-rockets (https://github.com/johnmorrisdotca/uchusen-rockets) 修改。

**赛博皮卡（`cybertruck.glb`）**：原作者 Nieve5677 的 “Tesla Cybertruck 2025”（CC BY 4.0）。aditano/tesla-studio 项目把原始 FBX（72,672 三角面）统一为米制 / +Y 向上 / −Z 朝前、车长缩放到 5.683 m，再以无损 meshopt 压缩导出 GLB（该仓库代码为 GPL-3.0，模型本身仍按 CC BY 4.0 授权）。本项目加载时丢弃了导出中悬浮在车顶上方的 3 个 48 三角面游离块，把车身居中并将车宽统一到 2.0316 m；`src/gifts/legendary.js` 在运行时按连通分量把网格拆成 9 种材质（不锈钢、玻璃、轮胎、轮毂、内饰、饰条、货箱盖、前灯带、尾灯），并叠加程序化灯光与粒子。

> 本作品基于 “Tesla Cybertruck 2025” (https://sketchfab.com/3d-models/tesla-cybertruck-2025-0fe4980c8cbc441382bfb7d4cf9f092e) by Nieve5677 (https://sketchfab.com/niev) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)，并经 aditano/tesla-studio (https://github.com/aditano/tesla-studio) 修改。

> 说明：以上两个模型均非 Tesla 或 SpaceX 官方出品或背书；相关商标归其各自所有者所有，模型文件中不含厂商 logo 或字样。

### 展柜缩略图

`public/assets/thumbs/*.webp`（57 张，480 × 360，平均约 8 KB）由本项目用游戏内同一套礼物模型与揭晓灯光在本地渲染、裁切后生成，不含任何额外第三方素材。

## HDRI

| 文件 | 素材 | 来源 | 授权 |
| --- | --- | --- | --- |
| `public/assets/hdri/christmas_studio_01_1k.hdr` | Christmas Photo Studio 01 (1K HDR，1.6 MB) | [Poly Haven](https://polyhaven.com/a/christmas_photo_studio_01) | CC0 |

> 早期版本使用 2K HDR（约 6.3 MB），已替换为 1K 以减小包体。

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
