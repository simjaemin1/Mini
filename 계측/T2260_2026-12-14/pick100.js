// T2260 덧 재기(값 무변): 존 하나 · 제 터 위에 돌 꾸러미 100개 → 5초 쓸기(행 100) → 하나씩 줍기 100번 — 줍기 한 번 ms 와 그 안의 행 지움 ms(평균 · 가장 긴 것)
'use strict';
const path = require('path'); const ROOT = path.join(__dirname, '..', '..');
require(ROOT + '/scripts/lib-port').noCentral();
process.env.ZONE_ID = 'hanbando'; process.env.PORT = '38599'; process.env.DB_PATH = '/tmp/t2260pick.db';
for (const s of ['', '-wal', '-shm']) { try { require('fs').unlinkSync('/tmp/t2260pick.db' + s); } catch (e) {} }
for (const k of ['ENABLE_VILLAGES', 'ENABLE_WILDLIFE', 'ENABLE_BANDITS', 'ENABLE_ROADS']) process.env[k] = '0';
const l = console.log; console.log = () => {}; const H = require(ROOT + '/server/zone.js').__testBind(); console.log = l;
const G = H.groundItems, S = 32, at = { x: 41120, y: 42400 };
const mk = () => ({ playerId: 'pk', pid: 'pk', name: 'pk', ws: { readyState: 1, send: () => {} }, x: at.x, y: at.y, floor: 0, inventory: {}, toolItems: [], equipment: [], equipSlots: {}, lots: {}, craftSkill: {}, oreCarry: {}, oreLedger: {}, persistent: false, body: { cold: 0, fatigue: 0, injury: 0, morale: 0, stages: {} } });
H.claims.set('cpk', { id: 'cpk', ownerPid: 'o', ownerName: 'o', x: at.x - 400, y: at.y - 400, w: 800, h: 800, kind: 'personal', state: 'active' });
const ids = []; for (let i = 0; i < 100; i++) { const p = mk(); p.inventory = { stone: 1 }; const b = new Set(G.keys()); H.tryDropItem(p, 'stone', 1); for (const k of G.keys()) if (!b.has(k)) ids.push(k); }
const _n = Date.now, T0 = Date.now(); Date.now = () => T0 + 5000; H._groundSweep(); Date.now = _n;
const st0 = Object.assign({}, H.t2224().stat); const q = mk(); const pick = [];
for (const k of ids) { const g = G.get(k); q.x = g.x; q.y = g.y; const t = process.hrtime.bigint(); H.tryPickupItem(q, k); pick.push(Number(process.hrtime.bigint() - t) / 1e6); }
const st = H.t2224().stat; const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
l(JSON.stringify({ bundles: ids.length, rowsWritten: st0.put, picked: q.inventory.stone, pickDel: st.pickDel || 0, delAvgMs: +((st.pickMs || 0) / Math.max(1, st.pickDel || 0)).toFixed(4), delMaxMs: +(st.pickMax || 0).toFixed(4), pickAvgMs: +avg(pick).toFixed(4), pickMaxMs: +Math.max(...pick).toFixed(4) }));
process.exit(0);
