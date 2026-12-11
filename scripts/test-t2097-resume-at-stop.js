#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 1
// === scripts/test-t2097-resume-at-stop.js — 껐다 켜면 멈췄던 날에서 잇기: 끔 기본 `T2097_RESUME_AT_STOP`(T2097 · 2026-12-12) =========
//
// ★왜: 지금 규칙(재민 10-14 · T728 ⑥)은 꺼져 있던 동안의 날을 건너뛴다(여덟 시간 = 하루 24분 × 20 = econ 날 +20). 켬('1')이면 부팅 첫머리에
//   꺼져 있던 시간(지금 − 마지막 저장의 메타 앵커 `at`)만큼 세계 시계 기점(`WORLD.worldEpoch`)과 앵커를 한 번 밀어 끈 순간에서 잇는다(`server/t2097-resume.js`).
// 지키는 것(존 하나 · 마을 6 · 몸 1 · 하루 24분 · 짐승 끔 · central 없음 · 여덟 시간은 `phase-pin`(lib-phase 한 자리)의 상수 옮김 `T1299_PHASE_OFF` 로):
//   ① 글자 — zone.js 가 다른 무엇보다 먼저 `boot` 를 부르고 villages `_t728Restore` 가 앵커를 견주기 전에 `fixAnchor` 를 부른다 · 끔 = '1' 만 켬
//   ② 끔 — a 부팅 → SIGTERM → b 여덟 시간 뒤 부팅: econ 날 +20 근처(종전 날 뜀 · `날 뜀 N` 줄) · 공식 날도 +20
//   ③ 켬 — a → b 여덟 시간 뒤: 날 뜀 0 · econ 날 · 공식 날 = a 끝 그대로 · 하늘 phase 차 < 0.05 · "꺼져 있던 시간" 줄 ≈ 480분
//      c 또 여덟 시간 뒤(두 번째 껐다 켬): 날 뜀 0 · 쌓인 밀림 16시간 · 그대로 SIGKILL(60초 뒤) → d 또 여덟 시간 뒤: 날 뜀 0(마지막 저장에서 이음)
//      welcome 의 epoch = 민 값(손님 소켓 · central 없이)
//   ④ 미끼(훅이 글자 한 자리만 바꿔 싣는다): zone.js 의 `boot` 줄을 빼면 ③ b 가 날 뜀 > 0 ⇒ 빨강(바꾼 자리 zone.js 머리 한 곳)
// 실행: node scripts/test-t2097-resume-at-stop.js   (존 세 팔 나란히 · 약 6 ~ 9분)
'use strict';
const path = require('path'), fs = require('fs');
const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) pass++; else fail++; console.log(`  ${c ? '✓' : '✗'} ${m}${d !== undefined ? '  ' + d : ''}`); };
const ZF = path.join(ROOT, 'server', 'zone.js'), VF = path.join(ROOT, 'server', 'villages.js');
const FIX = "require('./t2097-resume').boot(db, process.env.ZONE_ID || 'hanbando', WORLD);";
const H8 = 8 * 3600000;

console.log('\n=== T2097 껐다 켜면 멈췄던 날에서 잇기 ===');
console.log('\n① 글자');
const Z = fs.readFileSync(ZF, 'utf8'), V = fs.readFileSync(VF, 'utf8'), R = fs.readFileSync(path.join(ROOT, 'server', 't2097-resume.js'), 'utf8');
ok(Z.split(FIX).length === 2 && Z.indexOf(FIX) < Z.indexOf('\nfunction ') && Z.indexOf(FIX) > Z.indexOf("const db = require('./zone-local-db')"), 'zone.js 머리(db 바로 뒤 · 함수 정의 앞)에서 `boot` 한 번');
{ const a = V.indexOf('function _t728Restore('), seg = V.slice(a, V.indexOf('\nfunction ', a + 10)); const f = seg.indexOf("require('./t2097-resume').fixAnchor(M)");
  ok(f > 0 && f < seg.indexOf('M.anchor.epoch === state.epoch'), '`_t728Restore` 가 앵커 epoch 를 견주기 전에 `fixAnchor`'); }
ok(/const ON = process\.env\.T2097_RESUME_AT_STOP === '1';/.test(R), '끔 기본(\'1\' 만 켬)');

const TMP = require('./lib-tmp').dir('t2097');
const HOOK = path.join(TMP, 'hook.js');
fs.writeFileSync(HOOK, `'use strict';
const M = require('module'), oc = M.prototype._compile, ZF = ${JSON.stringify(ZF)};
if (process.env.T2097_BAIT === '1') M.prototype._compile = function (s, f) { if (f === ZF) { const n = s.split(${JSON.stringify(FIX)}).length - 1; if (n !== 1) { console.log('T2097H bait n=' + n); process.exit(3); } s = s.replace(${JSON.stringify(FIX)}, ''); console.log('T2097H bait on'); } return oc.call(this, s, f); };
const iv = setInterval(() => {
  let V = null, Z = null; for (const k of Object.keys(require.cache)) { if (/[\\\\/]server[\\\\/]villages\\.js$/.test(k)) V = require.cache[k].exports; if (/[\\\\/]server[\\\\/]zone-config\\.js$/.test(k)) Z = require.cache[k].exports; }
  if (!V || !Z || !V.__t1551) return; const st = V.__t1551.st(); if (!st || !st.ready || !st.world) return;
  const now = Date.now(), W = Z.WORLD;
  console.log('T2097H st ' + JSON.stringify({ econ: st.world.day | 0, f: Math.floor((now - (W.worldEpoch || 0)) / W.dayLengthMs), ph: +Z.worldPhase(now).toFixed(4), ep: W.worldEpoch || 0 }));
}, 5000);
iv.unref && iv.unref();
`);
const PP = path.join(ROOT, 'scripts', 'phase-pin.js');
const env = (DB, port, shift, extra) => Object.assign({}, process.env, { ZONE_ID: 'hanbando', PORT: String(port), DB_PATH: DB, ENABLE_VILLAGES: '1', VILLAGE_MAX: '6', CENTRAL_URL: 'http://127.0.0.1:1', CENTRAL_SECRET: 't2097',
  T315_MAPBEDS: '0', VILLAGE_NPC_CAP: '1', T640_BOOT_SLICE: '0', ENABLE_WILDLIFE: '0', T1299_PHASE_HOUR: '0', T1299_PHASE_OFF: String(shift),
  NODE_OPTIONS: ((process.env.NODE_OPTIONS || '') + ` --require ${PP} --require ${HOOK}`).trim() }, extra || {});
const zone = (DB, port, tag, shift, extra, ms, sig) => new Promise((res) => {
  const LOG = path.join(TMP, tag + '.log'), lf = fs.openSync(LOG, 'w');
  const c = spawn(process.execPath, [ZF], { cwd: ROOT, env: env(DB, port, shift, extra), stdio: ['ignore', lf, lf] }); fs.closeSync(lf);
  const k = setTimeout(() => c.kill(sig || 'SIGTERM'), ms), hard = setTimeout(() => c.kill('SIGKILL'), ms + 90000);
  let welcome = null;
  if (extra && extra.__ws) setTimeout(() => { try { const WS = require(path.join(ROOT, 'node_modules', 'ws')); const ws = new WS(`ws://127.0.0.1:${port}/`); ws.on('message', (r) => { try { const m = JSON.parse(String(r)); if (m.type === 'welcome' && welcome == null) { welcome = m.worldClock && m.worldClock.epoch != null ? m.worldClock.epoch : (m.epoch != null ? m.epoch : (m.calendar && m.calendar.epoch)); ws.close(); } } catch (e) {} }); ws.on('error', () => {}); } catch (e) {} }, ms - 25000);
  c.on('exit', (code, s) => { clearTimeout(k); clearTimeout(hard); const log = fs.readFileSync(LOG, 'utf8'); const sts = [...log.matchAll(/T2097H st (\{[^\n]*\})/g)].map((m) => JSON.parse(m[1]));
    res({ rc: code == null ? s : code, log, first: sts[0] || null, last: sts[sts.length - 1] || null, jump: (/날 뜀 (\d+)/.exec(log) || [])[1], off: (/꺼져 있던 시간 ([0-9.]+)분/.exec(log) || [])[1], acc: (/쌓인 밀림 ([0-9.]+)시간/.exec(log) || [])[1], unc: (log.match(/uncaughtException/g) || []).length, welcome, bait: /T2097H bait on/.test(log) }); });
});
const PB = require('./lib-port').ports(3, 41990);
const brief = (X) => X ? `(rc ${X.rc} · 날 뜀 ${X.jump} · 꺼짐 ${X.off}분 · 밀림 ${X.acc}시간 · 처음 ${JSON.stringify(X.first)} · 끝 ${JSON.stringify(X.last)} · uncaught ${X.unc}${X.welcome != null ? ' · welcome epoch ' + X.welcome : ''})` : '-';
(async () => {
  const off = async () => { const DB = path.join(TMP, 'off.db'); const a = await zone(DB, PB, 'off-a', 0, {}, 100000); const b = await zone(DB, PB, 'off-b', H8, {}, 80000); return { a, b }; };
  const on = async () => { const DB = path.join(TMP, 'on.db'), K = { T2097_RESUME_AT_STOP: '1' };
    const a = await zone(DB, PB + 1, 'on-a', 0, K, 100000);
    const b = await zone(DB, PB + 1, 'on-b', H8, K, 80000);
    const c = await zone(DB, PB + 1, 'on-c', 2 * H8, Object.assign({ __ws: 1 }, K), 80000, 'SIGKILL');
    const d = await zone(DB, PB + 1, 'on-d', 3 * H8, K, 80000);
    const e = await zone(DB, PB + 1, 'on-e', 4 * H8, {}, 80000);   // 켠 세계를 손잡이 끔으로 되돌림(PM ③ 기록)
    return { a, b, c, d, e }; };
  const bait = async () => { const DB = path.join(TMP, 'bait.db'), K = { T2097_RESUME_AT_STOP: '1', T2097_BAIT: '1' }; const a = await zone(DB, PB + 2, 'bait-a', 0, K, 100000); const b = await zone(DB, PB + 2, 'bait-b', H8, K, 80000); return { a, b }; };
  console.log('\n② 끔 · ③ 켬 · ④ 미끼 — 세 팔 나란히');
  const [F, O, B] = await Promise.all([off(), on(), bait()]);
  console.log('\n② 끔');
  ok(F.a.last && F.b.first && +F.b.jump >= 19 && F.b.first.econ - F.a.last.econ >= 19 && F.b.first.f - F.a.last.f >= 19, '여덟 시간 뒤 다시 뜨면 econ 날 · 공식 날 +20 근처(종전 날 뜀)', brief(F.b));
  console.log('\n③ 켬');
  ok(O.a.last && O.b.first && +O.b.jump === 0 && O.b.first.econ === O.a.last.econ && O.b.first.f === O.a.last.f && Math.abs(O.b.first.ph - O.a.last.ph) < 0.05, 'b 여덟 시간 뒤 — 날 뜀 0 · econ 날 · 공식 날 · 하늘이 끈 순간에서 이어짐', brief(O.b));
  ok(+O.b.off >= 470 && +O.b.off <= 490 && Math.abs(O.b.first.ep - H8) < 120000, 'b "꺼져 있던 시간" ≈ 480분 · epoch ≈ +8시간', brief(O.b));
  ok(O.c.first && +O.c.jump === 0 && O.c.first.econ === O.b.last.econ && O.c.first.f === O.b.last.f && Math.abs(+O.c.acc - 16) < 0.1, 'c 두 번째 껐다 켬 — 이어짐 · 쌓인 밀림 16시간', brief(O.c));
  ok(O.c.welcome != null && Math.abs(O.c.welcome - O.c.last.ep) < 1, 'c welcome 의 epoch = 민 값', brief(O.c));
  ok(O.c.rc === 'SIGKILL' && O.d.first && +O.d.jump === 0 && O.d.first.econ >= O.c.last.econ - 1 && O.d.first.econ <= O.c.last.econ && O.d.unc === 0, 'd SIGKILL 뒤 여덟 시간 — 마지막 저장에서 이어짐(날 뜀 0 · uncaught 0)', brief(O.d));
  ok(O.e.first && O.e.rc === 0 && O.e.unc === 0, `e 켠 세계를 끔으로 되돌림(기록) — econ 날 ${O.d.last && O.d.last.econ} → ${O.e.first && O.e.first.econ} · 공식 날 ${O.d.last && O.d.last.f} → ${O.e.first && O.e.first.f}(+${O.e.first && O.d.last ? O.e.first.f - O.d.last.f : '?'}) · epoch → ${O.e.first && O.e.first.ep}`, brief(O.e));
  console.log('\n④ 미끼');
  ok(B.b.bait && +B.b.jump >= 19, '미끼 zone.js `boot` 줄을 뺌 ⇒ 켬이어도 b 가 20날 가까이 뜀(바꾼 자리 zone.js 머리 한 곳)', brief(B.b));
  console.log(`\n=== T2097: 통과 ${pass} · 실패 ${fail} ===`);
  process.exit(fail ? 1 : 0);
})();
