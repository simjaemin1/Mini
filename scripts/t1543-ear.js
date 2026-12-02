'use strict';
// (@regress 없음 — 러너 밖 · 판 귀 · T1543 · 제품 파일 무변 · 읽기와 감싸기만)
// =============================================================================
// scripts/t1543-ear.js — 존 프로세스 귀: 도적 하루(`bandits.dayTick`)가 부른 길 찾기를 한 건씩 센다 [T1543 · 계측 카드]
//   `--require` 로 싣는다(`t1543-rig.js` 가 한다 · `t1526-probe.js` 와 같이 — 이 귀는 villages.js 를 안 읽으니 차례 무관).
//   env `T1543_EAR=<앞머리>` 일 때만 · zone.js 프로세스만. 쓰는 것:
//   ① 길 찾기 문 감싸기 — `sim/path-core.js` 가 적재될 때 `localPath · routePath`(동기)와 `pathStep`(재개형 · `localPathBegin`/`routePathBegin` 으로 시작)을
//      같은 인자 · 같은 반환으로 감싼다. 도적 하루 안(`inDay`)에서 불린 것만 센다. 한 건마다: 문 이름 · 부른 자리(server/ · sim/ 프레임 셋 `함수:줄`) ·
//      시작 · 끝(칸) · 꺼낸 노드 수(`S.pops` · 재개형은 `S.it` 까지) · 찾았나 · 걸린 ms.
//      같은 (문 · 시작 · 끝) 되풀이 수와 부른 자리별 합을 `<앞머리>.bandit.jsonl` 한 줄 `{k:'day'}` 로 하루 끝에 낸다.
//   ② 하루 앞 단 목록 — `bandits.gangs()`(은거지 · 인원 · 소굴 · 태어난 날 · 길 위 줄 길이).
//   ③ 하루 몸통 시계 — `dayTick` 의 벽시계 ms · econ 날.
//   쓰기는 전부 try/catch · 감싼 함수는 원 함수의 값을 그대로 돌려준다. 가장 긴 건 200개만 따로 남긴다(`slow`).
// =============================================================================
const EAR = process.env.T1543_EAR || '';
if (!EAR || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const fs = require('fs');
const path = require('path');
const Module = require('module');
const SELF = __filename;
const put = (f, o) => { try { fs.appendFileSync(EAR + '.' + f + '.jsonl', JSON.stringify(o) + '\n'); } catch (e) { /* 귀는 판을 건드리지 않는다 */ } };
const r1 = (x) => Math.round(x * 10) / 10;
let inDay = false;
let DAY = null;
const calls = [];   // 하루 안 건
const SB = new WeakMap();   // 재개형 S → { fn, site, t0 }

function siteOf(skipFn) {
  const lim = Error.stackTraceLimit, prep = Error.prepareStackTrace;
  try {
    Error.stackTraceLimit = 24;
    Error.prepareStackTrace = (e, cs) => cs;
    const o = {}; Error.captureStackTrace(o, skipFn);
    const near = [], bnd = [], all = [];
    for (const c of (o.stack || [])) {
      const f = c.getFileName && c.getFileName();
      if (!f || f === SELF || f.indexOf('node_modules') >= 0 || !/[\\/](server|sim)[\\/]/.test(f) || /path-core\.js$/.test(f)) continue;
      const nm = `${(c.getFunctionName && c.getFunctionName()) || '(anon)'} ${path.basename(f)}:${c.getLineNumber()}`;
      all.push(nm);
      if (near.length < 3) near.push(nm);
      if (/bandits\.js$/.test(f) && bnd.length < 3) bnd.push(nm);
    }
    // 가까운 셋 ^ 도적 쪽 프레임(없으면 맨 위 둘)
    return near.join(' < ') + ' ^ ' + (bnd.length ? bnd : all.slice(-2)).join(' < ');
  } catch (e) { return 'other'; }
  finally { Error.stackTraceLimit = lim; Error.prepareStackTrace = prep; }
}
function rec(fn, site, sx, sy, gx, gy, pops, found, ms) {
  if (calls.length < 2000000) calls.push([fn, site, sx, sy, gx, gy, pops, found ? 1 : 0, ms]);
}
function wrapPathCore(P) {
  if (!P || P.__t1543) return;
  Object.defineProperty(P, '__t1543', { value: true, enumerable: false });
  for (const fn of ['localPath', 'routePath']) {
    const orig = P[fn];
    if (typeof orig !== 'function') continue;
    P[fn] = function (sx, sy, gx, gy, opts) {
      if (!inDay) return orig.apply(this, arguments);
      const site = siteOf(P[fn]), t0 = process.hrtime.bigint();
      const r = orig.apply(this, arguments);
      rec(fn, site, sx, sy, gx, gy, null, !!r, Number(process.hrtime.bigint() - t0) / 1e6);
      return r;
    };
  }
  for (const fn of ['localPathBegin', 'routePathBegin']) {
    const orig = P[fn];
    if (typeof orig !== 'function') continue;
    P[fn] = function () {
      const S = orig.apply(this, arguments);
      try { if (inDay && S && typeof S === 'object') SB.set(S, { fn, site: siteOf(P[fn]), ms: 0, it0: S.it | 0, pops0: S.pops | 0 }); } catch (e) { /* */ }
      return S;
    };
  }
  const ps = P.pathStep;
  if (typeof ps === 'function') {
    P.pathStep = function (S) {
      const b = SB.get(S);
      if (!b) return ps.apply(this, arguments);
      const t0 = process.hrtime.bigint();
      const r = ps.apply(this, arguments);
      b.ms += Number(process.hrtime.bigint() - t0) / 1e6;
      if (r && r.done) { rec(b.fn, b.site, S.sx, S.sy, S.gx, S.gy, (S.pops | 0) + (S.it | 0), !!(S.found || r.path), b.ms); SB.delete(S); }
      return r;
    };
  }
}
function gangList(B) { try { return (B.gangs() || []).map((g) => ({ id: g.id, cx: g.camp && g.camp.cx, cy: g.camp && g.camp.cy, n: g.n, den: g.den == null ? null : g.den, born: g.born, why: String(g.why || '').slice(0, 30), food: Math.round(g.food || 0) })); } catch (e) { return null; } }
function dayEnd(day, wallMs, gangs, err, after) {
  const by = new Map(), pair = new Map();
  let tot = 0;
  for (const c of calls) {
    const k = c[0] + ' | ' + c[1];
    let a = by.get(k); if (!a) { a = { fn: c[0], site: c[1], n: 0, ms: 0, pops: 0, fail: 0, failMs: 0, failPops: 0, maxMs: 0 }; by.set(k, a); }
    a.n++; a.ms += c[8]; a.pops += c[6] || 0; if (c[8] > a.maxMs) a.maxMs = c[8];
    if (!c[7]) { a.fail++; a.failMs += c[8]; a.failPops += c[6] || 0; }
    tot += c[8];
    const pk = `${c[0]}|${c[2]},${c[3]}>${c[4]},${c[5]}`;
    let p = pair.get(pk); if (!p) { p = { n: 0, ms: 0, fail: 0 }; pair.set(pk, p); }
    p.n++; p.ms += c[8]; if (!c[7]) p.fail++;
  }
  let rep = 0, uniq = pair.size, failPairs = 0, failPairMs = 0;
  for (const p of pair.values()) { rep += p.n - 1; if (p.fail) { failPairs++; failPairMs += p.ms; } }
  const slow = calls.slice().sort((a, b) => b[8] - a[8]).slice(0, 200).map((c) => ({ fn: c[0], site: c[1], s: [c[2], c[3]], g: [c[4], c[5]], pops: c[6], ok: c[7], ms: r1(c[8]) }));
  // 같은 (시작 · 끝) 이 가장 여러 번인 것 열
  const topPairs = [...pair.entries()].sort((a, b) => b[1].ms - a[1].ms).slice(0, 40).map(([k, p]) => ({ k, n: p.n, ms: r1(p.ms), fail: p.fail }));
  put('bandit', {
    k: 'day', day, w: Date.now(), wallMs: r1(wallMs), err: err || null, gangsAfter: after || null, nCalls: calls.length, searchMs: r1(tot), uniqPairs: uniq, repeats: rep, failPairs, failPairMs: r1(failPairMs), gangs,
    by: [...by.values()].sort((a, b) => b.ms - a.ms).slice(0, 40).map((a) => Object.assign(a, { ms: r1(a.ms), failMs: r1(a.failMs), maxMs: r1(a.maxMs) })), topPairs,
  });
  put('banditslow', { day, slow });
  calls.length = 0;
}
function wrapBandits(B) {
  if (!B || B.__t1543) return;
  Object.defineProperty(B, '__t1543', { value: true, enumerable: false });
  const dt = B.dayTick;
  B.dayTick = function () {
    let gangs = null;
    try { gangs = (B.gangs() || []).map((g) => ({ id: g.id, cx: g.camp && g.camp.cx, cy: g.camp && g.camp.cy, n: g.n, den: g.den == null ? null : g.den, born: g.born, why: String(g.why || '').slice(0, 30), food: Math.round(g.food || 0) })); } catch (e) { /* */ }
    let before = null; try { before = B.t986().lastDay; } catch (e) { /* */ }
    inDay = true; calls.length = 0;
    const t0 = process.hrtime.bigint(); let err = null;
    try { return dt.apply(this, arguments); } catch (e) { err = String(e && e.message || e); throw e; }
    finally {
      inDay = false;
      const wall = Number(process.hrtime.bigint() - t0) / 1e6;
      let d = null; try { d = B.t986().lastDay; } catch (e) { /* */ }
      if (d !== before || err) dayEnd(d, wall, gangs, err, gangList(B));   // 그날 첫 부름만(같은 날 되부름 = 무동작 — 안 적는다)
      else calls.length = 0;
    }
  };
}
const origReq = Module.prototype.require;
Module.prototype.require = function (id) {
  const r = origReq.apply(this, arguments);
  try {
    if (typeof id === 'string') {
      if (/path-core(\.js)?$/.test(id)) wrapPathCore(r);
      else if (/(^|[\\/])bandits(\.js)?$/.test(id)) wrapBandits(r);
    }
  } catch (e) { /* */ }
  return r;
};
put('meta', { k: 'start', pid: process.pid, w: Date.now() });
