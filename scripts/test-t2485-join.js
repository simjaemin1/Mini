#!/usr/bin/env node
'use strict';
// @regress
// @bait 3
// === scripts/test-t2485-join.js — 손님이 들어올 때 존이 멎던 두 셈을 줄여도 답이 같다 [T2485] ===
//   ① 시작 화면 근황(`recent`) — 장부 전부를 줄 세우던 것(`T2485_NEWS_TOP=0`) ↔ 앞 n 건에 들 수 있는 것만: 같은 사건 객체 · 같은 차례 · 읽는 사건 수는 한참 적다
//   ② 청크를 켤 때 마을 땅 칸 묻기(`getVillageFarmInCellRect`) — cx 폭으로 훑던 것(`T2485_FARM_COL=0`) ↔ 칸 줄마다: 같은 행 · 같은 차례 · 색인이 cy 까지 좁힌다
//   ★미끼 셋(바꾼 자리 1곳): ㉠ 같은 날 들은 것까지 끊음 ㉡ n 건을 다 모으기 앞에 끊음 → ① 이 갈림 · ㉢ 칸 줄 하나를 더 물음 → ② 가 갈림
//   존을 안 띄운다. 날짜 · 벽시계를 안 쓴다(날 수는 대본이 준다 · 씨앗 고정).
const path = require('path'), fs = require('fs'), Module = require('module'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), EF = path.join(ROOT, 'server/events.js'), DF = path.join(ROOT, 'server/zone-local-db.js');
const TMP = require('./lib-tmp').dir('t2485'); process.env.ZONE_ID = 'hanbando';
delete process.env.T2485_NEWS_TOP; delete process.env.T2485_FARM_COL;
let pass = 0, fail = 0; const ok = (c, m, x) => { c ? pass++ : fail++; console.log(`  ${c ? '✓' : '✗'} ${m}${x ? '  ' + x : ''}`); };
const load = (F, s) => { const m = new Module(F, module); m.filename = F; m.paths = Module._nodeModulePaths(path.dirname(F)); const l = console.log; console.log = () => {}; try { m._compile(s, F); } finally { console.log = l; } return m.exports; };
const ES = fs.readFileSync(EF, 'utf8'), DS = fs.readFileSync(DF, 'utf8');
ok(/T2485_NEWS_TOP/.test(ES) && /T2485_FARM_COL/.test(DS), '[전제] 두 손잡이가 있다(옛 코드면 여기서 빨강)');
if (fail) { console.log(`\n${pass} 통과 · ${fail} 실패`); process.exit(1); }
const rng = (sd) => () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296);

// ① 마을 14곳(하나는 길이 막힘) · 90일 · 사건 날 · 종류 · 크기를 섞음(같은 날 여럿 · 비는 날 · 같은 무게 · 싸움 줄 · 흔적 줄 · 아직 안 닿은 소문)
const N = 14, TODAY = 200;
function world(Ev) {
  const r = rng(2485), P = Array.from({ length: N }, () => [r() * 40000, r() * 40000]);
  const L = Ev.createLedger({ vidOf: (v, i) => i + 1, geo: { vids: () => P.map((_, i) => i + 1), dist: (a, b) => (a === N || b === N ? (a === b ? 0 : Infinity) : Math.hypot(P[a - 1][0] - P[b - 1][0], P[a - 1][1] - P[b - 1][1])) } });
  const cnt = { n: 0, all: 0 }, TY = [...Ev.TYPES.filter((t) => t !== 'WAR' && t !== 'TRACE'), 'TRACE', 'WAR'], IT = ['salt', 'wood', 'stone', 'hide'];
  for (let v = 1; v <= N; v++) { const a = [];
    for (let d = TODAY - 90; d <= TODAY; d++) for (let k = Math.floor(r() * r() * 6); k > 0; k--) { const e = { vid: v, type: TY[Math.floor(r() * TY.length)], item: IT[Math.floor(r() * 4)], mag: [1, 1, 3, 9, 0.2, 5.76][Math.floor(r() * 6)], meta: null }; Object.defineProperty(e, 'day', { get() { cnt.n++; return d; }, enumerable: true }); a.push(e); }
    cnt.all += a.length; L.loadRing(v, a); }
  if (L.setToday) L.setToday(TODAY); else L.prime({ day: TODAY, villages: [], caravans: [] });
  return { L, cnt };
}
function news(src) {   // 끔 ↔ 켬 — 마을마다 n = 1 ~ 9 · 기본
  const { L, cnt } = world(load(EF, src)), o = { q: 0, bad: 0, full: 0, rd: [0, 0], today: L.today, all: cnt.all, tie: 0 };
  for (let v = 1; v <= N; v++) for (const n of [1, 1, 2, 3, 5, 8, 9, 40, undefined]) {
    process.env.T2485_NEWS_TOP = '0'; let c = cnt.n; const a = L.recent(v, n); o.rd[0] += cnt.n - c;
    delete process.env.T2485_NEWS_TOP; c = cnt.n; const b = L.recent(v, n); o.rd[1] += cnt.n - c;
    o.q++; if (a.length !== b.length || a.some((e, i) => e !== b[i])) o.bad++; if (a.length === (n || 0)) o.full++; }
  return o;
}
const A = news(ES);
ok(A.today === TODAY && A.all > 1000 && A.full > A.q * 0.7, '[전제] 장부가 오늘을 알고 물음이 거의 다 채워진다', `사건 ${A.all} · 물음 ${A.q}`);
ok(A.bad === 0, '① 켬 = 끔 — 같은 사건 객체 · 같은 차례', `물음 ${A.q}`);
ok(A.rd[1] < A.rd[0] * 0.4, '① 읽는 사건이 준다', `${A.rd[0]} → ${A.rd[1]}번`);
const cutA = 'if (got >= k && heard < kth) break;', B1 = LB.swap(ES, cutA, 'if (got >= k && heard <= kth) break;'), B2 = LB.swap(ES, cutA, 'if (got >= 1 && heard < (got >= k ? kth : heard + 1)) break;'), R1 = news(B1.src), R2 = news(B2.src);
ok(B1.n === 1 && R1.bad > 0, '미끼 ㉠ 같은 날 들은 것까지 끊음 → ① 갈림', `바꾼 자리 ${B1.n} · 어긋남 ${R1.bad}/${R1.q}`);
ok(B2.n === 1 && R2.bad > 0, '미끼 ㉡ n 건을 다 모으기 앞에 끊음 → ① 갈림', `바꾼 자리 ${B2.n} · 어긋남 ${R2.bad}/${R2.q}`);

// ② 칸 60 × 200 에 땅 칸 6,000(한 칸에 겹친 행 · 안 보이는 종류 섞음 · 넣는 차례 뒤섞음)
let dbn = 0; const openDb = (s) => { process.env.DB_PATH = path.join(TMP, `w-${process.pid}-${dbn++}.db`); return load(DF, s); };
function farm(src) {
  process.env.T2485_FARM_COL = '0'; const off = openDb(src); delete process.env.T2485_FARM_COL; const on = openDb(src), r = rng(77), T = ['farmland', 'dryfield', 'yard', 'plaza', 'garden', 'terr', 'house'], rows = [];
  for (let i = 0; i < 6000; i++) rows.push({ village_id: 1 + Math.floor(r() * 3), type: T[Math.floor(r() * 7)], cx: Math.floor(r() * 60), cy: Math.floor(r() * 200), floors: 1 });
  for (const D of [off, on]) { D.db.exec('BEGIN'); for (const x of rows) D.insertVillageBuilding(x); D.db.exec('COMMIT'); }
  const o = { q: 0, bad: 0, rows: 0 }, K = (L) => L.map((x) => [x.id, x.village_id, x.type, x.cx, x.cy].join()).join('|');
  for (let i = 0; i < 200; i++) { const x = Math.floor(r() * 64) - 2, y = Math.floor(r() * 210) - 5, w = [1, 7, 16][i % 3], q = [x, x + w, y, y + w], a = off.getVillageFarmInCellRect(...q), b = on.getVillageFarmInCellRect(...q); o.q++; o.rows += a.length; if (K(a) !== K(b)) o.bad++; }
  o.on = on; return o;
}
const F = farm(DS), sql = (/const stmtT2485FarmCol = db\.prepare\(\s*"([^"]+)"/.exec(DS) || [])[1], plan = F.on.db.prepare('EXPLAIN QUERY PLAN ' + sql).all(1, 1, 2).map((x) => x.detail).join();
ok(F.bad === 0 && F.rows > 2000, '② 켬 = 끔 — 같은 행 · 같은 차례', `물음 ${F.q} · 행 ${F.rows}`);
ok(/idx_village_buildings_cell \(cx=\? AND cy>\? AND cy<\?\)/.test(plan), '② 색인이 cy 까지 좁힌다', plan);
const B3 = LB.swap(DS, 'cx < cx1; cx++) { const a = stmtT2485FarmCol', 'cx <= cx1; cx++) { const a = stmtT2485FarmCol'), R3 = farm(B3.src);
ok(B3.n === 1 && R3.bad > 0, '미끼 ㉢ 칸 줄 하나를 더 물음 → ② 갈림', `바꾼 자리 ${B3.n} · 어긋남 ${R3.bad}/${R3.q}`);
console.log(`\n${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
