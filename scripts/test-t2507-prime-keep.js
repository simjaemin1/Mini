#!/usr/bin/env node
// @regress
// @bait 3
// === scripts/test-t2507-prime-keep.js — 껐다 켜도 걸린 부탁이 첫 자정에 잘못 거둬지지 않는다 (T2507) ===
// ★왜 [지시 T2507 · T2506 이 찾음] 모자람은 재고 5일치 밑에서 켜지고 8일치를 넘어야 꺼진다. 다시 뜨면 5일치 밑만 다시 켜서, 그 사이 재고의 부탁이 첫 자정에 거둬졌다(가을 임업1 납).
//   ① 진짜 econ 세계를 날마다 굴리며 **날마다 한 번씩** 껐다 켠 장부를 곁에 띄운다 — 그날 자정에 거두는 부탁이 안 끈 장부와 늘 같다 · 헛소식(모자람)도 더 안 난다
//   ② 재고마다 — 4 · 6 · 7.9일치는 남고, 낮에 8일치를 넘었다가 자정에 도로 밑이면 남고(안 끈 세계와 같음), 자정에 8일치 위면 거둔다
//   ③ 다 찬 부탁은 안 되살고 표시도 안 켠다 · 곳간 · 쓰임에서 사라진 품목의 부탁은 종전처럼 첫 자정에 거둔다 · 되살린 부탁 줄의 칸은 끔과 글자까지 같다
//   ④ 되돌림 `T2507_PRIME_KEEP=0` = 종전(6일치가 거둬진다) · ⑤ 존은 prime 뒤에 부탁을 되살린다
//   ⑥ [곁 흠] 곱게 껐다 켠 마을 몸의 Set · Map 칸이 그대로 돌아온다 — 두 번 풀어 빈 것이 되면 곁일 현장(`_t2154.skip`)에서 존이 죽었다(여름 · 가을 세계가 뜬 지 1초에)
// 미끼: ㉠ 표시를 안 이음 → ① ② 빨강 · ㉡ 장부가 안 훑는 품목까지 켬 → ③ 빨강 · ㉢ 몸 칸을 두 번 풂 → ⑥ 빨강
'use strict';
process.env.ENABLE_VILLAGES = '0'; process.env.DB_PATH = require('path').join(require('./lib-tmp').dir('t2507'), `w-${process.pid}.db`);
delete process.env.T2507_PRIME_KEEP;
const path = require('path'), fs = require('fs'), Module = require('module'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), EF = path.join(ROOT, 'server', 'events.js'), SRC = fs.readFileSync(EF, 'utf8');
const V2 = require('../sim/economy-sim-v2'), Ev = require(EF), M = require('../server/villages').playerVillageDepositMap();
let pass = 0, fail = 0; const J = JSON.stringify;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const load = (src) => { const m = new Module(EF, module); m.filename = EF; m.paths = module.paths; m._compile(src, EF); return m.exports; };
const off = (f) => { process.env.T2507_PRIME_KEEP = '0'; try { return f(); } finally { delete process.env.T2507_PRIME_KEEP; } };

// 안 끈 장부 L 곁에 날마다 새 장부 R(prime → 저장된 부탁 되살림)을 세워 같은 자정을 맞힌다
const twin = (E, days) => { const _l = console.log; console.log = () => {}; try {
  const mk = (c) => E.createLedger({ econV2: V2, vidOf: (v, i) => i, depositMap: M, onReqClose: (q, why) => c.push(`${q.vid}:${q.item}:${why}`) });
  const w = V2.createWorldV2({ seed: 7, villageCount: 5, picker: 'rational', infoRange: 5000, raidPer100: 0.005 }), a = []; let L = null; const r = { mid: 0, kept: 0, bad: [], ev: [] };
  for (let i = 0; i < days; i++) { let R = null; const b = []; a.length = 0;
    if (L) { R = mk(b); R.prime(w); for (const vid of L.vids) for (const q of L.board(vid)) R.loadRequest(vid, Object.assign(JSON.parse(J(q)), { rewQty: q.rewQty0 != null ? q.rewQty0 : q.rewQty }));   // 저장 줄은 약속 그대로(`rewQty0` — 게시판 줄은 보이는 값)
 }
    V2.tickWorldV2(w); if (!L) { L = mk(a); L.prime(w); }
    if (R) for (const vid of L.vids) for (const q of L.board(vid)) { const v = w.villages[vid], k = ((v.storage || {})[q.item] || 0) / ((v._consEMA || {})[q.item] || 1e-9); if (k >= 5 && k <= 8) r.mid++; }
    const e1 = L.scanDay(w, w.day, {}); if (!R) continue; const e2 = R.scanDay(w, w.day, {}); r.kept++;
    if (J(a.slice().sort()) !== J(b.slice().sort())) r.bad.push([w.day, a.slice(), b]);
    const sh = (e) => e.filter((x) => x.type === 'STOCK_SHORTAGE').map((x) => x.vid + x.item), s1 = new Set(sh(e1)), open = new Set(L.vids.flatMap((v) => L.board(v).filter((q) => q.day < w.day).map((q) => v + q.item)));
    for (const x of sh(e2)) if (!s1.has(x) && open.has(x)) r.ev.push([w.day, x]); }
  return r; } finally { console.log = _l; } };
// 한 마을 — 나무를 하루 10 씀. 끌 때 재고 `at` 날치 · 자정 재고 `then` 날치 · 걸린 부탁 q
const one = (E, at, then, q, item) => { const v = { name: '시험', npcs: [{ id: 1 }], foundedDay: 0, storage: { wood: 10 * at, stone: 5000, food: 5000 }, _consEMA: { wood: 10 }, _consDay: { wood: 10 }, treasury: {}, counts: {}, surplusEMA: {}, dailyProductionBuf: {} }, w = { day: 900, villages: [v], caravans: [] }, why = [];
  const L = E.createLedger({ econV2: V2, vidOf: () => 1, depositMap: M, onReqClose: (x, y) => why.push(y) }); L.prime(w); const back = L.loadRequest(1, Object.assign({ item: item || 'wood', qty: 10, filled: 0, rewItem: 'food', rewQty: 12, day: 880 }, q)), sh = (L.detOf(1, 'wood') || {}).short, row = J(L.board(1));
  v.storage.wood = 10 * then; w.day = 901; const ev = L.scanDay(w, 901, {}).filter((x) => x.type === 'STOCK_SHORTAGE').length; return { back, sh, row, why: why.join(), day: (L.board(1).find((x) => x.item === (item || 'wood')) || {}).day || 0, ev }; };
const T = {
  a: (r) => r.kept > 100 && r.mid > 0 && !r.bad.length && !r.ev.length,
  b: (E) => [[4, 4], [6, 6], [7.9, 7.9], [8.5, 7.6]].every(([x, y]) => { const r = one(E, x, y); return r.day === 880 && !r.why && !r.ev; }) && one(E, 6, 8.1).why === 'stock' && one(E, 30, 30).why === 'stock',
  c: (E) => { const f = one(E, 6, 6, { filled: 10 }), g = one(E, 6, 6, null, 'salt'); return !f.back && !f.sh && !f.why && g.why === 'nouse' && !g.day; },
};
console.log('\n=== 껐다 켠 첫 자정에 부탁이 잘못 거둬지지 않는다 (T2507) ===');
const A = twin(Ev, 160), A0 = off(() => twin(Ev, 160));
ok(T.a(A), '① 진짜 세계 160날 — 날마다 껐다 켜도 그 자정에 거두는 부탁 · 모자람 소식이 안 끈 장부와 같음', `5 ~ 8일치로 자정을 맞은 부탁 ${A.mid} · 어긋난 자정 ${A.bad.length} · 헛소식 ${A.ev.length}`);
ok(T.b(Ev), '② 8일치까지는 남고(걸린 날 그대로) 자정에 넘으면 거둔다 · 소식을 또 안 낸다', J([6, 7.9, 8.1].map((x) => { const r = one(Ev, x, x); return [x, r.day, r.why]; })));
ok(T.c(Ev), '③ 다 찬 부탁은 안 되살고 표시도 안 켬 · 곳간과 쓰임에 없는 품목은 종전처럼 첫 자정에 거둠');
ok(one(Ev, 6, 6, { filled: 3.5, due: 0.2, cap: 26 }).row === off(() => one(Ev, 6, 6, { filled: 3.5, due: 0.2, cap: 26 })).row, '③ 되살린 부탁 줄은 끔과 글자까지 같음');
ok(A0.bad.length > 0 && off(() => one(Ev, 6, 6)).why === 'stock' && off(() => one(Ev, 4, 4)).day === 880, '④ 되돌림 = 종전(6일치가 거둬짐)', `어긋난 자정 ${A0.bad.length}`);
{ const V = fs.readFileSync(path.join(ROOT, 'server/villages.js'), 'utf8'), p = V.indexOf('state.ledger.prime(state.world)'), q = V.indexOf('state.ledger.loadRequest('); ok(p > 0 && q > p && V.indexOf('state.ledger.loadRequest(', q + 1) < 0, '⑤ 존은 prime 뒤에 한 자리에서 부탁을 되살린다'); }
// 존의 몸 되살림 줄 — 글자 그대로(싸는 것 `_t1340Enc` · 푸는 것 · 부르는 줄)
const VS = fs.readFileSync(path.join(ROOT, 'server/villages.js'), 'utf8');
const body = (src) => { const fn = (n) => { const i = src.indexOf(`function ${n}(`); return src.slice(i, src.indexOf('\n}\n', i) + 3); }, line = src.split('\n').filter((x) => x.includes('_t1340Stat.bodyKeys += _t1340UnpackObj(b,')), head = src.split('\n').filter((x) => x.trim() === 'const S = _t740Dec(S0);'); if (line.length !== 1 || head.length !== 1) return { n: line.length };
  const X = require('vm').createContext({ T1340_EXACT: true, state: { _t1340R: { at: 5000, P: new Map(), npcById: new Map(), ev: new Map(), sv: new Map() } }, _t1340Stat: { bodyKeys: 0, bodies: 0 }, _t2063Ex: new Set(), require: () => ({ setBodyClock() {} }), _T1340Skip: Error, _t2237Tok: null, EC: { at: 1000, npc: new Map(), P: new Map(), ev: new Map(), sv: new Map() } });
  return require('vm').runInContext(['_t740Dec', '_t1340Enc', '_t1340Dec', '_t1340PackObj', '_t1340UnpackObj'].map(fn).join('') + `(() => { const p = { _t2154: { day: 9, skip: new Set(['1,2', '3,4']) }, m: new Map([['a', { k: new Set([7]) }]]), z: 3 }; const S0 = JSON.parse(JSON.stringify({ $at: 1000, $all: _t1340PackObj(p, Object.keys(p), EC, {}) })), b = {}; ${head[0]} ${line[0].replace(/\/\/.*$/, '')}\n const s = b._t2154.skip, k = b.m; return { n: 1, set: s instanceof Set && [...s].join(' '), map: k instanceof Map && k.get('a').k instanceof Set && k.get('a').k.has(7), z: b.z }; })()`, X); };
const B6 = body(VS), six = (r) => r.n === 1 && r.set === '1,2 3,4' && r.map === true && r.z === 3;
ok(six(B6), '⑥ 곱게 껐다 켠 몸의 Set · Map 칸이 그대로', J(B6));
console.log('\n미끼');
const b1 = LB.swap(SRC, 'if (d && !d.short) { d.short = true;', 'if (false) { d.short = true;'), E1 = load(b1.src), r1 = twin(E1, 160);
ok(b1.n === 1 && r1.kept > 100 && !T.a(r1) && !T.b(E1) && T.c(E1), '미끼 ㉠ 표시를 안 이음 → ① ② 빨강 — 바꾼 자리 1곳', `어긋난 자정 ${r1.bad.length}`);
const b2 = LB.swap(SRC, 'const d = T2507_ON() ? s.det.get(req.item) : null;', 'const d = T2507_ON() ? det(s, req.item) : null;'), E2 = load(b2.src);
ok(b2.n === 1 && T.b(E2) && !T.c(E2), '미끼 ㉡ 장부가 안 훑는 품목까지 켬 → ③ 빨강 — 바꾼 자리 1곳', J(one(E2, 6, 6, null, 'salt').why));
const b3 = LB.swap(VS, '_t1340UnpackObj(b, S0.$all, C)', '_t1340UnpackObj(b, S.$all, C)'), r3 = body(b3.src);
ok(b3.n === 1 && r3.n === 1 && !six(r3) && r3.set === false && r3.z === 3, '미끼 ㉢ 몸 칸을 두 번 풂 → ⑥ 빨강 — 바꾼 자리 1곳', J(r3));
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
