// [T2433] 칸 물음 줄 앞뒤(T2428 queue.js 사본 — 0 = 먹을 것만 · 1 = 빈터 `lot` 끼움 · 자리는 빈터에서 FAR 칸(기본 760 — 앞뒤는 `T2433_FAR_WAY=0`)) — 겨울 세계 한 존에 손님 셋이 먹을 것(food) 물음을 이어 묻는 동안 마을(home) 물음이 끼면 먹을 것 답이 얼마나 늦어지나(T2325 farprobe 꼴 · 틱 30 Hz · 조각 2 ms).
//   걷는 손님 꼴: 답 받고 1초 뒤 다섯 칸 옮긴 자리에서 다시 묻는다. 초 = 틱 ÷ 30.   node --experimental-sqlite queue.js <겨울 세계 db> <0 | 1 | 2 | 3> [틱]
'use strict';
const path = require('path'), fs = require('fs'), ROOT = path.join(__dirname, '..', '..'), [W, LOT, N = '9000'] = process.argv.slice(2), FAR = +process.env.FAR || 760, TMP = `/tmp/t2426q-${process.pid}.db`;
fs.copyFileSync(W, TMP);
const CF = require(path.join(ROOT, 'server/zone-config')); CF.WORLD.worldEpoch = Math.round(Date.now() - 319.5 * CF.WORLD.dayLengthMs);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(39000 + process.pid % 990), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', T2261_BERRY_SEASON: '1', T2316_WINTER_TWIG: '1', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0' });
const log = console.log; console.log = console.warn = console.error = () => {};
(async () => {
  const H = require(path.join(ROOT, 'server/zone.js')).__testBind(); await new Promise((r) => setTimeout(r, 3000));
  const V = H.SimVillages.clientVillages(), G = [['임업1', 0], ['어촌1', 2], ['광산4', 4]].map(([n, a]) => {
    const v = V.find((q) => q.name === n), z = H.Onboarding.vacantZoneOf(v.id), got = []; let x = 0, y = 0;
    for (let k = 0; k < 400; k++) { const b = a + k * 2.4; x = z.x + Math.cos(b) * FAR * 32; y = z.y + Math.sin(b) * FAR * 32; if (x > 0 && y > 0 && !H.isTerrainBlockedLocal(x, y) && H._t2262Known(x, y) != null) break; }
    const g = { playerId: 'q' + n, id: 'q' + n, name: n, x, y, isNpc: false, hunger: 30, thirst: 60, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } };
    Object.assign(H.Onboarding.stateOf(g.playerId), { lot_ok: 1, start_vid: v.id }); H.players.set('s' + n, g); H._t2182Wake(x, y); return { g, got, z, vid: String(v.id), at: {}, spot: `${Math.floor(z.x / 32)}_${Math.floor(z.y / 32)}`, next: { food: 1, lot: +LOT & 1 ? 1 : Infinity, spot: +LOT & 2 ? 1 : Infinity }, seen: {} }; });
  const KS = ['food', 'lot', 'spot'], ms = { food: [], lot: [], spot: [] }, none = { food: 0, lot: 0, spot: 0 }; let q = 0, peak = 0, qm = 0; const T = +N;
  for (let t = 1; t <= T; t++) {
    for (const o of G) for (const k of KS) if (o.next[k] <= t) { o.next[k] = Infinity; o.at[k] = t; o.seen[k] = o.got.length; H._t2262Last.delete(o.g.playerId + '|' + k); H._t2262Ask(o.g, { kind: k, item: k === 'lot' ? o.vid : k === 'spot' ? o.spot : undefined }); }
    for (const o of G) if (o.at.spot && o.next.spot === Infinity && t > o.at.spot && (t - o.at.spot) % 150 === 0) H._t2262Ask(o.g, { kind: 'spot', item: o.spot });   // 답이 안 오면 화면은 5초 뒤 다시 묻는다
    q += H._t2262Q.length; peak = Math.max(peak, H._t2262Q.length); H._t2262Tick(2);
    for (const o of G) for (const k of KS) if (o.at[k] && o.next[k] === Infinity) {
      const m = o.got.slice(o.seen[k]).find((z) => z.type === 'reach_hint' && z.kind === k); if (!m) continue;
      ms[k].push((t - o.at[k]) / 30); if (!m.ok) none[k]++; o.at[k] = 0; o.next[k] = t + 30;
      if (k === 'food') { const h = Math.hypot(o.z.x - o.g.x, o.z.y - o.g.y); for (const s of [0, .8, -.8, 1.6, -1.6]) { const a = Math.atan2(o.z.y - o.g.y, o.z.x - o.g.x) + s, x = o.g.x + Math.cos(a) * 160, y = o.g.y + Math.sin(a) * 160; if (h > 3200 && !H.isTerrainBlockedLocal(x, y)) { o.g.x = x; o.g.y = y; break; } } }
    }
  }
  const p = (L, f) => { const s = L.slice().sort((a, b) => a - b); return s.length ? +s[Math.min(s.length - 1, Math.floor(s.length * f))].toFixed(2) : null; };
  log(JSON.stringify({ arm: LOT, sec: T / 30, qMean: +(q / T).toFixed(2), qPeak: peak, food: { n: ms.food.length, none: none.food, p50: p(ms.food, .5), p90: p(ms.food, .9), max: p(ms.food, 1) }, lotAns: { n: ms.lot.length, none: none.lot, p50: p(ms.lot, .5), p90: p(ms.lot, .9), max: p(ms.lot, 1) }, spotAns: { n: ms.spot.length, none: none.spot, p50: p(ms.spot, .5), p90: p(ms.spot, .9), max: p(ms.spot, 1) }, sliceMax: H._t2262Stat.sliceMax }));
  try { fs.unlinkSync(TMP); } catch (e) {} process.exit(0);
})();
