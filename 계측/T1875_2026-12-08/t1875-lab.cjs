// T1875 랩 관찰기(세계 무변 · 가짜 일만 env 로): node -r <이 파일> scripts/t17-metrics.js <날> <시드>
//   T1875_OUT=<json> · T1875_FAKE=char|rice (날 800 → 801 틱 앞에 한 번: char = 제련 통나무 누계가 가장 큰 마을의 숯 다 · rice = 쌀 가장 많은 마을 쌀 40)
'use strict';
const OUT = process.env.T1875_OUT;
if (OUT && /t17-metrics\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), Module = require('module');
  const V2F = path.join(process.cwd(), 'sim', 'economy-sim-v2.js');
  const res = { fake: null, rows: [], fs: 0, from: null, fd0: null, bz0: null };
  const SM = (v) => { let n = 0; for (const p of v.npcs || []) if (p.currentJob === 'smith' || p.currentJob === 'weaponsmith' || p.currentJob === 'armorsmith') n++; return n; };
  const snap = (w) => { let N = 0, fd = 0, bz = 0, wood = 0, sm = 0, live = 0, smW = 0, smC = 0; for (const v of w.villages || []) { N += (v.npcs || []).length; if ((v.npcs || []).length) live++; fd += v._fdDeadTot || 0; bz += v._bronzeWeaponMade || 0; wood += (v.storage && v.storage.wood) || 0; sm += SM(v); smW += v._smeltFuelWood || 0; smC += v._smeltFuelCh || 0; } return { d: w.day, N, live, fd, bz, wood, sm, smW, smC }; };
  const wrap = (m) => { if (m.__t1875 || typeof m.tickWorldV2 !== 'function') return; m.__t1875 = 1; const t0 = m.tickWorldV2;
    m.tickWorldV2 = function (w) {
      try { if (w.day === 800 && !res.fake) { const s0 = snap(w); res.from = s0; const K = process.env.T1875_FAKE;
          if (K) { const vs = w.villages.filter((v) => (v.npcs || []).length);
            const v = K === 'char' ? vs.filter((v) => SM(v) > 0 || (v._smeltFuelWood || 0) > 0).sort((a, b) => ((b._smeltFuelWood || 0) + (b._smeltFuelCh || 0)) - ((a._smeltFuelWood || 0) + (a._smeltFuelCh || 0)))[0]
              : K === 'char2' ? vs.filter((v) => SM(v) > 0 && (v.storage.charcoal || 0) > 0).sort((a, b) => (b.storage.charcoal || 0) - (a.storage.charcoal || 0))[0]   // 시드 7: 제련 누계 1위(광산5)의 숯이 0 → 야금공 있는 마을 가운데 숯이 가장 많은 곳
              : vs.slice().sort((a, b) => ((b.storage.rice || 0) - (a.storage.rice || 0)))[0];
            const key = (K === 'char' || K === 'char2') ? 'charcoal' : 'rice', before = v ? (v.storage[key] || 0) : 0, take = (K === 'char' || K === 'char2') ? before : Math.min(40, before);
            if (v) v.storage[key] = before - take; res.fake = { K, v: v && v.name, key, before, take, sm: v && SM(v) }; } else res.fake = { K: null }; } } catch (e) { res.err = String(e.stack).slice(0, 300); }
      const x = t0.apply(this, arguments);
      try { if (res.from) { for (const v of w.villages || []) if ((v.npcs || []).length && v._fuelCov != null && v._fuelCov < 0.999) res.fs++;
          if ((w.day - 800) % 365 === 0) { const s = snap(w); s.fs = res.fs; res.rows.push(s); fs.writeFileSync(OUT, JSON.stringify(res)); } } } catch (e) { res.err = String(e.stack).slice(0, 300); }
      return x; }; };
  const _p = Module._extensions['.js'];
  Module._extensions['.js'] = function (m, filename) { const r = _p.apply(this, arguments); if (filename === V2F) wrap(m.exports); return r; };
  process.on('exit', () => { try { fs.writeFileSync(OUT, JSON.stringify(res)); } catch (e) { } });
}
