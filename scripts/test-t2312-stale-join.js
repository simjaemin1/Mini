#!/usr/bin/env node
// @regress
// @bait 1
// === scripts/test-t2312-stale-join.js — 버린 소켓의 늦은 join 이 산 세션을 쫓아내지 않는다 (T2312 ② · T2304 5절 "다른 곳에서 로그인" 튕김) ==========
// ★왜 [지시 T2312 ②] 바쁜 상자에서 클라 지킴이가 늦은 welcome 소켓을 버리고(WS 1006) 같은 신원으로 다시 붙는데, 존 join 은 비동기(central 신원 · `_t940BeforeLoad` …)
//   뒤에 B-6 "동일 zone 중복 차단" 갈음을 하며 들어오는 소켓이 아직 열렸는지 안 봤다 — 버린 소켓의 join 이 새 것보다 늦게 끝나면 **산 소켓을 쫓아냈다**(kicked duplicate_login).
// 어떻게(박은 ms 0 · 사건에 묶음): zone ↔ central 사이에 얇은 중계를 끼워 무장한 뒤 첫 `POST /guest`(버릴 소켓 A 의 신원 읽기) 하나만 붙든다.
//   A 를 닫고 → 같은 토큰으로 B 를 연다(B 의 /guest 는 그대로 지나감) → B 가 welcome + tick 을 받은 **뒤에** 붙든 A 의 /guest 를 푼다 → A 의 join 이 끝까지 간다.
//   ① 전제: B 가 들어왔다 · A 의 신원 읽기를 실제로 붙들었다가 B 뒤에 풀었다
//   ② ★B 가 쫓겨나지 않는다(kicked 0) · ③ B 가 푼 뒤에도 틱을 받는다(산 세션) · ④ 존에 그 신원의 몸이 하나(닫힌 소켓 껍데기 0 · /health 의 사람 수)
// 미끼(파일 안 · 사본은 server/ 안에 짓고 끝에 지움): ㉠ 닫힌 소켓 멈춤 줄을 뺀 zone 사본 → ② 빨강.
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path');
const fs = require('fs');
const http = require('http');
const { spawn } = require('child_process');
const FB = require('./fixture-boot');
const LB = require('./lib-bait');
const WS = require(path.join(__dirname, '..', 'node_modules', 'ws'));
const ROOT = path.join(__dirname, '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };

const procs = [];
function boot(name, file, env) {
  const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] });
  p._name = name; p._out = ''; p._err = '';
  p.stdout.on('data', (b) => { p._out = (p._out + String(b)).slice(-200000); });
  p.stderr.on('data', (b) => { p._err = (p._err + String(b)).slice(-4000); });
  procs.push(p); return p;
}
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
const _baitFiles = [];
process.on('exit', () => { for (const f of _baitFiles) { try { fs.unlinkSync(f); } catch (e) {} } });

function openSession(port, token) {
  const s = { ws: new WS(`ws://localhost:${port}` + (token ? `?guest_token=${encodeURIComponent(token)}` : '')), pid: null, playerId: null, guestToken: null, welcomed: false, ticks: 0, kicked: null };
  s.ws.on('message', (d) => {
    let m; try { m = JSON.parse(d.toString()); } catch (e) { return; }
    if (m.type === 'welcome') { s.welcomed = true; s.pid = m.pid; s.playerId = m.playerId || null; s.guestToken = m.guestToken || null; }
    else if (m.type === 'tick' && s.pid) { if ((m.players || []).some((p) => p.pid === s.pid)) s.ticks++; }
    else if (m.type === 'kicked') s.kicked = m.reason || 'kicked';
  });
  s.ws.on('error', () => {});
  s.ready = new Promise((res) => { s.ws.on('open', res); s.ws.on('close', res); });
  s.close = () => { try { s.ws.close(); } catch (e) {} };
  return s;
}
const until = async (f, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (f()) return true; await sleep(50); } return false; };

async function run(key, zoneFile) {
  const out = { pre: false, kicked: null, ticksAfter: 0, bodies: null, staleLog: false, why: '' };
  const base = require('./lib-port').ports(3, key);
  const cP = base, zP = base + 1, pP = base + 2;
  const cdb = `/tmp/t2312j-c-${process.pid}-${key}.db`, zdb = `/tmp/t2312j-z-${process.pid}-${key}.db`;
  const dbs = [cdb, zdb].flatMap((f) => [f, f + '-wal', f + '-shm']);
  for (const f of dbs) { try { fs.unlinkSync(f); } catch (e) {} }
  // 중계 — 무장하면 첫 POST /guest 하나만 붙든다(풀기는 하네스가 사건 뒤에)
  const st = { armed: false, held: null, heldN: 0 };
  const px = http.createServer((rq, rs) => {
    const chunks = [];
    rq.on('data', (c) => chunks.push(c));
    rq.on('end', () => {
      const go = () => {
        const u = http.request({ host: '127.0.0.1', port: cP, path: rq.url, method: rq.method, headers: rq.headers }, (r2) => { rs.writeHead(r2.statusCode, r2.headers); r2.pipe(rs); });
        u.on('error', () => { try { rs.writeHead(502); rs.end(); } catch (e) {} });
        u.end(Buffer.concat(chunks));
      };
      if (st.armed && rq.method === 'POST' && rq.url === '/guest') { st.armed = false; st.held = go; st.heldN++; } else go();
    });
  });
  await new Promise((r) => px.listen(pP, '127.0.0.1', r));
  const mine = [];
  const kill = () => { for (const p of mine) { try { p.kill('SIGKILL'); } catch (e) {} } try { px.close(); } catch (e) {} for (const f of dbs) { try { fs.unlinkSync(f); } catch (e) {} } };
  const c = boot('central', 'central.js', { PORT: String(cP), DB_PATH: cdb, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }); mine.push(c);
  const _cu = FB.waitUp(c, /central server up on/, { name: 'central' });
  const z = boot('zone', zoneFile, { PORT: String(zP), ZONE_ID: 'hanbando', DB_PATH: zdb, CENTRAL_HOST: 'localhost', CENTRAL_PORT: String(pP), CENTRAL_URL: `http://localhost:${pP}`,
    ENABLE_VILLAGES: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', E2E_GIVE: '1' }); mine.push(z);
  const _zu = FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 300000 });
  if (!(await _cu).ok || !(await _zu).ok) { out.why = '기동 실패 ' + (z._err || c._err).slice(-200); kill(); return out; }
  // 0. 신원 하나 — 토큰을 받고 닫는다
  const S0 = openSession(zP, null); await S0.ready;
  await until(() => S0.welcomed && S0.ticks > 0);
  const token = S0.guestToken, playerId = S0.playerId;
  S0.close();
  await until(() => /\] - .*total=\d+/.test(z._out), 10000);
  // 1. 무장 → A(버릴 소켓)의 신원 읽기가 붙들림 → A 를 닫음
  st.armed = true;
  const A = openSession(zP, token); await A.ready;
  await until(() => st.held != null, 10000);
  A.close();
  await until(() => A.ws.readyState === 3, 5000);
  // 2. B(산 소켓) — 들어와 틱을 받을 때까지
  const B = openSession(zP, token); await B.ready;
  const inB = await until(() => B.welcomed && B.ticks > 2);
  out.pre = !!token && !!playerId && st.heldN === 1 && inB && !A.welcomed;
  // 3. 이제 A 의 신원 읽기를 푼다 → A 의 join 이 끝까지 감(옛 코드 = 여기서 B 를 갈음)
  const t0 = B.ticks;
  if (st.held) st.held();
  await until(() => /동일 zone 중복 차단|닫힌 소켓 join 멈춤/.test(z._out), 8000);
  await sleep(2500);
  out.kicked = B.kicked;
  out.ticksAfter = B.ticks - t0;
  out.staleLog = /닫힌 소켓 join 멈춤/.test(z._out);
  out.dupLog = /동일 zone 중복 차단/.test(z._out);
  try { const h = await (await fetch(`http://localhost:${zP}/health`, { signal: AbortSignal.timeout(5000) })).json(); out.bodies = h.humans != null ? h.humans : null; } catch (e) {}
  out.why = `B kicked=${out.kicked || '없음'} · 푼 뒤 B 틱 ${out.ticksAfter} · 존 사람 ${out.bodies} · 멈춤 줄 ${out.staleLog} · 갈음 줄 ${out.dupLog}`;
  B.close(); kill();
  return out;
}

(async () => {
  console.log('\n=== T2312 ② 버린 소켓의 늦은 join 이 산 세션을 안 쫓는다 ===');
  const R = await run(36100, 'zone.js');
  ok(R.pre, '① 전제 — A 의 신원 읽기를 붙든 채 A 를 닫고 B 가 들어와 틱을 받음', R.why);
  ok(R.pre && !R.kicked, '★② B(산 세션)가 쫓겨나지 않는다(kicked duplicate_login 0)', R.why);
  ok(R.pre && R.ticksAfter > 10, '③ 푼 뒤에도 B 가 틱을 받는다', `틱 ${R.ticksAfter}`);
  ok(R.pre && R.staleLog && !R.dupLog, '③′ 존은 닫힌 소켓의 join 을 멈췄다(갈음 0)', R.why);
  ok(R.pre && (R.bodies == null || R.bodies === 1), '④ 존의 사람 = 1(닫힌 소켓 껍데기 0)', `/health ${R.bodies}`);
  // 미끼 ㉠ — 멈춤 줄을 뺀 사본
  const SRC = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8');
  const B1 = LB.swap(SRC, "    if (ws.readyState !== 1) { console.log(`[${ZONE_ID}] 닫힌 소켓 join 멈춤(갈음 안 함): ${name}`); return; }\n", '');
  const f1 = `_bait_t2312j_${process.pid}.js`; fs.writeFileSync(path.join(ROOT, 'server', f1), B1.src); _baitFiles.push(path.join(ROOT, 'server', f1));
  const RB = await run(36110, f1);
  ok(B1.n === 1 && RB.pre && !!RB.kicked, '미끼 ㉠ 멈춤 줄 뺀 사본 → ② 빨강(B 가 쫓겨남)', `바꾼 자리 ${B1.n} · ${RB.why}`);
  console.log(`\n=== ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===\n`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('예외:', e); process.exit(1); });
