// T1937 랩 계측 훅(제품 0 · 메모리 안 글자 덧붙임 · 판 값 무변): node -r <이 파일> scripts/t17-metrics.js 800 <시드>
//   LAB37_OUT=<json> · T1931_FLOOR=<지력>(있으면 첫 틱 앞 '농촌' 마을 바닥)
//   economy-sim.js 농부 addProduce('food') 에서 배수 항(솜씨 · 도구 · 논 · 개간 · 과잉 줄임 · 건강 · 행복 · 생산 · 노동 · 상한)을 마을-날로 모은다.
'use strict';
const OUT = process.env.LAB37_OUT;
if (OUT && /t17-metrics\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), Module = require('module');
  const ESF = path.join(process.cwd(), 'sim', 'economy-sim.js'), V2F = path.join(process.cwd(), 'sim', 'economy-sim-v2.js');
  const ANCH = 'amt *= _hpm * _hwm * _prodMul * sm * (v._laborMul || 1) * _capM;';
  let hit = 0;
  const _c = Module.prototype._compile;
  Module.prototype._compile = function (src, filename) {
    if (filename === ESF && src.indexOf(ANCH) >= 0) { hit++; src = src.replace(ANCH, ANCH + " if (globalThis.__t37 && npc.currentJob === 'farmer' && r === 'food') globalThis.__t37(v, day, [baseAmt, skillMul, toolBoost, _paddyMul, (v._clearedFrac != null ? v._clearedFrac : 1), sm, _hpm, _hwm, _prodMul, (v._laborMul || 1), _capM, amt]);"); }
    return _c.call(this, src, filename); };
  const FLOOR = +process.env.T1931_FLOOR || 0;
  const K = ['농촌9', '농촌10', '농촌14', '농촌15', '농촌18', '농촌20', '농촌7', '농촌11', '농촌8'];
  const acc = new Map(); // key name -> per day record
  const R = []; const FD = []; let did = false; const changed = [];
  globalThis.__t37 = (v, day, a) => { if (!K.includes(v.name)) return; let o = acc.get(v.name); if (!o) acc.set(v.name, o = { n: 0, s: new Array(12).fill(0), l: new Array(11).fill(0) });
    o.n++; for (let k = 0; k < 12; k++) o.s[k] += a[k]; for (let k = 1; k < 11; k++) o.l[k] += Math.log(Math.max(1e-9, a[k])); };
  const wrap = (m) => { if (m.__l37 || typeof m.tickWorldV2 !== 'function') return; m.__l37 = 1; const t0 = m.tickWorldV2;
    m.tickWorldV2 = function (w) {
      if (!did) { did = true; for (const v of w.villages || []) { const f = v.land && v.land.fertility; if (FLOOR && /^농촌/.test(v.name) && f < FLOOR) { v.land.fertility = FLOOR; changed.push([v.name, f, FLOOR]); } } }
      const pre = new Map(); for (const v of w.villages || []) { if (!K.includes(v.name)) continue; let nF = 0, tr = 0, wd = 0; for (const p of v.npcs) if (p.currentJob === 'farmer') { nF++; if (p._tradingUntil && p._tradingUntil > w.day + 1) tr++; if (p._warDraft) wd++; } pre.set(v.name, [nF, tr, wd]); }
      acc.clear();
      const x = t0.apply(this, arguments);
      try { const row = [w.day]; for (const nm of K) { const v = w.villages.find((u) => u.name === nm); const o = acc.get(nm); const p = pre.get(nm) || [0, 0, 0]; const P = v.dailyProductionBuf || {};
          row.push([v.npcs.length, p[0], p[1], p[2], o ? o.n : 0, o ? o.s.map((x) => +x.toFixed(4)) : null, o ? o.l.map((x) => +x.toFixed(4)) : null, +(P.food || 0).toFixed(3), +(((P.wheat || 0) + (P.rice || 0) + (P.barley || 0))).toFixed(3), v.land.fertility]); }
        R.push(row); const fd = []; for (const v of w.villages) fd.push(v._fdDeadTot || 0); FD.push([w.day, fd]); if (!globalThis.__nm) globalThis.__nm = w.villages.map((v) => v.name); } catch (e) { if (!globalThis.__e37) { globalThis.__e37 = 1; try { fs.writeFileSync(OUT + '.err', String(e.stack)); } catch (e2) {} } }
      return x; }; };
  const _p = Module._extensions['.js'];
  Module._extensions['.js'] = function (m, filename) { const r = _p.apply(this, arguments); if (filename === V2F) wrap(m.exports); return r; };
  process.on('exit', () => { try { fs.writeFileSync(OUT, JSON.stringify({ hit, FLOOR, changed, K, R, FD, names: globalThis.__nm || null })); } catch (e) { } });
}
