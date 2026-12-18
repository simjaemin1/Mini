#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 2
// === scripts/test-t1942-snap-lean.js — 돌고 있는 원자 저장에서 큰 캐시 셋 빼기(`T1942_SNAP_LEAN` · T1951 부터 켬 기본 · T1942 · 2026-12-08) =====================
//
// ★왜: 원자 모드(전쟁 · 도적 점검)의 날 마감 원자 저장 한 번에 메타가 약 20 MB 이고 그 반이 `vil.t1382Rt` 의 교역로 · 걸음 · 거리 바탕 캐시다.
//   켬 = 돌고 있는 원자 저장(`checkpoint` 있음)은 그 셋을 안 싣는다. 종료 저장은 종전 그대로. 길 메모(`ec` · `rb`) · 거리 행렬 · 교역 기록은 그대로 싣는다.
//
// 지키는 것(하루 60초 · 마을 6 · 훅이 도적 점검 문 `t1544NeedsCheckpoint` 를 참으로 세워 원자 모드를 만든다 · T1827 · T1903 하네스 꼴):
//   ① 글자 — 손잡이 `'1'` 만 켬 · 빼는 칸은 셋 · 돌고 있는 원자 저장만(`checkpoint`)
//   ② 끔 · 켬 나란히 날 1 → 2 뒤 SIGTERM: 저장마다 `vil.t1382Rt` 칸을 적는다 —
//      켬: 원자 저장은 셋이 없고 길 메모 · 거리 행렬 · 교역 기록은 있다 · 종료 저장은 셋이 다 있다 · 뺀 셈 = 원자 저장 수
//      끔(자명 통과 금지): 원자 저장에도 셋이 있다 · 켬 원자 메타가 끔보다 작다
//   ③ 켬 · 하루 한가운데 SIGKILL → 켬으로 다시 뜸: 거절 0 · 곳간 합 · 금고 · 명부 · 캐러밴 · 도적 칸 = 마지막 원자 저장 순간 ·
//      교역로 쌍 수 = 끊기 전(영속 교역로가 채운다)
//   ④ 미끼(훅이 villages.js 글자 한 자리만 바꿔 싣는다): B1 종료 저장에서도 뺌 ⇒ ② 종료 줄 빨강 · B2 길 메모까지 뺌 ⇒ ② 원자 줄 빨강
// 실행: node scripts/test-t1942-snap-lean.js   (존 여섯 번 · 약 6 ~ 8분)
'use strict';
const path = require('path'), fs = require('fs'), http = require('http');
const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) pass++; else fail++; console.log(`  ${c ? '✓' : '✗'} ${m}${d !== undefined ? '  ' + d : ''}`); };
const J = (o) => JSON.stringify(o);
const LEAN_LINE = "  const lean = T1942_SNAP_LEAN && !!checkpoint; if (lean) _t1942Stat.lean++;";
const EC_LINE = '  const ec = state._t598Edge ? {';
const BAITS = [['B1 종료 저장에서도 뺌', LEAN_LINE, "  const lean = T1942_SNAP_LEAN; if (lean && checkpoint) _t1942Stat.lean++;"],
  ['B2 길 메모까지 뺌', EC_LINE, '  const ec = (T1942_SNAP_LEAN && checkpoint) ? null : state._t598Edge ? {']];
const DAY = 60000;
const KEYS = ['routeCache', 'walkCache', '_distBasis'];

console.log('\n=== T1942 돌고 있는 원자 저장에서 큰 캐시 셋 빼기(`T1942_SNAP_LEAN`) ===');
console.log('\n① 글자');
const V = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8');
ok(V.includes("const T1942_SNAP_LEAN = process.env.T1942_SNAP_LEAN !== '0';"), "손잡이 켬 기본 · `'0'` 만 끔(T1951)");
ok(V.includes("const _T1942_LEAN_KEYS = new Set(['routeCache', 'walkCache', '_distBasis']);") && V.split(LEAN_LINE).length === 2 && V.split(EC_LINE).length === 2,
  '빼는 칸은 셋 · 돌고 있는 원자 저장(`checkpoint`)만 · 길 메모 줄은 그대로');
const TMP = require('./lib-tmp').dir('t1942');
const HOOK = path.join(TMP, 'hook.js');
fs.writeFileSync(HOOK, `'use strict';
const fs = require('fs'), Module = require('module');
const OUT = process.env.T1942_OUT, SCN = process.env.T1942_SCN || '', BAIT = process.env.T1942_BAIT || '';
if (!OUT || !/zone\\.js$/.test(String(process.argv[1] || ''))) return;
const w = (o) => fs.writeFileSync(OUT, JSON.stringify(o));
const ap = (o) => fs.appendFileSync(OUT + '.saves', JSON.stringify(o) + '\\n');
if (BAIT) { const B = JSON.parse(BAIT); const prev = Module._extensions['.js']; Module._extensions['.js'] = function (m, f) {
  if (!/[\\\\/]server[\\\\/]villages\\.js$/.test(f)) return prev(m, f);
  let s = fs.readFileSync(f, 'utf8'); const n = s.split(B[0]).length - 1; if (n !== 1) { w({ err: 'bait n=' + n }); process.exit(3); } s = s.replace(B[0], B[1]); return m._compile(s, f); }; }
let V = null, B = null, forced = false, done = false;
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
const sum = (o) => { let s = 0; for (const k of Object.keys(o || {})) { const x = o[k]; if (typeof x === 'number' && Number.isFinite(x)) s += x; } return s; };
const vsnap = (st) => { const o = {}; for (const v of st.villages) if (v.econ && Number.isFinite(v.dbId)) o[v.dbId] = { g: sum(v.econ.storage), cash: +((v.econ.treasury && v.econ.treasury._cash) || 0), n: v.econ.npcs.length }; return o; };
const csnap = (st) => (st.world.caravans || []).filter((c) => !c._done).map((c) => ({ id: c.id, s: c.state, rr: c._returningRes || null, ra: +(c._returningAmt || 0), give: +(c.giveAmt || 0) })).sort((a, b) => a.id - b.id);
const bsnap = () => { const S = B && B.stats ? B.stats() : {}; return { gangs: B && B.gangs ? B.gangs().length : null, loot: S.loot | 0, conv: S.conv | 0, denForm: S.denForm | 0 }; };
const rc = (st) => (st.routeCache && st.routeCache.size) | 0;
const now = (st) => ({ v: vsnap(st), c: csnap(st), b: bsnap(), day: st.world.day | 0, rc: rc(st) });
const rt = (meta) => { try { const M = JSON.parse(meta); const s = M.t742 && M.t742['vil.t1382Rt']; if (typeof s !== 'string') return null; const X = JSON.parse(s);
  return { len: meta.length, keys: Object.keys(X.o || {}), ec: !!(X.ec && X.ec.done), rb: !!(X.rb && X.rb.blk), dm: Array.isArray(X.dm), tl: Array.isArray(X.tl), st: (M.t1340 && M.t1340.st) ? Object.keys(M.t1340.st) : null }; } catch (e) { return { err: e.message }; } };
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
  const nV = st.villages.filter((v) => v.econ && Number.isFinite(v.dbId)).length;
  const stat = () => (V.__t1942 ? V.__t1942.stat() : null);
  st.db.saveVillagesAndMeta = function (rows, zone, meta) { const r = real.apply(this, arguments); const a = rows.length >= nV;
    ap({ day: st.world.day | 0, atomic: a, shut: !!st._t1340Shut, rt: rt(meta), rc: rc(st), stat: stat() });
    last = Object.assign(now(st), { at: Date.now(), atomic: a }); return r; };
  const iv = setInterval(() => {
    if ((st.world.day | 0) !== dPrev) { dPrev = st.world.day | 0; dayAt = Date.now(); }
    if (SCN === 'count') { if ((st.world.day | 0) >= d0 + 2 && !st.tickJobs && !st._t731 && !(st.saveQueue && st.saveQueue.length)) { clearInterval(iv); w({ phase: 'count', d0, d1: st.world.day | 0, stat: stat() }); } return; }
    if (!dayAt || !last || !last.atomic) return;
    if (st.tickJobs || st._t731 || (st.saveQueue && st.saveQueue.length)) return;
    const into = Date.now() - dayAt;
    if (SCN === 'mid' && into > 0.4 * ${DAY} && into < 0.7 * ${DAY}) { clearInterval(iv); w({ phase: 'act', want: last, into, dayNow: st.world.day | 0, stat: stat() }); process.kill(process.pid, 'SIGKILL'); }
  }, 10);
}
`);
const zoneEnv = (db, port, extra) => Object.assign({}, process.env, { ZONE_ID: 'hanbando', PORT: String(port), DB_PATH: db, ENABLE_VILLAGES: '1', VILLAGE_MAX: '6',
  CENTRAL_URL: 'http://localhost:1', CENTRAL_SECRET: 't1942', T315_MAPBEDS: '0', VILLAGE_NPC_CAP: '1', T640_BOOT_SLICE: '0', ENABLE_WILDLIFE: '0', VILLAGE_DAY_MS: String(DAY) }, extra || {});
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
const readL = (f) => { try { return fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch (e) { return []; } };
const near = (x, y) => Math.abs(x - y) < 1e-6;
const sameV = (a, b) => !!(a && b) && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((id) => a[id] && b[id] && near(a[id].g, b[id].g) && near(a[id].cash, b[id].cash) && a[id].n === b[id].n);
const sameC = (a, b) => !!(a && b) && a.length === b.length && a.every((x, i) => { const y = b[i]; return y && x.id === y.id && x.s === y.s && x.rr === y.rr && near(x.ra, y.ra) && near(x.give, y.give); });
const ON = { T1942_SNAP_LEAN: '1' }, OFF = { T1942_SNAP_LEAN: '0' };
const BASE = require('./lib-port').ports(8, 39960);
//   날 1 → 2 뒤 SIGTERM(종료 저장까지) — 저장마다 적힌 줄을 돌려준다
const count = async (tag, port, env) => { const db = path.join(TMP, tag + '.db'), out = path.join(TMP, tag + '.json');
  const z = await up(db, port, Object.assign({ T1942_OUT: out, T1942_SCN: 'count' }, env), 900000); await until(async () => (readJ(out) ? 1 : null), 880000, 500);
  try { z.c.kill('SIGTERM'); } catch (e) {} const code = await z.x; const r = readJ(out); return Object.assign({ code, saves: readL(out + '.saves') }, r || {}); };
const hasAll = (s) => !!(s && s.rt && s.rt.keys) && KEYS.every((k) => s.rt.keys.includes(k));
const hasNone = (s) => !!(s && s.rt && s.rt.keys) && KEYS.every((k) => !s.rt.keys.includes(k));
const memo = (s) => !!(s && s.rt) && s.rt.ec && s.rt.rb && s.rt.dm && s.rt.tl;

(async () => {
  console.log('\n② 끔 · 켬 나란히 날 1 → 2 뒤 SIGTERM(원자 모드 · 마을 6)');
  const [c0, c1, cb1, cb2] = await Promise.all([count('cnt-off', BASE, OFF), count('cnt-on', BASE + 1, ON),
    count('cnt-b1', BASE + 2, Object.assign({ T1942_BAIT: J([BAITS[0][1], BAITS[0][2]]) }, ON)), count('cnt-b2', BASE + 3, Object.assign({ T1942_BAIT: J([BAITS[1][1], BAITS[1][2]]) }, ON))]);
  const at = (c) => (c ? c.saves.filter((s) => s.atomic && !s.shut) : []), sh = (c) => (c ? c.saves.filter((s) => s.shut) : []);
  const sz = (c) => { const a = at(c); return a.length ? Math.round(a.reduce((x, s) => x + s.rt.len, 0) / a.length) : null; };
  const brief = (c) => c && { atomic: at(c).length, shut: sh(c).length, keysA: at(c)[0] && at(c)[0].rt && at(c)[0].rt.keys.filter((k) => KEYS.includes(k)), keysS: sh(c)[0] && sh(c)[0].rt && sh(c)[0].rt.keys.filter((k) => KEYS.includes(k)), memoA: at(c).map(memo), len: sz(c), rc: at(c).map((s) => s.rc), stat: c.stat, code: c.code, err: c.err };
  ok(!!c0 && at(c0).length >= 2 && at(c0).every(hasAll) && at(c0).some((s) => s.rc > 0), '[상황 · 자명 통과 금지] 끔 — 원자 저장이 날마다 있고 큰 캐시 셋을 싣는다 · 교역로 쌍이 있다', J(brief(c0)));
  ok(!!c1 && at(c1).length >= 2 && at(c1).every(hasNone) && at(c1).every(memo), '★★켬 — 돌고 있는 원자 저장은 셋이 없고 · 길 메모 · 거리 행렬 · 교역 기록은 있다', J(brief(c1)));
  ok(!!c1 && sh(c1).length >= 1 && sh(c1).every(hasAll) && sh(c1).every(memo), '★★켬 — 종료 저장은 셋이 다 있다(종전 그대로)', J(brief(c1)));
  ok(!!c1 && at(c1).length >= 2 && at(c1).every((s) => s.rt && Array.isArray(s.rt.st) && !s.rt.st.includes('walkCache')) && sh(c1).length >= 1 && sh(c1).every((s) => s.rt && Array.isArray(s.rt.st) && s.rt.st.includes('walkCache')), '★켬 — 걸음 캐시 둘째 사본(`t1340.st.walkCache`)도 돌고 있는 원자 저장엔 없고 · 종료 저장엔 있다(T1961 덧)', J(c1 && { a: at(c1).map((s) => s.rt && s.rt.st), s: sh(c1).map((s) => s.rt && s.rt.st) }));
  ok(!!(c0 && c1 && c1.stat) && c1.stat.on && c1.stat.lean === at(c1).length && sz(c1) < sz(c0), '★켬 — 뺀 셈 = 원자 저장 수 · 원자 메타가 끔보다 작다', J({ off: sz(c0), on: sz(c1), lean: c1 && c1.stat && c1.stat.lean, atomic: at(c1).length }));
  ok(!(cb1 && sh(cb1).length >= 1 && sh(cb1).every(hasAll)), `미끼 B1 ${BAITS[0][0]} ⇒ ② 종료 줄 빨강(바꾼 자리 villages.js \`_t1382RtTake\` 한 곳)`, J(brief(cb1)));
  ok(!(cb2 && at(cb2).length && at(cb2).every(memo)), `미끼 B2 ${BAITS[1][0]} ⇒ ② 원자 줄 빨강(바꾼 자리 villages.js \`_t1382RtTake\` 길 메모 한 곳)`, J(brief(cb2)));

  console.log('\n③ 켬 · 하루 한가운데 SIGKILL → 켬으로 다시 뜸');
  const db = path.join(TMP, 'mid.db'), out = path.join(TMP, 'mid.act.json'), out2 = path.join(TMP, 'mid.read.json');
  let z = await up(db, BASE + 4, Object.assign({ T1942_OUT: out, T1942_SCN: 'mid' }, ON), 900000); await until(async () => (readJ(out) ? 1 : null), 880000, 250); try { z.c.kill('SIGKILL'); } catch (e) {} await z.x;
  const A = readJ(out), Sv = readL(out + '.saves').filter((s) => s.atomic);
  const t0 = Date.now(); z = await up(db, BASE + 5, Object.assign({ T1942_OUT: out2, T1942_SCN: 'read' }, ON), 400000); await until(async () => (readJ(out2) ? 1 : null), 380000, 250); const bootS = (Date.now() - t0) / 1000; try { z.c.kill('SIGKILL'); } catch (e) {} await z.x;
  const R = readJ(out2), lg = fs.readFileSync(z.log, 'utf8'), m = lg.match(/WAR_SNAP: [^\n]*/);
  ok(!!(A && A.want) && A.want.atomic && Sv.length > 0 && Sv.every(hasNone), '[상황] 켬 · 셋을 뺀 원자 저장이 있었고 날 머리 40 ~ 70 % 에서 끊음', J(A && { day: A.dayNow, into: A.into, atomic: Sv.length, stat: A.stat }));
  ok(!!(A && A.want && R) && !m && R.meta === true && sameV(A.want.v, R.v) && sameC(A.want.c, R.c) && J(A.want.b) === J(R.b) && R.rc === A.want.rc,
    '★★켬 — 거절 0 · 곳간 합 · 금고 · 명부 · 캐러밴 · 도적 칸 = 마지막 원자 저장 순간 · 교역로 쌍 수 = 끊기 전', J({ want: A && A.want && A.want.day, rday: R && R.day, rc: [A && A.want && A.want.rc, R && R.rc], bootS, snapErr: m && m[0], vOk: !!(A && R) && sameV(A.want.v, R.v), cOk: !!(A && R) && sameC(A.want.c, R.c) }));

  console.log(`\n=== T1942: 통과 ${pass} · 실패 ${fail} ===`);
  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) {}
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
// [T2266 탐침] 긴 판 전부 만짐 — 조각 분 재기(되돌림)
