'use strict';
// (@regress 없음 — 러너 밖 · T1611 판 귀 · 제품 파일 무변 · 읽기만) t1590b-probe 사본 + 캐러밴 동기(`caravan_sync`) 속 함수 감싸개를 더 넓혔다(아래 VNAMES 의 T1611 줄 · `_t762SyncNewJob` 이 낸 조각 = `V.newJob`).
//   더한 것: ① caravan_sync 조각은 30 ms 아래도 `job` 줄(틱별 속 가르기) ② 조각 속 함수 표 30개 · 속 최대(maxSelf) ③ 조각 차례 이름(첫 이름)을 `jn0` 로.
// (@regress 없음 — 러너 밖 · T1590 판 귀 · 제품 파일 무변 · 읽기만) t1578-probe 사본 + 마감 조각 안 함수 감싸개(villages.js · events.js 메모리 안 사본 글자). 마을 하루 마감 조각 안 한 단계 아래를 호출마다 잰다(ms = process.uptime 축 · 일 양 = 마을 · 칸 · 건).
if (require.main === module) require('./lib-port').noCentral();   // 규약 ⑯d — 귀(--require)로만 쓰여 존을 띄우지 않지만 린트 꼴에 맞춘 머리 줄(t1466-judge-probe 와 같은 꼴)
// (@regress 없음 — 러너 밖 · T1526 판 귀 · 제품 파일 무변 · 읽기만)
// =============================================================================
// scripts/t1590b-probe.js — [T1578 · 계측 카드] t1526-probe(큰 일 · 마감 조각 · 날 귀)를 베껴 더한 것: 도적 `routePts` · `pairSync` 한 번마다 한 줄.
//   더한 것(제품 파일 무변 — 메모리 안 사본 글자만): ① bandits.js 를 읽을 때 함수 14개 이름을 `__o_<이름>` 으로 바꾸고 같은 이름 감싸개를 끝에 붙인다(내부 호출도 잡는다).
//   ② villages.banditHost() 가 준 host.getRoute 를 감싸 routePts/pairSync 안에서 불린 수 · 캐시에 없던 수(= A* 판 수) · ms 를 센다. ③ path-core 길 찾기 ms.
//   ④ perf_hooks 'gc' 귀. 모든 큰 일(>LONG ms)에 도적 몫(bms) · 이름별 ms(bb) · 길 찾기(pf) · 거리장(fs) 를 붙인다. 쓰기는 `<앞머리>.ev.jsonl` · `.gc.jsonl` · `.long.jsonl` · `.dayagg.jsonl`.
//   (아래는 t1526-probe 원문 머리)
// scripts/t1590b-probe.js — 존 프로세스에서 33 ms 넘게 막은 일(매크로 태스크)마다 한 줄 [T1526 · 계측 카드]
//   `t1503-probe.js` 의 조각 귀(villages.js 사본 글자 한 줄 · `j.f()` 감쌈)와 줄 선 요청 귀를 옮기고, 그 위에 "한 번 돈 일" 귀를 더했다(있던 파일 손 0).
//   ★프리로드 차례(T1503 회부 13): 이 귀는 villages.js 를 제가 읽어 `m._compile` 을 부른다 — 반드시 맨 앞(맨 안) `--require` 로 싣는다(`t1526-rig.js` 가 그렇게 띄운다).
//   걸리는 것(env `T1590_EAR=<앞머리>` 일 때만 · zone.js 프로세스만):
//     ① 일 귀 — `setTimeout/setInterval/setImmediate` 콜백 · ws `message` · http `request/upgrade` 를 같은 this · 같은 인자 · 같은 반환으로 감싸
//        hrtime 으로 잰다. 주인 = 타이머를 건 자리(첫 server/ · sim/ 프레임 `파일:줄`) · `ws:<메시지 종류>` · `http:<경로>`.
//        33 ms(`T1590_LONG`) 넘는 것만 `<앞머리>.long.jsonl` 한 줄 { s(시작 µs · hrtime = --cpu-prof 시각 축), w(시작 벽시계 ms), ms, o(주인), d(econ 날),
//        sec(그 안에서 부른 문 — villages/bandits/roads/soil/wildlife 의 틱 문 ms), jobs(마감 조각 이름 · ms 큰 것 6), jn(조각 수), jms(조각 합) }.
//        감싼 일 사이 틈이 33 ms 넘으면 { k:'G', s, ms, next } 한 줄(마이크로태스크 · 귀가 안 감싼 콜백 — 쉼인지 막힘인지는 샘플러 뒷일이 가른다).
//        분마다 `<앞머리>.agg.jsonl` 한 줄(게임 틱 수 · 합 · 최대 · 33 넘은 수 · 모든 일 33 넘은 수).
//     ② 마감 귀 — 조각 줄(`state.tickJobs`)이 서고 지는 때(첫 조각 · 줄이 빈 조각) `<앞머리>.close.jsonl` { s, e, w, wall, kind(tail|mini|t690), d, n, jms, ticks }.
//     ③ 날 귀 — econ 날이 바뀐 첫 게임 틱 끝에 `<앞머리>.day.jsonl` { d, w, s, vil(마을 수), empty(사람 0 마을), pop, war(선포 · 진행 · 전투 셈) }
//        · `invalidateTradeDistances` 부름(울타리 · 벽 · 다리 칸 무효화)마다 `<앞머리>.inv.jsonl` { w, s, d, cx, cy, ms }.
//     ④ 줄 선 요청 — `villageBookWait/villageWait` 를 감싸 기다린 시간(`t1503-probe` ② 그대로) `<앞머리>.queue.jsonl`.
//   "무엇을 불렀나"는 이 귀가 아니라 V8 샘플러(`node --cpu-prof` · 판이 끝날 때 파일 하나)가 맡는다 — 귀 안에서 프로파일을 풀지 않는다(그 일이 또 긴 틱이 된다).
//   모든 쓰기는 try/catch · 감싼 함수는 원 함수를 같은 인자로 부르고 그 값을 그대로 돌려준다(관찰기 무변 — 표 §7 의 귀 없는 판과 견준다).
// =============================================================================
const EAR = process.env.T1590_EAR || '';
if (!EAR || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const fs = require('fs');
const path = require('path');
const Module = require('module');
const LONG = +(process.env.T1590_LONG || 33);
// ★가상 시계 판(`t745-vclock.js`)은 process.hrtime · performance.now 를 V 에 묶어 한 콜백 안 길이가 늘 0 이다(T1543 가 본 것). 실제 시계는 `process.uptime()` — 덮이지 않는다.
const UPMS = () => process.uptime() * 1000;
const hrUs = () => Math.round(process.uptime() * 1e6);
const PERF = { now: UPMS };
const PH0 = require('perf_hooks').performance, RDATE = Date.prototype.constructor;   // 처음 Date(덮이기 전 것)
const GCOFF = () => RDATE.now() - PH0.timeOrigin - UPMS();   // gc 시각(timeOrigin 축)을 uptime 축으로(±1ms)
const HT = UPMS;
// ── 하루 모음(게임 틱 한 일마다 더한다 · 날이 바뀌면 한 줄) ─────────────────────────────
let DA = null;
function dayAgg(ms, t) {
  const d = dayNow();
  if (!DA || DA.d !== d) { flushDA(); DA = { k: 'dayagg', pid: process.pid, d, n: 0, sum: 0, max: 0, o33: 0, o100: 0, bsum: 0, bmax: 0 }; }
  DA.n++; DA.sum += ms; if (ms > DA.max) DA.max = ms; if (ms > 33) DA.o33++; if (ms > 100) DA.o100++; DA.bsum += t.bms; if (t.bms > DA.bmax) DA.bmax = t.bms;
}
function flushDA() { if (DA) { DA.sum = Math.round(DA.sum * 100) / 100; DA.bsum = Math.round(DA.bsum * 100) / 100; DA.max = Math.round(DA.max * 100) / 100; DA.bmax = Math.round(DA.bmax * 100) / 100; put('dayagg', DA); DA = null; } }
// ── gc 귀(비동기로 늦게 온다 — 시각(PERF.now 축)으로 나중에 큰 일과 겹쳐 본다) ──
try {
  const { PerformanceObserver } = require('perf_hooks');
  new PerformanceObserver((list) => { for (const e of list.getEntries()) { if (e.duration >= 3) put('gc', { pid: process.pid, st: Math.round((e.startTime - GCOFF()) * 100) / 100, dur: Math.round(e.duration * 100) / 100, kind: (e.detail && e.detail.kind) != null ? e.detail.kind : e.kind }); } }).observe({ entryTypes: ['gc'] });
} catch (e) { /* */ }
const put = (f, o) => { try { fs.appendFileSync(EAR + '.' + f + '.jsonl', JSON.stringify(o) + '\n'); } catch (e) { /* 귀는 판을 건드리지 않는다 */ } };
const r2 = (x) => Math.round(x * 100) / 100;
const PROBE_FILE = __filename;
let VST = null;   // villages.js state 읽개(사본 글자 끝에 붙인 함수)
const dayNow = () => { try { const s = VST && VST(); return s && s.world ? s.world.day | 0 : null; } catch (e) { return null; } };
put('meta', { k: 'start', pid: process.pid, s: hrUs(), w: Date.now(), long: LONG, argv: process.execArgv.join(' ') });

// ── 지금 도는 일(매크로 태스크 하나) ────────────────────────────────────────────
let cur = null;
const agg = { t0: Date.now(), gn: 0, gsum: 0, gmax: 0, g33: 0, an: 0, a33: 0 };
let lastEnd = 0;   // 귀가 감싼 마지막 일이 끝난 때(µs)
let TICK_OWNER = null;   // 게임 틱 setInterval 자리(zone.js 의 `}, TICK_MS)` 를 건 줄) — 처음 본 33.3ms 간격 setInterval
function runTask(owner, fn, self, args) {
  if (cur) return fn.apply(self, args);   // 안에서 또 부른 것(동기 emit 등)은 바깥 일 몫
  const t = { o: owner, s: hrUs(), w: Date.now(), sec: null, jobs: null, jn: 0, jms: 0, ps: PERF.now(), bms: 0, bb: null, pf: 0, pfn: 0, gt: 0, gm: 0, gmms: 0, miss: null };
  if (lastEnd && t.s - lastEnd > LONG * 1000) put('long', { k: 'G', s: lastEnd, ms: r2((t.s - lastEnd) / 1000), next: owner });   // 귀가 감싼 일 사이 틈(쉼이면 샘플러가 (idle) — 뒷일에서 가른다)
  cur = t;
  try { return fn.apply(self, args); }
  finally {
    cur = null;
    lastEnd = hrUs();
    const ms = (lastEnd - t.s) / 1000;
    agg.an++; if (ms > LONG) agg.a33++;
    if (owner === TICK_OWNER) { dayAgg(ms, t); agg.gn++; agg.gsum += ms; if (ms > agg.gmax) agg.gmax = ms; if (ms > LONG) agg.g33++; afterTick(t); }
    if (ms > LONG) {
      const o = { k: 'L', pid: process.pid, s: t.s, ps: r2(t.ps), pe: r2(PERF.now()), w: t.w, ms: r2(ms), o: owner, d: dayNow(), tick: owner === TICK_OWNER ? 1 : 0, bms: r2(t.bms), pf: r2(t.pf), pfn: t.pfn, gt: t.gt, gm: t.gm, gmms: r2(t.gmms) };
      if (t.bb) { o.bb = {}; for (const [k2, v2] of [...t.bb.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12)) o.bb[k2] = r2(v2); }
      if (t.fx) o.fx = fxOut(t.fx, 14);
      if (t.miss) o.miss = t.miss;
      if (t.sec) { o.sec = {}; for (const k of Object.keys(t.sec)) o.sec[k] = r2(t.sec[k]); }
      if (t.jobs) { o.jobs = [...t.jobs.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([n, v]) => [n, r2(v)]); o.jn = t.jn; o.jms = r2(t.jms); }
      put('long', o);
    }
    if (Date.now() - agg.t0 >= 60000) { put('agg', { w: agg.t0, w1: Date.now(), gn: agg.gn, gsum: r2(agg.gsum), gmax: r2(agg.gmax), g33: agg.g33, an: agg.an, a33: agg.a33 }); agg.t0 = Date.now(); agg.gn = agg.gsum = agg.gmax = agg.g33 = agg.an = agg.a33 = 0; }
  }
}
// 타이머를 건 자리 — 스택에서 첫 server/ · sim/ 프레임(이 귀 · node 안 · node_modules 는 건너뜀)
function siteOf(skipFn) {
  const lim = Error.stackTraceLimit, prep = Error.prepareStackTrace;
  try {
    Error.stackTraceLimit = 8;
    Error.prepareStackTrace = (e, cs) => cs;
    const o = {}; Error.captureStackTrace(o, skipFn);
    const cs = o.stack || [];
    for (const c of cs) {
      const f = c.getFileName && c.getFileName();
      if (!f || f === PROBE_FILE || f.indexOf('node_modules') >= 0 || !/[\\/](server|sim)[\\/]/.test(f)) continue;
      return path.basename(f) + ':' + c.getLineNumber();
    }
    for (const c of cs) { const f = c.getFileName && c.getFileName(); if (f && f !== PROBE_FILE) return 'ext:' + path.basename(String(f)).slice(0, 40); }
    return 'other';
  } catch (e) { return 'other'; }
  finally { Error.stackTraceLimit = lim; Error.prepareStackTrace = prep; }
}
function wrapTimer(name) {
  const orig = global[name];
  if (typeof orig !== 'function') return;
  const w = function (fn, ms) {
    if (typeof fn !== 'function') return orig.apply(this, arguments);
    const owner = siteOf(w);
    if (name === 'setInterval' && !TICK_OWNER && /^zone\.js:/.test(owner) && Math.abs(+ms - 1000 / 30) < 0.5) TICK_OWNER = owner;
    const a = Array.prototype.slice.call(arguments);
    a[0] = function () { return runTask(owner, fn, this, arguments); };
    return orig.apply(this, a);
  };
  for (const k of Reflect.ownKeys(orig)) { if (k === 'length' || k === 'name' || k === 'prototype') continue; try { Object.defineProperty(w, k, Object.getOwnPropertyDescriptor(orig, k)); } catch (e) { /* */ } }
  global[name] = w;
}
wrapTimer('setTimeout'); wrapTimer('setInterval'); wrapTimer('setImmediate');

// ── ws · http ─────────────────────────────────────────────────────────────────
let wsWrapped = false, httpWrapped = false, bookWrapped = false;
const qcur = { type: null };
function wrapHttp() {
  if (httpWrapped) return; httpWrapped = true;
  try {
    const http = require('http');
    const oe = http.Server.prototype.emit;
    http.Server.prototype.emit = function (ev, req) {
      if (ev === 'request' || ev === 'upgrade') {
        let p = 'http:?'; try { p = (ev === 'upgrade' ? 'upgrade:' : 'http:') + String(req && req.url || '').split('?')[0].slice(0, 40); } catch (e) { /* */ }
        return runTask(p, oe, this, arguments);
      }
      return oe.apply(this, arguments);
    };
  } catch (e) { /* */ }
}
wrapHttp();

// ── 사본 글자 귀(villages.js) — 조각 한 번 · state 읽개 ──────────────────────────
const isVill = (f) => /[\\/]server[\\/]villages\.js$/.test(f);
const _load = Module._extensions['.js'];
const A = '      const rv = j.f();\n';
const BN = ['routePts', 'ensureRouteField', '_fieldStep', 'pairSync', '_t1551PairSync', 'daily', 'save', 'broadcastCampsIfChanged', 'syncBodies', '_dayRun', '_bootTailStep', '_bootSliceStep', 'onGameTick', 'dayTick'];
Module._extensions['.js'] = function (m, filename) {
  if (/[\\/]server[\\/]bandits\.js$/.test(filename)) {
    let src = fs.readFileSync(filename, 'utf8'), ok = 0, tail = '\n';
    for (const nm of BN) {
      const re = new RegExp('^function ' + nm + '\\(', 'm');
      if (re.test(src)) { src = src.replace(re, 'function __o_' + nm + '('); tail += `function ${nm}() { return global.__t1578h('${nm}', __o_${nm}, this, arguments); }\n`; ok++; }
    }
    tail += `;(function () { const E = module.exports; for (const k of Object.keys(E)) { const f = E[k]; if (typeof f === 'function' && !f.__t1578w) { const w = function () { return global.__t1578x('X.' + k, f, this, arguments); }; w.__t1578w = 1; try { E[k] = w; } catch (e) {} } } })();\n`;
    if (ok !== BN.length) { try { console.error(`[t1590b-probe] bandits.js 감싸개 ${ok}/${BN.length} — 제품 글자가 바뀌었다`); } catch (e) { /* */ } }
    return m._compile(src + tail, filename);
  }
  if (isVill(filename)) {
    let src = fs.readFileSync(filename, 'utf8');
    let patched = 0;
    if (src.split(A).length === 2) { src = src.replace(A, '      const rv = global.__t1578Job ? global.__t1578Job(j, C, state) : j.f();\n'); patched++; }
    if (global.__t1693xf) { const x = global.__t1693xf(src); if (x) src = x; }   // ★[T1721] t1693 귀(`T1693_COMPOSE=1` · `T1611_REQ=scripts/t1693-ear.js`)가 실렸으면 그 글자 고치기를 먼저(값 무변)
    src = T1590_patchV(src);
    src += '\n;module.exports.__t1578v = function () { return state; };\n';
    if (patched !== 1) { try { console.error(`[t1590b-probe] 조각 귀 자리 ${patched}/1 — 제품 글자가 바뀌었다`); } catch (e) { /* */ } }
    return m._compile(src, filename);
  }
  return _load(m, filename);
};
let closeC = null, closeT = null;
global.__t1578Job = function (j, C, state) {
  if (C !== closeC) {
    if (closeT) endClose(closeT, state);
    closeC = C; closeT = { s: hrUs(), w: Date.now(), d: state && state.world ? state.world.day | 0 : null, n: 0, jms: 0, ticks: new Set(), kind: C && C.t690 ? 't690' : (C && C.t731mini ? 'mini' : 'tail') };
  }
  const a = hrUs(); JFX = new Map(); JTOP = [];
  const pj = PROF_ON && PROFN.has(String(j.s || j.n)) && (dayNow() | 0) <= PROFMAX; if (pj) profStart();
  try { return j.f(); }
  finally {
    const ms = (hrUs() - a) / 1000;
    let nm = j.n;
    try { nm = (j.sf && j.sf()) || j.s || j.n; } catch (e) { /* */ }
    nm = String(nm == null ? '?' : nm);
    if (cur) { if (!cur.jobs) cur.jobs = new Map(); cur.jobs.set(nm, (cur.jobs.get(nm) || 0) + ms); cur.jn++; cur.jms += ms; closeT.ticks.add(cur.s); }
    if (pj) { try { profStop(nm, ms); } catch (e) { /* */ } }
    try { flushJob(nm, ms); } catch (e) { /* */ }
    closeT.n++; closeT.jms += ms;
    closeT.kind = C && C.t690 ? 't690' : (C && C.t731mini ? 'mini' : 'tail');
    if (state && (!state.tickJobs || !state.tickJobs.length)) { endClose(closeT, state); closeT = null; closeC = null; }
  }
};
function endClose(T) {
  const e = hrUs();
  put('close', { s: T.s, e, w: T.w, wall: r2((e - T.s) / 1000), kind: T.kind, d: T.d, n: T.n, jms: r2(T.jms), ticks: T.ticks.size });
}


// ── 도적 감싸개 몸통 ─────────────────────────────────────────────────────────────
//   프레임 쌓기: 이름 · 시작 · 안에서 부른 host.getRoute 수(nGet) · 캐시 없던 수(nMiss = 그 자리서 A* 판 것) · 그 ms.
const FR = [];            // 프레임 더미
let BDEPTH = 0;           // 도적 코드 안 깊이(바깥 몫만 bms 에 더한다)
const KEYEV = new Set(['routePts', 'pairSync', '_t1551PairSync', 'ensureRouteField']);
const CNT = { routePts: 0, rebuild: 0, pairSync: 0, ensure: 0 };
let lastRet = null, lastNames = null, HOST = null;
function namesNow() { try { return HOST && HOST.villages ? HOST.villages.map((v) => v.name) : null; } catch (e) { return null; } }
function addBB(nm, ms) { if (!cur) return; if (!cur.bb) cur.bb = new Map(); cur.bb.set(nm, (cur.bb.get(nm) || 0) + ms); }
function nearest() { for (let i = FR.length - 1; i >= 0; i--) if (FR[i].name === 'routePts' || FR[i].name === 'pairSync' || FR[i].name === '_t1551PairSync') return FR[i]; return null; }
global.__t1578h = function (name, fn, self, args) {
  const f = { name, t0: HT(), nGet: 0, nMiss: 0, missMs: 0, parent: FR.length ? FR[FR.length - 1].name : null };
  FR.push(f); BDEPTH++;
  let ret, thrown = false;
  try { ret = fn.apply(self, args); return ret; }
  catch (e) { thrown = true; throw e; }
  finally {
    FR.pop(); BDEPTH--;
    const ms = HT() - f.t0;
    if (BDEPTH === 0 && cur) cur.bms += ms;
    if (cur && (name === 'routePts' || name === 'ensureRouteField' || name === '_fieldStep' || name === 'pairSync' || name === '_t1551PairSync' || name === 'daily' || name === 'save' || name === 'syncBodies' || name === 'broadcastCampsIfChanged' || name === '_dayRun' || name === 'onGameTick' || name === 'dayTick' || name === '_bootTailStep' || name === '_bootSliceStep')) addBB(name, ms);
    if (name === '_fieldStep' && cur) cur.fs = (cur.fs || 0) + ms;
    if (name === 'routePts') CNT.routePts++; else if (name === 'pairSync') CNT.pairSync++; else if (name === 'ensureRouteField') CNT.ensure++;
    if (KEYEV.has(name)) {
      let rebuilt = null, add = null, del = null, why = null;
      if (name === 'routePts' && !thrown) {
        rebuilt = ret !== lastRet; lastRet = ret;
        if (rebuilt) {
          CNT.rebuild++;
          const nn = namesNow();
          if (nn && lastNames) { const a = new Set(lastNames), b = new Set(nn); add = nn.filter((x) => !a.has(x)); del = lastNames.filter((x) => !b.has(x)); why = add.length || del.length ? 'sig' : 'ptsNull/same'; }
          else why = lastNames ? 'noNames' : 'first';
          lastNames = nn;
        }
      }
      if (ms >= 0.5 || f.nGet > 0 || rebuilt) {
        put('ev', { k: 'ev', pid: process.pid, t: cur ? cur.s : null, ps: Math.round((PERF.now() - ms) * 100) / 100, d: dayNow(), o: cur ? cur.o : null, fn: name, ms: r2(ms), nGet: f.nGet, nMiss: f.nMiss, missMs: r2(f.missMs), rebuilt, why, add, del, caller: f.parent || (cur ? 'task:' + cur.o : 'none'), nv: lastNames ? lastNames.length : null });
      }
    }
  }
};
global.__t1578x = function (name, fn, self, args) {   // 내보낸 문 — 도적 밖에서 들어온 부름의 몫(깊이 0 일 때만 잰다)
  if (BDEPTH > 0) return fn.apply(self, args);
  BDEPTH++; const t0 = HT();
  try { return fn.apply(self, args); }
  finally { BDEPTH--; const ms = HT() - t0; if (cur) { cur.bms += ms; addBB(name, ms); } }
};
function wrapHost(h) {
  if (!h || h.__t1578 || typeof h.getRoute !== 'function') return h;
  const og = h.getRoute;
  try {
    Object.defineProperty(h, '__t1578', { value: 1, enumerable: false });
    HOST = h;
    h.getRoute = function (a, b) {
      let miss = false;
      try { miss = typeof h.peekRoute === 'function' && h.peekRoute(a, b) === undefined; } catch (e) { miss = false; }
      const fr = nearest(), t0 = HT();
      try { return og.apply(this, arguments); }
      finally {
        const ms = HT() - t0;
        if (fr) { fr.nGet++; if (miss) { fr.nMiss++; fr.missMs += ms; } }
        if (cur) { cur.gt++; if (miss) { cur.gm++; cur.gmms += ms; if (ms > 5 && (!cur.miss || cur.miss.length < 8)) { (cur.miss || (cur.miss = [])).push([r2(ms), fr ? fr.name : (FR.length ? FR[FR.length - 1].name : siteOf(h.getRoute))]); } } }
      }
    };
  } catch (e) { /* */ }
  return h;
}
let PDEPTH = 0;
function wrapPath(P) {
  if (!P || P.__t1578p) return;
  try { Object.defineProperty(P, '__t1578p', { value: true, enumerable: false }); } catch (e) { return; }
  for (const fn of ['pathStep', 'localPath', 'routePath']) {
    const o = P[fn]; if (typeof o !== 'function') continue;
    P[fn] = function () {
      if (!cur || PDEPTH > 0) return o.apply(this, arguments);
      const t0 = HT(); PDEPTH++;
      try { return o.apply(this, arguments); } finally { PDEPTH--; cur.pf += HT() - t0; cur.pfn++; }
    };
  }
}

// ── 날 귀 ─────────────────────────────────────────────────────────────────────
let lastDay = null;
function afterTick(t) {
  const d = dayNow();
  if (d == null || d === lastDay) return;
  lastDay = d;
  try {
    const st = VST(), V = st.villages || [];
    let empty = 0, pop = 0;
    for (const v of V) { const n = v && v.econ && v.econ.npcs ? v.econ.npcs.length : 0; pop += n; if (v && v.econ && n === 0) empty++; }
    let war = null;
    try { if (st.war && st.war.stats) { const ws = st.war.stats(); war = { decl: ws.decl | 0, active: ws.active | 0, battle: ws.battle | 0, siege: ws.siege | 0, assault: ws.assault | 0 }; } } catch (e) { /* */ }
    put('day', { d, w: Date.now(), s: hrUs(), vil: V.length, empty, pop, war });
  } catch (e) { /* */ }
}

// ── 모듈 문 감싸기(틱 안에서 부른 문 ms) · 줄 선 요청 · ws ──────────────────────────
const SECS = {
  villages: ['onGameTick', 'deferLate', 't719ReachPre', 't750CastPre', 't1005Flush', 't1034Flush'],
  bandits: ['onGameTick'], roads: ['onGameTick'], soil: ['onGameTick'], wildlife: ['tick'],
};
const wrapped = new Set();
function wrapSec(m, mod) {
  for (const nm of SECS[mod] || []) {
    const of = m[nm]; if (typeof of !== 'function' || of.__t1578) continue;
    const key = mod + '.' + nm;
    const w = function () {
      if (!cur) return of.apply(this, arguments);
      const a = hrUs();
      try { return of.apply(this, arguments); }
      finally { const d = (hrUs() - a) / 1000; if (!cur.sec) cur.sec = {}; cur.sec[key] = (cur.sec[key] || 0) + d; }
    };
    w.__t1578 = 1; m[nm] = w;
  }
}
const origReq = Module.prototype.require;
Module.prototype.require = function (id) {
  const m = origReq.apply(this, arguments);
  try {
    if (!wsWrapped && id === 'ws' && m && m.Server && m.Server.prototype) {
      wsWrapped = true;
      const oe = m.Server.prototype.emit;
      m.Server.prototype.emit = function (ev, ws) {
        try {
          if (ev === 'connection' && ws && typeof ws.on === 'function' && !ws.__t1578) {
            ws.__t1578 = 1;
            const on0 = ws.on;
            ws.on = function (evn, fn) {
              if (evn === 'message' && typeof fn === 'function' && !fn.__t1578) {
                const w = function (raw) {
                  let ty = null;
                  try { const s2 = raw && raw.toString ? raw.toString('utf8', 0, 80) : ''; const mm = /"type":"([a-zA-Z_]+)"/.exec(s2); ty = mm ? mm[1] : null; } catch (e) { ty = null; }
                  qcur.type = ty;
                  try { return runTask('ws:' + (ty || '?'), fn, this, arguments); } finally { qcur.type = null; }
                };
                w.__t1578 = 1;
                return on0.call(this, evn, w);
              }
              return on0.apply(this, arguments);
            };
          }
        } catch (e) { /* */ }
        return oe.apply(this, arguments);
      };
    }
    if (typeof id === 'string' && /path-core(\.js)?$/.test(id)) wrapPath(m);
    if (typeof id === 'string' && /^\.\.?\//.test(id)) {
      const f = Module._resolveFilename(id, this);
      const mm = /[\\/]server[\\/](villages|bandits|roads|soil|wildlife)\.js$/.exec(f);
      if (mm && !wrapped.has(f)) {
        wrapped.add(f);
        wrapSec(m, mm[1]);
        if (mm[1] === 'villages') {
          if (typeof m.__t1578v === 'function') VST = m.__t1578v;
          if (typeof m.banditHost === 'function' && !m.banditHost.__t1578) { const ob = m.banditHost; const nb = function () { return wrapHost(ob.apply(this, arguments)); }; nb.__t1578 = 1; m.banditHost = nb; }
          const oi = m.invalidateTradeDistances;
          if (typeof oi === 'function') {
            m.invalidateTradeDistances = function (cx, cy) {
              const a = hrUs();
              try { return oi.apply(this, arguments); }
              finally { put('inv', { w: Date.now(), s: a, d: dayNow(), cx: cx == null ? null : cx, cy: cy == null ? null : cy, ms: r2((hrUs() - a) / 1000), o: cur ? cur.o : null }); }
            };
          }
          if (!bookWrapped) {
            bookWrapped = true;
            for (const nm of ['villageBookWait', 'villageWait']) {
              const ow = m[nm]; if (typeof ow !== 'function') continue;
              m[nm] = function (fn) {
                const type = qcur.type, t0 = hrUs();
                const w = function () { put('queue', { type, w: Date.now(), waitMs: r2((hrUs() - t0) / 1000), via: nm }); return fn.apply(this, arguments); };
                return ow.call(this, typeof fn === 'function' ? w : fn);
              };
            }
          }
        }
      }
    }
  } catch (e) { /* 없어도 판은 돈다 */ }
  return m;
};
process.on('exit', () => {
  try { flushDA(); put('cnt', Object.assign({ k: 'cnt', pid: process.pid }, CNT)); } catch (e) { /* */ }
  try { if (closeT) put('close', { s: closeT.s, e: hrUs(), w: closeT.w, wall: r2((hrUs() - closeT.s) / 1000), kind: closeT.kind, d: closeT.d, n: closeT.n, jms: r2(closeT.jms), ticks: closeT.ticks.size, open: 1 }); } catch (e) { /* */ }
  put('agg', { w: agg.t0, w1: Date.now(), gn: agg.gn, gsum: r2(agg.gsum), gmax: r2(agg.gmax), g33: agg.g33, an: agg.an, a33: agg.a33, last: 1 });
  put('meta', { k: 'exit', s: hrUs(), w: Date.now(), tickOwner: TICK_OWNER });
});

// ═══ T1590b — 마감 조각 안 한 단계 아래 감싸개 ═══════════════════════════════════════════════
//   호출마다 { 이름 · 파일:줄 · 통(inclusive) ms · 속(self) ms · 깊이 · 일 양(w) } 를 모은다. 모은 곳 = 틱(cur.fx) · 조각 한 번(JFX · 30 ms 넘으면 `job` 줄).
let JFX = null, JTOP = [];
const FXS = [];
const JOBMIN = +(process.env.T1590_JOBMIN || 30);
function fxAdd(M, name, loc, ms, self, w) {
  let e = M.get(name); if (!e) { e = { loc, n: 0, ms: 0, self: 0, max: 0, w: {} }; M.set(name, e); }
  e.n++; e.ms += ms; e.self += self; if (ms > e.max) e.max = ms; if (self > (e.mxs || 0)) e.mxs = self;
  if (w) for (const k of Object.keys(w)) e.w[k] = (e.w[k] || 0) + (+w[k] || 0);
}
function rec(name, loc, ms, self, depth, w) {
  if (cur) { if (!cur.fx) cur.fx = new Map(); fxAdd(cur.fx, name, loc, ms, self, w); }
  if (JFX) { fxAdd(JFX, name, loc, ms, self, w); if (depth === 0) JFX._top = (JFX._top || 0) + ms; if (ms >= 15 && JTOP.length < 12) JTOP.push([name, r2(ms), w || null]); }
}
function fxOut(M, k) {
  return [...M.entries()].sort((a, b) => b[1].self - a[1].self).slice(0, k).map(([n, e]) => ({ n, loc: e.loc, calls: e.n, ms: r2(e.ms), self: r2(e.self), max: r2(e.max), mxs: r2(e.mxs || 0), w: e.w }));
}
function flushJob(nm, ms) {
  const M = JFX; JFX = null; const tp = JTOP; JTOP = [];
  if (!M || (ms < JOBMIN && !/^caravan_sync/.test(nm))) return;
  put('job', { pid: process.pid, tick: cur ? cur.s : null, ps: cur ? r2(cur.ps) : null, d: dayNow(), nm, ms: r2(ms), top0: r2(M._top || 0), fx: fxOut(M, 30), calls: tp, vil: (() => { try { return VST().villages.length; } catch (e) { return null; } })() });
}
global.__t1590w = function (name, loc, fn, self, args, ex) {
  if (!cur) return fn.apply(self, args);
  const fr = { t0: UPMS(), child: 0, pre: null };
  try { if (ex && ex.pre) fr.pre = ex.pre.apply(null, [args]); } catch (e) { /* */ }
  FXS.push(fr);
  let ret;
  try { ret = fn.apply(self, args); return ret; }
  finally {
    FXS.pop();
    const ms = UPMS() - fr.t0;
    if (FXS.length) FXS[FXS.length - 1].child += ms;
    let w = null; try { if (ex && ex.post) w = ex.post(args, ret, fr.pre); } catch (e) { /* */ }
    rec(name, loc, ms, ms - fr.child, FXS.length, w);
  }
};
global.__t1590gen = function (name, loc, g) {
  const step = (mth, v) => {
    if (!cur) return g[mth](v);
    const fr = { t0: UPMS(), child: 0 };
    FXS.push(fr);
    let r;
    try { r = g[mth](v); return r; }
    finally {
      FXS.pop();
      const ms = UPMS() - fr.t0;
      if (FXS.length) FXS[FXS.length - 1].child += ms;
      const lab = r && typeof r.value === 'string' ? r.value : (r && r.done ? 'done' : '?');
      const w = { steps: 1 }; w['y_' + lab] = 1;
      rec(name + '.next', loc, ms, ms - fr.child, FXS.length, w);
    }
  };
  return { next: (v) => step('next', v), return: (v) => step('return', v), throw: (e) => step('throw', e), [Symbol.iterator]() { return this; } };
};
// villages.js — 조각이 부르는 함수들(이름 → 일 양 읽개). 줄 = 원본 글자 줄.
const VNAMES = {
  _terrGrow: { pre: '(a)=>({s0:a[0]&&a[0]._terrSet?a[0]._terrSet.size:0})', post: '(a,r,p)=>({vil:1,cells:p.s0,added:(a[0]&&a[0]._terrSet?a[0]._terrSet.size:0)-p.s0})' },
  _terrGrowCore: { post: '(a)=>({vil:1})' },
  _terrGrowTarget: { post: '()=>({})' },
  _terrPick: { post: '(a,r)=>({vil:1,cells:a[0]._terrSet.size,picked:r?r.length:0})' },
  _terrAdd: { post: '(a)=>({keys:a[1]?a[1].length:0})' },
  _t1207Pay: { post: '(a)=>({picked:a[1]?a[1].length:0})' },
  _t1207Batch: { post: '(a)=>({picked:a[1]?a[1].length:0})' },
  _t569Near: { post: '()=>({vil:1})' },
  _t1238DayPre: { post: '()=>({vil:1})' }, _t1238DayPost: { post: '()=>({vil:1})' },
  _t1447Gate: { post: '()=>({})' }, _t1441TerrBlock: { post: '()=>({})' }, _t1238GoOk: { post: '()=>({})' }, _t1406PathCell: { post: '()=>({})' },
  _terrCap: { post: '()=>({})' }, _t966TerrHousing: { post: '()=>({})' },
  _caravanSyncOne: { post: '()=>({car:1})' },
  _t851Sync: { post: '()=>({car:1})' },
  _caravanSyncSweep: { post: '(a)=>({bodies:state.caravanBodies?state.caravanBodies.size:0,seen:a[0]&&a[0].seen?a[0].seen.size:0})' },
  _t707Tally: { post: '()=>({})' }, despawnCaravanNpc: { post: '()=>({})' },
  _t681Day: { post: '()=>({warBodies:state.warBodies?state.warBodies.size:0})' },
  refreshAllFishSustain: { post: '()=>({vil:state.villages.length})' },
  _t1063DayBnd: { post: '(a)=>({vil:a[0]?a[0].length:0})' },
  _oreMineDaily: { post: '()=>({vil:1})' },
  _t957DistStage: { post: '()=>({vil:state.villages.length})' },
  tickCaravanBodies: { pre: '(a)=>({at:state._carTickAt||0,jobs:state.tickJobs?1:0})', post: '(a,r,p)=>({bodies:state.caravanBodies?state.caravanBodies.size:0,gapMs:p.at?Math.round(a[0]-p.at):0})' }, tickBodyExits: { post: '()=>({})' }, tickWarBodies: { post: '()=>({})' },   // ★[T1677] 마감 뒤 몸 따라잡기(틱 사이 틈 = 몸이 쉰 시간)
  _t1503ForceClose: { post: '()=>({jobs:0})' }, _t1503Due: { post: '(a,r)=>({due:r?1:0})' },   // ★[T1663] 강제 닫기 · 다음 것이 왔나(켬 판만 불린다)
  _scanExtra: { post: '()=>({})' }, _noteTradeDays: { post: '()=>({vil:state.villages.length})' },
  _t1535Day: { post: '(a)=>({evs:a[0]?a[0].length:0})' }, _t1189PxRecord: { post: '()=>({vil:state.villages.length})' }, _t1306Record: { post: '()=>({vil:state.villages.length})' },
  _lifeHandsIn: { post: '()=>({vil:1})' }, syncVillagePop: { post: '()=>({vil:1})' }, syncVillageJobs: { post: '()=>({vil:1})' }, syncVillageClothes: { post: '()=>({vil:1})' },
  _xzDayOut: { post: '()=>({})' }, _econDayWar: { post: '()=>({})' }, _econDayAfter: { post: '()=>({})' },
  _t1136Clock: { post: '()=>({})' },
  // ── T1611: 캐러밴 동기 속(조각 한 번 안) ──
  _t661Day: { post: '()=>({car:1})' }, spawnCaravanBody: { post: '(a,r)=>({car:1,r:r===true?1:0,wait:r===\'wait\'?1:0})' },
  getRouteResumable: { post: '(a,r)=>({done:r&&r.done?1:0})' }, _walkFor: { post: '(a,r)=>({done:r&&r.done?1:0})' }, _walkResume: { post: '()=>({})' },
  _t1441Route: { post: '()=>({})' }, _caravanNpcs: { post: '()=>({})' }, _t661Anchor: { post: '()=>({})' }, _t775Place: { post: '()=>({})' },
  _t929RetWait: { post: '(a,r)=>({wait:r?1:0})' }, _t661ReturnPts: { post: '()=>({})' }, getRoute: { post: '()=>({})' }, _t661Stamp: { post: '(a)=>({px:Math.max(0,(a[2]||0)-(a[1]||0))})' },
  _t707Open: { post: '()=>({})' }, _t707Linger: { post: '()=>({})' }, _t707Yard: { post: '()=>({})' }, setBodyPts: { post: '()=>({})' }, _t1034Apply: { post: '()=>({})' },
  _xzSpawnBody: { post: '()=>({})' }, startReturnLeg: { post: '()=>({})' }, _t1520Pass: { post: '()=>({})' }, _t1441Waste: { post: '()=>({})' }, _t952XzStay: { post: '()=>({})' },
  caravanBlockedResponse: { post: '()=>({})' }, _t1541LegDig: { post: '()=>({})' }, _t1527Get: { post: '()=>({})' }, _t1527Sync: { post: '()=>({})' },
  computeRoutePts: { post: '()=>({})' }, _routeResume: { post: '()=>({})' }, _routeStore: { post: '()=>({})' }, _t1440Flush: { post: '()=>({})' },
  _t1320ChainOf: { post: '()=>({})' }, _t661Path: { post: '()=>({})' }, _t1289Leg: { post: '()=>({})' }, _clockPush: { post: '()=>({})' }, _walkNodeCell: { post: '()=>({})' },
};
const VGEN = ['_scanEventsSteps'];
const VFAC = ['_t762SyncNewJob'];   // ★T1611 — 조각 공장: 돌려준 조각을 `V.newJob` 으로 감싼다
function T1590_patchV(src) {
  const lines = (i) => src.slice(0, i).split('\n').length;
  const rep = [], tail = [];
  const miss = [];
  const SKIP = new Set(String(process.env.T1611_SKIP || '').split(',').filter(Boolean));   // ★T1611 — 자주 불리는 감싸개를 빼는 판(실제 시계 판 · 귀 부담 줄이기)
  for (const nm of Object.keys(VNAMES)) {
    if (SKIP.has(nm)) continue;
    const re = new RegExp('^function ' + nm + '\\(', 'm'); const all = src.match(new RegExp('^function ' + nm + '\\(', 'gm'));
    if (!all || all.length !== 1) { miss.push(nm + ':' + (all ? all.length : 0)); continue; }
    const m = re.exec(src); const ln = lines(m.index);
    rep.push([nm, ln]);
    const x = VNAMES[nm];
    tail.push(`function ${nm}() { return global.__t1590w('V.${nm}', 'villages.js:${ln}', __o_${nm}, this, arguments, { ${x.pre ? 'pre: ' + x.pre + ', ' : ''}post: ${x.post || '()=>null'} }); }`);
  }
  for (const nm of VGEN) {
    const re = new RegExp('^function\\* ' + nm + '\\(', 'm'); const m = re.exec(src);
    if (!m) { miss.push(nm + ':0'); continue; }
    const ln = lines(m.index); rep.push([nm, ln, 1]);
    tail.push(`function ${nm}() { return global.__t1590gen('V.${nm}', 'villages.js:${ln}', __o_${nm}.apply(this, arguments)); }`);
  }
  for (const nm of VFAC) {
    const re = new RegExp('^function ' + nm + '\\(', 'm'); const m = re.exec(src);
    if (!m) { miss.push(nm + ':0'); continue; }
    const ln = lines(m.index); rep.push([nm, ln]);
    tail.push(`function ${nm}() { const f = __o_${nm}.apply(this, arguments); return function () { return global.__t1590w('V.newJob', 'villages.js:${ln}', f, this, arguments, { post: () => ({}) }); }; }`);
  }
  for (const [nm, ln, gen] of rep) src = src.replace(new RegExp('^function' + (gen ? '\\*' : '') + ' ' + nm + '\\(', 'm'), 'function' + (gen ? '*' : '') + ' __o_' + nm + '(');
  try { console.error(`[t1611-probe] villages.js 감쌈 ${rep.length}${miss.length ? ' 없음 ' + miss.join(',') : ''}`); } catch (e) { /* */ }
  tail.push("(function () { let D = state.deps; Object.defineProperty(state, 'deps', { get() { return D; }, set(v) { D = global.__t1590wrapD(v); }, enumerable: true, configurable: true }); if (D) D = global.__t1590wrapD(D); })();");
  tail.push("(function () { let L = state.ledger; Object.defineProperty(state, 'ledger', { get() { return L; }, set(v) { L = global.__t1590wrapL(v); }, enumerable: true, configurable: true }); if (L) L = global.__t1590wrapL(L); })();");
  return src + '\n' + tail.join('\n') + '\n';
}
global.__t1590wrapL = function (L) {
  if (!L || L.__t1590) return L;
  try { Object.defineProperty(L, '__t1590', { value: 1, enumerable: false }); } catch (e) { return L; }
  for (const k of ['scanDay', 'scanSteps', 'prime', 'syncRequests']) {
    const f = L[k]; if (typeof f !== 'function') continue;
    if (k === 'scanSteps') L[k] = function () { return global.__t1590gen('L.scanSteps', 'events.js:1413', f.apply(this, arguments)); };
    else L[k] = function () { return global.__t1590w('L.' + k, 'events.js:735', f, this, arguments, k === 'scanDay' ? { post: (a, r) => ({ vil: a[0] && a[0].villages ? a[0].villages.length : 0, evs: r ? r.length : 0 }) } : null); };
  }
  return L;
};
global.__t1590wrapD = function (D) {
  if (!D || D.__t1590 || typeof D.dayShelter !== 'function') return D;
  try { Object.defineProperty(D, '__t1590', { value: 1, enumerable: false }); } catch (e) { return D; }
  const f = D.dayShelter; D.dayShelter = function () { return global.__t1590w('Z.dayShelter(_shelterBackfill)', 'zone.js:7401', f, this, arguments, null); };
  return D;
};

// ── 2차 판(T1590_PROF=1) — 조각 한 번을 V8 샘플러(inspector Profiler)로 풀어 속 함수 self · 통 ms 를 `prof` 줄로 적는다(켠 판은 틱 ms 가 늘 수 있다 — 1차 판 표가 정본 ms).
const PROF_ON = process.env.T1590_PROF === '1';
const PROFN = new Set((process.env.T1590_PROFN || 'caravan_sync,events').split(','));
const PROFMAX = +(process.env.T1590_PROFMAX || 40);
let PSES = null;
function profStart() {
  try {
    if (!PSES) { PSES = new (require('inspector').Session)(); PSES.connect(); PSES.post('Profiler.enable'); PSES.post('Profiler.setSamplingInterval', { interval: +(process.env.T1590_PROFUS || 1000) }); }
    PSES.post('Profiler.start');
  } catch (e) { PSES = null; }
}
function profStop(nm, ms) {
  if (!PSES) return;
  let prof = null;
  PSES.post('Profiler.stop', (err, r) => { if (!err && r) prof = r.profile; });
  if (!prof || ms < JOBMIN) return;
  const nodes = new Map(); for (const n of prof.nodes) nodes.set(n.id, n);
  const par = new Map(); for (const n of prof.nodes) for (const c of (n.children || [])) par.set(c, n.id);
  const self = new Map(), incl = new Map();
  const key = (n) => { const f = n.callFrame; return (f.functionName || '(anon)') + ' · ' + String(f.url || '').replace(/^.*[\\/](server|sim|scripts)[\\/]/, '$1/').replace(/^file:.*[\\/]/, '') + ':' + (f.lineNumber + 1); };
  const td = prof.timeDeltas || [];
  for (let i = 0; i < prof.samples.length; i++) {
    const dt = (td[i + 1] != null ? td[i + 1] : td[i] || 0) / 1000;   // 이 표본이 차지한 ms(다음 표본까지)
    let id = prof.samples[i]; const n0 = nodes.get(id); if (!n0) continue;
    const k0 = key(n0); self.set(k0, (self.get(k0) || 0) + dt);
    const seen = new Set();
    while (id != null) { const n = nodes.get(id); const k = key(n); if (!seen.has(k)) { seen.add(k); incl.set(k, (incl.get(k) || 0) + dt); } id = par.get(id); }
  }
  const top = (M, k) => [...M.entries()].sort((a, b) => b[1] - a[1]).slice(0, k).map(([n, v]) => [n, r2(v)]);
  put('prof', { pid: process.pid, tick: cur ? cur.s : null, d: dayNow(), nm, ms: r2(ms), vil: (() => { try { return VST().villages.length; } catch (e) { return null; } })(), self: top(self, 14), incl: top(incl, 30).filter((x) => /server\/|sim\//.test(x[0])).slice(0, 16) });
}
