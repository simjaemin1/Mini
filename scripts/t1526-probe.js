'use strict';
// (@regress 없음 — 러너 밖 · T1526 판 귀 · 제품 파일 무변 · 읽기만)
// =============================================================================
// scripts/t1526-probe.js — 존 프로세스에서 33 ms 넘게 막은 일(매크로 태스크)마다 한 줄 [T1526 · 계측 카드]
//   `t1503-probe.js` 의 조각 귀(villages.js 사본 글자 한 줄 · `j.f()` 감쌈)와 줄 선 요청 귀를 옮기고, 그 위에 "한 번 돈 일" 귀를 더했다(있던 파일 손 0).
//   ★프리로드 차례(T1503 회부 13): 이 귀는 villages.js 를 제가 읽어 `m._compile` 을 부른다 — 반드시 맨 앞(맨 안) `--require` 로 싣는다(`t1526-rig.js` 가 그렇게 띄운다).
//   걸리는 것(env `T1526_EAR=<앞머리>` 일 때만 · zone.js 프로세스만):
//     ① 일 귀 — `setTimeout/setInterval/setImmediate` 콜백 · ws `message` · http `request/upgrade` 를 같은 this · 같은 인자 · 같은 반환으로 감싸
//        hrtime 으로 잰다. 주인 = 타이머를 건 자리(첫 server/ · sim/ 프레임 `파일:줄`) · `ws:<메시지 종류>` · `http:<경로>`.
//        33 ms(`T1526_LONG`) 넘는 것만 `<앞머리>.long.jsonl` 한 줄 { s(시작 µs · hrtime = --cpu-prof 시각 축), w(시작 벽시계 ms), ms, o(주인), d(econ 날),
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
const EAR = process.env.T1526_EAR || '';
if (!EAR || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const fs = require('fs');
const path = require('path');
const Module = require('module');
const LONG = +(process.env.T1526_LONG || 33);
const hrUs = () => Number(process.hrtime.bigint() / 1000n);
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
  const t = { o: owner, s: hrUs(), w: Date.now(), sec: null, jobs: null, jn: 0, jms: 0 };
  if (lastEnd && t.s - lastEnd > LONG * 1000) put('long', { k: 'G', s: lastEnd, ms: r2((t.s - lastEnd) / 1000), next: owner });   // 귀가 감싼 일 사이 틈(쉼이면 샘플러가 (idle) — 뒷일에서 가른다)
  cur = t;
  try { return fn.apply(self, args); }
  finally {
    cur = null;
    lastEnd = hrUs();
    const ms = (lastEnd - t.s) / 1000;
    agg.an++; if (ms > LONG) agg.a33++;
    if (owner === TICK_OWNER) { agg.gn++; agg.gsum += ms; if (ms > agg.gmax) agg.gmax = ms; if (ms > LONG) agg.g33++; afterTick(t); }
    if (ms > LONG) {
      const o = { k: 'L', s: t.s, w: t.w, ms: r2(ms), o: owner, d: dayNow() };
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
Module._extensions['.js'] = function (m, filename) {
  if (isVill(filename)) {
    let src = fs.readFileSync(filename, 'utf8');
    let patched = 0;
    if (src.split(A).length === 2) { src = src.replace(A, '      const rv = global.__t1526Job ? global.__t1526Job(j, C, state) : j.f();\n'); patched++; }
    src += '\n;module.exports.__t1526v = function () { return state; };\n';
    if (patched !== 1) { try { console.error(`[t1526-probe] 조각 귀 자리 ${patched}/1 — 제품 글자가 바뀌었다`); } catch (e) { /* */ } }
    return m._compile(src, filename);
  }
  return _load(m, filename);
};
let closeC = null, closeT = null;
global.__t1526Job = function (j, C, state) {
  if (C !== closeC) {
    if (closeT) endClose(closeT, state);
    closeC = C; closeT = { s: hrUs(), w: Date.now(), d: state && state.world ? state.world.day | 0 : null, n: 0, jms: 0, ticks: new Set(), kind: C && C.t690 ? 't690' : (C && C.t731mini ? 'mini' : 'tail') };
  }
  const a = hrUs();
  try { return j.f(); }
  finally {
    const ms = (hrUs() - a) / 1000;
    let nm = j.n;
    try { nm = (j.sf && j.sf()) || j.s || j.n; } catch (e) { /* */ }
    nm = String(nm == null ? '?' : nm);
    if (cur) { if (!cur.jobs) cur.jobs = new Map(); cur.jobs.set(nm, (cur.jobs.get(nm) || 0) + ms); cur.jn++; cur.jms += ms; closeT.ticks.add(cur.s); }
    closeT.n++; closeT.jms += ms;
    closeT.kind = C && C.t690 ? 't690' : (C && C.t731mini ? 'mini' : 'tail');
    if (state && (!state.tickJobs || !state.tickJobs.length)) { endClose(closeT, state); closeT = null; closeC = null; }
  }
};
function endClose(T) {
  const e = hrUs();
  put('close', { s: T.s, e, w: T.w, wall: r2((e - T.s) / 1000), kind: T.kind, d: T.d, n: T.n, jms: r2(T.jms), ticks: T.ticks.size });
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
    const of = m[nm]; if (typeof of !== 'function' || of.__t1526) continue;
    const key = mod + '.' + nm;
    const w = function () {
      if (!cur) return of.apply(this, arguments);
      const a = hrUs();
      try { return of.apply(this, arguments); }
      finally { const d = (hrUs() - a) / 1000; if (!cur.sec) cur.sec = {}; cur.sec[key] = (cur.sec[key] || 0) + d; }
    };
    w.__t1526 = 1; m[nm] = w;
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
          if (ev === 'connection' && ws && typeof ws.on === 'function' && !ws.__t1526) {
            ws.__t1526 = 1;
            const on0 = ws.on;
            ws.on = function (evn, fn) {
              if (evn === 'message' && typeof fn === 'function' && !fn.__t1526) {
                const w = function (raw) {
                  let ty = null;
                  try { const s2 = raw && raw.toString ? raw.toString('utf8', 0, 80) : ''; const mm = /"type":"([a-zA-Z_]+)"/.exec(s2); ty = mm ? mm[1] : null; } catch (e) { ty = null; }
                  qcur.type = ty;
                  try { return runTask('ws:' + (ty || '?'), fn, this, arguments); } finally { qcur.type = null; }
                };
                w.__t1526 = 1;
                return on0.call(this, evn, w);
              }
              return on0.apply(this, arguments);
            };
          }
        } catch (e) { /* */ }
        return oe.apply(this, arguments);
      };
    }
    if (typeof id === 'string' && /^\.\.?\//.test(id)) {
      const f = Module._resolveFilename(id, this);
      const mm = /[\\/]server[\\/](villages|bandits|roads|soil|wildlife)\.js$/.exec(f);
      if (mm && !wrapped.has(f)) {
        wrapped.add(f);
        wrapSec(m, mm[1]);
        if (mm[1] === 'villages') {
          if (typeof m.__t1526v === 'function') VST = m.__t1526v;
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
  try { if (closeT) put('close', { s: closeT.s, e: hrUs(), w: closeT.w, wall: r2((hrUs() - closeT.s) / 1000), kind: closeT.kind, d: closeT.d, n: closeT.n, jms: r2(closeT.jms), ticks: closeT.ticks.size, open: 1 }); } catch (e) { /* */ }
  put('agg', { w: agg.t0, w1: Date.now(), gn: agg.gn, gsum: r2(agg.gsum), gmax: r2(agg.gmax), g33: agg.g33, an: agg.an, a33: agg.a33, last: 1 });
  put('meta', { k: 'exit', s: hrUs(), w: Date.now(), tickOwner: TICK_OWNER });
});
