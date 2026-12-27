#!/usr/bin/env node
// @regress
// @bait 4
// === scripts/test-t2407-ore-part.js — 하나 무게에 못 미친 광석 몫을 말한다 · 여러 날 걸리는 광석 부탁은 맨 뒤 (T2407) ===
// ★왜 [지시 T2407 · 보고/T2405 3절] 가을 어촌1 이 부탁받은 구리 3.07 kg 을 캐고도 「광석은 나오지 않았습니다」만 들었다(3.5 kg 밑은 0개 · 남은 몫은 화면 어디에도 없음) ·
//   광산5 는 「여러 날 걸리는 부탁입니다」라면서 60분 내내 덩이마다 0.3 % 인 금을 캤다.
// 진짜 존(아이 · 마을 없는 새 세계):
//   ① `trySortOre` — 구리 3.07 kg → 0개 · 「구리 광석 3.0kg을 모아 두었습니다」 · 이어 0.5 kg → 1개 · 맥석만이면 종전 「나오지 않았습니다」 · 3.46 은 3.4 로 버림(3.5 라 하지 않음) · 철 = 정광
//   ② 짐 줄(`carry.orePart`) = 장부(`oreCarry`) 그대로 · 아직 안 가려낸 덩이의 정체는 안 실림 · 모인 것이 없으면 칸 없음
//   ③ 몸 저장 → 되읽기(`serializeBody` → JSON → `parseBody`)에서 모인 몫이 그대로
//   ④ 첫 하나까지 광석 든 덩이 수 = 진짜 덩이 추첨(`mineChunkRoll`) 4만 번과 2 % 안(모인 몫 0 · 1.2 · 3.1 kg · 레벨 0 · 6)
//   ⑤ 끔(`T2407_ORE_PART=0`) = 종전 글 · 칸 없음
// 클라 칸(vm · 제품 글자):
//   ⑥ 모인 몫을 말하고 낱개가 돼야 낸다고 같이 말함 · 모인 구리(첫 하나 분이 짧음)가 앞 · 가려낸 금을 하나 가졌으면 남은 수에서 뺌
//   ⑦ 여러 날짜리뿐이면 먹을 것 → 마을 창 → 마을 재료 → 이웃 마을 부탁 → 그 부탁(「여러 날」이 맨 앞) · ★[T2414] 60분 안이어도 빈터가 없으면 같은 차례
//   ⑧ 이웃 마을 부탁을 먼저 채운(첫 의뢰 지남) 빈터 없는 손님도 같은 차례 · 다녀오기 · 돌아가는 글 · 빈터가 열리면 빈터로
//   ⑨ 짐 줄 밑 · 가방의 한 줄
// 미끼: ㉠ 알림이 모인 몫을 뺌 → ① · ㉡ 기대가 내림을 안 셈 → ④ · ㉢ 여러 날짜리를 뒤로 안 미룸 → ⑦ · ㉣ 첫 하나 분을 안 읽음 → ⑥
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), vm = require('vm'), { spawn } = require('child_process');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8'), J = JSON.stringify;
const ZB = {
  say: ["T2407_ORE_PART ? _t2407Text(player, _t2407K, got) : ''", "''"],
  floor: ['if (q < 1e-6) break; e += q;', 'break;'],
};

if (process.env.T2407_CHILD) {
  const mode = process.env.T2407_CHILD, TMP = path.join(require('./lib-tmp').dir('t2407'), `w-${mode}-${process.pid}.db`);
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(46107)), DB_PATH: TMP, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', LATENCY_MS: '0', FISH_TICK_MS: '999000' });
  if (mode === 'off') process.env.T2407_ORE_PART = '0'; else delete process.env.T2407_ORE_PART;
  let baitN = 0;
  const M = require('module'), c0 = M.prototype._compile, zf = path.join(ROOT, 'server', 'zone.js');   // 존 글자 끝에 함수를 내는 줄만 더한다(제품 0줄)
  M.prototype._compile = function (src, f) { if (f === zf) { if (ZB[mode]) { const r = LB.swap(src, ZB[mode][0], ZB[mode][1]); baitN = r.n; src = r.src; } src += '\nmodule.exports.__t2407 = { sort: trySortOre, save: serializeBody, read: parseBody, first: _t2407First, carry: _t2407Carry };\n'; } return c0.call(this, src, f); };
  console.log = console.warn = console.error = () => {};
  const T = require(zf).__t2407, S = require(path.join(ROOT, 'server/specialty.js')), R = require(path.join(ROOT, 'server/seed-rand.js'));
  const got = [], man = (led, carry) => ({ pid: 't', playerId: 'anon_t', name: 't', ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) }, x: 1000, y: 1000, inventory: { ore_chunk: Object.values(led).reduce((a, b) => a + b, 0) }, equipment: [], equipSlots: {}, toolItems: [], oreLedger: Object.assign({}, led), oreCarry: Object.assign({}, carry), craftSkill: {}, hunger: 100, thirst: 100, persistent: false });
  const sort = (p, led) => { if (led) { p.oreLedger = Object.assign({}, led); p.inventory.ore_chunk = Object.values(led).reduce((a, b) => a + b, 0); } const n = got.length; T.sort(p); return got.slice(n).filter((m) => m.type === 'notice').map((m) => m.text).join(' '); };
  const o = { baitN }, p = man({ copper: 3.07 });
  o.hid = T.carry(p).orePart || null;   // 가려내기 전
  o.a = [sort(p), p.inventory.copper || 0, p.oreCarry.copper, T.carry(p).orePart, T.carry(p).oreOne];
  o.kept = ((T.read(T.save(p)) || {}).oreCarry || {}).copper;
  o.b = [sort(p, { copper: 1 }), p.inventory.copper || 0, p.oreCarry.copper];
  o.c = sort(man({ stone: 7 })); o.d = sort(man({ gold: 3.46 })); o.e = sort(man({ iron: 2 })); { const q = man({ copper: 3.52 }); o.f = [sort(q), 'orePart' in T.carry(q)]; } o.none = 'orePart' in T.carry(man({}));
  const q = R.seedRand(R.seedOf(2407, 1)), cnt = (mu, have) => { let n = 0; for (let i = 0; i < 40000; i++) { let kg = have; do { kg += S.mineChunkRoll(mu, q); n++; } while (kg < S.CHUNK_KG); } return n / 40000; };
  o.first = [[0, 0], [1.2, 0], [3.1, 0], [0, 6]].map(([have, lvl]) => { const g = man({}, { gold: have }); let xp = 0; while (S.mineLevelF(xp) < lvl) xp += 1; g.craftSkill.mining = xp; return [have, lvl, +T.first(g, 'ore_gold').toFixed(3), +cnt(S.mineChunkKg(S.mineLevelF(xp)), have).toFixed(3)]; });
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.stdout.write('@@' + J(o) + '\n'); process.exit(0);
}

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const run = (mode) => new Promise((res) => {
  const c = spawn(process.execPath, ['--experimental-sqlite', __filename], { cwd: ROOT, env: Object.assign({}, process.env, { T2407_CHILD: mode }) }); let o = '', e = '';
  c.stdout.on('data', (b) => { o += b; }); c.stderr.on('data', (b) => { e += b; });
  c.on('close', () => { const l = o.split('\n').find((x) => x.startsWith('@@')); res(l ? JSON.parse(l.slice(2)) : { err: e.slice(-400) }); });
});
const LSRC = rd('public/client/70-lobby.js'), cut = (s, a, b) => { const i = s.indexOf(a); return i < 0 ? '' : s.slice(i, s.indexOf(b, i) + b.length); };
const VVJ = cut(rd('public/client/52-v-village-view.js'), 'function vvJosa(', '\n}\n');

function client(src) {
  const me = { x: 32016, y: 32016 }, CLK = { t: 1e6 };
  const X = { console, Math, JSON, Map, Set, WeakMap, Date: class extends Date { static now() { return CLK.t; } }, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'z', myAbsPredicted: { x: me.x, y: me.y },
    localStorage: { getItem: () => null, setItem() {} }, sendPrimary() {}, myPlayerId: 'me', CL_BUILDING_SIZE: 32, isTerrainBlockedAtAbs: () => false, isWaterAtAbs: () => false };
  vm.createContext(X); vm.runInContext(src, X, { filename: 'public/client/70-lobby.js' }); vm.runInContext(VVJ, X); vm.runInContext(rd('public/water-e.js'), X);
  const KO = { wood: '나무', stone: '돌', tree: '나무', rock: '바위', food: '곡식', ore_gold: '금 광석', ore_copper: '구리 광석', ore_lead: '납 광석', gold: '금', pickaxe: '곡괭이', twig: '잔가지' };
  const TC = { bare: {}, via: { wood: { verb: 'chop', res: 'tree' }, stone: { verb: 'mine', res: 'rock' } }, verbs: { chop: { ok: ['axe', 'pickaxe'], make: 'crude_axe', act: '나무를 벨' }, mine: { ok: ['pickaxe'], make: 'crude_pickaxe', act: '돌을 캘' } } };
  const V = { 1: { x: me.x, y: me.y, name: '가' }, 2: { x: me.x + 400 * 32, y: me.y, name: '나' } };
  const ore = (item, n, give) => ({ item, remain: n || 1, qty: n || 1, rewQty: 3, give: give || [item] }), W = (one, first) => ({ steps: 1, walk: 0, one, first, dug: 0 });
  const NBR = [{ vid: 2, name: '나', dir: '동쪽', steps: 480, min: 4, way: true, ago: 1, item: 'wood', qty: 5, rewItem: 'food', rewQty: 30, rewN: 30, give: ['wood'] }], LK = [{ name: '곳간', item: '나무', left: 6, ids: ['wood'] }];
  const mk = (o) => { const B = { 1: { rows: o.home, nbr: o.nbr || [], at: 10 }, 2: o.there ? { rows: o.there, nbr: [], at: CLK.t } : null };
    return Object.assign({ state: Object.assign({ vid: 1, contrib: 0, need: 3 }, o.state), greet: { vid: 1, lines: ['', '', ''], quest: { item: o.home[0].item, remain: 1 } }, nearVid: o.near === undefined ? 1 : o.near, me, off: { x: 0, y: 0 }, anchor: (v) => V[v] || null, itemKo: (k) => KO[k] || k, words: () => '남쪽', wordsCell: 32, wordsNear: 1, toolCfg: TC, recipes: { pickaxe: { cost: { wood: 3, stone: 5 } } }, bldRecipes: {}, cookRecipes: {}, foodFx: { food: { hunger: 40 } },
      bodyNeed: { thirst: 0, hunger: 0, cold: 0 }, hunger: 60, bag: Object.assign({ food: 3 }, o.bag), nearRes: (t) => ({ x: me.x + 320, y: me.y, d: 320, type: t[0] }), boardFood: () => null, fishWater: () => null, winterOff: false, day: true, homeOwn: false, vvOpenFor: 1, tools: [{ id: 'p', type: 'pickaxe', d: 9 }, { id: 'a', type: 'axe', d: 9 }], held: 'p', orePart: o.part || null, oreOne: 3.5,
      boards: (v) => B[v] || null, reach: (k, it) => (k === 'ores' ? { ok: true, item: it, list: o.list } : k === 'trip' ? { ok: true, item: it, dir: '남쪽', steps: 321, around: true } : k === 'vein' ? { ok: true, item: it, dir: '남쪽', steps: 12, around: false } : null), vvLack: o.lack || [], vvNeed: null }, o.I || {}); };
  const mem = () => vm.runInContext('({ matOn: onbMatOn, trip: onbTrip, tripNo: onbTripNo, tripAt: onbTripAt })', X), reset = () => vm.runInContext('onbMatOn = false; onbTrip = null; onbTripAt = 0;', X);
  const go = (o) => { X.__I = Object.assign(mk(o), mem()); CLK.t += 1000; const p = vm.runInContext('(() => { const p = onbNextPlan(__I); onbIdleNote(p, __I); return p; })()', X) || {}; return { i: p.item, k: p.qItem, stage: p.stage, t: (p.guide || []).map((q) => (q && q.k ? `[${q.k}]` : q)).join('') }; };
  const one = (o) => { reset(); return go(o); };
  const G = [ore('ore_gold', 1, ['ore_gold', 'gold'])], GL = { ore_gold: W(300, 450) }, far = { home: G, list: GL }, r = {};
  // ⑥
  r.part = one({ home: [ore('ore_copper')], list: { ore_copper: W(6.8, 6.8) }, part: [{ k: 'ore_copper', ko: '구리 광석', kg: 3.07, txt: '3.0kg' }] }).t;
  r.pick = [one({ home: [ore('ore_lead'), ore('ore_copper')], list: { ore_lead: W(6, 9), ore_copper: W(6.8, 6.8) } }).k, one({ home: [ore('ore_lead'), ore('ore_copper')], list: { ore_lead: W(6, 9), ore_copper: W(6.8, 10.2) } }).k];
  r.have = one({ home: [ore('ore_gold', 2, ['ore_gold', 'gold'])], list: { ore_gold: W(30, 45) }, bag: { gold: 1 } }).t;   // 하나 남음 45분 ≤ 60 (둘이면 75 = 「여러 날」)
  // ⑦
  const HG = { bag: { food: 0 }, I: { recipes: { pickaxe: { cost: { wood: 3 } }, crude_rod: { label: '막대 낚싯대', cost: { twig: 2 } } }, fishWater: () => ({ adj: true }), tools: [{ id: 'r', type: 'crude_rod', d: 9 }], held: 'r', hunger: 46, bodyNeed: { thirst: 0, hunger: 1, cold: 0 }, fed: true, cookRecipes: { gm: { label: '구운 피라미', forItem: 'minnow', cost: { minnow: 1 } } }, foodFx: { food: { hunger: 40 }, gm: { hunger: 3 } }, myFire: { x: me.x, y: me.y, lit: true, hrs: 9 }, cookHere: true, reach: (k, it) => (k === 'ores' ? { ok: true, item: it, list: GL } : k === 'food' ? { ok: false } : null) } };   // ★[T2414] 배고플 때만 먹을 것이 앞(안 고프면 문 여는 길 먼저)
  r.ord = [one(Object.assign({ nbr: NBR, lack: LK }, far, HG)).i, one(Object.assign({ nbr: NBR, lack: LK }, far, { I: { vvOpenFor: null } })).i, one(Object.assign({ nbr: NBR, lack: LK }, far)).i, one(Object.assign({ nbr: NBR }, far)).i, one(far).k];
  r.last = one(far).t; r.none = one({ home: G, list: { ore_gold: null }, nbr: NBR }).i; r.near = one({ home: G, list: { ore_gold: W(30, 45) }, nbr: NBR, lack: LK }).i;
  // ⑧ 떠나기 → 길 → 그 마을 판 → 채움(첫 의뢰 지남) → 돌아가기 → 다시 제 마을
  reset(); const F = { state: { firstDone: true, contrib: 1 } }, TW = [{ item: 'wood', remain: 5, qty: 5, rewQty: 30, rewN: 30, give: ['wood'] }];
  r.tour = [go(Object.assign({ nbr: NBR }, far)), go(Object.assign({ nbr: NBR, near: null }, far)), go(Object.assign({ nbr: NBR, near: 2, there: TW }, far)), go(Object.assign({ nbr: NBR, near: 2, there: TW, bag: { wood: 5 } }, far)), go(Object.assign({ near: 2, there: [] }, far, F)), go(Object.assign({ near: null, there: [] }, far, F))].map((q) => q.i).concat(go(Object.assign({ near: null, there: [] }, far, F)).t);
  r.again = [one(Object.assign({ lack: LK }, far, F)).i, one(Object.assign({}, far, F)).k, one(Object.assign({ nbr: NBR }, far, { state: { firstDone: true, contrib: 3, lotOk: true, lot: { x: 0, y: 0, r: 5 } } })).stage];
  return r;
}
const hud = (carry) => vm.runInNewContext(`${cut(rd('public/client/44-h-hud.js'), 'function orePartTxt(', '\n  }\n')} orePartTxt()`, { myCarry: carry });
const T = {
  a: (o) => !!o.a && o.a[1] === 0 && o.a[2] === 3.07 && /골라 구리 광석 3\.0kg을 모아 두었습니다\. 같은 광석이 3\.5kg 모여야 1개가 됩니다\./.test(o.a[0]) && !/나오지 않았습니다/.test(o.a[0]) && o.b[1] === 1 && /구리 1을\(를\) 얻었습니다\. 구리 광석 0\.5kg을 모아 두었습니다/.test(o.b[0]),
  first: (o) => Array.isArray(o.first) && o.first.length === 4 && o.first.every(([, , f, m]) => Math.abs(f / m - 1) < 0.02) && o.first[0][2] > 1.45,
  pick: (r) => r.pick.join() === 'ore_copper,ore_lead',
  ord: (r) => /물고기/.test(r.ord[0]) && r.ord[1] === '마을 창 열기' && r.ord[2] === '마을 재료 — 나무 모으기' && r.ord[3] === '이웃 마을 부탁 — 나' && r.ord[4] === 'ore_gold',
};
(async () => {
  const [A, OFF, B1, B2] = await Promise.all(['on', 'off', 'say', 'floor'].map(run)), R = client(LSRC);
  ok(!A.err && T.a(A), '① 구리 3.07 kg → 0개이고 「3.0kg을 모아 두었습니다」 · 1 kg 을 더 가려내면 1개와 0.5 kg', A.err || `${A.a[0]} | ${A.b[0]}`);
  ok(/광석은 나오지 않았습니다/.test(A.c) && /금 광석 3\.4kg을/.test(A.d) && /철 정광 2\.0kg을/.test(A.e), '① 맥석만이면 종전 글 · 3.46 은 3.4 · 철은 정광', [A.c, A.d, A.e].join(' | '));
  ok(/구리 1을\(를\) 얻었습니다\./.test(A.f[0]) && !/모아/.test(A.f[0]) && A.f[1] === false, '① 낱개를 얻고 남은 0.02 kg 은 말하지 않는다', A.f[0]);
  ok(A.hid === null && A.none === false && J(A.a[3]) === J([{ k: 'ore_copper', ko: '구리 광석', kg: 3.07, txt: '3.0kg' }]) && A.a[4] === 3.5, '② 짐 줄 칸 = 장부 그대로 · 안 가려낸 덩이는 안 실림 · 없으면 칸 없음', J(A.a[3]));
  ok(A.kept === 3.07, '③ 몸 저장 → 되읽기에서 그대로', String(A.kept));
  ok(T.first(A), '④ 첫 하나까지 광석 든 덩이 수 = 진짜 추첨(2 % 안) [모인 몫, 레벨, 셈, 추첨]', J(A.first));
  ok(/광석은 나오지 않았습니다/.test(OFF.a[0]) && !OFF.a[3], '⑤ 끔 = 종전 글 · 칸 없음', OFF.a[0]);
  ok(/지금까지 구리 광석 3\.0kg을 모았습니다\. 3\.5kg이 모여 1개가 되어야 낼 수 있습니다\./.test(R.part), '⑥ 칸이 모인 몫을 말하고 낱개가 돼야 낸다고 함', R.part);
  ok(T.pick(R) && /금 광석/.test(R.have) && !/여러 날/.test(R.have), '⑥ 모인 구리가 납보다 앞(모인 것이 없으면 납) · 가려낸 금 하나를 남은 수에서 뺌', `${R.pick.join(' ↔ ')} · ${R.have}`);
  ok(T.ord(R), '⑦ 여러 날짜리뿐 → 배고프면 먹을 것 → 마을 창 → 마을 재료 → 이웃 마을 부탁 → 그 부탁', R.ord.join(' → '));
  ok(/^여러 날 걸리는 부탁입니다\. /.test(R.last) && R.none === '이웃 마을 부탁 — 나' && R.near === '마을 재료 — 나무 모으기', '⑦ 「여러 날」이 맨 앞 · 닿는 광맥이 없어도 뒤로 · ★[T2414] 60분 안이어도 빈터 없는 손님은 문 여는 길 먼저', R.last);
  ok(/이웃 마을 부탁/.test(R.tour[0]) && /나 마을로 가기/.test(R.tour[1]) && /나 부탁/.test(R.tour[2]) && /나 부탁/.test(R.tour[3]) && /가 마을로 돌아가기/.test(R.tour[4]) && /가 마을로 돌아가기/.test(R.tour[5]) && /처음 들어간 마을로 돌아가십시오/.test(R.tour[6]), '⑧ 떠나기 → 가기 → 얻기 → 내기 → 돌아가기', R.tour.join(' → '));
  ok(R.again[0] === '마을 재료 — 나무 모으기' && R.again[1] === 'ore_gold' && R.again[2] === 'lot', '⑧ 첫 의뢰가 지난 뒤에도 같은 차례 · 빈터가 열리면 빈터로', R.again.join(' · '));
  const h = hud({ orePart: A.a && A.a[3], oreOne: 3.5 });
  ok(h === '모아 둔 광석: 구리 광석 3.0kg (같은 광석 3.5kg이면 1개)' && hud({}) === '' && hud(null) === '' && /id="orePartRow"/.test(rd('public/index.html')) && /orePartTxt\(\)/.test(rd('public/client/51-s-side.js')), '⑨ 짐 줄 밑 · 가방의 한 줄', h);

  console.log('\n미끼');
  ok(B1.baitN === 1 && !B1.err && !T.a(B1) && /나오지 않았습니다/.test(B1.a[0]), '미끼 ㉠ 알림이 모인 몫을 뺌 → ① 빨강 — 바꾼 자리 1곳', B1.err || B1.a[0]);
  ok(B2.baitN === 1 && !B2.err && !T.first(B2) && T.a(B2), '미끼 ㉡ 기대가 내림을 안 셈 → ④ 빨강 — 바꾼 자리 1곳', B2.err || J(B2.first));
  const cb = (a, b, f) => { const s = LB.swap(LSRC, a, b); return { n: s.n, red: s.n === 1 && !f(client(s.src)) }; };
  const b3 = cb('const lp = onbDoorFirst(I, K, s, qp, qc);', 'const lp = null;', T.ord), b4 = cb('(q.first >= 0 ? q.first : q.one)', 'q.one', T.pick);
  ok(b3.red, '미끼 ㉢ 여러 날짜리를 뒤로 안 미룸 → ⑦ 빨강 — 바꾼 자리 1곳', `${b3.n}`);
  ok(b4.red, '미끼 ㉣ 첫 하나 분을 안 읽음 → ⑥ 빨강 — 바꾼 자리 1곳', `${b4.n}`);
  console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
