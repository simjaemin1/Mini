// node fp.js <tree> — 나무 종 지문(존 둘 · 격자) + 뽑기 셋 + 걸린 ms
const path = require('path'), crypto = require('crypto'), R = path.resolve(process.argv[2]);
const T = require(path.join(R, 'server/trees.js')), RP = require(path.join(R, 'server/region-profiles.js'));
const ZC = require(path.join(R, 'server/zone-config.js'));
const out = {}, h = crypto.createHash('sha256'); let n = 0;
const t0 = process.hrtime.bigint();
for (const zone of ['hanbando', 'nippon']) { const Z = ZC.ZONES[zone]; if (!Z) continue; const nx = Math.ceil(Z.zoneWidth / 32), ny = Math.ceil(Z.zoneHeight / 32);
  const sx = Math.max(1, Math.floor(nx / 300)), sy = Math.max(1, Math.floor(ny / 300));
  for (let cy = 0; cy < ny; cy += sy) for (let cx = 0; cx < nx; cx += sx) { h.update(T.speciesAt(zone, cx, cy) + ','); n++; }
  // 가장자리 띠는 촘촘히(꼬리 든 자리)
  for (let cy = 0; cy < ny; cy += 3) for (const cx of [0, 1, 2, 5, 10, 20, 40, nx - 41, nx - 21, nx - 11, nx - 6, nx - 3, nx - 2, nx - 1]) { h.update(T.speciesAt(zone, cx, cy) + ';'); n++; }
  const kinds = ['berry', 'mushroom', 'herb', 'nut', 'root'], fish = ['carp', 'catfish', 'eel', 'trout'];
  for (let i = 0; i < 20000; i++) { const x = (i * 7919) % Z.zoneWidth, y = (i * 104729) % Z.zoneHeight, u = ((i * 2654435761) >>> 0) / 4294967296;
    h.update(String(RP.chooseSpecies('forage', zone, x, y, u, null, kinds)) + String(RP.chooseSpecies('fishFresh', zone, x, y, u, null, fish)) + String(RP.chooseSpecies('fishRod', zone, x, y, u, null, fish)) + '|'); n++;
    const m = RP.mixAt('ore', zone, x, y); h.update(m ? JSON.stringify(m) : 'null'); const b = RP.bakeOre(zone, x, y, u, i % 2 === 0); h.update(b ? JSON.stringify(b) : 'null'); } }
console.log(JSON.stringify({ n, sha: h.digest('hex').slice(0, 16), ms: Number(process.hrtime.bigint() - t0) / 1e6, on: RP.on(), L: RP.L() }));
