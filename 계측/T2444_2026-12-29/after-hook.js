// [T2444] 읽기 전용 훅 — 제품의 빈터 옮기기(`_t2444Check`)를 온 마을에 그대로 돌린 뒤: 옮긴 자리 · 걸음 · 고친 셈으로 남은 자리 수 · 조각 ms. move-hook.js 와 같은 틀(table.sh 의 HOOK2=after-hook.js)
'use strict';
const Module = require('module'), c0 = Module.prototype._compile, ZF = require('path').join(__dirname, '..', '..', 'server', 'zone.js');
Module.prototype._compile = function (src, f) {
  if (f === ZF) src += `
;(() => { const fs = require('fs'), F0 = Math.floor, T = setInterval(() => {
  const V = SimVillages.clientVillages() || []; let n = 0; for (const v of V) if (Onboarding.vacantZoneOf(v.id)) n++; if (n < 40) return; clearInterval(T);
  setTimeout(() => { const out = [], wake0 = [buildings.size, typeof activeChunks !== 'undefined' ? activeChunks.size : -1];
  for (const v of V) { const a = Onboarding.arrivalOf(v.id); if (!a) { out.push({ id: v.id, name: v.name, nolot: 1 }); continue; }
    const ms = [], g = _t2444Check(v.id); let r; do { const h = process.hrtime(); r = g.next(); const e = process.hrtime(h); ms.push(e[0] * 1e3 + e[1] / 1e6); } while (!r.done);
    const z = Onboarding.vacantZoneOf(v.id), s = _t2424Sites(z), held = _t2444Held(); let q; do q = s.next(); while (!q.done);
    out.push({ id: v.id, name: v.name, from: [a.cx, a.cy], to: [z.cx, z.cy], moved: !!z.moved, n: q.value.filter(([x, y]) => !_t2444Nine(held, x, y)).length, slices: ms.length, top: ms.map((m, i) => [i, +m.toFixed(1)]).sort((p, q) => q[1] - p[1]).slice(0, 6), max: +Math.max(...ms).toFixed(2), sum: +ms.reduce((x, y) => x + y, 0).toFixed(1) }); }
  fs.writeFileSync(process.env.LOTMAP_OUT, JSON.stringify(out)); const M = out.filter((x) => x.moved); console.log('@@move 건물 · 깬 청크 앞 ' + wake0 + ' 뒤 ' + [buildings.size, typeof activeChunks !== 'undefined' ? activeChunks.size : -1] + ' · 옮김 ' + M.length + ' · 자리 0 남음 ' + out.filter((x) => !x.nolot && !x.n).length + ' · 조각 최대 ms ' + Math.max(...out.map((x) => x.max || 0)) + ' · 한 마을 합 ms 최대 ' + Math.max(...out.map((x) => x.sum || 0)) + ' · ' + M.map((x) => x.name + ' ' + x.to + ' 자리 ' + x.n).join(' / ')); process.exit(0); }, 3000); }, 1000); })();
`;
  return c0.call(this, src, f);
};
