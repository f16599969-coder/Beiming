# 《倒悬之海》星海剑鸣

- 标题画面 assets/title.webp 是为本作生成的静态原创封面插画。实机画卷取自游戏的 WebGL 帧缓冲。游戏场景在浏览器中实时渲染。
- 地图、罗盘、技能符号及二十八宿阵纹由本项目绘制，阵盘使用扫描金属纹理。字形采用 Ma Shan Zheng 的子集，许可文本随 credits.txt 提供。
- 下文保留《北冥》原声音频的制作说明与录音署名。本项目打包的是 kun.mp3 独立鲲鸣，原片的混音、母带和制作工程不在本游戏包中。

# 《北冥》声音制作记录

**母带**  [master.wav](master.wav) 是 24.000 秒的成片立体声混音。[kun.wav](kun.wav) 是 10.500 秒的鲲鸣独立音轨，保留尾音。两者均为 48 kHz、24 位 PCM。

**鲲的声音**  前段高鸣来自座头鲸歌。3 秒后的主长啸由同一片鲸歌的两种降速版本交叠，保留原声的滑音、换气和颤动。阿拉斯加的另一段鲸鸣在较远处回应。近处的低鸣和两侧反射增强了体量感。这是一段为神话生物设计的复合声音。

**乐谱**  《金翼》用五声音阶写成。琴弦、铜钵、弓弦、圆号、合唱、鼓膜和气流由脚本逐声部合成。音乐从水下持续音过渡到近景的拨弦，在 18.5 秒展开合奏。没有使用现成曲目。

## 录音与来源

| 片中用途 | 录音、提供者及原始页面 | 标示许可 |
| --- | --- | --- |
| 鲲鸣主体、前奏和低鸣 | [Humpbackwhale2.ogg · Spyrogumas](https://commons.wikimedia.org/wiki/File:Humpbackwhale2.ogg) | CC0 1.0 |
| 远处座头鲸上行呼声 | [Akhumphi1x.ogg · NOAA PMEL，阿拉斯加，1999 年冬](https://commons.wikimedia.org/wiki/File:Akhumphi1x.ogg) | 公有领域，PD-USGov-NOAA |
| 鲲鸣短促应答 | [Humpback Whale · National Park Service，阿拉斯加冰川湾](https://www.nps.gov/subjects/sound/sounds-humpback-whale.htm) | NPS Sound Gallery 公有领域 |
| 海水翻腾与振翅的低频层 | [Thunder · NPS Natural Sounds and Night Skies Division](https://www.nps.gov/subjects/sound/sounds-thunder.htm) | NPS Sound Gallery 公有领域 |
| 赤尾鵟长啸 | [R30-34-Red Tailed Hawk.wav · craigsmith](https://freesound.org/people/craigsmith/sounds/479610/) | CC0 1.0 |
| 破水浪涌 | [Watersplash · Sheyvan](https://freesound.org/people/Sheyvan/sounds/469608/) | CC0 1.0 |
| 气泡与水花 | [5 meters dive.wav · bruno.auzet](https://freesound.org/people/bruno.auzet/sounds/529794/) | CC0 1.0 |
| 羽片摩擦及下压的拟音 | [wing flaps layered.wav · martian](https://freesound.org/people/martian/sounds/19295/) | CC0 1.0 |

[CC0 1.0 声明](https://creativecommons.org/publicdomain/zero/1.0/) · [NPS 声音库与授权说明](https://www.nps.gov/subjects/sound/gallery.htm) · [冰川湾水听录音项目](https://www.nps.gov/glba/learn/nature/soundclips.htm)

Freesound 取自其高质量 MP3 试听文件，录音均经过截取、变速、滤波与空间处理。声音库的其他备选文件未加入混音。脚本实际使用的 8 个文件与校验值列于 [field-sources.csv](field-sources.csv)。

## 合成与校验

在安装 procedural-audio 的 Windows 环境下，可在本目录中运行下列命令。运行会重新生成同名 WAV。

~~~powershell
$soundPython = Join-Path $env:LOCALAPPDATA 'SoundSkills\venv\Scripts\python.exe'
& $soundPython -X utf8 .\master.py
~~~

[master.py](master.py) 内以秒标明视听同步点。用 --kun 可只生成鲲鸣。脚本依赖 procedural-audio 的 audio_kit，以及 NumPy、SciPy、SoundFile、pyloudnorm 和 Matplotlib。

母带共 1,152,000 采样帧，综合响度 −15.2 LUFS，四倍过采样测得峰值约 −1.42 dBTP。已分段试听成片音频，并在 258–6700 Hz 单声道模拟下复听鲲鸣。3–7.7 秒内，混音前鲸鸣分轨在 250–5000 Hz 频段的均方根电平比其余声部之和高约 11.8 dB。该模拟没有使用真机扬声器。
