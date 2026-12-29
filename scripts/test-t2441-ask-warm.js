#!/usr/bin/env node
// @regress
// @bait 3
// === scripts/test-t2441-ask-warm.js — 새 마을 첫 달에도 모자란 것은 부탁으로 선다 (T2441) ===
// ★왜 [지시 T2441 · T2439 가 찾음] 부탁 문이 읽는 하루 쓰임 평균이 0 에서 떠서 둘째 마감엔 실제의 1/30 이었다 — 나흘치 남은 나무도 120일치로 보여 봄 새 세계 첫 한 시간에 부탁 선 마을이 0 이었다.
//   ① 진짜 econ 세계(마을 다섯)를 날마다 굴려, 바로잡은 쓰임 = 그때까지 접힌 날들의 무게 평균(하네스가 날마다 쓴 양으로 따로 셈) · 세계 도중에 선 마을도 제 나이로
//   ② 날마다 2 를 쓰고 나흘치 남은 마을은 첫 마감부터 부탁이 서고, 엿새치면 안 선다 — 날 1 ~ 60 어느 날에도 · 개수 · 삯은 종전 셈(그날 평균 그대로)
//   ③ 오래된 마을은 종전과 같다 — 접은 날이 넉넉하면 수까지 같음 · 쓰임이 조금 늘면 바로잡은 값도 조금 는다
//   ④ 장부가 읽기만 한다 — 진짜 세계의 곳간 · 쓰임 평균 · 값이 켬 = 끔
//   ⑤ 모자란 품목은 남아도는 품목이 아니다 · 다시 떠도(prime) 새 소식 없이 부탁이 선다 · 마을 창의 남은 날이 문턱 안
//   ⑥ 되돌림 `T2441_ASK_WARM=0` = 종전 래치(재고 < 평균 × 5일 · 풀림 8일)를 하네스가 따로 셈한 것과 날마다 같음
// 미끼: ㉠ 접은 날을 하루 더 셈 → ① 빨강 · ㉡ 다시 뜰 때는 안 바로잡음 → ⑤ 빨강 · ㉢ 첫 마감에 그날 쓴 양을 안 봄 → ② 빨강
'use strict';
if (process.env.T474_CARAVAN_WALK === undefined) process.env.T474_CARAVAN_WALK = '0';
process.env.ENABLE_VILLAGES = '0'; process.env.DB_PATH = require('path').join(require('./lib-tmp').dir('t2441'), `w-${process.pid}.db`);
delete process.env.T2441_ASK_WARM;
const path = require('path'), fs = require('fs'), Module = require('module'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), EF = path.join(ROOT, 'server', 'events.js'), SRC = fs.readFileSync(EF, 'utf8');
const V2 = require('../sim/economy-sim-v2'), Ev = require(EF), M = require('../server/villages').playerVillageDepositMap(), PV = require('../server/village-view');
let pass = 0, fail = 0; const J = JSON.stringify;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const load = (src) => { const m = new Module(EF, module); m.filename = EF; m.paths = module.paths; m._compile(src, EF); return m.exports; };
const off = (f) => { process.env.T2441_ASK_WARM = '0'; try { return f(); } finally { delete process.env.T2441_ASK_WARM; } };
const near = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b)), Q = 29 / 30;

// 진짜 econ 세계를 하루씩 — 날마다 마을이 쓴 양을 적어 두고(다음 날 아침 접힐 그 수) each(world, day, 쓴 양 줄) 을 부른다
const real = (days, each) => { const _l = console.log; console.log = () => {}; try {
  const w = V2.createWorldV2({ seed: 7, villageCount: 5, picker: 'rational', infoRange: 5000, raidPer100: 0.005 }), hist = w.villages.map(() => []);
  for (let i = 0; i < days; i++) { V2.tickWorldV2(w); each(w, w.day, hist); w.villages.forEach((v, k) => hist[k].push(Object.assign({}, v._consDay))); }
  return w; } finally { console.log = _l; } };
const avg = (h, r) => { let a = 0, b = 0; h.forEach((d, i) => { const g = Math.pow(Q, h.length - 1 - i); a += g * (d[r] || 0); b += g; }); return b ? a / b : 0; };
// ① 한 판 — 온 마을 · 온 품목에서 어긋난 줄 수
const mean = (E, shift) => { let n = 0; const bad = []; real(40, (w, day, H) => w.villages.forEach((v, k) => { const f0 = v.foundedDay; v.foundedDay = (f0 | 0) + (shift | 0);
  for (const r of Object.keys(v._consDay || {})) { const u = E.t2441Use(+(v._consEMA || {})[r] || 0, v, r, day + (shift | 0)), want = H[k].length ? avg(H[k], r) : v._consDay[r]; n++; if (!near(u, want)) bad.push([day, v.name, r, u, want]); }
  v.foundedDay = f0; })); return { n, bad }; };
// ② 한 마을 — 날마다 use 를 쓰고 곳간에 left 날치가 남음(곡식 · 돌은 넉넉) → 날마다 걸린 나무 부탁
const NP = [{ id: 1 }, { id: 2 }], K_STONE = 5000;
const vill = (use, left) => ({ name: '시험', npcs: NP, foundedDay: 0, storage: { wood: use * left, stone: K_STONE, food: 5000 }, _consEMA: {}, _consDay: {}, treasury: {}, counts: {}, surplusEMA: {}, dailyProductionBuf: {} });
const steady = (E, use, left, days, o = {}) => { const v = vill(use, left), w = { day: 0, villages: [v], caravans: [] }, out = []; let L = E.createLedger({ econV2: V2, vidOf: () => 1, depositMap: M }); L.prime(w);
  for (let d = 1; d <= days; d++) { w.day = d; const e = v._consEMA; if (d > 1) e.wood = (e.wood || 0) * Q + v._consDay.wood / 30; v._consDay = { wood: use };
    if (o.reboot === d) { L = E.createLedger({ econV2: V2, vidOf: () => 1, depositMap: M }); L.prime(w); }
    const ev = L.scanDay(w, d, {}), r = L.board(1).find((x) => x.item === 'wood'), t = L.detOf(1, 'wood'); out.push({ d, r: r && [r.qty, r.day], short: t.short, glut: t.glut, ev: ev.filter((x) => x.item === 'wood').map((x) => x.type), ema: e.wood || 0, v, L }); }
  return out; };

const m0 = mean(Ev, 0), m1 = mean(Ev, 137);
ok(m0.n > 200 && !m0.bad.length && m1.n === m0.n && !m1.bad.length, '① 바로잡은 쓰임 = 접힌 날들의 무게 평균 — 진짜 세계 40날 · 마을 다섯 · 날 137 에 선 마을도', `${m0.n}줄 ${J(m0.bad.slice(0, 2))}${J(m1.bad.slice(0, 2))}`);

const lo = steady(Ev, 2, 4, 60), hi = steady(Ev, 2, 6, 60), loOff = off(() => steady(Ev, 2, 4, 60)), first = (a) => (a.find((x) => x.r) || {}).d;
ok(lo.every((x) => x.r && x.short) && hi.every((x) => !x.r && !x.short), '② 나흘치 남은 마을은 첫 마감부터 부탁이 서고 엿새치면 60날 내내 안 선다', `첫 날 ${first(lo)} · ${first(hi)}`);
ok(first(loOff) > 30 || first(loOff) === undefined, '② 되돌림은 한 달 넘게 안 섰다', `첫 날 ${first(loOff)}`);
ok(lo[0].r[0] === 1 && steady(Ev, 90, 4, 3)[1].r[0] === 1, '② 묻는 개수는 종전 셈(그날 평균 × 1일 · 적어도 1)', J(lo[0].r));

const old = { foundedDay: 0, _consDay: { wood: 9 } }; let diff = 0, jump = 0;
for (const e of [1e-4, 0.013, 0.5, 7, 330]) { if (Ev.t2441Use(e, old, 'wood', 1300) !== e || Ev.t2441Use(0, old, 'wood', 1300) !== 0) diff++; for (const n of [1, 2, 5, 30, 100, 300]) { const a = Ev.t2441Use(e, old, 'wood', n), b = Ev.t2441Use(e * 1.001, old, 'wood', n); if (n > 1 && !near(b / a, 1.001)) jump++; } }
ok(!diff && !jump, '③ 오래된 마을은 수까지 같고 · 쓰임이 0.1 % 늘면 바로잡은 값도 0.1 %', J([diff, jump]));
ok(Ev.t2441Use(1, old, 'wood', 101) < 1.036 && Ev.t2441Use(1, old, 'wood', 241) < 1.0004, '③ 날 101 에 3.5 % · 날 241 에 0.03 % 안');

const snap = (w) => J(w.villages.map((v) => [v.storage, v._consEMA, v._consDay, v.treasury, V2.computeShadowPrices(v)]));
const runL = () => { let L = null; const w = real(25, (x, d) => { if (!L) { L = Ev.createLedger({ econV2: V2, vidOf: (v, i) => i, depositMap: M }); L.prime(x); } L.scanDay(x, d, {}); }); return { s: snap(w), n: L.stats.reqOpened }; };
const A = runL(), B = off(runL);
ok(A.s === B.s, '④ 진짜 세계 25날 — 곳간 · 쓰임 평균 · 값이 켬 = 끔', `부탁 선 횟수 켬 ${A.n} · 끔 ${B.n}`);

const re = steady(Ev, 2, 4, 6, { reboot: 5 }), mid = steady(Ev, 2, 4.9, 3)[1];
ok(lo.every((x) => !x.glut) && re[4].r && !re[4].ev.includes('STOCK_SHORTAGE') && lo[0].ev.includes('STOCK_SHORTAGE'), '⑤ 모자란 것은 남아도는 것이 아님 · 날 5 에 다시 떠도 새 소식 없이 부탁이 섬', J([re[4].r, re[4].ev]));
const pv = PV.__store ? PV.__store({ ledger: { cfg: mid.L.cfg, detOf: () => mid.L.detOf(1, 'wood') }, day: 2 }, { econ: { _consEMA: { wood: mid.ema }, foundedDay: 0 }, dbId: 1 }, { groups: [{ items: [{ r: 'wood', q: 8 }] }] }) : null;
ok(pv && pv.short.rows.length === 1 && pv.short.rows[0].daysOf === 4 && !pv.glut.rows.length, '⑤ 마을 창 「모자란 것」의 남은 날 = 4일치(종전 120일치)', J(pv && pv.short.rows));

const legacy = off(() => { let L = null, bad = 0, n = 0; const S = new Map(); real(60, (w, d) => { if (!L) { L = Ev.createLedger({ econV2: V2, vidOf: (v, i) => i, depositMap: M }); L.prime(w); w.villages.forEach((v, k) => { for (const r in v._consEMA || {}) S.set(k + r, v._consEMA[r] > 0 && (v.storage[r] || 0) < v._consEMA[r] * 5); }); }
  L.scanDay(w, d, {}); w.villages.forEach((v, k) => { for (const r in v._consEMA || {}) { const e = v._consEMA[r], s = v.storage[r] || 0, was = !!S.get(k + r), now = e > 0 ? (was ? !(s > e * 5 * 1.6) : s < e * 5) : false; S.set(k + r, now); const t = L.detOf(k, r); if (t) { n++; if (t.short !== now) bad++; } } }); }); return { n, bad }; });
ok(legacy.n > 1000 && !legacy.bad, '⑥ 되돌림 = 종전 래치(진짜 세계 60날)', J(legacy));

console.log('\n미끼');
const b1 = LB.swap(SRC, '- (v.foundedDay | 0) - 1;', '- (v.foundedDay | 0);'), r1 = mean(load(b1.src), 0);
ok(b1.n === 1 && r1.n === m0.n && r1.bad.length > 0, '미끼 ㉠ 접은 날을 하루 더 셈 → ① 빨강 — 바꾼 자리 1곳', `어긋난 줄 ${r1.bad.length}`);
const b2 = LB.swap(SRC, 'const ask = _askEma(r, v, day, ema);', 'const ask = ema;'), r2 = steady(load(b2.src), 2, 4, 6, { reboot: 5 });
ok(b2.n === 1 && r2[0].r && r2[4].ev.includes('STOCK_SHORTAGE'), '미끼 ㉡ 다시 뜰 때는 안 바로잡음 → ⑤ 빨강 — 바꾼 자리 1곳', J(r2[4].ev));
const b3 = LB.swap(SRC, "return ema > 0 ? ema : (+((v._consDay || {})[r]) || 0);", 'return ema;'), r3 = steady(load(b3.src), 2, 4, 3);
ok(b3.n === 1 && !r3[0].r && r3[1].r, '미끼 ㉢ 첫 마감에 그날 쓴 양을 안 봄 → ② 빨강 — 바꾼 자리 1곳', `첫 날 ${first(r3)}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
