// T1909 랩 부팅 판 가짜 일(세계 무변 · env 로만): node -r <이 파일> scripts/t17-metrics.js 800 <시드>
//   T1909_FAKE=rice|wood · 날 6 틱 앞에 한 번: rice = 쌀 가장 많은 마을 쌀 40(없으면 있는 만큼) · wood = 야금공 있는 마을 가운데 통나무 가장 많은 곳 통나무 다 · stone = 사람 가장 많은 마을 돌 10(서버 ㉰ 꼴)
'use strict';
const K = process.env.T1909_FAKE;
if (K && /t17-metrics\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), Module = require('module');
  const V2F = path.join(process.cwd(), 'sim', 'economy-sim-v2.js');
  const SM = (v) => { let n = 0; for (const p of v.npcs || []) if (p.currentJob === 'smith' || p.currentJob === 'weaponsmith' || p.currentJob === 'armorsmith') n++; return n; };
  let done = false;
  const wrap = (m) => { if (m.__t1909 || typeof m.tickWorldV2 !== 'function') return; m.__t1909 = 1; const t0 = m.tickWorldV2;
    m.tickWorldV2 = function (w) {
      if (!done && w.day === 6) { done = true; const vs = (w.villages || []).filter((v) => (v.npcs || []).length && v.storage);
        const key = K === 'wood' ? 'wood' : K === 'stone' ? 'stone' : 'rice';
        const pool = K === 'wood' ? vs.filter((v) => SM(v) > 0) : vs;
        if (K === 'stone') pool.sort((a, b) => b.npcs.length - a.npcs.length);
        const v = K === 'stone' ? pool[0] : pool.slice().sort((a, b) => (b.storage[key] || 0) - (a.storage[key] || 0))[0];
        const before = v ? (v.storage[key] || 0) : 0, take = K === 'wood' ? before : K === 'stone' ? Math.min(10, before) : Math.min(40, before);
        if (v) v.storage[key] = before - take;
        require("fs").appendFileSync(process.env.T1909_LOG || "/home/user/t1909/fake.log", `[T1909 가짜 일 ${process.env.T1909_TAG || ""}] 날 6 ${v && v.name} ${key} ${before.toFixed(1)} 가운데 ${take.toFixed(1)}\n`); }
      return t0.apply(this, arguments); }; };
  const _p = Module._extensions['.js'];
  Module._extensions['.js'] = function (m, filename) { const r = _p.apply(this, arguments); if (filename === V2F) wrap(m.exports); return r; };
}
