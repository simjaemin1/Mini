#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 2
// === scripts/test-t1903-snap-cheap.js — 겹친 원자 저장 합치기(`T1903_SNAP_CHEAP` · T1916 부터 켬 기본 · `=0` 만 끔 · T1903 · 2026-12-08) ===========================
//
// ★왜: 원자 모드(전쟁 · 도적 점검 — 1020 서버 판은 날 46 부터 끝까지)에서 날 마감마다 원자 저장(마을 행 전부 + 메타 20 MB · 한 번 약 1초)이 세 번 잇달아 돌았다
//   (틱 꼬리 T1005 표 → 다음 틱 머리 저장 큐 → T1034 메타 표). 켬 = 원자 저장이 성공하면 그 앞에 쌓인 쓸 일 표 셋을 지운다(그 저장이 이미 더 늦은 값으로 덮었다).
//
// 지키는 것(하루 60초 · 마을 6 · 훅이 도적 점검 문 `t1544NeedsCheckpoint` 를 참으로 세워 원자 모드를 만든다 · T1827 하네스 꼴):
//   ① 글자 — 손잡이 `'0'` 만 끔(T1916 켬 기본) · 끔 갈래 = 종전 글자(메타 다시 파싱 · 표 그대로)
//   ② 끔 · 켬 나란히 날 1 → 3(날마다 한가운데 메타 저장 문을 한 번 더 두드려 같은 날 둘째 요청을 만든다) — 켬은 원자 저장(마을 행 전부를 한 번에 쓰는 저장)이 끔보다 적다 · 날 마감마다 적어도 한 번은 쓴다 ·
//      ★합친 횟수(`__t1903.stat().saves`) = 디스크에 실제로 쓴 원자 저장 수(합치기는 쓴 저장 뒤에만)
//   ③ 켬 · 하루 한가운데(날 머리 40 ~ 70 %) SIGKILL → 켬으로 다시 뜸: 거절 0 · 곳간 합 · 금고 · 명부 · 캐러밴 · 도적 칸 = 마지막 원자 저장 순간
//   ④ 미끼(훅이 villages.js 글자 한 자리만 바꿔 싣는다): B1 같은 날 둘째 요청부터 쓰지 않고 표만 지움 ⇒ ② ★줄 빨강
//   ⑤ [T1916] 값 '2'(T1005 틱 꼬리 표 · T1034 메타 표는 원자 모드에서 표만 · 다음 원자 저장이 들고 나감) — 두드림 없이 날 1 → 3:
//      ★날 마감마다 원자 저장 꼭 한 번 · 표만 든 셈 > 0 · 합친 횟수 = 쓴 원자 저장 수 · 원자 저장 밖 마을 행 쓰기(`updateVillageState`) 0 ·
//      미끼 B2 값 '2' 에서 틱 머리 원자 저장을 건너뜀(→ 저장 큐가 마을 한 줄씩 빠지고 T728 메타 문이 원자 저장) ⇒ ★줄 빨강
//   ⑥ [T1916] 값 '2' · 하루 한가운데 SIGKILL → 값 '2' 로 다시 뜸: 표만 든 것이 있던 채 끊어도 = 마지막 원자 저장 순간(그 뒤 표는 잃는 것이 계약)
// 실행: node scripts/test-t1903-snap-cheap.js   (존 아홉 번 · 약 15 ~ 20분)
'use strict';
const path = require('path'), fs = require('fs'), http = require('http');
const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) pass++; else fail++; console.log(`  ${c ? '✓' : '✗'} ${m}${d !== undefined ? '  ' + d : ''}`); };
const J = (o) => JSON.stringify(o);
const SAVE_LINE = '  const saved = _warSnapAtomicSave(); _warSnapSavePending = false; if (T1903_SNAP_CHEAP && saved) _t1903Absorb(); return saved;';
const HEAD_LINE = 'if (_warSnapNeedsAtomic() && (_warSnapSavePending || (state.saveQueue && state.saveQueue.length))) {';
const BAITS = [['B1 같은 날 둘째 요청부터 쓰지 않고 표만 지움', SAVE_LINE,
  '  if (T1903_SNAP_CHEAP && globalThis.__b1903 === (state.world.day | 0)) { _t1903Absorb(); return { rowBytes: new Map() }; } const saved = _warSnapAtomicSave(); _warSnapSavePending = false; if (T1903_SNAP_CHEAP && saved) { globalThis.__b1903 = state.world.day | 0; _t1903Absorb(); } return saved;'],
  ['B2 값 2 에서 틱 머리 원자 저장을 건너뜀', HEAD_LINE, 'if (!T1916_SNAP_ONE && _warSnapNeedsAtomic() && (_warSnapSavePending || (state.saveQueue && state.saveQueue.length))) {']];
const DAY = 60000;

console.log('\n=== T1903 겹친 원자 저장 합치기(`T1903_SNAP_CHEAP`) ===');
console.log('\n① 글자');
const V = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8');
ok(V.includes("const T1903_SNAP_CHEAP = process.env.T1903_SNAP_CHEAP !== '0';") && V.includes("const T1916_SNAP_ONE = process.env.T1903_SNAP_CHEAP !== '0' && process.env.T1903_SNAP_CHEAP !== '1';"),
  "손잡이 — 합치기 켬 기본(`'0'` 만 끔 · T1916) · 표만 들기는 미설정 · `'2'` 켬 기본 · `'1'` 끔(T1965)");
ok(V.split(SAVE_LINE).length === 2 && V.includes("_warSnapStored = T1903_SNAP_CHEAP ? _t1903LastSnap : Object.prototype.hasOwnProperty.call(JSON.parse(meta), 't1517WarSnap');"),
  '끔 갈래 = 종전(표를 안 지움 · 메타 글을 다시 파싱해 스냅 칸을 찾음)');
ok(V.split(HEAD_LINE).length === 2 && V.split('if (T1916_SNAP_ONE').length === 3, "[T1916] 틱 머리 원자 저장 문은 그대로 한 곳 · 값 '2' 갈래는 두 곳(T1005 틱 꼬리 · T1034 메타 표)");

const BASE = require('./lib-port').ports(16, 39780);
const TMP = require('./lib-tmp').dir('t1903');
const HOOK = path.join(TMP, 'hook.js');
fs.writeFileSync(HOOK, `'use strict';
const fs = require('fs'), Module = require('module');
const OUT = process.env.T1903_OUT, SCN = process.env.T1903_SCN || '', BAIT = process.env.T1903_BAIT || '', UNTIL = +(process.env.T1903_UNTIL || 3);
if (!OUT || !/zone\\.js$/.test(String(process.argv[1] || ''))) return;
const w = (o) => fs.writeFileSync(OUT, JSON.stringify(o));
if (BAIT) { const B = JSON.parse(BAIT); const prev = Module._extensions['.js']; Module._extensions['.js'] = function (m, f) {
  if (!/[\\\\/]server[\\\\/]villages\\.js$/.test(f)) return prev(m, f);
  let s = fs.readFileSync(f, 'utf8'); const n = s.split(B[0]).length - 1; if (n !== 1) { w({ err: 'bait n=' + n }); process.exit(3); } s = s.replace(B[0], B[1]); return m._compile(s, f); }; }
let V = null, B = null, forced = false, done = false;
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
const sum = (o) => { let s = 0; for (const k of Object.keys(o || {})) { const x = o[k]; if (typeof x === 'number' && Number.isFinite(x)) s += x; } return s; };
const vsnap = (st) => { const o = {}; for (const v of st.villages) if (v.econ && Number.isFinite(v.dbId)) o[v.dbId] = { g: sum(v.econ.storage), cash: +((v.econ.treasury && v.econ.treasury._cash) || 0), n: v.econ.npcs.length }; return o; };
const csnap = (st) => (st.world.caravans || []).filter((c) => !c._done).map((c) => ({ id: c.id, s: c.state, rr: c._returningRes || null, ra: +(c._returningAmt || 0), give: +(c.giveAmt || 0) })).sort((a, b) => a.id - b.id);
const bsnap = () => { const S = B && B.stats ? B.stats() : {}; return { gangs: B && B.gangs ? B.gangs().length : null, loot: S.loot | 0, conv: S.conv | 0, denForm: S.denForm | 0 }; };
const now = (st) => ({ v: vsnap(st), c: csnap(st), b: bsnap(), day: st.world.day | 0 });
const t = setInterval(() => {
  if (done) return;
  if (!V) V = find(/[\\\\/]server[\\\\/]villages\\.js$/); if (!B) B = find(/[\\\\/]server[\\\\/]bandits\\.js$/);
  if (B && !forced) { B.t1544NeedsCheckpoint = () => true; forced = true; }
  if (!V || !V.__t1551) return; const st = V.__t1551.st();
  if (SCN === 'read') { const R = V.t728Stat && V.t728Stat().restored; if (!st.world || !st.villages || !st.ready || !R) return;
    done = true; clearInterval(t); w(Object.assign({ phase: 'read', meta: R.meta, jump: R.jump | 0 }, now(st))); setTimeout(() => process.kill(process.pid, 'SIGKILL'), 50); return; }
  if (!st.ready || !st.world || !st.db || !st.db.saveVillagesAndMeta) return;
  done = true; clearInterval(t); go(st);
}, 20);
function go(st) {
  const real = st.db.saveVillagesAndMeta.bind(st.db); let last = null, dPrev = st.world.day | 0, dayAt = 0, d0 = st.world.day | 0;
  const nV = st.villages.filter((v) => v.econ && Number.isFinite(v.dbId)).length, perDay = {}; let atomic = 0;
  st.db.saveVillagesAndMeta = function () { const r = real.apply(this, arguments); const a = arguments[0].length >= nV; if (a) { atomic++; const d = st.world.day | 0; perDay[d] = (perDay[d] | 0) + 1; }
    last = Object.assign(now(st), { at: Date.now(), atomic: a }); return r; };
  let rowW = 0; if (st.db.updateVillageState) { const ru = st.db.updateVillageState.bind(st.db); st.db.updateVillageState = function () { rowW++; return ru.apply(this, arguments); }; }   // 원자 저장 밖 마을 행 한 줄 쓰기
  const stat = () => (V.__t1903 ? V.__t1903.stat() : null);
  let poked = null, nPoke = 0;   // 날 한가운데 메타 저장 문(_t728SaveMeta — T1034 캐러밴 표가 부르는 그 문)을 한 번 — 같은 날 둘째 원자 저장 요청
  const iv = setInterval(() => {
    if ((st.world.day | 0) !== dPrev) { dPrev = st.world.day | 0; dayAt = Date.now(); }
    if (SCN === 'count') { const into0 = Date.now() - dayAt; if (!process.env.T1903_NOPOKE && dayAt && into0 > 0.5 * ${DAY} && poked !== dPrev && !st.tickJobs && !st._t731 && !(st.saveQueue && st.saveQueue.length) && V.__t1775) { poked = dPrev; nPoke++; V.__t1775.metaSave(); }
      if ((st.world.day | 0) >= d0 + UNTIL && !st.tickJobs && !st._t731 && !(st.saveQueue && st.saveQueue.length)) {
      clearInterval(iv); w({ phase: 'count', d0, d1: st.world.day | 0, atomic, perDay, nPoke, rowW, stat: stat() }); process.kill(process.pid, 'SIGKILL'); } return; }
    if (!dayAt || !last || !last.atomic) return;
    if (st.tickJobs || st._t731 || (st.saveQueue && st.saveQueue.length)) return;
    const into = Date.now() - dayAt; const s0 = stat();
    if (process.env.T1903_NEEDHOLD && !(s0 && (s0.t1005Hold + s0.t1034Hold) > 0)) return;   // 값 '2' — 표만 든 것이 있는 채로 끊는다
    if (SCN === 'mid' && into > 0.4 * ${DAY} && into < 0.7 * ${DAY}) { clearInterval(iv); w({ phase: 'act', want: last, into, dayNow: st.world.day | 0, atomic, stat: stat() }); process.kill(process.pid, 'SIGKILL'); }
  }, 10);
}
`);
const zoneEnv = (db, port, extra) => Object.assign({}, process.env, { ZONE_ID: 'hanbando', PORT: String(port), DB_PATH: db, ENABLE_VILLAGES: '1', VILLAGE_MAX: '6',
  CENTRAL_URL: 'http://localhost:1', CENTRAL_SECRET: 't1903', T315_MAPBEDS: '0', VILLAGE_NPC_CAP: '1', T640_BOOT_SLICE: '0', ENABLE_WILDLIFE: '0', VILLAGE_DAY_MS: String(DAY) }, extra || {});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const exitOf = (c, ms) => new Promise((res) => { const k = setTimeout(() => { try { c.kill('SIGKILL'); } catch (e) {} }, ms); c.on('exit', (code) => { clearTimeout(k); res(code); }); });
const until = async (fn, ms, every) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await fn(); if (v) return v; await sleep(every || 1000); } return null; };
const health = (port) => new Promise((res) => { const q = http.get({ host: '127.0.0.1', port, path: '/health', timeout: 5000 }, (r) => { r.resume(); res(r.statusCode === 200); }); q.on('error', () => res(false)); q.on('timeout', () => { q.destroy(); res(false); }); });
//   ★[하네스 린트 ⑬a] 띄운 뒤 첫 기다림 = 준비 증인(`/health`) — 부팅 길이를 가정하지 않는다(상한 300초)
const up = async (db, port, extra, ms) => {
  const env = zoneEnv(db, port, extra); env.NODE_OPTIONS = ((env.NODE_OPTIONS || '') + ' --require ' + HOOK).trim();
  const log = path.join(TMP, 'z' + port + '.' + Date.now() + '.log'), lf = fs.openSync(log, 'a');
  const c = spawn(process.execPath, [path.join(ROOT, 'server', 'zone.js')], { cwd: ROOT, env, stdio: ['ignore', lf, lf] }); fs.closeSync(lf); const x = exitOf(c, ms || 600000);
  await Promise.race([until(() => health(port), 300000, 500), x]); return { c, x, log }; };
const readJ = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const near = (x, y) => Math.abs(x - y) < 1e-6;
const sameV = (a, b) => !!(a && b) && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((id) => a[id] && b[id] && near(a[id].g, b[id].g) && near(a[id].cash, b[id].cash) && a[id].n === b[id].n);
const sameC = (a, b) => !!(a && b) && a.length === b.length && a.every((x, i) => { const y = b[i]; return y && x.id === y.id && x.s === y.s && x.rr === y.rr && near(x.ra, y.ra) && near(x.give, y.give); });
const ON = { T1903_SNAP_CHEAP: '1' }, OFF = { T1903_SNAP_CHEAP: '0' }, TWO = { T1903_SNAP_CHEAP: '2' };
const count = async (tag, port, env) => { const db = path.join(TMP, tag + '.db'), out = path.join(TMP, tag + '.json');
  const z = await up(db, port, Object.assign({ T1903_OUT: out, T1903_SCN: 'count' }, env), 900000); await until(async () => (readJ(out) ? 1 : null), 880000, 500);
  try { z.c.kill('SIGKILL'); } catch (e) {} await z.x; return readJ(out); };

(async () => {
  console.log('\n② 끔 · 켬 나란히 날 1 → 3(원자 모드 · 마을 6)');
  const NP = { T1903_NOPOKE: '1' };
  const [c0, c1, cb, c2, cb2] = await Promise.all([count('cnt-off', BASE, OFF), count('cnt-on', BASE + 2, ON), count('cnt-bait', BASE + 4, Object.assign({ T1903_BAIT: J([BAITS[0][1], BAITS[0][2]]) }, ON)),
    count('cnt-two', BASE + 8, Object.assign({}, NP, TWO)), count('cnt-bait2', BASE + 10, Object.assign({ T1903_BAIT: J([BAITS[1][1], BAITS[1][2]]) }, NP, TWO))]);
  const days = (c) => (c ? Object.keys(c.perDay).map(Number).filter((d) => d > c.d0 && d <= c.d1) : []);
  ok(!!(c0 && c1) && c0.atomic >= 3 && !(c0.stat && c0.stat.on) && c0.stat && c0.stat.saves === 0, '[상황] 끔 판이 원자 모드로 날마다 원자 저장을 한다 · 합치기 0', J(c0 && { atomic: c0.atomic, perDay: c0.perDay, stat: c0.stat }));
  ok(!!(c0 && c1) && c1.atomic < c0.atomic && days(c1).length >= c1.d1 - c1.d0, '★켬 — 원자 저장이 끔보다 적고 · 날 마감마다 적어도 한 번은 쓴다', J(c1 && { off: c0 && c0.atomic, on: c1.atomic, perDay: c1.perDay, d: [c1.d0, c1.d1] }));
  ok(!!(c1 && c1.stat) && c1.stat.on && c1.stat.saves === c1.atomic && c1.stat.saves > 0, '★★켬 — 합친 횟수 = 디스크에 실제로 쓴 원자 저장 수(합치기는 쓴 저장 뒤에만)', J(c1 && Object.assign({ atomic: c1.atomic, nPoke: c1.nPoke }, c1.stat)));
  ok(!!(cb && cb.stat) && cb.stat.saves !== cb.atomic, `미끼 B1 ${BAITS[0][0]} ⇒ ② ★★줄 빨강(바꾼 자리 villages.js \`_warSnapRequest\` 한 곳)`, J(cb && { stat: cb.stat, atomic: cb.atomic, nPoke: cb.nPoke, err: cb.err }));

  console.log("\n⑤ [T1916] 값 '2' · 두드림 없이 날 1 → 3");
  const once = (c) => !!c && c.d1 > c.d0 && Array.from({ length: c.d1 - c.d0 }, (_, i) => c.d0 + 1 + i).every((d) => (c.perDay[d] | 0) === 1);
  ok(!!(c2 && c2.stat) && c2.stat.one && (c2.stat.t1005Hold + c2.stat.t1034Hold) > 0, "[상황] 값 '2' 판이 원자 모드에서 표만 든 일이 있었다(T1005 · T1034)", J(c2 && { stat: c2.stat, perDay: c2.perDay }));
  ok(once(c2) && c2.stat.saves === c2.atomic && c2.rowW === 0, "★★값 '2' — 날 마감마다 원자 저장 꼭 한 번 · 합친 횟수 = 쓴 원자 저장 수 · 원자 저장 밖 마을 행 쓰기 0", J(c2 && { atomic: c2.atomic, perDay: c2.perDay, d: [c2.d0, c2.d1], saves: c2.stat && c2.stat.saves, rowW: c2.rowW }));
  ok(!(once(cb2) && cb2.stat && cb2.stat.saves === cb2.atomic && cb2.rowW === 0), `미끼 B2 ${BAITS[1][0]} ⇒ ⑤ ★★줄 빨강(바꾼 자리 villages.js 틱 머리 원자 저장 문 한 곳)`, J(cb2 && { atomic: cb2.atomic, perDay: cb2.perDay, rowW: cb2.rowW, err: cb2.err, stat: cb2.stat }));

  console.log('\n③ 켬 · 하루 한가운데 SIGKILL → 켬으로 다시 뜸');
  const mid = async (tag, port, env) => { const db = path.join(TMP, tag + '.db'), out = path.join(TMP, tag + '.act.json'), out2 = path.join(TMP, tag + '.read.json');
  let z = await up(db, port, Object.assign({ T1903_OUT: out, T1903_SCN: 'mid' }, env), 900000); await until(async () => (readJ(out) ? 1 : null), 880000, 250); try { z.c.kill('SIGKILL'); } catch (e) {} await z.x;
  const A = readJ(out);
  z = await up(db, port + 1, Object.assign({ T1903_OUT: out2, T1903_SCN: 'read' }, env), 400000); await until(async () => (readJ(out2) ? 1 : null), 380000, 250); try { z.c.kill('SIGKILL'); } catch (e) {} await z.x;
  const R = readJ(out2), lg = fs.readFileSync(z.log, 'utf8'), m = lg.match(/WAR_SNAP: [^\n]*/); return { A, R, m }; };
  const [M1, M2] = await Promise.all([mid('mid', BASE + 6, ON), mid('mid2', BASE + 12, Object.assign({ T1903_NEEDHOLD: '1' }, TWO))]);
  { const { A, R, m } = M1;
  ok(!!(A && A.want) && A.want.atomic && A.stat && A.stat.saves > 0, '[상황] 켬 · 원자 저장(합치기 돈 뒤)이 있었고 날 머리 40 ~ 70 % 에서 끊음', J(A && { day: A.dayNow, into: A.into, atomic: A.atomic, stat: A.stat }));
  ok(!!(A && A.want && R) && !m && R.meta === true && sameV(A.want.v, R.v) && sameC(A.want.c, R.c) && J(A.want.b) === J(R.b),
    '★★켬 — 거절 0 · 곳간 합 · 금고 · 명부 · 캐러밴 · 도적 칸 = 마지막 원자 저장 순간', J({ want: A && A.want && A.want.day, rday: R && R.day, jump: R && R.jump, snapErr: m && m[0], vOk: !!(A && R) && sameV(A.want.v, R.v), cOk: !!(A && R) && sameC(A.want.c, R.c) })); }

  console.log("\n⑥ [T1916] 값 '2' · 하루 한가운데 SIGKILL → 값 '2' 로 다시 뜸");
  { const { A, R, m } = M2;
  ok(!!(A && A.want && A.stat) && A.want.atomic && A.stat.saves > 0 && (A.stat.t1005Hold + A.stat.t1034Hold) > 0, "[상황] 값 '2' · 원자 저장이 있었고 표만 든 일이 있던 채 날 머리 40 ~ 70 % 에서 끊음", J(A && { day: A.dayNow, into: A.into, atomic: A.atomic, stat: A.stat }));
  ok(!!(A && A.want && R) && !m && R.meta === true && sameV(A.want.v, R.v) && sameC(A.want.c, R.c) && J(A.want.b) === J(R.b),
    "★★값 '2' — 거절 0 · 곳간 합 · 금고 · 명부 · 캐러밴 · 도적 칸 = 마지막 원자 저장 순간", J({ want: A && A.want && A.want.day, rday: R && R.day, jump: R && R.jump, snapErr: m && m[0], vOk: !!(A && R) && sameV(A.want.v, R.v), cOk: !!(A && R) && sameC(A.want.c, R.c) })); }

  console.log(`\n=== T1903: 통과 ${pass} · 실패 ${fail} ===`);
  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) {}
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
// [T2266 탐침] 긴 판 전부 만짐 — 조각 분 재기(되돌림)
