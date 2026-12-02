// (@regress 없음 — 러너 밖 · T1492 진단 · 제품 무변 · 프리로드로만 실린다)
// === scripts/t1492-tick-probe.js — 길목 선포 판정이 틱을 얼마나 막나(진단 · T1492 할 일 1) ==========
//   쓰는 법: T1440 봇 판에 같이 싣는다 —
//     NODE_OPTIONS="--require <t745-vclock> --require scripts/t1440-bot-probe.js --require scripts/t1492-tick-probe.js" T1492_TP_OUT=<파일.json> T1440_BOT_STEP=16 …
//   `T1440_BOT_STEP=16` 이면 봇이 줄에 선 판정을 틱 몫(16 ms)으로 나눠 민다 — 존 `_t1440Tick` 이 사람 판정을 미는 그 몫 · 그 꼴.
//   판정 몫 하나(`RoadRule.judgeStep` 한 번 = 틱 하나가 그 판정에 쓰는 시간)마다: CPU · 그 몫에서 돈 일 갈래(`job.tm` 차) ·
//     안에서 한 번에 돈 덩어리(칸 A* `_fine` · 끊김 보기 `_fixCut` · 몸 칸 잇기 `_t1327Finish` · 고치기 `fixRoute` · 떨어짐 보기 `fixDoomed` · 줄 검사 `clearRoute` ·
//     줄 당기기 `_pull` · `_pullWin` · 한 번 훑기 몫 `t1466MultiStep` · 과녁 바꿈 `_t1466Retarget`)의 합 · 수 · 가장 큰 한 번.
//   무거운 판정(CPU ≥ T1492_TP_MIN · 기본 150 ms)은 몫마다 · 그 밖은 셈만. 길잡이 굽기(`t1466LandStep` — 줄이 빈 틱 몫)도 한 번마다 CPU.
//   훑기(한 번 훑기 `multiBegin`)마다 떠나는 점 · 걸음 · 구조물 표 판(`S.ver`) · 꺼냄 · CPU — 같은 훑기를 판정끼리 나눠 쓸 수 있는 몫(진단 표).
//   T1492_TP_SHADOW=1 — 판정이 끝날 때마다(놓기 전 · 세계 무변) 같은 조각 · 같은 메타로 한 번 더: 그 판정이 몫으로 끊어 돌았으면(T1492 켬 · 봇 몫) 한 번에(끔 글자 · 예산 0) ·
//     아니면 잘게(T1492 켬 · 몫 0.5 ms) — 답 견줌(판정 · 남의 사유지 내줌 · 길이 지나는 칸 · 쌍마다 새 길 길이 · 칸 · 걸음). RoadRule 셈은 되돌린다.
//   제품 글자에는 손대지 않는다 — 실을 때 셈 줄만 덧붙인다(값 무관 · 함수 이름을 감싼다).
if (require.main === module) require('./lib-port').noCentral();
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module');
if (!process.env.T1492_TP_OUT || !/server[\\/]zone\.js$/.test(process.argv[1] || '')) return;
const ROOT = path.dirname(path.dirname(path.resolve(process.argv[1])));
const RF = path.join(ROOT, 'server', 'road-rule.js'), VF = path.join(ROOT, 'server', 'villages.js');
const OUT = process.env.T1492_TP_OUT, MIN = +(process.env.T1492_TP_MIN || 150), SHADOW = process.env.T1492_TP_SHADOW === '1';
const cpuMs = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1000; };
const q = (a, p) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(2); };
const rec = { min: MIN, step: +(process.env.T1440_BOT_STEP || 0), cmp: SHADOW ? { n: 0, same: 0, v: 0, pb: 0, pass: 0, pairs: 0, len: 0, cells: 0, step: 0, slicedA: 0, slicesB: 0, cpuA: 0, cpuB: 0, diff: [] } : null, jobs: [], small: { n: 0, steps: 0, maxDt: 0, over33: 0, over100: 0, dts: [] }, land: { n: 0, sum: 0, max: 0, over33: 0 }, scans: [], patchMiss: [], err: null };
const save = () => { try { fs.writeFileSync(OUT, JSON.stringify(rec)); } catch (e) {} };
const T = global.__t1492 = {
  cur: null, t0: cpuMs,
  add(kind, c0) { const c = this.cur; if (!c) return; const dt = cpuMs() - c0; const a = c.k[kind] || (c.k[kind] = [0, 0, 0]); a[0] += dt; a[1]++; if (dt > a[2]) a[2] = dt; },
};
const wrap = (src, file, name, args) => {
  const head = `function ${name}(${args}) {`, k = src.split(head).length - 1;
  if (k !== 1) { rec.patchMiss.push([file, name, k]); return src; }
  return src.replace(head, `function ${name}(${args}) { const __c = __t1492.t0(); try { return ${name}__t1492(${args}); } finally { __t1492.add('${name}', __c); } }\nfunction ${name}__t1492(${args}) {`);
};
const _p = Module._extensions['.js'];
Module._extensions['.js'] = function (m, filename) {
  if (filename === RF || filename === VF) {
    const _c = m._compile;
    m._compile = function (src, fn) {
      if (filename === RF) {
        for (const [n, a] of [['_fine', 'ax, ay, bx, by, blk, step8, pad'], ['_fixCut', 'ax, ay, bx, by, blk, step8'], ['fixDoomed', 'pts, blk, step4, M'], ['fixRoute', 'pts, blk, step4'],
          ['clearRoute', 'pts, box, M'], ['_pull', 'cells, a, b, blk, step4'], ['_pullWin', 'P, lo, hi, blk, step4']]) src = wrap(src, 'RF', n, a);
      } else {
        for (const [n, a] of [['_t1327Finish', 'J, nodesP'], ['t1466MultiStep', 'S, budgetMs, head'], ['_t1466Retarget', 'S, b, gw']]) src = wrap(src, 'VF', n, a);
      }
      return _c.call(this, src, fn);
    };
  }
  const r = _p(m, filename);
  if (filename === VF) {
    const ex = m.exports, ls = ex.t1466LandStep;
    if (ls) ex.t1466LandStep = function () { const c0 = cpuMs(); try { return ls.apply(this, arguments); } finally { const dt = cpuMs() - c0; const L = rec.land; L.n++; L.sum += dt; if (dt > L.max) L.max = dt; if (dt > 33) L.over33++; } };
  }
  if (filename === RF) {
    const ex = m.exports, js = ex.judgeStep, bj = ex.bindJudge;
    ex.bindJudge = function (ctx) {
      const mb = ctx.multiBegin;
      if (mb) ctx.multiBegin = function (piece, M, src, tgts, arm) {
        const SS = mb.apply(this, arguments);
        const job = T.job; const row = { j: job ? (job._tpI || (job._tpI = ++T.jn)) : 0, src: [Math.floor(src.x / 32), Math.floor(src.y / 32)], vid: src.id != null ? String(src.id) : null, mode: SS.mode, ver: ex._S.ver, tg: tgts.length, pops: 0, cpu: 0 };
        SS._tpRow = row; if (rec.scans.length < 20000) rec.scans.push(row);
        return SS;
      };
      const ms = ctx.multiStep;
      if (ms) ctx.multiStep = function (SS) { const out = ms.apply(this, arguments); if (SS && SS._tpRow) { SS._tpRow.pops = SS.pops; SS._tpRow.cpu = +(SS.cpu || 0).toFixed(1); } return out; };
      return bj.call(this, ctx);
    };
    T.jn = 0;
    ex.judgeStep = function (job, budget) {
      if (job._shadow) return js.apply(this, arguments);
      if (budget > 0) job._tpB = 1;
      const prev = T.cur, prevJ = T.job, c = T.cur = { k: {} }; T.job = job;
      const tm0 = Object.assign({}, job.tm || {}), c0 = cpuMs();
      try { return js.apply(this, arguments); }
      finally {
        const dt = cpuMs() - c0; T.cur = prev; T.job = prevJ;
        const tp = job._tp || (job._tp = { steps: [] });
        const d = {}; for (const [k, v] of Object.entries(job.tm || {})) { const x = v - (tm0[k] || 0); if (x > 0.05) d[k] = +x.toFixed(2); }
        tp.steps.push({ dt: +dt.toFixed(2), b: budget, d, k: Object.fromEntries(Object.entries(c.k).map(([k, a]) => [k, [+a[0].toFixed(2), a[1], +a[2].toFixed(2)]])) });
        if (job.phase === 'done' && !job._tpDone) { job._tpDone = 1; try { done(job); } catch (e) { rec.err = String(e && e.stack).slice(0, 600); } if (SHADOW) { try { shadow(ex, js, job); } catch (e) { rec.err = 'shadow ' + String(e && e.stack).slice(0, 600); } } }
      }
    };
  }
  return r;
};
function stSave(st) { const o = {}; for (const [k, v] of Object.entries(st)) o[k] = Array.isArray(v) ? (k === 'cpu' || k === 'pairs' ? v.length : v.slice()) : (v && typeof v === 'object' ? Object.assign({}, v) : v); return o; }
function stLoad(st, o) { for (const [k, v] of Object.entries(o)) { if (k === 'cpu' || k === 'pairs') st[k].length = v; else st[k] = v; } }
const plen = (p) => { let L = 0; for (let i = 1; i < (p || []).length; i++) L += Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y); return L; };
function cellsOfPts(ex, pts) { const C = new Set(); if (!pts) return C; for (let i = 1; i < pts.length; i++) ex._R.cellsOf(pts[i - 1], pts[i], (x, y) => { C.add(x * 65536 + y); return false; }); return C; }
const setEq = (a, b) => a.size === b.size && [...a].every((x) => b.has(x));
function passCells(ex, job) { const P = new Set(job.piece.cells), out = new Set(); for (const m of job.fail || []) for (const c of cellsOfPts(ex, m.pts)) { const x = Math.floor(c / 65536), y = c % 65536; if (P.has(ex.K(x, y))) out.add(c); } return out; }
function pbOf(job) { const s = new Set(); for (const [, pb] of job.passBy || []) for (const id of pb.keys()) s.add(String(id)); return s; }
//   그림자 — A 가 몫으로 끊어 돌았으면 B 는 한 번에(끔 글자) · 아니면 B 를 잘게(켬 · 0.5 ms)
function shadow(ex, js, A) {
  const st0 = stSave(ex._st), C = rec.cmp;
  const B = ex.judgeBegin(A.piece, A.meta); B.fast = A.fast; B.wv = A.wv; B._shadow = 1;
  const sliced = !!(A.slice && A._tpB); B.slice = !sliced;
  const c0 = cpuMs(); let n = 0;
  if (B.slice) { while (B.phase !== 'done' && n < 1e6) { js.call(ex, B, 0.5); n++; } } else js.call(ex, B, 0);
  const cpuB = cpuMs() - c0;
  stLoad(ex._st, st0); ex.fastFree(B);
  const o = { v: A.verdict === B.verdict, pb: setEq(pbOf(A), pbOf(B)), pass: setEq(passCells(ex, A), passCells(ex, B)) };
  let pairs = 0, len = 0, cells = 0, step = 0; const dl = [];
  if (A.verdict === 'protected' && B.verdict === 'protected') {
    for (const k of new Set([...A.res.keys(), ...B.res.keys()])) {
      pairs++; const pa = A.res.get(k), pb = B.res.get(k), la = pa ? plen(pa) : -1, lb = pb ? plen(pb) : -1;
      if (Math.abs(la - lb) < 1e-6) len++; else if (dl.length < 10) dl.push([k, +la.toFixed(1), +lb.toFixed(1)]);
      if (setEq(cellsOfPts(ex, pa), cellsOfPts(ex, pb))) cells++;
      if ((A.stepOf.get(k) || 0) === (B.stepOf.get(k) || 0)) step++;
    }
  }
  const same = o.v && o.pb && o.pass && len === pairs && cells === pairs && step === pairs;
  C.n++; if (same) C.same++; if (o.v) C.v++; if (o.pb) C.pb++; if (o.pass) C.pass++; C.pairs += pairs; C.len += len; C.cells += cells; C.step += step;
  if (sliced) C.slicedA++; else C.slicesB += n; C.cpuA += A.cpu || 0; C.cpuB += cpuB;
  if (!same && C.diff.length < 100) { const pc = A.piece.cells; C.diff.push({ at: pc.slice(0, 2).map((k) => [k % 65536, Math.floor(k / 65536)]), vA: A.verdict, vB: B.verdict, o, pairs, len, cells, step, dl, sliced }); }
  if (C.n % 50 === 0) save();
}
function done(job) {
  const S = job._tp.steps, dts = S.map((s) => s.dt), cpu = job.cpu || 0;
  if (cpu < MIN) {
    const sm = rec.small; sm.n++; sm.steps += S.length; for (const x of dts) { if (x > sm.maxDt) sm.maxDt = x; if (x > 33) sm.over33++; if (x > 100) sm.over100++; } if (sm.dts.length < 20000) sm.dts.push(Math.max(...dts));
    if (sm.n % 100 === 0) save(); return;
  }
  const kinds = {}; for (const s of S) for (const [k, a] of Object.entries(s.k)) { const o = kinds[k] || (kinds[k] = [0, 0, 0]); o[0] += a[0]; o[1] += a[1]; if (a[2] > o[2]) o[2] = a[2]; }
  const top = S.map((s, i) => Object.assign({ i }, s)).sort((a, b) => b.dt - a.dt).slice(0, 8);
  const pc = (job.piece && job.piece.cells) || [];
  rec.jobs.push({
    at: pc.slice(0, 2).map((k) => [k % 65536, Math.floor(k / 65536)]), cells: pc.length, meta: job.meta ? { cls: job.meta.cls, max: job.meta.max, early: !!job.meta.early, npc: !!job.meta.npc } : null,
    verdict: job.verdict, cpu: +cpu.toFixed(1), pairs: job.touch ? job.touch.length : 0, groups: job.groups ? job.groups.length : 0, fast: job.fast || null, ji: job._tpI || null,
    steps: S.length, dt: { max: Math.max(...dts), p50: q(dts, 0.5), p90: q(dts, 0.9), p99: q(dts, 0.99), over33: dts.filter((x) => x > 33).length, over100: dts.filter((x) => x > 100).length, over200: dts.filter((x) => x > 200).length },
    wallEst: +(S.length * 33.3 / 1000).toFixed(2),
    kinds: Object.fromEntries(Object.entries(kinds).map(([k, a]) => [k, [+a[0].toFixed(1), a[1], +a[2].toFixed(1)]])),
    tm: Object.fromEntries(Object.entries(job.tm || {}).map(([k, v]) => [k, +(+v).toFixed(1)])), n: job.n, fs: job.fs ? { runs: job.fs.runs, pops: job.fs.pops, cpu: +(job.fs.cpu || 0).toFixed(1) } : null,
    top,
  });
  save();
}
process.on('exit', () => { const sm = rec.small; sm.q = { p50: q(sm.dts, 0.5), p99: q(sm.dts, 0.99) }; sm.dts = sm.dts.length; rec.land.sum = +rec.land.sum.toFixed(0); rec.land.max = +rec.land.max.toFixed(1); rec.end = cpuMs(); save(); });
