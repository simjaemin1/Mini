#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 2
// === scripts/test-t2148-chest-meat.js — 잡아 온 고기도 상자에 들어간다(T2148 · 2026-12-12 · 손잡이 없음) ==========
//
// ★왜: 상자 허용 목록(`zone.js CHEST_ALLOWED_ITEMS`)에 `meat_raw` · `meat_cooked` 는 있는데, 플레이어가 실제로 얻는 고기
//   (사냥 · 도살 `meat_game` · 구운 `meat_game_cooked` · 곰 `meat_bear` · 삶은 곰)는 없어 "상자에 넣을 수 없습니다"(T2145 회부 1).
//   고침 = 고기 표의 주인(`server/game-meat.js`)이 `install` 에서 제 로트 품목(날 · 익힌)을 허용 목록에 더한다(표에서 읽음 · 글자로 박지 않음).
//   훈제(`smoked_meat_game` · `_bear`)는 `spoil.PRESERVED_ITEMS` 줄이 이미 넣는다. 플레이어 상자만 읽는 표라 NPC 세계 값 무변.
// 지키는 것: ① 글자(존이 허용 목록을 install 에 넘김 · install 이 lotItems 로 더함)
//   ② 표 → 목록: 고기 표의 날 · 익힌 품목이 다 들어가고, 표 밖 물건은 안 들어감 · 표에 새 고기를 더한 사본이면 따라 들어감
//   ③ 실제 존 함수(`tryChestPut` · `tryChestTake`): 사슴 고기 · 구운 · 훈제가 상자에 들어가 로트를 들고 있고, 꺼내도 품목 · 신선도 그대로 · 표 밖 물건은 거절
//   ④ 미끼 둘(글자 한 자리만 바꾼 사본): 허용 목록 줄을 뺀 game-meat ⇒ ② 빨강 · 날 품목만 더하는 game-meat ⇒ ② 빨강(익힌 것 빠짐)
// 실행: node scripts/test-t2148-chest-meat.js   (몇 초 · 존 모듈을 띄우되 마을 · 짐승 · 도적 끔)
'use strict';
if (require.main === module) require('./lib-port').noCentral();   // [T1288] central 없이 존을 띄운다 — 존이 기본 localhost:3010(나란히 돌면 남의 central)에 붙지 않게
const path = require('path'), fs = require('fs'), Module = require('module');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) pass++; else fail++; console.log(`  ${c ? '✓' : '✗'} ${m}${d !== undefined ? '  ' + d : ''}`); };
const GMF = path.join(ROOT, 'server', 'game-meat.js');
const GM = fs.readFileSync(GMF, 'utf8'), Z = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8');
const TMP = require('./lib-tmp').dir('t2148');

console.log('\n=== T2148 잡아 온 고기도 상자에 ===');
console.log('\n① 글자');
ok(Z.includes("require('./game-meat').install({ FOOD_EFFECTS, ITEM_LABEL_SERVER, COOK_RECIPES, CHEST_ALLOWED_ITEMS });"), '존이 상자 허용 목록을 고기 표 install 에 넘긴다');
ok(GM.includes("if (t.CHEST_ALLOWED_ITEMS && typeof t.CHEST_ALLOWED_ITEMS.add === 'function') for (const k of lotItems()) t.CHEST_ALLOWED_ITEMS.add(k);"), 'install 이 표의 로트 품목(lotItems)을 더한다');

function load(src) { const f = path.join(TMP, 'game-meat.js'); fs.writeFileSync(f, src); const m = new Module(f, module); m.filename = f; m.paths = Module._nodeModulePaths(path.join(ROOT, 'server')); m._compile(src.replace(/require\('\.\//g, "require('" + path.join(ROOT, 'server') + '/'), f); return m.exports; }
function tableCheck(G) {
  const S = new Set(['meat_raw', 'meat_cooked']); G.install({ CHEST_ALLOWED_ITEMS: S });
  const want = []; for (const [raw, r] of Object.entries(G.RAW)) want.push(raw, r.cooked);
  const miss = want.filter((k) => !S.has(k)), extra = [...S].filter((k) => !want.includes(k) && k !== 'meat_raw' && k !== 'meat_cooked');
  return { miss, extra, n: want.length };
}
console.log('\n② 표 → 목록');
const G = require(GMF);
ok(G.on(), '선행: 고기 표가 켜져 있다(T694 켬 기본 · 드롭 kg 켬)');
{ const r = tableCheck(G); ok(r.miss.length === 0 && r.n >= 4, `표의 날 · 익힌 품목 ${r.n} 이 다 들어간다`, r.miss.join(',') || Object.keys(G.RAW).join(',')); ok(r.extra.length === 0, '표 밖 물건은 안 들어간다', r.extra.join(',') || '0'); }
{ const src = GM.replace("const RAW = Object.freeze({", "const RAW = Object.freeze({\n  meat_t2148: Object.freeze({ cooked: 'meat_t2148_cooked', cookedKo: 'x', method: 'x', cookedG: 300, src: 'x' }),");
  const r = tableCheck(load(src)); const S = new Set(); load(src).install({ CHEST_ALLOWED_ITEMS: S });
  ok(r.miss.length === 0 && S.has('meat_t2148') && S.has('meat_t2148_cooked'), '표에 새 고기를 더한 사본이면 날 · 익힌 것이 따라 들어간다', [...S].join(',')); }

console.log('\n③ 실제 존 함수 — 넣기 · 꺼내기');
process.env.ZONE_ID = 'hanbando';
process.env.PORT = String(require('./lib-port').port(37480));
process.env.DB_PATH = path.join(TMP, 'z.db');
process.env.ENABLE_VILLAGES = '0'; process.env.ENABLE_WILDLIFE = '0'; process.env.ENABLE_BANDITS = '0'; process.env.ENABLE_ROADS = '0';
process.env.VILLAGE_DAY_MS = process.env.VILLAGE_DAY_MS || String(3600 * 1000);
const _l = console.log, _w = console.warn, _e = console.error;
console.log = () => {}; console.warn = () => {}; console.error = () => {};
const Zone = require(path.join(ROOT, 'server', 'zone.js'));
console.log = _l; console.warn = _w; console.error = _e;
const H = Zone.__testBind();
H.__e2eFreezeZoneDay(true);
const Lots = require(path.join(ROOT, 'server', 'lots.js')), Spoil = require(path.join(ROOT, 'server', 'spoil.js')), Body = require(path.join(ROOT, 'server', 'body.js'));
const ITEMS = ['meat_game', 'meat_game_cooked', 'smoked_meat_game'];
const inv0 = {}; for (const it of ITEMS) inv0[it] = 5; inv0.gold_t2148 = 3;
const msgs = [];
const p = { pid: 'p_t2148', playerId: 'ts_t2148', name: 't2148', persistent: false, ws: { readyState: 1, send: (s) => { try { msgs.push(JSON.parse(s)); } catch (e) {} } },
  x: 5000, y: 5000, vx: 0, vy: 0, floor: 0, hp: 100, maxHp: 100, hunger: 50, thirst: 100, inventory: Object.assign({}, inv0), equipment: [], equipSlots: {}, craftSkill: {}, dishes: [], lots: {} };
Body.ensure(p);
const today = H.zoneGameDay ? H.zoneGameDay() : 0;
for (const it of ITEMS) Lots.note(p, it, 5, today - 1);   // 하루 묵은 로트(1.00 이면 다시 찍힘을 못 잰다)
const b = { id: 'b_t2148', dbId: null, type: 'chest', ownerId: p.playerId, ownerName: p.name, x: 5010, y: 5000, data: {}, floor: 0 };
H.buildings.set(b.id, b);
for (const it of ITEMS) {
  ok(H.CHEST_ALLOWED_ITEMS.has(it), `${it} — 존의 허용 목록에 있다`);
  const f0 = Spoil.bestOf(it, Lots.of(p, it), today);
  H.tryChestPut(p, b.id, it, 5);
  ok((b.data[it] || 0) === 5 && !(p.inventory[it] > 0), `${it} — 상자에 5 가 들어갔다`, `상자 ${b.data[it] || 0} · 가방 ${p.inventory[it] || 0}`);
  ok(Array.isArray(b.data._lots && b.data._lots[it]) && b.data._lots[it].length > 0, `${it} — 상자가 로트를 들고 있다`);
  H.tryChestTake(p, b.id, it, 5);
  const f1 = Spoil.bestOf(it, Lots.of(p, it), today);
  ok(p.inventory[it] === 5 && !(p.inventory.meat_raw > 0), `${it} — 꺼내면 같은 품목 5(날고기 meat_raw 로 안 바뀜)`, `${p.inventory[it]} · meat_raw ${p.inventory.meat_raw || 0}`);
  ok(f0 < 1 && Math.abs(f1 - f0) < 1e-6, `${it} — 왕복해도 신선도 그대로(다시 찍지 않음)`, `${f0.toFixed(4)} → ${f1.toFixed(4)}`);
}
{ const n0 = msgs.length; H.tryChestPut(p, b.id, 'gold_t2148', 1);
  ok(!(b.data.gold_t2148 > 0) && p.inventory.gold_t2148 === 3 && msgs.slice(n0).some((m) => m.type === 'notice' && /넣을 수 없습니다/.test(m.text || '')), '표 밖 물건은 여전히 거절', JSON.stringify(msgs.slice(n0).map((m) => m.text)).slice(0, 80)); }

console.log('\n④ 미끼');
{ const src = GM.replace("  if (t.CHEST_ALLOWED_ITEMS && typeof t.CHEST_ALLOWED_ITEMS.add === 'function') for (const k of lotItems()) t.CHEST_ALLOWED_ITEMS.add(k);\n", '');
  const n = src === GM ? 0 : 1, r = tableCheck(load(src));
  ok(n === 1 && r.miss.length > 0, '미끼 허용 목록 줄을 뺀 game-meat ⇒ ② 빨강(바꾼 자리 game-meat.js 한 줄)', `빠짐 ${r.miss.join(',')}`); }
{ const src = GM.replace('for (const k of lotItems()) t.CHEST_ALLOWED_ITEMS.add(k);', 'for (const k of Object.keys(RAW)) t.CHEST_ALLOWED_ITEMS.add(k);');
  const n = src === GM ? 0 : 1, r = tableCheck(load(src));
  ok(n === 1 && r.miss.length > 0 && r.miss.every((k) => /_cooked$/.test(k)), '미끼 날 품목만 더하는 game-meat ⇒ ② 빨강(익힌 것 빠짐 · 바꾼 자리 game-meat.js 한 줄)', `빠짐 ${r.miss.join(',')}`); }

console.log(`\n=== T2148: 통과 ${pass} · 실패 ${fail} ===`);
process.exit(fail ? 1 : 0);
