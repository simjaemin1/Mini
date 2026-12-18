#!/usr/bin/env node
// @regress
// @bait 1
'use strict';
// === scripts/test-t2237-save-text.js — T2237 원자 저장이 안 바뀐 글자를 다시 만들지 않아도 저장 행 · 메타 글자가 종전과 바이트 같다 ===
//   ① 다 넓힌 닿음 집합(`_t427R` · `_t719N` 넓히기 상태)의 `seen` 글자는 지난 저장 때 만든 글자를 이어 붙인다(server/villages.js `_t2237Seen`).
//   ② 전쟁 스냅 그래프 글자는 digest 때 만든 글자를 메타에 그대로 끼운다(server/war-snapshot.js `graphText` · villages.js `_t2237MetaFill`).
//   존 하나(마을 6 · 몸 상한 1 · 훅이 도적 점검 문을 참으로 세워 원자 모드 = 전쟁 스냅이 실림) · 집합이 서기를 기다려 같은 순간(Date.now 못 박음)에
//   온 세계 원자 저장을 여러 번 부르고 DB 로 가는 행 · 메타 글자의 sha256 을 견준다(DB 쓰기는 가로채 안 씀).
//   ㉠ 안 바뀐 날: 끔(`__t2237.off(true)` = 종전 길) ↔ 켬 첫 저장(글자 만듦) ↔ 켬 둘째(쥔 글자 씀 · hit ≥ 3) ↔ 다시 끔 — 행 · 메타 sha 넷 다 같음
//   ㉡ 바뀐 상태가 섞인 날: 덜 넓힌 상태 하나를 끝까지 넓히고 · 다 넓힌 상태 하나를 새로 넓힌 것으로 갈아 끼운 뒤 켬 ↔ 끔 같음(miss ≥ 2)
//   ㉢ 스냅 글자 한 번: 켬 저장마다 스냅 자리 끼움 셈이 오름 · 메타 글자 길이가 스냅 글자보다 큼
//   미끼 하나(제품 한 곳 · 바꾼 자리 villages.js `_t2237IsReach` 한 줄):
//     nodone  `done` 을 안 보고 덜 넓힌 상태의 글자도 쥠(바뀐 상태인데 옛 글자를 씀) → ㉡ 빨강
// 실행: node scripts/test-t2237-save-text.js   (존 둘 · 약 1 ~ 2분)
const path = require('path'), fs = require('fs');
const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) pass++; else fail++; console.log(`  ${c ? '✓' : '✗'} ${m}${d !== undefined ? '  ' + d : ''}`); };
const J = (o) => JSON.stringify(o);
const GATE = 'function _t2237IsReach(x) { return x.done === true && ';
const BAITS = { nodone: ['villages', GATE, 'function _t2237IsReach(x) { return '] };
const V = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8');

console.log('\n=== T2237 원자 저장 — 안 바뀐 글자 다시 쓰기 · 스냅 글자 한 번 (저장 글자 바이트 같음) ===');
const TMP = require('./lib-tmp').dir('t2237');
const HOOK = path.join(TMP, 'hook.js');
fs.writeFileSync(HOOK, `'use strict';
const fs = require('fs'), Module = require('module'), crypto = require('crypto');
const OUT = process.env.T2237_OUT, BAIT = process.env.T2237_BAIT || '';
if (!OUT || !/zone\\.js$/.test(String(process.argv[1] || ''))) return;
const w = (o) => fs.writeFileSync(OUT, JSON.stringify(o));
if (BAIT) { const B = JSON.parse(BAIT); const prev = Module._extensions['.js']; Module._extensions['.js'] = function (m, f) {
  if (!new RegExp('[\\\\\\\\/]server[\\\\\\\\/]' + B[0] + '\\\\.js$').test(f)) return prev(m, f);
  let s = fs.readFileSync(f, 'utf8'); const n = s.split(B[1]).length - 1; if (n !== 1) { w({ err: 'bait n=' + n }); process.exit(3); } s = s.replace(B[1], B[2]); return m._compile(s, f); }; }
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
let Vv = null, Bd = null, forced = false, done = false, waited = 0;
const t = setInterval(() => {
  if (done) return;
  if (!Vv) Vv = find(/[\\\\/]server[\\\\/]villages\\.js$/); if (!Bd) Bd = find(/[\\\\/]server[\\\\/]bandits\\.js$/);
  if (Bd && !forced) { Bd.t1544NeedsCheckpoint = () => true; forced = true; }
  if (!Vv || !Vv.__t1551 || !Vv.__t2237) return; const st = Vv.__t1551.st();
  if (!st.ready || !st.world || !st.db || st.tickJobs || st._t731 || st._t1340Restamp || !st.deps || !st.deps.npcReachBegin) return;
  let nDone = 0; for (const v of st.villages) for (const k of ['_t427R', '_t719N']) if (v[k] instanceof Map) for (const e of v[k].values()) if (e && e.S && e.S.done) nDone++;
  if (nDone < 3 && ++waited < 2400) return;
  done = true; clearInterval(t);
  const R = { nDone };
  try {
    const dp = st.deps, vil = st.villages.find((v) => v.econ && Number.isFinite(v.dbId) && v._t719N instanceof Map) || st.villages.find((v) => v.econ && Number.isFinite(v.dbId));
    if (!(vil._t719N instanceof Map)) vil._t719N = new Map();
    //   덜 넓힌 상태 하나(첫 64 칸 뒤 멈춤) — 저장 사이에 끝까지 넓힌다
    let k = 0;
    const any = [...st.villages].flatMap((v) => ['_t427R', '_t719N'].flatMap((kk) => v[kk] instanceof Map ? [...v[kk].values()] : [])).find((e) => e && e.S && e.S.done);
    const N0 = { stamp: any.stamp, S: dp.npcReachBegin(any.S.ax + 32, any.S.ay) };
    dp.npcReachStep(N0.S, () => (++k > 1)); R.n0done = !!N0.S.done; vil._t719N.set('T2237,0', N0);
    const cap = []; const db = st.db, orig = db.saveVillagesAndMeta;
    db.saveVillagesAndMeta = function (rows, zone, meta, day) { cap.push({ rows: rows.map((r) => [r.id, sha(r.econ), r.econ.length]), meta: meta == null ? null : sha(meta), metaLen: meta == null ? 0 : meta.length }); };
    const now0 = Date.now(), dn = Date.now; Date.now = () => now0;
    const save = (off) => { Vv.__t2237.off(off); const a = Vv.__t2200.stat().snaps; const s0 = Vv.__t2237.stat(); const n0 = cap.length; Vv.t983Save(vil); Vv.__t2237.off(false); const s1 = Vv.__t2237.stat();
      const c = cap[n0] || null; return c && { rows: c.rows, meta: c.meta, metaLen: c.metaLen, hit: s1.hit - s0.hit, miss: s1.miss - s0.miss, snapN: s1.snap.n - s0.snap.n, snapB: s1.snap.bytes }; };
    try {
      R.A = save(true); R.B = save(false); R.B2 = save(false); R.A2 = save(true);
      //   바뀐 상태: N0 끝까지 · 다 넓힌 상태 하나를 새로 넓힌 것으로 갈아 끼움(새 배열)
      dp.npcReachStep(N0.S, null); if (N0.S.q) N0.S.q = null; R.n0done2 = !!N0.S.done;
      const e1 = [...st.villages].flatMap((v) => ['_t427R', '_t719N'].flatMap((kk) => v[kk] instanceof Map ? [...v[kk].entries()].filter(([key]) => key !== 'T2237,0').map(([, e]) => e) : [])).find((e) => e && e.S && e.S.done);
      if (e1) { const S = dp.npcReachBegin(e1.S.ax, e1.S.ay); dp.npcReachStep(S, null); if (S.q) S.q = null; const memo = e1.S.memo; e1.S = S; if (memo) S.memo = memo; R.swapped = 1; }
      R.C = save(false); R.D = save(true);
    } finally { Date.now = dn; db.saveVillagesAndMeta = orig; }
  } catch (e) { R.err = String(e && e.stack || e).slice(0, 800); }
  w(R); setTimeout(() => process.kill(process.pid, 'SIGKILL'), 50);
}, 50);
`);
//   ★[T2291] 옛 자는 6 · 5 · 7 … 16시간 하루 가운데 지금이 하루 5 ~ 35 % 자리인 것을 골랐고 못 찾으면(판의 1.4 %) 6시간으로 떨어져 창 띠에 설 수 있었다.
//     ⇒ `lib-day-phase` — 지금이 늘 세계 하루 0.20 자리(옛 창의 가운데 · env `T2237_PHASE`).
const DAY = require('./lib-day-phase').dayAt('T2237', 0.20);
const zoneEnv = (db, port, extra) => Object.assign({}, process.env, { ZONE_ID: 'hanbando', PORT: String(port), DB_PATH: db, ENABLE_VILLAGES: '1', VILLAGE_MAX: '6',
  CENTRAL_URL: 'http://localhost:1', CENTRAL_SECRET: 't2237', T315_MAPBEDS: '0', VILLAGE_NPC_CAP: '1', T640_BOOT_SLICE: '0', ENABLE_WILDLIFE: '0', VILLAGE_DAY_MS: String(DAY) }, extra || {});
const exitOf = (c, ms) => new Promise((res) => { const k = setTimeout(() => { try { c.kill('SIGKILL'); } catch (e) {} }, ms); c.on('exit', (code, sig) => { clearTimeout(k); res(code == null ? sig : code); }); });
const readJ = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const PORT = require('./lib-port').ports(4, 40760); let nRun = 0;
const run = async (tag, extra) => {
  const out = path.join(TMP, tag + '.json'), port = PORT + (nRun++), db = path.join(TMP, tag + '.db');
  const env = zoneEnv(db, port, Object.assign({ T2237_OUT: out }, extra)); env.NODE_OPTIONS = ((env.NODE_OPTIONS || '') + ' --require ' + HOOK).trim();
  const log = path.join(TMP, tag + '.log'), lf = fs.openSync(log, 'a');
  const c = spawn(process.execPath, [path.join(ROOT, 'server', 'zone.js')], { cwd: ROOT, env, stdio: ['ignore', lf, lf] }); fs.closeSync(lf);
  //   ★[하네스 린트 ⑬a] 준비 증인 = 훅이 쓴 결과 파일 · 또는 존 종료 코드 · 상한 600초
  const code = await exitOf(c, 600000); const r = readJ(out) || { err: 'no out · ' + code + ' · ' + (fs.existsSync(log) ? fs.readFileSync(log, 'utf8').slice(-500) : '') }; r.code = code; return r;
};
const same = (a, b) => !!(a && b) && a.meta === b.meta && J(a.rows.map((r) => r.slice(0, 2))) === J(b.rows.map((r) => r.slice(0, 2)));
const brief = (x) => x && { meta: x.meta, rows: x.rows.length, hit: x.hit, miss: x.miss, snapN: x.snapN };
(async () => {
  console.log('\n① 글자');
  ok(V.split(GATE).length === 2 && /const rs = _t2237Tok && _t2237IsReach\(x\);/.test(V) && /t1517WarSnap: _t2237SnapTok\(P\)/.test(V) && /return _t2237MetaFill\(_mj\);/.test(V), '문 한 자리(미끼 자리) · 행 끼움은 serializeEcon 안 · 스냅 자리 끼움');
  const [M, B] = await Promise.all([run('m', {}), run('bait', { T2237_BAIT: J(BAITS.nodone) })]);
  console.log('\n② 같은 순간 저장 글자');
  if (M.err || !M.A) { ok(false, '일꾼', J({ err: M.err, code: M.code })); }
  else {
    ok(M.nDone >= 3 && M.n0done === false && M.n0done2 === true && M.swapped === 1 && M.A.rows.length >= 3 && M.A.meta, '[상황 · 자명 통과 금지] 다 넓힌 집합 3 넘음 · 덜 넓힌 상태 하나 → 끝까지 · 다 넓힌 하나 갈아 끼움 · 행 · 메타가 실림', J({ nDone: M.nDone, n0: [M.n0done, M.n0done2], swapped: M.swapped, rows: M.A.rows.length }));
    ok(same(M.A, M.B) && same(M.A, M.B2) && same(M.A, M.A2) && M.B.miss >= 3 && M.B2.hit >= 3 && M.B2.miss === 0 && M.A.hit === 0 && M.A.miss === 0, '㉠ 안 바뀐 날 — 끔 ↔ 켬(글자 만듦) ↔ 켬(쥔 글자) ↔ 끔 행 · 메타 sha 같음', J({ A: brief(M.A), B: brief(M.B), B2: brief(M.B2), A2: brief(M.A2) }));
    ok(same(M.C, M.D) && M.C.miss >= 2 && M.C.hit >= 1, '㉡ 바뀐 상태가 섞인 날 — 켬 ↔ 끔 같음 · 바뀐 둘은 다시 만듦(miss ≥ 2)', J({ C: brief(M.C), D: brief(M.D) }));
    ok(M.B.snapN >= 1 && M.B2.snapN >= 1 && M.A.snapN === 0 && M.B.snapB > 0 && M.B.metaLen > M.B.snapB, '㉢ 스냅 글자 한 번 — 켬 저장마다 끼움 · 메타 > 스냅 글자', J({ snapN: [M.A.snapN, M.B.snapN, M.B2.snapN], snapB: M.B.snapB, metaLen: M.B.metaLen }));
  }
  console.log('\n미끼');
  { let red = false, why = '';
    if (B.err || !B.C) why = '일꾼 ' + (B.err || '').slice(0, 120); else { red = !same(B.C, B.D); why = J({ C: brief(B.C), D: brief(B.D) }); }
    ok(red, `미끼 nodone(덜 넓힌 상태 글자도 쥠 · 바꾼 자리 villages.js _t2237IsReach 한 곳) ⇒ ㉡ 빨강 — ${why}`); }
  console.log(`\n=== T2237: 통과 ${pass} · 실패 ${fail} ===`);
  process.exit(fail ? 1 : 0);
})();
