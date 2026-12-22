#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 4
// === scripts/test-t1773-market-leave.js — 장 손님은 닿은 틱에 값을 찍고 닿고 4시간 뒤 떠나며 그때 정산한다(`T1773_MARKET_LEAVE` · 끔 기본 · T1789 · 2026-12-07) ==========
//
// ★왜 T1773 · T1775: 종전(T707 · T1182 몸 정본)은 몸이 끝점에 서도 econ 도착은 다음 날 머리 · 정산은 그다음 머리(닿은 때부터 머묾 1.78날 · 정산이 날 머리에 몰림).
//   켬 = 몸이 바깥길 끝점에 닿은 틱에 econ 도착(종전 `_caravanArrive` 몸통 · econ `t1789ArriveOne`) + 한 덩이 저장 문(T1775) ·
//   닿은 때 + 장 길이(`MKT_LINGER_DAY_FRAC`)에 그 캐러밴만 정산(`settleMarketsV2(world, c)`) · 귀로 + 문 · 켬에서 T983 마을 한 행 저장도 문으로.
//
// 지키는 것:
//   ① 글자 — 손잡이 `'1'` 만 켬 · 끔이면 새 갈래가 안 닿는다(몸 틱 꼬리 한 줄 · 귀로 문 한 줄 · T983 머리 · 하루 장부 한 줄이 다 손잡이 · 표에 막힘) = 종전 바이트
//      (값은 서버 기준선 1020:400 `--vclock` 같음으로 따로 · 보고/T1789) · 정산은 종전 정산 식 그대로(`settleMarketsV2` → `_caravanTrade` · 찍은 값 P) · 도착 몸통 = 종전 `_caravanArrive`
//   ② 켬 판(20초 하루 · 몸 정본): 닿은 틱 도착 > 0 · 정산 = 도착(캐러밴마다 한 번 · 같은 캐러밴 두 번 0) · 머묾(닿음 → 정산) ≥ 장 길이 · 가운데 < 0.3날(실제 초 6초 — CPU 하나를 스물이 나눠 쓴 판에서 0.433 으로 빨강 1 · 보고/T2335)
//      끔 판(같은 조건): 몸 틱 도착 0(종전 — 날 머리 도착 · 정산)
//   ③ 끊어 이음 넷 — 문이 적은 바로 그 순간(저장 함수 안에서) 값을 적고 SIGKILL → 다시 뜬 판의 값 = 그 순간 값(곳간 합 · 금고 · 마을 명부 · 캐러밴 짐 · 상태):
//      ⓐ 값 찍은 틱(도착 문) ⓑ 정산 틱(정산 문) ⓒ 정산 → 같은 마을에 플레이어 곳간 넣기(T983 → 문) ⓓ 길 약탈로 행상이 죽은 틱(훅이 길목 갱을 꽂는다)
//   미끼(이 파일 안 · 훅이 villages.js 글자 한 자리만 바꿔 싣는다): B1 머묾 끝 정산 문을 끔 ⇒ ② 빨강 · B2 정산 뒤 문을 안 부름 ⇒ ③ⓑ 빨강(정산 문이 안 선다)
//   옛 코드 빨강: `T1773_OLD=<트리>` 로 손잡이 없는 villages.js 를 띄우면 ② 켬 판이 빨강(몸 틱 도착 0).
//   ⑤ [T1806] 원자 모드(훅이 도적 점검 문 `t1544NeedsCheckpoint` 만 참으로 · 하루 60초 — 다시 뜨는 동안 econ 자정을 넘지 않게):
//      ⓐ 도착 문 = 표만 → SIGKILL → 다시 뜬 판 = 마지막 원자 저장 순간(도착 전) ⓑ 표만 세운 정산 뒤 다음 원자 저장(마감) → 그 순간 = 다시 뜬 판
//      ⓑ₂ 표만 세운 뒤 원자 모드가 풀림 → 첫 저장이 표를 들고 나감 ⓒ 켬 · 끔 원자 모드 플레이어 곳간 넣기 = T983 부름 안에서 원자 저장(같은 창)
//      미끼 B3(표를 안 세움 ⇒ ⓑ₂ 빨강) · 옛 코드 빨강 `T1806_OLD=<트리>`(ⓐ 만 — 도착 문 안에서 원자 저장) · `T1806_ONLY=1` ⑤ 만 · `T1806_PICK=6a,6b,…` 고름
//
// 실행: node scripts/test-t1773-market-leave.js   (존 열 몇 번 띄움 · 십수 분)
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const { spawn } = require('child_process');
const OLD6 = process.env.T1806_OLD ? path.resolve(process.env.T1806_OLD) : null, ONLY6 = !!OLD6 || process.env.T1806_ONLY === '1';
const ROOT = process.env.T1773_OLD ? path.resolve(process.env.T1773_OLD) : OLD6 || path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) pass++; else fail++; console.log(`  ${c ? '✓' : '✗'} ${m}${d !== undefined ? '  ' + d : ''}`); };
const J = (o) => JSON.stringify(o);
const BAITS = [
  ['B1 머묾 끝 정산 문을 끔', '!(T1773_MARKET_LEAVE && _t1789Settle(body, c))', '!(false)'],
  ['B2 정산 뒤 문을 안 부름', "for (const c of Q) _t1789Door(c, 'set');", 'for (const c of Q) void c;'],
  ['B3 [T1806] 원자 모드에서 표를 안 세움', '_t1806Stat.held++; return false; }', '_t1806Stat.held++; _t1775Pend.clear(); return false; }'],
];
const BAIT_T1847 = ['B4 [T1847] 닿는 틱 만남 물음을 뺌', 'if (world.banditMeet) { _raidMeet(world, c, (world.day | 0) + 1); if (c._done) return true; }', 'void 0;', 'econ'];
const LINGER = 4 / 24;

console.log('\n=== T1789 장 손님 — 닿은 틱 도착 · 닿고 4시간 뒤 정산(`T1773_MARKET_LEAVE`) ===');
console.log('\n① 글자');
const V = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8');
const E2 = fs.readFileSync(path.join(ROOT, 'sim', 'economy-sim-v2.js'), 'utf8');
if (!process.env.T1773_OLD) {
  ok(V.includes("const T1773_MARKET_LEAVE = process.env.T1773_MARKET_LEAVE === '1';"), '손잡이 `\'1\'` 만 켬 · 끔 기본');
  ok(V.includes('    if (T1773_MARKET_LEAVE) { try { _t1789Tick(now); }') && V.includes('if (body._t1182 && c._t707 && !(T1773_MARKET_LEAVE && _t1789Settle(body, c))) return;')
    && V.includes('  if (T1773_MARKET_LEAVE) {   // ★[T1789] 켬 = 마을 한 행도') && V.includes('if (T661_ON && body && body._t661 && !S.t1789) _t661Day(body, now);'),
    '끔 = 새 갈래 무동작(몸 틱 꼬리 · 귀로 문 · T983 머리 = 손잡이 · 하루 장부 = 켬 갈래 표만)');
  const VC = V.split('\n').map((l) => l.replace(/\/\/.*$/, '')).join('\n');
  ok((VC.match(/_t1789Tick\(/g) || []).length === 2 && (VC.match(/_t1789Settle\(/g) || []).length === 2 && (VC.match(/t1789: true/g) || []).length === 1, '부르는 곳 — 몸 틱 꼬리 하나 · 귀로 문 하나 · 하루 장부 건너뜀은 켬 동기만');
  ok(/function t1789ArriveOne\(world, c\) \{\n[^\n]*\n(?:  \/\/[^\n]*T1847[^\n]*\n  if \(world\.banditMeet\) \{ _raidMeet\(world, c, \(world\.day \| 0\) \+ 1\); if \(c\._done\) return true; \}\n)?  _caravanArrive\(world, c, world\.day\);\n  return true;\n\}/.test(E2) && V.includes('if (!V2.settleMarketsV2(W, c)) return false;'),
    '도착 몸통 = 종전 `_caravanArrive`(오늘 econ 날 · 세 값 칸 무변 · T1847 만남 물음 한 줄은 있어도 됨) · 정산 = 종전 `settleMarketsV2` → `_caravanTrade`(찍은 값 · 식 무변 · 때만 다름)');
}
const BASE = require('./lib-port').ports(24, 39500);
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 't1789-'));
const HOOK = path.join(TMP, 'hook.js');
fs.writeFileSync(HOOK, `'use strict';
const fs = require('fs'), Module = require('module');
const OUT = process.env.T1789_OUT, SCN = process.env.T1789_SCN || '', BAIT = process.env.T1789_BAIT || '';
if (!OUT || !/zone\\.js$/.test(String(process.argv[1] || ''))) return;
const w = (o) => fs.writeFileSync(OUT, JSON.stringify(o));
if (BAIT) { const B = JSON.parse(BAIT); const prev = Module._extensions['.js']; Module._extensions['.js'] = function (m, f) {
  if (!(B[2] === 'econ' ? /[\\\\/]sim[\\\\/]economy-sim-v2\\.js$/ : /[\\\\/]server[\\\\/]villages\\.js$/).test(f)) return prev(m, f);   // [T1847] 셋째 칸 'econ' = econ 파일
  let s = fs.readFileSync(f, 'utf8'); const n = s.split(B[0]).length - 1; if (n !== 1) { w({ err: 'bait n=' + n }); process.exit(3); } s = s.replace(B[0], B[1]); return m._compile(s, f); }; }
let V = null, done = false, d0 = null; const HOLD = [], NET = []; let lastPoll = 0;
const FORCE = { on: process.env.T1789_FORCE === '1' }; let forced = false;   // ★[T1806] 원자 모드 세우기 — 도적 점검 문(t1544NeedsCheckpoint)만 참으로(villages 는 부를 때마다 exports 에서 읽는다)
const force = () => { if (forced || !FORCE.on) return; for (const k of Object.keys(require.cache)) if (/[\\/]server[\\/]bandits\.js$/.test(k)) { const B = require.cache[k].exports, f = B.t1544NeedsCheckpoint; B.t1544NeedsCheckpoint = () => FORCE.on || f(); forced = true; } };
const vill = () => { if (V) return V; for (const k of Object.keys(require.cache)) if (/[\\\\/]server[\\\\/]villages\\.js$/.test(k)) return (V = require.cache[k].exports); return null; };
const sum = (o) => { let s = 0; for (const k of Object.keys(o || {})) { const x = o[k]; if (typeof x === 'number' && Number.isFinite(x)) s += x; } return s; };
const vsnap = (st, ids) => { const by = new Map(st.villages.map((v) => [v.dbId, v])); const o = {};
  for (const id of ids) { const v = by.get(id); o[id] = v ? { g: sum(v.econ.storage), cash: +((v.econ.treasury && v.econ.treasury._cash) || 0), n: v.econ.npcs.length } : null; } return o; };
const csnap = (st) => (st.world.caravans || []).filter((c) => !c._done).map((c) => ({ id: c.id, s: c.state, rr: c._returningRes || null, ra: +(c._returningAmt || 0), t7: !!c._t707, give: +(c.giveAmt || 0), at: c._t1789At || null })).sort((a, b) => a.id - b.id);
const t = setInterval(() => {
  if (done) return; const M = vill(); if (!M || !M.__t1551) return; const st = M.__t1551.st();
  if (SCN === 'day') { if (st.world) w({ day: st.world.day | 0 }); return; }
  if (SCN === 'read') { const R = M.t728Stat && M.t728Stat().restored; if (!st.world || !st.villages || !R) return;
    done = true; clearInterval(t); const ids = JSON.parse(process.env.T1789_IDS); w({ phase: 'read', v: vsnap(st, ids), c: csnap(st), meta: R.meta, day: st.world.day | 0 }); setTimeout(() => process.kill(process.pid, 'SIGKILL'), 50); return; }
  if (SCN === 'stat') { if (!st.world || !st.ready) return; const D = M.__t1789, s = D ? D.stat() : null; if (d0 == null) d0 = st.world.day | 0;
    //   ★[T2335] 정산은 마감 · 현지 자정 창 · 저장 큐가 도는 동안 미룬다(_t1775Hold — 제품의 뜻). 머묾 끝(닿음 + 장 길이) 뒤에 그 까닭으로 미뤄진 몫을 뺀 머묾(net)을 같이 적는다 — 읽기만 · 판정 밖(다음 빨강에서 마감 탓인지 상자 탓인지 가르려고).
    { const at = Date.now(), h = !!(st.tickJobs || st._t731 || (st.saveQueue && st.saveQueue.length)), L = HOLD[HOLD.length - 1]; if (h) { if (L && L[2]) L[1] = at; else HOLD.push([lastPoll || at, at, true]); } else if (L && L[2]) { L[1] = at; L[2] = false; } lastPoll = at;
      if (s) for (let i = NET.length; i < s.stay.length; i++) { const dm = st.dayMs, from = at - s.stay[i] * dm + ${LINGER} * dm; let o = 0; for (const [a, b] of HOLD) o += Math.max(0, Math.min(b, at) - Math.max(a, from)); NET.push(s.stay[i] - o / dm); } }
    const n = s ? s.set : 0; if ((st.world.day | 0) - d0 >= 6 || n >= 12) { done = true; clearInterval(t);
      w({ phase: 'stat', d0, on: D ? D.on : null, s: s ? Object.assign({}, s, { doorMs: undefined, net: NET }) : null, ms: s ? s.doorMs : [], t707: st.world._t707Stat ? Object.assign({}, st.world._t707Stat) : null, log: st.world.tradeLog ? st.world.tradeLog.length : null, day: st.world.day | 0 }); setTimeout(() => process.kill(process.pid, 'SIGKILL'), 20); }
    return; }
  if (SCN === 'M') { if (!st.ready || !st.world) return; done = true; clearInterval(t); return t1847(st); }
  force();
  if (!st.ready || !st.world || !st.db || !st.db.saveVillagesAndMeta) return;
  const D = M.__t1789; if (!D) { w({ err: 'no knob' }); done = true; return; }
  if (/^(A|B|B2|C|C0|Z)$/.test(SCN)) { if (FORCE.on && !forced) return; done = true; clearInterval(t); return t1806(st, M, D); }
  done = true; clearInterval(t);
  if (SCN === 'k') { st.world.banditMeet = undefined; st.world.banditGang = () => ({ n: 50 }); st.world.raidFight = () => ({ banditsKilled: 0, escKilled: 0, repel: false, traderDead: true }); }
  const real = st.db.saveVillagesAndMeta.bind(st.db); let stage = 0;
  st.db.saveVillagesAndMeta = function (rows, zone, meta, day) {
    const r = real(rows, zone, meta, day); const s = D.stat(), ids = rows.map((x) => x.id);
    const cut = () => { w({ phase: 'act', scn: SCN, why: s.last, id: s.lastId, ids, v: vsnap(st, ids), c: csnap(st), day: st.world.day | 0, stage }); process.kill(process.pid, 'SIGKILL'); };
    if (SCN === 'a' && s.last === 'arr') cut();
    else if (SCN === 'b' && s.last === 'set') cut();
    else if (SCN === 'k' && s.last === 'arr') { const c = (st.world.caravans || []).find((x) => x.id === s.lastId); if (c && c._done) cut(); }
    else if (SCN === 'c') {
      if (stage === 1 && s.last === 't983') cut();
      else if (stage === 0 && s.last === 'set') { stage = 1; const c = (st.world.caravans || []).find((x) => x.id === s.lastId); const vil = c && st.byEcon.get(c.to);
        setImmediate(() => { const r2 = M.playerVillageDeposit(vil, { wood: 5 }, { wood: 5 }); D.stat(); const S0 = M.t983Save(vil); if (!(r2 && r2.ok)) { w({ err: 'deposit ' + J(r2) }); process.kill(process.pid, 'SIGKILL'); } }); }
    }
    return r; };
  function J(o) { return JSON.stringify(o); }
}, 20);
// ★[T1847] 켬 — 하루 한가운데 도착(닿는 틱 · econ t1789ArriveOne)도 끔이 그 도착 날 머리에 하던 바깥길 만남 물음(날 = 오늘 + 1)을 한 번 · 꼭 한 번 받는다
function t1847(st) {
  const W = st.world; if (typeof W.banditMeet !== 'function') { w({ err: 'no banditMeet' }); process.kill(process.pid, 'SIGKILL'); return; }
  let E = null; for (const k of Object.keys(require.cache)) if (/[\\/]sim[\\/]economy-sim-v2\.js$/.test(k)) E = require.cache[k].exports;
  if (!E || typeof E.t1789ArriveOne !== 'function') { w({ err: 'no t1789ArriveOne' }); process.kill(process.pid, 'SIGKILL'); return; }
  const m0 = W.banditMeet, a0 = E.t1789ArriveOne, asked = new Map(), arrived = new Map(); let cur = null, dup = 0, after = 0, calls = 0;
  W.banditMeet = function (c, day) { calls++; const key = c.id + '|' + c.state + '|' + day; asked.set(key, (asked.get(key) || 0) + 1); if (asked.get(key) > 1) dup++;
    if (cur && cur.id === c.id) cur.asks.push({ day, leg: c.state }); else if (c.state === 'outbound' && arrived.has(c.id)) after++; return m0.apply(this, arguments); };
  E.t1789ArriveOne = function (world, c) { const rec = { id: c.id, d: world.day | 0, asks: [] }; const prev = cur; cur = rec; let r; try { r = a0.apply(this, arguments); } finally { cur = prev; } if (r) arrived.set(c.id, rec); return r; };
  const d0 = W.day | 0;
  const iv = setInterval(() => {
    if (arrived.size < 10 && (W.day | 0) - d0 < 6) return;
    clearInterval(iv); const A = [...arrived.values()];
    w({ phase: 'M', d0, d1: W.day | 0, calls, n: A.length, one: A.filter((a) => a.asks.length === 1 && a.asks[0].leg === 'outbound' && a.asks[0].day === a.d + 1).length, zero: A.filter((a) => !a.asks.length).length, many: A.filter((a) => a.asks.length > 1).length, dup, after, ex: A.slice(0, 3) });
    process.kill(process.pid, 'SIGKILL');
  }, 50);
}
// ★[T1806] 원자 모드 넷 — A 도착 문이 표만 → 끊으면 마지막 원자 저장 순간 · B 표만 세운 정산 뒤 다음 원자 저장에서 끊음 · B2 표만 세운 정산 뒤 원자 모드 풂 → 첫 저장에서 끊음 · C/C0 원자 모드 곳간 넣기(켬 · 끔)
function t1806(st, M, D) {
  const all = st.villages.filter((v) => v.econ && Number.isFinite(v.dbId)).map((v) => v.dbId), T6 = M.__t1806;
  const real = st.db.saveVillagesAndMeta.bind(st.db); let last = null, armed = null, inC = false, n = 0;
  const now = () => ({ v: vsnap(st, all), c: csnap(st) });
  const cut = (o) => { w(Object.assign({ phase: 'act', scn: SCN, ids: all, day: st.world.day | 0, saves: n, t6: T6 ? Object.assign({}, T6.stat(), { gap: undefined, msA: undefined, msP: undefined }) : null }, o)); process.kill(process.pid, 'SIGKILL'); };
  st.db.saveVillagesAndMeta = function (rows, zone, meta, day) {
    const r = real(rows, zone, meta, day); n++; const s = D.stat(), x = now();
    last = { v: x.v, c: x.c, arr: s.arr, set: s.set, rows: rows.length, at: Date.now() };
    if (SCN === 'A' && /_t1789Door/.test(String(new Error().stack)) && s.last === 'arr') cut({ why: 'arr-saved-in-door', v: x.v, c: x.c, rows: rows.length });
    if (inC) cut({ why: 't983-save', v: x.v, c: x.c, rows: rows.length });
    else if (armed && SCN === 'B' && rows.length >= all.length) cut({ why: 'atomic-after-held', v: x.v, c: x.c, held: armed, rows: rows.length });
    else if (armed && SCN === 'B2') cut({ why: 'first-after-release', v: x.v, c: x.c, held: armed, rows: rows.length, rowIds: rows.map((r) => r.id), hasH: armed.ids.every((id) => rows.some((r) => r.id === id)) });
    return r; };
  const realM = st.db.upsertWorldMeta && st.db.upsertWorldMeta.bind(st.db);   // 평시 마감 끝 메타(마을 행은 큐로 한 줄씩) — ⓑ₂ 에서 문보다 마감이 먼저 오면 판정 못 함
  if (realM) st.db.upsertWorldMeta = function (zone) { const r = realM.apply(this, arguments); if (armed && SCN === 'B2' && zone === st.zoneId) { w({ phase: 'act', why: 'close-first', ids: all, held: armed }); process.kill(process.pid, 'SIGKILL'); } return r; };
  let a0 = null, s0 = null, t0 = Date.now(), dPrev = st.world.day | 0, dayAt = 0;
  const iv = setInterval(() => {
    const s = D.stat(), p = T6 ? T6.stat() : { pend: 0, held: 0 };
    if (process.env.T1806_DBG && Date.now() - (t1806.dbgAt || 0) > 5000) { t1806.dbgAt = Date.now(); fs.writeFileSync(OUT + '.dbg', JSON.stringify({ day: st.world.day | 0, armed, set: s.set, s0, arr: s.arr, held: p.held, pend: p.pend, atom: p.atom, force: FORCE.on, saves: n, last: last && { set: last.set, rows: last.rows, at: last.at } })); }   // [T1837] 미끼 B3 끊을 때 진단
    //   ★[T2305] 창 = 날 머리 70 % (종전 35 %). 하루 첫 도착이 이 판틀에서 늘 날의 0.35 ~ 0.55 에 온다(12-07 T1806 커밋에서도 0.40 · 0.55 · 0.40 · 0.55 · 0.347 —
    //     35 % 창 안 도착은 다섯 날에 하나 · 판 운). 그래서 ⓐ ⓒ 가 600초 동안 끊을 순간을 못 만나 null 이었다(S14 T2269 · 혼자도).
    //     창이 지키는 것(다시 뜨는 동안 econ 자정을 넘지 않음)은 그대로 — 끊고 다시 뜨기까지 1 ~ 3초(11번 잼)라 남은 30 % = 18초가 여섯 배 넘는 여유.
    const EARLY = +(process.env.T1806_EARLY || 0.7);
    if ((st.world.day | 0) !== dPrev) { dPrev = st.world.day | 0; dayAt = Date.now(); }
    const early = dayAt > 0 && (process.env.T1806_NOEARLY === '1' || Date.now() - dayAt < EARLY * (st.dayMs || 60000));   // [T1827] T1806_NOEARLY=1 = 날 머리 35 % 제한 없이(켬 T1827_SNAP_BOUNDARY 로 자정을 넘겨 다시 떠도 되는지)   // 다시 뜨는 동안 econ 자정을 넘지 않게(넘으면 T1517 복원이 판을 거절 — 끔도 같음 · 보고 회부)
    if (a0 == null) { a0 = s.arr; s0 = s.set; }
    if (SCN === 'Z' && early && last && Date.now() - dayAt > +(process.env.T1806_ZMS || 5000) && (!process.env.T1806_ZPRE || last.at < dayAt)) { clearInterval(iv); return cut({ why: 'z', v: last.v, c: last.c, now: now() }); }
    if (SCN === 'A' && early && last && last.at > dayAt && s.arr > last.arr && p.pend > 0 && p.atom) { clearInterval(iv); const x = now(); return cut({ why: 'arr-held', v: last.v, c: last.c, now: x, lastRows: last.rows }); }
    if ((SCN === 'B' || SCN === 'B2') && !armed && p.atom && p.held > 0 && s.set > s0 && (!last || s.set > last.set)) { armed = { arr: s.arr, set: s.set, id: s.lastId, held: p.held, ids: (() => { const c = (st.world.caravans || []).find((x) => x.id === s.lastId); return c ? [st.byEcon.get(c.from), st.byEcon.get(c.to)].filter(Boolean).map((v) => v.dbId) : []; })() };
      if (SCN === 'B2') FORCE.on = false; }
    if (early && ((SCN === 'C' && p.pend > 0) || (SCN === 'C0' && Date.now() - t0 > 3000))) {
      if (st.tickJobs || st._t731) return; clearInterval(iv);
      setImmediate(() => { const vil = st.villages.find((v) => v.econ && Number.isFinite(v.dbId)); const r2 = M.playerVillageDeposit(vil, { wood: 5 }, { wood: 5 });
        if (!(r2 && r2.ok)) { w({ err: 'deposit ' + JSON.stringify(r2) }); process.kill(process.pid, 'SIGKILL'); }
        inC = true; const S0 = M.t983Save(vil); inC = false; w({ phase: 'act', why: 'no-save-in-t983', ret: S0, ids: all, t6: T6 ? T6.stat().pend : null }); process.kill(process.pid, 'SIGKILL'); }); }
  }, 10);
}
`);
const zoneEnv = (db, port, extra) => Object.assign({}, process.env, { ZONE_ID: 'hanbando', PORT: String(port), DB_PATH: db, ENABLE_VILLAGES: '1', VILLAGE_MAX: '6',
  CENTRAL_URL: 'http://localhost:1', CENTRAL_SECRET: 't1789', T315_MAPBEDS: '0', VILLAGE_NPC_CAP: '1', T640_BOOT_SLICE: '0', ENABLE_WILDLIFE: '0', VILLAGE_DAY_MS: '20000' }, extra || {});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const exitOf = (c, ms) => new Promise((res) => { const k = setTimeout(() => { try { c.kill('SIGKILL'); } catch (e) {} }, ms); c.on('exit', (code) => { clearTimeout(k); res(code); }); });
const until = async (fn, ms, every) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await fn(); if (v) return v; await sleep(every || 1000); } return null; };
const health = (port) => new Promise((res) => { const q = http.get({ host: '127.0.0.1', port, path: '/health', timeout: 5000 }, (r) => { r.resume(); res(r.statusCode === 200); }); q.on('error', () => res(false)); q.on('timeout', () => { q.destroy(); res(false); }); });
//   ★[T899 · 하네스 린트 ⑬a] 띄운 뒤 첫 기다림 = 준비 증인(`/health`) — 부팅 길이를 가정하지 않는다(상한 300초 · 정본 존 기동 상한)
const up = async (db, port, extra, ms) => {
  const env = zoneEnv(db, port, extra); env.NODE_OPTIONS = ((env.NODE_OPTIONS || '') + ' --require ' + HOOK).trim();
  const lf = fs.openSync(path.join(TMP, 'z' + port + '.log'), 'a');
  const c = spawn(process.execPath, [path.join(ROOT, 'server', 'zone.js')], { cwd: ROOT, env, stdio: ['ignore', lf, lf] }); fs.closeSync(lf); const x = exitOf(c, ms || 600000);
  await Promise.race([until(() => health(port), 300000, 500), x]); return { c, x }; };
const copy = (tag, src) => { const db = path.join(TMP, tag + '.db'); for (const s of ['', '-wal', '-shm']) { try { fs.copyFileSync(src + s, db + s); } catch (e) {} } return db; };
const readJ = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const q = (a, p) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(3); };

(async () => {
  const S = path.join(TMP, 'save.db');
  { const od = path.join(TMP, 'day.json'), z = await up(S, BASE, { T1789_OUT: od, T1789_SCN: 'day' });
    const d = await until(async () => { const v = readJ(od); return v && v.day >= 2 ? v.day : null; }, 300000, 500);
    ok(d != null, '[상황] 20초 하루로 날 2 까지(캐러밴이 떠났다 · 메타 행이 섰다)', d);
    try { z.c.kill('SIGTERM'); } catch (e) {} await Promise.race([z.x, sleep(30000)]); try { z.c.kill('SIGKILL'); } catch (e) {} await z.x; }
  let k = 0;
  const statRun = async (tag, extra, bait) => {
    const db = copy(tag, S), out = path.join(TMP, tag + '.json'), ex = Object.assign({ T1789_OUT: out, T1789_SCN: 'stat' }, extra); if (bait) ex.T1789_BAIT = J([bait[1], bait[2]]);
    const z = await up(db, BASE + 2 + (k++), ex, 400000); await until(async () => (readJ(out) ? 1 : null), 380000, 500); try { z.c.kill('SIGKILL'); } catch (e) {} await z.x; return readJ(out); };
  const good = (R) => !!(R && R.s && R.s.arr > 0 && R.s.set > 0 && R.s.stay.length > 0 && q(R.s.stay, 0) >= LINGER - 1e-6 && q(R.s.stay, 0.5) < 0.3);
  const showS = (R) => R && R.s ? J({ day: R.day, arr: R.s.arr, set: R.s.set, dup: R.s.dup, door: R.s.door, retry: R.s.retry, tickMax: R.s.tickMax, stay: [q(R.s.stay, 0), q(R.s.stay, 0.1), q(R.s.stay, 0.5), q(R.s.stay, 0.9)], net: [q(R.s.net, 0.5), q(R.s.net, 0.9)], ms50: q(R.ms, 0.5), msMax: q(R.ms, 1), t707: R.t707 && { settled: R.t707.settled, markets: R.t707.markets } }) : J(R);

  if (!ONLY6) {
  console.log('\n② 켬 · 끔 판(20초 하루 · 몸 정본)');
  const on = await statRun('on', { T1773_MARKET_LEAVE: '1' });
  if (process.env.T1773_OLD) { ok(good(on), '[옛 코드] 켬 판 = 몸 틱 도착 · 장 길이 뒤 정산', showS(on)); }
  else {
    ok(good(on), '★★켬 — 닿은 틱 도착 > 0 · 정산 > 0 · 머묾(닿음 → 정산) ≥ 장 길이(4/24) · 가운데 < 0.3날', showS(on));
    ok(!!(on && on.s) && on.s.set > 0 && on.s.dup === 0, '★켬 — 정산은 캐러밴마다 한 번(같은 캐러밴 두 번 0 · 머리에서 닿은 캐러밴도 머묾 끝에 한 번)', showS(on));
    const off = await statRun('off', {});
    ok(!!(off && off.s) && off.on === false && off.s.arr === 0 && off.s.set === 0 && off.s.door === 0 && off.t707 && off.t707.settled > 0, '★끔 — 몸 틱 도착 · 정산 · 문 0(종전 — 날 머리 도착 · 머리 정산은 선다)', showS(off));

    console.log('\n③ 끊어 이음 넷 — 문이 적은 그 순간 값 = 다시 뜬 판 값');
    const run = async (tag, scn, bait) => {
      const db = copy(tag, S), port = BASE + 6 + 2 * (k++), out = path.join(TMP, tag + '.act.json'), out2 = path.join(TMP, tag + '.read.json');
      const ex = { T1773_MARKET_LEAVE: '1', T1789_OUT: out, T1789_SCN: scn }; if (bait) ex.T1789_BAIT = J([bait[1], bait[2]]);
      let z = await up(db, port, ex, 260000); await until(async () => (readJ(out) ? 1 : null), 250000, 250); try { z.c.kill('SIGKILL'); } catch (e) {} await z.x;
      const A = readJ(out); if (!A || A.err || !A.ids) return { tag, A, R: null };
      z = await up(db, port + 1, { T1773_MARKET_LEAVE: '1', T1789_OUT: out2, T1789_SCN: 'read', T1789_IDS: J(A.ids) }, 300000); await until(async () => (readJ(out2) ? 1 : null), 280000, 250); try { z.c.kill('SIGKILL'); } catch (e) {} await z.x;
      return { tag, A, R: readJ(out2) };
    };
    const near = (x, y) => Math.abs(x - y) < 1e-6;
    const sameV = (a, b) => !!(a && b) && Object.keys(a).every((id) => a[id] && b[id] && near(a[id].g, b[id].g) && near(a[id].cash, b[id].cash) && a[id].n === b[id].n);
    const sameC = (a, b) => !!(a && b) && a.length === b.length && a.every((x, i) => { const y = b[i]; return y && x.id === y.id && x.s === y.s && x.rr === y.rr && near(x.ra, y.ra) && x.t7 === y.t7 && near(x.give, y.give) && x.at === y.at; });
    const show = (r) => r && r.A ? J({ why: r.A.why, id: r.A.id, day: r.A.day, rday: r.R && r.R.day, meta: r.R && r.R.meta, v: r.A.v, got: r.R && r.R.v, nC: r.A.c && r.A.c.length, cOk: r.R ? sameC(r.A.c, r.R.c) : null }) : J(r && r.A);
    const judge = (r, name, want) => ok(!!(r.A && r.R) && r.A.why === want && r.R.meta === true && sameV(r.A.v, r.R.v) && sameC(r.A.c, r.R.c), name, show(r));
    judge(await run('a', 'a'), '★★ⓐ 값 찍은 틱(도착 문) 바로 뒤 SIGKILL → 곳간 합 · 금고 · 명부 · 캐러밴 짐 · 상태 · 닿은 때 = 그 순간', 'arr');
    judge(await run('b', 'b'), '★★ⓑ 정산 틱(정산 문) 바로 뒤 SIGKILL → 같음(판 짐 · 되사 온 짐 · 두 마을 곳간이 한 때)', 'set');
    judge(await run('c', 'c'), '★★ⓒ 정산 → 같은 마을 플레이어 곳간 넣기(T983 → 문) 바로 뒤 SIGKILL → 같음', 't983');
    const rk = await run('k', 'k');
    judge(rk, '★★ⓓ 길 약탈로 행상이 죽은 틱(도착 문) 바로 뒤 SIGKILL → 같음(마을 명부 −1 · 죽은 캐러밴은 산 목록에 없음)', 'arr');

    console.log('\n④ 미끼(훅이 villages.js 글자 한 자리만 바꿔 싣는다)');
    const b1 = await statRun('b1', { T1773_MARKET_LEAVE: '1' }, BAITS[0]);
    ok(!good(b1), '미끼 B1 ' + BAITS[0][0] + ' ⇒ ② 빨강(바꾼 자리 villages.js `startReturnLeg` 머리 한 곳)', showS(b1));
    const b2 = await run('b2', 'b', BAITS[1]);
    ok(!(b2.A && b2.A.why === 'set'), '미끼 B2 ' + BAITS[1][0] + ' ⇒ ③ⓑ 빨강(정산 문이 안 선다 · 바꾼 자리 villages.js `_t1789Tick` 머리 한 곳)', J(b2.A));
  }
  }
  console.log('\n⑤ [T1806] 원자 모드(도적 점검 문을 참으로 세움) — 켬 문은 표만 · 끊으면 마지막 원자 저장 순간');
  {
    const near = (x, y) => Math.abs(x - y) < 1e-6;
    const sameV = (a, b) => !!(a && b) && Object.keys(a).every((id) => a[id] && b[id] && near(a[id].g, b[id].g) && near(a[id].cash, b[id].cash) && a[id].n === b[id].n);
    const sameC = (a, b) => !!(a && b) && a.length === b.length && a.every((x, i) => { const y = b[i]; return y && x.id === y.id && x.s === y.s && x.rr === y.rr && near(x.ra, y.ra) && x.t7 === y.t7 && near(x.give, y.give) && x.at === y.at; });
    const run6 = async (tag, scn, extra, bait) => {
      if (process.env.T1806_PICK && !process.env.T1806_PICK.split(',').includes(tag)) return { tag, A: { skip: 1 }, R: null };
      const db = copy(tag, S), port = BASE + 6 + 2 * (k++), out = path.join(TMP, tag + '.act.json'), out2 = path.join(TMP, tag + '.read.json');
      const ex = Object.assign({ T1773_MARKET_LEAVE: '1', T1789_FORCE: '1', T1789_OUT: out, T1789_SCN: scn, VILLAGE_DAY_MS: process.env.T1806_DAYMS || '60000' }, extra || {}); if (bait) ex.T1789_BAIT = J([bait[1], bait[2]]);
      let z = await up(db, port, ex, 620000); await until(async () => (readJ(out) ? 1 : null), 600000, 250); try { z.c.kill('SIGKILL'); } catch (e) {} await z.x;
      const A = readJ(out); if (!A || A.err || !A.ids || !A.v) return { tag, A, R: null };
      z = await up(db, port + 1, Object.assign({}, ex, { T1789_OUT: out2, T1789_SCN: 'read', T1789_IDS: J(A.ids), T1789_BAIT: '' }), 300000); await until(async () => (readJ(out2) ? 1 : null), 280000, 250); try { z.c.kill('SIGKILL'); } catch (e) {} await z.x;
      return { tag, A, R: readJ(out2) };
    };
    const show = (r) => r && r.A ? J({ why: r.A.why, day: r.A.day, rday: r.R && r.R.day, saves: r.A.saves, rows: r.A.rows, held: r.A.held, t6: r.A.t6, vOk: r.R ? sameV(r.A.v, r.R.v) : null, cOk: r.R ? sameC(r.A.c, r.R.c) : null, rowIds: r.A.rowIds, vOff: r.R ? Object.keys(r.all || r.A.v).filter((id) => !sameV({ [id]: (r.all || r.A.v)[id] }, r.R.v)) : undefined, moved: r.A.now ? !sameC(r.A.now.c, r.A.c) || !sameV(r.A.now.v, r.A.v) : undefined }) : J(r && r.A);
    const same = (r, want) => !!(r.A && r.R) && r.A.why === want && r.R.meta === true && sameV(r.A.v, r.R.v) && sameC(r.A.c, r.R.c);
    const rA = await run6('6a', 'A');
    ok(same(rA, 'arr-held') && !sameC(rA.A.now.c, rA.A.c), '★★ⓐ 원자 모드 · 도착 문 = 표만(원자 저장 안 부름) → SIGKILL → 다시 뜬 판 = 마지막 원자 저장 순간(도착 전 · 반쪽 0)', show(rA));
    if (!OLD6) {
      const rB = await run6('6b', 'B');
      ok(same(rB, 'atomic-after-held'), '★★ⓑ 표만 세운 정산 뒤 다음 원자 저장(마감) 바로 뒤 SIGKILL → 도착 · 정산이 들어 있음(그 순간 = 다시 뜬 판)', show(rB));
      const rB2 = await run6('6b2', 'B2');
      //   ★[T2335] 평시 문은 **표에 선 마을 행만** 적는다(`_t1775Flush` 평시 갈래) — 표에 안 선 마을은 마지막 마감 때 행 그대로가 맞다. 그래서 곳간 · 금고 · 명부는 이 저장이 적은 마을끼리 견주고,
      //     정산한 두 마을이 그 안에 있는지(`hasH`)를 판정에 넣는다. 종전엔 온 마을을 견줘, 표가 여섯 가운데 다섯만 선 판에서 제품이 맞는데도 빨강이었다(여섯 판에 한 번).
      if (rB2.A && rB2.A.rowIds) { rB2.all = rB2.A.v; rB2.A.v = Object.fromEntries(rB2.A.rowIds.map((id) => [id, rB2.all[id]])); }
      ok(same(rB2, 'first-after-release') && rB2.A.hasH === true && rB2.A.rowIds.length > 0, '★ⓑ₂ 표만 세운 정산 뒤 원자 모드가 풀림 → 첫 저장 바로 뒤 SIGKILL → 같음(표가 평시 문으로 나감)', show(rB2));
      const rC = await run6('6c', 'C');
      ok(same(rC, 't983-save'), '★★ⓒ 켬 · 원자 모드(표 있음) · 플레이어 곳간 넣기 → T983 문 안에서 원자 저장(그 자리) → 같음', show(rC));
      if (process.env.T1806_PICK && process.env.T1806_PICK.includes('6z')) { const rz = await run6('6z', 'Z', { T1773_MARKET_LEAVE: process.env.T1806_ZON || '' }); ok(same(rz, 'z'), '[진단] 원자 모드 · 마지막 원자 저장 뒤 잠깐 → SIGKILL → 다시 뜬 판', show(rz)); }
      const rC0 = await run6('6c0', 'C0', { T1773_MARKET_LEAVE: '' });
      ok(same(rC0, 't983-save'), '★ⓒ 끔 · 원자 모드 · 플레이어 곳간 넣기 → 그 자리 원자 저장(끔 길 · 켬과 같은 창)', show(rC0));
      const rb3 = await run6('6b3', 'B2', {}, BAITS[2]);
      ok(!same(rb3, 'first-after-release'), '미끼 B3 ' + BAITS[2][0] + ' ⇒ ⑤ⓑ₂ 빨강(바꾼 자리 villages.js `_t1775Flush` 표만 줄)', show(rb3));
    }
  }
  if (!process.env.T1806_ONLY || process.env.T1847_ONLY) {
    console.log('\n⑥ [T1847] 켬 — 하루 한가운데 도착도 그 도착 날 머리 바깥길 만남 물음(날 + 1)을 한 번 · 꼭 한 번');
    const mRun = async (tag, bait) => { const db = copy(tag, S), out = path.join(TMP, tag + '.json'), ex = { T1789_OUT: out, T1789_SCN: 'M', T1773_MARKET_LEAVE: '1' }; if (bait) ex.T1789_BAIT = J([bait[1], bait[2], bait[3]]);
      const z = await up(db, BASE + 20 + (k++), ex, 400000); await until(async () => (readJ(out) ? 1 : null), 380000, 500); try { z.c.kill('SIGKILL'); } catch (e) {} await z.x; return readJ(out); };
    const m1 = await mRun('m-on');
    ok(!!m1 && m1.n >= 5 && m1.one === m1.n && m1.zero === 0 && m1.many === 0 && m1.dup === 0 && m1.after === 0, '★★켬 — 닿는 틱 도착마다 바깥길 물음 꼭 한 번(날 = 오늘 + 1) · 같은 캐러밴 · 같은 날 물음 둘 0 · 도착 뒤 바깥길 물음 0', J(m1));
    const m4 = await mRun('m-bait', BAIT_T1847);
    ok(!!m4 && m4.n >= 5 && m4.zero === m4.n, '미끼 ' + BAIT_T1847[0] + ' ⇒ ⑥ 빨강(물음 0 · 바꾼 자리 sim/economy-sim-v2.js `t1789ArriveOne` 한 줄)', J(m4 && { n: m4.n, one: m4.one, zero: m4.zero }));
  }
  console.log(`\n=== T1789: 통과 ${pass} · 실패 ${fail} ===`);
  if (process.env.T1806_KEEP) console.log('TMP ' + TMP); else try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) {}
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
