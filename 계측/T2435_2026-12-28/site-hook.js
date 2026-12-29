// [T2435] 존에 덧붙이는 읽기 전용 훅 — 마을마다 터 자리에서 가까운 나무 다섯 · 바위 셋 · 갈대 물가 둘 + 첫 나무 곁의 것들, 그 사이 걷는 걸음 표(땅 + 벽을 센 길 · 155걸음). 제품 글자 0줄.
//   LOTMAP_OUT=<파일> HOOK=../T2435_2026-12-28/site-hook.js PORT=<포트> bash 계측/T2422_2026-12-27/lotmap.sh <세계 db> <나갈 json>
'use strict';
const Module = require('module'), c0 = Module.prototype._compile, ZF = require('path').join(__dirname, '..', '..', 'server', 'zone.js');
Module.prototype._compile = function (src, f) {
  if (f === ZF) src += `
;(() => { const fs = require('fs'), C = (t) => t * 32 + 16, KEY = (x, y) => x * 131072 + y, T = setInterval(() => {
  const V = SimVillages.clientVillages() || []; let n = 0; for (const v of V) if (Onboarding.vacantZoneOf(v.id)) n++; if (n < 40) return; clearInterval(T);
  setTimeout(() => {
  const MK = { tree: _t2365TreeGoal, rock: _t2262RockGoal, reed: _t2304ReedGoal };
  const find = (s, k, many) => {   // s 에서 가까운 차례로 서로 다른 것 many 개
    const p = { x: C(s[0]), y: C(s[1]), playerId: 't2435probe', inventory: {}, equipped: {} }, g = MK[k](p), get = typeof g === 'function' ? g : (x, y) => g.get(KEY(x, y)) || null, L = [];
    const S = _t2262Open(p.x, p.y, true, T2190_FAR_STEPS, (x, y) => { const w = get(x, y); if (!w || L.length >= many) return null; if (!L.some((q) => k === 'reed' ? Math.hypot(q.w[0] - w[0], q.w[1] - w[1]) < 6 : (q.w[0] === w[0] && q.w[1] === w[1]))) L.push({ k, at: [x, y], w: [w[0], w[1]] }); return null; });
    _t2262Run(S, Infinity); return L; };
  const field = (s) => { const S = _t2262Open(C(s[0]), C(s[1]), true, T2190_FAR_STEPS, () => null); _t2262Run(S, Infinity); return (x, y) => { const a = x - S.ox, b = y - S.oy; const d = a < 0 || b < 0 || a >= S.N || b >= S.N ? Infinity : S.dist[b * S.N + a]; return d < Infinity ? +d.toFixed(1) : null; }; };
  const out = [];
  for (const v of V) { const z = Onboarding.vacantZoneOf(v.id); if (!z) continue; const F = _t2424Field(v.id); while (F.mk) _t2426Step(F, 1e9);
    const zx = Math.floor(z.x / 32), zy = Math.floor(z.y / 32), sites = [...F.site].map((k) => { const x = Math.floor(k / 131072); return [x, k - x * 131072]; }).sort((a, b) => Math.hypot(a[0] - zx, a[1] - zy) - Math.hypot(b[0] - zx, b[1] - zy)); _t2424Fields.clear();
    if (!sites.length) continue; const s = sites[0], N = [{ k: 'site', at: s }];
    const add = (L) => { for (const q of L) if (!N.some((o) => o.k === q.k && o.at[0] === q.at[0] && o.at[1] === q.at[1])) N.push(q); };
    add(find(s, 'tree', 5)); add(find(s, 'rock', 3)); add(find(s, 'reed', 2)); const t1 = N.find((q) => q.k === 'tree'); if (t1) { add(find(t1.at, 'tree', 4)); add(find(t1.at, 'rock', 2)); add(find(t1.at, 'reed', 1)); }
    out.push({ id: v.id, name: v.name, N, D: N.map((q) => { const d = field(q.at); return N.map((o) => d(o.at[0], o.at[1])); }) }); }
  fs.writeFileSync(process.env.LOTMAP_OUT, JSON.stringify(out)); console.log('@@site ' + out.length); process.exit(0); }, 3000); }, 1000); })();
`;
  return c0.call(this, src, f);
};
