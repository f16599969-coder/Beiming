# 星海剑鸣 · 人物、邪魔与声音

- 主角内袍取自 Mint 的 [Chinese Emperor](https://mint.gg/free-3d-models/chinese-emperor)，原始 regent.glb 为 19,196 个三角面，包含材质。保留内袍及侧褶，按角色比例调整骨骼权重。交领、外衫、分片衣摆、佩玉、宽袖、披帛、束冠与发束另行设计并制作。
- 主角的面部取自 Mint 的 [East Asian Man Head](https://mint.gg/free-3d-models/east-asian-man-head)，原始 youth.glb 为 19,348 个三角面。适配了头骨、下颌、眉眼、额纹与眨眼，保留本作的发冠与动态发束。两件模型都按 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 许可发布，下载时为静态网格。骨架、蒙皮和动作混合由项目完成。

## 其他剑修与龙吟

- [Anime Wuxia Swordsman](https://mint.gg/free-3d-models/anime-wuxia-swordsman)，由 Mint 发布为 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。原始模型 wuxia.glb 有 19,122 个三角面，含贴图。用于部分对手。将长发与衣装分开处理，重建骨骼权重和衣片动态。角色面部另外采用 MakeHuman 的可动头部和肤质，详见 assets/avatar/SOURCES.md。
- [Ancient Chinese Warrior](https://mint.gg/free-3d-models/ancient-chinese-warrior)，由 Mint 发布为 CC0 1.0。原始模型 general.glb 有 19,664 个三角面，游戏取用头盔与盔缨并重新适配头骨和发束。
- [Dragon Roar.wav](https://freesound.org/people/icyjim/sounds/435207/)，icyjim，Freesound，CC0 1.0。使用音效页面的高品质 MP3 版本作为 roar.mp3。游戏通过 Web Audio 调制音高、音量包络和声源位置，混入原创合成声。
- 每个源模型各保留一份。tools/bundle.cjs 对运行时资产做量化和纹理压缩。src/regalia.js 负责造型和动作绑定。面具和贴金曲线由 src/faceplate.js 生成。模型原始精度与运行时叠加的几何细节分别计算。

## 天隙与蚀曜

- 终战铠甲采用 Mint 的 [Armored Demon Lord](https://mint.gg/free-3d-models/armored-demon-lord)，archon.glb 原始模型 19,278 三角面。依据铠甲纹理和面盔开孔加入灼痕、眼焰、随蓄力发光的胸甲，顶点动画驱动翼、手臂和衣角。烛轮、悬矛和裂隙由实时着色器生成。
- 两波邪魔共用 Mint 的 [Fantasy Dragon Skull](https://mint.gg/free-3d-models/fantasy-dragon-skull)，wraith.glb 原始模型 18,710 三角面。按阵营变化眼焰、骨色、尾焰和动作，不重复加载网格。
- 两项源模型均为 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)，保留原彩色、粗糙度和法线贴图。官方来源和作者可经上方链接核查。战斗音效由 Web Audio 实时合成。

## 宗门和龙门

以下静态原模来自 Mint，下载页均注明 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。三维比例、材质、空间布置、灯光、动作、实体碰撞与机关由本作重新适配。

| 源文件 | 来源 | 原始三角面 | SHA-256 |
|---|---|---:|---|
| loong.glb | [Chinese Dragon](https://mint.gg/free-3d-models/chinese-dragon) | 19,958 | 8A1FB2051293D69A6F6955A7494868088B210978E8D67D777D7805A1BD6AAA7A |
| paifang.glb | [Chinese Paifang Archway](https://mint.gg/free-3d-models/chinese-paifang-archway) | 19,142 | 8CB0870A9D065A8AEA502CCC62EB606AFB1466D1A6BFBCC0AE1FF6B756AFFD45 |
| ting.glb | [Chinese Temple Pavilion](https://mint.gg/free-3d-models/chinese-temple-pavilion) | 19,056 | 02403A5C348FADE5C59F51CDF652704C3D2308B3BD2279E0DCA0286787E15F94 |

重制通过 src/archonRig.js、src/eclipseCrown.js 和 src/cataclysm.js 为蚀曜魔君制作铠甲动作、兵器与独立攻防阶段。龙门的逆瀑、回声、金鲤与赤龙迎珠在 src/dragonGate.js 实时计算。
