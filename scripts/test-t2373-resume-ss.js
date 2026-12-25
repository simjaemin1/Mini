'use strict';
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 2
// === scripts/test-t2373-resume-ss.js — 껐다 켤 때 첫 거름 표 행(`zone.t1372SS`)이 저장한 순간의 것이고 시각이 몸 칸과 같이 밀린다(T2373 · 2026-12-24 · T2369 회부 1 · 2) ====
//
// ★왜: ② 끄라는 신호 때 표를 떠 두고 저장은 하루 마감이 끝난 뒤(10 ~ 24초)에 해서, 그새 걷기 시작한 몸에 '서 있음' 표가 실렸다 → 다시 뜬 몸이 목표를 지나쳐 걸었다.
//   ③ 다시 뜰 때 몸 칸의 시각은 꺼진 동안만큼 밀고 표 행의 시각은 안 밀어, 다음 결정 시각이 갈리고 걷는 몸이 첫 틱에 '막힘'으로 깼다.
//   `test-t1908-snap-ss-install` 은 둘을 일부러 비켜 간다(마감 뒤에 끄고 · 저장한 시각에서 잇는다) — 이 하네스는 일부러 밟는다: **마감 중에** 끄고 **5.4초 꺼 둔다**.
// 지키는 것(마을 6 · 몸 상한 3 · 하루 60초 · 원자 모드 — t1908 판틀):
//   ㉠ 저장본의 표 행 = 저장하는 순간 존의 표(몸 · 열 전부 같음)
//   ㉡ 5.4초 뒤 다시 뜬 판: 되살린 표의 시각 열(다음 결정 · 막힘 자리 · 길 · 미룬 도장)이 다 꺼진 동안만큼 밀렸다 · 다음 결정 시각 = 그 몸 칸의 것
//   ㉢ 다시 뜬 판(꺼 둔 시간 0 · 5.4초) ↔ 거름 없는 판(칸 없음 · 미룬 도장은 제 시각으로 몸에)의 마을 · 몸 자리 · 0.5초마다의 자취가 econ 1날(적어도 30초) 같다
//   미끼 1 `T2373_SS_AT_SAVE=0` ⇒ ㉠ 빨강 · 미끼 2 `T2373_SS_TIME_SHIFT=0` ⇒ ㉡ 빨강(둘 다 종전 글자 · 자취가 갈리나는 끈 순간에 달려 정보로만 적는다)
// 실행: node scripts/test-t2373-resume-ss.js   (존 일곱 · 셋씩까지 나란히 · 약 2 ~ 3분) · `T2373_SAVE_DELAY=<ms>` 끄는 때(날이 넘어가 마감이 돌기 시작한 뒤) · `T2373_JSON=<파일>` 판 셈
const path = require('path'), fs = require('fs'), http = require('http');
const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) pass++; else fail++; console.log(`  ${c ? '✓' : '✗'} ${m}${d !== undefined ? '  ' + d : ''}`); };
const J = (o) => JSON.stringify(o);
const DAY = 60000, OFF = 5400, DELAY = process.env.T2373_SAVE_DELAY != null ? Number(process.env.T2373_SAVE_DELAY) || 0 : 0;   // 마감이 도는 것을 보자마자 — 늦게 끄면 빠른 상자(CI)에선 마감이 이미 끝나 있다(9초 → 0.5초[T2373] → 0[T2384])
// 거름 없는 판(t1908 의 견줌 판 꼴) — 되살림 길이 칸을 안 주고, 버리는 표 행의 미룬 도장은 `_t1322Wake` 가 쓸 칸 그대로 몸에 쓴다. 시각은 **이 하네스가** 몸 칸과 같은 두 수(저장한 시각 → 되살린 시각)로 민다 — 제품의 밀기를 안 빌린다.
const NOSLOT = [
  ['war-snapshot-host', '{ playerMap.set(p.pid, p); ensureBodySlot(p); BC.w(p, p.x, p.y);', '{ playerMap.set(p.pid, p); BC.w(p, p.x, p.y);'],
  ['war-snapshot-host', '    BC.w(p, data.x, data.y);\n    ensureBodySlot(p);\n', '    BC.w(p, data.x, data.y);\n'],
  ['zone', '(!r.w && !p.simCaravan)) { _t1372SSStat.miss++; continue; }', `(!r.w && !p.simCaravan)) { _t1372SSStat.miss++;
    { const b = pid != null ? players.get(pid) : null, C = global.__t2373C, N = (k) => Number(r[k]), M = (k) => { const v = N(k); return v > 1e12 ? C[1] + (v - C[0]) : v; }, T = M('SK'), D = M('DK'), LA = M('LAT'), S = b && b._stuckPos, W = N('TK') === 3;
      if (b && N('TK') && S && !(W && !(Array.isArray(b.path) && b.path === b._t791P && b.path.length === N('PN'))) && !(r.w && SimVillages.t2063Exact && !SimVillages.t2063Exact(b))) {
        if (W) { b.pathIndex = N('PI'); S.x = N('SPX'); S.y = N('SPY'); S.at = M('SPA'); if (T === T) b._t540StepAt = T; }
        else if (T === T) { b._t540StepAt = T; S.x = N('SX'); S.y = N('SY'); S.at = T; b._pathAt = T; }
        if (D === D) { b.nextDecisionAt = M('NDA'); b._t540DecAt = D; if (b._sh === undefined) b._sh = N('SH'); }
        if (LA === LA) b._lifeActAt = LA; } } continue; }`]];
// 엿보기(값 무변) — 표를 다 건 바로 뒤 한 번
const PEEK = ['zone', 'console.log(`[${ZONE_ID}] 🦶 [T1372] 첫 거름 표 되살림', 'global.__t2373Peek && global.__t2373Peek(rows, SS); console.log(`[${ZONE_ID}] 🦶 [T1372] 첫 거름 표 되살림'];

const TMP = require('./lib-tmp').dir('t2373');
const BASE = require('./lib-port').ports(12, 40400);
const HOOK = path.join(TMP, 'hook.js');
fs.writeFileSync(HOOK, `'use strict';
const fs = require('fs'), Module = require('module');
const OUT = process.env.T2373_OUT, SCN = process.env.T2373_SCN || '';
if (!OUT || !/zone\\.js$/.test(String(process.argv[1] || ''))) return;
const w = (o) => { fs.writeFileSync(OUT + '.t', JSON.stringify(o)); fs.renameSync(OUT + '.t', OUT); };
let SS = null;
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
const num = (v) => (Number.isFinite(v) ? v : String(v));
// 저장하는 순간의 표(정확 저장 꾸림 안 — 표 행을 뜬 같은 콜백) · 마지막 것 = 종료 저장
const table = () => { SS = SS || find(/[\\\\/]server[\\\\/]stand-skip\\.js$/); const A = SS.A, o = {}; for (let s = 0; s < SS.count(); s++) { const p = SS.own[s]; if (!p || !(A.TK[s] || A.DS[s])) continue; const r = {}; for (const k of Object.keys(A)) if (k !== 'GN') r[k] = num(A[k][s]); o[p.pid] = r; } return o; };
//   ★[T2384] sig = 끄라는 신호가 종료 저장 문(\`t728Shutdown\`)에 닿은 순간(마감이 도는 중이었나 · 그때의 표) · busy = 저장하는 순간에도 마감이 도나 · moved = 그새 표가 달라진 몸 수
let sig = null;
const closing = () => { const st = V.__t1551.st(); return !!(st.tickJobs || st._t731); };
global.__t2373Pack = (now) => { const o = table(); let moved = 0;
  if (sig) for (const k of new Set([...Object.keys(o), ...Object.keys(sig.o)])) if (JSON.stringify(o[k]) !== JSON.stringify(sig.o[k])) moved++;
  fs.writeFileSync(OUT + '.pack', JSON.stringify({ now, o, sig: sig && { busy: sig.busy }, busy: closing(), moved })); };
let peek = null;
const TIME = ['NDA', 'SK', 'PAT', 'SPA', 'DK', 'LAT'];
//   열마다: 되살린 표의 시각 = 되살린 시각 + (저장한 시각에서 잰 차)인가 · stuck = 저장 때는 안 막혔는데(1.5초 안) 첫 틱에 막힌 몸으로 보일 걷는 몸 · nda = 미룬 결정이 없는 몸의 표 ↔ 몸 칸 다음 결정 시각
global.__t2373Peek = (rows, S) => { const A = S.A, C = global.__t2373C, now = Date.now(), o = { rows: rows.length, n: 0, t: 0, tBad: 0, nda: 0, ndaBad: 0, walk: 0, stuck: 0, off: C[1] - C[0] };
  const by = new Map(); for (let s = 0; s < S.count(); s++) if (S.own[s] && (A.TK[s] || A.DS[s])) by.set(S.own[s].pid, s);
  for (const r of rows) { const s = by.get(r.pid); if (s === undefined) continue; o.n++; const p = S.own[s];
    for (const k of TIME) { const v = Number(r[k]); if (!(v > 1e12)) continue; o.t++; if (A[k][s] !== C[1] + (v - C[0])) o.tBad++; }
    if (A.TK[s] && !(A.DK[s] === A.DK[s])) { o.nda++; if (!Object.is(A.NDA[s], p.nextDecisionAt)) o.ndaBad++; }
    if (A.TK[s] === 3) { o.walk++; if (now - A.SPA[s] > 1500 && C[0] - Number(r.SPA) <= 1500) o.stuck++; } }
  peek = o; };
const B = JSON.parse(process.env.T2373_EDIT || '[]'), prev = Module._extensions['.js'];
Module._extensions['.js'] = function (m, f) {
  const b = /[\\\\/]server[\\\\/](war-snapshot-host|zone)\\.js$/.exec(f); if (!b) return prev(m, f);
  let s = fs.readFileSync(f, 'utf8');
  for (const X of B) { if (X[0] !== b[1]) continue; const n = s.split(X[1]).length - 1; if (n !== 1) { w({ err: 'edit n=' + n + ' ' + X[1].slice(0, 40) }); process.exit(3); } s = s.replace(X[1], () => X[2]); }
  if (b[1] === 'war-snapshot-host') s += '\\n{ const E = module.exports, pk = E.pack, rs = E.restore; E.pack = function (a, b, now) { if (process.env.T2373_SCN === "first") global.__t2373Pack(now); return pk.apply(this, arguments); }; E.restore = function (a, b, c, now) { global.__t2373C = [Number(process.env.T2373_AT), now]; return rs.apply(this, arguments); }; }\\n';
  return m._compile(s, f); };
let V = null, Bd = null, forced = false, done = false;
const sum = (o) => { let s = 0; for (const k of Object.keys(o || {})) { const x = o[k]; if (typeof x === 'number' && Number.isFinite(x)) s += x; } return s; };
const t = setInterval(() => {
  if (done) return;
  if (!V) V = find(/[\\\\/]server[\\\\/]villages\\.js$/); if (!Bd) Bd = find(/[\\\\/]server[\\\\/]bandits\\.js$/); if (!SS) SS = find(/[\\\\/]server[\\\\/]stand-skip\\.js$/);
  if (Bd && !forced) { Bd.t1544NeedsCheckpoint = () => true; forced = true; }
  if (V && SCN === 'first' && !V.__t2384 && V.t728Shutdown) { V.__t2384 = true; const sd = V.t728Shutdown; V.t728Shutdown = function () { if (V.__t1551 && SS) sig = { busy: closing(), o: table() }; return sd.apply(this, arguments); }; }
  if (!V || !V.__t1551 || !SS) return; const st = V.__t1551.st();
  if (!st.ready || !st.world || !st.deps) return;
  if (SCN === 'first') { w({ day: st.world.day | 0, npcs: st.deps.npcs.size, busy: closing(), rows: Object.keys(table()).length }); return; }
  if (SCN !== 'read') return;
  done = true; clearInterval(t);
  const P = st.deps.players, d0 = st.world.day | 0, tr = []; let last = -1;
  const at = () => { const q = []; for (const pid of st.deps.npcs) { const p = P.get(pid); if (p && p.simVillageId) q.push([pid, Math.round(p.x * 100), Math.round(p.y * 100)]); } q.sort((a, c) => (a[0] < c[0] ? -1 : 1)); return q; };
  const iv = setInterval(() => {
    const h = Math.floor(Date.now() / 500); if (h !== last) { last = h; tr.push(at()); }
    if ((st.world.day | 0) < d0 + 1 || st.tickJobs || tr.length < 60) return;   // econ 1날 · 적어도 30초(느린 상자에선 마감 저장이 하루 끝에 가까워 남은 하루가 짧다)
    clearInterval(iv);
    const v = {}; for (const x of st.villages) if (x.econ && Number.isFinite(x.dbId)) v[x.dbId] = [sum(x.econ.storage), +((x.econ.treasury && x.econ.treasury._cash) || 0), x.econ.npcs.length];
    w({ d0, d1: st.world.day | 0, skip: SS.stat.skip, peek, v, b: at(), tr });
    setTimeout(() => process.kill(process.pid, 'SIGKILL'), 50);
  }, 20);
}, 20);
`);
const zoneEnv = (db, port, extra) => Object.assign({}, process.env, { ZONE_ID: 'hanbando', PORT: String(port), DB_PATH: db, ENABLE_VILLAGES: '1', VILLAGE_MAX: '6',
  CENTRAL_URL: 'http://localhost:1', CENTRAL_SECRET: 't2373', T315_MAPBEDS: '0', VILLAGE_NPC_CAP: '3', T640_BOOT_SLICE: '0', ENABLE_WILDLIFE: '0', VILLAGE_DAY_MS: String(DAY) }, extra || {});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const exitOf = (c, ms) => new Promise((res) => { const k = setTimeout(() => { try { c.kill('SIGKILL'); } catch (e) {} }, ms); c.on('exit', (code) => { clearTimeout(k); res(code); }); });
const until = async (fn, ms, every) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await fn(); if (v) return v; await sleep(every || 1000); } return null; };
const health = (port) => new Promise((res) => { const q = http.get({ host: '127.0.0.1', port, path: '/health', timeout: 5000 }, (r) => { r.resume(); res(r.statusCode === 200); }); q.on('error', () => res(false)); q.on('timeout', () => { q.destroy(); res(false); }); });
const readJ = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const up = async (db, port, extra, pre) => {
  const env = zoneEnv(db, port, extra); env.NODE_OPTIONS = ((env.NODE_OPTIONS || '') + ' ' + (pre || []).map((f) => '--require ' + f).join(' ') + ' --require ' + HOOK).trim();
  const log = path.join(TMP, 'z' + port + '.log'), lf = fs.openSync(log, 'w');
  const c = spawn(process.execPath, [path.join(ROOT, 'server', 'zone.js')], { cwd: ROOT, env, stdio: ['ignore', lf, lf] }); fs.closeSync(lf); const x = exitOf(c, 600000);
  await Promise.race([until(() => health(port), 300000, 500), x]); return { c, x, log }; };

const meta = (db) => { const D = new (require('node:sqlite').DatabaseSync)(db); try { return JSON.parse(D.prepare("SELECT data FROM world_meta WHERE zone = 'hanbando'").get().data); } finally { D.close(); } };
// 첫 판 — 날 1 이 열려 마감이 돌기 시작하고 `DELAY` 뒤, 하루 마감이 도는 중에 끈다. 저장본의 표 행과 저장 순간의 표를 맞댄다.
async function first(tag, i, env, delay = DELAY) {
  const db = path.join(TMP, tag + '.db'), out = path.join(TMP, tag + '.json'), z = await up(db, BASE + i, Object.assign({ T2373_OUT: out, T2373_SCN: 'first' }, env));
  const d = await until(async () => { const v = readJ(out); return v && v.day >= 1 && v.npcs > 0 ? v : null; }, 300000, 100);
  await until(async () => { const v = readJ(out) || {}; return v.busy && v.rows > 0; }, 150000, 50);   // ★[T2384] 표가 한 줄도 없을 때 끄면 견줄 것이 없다 — 이 마감이 그 전에 끝나면 다음 날 마감에서
  await sleep(delay);
  try { z.c.kill('SIGTERM'); } catch (e) {} await Promise.race([z.x, sleep(120000)]); try { z.c.kill('SIGKILL'); } catch (e) {} await z.x;
  const wm = /마감 기다림 (\d+)ms/.exec(fs.readFileSync(z.log, 'utf8')), pk = readJ(out + '.pack');
  let rows = null; try { rows = meta(db).t742['zone.t1372SS']; } catch (e) { console.log('  · 저장본 못 읽음 ' + e.message); }
  const R = { db, busy: !!(pk && pk.sig && pk.sig.busy), idle: !!(pk && pk.sig && !pk.busy), moved: pk ? pk.moved : -1, wait: wm ? +wm[1] : -1, day: d && d.day, at: pk && pk.now, rows: rows ? rows.length : -1, live: pk ? Object.keys(pk.o).length : -1, bad: 0, kind: 0 };
  if (rows && pk) { const seen = new Set(); for (const r of rows) { seen.add(r.pid); const l = pk.o[r.pid]; if (!l) { R.bad++; R.kind++; continue; } if (l.TK !== r.TK) R.kind++; if (Object.keys(l).some((k) => l[k] !== r[k])) R.bad++; } for (const k of Object.keys(pk.o)) if (!seen.has(k)) { R.bad++; R.kind++; } }
  return R; }
async function read(tag, i, S, off, noslot, env) {
  const db = path.join(TMP, tag + '.db'); for (const s of ['', '-wal', '-shm']) { try { fs.copyFileSync(S.db + s, db + s); } catch (e) {} }
  const out = path.join(TMP, tag + '.json'), z = await up(db, BASE + i, Object.assign({ T2373_OUT: out, T2373_SCN: 'read', T2373_AT: String(S.at), T2373_EDIT: J((noslot ? NOSLOT : []).concat([PEEK])), T745_VCLOCK: '1', T577_SEED: '1', T745_V0: String(S.at + off) }, env), [path.join(ROOT, 'scripts', 't745-vclock.js')]);
  const r = await until(async () => readJ(out), 300000, 300); try { z.c.kill('SIGKILL'); } catch (e) {} await z.x;
  const m = /첫 거름 표 되살림 — (\d+)\/(\d+) · 몸 없음 (\d+) · 길 다름 (\d+)/.exec(fs.readFileSync(z.log, 'utf8'));
  return Object.assign({ rest: m ? m.slice(1).map(Number) : null }, r); }
const diff = (a, b) => { if (!a.tr || !b.tr) return { bad: -1 }; let n = Math.abs(a.tr.length - b.tr.length), far = 0; const who = new Set(); for (let i = 0; i < Math.min(a.tr.length, b.tr.length); i++) { const M = new Map(b.tr[i].map((q) => [q[0], q])); for (const q of a.tr[i]) { const o = M.get(q[0]); const e = o ? Math.hypot(q[1] - o[1], q[2] - o[2]) / 100 : 1e9; if (e > 0) { n++; who.add(q[0]); if (e > far) far = e; } } }
  return { bad: n, who: [...who], far: +far.toFixed(1), end: J(a.b) === J(b.b), vil: J(a.v) === J(b.v), day: a.d1 === b.d1, len: a.tr.length }; };
const same = (d) => d.bad === 0 && d.end && d.vil && d.day && d.len >= 60;

module.exports = { first, read, diff, same, meta, TMP, OFF };   // 여러 짝을 재는 판(계측/T2373_2026-12-24/pairs.js)
if (require.main === module) (async () => {
  console.log('\n=== T2373 껐다 켤 때 첫 거름 표 행 — 저장한 순간의 표 · 몸 칸과 같은 시각 ===');
  console.log('\n① 하루 마감 중에 끈다(고친 판 · 미끼 1 `T2373_SS_AT_SAVE=0` 나란히)');
  const [A, B] = await Promise.all([first('a', 0, {}), first('b', 1, { T2373_SS_AT_SAVE: '0' })]);
  // ★[T2384] 기다린 길이(ms)는 러너 빠르기라 안 본다(CI 732 ~ 1,054 ms 로 문턱 1,000 을 넘나듦) — 순서와 표로 본다: 신호 때 마감이 돌고 있었고 · 저장할 땐 끝나 있었고 · 그새 표가 달라졌다(안 달라졌으면 ㉠ 이 낡은 표를 못 가른다)
  const waited = (r) => r.busy && r.idle && r.moved > 0 && r.at > 0;
  ok(waited(A) && waited(B), '[상황] 마감이 도는 중에 껐고 · 저장은 마감이 끝난 뒤였고 · 그새 표가 달라졌다', [A, B].map((r) => `${r.busy ? '도는 중' : '안 돎'} → ${r.idle ? '끝남' : '안 끝남'} · 달라진 몸 ${r.moved}/${r.live} · ${r.wait}ms`).join(' / '));
  ok(A.rows > 0 && A.bad === 0, '㉠ 저장본의 표 행 = 저장하는 순간 존의 표(몸 · 열 전부)', `행 ${A.rows} · 표 ${A.live} · 다름 ${A.bad}`);
  ok(B.rows > 0 && B.bad > 0, '미끼 1(신호 때 뜬 표 · 바꾼 자리 = 손잡이 하나) ⇒ ㉠ 빨강', `행 ${B.rows} · 표 ${B.live} · 다름 ${B.bad}(표 종류까지 ${B.kind})`);
  console.log('\n② 다시 뜸 — 꺼 둔 시간 0 · 5.4초(가상 시각 · 고친 판 ↔ 거름 없는 판)');
  const [A0, N0, A5] = await Promise.all([read('a0', 2, A, 0, false), read('n0', 3, A, 0, true), read('a5', 4, A, OFF, false)]);
  const [N5, S5] = await Promise.all([read('n5', 5, A, OFF, true), read('s5', 6, A, OFF, false, { T2373_SS_TIME_SHIFT: '0' })]);
  const pk = (r) => r.peek || {};
  ok(!!(A0.rest && A5.rest && A0.rest[2] === 0 && A5.rest[2] === 0 && pk(A5).n > 0 && N0.rest && N0.rest[0] === 0 && N5.rest && N5.rest[0] === 0), '[상황] 고친 판은 표를 되살렸고(몸 없음 0) 거름 없는 판은 표 0', `${J(A5.rest)} / ${J(N5.rest)}`);
  ok(!!(A5.peek && A5.peek.off >= OFF && A5.peek.t > 0 && A5.peek.tBad === 0 && A5.peek.ndaBad === 0 && A5.peek.stuck === 0), '㉡ 5.4초 꺼 둔 판 — 되살린 표의 시각 열이 다 꺼진 동안만큼 밀렸다(다음 결정 시각 = 몸 칸 · 걷는 몸이 막힌 몸으로 안 보인다)', J(A5.peek));
  ok(!!(S5.peek && S5.peek.t > 0 && S5.peek.tBad === S5.peek.t && S5.peek.ndaBad === S5.peek.nda), '미끼 2(`T2373_SS_TIME_SHIFT=0` · 바꾼 자리 = 손잡이 하나) ⇒ ㉡ 빨강', J(S5.peek));
  const D = { a0: diff(A0, N0), a5: diff(A5, N5), s5: diff(S5, N5) };
  ok(same(D.a0), '㉢ 마감 중에 끈 판(꺼 둔 시간 0) = 거름 없는 판 — 마을 · 몸 자리 · 자취', J(D.a0));
  ok(same(D.a5), '㉢ 마감 중에 끄고 5.4초 꺼 둔 판 = 거름 없는 판 — 마을 · 몸 자리 · 자취', J(D.a5));
  console.log(`  · [정보 · 셈 밖] 종전 글자의 자취(끈 순간에 달림) — 미끼 2 ${J(D.s5)}`);
  if (process.env.T2373_JSON) fs.writeFileSync(process.env.T2373_JSON, J({ delay: DELAY, A, B, D, pA5: A5.peek, pS5: S5.peek }));
  console.log(`\n=== T2373: ${pass}/${pass + fail} ${fail ? '✗' : '✓'} ===`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.log('  ✗ 예외', e && e.stack); process.exit(1); });
