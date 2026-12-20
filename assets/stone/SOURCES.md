# 星海剑鸣 · 建筑、山石与植被

下列资产来自 [Poly Haven](https://polyhaven.com/en/license)，按 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 许可使用。作者名单来自 Poly Haven 的资产目录。

| 本地名称 | 材质 | 作者 | 游戏中的位置 |
| --- | --- | --- | --- |
| timber | [Rough Wood](https://polyhaven.com/a/rough_wood) | Rob Tuytel | 门窗、梁柱、栈道 |
| tile | [Grey Roof 01](https://polyhaven.com/a/grey_roof_01) | Rob Tuytel | 瓦顶、塔檐 |
| wall | [Worn Mossy Plasterwall](https://polyhaven.com/a/worn_mossy_plasterwall) | Amal Kumar | 斑驳的外墙 |
| ashlar | [Seaworn Stone Tiles](https://polyhaven.com/a/seaworn_stone_tiles) | Dimitrios Savva | 湿石街、基座、星阙台阶 |
| granite | [Rock Face 03](https://polyhaven.com/a/rock_face_03) | Dario Barresi 摄影，Rico Cilliers 处理 | 山峦表面、岩壁颗粒 |
| cliff | [Marble Cliff 04](https://polyhaven.com/a/marble_cliff_04) | Amal Kumar | 山脊、海底礁壁、天外浮岛 |
| basalt | [Dark Rock](https://polyhaven.com/a/dark_rock) | Amal Kumar | 浮岛下部、玄岩和山体断面 |
| bronze | [Metal Plate 02](https://polyhaven.com/a/metal_plate_02) | Rob Tuytel | 金属阵纹、浑天仪、魔君甲胄表面 |
| moss | [Mossy Rock](https://polyhaven.com/a/mossy_rock) | Rob Tuytel | 星阙山石的苔藓层 |
| pine | [Pine Tree 01](https://polyhaven.com/a/pine_tree_01) | Rob Tuytel 摄影，Rico Cilliers 建模 | 从松枝的颜色与透明通道裁取针叶，组成随风摆动的树冠 |

除松枝外，从各素材的官方文件清单下载 1K JPG 的 Diffuse、nor_gl 和 arm 三张贴图，依清单校验 MD5。将颜色与环境遮蔽合成，按场景统一色调。后缀 -nr 的 WebP 以 RG 存切线空间的法线 XY，B 存粗糙度。山体使用三个投影方向，避免陡壁或悬崖底部纹理拉长。

assets/stone 已含构建与运行需要的所有贴图。若要从扫描原图重新处理，在一个工作目录中按 <slug>.json 保存 https://api.polyhaven.com/files/<slug> 的清单，并将三个来源文件分别命名为 <slug>-Diffuse.jpg、<slug>-nor_gl.jpg 和 <slug>-arm.jpg。松枝用 pine_tree_01-twig_diff.jpg 和 pine_tree_01-twig_alpha.jpg。执行 `node tools/stone.cjs 工作目录`。也可在末尾加本地名称，单独生成一种材质。本项目没有打包 Poly Haven 站点的展示图或网页。

## 星衡殿 · 梁枋与朱柱

下列两种材质由 [LivePBR](https://livepbr.com/license/) 发布。2026 年 12 月 20 日取得 1K PBR 版本，两份原包内的 LICENSE-CC0.txt 均标为 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。

| 文件 | 原材质 | 使用及加工 |
| --- | --- | --- |
| xuanzi.webp | [Temple Xuanzi Spiral Floral Painted Timber Beam](https://livepbr.com/textures/temple-xuanzi-spiral-painted-beam/) | 保留中间一排三朵旋花和金边，结合原金属遮罩调整金线粗糙度。按横枋各面单独展开，避免长梁拉伸图案。 |
| vermilion.webp | [Imperial Vermilion Lacquered Palace Pillar Wood](https://livepbr.com/textures/imperial-vermilion-lacquered-pillar-wood/) | 将朱漆色与木纹的明暗分开调整，沿柱身纵向铺设。 |

两张 WebP 的 RGB 来自原色、环境遮蔽和高度，Alpha 保存线性粗糙度。游戏与 Blender 均按不透明材质读取。重制时将两个页面的 1K PBR ZIP 分别另存为 `xuanzi.zip` 和 `vermilion.zip`，置于 `SEA_WORK` 指定的工作目录。项目根目录执行 `node tools/temple-finish.cjs`，脚本先核验原包 SHA-256，可加参数 `xuanzi` 或 `vermilion` 单独处理一项。游戏运行和日常构建不依赖原包。

## 龙门赤龙

龙鳞采用 LivePBR [Crimson Volcanic Fire Dragon Scales](https://livepbr.com/textures/crimson-volcanic-fire-dragon-scales/)，按 [CC0 1.0](https://livepbr.com/license/) 发布。将 1K 原包存为 SEA_WORK 下的 `shrine-scaled.zip`，用 `node tools/firedrake.cjs` 核对源包并生成 768 像素的 `dawnscale.webp`。RG 保存线性法线 XY，B 来自原色红通道，Alpha 保存高度。保留龙身原有设色，仅在鳞片上叠加细节。
