#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 2
// === scripts/test-t2186-meal-journal.js — 구제 한 끼도 곳간 거래 일지 길로(T2186 · 새 손잡이 없음 · 있는 `T1984_DOOR_JOURNAL` 안 · 2026-12-13) ======
//
// ★왜: 쓰러진 손님을 마을이 살릴 때 곳간에서 한 끼(`zone.js _villageMeal`)를 내고 그 마을 행을 이 순간 쓴다(`t1005Save(vil,'meal')`). 원자 모드(전쟁 · 도적 점검 중)
//   에서는 그 한 줄이 온 세계 원자 저장(1.6 ~ 2.0초 · T2176 덧)이 됐다. 한 끼가 바꾸는 것은 곳간 food 칸 + 로트 장부뿐(가방 +1 −1 = 0 → 문 빚 줄 없음)이라
//   T1996 일지 한 줄로 든다 — 다시 뜰 때 `_t2001Replay` 가 얹는다.
// 지키는 것(존 하나 · 마을 6 · 하루 6시간 · 훅이 도적 점검 문 `t1544NeedsCheckpoint` 를 참으로 세워 원자 모드 · T2001 하네스 꼴 · 판은 스스로 SIGKILL):
//   ① 글자 — `_villageMeal` 의 일지 들머리가 곳간 뺌 앞 · 일지를 못 쓰면 종전 `t1005Save(vil,'meal')` · 미끼 자리가 한 곳씩
//   ② 켬 · 원자 모드: 한 끼 둘(손님 둘) = 온 세계 저장 0 · 일지 2줄(door 'meal') · 먹음(허기 올림) · 가방 0(먹고 남김 0) · 곳간 food 만 줆
//   ③ SIGKILL → 다시 뜸: 얹은 곳간 = 마지막 행 + 두 끼 몫(품목마다) = 죽기 전 곳간 · 일지 0줄 · 로트 장부 = 곳간 칸(`GL.check` 그 마을 0) — 두 번 생김 0 · 사라짐 0
//   ④ `T1984_DOOR_JOURNAL=0`(원자 모드): 한 끼마다 온 세계 원자 저장 1 · 일지 0 = 종전 길 · 다시 뜬 곳간 = 죽기 전(행에 이미 듦)
//   ⑤ 원자 모드 밖(켬 · 훅이 점검 문을 안 세움): 일지 0 · 온 세계 저장 0 · 행 = 죽기 전 곳간(종전 행 쓰기 그대로)
//   ⑥ 미끼(훅이 글자를 바꿔 싣는다): K1 일지 들머리를 뺌(토큰 null) ⇒ ② 빨강(원자 저장으로) ·
//      K2 들머리를 곳간 뺌 뒤로(일지 줄에 차 0) ⇒ ③ 빨강(다시 뜨면 한 끼가 사라짐 — "일지 줄이 써졌다"만으로는 안 지켜진다는 증인)
// 실행: node scripts/test-t2186-meal-journal.js   (존 일곱 · 사슬 다섯 나란히 · 약 3분)
'use strict';
const path = require('path'), fs = require('fs');
const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) pass++; else fail++; console.log(`  ${c ? '✓' : '✗'} ${m}${d !== undefined ? '  ' + d : ''}`); };
const J = (o) => JSON.stringify(o);
const BEGIN_LINE = "  const _tj = SimVillages.t1996Begin ? SimVillages.t1996Begin(vil, 'meal') : null;";
const SAVE_HEAD = "  if (!(_tj && SimVillages.t2186Write && SimVillages.t2186Write(_tj)) && SimVillages.t1005Save) SimVillages.t1005Save(vil, 'meal');";
const BAITS = {
  k1: ['K1 일지 들머리를 뺌(토큰 null)', [['zone', BEGIN_LINE, '  const _tj = null;']]],
  k2: ['K2 들머리를 곳간 뺌 뒤로(일지 줄 차 0)', [['zone', BEGIN_LINE, '  let _tj = null;'],
    ['zone', SAVE_HEAD, "  if (!((_tj = SimVillages.t1996Begin(vil, 'meal')) && SimVillages.t2186Write && SimVillages.t2186Write(_tj)) && SimVillages.t1005Save) SimVillages.t1005Save(vil, 'meal');"]]],
};

console.log('\n=== T2186 구제 한 끼 → 곳간 거래 일지(`T1984_DOOR_JOURNAL`) ===');
console.log('\n① 글자');
const Z = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8'), V = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8');
{
  const meal = Z.slice(Z.indexOf('function _villageMeal(p, vid)'), Z.indexOf('function _noteRescueEvent('));
  const iB = meal.indexOf(BEGIN_LINE), iW = meal.indexOf('SimVillages.playerVillageWithdraw(vil, p.inventory'), iS = meal.indexOf(SAVE_HEAD), iE = meal.indexOf('doEat(p, r.item');
  ok(iB > 0 && iW > iB && iS > iW && iE > iS, '일지 들머리 = 곳간 뺌 앞 · 일지 줄 또는 종전 `t1005Save(vil,\'meal\')` = 뺌 뒤 · 먹임 앞', J({ iB, iW, iS, iE }));
  ok(Z.split(BEGIN_LINE).length === 2 && Z.split(SAVE_HEAD).length === 2 && /t2186Write: \(tok\) => !!tok && _t1996Write\(tok\)/.test(V), '미끼 자리가 한 곳씩 · 내보낸 문 = `_t1996Write` 그대로(새 표 · 새 저장 꼴 0)');
}
const TMP = require('./lib-tmp').dir('t2186');
const HOOK = path.join(TMP, 'hook.js');
fs.writeFileSync(HOOK, `'use strict';
const fs = require('fs'), Module = require('module');
const OUT = process.env.T2186_OUT, BAIT = process.env.T2186_BAIT || '', MODE = process.env.T2186_MODE || '', CALM = process.env.T2186_CALM === '1';
if (!OUT || !/zone\\.js$/.test(String(process.argv[1] || ''))) return;
const w = (o) => fs.writeFileSync(OUT, JSON.stringify(o));
if (BAIT) { const BS = JSON.parse(BAIT); const prev = Module._extensions['.js']; Module._extensions['.js'] = function (m, f) {
  const mine = BS.filter((B) => new RegExp('[\\\\\\\\/]server[\\\\\\\\/]' + B[0] + '\\\\.js$').test(f)); if (!mine.length) return prev(m, f);
  let s = fs.readFileSync(f, 'utf8'); for (const B of mine) { const n = s.split(B[1]).length - 1; if (n !== 1) { w({ err: 'bait n=' + n }); process.exit(3); } s = s.replace(B[1], B[2]); } return m._compile(s, f); }; }
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
const nums = (o) => { const r = {}; for (const [k, x] of Object.entries(o || {})) if (typeof x === 'number') r[k] = x; return r; };
const cap = {}; let wrapped = false;
const early = setInterval(() => {
  if (!wrapped) { const D = find(/[\\\\/]server[\\\\/]zone-local-db\\.js$/); if (D && D.updateVillageState) { const real = D.updateVillageState;
    D.updateVillageState = function (id, econ) { const r = real.apply(this, arguments); if (/_t2001Replay/.test(new Error().stack || '')) { try { cap[id] = nums(JSON.parse(econ).storage); } catch (e) {} } return r; }; wrapped = true; } }
  if (wrapped) clearInterval(early);
}, 2);
let Vv = null, Bd = null, forced = false, done = false;
// ★[T2266] 무엇을 기다리나 증인 — CI 에서 같은 글자가 31초에 끝난 판과 180초에 잘린 판(RC 124 · 런 50224779207 서버 2/3)이 갈렸다.
//   기다리는 까닭이 바뀔 때마다 한 줄(존 로그) — 부모가 상한에 끊을 때 마지막 줄을 화면에 싣는다. 조건 · 단언은 그대로.
let why = '', whyN = 0; const W8 = (r) => { whyN++; if (r !== why) { why = r; console.log('T2186W wait ' + r + ' @' + whyN); } return false; };
const t = setInterval(() => {
  if (done) return;
  if (!Vv) Vv = find(/[\\\\/]server[\\\\/]villages\\.js$/); if (!Bd) Bd = find(/[\\\\/]server[\\\\/]bandits\\.js$/);
  if (Bd && !forced && !CALM) { Bd.t1544NeedsCheckpoint = () => true; forced = true; }
  if (!Vv || !Vv.__t1551) return W8('villages-module'); const st = Vv.__t1551.st();
  if (!st.ready || !st.world || !st.db || !st.db.saveVillagesAndMeta || st.tickJobs || st._t731) return W8(['ready', 'world', 'db', 'tickJobs', '_t731'].filter((k) => k === 'tickJobs' || k === '_t731' ? !!st[k] : !st[k]).join('+') || 'saveVillagesAndMeta');
  const Zm = find(/[\\\\/]server[\\\\/]zone\\.js$/); if (!Zm || !Zm.__testBind) return W8('zone-testBind');
  const H = Zm.__testBind();
  if (H.GL && !st.villages.every((v) => !v.econ || (() => { const r = H.GL.journalBegin(v.econ); if (r) H.GL.journalEnd(); return r; })())) return W8('journalBegin');
  done = true; clearInterval(t);
  try { go(st, H); } catch (e) { w({ err: String(e && e.stack || e).slice(0, 800) }); }
  setTimeout(() => process.kill(process.pid, 'SIGKILL'), 50);
}, 50);
function go(st, H) {
  const out = { mode: MODE, calm: CALM, rep: Vv.__t1996.replay(), cap, meals: [], errs: [] };
  const realS = st.db.saveVillagesAndMeta.bind(st.db); let nAtomic = 0;
  const VS = st.villages.filter((v) => v.econ && Number.isFinite(v.dbId));
  st.db.saveVillagesAndMeta = function (rows) { if (rows.length >= VS.length) nAtomic++; return realS.apply(this, arguments); };
  const nJ = () => (st.db.doorJournalOn && st.db.doorJournalOn() ? st.db.getDoorJournal(st.zoneId).length : 0);
  out.nJ0 = nJ(); out.atomicMode = !!(Vv.__t1996 && Bd && Bd.t1544NeedsCheckpoint && Bd.t1544NeedsCheckpoint());
  const sorted = VS.slice().sort((a, b) => (b.econ.npcs.length - a.econ.npcs.length) || (a.dbId - b.dbId));
  const vil = sorted[0], VID = vil.dbId, E = vil.econ; out.vid = VID;
  const glBad = () => { try { return (H.GL.check([E]).bad || []).length; } catch (e) { return -1; } };
  if (MODE === 'boot') { out.after = nums(E.storage); out.glBad = glBad(); w(out); return; }
  if (E.storage.food != null) E.storage.food = (+E.storage.food || 0) + 400;
  out.seedAtomic = (() => { const a0 = nAtomic; Vv.t983Save(vil); return nAtomic - a0; })();
  out.base = nums(E.storage);
  const sub = (a, b) => { const d = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = (a[k] || 0) - (b[k] || 0); if (Math.abs(x) > 1e-9) d[k] = x; } return d; };
  for (let i = 1; i <= 2; i++) {
    const p = { pid: 'p_t2186_' + i, playerId: 'anon_t2186_' + i, name: '구제', persistent: false, x: 0, y: 0, floor: 0, hp: 1, maxHp: 100, hunger: 0, thirst: 0,
      inventory: {}, toolItems: [], equipment: [], equipSlots: {}, craftSkill: {}, oreLedger: {}, oreCarry: {}, dishes: [], lots: {}, isNpc: false, isDown: true, vx: 0, vy: 0, ws: { readyState: 1, send() {} } };
    H.players.set(p.pid, p);
    const a0 = nAtomic, j0 = nJ(), g0 = nums(E.storage); let r = null;
    try { r = H._villageMeal(p, VID); } catch (e) { out.errs.push(String(e && e.message || e).slice(0, 200)); }
    out.meals.push({ i, atomic: nAtomic - a0, journal: nJ() - j0, fed: !!(r && r.fed), lifted: r && r.lifted, hunger: p.hunger, thirst: p.thirst, bag: nums(p.inventory), granD: sub(nums(E.storage), g0) });
  }
  out.before = nums(E.storage); out.glBadBefore = glBad(); out.lines = (st.db.doorJournalOn && st.db.doorJournalOn()) ? st.db.getDoorJournal(st.zoneId).map((r) => ({ vid: r.vid, door: r.door })) : [];
  out.stat = Vv.__t1996.stat();
  w(out);
}
`);
const DAY0 = 6 * 3600000;   // 하루 6시간 — 사슬이 날 경계를 건너면 원자 모드 부팅이 `WAR_SNAP_INVALID` 로 멈춘다(T2001 와 같음)
//   ★[T2286] 하루 6시간만으로는 날 경계를 못 피한다 — 세계 시계 원점(`worldEpoch`)이 0 이라 경계가 벽시계 고정 시각(UTC 0 · 6 · 12 · 18시)에 서고,
//     동쪽 마을의 현지 자정 창(T731 · 하루의 17 ~ 28 % 먼저)이 UTC 04:18 ~ 05:00 · 10:18 ~ 11:00 · 16:18 ~ 17:00 · 22:18 ~ 23:00 에 열린다(6시간 하루면 창이 한 시간 남짓).
//     그 사이에 뜬 판은 훅이 창이 닫히기(`_t731` 빔)를 기다리다 판 상한에 닿았다(CI 빨강 시각이 다 이 띠 — 보고/T2286).
//     ⇒ 하루 길이를 6시간 곁에서 잡아 "지금"이 세계 하루의 T2186_PHASE(기본 0.35) 자리에 오게 한다(현지 몫 0.35 ~ 0.63 · 판 20분 = 하루 0.06 — 자정 창에서 멀다).
//     오늘을 박지 않고 판 머리의 시각에서 셈한다(하네스 규약 ② — 주입). `T2186_PHASE=0.8` 처럼 주면 창 안에서 뜬다(옛 꼴 재현).
const PHASE = Number.isFinite(+process.env.T2186_PHASE) && process.env.T2186_PHASE !== '' && process.env.T2186_PHASE != null ? +process.env.T2186_PHASE : 0.35;
const DAY = Math.round(Date.now() / (Math.floor(Date.now() / DAY0) + PHASE));
const zoneEnv = (db, port, extra) => Object.assign({}, process.env, { ZONE_ID: 'hanbando', PORT: String(port), DB_PATH: db, ENABLE_VILLAGES: '1', VILLAGE_MAX: '6',
  CENTRAL_URL: 'http://localhost:1', CENTRAL_SECRET: 't2186', T315_MAPBEDS: '0', VILLAGE_NPC_CAP: '1', T640_BOOT_SLICE: '0', ENABLE_WILDLIFE: '0', VILLAGE_DAY_MS: String(DAY), T1984_DOOR_JOURNAL: '1' }, extra || {});
const exitOf = (c, ms) => new Promise((res) => { const k = setTimeout(() => { try { c.kill('SIGKILL'); } catch (e) {} }, ms); c.on('exit', (code, sig) => { clearTimeout(k); res(code == null ? sig : code); }); });
const readJ = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
let PORT = require('./lib-port').ports(10, 40400), nRun = 0;
const run = async (tag, db, extra) => {
  const out = path.join(TMP, tag + '.json'), port = PORT + (nRun++);
  const env = zoneEnv(db, port, Object.assign({ T2186_OUT: out }, extra)); env.NODE_OPTIONS = ((env.NODE_OPTIONS || '') + ' --require ' + HOOK).trim();
  const log = path.join(TMP, tag + '.log'), lf = fs.openSync(log, 'a');
  const c = spawn(process.execPath, [path.join(ROOT, 'server', 'zone.js')], { cwd: ROOT, env, stdio: ['ignore', lf, lf] }); fs.closeSync(lf);
  //   ★[하네스 린트 ⑬a] 준비 증인 = 훅이 쓴 결과 파일 · 또는 존 종료 코드 · 상한 600초
  //   ★[T2266] 상한 150초(러너 180초 안) — 끊기면 그 판 이름과 훅이 기다리던 마지막 까닭을 화면에(RC 124 로 말없이 잘리지 않게 · 그 판은 결과 파일이 없어 단언이 빨강)
  const code = await exitOf(c, 150000); const r = readJ(out) || {}; r.code = code;
  if (code === 'SIGKILL' && !r.meals && !r.err) { let L = ''; try { L = fs.readFileSync(log, 'utf8'); } catch (e) {} const ws = L.match(/T2186W wait [^\n]*/g) || [];
    console.log(`  [T2266 증인] ${tag} — 150초 안에 안 끝남 · 훅이 기다리던 까닭(바뀐 차례): ${ws.slice(-4).join(' → ') || '줄 0(훅이 안 실림 · 부팅 전)'} · 로그 끝: ${L.slice(-200).replace(/\s+/g, ' ')}`); }
  return r;
};
const { DatabaseSync } = require('node:sqlite');
const dbRead = (db) => { const d = new DatabaseSync(db); try {
  const rows = {}; for (const r of d.prepare('SELECT id, econ_state FROM villages').all()) { try { const s = JSON.parse(r.econ_state).storage || {}; const o = {}; for (const [k, x] of Object.entries(s)) if (typeof x === 'number') o[k] = x; rows[r.id] = o; } catch (e) {} }
  const has = !!d.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='village_door_journal'").get();
  const jr = has ? d.prepare('SELECT vid, seq, door FROM village_door_journal ORDER BY vid, seq').all().map((r) => Object.assign({}, r)) : [];
  return { rows, jr };
} finally { d.close(); } };
const sameS = (a, b) => { const bad = []; for (const k of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) { const x = (a || {})[k] || 0, y = (b || {})[k] || 0; if (Math.abs(x - y) > 1e-6 * Math.max(1, Math.abs(x), Math.abs(y))) bad.push([k, +x.toFixed(4), +y.toFixed(4)]); } return bad; };
const addD = (a, ds) => { const o = Object.assign({}, a); for (const d of ds) for (const [k, x] of Object.entries(d || {})) o[k] = (o[k] || 0) + x; return o; };

(async () => {
  //   ★[T2266 하네스] 새 세계 부팅(마을 지음)이 한 번에 CPU 60초 남짓이다(혼자 4코어 · 다섯을 나란히 95초 · 두 번째 부팅은 4.7초) — 종전엔 사슬 다섯이 저마다 새 세계를 지어
  //   2코어 CI 에서 180초 상한에 닿았다(RC 124 · 런 49212004629 · 49213220414 · 49213692925 서버 2/3 셋 다). ⇒ 일지 켬 · 끔 두 가지 씨앗 세계를 **한 번씩만** 짓고(둘이 나란히)
  //   사슬은 그 DB 를 복사해 시작한다. 단언 · 판 순서(한 끼 → SIGKILL → 다시 뜸)는 그대로.
  const seed = async (tag, extra) => { const db = path.join(TMP, 'seed-' + tag + '.db'); await run('seed-' + tag, db, Object.assign({ T2186_MODE: 'boot' }, extra));
    try { const d = new DatabaseSync(db); try { d.exec('PRAGMA wal_checkpoint(TRUNCATE)'); } finally { d.close(); } } catch (e) {} return db; };
  const [SEED_ON, SEED_OFF] = await Promise.all([seed('on', {}), seed('off', { T1984_DOOR_JOURNAL: '0' })]);
  const chain = async (tag, steps, seedDb) => { const db = path.join(TMP, tag + '.db'); fs.copyFileSync(seedDb, db); for (const x of ['-wal', '-shm']) { try { fs.copyFileSync(seedDb + x, db + x); } catch (e) {} }
    const R = {}; for (const [k, extra] of steps) { R[k] = await run(tag + '-' + k, db, extra); R[k + 'Db'] = dbRead(db); } return R; };
  const MEAL = { T2186_MODE: 'meal' }, BOOT = { T2186_MODE: 'boot' };
  const [A, F, C, K1, K2] = await Promise.all([
    chain('a', [['m', MEAL], ['b', BOOT]], SEED_ON),
    chain('f', [['m', Object.assign({ T1984_DOOR_JOURNAL: '0' }, MEAL)], ['b', Object.assign({ T1984_DOOR_JOURNAL: '0' }, BOOT)]], SEED_OFF),
    chain('c', [['m', Object.assign({ T2186_CALM: '1' }, MEAL)]], SEED_ON),
    chain('k1', [['m', Object.assign({ T2186_BAIT: J(BAITS.k1[1]) }, MEAL)]], SEED_ON),
    chain('k2', [['m', Object.assign({ T2186_BAIT: J(BAITS.k2[1]) }, MEAL)], ['b', Object.assign({ T2186_BAIT: J(BAITS.k2[1]) }, BOOT)]], SEED_ON),
  ]);
  const brief = (m) => (m.meals || []).map((x) => [x.i, x.atomic, x.journal, x.fed, x.granD]);
  console.log('\n② 켬 · 원자 모드 — 한 끼 둘');
  const M = A.m || {};
  ok(!M.err && M.atomicMode && M.seedAtomic === 1 && (M.meals || []).length === 2 && M.meals.every((x) => x.fed && x.atomic === 0 && x.journal === 1), '[상황 · 자명 통과 금지] 원자 모드 · 바탕 행 = 원자 저장 1 → 한 끼마다 온 세계 저장 0 · 일지 1줄', J({ err: M.err, seed: M.seedAtomic, meals: brief(M) }));
  ok((M.lines || []).length === 2 && M.lines.every((l) => l.door === 'meal' && l.vid === M.vid), '일지 줄 = door \'meal\' 둘(그 마을)', J(M.lines));
  ok((M.meals || []).every((x) => (x.lifted || []).length >= 1 && Object.keys(x.bag).every((k) => Math.abs(x.bag[k]) < 1e-9) && Object.keys(x.granD).length === 1 && x.granD.food < 0), '먹음(허기 · 갈증 올림) · 가방 남김 0 · 곳간은 food 칸만 줆', J((M.meals || []).map((x) => [x.lifted, x.hunger, x.thirst, x.bag, x.granD])));
  ok(M.glBadBefore === 0, '죽기 전 로트 장부 = 곳간 칸(GL.check 0)', J(M.glBadBefore));
  console.log('\n③ SIGKILL → 다시 뜸');
  const R1 = A.mDb, row = R1.rows[M.vid], exp = addD(row, (M.meals || []).map((x) => x.granD)), got = (A.b && A.b.cap || {})[M.vid];
  ok(!!row && sameS(row, M.base).length === 0 && R1.jr.length === 2, '[상황] 죽은 뒤 행 = 바탕(두 끼 안 듦) · 일지 2줄', J({ mis: row && sameS(row, M.base), jr: R1.jr.length }));
  ok(!!got && sameS(got, exp).length === 0 && sameS(got, M.before).length === 0, '★★얹은 곳간 = 마지막 행 + 두 끼 몫 = 죽기 전 곳간(두 번 생김 0 · 사라짐 0)', J({ mis: got ? sameS(got, M.before) : 'no-cap', food: [row && row.food, got && got.food, M.before && M.before.food] }));
  ok(A.b && A.b.rep && A.b.rep.lines === 2 && A.bDb.jr.length === 0 && A.b.glBad === 0, '얹은 줄 2 · 다시 뜬 뒤 일지 0줄 · 로트 장부 = 곳간 칸(GL.check 0)', J({ rep: A.b && A.b.rep && { lines: A.b.rep.lines, skip: A.b.rep.skip, neg: A.b.rep.neg }, left: A.bDb.jr.length, gl: A.b && A.b.glBad }));
  console.log('\n④ `T1984_DOOR_JOURNAL=0` — 종전 길');
  const MF = F.m || {};
  ok(!MF.err && MF.atomicMode && (MF.meals || []).length === 2 && MF.meals.every((x) => x.fed && x.atomic === 1 && x.journal === 0), '한 끼마다 온 세계 원자 저장 1 · 일지 0', J(brief(MF)));
  ok(!!F.mDb.rows[MF.vid] && sameS(F.mDb.rows[MF.vid], MF.before).length === 0 && F.b && F.b.rep && !(F.b.rep.lines > 0) && sameS(F.b.after || {}, MF.before).filter((x) => x[0] === 'food').length <= 1, '죽은 뒤 행 = 죽기 전 곳간(행에 이미 듦) · 얹을 줄 0', J({ mis: sameS(F.mDb.rows[MF.vid], MF.before), lines: F.b && F.b.rep && F.b.rep.lines }));
  console.log('\n⑤ 원자 모드 밖(켬)');
  const MC = C.m || {};
  ok(!MC.err && !MC.atomicMode && (MC.meals || []).length === 2 && MC.meals.every((x) => x.fed && x.atomic === 0 && x.journal === 0) && sameS(C.mDb.rows[MC.vid], MC.before).length === 0, '일지 0 · 온 세계 저장 0 · 행 = 죽기 전 곳간(종전 행 쓰기)', J({ meals: brief(MC), mis: C.mDb.rows[MC.vid] && sameS(C.mDb.rows[MC.vid], MC.before) }));
  ok([A.m, A.b, F.m, F.b, C.m].every((r) => r && !r.err && !(r.errs || []).length), '판 오류 0', J([A.m, A.b, F.m, F.b, C.m].map((r) => r && (r.err || r.errs))));
  console.log('\n⑥ 미끼');
  const MK1 = K1.m || {};
  ok(!(MK1.meals || []).every((x) => x.atomic === 0 && x.journal === 1), `미끼 ${BAITS.k1[0]} ⇒ ② 빨강(바꾼 자리 zone.js _villageMeal 한 곳)`, J({ err: MK1.err, meals: brief(MK1) }));
  const MK2 = K2.m || {}, gotK = (K2.b && K2.b.cap || {})[MK2.vid];
  ok((MK2.meals || []).every((x) => x.atomic === 0 && x.journal === 1) && !(gotK && sameS(gotK, MK2.before).length === 0), `미끼 ${BAITS.k2[0]} ⇒ ③ ★★ 빨강(일지 줄은 써졌는데 다시 뜨면 한 끼가 사라짐 · 바꾼 자리 zone.js _villageMeal 두 줄)`, J({ err: MK2.err, meals: brief(MK2), food: [MK2.before && MK2.before.food, gotK && gotK.food] }));
  console.log(`\n=== T2186: 통과 ${pass} · 실패 ${fail} ===`);
  process.exit(fail ? 1 : 0);
})();
