// T1920 랩 관찰기(세계 무변): node -r <이 파일> scripts/t17-metrics.js 800 <시드> · LABOBS_OUT=<json>
//   날마다 세계 합: 사람 · 직업별 수 · 곳간(통나무 · 숯 · 청동 · 도구 · 무기 · 돌 · 주석 · 구리) · 식량 환산 · 제련 땔감 누계 · 부은 청동 누계 · 굶어 죽음 누계 · 출생 · 죽음
'use strict';
const OUT = process.env.LABOBS_OUT;
if (OUT && /t17-metrics\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), Module = require('module');
  const V2F = path.join(process.cwd(), 'sim', 'economy-sim-v2.js'); let EC = null;
  const rows = [];
  const R = ['wood', 'charcoal', 'bronze', 'tool', 'weapon', 'stone', 'tin', 'copper', 'ore_tin', 'ore_copper', 'armor', 'clothes'];
  const snap = (w) => { const o = { d: w.day, N: 0, J: {}, S: {}, fe: 0, smW: 0, smC: 0, bz: 0, fd: 0, born: 0, dead: 0 };
    for (const v of w.villages || []) { const n = (v.npcs || []).length; o.N += n; for (const p of v.npcs || []) { const j = p.currentJob || '?'; o.J[j] = (o.J[j] || 0) + 1; }
      for (const r of R) o.S[r] = +((o.S[r] || 0) + (v.storage[r] || 0)).toFixed(2);
      try { if (!EC) EC = require(path.join(process.cwd(), 'sim', 'economy-sim.js')); o.fe += EC.totalFoodEquivalent(v); } catch (e) {}
      o.smW += v._smeltFuelWood || 0; o.smC += v._smeltFuelCh || 0; o.bz += v._bronzeWeaponMade || 0; o.fd += v._fdDeadTot || 0;
      const s = v.stats || {}; o.born += s.births || s.born || 0; o.dead += s.deaths || s.died || 0; }
    o.fe = +o.fe.toFixed(1); o.smW = +o.smW.toFixed(2); o.smC = +o.smC.toFixed(2); o.bz = +o.bz.toFixed(2); return o; };
  const wrap = (m) => { if (m.__lo || typeof m.tickWorldV2 !== 'function') return; m.__lo = 1; const t0 = m.tickWorldV2;
    m.tickWorldV2 = function (w) { const x = t0.apply(this, arguments); try { rows.push(snap(w)); } catch (e) {} return x; }; };
  const _p = Module._extensions['.js'];
  Module._extensions['.js'] = function (m, filename) { const r = _p.apply(this, arguments); if (filename === V2F) wrap(m.exports); return r; };
  process.on('exit', () => { try { fs.writeFileSync(OUT, JSON.stringify(rows)); } catch (e) { } });
}
