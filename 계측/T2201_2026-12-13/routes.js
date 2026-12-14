// T2201 덧 — 새 손님이 깬 글(물 줄)대로 키만 쥐고 걸을 때 붙은 덩이를 만나는 수(51 마을 · 쉼터에서) — 고치기 전(T2194 까지) 설 자리 · 고친 뒤 덩이 돌기 수
//   node --experimental-sqlite routes.js <base.db 사본> <out.json>   (존은 이 프로세스 안 · 판은 서버 `movePlayerStep` 나무 덩이 글자를 그대로 잘라 돌림 · 땅/물은 그 칸에서 끝)
const path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..');
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: '39943', DB_PATH: process.argv[2], ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0' });
require(ROOT + '/scripts/lib-port').noCentral();
const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
const Zone = require(ROOT + '/server/zone.js'); console.log = _l;
const H = Zone.__testBind(), SV = Zone.__t2002Bind().SimVillages, MM = require(ROOT + '/public/move-model.js');
const ZSRC = fs.readFileSync(ROOT + '/server/zone.js', 'utf8');
function block(src, head) { const i = src.indexOf(head); let d = 0; for (let k = src.indexOf('{', i + head.length - 1); k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) return src.slice(i, k + 1); } } }
const SB = block(ZSRC, 'if (pf === 0 && !isBlockedByTree(p.x, p.y)) {');
const SB_94 = SB.replace(block(SB, 'if (MOVE_PARAMS.slide && inp && (inp.vx || inp.vy)) {'), '');
const mk = (src) => { const f = new Function('p', 'inp', 'nx', 'ny', 'pf', 'trace', 'MOVE_PARAMS', 'MoveModel', 'isBlockedByTree', 'treeBlockerAt', 'isBlockedByWall', '_t2201TreesNear', src + '\nreturn [nx, ny];');
  return (p, inp, nx, ny) => f(p, inp, nx, ny, 0, null, { slide: true }, MM, (a, b) => !!H.treeBlockerAt(a, b), H.treeBlockerAt, (a, b, c, d) => H.isBlockedByWall(a, b, c, d, 0), H._t2201TreesNear); };
const NEW = mk(SB), OLD = mk(SB_94);
const KS = { '북쪽': 'w', '남쪽': 's', '해 뜨는 쪽': 'd', '해 지는 쪽': 'a', '해 뜨는 북쪽': 'wd', '해 지는 북쪽': 'wa', '해 뜨는 남쪽': 'sd', '해 지는 남쪽': 'sa' };
const KV = { w: [-1, -1], d: [1, -1], s: [1, 1], a: [-1, 1] };
const kvec = (keys) => { let x = 0, y = 0; for (const k of keys) { x += KV[k][0]; y += KV[k][1]; } const L = Math.hypot(x, y); return [x / L, y / L]; };
function legsOf(t) { let m;
  if ((m = /먼저 (.+?)으로 (\d+)걸음, 거기서 (.+?)으로 (\d+)걸음쯤/.exec(t))) return [[m[1], +m[2]], [m[3], +m[4]]];
  if ((m = /먼저 (.+?)으로 (\d+)걸음, 거기서 (.+?)에 있습니다\(모두 (\d+)걸음쯤\)/.exec(t))) return [[m[1], +m[2]], [m[3], Math.max(1, +m[4] - +m[2])]];
  if ((m = /마실 물은 멀리 (.+?)으로 (\d+)걸음쯤/.exec(t))) return [[m[1], +m[2]]];
  if ((m = /마실 물은 (.+?)으로 (\d+)걸음쯤/.exec(t))) return [[m[1], +m[2]]];
  return null; }
const S = 32, STEP = 3.2;
function walkLegs(step, x0, y0, legs) {
  const p = { x: x0, y: y0 }; let stops = 0, engage = 0, near = 0, done = true, ticks = 0;
  for (const [w, n] of legs) { const [ex, ey] = kvec(KS[w]); const inp = { vx: ex, vy: ey }; let walked = 0, still = 0;
    while (walked < (n + 2) * S && ticks < 20000) { ticks++;
      if (ticks % 40 === 1) H._t2182Wake(p.x, p.y);
      let nx = p.x + ex * STEP, ny = p.y + ey * STEP;
      if (H.isBlockedByWall(nx, p.y, p.x, p.y, 0)) nx = p.x; if (H.isBlockedByWall(p.x, ny, p.x, p.y, 0)) ny = p.y; if (H.isBlockedByWall(nx, ny, p.x, p.y, 0)) { nx = p.x; ny = p.y; }
      const had = !!p._t2201Mem;
      if (!H.treeBlockerAt(p.x, p.y)) [nx, ny] = step(p, inp, nx, ny);
      if (!had && p._t2201Mem) engage++;
      if (H.treeBlockerAt(p.x + ex * 30, p.y + ey * 30)) near++;
      if (H.isTerrainBlockedLocal(nx, ny)) break;   // 물가 · 땅 끝 — 그 마디 끝
      const d = Math.hypot(nx - p.x, ny - p.y); walked += d; p.x = nx; p.y = ny;
      if (d === 0) { if (++still >= 8) { stops++; done = false; break; } } else still = 0; }
    if (!done) break; }
  return { stops, engage, forest: near > 0, done };
}
(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const VL = () => { try { return SV.__t1461.st().villages || []; } catch (e) { return []; } };
  for (let i = 0; i < 300 && !VL().length; i++) await sleep(500);
  for (let k = 0; k < 12; k++) { const r = H._shelterBackfill(); if (!(r.left > 0)) break; await sleep(600); }
  const rows = [];
  for (const v of VL()) { const sh = SV.shelterOf(v.dbId); if (!sh) continue; H._t2182Wake(sh.x, sh.y); const wl = H._t2161WaterLine(sh.x, sh.y); const legs = wl && legsOf(wl.text || '');
    if (!legs) { rows.push({ vil: v.name, text: wl ? wl.text : null }); continue; }
    const o = walkLegs(OLD, sh.x, sh.y, legs), nw = walkLegs(NEW, sh.x, sh.y, legs);
    rows.push({ vil: v.name, far: /멀리/.test(wl.text), legs, old: o, new: nw }); }
  const W = rows.filter((r) => r.legs);
  const sum = { villages: rows.length, withLine: W.length, forest: W.filter((r) => r.old.forest || r.new.forest).length, oldStopVil: W.filter((r) => r.old.stops).length, newEngageVil: W.filter((r) => r.new.engage).length, newEngage: W.reduce((a, r) => a + r.new.engage, 0), newStopVil: W.filter((r) => r.new.stops).length,
    far: W.filter((r) => r.far).map((r) => ({ vil: r.vil, oldStop: r.old.stops, engage: r.new.engage, newStop: r.new.stops, forest: r.old.forest || r.new.forest })) };
  fs.writeFileSync(process.argv[3], JSON.stringify({ sum, rows }, null, 1));
  _l(JSON.stringify(sum));
  process.exit(0);
})();
