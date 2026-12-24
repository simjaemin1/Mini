'use strict';
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 1
// === scripts/test-t1908-snap-ss-install.js — 정확 저장(원자 모드)으로 다시 뜬 마을 몸도 첫 거름 칸을 받는다(T1908 · 2026-12-08 · T1902 회부 1) ==========
//
// ★왜: 도적 단 · 전쟁이 있으면(원자 모드 `_warSnapNeedsAtomic`) 종료 저장이 정확 저장(T1517)이고, 다시 뜰 때 마을 몸은 존 `spawnNpc` 가 아니라
//   `war-snapshot-host.js` `prepareBodies`(+ `restore` 의 `created`)로 선다. 종전엔 거기서 첫 거름 칸(`stand-skip` T1322 `SS.install`)을 안 줘서
//   서 있는 몸도 틱마다 걸음 문을 다 탔다(라이브 꼴 1020 날 60: 하루 걸음 문 약 1M → 60M · 하루 약 2배 · 로그 `첫 거름 표 되살림 — 0/1563`).
//   고침 = `ensureBodySlot`(T1608 글자 그대로 · 같은 몸이면 그대로 · 아니면 `SS.install`)을 `prepareBodies`(부팅 몸) · `restore` 기록 고리 두 자리에(손잡이 없음 · 값 무변 버그 고침).
// 지키는 것(마을 6 · 몸 상한 3 · 하루 60초 · 훅이 도적 점검 문 `t1544NeedsCheckpoint` 를 참으로 세워 원자 모드를 만든다):
//   ㉠ 첫 판 날 1 까지 → SIGTERM 종료 저장(원자 모드 = 정확 저장) → 다시 뜸: 정확 저장 길로 섰다(`T1382 마을 몸 저장 pid 로` 줄 없음)
//   ㉡ 고친 코드: 결정 고리의 마을 몸 n 명 모두 칸이 있다(칸 몸 = players 몸) · 로그 `첫 거름 표 되살림 — k/k`(몸 없음 0 · 길 다름은 빠짐이 아님 T2345) · 다시 뜬 뒤 첫 거름이 건넌다(skip > 0)
//   ㉢ 값 무변: 같은 디스크 · 같은 가상 시각(T745)으로 고친 판 ↔ 미끼 판(칸 없음 · 미룬 도장은 있음 T2369)을 econ 1날 돌려 마을(곳간 합 · 금고 · 명부) · 몸 자리가 같다
//   미끼(훅이 war-snapshot-host.js 글자 두 자리를 종전으로 되돌려 싣는다): B1 되살림 길이 칸을 안 줌(종전 글자) ⇒ ㉡ 빨강(칸 0/n · 되살림 0/k)
//   [정보] T1608(GPT 2 가지) 자리 `restore` 고리만 있을 때 — 셈 밖 한 줄
// 실행: node scripts/test-t1908-snap-ss-install.js   (존 다섯 · 약 2 ~ 4분)
const path = require('path'), fs = require('fs'), http = require('http');
const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) pass++; else fail++; console.log(`  ${c ? '✓' : '✗'} ${m}${d !== undefined ? '  ' + d : ''}`); };
const DAY = 60000;
const FIX = '{ playerMap.set(p.pid, p); ensureBodySlot(p); BC.w(p, p.x, p.y);', FIX2 = '    BC.w(p, data.x, data.y);\n    ensureBodySlot(p);\n';
const P145 = [FIX, '{ playerMap.set(p.pid, p); BC.w(p, p.x, p.y);'], P218 = [FIX2, '    BC.w(p, data.x, data.y);\n'];
//   ★[T2369] 종료 저장은 표 든 몸의 미룬 도장(길 번호 · 막힘 자리 · 결정 시각 …)을 몸에 안 내리고 표 행에만 싣는다(T1382 `gracefulShutdown`). 칸이 없는 미끼 판은
//     그 행을 '몸 없음'으로 버려 몸이 옛 도장으로 섰다 → 걷던 몸이 지난 길 점으로 되돌아가, 끊은 순간에 따라 하루 끝 자리가 갈렸다(㉢ 가끔 빨강). ㉢ 이 묻는 것은
//     "거름이 값을 안 바꾸나"이므로 견줌 판은 거름만 없고 도장은 있어야 한다 ⇒ 버리는 자리에서 `_t1322Wake` 가 쓸 칸을 그대로 몸에 쓴다(칸 · 표는 여전히 0 · 로그 셈 그대로).
//     `길 다름` · `앞 종료 표` 행은 고친 판도 도장을 안 쓰니 여기서도 안 쓴다(두 판이 같은 몸에서 시작).
const MISS = '(!r.w && !p.simCaravan)) { _t1372SSStat.miss++; continue; }';
const STAMP = `{ const b = pid != null ? players.get(pid) : null, N = (k) => Number(r[k]), T = N('SK'), D = N('DK'), LA = N('LAT'), S = b && b._stuckPos, W = N('TK') === 3;
  if (b && N('TK') && S && !(W && !(Array.isArray(b.path) && b.path === b._t791P && b.path.length === N('PN'))) && !(r.w && SimVillages.t2063Exact && !SimVillages.t2063Exact(b))) { global.__t1908Stamp = (global.__t1908Stamp || 0) + 1;
    if (W) { b.pathIndex = N('PI'); S.x = N('SPX'); S.y = N('SPY'); S.at = N('SPA'); if (T === T) b._t540StepAt = T; }
    else if (T === T) { b._t540StepAt = T; S.x = N('SX'); S.y = N('SY'); S.at = T; b._pathAt = T; }
    if (D === D) { b.nextDecisionAt = N('NDA'); b._t540DecAt = D; if (b._sh === undefined) b._sh = N('SH'); }
    if (LA === LA) b._lifeActAt = LA; } }`;
const PZ = [MISS, MISS.replace('continue; }', STAMP + ' continue; }'), 'zone'];
const OLDB = process.env.T1908_OLDBAIT === '1';   // 흉내 손잡이 — 도장을 버리는 종전 미끼(㉢ 이 끊은 순간에 따라 빨강) · `T1908_SAVE_DELAY=<ms>` 와 함께(끊은 순간을 하루 안에서 민다)
const B1 = OLDB ? [P145, P218] : [P145, P218, PZ];   // 종전 글자(두 자리 다) + 미룬 도장은 몸에

console.log('\n=== T1908 정확 저장으로 다시 뜬 마을 몸 — 첫 거름 칸(`SS.install`)을 받는다 ===');
console.log('\n① 글자');
const H = fs.readFileSync(path.join(ROOT, 'server', 'war-snapshot-host.js'), 'utf8'), Z = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8');
ok(H.split(FIX).length === 2, '`prepareBodies` 가 players 에 넣은 몸에 `ensureBodySlot`(부팅 몸 · restore 고리 앞)');
ok(H.split(FIX2).length === 2, '`restore` 기록 고리(교전 · 도적 몸 포함)도 `ensureBodySlot`(T1608 자리)');
ok(/function ensureBodySlot\(p\) \{\n  if \(!SS\.ON\) return;\n  const s = SS\.slot\(p\.pid\);\n  if \(s < 0 \|\| SS\.own\[s\] !== p\) SS\.install\(p\);\n\}/.test(H) && Z.includes('if (T1322_PF) SS.install(player);'), '`ensureBodySlot` = T1608 글자 그대로(같은 몸이면 그대로 · 아니면 `SS.install` — 존 `spawnNpc` 칸과 같은 값)');
ok(!/T1908_[A-Z]/.test(Z + H), '손잡이 없음(늘 켬)');

const LT = require('./lib-tmp');
const TMP = LT.dir('t1908');
const BASE = require('./lib-port').ports(8, 39800);
const HOOK = path.join(TMP, 'hook.js');
fs.writeFileSync(HOOK, `'use strict';
const fs = require('fs'), Module = require('module');
const OUT = process.env.T1908_OUT, SCN = process.env.T1908_SCN || '', BAIT = process.env.T1908_BAIT || '';
if (!OUT || !/zone\\.js$/.test(String(process.argv[1] || ''))) return;
const w = (o) => fs.writeFileSync(OUT, JSON.stringify(o));
if (BAIT) { const B = JSON.parse(BAIT); const prev = Module._extensions['.js']; Module._extensions['.js'] = function (m, f) {
  const b = /[\\\\/]server[\\\\/](war-snapshot-host|zone)\\.js$/.exec(f), L = b ? B.filter((X) => (X[2] || 'war-snapshot-host') === b[1]) : [];
  if (!L.length) return prev(m, f);
  let s = fs.readFileSync(f, 'utf8'); for (const X of L) { const n = s.split(X[0]).length - 1; if (n !== 1) { w({ err: 'bait n=' + n }); process.exit(3); } s = s.replace(X[0], () => X[1]); } return m._compile(s, f); }; }
let V = null, Bd = null, SS = null, forced = false, done = false, packed = false;
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
const sum = (o) => { let s = 0; for (const k of Object.keys(o || {})) { const x = o[k]; if (typeof x === 'number' && Number.isFinite(x)) s += x; } return s; };
const t = setInterval(() => {
  if (done) return;
  if (!V) V = find(/[\\\\/]server[\\\\/]villages\\.js$/); if (!Bd) Bd = find(/[\\\\/]server[\\\\/]bandits\\.js$/); if (!SS) SS = find(/[\\\\/]server[\\\\/]stand-skip\\.js$/);
  if (SCN === 'first' && !packed && V && Bd) { packed = true; const vk = Object.keys(require.cache).find((k) => /[\\\\/]server[\\\\/]villages\\.js$/.test(k)), Hs = require(vk.replace(/villages\\.js$/, 'war-snapshot-host.js')), pk = Hs.pack;   // 제품은 첫 저장 때에야 싣는다 — 먼저 실어 감싼다
    Hs.pack = function (a, b, now, c) { fs.writeFileSync(OUT + '.pack', String(now)); return pk.apply(this, arguments); }; }   // [T2369] 정확 저장이 쓴 시각(마지막 것 = 종료 저장)
  if (Bd && !forced) { Bd.t1544NeedsCheckpoint = () => true; forced = true; }
  if (!V || !V.__t1551 || !SS) return; const st = V.__t1551.st();
  if (!st.ready || !st.world || !st.deps) return;
  if (SCN === 'first') { w({ day: st.world.day | 0, npcs: st.deps.npcs.size, busy: !!(st.tickJobs || st._t731) }); return; }
  if (SCN !== 'read') return;
  done = true; clearInterval(t);
  const P = st.deps.players, d0 = st.world.day | 0, sk0 = SS.stat.skip;
  const slots = () => { let n = 0, has = 0; for (const pid of st.deps.npcs) { const p = P.get(pid); if (!p || !p.simVillageId) continue; n++; const s = SS.slot(pid); if (s >= 0 && SS.own[s] === p) has++; } return { n, has }; };
  const s0 = slots();
  const iv = setInterval(() => {
    if ((st.world.day | 0) < d0 + 1 || st.tickJobs) return;
    clearInterval(iv);
    const v = {}; for (const x of st.villages) if (x.econ && Number.isFinite(x.dbId)) v[x.dbId] = [sum(x.econ.storage), +((x.econ.treasury && x.econ.treasury._cash) || 0), x.econ.npcs.length];
    const b = []; for (const pid of st.deps.npcs) { const p = P.get(pid); if (p && p.simVillageId) b.push([pid, Math.round(p.x * 100), Math.round(p.y * 100)]); } b.sort((a, c) => (a[0] < c[0] ? -1 : 1));
    w({ d0, d1: st.world.day | 0, s0, skip: SS.stat.skip - sk0, stamp: global.__t1908Stamp || 0, v, b });
    setTimeout(() => process.kill(process.pid, 'SIGKILL'), 50);
  }, 20);
}, 20);
`);
const zoneEnv = (db, port, extra) => Object.assign({}, process.env, { ZONE_ID: 'hanbando', PORT: String(port), DB_PATH: db, ENABLE_VILLAGES: '1', VILLAGE_MAX: '6',
  CENTRAL_URL: 'http://localhost:1', CENTRAL_SECRET: 't1908', T315_MAPBEDS: '0', VILLAGE_NPC_CAP: '3', T640_BOOT_SLICE: '0', ENABLE_WILDLIFE: '0', VILLAGE_DAY_MS: String(DAY) }, extra || {});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const exitOf = (c, ms) => new Promise((res) => { const k = setTimeout(() => { try { c.kill('SIGKILL'); } catch (e) {} }, ms); c.on('exit', (code) => { clearTimeout(k); res(code); }); });
const until = async (fn, ms, every) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await fn(); if (v) return v; await sleep(every || 1000); } return null; };
const health = (port) => new Promise((res) => { const q = http.get({ host: '127.0.0.1', port, path: '/health', timeout: 5000 }, (r) => { r.resume(); res(r.statusCode === 200); }); q.on('error', () => res(false)); q.on('timeout', () => { q.destroy(); res(false); }); });
const readJ = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
//   ★[T899 · 하네스 린트 ⑬a] 띄운 뒤 첫 기다림 = 준비 증인(`/health`) — 부팅 길이를 가정하지 않는다(상한 300초)
const up = async (db, port, extra, pre) => {
  const env = zoneEnv(db, port, extra); env.NODE_OPTIONS = ((env.NODE_OPTIONS || '') + ' ' + (pre || []).map((f) => '--require ' + f).join(' ') + ' --require ' + HOOK).trim();
  const log = path.join(TMP, 'z' + port + '.log'), lf = fs.openSync(log, 'a');
  const c = spawn(process.execPath, [path.join(ROOT, 'server', 'zone.js')], { cwd: ROOT, env, stdio: ['ignore', lf, lf] }); fs.closeSync(lf); const x = exitOf(c, 600000);
  await Promise.race([until(() => health(port), 300000, 500), x]); return { c, x, log }; };
const copy = (tag, src) => { const db = path.join(TMP, tag + '.db'); for (const s of ['', '-wal', '-shm']) { try { fs.copyFileSync(src + s, db + s); } catch (e) {} } return db; };
const restLine = (log) => { const m = /첫 거름 표 되살림 — (\d+)\/(\d+) · 몸 없음 (\d+) · 길 다름 (\d+)/.exec(fs.readFileSync(log, 'utf8')); return m ? { ap: +m[1], rows: +m[2], miss: +m[3], path: +m[4] } : null; };

(async () => {
  console.log('\n② 첫 판 → 원자 모드 종료 저장');
  const S = path.join(TMP, 'save.db');
  const o1 = path.join(TMP, 'first.json'), z1 = await up(S, BASE, { T1908_OUT: o1, T1908_SCN: 'first' });
  const d = await until(async () => { const v = readJ(o1); return v && v.day >= 1 && v.npcs > 0 ? v : null; }, 300000, 500);
  ok(!!d, '[상황] 날 1 까지 · 마을 몸이 섰다', d && J(d));
  await sleep(Number(process.env.T1908_SAVE_DELAY) || 0);   // [T2369] 흉내(기본 0)
  //   ★[T2369] 하루 마감이 다 끝난 때 끈다 — 마감 중에 끄면 제품이 표 행을 신호 순간에 뜨고(`_t1372SSTake`) 세계는 마감 끝까지(이 판 20초 남짓) 더 돈 뒤 저장해,
  //     그새 걷기 시작한 몸에 '서 있음' 표가 걸린다(고친 판이 목표를 지나쳐 걷는다 · 제품 흠 — 보고/T2369 회부). 여기서 묻는 것은 칸이므로 그 흠과 떼어 잰다.
  //     `T1908_SAVE_BUSY=1` = 종전처럼 바로 끈다(그 흠을 다시 만드는 길).
  const quiet = process.env.T1908_SAVE_BUSY === '1' || await until(async () => { const v = readJ(o1); return v && v.busy === false; }, 120000, 100);
  try { z1.c.kill('SIGTERM'); } catch (e) {} await Promise.race([z1.x, sleep(60000)]); try { z1.c.kill('SIGKILL'); } catch (e) {} await z1.x;
  const wm = /마감 기다림 (\d+)ms/.exec(fs.readFileSync(z1.log, 'utf8'));
  ok(!!(quiet && wm && (process.env.T1908_SAVE_BUSY === '1' || +wm[1] < 200)), '[상황] 하루 마감이 끝난 때 껐다(종료 저장이 마감을 안 기다렸다 · T2369)', wm ? `마감 기다림 ${wm[1]}ms` : '줄 없음');
  //   두 다시 뜬 판이 같은 가상 시각에서 시작(T745 ④) · ★[T2369] 그 시각 = **저장한 시각**(꺼진 동안 0). 종전(지금 + 5초)엔 되살림이 몸 칸의 시각만 꺼진 동안만큼 밀고
  //     (`war-snapshot-host` `time`) 표의 시각은 안 밀어, 표를 읽는 고친 판과 몸 칸을 읽는 견줌 판의 첫 결정이 1초쯤 어긋날 수 있었다(48판에 한 번 ㉢ 빨강 · 제품 쪽 어긋남은 보고/T2369).
  //     `T1908_OFF_MS=<ms>` = 그만큼 꺼 둔 꼴(흉내 · 종전은 5초 남짓).
  const packAt = Number((() => { try { return fs.readFileSync(o1 + '.pack', 'utf8'); } catch (e) { return ''; } })());
  ok(packAt > 0, '[상황] 정확 저장이 쓴 시각을 받았다(다시 뜬 판은 그 시각에서 잇는다 · T2369)');
  const VT = String((packAt || Date.now()) + (Number(process.env.T1908_OFF_MS) || 0));
  const vclock = { T745_VCLOCK: '1', T577_SEED: '1', T745_V0: VT };
  const read = async (tag, i, bait) => {
    const out = path.join(TMP, tag + '.json'), z = await up(copy(tag, S), BASE + i, Object.assign({ T1908_OUT: out, T1908_SCN: 'read' }, vclock, bait ? { T1908_BAIT: JSON.stringify(bait) } : {}), [path.join(ROOT, 'scripts', 't745-vclock.js')]);
    const r = await until(async () => readJ(out), 300000, 500); try { z.c.kill('SIGKILL'); } catch (e) {} await z.x;
    const L = fs.readFileSync(z.log, 'utf8');
    return { r, rest: restLine(z.log), exact: !L.includes('[T1382] 마을 몸 저장 pid 로'), err: (L.match(/WAR_SNAP[^\n]*/) || [null])[0] };
  };
  console.log('\n③ 고친 코드로 다시 뜸');
  const A = await read('fix', 1, null);
  ok(A.exact && !A.err, '㉠ 정확 저장 길로 섰다(`T1382 마을 몸 저장 pid 로` 줄 없음 · WAR_SNAP 오류 없음)', A.err || '');
  ok(!!(A.r && A.r.s0 && A.r.s0.n > 0 && A.r.s0.has === A.r.s0.n), '㉡ 결정 고리의 마을 몸 모두 첫 거름 칸(칸 몸 = players 몸)', A.r && J(A.r.s0));
  //   ★[T2345] '길 다름'(걷는 표 TK 3 인데 다시 선 길이 그 길이 아닌 행 — T1372 가 일부러 표 없이 종전 걸음 문으로 보낸다)은 되살림의 빠짐이 아니다 — 끊은 순간에 따라
  //     가끔 1 이 섰다(18판에 두 번 14/15). '몸 없음'(이 카드가 고친 것)은 그대로 0 · 되살림 + 길 다름 = 표 행 전부.
  ok(!!(A.rest && A.rest.miss === 0 && A.rest.ap + A.rest.path === A.rest.rows), '㉡ 로그 `첫 거름 표 되살림` + `길 다름` = 표 행 전부 · 몸 없음 0(표 행 수는 끊은 순간 서 있던 몸 수 — 0 일 수 있다)', A.rest && J(A.rest));
  ok(!!(A.r && A.r.skip > 0), '㉡ 다시 뜬 뒤 econ 1날 동안 첫 거름이 건넜다', A.r && A.r.skip);
  console.log('\n④ 미끼(종전 글자) — 같은 디스크 · 같은 가상 시각');
  const B = await read('bait', 2, B1);
  const red = !!(B.r && B.r.s0 && B.r.s0.has === 0 && B.r.s0.n > 0);
  ok(red, '미끼 B1(되살림 길이 칸을 안 줌 · 바꾼 자리 war-snapshot-host.js prepareBodies) ⇒ ㉡ 빨강(마을 몸 칸 0/n)', B.r && J(B.r.s0));
  ok(!!(B.rest && B.rest.ap === 0 && B.rest.miss === B.rest.rows), '미끼 B1 ⇒ 로그 되살림 0/k(종전 꼴 · k = 표 행)', B.rest && J(B.rest));
  console.log('\n⑤ 값 무변(고친 판 ↔ 미끼 판 econ 1날)');
  ok(!!(B.r && A.rest && B.r.stamp === A.rest.ap), '[상황] 견줌 판은 거름 칸만 없고 미룬 도장은 있다(도장 쓴 몸 수 = 고친 판이 되살린 표 수 · T2369)', B.r && A.rest && `${B.r.stamp} / ${A.rest.ap}`);
  ok(!!(A.r && B.r && A.r.d1 === B.r.d1 && J(A.r.v) === J(B.r.v)), '㉢ 마을(곳간 합 · 금고 · 명부) 같음', A.r && B.r && `날 ${A.r.d1} · 마을 ${Object.keys(A.r.v).length}`);
  ok(!!(A.r && B.r && A.r.b.length > 0 && J(A.r.b) === J(B.r.b)), '㉢ 마을 몸 자리(pid · x · y) 같음', A.r && `몸 ${A.r.b.length}`);
  console.log('\n⑥ [정보 · 셈 밖] T1608 자리(restore 고리)만 있을 때');
  const G = await read('only218', 3, [P145]);
  console.log(`  · 마을 몸 칸 ${G.r && G.r.s0 ? G.r.s0.has + '/' + G.r.s0.n : '?'} · 로그 되살림 ${G.rest ? G.rest.ap + '/' + G.rest.rows : '?'} · 값 = 고친 판 ${!!(A.r && G.r && J(A.r.v) === J(G.r.v) && J(A.r.b) === J(G.r.b))}`);
  console.log(`\n=== T1908: ${pass}/${pass + fail} ${fail ? '✗' : '✓'} ===`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.log('  ✗ 예외', e && e.stack); process.exit(1); });
function J(o) { return JSON.stringify(o); }
