#!/usr/bin/env node
// @regress
// @bait 8
// === scripts/test-t2499-hold-aim.js — 물 건너 바위 · 덤불 앞에서 맴돌지 않는다: 가던 것을 붙들고, 아는 것이 없으면 안 가 본 곳 하나로 (T2499) ===
// ★왜 [지시 T2499 · 보고/T2499] 여름 어촌1 60분 판이 「조금 걸어 보십시오」 앞에서 14분을 돌았다 — 바위까지 189걸음 길을 여섯 걸음 가면 바위의 덩이가 화면에서 빠져 말이 바뀌었다.
//   움집 셈에서는 물이 줄을 가릴 때마다 덤불 둘 사이를 47분까지 오갔다. 여기 손님은 칸이 말한 쪽으로만 네 걸음씩 걷는다(화면에 오는 자연물 = 선 덩이와 둘레 여덟 덩이).
//   ① 바위의 덩이가 화면에서 빠져도 같은 바위로 돌아가는 쪽을 말하고, 말대로만 걸어 닿는다
//   ② 가던 덤불을 물이 가려도 다른 덤불로 안 돌린다 · 훨씬 가까운 것이 나타나면 한 번 바꾼다
//   ③ 이쪽에서만 물가인 덤불(뒤로 밀림)도 붙든다
//   ④ 아는 것이 없으면 걸어서 닿는 안 가 본 곳 하나 — 그리로 가서 덤불을 본다 · 다 가 본 막다른 땅이면 온 길을 되짚는다
//   ⑤ 서버가 답한 바위는 답이 「없음」으로 바뀐 뒤에도 그리로
//   ⑦ 돌아가는 길로 바뀐 칸에서도 「무거운 짐 내려놓기」는 곧은 목표일 때와 같다(가을 · 겨울 셈에서 이것이 갈려 집터와 나무 사이를 맴돌았다)
//   ⑧ 가던 덤불이 베이면 멀어진 뒤에도 잊는다 · 손이 닿을 자리에 못 서는 덤불(물 한가운데)은 건너뛴다
//   ⑥ 가던 것이 없으면 고르는 것은 종전 그대로(난수 땅 200)
// 미끼: ㉠ 본 것을 안 기억 → ① · ㉡ 안 붙듦 → ② · ㉢ 곧게 닿는 것은 안 붙듦 → ③ · ㉣ 안 가 본 곳을 안 물음 → ④ · ㉤ 서버 답을 안 적음 → ⑤ · ㉥ 짐 칸이 돌아가는 목표를 모름 → ⑦ · ㉦ 베인 것을 안 지움 → ⑧
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'), J = JSON.stringify, F = Math.floor, C = (t) => t * 32 + 16;
const DW = require(path.join(ROOT, 'public', 'dir-word.js')).dirWord, WaterE = require(path.join(ROOT, 'public', 'water-e.js')), LSRC = rd('public/client/70-lobby.js'), JO = /function vvJosa\([\s\S]*?\n}\n/.exec(rd('public/client/52-v-village-view.js'))[0];
const ANG = {}; for (let k = 0; k < 64; k++) { const a = k * Math.PI / 32, w = DW(Math.cos(a), Math.sin(a)), o = ANG[w] = ANG[w] || { x: 0, y: 0 }; o.x += Math.cos(a); o.y += Math.sin(a); }
for (const w in ANG) { const h = Math.hypot(ANG[w].x, ANG[w].y); ANG[w].x /= h; ANG[w].y /= h; }
const SAY = new RegExp(`(?:은|는) (${Object.keys(ANG).sort((a, b) => b.length - a.length).join('|')})으로 (?:돌아 )?(\\d+)걸음입니다`);
const BAIT = {
  a: ["if (Math.abs(x - me.x) < R && Math.abs(y - me.y) < R) onbResSeenNote(id, r.type, x, y);", ''],
  b: ['nearRes: (types, o) => onbResHold(c, types, o, I.words)', 'nearRes: (types, o) => onbNearRes(c, types, o)'],
  c: ['if (open) return { id: L.id,', 'if (open) return keep(); if (open) return { id: L.id,'],
  d: ['scout: () => onbScout(c, I.words),', 'scout: () => null,'],
  e: ["onbResSeenNote('at' + msg.gx", "void ('at' + msg.gx"],
  f: ['!p.target && !p.heldAt && !p.spotWay', '!p.target && !p.spotWay'],
  g: ['if (!onbResStill(c, L.id, L, true)) onbResAim.delete(k);', ''],
  h: ['gain = L.said ? ONB_HOLD_GAIN : 0', 'gain = ONB_HOLD_GAIN'],
};
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };

// 손님 하나 — W = { wall(x, y), wet(x, y), res: [[갈래, x, y]…](칸), from: [x, y] }
function guest(src, W) {
  const c = { meta: { worldOffsetX: 0, worldOffsetY: 0 }, resources: new Map(), claims: new Map(), buildings: new Map(), simVillages: [], groundItems: new Map() }, all = W.res.map(([type, x, y], i) => ({ id: 'n' + i, type, hp: 10, x: C(x), y: C(y), r: 12 })), ch = (v) => F(v / 1024);
  const X = vm.createContext({ console, Math, JSON, Map, Set, WeakMap, Date, URLSearchParams, location: { search: '' }, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, window: { __resViewR: 640 }, localStorage: { getItem: () => null, setItem() {} }, uiCfg: {}, primaryZoneId: 'z', conns: new Map([['z', c]]),
    CL_BUILDING_SIZE: 32, isTerrainBlockedAtAbs: (x, y) => W.wall(F(x / 32), F(y / 32)) || !!(W.wet && W.wet(F(x / 32), F(y / 32))), isWaterAtAbs: (x, y) => !!(W.wet && W.wet(F(x / 32), F(y / 32))), WaterE, myAbsPredicted: { x: C(W.from[0]), y: C(W.from[1]) }, DW, __c: c, __A: W.rock || (() => ({ ok: false })) });
  vm.runInContext(JO, X); vm.runInContext(src, X, { filename: 'public/client/70-lobby.js' });
  // 칸 입력 — 세 손잡이(nearRes · scout · resRound)는 제품 글자를 그대로 떼어 쓴다
  const pick = (k) => { const m = new RegExp(`^    ${k}: .*$`, 'm').exec(src); return m ? m[0].replace(/\/\/.*$/, '') : ''; };
  vm.runInContext(`var __I = () => { const c = __c, I = { me: myAbsPredicted, words: DW, wordsCell: 32, wordsNear: 2, off: { x: 0, y: 0 }, itemKo: (k) => ({ berry_bush: '산딸기 덤불', rock: '바위', fiber: '풀', pebble: '자갈' }[k] || k), toolCfg: { bare: { fiber: ['berry_bush'], pebble: ['rock'] } }, reach: (k) => (k === 'rock' ? __A() : null) };
    return Object.assign(I, { ${pick('nearRes')} ${pick('scout')} ${pick('resRound')} }); };
    var __say = (item) => { const I = __I(), p = Object.assign({ stage: 'self' }, onbGetStep(I, (k) => ({ k }), item, 1, '', [], {})); onbWordsApply(I, p, { vid: 3 }, false, '마을3', { x: 0, y: 0 }); return { t: p.guide.map((q) => (q && q.k ? '[' + q.k + ']' : q)).join(''), at: p.heldAt || p.target || null }; };`, X);
  const load = () => { const me = X.myAbsPredicted; c.resources.clear(); for (const r of all) if (Math.abs(ch(r.x) - ch(me.x)) <= 1 && Math.abs(ch(r.y) - ch(me.y)) <= 1) c.resources.set(r.id, r); };
  const go = (w, n) => { let m = 0; for (let d = 0; d < n * 32; d += 8) { const me = X.myAbsPredicted, x = me.x + ANG[w].x * 8, y = me.y + ANG[w].y * 8; if (X.isTerrainBlockedAtAbs(x, y)) break; X.myAbsPredicted = { x, y }; m += 8; } return m; };
  load(); return { X, c, all, say: (item) => { load(); return X.__say(item); }, go, run: (code) => vm.runInContext(code, X) };
}
//   말한 쪽으로만 걷기 — { got: 닿은 것, n: 걸음 토막, lost: 쪽 없는 말, turn: 간 쪽이 거꾸로 바뀐 번, log }
function walk(src, W, item, o) {
  const K = guest(src, W), R = { got: null, n: 0, lost: 0, turn: 0, first: '', place: new Set() }; let was = null;
  for (; R.n < ((o && o.max) || 120); R.n++) {
    if (o && o.at) o.at(K, R.n);
    const s = K.say(item), me = K.X.myAbsPredicted; if (!R.first) R.first = s.t; R.place.add(F(me.x / 1024) + ',' + F(me.y / 1024));
    const near = K.all.find((r) => r.type === (item === 'fiber' ? 'berry_bush' : 'rock') && Math.hypot(r.x - me.x, r.y - me.y) <= 48); if (near) { R.got = near.id; break; }
    const m = SAY.exec(s.t), w = m ? m[1] : null; if (!w && !/바로 앞/.test(s.t)) { R.lost++; R.last = s.t; break; }
    const u = w || (s.at ? DW(s.at.x - me.x, s.at.y - me.y) : null); if (!u) break;
    if (was && ANG[was].x * ANG[u].x + ANG[was].y * ANG[u].y < -0.9) R.turn++; was = u; K.go(u, Math.min(4, w ? +m[2] : 1));
  }
  return R;
}
const brief = (r) => J({ 닿음: r.got, 토막: r.n, 쪽없음: r.lost, 되돌림: r.turn, 끝말: r.last && r.last.slice(-60) }), none = () => false;
// ① 상자 안(나가는 문은 아래 덩이) — 바위는 위 덩이
const BOX = { from: [16, 26], res: [['rock', 16, -20]], wall: (x, y) => (y === 20 && x >= 0 && x <= 31) || ((x === 0 || x === 31) && y >= 20 && y <= 36) };
// ② 덤불 둘 — 몇 걸음 가면 물이 가까운 것을 가린다
const TWO = { from: [0, 0], res: [['berry_bush', 20, 7], ['berry_bush', -30, 0]], wall: (x, y) => x >= 13 && x <= 16 && y >= 2 && y <= 3 };
// ③ 이쪽에서만 물가
const WET = { from: [0, 0], res: [['berry_bush', 11, 4], ['berry_bush', -30, 2]], wall: none, wet: (x, y) => (x === 10 && y === 4) || (x === 9 && y === 5) };
// ④ 막다른 골목 x 0 ~ 130 — 덤불은 본 덩이 밖
const LANE = { from: [8, 8], res: [['berry_bush', 110, 10]], wall: (x, y) => x < 0 || x > 130 || y < 0 || y > 20 };
// ⑤ 바위 92걸음 밖(덩이 셋 너머) — 서버가 처음 한 번만 답한다
const FAR = () => ({ from: [8, 8], res: [['rock', 8, 100]], wall: none }), FARO = { max: 30, at: (K, n) => { if (!n) K.run(`onbReachTake({ kind: 'rock', ok: true, steps: 92, dir: '남쪽', around: false, x: ${C(8)}, y: ${C(8)}, gx: ${C(8)}, gy: ${C(99)} })`); } };
// ⑦ 돌 12개를 진 채 나무로 — 곧은 목표 · 돌아가는 목표
const PACK = (src) => JSON.parse(guest(src, TWO).run(`JSON.stringify(['target', 'heldAt'].map((k) => { const I = Object.assign(__I(), { lotFloor: { half: 2.5 }, packLot: { x: -300, y: 60, on: false }, carry: { kg: 63, cap: 25, mv: 0.3 }, bag: { stone: 12, wood: 3 }, weights: { stone: 4, wood: 3 }, state: {} }), t = { x: -1500, y: 300, steps: 60 };
  const r = onbPayPack(I, Object.assign({ stage: 'build', item: '기둥 재료 모으기', use: { wood: 6 }, guide: [''], target: null }, { [k]: t })); return [!!r.payPack, r.item]; }))`));
// ⑧ 여덟 걸음 밖 덤불을 들은 뒤 그것이 베이고, 다른 일로 마흔 칸을 간 다음 다시 풀을 물으면
const GONE = (src) => { const K = guest(src, { from: [0, 0], res: [['berry_bush', 8, 0], ['berry_bush', 60, 30]], wall: (x, y) => x === 20 && y > -12 && y < 12 }), a = K.say('fiber').t; K.all.shift(); K.say('pebble'); if (K.run('typeof onbResSweep') === 'function') K.run('onbResSweep(__c)'); K.X.myAbsPredicted = { x: C(40), y: C(0) }; return [/8걸음/.test(a), K.say('fiber').t.slice(0, 40)]; };
// ⑨ 말은 안 하고 거리만 물은 덤불(열 칸 밖)을 벽 너머에 두고 나온 뒤 — 곧게 25걸음인 새것 ↔ 돌아 30걸음쯤인 그것
const ASK = (src, told) => { const K = guest(src, { from: [0, 0], res: [['berry_bush', 10, 0], ['berry_bush', 45, 0]], wall: (x, y) => x === 15 && y > -12 && y < 12 }); if (told) K.say('fiber'); else K.run("__I().nearRes(['berry_bush'])"); K.X.myAbsPredicted = { x: C(20), y: C(0) }; return K.say('fiber').t.slice(0, 40); };
module.exports = { guest, walk, LSRC, C, brief, TWO, WET };
if (require.main === module) {
  console.log('바위');
  const a = walk(LSRC, BOX, 'pebble'); ok(a.got === 'n0' && !a.lost && /걸어서 닿는 바위는 .+?으로 돌아 \d+걸음입니다/.test(a.first), '★① 덩이가 화면에서 빠져도 그 바위로 돌아가 닿는다', brief(a));
  const e = walk(LSRC, FAR(), 'pebble', FARO); ok(e.got === 'n0' && !e.lost, '★⑤ 서버가 답한 바위는 답이 없음으로 바뀐 뒤에도 그리로', brief(e));
  console.log('덤불');
  const b = walk(LSRC, TWO, 'fiber'); ok(b.got === 'n0' && b.turn === 0, '★② 물이 가려도 가던 덤불로', brief(b));
  { const s = walk(LSRC, TWO, 'fiber', { at: (K, n) => { if (n === 2) { const me = K.X.myAbsPredicted; K.all.push({ id: 'new', type: 'berry_bush', hp: 10, x: me.x - 96, y: me.y, r: 12 }); } } }); ok(s.got === 'new' && s.turn <= 1, '② 가던 길에 훨씬 가까운 것이 나타나면 한 번 바꾼다', brief(s)); }
  const w = walk(LSRC, WET, 'fiber'); ok(w.got && w.turn === 0, '★③ 이쪽에서만 물가인 덤불도 붙든다', brief(w));
  console.log('아는 것이 없을 때');
  const d = walk(LSRC, LANE, 'fiber'); ok(d.got === 'n0' && !d.lost && /둘레에 보이는 산딸기 덤불이 없습니다\. 걸어서 닿는 안 가 본 곳은 .+?으로 돌아 \d+걸음입니다\. 그리로 가서 둘러보십시오\./.test(d.first), '★④ 안 가 본 곳 하나를 말하고 거기서 덤불을 본다', `${brief(d)} ${d.first.slice(-70)}`);
  { const s = walk(LSRC, Object.assign({}, LANE, { from: [70, 8], res: [] }), 'fiber', { max: 120 }); ok(!s.lost && s.place.has('0,0') && s.place.has('3,0') && s.turn <= 120 * 4 / 60, '④ 다 가 본 막다른 땅 — 온 길을 되짚어 두 끝을 오간다(자리에서 안 뒤집힘)', `${brief(s)} ${[...s.place].join(' ')}`); }
  { const s = walk(LSRC, Object.assign({}, LANE, { from: [8, 8], res: [], wall: (x, y) => Math.abs(x - 8) > 3 || Math.abs(y - 8) > 3 }), 'fiber'); ok(s.lost === 1 && /둘레에 보이는 산딸기 덤불이 없습니다\. 조금 걸어 보십시오\.$/.test(s.last), '④ 나갈 길이 없으면 종전 글', s.last); }
  console.log('종전 그대로');
  { let bad = 0, n = 0, z = 7; const rnd = () => (z = (z * 1103515245 + 12345) % 2147483648) / 2147483648;
    for (let i = 0; i < 200; i++) { const B = new Set(); for (let k = 0; k < 60; k++) B.add(F(rnd() * 40 - 20) + ',' + F(rnd() * 40 - 20)); B.delete('0,0'); const K = guest(LSRC, { from: [0, 0], wall: (x, y) => B.has(x + ',' + y), res: Array.from({ length: 6 }, () => ['berry_bush', F(rnd() * 40 - 20), F(rnd() * 40 - 20)]) }); const q = J(K.run("(() => { const p = onbNearRes(__c, ['berry_bush']), r = onbResHold(__c, ['berry_bush'], null, DW); return [p, r].map((e) => e && [e.x, e.y, !!e.cut, !!e.land]); })()")), [p, r] = JSON.parse(q); n++; if (J(p) !== J(r)) bad++; }
    ok(bad === 0 && n === 200, '⑥ 가던 것이 없으면 고르는 것은 종전 그대로', `난수 땅 ${n} · 다름 ${bad}`); }
  { const r = PACK(LSRC); ok(r[0][0] && J(r[0]) === J(r[1]), '★⑦ 돌아가는 목표여도 짐 칸은 곧은 목표와 같다', J(r)); }
  { const r = GONE(LSRC), I = /function onbNextInputs\(\) \{[\s\S]{0,300}?onbResSweep\(c\);/.test(LSRC); ok(r[0] && /^산딸기 덤불은 .+으로 36걸음/.test(r[1]) && I, '★⑧ 베인 덤불은 멀어진 뒤에도 안 떠올린다', J(r)); }
  { const s = walk(LSRC, { from: [0, 0], res: [['berry_bush', 6, 0], ['berry_bush', -12, 0]], wall: none, wet: (x, y) => Math.abs(x - 6) <= 1 && Math.abs(y) <= 1 }, 'fiber'); ok(s.got === 'n1' && s.turn === 0, '⑧ 물 한가운데 덤불은 건너뛴다', brief(s)); }
  { const r = [ASK(LSRC, false), ASK(LSRC, true)]; ok(/^산딸기 덤불은 .+으로 25걸음/.test(r[0]) && /돌아 \d+걸음/.test(r[1]), '★⑨ 다른 칸이 거리만 물은 것은 안 붙들고 말한 것만 붙든다', J(r)); }
  console.log('미끼');
  const B = (k, W, item, o) => { const r = LB.swap(LSRC, ...BAIT[k]); return [r.n, walk(r.src, W, item, o)]; };
  { const [n, r] = B('a', BOX, 'pebble'); ok(n === 1 && r.got !== 'n0', '★미끼 ㉠ 본 것을 안 기억 → 바위에 못 닿음', `바꾼 자리 ${n} · ${brief(r)}`); }
  { const [n, r] = B('b', TWO, 'fiber'); ok(n === 1 && (!r.got || r.turn > 2), '★미끼 ㉡ 안 붙듦 → 덤불 둘 사이를 오간다', `바꾼 자리 ${n} · ${brief(r)}`); }
  { const [n, r] = B('c', WET, 'fiber'); ok(n === 1 && (!r.got || r.turn > 2), '★미끼 ㉢ 곧게 닿는 것은 안 붙듦 → 물가 덤불 앞에서 오간다', `바꾼 자리 ${n} · ${brief(r)}`); }
  { const [n, r] = B('d', LANE, 'fiber'); ok(n === 1 && !r.got && r.lost === 1, '★미끼 ㉣ 안 가 본 곳을 안 물음 → 쪽 없는 말', `바꾼 자리 ${n} · ${brief(r)}`); }
  { const [n, r] = B('e', FAR(), 'pebble', FARO); ok(n === 1 && r.got !== 'n0', '★미끼 ㉤ 서버 답을 안 적음 → 그 바위에 못 닿음', `바꾼 자리 ${n} · ${brief(r)}`); }
  { const r = LB.swap(LSRC, ...BAIT.f), q = PACK(r.src); ok(r.n === 1 && q[0][0] && !q[1][0], '★미끼 ㉥ 짐 칸이 돌아가는 목표를 모름 → 짐을 진 채 나선다', `바꾼 자리 ${r.n} · ${J(q)}`); }
  { const r = LB.swap(LSRC, ...BAIT.g), q = GONE(r.src); ok(r.n === 1 && q[0] && !/36걸음/.test(q[1]), '★미끼 ㉦ 베인 것을 안 지움 → 없는 덤불로 보낸다', `바꾼 자리 ${r.n} · ${J(q)}`); }
  { const r = LB.swap(LSRC, ...BAIT.h), q = ASK(r.src, false); ok(r.n === 1 && !/25걸음/.test(q), '★미끼 ㉧ 거리만 물은 것도 붙듦 → 더 먼 데로 보낸다', `바꾼 자리 ${r.n} · ${q}`); }
  console.log(`\n통과 ${pass} · 실패 ${fail}`); process.exit(fail ? 1 : 0);
}
