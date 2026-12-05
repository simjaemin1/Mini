// (@regress 없음 — 러너 밖 · T1633 계측기 = t1593 프로브 + 마을별 날마다 길 보호 · 집터 · 출생 · 집 수 · 제품 무변 · 제품 무변 · 읽기만 · 프리로드로만 실린다)
// === scripts/t1593-pop-probe.js — T1575 판 + 마을별 인구(vp · names 차례) · 빈 마을 수(empty) · 교역량(tradesOk · tradeAmt) ==========
//   쓰는 법: NODE_OPTIONS="--require <t745-vclock> --require $PWD/scripts/t1593-pop-probe.js" T1633_POP_OUT=<파일.json> node scripts/t577-server-run.js <날> <시드>
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module');
if (!process.env.T1633_POP_OUT || !/server[\\/]zone\.js$/.test(process.argv[1] || '')) return;
const ROOT = path.dirname(path.dirname(path.resolve(process.argv[1])));
const VF = path.join(ROOT, 'server', 'villages.js');
const OUT = process.env.T1633_POP_OUT;
const E = process.env;
const rec = { fieldsDoc: 'days[i] 의 sp/sc/sf/scl/spg/bn/im/hs 는 vp 와 같은 차례(names[]) 마을별 배열. 날마다(누계 아님) = 그날 d 동안 일어난 수, hs 만 그날 끝 값. sp = _lifeAddHouseSite(집터 찾기) 안에서 _t1440SiteCloses 가 올린 siteProt(길 보호로 옮겨 놓고 고른 NPC 집터 후보 수). sc = 실제로 집터 찾기가 돈 횟수(기억 건너뜀 제외). sf = 찾기가 돌았는데 터를 못 고른 횟수. scl = 길을 닫아 버려진 후보 수(siteClose 증분). spg = _lifeGranAdd(곳간 터) 안의 siteProt. sg = 그날 siteProt 전역 증분(sp+spg 밖 = 부팅 이동·쉼터 등 마을 미귀속). bn = 그날 econ.npcs 에 새로 나타난 몸(출생 · 이민 구분 없이 새 객체 · 첫 날 줄 0) im = 그 가운데 _born 표지가 붙은 것(실측: 0 = 표지는 객체에 안 남는다). hs = vil._houseCells.length.', days: [], sum: null, road: null, t1492: null, knobs: { T1440_ROAD_RULE: E.T1440_ROAD_RULE || '', T1466_ROAD_FAST: E.T1466_ROAD_FAST || '', T1492_ROAD_SLICE: E.T1492_ROAD_SLICE || '', T1423_NO_BUILD: E.T1423_NO_BUILD || '' }, err: null };
let VX = null;
// 마을 모듈 끝에 붙는 관측 줄 — 집터 찾기(_lifeAddHouseSite) · 곳간 터(_lifeGranAdd)를 감싸 siteProt · siteClose · probe.siteCall 증분을 그 마을에 적는다(원 함수 그대로 부르고 값 · 예외 그대로 돌려줌)
const HOOK = `
;module.exports.__t1633pv = function () { return state; };
module.exports.__t1633ps = function () { return _t1440S.siteProt | 0; };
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
function look(st) {
  const d = (st.world && st.world.day) | 0;
  if (lastDay < 0) { lastDay = d; procPrev = cpuMs(); return; }
  if (d === lastDay) return;
  let pop = 0, dead = 0, empty = 0; const vp = [], sp = [], sc = [], sf = [], scl = [], spg = [], bn = [], im = [], hs = [];
  for (const v of (st.villages || [])) { const e = v && v.econ; if (!e) continue; const np = e.npcs ? e.npcs.length : 0; pop += np; vp.push(np); if (np === 0) empty++; if (!rec.names) NM.push(v.name || '');
    { const c = cnOf(v); sp.push(c.sp); sc.push(c.sc); sf.push(c.sf); scl.push(c.scl); spg.push(c.spg); c.sp = c.sc = c.sf = c.scl = c.spg = 0;
      let b = 0, m = 0; for (const n of (e.npcs || [])) { if (!seenN.has(n)) { seenN.add(n); if (n._born !== undefined) b++; else m++; } } bn.push(boot1 ? 0 : b + m); im.push(boot1 ? 0 : b);
      hs.push(v._houseCells ? v._houseCells.length : -1); } dead += (e._deadTot | 0); }
  if (!rec.names) rec.names = NM;
  let iso = 0, ab = 0, tr = 0, tOk = 0, tAmt = 0, tAmtAb = 0;
  const TL = (st.world && st.world.tradeLog) || [];
  for (let i = TL.length - 1; i >= 0; i--) {
    const t = TL[i]; if (!t || typeof t !== 'object') continue;
    if (seen.has(t)) break; seen.add(t); tr++;
    if (!t.abandoned) { tOk++; tAmt += (t.sent && +t.sent.amt) || 0; }
    if (t.abandoned) { if (/고립|닫힌 통로/.test(t.note || '')) iso++; else ab++; }
  }
  const pc = cpuMs(); const sgNow = (VX && VX.__t1633ps) ? VX.__t1633ps() : 0, sg = sgNow - sgPrev; sgPrev = sgNow; boot1 = false;
  rec.days.push({ d: lastDay, pop, dead, tickCpuMs: +dTick.toFixed(1), ticks: dTicks, tickMax: +dMax.toFixed(1), over: dOver.slice(), procCpuMs: +(pc - procPrev).toFixed(1), iso, abandonedOther: ab, trades: tr, tradesOk: tOk, tradeAmt: +tAmt.toFixed(1), empty, vp, sp, sc, sf, scl, spg, sg, bn, im, hs });
  procPrev = pc; dTick = 0; dTicks = 0; dMax = 0; dOver = [0, 0, 0, 0]; lastDay = d;
  if (rec.days.length % 10 === 0) save();
}
const _p = Module._extensions['.js'];
Module._extensions['.js'] = function (m, filename) {
  if (filename === VF) {
    const _c = m._compile;
    m._compile = function (src, fn) { if (src.indexOf('__t1633pv') < 0) src += HOOK; return _c.call(this, src, fn); };
  }
  const r = _p(m, filename);
  if (filename === VF) {
    VX = m.exports; const g = m.exports.onGameTick;
    if (typeof g === 'function') m.exports.onGameTick = function () {
      const out = g.apply(this, arguments);
      try { look(m.exports.__t1633pv()); } catch (e) { rec.err = String(e && e.stack).slice(0, 800); }
      return out;
    };
  }
  return r;
};
