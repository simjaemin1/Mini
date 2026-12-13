#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 2
// === scripts/test-t2187-forage-edible.js — 줍거나 낚은 먹을 것은 먹을 수 있다(T2187 · PM 결정 2026-12-13 · 손잡이 없음 · NPC 세계 값 무변) ===========
//
// ★왜: 버섯 · 나물(`greens_patch` → `vegetable`) · 꿀(벌통 → `honey`)은 먹기 표(`zone.FOOD_EFFECTS`)에 줄이 없어 "먹을 수 없습니다"였다(T2185 덧).
//   낚은 물고기는 종 이름 품목(잉어 · 붕어 …)이라 구운 생선 레시피(`fish_cooked` cost `fish: 1`)에 안 들어 불에 구울 길이 없었다.
//   고침: 먹기 표에 셋(갈증 칸은 있는 줄 · 포만은 열량 유도 · 꿀 열량 USDA 304 kcal/100g) · 어종별 구운 품목(`server/fish-grill.js` — 한 마리 → 구운 것 한 개 ·
//   열량 = 한 마리 × 1.12 · 무게 = 한 마리 × 굽기 잔량비). 전복은 갯벌 표가 이미 먹기 표에 넣고 있었다(PM 읽음 ① 의 넷 가운데 하나는 이미 됨).
// 지키는 것(실제 존 하나 · 마을 · 짐승 · 도적 끔):
//   ① [상황] 버섯 · 나물 · 꿀 · 전복 한 개 먹기 = 허기가 열량만큼(허기 ÷ 열량 = 열매와 같은 비) · 표 밖 물건은 여전히 거절
//   ② [상황] 낚은 잉어 · 붕어 → 모닥불 굽기 → 수령 → 먹기 — 구운 것 열량 = 한 마리 × 1.12 · 먹은 허기 비 = 종 열량 비 · 날로는 종전대로 못 먹음 · 불 없으면 재료 그대로
//   ③ 요리 목록 — 구운 어종 줄은 그 물고기가 가방에 있을 때만(시설 창 · 서버)
//   ④ 종전 먹을 것 허기 바이트 같음 — 고침 줄을 뺀 사본 존(ORIG)의 먹기 표와 견줘 새 줄 밖은 다 같다
//   ⑤ 그림 — `icons.lock.json` `_가공같은그림` 이 구운 어종 표(`fish-grill.iconMap`)와 같다 · 대표 그림 PNG 가 있다
//   미끼 B1(먹기 표의 새 셋 줄을 뺀 zone) ⇒ ① 빨강 · 미끼 B2(구운 어종 install 줄을 뺀 zone) ⇒ ② 빨강
// 실행: node scripts/test-t2187-forage-edible.js   (아이 존 넷 · 약 1분)
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module');
const ROOT = path.join(__dirname, '..');
const ZF = path.join(ROOT, 'server', 'zone.js');
const ROWS = "  mushroom:     { thirst: 1 },\n  vegetable:    { thirst: 1 },\n  honey:        { thirst: 0 },\n";
const GRILL = "require('./fish-grill').install({ FOOD_EFFECTS, ITEM_LABEL_SERVER, COOK_RECIPES });";
const MODE = process.env.T2187_SUB || '';

if (MODE) {
  // ── 아이: 존 하나(사본 모드면 zone.js 글자 한 자리를 뺀 사본으로) ──
  const strip = { B1: [ROWS], B2: [GRILL], ORIG: [ROWS, GRILL] }[MODE] || [];
  if (strip.length) { const prev = Module._extensions['.js']; Module._extensions['.js'] = function (m, f) {
    if (f !== ZF) return prev(m, f);
    let s = fs.readFileSync(f, 'utf8');
    for (const L of strip) { if (s.split(L).length !== 2) { process.stdout.write(JSON.stringify({ err: 'bait n ' + MODE }) + '\n'); process.exit(3); } s = s.replace(L, ''); }
    return m._compile(s, f); }; }
  require('./lib-port').noCentral();
  const TMP = require('./lib-tmp').dir('t2187_' + MODE.toLowerCase());
  process.env.ZONE_ID = 'hanbando';
  process.env.PORT = String(require('./lib-port').port(37690 + ['A', 'B1', 'B2', 'ORIG'].indexOf(MODE)));
  process.env.DB_PATH = path.join(TMP, 'z.db');
  process.env.ENABLE_VILLAGES = '0'; process.env.ENABLE_WILDLIFE = '0'; process.env.ENABLE_BANDITS = '0'; process.env.ENABLE_ROADS = '0';
  process.env.CRAFT_COOK_MS = process.env.CRAFT_COOK_MS || '300';
  const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const Zone = require(ZF);
  const H = Zone.__testBind();
  H.__e2eFreezeZoneDay(true);
  const notes = [];
  const mkP = (tag) => ({ pid: `p_${tag}`, playerId: `anon_t2187_${tag}`, name: '낚시꾼', persistent: false,
    x: 5000, y: 5000, floor: 0, hp: 100, maxHp: 100, hunger: 20, thirst: 50,
    inventory: {}, toolItems: [], equipment: [], equipSlots: {}, craftSkill: {}, oreLedger: {}, oreCarry: {}, dishes: [], lots: {},
    isNpc: false, isDown: false, vx: 0, vy: 0,
    ws: { readyState: 1, send: (s) => { try { const o = JSON.parse(s); if (o.type === 'notice') notes.push(o.text); } catch (e) {} } } });
  const today = H.zoneGameDay();
  const give = (p, it, n) => { p.inventory[it] = (p.inventory[it] || 0) + n; if (H.Lots.isLot(it)) H.Lots.note(p, it, n, today); };
  const eat = (p, it) => { p.hunger = 20; const n0 = notes.length; const h0 = p.hunger; H.doEat(p, it, 1); return { dh: +(p.hunger - h0).toFixed(4), refused: notes.slice(n0).some((t) => /먹을 수 없습니다/.test(t)) }; };
  const out = { eat: {}, kcal: {} };
  (async () => {
    const p = mkP('a');
    for (const it of ['berry', 'mushroom', 'vegetable', 'honey', 'abalone']) { give(p, it, 1); out.eat[it] = eat(p, it); out.kcal[it] = H.Kcal.kcalOf(it); }
    give(p, 'gold_t2187', 1); out.eat.gold = eat(p, 'gold_t2187');
    // 낚은 물고기 — 날로 · 굽기 · 먹기
    const FISH = ['carp', 'crucian'];
    out.raw = {}; for (const s of FISH) { give(p, s, 2); out.raw[s] = eat(p, s); }
    const fire = { id: 'cf2187', dbId: null, type: 'campfire', ownerId: p.playerId, ownerName: p.playerId, x: 5020, y: 5000, data: {} };
    H.buildings.set(fire.id, fire);
    out.fac = H._facilityRecipes(p, 'cook').map((r) => r.id);
    out.recipe = {}; for (const s of FISH) out.recipe[s] = H.COOK_RECIPES['grilled_' + s] || null;
    const inv0 = Object.assign({}, p.inventory);
    for (const s of FISH) if (H.COOK_RECIPES['grilled_' + s]) H.doCook(p, 'grilled_' + s);
    out.spent = {}; for (const s of FISH) out.spent[s] = (inv0[s] || 0) - (p.inventory[s] || 0);
    await new Promise((r) => setTimeout(r, 2 * H.Facility.CRAFT_MS.cook + 400));
    H.doCraftCollect(p, fire.id);
    out.got = {}; out.cooked = {};
    for (const s of FISH) { const g = 'grilled_' + s; out.got[s] = p.inventory[g] || 0;
      out.cooked[s] = { kcal: H.Kcal.kcalOf(g), kcalRaw: H.Kcal.kcalOf(s), kg: H.Weights.kgOf(g), kgRaw: H.Weights.kgOf(s), lot: H.Lots.isLot(g), label: H.ITEM_LABEL_SERVER[g] || null, eat: (p.inventory[g] > 0) ? eat(p, g) : null }; }
    out.fishCooked = { kcal: H.Kcal.kcalOf('fish_cooked'), hunger: (H.FOOD_EFFECTS.fish_cooked || {}).hunger };
    out.cookedFactor = H.Kcal.COOKED_FACTOR;
    // 물고기 없는 손님의 요리 목록 · 불 없는 손님
    const q = mkP('q'); out.facNone = H._facilityRecipes(q, 'cook').map((r) => r.id);
    const far = mkP('far'); far.x = 9000; far.y = 9000; give(far, 'carp', 1); if (H.COOK_RECIPES.grilled_carp) H.doCook(far, 'grilled_carp'); out.farCarp = far.inventory.carp || 0;
    // 먹기 표 전부(④ 견주기)
    out.fe = {}; for (const [k, v] of Object.entries(H.FOOD_EFFECTS)) out.fe[k] = v;
    console.log = _l;
    process.stdout.write(JSON.stringify(out) + '\n');
    process.exit(0);
  })().catch((e) => { process.stdout.write(JSON.stringify({ err: String(e && e.stack || e) }) + '\n'); process.exit(1); });
  return;
}

// ══ 본 실행 ══
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const run = (mode) => { const r = require('child_process').spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { T2187_SUB: mode }), encoding: 'utf8', timeout: 300000, maxBuffer: 64 << 20 });
  const m = String(r.stdout || '').trim().split('\n').pop(); try { return JSON.parse(m); } catch (e) { return { err: (r.stderr || r.stdout || '').slice(-400) }; } };
console.log('\n=== T2187 줍거나 낚은 먹을 것은 먹을 수 있다 ===');
const A = run('A'), B1 = run('B1'), B2 = run('B2'), O = run('ORIG');
const NEW4 = ['mushroom', 'vegetable', 'honey', 'abalone'];
const eatOk = (X) => { if (!X || !X.eat || !X.eat.berry) return false; const ref = X.eat.berry.dh / X.kcal.berry;
  return NEW4.every((it) => X.eat[it] && !X.eat[it].refused && X.eat[it].dh > 0 && X.kcal[it] > 0 && Math.abs(X.eat[it].dh / X.kcal[it] - ref) / ref < 0.02); };
console.log('\n① 버섯 · 나물 · 꿀 · 전복');
ok(eatOk(A), '[상황] 넷 다 먹힌다 — 허기 ÷ 열량 = 열매와 같은 비(열량 표 × 한 개 무게)', A.eat ? NEW4.map((it) => `${it} ${A.kcal[it].toFixed(0)}kcal → +${A.eat[it].dh}`).join(' · ') : A.err);
ok(!!A.eat && A.eat.gold.refused === true, '[상황] 표 밖 물건은 여전히 "먹을 수 없습니다"');
console.log('\n② 낚은 물고기 → 모닥불 → 먹기');
const fishOk = (X) => { if (!X || !X.cooked) return false; const fc = X.fishCooked;
  return ['carp', 'crucian'].every((s) => { const c = X.cooked[s]; return X.spent[s] === 1 && X.got[s] === 1 && c && c.lot && c.label && /^구운 /.test(c.label)
    && Math.abs(c.kcal - c.kcalRaw * X.cookedFactor) < 1e-6 && c.kg > 0 && c.kg < c.kgRaw && c.eat && !c.eat.refused
    && Math.abs(c.eat.dh / fc.hunger - c.kcal / fc.kcal) / (c.kcal / fc.kcal) < 0.02; }); };
ok(fishOk(A), '[상황] 잉어 · 붕어 한 마리 → 구운 것 한 개(로트 · "구운 ○○") · 열량 = 한 마리 × 1.12 · 먹은 허기 ÷ 구운 생선 허기 = 열량 비', A.cooked ? ['carp', 'crucian'].map((s) => `${s} ${A.cooked[s].kcalRaw.toFixed(0)}→${A.cooked[s].kcal.toFixed(0)}kcal ${A.cooked[s].kg.toFixed(3)}kg +${A.cooked[s].eat && A.cooked[s].eat.dh}`).join(' · ') : A.err);
ok(!!A.raw && A.raw.carp.refused && A.raw.crucian.refused, '[상황] 날로는 종전대로 못 먹는다');
ok(A.farCarp === 1, '[상황] 불 없는 자리에선 재료 그대로', String(A.farCarp));
console.log('\n③ 요리 목록');
ok(!!A.fac && A.fac.includes('grilled_carp') && A.fac.includes('grilled_crucian') && !A.fac.includes('grilled_salmon') && Array.isArray(A.facNone) && !A.facNone.some((k) => /^grilled_/.test(k)) && A.facNone.includes('fish_cooked'),
  '구운 어종 줄은 그 물고기가 있을 때만(물고기 없으면 0 줄 · 구운 생선 줄은 그대로)', `${(A.fac || []).filter((k) => /^grilled_/.test(k)).join(',')} / 없음 ${(A.facNone || []).filter((k) => /^grilled_/.test(k)).length}`);
console.log('\n④ 종전 먹을 것 바이트 같음');
{ const same = !!(A.fe && O.fe) && Object.keys(O.fe).every((k) => JSON.stringify(O.fe[k]) === JSON.stringify(A.fe[k]));
  const added = A.fe ? Object.keys(A.fe).filter((k) => !(k in O.fe)) : [];
  ok(same && added.length >= 3 + 21 && ['mushroom', 'vegetable', 'honey'].every((k) => added.includes(k)) && added.every((k) => /^(mushroom|vegetable|honey|grilled_\w+)$/.test(k)),
    '고침 줄을 뺀 사본 존의 먹기 표와 새 줄 밖은 다 같다(새 줄 = 셋 + 구운 어종)', `종전 ${O.fe ? Object.keys(O.fe).length : O.err} · 새 ${added.length}`); }
console.log('\n⑤ 그림');
{ const L = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/assets/icons.lock.json'), 'utf8'))['_가공같은그림'] || {};
  const M = require(path.join(ROOT, 'server', 'fish-grill.js')).iconMap();
  const same = Object.keys(M).length > 0 && Object.entries(M).every(([k, v]) => L[k] === v);
  ok(same && fs.existsSync(path.join(ROOT, 'public/assets/icons/fish_cooked.png')), 'icons.lock `_가공같은그림` = 구운 어종 표(대표 그림 fish_cooked.png · 새 PNG 0)', String(Object.keys(M).length)); }
console.log('\n미끼');
ok(!eatOk(B1) && !!B1.eat, '미끼 B1 먹기 표의 새 셋 줄을 뺀 zone(바꾼 자리 zone.js 한 덩이) ⇒ ① 빨강', B1.eat ? `버섯 거절 ${B1.eat.mushroom.refused}` : B1.err);
ok(!fishOk(B2) && !!B2.got, '미끼 B2 구운 어종 install 줄을 뺀 zone(바꾼 자리 zone.js 한 줄) ⇒ ② 빨강', B2.got ? JSON.stringify(B2.got) : B2.err);
console.log(`\n=== T2187: 통과 ${pass} · 실패 ${fail} ===`);
process.exit(fail ? 1 : 0);
