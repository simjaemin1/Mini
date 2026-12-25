'use strict';
// T2382 계측(제품 무변) — 부탁 종류 × 삯 물건: 삯이 가방 0개가 되는 부탁 개수 띠(코드 표에서 바로 읽음 · 신선한 것 기준)
//   쓰는 법: node 계측/T2382_2026-12-25/bands.js
const path = require('path'), S = (f) => require(path.join(__dirname, '..', '..', 'server', f));
const SV = S('villages.js'), E = S('events.js'), T = S('trade.js'), K = S('kcal.js'), IC = S('item-counts.js');
const D = E.buildDeliverable(SV.playerVillageDepositMap()), GI = T.t2276GameItems();
const kc = (i) => K.kcalOf(i) || 0, rews = [...D.toEcon.entries()];
console.log(`규칙 품목 ${GI.size} · 부탁 종류 ${D.fromEcon.size} · 삯 물건 ${rews.length}`);
const heavy = rews.filter(([, it]) => IC.got(1, it, K) < 1);
console.log('곳간 1 단위가 가방 0개인 삯 물건(열량 없는 부탁도 0 이 될 수 있음): ' + (heavy.map(([r, it]) => `${r}(${it} ${Math.round(kc(it))} kcal)`).join(', ') || '없음'));
const minQ = (it, rew, per) => { for (let q = 1; q <= 2000; q++) if (IC.got(K.econUnitsOf(it, Math.floor((q - 1) / per + 1e-9) + 1), rew, K) >= 1) return q; return Infinity; };
const G = new Map();   // 삯 물건을 "0개 띠"가 같은 것끼리 묶는다
console.log('\n| 부탁 | 대표 품목(kcal) | 삯이 곡식일 때 0개인 개수 | 0개가 될 수 있는 다른 삯(개수) |\n|---|---|---|---|');
for (const res of D.fromEcon) {
  const its = D.items.get(res), all = its.every((i) => GI.has(i)); if (!all) { G.set(res, 1); continue; }
  const a = minQ(its[0], 'food', 1), h = D.hunt.get(res), hs = h ? Object.entries(h).filter(([i]) => GI.has(i)).map(([i, p]) => `${i} 로 채우면 1 ~ ${minQ(i, 'food', p) - 1}`) : [];
  const o = {}; for (const [r, it] of rews) { if (r === res || it === 'food' || !(kc(it) > 0)) continue; const q = minQ(its[0], it, 1); if (q > 1) (o[q - 1] = o[q - 1] || []).push(r); }
  if (/^(dried|pickled)_(?!fish|fruit|veg|oyster|seaweed)/.test(res) && !process.argv.includes('--all')) continue;   // 어종 건어물 · 절임은 --all 로만
  console.log(`| ${res} | ${its[0]} ${Math.round(kc(its[0]))} | ${a > 1 ? `1 ~ ${a - 1}` : '없음'}${hs.length ? ` (${hs.join(' · ')})` : ''} | ${Object.entries(o).map(([q, l]) => `1${q > 1 ? ' ~ ' + q : ''}: ${l.length > 6 ? l.slice(0, 5).join(', ') + ` … ${l.length}가지` : l.join(', ')}`).join(' / ')} |`);
}
console.log('\n열량 규칙 밖(장부 삯 그대로 · 최소 1 단위): ' + [...G.keys()].join(', '));
