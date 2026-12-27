// [T2424] 존에 덧붙이는 읽기 전용 훅 — 마을마다 한복판 → 가장 가까운 빈터 터 자리: 곧은 걸음 · 걷는 길(서버 길 찾기 `_t2262Open` · `_t2262Run` 그대로 · 땅 + 벽). 제품 글자 0줄.
//   LOTMAP_OUT=<파일> (T2422 lotmap.sh 에 HOOK=../T2424_2026-12-28/survey-hook.js 로 건다) · CAP=걸음 상한(650)
'use strict';
const Module = require('module'), c0 = Module.prototype._compile, ZF = require('path').join(__dirname, '..', '..', 'server', 'zone.js');
Module.prototype._compile = function (src, f) {
  if (f === ZF) src += `
;(() => { const fs = require('fs'), C = (t) => t * 32 + 16, CAP = +process.env.CAP || 650; const T = setInterval(() => {
  const V = SimVillages.clientVillages() || []; let n = 0; for (const v of V) if (Onboarding.vacantZoneOf(v.id)) n++; if (n < 40) return; clearInterval(T);
  const out = [];
  for (const v of V) { const z = Onboarding.vacantZoneOf(v.id); if (!z) { out.push({ id: v.id, name: v.name, nolot: 1 }); continue; }
    const cx = Math.floor(z.x / 32), cy = Math.floor(z.y / 32), R = Math.ceil(z.rPx / 32) + 1, sites = [], why = new Map();
    const free = (x, y) => { const k = x + ',' + y; if (!why.has(k)) why.set(k, Math.hypot(C(x) - z.x, C(y) - z.y) <= z.rPx && !_t1392Cells('t2424probe', x, y).find((c) => !c.dx && !c.dy).why); return why.get(k); };
    for (let y = cy - R; y <= cy + R; y++) for (let x = cx - R; x <= cx + R; x++) { let ok = true; for (let dy = -1; dy <= 1 && ok; dy++) for (let dx = -1; dx <= 1 && ok; dx++) ok = free(x + dx, y + dy); if (ok) sites.push([x, y]); }
    let s = null; for (let r = 0; r < 30 && !s; r++) for (let dx = -r; dx <= r && !s; dx++) for (let dy = -r; dy <= r && !s; dy++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && !isTerrainBlockedLocal(C(v.cx + dx), C(v.cy + dy))) s = [v.cx + dx, v.cy + dy];
    const G = new Set(sites.map(([x, y]) => x * 131072 + y)), t0 = process.hrtime();
    const S = _t2262Open(C(s[0]), C(s[1]), true, CAP, (x, y) => G.has(x * 131072 + y) ? [x, y] : null); _t2262Run(S, Infinity);
    const h = process.hrtime(t0); let straight = Infinity; for (const [x, y] of sites) straight = Math.min(straight, Math.hypot(x - s[0], y - s[1]));
    out.push({ id: v.id, name: v.name, s, lot: [cx, cy], sites: sites.length, straight: +straight.toFixed(1), walk: S.res ? +S.res.d.toFixed(1) : null, clear: S.res ? _t2262Clear(C(s[0]), C(s[1]), C(S.res.w[0]), C(S.res.w[1])) : null, ms: Math.round(h[0] * 1e3 + h[1] / 1e6), pops: S.pops }); }
  fs.writeFileSync(process.env.LOTMAP_OUT, JSON.stringify(out)); console.log('@@survey ' + out.length); process.exit(0); }, 3000); })();
`;
  return c0.call(this, src, f);
};
