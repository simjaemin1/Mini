'use strict';
// @harness-only  T2342 관찰기 = T2334 것 + 곁일 먹을 것(현장에 선 몫 `econ._t1422Side.forager` 사람-날 · 하루 끝 누계 `t2154Stat`)(읽기만 · 값 무변): 마을-날마다 사람 · 죽음 누계(굶음 · 전부) · 떠남 · 땔감 몫 · 건강 · 식량 환산 · 곡물 · 숲 품목 곳간 ·
//   채집 몸 문(t495PickAt · t347PickAt) 부른 수 · 빈손 수 · 품목마다 곳간에 든 채집 몫. 켜기 = NODE_OPTIONS --require(맨 뒤) · OBS34=<jsonl> · 존 아이에서만.
const fs = require('fs'), Module = require('module');
const OUT = process.env.OBS34;
if (!OUT || !/server[\\/]zone\.js$/.test(String(process.argv[1] || '')) || !require('worker_threads').isMainThread) return;
const S = { day: -1, rows: [], pick: { n: 0, nul: 0, took: {} }, gin: new Map() };
const r2 = (x) => (typeof x === 'number' && isFinite(x)) ? Math.round(x * 100) / 100 : null;
let CR = null, VX = null;
const crops = () => { if (CR) return CR; try { CR = [...require('/home/user/Mini/server/crops.js').T1201_BRONZE_SET]; } catch (e) { CR = []; } return CR; };
function flush() {
  if (S.day > 0 && S.rows.length) fs.appendFileSync(OUT, JSON.stringify({ d: S.day, pick: S.pick, side: VX && VX.t2154Stat ? VX.t2154Stat() : null, r: S.rows }) + '\n');
  S.rows = []; S.pick = { n: 0, nul: 0, took: {} };
}
const done = new Set();
function patch(file, X) {
  if (!X || done.has(file)) return;
  if (/sim[\\/]economy-sim\.js$/.test(file) && X.tickVillage && X.forageToGranary) {
    done.add(file);
    const g0 = X.forageToGranary;
    X.forageToGranary = function (v, it, u) { const g = g0.apply(this, arguments); if (g > 0) { let m = S.gin.get(v); if (!m) S.gin.set(v, m = {}); m[it] = (m[it] || 0) + g; } return g; };
    const t0 = X.tickVillage;
    X.tickVillage = function (v, day) {
      if (day !== S.day) { flush(); S.day = day; }
      const sd = v._t1422Side ? +v._t1422Side.forager || 0 : 0;   // 틱이 먹기 전
      const r = t0.apply(this, arguments);
      try {
        const s = v.storage || {}, gi = S.gin.get(v) || {}; S.gin.delete(v);
        const o = {}; for (const k in gi) o[k] = r2(gi[k]);
        let gr = 0; for (const c of crops()) gr += s[c] || 0;
        const jf = (v.npcs || []).reduce((a, n) => a + (n.currentJob === 'forager' ? 1 : 0), 0);
        S.rows.push([v.name, (v.npcs || []).length, v._fdDeadTot | 0, v._deadTot | 0, v._emigTot | 0, v._coldDeadTot | 0, r2(v._fuelCov), r2((v.lastStats || {}).health), r2(X.totalFoodEquivalent ? X.totalFoodEquivalent(v) : null),
          r2(gr + (s.food || 0)), r2((s.fruit || 0) + (s.berry || 0)), r2(s.twig), r2(s.wood), r2(s.herb), jf, o, Math.round(sd * 1e4) / 1e4]);
      } catch (e) { S.rows.push(['err', String(e.message)]); }
      return r;
    };
  } else if (/server[\\/]villages\.js$/.test(file) && typeof X.init === 'function') {
    done.add(file); VX = X;
    const i0 = X.init;
    X.init = function (deps) {
      for (const k of ['t495PickAt', 't347PickAt']) if (deps && typeof deps[k] === 'function') { const f = deps[k]; deps[k] = function () { const r = f.apply(this, arguments); S.pick.n++; if (!r) S.pick.nul++; const t = r && (r.took || r); if (t) for (const q in t) if (typeof t[q] === 'number' && !/^(n|emptied|whole)$/.test(q)) S.pick.took[q] = r2((S.pick.took[q] || 0) + t[q]); return r; }; }
      return i0.apply(this, arguments);
    };
  }
}
const L = Module._load;
Module._load = function (req, parent) {
  const X = L.apply(this, arguments);
  if (done.size < 2 && /(economy-sim|villages)(\.js)?$/.test(String(req))) { try { patch(Module._resolveFilename(req, parent), X); } catch (e) {} }
  return X;
};
process.on('exit', flush);
