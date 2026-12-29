#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 2
// === scripts/test-t2192-freeze-clocks.js — 잇기 켬에서 얼었다 깬 틈을 벽시계로 흐르던 네 시계에도(T2192 · 2026-12-13) =========
//
// ★왜: 켬(`T2097_RESUME_AT_STOP=1`)에서 덮개를 닫았다 열면 guard(T2104)가 세계 시계를 그 틈만큼 밀어 하늘 · 날 · 고기는 이어지는데,
//   사유지 시계(`_t1402Off` · 재민 11-20 판정 13 "켜져 있던 시간만 흐르는 시계") · 땅에 떨어진 물건(`droppedAt` · 10분 소멸) ·
//   짐승 주검(`spawnTime` · 5분 썩음) · 밭 그림 단계(`claims[].sownAt` · 90초)는 벽시계로 흘러 30분이 지나 있었다(보고 T2180 §6).
//   zone.js 게임 틱 머리의 guard 줄이 민 틈을 `_t2192Shift` 가 네 칸에도 더한다(켬만 · 끔 = 그 줄을 안 탐 = 종전 바이트).
// 지키는 것(존 하나 · 마을 6 · 몸 1 · 짐승 끔 · central 없음 · 판 도중 벽시계만 +11분 = `lib-phase.jump` 한 자리 — 10분 소멸 · 5분 썩음을 넘는 틈):
//   ★[T2450] ② ③ ④ 의 뜀은 **게임 틱 바로 앞**(같은 동기 덩이)에 선다 — 깬 뒤 맨 먼저 도는 것이 게임 틱 guard 임을 못 박는다(쓸기가 먼저인 꼴은 ⑤ 가 따로 만든다).
//     종전(0.25초 타이머가 아무 때나 뜀)은 쓸기가 먼저 걸리면 `_t2192Pre` 가 대신 밀어 ④ 미끼가 안 드러났다(CI 가끔 빨강 · 보고 T2450).
//   ① 글자 — guard 줄이 `_t2192Shift(_sh)` 를 한 번 부른다 · `_t2192Shift` 는 네 칸을 만지고 `lastSeen`(좀비 끊김)은 안 만진다
//   ② 켬 — 뜀 앞에 놓은 땅 물건 · 주검이 뜀 40초 뒤에도 있다 · `droppedAt` · `spawnTime` · `sownAt` 가 틈만큼(±2초) 밀림 ·
//      사유지 시계가 뜀 사이에 실제 흐른 만큼만 감(뜀 11분을 안 셈 · ±2초) · [T2192] 줄 한 번 · 뜀 앞에는 `_t2192Shift` 0번(틈 0 = 무동작)
//   ③ 끔 — 같은 뜀에서 땅 물건 · 주검이 사라지고 사유지 시계가 11분을 셈 · [T2192] 줄 0(종전)
//   ⑤ [덧] 쓸기 머리 `_t2192Pre()` — 쓸기가 깬 첫 게임 틱보다 먼저 도는 꼴을 훅이 한 동기 덩이로 만든다(벽시계 +11분 → 그 자리에서 땅 물건 쓸기 부름 · 틱 0번):
//      그 쓸기 안에서 틈이 밀리고(한 번) 땅 물건 · 주검이 남고 사유지 시계가 11분을 안 셈 · 뒤 게임 틱 guard 는 다시 안 밂 / 미끼: 쓸기 머리 `_t2192Pre();` 를 빼면 그 쓸기가 땅 물건을 지움 ⇒ 빨강
//   ④ 미끼(훅이 글자 한 자리만 바꿔 싣는다): zone.js guard 줄의 `_t2192Shift(_sh);` 를 빼면 켬이어도 ③ 처럼 사라짐 ⇒ 빨강(바꾼 자리 zone.js 게임 틱 머리 한 곳)
// 실행: node scripts/test-t2192-freeze-clocks.js   (존 세 팔 나란히 · 약 3 ~ 4분)
'use strict';
const path = require('path'), fs = require('fs');
const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) pass++; else fail++; console.log(`  ${c ? '✓' : '✗'} ${m}${d !== undefined ? '  ' + d : ''}`); };
const ZF = path.join(ROOT, 'server', 'zone.js');
const Z = fs.readFileSync(ZF, 'utf8');
const CALL = '_t2192Shift(_sh);';
const PRECALL = '\n  _t2192Pre();   // ★[T2192 덧] 켬 · 깬 첫 틱보다 이 쓸기가 먼저 돌아도 틈을 먼저 밂(끔 = 무동작)\n  const now = Date.now();\n  for (const [gid, gi] of groundItems) {';
const GUARD = "if (_T2097R.ON) { if (_t2104Ran) { const _sh = _T2097R.guard(now, lastTick, ZONE_ID); if (_sh) { lastTick += _sh; _t2192Shift(_sh); } } _t2104Ran = true; }";

console.log('① 글자');
ok(Z.split(GUARD).length === 2 && Z.split(CALL).length === 3, 'zone.js 게임 틱 머리 guard 줄이 민 틈을 `_t2192Shift(_sh)` 로 한 번 넘김(켬 안 · 끔 = 무동작) · 그 밖에 부르는 곳은 쓸기 머리 `_t2192Pre` 하나');
{ const a = Z.indexOf('function _t2192Shift('), seg = Z.slice(a, Z.indexOf('\n}', a));
  ok(a > 0 && /_t1402Off \+= sh/.test(seg) && /gi\.droppedAt \+= sh/.test(seg) && /c\.spawnTime \+= sh/.test(seg) && /c\.sownAt \+= sh/.test(seg) && !/lastSeen/.test(seg),
    '`_t2192Shift` = 사유지 시계 · 땅 물건 · 주검 · 밭 그림 기준 네 칸에 틈을 더함 · 좀비 끊김(`lastSeen`)은 안 만짐'); }

const J = 11 * 60000;
const TMP = require('./lib-tmp').dir('t2192');
const HOOK = path.join(TMP, 'hook.js');
fs.writeFileSync(HOOK, `'use strict';
const M = require('module'), oc = M.prototype._compile, ZF = ${JSON.stringify(ZF)};
if (process.env.T2192_BAIT === '1') M.prototype._compile = function (s, f) { if (f === ZF) { const n = s.split(${JSON.stringify(GUARD)}).length - 1; if (n !== 1) { console.log('T2192H bait n=' + n); process.exit(3); } s = s.replace(${JSON.stringify(GUARD)}, ${JSON.stringify(GUARD.replace(CALL, ''))}); console.log('T2192H bait on'); } return oc.call(this, s, f); };
const PRE = process.env.T2192_PRE, J = ${J};
if (PRE) { const si = global.setInterval; global.setInterval = function (fn, ms, ...a) { if (typeof fn === 'function' && fn.toString().includes('for (const [gid, gi] of groundItems)')) global.__t2192Sweep = fn; return si.call(this, fn, ms, ...a); }; }
if (PRE === 'bait') M.prototype._compile = function (s, f) { if (f === ZF) { const n = s.split(${JSON.stringify(PRECALL)}).length - 1; if (n !== 1) { console.log('T2192H prebait n=' + n); process.exit(3); } s = s.replace(${JSON.stringify(PRECALL)}, ${JSON.stringify(PRECALL.replace(/\n  _t2192Pre\(\);[^\n]*/, ''))}); console.log('T2192H prebait on'); } return oc.call(this, s, f); };
const JP = require(${JSON.stringify(path.join(ROOT, 'scripts', 'lib-phase.js'))}).jump(); let armed = false;
{ const si = global.setInterval; global.setInterval = function (fn, ms, ...a) { if (typeof fn === 'function' && fn.toString().includes('_T2097R.guard(now, lastTick, ZONE_ID)')) { const tick = fn; console.log('T2192H tick caught'); fn = function () { if (armed) { armed = false; JP.add(J); console.log('T2104J jump (tick) ' + J); } return tick.apply(this, arguments); }; } return si.call(this, fn, ms, ...a); }; }
let seeded = null, rowsN = 0; const mono = () => Number(process.hrtime.bigint() / 1000000n);
const iv = setInterval(() => {
  let V = null, Zm = null; for (const k of Object.keys(require.cache)) { if (/[\\\\/]server[\\\\/]villages\\.js$/.test(k)) V = require.cache[k].exports; if (/[\\\\/]server[\\\\/]zone\\.js$/.test(k)) Zm = require.cache[k].exports; }
  if (!V || !Zm || !Zm.__testBind || !V.__t1551) return; const st = V.__t1551.st(); if (!st || !st.ready) return;
  const B = Zm.__testBind(), now = Date.now();
  if (!seeded) {
    B.groundItems.set('g_t2192', { id: 'g_t2192', x: 64, y: 64, item: 'stone', count: 1, droppedAt: now, kg: 1 });
    const c = B.spawnCorpse({ type: 'deer', x: 96, y: 96 }, null);
    B.claims.set('c_t2192', { id: 'c_t2192', facilityType: 'farmland', x: 128, y: 128, sownAt: now, farmStage: 1, crop: null });
    seeded = { cid: c && c.cid || [...B.corpses.keys()].pop() };
  }
  const gi = B.groundItems.get('g_t2192'), co = B.corpses.get(seeded.cid), cl = B.claims.get('c_t2192');
  console.log('T2192H ' + JSON.stringify({ mono: mono(), now, gi: gi ? gi.droppedAt : null, co: co ? co.spawnTime : null, sown: cl ? cl.sownAt : null, deed: B._t1402Uptime(), stat: B.t2192Stat() }));
  if (++rowsN !== 5) return;
  if (!PRE) armed = true;   // 다음 게임 틱 머리에서 뜀
  else { JP.add(J); console.log('T2104J jump (pre) ' + J); const fn = global.__t2192Sweep; if (fn) fn(); const g2 = B.groundItems.get('g_t2192');
    console.log('T2192H presweep ' + JSON.stringify({ found: !!fn, gi: g2 ? g2.droppedAt : null, stat: B.t2192Stat() })); }
}, 1000);
iv.unref && iv.unref();
`);
const PH0 = +require('./lib-phase').pin(6).off;
const PP = path.join(ROOT, 'scripts', 'phase-pin.js');
const env = (DB, port, extra) => Object.assign({}, process.env, { ZONE_ID: 'hanbando', PORT: String(port), DB_PATH: DB, ENABLE_VILLAGES: '1', VILLAGE_MAX: '6', CENTRAL_URL: 'http://127.0.0.1:1', CENTRAL_SECRET: 't2192',
  T2097_RESUME_AT_STOP: '0',   /* ★[T2199] 켬 기본 — 끔 팔은 '0' · 켬 팔은 extra 의 '1' 이 덮는다 */ T315_MAPBEDS: '0', VILLAGE_NPC_CAP: '1', T640_BOOT_SLICE: '0', ENABLE_WILDLIFE: '0', T1299_PHASE_HOUR: '6', T1299_PHASE_OFF: String(PH0),
  NODE_OPTIONS: ((process.env.NODE_OPTIONS || '') + ` --require ${PP} --require ${HOOK}`).trim() }, extra || {});
const zone = (DB, port, tag, extra) => new Promise((res) => {
  const LOG = path.join(TMP, tag + '.log'), lf = fs.openSync(LOG, 'w');
  const c = spawn(process.execPath, [ZF], { cwd: ROOT, env: env(DB, port, extra), stdio: ['ignore', lf, lf] }); fs.closeSync(lf);
  const rd = () => { try { return fs.readFileSync(LOG, 'utf8'); } catch (e) { return ''; } };
  let jumpedAt = 0;
  const pj = setInterval(() => { const t = rd(); if (!jumpedAt && (t.match(/T2192H \{/g) || []).length >= 5) jumpedAt = Date.now(); if (jumpedAt && Date.now() - jumpedAt > 40000) { clearInterval(pj); c.kill('SIGTERM'); } }, 500);
  const hard = setTimeout(() => { clearInterval(pj); c.kill('SIGKILL'); }, 240000);
  c.on('exit', (code, s) => { clearTimeout(hard); clearInterval(pj); const log = rd();
    const rows = [...log.matchAll(/T2192H (\{[^\n]*\})/g)].map((m) => JSON.parse(m[1])); const jx = log.indexOf('T2104J jump');
    const pre = rows.filter((r, i) => log.indexOf('T2192H ' + JSON.stringify(r)) < jx), post = rows.filter((r) => log.indexOf('T2192H ' + JSON.stringify(r)) > jx);
    res({ rc: code == null ? s : code, log, jumped: jx >= 0, pre: pre[pre.length - 1] || null, post: post[post.length - 1] || null, post0: post[0] || null, preN: pre.length, postN: post.length,
      lines: (log.match(/\[T2192\] 얼었다 깸/g) || []).length, bait: /T2192H bait on/.test(log), unc: (log.match(/uncaught|Uncaught|TypeError|ReferenceError/g) || []).length }); });
});
const PB = require('./lib-port').ports(5, 42110);
const d = (a, b, k) => (a && b && a[k] != null && b[k] != null) ? b[k] - a[k] : null;
const brief = (X) => X ? `(rc ${X.rc} · 뜀 ${X.jumped} · 표본 앞 ${X.preN} 뒤 ${X.postN} · [T2192] 줄 ${X.lines} · 땅 Δ ${d(X.pre, X.post, 'gi')} · 주검 Δ ${d(X.pre, X.post, 'co')} · 밭 Δ ${d(X.pre, X.post, 'sown')} · 사유지 Δ ${d(X.pre, X.post, 'deed')} ↔ 실제 Δ ${d(X.pre, X.post, 'mono')} · 뒤 땅 ${X.post && X.post.gi != null ? '있음' : '없음'} · 주검 ${X.post && X.post.co != null ? '있음' : '없음'} · 셈 ${JSON.stringify(X.post && X.post.stat)} · uncaught ${X.unc})` : '-';
(async () => {
  const [ON, OFF, BAIT, PRE, PREB] = await Promise.all([
    zone(path.join(TMP, 'on.db'), PB, 'on', { T2097_RESUME_AT_STOP: '1' }),
    zone(path.join(TMP, 'off.db'), PB + 1, 'off', {}),
    zone(path.join(TMP, 'bait.db'), PB + 2, 'bait', { T2097_RESUME_AT_STOP: '1', T2192_BAIT: '1' }),
    zone(path.join(TMP, 'pre.db'), PB + 3, 'pre', { T2097_RESUME_AT_STOP: '1', T2192_PRE: '1' }),
    zone(path.join(TMP, 'prebait.db'), PB + 4, 'prebait', { T2097_RESUME_AT_STOP: '1', T2192_PRE: 'bait' }),
  ]);
  console.log('\n② 켬');
  { const X = ON, dr = d(X.pre, X.post, 'deed') - d(X.pre, X.post, 'mono');
    ok(X.jumped && X.post && X.post.gi != null && X.post.co != null && X.post.sown != null, '켬 — 뜀 앞에 놓은 땅 물건 · 주검이 뜀 40초 뒤에도 있음', brief(X));
    ok(Math.abs(d(X.pre, X.post, 'gi') - J) < 2000 && Math.abs(d(X.pre, X.post, 'co') - J) < 2000 && Math.abs(d(X.pre, X.post, 'sown') - J) < 2000, '켬 — 땅 물건 · 주검 · 밭 그림 기준 시각이 틈만큼(±2초) 밀림');
    ok(Math.abs(dr) < 2000, `켬 — 사유지 시계가 실제 흐른 만큼만 감(뜀 11분을 안 셈 · 차 ${dr} ms)`);
    ok(X.lines === 1 && X.pre && X.pre.stat.n === 0 && X.post.stat.n === 1 && X.unc === 0, '켬 — [T2192] 줄 한 번 · 뜀 앞(틈 0)에는 0번');
    ok(X.post.stat.gi >= 1 && X.post.stat.corpse >= 1 && X.post.stat.sown >= 1, '켬 — 훑은 칸 셈(땅 · 주검 · 밭)'); }
  console.log('\n③ 끔');
  { const X = OFF, dr = d(X.pre, X.post, 'deed') - d(X.pre, X.post, 'mono');
    ok(X.jumped && X.post && X.post.gi == null && X.post.co == null && Math.abs(d(X.pre, X.post, 'sown')) < 1 && Math.abs(dr - J) < 2000 && X.lines === 0 && X.post.stat.n === 0 && X.unc === 0,
      '끔 — 같은 뜀에서 땅 물건 · 주검이 사라지고 사유지 시계가 11분을 셈 · [T2192] 줄 0(종전)', brief(X)); }
  console.log('\n⑤ [덧] 쓸기 머리');
  ok((Z.match(/\n  _t2192Pre\(\);/g) || []).length === 2, '쓸기 둘(땅 물건 5초 · 주검 30초) 머리에서 `_t2192Pre()` 한 번씩');
  { const X = PRE, dr = d(X.pre, X.post, 'deed') - d(X.pre, X.post, 'mono'), ps = JSON.parse((/T2192H presweep (\{[^\n]*\})/.exec(X.log) || [0, 'null'])[1]);
    ok(ps && ps.found && ps.stat.n === 1 && ps.gi != null && Math.abs(ps.gi - X.pre.gi - J) < 2000, '쓸기가 깬 첫 틱보다 먼저 돌아도 그 쓸기 안에서 틈이 밀림(틱 0번 · 땅 물건 남음)', JSON.stringify(ps));
    ok(X.post && X.post.gi != null && X.post.co != null && Math.abs(dr) < 2000 && X.post.stat.n === 1 && X.unc === 0, '그 뒤 40초 — 땅 물건 · 주검 남음 · 사유지 시계 11분 안 셈 · 게임 틱 guard 가 다시 안 밂(민 것 한 번)', brief(X)); }
  { const X = PREB, ps = JSON.parse((/T2192H presweep (\{[^\n]*\})/.exec(X.log) || [0, 'null'])[1]);
    ok(/T2192H prebait on/.test(X.log) && ps && ps.found && ps.gi == null, '[미끼] 땅 물건 쓸기 머리 `_t2192Pre();` 를 뺌 ⇒ 그 쓸기가 땅 물건을 지움(바꾼 자리 zone.js 땅 물건 쓸기 머리 한 곳)', JSON.stringify(ps) + ' rc ' + X.rc + ' ' + (X.log.match(/T2192H pre[^\n]*/g) || []).join(' | ').slice(0, 300)); }
  console.log('\n④ 미끼');
  ok(BAIT.bait && BAIT.jumped && BAIT.post && BAIT.post.gi == null && BAIT.post.co == null && BAIT.post.stat.n === 0, '미끼 zone.js guard 줄의 `_t2192Shift(_sh);` 를 뺌 ⇒ 켬이어도 땅 물건 · 주검이 사라짐(바꾼 자리 zone.js 게임 틱 머리 한 곳)', brief(BAIT));
  console.log(`\n=== T2192: 통과 ${pass} · 실패 ${fail} ===`);
  process.exit(fail ? 1 : 0);
})();
