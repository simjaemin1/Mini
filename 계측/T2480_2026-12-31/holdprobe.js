// [T2480] node holdprobe.js <세계 db | none> — 세계 존 하나를 띄워 마을마다 가까운 잔가지 · 갈대까지의 진짜 먼 길(제품 길 찾기)을 붙든 뒤, 그 길 위 자리마다 붙든 길 답을 끔 ↔ 켬으로. 걸린 ms 와 답이 같은지
'use strict';
const path = require('path'), fs = require('fs'), M = require('module'), ROOT = path.join(__dirname, '..', '..'), ZF = path.join(ROOT, 'server/zone.js'), DB = '/tmp/t2480-hold.db';
require(path.join(ROOT, 'scripts/lib-port')).noCentral(); for (const s of ['', '-wal', '-shm']) try { fs.unlinkSync(DB + s); } catch (e) {} if (process.argv[2] !== 'none') fs.copyFileSync(process.argv[2], DB);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: '39481', DB_PATH: DB, ENABLE_VILLAGES: '1', T2261_BERRY_SEASON: '1', ENABLE_BANDITS: '0', ENABLE_WILDLIFE: '0', T1517_WAR_SNAP: '0' });
const c0 = M.prototype._compile; M.prototype._compile = function (s, f) { if (f === ZF) s += '\nmodule.exports.__e80 = (q) => eval(q);'; return c0.call(this, s, f); };
const DIST = +(process.env.DIST || 140), log = console.log; console.log = console.warn = () => {}; const E = require(ZF).__e80;
setTimeout(() => {
  E('SimVillages.onGameTick = () => {}'); const L = E('SimVillages.clientVillages()'), H = E('_t2315Hold'), hold = E('_t2315FromHold'), on = E('_t2480ClearFrom'), clr = E('_t2262Clear'), open = E('_t2262Open'), blk = E('isTerrainBlockedLocal'), set = E('(f) => { _t2480ClearFrom = f; }'), off = (ax, ay) => (bx, by) => clr(ax, ay, bx, by); E('_t2315GoalOf = () => () => true');
  const ms = (f) => { const h = process.hrtime(), r = f(), e = process.hrtime(h); return [e[0] * 1e3 + e[1] / 1e6, JSON.stringify(r)]; }, A = [], B = []; let bad = 0, paths = 0, len = [];
  const t0 = Date.now(); for (const v of L) { if (Date.now() - t0 > 40000) break; for (const [dx, dy] of [[1, 0], [0, 1]]) {
    let s = null, g = null; for (let r = 0; r < 25 && !s; r++) if (!blk((v.cx + r) * 32 + 16, v.cy * 32 + 16)) s = [v.cx + r, v.cy]; for (let r = 0; r < 25 && !g; r++) if (!blk((v.cx + dx * DIST + r) * 32 + 16, (v.cy + dy * DIST) * 32 + 16)) g = [v.cx + dx * DIST + r, v.cy + dy * DIST]; if (!s || !g) continue;
    const S = open(s[0] * 32 + 16, s[1] * 32 + 16, true, 650, (x, y) => x === g[0] && y === g[1] ? [x, y, x * 32 + 16, y * 32 + 16] : null); let n = 0; while (!S.done && n++ < 4000) E('_t2262Run')(S, 20); if (!S.res || !S.res.path) continue; paths++; const P = S.res.path; len.push(P.length);
    for (let i = 0; i < P.length; i += Math.max(9, P.length >> 5)) for (const [ox, oy] of [[0, 0], [90, -50]]) { const q = { pid: 'x', kind: 'twig', p: {}, x: P[i][0] * 32 + 16 + ox, y: P[i][1] * 32 + 16 + oy }, one = (f) => { set(f); H.set('x|twig', { path: P, cum: P.map((_, k) => k), ex: P[P.length - 1][0], ey: P[P.length - 1][1] }); return ms(() => hold(q)); }; const a = one(off), b = one(on); A.push(a[0]); B.push(b[0]); if (a[1] !== b[1]) bad++; } } }
  const q = (R) => { const s = R.slice().sort((x, y) => x - y); return `가운데 ${s[s.length >> 1].toFixed(2)} · 90% ${s[Math.floor(s.length * .9)].toFixed(1)} · 99% ${s[Math.floor(s.length * .99)].toFixed(1)} · 최대 ${s[s.length - 1].toFixed(1)}`; };
  log(`길 ${paths} (가장 긴 ${Math.max(...len)}칸) · 물은 자리 ${A.length} · 답 다름 ${bad}`); log('끔 ms ' + q(A)); log('켬 ms ' + q(B)); process.exit(0);
}, 12000);
