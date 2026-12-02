// (@regress 없음 — 러너 밖 · T1492 괴롭히기 판 · 제품 무변 · 프리로드로만 실린다)
// === scripts/t1492-stress-probe.js — 무거운 조각 열을 사람 여덟이 한꺼번에(T1492 할 일 4 · `t1466-stress-probe` 꼴) ==========
//   쓰는 법: NODE_OPTIONS="--require <t745-vclock> --require scripts/t1492-stress-probe.js" T1492_ST_OUT=<파일.json> T1492_ST_DAY=<econ 날> node scripts/t577-server-run.js <날> <시드>
//   그날(마을 틱 뒤) 지나는 쌍이 많은 길 칸(마을 30칸 밖 · 서로 40칸 밖 · 마을 땅 밖) 열 곳 — 칸마다 그 칸을 덮는 6 × 4 마을 건물 조각(쉼터 문 그대로 — 급 4 · 걸음 5 까지).
//   손짓(존 판정 문 `_t1440Gate` 그대로 · 놓지 않는다 — 판정만): 틱 하나에 사람 여덟이 앞 여덟 곳 · 앞 두 사람은 제 판정이 끝나면 남은 두 곳.
//   줄은 존 판정 줄 틱(`_t1440Tick` — 게임 틱이 부르는 그 함수)이 민다(봇처럼 끝까지 밀지 않는다). 빠른 시계(하루 250 ms = 틱 7.5)라 판 날 안에 줄이 안 빈다 —
//     손짓한 그 자리에서 `_t1440Tick` 을 틱 하나씩 차례로 부른다(그 사이 다른 틱 일은 멈춘다 — 판정 줄 몫만 잰다 · 틱 하나의 나머지 일 = 이 판 틱 CPU 분포).
//   잰 것: 판정 줄 틱 하나 CPU 가장 큼 · p99 · 판정마다 손짓 → 끝 틱(= 벽시계 ÷ 30) · 줄 길이 가장 큼 · 판정 CPU · 그 판 보통 틱 CPU(33 ms 몸통 · 앞 날).
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module');
if (!process.env.T1492_ST_OUT || !/server[\\/]zone\.js$/.test(process.argv[1] || '')) return;
require('./lib-port').noCentral();
const ROOT = path.dirname(path.dirname(path.resolve(process.argv[1])));
const ZF = path.join(ROOT, 'server', 'zone.js'), VF = path.join(ROOT, 'server', 'villages.js'), SZ = 32;
const OUT = process.env.T1492_ST_OUT, DAY = +(process.env.T1492_ST_DAY || 10);
const cpuMs = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1000; };
const q = (a, p) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(2); };
const mx = (a) => a.reduce((m, x) => (x > m ? x : m), -Infinity);
const rec = { day: DAY, knobs: { slice: process.env.T1492_ROAD_SLICE || '', fast: process.env.T1466_ROAD_FAST || '' }, sites: null, jobs: [], err: null, end: null };
const save = () => { try { fs.writeFileSync(OUT, JSON.stringify(rec)); } catch (e) {} };
const TK = []; let tkOn = true;   // 판 처음부터 그 날까지(보통 틱) — 손짓 순간 끈다
{ const _si = global.setInterval; global.setInterval = function (fn, ms, ...rest) {
  if (typeof fn === 'function' && ms > 30 && ms < 40 && String(fn).length > 20000) { const f0 = fn; fn = function () { const c0 = cpuMs(); try { return f0.apply(this, arguments); } finally { if (tkOn) TK.push(cpuMs() - c0); } }; }
  return _si.call(this, fn, ms, ...rest);
}; try { require('timers').setInterval = global.setInterval; } catch (e) {} }
const Hz = () => { const m = require.cache[ZF]; return m && m.exports && m.exports.__testBind ? m.exports.__testBind() : null; };
const _p = Module._extensions['.js'];
Module._extensions['.js'] = function (m, filename) {
  if (filename === VF) {   // 마을 틱 차례(`_t1026Seq`)를 하네스가 올리는 문 하나만 덧붙인다(값만 — 틱 하나를 흉내 낼 때 훑기 버퍼 되찾기가 그 차례를 본다)
    const _c = m._compile;
    m._compile = function (src, fn) { if (src.indexOf('__t1492seq') < 0) src += '\n;module.exports.__t1492seq = function () { _t1026Seq++; };'; return _c.call(this, src, fn); };
  }
  const r = _p(m, filename);
  if (filename === VF) {
    const g = m.exports.onGameTick;
    m.exports.onGameTick = function () { const out = g.apply(this, arguments); try { tick(m.exports); } catch (e) { rec.err = String(e && e.stack).slice(0, 900); save(); } return out; };
  }
  return r;
};
const P8 = [];
const mkP = (i) => ({ playerId: 'p_t1492s' + i, pid: 'pid_t1492s' + i, name: '괴롭' + i, inventory: { wood: 9999, stone: 9999 }, ws: { readyState: 1, send: () => {} }, x: 0, y: 0, floor: 0, vp: 0, toolItems: [] });
let S = null;
function pick(H, st) {
  const C = new Map();
  for (const [, pts] of st.routeCache) { if (!pts || pts.length < 2) continue; const seen = new Set(); for (let i = 1; i < pts.length; i++) H.SimVillages.__t1440.cells(pts[i - 1], pts[i], (x, y) => { const z = x * 65536 + y; if (!seen.has(z)) { seen.add(z); C.set(z, (C.get(z) || 0) + 1); } return false; }); }
  const vil = st.villages || [], far = (x, y, pts, r) => pts.every(([a, b]) => Math.hypot(a - x, b - y) > r);
  const out = [];
  for (const [z, n] of [...C.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])) {
    const x = Math.floor(z / 65536), y = z % 65536;
    if (!far(x, y, vil.map((v) => [v.ccx, v.ccy]), 30) || !far(x, y, out.map((o) => [o.x, o.y]), 40)) continue;
    if (H._t1440VilLand(x, y)) continue;
    out.push({ x, y, n }); if (out.length >= 10) break;
  }
  return out;
}
const pieceOf = (H, X) => H.RoadRule.pieceRect(X.x - 3, X.y - 2, X.x + 2, X.y + 1);   // 쉼터 꼴 6 × 4(그 길 칸을 덮는다)
function gesture(H, o) {
  const P = o.P, X = o.X; P.x = X.x * SZ + SZ / 2; P.y = X.y * SZ + SZ / 2; P._t1440Raw = null; P._t1440Ok = H._t1440Sig(pieceOf(H, X));
  o.t0 = S.tick; o.c0 = cpuMs();
  let g = null; try { g = H._t1440Gate(P, pieceOf(H, X), 'shelter', { cls: 4, max: 5 }); } catch (e) { rec.gErr = String(e && e.stack).slice(0, 300); }
  o.pend = g === false && H._t1440Q.some((e) => e.player === P);
  o.job = o.pend ? H._t1440Q.find((e) => e.player === P).job : null;
  if (!o.pend) { o.done = true; rec.jobs.push({ i: o.i, at: [X.x, X.y], n: X.n, ticks: 0, inline: true, v: g && g.job ? g.job.verdict : (g === null ? 'free' : 'asked'), cpu: g && g.job ? +g.job.cpu.toFixed(1) : null }); 
    const nx = S.os.find((z) => !z.started && z.P === P); if (nx) { nx.started = true; gesture(H, nx); }   // 손짓 자리에서 끝났으면 그 사람의 다음 곳도 곧바로
  }
}
function tick(V) {
  const H = Hz(); if (!H || !H._t1440Q) return;
  const st = V.__t1440 ? V.__t1440.state() : null; if (!st || !st.routeCache) return;
  const d = (st.world && st.world.day) | 0;
  if (!S) {
    if (d < DAY || !st.routeCache.size) return;
    S = { tick: 0, qMax: 0, c0: cpuMs() }; rec.sites = pick(H, st); save();
    if (!rec.sites.length) { rec.err = 'no sites'; return; }
    for (let i = 0; i < 8; i++) { const P = mkP(i); H.players.set(P.pid, P); P8.push(P); }
    S.os = rec.sites.map((X, i) => ({ i, X, P: P8[i < 8 ? i : i - 8], done: false, started: i < 8 }));
    const T0 = V.t1492Stat ? V.t1492Stat() : null; S.T0 = T0; S.J0 = V.t1440Stat ? V.t1440Stat().judgeCpu : 0;
    tkOn = false; const TB0 = TK.slice(-3000); rec.baseTick = { n: TB0.length, p50: q(TB0, 0.5), p99: q(TB0, 0.99), max: TB0.length ? +mx(TB0).toFixed(1) : null };   // 앞 날 보통 틱(판정 0 · 마지막 3,000 틱)
    for (const o of S.os.slice(0, 8)) gesture(H, o);
    const QT = [];
    rec.dbg = [];
    const TBm = require(path.join(ROOT, 'server', 'tick-budget.js'));   // 틱 하나 = 틱 공용 예산 새 몫(게임 틱 머리 그 꼴 — 다른 문이 앞서 쓴 몫 0)
    rec.tbLeft = []; 
    while (!S.end && S.tick < 60000) { if (V.__t1492seq) V.__t1492seq(); TBm.end(); TBm.begin(16); if (rec.tbLeft.length < 5) rec.tbLeft.push(TBm.left(16)); const c0 = cpuMs(); H._t1440Tick(); QT.push(cpuMs() - c0); TBm.end(); step(H, V);
      if (S.tick % 2000 === 1 && rec.dbg.length < 40) { const h = H._t1440Q[0]; rec.dbg.push({ t: S.tick, q: H._t1440Q.length, head: h ? { pid: h.pid, ph: h.job.phase, cpu: +(h.job.cpu || 0).toFixed(1), q: h.job.q ? h.job.q.length : null, tt: h.job.tt ? h.job.tt.k : null, inPl: H.players.get(h.player.pid) === h.player } : null }); save(); } }
    rec.qTick = { n: QT.length, p50: q(QT, 0.5), p99: q(QT, 0.99), max: QT.length ? +mx(QT).toFixed(1) : null, over33: QT.filter((x) => x > 33.3).length, over100: QT.filter((x) => x > 100).length };
    save(); setTimeout(() => process.exit(0), 10);
    return;
  }
}
function step(H, V) {
  if (S.end) return;
  S.tick++;
  S.qMax = Math.max(S.qMax, H._t1440Q.filter((e) => !e.peek).length);
  for (const o of S.os) {
    if (!o.started || o.done) continue;
    if (H._t1440Q.some((e) => e.player === o.P && e.job === o.job)) continue;
    o.done = true; const j = o.job;
    rec.jobs.push({ i: o.i, at: [o.X.x, o.X.y], n: o.X.n, ticks: S.tick - o.t0, v: j ? j.verdict : null, cpu: j ? +j.cpu.toFixed(1) : null });
    const nx = S.os.find((z) => !z.started && z.P === o.P); if (nx) { nx.started = true; gesture(H, nx); }
  }
  if (S.os.every((o) => o.done)) {
    S.end = true; tkOn = false;
    const T1 = V.t1492Stat ? V.t1492Stat() : null;
    const ticks = rec.jobs.map((j) => j.ticks);
    rec.sum = { n: rec.jobs.length, ticks: S.tick, wallS: +(S.tick / 30).toFixed(1), qMax: S.qMax, waitP50: q(ticks, 0.5), waitMax: mx(ticks), waitP50S: +(q(ticks, 0.5) / 30).toFixed(2), waitMaxS: +(mx(ticks) / 30).toFixed(2),
      tickMax: TK.length ? +mx(TK).toFixed(1) : null, tickP99: q(TK, 0.99), tickP50: q(TK, 0.5), tk: TK.length, over33: TK.filter((x) => x > 33.3).length, over100: TK.filter((x) => x > 100).length,
      judgeCpuS: V.t1440Stat ? +((V.t1440Stat().judgeCpu - S.J0) / 1000).toFixed(2) : null, cpuS: +((cpuMs() - S.c0) / 1000).toFixed(1), t1492: T1, t1492_0: S.T0, zone: H._t1492Z ? Object.assign({}, H._t1492Z) : null };
    save();
    setTimeout(() => process.exit(0), 10);
  }
}
process.on('exit', () => { rec.end = Date.now(); save(); });
