# 倒悬之海 · 星海剑鸣

[中文试玩](https://f16599969-coder.github.io/Beiming/?v=starfall17b)　·　[Play in English](https://f16599969-coder.github.io/Beiming/en.html?v=starfall17b)　·　[English guide](README.en.md)　·　[中英文离线包](https://github.com/f16599969-coder/Beiming/releases/download/starfall-17/Beiming-Starfall-Offline-ZH-EN.zip)

古城的海不见了。抬头看，鲲正从屋脊上方游过。

![天外星阙，游戏实机画面](https://f16599969-coder.github.io/Beiming/screen0.jpg)

### 从古街出发

- 在长街上按住空格，踏云越过屋檐。按 **F** 御剑，抬头朝海面飞，穿出海水去看天外星阙。
- 按 **M** 去龙门悬瀑。走到桥中央向右上悬阶，在听雨亭鸣钟，回头看金鲤逆流而上。穿过水帘，在明珠前按 **E** 唤醒赤龙。
- 在高空按 **6** 施放天倾。清掉裂隙中两波邪魔，迎战蚀曜魔君。大世界的胜利封印保存在本地，想再战可前往问剑台。按 **T** 能复原山河，保留已获得的封印。

| 龙门悬瀑 | 七曜天倾 | 蚀曜魔君 |
|:---:|:---:|:---:|
| ![龙门](https://f16599969-coder.github.io/Beiming/screen1.jpg) | ![天倾](https://f16599969-coder.github.io/Beiming/screen2.jpg) | ![魔君](https://f16599969-coder.github.io/Beiming/screen3.jpg) |

### 操作

| 动作 | 键鼠 |
|---|---|
| 走动、转向、切换急速 | WASD、鼠标、Shift |
| 跳跃、踏云短飞 | 轻按、长按空格 |
| 御剑、升降、交互 | F、空格 / C、E |
| 地图传送、切换视角、拍照 | M、V、P |
| 锁敌、追斩、瞬移、格挡 | X、Q、Z、B |
| 招式、修复山河 | 1–6、T |
| 全屏、释放指针、暂停 | L、I 或 Alt、Esc |

手机左侧移动，右侧滑动转向，点屏幕按钮施法。若微信内无法启动 3D，请用右上角菜单在 Safari 或系统浏览器中打开。电脑建议用支持 WebGL 2 的独立浏览器窗口，开启硬件加速。封面可切换中英文，场景里的匾额保留汉字。

[中文二维码](https://f16599969-coder.github.io/Beiming/qr-zh.png)　·　[英文二维码](https://f16599969-coder.github.io/Beiming/qr-en.png)　·　[下载与版本说明](https://github.com/f16599969-coder/Beiming/releases/tag/starfall-17)

### 离线与源码

解压离线包，双击 `Beiming-ZH.html` 或 `Beiming-EN.html`。游戏和素材已内嵌，无需启动服务器。离线文件、不同设备与浏览器之间不自动同步存档。

`main` 用于 GitHub Pages。[source 分支](https://github.com/f16599969-coder/Beiming/tree/source) 包含运行源码、游戏素材、构建脚本及测试，也可[直接下载源码](https://github.com/f16599969-coder/Beiming/archive/refs/heads/source.zip)。在有 Node.js 和 npm 的电脑上执行以下命令。此版已使用 Node.js 26 验证。

```sh
git clone --single-branch --branch source https://github.com/f16599969-coder/Beiming.git Beiming
cd Beiming
npm install
npm run build:wx
npm run build:en
npm run test:world
npm run test:rig
```

`build:wx` 输出中文离线文件 `倒悬之海.html` 和双语站点 `wx-site/`。`build:en` 输出英文离线文件 `dist/The-Inverted-Sea.html`。安装 Edge 后可以运行 `npm run test:release`，把环境变量 `SEA_LANG` 设为 `en` 即可检查英文版。

[模型、动作、字体与音频等素材来源及许可](credits.txt)
