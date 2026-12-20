# The Inverted Sea · Starfall

[Play in English](https://f16599969-coder.github.io/Beiming/en.html?v=starfall17b) · [中文试玩](https://f16599969-coder.github.io/Beiming/?v=starfall17b) · [中文说明](README.md) · [Download both languages](https://github.com/f16599969-coder/Beiming/releases/download/starfall-17/Beiming-Starfall-Offline-ZH-EN.zip)

The sea has vanished from an ancient city. Look up. A great Kun is swimming above the rooftops.

![Celestial Sect in the running game](https://f16599969-coder.github.io/Beiming/screen0.jpg)

### Three things to try

- Hold Space to glide over the eaves. Press **F** to ride your sword, look up and fly through the ocean to reach the Celestial Sect.
- Press **M** and travel to Dragonfall. Halfway across the bridge, climb the floating steps to your right. Ring the bell at Rain Pavilion and turn to watch the carp swim up the falls. Pass through the water curtain and press **E** at the pearl to wake the dragon.
- Cast Heavenfall with **6**. Clear two waves of demons to face the Eclipse Lord. Winning seals him away in your local save. Visit the Sword Trial for a rematch. Press **T** to rebuild the realm while keeping the seal.

| Dragonfall | Heavenfall | Eclipse Lord |
|:---:|:---:|:---:|
| ![Dragonfall](https://f16599969-coder.github.io/Beiming/screen1.jpg) | ![Heavenfall](https://f16599969-coder.github.io/Beiming/screen2.jpg) | ![Eclipse Lord](https://f16599969-coder.github.io/Beiming/screen3.jpg) |

### Controls

| Action | Keyboard and mouse |
|---|---|
| Move, look, toggle boost | WASD, mouse, Shift |
| Jump, glide | Tap or hold Space |
| Ride sword, rise / descend, interact | F, Space / C, E |
| Fast travel, change view, photo mode | M, V, P |
| Lock on, close in, blink, guard | X, Q, Z, B |
| Skills, restore the realm | 1–6, T |
| Fullscreen, release cursor, pause | L, I or Alt, Esc |

On touchscreens, move on the left and swipe on the right to look around. Tap the skill buttons to cast. If WeChat cannot start the game, open the link in Safari or your system browser. On desktop, use a standalone browser window with WebGL 2 and hardware acceleration enabled. Switch languages on the title screen. Signs in the world retain their Chinese lettering.

[English QR](https://f16599969-coder.github.io/Beiming/qr-en.png) · [Chinese QR](https://f16599969-coder.github.io/Beiming/qr-zh.png) · [Release notes](https://github.com/f16599969-coder/Beiming/releases/tag/starfall-17)

### Offline play and source

Extract the download and open `Beiming-EN.html` or `Beiming-ZH.html`. Each file contains the game and its assets. No server is required. Saves do not sync between offline files, devices or browsers.

GitHub Pages serves `main`. The [source branch](https://github.com/f16599969-coder/Beiming/tree/source) contains the game code, runtime assets, build scripts and tests. You can also [download the source ZIP](https://github.com/f16599969-coder/Beiming/archive/refs/heads/source.zip). To build from a fresh checkout, use Node.js and npm. This release was verified with Node.js 26.

```sh
git clone --single-branch --branch source https://github.com/f16599969-coder/Beiming.git Beiming
cd Beiming
npm install
npm run build:wx
npm run build:en
npm run test:world
npm run test:rig
```

`build:wx` produces the Chinese offline file `倒悬之海.html` and the bilingual site in `wx-site/`. `build:en` produces `dist/The-Inverted-Sea.html`. With Edge installed, run `npm run test:release` to check the site. Set the environment variable `SEA_LANG` to `en` to test English.

[Credits and licenses for models, animation, fonts and audio](credits.txt)
