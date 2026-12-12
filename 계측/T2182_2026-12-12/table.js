// T2182 ① 51 마을 전수 표 — 깨는 자리(쉼터 설 자리 `shelterOf` = 마을 안 깸 자리) → 물 줄
//   node table.js <base.db 사본> <out.json>   (존은 이 프로세스 안 · central 없음 · 판 없음)
//   마을마다: 지금 글(땅만 센 길 · T2175 글) · 그 글을 화면대로 읽어 키 쪽(세계 8방)으로 곧게 n걸음 걸으면 몇 걸음에 무엇(벽 · 땅)에 막히나 ·
//   벽을 센 길 걸음 · 마디 수 · 새 글 · 새 글 첫 마디를 키 쪽으로 걸었을 때 막힘
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..');
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require(ROOT + '/scripts/lib-port').port(39960)), DB_PATH: process.argv[2], ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0' });
const OUT = process.argv[3];
require(ROOT + '/scripts/lib-port').noCentral();
const _log = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
const Zone = require(ROOT + '/server/zone.js'); console.log = _log;
const H = Zone.__testBind(), SV = Zone.__t2002Bind().SimVillages;
const DW = require(ROOT + '/public/dir-word.js');
const done = (o) => { fs.writeFileSync(OUT, JSON.stringify(o, null, 1)); process.stdout.write('@@done\n'); process.exit(0); };
process.on('uncaughtException', (e) => done({ err: String(e && e.stack).slice(0, 900) }));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// 화면대로 읽은 키 → 세계 단위 벡터(31-m-move: W = (−1,−1) · D = (1,−1) · S = (1,1) · A = (−1,1))
const KEY = { '북쪽': [-1, -1], '해 뜨는 쪽': [1, -1], '남쪽': [1, 1], '해 지는 쪽': [-1, 1], '해 뜨는 북쪽': [0, -1], '해 지는 북쪽': [-1, 0], '해 뜨는 남쪽': [1, 0], '해 지는 남쪽': [0, 1] };
function walk(x, y, word, n) {   // 키 쪽으로 곧게 n걸음 — 첫 막힘(걷기 술어 · 축별 미끄러짐 없이 곧은 줄)
  const v = KEY[word]; if (!v) return { err: 'word' }; const L = Math.hypot(v[0], v[1]); const ux = v[0] / L, uy = v[1] / L;
  let px = x, py = y;
  for (let s = 4; s <= n * 32; s += 4) { const nx = x + ux * s, ny = y + uy * s;
    if (H.isTerrainBlockedLocal(nx, ny)) return { at: Math.round(s / 32 * 10) / 10, by: 'terrain' };
    if (H.isBlockedByWall(nx, ny, px, py, 0)) return { at: Math.round(s / 32 * 10) / 10, by: 'wall' };
    px = nx; py = ny; }
  return { at: null, by: null, end: [Math.round(px), Math.round(py)] };
}
const parse = (t) => { if (!t) return null; let m = /^마실 물은 먼저 (.+?)으로 (\d+)걸음, 거기서 (.+?)으로 (\d+)걸음쯤에/.exec(t); if (m) return [{ w: m[1], n: +m[2] }, { w: m[3], n: +m[4] }];
  m = /^마실 물은 먼저 (.+?)으로 (\d+)걸음, 거기서 (.+?)에 있습니다\(모두 (\d+)걸음쯤\)/.exec(t); if (m) return [{ w: m[1], n: +m[2] }, { w: m[3], n: +m[4] - +m[2] }];
  m = /^마실 물은 (.+?)으로 (\d+)걸음쯤에/.exec(t); return m ? [{ w: m[1], n: +m[2] }] : null; };
const fresh = (x, y) => { const tx = Math.floor(x / 32), ty = Math.floor(y / 32); return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => H._t2161FreshAt ? H._t2161FreshAt(tx + a, ty + b) : false); };
function read(x, y, legs) {   // 글만 읽는 손님 — 마디마다 키 쪽으로 곧게 n걸음(+ 끝 마디는 10걸음 더) · 걷는 동안 물 이웃 칸이면 마심
  let px = x, py = y, walked = 0;
  for (let i = 0; i < legs.length; i++) { const v = KEY[legs[i].w]; if (!v) return { err: 'word ' + legs[i].w }; const L = Math.hypot(v[0], v[1]); const ux = v[0] / L, uy = v[1] / L;
    const n = legs[i].n + (i === legs.length - 1 ? 10 : 0);
    for (let s = 4; s <= n * 32; s += 4) { const nx = px + ux * 4, ny = py + uy * 4;
      if (H.isTerrainBlockedLocal(nx, ny) || H.isBlockedByWall(nx, ny, px, py, 0)) { if (fresh(px, py)) return { drank: true, walked: Math.round(walked / 32) }; return { drank: false, leg: i + 1, stuck: Math.round(s / 32 * 10) / 10, by: H.isTerrainBlockedLocal(nx, ny) ? 'terrain' : 'wall' }; }
      px = nx; py = ny; walked += 4; if (fresh(px, py)) return { drank: true, walked: Math.round(walked / 32) }; } }
  return { drank: false, end: true };
}
(async () => {
  const VL = () => { try { return (SV.__t1461.st().villages || []); } catch (e) { return []; } };
  for (let i = 0; i < 300 && !VL().length; i++) await sleep(500);
  for (let k = 0; k < 12; k++) { const r = H._shelterBackfill(); if (!(r.left > 0)) break; await sleep(600); }
  const rows = [];
  for (const v of VL()) { const sh = SV.shelterOf(v.dbId); if (!sh) { rows.push({ name: v.name, err: 'no shelter' }); continue; }
    H._t2182Wake(sh.x, sh.y); const t0 = Date.now();
    const o = H._t2161Search(sh.x, sh.y, false), w = H._t2161Search(sh.x, sh.y, true);
    let oldText = null; if (o) { const ax = o.w[0] - o.sx, ay = o.w[1] - o.sy; oldText = (!ax && !ay) ? '마실 물은 바로 발밑에 있습니다.' : `마실 물은 ${DW.dirWord(ax, ay)}으로 ${Math.max(1, Math.round(o.d))}걸음쯤에 있습니다.`; }
    const L = H._t2161WaterLine(sh.x, sh.y), ms = Date.now() - t0;
    const po = parse(oldText), pn = parse(L && L.text);
    rows.push({ name: v.name, x: Math.round(sh.x), y: Math.round(sh.y), old: oldText, oldSteps: o ? Math.round(o.d * 10) / 10 : null, oldWalk: po ? walk(sh.x, sh.y, po[0].w, po[0].n) : null, oldRead: po ? read(sh.x, sh.y, po) : null,
      wallSteps: w ? Math.round(w.d * 10) / 10 : null, legs: L ? L.legs : null, terrOnly: !!(L && L.terrOnly), text: L ? L.text : null, newRead: pn ? read(sh.x, sh.y, pn) : null, legPts: L && L.legPts, ms, readOk: L ? L.readOk : null });
  }
  done({ n: rows.length, rows });
})().catch((e) => done({ err: String(e && e.stack || e).slice(0, 900) }));
