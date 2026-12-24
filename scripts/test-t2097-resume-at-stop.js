#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 4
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
//      [T2102] e 그 세계를 손잡이 끔으로 여덟 시간 뒤: 쌓인 밀림은 그 세계의 것(앵커 칸 `k2097`) — econ · 공식 둘 다 +20(어긋남 0) → f 다시 켬: 이어짐
//      밀림 칸 없는 세계의 끔(②) = [T2097] 줄 0 · epoch 설정값
//   ⑤ [T2104] 얼었다 깸 — 도는 존의 벽시계만 +8시간(`clock-jump` · lib-phase.jump): 끔 = [T2097] 줄 0 · 공식 +20 / 켬 = "얼었다 깸" 480분 · 날 그대로 → 껐다 켬도 이어짐
//      [T2120] 끔 = 부팅 때와 같은 날 뜀(`_t2120Wake` → `_t1827JumpNow`): 달력(econ) 뜀 = 공식 뜀(+20 · 종전은 마감 한 번 +1 로 19날 갈림) · 붙어 있던 손님이 뛴 날 달력을 한 번 받음 → 그 세계를 끔으로 껐다 켬: 날 뜀 0 · 이어짐
//   ④ 미끼(훅이 글자 한 자리만 바꿔 싣는다): zone.js 의 `boot` 줄을 빼면 ③ b 가 날 뜀 > 0 ⇒ 빨강(바꾼 자리 zone.js 머리 한 곳)
//      [T2104] zone.js 게임 틱 머리의 guard 줄을 빼면 켬이어도 ⑤ 가 공식 +20 ⇒ 빨강
//      [T2102] villages 저장 앵커의 `mark` 를 빼면 켬 → 켬 → 끔 c 가 공식 +40 · econ 0 으로 어긋남 ⇒ 빨강(바꾼 자리 villages.js 앵커 한 곳)
//      [T2120] villages 마을 틱 머리의 `_t2120Wake(now);` 줄을 빼면 끔 ⑤ 가 econ +1 · 공식 +20(종전 갈림) ⇒ 빨강(바꾼 자리 villages.js 마을 틱 머리 한 곳)
//      [T2372] 붙어 있던 손님은 클라처럼 군다 — 끊기면 다시 붙는다. 뜀이 좀비 소켓 청소(5초마다 · STALE_WS_MS 30초) 바로 앞 한 틱(33 ms) 안에 떨어지면 청소가 깬 첫 틱보다
//        먼저 돌아 손님이 방송 전에 끊긴다(CI 가끔 빨강 `[]`) → 그 길에서는 다시 붙은 welcome 의 달력이 뛴 날이어야 한다(좀비 줄이 깬 줄보다 앞일 때만 받아 준다).
//        뜀은 손님이 welcome 을 받은 뒤에. 미끼 4 팔은 늘 이 끊긴 길로 돌아 "깸을 빼면 다시 붙어도 옛 달력 ⇒ 거짓"을 문다.
//        흉내: `T2372_KILL=1`(뜀 바로 뒤 청소) · `T2372_OLD=1`(종전 판정 — KILL 과 같이면 빨강) · 짧은 꼴: `T2372_ONLY=1`([T2120] 두 팔만 · 약 3분 30초)
// 실행: node scripts/test-t2097-resume-at-stop.js   (존 세 팔 나란히 · 약 6 ~ 9분)
'use strict';
const path = require('path'), fs = require('fs');
const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) pass++; else fail++; console.log(`  ${c ? '✓' : '✗'} ${m}${d !== undefined ? '  ' + d : ''}`); };
const ZF = path.join(ROOT, 'server', 'zone.js'), VF = path.join(ROOT, 'server', 'villages.js');
const FIX = "require('./t2097-resume').boot(db, process.env.ZONE_ID || 'hanbando', WORLD);";
const GUARD = "if (_T2097R.ON) { if (_t2104Ran) { const _sh = _T2097R.guard(now, lastTick, ZONE_ID); if (_sh) { lastTick += _sh; _t2192Shift(_sh); } } _t2104Ran = true; }";   // ★[T2192] 깬 틈을 네 시계에도   // ★[T2104] 게임 틱 머리 — 얼었다 깸
const MARK = "require('./t2097-resume').mark(state.epoch), ";
const WAKE = '  _t2120Wake(now);';   // ★[T2120] 마을 틱 머리 — 끔 · 얼었다 깸의 날 뜀   // ★[T2102] 저장 앵커의 쌓인 밀림 칸
const H8 = 8 * 3600000;

console.log('\n=== T2097 껐다 켜면 멈췄던 날에서 잇기 ===');
console.log('\n① 글자');
const Z = fs.readFileSync(ZF, 'utf8'), V = fs.readFileSync(VF, 'utf8'), R = fs.readFileSync(path.join(ROOT, 'server', 't2097-resume.js'), 'utf8');
ok(Z.split(FIX).length === 2 && Z.indexOf(FIX) < Z.indexOf('\nfunction ') && Z.indexOf(FIX) > Z.indexOf("const db = require('./zone-local-db')"), 'zone.js 머리(db 바로 뒤 · 함수 정의 앞)에서 `boot` 한 번');
{ const a = V.indexOf('function _t728Restore('), seg = V.slice(a, V.indexOf('\nfunction ', a + 10)); const f = seg.indexOf("require('./t2097-resume').fixAnchor(M)");
  ok(f > 0 && f < seg.indexOf('M.anchor.epoch === state.epoch'), '`_t728Restore` 가 앵커 epoch 를 견주기 전에 `fixAnchor`'); }
ok(V.split(MARK).length === 2 && /anchor: Object\.assign\(\{ day: W\.day \| 0[^\n]*require\('\.\/t2097-resume'\)\.mark\(state\.epoch\)/.test(V), '[T2102] 저장 앵커에 쌓인 밀림 칸(`mark`) 한 자리');
ok(/if \(!ON\) \{\s*if \(!hasK\) return S;/.test(R), '[T2102] 끔 · 밀림 칸 없는 세계 = 아무것도 안 함(종전 바이트)');
ok(/const ON = process\.env\.T2097_RESUME_AT_STOP !== '0';/.test(R), '[T2199] 켬 기본(\'0\' 만 끔 · 끔 팔은 \'0\' 을 줌)');
{ const a = V.indexOf('function onGameTick('), seg = V.slice(a, V.indexOf('\nfunction ', a + 10)), w = V.indexOf('function _t2120Wake('), ws = V.slice(w, V.indexOf('\nfunction ', w + 10));
  ok(V.split(WAKE).length === 2 && seg.indexOf(WAKE) > 0 && seg.indexOf(WAKE) < seg.indexOf('tickCaravanBodies(now)') && /_t1827JumpNow\(W, nd, R\)/.test(ws) && /!_t2120R\.ON/.test(ws) && /state\.tickJobs \|\| state\._t731/.test(ws),
    '[T2120] 마을 틱 머리(몸 틱 앞)에서 `_t2120Wake` 한 번 — 끔만 · 부팅과 같은 `_t1827JumpNow` · 열린 마감 · 창 뒤로 미룸'); }

const TMP = require('./lib-tmp').dir('t2097');
const HOOK = path.join(TMP, 'hook.js');
fs.writeFileSync(HOOK, `'use strict';
const M = require('module'), oc = M.prototype._compile, ZF = ${JSON.stringify(ZF)}, VF = ${JSON.stringify(VF)};
const GUARD = ${JSON.stringify(GUARD)};
if (process.env.T2097_BAIT === '4') M.prototype._compile = function (s, f) { if (f === VF) { const n = s.split(${JSON.stringify(WAKE)}).length - 1; if (n !== 1) { console.log('T2097H bait4 n=' + n); process.exit(3); } s = s.replace(${JSON.stringify(WAKE)}, ''); console.log('T2097H bait4 on'); } return oc.call(this, s, f); };
if (process.env.T2097_BAIT === '3') M.prototype._compile = function (s, f) { if (f === ZF) { const n = s.split(GUARD).length - 1; if (n !== 1) { console.log('T2097H bait3 n=' + n); process.exit(3); } s = s.replace(GUARD, ''); console.log('T2097H bait3 on'); } return oc.call(this, s, f); };
if (process.env.T2097_BAIT === '2') M.prototype._compile = function (s, f) { if (f === VF) { const n = s.split(${JSON.stringify(MARK)}).length - 1; if (n !== 1) { console.log('T2097H bait2 n=' + n); process.exit(3); } s = s.replace(${JSON.stringify(MARK)}, ''); console.log('T2097H bait2 on'); } return oc.call(this, s, f); };
if (process.env.T2097_BAIT === '1') M.prototype._compile = function (s, f) { if (f === ZF) { const n = s.split(${JSON.stringify(FIX)}).length - 1; if (n !== 1) { console.log('T2097H bait n=' + n); process.exit(3); } s = s.replace(${JSON.stringify(FIX)}, ''); console.log('T2097H bait on'); } return oc.call(this, s, f); };
if (process.env.T2372_KILL === '1') { const si = global.setInterval; let n = 0;   // ★[T2372] 뜀 바로 뒤(깬 첫 틱 앞)에 좀비 청소 한 번 — 차례만 고정(청소는 제품 함수 그대로)
  global.setInterval = function (f, ms, ...a) { if (ms === 5000 && /STALE_WS_MS/.test(String(f)) && global.__t2104Jump) { const J = global.__t2104Jump, add = J.add; J.add = (d) => { const r = add(d); if (d > 60000) f(); return r; }; console.log('T2372H kill on ' + (++n)); } return si(f, ms, ...a); }; }
const iv = setInterval(() => {
  let V = null, Z = null; for (const k of Object.keys(require.cache)) { if (/[\\\\/]server[\\\\/]villages\\.js$/.test(k)) V = require.cache[k].exports; if (/[\\\\/]server[\\\\/]zone-config\\.js$/.test(k)) Z = require.cache[k].exports; }
  if (!V || !Z || !V.__t1551) return; const st = V.__t1551.st(); if (!st || !st.ready || !st.world) return;
  const now = Date.now(), W = Z.WORLD;
  console.log('T2097H st ' + JSON.stringify({ econ: st.world.day | 0, f: Math.floor((now - (W.worldEpoch || 0)) / W.dayLengthMs), ph: +Z.worldPhase(now).toFixed(4), ep: W.worldEpoch || 0 }));
}, 5000);
iv.unref && iv.unref();
`);
const PH0 = +require('./lib-phase').pin(6).off;   // ★[T2104] 판 머리 낮밤 = 게임 6시(밤 자정을 판 안에서 안 넘게 · 8시간 = 20날이라 옮긴 판도 같은 낮밤)
const PP = path.join(ROOT, 'scripts', 'phase-pin.js'), CJ = path.join(ROOT, 'scripts', 'clock-jump.js');
const env = (DB, port, shift, extra) => Object.assign({}, process.env, { ZONE_ID: 'hanbando', PORT: String(port), DB_PATH: DB, ENABLE_VILLAGES: '1', VILLAGE_MAX: '6', CENTRAL_URL: 'http://127.0.0.1:1', CENTRAL_SECRET: 't2097',
  T2097_RESUME_AT_STOP: '0',   /* ★[T2199] 켬 기본 — 끔 팔은 '0' 을 주고 켬 팔은 extra 의 '1' 이 덮는다 */ T315_MAPBEDS: '0', VILLAGE_NPC_CAP: '1', T640_BOOT_SLICE: '0', ENABLE_WILDLIFE: '0', T1299_PHASE_HOUR: '6', T1299_PHASE_OFF: String(PH0 + shift),
  NODE_OPTIONS: ((process.env.NODE_OPTIONS || '') + ` --require ${PP} --require ${HOOK}` + (extra && extra.__jump ? ` --require ${CJ}` : '')).trim() }, extra || {});
const zone = (DB, port, tag, shift, extra, ms, sig) => new Promise((res) => {
  const LOG = path.join(TMP, tag + '.log'), lf = fs.openSync(LOG, 'w'), BOOT = fs.existsSync(DB) ? 0 : 65000;   // ★[T2266] 띄우기 전에 본다
  const c = spawn(process.execPath, [ZF], { cwd: ROOT, env: env(DB, port, shift, extra), stdio: ['ignore', lf, lf] }); fs.closeSync(lf);
  // ★[T2266] 고정 ms 대신 부팅 줄(`T2097H st` — 세계가 서서 틱이 돈다 · 5초마다)을 센다 — 붐빌 때 부팅이 늦어 고정 ms 에 끄면 b 가 "처음 null"(land1160).
  //   끄는 때 = ms 가 지나고 **그리고** st 줄이 혼자 판만큼(NEED) 찼을 때. NEED = (ms − 혼자 부팅 BOOT) ÷ 5초 — 새 세계(DB 없음) 부팅 65초 · 이어 뜸 0초
  //   (혼자 판 KEEP_TMP 로그: a 팔 st 7줄 · b ~ f 팔 14 ~ 16줄). st 줄 16개면 사유지 시계 저장(30초)도 두 번 넘게 돈다 — 저장 줄을 따로 안 기다린다.
  //   상한은 둔다: ms + 240초에 그대로 끈다(그때 줄이 모자라면 단언이 빨강 — 숨기지 않는다) · 그 뒤 90초에 SIGKILL.
  const NEED = Math.max(1, Math.floor((ms - BOOT) / 5000)), t0 = Date.now(), CAP = 240000;
  const stN = () => { let t = ''; try { t = fs.readFileSync(LOG, 'utf8'); } catch (e) {} return (t.match(/T2097H st /g) || []).length; };
  let k = null; const kw = setInterval(() => { const el = Date.now() - t0; if ((el >= ms && stN() >= NEED) || el >= ms + CAP) { clearInterval(kw); c.kill(sig || 'SIGTERM'); k = setTimeout(() => c.kill('SIGKILL'), 90000); } }, 500);
    let welcome = null;
  const wels = [];   // ★[T2372] 그 손님이 받은 welcome 의 달력(처음 · 다시 붙을 때마다)
  if (extra && extra.__jump) { fs.writeFileSync(extra.T2104_JUMP_FILE, '0'); const pj = setInterval(() => { let t = ''; try { t = fs.readFileSync(LOG, 'utf8'); } catch (e) {} if ((t.match(/T2097H st /g) || []).length >= 3 && (!extra.__wsDay || wels.length)) { clearInterval(pj); fs.writeFileSync(extra.T2104_JUMP_FILE, String(extra.__jump)); } }, 500); }   // 세계가 선 뒤(st 줄 셋 = 틱이 돈다)   // ★[T2104] 도는 존의 벽시계만 뜀(노트북을 덮었다 연 꼴)
  const days = [];   // ★[T2120] 붙어 있는 손님이 받은 하루 방송(`sim_village_day` 날 · 달력) — 세계가 선 뒤(st 줄 둘) 붙어 2초마다 ping(좀비로 안 끊기게)
  if (extra && extra.__wsDay) { const pw = setInterval(() => { let t = ''; try { t = fs.readFileSync(LOG, 'utf8'); } catch (e) {} if ((t.match(/T2097H st /g) || []).length < 2) return; clearInterval(pw);
    let gone = false; c.on('exit', () => { gone = true; });
    const join = () => { if (gone) return; try { const WS = require(path.join(ROOT, 'node_modules', 'ws')); const ws = new WS(`ws://127.0.0.1:${port}/`); const pi = setInterval(() => { try { if (ws.readyState === 1) ws.send(JSON.stringify({ type: 'ping' })); } catch (e) {} }, 2000);
      ws.on('message', (r) => { try { const m = JSON.parse(String(r)); if (m.type === 'welcome') wels.push({ day: m.calendar && m.calendar.day, cal: m.calendar && m.calendar.label }); if (m.type === 'sim_village_day') days.push({ day: m.day, cal: m.calendar && m.calendar.label, pops: !!m.pops }); } catch (e) {} }); ws.on('error', () => {});
      ws.on('close', () => { clearInterval(pi); setTimeout(join, 1000); }); c.on('exit', () => { clearInterval(pi); try { ws.close(); } catch (e) {} }); } catch (e) {} };
    join(); }, 500); }
  if (extra && extra.__ws) { const pwel = setInterval(() => { if (stN() < Math.max(2, NEED - 5)) return; clearInterval(pwel); try { const WS = require(path.join(ROOT, 'node_modules', 'ws')); const ws = new WS(`ws://127.0.0.1:${port}/`); ws.on('message', (r) => { try { const m = JSON.parse(String(r)); if (m.type === 'welcome' && welcome == null) { welcome = m.worldClock && m.worldClock.epoch != null ? m.worldClock.epoch : (m.epoch != null ? m.epoch : (m.calendar && m.calendar.epoch)); ws.close(); } } catch (e) {} }); ws.on('error', () => {}); } catch (e) {} }, 500); c.on('exit', () => clearInterval(pwel)); }   // ★[T2266] 끄기 25초 앞(st 줄 NEED − 5) — 종전 ms − 25초
  c.on('exit', (code, s) => { clearInterval(kw); clearTimeout(k); const log = fs.readFileSync(LOG, 'utf8'); const sts = [...log.matchAll(/T2097H st (\{[^\n]*\})/g)].map((m) => JSON.parse(m[1]));
    const jx = log.indexOf('T2104J jump'), stOf = (part) => [...part.matchAll(/T2097H st (\{[^\n]*\})/g)].map((m) => JSON.parse(m[1]));
    const preJ = jx >= 0 ? stOf(log.slice(0, jx)) : [], postJ = jx >= 0 ? stOf(log.slice(jx)) : [];
    res({ rc: code == null ? s : code, log, first: sts[0] || null, last: sts[sts.length - 1] || null, jump: (/날 뜀 (\d+)/.exec(log) || [])[1], off: (/꺼져 있던 시간 ([0-9.]+)분/.exec(log) || [])[1], acc: (/쌓인 밀림 ([0-9.]+)시간/.exec(log) || [])[1], keep: (/손잡이 끔 — 쌓인 밀림 ([0-9.]+)시간/.exec(log) || [])[1], t2097: /\[T2097\]/.test(log), unc: (log.match(/uncaughtException/g) || []).length, jumped: jx >= 0, preJ: preJ[preJ.length - 1] || null, postJ: postJ[0] || null, frz: (/얼었다 깸 — 벽시계 틈 ([0-9.]+)분/.exec(log) || [])[1], welcome, bait: /T2097H bait on/.test(log), bait2: /T2097H bait2 on/.test(log), bait3: /T2097H bait3 on/.test(log), bait4: /T2097H bait4 on/.test(log), days, wels, cut: log.indexOf('좀비 player') >= 0 && (log.indexOf('[T2120] 얼었다 깸') < 0 || log.indexOf('좀비 player') < log.indexOf('[T2120] 얼었다 깸')), w2120: (/\[T2120\] 얼었다 깸 — 틱 틈 ([0-9.]+)분 · 날 뜀 (\d+)/.exec(log) || []).slice(1) }); });
});
// ★[T2372] 붙어 있던 손님 화면의 달력이 뛴 날(want)인가 — ㉠ 방송을 받음 · ㉡ 방송 전에 좀비 청소로 끊겼으면(로그 차례로만 인정) 다시 붙은 welcome 의 달력
const ONLY = process.env.T2372_ONLY === '1';
const guest = (X, want) => { const hit = X.days.find((x) => x.day === want); if (hit) return { ok: !!hit.cal && !hit.pops, how: '방송', day: hit.day, cal: hit.cal };
  const re = X.cut && process.env.T2372_OLD !== '1' ? X.wels.slice(1).find((w) => w.day === want) : null; return { ok: !!(re && re.cal), how: X.cut ? '끊겨 다시 붙은 welcome' : '방송', day: re ? re.day : undefined, cal: re ? re.cal : undefined }; };
const PB = require('./lib-port').ports(8, 41990);
const brief = (X) => X ? `(rc ${X.rc} · 날 뜀 ${X.jump} · 꺼짐 ${X.off}분 · 밀림 ${X.acc}시간 · 처음 ${JSON.stringify(X.first)} · 끝 ${JSON.stringify(X.last)} · uncaught ${X.unc}${X.welcome != null ? ' · welcome epoch ' + X.welcome : ''})` : '-';
(async () => {
  const off = async () => { const DB = path.join(TMP, 'off.db'); const a = await zone(DB, PB, 'off-a', 0, {}, 100000); const b = await zone(DB, PB, 'off-b', H8, {}, 80000); return { a, b }; };
  const on = async () => { const DB = path.join(TMP, 'on.db'), K = { T2097_RESUME_AT_STOP: '1' };
    const a = await zone(DB, PB + 1, 'on-a', 0, K, 100000);
    const b = await zone(DB, PB + 1, 'on-b', H8, K, 80000);
    const c = await zone(DB, PB + 1, 'on-c', 2 * H8, Object.assign({ __ws: 1 }, K), 80000, 'SIGKILL');
    const d = await zone(DB, PB + 1, 'on-d', 3 * H8, K, 80000);
    const e = await zone(DB, PB + 1, 'on-e', 4 * H8, {}, 80000);   // 켠 세계를 손잡이 끔으로 되돌림(T2102 — 쌓인 밀림은 그 세계의 것)
    const f = await zone(DB, PB + 1, 'on-f', 5 * H8, K, 80000);    // 다시 켬
    return { a, b, c, d, e, f }; };
  // ★[T2104] 도는 존의 벽시계가 8시간 뜀(노트북을 덮었다 연 꼴) — 켬: a 60초에 뜀 → 우아하게 끔 → b 같은 시계로 다시 띄움 / 끔 한 판 / 미끼(틱 머리 guard 줄 뺌)
  const frz = async () => { const DB = path.join(TMP, 'frz.db'), K = { T2097_RESUME_AT_STOP: '1', __jump: H8, T2104_JUMP_FILE: path.join(TMP, 'frz.jump') };
    const a = await zone(DB, PB + 4, 'frz-a', 0, K, 140000); const b = await zone(DB, PB + 4, 'frz-b', H8, { T2097_RESUME_AT_STOP: '1' }, 70000); return { a, b }; };
  const frzOff = async () => { const DB = path.join(TMP, 'frzoff.db'); const a = await zone(DB, PB + 5, 'frzoff-a', 0, { __jump: H8, __wsDay: 1, T2104_JUMP_FILE: path.join(TMP, 'frzoff.jump') }, 140000);
    const b = await zone(DB, PB + 5, 'frzoff-b', H8, {}, 70000); return { a, b }; };   // ★[T2120] 갈림 없이 뛴 세계를 같은 시계로 껐다 켬
  const bait4 = async () => ({ a: await zone(path.join(TMP, 'bait4.db'), PB + 7, 'bait4-a', 0, { T2097_BAIT: '4', T2372_KILL: '1', __jump: H8, __wsDay: 1, T2104_JUMP_FILE: path.join(TMP, 'bait4.jump') }, 140000) });
  const bait3 = async () => ({ a: await zone(path.join(TMP, 'bait3.db'), PB + 6, 'bait3-a', 0, { T2097_RESUME_AT_STOP: '1', T2097_BAIT: '3', __jump: H8, T2104_JUMP_FILE: path.join(TMP, 'bait3.jump') }, 140000) });
  const bait2 = async () => { const DB = path.join(TMP, 'bait2.db'), K = { T2097_RESUME_AT_STOP: '1', T2097_BAIT: '2' };
    const a = await zone(DB, PB + 3, 'bait2-a', 0, K, 100000); const b = await zone(DB, PB + 3, 'bait2-b', H8, K, 80000); const c = await zone(DB, PB + 3, 'bait2-c', 2 * H8, { T2097_BAIT: '2' }, 80000); return { a, b, c }; };
  const bait = async () => { const DB = path.join(TMP, 'bait.db'), K = { T2097_RESUME_AT_STOP: '1', T2097_BAIT: '1' }; const a = await zone(DB, PB + 2, 'bait-a', 0, K, 100000); const b = await zone(DB, PB + 2, 'bait-b', H8, K, 80000); return { a, b }; };
  console.log('\n② 끔 · ③ 켬 · ④ 미끼 — 세 팔 나란히');
  const [F, O, B, B2, FZ, FO, B3, B4] = await Promise.all(ONLY ? [0, 0, 0, 0, 0, frzOff(), 0, bait4()] : [off(), on(), bait(), bait2(), frz(), frzOff(), bait3(), bait4()]);
  if (!ONLY) {
  console.log('\n② 끔');
  ok(F.a.last && F.b.first && +F.b.jump >= 19 && F.b.first.econ - F.a.last.econ >= 19 && F.b.first.f - F.a.last.f >= 19, '여덟 시간 뒤 다시 뜨면 econ 날 · 공식 날 +20 근처(종전 날 뜀)', brief(F.b));
  ok(!F.a.t2097 && !F.b.t2097 && F.b.first && F.b.first.ep === 0, '[T2102] 밀림 칸 없는 세계의 끔 — [T2097] 줄 0 · epoch 설정값 그대로(종전)', brief(F.b));
  console.log('\n③ 켬');
  ok(O.a.last && O.b.first && +O.b.jump === 0 && O.b.first.econ === O.a.last.econ && O.b.first.f === O.a.last.f && Math.abs(O.b.first.ph - O.a.last.ph) < 0.05, 'b 여덟 시간 뒤 — 날 뜀 0 · econ 날 · 공식 날 · 하늘이 끈 순간에서 이어짐', brief(O.b));
  ok(+O.b.off >= 470 && +O.b.off <= 490 && Math.abs(O.b.first.ep - H8) < 120000, 'b "꺼져 있던 시간" ≈ 480분 · epoch ≈ +8시간', brief(O.b));
  ok(O.c.first && +O.c.jump === 0 && O.c.first.econ === O.b.last.econ && O.c.first.f === O.b.last.f && Math.abs(+O.c.acc - 16) < 0.1, 'c 두 번째 껐다 켬 — 이어짐 · 쌓인 밀림 16시간', brief(O.c));
  ok(O.c.welcome != null && Math.abs(O.c.welcome - O.c.last.ep) < 1, 'c welcome 의 epoch = 민 값', brief(O.c));
  ok(O.c.rc === 'SIGKILL' && O.d.first && +O.d.jump === 0 && O.d.first.econ >= O.c.last.econ - 1 && O.d.first.econ <= O.c.last.econ && O.d.unc === 0, 'd SIGKILL 뒤 여덟 시간 — 마지막 저장에서 이어짐(날 뜀 0 · uncaught 0)', brief(O.d));
  { const de = O.e.first && O.d.last ? O.e.first.econ - O.d.last.econ : null, df = O.e.first && O.d.last ? O.e.first.f - O.d.last.f : null;
    ok(O.e.first && O.e.rc === 0 && O.e.unc === 0 && +O.e.jump >= 19 && +O.e.jump <= 21 && de === df && df >= 19 && df <= 21 && Math.abs(+O.e.keep - 24) < 0.1,
      `[T2102] e 켠 세계를 끔으로(8시간 뒤) — 쌓인 밀림 그대로 읽고 꺼진 만큼만 종전 날 뜀: econ +${de} · 공식 +${df}(어긋남 ${de != null ? df - de : '?'})`, brief(O.e)); }
  ok(O.f.first && +O.f.jump === 0 && O.f.first.econ === O.e.last.econ && O.f.first.f === O.e.last.f && Math.abs(+O.f.acc - 32) < 0.15 && O.f.unc === 0,
    '[T2102] f 다시 켬(8시간 뒤) — 이어짐 · 쌓인 밀림 32시간', brief(O.f));
  ok(+O.d.off >= 479 && +O.d.off <= 481, `[T2104 덧] SIGKILL 뒤 "꺼져 있던 시간" = ${O.d.off}분 — 마지막 "살아 있었다"(사유지 시계 30초 저장)부터(종전: 마지막 메타 저장부터 961분)`, brief(O.d));
  }
  console.log('\n⑤ 얼었다 깸(도는 존의 벽시계 +8시간) [T2104]');
  { const fo = FO.a, fb = FO.b;
    const df = fo.last && fo.preJ ? fo.last.f - fo.preJ.f : null, de = fo.last && fo.preJ ? fo.last.econ - fo.preJ.econ : null;
    ok(fo.jumped && fo.preJ && fo.last && !/\[T2097\]/.test(fo.log) && df >= 19 && df <= 21 && de === df && +fo.w2120[1] === df && +fo.w2120[0] >= 470 && +fo.w2120[0] <= 490 && fo.unc === 0,
      `[T2120] 끔 — 부팅과 같은 날 뜀: [T2097] 줄 0 · "얼었다 깸" 틈 ${fo.w2120[0]}분 · 공식 날 +${df} · 달력(econ) +${de}(종전 = 마감 한 번 +1 · 19날 갈림)`, brief(fo));
    { const g = guest(fo, fo.last && fo.last.econ);
      ok(g.ok, `[T2120] 붙어 있던 손님 화면 — 뛴 날의 달력 한 번(${g.how} · 날 ${g.day} · ${g.cal} · 인구 칸 없음)`, JSON.stringify({ days: fo.days.slice(0, 4), wels: fo.wels.slice(0, 4), cut: fo.cut })); }
    ok(fb.first && fo.last && +fb.jump === 0 && fb.first.econ === fo.last.econ && fb.first.f === fo.last.f && fb.unc === 0 && fb.rc === 0, '[T2120] 끔 — 뛴 세계를 같은 시계로 껐다 켬: 날 뜀 0 · 달력 · 공식 그대로(갈림 0 · 남는 차 0)', brief(fb));
    if (!ONLY) { const a = FZ.a, b = FZ.b;
    ok(a.jumped && a.preJ && a.postJ && +a.frz >= 470 && +a.frz <= 490 && a.postJ.f === a.preJ.f && a.postJ.econ === a.preJ.econ && Math.abs(a.postJ.ep - a.preJ.ep - H8) < 120000 && a.unc === 0, `켬 — "얼었다 깸" 틈 ${a.frz}분 · 공식 날 · econ 날 그대로 · epoch +8시간`, brief(a));
    ok(b.first && a.last && +b.jump === 0 && b.first.econ === a.last.econ && b.first.f === a.last.f && b.unc === 0, '켬 — 그 뒤 껐다 켬도 이어짐(날 뜀 0)', brief(b)); } }
  console.log('\n④ 미끼');
  if (!ONLY) {
  ok(B.b.bait && +B.b.jump >= 19, '미끼 zone.js `boot` 줄을 뺌 ⇒ 켬이어도 b 가 20날 가까이 뜀(바꾼 자리 zone.js 머리 한 곳)', brief(B.b));
  { const dc = B2.c.first && B2.b.last ? B2.c.first.f - B2.b.last.f : null, de = B2.c.first && B2.b.last ? B2.c.first.econ - B2.b.last.econ : null;
    ok(B2.c.bait2 && dc != null && dc >= 39 && de <= 1, `[T2102] 미끼 villages 저장 앵커의 \`mark\` 를 뺌 ⇒ 끔으로 되돌린 c 가 공식 +${dc} · econ +${de} 로 어긋남(바꾼 자리 villages.js 앵커 한 곳)`, brief(B2.c)); }
  }
  { const X = B4.a, df = X.last && X.preJ ? X.last.f - X.preJ.f : null, de = X.last && X.preJ ? X.last.econ - X.preJ.econ : null;
    ok(X.bait4 && df >= 19 && de <= 1 && !X.w2120.length, `[T2120] 미끼 villages 마을 틱 머리 \`_t2120Wake\` 줄을 뺌 ⇒ 끔 얼었다 깬 뒤 공식 +${df} · 달력 +${de}(바꾼 자리 villages.js 마을 틱 머리 한 곳)`, brief(X));
    const g = X.preJ ? guest(X, X.preJ.econ + df) : { ok: true };   // 뛴 만큼 갔어야 할 달력 날
    ok(X.cut && X.wels.length >= 2 && !g.ok, '[T2372] 미끼 4 의 손님 — 방송 전에 끊겨 다시 붙어도 옛 달력 ⇒ 손님 판정 거짓', JSON.stringify({ days: X.days.slice(0, 4), wels: X.wels.slice(0, 4) })); }
  if (!ONLY) ok(B3.a.bait3 && B3.a.postJ && B3.a.preJ && B3.a.postJ.f - B3.a.preJ.f >= 19, `[T2104] 미끼 zone.js 게임 틱 머리 guard 줄을 뺌 ⇒ 켬이어도 얼었다 깬 뒤 공식 날 +${B3.a.postJ && B3.a.preJ ? B3.a.postJ.f - B3.a.preJ.f : '?'}(바꾼 자리 zone.js 틱 머리 한 곳)`, brief(B3.a));
  console.log(`\n=== T2097: 통과 ${pass} · 실패 ${fail} ===`);
  process.exit(fail ? 1 : 0);
})();
