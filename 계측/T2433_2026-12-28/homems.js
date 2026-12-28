// [T2433] 답 값(T2428 homems.js 사본 — 갈래 far = 빈터에서 자리 칸 밖 · 이은 지도) — 새 세계 존 하나에서 마을마다 먼 자리 물음(갈래 home | lot | spot — 빈터 가운데 칸): 지도 만들기 ms · 그 가장 긴 조각 · 찾기 ms · 조각 수 · 가장 긴 조각 · 풀린 뒤 바로 답 ms.
//   node --experimental-sqlite homems.js <home|lot|spot|far> [자리 칸] [i/n]    틱 조각 2 ms(제품 몫)
'use strict';
const path = require('path'), ROOT = path.join(__dirname, '..', '..'), TMP = '/tmp/homems-' + process.pid + '.db', C = (t) => t * 32 + 16, F = Math.floor;
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(46000 + process.pid % 900), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
const log = console.log; console.log = console.warn = console.error = () => {};
const H = require(path.join(ROOT, 'server/zone.js')).__testBind(), ms = (f) => { const h = process.hrtime(); f(); const d = process.hrtime(h); return d[0] * 1e3 + d[1] / 1e6; };
const [K, D0 = '120', PT = '0/1'] = process.argv.slice(2), D = +D0, [pi, pn] = PT.split('/').map(Number), got = [], R = [];
H.SimVillages.clientVillages().forEach((v, vi) => { if (vi % pn !== pi) return; const z = K !== 'home' ? H.Onboarding.vacantZoneOf(v.id) : { x: C(v.cx), y: C(v.cy) }, id = 'p' + v.id, g = { playerId: id, id, x: 0, y: 0, isNpc: false, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } }, s = H.Onboarding.stateOf(id); s.start_vid = v.id; s.lot_ok = 1; H.players.set(id, g);
  let sp = null; for (let k = 0; k < 64 && !sp; k++) { const a = k * 2.4, x = F(z.x / 32 + Math.cos(a) * D), y = F(z.y / 32 + Math.sin(a) * D); if (x > 0 && y > 0 && !H.isTerrainBlockedLocal(C(x), C(y))) sp = [x, y]; } if (!sp) return;
  const msg = K === 'spot' ? { kind: 'spot', item: `${F(z.x / 32)}_${F(z.y / 32)}` } : K !== 'home' ? { kind: 'lot' } : { kind: 'home', item: String(v.id) }; g.x = C(sp[0]); g.y = C(sp[1]); H._t2262Last.clear();
  const open = ms(() => H._t2262Ask(g, msg)); const Q = H._t2262Q[0]; let make = 0, mkMax = 0, mkN = 0, sl = 0, mx = 0;
  while (H._t2262Q.length) { const mk = Q.lot && Q.lot.mk, e = ms(() => H._t2262Tick(2)); if (mk) { make += e; mkN++; mkMax = Math.max(mkMax, e); } else { sl++; mx = Math.max(mx, e); } }
  const a = got[got.length - 1], tot = H._t2262Stat.ms[H._t2262Stat.ms.length - 1]; const again = []; for (let i = 0; i < 5; i++) { H._t2262Last.clear(); again.push(ms(() => H._t2262Ask(g, msg))); }
  R.push({ v: v.name, open, make, mkN, mkMax, tot, sl, mx, again: Math.max(...again), ok: a.ok, far: Q && Q.lot.kind === 'far' ? 1 : 0, steps: a.steps }); });
for (const s of ['', '-wal', '-shm']) require('fs').rmSync(TMP + s, { force: true });
log(JSON.stringify(R)); process.exit(0);
