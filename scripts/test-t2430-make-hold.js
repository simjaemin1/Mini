#!/usr/bin/env node
// @regress
// @bait 3
// === scripts/test-t2430-make-hold.js — 「무거운 짐 내려놓기」가 지금 만들 것의 재료를 버리게 하지 않는다 (T2430) ===
// ★왜 [지시 T2430] 가을 어촌1 손님이 「곡괭이 만들기 — 재료가 다 있습니다」에서 「돌 6개 내려놓기」를 눌러 곡괭이에 쓸 돌을 버리고, 다시 캐고 버리기를 되풀이했다. 도구 칸은 재료를 `use` 로 안 싣고 `step`(만들 것 이름)으로만 알린다.
// 클라(vm · 제품 글자 · 칸은 진짜 셈 함수가 낸 것 · 레시피 · 단계 · kg 은 서버 표):
//   ① 표 — 재료를 쓰는 칸마다: 짐 한도를 넘었을 때 내려놓기 단추를 누른 뒤에도 그 칸(과 그것이 들어갈 것)의 재료가 남나
//   ② 재료가 다 있는 만들기 칸은 내려놓기가 안 끊음(만드는 것이 먼저) · 만들고 나면 단추 없음
//   ③ 되풀이 — 칸대로만 하는 손님(캐기 · 내려놓기 · 만들기)이 곡괭이를 만들고 끝남
//   ④ 재료를 넘긴 몫은 종전대로 내려놓음(삯 돌 640) · 만들 재료는 터 값에 더함 · 배고픔 걸음에서도 다음 칸의 재료는 남김 · 터 재료는 종전대로(T2421)
//   ⑤ 짐 줄(가장 무거운 것)도 재료를 뺀 것에서 고름
// 미끼: ㉠ 만들 재료를 안 셈 → ① ③ · ㉡ 들어갈 것(from)을 안 셈 → ① · ㉢ 만들기 칸도 끊음 → ②
// `--table [70-lobby.js 길]` = ① 의 표만(보고용 · 옛 코드에 대 보기)
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8'), J = JSON.stringify;
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const KG = require(path.join(ROOT, 'server/weights.js')).kgOf, HS = require(path.join(ROOT, 'server/hut-stages.js')), CT = require(path.join(ROOT, 'server/stone-uses.js')).CRUDE_TOOLS, ZSRC = rd('server/zone.js');
const costOf = (k) => vm.runInNewContext(`(${(new RegExp(`\\n  ${k}: +\\{[^\\n]*cost: (\\{[^}]*\\})`).exec(ZSRC) || [])[1]})`);
const RC = { axe: { cost: costOf('axe') }, pickaxe: { cost: costOf('pickaxe') }, crude_rod: { cost: { twig: CT.crude_axe.cost.twig, fiber: CT.crude_axe.cost.fiber } } };
for (const k of Object.keys(CT)) RC[k] = { cost: CT[k].cost };
const TC = { bare: { twig: ['berry_bush'], fiber: ['berry_bush'], pebble: ['rock'] }, via: { wood: { verb: 'chop', res: 'tree' }, stone: { verb: 'quarry', res: 'rock' } },
  verbs: { chop: { ok: ['axe', 'crude_axe'], make: 'crude_axe', act: '나무를 벨' }, quarry: { ok: ['pickaxe', 'crude_pick'], make: 'crude_pick', act: '돌을 캘' }, fish: { ok: ['crude_rod'], make: 'crude_rod', act: '낚시를 할' } } };
const KO = { axe: '도끼', stone: '돌', wood: '나무', twig: '잔가지', fiber: '풀', pebble: '자갈', rock: '바위', tree: '나무', pickaxe: '곡괭이', crude_pick: '조잡한 돌괭이', crude_axe: '조잡한 돌도끼', crude_rod: '막대 낚싯대', pillar: '기둥', rafter: '서까래', thatch: '이엉', ore_copper: '구리 광석' };
const HUTR = {}; for (const [k, r] of Object.entries(HS.HUT_RECIPES)) HUTR[k] = { from: r.from, to: r.to, tool: r.requiresTool || null };   // 서버 `_t1392Cfg` 의 그 꼴
const W = {}; for (const k of ['stone', 'wood', 'twig', 'fiber', 'pebble', 'pillar', 'rafter', 'thatch']) W[k] = KG(k);
const COST = { wood: 12, stone: 8 }, CAP = 25, RESTS = [5, 12, 20, 24], me = { x: 32016, y: 32016 };   // RESTS = 재료 말고 진 것(도구 · 옷 · 먹을 것) kg — 많이 질수록 더 내려놓으라 한다
const LSRC = rd('public/client/70-lobby.js'), VV = rd('public/client/52-v-village-view.js'), v0 = VV.indexOf('function vvJosa('), VVJ = VV.slice(v0, VV.indexOf('\n}\n', v0) + 3);
const mv = (kg) => { const P = [[1, 1], [1.15, 0.95], [1.5, 0.8], [2, 0.6], [3, 0.4]], x = kg / CAP; if (x <= 1) return 1; for (let i = 1; i < P.length; i++) if (x <= P[i][0]) return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * (x - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return 0.4; };

function client(src) {
  const X = { console, Math, JSON, Map, Set, WeakMap, Date, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'z', localStorage: { getItem: () => null, setItem() {} } };
  vm.createContext(X); vm.runInContext(src, X, { filename: 'public/client/70-lobby.js' }); vm.runInContext(VVJ, X);
  const T = { a: { id: 'a', type: 'crude_axe', d: 9 }, p: { id: 'p', type: 'crude_pick', d: 9 } };
  const I = (bag, o, rest) => { const kg = (rest == null ? 12 : rest) + Object.keys(bag).reduce((s, k) => s + bag[k] * W[k], 0); return Object.assign({ me, off: { x: 0, y: 0 }, itemKo: (k) => KO[k] || k, weights: W, bag, carry: { kg, cap: CAP, mv: mv(kg) }, foodFx: {}, toolCfg: TC, recipes: RC, bldRecipes: { fire: { _buildType: 'campfire', wood: 3 } }, firstLot: { stages: { small: HS.SMALL_STAGES, big: HS.HUT_STAGES }, recipes: HUTR }, nearRes: () => null, anchor: () => null, tools: [], held: null, state: { vid: 1 } }, o); };
  const call = (f, ...a) => { a.forEach((x, i) => { X[`__${i}`] = x; }); return vm.runInContext(`${f}(${a.map((_, i) => `__${i}`).join(',')})`, X); }, K = (k) => ({ k });
  const ore = (i) => call('onbOreStep', i, K, 'ore_copper', '구리 광석 1개를 구해 오면 됩니다. ', { stage: 'quest', item: '마을 부탁 — 구리 광석 1개', qItem: 'ore_copper', qVid: 1 });
  const need = (n) => (i) => call('onbToolPlan', Object.assign({}, i, { need: n })), fire = (i) => call('onbFirePlan', i, K), claim = (i) => call('onbClaimFetch', i, K, COST), home = (i) => call('onbHomePlan', i, K, true);
  const pack = (i, p) => { const q = call('onbPayPack', i, p); return q.btn === 'drop' ? q.dropLot : null; };
  return { X, I, T, call, ore, need, fire, claim, home, pack };
}
// 칸 표 — [이름, 칸 셈, 가방, 입력 덧, 그 칸과 바로 다음에 드는 재료, 칸 이름 · 글에 나올 말]
const P = RC.pickaxe.cost, plus = (a, b) => { const o = Object.assign({}, a); for (const k of Object.keys(b)) o[k] = (o[k] || 0) + b[k]; return o; };
const both = (C) => ({ tools: [C.T.a, C.T.p], held: 'p' }), axe = (C) => ({ tools: [C.T.a], held: 'a' }), lotOk = (f) => (C) => Object.assign(f ? f(C) : {}, { state: { vid: 1, lotOk: true }, firstJoin: { cost: COST } }), site = (n) => (C) => Object.assign(both(C), { mySite: { small: true, stage: n, near: true, x: me.x, y: me.y } });
const ROWS = [
  ['곡괭이 만들기(재료 다 있음)', 'ore', { wood: 3, stone: 8 }, both, P, /재료가 다 있습니다/],
  ['곡괭이에 쓸 돌 캐기', 'ore', { wood: 9, stone: 1 }, both, P, /바위 곁에서/],
  ['곡괭이에 쓸 나무 베기', 'ore', { stone: 9 }, axe, P, /나무 곁에서/],
  ['돌도끼 재료 줍기(곡괭이 나무 몫)', 'ore', { stone: 9 }, null, plus(P, CT.crude_axe.cost), /곡괭이에 나무가/],
  ['돌도끼 만들기(곡괭이 나무 몫)', 'ore', { stone: 9, pebble: 2, twig: 1, fiber: 2 }, null, plus(P, CT.crude_axe.cost), /재료가 다 있습니다/],
  ['돌도끼 손에 들기(곡괭이 나무 몫)', 'ore', { stone: 9 }, (C) => ({ tools: [C.T.a] }), P, /손에 들어야/],
  ['돌괭이 재료 줍기(곡괭이 돌 몫)', 'ore', { wood: 10, stone: 1 }, axe, plus(P, CT.crude_pick.cost), /곡괭이에 돌이/],
  ['낚싯대 재료 줍기', 'rod', { wood: 10, twig: 1 }, both, RC.crude_rod.cost, /막대 낚싯대/],
  ['낚싯대 만들기(재료 다 있음)', 'rod', { wood: 10, twig: 1, fiber: 2 }, both, RC.crude_rod.cost, /재료가 다 있습니다/],
  ['모닥불 피우기(재료 다 있음)', 'fire', { wood: 10 }, both, { wood: 3 }, /모닥불/],
  ['모닥불 나무 베기', 'fire', { wood: 2, stone: 9 }, axe, { wood: 3 }, /모닥불/],
  ['터에 쓸 나무 모으기', 'claim', { wood: 9, stone: 8 }, lotOk(axe), COST, /터를 잡으려면/],
  ['터에 쓸 돌 모으기', 'claim', { wood: 12, stone: 7 }, lotOk(both), COST, /터를 잡으려면/],
  ['터에 쓸 나무 — 돌도끼 재료 줍기', 'claim', { stone: 12 }, lotOk(null), plus(COST, CT.crude_axe.cost), /터를 잡으려면/],
  ['움집 곡괭이 만들기(재료 다 있음)', 'home', { wood: 3, stone: 8 }, both, P, /곡괭이/],
  ['움집 기둥 만들기', 'home', { wood: 9 }, (C) => Object.assign(site(1)(C), { tools: [{ id: 'x', type: 'axe', d: 9 }], held: 'x' }), { wood: 6 }, /기둥/],
  ['움집 도끼 만들기(기둥 몫)', 'home', { wood: 9, stone: 7 }, (C) => Object.assign(site(1)(C), { tools: [C.T.p], held: 'p' }), RC.axe.cost, /도끼/],
  ['움집 기둥 세우기', 'home', { pillar: 4 }, site(1), { pillar: 2 }, /기둥/],
];
function table(src) {
  const C = client(src);
  return ROWS.map(([name, fn, bag, o, mat, re]) => {
    const r = { name, bag, plan: true, txt: '', ds: [], lost: [] };
    for (const rest of RESTS) {
      const i = C.I(bag, o ? o(C) : {}, rest), p = fn === 'rod' ? C.need({ verb: 'fish' })(i) : C[fn](i), d = p ? C.pack(i, p) : null, left = Object.assign({}, bag);
      r.txt = p ? [p.item].concat((p.guide || []).map((q) => (q && q.k ? `[${q.k}]` : q))).join('') : ''; r.plan = r.plan && !!p && re.test(r.txt);
      if (d) left[d.item] -= d.n;
      r.ds.push(d); for (const k of Object.keys(mat)) if (left[k] < Math.min(bag[k] || 0, mat[k]) && r.lost.indexOf(k) < 0) r.lost.push(k);
    }
    return r;
  });
}
if (process.argv[2] === '--table') {
  for (const r of table(process.argv[3] ? fs.readFileSync(process.argv[3], 'utf8') : LSRC)) console.log(`| ${r.name} | ${Object.keys(r.bag).map((k) => `${KO[k]} ${r.bag[k]}`).join(' · ')} | ${r.ds.map((d) => (d ? `${KO[d.item]} ${d.n}` : '없음')).join(' / ')} | ${r.lost.length ? `버림(${r.lost.map((k) => KO[k]).join(' · ')})` : '남음'} |${r.plan ? '' : ' ★칸이 다름 ' + r.txt}`);
  process.exit(0);
}
// 칸대로만 하는 손님 — 만들기 칸이면 만들고 · 단추가 있으면 누르고 · 바위 칸이면 한 번에 셋씩 캔다 → 걸음 줄
function loop(src) {
  const C = client(src), bag = { wood: 3, stone: 1 }, out = [], tools = both(C).tools.slice();
  for (let n = 0; n < 40; n++) {
    const i = C.I(Object.assign({}, bag), { tools, held: 'p' }), p = C.ore(i); if (!p || !p.step) { out.push('끝'); break; }
    const d = C.pack(i, p);
    if (d) { bag[d.item] -= d.n; out.push(`버림 ${d.item} ${d.n}`); } else if (p.step.do === 'craft') { for (const k of Object.keys(P)) bag[k] -= P[k]; tools.push({ id: 'k', type: 'pickaxe', d: 9 }); out.push('만듦'); break; } else { bag.stone += 6; out.push('캠'); }
  }
  return { out, bag, drops: out.filter((x) => /^버림/.test(x)).length };
}

const A = table(LSRC), C = client(LSRC);
ok(A.every((r) => r.plan), `① 칸 ${A.length} — 재려던 칸이 섬`, A.filter((r) => !r.plan).map((r) => `${r.name}: ${r.txt}`).join(' / '));
ok(A.every((r) => !r.lost.length), '① 내려놓기 단추를 눌러도 그 칸과 바로 다음에 드는 재료는 남음', A.filter((r) => r.lost.length).map((r) => `${r.name} ${J(r.ds)}`).join(' / '));
{ const crafts = A.filter((r) => /재료가 다 있습니다/.test(r.txt)), i = C.I({ stone: 3 }, { tools: both(C).tools.concat([{ id: 'k', type: 'pickaxe', d: 9 }]), held: 'k' });
  ok(crafts.length === 3 && crafts.every((r) => r.ds.every((d) => d === null)) && C.pack(i, { stage: 'quest', item: '', guide: [] }) === null, '② 재료가 다 있는 만들기 칸은 안 끊음 · 만들고 나면 단추 없음', crafts.map((r) => r.name).join(' · ')); }
const L = loop(LSRC); ok(L.out[L.out.length - 1] === '만듦' && L.drops === 0, '③ 칸대로만 해도 곡괭이가 만들어짐 · 버림 0', J(L.out));
{ const o = both(C), big = C.I({ wood: 2, stone: 641 }, o), d1 = C.pack(big, C.ore(big));
  const li = C.I({ wood: 2, stone: 30 }, Object.assign({}, o, { state: { vid: 1, lotOk: true }, firstJoin: { cost: COST } })), d2 = C.pack(li, C.need({ tool: 'pickaxe' })(li));
  ok(d1 && d1.item === 'stone' && d1.n >= 630 && 641 - d1.n >= P.stone, '④ 넘긴 돌은 내려놓음', J(d1));
  ok(J(d2) === J({ item: 'stone', n: 30 - 8 - 5 }), '④ 터 값 8 + 곡괭이 5 를 남김', J(d2)); }
{ const eat = { stage: 'eat', body: 'hunger', item: '물고기 낚기', guide: ['배가 고픕니다.'] };
  C.X.__next = null; const bi = (o) => C.I({ stone: 12 }, Object.assign({}, both(C), { bodyNeed: { hunger: 2 }, need: { tool: 'pickaxe' } }, o)), d = C.pack(bi(), eat), plain = C.pack(bi({ need: null }), eat);
  const lot = C.I({ wood: 12, stone: 8 }, { state: { vid: 1, lotOk: true }, firstJoin: { cost: COST }, bodyNeed: { hunger: 2 } }), dl = C.pack(lot, eat);
  ok(J(d) === J({ item: 'stone', n: 7 }) && J(plain) === J({ item: 'stone', n: 9 }) && dl && dl.item === 'wood' && dl.back === true, '④ 배고픔 걸음 — 이어 만들 곡괭이 돌 다섯은 남김 · 이을 것이 없으면 종전 · 터 재료는 종전대로 내려놓고 돌아오기', J([d, plain, dl])); }
{ const i = C.I({ stone: 14, wood: 8 }, both(C)), p = C.ore(i), h = C.call('onbCarryHeavy', i, p); ok(h && h.k === 'stone' && h.n === 9, '⑤ 짐 줄의 가장 무거운 것 — 곡괭이에 쓸 다섯을 뺀 돌 아홉', J(h)); }

console.log('\n미끼');
const s1 = LB.swap(LSRC, '+ (onbMakeUse(I, p)[top.k] | 0);', ';'), s2 = LB.swap(LSRC, 'add(st.from);', ''), s3 = LB.swap(LSRC, "if (p.step && p.step.do === 'craft') return p;", '');
const b1 = table(s1.src).filter((r) => r.lost.length), b2 = table(s2.src).filter((r) => r.lost.length), b3 = table(s3.src).filter((r) => /재료가 다 있습니다/.test(r.txt) && r.ds.some(Boolean));
ok(s1.n === 1 && b1.length > 0, '미끼 ㉠ 만들 재료를 안 셈 → ① 빨강 — 바꾼 자리 1곳', b1.map((r) => r.name).join(' · '));
ok(s2.n === 1 && b2.length > 0, '미끼 ㉡ 들어갈 것을 안 셈 → ① 빨강 — 바꾼 자리 1곳', b2.map((r) => r.name).join(' · '));
ok(s3.n === 1 && b3.length > 0, '미끼 ㉢ 만들기 칸도 끊음 → ② 빨강 — 바꾼 자리 1곳', b3.map((r) => r.name).join(' · '));
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
