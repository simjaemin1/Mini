#!/usr/bin/env node
// @regress
// @bait 2
// === T2156 — 껐다 켜 날이 뛴 뒤 머물던 캐러밴 몸이 "밀린 걸음"을 지고 장을 못 떠나던 것(T2148 §5 · t1827 ⑧ k1 · k5 빨강의 뿌리) ===
//   까닭(관찰기 T2156 §1): 몸의 걸음 시계 원점(`body._t1182At` · econ 날 시계)이 뜀 앞 날에 남아, 뛴 날 수만큼의 알갱이(1/30초)를 진다.
//   머문 몸은 그 빚을 한 틱 상한(15 알갱이)씩 갚는 동안 머묾 끝(`lingerUntil`)에 못 닿는다(t1827 세계 40날 뜀 = 실제 164초 ≈ 2.7날).
//   고침(손잡이 없음): ⓐ 날 뜀(`_t1827JumpNow` · 부팅 · 미룬 뜀 · 얼었다 깸)에 이미 선 몸 원점을 뛴 만큼 옮김 · 부팅 뜀 뒤 되살린 몸(`_t1372CarRestore`)도 같게
//                     ⓑ 되살린 몸의 밀림은 하루를 못 넘는다 — T2156 앞 저장이 남긴 큰 빚은 하루로 자름.
// 판: ① 글자 · ② 작은 세계(마을 6 · 하루 60초 · 실제 시계)를 몸 하나가 남의 마을에 머무는 순간 정상 종료 →
//     ㉮ 벽시계 +40날로 다시 띄움: 머물던 몸의 첫 틱 빚 < 하루 1/4 · 하루 안에 귀로 · 2.5날 안에 집 ·
//     ㉯ 같은 저장의 몸 칸에 옛 빚(알갱이 −200만)을 심고 날 안 뛰게 띄움: 빚이 하루(+ 첫 틱까지 흐른 몫 · 1.1 배 안)로 잘리고 하루 안에 귀로.
//     ③ 미끼 둘(훅이 villages.js 한 자리만 바꿔 싣는다): 부팅 뜀 원점 옮김 줄 지움 → ㉮ 빨강 · 하루 자름 줄 지움 → ㉯ 빨강.
// 실행: node scripts/test-t2156-jump-walk.js   (존 다섯 번 · 약 10 ~ 14분)
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const J = (o) => JSON.stringify(o);
const ok = (c, m, d) => { if (c) pass++; else fail++; console.log(`  ${c ? '✓' : '✗'} ${m}${d !== undefined ? '  ' + (typeof d === 'string' ? d : J(d)) : ''}`); };
const DAY = 60000, JUMP = 40;
const SHIFT_LINE = 'if (T1253_CLOCK_FIX && body._t1182 && body._t1182At != null && state.dayMs && !_t1827Jump && _t728Stat.restored && _t728Stat.restored.jump > 0) {';
const CLAMP_LINE = 'if (k > kMax) { body._t1182At += (k - kMax) * 1000 / hz; _t2156Stat.clamp++; }';
const JUMP_LINE = 'if ((R.jump | 0) > 0 && T1253_CLOCK_FIX && state.caravanBodies && state.dayMs) for (const b of state.caravanBodies.values())';

console.log('\n=== T2156 날 뜀 뒤 캐러밴 몸 걸음 시계 — 뛴 날을 걷지 않는다 ===');
console.log('\n① 글자');
const V = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8');
ok(V.split(SHIFT_LINE).length === 2 && V.split(CLAMP_LINE).length === 2 && V.split(JUMP_LINE).length === 2, '고침 세 줄(부팅 뜀 뒤 되살림 원점 · 하루 자름 · `_t1827JumpNow` 선 몸 원점)이 한 번씩 · 손잡이 없음');
ok(/function _t1827JumpNow\(W, nd, R\) \{\n(?:  _t2132Jumped \+= [^\n]*\n)?  W\.day = nd;\n/.test(V), '`_t1827JumpNow` 머리 그대로(T1827 ① 글자 · T2132 뛴 날 세는 한 줄은 있어도 됨)');

const BASE = require('./lib-port').ports(12, 39860);
const TMP = require('./lib-tmp').dir('t2156');
const HOOK = path.join(TMP, 'hook.js');
fs.writeFileSync(HOOK, `'use strict';
const fs = require('fs'), Module = require('module');
const OUT = process.env.T2156_OUT, SCN = process.env.T2156_SCN || '', BAIT = process.env.T2156_BAIT || '';
if (!OUT || !/zone\\.js$/.test(String(process.argv[1] || ''))) return;
const w = (o) => fs.writeFileSync(OUT, JSON.stringify(o));
if (BAIT) { const B = JSON.parse(BAIT); const prev = Module._extensions['.js']; Module._extensions['.js'] = function (m, f) {
  if (!/[\\\\/]server[\\\\/]villages\\.js$/.test(f)) return prev(m, f);
  let s = fs.readFileSync(f, 'utf8'); const n = s.split(B[0]).length - 1; if (n !== 1) { w({ err: 'bait n=' + n }); process.exit(3); } return m._compile(s.replace(B[0], B[1]), f); }; }
let V = null, done = false, t0 = 0; const L = new Map();
const find = () => { for (const k of Object.keys(require.cache)) if (/[\\\\/]server[\\\\/]villages\\.js$/.test(k)) return require.cache[k].exports; return null; };
const iv = setInterval(() => {
  if (done) return; if (!V) V = find(); if (!V || !V.__t1551) return; const st = V.__t1551.st(); if (!st.ready || !st.world || !st.caravanBodies) return;
  if (SCN === 'mk') { if ((st.world.day | 0) < 2) return; for (const b of st.caravanBodies.values()) if (b.phase === 'linger') { done = true; w({ phase: 'mk', day: st.world.day | 0, id: b.c && b.c.id }); process.kill(process.pid, 'SIGTERM'); return; } return; }
  if (!t0) { t0 = Date.now(); for (const [id, b] of st.caravanBodies) if (b.phase === 'linger') L.set(id, { owe: V.__t2156 ? V.__t2156.owe(b) : null, ret: null, gone: null }); }
  const now = Date.now() - t0;
  for (const [id, r] of L) { const b = st.caravanBodies.get(id); if (!b) { if (r.gone == null) r.gone = now; } else if (b.phase !== 'linger' && r.ret == null) r.ret = now; }
  const all = [...L.values()].every((r) => r.gone != null);
  if (all || now > 200000) { done = true; clearInterval(iv); const R = (V.t728Stat && V.t728Stat().restored) || {};
    w({ phase: 'watch', day: st.world.day | 0, jump: R.jump | 0, stat: V.__t2156 ? V.__t2156.stat() : null, L: [...L].map(([id, r]) => Object.assign({ id }, r)) }); setTimeout(() => process.kill(process.pid, 'SIGKILL'), 50); }
}, 20);
`);
const zoneEnv = (db, port, extra) => Object.assign({}, process.env, { ZONE_ID: 'hanbando', PORT: String(port), DB_PATH: db, ENABLE_VILLAGES: '1', VILLAGE_MAX: '6',
  CENTRAL_URL: 'http://localhost:1', CENTRAL_SECRET: 't2156', T315_MAPBEDS: '0', VILLAGE_NPC_CAP: '1', T640_BOOT_SLICE: '0', ENABLE_WILDLIFE: '0', VILLAGE_DAY_MS: String(DAY), T2097_RESUME_AT_STOP: '0' }, extra || {});   // ★[T2199] 날 뜀 몸 걸음 판 — 켬 기본 뒤엔 끔('0')을 줌(켬은 날 뜀이 없다)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms, every) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await fn(); if (v) return v; await sleep(every || 1000); } return null; };
const health = (port) => new Promise((res) => { const q = http.get({ host: '127.0.0.1', port, path: '/health', timeout: 5000 }, (r) => { r.resume(); res(r.statusCode === 200); }); q.on('error', () => res(false)); q.on('timeout', () => { q.destroy(); res(false); }); });
const readJ = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const PIN = path.join(TMP, 'pin.js');
fs.writeFileSync(PIN, "'use strict'; const K = +process.env.T2156_SHIFT_MS || 0; if (K) { const n0 = Date.now; Date.now = () => n0() + K; }\n");
//   ★[T899 · 하네스 린트 ⑬a] 띄운 뒤 첫 기다림 = 준비 증인(`/health`) — 부팅 길이를 가정하지 않는다(상한 300초) · 그 뒤는 관찰 파일
const run = async (db, port, extra, ms) => {
  const env = zoneEnv(db, port, extra); env.NODE_OPTIONS = ((env.NODE_OPTIONS || '') + ' --require ' + PIN + ' --require ' + HOOK).trim();
  const log = path.join(TMP, 'z' + port + '.log'), lf = fs.openSync(log, 'a');
  const c = spawn(process.execPath, [path.join(ROOT, 'server', 'zone.js')], { cwd: ROOT, env, stdio: ['ignore', lf, lf] }); fs.closeSync(lf);
  const x = new Promise((r) => c.on('exit', r)); const k = setTimeout(() => { try { c.kill('SIGKILL'); } catch (e) {} }, ms);
  await Promise.race([until(() => health(port), 300000, 500), x]);
  await x; clearTimeout(k); return { R: readJ(env.T2156_OUT), log }; };
const copy = (tag, src) => { const db = path.join(TMP, tag + '.db'); for (const s of ['', '-wal', '-shm']) { try { fs.copyFileSync(src + s, db + s); } catch (e) {} } return db; };
const tamper = (db) => { const D = require(path.join(ROOT, 'node_modules', 'better-sqlite3')); const h = new D(db); let n = 0;
  const row = h.prepare("select data from world_meta where zone='hanbando'").get(); const M = JSON.parse(row.data); const X = M.t1034 && M.t1034.x;
  for (const id of Object.keys((X && X.cars) || {})) { const b = X.cars[id].b; if (b && b.phase === 'linger' && typeof b._t1253N === 'number') { b._t1253N -= 2000000; n++; } }
  h.prepare("update world_meta set data=? where zone='hanbando'").run(JSON.stringify(M)); h.close(); return n; };

(async () => {
  console.log('\n② 작은 세계 — 몸 하나가 남의 마을에 머무는 순간 정상 종료');
  const S = path.join(TMP, 'save.db');
  const mk = await run(S, BASE, { T2156_OUT: path.join(TMP, 'mk.json'), T2156_SCN: 'mk' }, 600000);
  ok(!!(mk.R && mk.R.phase === 'mk'), '[상황] 날 2 넘어 머무는 몸이 선 순간 정상 종료(종료 저장 = 몸 객체 전부)', mk.R);
  const watch = async (tag, i, extra) => { const db = copy(tag, S); const n = tag.startsWith('b') ? tamper(db) : null;
    const r = await run(db, BASE + 2 + 2 * i, Object.assign({ T2156_OUT: path.join(TMP, tag + '.json'), T2156_SCN: 'watch' }, extra), 400000); return Object.assign({ n }, r.R || {}); };
  const judge = (R, maxOwe) => !!R && Array.isArray(R.L) && R.L.length > 0 && R.L.every((r) => r.owe != null && r.owe < maxOwe && r.ret != null && r.ret <= DAY && r.gone != null && r.gone <= 2.5 * DAY);
  const JS = { T2156_SHIFT_MS: String(JUMP * DAY) };
  const [a, b, ab, bb] = await Promise.all([
    watch('a-jump', 0, JS), watch('b-debt', 1, {}),
    watch('a-bait', 2, Object.assign({ T2156_BAIT: J([SHIFT_LINE, SHIFT_LINE.replace('if (', 'if (false && ')]) }, JS)),
    watch('b-bait', 3, { T2156_BAIT: J([CLAMP_LINE, 'if (false) {}']) })]);
  for (const [t, r] of [['a-jump', a], ['b-debt', b], ['a-bait', ab], ['b-bait', bb]]) console.log('    ' + t + ' ' + J(r));
  ok(!!a && a.jump >= JUMP - 1 && judge(a, DAY * 30 / 1000 / 4), `★★㉮ 벽시계 +${JUMP}날로 다시 뜸 — 머물던 몸 첫 틱 빚 < 하루 1/4(${DAY * 30 / 4000} 알갱이) · 하루 안에 귀로 · 2.5날 안에 집`, a && { jump: a.jump, L: a.L });
  ok(!!b && b.n > 0 && b.jump === 0 && judge(b, DAY * 30 / 1000 * 1.1) && b.stat && b.stat.clamp >= b.n, '★★㉯ 옛 빚(알갱이 −200만)을 심은 저장 · 날 안 뜀 — 빚이 하루(+ 첫 틱까지 흐른 몫 · 1.1 배 안)로 잘리고 하루 안에 귀로 · 2.5날 안에 집', b && { n: b.n, stat: b.stat, L: b.L });
  console.log('\n③ 미끼');
  ok(!judge(ab, DAY * 30 / 1000 / 4), '미끼 ⓐ 부팅 뜀 뒤 되살린 몸 원점 옮김 줄을 끔 ⇒ ㉮ 빨강(빚이 하루 자름에 걸려 하루치 · 바꾼 자리 villages.js `_t1372CarRestore`)', ab && ab.L);
  ok(!judge(bb, DAY * 30 / 1000 * 1.1), '미끼 ⓑ 하루 자름 줄을 끔 ⇒ ㉯ 빨강(옛 빚을 갚느라 장을 못 떠남 · 바꾼 자리 villages.js `_t1372CarRestore`)', bb && bb.L);
  console.log(`\n=== T2156: 통과 ${pass} · 실패 ${fail} ===`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
