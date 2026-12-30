// [T2471] 읽기 전용 훅 — 광맥 물음이 "없음"이거나 말대로 걷다 선 자리에서 부탁 마을까지 정말 걸어갈 수 있나(상한 없이 번진 땅 + 벽). 제품 글자 0줄.
//   AT="마을:칸x:칸y;…" CAP=3000 HOOK=../T2471_2026-12-30/pocket-hook.js bash ../T2461_2026-12-30/map.sh <세계 db> <낼 json>
'use strict';
const Module = require('module'), c0 = Module.prototype._compile, ZF = require('path').join(__dirname, '..', '..', 'server', 'zone.js');
Module.prototype._compile = function (src, f) {
  if (f === ZF) src += `
;(() => { const T = setInterval(() => { const V = SimVillages.clientVillages() || []; let n = 0; for (const v of V) if (Onboarding.vacantZoneOf(v.id)) n++; if (n < 40) return; clearInterval(T);
  const out = []; for (const a of process.env.AT.split(';')) { const [nm, tx, ty] = a.split(':'), v = V.find((q) => q.name === nm), x = +tx, y = +ty, S = _t2262Open(x * 32 + 16, y * 32 + 16, true, +process.env.CAP || 2000, (p, q) => (Math.hypot(p - v.cx, q - v.cy) <= 7 ? [p, q] : null)); _t2262Run(S);
    const o = { v: nm, id: v.id, at: [x, y], home: [v.cx, v.cy], line: Math.round(Math.hypot(v.cx - x, v.cy - y)), walk: S.res ? Math.round(S.res.d) : null, cells: S.pops, blocked: isTerrainBlockedLocal(x * 32 + 16, y * 32 + 16), box: S.res ? S.res.path.filter((c, i) => i % 40 === 0) : null };
    const got = [], p = { playerId: 'pk' + out.length, isNpc: false, x: x * 32 + 16, y: y * 32 + 16, ws: { readyState: 1, send: (s) => got.push(typeof s === 'string' ? JSON.parse(s) : s) }, inventory: {}, tools: [] };
    for (const [k, it, vid] of [['home', String(v.id)], ['vein', 'ore_copper', v.id]]) { got.length = 0; _t2262Ask(p, { kind: k, item: it, vid, n: 1 }); let g = 0; while (!got.length && _t2262Q.length && g++ < 5000) _t2262Tick(1e9); o[k] = got.pop(); }
    out.push(o); console.log('@@p ' + JSON.stringify(o)); }
  require('fs').writeFileSync(process.env.LOTMAP_OUT, JSON.stringify(out)); process.exit(0); }, 1000); })();
`;
  return c0.call(this, src, f);
};
