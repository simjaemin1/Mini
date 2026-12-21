#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 1
// === scripts/test-t2200-snap-no-reach.js — 돌고 있는 원자 저장에서 닿음 집합 둘 · 광맥 칸을 시작 점만(T2200 · 끔 기본 `T2200_SNAP_NO_REACH` · 2026-12-13) ======
//
// ★왜: 날 마감 원자 저장의 마을 행 직렬화 약 0.7초 가운데 0.5초가 다시 셀 수 있는 칸 셋(`_t427R` · `_t719N` · `_oreCells` — 약 29 MB)이었다(T2186 덧).
//   켬 = 다 넓힌 · 도장이 지금인 집합은 시작 점 · 도장만 싣고, 다시 뜰 때 첫 틱 앞에 같은 술어로 동기로 끝까지 넓힌다(예산 나눔이면 첫 물음이 null → 갈림).
// 지키는 것(존 하나 · 마을 6 · 몸 상한 1 · 훅이 도적 점검 문을 참으로 세워 원자 모드 · 집합이 서기를 기다려 원자 저장 한 번 → SIGKILL → 다시 뜸):
//   ① 글자 — 켬 갈래가 체크포인트에만 · 끔 기본(`=== '1'`) · 읽기는 손잡이와 상관없이 · 다시 넓힘이 동기(`npcReachStep(S, null)`) · 첫 틱 머리(도장 다시 찍기 앞)
//   ② 켬 저장 행: `t2200` 칸이 있고 `$all` 에 세 칸이 없음 · 행 바이트가 끔보다 작음 · 끔 행 = `t2200` 없음 · `$all` 에 `_t427R`(종전 꼴)
//   ③ ★★켬 → 죽임 → 켬으로 다시 뜸: 첫 틱 뒤 집합(저장 때 있던 열쇠 전부)이 저장 때와 같음(다 넓힘 · 칸 수 n · seen 바이트 해시) · 표본 끝 칸 닿나 답 같음 · 광맥 칸 바이트 같음
//   ④ 옛 행 읽기: 끔 → 죽임 → 켬으로 다시 뜸 = 같음(실린 집합) · 켬 → 죽임 → 끔으로 다시 뜸 = 같음(시작 점에서 넓힘)
//   ⑤ 미끼: M1 다시 넓힘을 예산 나눔으로(첫 걸음에 멈춤) ⇒ ③ 빨강
// 실행: node scripts/test-t2200-snap-no-reach.js   (존 여덟 · 사슬 넷 나란히 · 약 2 ~ 3분)
'use strict';
const path = require('path'), fs = require('fs');
const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) pass++; else fail++; console.log(`  ${c ? '✓' : '✗'} ${m}${d !== undefined ? '  ' + d : ''}`); };
const J = (o) => JSON.stringify(o);
const STEP_LINE = '          const S = dp.npcReachBegin(h.S.ax, h.S.ay); dp.npcReachStep(S, null); if (S.q) S.q = null;';
const BAITS = { m1: ['M1 다시 넓힘을 예산 나눔으로', 'villages', STEP_LINE, '          const S = dp.npcReachBegin(h.S.ax, h.S.ay); dp.npcReachStep(S, () => true);'] };

console.log('\n=== T2200 원자 저장 닿음 집합 뺌(`T2200_SNAP_NO_REACH`) ===');
console.log('\n① 글자');
const V = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8');
{
  ok(/const T2200_SNAP_NO_REACH = process\.env\.T2200_SNAP_NO_REACH === '1';/.test(V) || /const T2200_SNAP_NO_REACH = process\.env\.T2200_SNAP_NO_REACH !== '0';/.test(V), '손잡이 읽는 자리 하나');
  ok(/\(T2200_SNAP_NO_REACH && checkpoint\) \? _T2200_VKEYS : _T1340_VKEYS/.test(V) && /if \(T2200_SNAP_NO_REACH && checkpoint\) o\.t2200 = _t2200Pack\(vil, C\)/.test(V), '켬 갈래 = 체크포인트만(종료 저장은 종전)');
  ok(/if \(T1340_EXACT && S\.t2200 && S\.\$all\) _t2200Load\(/.test(V), '읽기 = 손잡이와 상관없이 실린 꼴대로');
  const og = V.slice(V.indexOf('function onGameTick(now)'), V.indexOf('function onGameTick(now)') + 600);
  ok(og.indexOf('_t2200Rebuild()') > 0 && og.indexOf('_t2200Rebuild()') < og.indexOf('_t1340RestampNow()') && V.split(STEP_LINE).length === 2, '다시 넓힘 = 첫 틱 머리 · 도장 다시 찍기 앞 · 동기(미끼 자리 한 곳)');
}
const TMP = require('./lib-tmp').dir('t2200');
const HOOK = path.join(TMP, 'hook.js');
fs.writeFileSync(HOOK, `'use strict';
const fs = require('fs'), Module = require('module'), crypto = require('crypto');
const OUT = process.env.T2200_OUT, BAIT = process.env.T2200_BAIT || '', MODE = process.env.T2200_MODE || '';
if (!OUT || !/zone\\.js$/.test(String(process.argv[1] || ''))) return;
const w = (o) => fs.writeFileSync(OUT, JSON.stringify(o));
if (BAIT) { const B = JSON.parse(BAIT); const prev = Module._extensions['.js']; Module._extensions['.js'] = function (m, f) {
  if (!new RegExp('[\\\\\\\\/]server[\\\\\\\\/]' + B[0] + '\\\\.js$').test(f)) return prev(m, f);
  let s = fs.readFileSync(f, 'utf8'); const n = s.split(B[1]).length - 1; if (n !== 1) { w({ err: 'bait n=' + n }); process.exit(3); } s = s.replace(B[1], B[2]); return m._compile(s, f); }; }
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
const h = (u8) => u8 ? crypto.createHash('sha1').update(Buffer.from(u8.buffer, u8.byteOffset, u8.byteLength)).digest('hex').slice(0, 12) : null;
function dump(Vv, dp) {
  const st = Vv.__t1551.st(), out = {};
  for (const v of st.villages) { if (!Number.isFinite(v.dbId)) continue; const o = {};
    for (const k of ['_t427R', '_t719N']) { const M = v[k]; if (!(M instanceof Map)) continue; o[k] = {};
      for (const [key, e] of M) { const one = (x) => x && x.S ? { done: !!x.S.done, n: x.S.n, h: h(x.S.seen), lite: !!x.S.$t2200, ans: x.S.done && dp ? (() => { let a = ''; for (let i = 0; i < 24; i++) { const bx = x.S.ax + ((i * 37) % 13 - 6) * 32, by = x.S.ay + ((i * 53) % 11 - 5) * 32; a += dp.npcReachHas(x.S, bx, by) ? '1' : '0'; } return a; })() : null } : null;
        o[k][key] = { e: one(e), pre: e && e.pre ? one(e.pre) : undefined }; } }
    o.ore = v._oreCells ? crypto.createHash('sha1').update(JSON.stringify(v._oreCells)).digest('hex').slice(0, 12) : (v._oreCells === null ? 'null' : 'undef');
    out[v.dbId] = o; }
  return out;
}
let Vv = null, Bd = null, forced = false, done = false, waited = 0, seeded = 0;
const t = setInterval(() => {
  if (done) return;
  if (!Vv) Vv = find(/[\\\\/]server[\\\\/]villages\\.js$/); if (!Bd) Bd = find(/[\\\\/]server[\\\\/]bandits\\.js$/);
  if (Bd && !forced) { Bd.t1544NeedsCheckpoint = () => true; forced = true; }
  if (!Vv || !Vv.__t1551 || !Vv.__t2200) return; const st = Vv.__t1551.st();
  if (!st.ready || !st.world || !st.db || st.tickJobs || st._t731 || st._t1340Restamp || !st.deps || !st.deps.npcReachBegin) return;   // 도장 다시 찍기(첫 틱) 뒤 — 앞이면 실린 도장이 다 지나 보여 통째로 간다
  const dp = st.deps;
  if (MODE === 'boot') { const S = Vv.__t2200.stat(); if (S.pend) return; if (++waited < 3) return;   // 첫 틱(다시 넓힘) 뒤
    //   ★[T2318] 하네스 스스로 시험 \`T2200_ADOPT=1\` — 첫 틱 뒤 몸이 처음 일터를 물어 미리 넓힌 집합(\`_t719N\`)이 집 표(\`_t427R\`)로 옮겨지는 꼴(\`_t427Set\` 의 같은 도장 · 같은 시작 점 받기)을 한 번 흉내 낸다
    let adopted = 0; if (process.env.T2200_ADOPT === '1') for (const v of st.villages) { const N = v._t719N; if (!(N instanceof Map) || adopted) continue;
      for (const [key, e] of N) if (e && e.S && e.S.done && !(v._t427R instanceof Map && v._t427R.has(key))) { (v._t427R instanceof Map ? v._t427R : (v._t427R = new Map())).set(key, { stamp: e.stamp, S: e.S }); N.delete(key); adopted++; break; } }
    done = true; clearInterval(t); w({ mode: MODE, stat: S, adopted, d: dump(Vv, dp) }); setTimeout(() => process.kill(process.pid, 'SIGKILL'), 20); return; }
  //   save: 집합이 넉넉히 서기를 기다림(다 넓힌 것 3 넘음 · 상한 = 존 벽시계 100초(T2246) — 몸 상한 1 이라 마을당 한둘)
  let nDone = 0; for (const v of st.villages) for (const k of ['_t427R', '_t719N']) if (v[k] instanceof Map) for (const e of v[k].values()) if (e && e.S && e.S.done) nDone++;
  //   ★[T2246 · 하네스만 · 단언 무변] 상한은 틱 셈(2400 × 50 ms)이 아니라 존 프로세스 벽시계(부팅 포함 \`process.uptime()\` 100초) — CI 부하에선
  //     존 틱이 길어 50 ms 셈 2400 번이 몇 분이 되어 서버 묶음 180초 시한에 잘렸다(land1157 · RC 124). 상한에 닿으면 못 기다린 것을 \`miss\` 에 적고 저장한다(단언은 그대로 빨강).
  const CAP_S = Number(process.env.T2200_WAIT_CAP_S) || 100, left = () => process.uptime() < CAP_S;
  if (nDone < 3 && left()) { waited++; return; }
  //   ★[T2228 덧 · 하네스만 · 단언 무변] 끔 팔 ② 는 행 \`$all\` 에 \`_t427R\` 가 있기를 본다 — 다 넓힌 셋이 다 \`_t719N\`(미리 넓힘)이고 아무 마을에도
  //     집 닿음 표(\`_t427R\` Map)가 아직 안 섰을 때 저장하면 칸이 없어 \`full427\` 0/6(CI · 판 둘에서 흔들림). 표가 한 마을에라도 서기를 함께 기다린다(같은 상한).
  if (process.env.T2200_DROP427 === '1' && !seeded) for (const v of st.villages) delete v._t427R;   // 하네스 스스로 시험(세우기 길을 지나게 — 표가 안 서는 판 흉내)
  const any427 = st.villages.some((v) => v._t427R instanceof Map && v._t427R.size > 0), anyOre = st.villages.some((v) => v._oreCells);
  //   ★[T2249 · 하네스만 · 단언 무변] 집 닿음 표는 몸이 일터를 물을 때만 선다 — 판 시각에 따라 100초 안에 한 번도 안 물어(T2249 srv 판 · 네 팔 다 miss _t427R) 빨강이었다.
  //     45초 넘게 안 서면 훅이 한 마을 회관 중심에서 제품 술어 그대로 하나를 세운다(\`_t427Set\` 꼴: 도장 \`collGenAround\` · \`npcReachBegin\` → \`npcReachStep(S, null)\` · 줄 버림). \`seeded\` 에 적는다.
  //   ★[T2318 · 하네스만 · 단언 무변] 다 넓힌 집합 3 도 같은 꼴로 — CI 짐에선 남는 시간(\`_t719NewHomes\`)이 모자라 100초에 1 만 서서(12-18 · miss nDone) 넷 팔이 다 빨강이었다.
  //     45초 넘게 표가 없거나 다 넓힌 것이 3 아래면 한 틱에 하나씩 회관 중심 집합을 세운다(이미 있는 열쇠는 건너뜀 · 마을 차례) · \`seeded\` = 세운 수.
  if ((!any427 || nDone < 3) && process.uptime() > (Number(process.env.T2200_SEED_S) || 45)) { const v = st.villages.find((x) => x.econ && Number.isFinite(x.dbId) && Number.isFinite(x.ccx) && !(x._t427R instanceof Map && x._t427R.has(x.ccx + ',' + x.ccy)));
    if (v) { const ox = v.ccx * 32 + 16, oy = v.ccy * 32 + 16, S = dp.npcReachBegin(ox, oy); dp.npcReachStep(S, null); if (S.q) S.q = null;
      (v._t427R instanceof Map ? v._t427R : (v._t427R = new Map())).set(Math.floor(ox / 32) + ',' + Math.floor(oy / 32), { stamp: dp.collGenAround(ox, oy), S }); seeded++; return; } }
  if (!any427 && left()) { waited++; return; }
  if (!anyOre && left()) { waited++; return; }
  //   ★[T2318] 옮김 흉내 앞 단 \`T2200_SEED719=1\` — 저장 앞에 회관 중심 미리 넓힌 집합 하나를 \`_t719N\` 에(\`_t719NewHomes\` 꼴 · 집 표에 없는 열쇠) — 판마다 미리 넓힌 것이 서지는 않아서
  if (process.env.T2200_SEED719 === '1') { const v = st.villages.find((x) => x.econ && Number.isFinite(x.dbId) && Number.isFinite(x.ccx) && !(x._t427R instanceof Map && x._t427R.has(x.ccx + ',' + x.ccy)) && !(x._t719N instanceof Map && x._t719N.has(x.ccx + ',' + x.ccy)));
    if (v) { const ox = v.ccx * 32 + 16, oy = v.ccy * 32 + 16, S = dp.npcReachBegin(ox, oy); dp.npcReachStep(S, null); if (S.q) S.q = null;
      (v._t719N instanceof Map ? v._t719N : (v._t719N = new Map())).set(v.ccx + ',' + v.ccy, { stamp: dp.collGenAround(ox, oy), S }); } }
  const miss = [nDone < 3 ? 'nDone' : '', any427 ? '' : '_t427R', anyOre ? '' : '_oreCells'].filter(Boolean), up = Math.round(process.uptime());
  done = true; clearInterval(t);
  try {
    const vil = st.villages.find((v) => v.econ && Number.isFinite(v.dbId));
    const a0 = Vv.__t2200.stat().snaps; const h427 = st.villages.filter((v) => v._t427R instanceof Map && v._t427R.size > 0).length; const sv = Vv.t983Save(vil);   // 원자 모드 = 온 세계 원자 저장(체크포인트)
    w({ mode: MODE, nDone, snaps: Vv.__t2200.stat().snaps - a0, stat: Vv.__t2200.stat(), d: dump(Vv, dp), h427, sv: !!sv, waited, miss, up, seeded, jobs: !!st.tickJobs, t731: !!st._t731 });   // ★[T2228 덧] h427 · sv · waited = 읽기만(흔들림 가름)
  } catch (e) { w({ err: String(e && e.stack || e).slice(0, 800) }); }
  setTimeout(() => process.kill(process.pid, 'SIGKILL'), 50);
}, 50);
`);
//   하루 길이 — 세계 기원 0 · 날 = Date.now() / DAY 라 띄운 시각에 따라 마을 현지 자정 창(`_t731` · 원자 저장 거절)이 열려 있을 수 있다.
//   지금 순간이 날 머리 30 ~ 45 %(T2246 · 앞은 5 ~ 35 %) 에 오는 길이를 고른다(사슬이 날 경계 · 창을 안 건넘 — T1806 회부 1).
//   ★[T2246 · 하네스만] 창을 5 ~ 35 % → 30 ~ 45 % 로 — 끔 팔 ② 가 기다리는 집 닿음 표(\`_t427R\`)는 몸이 일터를 물을 때 서는데, 현지 새벽(날의 약 24 % 앞)엔
//     일을 안 나가 100초 안에 안 섰다(06:08 · 06:10 KST 두 판 f 0.23 → miss _t427R · 06:11 뒤 f 0.24+ 는 다 섬). 30 ~ 45 % 도 날 경계 · 자정 창과 몇 시간 떨어져 있다.
//   ★[T2291] 옛 자는 6 · 5 · 7 … 16시간 하루 가운데 지금이 30 ~ 45 % 자리인 것을 골랐고 못 찾으면(판의 7.8 %) 6시간으로 떨어져 창 띠에 설 수 있었다.
//     ⇒ `lib-day-phase` — 지금이 늘 세계 하루 0.375 자리(옛 창의 가운데 · env `T2200_PHASE` · 옛 `T2200_FRAC=lo,hi` 는 가운데로 읽음).
const DAY = (() => { const fr = (process.env.T2200_FRAC || '').split(',').map(Number); return require('./lib-day-phase').dayAt('T2200', fr.length === 2 && fr.every(Number.isFinite) ? (fr[0] + fr[1]) / 2 : 0.375); })();
const zoneEnv = (db, port, extra) => Object.assign({}, process.env, { ZONE_ID: 'hanbando', PORT: String(port), DB_PATH: db, ENABLE_VILLAGES: '1', VILLAGE_MAX: '6',
  CENTRAL_URL: 'http://localhost:1', CENTRAL_SECRET: 't2200', T315_MAPBEDS: '0', VILLAGE_NPC_CAP: '1', T640_BOOT_SLICE: '0', ENABLE_WILDLIFE: '0', VILLAGE_DAY_MS: String(DAY), T2200_SNAP_NO_REACH: '0' }, extra || {});
const exitOf = (c, ms) => new Promise((res) => { const k = setTimeout(() => { try { c.kill('SIGKILL'); } catch (e) {} }, ms); c.on('exit', (code, sig) => { clearTimeout(k); res(code == null ? sig : code); }); });
const readJ = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const PORT = require('./lib-port').ports(10, 40700); let nRun = 0;
const run = async (tag, db, extra) => {
  const out = path.join(TMP, tag + '.json'), port = PORT + (nRun++);
  const env = zoneEnv(db, port, Object.assign({ T2200_OUT: out }, extra)); env.NODE_OPTIONS = ((env.NODE_OPTIONS || '') + ' --require ' + HOOK).trim();
  const log = path.join(TMP, tag + '.log'), lf = fs.openSync(log, 'a');
  const c = spawn(process.execPath, [path.join(ROOT, 'server', 'zone.js')], { cwd: ROOT, env, stdio: ['ignore', lf, lf] }); fs.closeSync(lf);
  //   ★[하네스 린트 ⑬a] 준비 증인 = 훅이 쓴 결과 파일 · 또는 존 종료 코드 · 상한 600초
  const code = await exitOf(c, 600000); const r = readJ(out) || { err: 'no out · ' + code + ' · ' + (fs.existsSync(log) ? fs.readFileSync(log, 'utf8').slice(-500) : '') }; r.code = code; return r;
};
const { DatabaseSync } = require('node:sqlite');
const rows = (db) => { const d = new DatabaseSync(db); try { return d.prepare('SELECT id, econ_state FROM villages').all().map((r) => ({ id: r.id, s: r.econ_state })); } finally { d.close(); } };
const shape = (R) => { let bytes = 0, lite = 0, full427 = 0, all = 0, full719 = 0; for (const r of R) { bytes += r.s.length; let o = null; try { o = JSON.parse(r.s); } catch (e) {} const S = o && o._t740Side; if (S && S.t2200) lite++; if (S && S.$all && '_t427R' in S.$all) full427++; if (S && S.$all) all++; if (S && S.$all && '_t719N' in S.$all) full719++; } return { bytes, lite, full427, n: R.length, all, full719 }; };   // ★[T2228 덧] all · full719 = 읽기만(흔들림 가름)
//   저장 때 집합(열쇠 전부) ↔ 다시 뜬 첫 틱 뒤
const same = (A, B) => { let n = 0, bad = 0, ex = null, lite = 0, ore = 0, oreBad = 0, moved = 0;
  for (const vid of Object.keys(A || {})) { const a = A[vid], b = (B || {})[vid] || {};
    //   ★[T2318 · 하네스만] 저장 때 미리 넓힌 집합(\`_t719N\`)은 다시 뜬 첫 틱들에서 몸이 그 집 일터를 처음 물으면 같은 열쇠로 집 표(\`_t427R\`)로 옮겨진다(\`_t427Set\` · 같은 S 를 받음) —
    //     다시 뜬 쪽은 같은 열쇠를 두 표에서 찾는다(\`moved\` 에 셈). CI 12-20 한 번: \`_t719N\` 열쇠 하나가 다시 뜬 쪽에 없어(boot null) ③ ④ 빨강.
    for (const k of ['_t427R', '_t719N']) for (const key of Object.keys(a[k] || {})) { const x = a[k][key], o = k === '_t719N' ? '_t427R' : null;
      const y = ((b[k] || {})[key]) || (o && ((b[o] || {})[key]) ? (moved++, b[o][key]) : null) || {};
      for (const f of ['e', 'pre']) { if (!x[f] || !x[f].done) continue; n++; const p = x[f], q = y[f];
        if (q && q.lite) lite++;
        if (!q || !q.done || q.n !== p.n || q.h !== p.h || q.ans !== p.ans) { bad++; if (!ex) ex = { vid, k, key, f, save: p, boot: q || null }; } } }
    if (a.ore && a.ore !== 'undef' && a.ore !== 'null') { ore++; if (b.ore !== a.ore) oreBad++; } }
  return { n, bad, lite, ore, oreBad, moved, ex }; };
(async () => {
  const chain = async (tag, steps) => { const db = path.join(TMP, tag + '.db'); const R = {}; for (const [k, extra] of steps) { R[k] = await run(tag + '-' + k, db, extra); R[k + 'Rows'] = shape(rows(db)); } return R; };
  const ON = { T2200_SNAP_NO_REACH: '1' }, OFF = { T2200_SNAP_NO_REACH: '0' }, SAVE = { T2200_MODE: 'save' }, BOOT = { T2200_MODE: 'boot' };
  const [A, B, C, M] = await Promise.all([
    chain('a', [['s', Object.assign({}, ON, SAVE)], ['b', Object.assign({}, ON, BOOT)]]),
    chain('b', [['s', Object.assign({}, OFF, SAVE)], ['b', Object.assign({}, ON, BOOT)]]),
    chain('c', [['s', Object.assign({}, ON, SAVE)], ['b', Object.assign({}, OFF, BOOT)]]),
    chain('m', [['s', Object.assign({}, ON, SAVE)], ['b', Object.assign({ T2200_BAIT: J(BAITS.m1.slice(1)) }, ON, BOOT)]]),
  ]);
  const D = await chain('d', [['s', Object.assign({ T2200_SEED719: '1' }, OFF, SAVE)], ['b', Object.assign({ T2200_ADOPT: '1' }, OFF, BOOT)]]);   // ★[T2318] 옮김 흉내(존 둘 더 · 넷 사슬 뒤 — 나란히 넷 그대로)
  console.log('  (기다림 · 읽기만 · T2246)', J(Object.fromEntries([['a', A], ['b', B], ['c', C], ['m', M]].map(([k, R]) => [k, { up: R.s.up, waited: R.s.waited, miss: R.s.miss, seeded: R.s.seeded, nDone: R.s.nDone, h427: R.s.h427 }]))));
  console.log('\n② 저장 행');
  ok(!A.s.err && A.s.snaps >= 1 && A.s.nDone >= 3 && A.sRows.lite === A.sRows.n && A.sRows.full427 === 0 && A.s.stat.lite >= 3, '[상황 · 자명 통과 금지] 켬 = 원자 저장(마을 행마다) · 다 넓힌 집합 3 넘음 · 행마다 `t2200` · `$all` 에 `_t427R` 없음', J({ err: A.s.err, snaps: A.s.snaps, nDone: A.s.nDone, rows: A.sRows, stat: A.s.stat, waited: A.s.waited, miss: A.s.miss, up: A.s.up }));
  ok(!B.s.err && B.sRows.lite === 0 && B.sRows.full427 >= 1 && A.sRows.bytes < B.sRows.bytes, '끔 = 종전 꼴(`t2200` 없음 · `$all._t427R`) · 켬 행이 더 작음', J({ on: A.sRows.bytes, off: B.sRows.bytes, offRows: B.sRows, offSave: { err: B.s.err, nDone: B.s.nDone, h427: B.s.h427, sv: B.s.sv, waited: B.s.waited, miss: B.s.miss, up: B.s.up, jobs: B.s.jobs, t731: B.s.t731 } }));
  console.log('\n③ 켬 → 죽임 → 켬으로 다시 뜸');
  const sa = same(A.s.d, A.b.d);
  ok(!A.b.err && A.b.stat.rebuilt >= 3 && A.b.stat.loadLite >= 3 && A.b.stat.pend === 0, '[상황] 첫 틱 앞 다시 넓힘(시작 점만 실린 집합)', J({ err: A.b.err, stat: A.b.stat }));
  ok(sa.n >= 3 && sa.bad === 0 && sa.ore >= 1 && sa.oreBad === 0, '★★집합 전부 같음(다 넓힘 · 칸 수 · seen 해시 · 표본 닿나 답) · 광맥 칸 바이트 같음', J(sa));
  console.log('\n④ 옛 행 · 손잡이 바꿔 다시 뜸');
  const sb = same(B.s.d, B.b.d), sc = same(C.s.d, C.b.d);
  ok(!B.b.err && sb.n >= 3 && sb.bad === 0 && sb.oreBad === 0 && B.b.stat.rebuilt === 0, '끔 행(집합 실림) → 켬 부팅 = 같음(다시 넓힘 0)', J({ sb, rebuilt: B.b.stat && B.b.stat.rebuilt }));
  ok(!C.b.err && sc.n >= 3 && sc.bad === 0 && sc.oreBad === 0 && C.b.stat.rebuilt >= 3, '켬 행(시작 점) → 끔 부팅 = 같음(읽기는 손잡이와 상관없이)', J({ sc, rebuilt: C.b.stat && C.b.stat.rebuilt }));
  const sd = same(D.s.d, D.b.d);
  ok(!D.b.err && D.b.adopted >= 1 && sd.moved >= 1 && sd.n >= 3 && sd.bad === 0, '[T2318] 다시 뜬 첫 틱에 미리 넓힌 집합이 집 표로 옮겨져도(흉내 `T2200_ADOPT=1`) 같은 집합으로 찾음', J({ adopted: D.b.adopted, sd }));
  console.log('\n⑤ 미끼');
  const sm = same(M.s.d, M.b.d);
  ok(!M.b.err && sm.n >= 3 && sm.bad > 0, `미끼 ${BAITS.m1[0]} ⇒ ③ ★★ 빨강(바꾼 자리 villages.js _t2200Rebuild 한 곳)`, J({ err: M.b.err, bad: sm.bad, n: sm.n }));
  console.log(`\n=== T2200: 통과 ${pass} · 실패 ${fail} ===`);
  process.exit(fail ? 1 : 0);
})();
