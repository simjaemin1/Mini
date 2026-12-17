// T2046 µs — 꺼진 칸 표 벽을 가로지르는 걸음 질의(isBlockedByWall) 한 번의 시간 · 낡음 켬 · ① 있음/뺌(drop.cjs)
'use strict';
const ROOT = process.env.T2046_ROOT || require('path').join(__dirname, '..', '..');
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require(ROOT + '/scripts/lib-port').port(39800)), DB_PATH: '/tmp/t2046us.db', ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
for (const f of ['', '-wal', '-shm']) try { require('fs').unlinkSync('/tmp/t2046us.db' + f); } catch (e) {}
require(ROOT + '/scripts/lib-port').noCentral();
const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
const Z = require(ROOT + '/server/zone.js'); console.log = _l;
const B = Z.__t2023Bind(), H = Z.__testBind(), S = B.BUILDING_SIZE, CM = B.chunkManager, cs = CM.chunkSize / S;
const blk = (cx, cy) => H.isTerrainBlockedLocal(cx * S + S / 2, cy * S + S / 2);
const A = { playerId: 'test_A', name: 'A', ws: { readyState: 1, send: () => {} }, x: 0, y: 0, floor: 0, inventory: {}, vp: 0, hunger: 100, thirst: 100, toolItems: [{ id: 'h1', type: 'hammer', d: 999 }], equipped: 'h1' };
const bld = (t, x, y, side) => { A.x = x * S + S / 2; A.y = y * S + S / 2; return !!B._tryBuildAt(A, t, 0, side || null, null, { skipCost: true, atX: A.x, atY: A.y }); };
let P = null; for (let ky = 3; ky < CM.colsY - 5 && !P; ky++) for (let kx = 3; kx < CM.colsX - 5 && !P; kx++) { const x = kx * cs + 8, y = ky * cs + 8; let ok = true; for (let dy = -2; dy < 8 && ok; dy++) for (let dx = -2; dx < 8 && ok; dx++) if (blk(x + dx, y + dy)) ok = false; if (ok) P = [x, y]; }
const [x0, y0] = P;
for (let dy = 0; dy < 5; dy++) { bld('wall', x0 - 1, y0 + dy, 'E'); bld('wall', x0 + 4, y0 + dy, 'E'); }
const ck = [Math.floor(x0 / cs), Math.floor(y0 / cs)];
B.deactivateChunk(ck[0], ck[1], new Set());
// 서쪽 벽 다섯을 가로지르는 걸음(꺼진 칸 · 표 항목에 닿음) + 벽 없는 걸음 반
const Q = []; for (let dy = 0; dy < 5; dy++) { const y = (y0 + dy) * S + S / 2; Q.push([x0 * S + 4, y, (x0 - 1) * S + S - 4, y]); Q.push([(x0 + 1) * S + 4, y, x0 * S + S - 4, y]); }
const N = 200000; let hit = 0;
for (let r = 0; r < 3; r++) { for (let i = 0; i < 20000; i++) { const q = Q[i % Q.length]; if (B.isBlockedByWall(q[0], q[1], q[2], q[3], 0)) hit++; } }
const res = [];
for (let r = 0; r < 7; r++) { hit = 0; const t0 = process.hrtime.bigint(); for (let i = 0; i < N; i++) { const q = Q[i % Q.length]; if (B.isBlockedByWall(q[0], q[1], q[2], q[3], 0)) hit++; } res.push(Number(process.hrtime.bigint() - t0) / N); }
res.sort((a, b) => a - b);
_l(JSON.stringify({ decay: !!H.T1438_DECAY, drop: process.env.T2046_DROP || '', nsPerCall: +res[3].toFixed(1), hit, tab: B._t1989.byId.size }));
process.exit(0);
