#!/usr/bin/env node
// (@regress 없음 — T1553 계측 · 러너 밖) 큰 지도 줌인의 빨간 벽선(`__getAllWalls`) 이 끔 · 켬에서 왜 다른가 — 진단. 크롬 · 팔마다 한 판.
'use strict';
const path = require('path'), fs = require('fs');
const L = require('./t1553-lib'), P = require('./t1553-page');
require(path.join(L.ROOT, 'scripts', 'lib-port')).hold(3010, 3020, 3021);
const ARM = process.argv[2] || 'off', SEED = process.argv[3], OUT = process.argv[4];
(async () => {
  const out = { arm: ARM, samples: [] }; let w = null, E = null;
  try {
    w = await L.bootWorld({ seed: SEED, env: ARM === 'on' ? { T1529_WELCOME_BOX: '1' } : {}, kbps: 0 }); await L.sleep(15000);
    E = await L.open('chrome'); await E.goto('http://localhost:3010/');
    for (let k = 0; k < 480; k++) { let ok = false; try { ok = !!(await E.exA(P.READY)); } catch (e) {} if (ok) break; await L.sleep(250); }
    await E.exA(P.HOOK); await E.exA(P.CLICK);
    for (let k = 0; k < 720; k++) { let ok = false; try { ok = !!(await E.exA(P.ENTERED)); } catch (e) {} if (ok) break; await L.sleep(250); }
    for (const sec of [6, 20, 60]) {
      await L.sleep((sec - (out.samples.length ? [6, 20, 60][out.samples.length - 1] : 0)) * 1000);
      const s = await E.exA(`const c = conns.get('hanbando'); const me = window.__getMyAbs(); const ox = c.meta ? c.meta.worldOffsetX : zonesMeta.hanbando.worldOffsetX, oy = c.meta ? (c.meta.worldOffsetY || 0) : (zonesMeta.hanbando.worldOffsetY || 0);
        let walls = 0, near = 0, types = {}; for (const b of c.buildings.values()) { types[b.type] = (types[b.type] || 0) + 1; if (b.type === 'wall') { walls++; if (Math.hypot(ox + b.x - me.x, oy + b.y - me.y) < 700) near++; } }
        return { sec: ${sec}, size: c.buildings.size, walls, wallsNear700: near, getAll: window.__getAllWalls().length, types, wallMapBuiltAt: typeof clWallMapBuiltAt !== 'undefined' ? Math.round(clWallMapBuiltAt) : null, now: Math.round(performance.now()), cellMap: typeof clWallCellMap !== 'undefined' ? clWallCellMap.size : null };`);
      out.samples.push(s);
    }
    await E.exA(P.BIGMAP_OPEN); await E.exA(P.BIGMAP_ZOOM_ME);
    out.red = await E.exA(`const cv = document.getElementById('bigMapCanvas'), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] === 255 && d[i + 1] === 51 && d[i + 2] === 68) n++; return n;`);
    await E.shot('/tmp/t1553-data/walldiag-' + ARM + '.png');
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 500); }
  if (E) await E.close(); L.killAll(w); fs.writeFileSync(OUT, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out).slice(0, 1500)); process.exit(0);
})();
