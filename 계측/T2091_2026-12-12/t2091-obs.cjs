'use strict';
// (@regress 없음 — T2091 · T2085 관찰기 + vd 끝에 [숲 칸 _t325Cells, 곳간 식량(totalFoodEquivalent), 누계 늙어 죽음 _natDeadTot, 땔감 몫 값 t1518WarmFood] · 옛 머리 T2085 · T2082 관찰기 + 날마다 마을 줄 `vd`: [날, 사람, 나무꾼, 농부, 나무 곳간, 집 자리(housing), 누계 죽음, 누계 떠남, 누계 굶어 죽음, fuelCov] · 옛 머리: T2082 ① · 계측 프리로드 · 제품 글자 0 · 읽기만) 존 아이에서 마을마다 그날 땔감 충당 몫(`econ._fuelCov`)을 적고,
//   불 꺼진(< 0.01) 마을-날에는 그 마을 몸의 그림 옷(`_simCloth`)과 밤 표본의 마을 가림(`shelterAt(몸 자리)`)을 센다.
//   켜기: NODE_OPTIONS 에 --require 이 파일 · T2082_OUT=<json 머리>(존 pid 를 붙여 씀) · T2082_MS=<표본 간격 ms · 기본 20>
const path = require('path'), fs = require('fs');
const A1 = process.argv[1] || '';
if (!/server[\/\\]zone\.js$/.test(A1) || !process.env.T2082_OUT) return;
const ROOT = path.resolve(path.dirname(A1), '..');
const OUT = process.env.T2082_OUT + '.' + process.pid + '.json';
let V = null;
const R = { days: {}, low: [], dark: {}, samples: 0, names: null, vd: [] };   // days[d] = [마을 수, fuelCov<1 수] · low = [d, 이름, fc, 사람] (fc < 1) · dark[이름|d] = {fc, pop, cl:{}, sh:{c,e,l,n}}
const seen = new Set();
function cls(s) { return s >= 0.999 ? 'c' : s >= 0.5 ? 'e' : s > 0 ? 'l' : 'o'; }
function tick() {
  try {
    if (!V) V = require(path.join(ROOT, 'server', 'villages'));
    const st = V.__t1461 && V.__t1461.st(); if (!st || !st.world || !st.villages) return;
    R.samples++;
    const d = st.world.day | 0, now = Date.now();
    const et = V.econDayT ? V.econDayT(now) : null, fr = et != null ? et - Math.floor(et) : null;
    const P = st.deps && st.deps.players;
    for (const vil of st.villages) {
      if (!vil || !vil.econ) continue;
      const nm = vil.name || vil.econ.name, k = nm + '|' + d, fc = vil.econ._fuelCov;
      if (!seen.has(k)) { seen.add(k); const a = R.days[d] || (R.days[d] = [0, 0]); a[0]++;
        { const E = vil.econ, np = E.npcs || []; let lj = 0, fa = 0; for (const n of np) { const j = n && n.currentJob; if (j === 'lumberjack') lj++; else if (j === 'farmer') fa++; }
          if (!R.names) R.names = []; let vi = R.names.indexOf(nm); if (vi < 0) { vi = R.names.length; R.names.push(nm); }
          R.vd.push([d, vi, np.length, lj, fa, +((E.storage && E.storage.wood) || 0).toFixed(1), +(E.housing || 0).toFixed(1), E._deadTot || 0, E._emigTot || 0, E._fdDeadTot || 0, typeof fc === 'number' ? +fc.toFixed(4) : null, E._t325Cells == null ? null : E._t325Cells, (() => { try { return +st.econ.totalFoodEquivalent(E).toFixed(1); } catch (x) { return null; } })(), E._natDeadTot || 0, (() => { try { return +st.econ.t1518WarmFood(E).toFixed(4); } catch (x) { return null; } })()]); }
        if (typeof fc === 'number' && fc < 1) { a[1]++; R.low.push([d, nm, +fc.toFixed(4), (vil.npcPids || []).length]); }
        if (typeof fc === 'number' && fc < 0.01) {
          const cl = {}; for (const pid of (vil.npcPids || [])) { const p = P && P.get(pid); const m = p ? (p._simCloth == null ? 'none' : p._simCloth) : 'gone'; cl[m] = (cl[m] || 0) + 1; }
          R.dark[k] = { d, nm, fc: +fc.toFixed(4), pop: (vil.npcPids || []).length, cl, sh: { c: 0, e: 0, l: 0, o: 0 }, shN: 0 };
        }
      }
      const r = R.dark[k];
      if (r && fr != null && fr >= 0.8 && fr < 0.97 && P && V.shelterAt) {   // 밤 깊은 때 표본(기온 시계 몫) — 몸 자리의 마을 가림
        r.shN++; for (const pid of (vil.npcPids || [])) { const p = P.get(pid); if (!p || !(p.hp > 0)) continue; r.sh[cls(V.shelterAt(p.x, p.y))]++; }
      }
    }
  } catch (e) { R.err = String(e && e.stack || e).slice(0, 300); }
}
setInterval(tick, +(process.env.T2082_MS || 20)).unref();
function dump() { try { if (V) { R.t1518 = V.t1518Stat || null; R.t2078 = V.t2078Stat || null; } fs.writeFileSync(OUT, JSON.stringify(R)); } catch (e) {} }
setInterval(dump, 20000).unref();
process.on('exit', dump);
