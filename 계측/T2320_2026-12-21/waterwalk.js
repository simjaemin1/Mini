// T2320 판 밖 재기(할 일 2): 켠 겨울 날 319 세계에서 목마른 손님을 물 답이 먼 마을 안 칸에 세워, 서버 물 길 답(「걸어서 닿는 마실 물은 <쪽>으로 (돌아) n걸음」)만 따라 걷게 함
//   걸음 두 꼴: ㉮ guest12 걸음 규칙 그대로(쪽 낱말 → 32 쪽 가운데 첫 맞는 각 · min(160, n×32) px 한 번 옮김 · 막히면 ±30 ~ ±120° 비킴 · 몫 32 · 288 px — 옮김은 땅(물)만 봄 · 벽은 넘음)
//                ㉯ 몸 걸음(8 px 씩 · 땅 + 벽 `isBlockedByWall` 에 막힘 · 막히면 같은 비킴) — 사람이 걷는 꼴에 가까움
//   답은 걸음마다 새로(줄 늦음 0 — 늦음은 T2320 ① 이 따로 잰 것). 닿음 = 답 걸음 ≤ 1 또는 그 칸에서 마실 수 있음(개울 칸 · 곁 칸 민물).
// 쓰는 법: node waterwalk.js <세계 db> [마을,…] [덧붙일 마을 수=2]
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '../..');
const DB = process.argv[2], ONLY = (process.argv[3] || '임업1,어촌1,광산4').split(',').filter(Boolean), EXTRA = +(process.argv[4] || 2);
const C = require(ROOT + '/server/zone-config');
const DW = require(ROOT + '/public/dir-word.js');
const D = 319.45;
const tmp = path.join(process.env.TMPDIR || '/tmp', 'waterwalk-' + process.pid + '.db'); fs.copyFileSync(DB, tmp);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: '39994', DB_PATH: tmp, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', T2261_BERRY_SEASON: '1', T2316_WINTER_TWIG: '1', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0' });
C.WORLD.worldEpoch = Date.now() - D * C.WORLD.dayLengthMs;
(async () => {
  const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const Zone = require(ROOT + '/server/zone.js'); console.log = _l;
  const H = Zone.__testBind(), SV = H.SimVillages;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let k = 0; k < 12; k++) { const r = H._shelterBackfill(); if (!(r.left > 0)) break; await sleep(600); }
  await sleep(3000);
  const got = [];
  const g = { playerId: 'ww', id: 'ww', name: 'ww', x: 0, y: 0, isNpc: false, hunger: 80, thirst: 20, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } };
  H.players.set('sess-ww', g);
  const Cc = (t) => t * 32 + 16, cell = (v) => Math.floor(v / 32);
  const at = (x, y) => { g.x = x; g.y = y; H._t2182Wake(x, y); };
  function ask() { H._t2262Last.delete('ww|water'); const n0 = got.length; H._t2262Ask(g, { kind: 'water' }); for (let i = 0; i < 400000 && H._t2262Q.length; i++) H._t2262Tick(5); const a = got.slice(n0).filter((m) => m.type === 'reach_hint'); return a.length ? a[a.length - 1] : null; }
  const canDrink = (x, y) => { if (H._streamDrinkAt(x, y)) return true; const cx = cell(x), cy = cell(y); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (H._t2161FreshAt(cx + dx, cy + dy)) return true; return false; };
  const angEdge = (dw) => { for (let k = 0; k < 32; k++) { const a = k * Math.PI / 16; if (DW.dirWord(Math.cos(a), Math.sin(a)) === dw) return a; } return null; };   // guest12 그대로(32 쪽 가운데 첫 맞는 각 — 쪽 칸의 가장자리)
  //   ANG=center: 쪽 낱말의 화면 가운데 쪽(사람이 W·A 같은 키 둘을 누르는 쪽)을 세계 쪽으로 — 화면 (sx, sy) = (dx − dy, (dx + dy) / 2) 의 거꿀
  const SCR = { '해 뜨는 쪽': 0, '해 뜨는 남쪽': 45, '남쪽': 90, '해 지는 남쪽': 135, '해 지는 쪽': 180, '해 지는 북쪽': -135, '북쪽': -90, '해 뜨는 북쪽': -45 };
  const angCenter = (dw) => { if (SCR[dw] == null) return null; const t = SCR[dw] * Math.PI / 180, sx = Math.cos(t), sy = Math.sin(t); return Math.atan2((2 * sy - sx) / 2, (sx + 2 * sy) / 2); };
  const angOf = process.env.ANG === 'center' ? angCenter : angEdge;
  const blockedT = (x, y) => H.isTerrainBlockedLocal(x, y);
  function hopA(a, n) {   // ㉮ guest12 걸음
    for (const go of [Math.min(160, n * 32), 32, 288]) for (const da of [0, 30, -30, 60, -60, 90, -90, 120, -120]) {
      const b = a + da * Math.PI / 180, nx = g.x + Math.cos(b) * go, ny = g.y + Math.sin(b) * go;
      if (!blockedT(nx, ny)) { const d = Math.hypot(nx - g.x, ny - g.y); at(nx, ny); return { d, det: !!da }; }
    }
    return null;
  }
  function hopB(a, n) {   // ㉯ 몸 걸음
    const want = Math.min(160, n * 32);
    for (const da of [0, 30, -30, 60, -60, 90, -90, 120, -120]) {
      const b = a + da * Math.PI / 180; let x = g.x, y = g.y, d = 0;
      while (d < want) { const nx = x + Math.cos(b) * 8, ny = y + Math.sin(b) * 8; if (blockedT(nx, ny) || H.isBlockedByWall(nx, ny, x, y, 0)) break; x = nx; y = ny; d += 8; }
      if (d >= 16) { at(x, y); return { d, det: !!da }; }
    }
    return null;
  }
  function walk(x0, y0, hop) {
    at(x0, y0); let hops = 0, dist = 0, det = 0, stuck = 0, first = null; const trail = [], words = [];
    for (; hops < 400; hops++) {
      if (canDrink(g.x, g.y)) return { reach: true, how: '마실 칸', hops, dist: Math.round(dist), det, stuck, first, words: words.slice(-6), min: +(hops * 2.7 / 60).toFixed(1) };
      const A = ask(); if (!first) first = A ? { ok: A.ok, dir: A.dir, steps: A.steps, around: A.around, out: A.out } : null;
      if (!A || !A.ok) return { reach: false, how: A ? (A.out ? '둘레 밖' : '없음') : '답 없음', at: [Math.round(g.x), Math.round(g.y)], hops, dist: Math.round(dist), det, stuck, first, words: words.slice(-6), trail: trail.slice(-8) };
      words.push(`${A.dir}${A.around ? '·돌아' : ''} ${A.steps}`);
      if (A.steps <= 1) { const a = angOf(A.dir); if (a != null) hop(a, 1); return { reach: canDrink(g.x, g.y), how: '답 1걸음', hops, dist: Math.round(dist), det, stuck, first, words: words.slice(-6), min: +(hops * 2.7 / 60).toFixed(1) }; }
      const a = angOf(A.dir); const r = a == null ? null : hop(a, A.steps);
      if (!r) { stuck++; if (stuck > 20) return { reach: false, how: '막힘', at: [Math.round(g.x), Math.round(g.y)], hops, dist: Math.round(dist), det, stuck, first, words: words.slice(-6), trail: trail.slice(-8) }; continue; }
      dist += r.d; if (r.det) det++; trail.push([Math.round(g.x), Math.round(g.y), A.steps]);
    }
    return { reach: false, how: '400걸음 넘음', at: [Math.round(g.x), Math.round(g.y)], hops, dist: Math.round(dist), det, stuck, first, words: words.slice(-6), trail: trail.slice(-8) };
  }
  //   선 자리 = 쉼터 둘레 5 ~ 25칸 걸을 수 있는 칸 가운데 지금 마실 수 없고 물 답 걸음이 가장 큰 칸
  function startOf(v) {
    const sh = SV.shelterOf(v.id), cx = cell(sh.x), cy = cell(sh.y); let best = null;
    for (let r = 5; r <= 25; r += 5) for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, x = Cc(cx + Math.round(Math.cos(a) * r)), y = Cc(cy + Math.round(Math.sin(a) * r));
      if (blockedT(x, y) || H._t2262Known(x, y) == null || canDrink(x, y)) continue; at(x, y); const A = ask(); if (A && A.ok && (!best || A.steps > best.steps)) best = { x, y, steps: A.steps }; }
    return best;
  }
  const all = (SV.clientVillages() || []).filter((v) => { try { return !!SV.shelterOf(v.id); } catch (e) { return false; } });
  const pick = all.filter((v) => ONLY.includes(v.name));
  if (EXTRA > 0) {   // 답 걸음이 큰 마을 — 쉼터 문 앞 물 답 걸음 큰 차례
    const sc = []; for (const v of all) { if (ONLY.includes(v.name)) continue; const sh = SV.shelterOf(v.id); at(sh.x, sh.y); const A = ask(); if (A && A.ok) sc.push([A.steps, v]); }
    sc.sort((a, b) => b[0] - a[0]); for (const [, v] of sc.slice(0, EXTRA)) pick.push(v);
  }
  for (const v of pick) {
    const s = startOf(v); if (!s) { console.log(JSON.stringify({ name: v.name, start: null })); continue; }
    const A = walk(s.x, s.y, hopA), B = walk(s.x, s.y, hopB);
    console.log(JSON.stringify({ name: v.name, start: [s.x, s.y], steps0: s.steps, g12: A, body: B }));
  }
  process.exit(0);
})();
