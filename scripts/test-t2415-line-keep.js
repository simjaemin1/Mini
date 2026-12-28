#!/usr/bin/env node
// @regress
// @bait 4
// === scripts/test-t2415-line-keep.js — 끊겼다 다시 붙으면 서버의 줄과 화면의 찌가 같다 (T2415) ==========
// ★왜: 몸 승계(B-6)가 던져 둔 줄(`player._fish`)만 안 옮겼고 화면은 `fish_state idle` 에만 찌를 지웠다 ⇒ 찌는 떠 있는데 입질이 영영 안 왔다
//   (T2409 겨울 임업1 — 줄을 던진 바로 뒤 존이 12초 멎어 다시 붙음 · 48분).
// 어떻게: 진짜 central · 존에 날것 소켓으로 붙는다. 화면 찌는 `30-n-net.js` 의 **그 글자**(welcome 의 찌 줄 · `fish_state` 갈래)를 잘라 받은 쪽지를 차례로 먹여 센다.
//   ① 기다리는 줄 — 던짐 → 같은 열쇠로 다시 붙음 → 찌 같은 자리 · 입질이 새 화면에 옴 · 채면 한 번 낚임(던짐 1 · 낚싯대 −1 · 더 안 낚임)
//   ② 문 줄 — 입질 뒤 다시 붙음 → 새 화면도 문 찌 · 채면 낚임
//   ③ 끊긴 사이 지난 줄 — 존을 세워(SIGSTOP) 무는 때 · 채는 창을 넘기고 다시 붙음(T2409 꼴) → 놓침 1 · 찌 없음 · 다시 던져짐
//   ④ 줄이 없으면 `fish_state` 0 · ⑤ 옛 소켓이 먼저 닫혀 몸이 나갔으면 줄도 없다 → 찌 없음 · 새로 던져짐
//   ⑥ 옮기는 셋(줄 · 놓친 때 · 던짐 셈)과 줄 상태 셋(기다림 · 문 것 · 싸움)의 쪽지 — 정본 함수 글자를 잘라 부른다
// 미끼(파일 안): ㉠ 승계가 줄을 안 옮김 → ① 빨강 · ㉡ welcome 뒤 줄 상태를 안 보냄 → ① 빨강 · ㉢ 화면이 welcome 에서 찌를 안 지움 → ③ ⑤ 빨강
//   · ㉣ [T2434] 채기의 답을 `idle` 에서 끊어 읽음(옛 자) → 낚인 채기가 0 마리로 읽힘. 서버는 `idle → inventory → fish_catch → notice` 를 따로 보낸다 —
//     20 ms 마다 보는 눈이 `idle` 과 `fish_catch` 사이에 서면 가끔 빨강이었다. 지금은 모든 갈래가 맨 끝에 보내는 `notice`(채기의 답)까지 기다린다.
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const FB = require('./fixture-boot');
const LB = require('./lib-bait');
const WS = require(path.join(__dirname, '..', 'node_modules', 'ws'));
const ROOT = path.join(__dirname, '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const J = JSON.stringify;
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

// ── 화면 찌 — 클라 정본의 글자 그대로 ─────────────────────────────────────────
const NET = fs.readFileSync(path.join(ROOT, 'public', 'client', '30-n-net.js'), 'utf8');
const CLR = 'fishState = null; window.__fishState = null;';
function bobber(src) {   // 쪽지들을 차례로 먹인 뒤의 `fishState`
  const wel = src.split('\n').filter((l) => l.includes(CLR)).join('\n');   // welcome 의 찌 줄(옛 클라엔 없다)
  const a = src.indexOf("} else if (msg.type === 'fish_state') {"), b = src.indexOf("} else if (msg.type === 'fish_catch') {");
  if (a < 0 || b < a) throw new Error('클라 `fish_state` 갈래를 못 찾았다');
  const st = src.slice(a, b).replace('} else if', 'if') + '}';
  return new Function('msgs', `let fishState = null, needsRedraw; const window = {}, primaryZoneId = 0, conns = new Map();
    for (const msg of msgs) { if (msg.type === 'welcome') { ${wel}\n } ${st} } return fishState;`);
}
const bob = bobber(NET);

function open(port, token) {
  const s = { ws: new WS(`ws://localhost:${port}` + (token ? `?guest_token=${encodeURIComponent(token)}` : '')), token: null, name: null, wel: false, inv: {}, log: [], notes: [], seq: [], catches: 0, kicked: false };
  s.ws.on('message', (d) => {
    let m; try { m = JSON.parse(d.toString()); } catch (e) { return; }
    if (m.type === 'fish_state' || m.type === 'fish_catch' || m.type === 'notice') s.seq.push(m);
    if (m.type === 'welcome') { s.wel = true; s.token = m.guestToken || token; s.name = m.name; s.log.push({ type: 'welcome' }); }
    else if (m.type === 'fish_state') s.log.push(m);
    else if (m.type === 'fish_catch') s.catches++;
    else if (m.type === 'inventory') s.inv = m.inventory || {};
    else if (m.type === 'notice') s.notes.push(String(m.text));
    else if (m.type === 'kicked') s.kicked = true;
  });
  s.ws.on('error', () => {});
  s.send = (o) => { try { s.ws.send(J(o)); } catch (e) {} };
  s.last = () => { for (let i = s.log.length - 1; i >= 0; i--) if (s.log[i].type === 'fish_state') return s.log[i]; return null; };
  s.fish = () => s.log.filter((m) => m.type === 'fish_state');
  return s;
}
const seen = (...S) => bob([].concat(...S.map((s) => s.log)));   // 한 화면이 두 소켓에서 차례로 받은 것

// 채기의 답이 다 왔나 — `tryFishStrike` · `_fishLand` 의 갈래는 다 쪽지 하나(낚음 · 놓침 · 이름 · 빈 바늘 · 줄 없음)로 끝난다. 온 차례 그대로의 쪽지들을 받는다
const ANSWER = /kg ×\d|놓쳤습니다|너무 일찍 챘습니다|빈 바늘입니다|아직 낚싯줄을 던지지/;
const answered = (q) => q.some((m) => m.type === 'notice' && ANSWER.test(String(m.text)));
const caughtIn = (q) => q.filter((m) => m.type === 'fish_catch').length;
// 쪽지가 하나씩 도착하는 동안 `done` 이 처음 참이 된 자리에서 센 낚음(눈이 어느 틈에 서든 가장 이른 답)
const readAt = (q, done) => { for (let i = 1; i <= q.length; i++) if (done(q.slice(0, i))) return caughtIn(q.slice(0, i)); return null; };

// 던질 자리 — 정본 모듈에게 묻는다(강둑에 설 수 있는 강 칸 여럿 · 철에 따라 안 무는 물이 있어 받아 줄 때까지 돈다)
function spots(n) {
  const { ZONES } = require(path.join(ROOT, 'server', 'zone-config')), T = require(path.join(ROOT, 'server', 'terrain')), F = require(path.join(ROOT, 'server', 'fishing'));
  if (T.setZonesMeta) T.setZonesMeta(ZONES);
  const Z = 'hanbando', out = [];
  for (let y = 3000; y < ZONES[Z].zoneHeight && out.length < n; y += 977) for (let x = 3000; x < ZONES[Z].zoneWidth && out.length < n; x += 197) {
    if (!T.isWaterCellLocal(Z, x, y)) continue;
    const sp = F.spotAt(T, Z, x, y); if (!sp.water || sp.kind === 'lake') continue;
    for (const [dx, dy] of [[64, 0], [-64, 0], [0, 64], [0, -64]]) if (!T.isWaterCellLocal(Z, x + dx, y + dy) && !T.isRockCellLocal(Z, x + dx, y + dy)) { out.push([x + dx, y + dy]); break; }
  }
  return out;
}
const SPOTS = spots(12);
const WAIT = 2500, WIN = 4000;

async function run(key, zoneFile, only) {
  const out = { why: '' };
  const cP = require('./lib-port').ports(2, key), zP = cP + 1;
  const cdb = `/tmp/t2415-c-${process.pid}-${key}.db`, zdb = `/tmp/t2415-z-${process.pid}-${key}.db`;
  tmp.push(...[cdb, zdb].flatMap((f) => [f, f + '-wal', f + '-shm']));
  const c = boot('central.js', { PORT: String(cP), DB_PATH: cdb, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  const cu = FB.waitUp(c, /central server up on/, { name: 'central' });
  const z = boot(zoneFile, { PORT: String(zP), ZONE_ID: 'hanbando', DB_PATH: zdb, CENTRAL_HOST: 'localhost', CENTRAL_PORT: String(cP), CENTRAL_URL: `http://localhost:${cP}`,
    ENABLE_VILLAGES: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1',
    FISH_WAIT_MIN_MS: String(WAIT), FISH_WAIT_MAX_MS: String(WAIT), FISH_WIN_BASE_MS: String(WIN), FISH_WIN_MIN_MS: String(WIN) });   // 시간만 못 박는다(무는 때 · 창 — 판정은 정본 식)
  const zu = FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 300000 });
  if (!(await cu).ok || !(await zu).ok) { out.why = '기동 실패 ' + (z._err || c._err).slice(-200); return out; }
  const body = async (s) => { try { const r = await (await fetch(`http://localhost:${zP}/bodydbg?name=${encodeURIComponent(s.name)}`, { signal: AbortSignal.timeout(5000) })).json(); const b = r.bodies[s.name] || {}; const g = (k) => (typeof b[k] === 'string' ? JSON.parse(b[k]) : b[k]);
    const fs_ = g('fishStats') || {}, rod = (g('toolItems') || []).find((t) => t.type === 'crude_rod'); return { casts: fs_.casts | 0, caught: fs_.caught | 0, missed: fs_.missed | 0, rod: rod ? rod.d : null }; } catch (e) { return { err: String(e.message) }; } };
  const setup = async () => {   // 새 손님 + 막대 낚싯대(재료 → 제작 → 장착 = 사람이 보내는 그 메시지)
    const A = open(zP, null); await until(() => A.wel);
    A.send({ type: '__e2e_give', items: { twig: 4, fiber: 8, stick: 4 } }); await until(() => A.inv.twig >= 4);
    A.send({ type: 'craft', recipe: 'crude_rod' }); A.send({ type: 'equip', tool: 'crude_rod' });
    for (let i = 0; i < 100 && (A.rod0 = (await body(A)).rod) == null; i++) await sleep(100);
    return A;
  };
  const cast = async (A) => {
    for (const [x, y] of SPOTS) { A.send({ type: 'teleport_debug', x, y }); const n = A.notes.length; A.send({ type: 'fish_cast', seen: 1 });
      await until(() => A.fish().length || A.notes.slice(n).some((t) => /닿지 않습니다|무는 고기가 없습니다|있어야/.test(t)), 5000); if (A.last()) { out.castAt = Date.now(); return A.last(); } }
    return null;
  };
  // ① 기다리는 줄
  {
    const A = await setup(), w = await cast(A), B = open(zP, A.token); await until(() => B.wel && A.kicked);
    await until(() => B.fish().length, 1500);
    const o = out.wait = { cast: !!w, on: seen(A, B), same: !!(B.fish()[0] && w && B.fish()[0].x === w.x && B.fish()[0].y === w.y), st: B.fish()[0] && B.fish()[0].state };
    A.send({ type: 'fish_strike' });   // 밀려난 소켓의 손짓은 줄을 안 건드린다
    o.bite = await until(() => B.last() && B.last().state === 'bite', WAIT + 3000);
    const q0 = B.seq.length; B.send({ type: 'fish_cast', seen: 1 }); await until(() => answered(B.seq.slice(q0)), 3000);
    const c1 = B.catches; o.seq = B.seq.slice(q0); await sleep(WAIT + 500);
    Object.assign(o, { caught: c1, after: B.catches, oldCaught: A.catches, end: seen(A, B), rod0: A.rod0 }, { body: await body(B) });
    B.ws.close(); await until(() => B.ws.readyState === 3, 5000);
  }
  if (only) { for (const p of [z, c]) p.kill('SIGKILL'); return out; }
  // ② 문 줄
  {
    const A = await setup(); await cast(A); await until(() => A.last().state === 'bite', WAIT + 3000);
    const B = open(zP, A.token); await until(() => B.wel && A.kicked); await until(() => B.fish().length, 1500);
    const f = B.fish()[0], o = out.bit = { a: A.last().state, st: f && f.state, same: !!f && f.biteAt === A.last().biteAt && f.windowMs === A.last().windowMs };
    B.send({ type: 'fish_seen', biteAt: f && f.biteAt }); B.send({ type: 'fish_cast', seen: 1 }); await until(() => B.catches, 3000);
    Object.assign(o, { caught: B.catches, body: await body(B) }); B.ws.close(); await until(() => B.ws.readyState === 3, 5000);
  }
  // ③ 끊긴 사이 지난 줄(존이 멎음)
  {
    const A = await setup(); await cast(A);
    z.kill('SIGSTOP'); const scr = A.log.slice();   // 화면은 여기서 옛 소켓을 버린다(그 뒤 옛 소켓에 온 `idle` 은 안 읽는다)
    const B = open(zP, A.token); await sleep(WAIT + WIN + 1500 + 1000); z.kill('SIGCONT');
    await until(() => B.wel && A.kicked); await sleep(2500);   // 놓친 바로 뒤의 누름 창(T2344 · 1.5초)을 지나서
    const o = out.gone = { on: bob(scr.concat(B.log)), kicked: A.kicked, fish: B.fish().map((m) => m.state) };
    const n = B.fish().length; B.send({ type: 'fish_cast', seen: 1 }); await until(() => B.fish().length > n, 5000);
    Object.assign(o, { again: B.last() && B.last().state, body: await body(B) }); B.ws.close(); await until(() => B.ws.readyState === 3, 5000);
  }
  // ④ 줄 없음
  {
    const A = await setup(), B = open(zP, A.token); await until(() => B.wel && A.kicked); await sleep(500);
    out.none = { n: B.fish().length, on: seen(A, B) }; B.ws.close(); await until(() => B.ws.readyState === 3, 5000);
  }
  // ⑤ 옛 소켓이 먼저 닫힘 — 몸이 나갔다
  {
    const A = await setup(); await cast(A); A.ws.close(); await until(() => A.ws.readyState === 3);
    for (let i = 0; i < 100 && (await body(A)).rod != null; i++) await sleep(50);
    const B = open(zP, A.token); await until(() => B.wel); await sleep(WAIT + 500);
    const o = out.left = { on: seen(A, B), kicked: A.kicked, log: A.log.concat(B.log) }; B.send({ type: 'fish_cast', seen: 1 }); await until(() => B.fish().length, 5000);
    o.again = B.last() && B.last().state; o.body = await body(B); B.ws.close();
  }
  for (const p of [z, c]) p.kill('SIGKILL');
  return out;
}

(async () => {
  console.log('\n=== T2415 다시 붙은 낚싯줄 — 서버의 줄 = 화면의 찌 ===');
  const SRC = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8');
  const B1 = LB.swap(SRC, '    _t2415LineOver(player, _takeover);', '    // (미끼)'), B2 = LB.swap(SRC, '  _t2415LineShow(player);   // ★[T2415] 화면은', '  // (미끼)');
  const f1 = `_bait_t2415a_${process.pid}.js`, f2 = `_bait_t2415b_${process.pid}.js`;
  for (const [f, B] of [[f1, B1], [f2, B2]]) { fs.writeFileSync(path.join(ROOT, 'server', f), B.src); tmp.push(path.join(ROOT, 'server', f)); }
  const [R, X1, X2] = await Promise.all([run(36400, 'zone.js', false), run(36410, f1, true), run(36420, f2, true)]);
  const okWait = (w) => !!w && w.cast && !!w.on && w.same && w.st === 'wait' && w.bite && w.caught === 1;
  const W = R.wait || {};
  ok(SPOTS.length > 0 && W.cast, '[전제] 던져지는 강가를 찾아 던졌다', R.why || `자리 ${SPOTS.length}`);
  ok(!!W.on && W.same && W.st === 'wait', '★★① 다시 붙은 화면의 찌가 같은 자리에 있다(기다림)', J({ st: W.st, same: W.same }));
  ok(!!W.bite, '★★① 그 줄의 입질이 새 화면에 온다', `입질 ${W.bite}`);
  ok(W.caught === 1 && W.after === 1 && W.oldCaught === 0 && !W.end, '★★① 채면 한 번 낚이고 찌가 걷힌다(두 번 낚임 0)', J({ caught: W.caught, after: W.after, old: W.oldCaught }));
  ok(W.body && W.body.casts === 1 && W.body.caught === 1 && W.body.missed === 0 && W.body.rod === W.rod0 - 1, '★① 던짐 1 · 낚음 1 · 놓침 0 · 낚싯대 −1(다시 붙었다고 더 닳지 않는다)', `${W.rod0} → ${J(W.body)}`);
  const T = R.bit || {};
  ok(T.a === 'bite' && T.st === 'bite' && T.same && T.caught === 1 && T.body.casts === 1, '★★② 문 뒤에 다시 붙어도 문 찌가 서고(같은 문 때 · 같은 창) 채면 낚인다', J(T));
  const G = R.gone || {};
  ok(!!G.body && G.kicked && G.on === null && G.body.missed === 1 && G.body.casts === 2 && G.again === 'wait', '★★③ 끊긴 사이 무는 때와 창이 지났으면 놓침 1 · 찌 없음 · 다시 던져진다', J(G));
  ok(R.none && R.none.n === 0 && R.none.on === null, '④ 줄이 없으면 쪽지 0 · 찌 없음', J(R.none));
  const L = R.left || {};
  ok(L.kicked === false && L.on === null && L.again === 'wait' && L.body.casts === 2, '★★⑤ 옛 소켓이 먼저 닫혀 몸이 나갔으면 찌도 없다 · 새로 던져진다', J({ on: L.on, again: L.again, body: L.body }));

  // ⑥ 정본 함수 글자
  const cut = (n) => { const m = new RegExp(`^function ${n}\\([\\s\\S]*?^}`, 'm').exec(SRC); return m ? m[0] : null; };
  const fo = cut('_t2415LineOver'), fs2 = cut('_t2415LineShow');
  let U = null;
  if (fo && fs2) {
    const { over, show, sent } = new Function(`const sent = [], send = (ws, m) => sent.push(m); ${fo}\n${fs2}\nreturn { over: _t2415LineOver, show: _t2415LineShow, sent };`)();
    const old = { _fish: { state: 'wait', x: 1, y: 2, biteAt: 9 }, _fishMissAt: 0, _castN: 7 }, f = old._fish, nu = {}; over(nu, old);
    const e = {}; over(e, {});
    show(nu); nu._fish = { state: 'wait', bit: true, x: 1, y: 2, windowMs: 5, biteAt: 9 }; show(nu); nu._fish = { state: 'fight', x: 1, y: 2, landAt: 33, bit: true }; show(nu); show(e);
    U = { moved: nu._castN === 7 && nu._fishMissAt === 0 && old._fish === null && f.biteAt === 9, empty: Object.keys(e).length === 0, sent };
  }
  ok(U && U.moved && U.empty, '★⑥ 줄은 옮겨진다(옛 몸에 안 남음) · 놓친 때 · 던짐 셈도 · 없으면 빈 몸 그대로', U ? '' : '함수 없음');
  ok(U && U.sent.length === 3 && U.sent[0].state === 'wait' && U.sent[1].state === 'bite' && U.sent[1].windowMs === 5 && U.sent[1].biteAt === 9 && U.sent[2].state === 'fight' && U.sent[2].landAt === 33, '★⑥ 기다림 · 문 것 · 싸움이 던질 때 보내는 그 쪽지 꼴로 간다', U && J(U.sent.map((m) => m.state)));

  const Y1 = X1.wait || {}, Y2 = X2.wait || {};
  ok(B1.n === 1 && Y1.cast && !okWait(Y1) && !Y1.bite, '미끼 ㉠ 승계가 줄을 안 옮김 → ① 빨강(입질이 안 온다)', `바꾼 자리 ${B1.n} · ${X1.why || J({ cast: Y1.cast, bite: Y1.bite, st: Y1.st })}`);
  ok(B2.n === 1 && Y2.cast && !Y2.on && !Y2.same, '미끼 ㉡ welcome 뒤 줄 상태를 안 보냄 → ① 빨강(줄은 있는데 찌가 없다)', `바꾼 자리 ${B2.n} · ${X2.why || J({ cast: Y2.cast, st: Y2.st })}`);
  const Q = W.seq || [], A4 = LB.swap(answered.toString(), "m.type === 'notice' && ANSWER.test(String(m.text))", "m.type === 'fish_catch' || m.state === 'idle'"), old4 = readAt(Q, eval(A4.src));   // 옛 자(T2415) — 낚였거나 찌가 걷혔으면 셌다
  ok(A4.n === 1 && readAt(Q, answered) === 1 && old4 === 0, '미끼 ㉣ 채기의 답을 `idle` 에서 끊어 읽음 → ① 빨강(낚였는데 0 마리) · 끝 쪽지까지 읽으면 1', `바꾼 자리 ${A4.n} · ${J({ 온차례: Q.map((m) => m.state || m.type), 지금: readAt(Q, answered), 옛: old4 })}`);
  const N3 = LB.swap(NET, CLR, ''), old3 = L.log ? bobber(N3.src)(L.log) : null;
  ok(N3.n === 1 && !!old3, '미끼 ㉢ 화면이 welcome 에서 찌를 안 지움 → ⑤ 빨강(찌가 남는다)', `바꾼 자리 ${N3.n} · 찌 ${old3 && old3.state}`);
  console.log(`\n=== ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===\n`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('예외:', e); process.exit(1); });
