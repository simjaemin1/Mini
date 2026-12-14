// node chunkbench.js <tree> — 청크 굽기 60개 지문 + ms(세 판 · 가운데)
const path = require('path'), crypto = require('crypto'), R = path.resolve(process.argv[2]);
const C = require(path.join(R, 'server/chunk.js')), ZC = require(path.join(R, 'server/zone-config.js'));
const Z = ZC.ZONES.hanbando, cs = C.CHUNK_SIZE, nx = Math.floor(Z.zoneWidth / cs), ny = Math.floor(Z.zoneHeight / cs);
const Q = []; for (let i = 0; i < 60; i++) Q.push([Math.floor(((i * 7919) % 1000) / 1000 * nx), Math.floor(((i * 104729) % 997) / 997 * ny)]);
const h = crypto.createHash('sha256'); let n = 0; const ms = [];
for (let r = 0; r < 3; r++) { const t = process.hrtime.bigint(); for (const [cx, cy] of Q) { const got = C.generateChunkResources('hanbando', Z.biome, cx, cy, cs, new Set(), 400); if (r === 0) { for (const o of got) { h.update(JSON.stringify([o.id, o.type, o.sp, Math.round(o.x * 100), Math.round(o.y * 100), o.hp, o.szf])); n++; } } } ms.push(Number(process.hrtime.bigint() - t) / 1e6); }
ms.sort((a, b) => a - b);
console.log(JSON.stringify({ n, sha: h.digest('hex').slice(0, 16), msMid: +ms[1].toFixed(1), perChunk: +(ms[1] / 60).toFixed(2) }));
