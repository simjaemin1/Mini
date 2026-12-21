#!/usr/bin/env node
// @regress
// @bait 1
// === scripts/test-t2329-ghost-hand.js — 밀려난 소켓에 밀려 있던 손짓이 산 세션의 가방을 안 비운다 (T2329) ==========
// ★왜: 서버가 수십 초 멈추면 클라 지킴이가 소켓을 버리고 같은 신원으로 다시 붙는다(B-6 "몸 승계" — 새 몸이 옛 몸의 가방 물건을 그대로 이어받음).
//   버린 소켓에 밀려 있던 압축 쪽지는 하나씩 풀려 승계 **뒤에도** 온다 — 옛 몸이 그 「먹기」를 먹으면 함께 쓰는 가방에서 물건이 빠지고
//   허기 · 알림 · 가방 쪽지는 버린 소켓으로 간다 ⇒ 산 화면은 「가방의 구운 붕어를 드십시오」 · 서버는 "모자랍니다"(허기 0 까지 · T2327 판 f2 어촌1).
// 어떻게(박은 ms 0 · 사건에 묶음):
//   ㉮ 사건 판 — A 에 구운 붕어 하나 → 같은 토큰으로 B → A 가 `kicked` 를 받은 그 순간(승계 뒤 · 서버가 A 를 닫기 전) A 로 「먹기」 → B 는 승계 때 받은 가방 그대로 먹을 수 있어야 한다
//   ㉯ 멈춤 판 — 서버를 SIGSTOP 으로 세우고 A 로 걸음 쪽지 여럿 + 「먹기」 · A 닫고 B 를 연 뒤 SIGCONT → B 가 본 가방에 붕어가 있으면 B 의 「먹기」가 먹힌다(판의 꼴 그대로)
// 미끼(파일 안): ㉠ 몸이 존에 없으면 쪽지를 안 받는 줄을 뺀 zone 사본 → ㉮ 빨강.
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const FB = require('./fixture-boot');
const LB = require('./lib-bait');
const WS = require(path.join(__dirname, '..', 'node_modules', 'ws'));
const ROOT = path.join(__dirname, '..');
const FISH = 'grilled_crucian';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };

const procs = [], tmp = [];
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } for (const f of tmp) { try { fs.unlinkSync(f); } catch (e) {} } });
function boot(file, env) {
  const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] });
  p._out = ''; p._err = '';
  p.stdout.on('data', (b) => { p._out = (p._out + String(b)).slice(-200000); });
  p.stderr.on('data', (b) => { p._err = (p._err + String(b)).slice(-4000); });
  procs.push(p); return p;
}
const until = async (f, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (f()) return true; await sleep(20); } return false; };

function openSession(port, token) {   // 압축 문턱 0 — 브라우저는 협상되면 작은 쪽지도 다 압축한다
  const s = { ws: new WS(`ws://localhost:${port}` + (token ? `?guest_token=${encodeURIComponent(token)}` : ''), { perMessageDeflate: { threshold: 0 } }),
    token: null, inv: null, welInv: null, hunger: null, notices: [], ate: 0, onKicked: null, kicked: false };
  s.ws.on('message', (d) => {
    let m; try { m = JSON.parse(d.toString()); } catch (e) { return; }
    if (m.type === 'welcome') { s.token = m.guestToken || token; s.inv = m.inventory || {}; s.welInv = Object.assign({}, s.inv); }
    else if (m.type === 'inventory') s.inv = m.inventory || {};
    else if (m.type === 'gauges') { if (typeof m.hunger === 'number') s.hunger = m.hunger; if (m.ate) s.ate++; }
    else if (m.type === 'notice') s.notices.push(String(m.text));
    else if (m.type === 'kicked') { s.kicked = true; if (s.onKicked) s.onKicked(); }
  });
  s.ws.on('error', () => {});
  s.send = (o) => { try { s.ws.send(JSON.stringify(o)); } catch (e) {} };
  s.open = new Promise((res) => { s.ws.on('open', res); s.ws.on('close', res); });
  return s;
}
const nFish = (s) => (s.inv && s.inv[FISH]) || 0;
async function setup(zP) {   // 새 손님 + 구운 붕어 하나 · 허기 50
  const A = openSession(zP, null); await A.open;
  await until(() => A.token);
  A.send({ type: '__e2e_body', hunger: 50, thirst: 90, cold: 0 });
  A.send({ type: '__e2e_give', items: { [FISH]: 1 } });
  await until(() => nFish(A) === 1 && A.hunger != null);
  return A;
}
async function tryEat(B) {   // B 화면의 가방대로 「먹기」 — 먹혔나 · "모자랍니다"인가
  const saw = nFish(B), a0 = B.ate, n0 = B.notices.length;
  B.send({ type: 'eat', item: FISH });
  await until(() => B.ate > a0 || B.notices.slice(n0).some((t) => /모자랍/.test(t)), 8000);
  return { saw, ate: B.ate > a0, short: B.notices.slice(n0).some((t) => /모자랍/.test(t)), left: nFish(B) };
}

async function run(key, zoneFile, stalls) {
  const out = { ev: null, st: [], why: '' };
  const cP = require('./lib-port').ports(2, key), zP = cP + 1;
  const cdb = `/tmp/t2329-c-${process.pid}-${key}.db`, zdb = `/tmp/t2329-z-${process.pid}-${key}.db`;
  tmp.push(...[cdb, zdb].flatMap((f) => [f, f + '-wal', f + '-shm']));
  const c = boot('central.js', { PORT: String(cP), DB_PATH: cdb, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  const cu = FB.waitUp(c, /central server up on/, { name: 'central' });
  const z = boot(zoneFile, { PORT: String(zP), ZONE_ID: 'hanbando', DB_PATH: zdb, CENTRAL_HOST: 'localhost', CENTRAL_PORT: String(cP), CENTRAL_URL: `http://localhost:${cP}`,
    ENABLE_VILLAGES: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', E2E_GIVE: '1' });
  const zu = FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 300000 });
  if (!(await cu).ok || !(await zu).ok) { out.why = '기동 실패 ' + (z._err || c._err).slice(-200); return out; }
  // ㉮ 사건 판
  {
    const A = await setup(zP);
    let sent = 0; A.onKicked = () => { A.send({ type: 'eat', item: FISH }); sent++; };
    const B = openSession(zP, A.token); await B.open;
    await until(() => B.welInv && A.kicked);
    await until(() => A.ws.readyState === 3, 10000);   // 서버가 A 를 닫음 = A 의 쪽지는 다 처리됨
    out.ev = Object.assign({ sent, kicked: A.kicked, ghostAte: A.ate, wel: B.welInv && B.welInv[FISH] }, await tryEat(B));
    B.ws.close();
  }
  // ㉯ 멈춤 판
  for (let i = 0; i < stalls; i++) {
    const A = await setup(zP);
    z.kill('SIGSTOP');
    for (let k = 0; k < 600; k++) A.send({ type: 'input', vx: 0, vy: 0, seq: k + 1 });
    A.send({ type: 'eat', item: FISH });
    A.ws.close();
    const B = openSession(zP, A.token);
    await until(() => A.ws._socket == null || A.ws._socket.writableLength === 0, 5000);
    await sleep(300);
    z.kill('SIGCONT');
    await B.open; await until(() => B.welInv);
    await sleep(1500);
    const r = { wel: B.welInv && B.welInv[FISH], hunger: B.hunger };
    out.st.push(nFish(B) > 0 ? Object.assign(r, await tryEat(B)) : r);
    B.ws.close(); await until(() => B.ws.readyState === 3, 5000);
  }
  out.takeover = (z._out.match(/몸 승계/g) || []).length;
  for (const p of [z, c]) p.kill('SIGKILL');
  return out;
}

(async () => {
  console.log('\n=== T2329 밀려난 소켓의 손짓은 산 세션의 가방을 안 건드린다 ===');
  const ZONE = process.env.T2329_ZONE || 'zone.js';   // 계측용 — 다른 zone 사본으로 돌리기
  const SRC = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8');
  const B1 = LB.swap(SRC, '  if (players.get(player.pid) !== player) return;   // ★[T2329]', '  // (미끼)');
  const f1 = `_bait_t2329_${process.pid}.js`; fs.writeFileSync(path.join(ROOT, 'server', f1), B1.src); tmp.push(path.join(ROOT, 'server', f1));
  const [R, X] = await Promise.all([run(36200, ZONE, 3), run(36210, f1, 0)]);
  const E = R.ev || {}, J = JSON.stringify;
  ok(E.kicked && E.sent === 1 && E.wel === 1, '㉮ 전제 — B 가 구운 붕어 하나를 이어받고 A 는 밀려난 뒤 「먹기」를 보냄', R.why || J(E));
  ok(E.ghostAte === 0, '㉮ 밀려난 소켓의 「먹기」는 아무것도 안 먹는다', `옛 몸 먹음 ${E.ghostAte}`);
  ok(E.saw === 1 && E.ate && !E.short && E.left === 0, '★㉮ B 화면의 구운 붕어가 먹힌다("모자랍니다" 0)', J(E));
  ok(R.st.length === 3 && R.st.every((r) => !r.short && (r.saw ? r.ate : true)), '★㉯ 서버 멈춤 뒤 다시 붙은 화면의 가방 = 서버 가방', J(R.st));
  const Y = X.ev || {};
  ok(B1.n === 1 && Y.wel === 1 && Y.short && !Y.ate, '미끼 ㉠ 그 줄을 뺀 사본 → ㉮ 빨강(화면엔 붕어 · 서버는 "모자랍니다")', `바꾼 자리 ${B1.n} · ${X.why || J(Y)}`);
  console.log(`\n=== ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===\n`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('예외:', e); process.exit(1); });
