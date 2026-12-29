// [T2442] 읽기 전용 훅 — 온 마을 빈터의 터 자리(땅만 본 것 · 서버 `_t2424Sites`)를 칸 목록으로. 마을이 잠든 채라 밭 · 시설은 안 막는다 → `lotfull.js` 가 DB 의 마을 칸을 뺀다
//   HOOK=../T2442_2026-12-29/site-hook.js bash 계측/T2422_2026-12-27/lotmap.sh <세계 db> <낼 json>
'use strict';
const Module = require('module'), c0 = Module.prototype._compile, ZF = require('path').join(__dirname, '..', '..', 'server', 'zone.js');
Module.prototype._compile = function (src, f) {
  if (f === ZF) src += `
;(() => { const T = setInterval(() => { const V = SimVillages.clientVillages() || []; let n = 0; for (const v of V) if (Onboarding.vacantZoneOf(v.id)) n++; if (n < 40) return; clearInterval(T);
  setTimeout(() => { const st = Onboarding.stateOf('t2442probe'), out = []; st.lot_ok = 1;
    for (const v of V) { const z = Onboarding.vacantZoneOf(v.id); if (!z) continue; st.start_vid = v.id; const F = _t2424Field(v.id); while (F.mk) _t2426Step(F, 1e9);
      out.push({ id: v.id, name: v.name, lot: [Math.floor(z.x / 32), Math.floor(z.y / 32)], sites: [...F.site].map((k) => { const x = Math.floor(k / 131072); return [x, k - x * 131072]; }) }); _t2424Fields.clear(); }
    require('fs').writeFileSync(process.env.LOTMAP_OUT, JSON.stringify(out)); process.exit(0); }, 3000); }, 1000); })();
`;
  return c0.call(this, src, f);
};
