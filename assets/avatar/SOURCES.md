# 角色模型与贴图来源

本页记录其他剑修使用的头部、发根和共用的织物来源。当前主角的头部与袍服出处见 assets/immortal/SOURCES.md，动捕出处见 assets/motion/SOURCES.md。饰件、衣纹、动态发束和动作混合由本工程完成，以下外部资产经过裁切、变形、重新分配纹理坐标和压缩。成品已经嵌入离线游戏。

## 头部、眼睛、眉睫与发型

- [MakeHuman 建模资产许可](https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md) 与 [MakeHuman 系统资产清单](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html) 标明下列美术资产适用 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。
- 使用 [hm08 基础网格](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/3dobjs/base.obj) 和 [macrodetails 形态](https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data/targets/macrodetails) 中的 asian-male-young.target、caucasian-male-young.target。原资产署名 Manuel Bastioni、Data Collection AB、Joel Palmius、Jonas Hauquier。仅保留头颈部分，在游戏中适配旅人的头冠和骨架。
- [系统资产包](https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip) 中使用 young_asian_male 的头部贴图区域、low-poly 眼球、brown 眼睛贴图、eyebrow005、eyelashes01 和 ponytail01 的发根部分。
- 上述头部网格和贴图分别合并为 features.bin 与 portrait.webp。顶点坐标、局部贴图坐标和索引采用 16 位量化。游戏代码在运行时追加头冠、鬓发、披帛等，眼睑、眼神和发束均受动作驱动。

## 衣料

- [Poly Haven 的 Crepe Satin](https://polyhaven.com/a/crepe_satin)，摄影 colormass，处理 Rico Cilliers。[Poly Haven 资产许可](https://polyhaven.com/license) 为 CC0 1.0。
- 从 1K OpenGL 法线、漫反射和粗糙度数据提取织物起伏与表面明暗，压缩重排至 crepe.webp。仅使用官网下载的纹理数据文件。

所有贴图在游戏内本地取用，游玩无需联网请求这些来源。

## 星海剑鸣 · 月白青衫

以下材质由 LivePBR 以 [CC0 1.0](https://livepbr.com/license/) 发布。项目保留运行时贴图，并在 Blender 主角工程中打包使用的图片。美术处理包含裁切、缩放、通道组合、绑到曲面、刺绣与色相调整。

| 原包标识 | 来源 | 本地输出 |
|---|---|---|
| hair | [Natural Black Straight Hair Cards](https://livepbr.com/textures/natural-black-straight-hair-cards/) | strands.webp 原色和透明度，fibre.webp 法线 XY 与发丝 ID |
| ivory | [Ivory Cloud Damask Lingluo Silk](https://livepbr.com/textures/ivory-cloud-damask-lingluo-silk/) | lingluo.webp 绫罗，warp.webp 织纹法线 |
| wave | [Peacock Teal Sea Wave Yunjin Silk](https://livepbr.com/textures/peacock-teal-sea-wave-yunjin-silk/) | yunjin.webp 云锦 |
| red | [Crimson Gold Lotus Hanfu Brocade](https://livepbr.com/textures/crimson-gold-lotus-hanfu-brocade/) | crimson.webp 绛红织金 |
| iris | [Deep Chestnut Brown Human Eye Iris](https://livepbr.com/textures/deep-chestnut-brown-human-eye-iris/) | chestnut.webp 虹膜 |
| skin | [Fair Natural Pore Human Skin](https://livepbr.com/textures/fair-natural-pore-human-skin/) | complexion.webp 肤质法线 |

仅重做上述派生贴图才需下载这六份原包。将 1K 版本存到 SEA_WORK 目录，按 silk-原包标识.zip 命名，执行 `node tools/fabric.cjs`。脚本先核对所有原包的 SHA-256。运行游戏和重建网页均不需要联网获取该批原包。
