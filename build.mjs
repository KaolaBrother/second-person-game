import { cp, mkdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const at = (p) => fileURLToPath(new URL(p, import.meta.url));
await rm(at('./dist'), { recursive: true, force: true });
await cp(at('./web'), at('./dist'), { recursive: true });
await mkdir(at('./dist/engine'), { recursive: true });
for (const f of ['vrpai_web.js', 'vrpai_web_bg.wasm', 'LICENSE', 'LICENSE-humanoit', 'NOTICE']) await cp(at(`./node_modules/@vrpai/web-engine/${f}`), at(`./dist/engine/${f}`));
for (const f of ['LICENSE', 'THIRD_PARTY.md']) await cp(at(`./${f}`), at(`./dist/${f}`));
console.log('dist/');
