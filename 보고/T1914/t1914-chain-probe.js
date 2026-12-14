// (@regress 없음 — 러너 밖 · T1891 연달아 잡기 판 · 제품 무변 · 프리로드로만 실린다 · t1492-stress-probe 꼴)
//   쓰는 법: NODE_OPTIONS="--require <t745-vclock> --require <이 파일>" T1891_OUT=<json> T1891_DAY=10 T1891_N=1|2 node scripts/t577-server-run.js 11 <시드>
//   그날(마을 틱 뒤) 지나는 쌍이 가장 많은 길(마을 30칸 밖 · 마을 땅 밖)에서 변을 맞댄 길 칸 여덟을 고른다.
//   사람마다: 길 옆 빈 칸 하나를 씨 사유지로 미리 두고(판정 없이 · 첫 집터 아홉 칸 갈래를 피하려고) → 길 칸 여덟을 차례로 'claim' 메시지(존 handlePlayerInput 그대로 ·
//     고름 = 비켜 가게(기본) · 확인 = 미리 누름) · 한 칸이 놓이면 다음 틱에 다음 칸 → 끝에 길이 안 지나는 칸 둘.
//   N=2: 둘째 사람이 같은 여덟 칸을 반대 끝에서 같은 틱에 시작.
//   틱 하나 = 판정 줄 틱(`_t1440Tick`)을 틱 공용 예산 새 몫으로 한 번(stress probe 그 꼴) · 33 ms = 1틱 → 초 = 틱 ÷ 30.
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module');
if (!process.env.T1891_OUT || !/server[\\/]zone\.js$/.test(process.argv[1] || '')) return;
require(path.join(path.dirname(path.dirname(path.resolve(process.argv[1]))), 'scripts', 'lib-port')).noCentral();
const ROOT = path.dirname(path.dirname(path.resolve(process.argv[1])));
const ZF = path.join(ROOT, 'server', 'zone.js'), VF = path.join(ROOT, 'server', 'villages.js');
const GAP = +(process.env.T1899_GAP || 0), OUT = process.env.T1891_OUT, DAY = +(process.env.T1891_DAY || 10), NP = +(process.env.T1891_N || 1);
const cpuMs = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1000; };
const q = (a, p) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(2); };
const mx = (a) => a.length ? +a.reduce((m, x) => (x > m ? x : m), -Infinity).toFixed(1) : null;
const rec = { day: DAY, np: NP, knobs: { rule: process.env.T1440_ROAD_RULE || '', fast: process.env.T1466_ROAD_FAST || '', slice: process.env.T1492_ROAD_SLICE || '', t1899: process.env.T1899_PROBE_TAG || '', pin: process.env.T1470_ROAD_PIN || '' }, road: null, ppl: [], rows: [], err: null };
const save = () => { try { fs.writeFileSync(OUT, JSON.stringify(rec, null, 1)); } catch (e) {} };
const TK = []; let tkOn = true;
{ const _si = global.setInterval; global.setInterval = function (fn, ms, ...rest) {
  if (typeof fn === 'function' && ms > 30 && ms < 40 && String(fn).length > 20000) { const f0 = fn; fn = function () { const c0 = cpuMs(); try { return f0.apply(this, arguments); } finally { if (tkOn) TK.push(cpuMs() - c0); } }; }
  return _si.call(this, fn, ms, ...rest);
}; try { require('timers').setInterval = global.setInterval; } catch (e) {} }
const Hz = () => { const m = require.cache[ZF]; return m && m.exports && m.exports.__testBind ? m.exports.__testBind() : null; };
const _p = Module._extensions['.js'];
Module._extensions['.js'] = function (m, filename) {
  if (filename === VF) { const _c = m._compile; m._compile = function (src, fn) { if (src.indexOf('__t1891seq') < 0) src += '\n;module.exports.__t1891seq = function () { _t1026Seq++; };'; return _c.call(this, src, fn); }; }
  const r = _p(m, filename);
  if (filename === VF) { const g = m.exports.onGameTick; m.exports.onGameTick = function () { const out = g.apply(this, arguments); try { tick(m.exports); } catch (e) { rec.err = String(e && e.stack).slice(0, 900); save(); setTimeout(() => process.exit(0), 10); } return out; }; }
  return r;
};
let S = null;
const K = (x, y) => x + ',' + y;
function pickRoad(H, st) {
  const C = new Map(), R = [];
  for (const [key, pts] of st.routeCache) { if (!pts || pts.length < 2) continue; const seq = [], seen = new Set(); for (let i = 1; i < pts.length; i++) H.SimVillages.__t1440.cells(pts[i - 1], pts[i], (x, y) => { const z = K(x, y); if (!seen.has(z)) { seen.add(z); seq.push([x, y]); C.set(z, (C.get(z) || 0) + 1); } return false; }); R.push({ key, seq }); }
  const vil = (st.villages || []).map((v) => [v.ccx, v.ccy]); const far = (x, y) => vil.every(([a, b]) => Math.hypot(a - x, b - y) > 30);
  const SZ = H.BUILDING_SIZE, px = (x) => x * SZ + SZ / 2;
  const wet = (x, y) => (H.isBridgeTileLocal && H.isBridgeTileLocal(px(x), px(y))) || (H.isWaterTileLocal && H.isWaterTileLocal(px(x), px(y))) || (H.SimVillages.t1406BridgeCell && H.SimVillages.t1406BridgeCell(x, y));
  const ok = (x, y) => far(x, y) && !H._t1440VilLand(x, y) && !wet(x, y) && !(H.isTerrainBlockedLocal && H.isTerrainBlockedLocal(px(x), px(y)));
  const onRoad = (x, y) => C.has(K(x, y));
  const side = (x, y, avoid) => { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + dx, b = y + dy; if (!onRoad(a, b) && ok(a, b) && !avoid.has(K(a, b))) return [a, b]; } return null; };
  let best = null;
  for (const r of R) for (let i = 0; i + 8 <= r.seq.length; i++) {
    let w = r.seq.slice(i, i + 8); let good = true, sum = 0;
    for (let j = 0; j < 8 && good; j++) { const [x, y] = w[j]; if (!ok(x, y)) good = false; if (j && Math.abs(x - w[j - 1][0]) + Math.abs(y - w[j - 1][1]) !== 1) good = false; sum += C.get(K(x, y)) || 0; }
    if (!good || (best && sum <= best.sum)) continue;
    const set = new Set(w.map(([x, y]) => K(x, y)));
    let a = side(w[0][0], w[0][1], set), b = side(w[7][0], w[7][1], set);
    if (!a && b) { w = w.slice().reverse(); a = b; b = null; }
    if (!a || (NP >= 2 && !b)) continue;
    best = { key: r.key, cells: w, sum, n: w.map(([x, y]) => C.get(K(x, y)) || 0), seedA: a, seedB: b };
  }
  if (!best) return null;
  const set = new Set(best.cells.map(([x, y]) => K(x, y)));
  const offOf = (seed, extra) => { if (!seed) return []; const o = []; const av = new Set([...set, K(...seed), ...extra]); let c = seed; for (let k = 0; k < 2; k++) { const s2 = side(c[0], c[1], av); if (!s2) break; o.push(s2); av.add(K(...s2)); c = s2; } return o; };
  best.offA = offOf(best.seedA, []); best.offB = offOf(best.seedB, best.offA.map((c) => K(...c)));
  return best;
}
const mkP = (i) => { const P = { playerId: 'p_t1891_' + i, pid: 'pid_t1891_' + i, name: '잇기' + i, inventory: { wood: 99999, stone: 99999 }, x: 0, y: 0, floor: 0, vp: 0, toolItems: [], _note: [] };
  P.ws = { readyState: 1, send: (s) => { try { const m = JSON.parse(s); if (m && (m.type === 'notice' || m.type === 't1440_confirm' || m.type === 't1440_choose')) P._note.push(m.type === 'notice' ? m.text : m.type); } catch (e) {} } }; return P; };
let seedN = 0;
function seed(H, P, c) { const SZ = H.BUILDING_SIZE; const id = 'c_t1891s' + (seedN++); H.claims.set(id, { id, ownerPid: P.playerId, ownerName: P.name, x: c[0] * SZ, y: c[1] * SZ, w: SZ, h: SZ, kind: 'personal', createdAt: Date.now(), state: 'active' }); try { H.RoadRule.claimsDirty && H.RoadRule.claimsDirty(); } catch (e) {} }
const mine = (H, P, c) => { const SZ = H.BUILDING_SIZE; for (const cl of H.claims.values()) if (cl.ownerPid === P.playerId && cl.x === c[0] * SZ && cl.y === c[1] * SZ && cl.kind === 'personal') return true; return false; };
function gesture(H, o) {
  const P = o.P, c = o.list[o.k], SZ = H.BUILDING_SIZE; P.x = c[0] * SZ + SZ / 2; P.y = c[1] * SZ + SZ / 2; P._note = [];
  const sig = H._t1440Sig(H.RoadRule.pieceCell(c[0], c[1]));
  o.raw = JSON.stringify({ type: 'claim', kind: 'personal', t1440road: 'avoid:' + sig, t1440ok: sig });
  o.t0 = S.tick; o.c0 = cpuMs(); o.tries = 1;
  const tb0 = Object.assign({}, S.tb || {}); const g0 = cpuMs(); H.handlePlayerInput(P, Buffer.from(o.raw)); o.gc = +(cpuMs() - g0).toFixed(1); o.gtb = {}; for (const k in (S.tb || {})) { const d = S.tb[k] - (tb0[k] || 0); if (d >= 0.5) o.gtb[k] = +d.toFixed(1); } S.tb = tb0;
}
function tick(V) {
  const H = Hz(); if (!H || !H._t1440Q) return;
  const st = V.__t1440 ? V.__t1440.state() : null; if (!st || !st.routeCache) return;
  const d = (st.world && st.world.day) | 0;
  if (S || d < DAY || !st.routeCache.size) return;
  S = { tick: 0, qMax: 0 };
  const road = pickRoad(H, st); rec.road = road; save();
  if (!road || !road.seedA) { rec.err = 'no road'; save(); setTimeout(() => process.exit(0), 10); return; }
  const os = [];
  S.bk = {}; S.tb = {}; { const wrapM = (file, names) => { const m = require.cache[path.join(ROOT, 'server', file)]; if (!m) return; for (const n of names) { const f0 = m.exports[n]; if (typeof f0 !== 'function' || f0.__t1899) continue; const w = function () { const c0 = cpuMs(); try { return f0.apply(this, arguments); } finally { const d = cpuMs() - c0; S.bk[n] = (S.bk[n] || 0) + d; S.tb[n] = (S.tb[n] || 0) + d; } }; w.__t1899 = 1; m.exports[n] = w; } }; wrapM('road-rule.js', ['rIndex', 'rUnindex', 'firstSet', 'pIndex', 'rTouching', 'rNear', 'clearRoute']); wrapM('zone-local-db.js', ['upsertTradeRoute', 'deleteTradeRoute']); wrapM('villages.js', ['t1899ApplyStep', 't1440Step', 't1440Judge', 't1440Apply']); }
  S.fw = {}; { const RC = st.routeCache; for (const m of ['get', 'has']) { const f = RC[m]; RC[m] = function (k) { const sv = H.SimVillages.t1899Stat; if (!sv) return f.call(this, k); const a = sv().forced; const r = f.call(this, k); if (sv().forced > a) { const fr = new Error().stack.split('\n').slice(2, 5).map((s) => s.trim().replace(/^at /, '').replace(/\(.*\/(server\/[^:]+:\d+):\d+\)/, '$1')).join(' < '); S.fw[fr] = (S.fw[fr] || 0) + 1; } return r; }; } }
  S.ap = []; { const SV = H.SimVillages, f0 = SV.t1440Apply; if (typeof f0 === 'function' && !SV.__t1891ap) { SV.__t1891ap = 1; SV.t1440Apply = function () { const c0 = cpuMs(); try { return f0.apply(this, arguments); } finally { S.ap.push(+(cpuMs() - c0).toFixed(1)); } }; } }
  { const P = mkP(0); H.players.set(P.pid, P); seed(H, P, road.seedA); os.push({ i: 0, P, list: road.cells.concat(road.offA), k: 0, kinds: road.cells.map(() => 'road').concat(road.offA.map(() => 'off')) }); }
  if (NP >= 2 && road.seedB) { const P = mkP(1); H.players.set(P.pid, P); seed(H, P, road.seedB); const rev = road.cells.slice().reverse(); os.push({ i: 1, P, list: rev.concat(road.offB), k: 0, kinds: rev.map(() => 'road').concat(road.offB.map(() => 'off')) }); }
  tkOn = false; const TB0 = TK.slice(-3000); rec.baseTick = { n: TB0.length, p50: q(TB0, 0.5), p99: q(TB0, 0.99), max: mx(TB0) };
  let PS = null; if (process.env.T1914_PROF) { const ins = require('inspector'); PS = new ins.Session(); PS.connect(); PS.post('Profiler.enable'); PS.post('Profiler.setSamplingInterval', { interval: 50 }); PS.post('Profiler.start'); }
  const profStop = () => { if (!PS) return; const s0 = PS; PS = null; s0.post('Profiler.stop', (e, r) => { try { fs.writeFileSync(OUT.replace(/\.json$/, '.cpuprofile'), JSON.stringify(r.profile)); } catch (x) {} }); };
  for (const o of os) gesture(H, o);
  const TBm = require(path.join(ROOT, 'server', 'tick-budget.js')); const QT = [];
  const QS = () => (H.SimVillages.t1899Stat ? H.SimVillages.t1899Stat() : null); rec.qlen = [];
  while (S.tick < 30000 && (os.some((o) => o.k < o.list.length) || (QS() && QS().q > 0))) {
    if (V.__t1891seq) V.__t1891seq(); TBm.end(); TBm.begin(16); const c0 = cpuMs(); H._t1440Tick(); const dt = cpuMs() - c0; QT.push(dt); TBm.end(); S.tick++;
    S.qMax = Math.max(S.qMax, H._t1440Q.filter((e) => !e.peek).length);
    if (PS && S.tick >= +(process.env.T1914_PROF || 0)) profStop();
    { const qs = QS(); const tb = {}; for (const k in S.tb) if (S.tb[k] >= 1) tb[k] = +S.tb[k].toFixed(1); S.tb = {}; rec.qlen.push([S.tick, +dt.toFixed(1), qs ? qs.q : null, tb]); }
    for (const o of os) { if (o.k >= o.list.length) continue; if (o.wait) { if (S.tick < o.wait) continue; o.wait = 0; gesture(H, o); continue; } o.tmax = Math.max(o.tmax || 0, dt);
      const c = o.list[o.k]; const pend = H._t1440Q.some((e) => e.player === o.P);
      if (mine(H, o.P, c) || (!pend && S.tick - o.t0 > 1)) {
        const done = mine(H, o.P, c);
        rec.rows.push({ who: o.i, k: o.k, kind: o.kinds[o.k], at: c, ticks: S.tick - o.t0, s: +((S.tick - o.t0) / 30).toFixed(2), cpu: +(cpuMs() - o.c0).toFixed(1), q: S.qMax, tmax: +(o.tmax || 0).toFixed(1), ok: done, gc: o.gc, gtb: o.gtb, apply: S.ap.splice(0), bk: (() => { const o = {}; for (const k in S.bk) o[k] = +S.bk[k].toFixed(1); S.bk = {}; return o; })(), note: o.P._note.slice(-3), fw: (() => { const o = S.fw; S.fw = {}; return o; })() });
        o.tmax = 0; S.qMax = 0; o.k++; save(); if (o.k < o.list.length) { if (GAP > 0) o.wait = S.tick + GAP; else gesture(H, o); }
      }
    }
  }
  profStop();
  rec.qTick = { n: QT.length, p50: q(QT, 0.5), p99: q(QT, 0.99), max: mx(QT), over33: QT.filter((x) => x > 33.3).length };
  rec.t1899 = QS(); rec.fwEnd = S.fw; try { const s0 = H.RoadRule.stats(); rec.rr = { pIdx: s0.pIdx, pSeg: s0.pSeg, pSegAll: s0.pSegAll, rIdx: s0.rIdx }; } catch (e) { rec.rrErr = String(e); }
  rec.zs = H._t1440Zs ? JSON.parse(JSON.stringify(H._t1440Zs, (k, v) => (Array.isArray(v) && v.length > 50 ? v.length : v))) : null;
  save(); setTimeout(() => process.exit(0), 10);
}
