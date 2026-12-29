#!/usr/bin/env node
// @regress
// @bait 5
// === scripts/test-t2449-grill-lot.js — 상한 물고기가 앞에 있어도 성한 것을 굽는다 · 안 고프면 새 부탁부터 듣는다 (T2449) ===
// ★왜 [지시 T2449 · 보고/T2446 5절 · 보고/T2447 6절] 같은 종에서 상한 묶음이 앞이면 칸이 굽자는 말을 안 하고 더 낚으라고만 했고, 구워도 상한 것부터 들어갔다. 마감 뒤 새 부탁은 하루치를 다 낚은 뒤에야 들었다.
// 진짜 존(이 프로세스 · 마을 0)에 묶음을 쥔 사람을 세우고, 그 묶음 쪽지를 제품 화면(요리 창 · 「지금 할 일」)에 넣어 칸 말을 읽고, 창의 단추가 보낸 쪽지를 그대로 존에 넣는다.
//   ① [상함3 · 성함3] 칸이 굽자고 하고(배고픔 · 집 칸 둘 다) · 단추 세 번에 성한 셋이 구워지고 상한 셋은 가방에 · 네 번째는 안 권함 · 창에 상한 재료 경고 대신 "성한 것을 씁니다"
//   ② 앞이 상하지 않은 가방([성함3 · 상함3] · [시듦3 · 성함3] · [성함3])은 단추 쪽지가 종전 글자 그대로 · 앞에서부터 구워짐 · 다 상했으면 안 권함
//   ③ 상한 묶음이 섞인 가방의 칸 말 = 상한 것을 뺀 가방의 칸 말(물가에서 모으는 수까지 · 성함 1 ~ 12)
//   ④ 서버 문: 고른 묶음이 없거나 모자라면 아무것도 안 줄고 거절 · 상한 묶음을 고르면 상한 채로 나옴 · 대기열이 차면 안 줆 · 재료가 여럿인 요리는 고름을 안 봄
//   ⑤ 되돌림 `T2449_GRILL_LOT=0`: 접속 칸 없음 → 화면이 종전 말 · 종전 쪽지, 서버도 고름을 안 봄
//   ⑥ 새 부탁: 안 고프고 하루치 모으기만 남았으면 「촌장에게 다시 가 보기」가 앞 · 배고프면 · 불에 건 것이 있으면 · 줄이 나가 있으면 종전 차례 · 듣고 나면 모으기로
// 미끼: ㉠ 서버가 고름을 안 봄 → ① · ㉡ 단추가 묶음을 안 실음 → ① · ㉢ 상한 것도 구울 수로 셈 → ③ · ㉣ 배고파도 부탁부터 → ⑥ · ㉤ 듣기를 모으기 뒤에 둠 → ⑥
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), vm = require('vm'), Module = require('module'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'), ZF = path.join(ROOT, 'server', 'zone.js');
const LOB = rd('public/client/70-lobby.js'), PANEL = rd('public/client/50-i-panel.js'), ZSRC = rd('server/zone.js'), DW = require(path.join(ROOT, 'public/dir-word.js'));
const ARM = process.env.T2449_ARM || '';   // 아이 — off = 되돌림 · bait = 바꾼 존
const TMP = path.join(require('./lib-tmp').dir('t2449'), `w-${process.pid}.db`);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(43449)), DB_PATH: TMP, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', CRAFT_COOK_MS: '1' });
if (ARM === 'off') process.env.T2449_GRILL_LOT = '0'; else delete process.env.T2449_GRILL_LOT;
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const J = JSON.stringify, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const FISH = 'crucian', DISH = 'grilled_crucian';
const BAGS = { '상함3·성함3': [[3, 0], [3, 0.9]], '성함3·상함3': [[3, 0.9], [3, 0]], '시듦3·성함3': [[3, 0.3], [3, 0.9]], '성함3': [[3, 0.9]], '상함3': [[3, 0]] };

// ── 제품 화면 — 묶음 쪽지를 넣고 칸 말 · 창 단추의 쪽지를 읽는다 ─────────────────────────────
const VVJ = (() => { const s = rd('public/client/52-v-village-view.js'), i = s.indexOf('function vvJosa('); return s.slice(i, s.indexOf('\n}\n', i) + 3); })();
const pfn = (src, n) => { const i = src.indexOf(`  function ${n}(`); return i < 0 ? '' : src.slice(i, src.indexOf('\n  }\n', i) + 5); };
function screen(lob, panel, cfg, T) {
  const mk = () => { const o = { style: {}, dataset: {}, classList: { add() {}, remove() {}, contains: () => false }, appendChild: (c) => c, addEventListener() {}, setAttribute() {}, innerHTML: '', btn: null, querySelector: () => null,
    querySelectorAll: (q) => { if (q !== '[data-fmake]') return []; const b = { dataset: { fmake: (/data-fmake="([^"]+)"/.exec(o.innerHTML) || [])[1] } }; o.btn = b; return [b]; } }; return o; };
  const sent = [], X = { console, Math, JSON, Map, Set, WeakMap, Array, Object, String, Number, Date, isFinite, setTimeout() {}, setInterval() {}, document: { getElementById: () => null, createElement: mk, body: mk(), addEventListener() {} }, innerWidth: 1440, innerHeight: 900,
    uiCfg: Object.assign({ cookTox: 1 }, cfg), window: { addEventListener() {} }, conns: new Map(), primaryZoneId: 'hanbando', localStorage: { getItem: () => null, setItem() {} }, sendPrimary: (m) => sent.push(m), myPlayerId: 'me', CL_BUILDING_SIZE: 32,
    isTerrainBlockedAtAbs: () => false, isWaterAtAbs: () => false, updateHud() {}, showNotice() {}, myLots: {}, inventory: {}, dishes: [], cookRecipes: {}, myFacility: null, facilityPick: {}, itemIconHtml: () => '', itemKo: (k) => k, renderSide() {}, PRESERVE_STAGE_COLOR: {}, PRESERVE_STAGE_KO: {} };
  vm.createContext(X); vm.runInContext(['cookSpoiled', 'cookPick', 'cookSend', 'cookSpoiledHtml', 'renderFacilityPanel'].map((n) => pfn(panel, n)).join('\n'), X); vm.runInContext(lob, X, { filename: 'public/client/70-lobby.js' }); vm.runInContext(VVJ, X); vm.runInContext(rd('public/water-e.js'), X);
  const ko = { [FISH]: '붕어', [DISH]: '구운 붕어' }, me = { x: 3216, y: 3216 }, CR = { [DISH]: T.CR[DISH] };
  const input = (z, o) => Object.assign({ state: { vid: 1 }, greet: { vid: 1, lines: ['', '지금은 급한 일이 없네.'], quest: null }, nearVid: 1, me, off: { x: 0, y: 0 }, anchor: () => null, itemKo: (k) => ko[k] || k, words: DW.dirWord, wordsCell: 32, wordsNear: 1, idleAll: false, day: true,
    toolCfg: { bare: {} }, bodyNeed: { thirst: 0, hunger: 2, cold: 0 }, bag: z.inv, lots: z.lots, nearRes: () => null, boardFood: () => null, recipes: { crude_rod: { cost: { twig: 1 } } }, bldRecipes: {}, cookRecipes: CR, foodFx: { food: { hunger: T.day }, [DISH]: { hunger: T.dish } },
    tools: [{ id: 'r', type: 'crude_rod', d: 25 }], held: 'r', fishWater: () => ({ adj: true }), winterOff: true, fed: true, hunger: 26, fishPile: { st: 2, go: false, drain: T.day / 1440, sps: 2, cookSec: 20, fishSec: 12 }, lineCut: () => false,
    reach: (k) => (k === 'cook' ? { ok: true, dir: '북쪽', steps: 70, bk: '화덕' } : { ok: false }) }, o);
  const say = (I) => { X.__I = I; const p = vm.runInContext('onbNextPlan(__I)', X) || {}; return { sf: p.selfFood || '', i: p.item || '', t: (p.guide || []).map((g) => (g && g.k ? `[${g.k}]` : g)).join('') }; };
  const FIRE = { cookHere: true, myFire: { x: me.x + 20, y: me.y, lit: true } }, HOME = { homeOwn: true, winterOff: false, hunger: 45, bodyNeed: { thirst: 0, hunger: 0, cold: 0 } };
  return { fire: (z) => say(input(z, FIRE)), home: (z) => say(input(z, Object.assign({}, FIRE, HOME, { fishPile: { st: 0, drain: T.day / 1440, sps: 2, cookSec: 20, fishSec: 12 } }))), shore: (z) => say(input(z)),
    press: (z) => { X.myLots = z.lots; X.inventory = z.inv; X.cookRecipes = CR; X.myFacility = { near: { ko: '모닥불', mine: true, craftMs: 1000, bid: 'b' }, queue: [], recipes: [{ id: DISH, label: '구운 붕어', kind: 'cook', cost: CR[DISH].cost, can: true, missing: [] }] };
      const el = mk(); X.__el = el; vm.runInContext('renderFacilityPanel(__el)', X); sent.length = 0; if (el.btn && el.btn.onclick) el.btn.onclick(); return { m: sent.find((m) => m.type === 'cook') || null, warn: /상한 재료가 들어갑니다/.test(el.innerHTML), pick: /성한 것을 씁니다/.test(el.innerHTML) }; } };
}

// ── ⑥ 새 부탁 — 빈 판을 들은 손님(집 없음 · 불 있음 · 집 있음)이 날이 바뀐 뒤 받는 칸 ─────────
function again(lob) {
  const C = 32, VIL = { x: 32016, y: 32016, name: '어촌1' }, me = { x: VIL.x - 49 * C, y: VIL.y }, out = {};
  const mk = () => {
    const X = { console, Math, JSON, Map, Set, WeakMap, Date, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'hanbando', localStorage: { getItem: () => null, setItem() {} }, sendPrimary() {}, myPlayerId: 'me',
      CL_BUILDING_SIZE: C, isTerrainBlockedAtAbs: () => false, isWaterAtAbs: () => false, updateHud() {}, showNotice() {} };
    vm.createContext(X); vm.runInContext(lob, X); vm.runInContext(VVJ, X); vm.runInContext(rd('public/water-e.js'), X); const run = (e) => vm.runInContext(e, X);
    X.__m = { type: 'onboarding_quest', kind: 'greet', vid: 1, quest: null, lines: ['어서 오게.', '지금은 급한 일이 없네.'] }; run('onbOnMessage(__m)');
    const S = { board: () => { X.__b = { vid: 1, rows: [], nbr: [] }; run('onbBoardTake(__b)'); }, day: (d) => { X.window.__evGameDay = d; },
      say: (o) => { X.__I = Object.assign({ state: { vid: 1, contrib: 0, need: 3, shelter: { vid: 1, x: me.x, y: me.y } }, greet: run('onbGreetGot'), nearVid: null, me, off: { x: 0, y: 0 }, anchor: () => VIL, words: DW.dirWord, wordsCell: C, wordsNear: 1, itemKo: (k) => k, bodyNeed: { thirst: 0, hunger: 0, cold: 0 }, bag: {}, lots: {}, toolCfg: { bare: {} },
        tools: [{ id: 'r', type: 'crude_rod', d: 9 }], held: 'r', recipes: { crude_rod: { cost: { twig: 1 } } }, bldRecipes: {}, foodFx: { food: { hunger: 40 } }, nearRes: () => null, boardFood: () => null, fishWater: () => ({ adj: true }), winterOff: true, fed: true, hunger: 70, day: true, homeOwn: false, boards: (v) => run('onbBoards')[v] || null, reach: () => ({ ok: false }),
        fishPile: { st: 0, drain: 0.028, sps: 2, cookSec: 20, fishSec: 12 }, heard: run('({ day: onbHeardDay(), of: onbHeard })') }, o); const p = run('onbNextPlan(__I)') || {}; return p.item || ''; } };
    S.board(); return S;
  };
  const Q = { guest: {}, fire: { state: { vid: 1, contrib: 0, need: 3 }, myFire: { x: me.x, y: me.y, lit: true, hrs: 9 } }, home: { homeOwn: true, vvOpenFor: 1, state: { vid: 1, firstDone: true, contrib: 3, lotOk: true } } };
  const busy = { hungry: { hunger: 45, bodyNeed: { thirst: 0, hunger: 1, cold: 0 } }, baking: { cookJob: { near: false, done: false, at: { x: me.x + 2000, y: me.y }, sec: 12, left: 1, n: 1, h: 3, label: '구운 붕어' } }, line: { lineOut: true } };
  for (const k of Object.keys(Q)) { const S = mk(), r = out[k] = { b0: S.say(Q[k]), busy: {} }; for (const b of Object.keys(busy)) r.busy[b] = [S.say(Object.assign({}, Q[k], busy[b]))]; S.day(1); r.go = S.say(Q[k]); for (const b of Object.keys(busy)) r.busy[b].push(S.say(Object.assign({}, Q[k], busy[b]))); S.board(); r.after = S.say(Q[k]); }
  return out;
}
const AGAIN = '촌장에게 다시 가 보기', STOCK = /낚기|물가/;
const again6 = (o) => Object.values(o).every((r) => STOCK.test(r.b0) && r.go === AGAIN && STOCK.test(r.after) && Object.values(r.busy).every(([a, b]) => a && a !== AGAIN && a === b));

(async () => {
  const kid = (arm, src) => new Promise((done) => { let o = ''; const env = Object.assign({}, process.env, { T2449_ARM: arm }); if (src) { env.T2449_SRC = path.join(require('./lib-tmp').dir('t2449'), `z-${process.pid}.js`); fs.writeFileSync(env.T2449_SRC, src); }
    const c = require('child_process').spawn(process.execPath, [__filename], { env }); c.stdout.on('data', (d) => { o += d; }); c.on('close', () => { const m = /KID (.*)/.exec(o); done(m ? JSON.parse(m[1]) : { err: o.slice(-300) }); }); });
  const GATE = "(T2449_GRILL_LOT && Number.isFinite(msg.lotDay))", kids = ARM ? [] : [kid('off'), LB.count(ZSRC, GATE) === 1 ? kid('bait', ZSRC.replace(GATE, () => 'false')) : Promise.resolve({ err: '자리 없음' })];
  const _l = console.log, _w = console.warn, _e = console.error; console.log = console.warn = console.error = () => {};
  if (process.env.T2449_SRC) { const ext = Module._extensions['.js']; Module._extensions['.js'] = function (m, f) { return f === ZF ? m._compile(fs.readFileSync(process.env.T2449_SRC, 'utf8'), f) : ext(m, f); }; }
  const H = require(ZF).__testBind(); H.__e2eFreezeZoneDay(true); const today = H.zoneGameDay(), Sp = H.Spoil, FE = H.FOOD_EFFECTS || require(path.join(ROOT, 'server/fish-grill.js')).foodMap({ fish_cooked: { hunger: 10 } });
  console.log = _l; console.warn = _w; console.error = _e;
  const T = { CR: H.COOK_RECIPES, day: 40, dish: Math.max(1, +(FE[DISH] || {}).hunger || 3) }; let seq = 0;
  const man = (rows, it) => { it = it || FISH; const got = [], id = `t2449_${process.pid}_${seq++}`, p = { pid: id, playerId: id, id, name: '손님', persistent: false, x: 5000 + seq * 900, y: 5000, floor: 0, hp: 100, maxHp: 100, hunger: 50, thirst: 100, lastDamagedAt: 0, inventory: {}, toolItems: [], equipment: [], equipSlots: {}, craftSkill: {}, oreLedger: {}, oreCarry: {}, dishes: [], lots: {},
      isNpc: false, isDown: false, vx: 0, vy: 0, ws: { readyState: 1, send: (s) => { try { got.push(JSON.parse(s)); } catch (e) {} } } };
    let off = rows.length; for (const [n, f] of rows) { p.inventory[it] = (p.inventory[it] || 0) + n; H.Lots.moveIn(p, it, [{ d: today - off--, n, e: Sp.shelfOf(it) * (1 - f), t: today }], today, 0, 'carry'); }
    const b = { id: 'b_' + id, dbId: null, type: 'campfire', ownerId: id, ownerName: '손님', x: p.x + 10, y: p.y, data: {} }; H.buildings.set(b.id, b);
    const q = (f) => { console.log = () => {}; try { return f(); } finally { console.log = _l; } };
    const look = () => ({ inv: Object.assign({}, p.inventory), lots: JSON.parse(J(H.Lots.viewAll(p, p.inventory, today))) }), st = (k) => { const o = {}; for (const l of (look().lots[k] || [])) o[l.stage] = (o[l.stage] || 0) + l.n; return o; };
    return { p, b, look, st, send: (m) => { got.length = 0; q(() => H.handlePlayerInput(p, J(m))); return got.filter((x) => x.type === 'notice').map((x) => x.text).join(' | '); }, collect: async () => { await sleep(15); q(() => H.doCraftCollect(p, b.id)); return st(DISH); } }; };
  // 칸이 굽자고 하는 동안 단추를 누른다(많아야 여섯 번) → 칸 말 · 쪽지 · 구운 수 · 남은 날것
  const play = async (S, rows) => { const m = man(rows), z = m.look(), r = { fire: S.fire(z), home: S.home(z), shore: S.shore(z), first: S.press(z), n: 0, sent: [], dish: {} };
    for (let k = 0; k < 6; k++) { const y = m.look(); if (!y.inv[FISH] || S.fire(y).sf !== 'cook') break; const w = S.press(y); r.sent.push(w.m); m.send(w.m); r.n++; const c = await m.collect(); for (const s of Object.keys(c)) r.dish[s] = (r.dish[s] || 0) + c[s]; delete m.p.inventory[DISH]; delete m.p.lots[DISH]; }   // 나온 것은 먹은 셈(들고 있으면 칸이 먹기부터 시킨다)
    r.raw = m.st(FISH); r.end = S.fire(m.look()).sf; return r; };
  const all = async (lob, panel, cfg) => { const S = screen(lob, panel, cfg, T), o = {}; for (const k of Object.keys(BAGS)) o[k] = await play(S, BAGS[k]); return o; };
  if (ARM) {
    const S = screen(LOB, PANEL, ARM === 'off' ? {} : { grillLot: 1 }, T), r = await play(S, BAGS['상함3·성함3']), m = man(BAGS['상함3·성함3']), L = m.look().lots[FISH][1]; m.send({ type: 'cook', recipe: DISH, lotDay: L.day, lotK: L.k }); await m.collect();
    console.log('KID ' + J({ sf: r.fire.sf, first: r.first, dish: r.dish, raw: r.raw, pickDish: m.st(DISH), pickRaw: m.st(FISH) }));
    for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} } process.exit(0);
  }
  console.log('\n=== 상한 묶음을 두고 굽기 · 새 부탁 먼저 (T2449) ===');
  const ON = { grillLot: 1 }, R = await all(LOB, PANEL, ON), A = R['상함3·성함3'];
  for (const k of Object.keys(R)) { const r = R[k]; console.log(`    [${k}] 칸 「${r.fire.i}」 ${r.fire.t.slice(0, 60)} · 물가 「${r.shore.i}」 · 구움 ${r.n}번 ${J(r.dish)} · 남은 날것 ${J(r.raw)}`); }
  const t1 = (a) => a.fire.sf === 'cook' && a.home.sf === 'cook' && a.n === 3 && J(a.dish) === '{"fresh":3}' && J(a.raw) === '{"spoiled":3}' && a.end !== 'cook' && a.first.pick && !a.first.warn;
  ok(t1(A), '① 상한 묶음이 앞이어도 굽자고 하고 성한 셋만 구워진다', J([A.fire.sf, A.home.sf, A.n, A.dish, A.raw, A.end, A.first]));
  const plain = { type: 'cook', recipe: DISH }, P = (k) => R[k].sent[0], F1 = R['상함3'];
  ok(['성함3·상함3', '시듦3·성함3', '성함3'].every((k) => R[k].fire.sf === 'cook' && J(P(k)) === J(plain)) && R['성함3·상함3'].n === 3 && J(R['성함3·상함3'].raw) === '{"spoiled":3}' && R['시듦3·성함3'].n === 6 && J(R['시듦3·성함3'].dish) === '{"fresh":6}'
    && F1.n === 0 && F1.fire.sf !== 'cook' && F1.home.sf !== 'cook' && F1.first.warn && J(F1.first.m) === J(plain), '② 앞이 안 상했으면 쪽지 그대로 · 시든 것은 앞에서부터 구워 새것이 됨 · 다 상했으면 안 권함', J([P('성함3·상함3'), R['시듦3·성함3'].dish, F1.fire.i, F1.first]));
  const lots = (rows) => { let inv = 0; const L = rows.map(([n, f], i) => { inv += n; return { day: i, k: i * 10, n, fresh: f, stage: Sp.stageOf(f) }; }); return { inv: { [FISH]: inv }, lots: { [FISH]: L } }; };
  const same = (lob) => { const S = screen(lob, PANEL, ON, T), bad = [], kinds = new Set(); for (let n = 1; n <= 12; n++) { const c = S.shore(lots([[n, 0.9]])); kinds.add(c.sf); for (const b of [[[3, 0], [n, 0.9]], [[n, 0.9], [3, 0]]]) if (J(S.shore(lots(b))) !== J(c)) bad.push(n); } return { bad, kinds: [...kinds] }; };
  const s3 = same(LOB); ok(!s3.bad.length && s3.kinds.includes('fish') && s3.kinds.includes('cook'), '③ 상한 것이 섞여도 칸 말은 상한 것을 뺀 가방과 같다(더 모으기 → 구우러 가기까지)', J(s3));
  // ④
  const g = man([[1, 0.9]]), L0 = g.look().lots[FISH][0], n1 = g.send({ type: 'cook', recipe: DISH, lotDay: L0.day - 5, lotK: L0.k - 5 }), k1 = J([g.look().inv[FISH], (g.b.data.queue || []).length]);
  const h = man([[2, 0], [2, 0.9]]), LS = h.look().lots[FISH][0]; h.send({ type: 'cook', recipe: DISH, lotDay: LS.day, lotK: LS.k }); const hs = [await h.collect(), h.st(FISH)];
  const f = man([[1, 0], [9, 0.9]]), LF = f.look().lots[FISH][1]; let full = ''; for (let i = 0; i < 9; i++) { f.b.data.queue = (f.b.data.queue || []).map((x) => Object.assign(x, { doneAt: Date.now() + 1e6 })); full = f.send({ type: 'cook', recipe: DISH, lotDay: LF.day, lotK: LF.k }); }
  H.COOK_RECIPES.t2449_two = { cost: { [FISH]: 1, wood: 1 }, produces: { [DISH]: 1 }, label: '둘', item: true };   // 재료 둘(지금 표에는 로트가 든 여러 재료 줄이 없어 하나 세운다)
  const q2 = man([[2, 0], [2, 0.9]]), LQ = q2.look().lots[FISH][1]; q2.p.inventory.wood = 1; q2.send({ type: 'cook', recipe: 't2449_two', lotDay: LQ.day, lotK: LQ.k }); const multi = q2.st(FISH); delete H.COOK_RECIPES.t2449_two;
  ok(/그 묶음은 비었습니다/.test(n1) && k1 === '[1,0]' && J(hs) === '[{"spoiled":1},{"spoiled":1,"fresh":2}]' && /대기열이 찼습니다/.test(full) && J(f.st(FISH)) === '{"spoiled":1,"fresh":4}' && J(multi) === '{"spoiled":1,"fresh":2}', '④ 서버 문 — 없는 묶음 거절 · 상한 것을 고르면 상한 채 · 꽉 찬 불 · 여러 재료', J([n1, k1, hs, full, f.st(FISH), multi]));
  // ⑤ · 미끼 ㉠
  const [off, bz] = await Promise.all(kids);
  ok(!off.err && off.sf !== 'cook' && J(off.first.m) === J(plain) && off.first.warn && !off.first.pick && J(off.pickDish) === '{"spoiled":1}' && J(off.pickRaw) === '{"spoiled":2,"fresh":3}' && /T2449_GRILL_LOT \? \{ grillLot: 1 \} : null/.test(ZSRC), '⑤ 되돌림 = 종전 말 · 종전 쪽지 · 서버도 앞에서부터', J(off));
  const W = again(LOB); ok(again6(W), '⑥ 안 고프면 새 부탁부터 · 배고픔 · 굽는 중 · 나간 줄은 종전 차례', J(W));
  if (process.env.T2449_TABLE) console.log(J(R));

  console.log('\n미끼');
  const swap = (src, a, b) => ({ n: LB.count(src, a), s: src.replace(a, () => b) });
  ok(!bz.err && bz.sf === 'cook' && J(bz.dish) !== '{"fresh":3}', '미끼 ㉠ 서버가 고름을 안 봄 → ① 빨강 — 바꾼 자리 1곳', J(bz.dish || bz));
  const b2 = swap(PANEL, "if (l) { m.lotDay = l.day;", "if (false) { m.lotDay = l.day;"), r2 = b2.n === 1 ? await play(screen(LOB, b2.s, ON, T), BAGS['상함3·성함3']) : null;
  ok(!!r2 && r2.n > 0 && !t1(r2), '미끼 ㉡ 단추가 묶음을 안 실음 → ① 빨강 — 바꾼 자리 1곳', `${b2.n} ${r2 && J(r2.dish)}`);
  const b3 = swap(LOB, "if (l && l.stage !== 'spoiled') { a += +l.n || 0;", "if (l) { a += +l.n || 0;"), r3 = b3.n === 1 ? same(b3.s) : null;
  ok(!!r3 && r3.bad.length > 0, '미끼 ㉢ 상한 것도 구울 수로 셈 → ③ 빨강 — 바꾼 자리 1곳', `${b3.n} ${r3 && J(r3.bad)}`);
  const b4 = swap(LOB, "(((I.bodyNeed || {}).hunger) | 0) >= 1 || I.cookJob || I.lineOut) return null;", "I.cookJob || I.lineOut) return null;"), r4 = b4.n === 1 ? again(b4.s) : null;
  ok(!!r4 && !again6(r4) && Object.values(r4).some((r) => r.busy.hungry[1] === AGAIN), '미끼 ㉣ 배고파도 부탁부터 → ⑥ 빨강 — 바꾼 자리 1곳', `${b4.n}`);
  const b5 = swap(LOB, '      p = onbAskSoon(I, s, p) || p;', ''), r5 = b5.n === 1 ? again(b5.s) : null;
  ok(!!r5 && !again6(r5) && STOCK.test(r5.guest.go), '미끼 ㉤ 듣기를 모으기 뒤에 둠 → ⑥ 빨강 — 바꾼 자리 1곳', `${b5.n} ${r5 && r5.guest.go}`);
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e && e.stack); process.exit(1); });
