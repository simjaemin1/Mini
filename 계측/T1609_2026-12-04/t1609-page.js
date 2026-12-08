'use strict';
// (@regress 없음 — T1609 계측 · 러너 밖) T1582 page.js 를 그대로 쓰고 HOOK 에 첫 welcome 원문 보관만 더한다(풀기는 재고 난 뒤 — 첫 그림을 안 흔든다).
const P = Object.assign({}, require('../T1582_2026-12-03/t1582-page'));
const a = "window.__wel = { chars: d.length, hfHit: /\"hfHit\":1/.test(d), ht: d.indexOf('\"hardcodedTerrain\"') >= 0 };";
if (!P.HOOK.includes(a)) throw new Error('HOOK 꼴이 바뀜');
P.HOOK = P.HOOK.replace(a, '{ ' + a + ' window.__welRaw = d; }');
P.WELSTAT = `const d = window.__welRaw; if (!d) return null; const j = JSON.parse(d); const k = {}; for (const key of Object.keys(j)) { const s = JSON.stringify(j[key]); k[key] = s ? s.length : 0; } const ids = (j.buildings || []).map((b) => b.id);
  return { chars: d.length, hfHit: j.hfHit === 1, terrain: 'hardcodedTerrain' in j, bld: ids.length, mobs: (j.mobs || []).length, keyChars: Object.fromEntries(Object.entries(k).sort((x, y) => y[1] - x[1]).slice(0, 8)), bldIds: ids, me: { x: j.x, y: j.y } };`;
module.exports = P;
