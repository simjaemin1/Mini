// T2357 — 서버 정본 판(server-baseline-check · 가상 시계) 광산 마을 관찰기. 값 무변(읽기 · 세기만 — 정본 지문과 날마다 같은지로 확인).
//   맨 앞에 싣는다: NODE_OPTIONS="--require <이 파일>" · 결과 `T2357_OUT`.jsonl — econ 날마다 마을 한 줄씩.
//   ① 날 끝 장부 문(`events.createLedger().scanDay`)에서 사람 · 직업 · 곳간 · 값을 읽는다.
//   ② `sim/economy-sim.js` 를 실을 때 글자 세 곳을 감싼다(돌려주는 값 그대로): 피커의 `return '<직업>'` 에 줄 번호 · 전환 문 · 원석 입고.
'use strict';
if (!require('worker_threads').isMainThread) return;
if (!process.env.T2357_OUT || !process.env.T577_OUT) return;
const fs = require('fs'), path = require('path'), Module = require('module');
const ROOT = path.join(__dirname, '..', '..'), OUT = process.env.T2357_OUT + '.jsonl';
const S = globalThis.__t57 = { pk: new Map(), sw: new Map(), ore: new Map(), hits: {} };
const of = (m, v) => { let o = m.get(v); if (!o) m.set(v, o = {}); return o; };
globalThis.__t57p = (v, line, job) => { const o = of(S.pk, v), k = line + ':' + job; o[k] = (o[k] || 0) + 1; return job; };
globalThis.__t57c = (v, c) => { const o = of(S.pk, v), k = 'val:' + c[0][0]; o[k] = (o[k] || 0) + 1; const m = c.find((x) => x[0] === 'miner'); o._last = [c[0][0], +c[0][1].toFixed(2), m ? +m[1].toFixed(2) : null]; return c[0][0]; };
globalThis.__t57s = (v, a, b) => { if (v && a !== b) { const o = of(S.sw, v), k = a + '>' + b; o[k] = (o[k] || 0) + 1; } };
const comp = Module.prototype._compile;
Module.prototype._compile = function (src, file) {
  if (file === path.join(ROOT, 'sim', 'economy-sim.js')) {
    const L = src.split('\n'); const a = L.findIndex((x) => x.startsWith('function pickDeficitJob_rational('));
    const b = L.findIndex((x, i) => i > a && x === '}');
    for (let i = a; i < b; i++) {
      const cut = L[i].indexOf('//'), code = cut >= 0 ? L[i].slice(0, cut) : L[i], tail = cut >= 0 ? L[i].slice(cut) : '';
      L[i] = code.replace(/return '(\w+)';/g, (_, j) => { S.hits.ret = (S.hits.ret || 0) + 1; return `return __t57p(v, ${i + 1}, '${j}');`; })
        .replace(/return foodOpts\[0\]\[0\];/, () => { S.hits.food = 1; return `return __t57p(v, ${i + 1}, foodOpts[0][0]);`; })
        .replace(/return _cands\[0\]\[0\];/, () => { S.hits.val = 1; return 'return __t57c(v, _cands);'; }) + tail;
    }
    src = L.join('\n').replace('  npc.currentJob = newJob;', () => { S.hits.sw = 1; return '  __t57s(v, npc.currentJob, newJob); npc.currentJob = newJob;'; })
      .replace(/^function mineToGranary\(/m, () => { S.hits.ore = 1; return 'function mineToGranary(v, u, m) { const g = __t57m(v, u, m); if (g > 0) { const o = __t57.oreOf(v), k = m || "ore"; o[k] = (o[k] || 0) + g; } return g; }\nfunction __t57m('; });
    S.oreOf = (v) => of(S.ore, v);
    fs.appendFileSync(OUT, JSON.stringify({ hook: S.hits, knobs: ['T2093_SUBSIST_NO_FOOD', 'T2112_SUBSIST_NO_DUP', 'T2094_MASON_REAL_OUT', 'T2114_DOOR_CAN_MAKE'].map((k) => k + '=' + process.env[k]) }) + '\n');
  }
  return comp.call(this, src, file);
};
const r3 = (x) => Math.round((+x || 0) * 1000) / 1000;
const Ev = require(path.join(ROOT, 'server', 'events')), mk = Ev.createLedger;
let last = -1, V1 = null;
const mined = new Map(), PX = ['weapon', 'tool', 'copper', 'tin', 'ore', 'iron', 'food', 'wood', 'stone', 'clothes', 'armor', 'bronze_tool'];
Ev.createLedger = function () {
  const Lg = mk.apply(this, arguments), sd = Lg.scanDay;
  Lg.scanDay = function (world, day) {
    try {
      const d = day | 0;
      if (d !== last) {
        last = d;
        V1 = V1 || (require.cache[path.join(ROOT, 'sim', 'economy-sim.js')] || {}).exports;
        const buf = [], first = !S.keys;
        if (first) { S.keys = 1; const v = world.villages[0]; buf.push(JSON.stringify({ d, keys: Object.keys(v), st: Object.keys(v.storage) })); }
        for (const v of world.villages) {
          const jobs = {}; for (const n of v.npcs || []) if (n && n.currentJob) jobs[n.currentJob] = (jobs[n.currentJob] || 0) + 1;
          const cum = mined.get(v) || {}; mined.set(v, cum); const today = S.ore.get(v) || {}; for (const k in today) cum[k] = (cum[k] || 0) + today[k];
          const row = { d, v: v.name, N: (v.npcs || []).length, jobs, dead: v._fdDeadTot || 0, fe: r3(V1.totalFoodEquivalent(v)), pk: S.pk.get(v), sw: S.sw.get(v) };
          if (/^광산/.test(v.name) || d % 10 === 0) {
            const st = {}; for (const k in v.storage) if (v.storage[k] > 0.0005) st[k] = r3(v.storage[k]);
            const pc = v._priceCache || {}, px = {}; for (const k in pc) if (PX.includes(k) || /ore|raw/.test(k)) px[k] = r3(pc[k]);
            Object.assign(row, { st, px, cum: Object.assign({}, cum), today, bq: v._bronzeWeaponMade, gl: r3(v._metalGlut), oOut: r3(v._oreOutLast), t2094: v._t2094, bz: v._t1344Q });
          }
          if (first) row.land = v.land;
          buf.push(JSON.stringify(row));
        }
        S.pk = new Map(); S.sw = new Map(); S.ore = new Map();
        fs.appendFileSync(OUT, buf.join('\n') + '\n');
      }
    } catch (e) { fs.appendFileSync(OUT, JSON.stringify({ err: String(e && e.stack) }) + '\n'); }
    return sd.apply(this, arguments);
  };
  return Lg;
};
