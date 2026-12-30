// [T2459 ③] 읽기 전용 훅 — 손님이 판 칸의 품위(나올 확률)와, 마을마다 「광석 물음」이 답하는 칸의 품위(= 1 ÷ 하나 드는 분 · 겉자리 60타 = 1분 · 덩이 평균 3.5kg)
//   CELL=1284_1328 HOOK=../T2459_2026-12-30/ore-hook.js bash ../T2422_2026-12-27/lotmap.sh <세계 db> <낼 json>
'use strict';
const Module = require('module'), c0 = Module.prototype._compile, ZF = require('path').join(__dirname, '..', '..', 'server', 'zone.js');
Module.prototype._compile = function (src, f) {
  if (f === ZF) src += `
;(() => { const fs = require('fs'), C = (t) => t * 32 + 16, T = setInterval(() => { const V = SimVillages.clientVillages() || []; let n = 0; for (const v of V) if (Onboarding.vacantZoneOf(v.id)) n++; if (n < 40) return; clearInterval(T);
  const IT = ['obsidian', 'gold', 'silver', 'copper', 'tin'].map((m) => 'ore_' + m), out = { cell: null, V: [] }, at = (x, y) => ({ p: _terrain.oreProbAt(ZONE_ID, C(x), C(y)), mix: _terrain.oreMixAt(ZONE_ID, C(x), C(y)) });
  if (process.env.CELL) { const [x, y] = process.env.CELL.split('_').map(Number); out.cell = Object.assign({ x, y, depth: [1000, 988, 967].map((s) => [Specialty.mineDepthP(s / Specialty.ORE_K), Specialty.mineSwingsNeeded(s / Specialty.ORE_K)]) }, at(x, y));
    out.near = []; for (let a = -12; a <= 12; a++) for (let b = -12; b <= 12; b++) { const q = at(x + a, y + b), s = q.p * ((q.mix || {}).obsidian || 0); if (s > 0) out.near.push([a, b, +s.toFixed(4)]); } out.near.sort((a, b) => b[2] - a[2]); out.nearN = out.near.length; out.near = out.near.slice(0, 5); }
  let i = 0; for (const v of V) { const got = [], p = { playerId: 'o' + (++i), isNpc: false, x: C(v.cx), y: C(v.cy), inventory: {}, tools: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } };
    _t2262Ask(p, { kind: 'ores', item: IT.join(','), vid: v.id, n: IT.map(() => 1).join(',') }); let g = 0; while (!got.length && _t2262Q.length && g++ < 9999) _t2262Tick(1e9); const m = got.pop(); out.V.push({ v: v.name, list: m && m.list }); }
  fs.writeFileSync(process.env.LOTMAP_OUT, JSON.stringify(out)); console.log('@@ore ' + out.V.length); process.exit(0); }, 2000); })();
`;
  return c0.call(this, src, f);
};
