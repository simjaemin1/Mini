// node chunkbench2.js <tree> — 나무 많은 청크 30개(400개 훑어 고름) 굽기 지문 + ms(다섯 판 · 가운데)
const path = require('path'), crypto = require('crypto'), R = path.resolve(process.argv[2]);
const C = require(path.join(R, 'server/chunk.js')), ZC = require(path.join(R, 'server/zone-config.js'));
const Z = ZC.ZONES.hanbando, cs = C.CHUNK_SIZE, nx = Math.floor(Z.zoneWidth / cs), ny = Math.floor(Z.zoneHeight / cs);
const all = []; for (let i = 0; i < 400; i++) { const cx = Math.floor(((i * 7919) % 1000) / 1000 * nx), cy = Math.floor(((i * 104729) % 997) / 997 * ny); all.push([cx, cy, C.generateChunkResources('hanbando', Z.biome, cx, cy, cs, new Set(), 400).length]); }
const Q = all.sort((a, b) => b[2] - a[2] || a[0] - b[0] || a[1] - b[1]).slice(0, 30);
const h = crypto.createHash('sha256'); let n = 0; const ms = [];
for (let r = 0; r < 5; r++) { const t = process.hrtime.bigint(); for (const [cx, cy] of Q) { const got = C.generateChunkResources('hanbando', Z.biome, cx, cy, cs, new Set(), 400); if (r === 0) for (const o of got) { h.update(JSON.stringify([o.id, o.type, o.sp, Math.round(o.x * 100), Math.round(o.y * 100), o.hp, o.szf])); n++; } } ms.push(Number(process.hrtime.bigint() - t) / 1e6); }
ms.sort((a, b) => a - b);
console.log(JSON.stringify({ n, sha: h.digest('hex').slice(0, 16), msMid: +ms[2].toFixed(1), perChunk: +(ms[2] / 30).toFixed(2), top: Q[0][2] }));
