# 部署 · Deployment

这是一个静态网站，没有后端、数据库和账号。只能用于非商业用途，副本要带上许可文件，构建时会自动带上。

A static site with no backend, database or accounts. Hosting must stay noncommercial and the copy must carry the license files; the build includes them.

## 1. 构建 · Build

```sh
git clone https://github.com/KaolaBrother/second-person-game.git
cd second-person-game
npm install
npm run build
```

结果在 `dist/`，约 95 MB，不到 100 个文件，最大的一个约 15 MB。

The result is `dist/`: about 95 MB, under 100 files, the largest about 15 MB.

## 2. 先试一下 · Try it

```sh
python3 -m http.server 8000 --directory dist
```

打开 <http://localhost:8000>，应该看到选择页。Open <http://localhost:8000>; the menu should appear.

## 3. 上线 · Put it online

把 `dist/` 里的内容传到任意静态托管，放在子目录里也行。

Upload the contents of `dist/` to any static host. A subfolder works too.

- **必须用 HTTPS · HTTPS is required.** 浏览器只在 HTTPS 页面和 `localhost` 上开启 WebGPU。Browsers offer WebGPU only on HTTPS pages and on `localhost`.
- **文件类型 · File types.** `.js` 要按 `text/javascript` 发，`.wasm` 要按 `application/wasm` 发。`.js` must be served as `text/javascript` and `.wasm` as `application/wasm`.
- **压缩 · Compression.** 托管支持 gzip 或 brotli 的话，给 `.wasm` 和 `.json` 打开，首次载入会快很多。If the host offers gzip or brotli, turn it on for `.wasm` and `.json`.

- **iPhone.** 需要 iOS 26 或更新。`assets/warm/` 是每个游戏的着色器清单，Safari 靠它先编译再开始。换引擎版本后要重录：打开 `play.html?g=stealth&record`，玩到赢和输各一次，在控制台运行 `copy(JSON.stringify(game.recipe()))`，存成 `web/assets/warm/stealth.json`；另外两个游戏一样。iOS 26 or newer. `assets/warm/` lists each game's shaders so Safari can compile them before the game starts. After an engine upgrade, record them again: open `play.html?g=stealth&record`, win once and lose once, run `copy(JSON.stringify(game.recipe()))` in the console and save the result as `web/assets/warm/stealth.json`; do the same for the other two games.

## 4. 更新和回退 · Update and roll back

拉取新版本后重新构建，另存成一个新目录，试过再切过去。旧目录留着，切回去就是回退。

Pull, build again into a new folder, try it, then switch the host over. Keep the old folder; switching back is the rollback.

## 打不开时 · When it does not work

| 看到什么 · What you see | 原因 · Cause |
|---|---|
| 提示没有打开 WebGPU · a message about WebGPU | 浏览器不支持，或页面不是 HTTPS · no WebGPU in the browser, or the page is not on HTTPS |
| 一直停在「正在载入」· stuck on the loading text | 有文件没传全，看控制台里的 404 · a file is missing; look for 404 in the console |
| 控制台提到 MIME type · "MIME type" in the console | `.js` 或 `.wasm` 的类型不对 · wrong type for `.js` or `.wasm` |
| 直接双击打开是空的 · blank when opened as a file | 需要网页服务器 · the page needs a web server |
