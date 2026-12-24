#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 2
// === scripts/test-t1827-snap-boundary.js — 원자 모드(전쟁 · 도적 점검)에서 끊긴 판이 날을 넘겨 다시 떠도 스냅 거절 없이 마지막 원자 저장 순간으로 뜬다(`T1827_SNAP_BOUNDARY` · 끔 기본 · T1827 · 2026-12-07) ==========
//
// ★왜: 부팅 차례가 `_t728Restore`(멈춘 동안의 날 뜀 · T728 ⑥) → `_warSnapRestore`(스냅 날 = 세계 날 검사). 꺼진 동안 벽시계 날이 하나라도 넘으면
//   (또는 econ 날이 바뀐 뒤 그 마감 원자 저장 전에 끊기면) 세계 날이 먼저 뛰어 `WAR_SNAP: inconsistent world boundary` 로 부팅이 멈춘다. 디스크는 어긋나지 않았다.
//   켬 = 스냅이 있으면 날 뜀을 스냅 복원 뒤로.
//
// 지키는 것(하루 60초 · 마을 6 · 훅이 도적 점검 문 `t1544NeedsCheckpoint` 를 참으로 세워 원자 모드를 만든다):
//   ㉠ 원자 모드 · econ 날이 바뀐 직후(그 마감 원자 저장 전) SIGKILL → 켬: 뜬다 · 마을(곳간 합 · 금고 · 명부) · 캐러밴 · 도적 칸 = 마지막 원자 저장 순간
//      끔: 거절(`WAR_SNAP: inconsistent world boundary` — 옛 코드의 꼴 · 옛 코드 빨강)
//   ㉡ 원자 모드 · 날 머리에서 끊고 다음 날까지 꺼 둠(다시 뜨는 동안 자정을 넘김) → 켬: 뜬다 · 같음
//   ㉢ 평시(원자 모드 아님) · 끊고 자정을 넘겨 다시 뜸 → 켬 · 끔 둘 다 뜬다 · 같음(종전 길)
//   ㉣ 정말 어긋난 세계(스냅은 날 D 인데 마을 행 · 메타 앵커를 손으로 D + 1 로) → 켬에서도 거절(검사가 살아 있다)
//   미끼(훅이 villages.js 글자 한 자리만 바꿔 싣는다): B1 켬인데 날 뜀을 미루지 않음 ⇒ ㉠ 켬 빨강
//
//   [T1837] ㉤ 평시 디스크 · k 1 · 5 — 그 자리 날 뜀 ↔ 부팅 끝으로 미룬 날 뜀(하네스 글자 · 제품 env 0) · 부팅 끝 원자 저장 DB 가 같다(벽시계 도장 빼고) · 미끼 B2(사이 줄이 날을 읽어 금고를 바꿈) 빨강
//   [T1837] ㉥ 원자 모드 · 날 머리에서 끊고 꺼 둠 k 0 · 1 · 5 → 켬으로 뜬 뒤 3날: 오류 0 · 원자 모드 풀림 · 교전 0 · 닿을 캐러밴 다 닿음 · 사람 · 굶어 죽음 = k 0
//   [T2335] 존은 두 줄로 나란히 띄운다(② ~ ⑤ 한 줄 · ⑦ ⑧ ⑥ 한 줄 — 기다림은 거의 벽시계 날 경계라 서로 안 다툰다). 판정 · 찍는 차례는 종전 그대로. 종전 1,600초 남짓 → 900초 안팎.
// 실행: node scripts/test-t1827-snap-boundary.js   (존 스무 번쯤 · 15분 안팎 · `T1827_PICK=a-on,e1,e1-bait,e5,f` 로 고름)
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) pass++; else fail++; console.log(`  ${c ? '✓' : '✗'} ${m}${d !== undefined ? '  ' + d : ''}`); };
const J = (o) => JSON.stringify(o);
const BAITS = [['B1 켬인데 날 뜀을 미루지 않음', 'if (R.jump > 0 && T1827_SNAP_BOUNDARY && _warSnapPending) {', 'if (false) {']];
const DAY = 60000;
//   ㉤ 하네스 글자(제품 env 0): CAP = 부팅 끝 원자 저장 한 번 · DEFER = 스냅 없이도 날 뜀을 부팅 끝으로 · B2 = 사이 줄 하나가 세계 날을 읽어 금고를 바꾼다(미끼)
const CAP = ['    state.ready = true;', '    if (global.__t1837Cap) global.__t1837Cap({ st: state, R: _t728Stat.restored, save: () => { _warSnapAtomicSave(); try { require(\'./bandits\').t1544Save(); } catch (e) {} } });\n    state.ready = true;'];
const DEFER = ['if (R.jump > 0 && T1827_SNAP_BOUNDARY && _warSnapPending) {', 'if (R.jump > 0) {'];
const B2 = ['if (T822_BODY_SEED) _t833Boot();', 'if (T822_BODY_SEED) _t833Boot(); for (const v of state.villages) if (v.econ && v.econ.treasury) v.econ.treasury._cash = (+v.econ.treasury._cash || 0) + (state.world.day | 0);'];

console.log('\n=== T1827 원자 모드 스냅 · 날 넘김 — 다시 떠도 마지막 원자 저장 순간(`T1827_SNAP_BOUNDARY`) ===');
console.log('\n① 글자');
const V = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8');
ok(V.includes("const T1827_SNAP_BOUNDARY = process.env.T1827_SNAP_BOUNDARY !== '0';"), "손잡이 `'0'` 만 끔 · 켬 기본(T1837)");
ok(V.includes(BAITS[0][1]) && V.includes('else if (R.jump > 0) _t1827JumpNow(W, nd, R);') && /function _t1827JumpNow\(W, nd, R\) \{\n(  _t2132Jumped \+= [^\n]*\n)?  W\.day = nd;\n/.test(V),
  '끔 = 종전 날 뜀 그대로(같은 몸통 `_t1827JumpNow`) · 켬도 스냅 없는 부팅은 그 자리');
ok(V.includes("Graph.fail('inconsistent world boundary')") || fs.readFileSync(path.join(ROOT, 'server', 'war-snapshot-host.js'), 'utf8').includes("Graph.fail('inconsistent world boundary')"), '거절 검사(스냅 날 ≠ 세계 날)는 그대로');

const BASE = require('./lib-port').ports(24, 39700);
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 't1827-'));
const HOOK = path.join(TMP, 'hook.js');
fs.writeFileSync(HOOK, `'use strict';
const fs = require('fs'), Module = require('module');
const OUT = process.env.T1827_OUT, SCN = process.env.T1827_SCN || '', BAIT = process.env.T1827_BAIT || '', FORCE = process.env.T1827_FORCE === '1';
if (!OUT || !/zone\\.js$/.test(String(process.argv[1] || ''))) return;
const w = (o) => fs.writeFileSync(OUT, JSON.stringify(o));
if (BAIT) { const B0 = JSON.parse(BAIT), BL = Array.isArray(B0[0]) ? B0 : [B0]; const prev = Module._extensions['.js']; Module._extensions['.js'] = function (m, f) {
  if (!/[\\\\/]server[\\\\/]villages\\.js$/.test(f)) return prev(m, f);
  let s = fs.readFileSync(f, 'utf8'); for (const B of BL) { const n = s.split(B[0]).length - 1; if (n !== 1) { w({ err: 'bait n=' + n + ' ' + B[0] }); process.exit(3); } s = s.replace(B[0], B[1]); } return m._compile(s, f); }; }
//   ㉤ cap — 부팅 끝(state.ready 바로 앞 · 첫 틱 전)에 원자 저장 한 번을 DB 에 쓰고 끝(하네스 글자 덧붙임 · 제품 env 0)
if (SCN === 'cap') global.__t1837Cap = (C) => { let err = null; try { C.save(); } catch (e) { err = e.message; } const R = C.R || {}; w({ phase: 'cap', err, day: C.st.world.day | 0, jump: R.jump | 0, due: R.due | 0, t1827: R.t1827 || null, meta: R.meta }); process.kill(process.pid, 'SIGKILL'); };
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
  if (FORCE && B && !forced) { const f = B.t1544NeedsCheckpoint; B.t1544NeedsCheckpoint = () => true || f(); forced = true; }
  if (!V || !V.__t1551) return; const st = V.__t1551.st();
  if (SCN === 'day') { if (st.world) w({ day: st.world.day | 0 }); return; }
  if (SCN === 'run3') { if (!st.ready || !st.world) return; done = true; clearInterval(t); return run3(st); }
  if (SCN === 'read') { const R = V.t728Stat && V.t728Stat().restored; if (!st.world || !st.villages || !st.ready || !R) return;
    done = true; clearInterval(t); w(Object.assign({ phase: 'read', meta: R.meta, jump: R.jump | 0, t1827: R.t1827 || null }, now(st))); setTimeout(() => process.kill(process.pid, 'SIGKILL'), 50); return; }
  if (!st.ready || !st.world || !st.db || !st.db.saveVillagesAndMeta) return;
  done = true; clearInterval(t); go(st);
}, 20);
//   ㉥ run3 — 다시 뜬 뒤 econ 3날 더: 날 뜀 때 닿을 날이 지난 캐러밴이 닿나 · 원자 모드가 마감 저장으로 풀리나 · 사람 · 굶어 죽음
function run3(st) {
  const R = (V.t728Stat && V.t728Stat().restored) || {}, d0 = st.world.day | 0;
  const isDue = (c) => (c.state === 'outbound' && d0 >= c.arriveDay) || (c.state === 'inbound' && d0 >= c.returnArriveDay);
  const due = (st.world.caravans || []).filter(isDue).map((c) => ({ id: c.id, s: c.state }));
  const dueC = (st.world.caravans || []).filter(isDue).map((c) => ({ id: c.id, s: c.state, dep: c.departDay, arr: c.arriveDay, ret: c.returnArriveDay }));   // (T2148 덧 · 진단 칸 — 판정 무변)
  const pop = () => st.world.villages.reduce((a, v) => a + (v.npcs || []).length, 0), fd = () => st.world.villages.reduce((a, v) => a + (v._fdDeadTot || 0), 0);
  const p0 = pop(), f0 = fd(), atom0 = V.__t1806 ? V.__t1806.stat().atom : null; let atomOffDay = null, nSave = 0, atomSaves = 0;
  const nV = st.villages.filter((v) => v.econ && Number.isFinite(v.dbId)).length, real = st.db.saveVillagesAndMeta.bind(st.db);
  st.db.saveVillagesAndMeta = function () { nSave++; if (arguments[0].length >= nV) atomSaves++; return real.apply(this, arguments); };
  const iv = setInterval(() => {
    const a = V.__t1806 ? V.__t1806.stat().atom : null; if (a === false && atomOffDay == null) atomOffDay = st.world.day | 0;
    if ((st.world.day | 0) < d0 + 3 || st.tickJobs) return;
    clearInterval(iv);
    const left = due.filter((x) => { const c = (st.world.caravans || []).find((y) => y.id === x.id); return c && c.state === x.s; });
    w({ phase: 'run3', d0, d1: st.world.day | 0, jump: R.jump | 0, rdue: R.due | 0, t1827: R.t1827 || null, due: due.length, dueLeft: left.length, atom0, atomOffDay, atomEnd: V.__t1806 ? V.__t1806.stat().atom : null,
      saves: nSave, atomSaves, wars: st.war && st.war.WARS ? st.war.WARS.length : null, warBodies: st.warBodies ? st.warBodies.size : null, bandNeed: B && B.t1544NeedsCheckpoint ? !!B.t1544NeedsCheckpoint() : null,
      p0, p1: pop(), f0, f1: fd(), leftC: left.map((x) => { const c = (st.world.caravans || []).find((y) => y.id === x.id) || {}; return { id: x.id, s: c.state, dep: c.departDay, arr: c.arriveDay, ret: c.returnArriveDay, from: c.from && c.from.name, to: c.to && c.to.name, xz: c._xzHome ? c._xzHome.zone : null, t707: !!c._t707 }; }), dueC: dueC });
    setTimeout(() => process.kill(process.pid, 'SIGKILL'), 50);
  }, 20);
}
function go(st) {
  const real = st.db.saveVillagesAndMeta.bind(st.db); let last = null, dPrev = st.world.day | 0, dayAt = 0, nSave = 0;
  const nV = st.villages.filter((v) => v.econ && Number.isFinite(v.dbId)).length;
  st.db.saveVillagesAndMeta = function () { const r = real.apply(this, arguments); nSave++; last = Object.assign(now(st), { at: Date.now(), rows: arguments[0].length, atomic: arguments[0].length >= nV }); return r; };
  const real2 = st.db.updateVillageState && st.db.updateVillageState.bind(st.db); let nRow = 0; if (real2) st.db.updateVillageState = function () { nRow++; last = null; return real2.apply(this, arguments); };   // 평시 마감 큐 — 한 행씩(그 사이엔 기준 순간이 없다)
  const real3 = st.db.upsertWorldMeta && st.db.upsertWorldMeta.bind(st.db); if (real3) st.db.upsertWorldMeta = function (zone) { const r = real3.apply(this, arguments); if (zone === st.zoneId) last = Object.assign(now(st), { at: Date.now(), meta: 1 }); return r; };   // (곁 행 deedclock:<존> 등은 세계 순간이 아니다)
  const cut = (o) => { w(Object.assign({ phase: 'act', scn: SCN, saves: nSave, rows: nRow, atom: V.__t1806 ? V.__t1806.stat().atom : null }, o)); process.kill(process.pid, 'SIGKILL'); };
  const T0 = Date.now();
  const iv = setInterval(() => {
    if (Date.now() - T0 > 30000 && !(Date.now() % 7)) fs.writeFileSync(OUT + '.dbg', JSON.stringify({ day: st.world.day | 0, dayAt, nSave, nRow, last: last && { at: last.at, atomic: last.atomic, rows: last.rows, meta: last.meta }, atom: V.__t1806 ? V.__t1806.stat().atom : null }));
    if ((st.world.day | 0) !== dPrev) { dPrev = st.world.day | 0; dayAt = Date.now(); }
    if (!dayAt || !last) return;
    const into = Date.now() - dayAt;
    if (SCN === 'win' && last.atomic && last.at < dayAt) { clearInterval(iv); return cut({ why: 'win', want: last, dayNow: st.world.day | 0 }); }
    if (st.tickJobs || st._t731 || (st.saveQueue && st.saveQueue.length)) return;
    if ((SCN === 'cross' || SCN === 'peace') && last.at >= dayAt && into > 3000 && into < 0.3 * ${DAY}) { clearInterval(iv); return cut({ why: SCN, want: last, dayNow: st.world.day | 0, left: ${DAY} - into }); }
  }, 10);
}
`);
const zoneEnv = (db, port, extra) => Object.assign({}, process.env, { ZONE_ID: 'hanbando', PORT: String(port), DB_PATH: db, ENABLE_VILLAGES: '1', VILLAGE_MAX: '6',
  CENTRAL_URL: 'http://localhost:1', CENTRAL_SECRET: 't1827', T315_MAPBEDS: '0', VILLAGE_NPC_CAP: '1', T640_BOOT_SLICE: '0', ENABLE_WILDLIFE: '0', VILLAGE_DAY_MS: String(DAY), T2097_RESUME_AT_STOP: '0' }, extra || {});   // ★[T2199] 날 뜀 스냅 경계 판 — 켬 기본 뒤엔 끔('0')을 줌(켬은 멈춘 날에서 이어 경계를 안 넘는다)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const exitOf = (c, ms) => new Promise((res) => { const k = setTimeout(() => { try { c.kill('SIGKILL'); } catch (e) {} }, ms); c.on('exit', (code) => { clearTimeout(k); res(code); }); });
const until = async (fn, ms, every) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await fn(); if (v) return v; await sleep(every || 1000); } return null; };
const health = (port) => new Promise((res) => { const q = http.get({ host: '127.0.0.1', port, path: '/health', timeout: 5000 }, (r) => { r.resume(); res(r.statusCode === 200); }); q.on('error', () => res(false)); q.on('timeout', () => { q.destroy(); res(false); }); });
//   ★[T899 · 하네스 린트 ⑬a] 띄운 뒤 첫 기다림 = 준비 증인(`/health`) — 부팅 길이를 가정하지 않는다(상한 300초)
const up = async (db, port, extra, ms) => {
  const env = zoneEnv(db, port, extra); env.NODE_OPTIONS = ((env.NODE_OPTIONS || '') + ' --require ' + HOOK).trim();
  const log = path.join(TMP, 'z' + port + '.' + Date.now() + '.log'), lf = fs.openSync(log, 'a');
  const c = spawn(process.execPath, [path.join(ROOT, 'server', 'zone.js')], { cwd: ROOT, env, stdio: ['ignore', lf, lf] }); fs.closeSync(lf); const x = exitOf(c, ms || 600000);
  await Promise.race([until(() => health(port), 300000, 500), x]); return { c, x, log }; };
const copy = (tag, src) => { const db = path.join(TMP, tag + '.db'); for (const s of ['', '-wal', '-shm']) { try { fs.copyFileSync(src + s, db + s); } catch (e) {} } return db; };
const readJ = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const gone = (c) => c.exitCode !== null || c.signalCode !== null;   // ★[T2332] 거절된 판은 존이 곧바로 끝난다 — 안 올 답을 380초씩(거절 넷) 기다리지 않는다
const near = (x, y) => Math.abs(x - y) < 1e-6;
const sameV = (a, b) => !!(a && b) && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((id) => a[id] && b[id] && near(a[id].g, b[id].g) && near(a[id].cash, b[id].cash) && a[id].n === b[id].n);
const sameC = (a, b) => !!(a && b) && a.length === b.length && a.every((x, i) => { const y = b[i]; return y && x.id === y.id && x.s === y.s && x.rr === y.rr && near(x.ra, y.ra) && near(x.give, y.give); });
const sameB = (a, b) => J(a) === J(b);

(async () => {
  const S = path.join(TMP, 'save.db');
  const RUN_TAGS = ['a-on', 'a-off', 'b-on', 'b-off', 'c-on', 'd-on', 'e-bait']; let k = RUN_TAGS.length;   // 포트 — `run` 은 이름마다 제 자리 · `capArms` 는 그 뒤를 센다(두 줄이 나란히 돌아도 안 겹친다)
  { const od = path.join(TMP, 'day.json'), z = await up(S, BASE, { T1827_OUT: od, T1827_SCN: 'day' });
    const d = await until(async () => { const v = readJ(od); return v && v.day >= 2 ? v : null; }, 400000, 500);
    ok(!!d, '[상황] 날 2 까지(마을 6 · 하루 60초 · 캐러밴이 떠났다)', d && d.day);
    try { z.c.kill('SIGTERM'); } catch (e) {} await Promise.race([z.x, sleep(30000)]); try { z.c.kill('SIGKILL'); } catch (e) {} await z.x; }
  //   act: 끊기 · (wait) 기다림 · read: 다시 뜸 · tamper: 디스크를 손으로
  const run = async (tag, scn, act, read, opt) => {
    if (process.env.T1827_PICK && !process.env.T1827_PICK.split(',').includes(tag)) return { tag, A: null, R: null, skip: 1 };
    opt = opt || {}; const db = copy(tag, S), port = BASE + 2 + 2 * RUN_TAGS.indexOf(tag), out = path.join(TMP, tag + '.act.json'), out2 = path.join(TMP, tag + '.read.json');
    let z = await up(db, port, Object.assign({ T1827_OUT: out, T1827_SCN: scn }, act), 700000); await until(async () => (readJ(out) ? 1 : null), 680000, 250); try { z.c.kill('SIGKILL'); } catch (e) {} await z.x;
    const A = readJ(out); if (!A || A.err || !A.want) return { tag, A, R: null };
    if (opt.wait) await sleep(opt.wait(A));
    if (opt.tamper) opt.tamper(db, A);
    z = await up(db, port + 1, Object.assign({ T1827_OUT: out2, T1827_SCN: 'read' }, read), 400000); await until(async () => (readJ(out2) || gone(z.c) ? 1 : null), 380000, 250);
    try { z.c.kill('SIGKILL'); } catch (e) {} await z.x;
    const lg = fs.readFileSync(z.log, 'utf8'); const m = lg.match(/WAR_SNAP: [^\n]*/); return { tag, A, R: readJ(out2), refused: !!m && /inconsistent world boundary/.test(m[0]), snapErr: m ? m[0] : null };
  };
  const show = (r) => r && r.A ? J({ want: r.A.want && r.A.want.day, cutDay: r.A.dayNow, saves: r.A.saves, rows: r.A.rows, atom: r.A.atom, rday: r.R && r.R.day, jump: r.R && r.R.jump, t1827: r.R && r.R.t1827,
    refused: r.refused, snapErr: r.snapErr, vOk: r.R ? sameV(r.A.want.v, r.R.v) : null, cOk: r.R ? sameC(r.A.want.c, r.R.c) : null, bOk: r.R ? sameB(r.A.want.b, r.R.b) : null }) : J(r && r.A);
  const same = (r) => !!(r.A && r.R) && r.R.meta === true && sameV(r.A.want.v, r.R.v) && sameC(r.A.want.c, r.R.c) && sameB(r.A.want.b, r.R.b);
  const ON = { T1827_SNAP_BOUNDARY: '1' }, OFF = { T1827_SNAP_BOUNDARY: '0' }, F = { T1827_FORCE: '1' };
  const pastMidnight = (A) => Math.max(0, (A.left || 0)) + 5000;
  //   [land1113] ㉠ 은 '세계 경계가 지난 뒤 다시 뜸'이 전제다 — 마을의 날은 동쪽 끝 현지 자정에 먼저 넘어가(T731 창) 세계 경계는 그 뒤에 온다. 빠른 상자는 그 사이(이 판 16초)에 다시 떠 날 뜀 0(그대로 뜸 · 값 같음)이 되어 켬 · 끔 판정이 둘 다 안 선다 ⇒ 하루를 기다려 경계를 꼭 넘긴다(새 수 0 — 하루 + 여유).
  const pastWorld = () => DAY + 4000;

  //   ㉤ ㉥ — T1837(켬 기본 판정 · 날 뜀을 미룬 동안 부팅 줄이 보는 날)
  const pick = (tag) => !process.env.T1827_PICK || process.env.T1827_PICK.split(',').includes(tag);
  const dumpDb = (db) => { const D = require(path.join(ROOT, 'node_modules', 'better-sqlite3')); const h = new D(db, { readonly: true }); const o = {};
    for (const { name } of h.prepare("select name from sqlite_master where type='table'").all()) o[name] = h.prepare('select * from "' + name + '"').all(); h.close(); return o; };
  //   벽시계 도장(두 팔이 몇 ms 차로 떴다 — 둘 다 1e12 넘는 수 · T1340 지금 기준 상대 시각 `$t` · T1698 벽시계 밀린 알갱이 `act.bk`)은 따로 센다(날과 무관 · 같은 순간에 띄워도 ms 가 다르다)
  const dpath = (a, b, p, out) => { if (out.length > 5000) return; if (typeof a === 'string' && typeof b === 'string' && /^[\[{]/.test(a)) { try { return dpath(JSON.parse(a), JSON.parse(b), p, out); } catch (e) {} }
    if (a && b && typeof a === 'object' && typeof b === 'object') { for (const k of new Set(Object.keys(a).concat(Object.keys(b)))) dpath(a[k], b[k], p + '.' + k, out); return; }
    if (J(a) !== J(b)) out.push(p + ' ' + String(J(a)).slice(0, 40) + ' ≠ ' + String(J(b)).slice(0, 40)); };
  const diffDb = (A, B) => { const out = [], raw = []; for (const t of new Set(Object.keys(A).concat(Object.keys(B)))) { if (J(A[t]) === J(B[t])) continue; dpath(A[t], B[t], t, raw); }
    let clock = 0; for (const d of raw) { const m = / (-?[0-9.e+]+) ≠ (-?[0-9.e+]+)$/.exec(d); if ((m && +m[1] > 1e12 && +m[2] > 1e12) || /\.\$t |\.act\.bk /.test(d)) clock++; else out.push(d); } out.clock = clock; return out; };
  //   두 팔을 **같은 순간에** 띄운다(같은 벽시계 날 = 같은 k · 디스크 사본 하나씩)
  const capArms = async (tag, src, arms) => {
    const rs = await Promise.all(arms.map(async (arm, i) => { const db = copy(tag + '-' + arm.n, src), port = BASE + 40 + 2 * (k++), out = path.join(TMP, tag + '-' + arm.n + '.cap.json');
      const z = await up(db, port, Object.assign({ T1827_OUT: out, T1827_SCN: 'cap', T1827_BAIT: J(arm.p) }, arm.env || {}), 400000);
      await until(async () => (readJ(out) ? 1 : null), 380000, 250); try { z.c.kill('SIGKILL'); } catch (e) {} await z.x; return { n: arm.n, C: readJ(out), D: dumpDb(db) }; }));
    return rs; };
  const metaHasSnap = (() => { try { return dumpDb(S).world_meta.some((r) => String(r.data).includes('"t1517WarSnap"')); } catch (e) { return null; } })();
  //   ★[T2335] 존 띄우기 — 두 줄로 나란히. 판정은 아래에서 종전 차례로 기다려 찍는다(줄 안의 차례 = 앞 것이 끝난 뒤).
  //     줄 둘의 첫 자리는 ⑦ k 1 이다: 저장 뒤 하루 안쪽에 떠야 "k 1" 이 참이다(종전엔 앞 절들이 16날을 써 버려 k 1 · k 5 가 둘 다 날 뜀 16 이었다).
  const tamper = (db) => { const D = require(path.join(ROOT, 'node_modules', 'better-sqlite3')); const h = new D(db);
    const row = h.prepare("select data, day from world_meta where zone='hanbando'").get(); const M = JSON.parse(row.data); M.anchor.day = (M.anchor.day | 0) + 1;
    h.prepare("update world_meta set data=?, day=? where zone='hanbando'").run(JSON.stringify(M), (row.day | 0) + 1); h.prepare('update villages set day = day + 1').run(); h.close(); };
  const runC = async () => {
    let cDb = null; const c1 = await run('c-on', 'peace', OFF, ON, { wait: pastMidnight, tamper: (db) => { cDb = copy('c-keep', db); } });
    let c0 = { R: null };
    if (cDb) { const out = path.join(TMP, 'c-off.read.json'); const z = await up(cDb, BASE + 20, Object.assign({ T1827_OUT: out, T1827_SCN: 'read' }, OFF), 400000);
      await until(async () => (readJ(out) ? 1 : null), 380000, 250); try { z.c.kill('SIGKILL'); } catch (e) {} await z.x; c0 = { R: readJ(out) }; }
    return { c1, c0 }; };
  const runE = async (kk) => {
    if (!pick('e' + kk) && !pick('e' + kk + '-bait')) return null;
    const g0 = readJ(path.join(TMP, 'day.json')); const sAt = fs.statSync(S).mtimeMs; let wantAt = sAt + kk * DAY + 3000; while (wantAt < Date.now()) wantAt += DAY;   // [T2378] 앞 것이 늦게 끝났어도 저장 +3초 자리에서 띄운다 — 두 팔 부팅 사이에 날 경계(하루 60초)가 끼면 한 팔만 하루 더 뛴다(CI 두 판 날 11 ≠ 12)
    if (Date.now() < wantAt) await sleep(wantAt - Date.now());
    const arms = [{ n: 'here', p: [CAP] }, { n: 'defer', p: [CAP, DEFER] }];
    if (pick('e' + kk + '-bait')) arms.push({ n: 'here-b2', p: [CAP, B2] }, { n: 'defer-b2', p: [CAP, DEFER, B2] });
    const r = await capArms('e' + kk, S, arms), by = Object.fromEntries(r.map((x) => [x.n, x]));
    return { g0, by }; };
  const runFs = async () => {
    if (!pick('f')) return null;
    const fdb = path.join(TMP, 'f-act.db'); copy('f-act', S); const out = path.join(TMP, 'f.act.json');
    let z = await up(fdb, BASE + 30, Object.assign({ T1827_OUT: out, T1827_SCN: 'cross' }, F, ON), 700000); await until(async () => (readJ(out) ? 1 : null), 680000, 250); try { z.c.kill('SIGKILL'); } catch (e) {} await z.x;
    const A = readJ(out); const cutAt = Date.now();
    if (!A || !A.want) return { A, fs3: [{ kk: 0, R: null, err: [] }, { kk: 1, R: null, err: [] }, { kk: 5, R: null, err: [] }] };
    const runF = async (kk, i) => { const db = copy('f' + kk, fdb); const at = kk ? cutAt + (A.left || 0) + (kk - 1) * DAY + 5000 : 0; if (at > Date.now()) await sleep(at - Date.now());
      const o = path.join(TMP, 'f' + kk + '.run.json'), zz = await up(db, BASE + 32 + 2 * i, Object.assign({ T1827_OUT: o, T1827_SCN: 'run3' }, ON), 900000);
      await until(async () => (readJ(o) ? 1 : null), 880000, 500); try { zz.c.kill('SIGKILL'); } catch (e) {} await zz.x;
      const lg = fs.readFileSync(zz.log, 'utf8'); return { kk, R: readJ(o), err: (lg.match(/(TypeError|ReferenceError|RangeError|WAR_SNAP:|Uncaught|실패)[^\n]*/g) || []).slice(0, 3) }; };
    const fs3 = await Promise.all([runF(0, 0), runF(1, 1), runF(5, 2)]);
    return { A, fs3 }; };
  const line = (jobs) => { const o = {}; let p = Promise.resolve(); for (const [n, f] of jobs) { o[n] = p = p.then(f); p.catch(() => {}); } return o; };   // 앞 것이 던지면 뒤 것도 같은 까닭으로 던진다(판정 자리의 await 가 받는다)
  const FON = Object.assign({}, F, ON), FOFF = Object.assign({}, F, OFF);
  const X = line([['a1', () => run('a-on', 'win', FON, FON, { wait: pastWorld })], ['a0', () => run('a-off', 'win', FOFF, FOFF, { wait: pastWorld })],
    ['b1', () => run('b-on', 'cross', FON, FON, { wait: pastMidnight })], ['b0', () => run('b-off', 'cross', FOFF, FOFF, { wait: pastMidnight })],
    ['c', runC], ['d1', () => run('d-on', 'cross', FON, FON, { tamper })]]);
  const Y = line([['e1', () => runE(1)], ['f', runFs], ['e5', () => runE(5)],
    ['bait', () => run('e-bait', 'win', FON, Object.assign({}, FON, { T1827_BAIT: J([BAITS[0][1], BAITS[0][2]]) }), { wait: pastWorld })]]);

  console.log('\n② ㉠ 원자 모드 · econ 날이 바뀐 직후(그 마감 원자 저장 전) SIGKILL');
  const a1 = await X.a1;
  ok(same(a1) && !a1.refused && a1.R.jump >= 1 && a1.R.t1827 === 'after-snap', '★★켬 — 뜬다 · 곳간 합 · 금고 · 명부 · 캐러밴 · 도적 칸 = 마지막 원자 저장 순간 · 날 뜀은 스냅 뒤', show(a1));
  const a0 = await X.a0;
  ok(!!a0.A && !a0.R && a0.refused, '★끔 — 거절(`WAR_SNAP: inconsistent world boundary` · 옛 코드의 꼴 = 옛 코드 빨강)', show(a0));

  console.log('\n③ ㉡ 원자 모드 · 날 머리에서 끊고 자정을 넘겨 다시 뜸');
  const b1 = await X.b1;
  ok(same(b1) && !b1.refused && b1.R.jump >= 1, '★★켬 — 뜬다 · 같음(꺼진 동안 자정이 지남)', show(b1));
  const b0 = await X.b0;
  ok(!!b0.A && !b0.R && b0.refused, '끔 — 거절(꺼진 동안 자정이 지나기만 해도 · 회부 표의 꼴)', show(b0));

  console.log('\n④ ㉢ 평시(원자 모드 아님) · 끊고 자정을 넘겨 다시 뜸');
  //   평시 저장은 마감 꼴(한 순간이 아님)이라 "끊은 순간"과 견주지 않는다 — 같은 끊긴 디스크를 켬 · 끔으로 각각 띄워 둘이 같은지 본다
  const { c1, c0 } = await X.c;
  ok(!!(c1.R && c0.R) && !c1.refused && c1.R.jump >= 1 && !c1.R.t1827 && sameV(c1.R.v, c0.R.v) && sameC(c1.R.c, c0.R.c) && sameB(c1.R.b, c0.R.b),
    '★켬 · 끔 — 같은 디스크에서 둘 다 뜨고 값 · 날이 같다(평시 = 종전 길 · 날 뜀 그 자리)', J({ on: c1.R && { day: c1.R.day, jump: c1.R.jump, t1827: c1.R.t1827 }, off: c0.R && { day: c0.R.day, jump: c0.R.jump }, atom: c1.A && c1.A.atom }));

  console.log('\n⑤ ㉣ 정말 어긋난 세계(스냅 날 D · 마을 행 · 메타 앵커 D + 1) → 켬에서도 거절');
  const d1 = await X.d1;
  ok(!!d1.A && !d1.R && !!d1.snapErr, '★★켬 — 거절(스냅 검사가 살아 있다 · 어긋난 세계는 안 받는다 · 먼저 걸리는 검사는 몸 · 할당 경계)', show(d1));

  console.log('\n⑥ 미끼(훅이 villages.js 글자 한 자리만 바꿔 싣는다)');
  const e1 = await Y.bait;
  ok(!same(e1) && e1.refused, '미끼 B1 ' + BAITS[0][0] + ' ⇒ ㉠ 켬 빨강(거절 · 바꾼 자리 villages.js `_t728Restore` 날 뜀 한 곳)', show(e1));

  for (const kk of [1, 5]) {
    if (!pick('e' + kk) && !pick('e' + kk + '-bait')) continue;
    console.log(`\n⑦ ㉤ 평시 디스크(스냅 ${metaHasSnap ? '있음 ⚠' : '없음'}) · k ≈ ${kk} — 그 자리 날 뜀 ↔ 부팅 끝으로 미룬 날 뜀(하네스 글자) · 부팅 직후 저장에 실리는 것 전부`);
    const { g0, by } = await Y['e' + kk];
    const d = diffDb(by.here.D, by.defer.D);
    ok(!!(by.here.C && by.defer.C) && !by.here.C.err && !by.defer.C.err && by.here.C.jump >= 1 && by.here.C.jump === by.defer.C.jump && by.here.C.day === by.defer.C.day && d.length === 0,
      `★★k ${kk} — 날 뜀 ${by.here.C && by.here.C.jump} · 두 팔 DB(마을 행 전부 · 메타 · 캐러밴 · 도적 · 그 밖 표 전부) 같음(벽시계 도장 ${d.clock}칸 뺌)`, J({ here: by.here.C, defer: by.defer.C, diff: d.slice(0, 6), g0: g0 && g0.day }));
    if (by['here-b2']) { const d2 = diffDb(by['here-b2'].D, by['defer-b2'].D);
      ok(d2.length > 0, '미끼 B2 사이 줄 하나가 세계 날을 읽어 금고를 바꿈 ⇒ ㉤ 빨강(바꾼 자리 villages.js 부팅 `_t833Boot` 줄 뒤)', J({ diff: d2.slice(0, 3), n: d2.length })); }
  }
  if (pick('f')) {
    console.log('\n⑧ ㉥ 원자 모드 · 날 머리에서 끊고 꺼 둠(k = 0 · 1 · 5) → 켬으로 뜬 뒤 econ 3날 더');
    const { A, fs3 } = await Y.f;
    ok(!!(A && A.want && A.want.atomic), '[상황] 원자 저장 뒤 날 머리에서 끊음', A && J({ day: A.dayNow, left: A.left }));
    for (const f of fs3) console.log('    k ' + f.kk + ' ' + J({ R: f.R, err: f.err }));
    const f0 = fs3[0];
    for (const f of fs3.slice(1)) { const R = f.R;
      ok(!!R && f.err.length === 0 && R.jump >= f.kk && R.t1827 === 'after-snap' && R.atomOffDay != null && R.atomEnd === false && R.wars === 0 && R.warBodies === 0 && R.dueLeft === 0
        && !!f0.R && Math.abs((R.p1 - R.p0) - (f0.R.p1 - f0.R.p0)) <= Math.max(3, 0.05 * R.p0) && Math.abs((R.f1 - R.f0) - (f0.R.f1 - f0.R.f0)) <= 3,
        `★★k ${f.kk} — 오류 줄 0 · 원자 모드가 마감 저장으로 풀림 · 교전 0 · 날 뜀 때 닿을 캐러밴 ${R ? R.due : '?'} 다 닿음 · 3날 사람 · 굶어 죽음이 k 0 이음과 같은 자리 수`,
        R && J({ jump: R.jump, atomOffDay: R.atomOffDay, d0: R.d0, dueLeft: R.dueLeft, dP: R.p1 - R.p0, dF: R.f1 - R.f0, dP0: f0.R && f0.R.p1 - f0.R.p0, dF0: f0.R && f0.R.f1 - f0.R.f0 })); }
  }

  console.log(`\n=== T1827: 통과 ${pass} · 실패 ${fail} ===`);
  if (process.env.T1827_KEEP) console.log('TMP ' + TMP); else try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) {}
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
