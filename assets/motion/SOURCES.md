# 旅人与剑修动捕

动作源自 [Open Motion Project by ACCAD/The Ohio State University](https://accad.osu.edu/research/motion-lab/mocap-system-and-data)，采用 [Creative Commons Attribution 3.0 Unported（CC BY 3.0）](https://creativecommons.org/licenses/by/3.0/) 许可。下述动作数据已经裁切、重定向并混合，原始作者未参与本游戏制作。

| 原始档案 | 取用片段（30 fps，首帧为 0） | 用途 |
|---|---|---|
| [Male 1](https://accad.osu.edu/sites/accad.osu.edu/files/Male1_bvh.zip) | Male1_B3_Walk.bvh，约 31 至 132 帧，取三次右脚着地周期 | 步行 |
| Male 1 | Male1_C03_Run.bvh，第 8.4 至 27.7 帧插值 | 奔跑 |
| Male 1 | Male1_A2_Sway.bvh，第 14 至 134 帧，每 4 帧采样一次 | 站立重心换脚和御剑时躯干平衡 |
| [Male 2](https://accad.osu.edu/sites/accad.osu.edu/files/Male2_bvh.zip) | Male2_E2_JabRight.bvh，第 18 至 43 帧 | 快速出手和回收 |
| Male 2 | Male2_E4_CrossRight.bvh，第 11 至 44 帧 | 近战一式转髋、转肩和重心前移 |
| Male 2 | Male2_E20_DodgeRight.bvh，第 14 至 54 帧 | 闪避压肩与回正，向左时镜像 |
| Male 2 | Male2_E17_BlockMiddleHigh.bvh，第 9 至 28 帧 | 格挡抬臂与重心后移 |
| Male 2 | Male2_C19_RunToJumpToWalk.bvh，第 10 至 46 帧 | 起跳、提膝、展臂、落地收势 |
| Male 2 | Male2_D1_StandToReady.bvh，第 8 至 42 帧，每 2 帧采样一次 | 登剑过渡时肩、肘、腕的发力节奏 |
| Male 2 | Male2_E8_UppercutRight.bvh，第 7 至 40 帧 | 近战二式的屈髋、蹬地与转肩 |
| Male 2 | Male2_E12_BackfistRight.bvh，第 17 至 46 帧 | 近战三式的反身与随挥 |

游戏内嵌 `takes.json`。移动周期保留演员骨盆、脊柱、头颈、肩臂、手腕、足踝的运动，去除水平根位移，并按游戏地面、靴底和腿长重新解算落足。战斗截取第二位演员的徒手武术动作，叠加在原有剑招和施法动画上，使发力、命中和收招跟随技能时间。剑刃轨迹、御剑姿态、灵气悬停、游泳、手指结印、披帛及发束由游戏实时驱动。起跳与落地按垂直速度重新定时，支持不同起落高度。

## 重新生成动作

安装项目依赖后，从上表官网下载两份 ZIP，将表中 11 个 BVH 文件解压至同一目录。在项目根目录执行以下命令，参数为 BVH 所在目录。

```powershell
node assets/motion/retarget.mjs "./ACCAD"
node qa/motion-dynamics.cjs
node qa/capture17.cjs
```

转换脚本使用 Three.js 的 BVHLoader 求出世界关节位置，校正前向、标定骨长并重采样。改编后的距离与角度用万分之一米和万分之一弧度量化。游戏运行和离线版均无须下载源 ZIP。

本版 `takes.json` 共 33,538 字节。使用上表文件连续两次转换获得相同的 SHA-256 值 `0537F75BE55724DEA22BCD9D644FBF6090344DC82E6C15C3157014004E008EB8`。

`qa/capture17.cjs` 在与游戏相同骨长的独立骨架上检查转身、跑跳、灵气、御剑接地和近战。脚滑测量只计脚尖或脚跟连续两次采样距平地不超过 2 毫米的时段，抵消角色位移后计算平均水平漂移。该指标不反映渲染帧率，长袖、发束和衣摆仍需看实际游戏画面。

下载时记录的 SHA-256 校验值如下。

- Male1_bvh.zip · `1CD26AEAC2EE7F20E3C0FE5082E633201BB136A714AE8F684A4F34C4421F4627`
- Male2_bvh.zip · `F30DC56F8557D4B9F1BD6B8B0C4218C076471DE0A9C1A20F3BC4A8B776CC14B1`
