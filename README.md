# 第二人称游戏 · Second-Person Game

你操纵自己，但只能用对手的眼睛看自己。这里有三个小游戏：

You control yourself, but you only see yourself through your opponent's eyes. Three small games:

| 游戏 · Game | 你用谁的眼睛看 · Whose eyes | 规则推到底 · Where the rule leads |
|---|---|---|
| **盲区 · Blind Spot**（潜行 · stealth） | 追捕你的守卫 · the guard hunting you | 看得见自己，就是暴露了 · if you can see yourself, you are caught |
| **甩掉你自己 · Shake Yourself Off**（追车 · car chase） | 后面的警车 · the police car behind you | 开得越好，越看不见自己 · the better you drive, the less you see of yourself |
| **最后一眼 · Last Look**（决斗 · sword duel） | 要杀你的剑客 · the swordsman trying to kill you | 赢的那一刻，画面黑了 · the moment you win, the screen goes dark |

> **正在制作，可玩版本还没放上来。** In development. The playable build is not here yet.

## 本地运行 · Run it locally

启动命令会和可玩版本一起补在这里。需要支持 WebGPU 的浏览器，例如新版 Chrome。

The run command will be added here together with the playable build. You will need a browser with WebGPU, such as a current Chrome.

## 部署 · Deploy

游戏会是纯静态网站，没有后端：把网站目录传到任意静态托管就行。必须用 HTTPS，浏览器只在 HTTPS 页面和 `localhost` 上开启 WebGPU。具体步骤会和可玩版本一起补上。

The games will be one static website with no backend: upload the site folder to any static host. Serve it over HTTPS, because browsers only turn WebGPU on for HTTPS pages and `localhost`. The exact steps will be added with the playable build.

## 许可 · License

源码公开，非商业用途免费，商业使用须经作者授权。

[PolyForm Noncommercial 1.0.0](LICENSE). Free for noncommercial use. Commercial use needs the author's permission.
