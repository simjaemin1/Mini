#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// === scripts/test-save-periodic.js — 주기 저장이 진행을 지키는가 =================
//
// ★왜 [재민 확정 2026-08-26]
//   `savePlayer` 는 접속·종료·핸드오프·행동 때만 돌았다. 그래서 **걷기만 한 진행은 어디에도 없었다** —
//   서버가 죽거나 재시작하면 마지막 행동 이후가 증발한다. B-6 수리는 "두 세션이 겹치는" 갈래만 막았고
//   **크래시 갈래는 그대로**였다. 이 하네스가 그 갈래를 잰다.
//
// ★★이 하네스의 제1 규약(배치 2 사고 재발 금지):
//   **픽스처가 검사 대상을 오염시키지 않는지 먼저 확인한다.** 직전 배치에서 `__e2e_give` 가
//   `savePlayer` 를 부르는 바람에 "미저장 상태"를 하네스가 스스로 저장해 **자명 통과**했다(25/25).
//   그래서 여기서는 **A/B 로 증명**한다:
//     · 주기 저장 **끄면**(간격 아주 크게) 걷기만으로는 central 좌표가 **안 움직인다** ← 픽스처 결백
//     · 주기 저장 **켜면** 같은 걷기로 central 좌표가 **따라온다**          ← 이 기능의 효과
//   둘 다 참이어야 이 검사가 무언가를 잰 것이다.
//
// 실행: node scripts/test-save-periodic.js
'use strict';
if (require.main === module) require('./lib-port').hold(3010, 3020);   // [T1288] 제품 고정 포트(존 설정 · central 기본) — 띄우는 동안 이 기계에서 혼자 쥔다(나란히 돌면 줄 선다 · `lib-port.hold`)
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const FB = require('./fixture-boot');   // ★T349 기동 기다리기 정본(사본 0)
const WS = require(path.join(__dirname, '..', 'node_modules', 'ws'));

const ROOT = path.join(__dirname, '..');
const CPORT = 3010, ZPORT = 3020;
const CS = require('../server/chunk').CHUNK_SIZE, EDGE = { x: 31 * CS - 200, y: 59888 };   // 한반도 존 빈 들 · 동쪽 200px 에 청크 선
const CDB = `/tmp/sp-central-${process.pid}.db`, ZDB = `/tmp/sp-zone-${process.pid}.db`;
const clean = () => { for (const f of [CDB, ZDB, CDB + '-wal', ZDB + '-wal', CDB + '-shm', ZDB + '-shm']) { try { fs.unlinkSync(f); } catch (e) {} } };
clean();

let pass = 0, fail = 0;
const ok = (c, m, extra) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (extra ? `  ${extra}` : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const procs = [];
function boot(name, file, env) {
  const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], {
    cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'],
  });
  // ★[T84] 서버 콘솔 줄은 **말**로 거른다(로그의 이모지가 빠지면 필터가 조용히 죽는다).
  p.stdout.on('data', (b) => { const s = String(b); if (/승계|사망|다운/.test(s)) process.stdout.write(`      [srv] ${s.trim().slice(0, 120)}\n`); });
  p.stderr.on('data', () => {});
  procs.push(p);
  return p;
}
function killAll() { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } procs.length = 0; }
process.on('exit', killAll);
async function waitHttp(url, tries = 300) {
  for (let i = 0; i < tries; i++) { try { const r = await fetch(url, { signal: AbortSignal.timeout(5000) }); if (r.ok) return true; } catch (e) {} await sleep(1000); }
  return false;
}
// ★★[T355 2026-09-22] 존 기동도 **아이의 입**으로 듣는다(정본 `fixture-boot.waitUp` · T344·T349).
//   포트 응답은 증인이 아니다 — 앞 판 존이 포트를 쥔 채면 새 존은 `EADDRINUSE` 로 죽고 폴링은
//   **앞 판의 존**에게 200 을 받는다(세계가 통째로 바뀐 채로 재게 된다).
//   ⚠이 하네스는 존을 **헬퍼로** 띄우므로 헬퍼가 아이와 약속을 **함께** 돌려준다 —
//     듣기가 "띄운 그 틱"에 시작해야 하기 때문이다(T349 ⑧ 함정).
//   ⚠실측(이 카드 · 3판): 존 기동 78.8~83.1초 · 아이의 입과 1초 폴링의 차 177~306ms.
function bootZone(extraEnv) {
  const _z = boot('zone', 'zone.js', Object.assign({
    PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: `http://localhost:${CPORT}`,
    ENABLE_VILLAGES: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1',
    T989_CHUNK_SAVE: '0',   // ★[T2475] 주기(시간) 저장만 잰다 — 켬 기본인 청크 넘음 저장(T1000 · `test-t1000-chunk-restart` 몫)이 같이 돌면 손님이 태어난 자리가 청크 선 가까울 때만 ⓐ 가 빨갰다(central 이동 215px)
  }, extraEnv || {}));
  _z.__up = FB.waitUp(_z, /zone server up on/, { name: 'zone', capMs: 300000 });
  return _z;
}

function openSession(token) {
  const url = `ws://localhost:${ZPORT}` + (token ? `?guest_token=${encodeURIComponent(token)}` : '');
  const s = { ws: new WS(url), pid: null, playerId: null, guestToken: null, pos: null, inv: null, welcomed: false };
  s.ws.on('message', (d) => {
    let m; try { m = JSON.parse(d.toString()); } catch (e) { return; }
    if (m.type === 'welcome') { s.welcomed = true; s.pid = m.pid; s.playerId = m.playerId || null; s.guestToken = m.guestToken || null; if (m.inventory) s.inv = { ...m.inventory }; }
    else if (m.type === 'tick' && s.pid) { const me = (m.players || []).find((p) => p.pid === s.pid); if (me) s.pos = { x: me.x, y: me.y }; }
    else if (m.type === 'inventory') s.inv = { ...m.inventory };
  });
  s.send = (o) => { try { if (s.ws.readyState === 1) s.ws.send(JSON.stringify(o)); } catch (e) {} };
  s.close = () => { try { s.ws.close(); } catch (e) {} };
  s.ready = new Promise((res, rej) => { s.ws.on('open', res); s.ws.on('error', rej); });
  return s;
}
async function waitWelcome(s, ms = 15000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { if (s.welcomed && s.pos) return true; await sleep(100); }
  return false;
}
async function savedPos(playerId) {
  try {
    const r = await fetch(`http://localhost:${CPORT}/player/${encodeURIComponent(playerId)}`, { signal: AbortSignal.timeout(5000) });
    if (!r.ok) return null;
    const j = await r.json(); const p = j.player || j;
    return (typeof p.last_x === 'number') ? { x: p.last_x, y: p.last_y } : null;
  } catch (e) { return null; }
}
// 진짜 이동 입력 — 이것만이 `savePlayer` 를 부르지 않는 진행이다(그래서 이 검사의 무대다).
async function walk(s, seconds, vx, vy) {
  const end = Date.now() + seconds * 1000; let seq = 1;
  while (Date.now() < end) { s.send({ type: 'input', vx, vy, seq: seq++, sprint: false }); await sleep(33); }
  s.send({ type: 'input', vx: 0, vy: 0, seq: seq++, sprint: false });
  await sleep(300);
}

(async () => {
  console.log('\n=== 주기 저장 — 걷기만 한 진행이 크래시를 넘기는가 ===');
  const _central = boot('central', 'central.js', { PORT: String(CPORT), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  // ★★[T349 2026-09-21] 기동 증인은 **아이의 입**이다(정본 `fixture-boot.waitUp` · T344).
  //   포트 응답(`waitHttp(/zones)`)은 증인이 아니었다 — 앞 판 central 이 포트를 쥔 채면 새 central 은
  //   `EADDRINUSE` 로 즉시 죽는데 `waitHttp` 는 **앞 판의 central** 에게 200 을 받아 "떴다"고 답한다.
  //   ⚠**듣기는 여기서 시작한다**(`await` 는 아래 `ok` 자리에서) — 아이가 표식을 찍는 것은 ~120ms 뒤라
  //     그 사이 다른 `await` 를 지나면 줄을 놓친다. 띄운 **그 틱에** 귀를 붙인다.
  const _upP = FB.waitUp(_central, /central server up on/, { name: 'central' });
  const _up = await _upP;
  ok(_up.ok, 'central 기동', _up.ok ? `${_up.ms}ms · 아이가 제 입으로 말했다` : _up.why);

  // ── ⓐ 대조군: 주기 저장 **끔**(간격을 아주 크게) — 걷기는 저장을 부르지 않는다 ──
  //   이게 참이 아니면 아래 ⓑ 의 통과는 주기 저장 덕분이 아니라 픽스처 덕분이다.
  let zone = bootZone({ SAVE_INTERVAL_MS: '999000' });
  ok((await zone.__up).ok, 'zone 기동(대조군 — 주기 저장 사실상 끔)');
  await sleep(2000);
  const A = openSession(null);
  await A.ready;
  ok(await waitWelcome(A), 'ⓐ 입장');
  // ★[T2475] 늘 청크 선 200px 앞에서 걷는다 — 걷는 동안 청크를 꼭 넘으므로, 시간 말고 자리로 저장하는 길이 켜져 있으면 ⓐ 가 판마다 빨강이다(태어난 자리 운 0)
  for (let i = 0; i < 20 && !(A.pos && Math.hypot(A.pos.x - EDGE.x, A.pos.y - EDGE.y) < 8); i++) { A.send({ type: 'teleport_debug', x: EDGE.x, y: EDGE.y }); await sleep(400); }
  A.send({ type: '__e2e_give', items: { berry: 13 } });   // 저장 1회 유발(기준점을 만든다)
  await sleep(2600);
  const base = await savedPos(A.playerId);
  ok(!!base, 'ⓐ 기준점: central 에 좌표가 저장됐다', base ? `(${Math.round(base.x)},${Math.round(base.y)})` : 'X');
  await walk(A, 6, 1, 0.4);
  const walked = { ...A.pos };
  const drift = base ? Math.hypot(walked.x - base.x, walked.y - base.y) : 0;
  ok(drift > 200, 'ⓐ 전제: 걸어서 기준점에서 멀어졌다', `${Math.round(drift)}px`);
  ok(!!base && Math.floor(walked.x / CS) !== Math.floor(base.x / CS), 'ⓐ 전제: 걷는 동안 청크 선을 넘었다', base ? `x ${Math.round(base.x)} → ${Math.round(walked.x)}` : 'X');
  await sleep(2500);
  const afterCtl = await savedPos(A.playerId);
  const ctlMoved = (afterCtl && base) ? Math.hypot(afterCtl.x - base.x, afterCtl.y - base.y) : 0;
  ok(ctlMoved < 8, '★ⓐ **주기 저장이 없으면 걷기는 저장되지 않는다**(픽스처 결백 — 이 검사가 무언가를 잰다는 증명)',
    `central 이동 ${Math.round(ctlMoved)}px`);
  const tokenA = A.guestToken;
  A.close();
  await sleep(500);
  killAll();
  await sleep(1500);
  clean();

  // ── ⓑ 본군: 주기 저장 **켬** — 같은 걷기가 central 에 따라온다 ────────────────
  const _central2 = boot('central', 'central.js', { PORT: String(CPORT), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  // ★★[T349 2026-09-21] 기동 증인은 **아이의 입**이다(정본 `fixture-boot.waitUp` · T344).
  //   포트 응답(`waitHttp(/zones)`)은 증인이 아니었다 — 앞 판 central 이 포트를 쥔 채면 새 central 은
  //   `EADDRINUSE` 로 즉시 죽는데 `waitHttp` 는 **앞 판의 central** 에게 200 을 받아 "떴다"고 답한다.
  //   ⚠**듣기는 여기서 시작한다**(`await` 는 아래 `ok` 자리에서) — 아이가 표식을 찍는 것은 ~120ms 뒤라
  //     그 사이 다른 `await` 를 지나면 줄을 놓친다. 띄운 **그 틱에** 귀를 붙인다.
  const _upP2 = FB.waitUp(_central2, /central server up on/, { name: 'central' });
  const _up2 = await _upP2;
  ok(_up2.ok, 'central 재기동', _up2.ok ? `${_up2.ms}ms · 아이가 제 입으로 말했다` : _up2.why);
  zone = bootZone({ SAVE_INTERVAL_MS: '4000' });
  ok((await zone.__up).ok, 'zone 기동(본군 — 주기 저장 4초)');
  await sleep(2000);
  const B = openSession(null);
  await B.ready;
  ok(await waitWelcome(B), 'ⓑ 입장');
  B.send({ type: '__e2e_give', items: { berry: 21 } });
  await sleep(2600);
  const base2 = await savedPos(B.playerId);
  await walk(B, 8, 1, 0.4);                       // 주기(4초)를 여러 번 지나도록 충분히
  const walked2 = { ...B.pos };
  await sleep(5000);                              // 마지막 주기 + fire-and-forget 착지
  const after2 = await savedPos(B.playerId);
  const d2 = (after2) ? Math.hypot(after2.x - walked2.x, after2.y - walked2.y) : Infinity;
  const moved2 = (after2 && base2) ? Math.hypot(after2.x - base2.x, after2.y - base2.y) : 0;
  ok(moved2 > 200, '★ⓑ 주기 저장이 켜지면 central 좌표가 **따라온다**', `기준점에서 ${Math.round(moved2)}px 이동`);
  ok(d2 < 400, 'ⓑ 저장된 좌표가 실제 몸 근처다(마지막 주기 이내)', `몸과 ${Math.round(d2)}px`);
  const tokenB = B.guestToken, pidB = B.playerId;

  // ── ⓒ ★크래시 복원 — **graceful close 없이** SIGKILL 하고 재기동 ──────────────
  //   종료 플러시(ws close 핸들러)를 타면 이 검사는 주기 저장이 아니라 종료 저장을 재는 것이 된다.
  //   그래서 소켓을 **닫지 않고** 서버 프로세스를 그냥 죽인다.
  await walk(B, 6, -1, 0.5);
  const beforeCrash = { ...B.pos };
  await sleep(5000);                              // 주기 저장이 이 자리를 담을 시간
  const savedAtCrash = await savedPos(pidB);
  // ★소켓을 닫지 않는다 — zone 프로세스만 죽인다(SIGKILL: 종료 훅 없음)
  for (const p of procs) { if (p !== procs[0]) { try { p.kill('SIGKILL'); } catch (e) {} } }
  await sleep(2000);
  ok(!!savedAtCrash, 'ⓒ 전제: 크래시 직전 central 에 좌표가 있다', savedAtCrash ? `(${Math.round(savedAtCrash.x)},${Math.round(savedAtCrash.y)})` : 'X');
  const lag = savedAtCrash ? Math.hypot(savedAtCrash.x - beforeCrash.x, savedAtCrash.y - beforeCrash.y) : Infinity;
  ok(lag < 400, 'ⓒ 크래시 직전 저장본이 실제 자리와 가깝다(주기 이내)', `${Math.round(lag)}px`);

  procs.length = 1;                               // central 만 남긴다
  zone = bootZone({ SAVE_INTERVAL_MS: '4000' });
  ok((await zone.__up).ok, 'ⓒ zone 재기동(크래시 후)');
  await sleep(2500);
  const C = openSession(tokenB);
  await C.ready;
  ok(await waitWelcome(C), 'ⓒ 같은 토큰으로 재접속');
  ok(C.playerId === pidB, 'ⓒ 같은 영속 신원');
  const dC = C.pos ? Math.hypot(C.pos.x - beforeCrash.x, C.pos.y - beforeCrash.y) : Infinity;
  ok(dC < 400, '★★ⓒ **크래시를 넘어 걷던 자리 근처에서 되살아난다**(주기 저장의 목적)',
    `크래시 직전 자리와 ${Math.round(dC)}px`);

  // ── ⓓ 승계된 몸이 낡은 좌표로 덮이지 않는다(B-6 규칙과의 정합) ───────────────
  //   같은 신원으로 겹쳐 접속해 몸을 승계시키고, 새 세션으로 걸은 뒤 주기 저장이 돌게 둔다.
  //   저장본은 **새 자리**여야 한다 — 옛 세션이 뒷문으로 낡은 좌표를 쓰면 이 검사가 잡는다.
  await walk(C, 4, 1, -0.6);
  const beforeTakeover = { ...C.pos };
  const D = openSession(tokenB);                  // ★C 를 닫지 않는다 → 승계
  await D.ready;
  ok(await waitWelcome(D), 'ⓓ 겹친 재접속(승계)');
  const dTake = D.pos ? Math.hypot(D.pos.x - beforeTakeover.x, D.pos.y - beforeTakeover.y) : Infinity;
  ok(dTake < 64, 'ⓓ 전제: 몸을 승계했다(B-6)', `${Math.round(dTake)}px`);
  await walk(D, 5, 0.5, 1);
  const afterNew = { ...D.pos };
  await sleep(6000);                              // 주기 저장이 여러 번 지나도록
  const savedFinal = await savedPos(pidB);
  const dNew = savedFinal ? Math.hypot(savedFinal.x - afterNew.x, savedFinal.y - afterNew.y) : Infinity;
  const dOld = savedFinal ? Math.hypot(savedFinal.x - beforeTakeover.x, savedFinal.y - beforeTakeover.y) : 0;
  ok(dNew < 400 && dNew < dOld, '★ⓓ 저장본은 **새 세션의 자리**다(밀려난 세션이 낡은 좌표로 덮지 않는다)',
    `새 자리와 ${Math.round(dNew)}px · 승계 전 자리와 ${Math.round(dOld)}px`);

  D.close(); C.close();
  await sleep(500);
  killAll();
  console.log(`\n=== ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===\n`);
  clean();
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('하네스 실패:', e); killAll(); process.exit(1); });
