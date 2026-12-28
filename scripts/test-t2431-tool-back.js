#!/usr/bin/env node
// @regress
// @bait 3
// === scripts/test-t2431-tool-back.js — 캐기 앞에 내려놓은 돌 · 나무를 곡괭이가 닳은 뒤 도로 줍게 한다 (T2431) ===
// ★왜 [지시 T2431 · 보고/T2430 7절 1] 캐는 문은 짐 25 kg 안이어야 열리고 곡괭이 재료만 29 kg 이라 칸이 돌 · 나무를 내려놓게 한다. 곡괭이가 닳으면 칸은 그것을 몰라 140걸음 밖 나무부터 다시 베게 했다.
// 클라(vm · 제품 글자 · 광석 칸 `onbOreStep` · 단추 `onbNextPress` 그대로 · 레시피 · kg 은 서버 표):
//   ① 한 바퀴 — 캐기 앞 내려놓기 → 닳음 → 돌아가기 → 모자란 수만 줍기 → 곡괭이 만들기
//   ② 문턱 — 더미까지 + 줍는 초 < 새로 구하는 초일 때만 · 나무가 가까워지면 한 번만 뒤집힘 · 다 못 채우는 더미(돌 4 / 5)는 안 권함 · 어디 있는지 모르는 나무(답 전 · 물음 밖)도 안 권함
//   ③ 나선 뒤 나무 답이 비었다 찼다 해도 안 되돌아섬
//   ④ 잊음 — 10분 · 가 보니 없음(4초) · 걸어서 못 닿음
//   ⑤ 터 재료(`back` · T2421) · 연장 재료 아닌 것은 안 적음 · 더미가 없으면 종전 칸
// 미끼: ㉠ 자리를 안 적음 → ① · ㉡ 걷는 몫을 안 셈 → ② · ㉢ 없는 더미를 안 잊음 → ④
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8'), J = JSON.stringify;
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const KG = require(path.join(ROOT, 'server/weights.js')).kgOf, CT = require(path.join(ROOT, 'server/stone-uses.js')).CRUDE_TOOLS, ZSRC = rd('server/zone.js');
const RC = { pickaxe: { cost: vm.runInNewContext(`(${/\n  pickaxe: +\{[^\n]*cost: (\{[^}]*\})/.exec(ZSRC)[1]})`) } }; for (const k of Object.keys(CT)) RC[k] = { cost: CT[k].cost };
const TC = { bare: { twig: ['berry_bush'], fiber: ['berry_bush'], pebble: ['rock'] }, via: { wood: { verb: 'chop', res: 'tree' }, stone: { verb: 'quarry', res: 'rock' } },
  verbs: { chop: { ok: ['axe', 'crude_axe'], make: 'crude_axe', act: '나무를 벨' }, quarry: { ok: ['pickaxe', 'crude_pick'], make: 'crude_pick', act: '돌을 캘' } } };
const KO = { stone: '돌', wood: '나무', twig: '잔가지', fiber: '풀', pebble: '자갈', rock: '바위', tree: '나무', pickaxe: '곡괭이', crude_pick: '조잡한 돌괭이', crude_axe: '조잡한 돌도끼', ore_copper: '구리 광석' };
const W = {}; for (const k of ['stone', 'wood', 'twig', 'fiber', 'pebble']) W[k] = KG(k);
const LSRC = rd('public/client/70-lobby.js'), VV = rd('public/client/52-v-village-view.js'), v0 = VV.indexOf('function vvJosa('), VVJ = VV.slice(v0, VV.indexOf('\n}\n', v0) + 3);
const S = 32, X0 = 32016, SPS = 2, P = RC.pickaxe.cost, HEAD = '구리 광석 1개를 구해 오면 됩니다. ';
// 손님 하나 — 자리 · 가방 · 든 것 · 둘레(나무 · 바위까지 걸음)
function client(src) {
  const X = { console, Math, JSON, Map, Set, WeakMap, Date: class extends Date { static now() { return X.T; } }, T: 1e12, sent: [], sendPrimary: (m) => X.sent.push(m), myAbsPredicted: { x: X0, y: X0 }, document: { getElementById: () => null }, uiCfg: { nextTool: TC }, window: {}, conns: new Map([['z', { groundItems: new Map() }]]), primaryZoneId: 'z', localStorage: { getItem: () => null, setItem() {} } };
  vm.createContext(X); vm.runInContext(src, X, { filename: 'public/client/70-lobby.js' }); vm.runInContext(VVJ, X);
  const G = X.conns.get('z').groundItems, me = X.myAbsPredicted, call = (f, ...a) => { a.forEach((x, i) => { X[`__${i}`] = x; }); return vm.runInContext(`${f}(${a.map((_, i) => `__${i}`).join(',')})`, X); };
  const O = { bag: {}, pick: true, tree: { ok: true, steps: 140, dir: '북쪽', around: true }, rock: { ok: true, steps: 10, dir: '북쪽' }, pile: null }, crude = [{ id: 'a', type: 'crude_axe', d: 9 }, { id: 'p', type: 'crude_pick', d: 9 }];
  const I = () => { const kg = 12 + Object.keys(O.bag).reduce((s, k) => s + O.bag[k] * (W[k] || 0), 0); return { me: Object.assign({}, me), off: { x: 0, y: 0 }, wordsCell: S, wordsNear: 10, words: () => '북쪽', itemKo: (k) => KO[k] || k, weights: W, bag: O.bag, carry: { kg, cap: 25, rest: 12, mv: kg > 25 ? 0.7 : 1 }, foodFx: {}, toolCfg: TC, recipes: RC, fishPile: { sps: SPS },
    tools: crude.concat(O.pick ? [{ id: 'k', type: 'pickaxe', d: 9 }] : []), held: O.pick ? 'k' : 'a', resVerb: {}, nearRes: () => null,
    reach: (k, item) => (k === 'vein' ? { item, ok: true, here: true, pack: { w: W, max: 25, cap: true } } : k === 'pile' ? (O.pile ? Object.assign({ item }, O.pile) : null) : O[k] || null) }; };
  const step = () => call('onbOreStep', I(), (k) => ({ k }), 'ore_copper', HEAD, { stage: 'quest', item: '마을 부탁 — 구리 광석 1개', qItem: 'ore_copper', qVid: 1 });
  let gid = 0;
  const press = (p) => { const n0 = X.sent.length, L = p.btn === 'drop' ? p.dropLot : p.stashLot; call('onbNextPress', p.btn, JSON.parse(J(L)));
    for (const m of X.sent.slice(n0)) {   // 서버 몫 — 바닥에 놓기 · 줍기
      if (m.type === 'drop_item') { O.bag[m.item] -= m.amount; G.set(`g${++gid}`, { item: m.item, count: m.amount, x: me.x + 6, y: me.y + 12 }); }
      if (m.type === 'pickup_item') { const g = G.get(m.giId); O.bag[g.item] = (O.bag[g.item] || 0) + m.amount; g.count -= m.amount; if (!(g.count > 0)) G.delete(m.giId); } } };
  return { X, O, G, me, call, step, press, move: (n) => { me.x += n * S; } };
}
const say = (p) => (p ? (p.guide || []).map((q) => (q && q.k ? `[${q.k}]` : q)).join('') : ''), isBack = (p) => !!p && p.item === '내려놓은 재료 도로 줍기';
// ① 한 바퀴 — 돌 4 · 나무 3 을 진 채 광맥 위(T2430 뒤 판 52.9분의 가방 꼴) · 돌이 다섯이면 더미가 다 채운다
function round(src, bag) {
  const C = client(src), out = [], K = (p) => out.push(p ? p.item + (p.btnLabel ? ` [${p.btnLabel}]` : '') : '없음'); Object.assign(C.O.bag, bag); C.O.rock = { ok: true, steps: 60, dir: '북쪽' };
  let p = null; for (let i = 0; i < 4; i++) { p = C.step(); K(p); if (!p || p.btn !== 'drop') break; C.press(p); C.move(20); C.X.T += 1000; }
  C.O.pick = false; C.X.T += 200000;
  for (let i = 0; i < 12; i++) { p = C.step(); if (!p) break; if (isBack(p) && !p.btn) { const n = `${p.item} →`; if (out[out.length - 1] !== n) out.push(n); C.me.x += Math.sign(p.target.x - C.me.x) * Math.min(Math.abs(p.target.x - C.me.x), 5 * S); C.X.T += 2500; continue; } K(p); if (p.btn !== 'stash') break; C.press(p); C.X.T += 1000; }
  return { out, C, last: p };
}
const R = round(LSRC, { wood: 3, stone: 5 });
ok(/^마을 부탁 — 구리 광석 1개 \[돌 \d개 내려놓기\]$/.test(R.out[0]) && R.out.includes('내려놓은 재료 도로 줍기 →') && R.out.some((t) => /도로 줍기 \[돌 \d개 줍기\]/.test(t)) && R.last && R.last.item === '곡괭이 만들기' && /재료가 다 있습니다/.test(say(R.last)) && J(R.C.O.bag) === J({ wood: 3, stone: 5 }), '① 내려놓기 → 닳음 → 돌아가 줍기 → 곡괭이 만들기', J(R.out));
// 더미 하나를 놓고 닳은 손님 — away 걸음 떨어져 섬
function dropped(src, bag, lots, away) {
  const C = client(src); Object.assign(C.O.bag, bag); for (const k of Object.keys(lots)) { C.O.bag[k] = (C.O.bag[k] || 0) + lots[k]; C.press({ btn: 'drop', dropLot: { item: k, n: lots[k] } }); }
  C.O.pick = false; C.move(away); return C;
}
{ const C = dropped(LSRC, { wood: 2 }, { wood: 1, stone: 5 }, 30), p = C.step(), t = say(p);
  ok(isBack(p) && !p.btn && p.target && p.noun === '내려놓은 재료' && p.stage === 'tool' && t.startsWith(HEAD) && /지금 나무 2개, 돌 0개가 있습니다\. 아까 내려놓은 나무 1개 · 돌 5개를 도로 주우십시오/.test(t), '① 멀면 그 자리를 가리키고 부탁 글이 앞에 남음', t); }
// ② 문턱
const at = (src, tree, away, o) => { const C = dropped(src, Object.assign({ stone: 5 }, (o || {}).bag), (o || {}).lots || { wood: 3 }, away); C.O.tree = typeof tree === 'number' ? { ok: true, steps: tree, dir: '북쪽' } : tree; if ((o || {}).rock !== undefined) C.O.rock = o.rock; return isBack(C.step()); };
const sweep = (src) => [10, 30, 60, 100].map((away) => { const f = []; for (let t = 0; t <= 155; t++) f.push(at(src, t, away)); return { away, flips: f.filter((x, i) => i && x !== f[i - 1]).length, from: f.indexOf(true) }; });
const SW = sweep(LSRC), want = (away) => Math.floor(away - (5 - 3) * SPS) + 1;   // 걸음 ÷ 빠르기 + 줍기 3 < 나무 ÷ 빠르기 + 베기 5
ok(SW.every((r) => r.flips <= 1 && Math.abs(r.from - want(r.away)) <= 1), '② 나무가 더미보다 가까우면 새로 베기 · 멀면 돌아가기 · 한 번만 뒤집힘', J(SW));
ok(!at(LSRC, 140, 5, { bag: { wood: 3, stone: 0 }, lots: { stone: 4 }, rock: { ok: true, steps: 40, dir: '북쪽' } }) && at(LSRC, 140, 5, { bag: { wood: 3, stone: 0 }, lots: { stone: 5 }, rock: { ok: true, steps: 40, dir: '북쪽' } }), '② 돌 4개는 다섯을 못 채워 바위까지 어차피 감 → 안 권함 · 돌 5개면 권함');
ok(!at(LSRC, null, 30) && !at(LSRC, { ok: false, out: true }, 30) && at(LSRC, { ok: false }, 30) && !at(LSRC, { ok: false }, 200), '② 나무 답 전 · 물음 밖이면 안 권함 · "없다"면 155걸음으로 셈');
// ③ 나선 뒤 답이 흔들림
{ const C = dropped(LSRC, { stone: 5 }, { wood: 3 }, 60), f = []; for (let i = 0; i < 11; i++) { C.O.tree = { ok: true, steps: 62 + (i % 2 ? -3 : 3), dir: '북쪽' }; f.push(isBack(C.step())); C.move(-5); C.X.T += 2500; } ok(f.every(Boolean), '③ 나선 뒤 나무 걸음이 3걸음씩 흔들려도 안 되돌아섬', J(f)); }
// ④ 잊음
function forget(src) {
  const A = dropped(src, { stone: 5 }, { wood: 3 }, 30), a = [isBack(A.step())]; A.X.T += 600001; a.push(isBack(A.step()));
  const B = dropped(src, { stone: 5 }, { wood: 3 }, 5); B.G.clear(); const b = [isBack(B.step())]; B.X.T += 4001; b.push(isBack(B.step()));
  const C = dropped(src, { stone: 5 }, { wood: 3 }, 30); const c = [isBack(C.step())]; C.O.pile = { ok: false }; c.push(isBack(C.step())); C.O.pile = null; c.push(isBack(C.step()));
  return J([a, b, c]);
}
const FW = '[[true,false],[true,false],[true,false,false]]'; ok(forget(LSRC) === FW, '④ 10분 · 가 보니 없음(4초) · 걸어서 못 닿음 → 잊고 종전 칸', forget(LSRC));
{ const C = dropped(LSRC, { stone: 5 }, { wood: 3 }, 30), far = () => { C.O.pile = { ok: true, dir: '동쪽', n: 9, steps: 300, x: C.me.x, y: C.me.y }; return isBack(C.step()); }, f = far(); C.O.pile = { ok: true, dir: '동쪽', n: 9, steps: 50, x: C.me.x, y: C.me.y }; const p = C.step();
  ok(!f && isBack(p) && p.target === null && /모두 50걸음쯤입니다 — 동쪽으로 9걸음 옮기십시오/.test(say(p)), '④ 물 · 바위가 끼면 걷는 길로 · 돌아가는 길이 나무보다 멀면 안 권함', say(p)); }
// ⑤ 안 적는 것 · 더미 없음 = 종전
{ const n = (lot) => { const C = client(LSRC); C.O.bag[lot.item] = lot.n; C.press({ btn: 'drop', dropLot: lot }); return vm.runInContext('onbToolPiles.length', C.X); }, C = client(LSRC); Object.assign(C.O.bag, { stone: 5 }); C.O.pick = false;
  ok(J([n({ item: 'wood', n: 3 }), n({ item: 'wood', n: 12, back: true }), n({ item: 'grain', n: 9 })]) === '[1,0,0]' && C.step().item === '나무 모으기', '⑤ 터 재료 · 곡식은 안 적음 · 더미가 없으면 종전 칸', C.step().item); }

console.log('\n미끼');
const s1 = LB.swap(LSRC, 'P.n[lot.item] = (P.n[lot.item] | 0) + (lot.n | 0);\n}\nfunction onbToolPileTook', '}\nfunction onbToolPileTook'), s2 = LB.swap(LSRC, '(P.go ? ONB_TOOL_DIG_SEC : 0) - steps / sps, v', '(P.go ? ONB_TOOL_DIG_SEC : 0), v'), s3 = LB.swap(LSRC, 'if (now - P.miss > ONB_LOT_PILE_MISS) { onbToolPiles =', 'if (false) { onbToolPiles =');
const b1 = round(s1.src, { wood: 3, stone: 5 }), b2 = sweep(s2.src), b3 = forget(s3.src);
ok(s1.n === 1 && !b1.out.some((t) => /도로 줍기/.test(t)) && b1.last && b1.last.item !== '곡괭이 만들기', '미끼 ㉠ 자리를 안 적음 → ① 빨강 — 바꾼 자리 1곳', J(b1.out));
ok(s2.n === 1 && !b2.every((r) => Math.abs(r.from - want(r.away)) <= 1), '미끼 ㉡ 걷는 몫을 안 셈 → ② 빨강 — 바꾼 자리 1곳', J(b2));
ok(s3.n === 1 && b3 !== FW, '미끼 ㉢ 없는 더미를 안 잊음 → ④ 빨강 — 바꾼 자리 1곳', b3);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
