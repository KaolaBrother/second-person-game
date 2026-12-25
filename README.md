# 第二人称游戏 · Second-Person Game

你操纵自己，但只能用对手的眼睛看自己。这里有三个小游戏：

You control yourself, but you only see yourself through your opponent's eyes. Three small games:

| 游戏 · Game | 你用谁的眼睛看 · Whose eyes | 规则推到底 · Where the rule leads |
|---|---|---|
| **盲区 · Blind Spot**（潜行 · stealth） | 追捕你的守卫 · the guard hunting you | 看得见自己，就是暴露了 · if you can see yourself, you are caught |
| **甩掉你自己 · Shake Yourself Off**（追车 · car chase） | 后面的警车 · the police car behind you | 开得越好，越看不见自己 · the better you drive, the less you see of yourself |
| **最后一眼 · Last Look**（决斗 · sword duel） | 要杀你的剑客 · the swordsman trying to kill you | 赢的那一刻，画面黑了 · the moment you win, the screen goes dark |

![盲区](web/assets/cover/stealth.jpg)

三个游戏都能玩，画面由自研三维引擎实时渲染。All three are playable and rendered live in the browser by our own 3D engine.

## 本地运行 · Run it locally

需要 git、Node.js 20.19 以上、npm，以及支持 WebGPU 的浏览器，例如新版 Chrome 或 Edge。下载约 60 MB。

You need git, Node.js 20.19 or newer, npm, and a browser with WebGPU, such as a current Chrome or Edge. The download is about 60 MB.

```sh
git clone https://github.com/KaolaBrother/second-person-game.git
cd second-person-game
npm install
npm start
```

打开 <http://localhost:8080>，选一个游戏。按 `Ctrl+C` 停止。端口被占用时用 `PORT=9000 npm start`。直接双击 `index.html` 打不开，必须通过上面的命令。

Open <http://localhost:8080> and pick a game. `Ctrl+C` stops the server. If the port is taken, use `PORT=9000 npm start`. Opening `index.html` as a file does not work.

## 按键 · Controls

| 游戏 · Game | 按键 · Keys |
|---|---|
| 盲区 · Blind Spot | `W` `A` `S` `D` 或方向键走动，按住 `Shift` 快走（有声响），`E` 拿文件 · `WASD` or arrows to move, hold `Shift` to walk fast (makes noise), `E` to take the file |
| 甩掉你自己 · Shake Yourself Off | `W` 油门，`S` 刹车，`A` `D` 方向，空格手刹；方向键也行 · `W` gas, `S` brake, `A` `D` steer, `Space` handbrake; arrows work too |
| 最后一眼 · Last Look | `W` `S` 进退，`K`、右键或左 `Shift` 格挡，`J`、左键或空格出剑 · `W` `S` step, `K`, right mouse or left `Shift` to block, `J`, left mouse or `Space` to strike |
| 都能用 · Everywhere | 任意键开始，`R` 重来，`Esc` 回到选择页 · any key starts, `R` restarts, `Esc` returns to the menu |

手机和平板 · Phones and tablets：触屏上会自动出现按钮，竖着横着都能玩，需要 iOS 26 或更新。On-screen buttons appear on touch devices, in portrait or landscape. iOS 26 or newer is required.

| 游戏 · Game | 屏幕按钮 · Buttons |
|---|---|
| 盲区 · Blind Spot | 左边摇杆走动，右边快走、拿文件 · stick to move, walk fast, take the file |
| 甩掉你自己 · Shake Yourself Off | 左手方向，右手油门、刹车、手刹 · steer on the left, gas, brake and handbrake on the right |
| 最后一眼 · Last Look | 左手进退，右手格挡、出剑 · step on the left, block and strike on the right |

在 Safari 和 iPhone 上，第一次打开每个游戏要先准备画面，会显示百分比，之后就快了。On Safari and iPhone the first launch of each game prepares its shaders and shows a percentage; later launches are fast.

怎么赢 · How to win:

- **盲区**：走到走廊尽头拿文件。守卫的手电照不到你，你就看不见自己，只能听脚步声。跟在他背后走，他要回头时躲进墙上的凹处，等他走过去再出来。被看清就输了。Reach the end of the corridor and take the file. While the guard's torch misses you, you cannot see yourself and have only your footsteps. Follow behind him, hide in a recess in the wall before he turns back, and come out once he has passed. Being seen clearly loses.
- **甩掉你自己**：开橙色的车，用手刹过弯拉开距离，直到警车再也看不见你。You drive the orange car. Use the handbrake in corners and pull away until the police car loses sight of you.
- **最后一眼**：对手的目光从你的眼睛移到你的手，就是要出剑了。先格挡，再抢先一步。When his gaze drops from your eyes to your hand, he is about to strike. Block, then strike first.

## 部署 · Deploy

它是纯静态网站，没有后端。`npm run build` 会生成 `dist/`，把里面的内容传到任意静态托管就行，放在子目录里也能跑。必须用 HTTPS。步骤见 [docs/deployment.md](docs/deployment.md)。

It is a static site with no backend. `npm run build` writes `dist/`; upload its contents to any static host, also under a subfolder. HTTPS is required. See [docs/deployment.md](docs/deployment.md).

## 许可 · License

源码公开，非商业用途免费，商业使用须经作者授权。第三方素材各有自己的许可，见 [THIRD_PARTY.md](THIRD_PARTY.md)。

[PolyForm Noncommercial 1.0.0](LICENSE). Free for noncommercial use. Commercial use needs the author's permission. Third-party assets keep their own licenses, listed in [THIRD_PARTY.md](THIRD_PARTY.md).
