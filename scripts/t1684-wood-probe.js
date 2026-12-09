// @harness-only
// (@regress 없음 — 러너 밖 · T1684 계측기 = t1633 프로브 + 마을별 날마다 곳간 목재 장부(들어온 길 · 나간 곳을 쓴 자리 글자로) · 집터 단계 · 놓인 자재 · 나무꾼 수 · 숲 · 교역 · 제품 무변 · 읽기만 · 프리로드로만 실린다)
// 곳간 목재 = econ 정본 \`vil.econ.storage.wood\`. 그 칸 하나에 읽기 · 쓰기 갈래(accessor)를 씌워 값은 그대로 두고, 쓸 때마다 부른 자리(스택 앞 여섯 칸 함수@파일:줄)를 표지로 그 차이를 그 마을 그날 칸에 더한다.
//   표지 → 갈래(나무꾼 · 행상 · 바구니 · 땔감 · 집터 …)는 판 뒤 표 스크립트가 줄 번호로 가른다(여기서 안 가른다 — 같은 원자료로 다시 가를 수 있게).
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module');
if (!process.env.T1684_POP_OUT || !/server[\\/]zone\.js$/.test(process.argv[1] || '')) return;
const ROOT = path.dirname(path.dirname(path.resolve(process.argv[1])));
const VF = path.join(ROOT, 'server', 'villages.js');
const OUT = process.env.T1684_POP_OUT;
const E = process.env;
const rec = { fieldsDoc: 'days[i] 의 sp/sc/sf/scl/spg/bn/im/hs 는 vp 와 같은 차례(names[]) 마을별 배열. 날마다(누계 아님) = 그날 d 동안 일어난 수, hs 만 그날 끝 값. sp = _lifeAddHouseSite(집터 찾기) 안에서 _t1440SiteCloses 가 올린 siteProt(길 보호로 옮겨 놓고 고른 NPC 집터 후보 수). sc = 실제로 집터 찾기가 돈 횟수(기억 건너뜀 제외). sf = 찾기가 돌았는데 터를 못 고른 횟수. scl = 길을 닫아 버려진 후보 수(siteClose 증분). spg = _lifeGranAdd(곳간 터) 안의 siteProt. sg = 그날 siteProt 전역 증분(sp+spg 밖 = 부팅 이동·쉼터 등 마을 미귀속). bn = 그날 econ.npcs 에 새로 나타난 몸(출생 · 이민 구분 없이 새 객체 · 첫 날 줄 0) im = 그 가운데 _born 표지가 붙은 것(실측: 0 = 표지는 객체에 안 남는다). hs = vil._houseCells.length.', days: [], sum: null, road: null, t1492: null, knobs: { T1440_ROAD_RULE: E.T1440_ROAD_RULE || '', T1466_ROAD_FAST: E.T1466_ROAD_FAST || '', T1492_ROAD_SLICE: E.T1492_ROAD_SLICE || '', T1423_NO_BUILD: E.T1423_NO_BUILD || '' }, err: null, sigs: [], woodDoc: 'days[i].W[j] = 마을 j 그날: w 곳간 목재(그날 끝) · i {표지번호: 들어온 양} · o {표지번호: 나간 양} · r 잔차(그날 Δw − (i−o) — 갈래 밖 쓰기 · 칸이 바뀐 날) · st 집터 [단계, mat.wood, mat.stone, 그 밖 mat 합] 또는 null · sl 그날 크루 막힘(_t400Dbg.stall) · tk 크루가 곳간에서 꺼낸 양 · lj econ 나무꾼 수(counts.lumberjack) · lb 몸 나무꾼 수(simJob) · K 고리 나무(교란 전 _t341K) · tn 지금 나무 그루(_t325Trees) · td 마을 중심 → 가장 가까운 나무 칸 거리(칸) · lw econ land.wood · ls land.size · lb0 land.baseSize · lq land.marginalQ · ll liveLand · wol econ _woodOutLast(그날 나무꾼 산출 어림) · cnt econ counts(직업별 수) · tv 그날 교역 기록 가운데 이 마을 이름이 든 것 · tw 그 가운데 목재가 오간 것' };
let VX = null;
// 마을 모듈 끝에 붙는 관측 줄 — 집터 찾기(_lifeAddHouseSite) · 곳간 터(_lifeGranAdd)를 감싸 siteProt · siteClose · probe.siteCall 증분을 그 마을에 적는다(원 함수 그대로 부르고 값 · 예외 그대로 돌려줌)
const HOOK = `
;module.exports.__t1684pv = function () { return state; };
module.exports.__t1684ps = function () { return _t1440S.siteProt | 0; };
{ const _o1 = _lifeAddHouseSite, _o2 = _lifeGranAdd;
  _lifeAddHouseSite = function (vil) { const a = _t1440S.siteProt | 0, b = _t1440S.siteClose | 0, c = _probe.siteCall | 0; try { return _o1.apply(this, arguments); } finally { try { const k = (global.__t1633cn || (global.__t1633cn = new Map())); let o = k.get(vil); if (!o) { o = { sp: 0, sc: 0, sf: 0, scl: 0, spg: 0 }; k.set(vil, o); } o.sp += (_t1440S.siteProt | 0) - a; o.scl += (_t1440S.siteClose | 0) - b; if ((_probe.siteCall | 0) > c) { o.sc++; if (!vil._site) o.sf++; } } catch (e) {} } };
  _lifeGranAdd = function (vil) { const a = _t1440S.siteProt | 0; try { return _o2.apply(this, arguments); } finally { try { const k = (global.__t1633cn || (global.__t1633cn = new Map())); let o = k.get(vil); if (!o) { o = { sp: 0, sc: 0, sf: 0, scl: 0, spg: 0 }; k.set(vil, o); } o.spg += (_t1440S.siteProt | 0) - a; } catch (e) {} } };
}
`;

const cpuMs = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1000; };
const trim = (o) => { if (!o || typeof o !== 'object') return o; const r = Array.isArray(o) ? o.length : {}; if (Array.isArray(o)) return r; for (const k of Object.keys(o)) { const v = o[k]; r[k] = Array.isArray(v) ? v.length : (v && typeof v === 'object' ? trim(v) : v); } return r; };
function summarize() {
  const D = rec.days, n = D.length, last = D[n - 1] || {};
  const act = D.filter((x) => x.ticks > 0);
  const avg = (a, f) => a.length ? a.reduce((s, x) => s + f(x), 0) / a.length : 0;
  rec.sum = { days: n, popEnd: last.pop || 0, deadEnd: last.dead || 0, isoTotal: D.reduce((s, x) => s + x.iso, 0), isoDays: D.filter((x) => x.iso > 0).length,
    tickCpuPerDayS: +(avg(act, (x) => x.tickCpuMs) / 1000).toFixed(3), procCpuPerDayS: +(avg(D, (x) => x.procCpuMs) / 1000).toFixed(3), ticksPerDay: +avg(act, (x) => x.ticks).toFixed(1),
    tickMax: act.length ? Math.max(...act.slice(1).map((x) => x.tickMax || 0), 0) : 0, over: [0, 1, 2, 3].map((i) => act.slice(1).reduce((s, x) => s + ((x.over || [])[i] | 0), 0)), top: TOP.slice(0, 10) };   // tickMax · over 는 0날(부팅) 줄을 뺀다
  try { if (VX && VX.t1440Stat) rec.road = trim(VX.t1440Stat()); } catch (e) { rec.err = rec.err || ('road ' + String(e && e.message)); }
  try { if (VX && VX.t1492Stat) rec.t1492 = trim(VX.t1492Stat()); } catch (e) { rec.err = rec.err || ('t1492 ' + String(e && e.message)); }
}
const save = () => { try { summarize(); } catch (e) { rec.err = rec.err || String(e && e.message); } try { fs.writeFileSync(OUT, JSON.stringify(rec)); } catch (e) {} };
process.on('exit', save);
// 틱 CPU — 존 게임 틱(setInterval 33ms 몸통)만
let dTick = 0, dTicks = 0, dMax = 0, dOver = [0, 0, 0, 0];   // 그날 가장 긴 틱 · 33 / 100 / 250 / 1000 ms 넘은 틱 수(★T1593 — 실시계 판에서 한 틱이 멎는가)
const OVER = [33, 100, 250, 1000], TOP = [];   // TOP = 판 전체에서 가장 긴 틱 20개 [ms, 날]
{ const _si = global.setInterval; global.setInterval = function (fn, ms, ...rest) {
  if (typeof fn === 'function' && ms > 30 && ms < 40 && String(fn).length > 20000) {
    const f0 = fn; fn = function () { const c0 = cpuMs(); try { return f0.apply(this, arguments); } finally { const dt = cpuMs() - c0; dTick += dt; dTicks++; if (dt > dMax) dMax = dt; for (let i = 0; i < 4; i++) if (dt > OVER[i]) dOver[i]++; if (dt > 33 && (TOP.length < 20 || dt > TOP[TOP.length - 1][0])) { TOP.push([+dt.toFixed(1), lastDay]); TOP.sort((a, b) => b[0] - a[0]); if (TOP.length > 20) TOP.pop(); } } };
  }
  return _si.call(this, fn, ms, ...rest);
}; try { require('timers').setInterval = global.setInterval; } catch (e) {} }
const seen = new WeakSet();
const CN = (global.__t1633cn || (global.__t1633cn = new Map())), seenN = new WeakSet(); let sgPrev = 0, boot1 = true;   // CN: 마을 → 오늘 누계 칸
const cnOf = (v) => { let c = CN.get(v); if (!c) { c = { sp: 0, sc: 0, sf: 0, scl: 0, spg: 0 }; CN.set(v, c); } return c; };
const NM = []; let lastDay = -1, procPrev = cpuMs();
// ── 곳간 목재 장부 ────────────────────────────────────────────────
const SIG = new Map(); const WC = new Map(); const INST = new WeakSet();
const wcOf = (v) => { let c = WC.get(v); if (!c) { c = { i: {}, o: {}, w0: null }; WC.set(v, c); } return c; };
const FR = /at (?:(.*?) \()?(?:[^()]*[\\/])?([^()\\/]+):(\d+):\d+\)?$/;
function sigOf() {
  const L = Error.stackTraceLimit; Error.stackTraceLimit = 8; const s = new Error().stack; Error.stackTraceLimit = L;
  let k = SIG.get(s); if (k !== undefined) return k;
  const fr = String(s).split('\n').slice(3, 9).map((ln) => { const m = FR.exec(ln.trim()); return m ? ((m[1] || '?').replace(/^Object\.|^module\.exports\./, '') + '@' + m[2] + ':' + m[3]) : ln.trim().slice(0, 60); });
  k = rec.sigs.length; rec.sigs.push(fr.join(' < ')); SIG.set(s, k); return k;
}
function install(v) {
  const e = v && v.econ, st = e && e.storage; if (!st || INST.has(st)) return;
  if (!Object.prototype.hasOwnProperty.call(st, 'wood')) return;
  const dsc = Object.getOwnPropertyDescriptor(st, 'wood'); if (!dsc || !('value' in dsc) || !dsc.writable || !dsc.configurable) return;
  let val = dsc.value; const c = wcOf(v);
  Object.defineProperty(st, 'wood', { enumerable: dsc.enumerable, configurable: true,
    get() { return val; },
    set(x) { const d = (+x) - (+val); val = x; if (d !== 0 && d === d) { try { const k = sigOf(); const b = d > 0 ? c.i : c.o; b[k] = (b[k] || 0) + Math.abs(d); } catch (er) {} } } });
  INST.add(st);
}
const r3 = (x) => Math.round(x * 1000) / 1000;
// ★[T1900 · 읽기만] 마을 줄에 누계 넷: fdd 굶어 죽음 `_fdDeadTot` · ndd 늙어 죽음 `_natDeadTot` · emg 떠남 `_emigTot` · dtt 모든 죽음 `_deadTot`(엔진이 이미 세는 칸)
// T1684_SW=1 (진단 판만 · 읽기만): sw 그날 전환 판단 _dbgSwitch {day, need, did} · fd 곳간 식량류 합(food+fish+meat+cooked_food) · gs 곳간 돌 · hp 계획 주거 _t958Plan · ho econ housing
const SW = E.T1684_SW === '1';
// ★[T1722 · 읽기만] 같은 SW 칸에 더함: pw 그 마을 교역 결정이 그날 적은 값표의 나무 값(`_priceCache.wood` — 교역 고리가 쓴 그 표 · 새로 셈 안 함) · pd 그 표의 날 ·
//   bt v2 나무 목표에 얹는 짓는 몫(`buildInputTarget(v,'wood')` — T1722_SITE_NEED/T1207 끔이면 0) · hw 그 가운데 집 몫(`houseBuildWant(v,'wood')`)
let _V1 = null; function v1m() { if (_V1 === null) { try { _V1 = require(path.join(__dirname, '..', 'sim', 'economy-sim.js')); } catch (er) { _V1 = false; } } return _V1; }
function swOf(e) { const s = e.storage || {}; const ds = e._dbgSwitch; const P = e._priceCache, M = v1m(); let bt = null, hw = null; if (M) { try { bt = r3(M.buildInputTarget(e, 'wood')); hw = r3(M.houseBuildWant(e, 'wood')); } catch (er) {} }
  return { sw: ds ? [ds.day, ds.need, ds.did] : null, fd: r3((+s.food || 0) + (+s.fish || 0) + (+s.meat || 0) + (+s.cooked_food || 0)), gs: r3(+s.stone || 0), hp: e._t958Plan == null ? null : r3(+e._t958Plan), ho: e.housing == null ? null : r3(+e.housing), pw: P && P.wood != null ? r3(+P.wood) : null, pd: e._priceCacheDay == null ? null : e._priceCacheDay, bt, hw }; }
function cntOf(c) { const o = {}; if (c) for (const k in c) if (c[k]) o[k] = c[k]; return o; }
function woodRow(st, v) {
  const e = v.econ, c = wcOf(v), w = +((e.storage && e.storage.wood) || 0);
  let si = 0, so = 0; const I = {}, O = {};
  for (const k in c.i) { si += c.i[k]; I[k] = r3(c.i[k]); } for (const k in c.o) { so += c.o[k]; O[k] = r3(c.o[k]); }
  const res = c.w0 == null ? null : r3(w - c.w0 - (si - so));
  c.i = {}; c.o = {}; c.w0 = w;
  const s2 = v._site; let stx = null;
  if (s2) { const m = s2.mat || {}; let oth = 0; for (const k in m) if (k !== 'wood' && k !== 'stone') oth += +m[k] || 0; stx = [s2.stage | 0, r3(+m.wood || 0), r3(+m.stone || 0), r3(oth)]; }
  const dbg = v._t400Dbg || {};
  let lb = 0; const pl = st.deps && st.deps.players; if (pl && v.npcPids) for (const pid of v.npcPids) { const p = pl.get(pid); if (p && p.simJob === 'lumberjack') lb++; }
  let tn = 0, td = null; const T = v._t325Trees; if (T && T.list) for (const t of T.list) { tn += t.n | 0; const dd = Math.hypot(t.cx - (v.ccx || 0), t.cy - (v.ccy || 0)); if (td == null || dd < td) td = dd; }
  return { w: r3(w), i: I, o: O, r: res, st: stx, sl: dbg.stall | 0, tk: r3(+dbg.took || 0), lj: (e.counts && e.counts.lumberjack) | 0, lb, K: v._t341K == null ? null : v._t341K, tn, td: td == null ? null : r3(td), lw: e.land ? r3(+e.land.wood || 0) : null, ls: e.land ? r3(+e.land.size || 0) : null, lb0: e.land ? r3(+e.land.baseSize || 0) : null, lq: (e.land && e.land.marginalQ != null) ? r3(+e.land.marginalQ) : null, ll: e.land && e.land.liveLand ? 1 : 0, wol: r3(+e._woodOutLast || 0), cnt: cntOf(e.counts), fdd: e._fdDeadTot | 0, ndd: e._natDeadTot | 0, emg: e._emigTot | 0, dtt: e._deadTot | 0, ...(SW ? swOf(e) : {}) };
}

function look(st) {
  const d = (st.world && st.world.day) | 0;
  for (const v of (st.villages || [])) install(v);
  if (lastDay < 0) { lastDay = d; procPrev = cpuMs(); return; }
  if (d === lastDay) return;
  let pop = 0, dead = 0, empty = 0; const vp = [], sp = [], sc = [], sf = [], scl = [], spg = [], bn = [], im = [], hs = [];
  for (const v of (st.villages || [])) { const e = v && v.econ; if (!e) continue; const np = e.npcs ? e.npcs.length : 0; pop += np; vp.push(np); if (np === 0) empty++; if (!rec.names) NM.push(v.name || '');
    { const c = cnOf(v); sp.push(c.sp); sc.push(c.sc); sf.push(c.sf); scl.push(c.scl); spg.push(c.spg); c.sp = c.sc = c.sf = c.scl = c.spg = 0;
      let b = 0, m = 0; for (const n of (e.npcs || [])) { if (!seenN.has(n)) { seenN.add(n); if (n._born !== undefined) b++; else m++; } } bn.push(boot1 ? 0 : b + m); im.push(boot1 ? 0 : b);
      hs.push(v._houseCells ? v._houseCells.length : -1); } dead += (e._deadTot | 0); }
  if (!rec.names) rec.names = NM;
  const W = []; for (const v of (st.villages || [])) { if (!v || !v.econ) continue; W.push(woodRow(st, v)); }
  let iso = 0, ab = 0, tr = 0, tOk = 0, tAmt = 0, tAmtAb = 0; const TV = new Map();
  const TL = (st.world && st.world.tradeLog) || [];
  const TW = [];   // T1684_SW 만: 그날 목재가 오간 교역 기록 {f 보낸 · t 받은 · s 보낸 짐 · b 되사 온 짐 · ab 버림 · n 메모}
  for (let i = TL.length - 1; i >= 0; i--) {
    const t = TL[i]; if (!t || typeof t !== 'object') continue;
    if (seen.has(t)) break; seen.add(t); tr++;
    { const ww = [t.aGave, t.bGave, t.sent, t.bought].some((x) => x && x.res === 'wood') || (Array.isArray(t.basket) && t.basket.some((x) => x && x.res === 'wood')) || (Array.isArray(t.retBasket) && t.retBasket.some((x) => x && x.res === 'wood')); for (const nm of new Set([t.a, t.b, t.from, t.to])) { if (!nm) continue; const q = TV.get(nm) || [0, 0]; q[0]++; if (ww) q[1]++; TV.set(nm, q); } }
    if (SW && [t.aGave, t.bGave, t.sent, t.bought].some((x) => x && x.res === 'wood')) TW.push({ f: t.from || t.a || null, t: t.to || t.b || null, s: t.sent || t.aGave || null, b: t.bought || t.bGave || null, ab: t.abandoned ? 1 : 0, n: t.note || null });
    if (!t.abandoned) { tOk++; tAmt += (t.sent && +t.sent.amt) || 0; }
    if (t.abandoned) { if (/고립|닫힌 통로/.test(t.note || '')) iso++; else ab++; }
  }
  const pc = cpuMs(); const sgNow = (VX && VX.__t1684ps) ? VX.__t1684ps() : 0, sg = sgNow - sgPrev; sgPrev = sgNow; boot1 = false;
  { let j = 0; for (const v of (st.villages || [])) { if (!v || !v.econ) continue; const q = TV.get(v.name || '') || [0, 0]; W[j].tv = q[0]; W[j].tw = q[1]; j++; } }
  if (SW && !rec.geo && d >= 1) {   // T1684_SW 만 · 한 번: 마을 사이 거리(villageDist 와 같은 식 · 읽기만) · infoRange · 대상 후보 top-20(_near20)
    const es = (st.villages || []).filter((v) => v && v.econ).map((v) => v.econ);
    const dist = (a, b) => { const w = a._world || b._world, M = w && w._distMatrix; if (M && a._distIdx != null && b._distIdx != null) { const row = M[a._distIdx]; if (row) { const x = row[b._distIdx]; if (x != null) return x; } } return Math.hypot(a.coord.x - b.coord.x, a.coord.y - b.coord.y); };
    rec.geo = { day: d, infoRange: (st.world && st.world.infoRange) || null, D: es.map((a) => es.map((b) => (a === b ? 0 : r3(dist(a, b))))), near20: es.map((e) => (e._near20 ? e._near20.map((x) => x.name) : null)) };
  }
  if (SW && rec.geo && !rec.geo.near20b && d >= 60) { const es = (st.villages || []).filter((v) => v && v.econ).map((v) => v.econ); rec.geo.near20b = es.map((e) => (e._near20 ? e._near20.map((x) => x.name) : null)); }
  rec.days.push({ d: lastDay, pop, dead, tickCpuMs: +dTick.toFixed(1), ticks: dTicks, tickMax: +dMax.toFixed(1), over: dOver.slice(), procCpuMs: +(pc - procPrev).toFixed(1), iso, abandonedOther: ab, trades: tr, tradesOk: tOk, tradeAmt: +tAmt.toFixed(1), empty, vp, sp, sc, sf, scl, spg, sg, bn, im, hs, W, ...(SW ? { tlw: TW } : {}) });
  procPrev = pc; dTick = 0; dTicks = 0; dMax = 0; dOver = [0, 0, 0, 0]; lastDay = d;
  if (rec.days.length % 10 === 0) save();
}
const _p = Module._extensions['.js'];
Module._extensions['.js'] = function (m, filename) {
  if (filename === VF) {
    const _c = m._compile;
    m._compile = function (src, fn) { if (src.indexOf('__t1684pv') < 0) src += HOOK; return _c.call(this, src, fn); };
  }
  const r = _p(m, filename);
  if (filename === VF) {
    VX = m.exports; const g = m.exports.onGameTick;
    if (typeof g === 'function') m.exports.onGameTick = function () {
      const out = g.apply(this, arguments);
      try { look(m.exports.__t1684pv()); } catch (e) { rec.err = String(e && e.stack).slice(0, 800); }
      return out;
    };
  }
  return r;
};
