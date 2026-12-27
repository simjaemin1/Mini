// [T2422] 존에 덧붙이는 읽기 전용 훅(`node -r`) — 부팅 뒤 마을마다 빈터 둘레 칸의 막힌 까닭을 서버 판정(`_t1392Cells`)으로 떠서 파일에 적고 존을 끈다. 제품 글자 0줄.
//   LOTMAP_OUT=<파일> · 칸 답은 빈터 가운데에서 잰 [dx, dy, 까닭 | 0] (빈터 반경 + 3칸)
'use strict';
const Module = require('module'), path = require('path');
const c0 = Module.prototype._compile, ZF = path.join(__dirname, '..', '..', 'server', 'zone.js');
Module.prototype._compile = function (src, f) {
  if (f === ZF) src += `
;(() => { const fs = require('fs'); const T = setInterval(() => { let vs = null; try { vs = SimVillages.villages || (SimVillages.list && SimVillages.list()); } catch (e) {}
  const out = []; let n = 0;
  for (let id = 1; id < 200; id++) { let z = null; try { z = Onboarding.vacantZoneOf(id); } catch (e) {} if (!z) continue; n++;
    const S = BUILDING_SIZE, R = Math.ceil(z.rPx / S) + 3, cells = [], cx = Math.floor(z.x / S), cy = Math.floor(z.y / S);
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const q = _t1392Cells('t2422probe', cx + dx, cy + dy).find((c) => !c.dx && !c.dy); cells.push([dx, dy, q.why || 0, isTerrainBlockedLocal((cx + dx) * S + 16, (cy + dy) * S + 16) ? 1 : 0]); }
    out.push({ id, x: z.x, y: z.y, cx, cy, r: z.rPx, cells }); }
  if (n < 40) return; clearInterval(T); fs.writeFileSync(process.env.LOTMAP_OUT, JSON.stringify(out)); console.log('@@lotmap ' + n); process.exit(0); }, 3000); })();
`;
  return c0.call(this, src, f);
};
