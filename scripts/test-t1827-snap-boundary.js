#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 1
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
// 실행: node scripts/test-t1827-snap-boundary.js   (존 열몇 번 · 15 ~ 25분)
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) pass++; else fail++; console.log(`  ${c ? '✓' : '✗'} ${m}${d !== undefined ? '  ' + d : ''}`); };
const J = (o) => JSON.stringify(o);
const BAITS = [['B1 켬인데 날 뜀을 미루지 않음', 'if (R.jump > 0 && T1827_SNAP_BOUNDARY && _warSnapPending) {', 'if (false) {']];
const DAY = 60000;

console.log('\n=== T1827 원자 모드 스냅 · 날 넘김 — 다시 떠도 마지막 원자 저장 순간(`T1827_SNAP_BOUNDARY`) ===');
console.log('\n① 글자');
const V = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8');
ok(V.includes("const T1827_SNAP_BOUNDARY = process.env.T1827_SNAP_BOUNDARY === '1';"), "손잡이 `'1'` 만 켬 · 끔 기본");
ok(V.includes(BAITS[0][1]) && V.includes('else if (R.jump > 0) _t1827JumpNow(W, nd, R);') && /function _t1827JumpNow\(W, nd, R\) \{\n  W\.day = nd;\n/.test(V),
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
  if (FORCE && B && !forced) { const f = B.t1544NeedsCheckpoint; B.t1544NeedsCheckpoint = () => true || f(); forced = true; }
  if (!V || !V.__t1551) return; const st = V.__t1551.st();
  if (SCN === 'day') { if (st.world) w({ day: st.world.day | 0 }); return; }
  if (SCN === 'read') { const R = V.t728Stat && V.t728Stat().restored; if (!st.world || !st.villages || !st.ready || !R) return;
    done = true; clearInterval(t); w(Object.assign({ phase: 'read', meta: R.meta, jump: R.jump | 0, t1827: R.t1827 || null }, now(st))); setTimeout(() => process.kill(process.pid, 'SIGKILL'), 50); return; }
  if (!st.ready || !st.world || !st.db || !st.db.saveVillagesAndMeta) return;
  done = true; clearInterval(t); go(st);
}, 20);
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
  CENTRAL_URL: 'http://localhost:1', CENTRAL_SECRET: 't1827', T315_MAPBEDS: '0', VILLAGE_NPC_CAP: '1', T640_BOOT_SLICE: '0', ENABLE_WILDLIFE: '0', VILLAGE_DAY_MS: String(DAY) }, extra || {});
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
const near = (x, y) => Math.abs(x - y) < 1e-6;
const sameV = (a, b) => !!(a && b) && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((id) => a[id] && b[id] && near(a[id].g, b[id].g) && near(a[id].cash, b[id].cash) && a[id].n === b[id].n);
const sameC = (a, b) => !!(a && b) && a.length === b.length && a.every((x, i) => { const y = b[i]; return y && x.id === y.id && x.s === y.s && x.rr === y.rr && near(x.ra, y.ra) && near(x.give, y.give); });
const sameB = (a, b) => J(a) === J(b);

(async () => {
  const S = path.join(TMP, 'save.db'); let k = 0;
  { const od = path.join(TMP, 'day.json'), z = await up(S, BASE, { T1827_OUT: od, T1827_SCN: 'day' });
    const d = await until(async () => { const v = readJ(od); return v && v.day >= 2 ? v : null; }, 400000, 500);
    ok(!!d, '[상황] 날 2 까지(마을 6 · 하루 60초 · 캐러밴이 떠났다)', d && d.day);
    try { z.c.kill('SIGTERM'); } catch (e) {} await Promise.race([z.x, sleep(30000)]); try { z.c.kill('SIGKILL'); } catch (e) {} await z.x; }
  //   act: 끊기 · (wait) 기다림 · read: 다시 뜸 · tamper: 디스크를 손으로
  const run = async (tag, scn, act, read, opt) => {
    if (process.env.T1827_PICK && !process.env.T1827_PICK.split(',').includes(tag)) return { tag, A: null, R: null, skip: 1 };
    opt = opt || {}; const db = copy(tag, S), port = BASE + 2 + 2 * (k++), out = path.join(TMP, tag + '.act.json'), out2 = path.join(TMP, tag + '.read.json');
    let z = await up(db, port, Object.assign({ T1827_OUT: out, T1827_SCN: scn }, act), 700000); await until(async () => (readJ(out) ? 1 : null), 680000, 250); try { z.c.kill('SIGKILL'); } catch (e) {} await z.x;
    const A = readJ(out); if (!A || A.err || !A.want) return { tag, A, R: null };
    if (opt.wait) await sleep(opt.wait(A));
    if (opt.tamper) opt.tamper(db, A);
    z = await up(db, port + 1, Object.assign({ T1827_OUT: out2, T1827_SCN: 'read' }, read), 400000); await until(async () => (readJ(out2) ? 1 : null), 380000, 250);
    try { z.c.kill('SIGKILL'); } catch (e) {} await z.x;
    const lg = fs.readFileSync(z.log, 'utf8'); const m = lg.match(/WAR_SNAP: [^\n]*/); return { tag, A, R: readJ(out2), refused: !!m && /inconsistent world boundary/.test(m[0]), snapErr: m ? m[0] : null };
  };
  const show = (r) => r && r.A ? J({ want: r.A.want && r.A.want.day, cutDay: r.A.dayNow, saves: r.A.saves, rows: r.A.rows, atom: r.A.atom, rday: r.R && r.R.day, jump: r.R && r.R.jump, t1827: r.R && r.R.t1827,
    refused: r.refused, snapErr: r.snapErr, vOk: r.R ? sameV(r.A.want.v, r.R.v) : null, cOk: r.R ? sameC(r.A.want.c, r.R.c) : null, bOk: r.R ? sameB(r.A.want.b, r.R.b) : null }) : J(r && r.A);
  const same = (r) => !!(r.A && r.R) && r.R.meta === true && sameV(r.A.want.v, r.R.v) && sameC(r.A.want.c, r.R.c) && sameB(r.A.want.b, r.R.b);
  const ON = { T1827_SNAP_BOUNDARY: '1' }, OFF = { T1827_SNAP_BOUNDARY: '' }, F = { T1827_FORCE: '1' };
  const pastMidnight = (A) => Math.max(0, (A.left || 0)) + 5000;

  console.log('\n② ㉠ 원자 모드 · econ 날이 바뀐 직후(그 마감 원자 저장 전) SIGKILL');
  const a1 = await run('a-on', 'win', Object.assign({}, F, ON), Object.assign({}, F, ON));
  ok(same(a1) && !a1.refused && a1.R.jump >= 1 && a1.R.t1827 === 'after-snap', '★★켬 — 뜬다 · 곳간 합 · 금고 · 명부 · 캐러밴 · 도적 칸 = 마지막 원자 저장 순간 · 날 뜀은 스냅 뒤', show(a1));
  const a0 = await run('a-off', 'win', Object.assign({}, F, OFF), Object.assign({}, F, OFF));
  ok(!!a0.A && !a0.R && a0.refused, '★끔 — 거절(`WAR_SNAP: inconsistent world boundary` · 옛 코드의 꼴 = 옛 코드 빨강)', show(a0));

  console.log('\n③ ㉡ 원자 모드 · 날 머리에서 끊고 자정을 넘겨 다시 뜸');
  const b1 = await run('b-on', 'cross', Object.assign({}, F, ON), Object.assign({}, F, ON), { wait: pastMidnight });
  ok(same(b1) && !b1.refused && b1.R.jump >= 1, '★★켬 — 뜬다 · 같음(꺼진 동안 자정이 지남)', show(b1));
  const b0 = await run('b-off', 'cross', Object.assign({}, F, OFF), Object.assign({}, F, OFF), { wait: pastMidnight });
  ok(!!b0.A && !b0.R && b0.refused, '끔 — 거절(꺼진 동안 자정이 지나기만 해도 · 회부 표의 꼴)', show(b0));

  console.log('\n④ ㉢ 평시(원자 모드 아님) · 끊고 자정을 넘겨 다시 뜸');
  //   평시 저장은 마감 꼴(한 순간이 아님)이라 "끊은 순간"과 견주지 않는다 — 같은 끊긴 디스크를 켬 · 끔으로 각각 띄워 둘이 같은지 본다
  let cDb = null; const c1 = await run('c-on', 'peace', OFF, ON, { wait: pastMidnight, tamper: (db) => { cDb = copy('c-keep', db); } });
  let c0 = { R: null };
  if (cDb) { const out = path.join(TMP, 'c-off.read.json'); const z = await up(cDb, BASE + 20, Object.assign({ T1827_OUT: out, T1827_SCN: 'read' }, OFF), 400000);
    await until(async () => (readJ(out) ? 1 : null), 380000, 250); try { z.c.kill('SIGKILL'); } catch (e) {} await z.x; c0 = { R: readJ(out) }; }
  ok(!!(c1.R && c0.R) && !c1.refused && c1.R.jump >= 1 && !c1.R.t1827 && sameV(c1.R.v, c0.R.v) && sameC(c1.R.c, c0.R.c) && sameB(c1.R.b, c0.R.b),
    '★켬 · 끔 — 같은 디스크에서 둘 다 뜨고 값 · 날이 같다(평시 = 종전 길 · 날 뜀 그 자리)', J({ on: c1.R && { day: c1.R.day, jump: c1.R.jump, t1827: c1.R.t1827 }, off: c0.R && { day: c0.R.day, jump: c0.R.jump }, atom: c1.A && c1.A.atom }));

  console.log('\n⑤ ㉣ 정말 어긋난 세계(스냅 날 D · 마을 행 · 메타 앵커 D + 1) → 켬에서도 거절');
  const tamper = (db) => { const D = require(path.join(ROOT, 'node_modules', 'better-sqlite3')); const h = new D(db);
    const row = h.prepare("select data, day from world_meta where zone='hanbando'").get(); const M = JSON.parse(row.data); M.anchor.day = (M.anchor.day | 0) + 1;
    h.prepare("update world_meta set data=?, day=? where zone='hanbando'").run(JSON.stringify(M), (row.day | 0) + 1); h.prepare('update villages set day = day + 1').run(); h.close(); };
  const d1 = await run('d-on', 'cross', Object.assign({}, F, ON), Object.assign({}, F, ON), { tamper });
  ok(!!d1.A && !d1.R && !!d1.snapErr, '★★켬 — 거절(스냅 검사가 살아 있다 · 어긋난 세계는 안 받는다 · 먼저 걸리는 검사는 몸 · 할당 경계)', show(d1));

  console.log('\n⑥ 미끼(훅이 villages.js 글자 한 자리만 바꿔 싣는다)');
  const e1 = await run('e-bait', 'win', Object.assign({}, F, ON), Object.assign({}, F, ON, { T1827_BAIT: J([BAITS[0][1], BAITS[0][2]]) }));
  ok(!same(e1) && e1.refused, '미끼 B1 ' + BAITS[0][0] + ' ⇒ ㉠ 켬 빨강(거절 · 바꾼 자리 villages.js `_t728Restore` 날 뜀 한 곳)', show(e1));

  console.log(`\n=== T1827: 통과 ${pass} · 실패 ${fail} ===`);
  if (process.env.T1827_KEEP) console.log('TMP ' + TMP); else try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) {}
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
