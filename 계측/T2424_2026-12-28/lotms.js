// [T2424] 답 값 — 새 세계 존 하나에서 마을마다 먼 자리 물음: 지도 만들기 ms · 찾기 ms · 2 ms 조각 수 · 가장 긴 조각 · 풀린 뒤 바로 답 ms.  node --experimental-sqlite lotms.js [마을 수] [자리 칸]
'use strict';
const path = require('path'), ROOT = path.join(__dirname, '..', '..'), TMP = '/tmp/lotms-' + process.pid + '.db', C = (t) => t * 32 + 16, F = Math.floor;
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: '46990', DB_PATH: process.env.DB || TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
const log = console.log; console.log = console.warn = console.error = () => {};
const H = require(path.join(ROOT, 'server/zone.js')).__testBind(), ms = (f) => { const h = process.hrtime(); f(); const d = process.hrtime(h); return d[0] * 1e3 + d[1] / 1e6; };
const V = H.SimVillages.clientVillages(), K = +process.argv[2] || 51, D = +process.argv[3] || 250, got = [], R = [];
for (const v of V.slice(0, K)) { const z = H.Onboarding.vacantZoneOf(v.id), id = 'p' + v.id, g = { playerId: id, id, x: 0, y: 0, isNpc: false, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } }, s = H.Onboarding.stateOf(id); s.start_vid = v.id; s.lot_ok = 1; H.players.set(id, g);
  const field = ms(() => H._t2424Field(v.id)); let sp = null; for (let k = 0; k < 64 && !sp; k++) { const a = k * 2.4, x = F(z.x / 32 + Math.cos(a) * D), y = F(z.y / 32 + Math.sin(a) * D); if (x > 0 && y > 0 && !H.isTerrainBlockedLocal(C(x), C(y))) sp = [x, y]; } if (!sp) continue;
  g.x = C(sp[0]); g.y = C(sp[1]); H._t2262Last.clear(); H._t2262Stat.sliceMax = 0; const n = got.length, q0 = H._t2262Stat.ms.length; H._t2262Ask(g, { kind: 'lot' }); let sl = 0; while (H._t2262Q.length) { H._t2262Tick(2); sl++; }
  const tot = H._t2262Stat.ms[H._t2262Stat.ms.length - 1]; const a = got[got.length - 1]; const again = []; for (let i = 0; i < 5; i++) { H._t2262Last.clear(); again.push(ms(() => H._t2262Ask(g, { kind: 'lot' }))); }
  R.push({ v: v.name, field, tot, sl, mx: H._t2262Stat.sliceMax, again: Math.max(...again), ok: a.ok, steps: a.steps }); }
const q = (k, p) => { const L = R.map((r) => r[k]).sort((a, b) => a - b); return +L[Math.min(L.length - 1, F(L.length * p))].toFixed(2); };
for (const k of ['field', 'tot', 'sl', 'mx', 'again']) log(k, '중앙', q(k, .5), '90%', q(k, .9), '최대', q(k, 1)); log('길 없음', R.filter((r) => !r.ok).map((r) => r.v).join(), '첫 셋', JSON.stringify(R.slice(0, 3)));
{ const vz = H.Onboarding.vacantZoneOf(10); log('빈 창 열기', ms(() => H._t2262Open(vz.x, vz.y, true, 650, null)).toFixed(1), 'ms', '155걸음 창', ms(() => H._t2262Open(vz.x, vz.y, true, 155, null)).toFixed(1)); }
process.exit(0);
