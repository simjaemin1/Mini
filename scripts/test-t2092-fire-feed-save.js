#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 1
// === scripts/test-t2092-fire-feed-save.js — 불에 땔감을 넣고 곧 강제 종료(SIGKILL)해도 땔감이 둘로 안 는다(T2092 덧 · T2088 두 배 · 2026-12-12) =========
//
// ★왜: `doFireFeed`(손잡이 `T1565_FIRE_FUEL` 켬 갈래)는 불 행(존 DB · 동기)만 바로 쓰고 가방은 안 써서, 다음 저장(다른 일 · 30초 주기 · 종료) 전에
//   존이 죽으면 다시 뜬 뒤 통나무가 불 안에도 가방에도 있었다(T2088 봇 K5 판 · 가방 4 ↔ 불 안 pine_log 1). 다른 일(짓기 · 상자 · 심기 · 버리기)처럼
//   넣은 자리에서 `savePlayer` 를 부른다(한 줄 · 끔 = 이 함수가 첫 줄에서 돌아가 무동작).
// 지키는 것(central + 존 하나 · 존은 새 세계 · 계정 이름/비밀번호 소켓 접속 = 운영 길):
//   ① 글자 — `doFireFeed` 가 소비(`consumeItem`) 뒤 `savePlayer` 를 부른다 · 그 줄 한 곳
//   ② 판 — 모닥불 짓기 → 소나무 통나무 하나 넣기 → 5초 뒤 존만 SIGKILL → 같은 DB 로 다시 띄워 다시 접속 →
//      가방 pine_log 3(넣기 전 4) · 존 DB 모닥불 행 땔감 덩이에 pine_log 1 · 다시 뜬 존 uncaughtException 0
//   ③ 미끼(훅이 글자 한 자리만 바꿔 싣는다): 고친 줄을 빼면 ② 가방이 4(= 두 배) ⇒ 빨강(바꾼 자리 zone.js `doFireFeed` 한 곳)
// 실행: node scripts/test-t2092-fire-feed-save.js   (central + 존 두 쌍 나란히 · 약 3 ~ 5분)
'use strict';
const path = require('path'), fs = require('fs');
const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) pass++; else fail++; console.log(`  ${c ? '✓' : '✗'} ${m}${d !== undefined ? '  ' + d : ''}`); };
const FIX = '  if (canPersist(player)) savePlayer(player);   // ★[T2092 · T2088 두 배]';
const ZF = path.join(ROOT, 'server', 'zone.js');

console.log('\n=== T2092 불 땔감 넣고 강제 종료(가방 바로 저장) ===');
console.log('\n① 글자');
const Z = fs.readFileSync(ZF, 'utf8');
{
  const a = Z.indexOf('function doFireFeed('), b = Z.indexOf('\nfunction ', a + 10), seg = Z.slice(a, b);
  ok(a > 0 && seg.includes(FIX) && seg.indexOf('consumeItem(player, key, 1)') < seg.indexOf(FIX), '`doFireFeed` 가 소비 뒤 `savePlayer` 를 부른다');
  ok(Z.split(FIX).length === 2, '미끼 자리 한 곳');
}

const TMP = require('./lib-tmp').dir('t2092');
const WebSocket = require(path.join(ROOT, 'node_modules', 'ws'));
const FB = require('./fixture-boot');
const { DatabaseSync } = require('node:sqlite');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(f, ms) { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = f(); if (v) return v; await sleep(150); } return f(); }
const HOOK = path.join(TMP, 'hook.js');
fs.writeFileSync(HOOK, `'use strict';
const M = require('module'), oc = M.prototype._compile, ZF = ${JSON.stringify(ZF)};
if (process.env.T2092_BAIT === '1') M.prototype._compile = function (s, f) { if (f === ZF) { const n = s.split(${JSON.stringify(FIX)}).length - 1; if (n !== 1) { console.log('T2092H bait n=' + n); process.exit(3); } s = s.replace(${JSON.stringify(FIX)}, '  //'); console.log('T2092H bait on'); } return oc.call(this, s, f); };
`);
const INV = 'item_campfire:1,pine_log:4';
const OFFS = [[0, 64], [64, 0], [-64, 0], [0, -64], [64, 64], [-64, 64], [64, -64], [-64, -64]];

function connect(zP) {
  return new Promise((resolve, reject) => {
    const q = new URLSearchParams({ username: 'botT2092', password: 'pw2092pw', color: '#a05a20' });
    const ws = new WebSocket(`ws://localhost:${zP}/?${q}`);
    const C = { ws, me: null, inv: {}, notices: [], added: [] };
    const to = setTimeout(() => reject(new Error('접속 시간초과')), 90000);
    ws.on('message', (raw) => {
      let m; try { m = JSON.parse(String(raw)); } catch (e) { return; }
      if (m.type === 'welcome') { const sf = m.self || m; C.me = { x: sf.x, y: sf.y }; if (m.inventory) C.inv = Object.assign({}, m.inventory); clearTimeout(to); setTimeout(() => resolve(C), 2500); }
      else if (m.type === 'notice') C.notices.push(String(m.text || ''));
      else if (m.type === 'inventory') C.inv = Object.assign({}, m.inventory || {});
      else if (m.type === 'building_added' && m.building) C.added.push(m.building);
    });
    ws.on('error', (e) => { clearTimeout(to); reject(e); });
    C.beat = setInterval(() => { try { if (ws.readyState === 1) ws.send(JSON.stringify({ type: 'ping' })); } catch (e) {} }, 2000);
  });
}
const send = (C, o) => { try { C.ws.send(JSON.stringify(o)); } catch (e) {} };
const close = (C) => { try { clearInterval(C.beat); C.ws.close(); } catch (e) {} };

async function arm(name, base, bait) {
  const cP = base, zP = base + 1, CDB = path.join(TMP, name + '-c.db'), ZDB = path.join(TMP, name + '-z.db'), procs = [];
  const boot = (file, env, tag) => { const lf = fs.openSync(path.join(TMP, name + '-' + tag + '.log'), 'w'); const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); p.stdout.on('data', (d) => fs.writeSync(lf, d)); p.stderr.on('data', (d) => fs.writeSync(lf, d)); procs.push(p); return p; };
  const ZENV = { PORT: String(zP), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_HOST: 'localhost', CENTRAL_PORT: String(cP), CENTRAL_URL: `http://localhost:${cP}`, ZONE_TEST_INV: INV, T1565_FIRE_FUEL: '1', SAVE_INTERVAL_MS: '3600000',   // ★[T2438] 주기 저장(30초)이 넣기 ~ 강제 종료 5초 창에 끼면 고친 줄 없이도 가방이 저장돼 미끼가 초록이 된다(CI 두 번) — 이 판은 바로 저장만 잰다
    NODE_OPTIONS: ((process.env.NODE_OPTIONS || '') + ' --require ' + HOOK).trim(), ...(bait ? { T2092_BAIT: '1' } : {}) };
  const R = { name, err: null };
  try {
    const c = boot('central.js', { PORT: String(cP), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }, 'central');
    const cu = await FB.waitUp(c, /central server up on/, { name: 'central' }); if (!cu.ok) throw new Error('central ' + cu.why);
    let z = boot('zone.js', ZENV, 'z1');
    const zu = await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 600000 }); if (!zu.ok) throw new Error('zone ' + zu.why);
    await sleep(3000);
    let C = await connect(zP); R.bag0 = +(C.inv.pine_log || 0);
    //   나는 자리는 마을 바닥 곁이라 빈 칸이 없다 — 남쪽으로 몇 걸음(약 300px) 걸은 뒤 다시 접속해 제 자리를 읽는다(넣기 앞이라 저장과 무관)
    //   간 곳 = T2088 봇이 풀을 캔 빈 들(31280, 60976 · 새 세계 시드는 늘 같다)
    const TX = 31280, TY = 60976; let q = 0;
    for (let leg = 0; leg < 8; leg++) {
      const d = Math.hypot(TX - C.me.x, TY - C.me.y); if (d < 40) break;
      const n = Math.min(450, Math.ceil(d / (64 / 30 * 0.4)));
      for (let i = 0; i < n; i++) { send(C, { type: 'input', seq: ++q, vx: (TX - C.me.x) / d, vy: (TY - C.me.y) / d }); await sleep(1000 / 30); }
      for (let i = 0; i < 20; i++) { send(C, { type: 'input', seq: ++q, vx: 0, vy: 0 }); await sleep(1000 / 30); }
      await sleep(800); close(C); await sleep(2500); C = await connect(zP);
    }
    R.walked = C.me;
    let fire = null;
    for (const [dx, dy] of OFFS) {
      const a0 = C.added.length, n0 = C.notices.length;
      send(C, { type: 'place_building', itemType: 'item_campfire', floor: 0, atX: Math.round(C.me.x + dx), atY: Math.round(C.me.y + dy) });
      await waitFor(() => C.added.slice(a0).some((o) => o.type === 'campfire') || C.notices.length > n0, 8000);
      fire = C.added.slice(a0).find((o) => o.type === 'campfire'); if (fire) break;
    }
    if (!fire) throw new Error('모닥불을 못 지음 ' + C.notices.slice(-3).join(' | '));
    const n0 = C.notices.length; send(C, { type: 'fire_feed', id: fire.id, item: 'pine_log' });
    await waitFor(() => C.notices.slice(n0).some((t) => /넣었습니다/.test(t)), 8000);
    R.fed = C.notices.slice(n0).some((t) => /넣었습니다/.test(t)); R.bag1 = +(C.inv.pine_log || 0); R.baitOn = /T2092H bait on/.test(fs.readFileSync(path.join(TMP, name + '-z1.log'), 'utf8'));
    await sleep(5000);
    z.kill('SIGKILL'); await new Promise((r) => z.on('exit', r)); close(C);
    await sleep(1500);
    z = boot('zone.js', ZENV, 'z2');
    const zu2 = await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 600000 }); if (!zu2.ok) throw new Error('zone 다시 ' + zu2.why);
    await sleep(3000);
    C = await connect(zP); R.bag2 = +(C.inv.pine_log || 0); close(C);
    const d = new DatabaseSync(ZDB, { readOnly: true });
    try { const row = d.prepare('SELECT data FROM buildings WHERE owner_id = ? AND type = ?').all('botT2092', 'campfire')[0]; const fd = row ? JSON.parse(row.data || '{}').fire : null; R.lumps = fd && Array.isArray(fd.lumps) ? fd.lumps.filter((l) => l[0] === 'pine_log').length : null; } finally { d.close(); }
    R.unc = (fs.readFileSync(path.join(TMP, name + '-z2.log'), 'utf8').match(/uncaughtException/g) || []).length;
    z.kill('SIGTERM'); await sleep(2000);
  } catch (e) { R.err = String(e && e.message || e); }
  for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} }
  return R;
}
(async () => {
  console.log('\n② 판(짓기 → 통나무 넣기 → 5초 뒤 SIGKILL → 다시 띄움) · ③ 미끼 나란히');
  const PB = require('./lib-port').ports(4, 41960);
  const [F, B] = await Promise.all([arm('fix', PB, false), arm('bait', PB + 2, true)]);
  const brief = (X) => `(자리 ${X.walked ? Math.round(X.walked.x) + "," + Math.round(X.walked.y) : "-"} · 가방 ${X.bag0} → 넣은 뒤 ${X.bag1} → 다시 뜬 뒤 ${X.bag2} · 불 안 pine_log ${X.lumps} · uncaught ${X.unc}${X.err ? ' · 오류 ' + X.err : ''})`;
  ok(!F.err && F.fed && F.bag0 === 4 && F.bag1 === 3, '모닥불을 짓고 통나무 하나를 넣었다(가방 4 → 3)', brief(F));
  ok(!F.err && F.bag2 === 3 && F.lumps === 1, '5초 뒤 SIGKILL 하고 다시 떠도 가방 3 · 불 안 통나무 1(두 배 0)', brief(F));
  ok(!F.err && F.unc === 0, '다시 뜬 존 uncaughtException 0', brief(F));
  console.log('\n③ 미끼');
  ok(!B.err && B.baitOn && B.fed && B.lumps === 1 && B.bag2 === 4, '미끼 고친 줄을 뺌 ⇒ 다시 뜬 가방 4 · 불 안 통나무 1 = 두 배(바꾼 자리 zone.js doFireFeed 한 곳)', brief(B));
  console.log(`\n=== T2092: 통과 ${pass} · 실패 ${fail} ===`);
  process.exit(fail ? 1 : 0);
})();
