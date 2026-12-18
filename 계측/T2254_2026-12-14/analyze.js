// T2209 — T2207 analyze.js 사본 + 낚음 · 구움 · 심음 · 서버 거절 셈 · 구운 어종 먹음 날치
// T2207 — guest60 run.json → 분마다 표 · 멈춤(60초 넘게 칸이 새 말을 안 낸 구간) · 칸 말 수 · 먹은 것(날치)
//   node analyze.js <run.json> [표 md 출력]
'use strict';
const fs = require('fs');
const r = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')); const g = r.guests[0];
const K = require('../../server/kcal.js');
const FOOD = (k) => { try { return K.isFoodRes ? K.isFoodRes(k) : false; } catch (e) { return false; } };
const nalchi = (inv) => { let s = 0; for (const [k, v] of Object.entries(inv || {})) if (FOOD(k)) { try { s += K.econUnitsOf(k, v); } catch (e) {} } return s; };
const segs = g.segs; let stall = 0, stallN = 0, maxS = 0; const stallList = [];
for (const s of segs) { if (s.dur >= 60) { stall += s.dur; stallN++; stallList.push([s.start, s.dur, s.item]); } maxS = Math.max(maxS, s.dur); }
const items = {}; for (const s of segs) items[s.item] = (items[s.item] || 0) + s.dur;
const texts = new Set(segs.map((s) => s.guide.replace(/[0-9]+/g, '#').replace(/(해 뜨는|해 지는)? ?(북쪽|남쪽|쪽)으로/g, '○쪽으로')));
let eaten = 0; for (const a of g.acts) for (const x of a.acts) if (/^가방 .+ true$/.test(x)) eaten++;
const eatKinds = {}; for (const a of g.acts) for (const x of a.acts) { const m = /^가방 (.+) true$/.exec(x); if (m) eatKinds[m[1]] = (eatKinds[m[1]] || 0) + 1; }
const ko2id = { '베리': 'berry', '열매': 'berry', '버섯': 'mushroom', '약초': 'herb', '곡식': 'food' };
try { const FG = require('../../server/fish-grill.js'); for (const [id, it] of Object.entries(FG.items())) ko2id[it.ko] = id; const CR = {}; FG.install({ FOOD_EFFECTS: {}, ITEM_LABEL_SERVER: {}, COOK_RECIPES: CR }); K.installCookRecipes(CR); } catch (e) {}   // ★[T2240] 구운 어종 열량은 요리 표를 깔아야 유도된다(안 깔면 0 — T2227 까지의 셈은 구운 것을 0 으로 셌다)
let eatN = 0; for (const [k, n] of Object.entries(eatKinds)) { const id = ko2id[k] || k; try { eatN += K.econUnitsOf(id, n); } catch (e) {} }
const sum = { vname: g.vname, frame: g.frame, frameEnd: g.frameEnd, segs: segs.length, itemsN: Object.keys(items).length, items, textsN: texts.size,
  stallSec: stall, stallMin: +(stall / 60).toFixed(1), stallN, maxS, stallList, eatKinds, eatNalchi: +eatN.toFixed(2),
  catches: (g.catches || []).length, cooks: (g.cooks || []).length, collects: (g.collects || []).length, plants: (g.plants || []).length,
  rejects: (() => { const o = {}; for (const [, n] of g.notices || []) if (/(할 수 없|닿지 않|없습니다|아닙니다|철이 아닙|못 )/.test(n)) { const k = n.replace(/[0-9]+/g, '#').slice(0, 50); o[k] = (o[k] || 0) + 1; } return o; })(),
  bagEndNalchi: +nalchi(g.end && g.end.inv).toFixed(2), end: g.end, downs: g.downs, ms: g.ms };
const rows = ['| 분 | 하늘 | 칸이 낸 말 | 손님이 한 것 | 가방 먹을 것 | 목마름 · 배고픔 · 추위 · 체력 |', '|---|---|---|---|---|---|'];
for (const m of g.min) { if (!m) continue; const acts = {}; for (const x of m.acts) { const k = x.replace(/남은 [0-9]+/, '').replace(/[0-9]+°/, '').trim(); acts[k] = (acts[k] || 0) + 1; }
  const food = Object.entries(m.inv || {}).filter(([k]) => FOOD(k)).map(([k, v]) => `${k} ${v}`).join(' · ') || '0';
  rows.push(`| ${m.min} | ${m.sky} | ${m.items.join(' → ')} | ${Object.entries(acts).map(([k, v]) => v > 1 ? `${k} ×${v}` : k).join(' · ') || '—'} | ${food} | ${m.thirst} · ${m.hunger} · ${m.cold == null ? '-' : (+m.cold).toFixed(2)} · ${m.hp} |`); }
if (process.argv[3]) fs.writeFileSync(process.argv[3], rows.join('\n') + '\n');
console.log(JSON.stringify(sum, null, 1));
