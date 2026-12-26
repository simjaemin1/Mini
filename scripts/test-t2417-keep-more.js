#!/usr/bin/env node
// @regress
// @bait 3
// === scripts/test-t2417-keep-more.js — 끊겼다 다시 붙어도 PvP · 숨김 · 따라가기 · 가입 권유 · 굴림 셈이 이어진다 (T2417) ==========
// ★왜: 몸 승계(B-6)가 이 칸들을 안 옮겨 새 몸이 빈칸으로 태어났다 ⇒ PvP 가 말없이 꺼지는데 화면은 「켜짐」 · `/숨기` 가 풀려 벗에게 자리가 보임 ·
//   따라가기가 그치는데 화살은 남음 · 촌장의 권유가 사라짐 · 같은 칸 같은 날 첫 굴림이 다시 나옴(T2415 3절 · 글로 읽은 표).
// 어떻게: 진짜 central · 존에 등록 계정 셋이 날것 소켓으로 붙는다(손님은 벗을 못 맺는다). 켬은 사람이 보내는 그 메시지 · 말로 세우고, 권유와 굴림 셈만
//   관측문(존 사본에 끼운 `/t2417dbg`)으로 세운다. 화면은 `30-n-net.js` 의 **그 글자**(welcome 의 걷는 줄 · `pvp_state` · `gauges` 의 follow 줄)를 잘라 받은 쪽지를 먹여 센다.
//   ① 승계 — 서버 칸 · 화면이 같다 · 때리면 맞는다 · 벗의 `/어디` 는 "다른 곳" · 「마을 가입」 권유가 살아 `/소속` 이 받아들인다
//   ② 끈 채 승계 — 켜지지 않는다 · 쪽지 0   ③ 옛 소켓이 먼저 닫혀 몸이 나갔다 — 서버도 화면도 꺼짐
//   ④ 정본 글자 — 옮기는 칸 · 새 몸의 앞 칸 안 지움 · welcome 을 보내는 세 자리가 다 화면을 다시 세운다
// 미끼(파일 안): ㉠ 승계가 안 옮김 → ① 빨강 · ㉡ welcome 뒤 안 보냄 → ① 화면 빨강 · ㉢ 화면이 welcome 에서 안 걷음 → ③ 빨강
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
const until = async (f, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return true; await sleep(25); } return false; };

// ── 화면 — 클라 정본의 글자 그대로 ────────────────────────────────────────────
const NET = fs.readFileSync(path.join(ROOT, 'public', 'client', '30-n-net.js'), 'utf8');
const CLR = 'myPvpEnabled = false; window.__followTarget = null;';
function screen(src) {   // 쪽지들을 차례로 먹인 뒤의 { PvP 글 · 화살 }
  const wel = src.split('\n').filter((l) => l.includes(CLR)).join('\n');   // welcome 의 걷는 줄(옛 클라엔 없다)
  const a = src.indexOf("} else if (msg.type === 'pvp_state') {"), b = src.indexOf("} else if (msg.type === 'floor_changed') {");
  const fl = src.split('\n').filter((l) => l.includes("if ('follow' in msg) window.__followTarget ="));
  if (a < 0 || b < a || fl.length !== 1) throw new Error('클라 `pvp_state` · follow 줄을 못 찾았다');
  const st = src.slice(a, b).replace('} else if', 'if') + '}';
  return new Function('msgs', `let myPvpEnabled = false; const window = {}, updateHud = () => {};
    for (const msg of msgs) { if (msg.type === 'welcome') { ${wel}\n } ${st}\n if (msg.type === 'gauges') { ${fl[0]}\n } } return { pvp: myPvpEnabled, arrow: window.__followTarget ? window.__followTarget.name : null };`);
}
const scr = screen(NET);
const seen = (f, ...S) => f([].concat(...S.map((s) => s.log)));   // 한 화면이 두 소켓에서 차례로 받은 것

function open(port, name) {
  const q = new URLSearchParams({ username: name, password: 'pw-t2417', name, color: '#5a9ae0' });
  const s = { ws: new WS(`ws://localhost:${port}/?${q}`), name, wel: false, inv: {}, log: [], notes: [], kicked: false, hp: null, offer: undefined };
  s.ws.on('message', (d) => {
    let m; try { m = JSON.parse(d.toString()); } catch (e) { return; }
    if (m.type === 'welcome') { s.wel = true; s.log.push({ type: 'welcome' }); }
    else if (m.type === 'pvp_state') s.log.push(m);
    else if (m.type === 'gauges') { if (typeof m.hp === 'number') s.hp = m.hp; if ('follow' in m) s.log.push({ type: 'gauges', follow: m.follow }); }
    else if (m.type === 'inventory') s.inv = m.inventory || {};
    else if (m.type === 'notice') s.notes.push(String(m.text));
    else if (m.type === 'onboarding_state' && m.join) s.offer = m.join.offer;
    else if (m.type === 'kicked') s.kicked = true;
  });
  s.ws.on('error', () => {});
  s.send = (o) => { try { s.ws.send(J(o)); } catch (e) {} };
  s.say = (t) => s.send({ type: 'chat', text: t });
  s.beat = setInterval(() => { if (s.ws.readyState === 1) s.send({ type: 'ping' }); }, 2000); s.beat.unref();
  s.ask = async (t, re) => { const n = s.notes.length; s.say(t); await until(() => s.notes.slice(n).some((x) => re.test(x)), 5000); return s.notes.slice(n).filter((x) => re.test(x))[0] || ''; };
  return s;
}

// 설 자리 — 정본 모듈에게 묻는다(물 · 바위 아닌 넓은 땅 둘 · 구조 반경보다 멀고 외침 반경 안)
function land() {
  const { ZONES } = require(path.join(ROOT, 'server', 'zone-config')), T = require(path.join(ROOT, 'server', 'terrain'));
  if (T.setZonesMeta) T.setZonesMeta(ZONES);
  const Z = 'hanbando', free = (x, y) => { for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (T.isWaterCellLocal(Z, x + i * 32, y + j * 32) || T.isRockCellLocal(Z, x + i * 32, y + j * 32)) return false; return true; };
  for (let y = 9008; y < ZONES[Z].zoneHeight - 9000; y += 992) for (let x = 9008; x < ZONES[Z].zoneWidth - 9000; x += 992) if (free(x, y) && free(x + 640, y)) return [x, y];
  return null;
}
const AT = land();
const DOOR = "  if (req.url && req.url.startsWith('/followdbg') && req.method === 'GET') {";
const DOOR_NEW = `  if (req.url && req.url.startsWith('/t2417dbg')) {   // 하네스 사본에만 있는 관측문
    const u = new URL(req.url, 'http://x'), set = JSON.parse(u.searchParams.get('set') || '{}'); let o = null;
    for (const p of players.values()) if (!p.isNpc && p.name === u.searchParams.get('name')) { Object.assign(p, set);
      o = { pvp: !!p.pvpEnabled, hidden: !!p._hidden, follow: p._follow ? p._follow.name : null, vid: p._memberOfferVid == null ? null : p._memberOfferVid, first: p._t1086Offer == null ? null : p._t1086Offer, mine: p._mineN || 0, craft: p._craftN || 0, x: p.x, y: p.y, member: p.member ? p.member.vid : null }; }
    res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify(o));
  }
`;

async function run(key, zoneFile, only) {
  const out = { why: '' };
  const cP = require('./lib-port').ports(2, key), zP = cP + 1;
  const cdb = `/tmp/t2417-c-${process.pid}-${key}.db`, zdb = `/tmp/t2417-z-${process.pid}-${key}.db`;
  tmp.push(...[cdb, zdb].flatMap((f) => [f, f + '-wal', f + '-shm']));
  const c = boot('central.js', { PORT: String(cP), DB_PATH: cdb, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  const cu = FB.waitUp(c, /central server up on/, { name: 'central' });
  const z = boot(zoneFile, { PORT: String(zP), ZONE_ID: 'hanbando', DB_PATH: zdb, CENTRAL_HOST: 'localhost', CENTRAL_PORT: String(cP), CENTRAL_URL: `http://localhost:${cP}`,
    ENABLE_VILLAGES: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1' });
  const zu = FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 300000 });
  if (!(await cu).ok || !(await zu).ok) { out.why = '기동 실패 ' + (z._err || c._err).slice(-200); return out; }
  const st = async (name, set) => { try { return await (await fetch(`http://localhost:${zP}/t2417dbg?name=${encodeURIComponent(name)}&set=${encodeURIComponent(J(set || {}))}`, { signal: AbortSignal.timeout(5000) })).json(); } catch (e) { return { err: String(e.message) }; } };
  const [x, y] = AT;
  const F = open(zP, 'beot'), V = open(zP, 'namnam'); let A = open(zP, 'na');
  await until(() => F.wel && V.wel && A.wel);
  A.say('/친구 beot'); await until(() => A.notes.some((t) => /청했습니다/.test(t)), 8000);
  F.say('/친구 na'); await until(() => F.notes.some((t) => /벗이 되었습니다/.test(t)) && A.notes.some((t) => /벗이 되었습니다/.test(t)), 8000);
  F.send({ type: 'teleport_debug', x: x + 640, y }); V.send({ type: 'teleport_debug', x: x + 20, y }); A.send({ type: 'teleport_debug', x, y });
  A.send({ type: '__e2e_give', items: { twig: 9, fiber: 9, pebble: 9 } }); await until(() => A.inv.pebble >= 9, 5000);
  A.send({ type: 'craft', recipe: 'crude_blade' }); A.send({ type: 'equip', tool: 'crude_blade' });
  const OFFER = { _memberOfferVid: 7, _memberOfferAt: 1, _t1086Offer: 7, _mineN: 5, _craftN: 3 };
  const arm = async (S) => {
    S.send({ type: 'pvp_set', enabled: true }); S.say('/숨기'); S.say('/따라가기 beot');
    await until(async () => { const b = await st('na'); return b && b.pvp && b.hidden && b.follow; }, 5000);
    await until(() => seen(scr, S).arrow, 5000);
    return Object.assign(await st('na', OFFER), { scr: seen(scr, S) });
  };
  const again = async (S) => { const B = open(zP, 'na'); await until(() => B.wel && S.kicked); B.early = null; await until(async () => { const b = await st('na'); return !!b; }, 5000); return B; };
  // ① 켠 채 승계
  {
    const o = out.on = { arm: await arm(A) };
    const B = await again(A); await until(() => seen(scr, A, B).arrow && seen(scr, A, B).pvp, 2500);
    o.st = await st('na'); o.scr = seen(scr, A, B); o.pvpMsgs = B.log.filter((m) => m.type === 'pvp_state').length;
    o.where = await F.ask('/어디 na', /na 님은/);
    B.send({ type: 'onboarding_state' }); await until(() => B.offer !== undefined, 5000); o.offer = B.offer;
    const hp0 = V.hp; o.hit = false;
    for (let i = 0; i < 6 && !o.hit; i++) { B.send({ type: 'attack' }); o.hit = await until(() => V.hp != null && V.hp < (hp0 == null ? 100 : hp0), 1500); }
    o.join = await B.ask('/소속', /마을 사람일세|아직 이릅니다|권하지 않았|너무 멉니다|준비가/); o.member = (await st('na') || {}).member;
    A = B;
  }
  if (only) { for (const p of [z, c]) p.kill('SIGKILL'); return out; }
  // ② 끈 채 승계
  {
    A.send({ type: 'pvp_set', enabled: false }); A.say('/숨기 끝'); A.say('/따라가기 끝');
    await until(async () => { const b = await st('na'); return b && !b.pvp && !b.hidden && !b.follow; }, 5000); await sleep(1300);   // 거두라는 `follow: null` 이 가는 초
    const B = await again(A); await sleep(1500);
    out.off = { st: await st('na'), scr: seen(scr, A, B), msgs: B.log.length - 1, where: await F.ask('/어디 na', /na 님은/) };
    A = B;
  }
  // ③ 옛 소켓이 먼저 닫힘 — 몸이 나갔다
  {
    const a0 = await arm(A); A.ws.close(); await until(async () => (await st('na')) === null, 8000);
    const B = open(zP, 'na'); await until(() => B.wel); await sleep(1500);
    out.left = { arm: a0.scr, kicked: A.kicked, st: await st('na'), scr: seen(scr, A, B), log: A.log.concat(B.log) };
  }
  for (const p of [z, c]) p.kill('SIGKILL');
  return out;
}

(async () => {
  console.log('\n=== T2417 다시 붙어도 이어지는 것들 — 서버의 몸 = 화면 ===');
  const SRC0 = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8');
  const D = LB.swap(SRC0, DOOR, DOOR_NEW + DOOR), SRC = D.src;
  const B1 = LB.swap(SRC, '    _t2417KeepOver(player, _takeover);', '    // (미끼)'), B2 = LB.swap(SRC, '  _t2417KeepShow(player);   // ★[T2417] PvP 글 · 따라가기', '  // (미끼)');
  const files = [['o', SRC], ['a', B1.src], ['b', B2.src]].map(([k, s]) => { const f = `_bait_t2417${k}_${process.pid}.js`; fs.writeFileSync(path.join(ROOT, 'server', f), s); tmp.push(path.join(ROOT, 'server', f)); return f; });
  const [R, X1, X2] = await Promise.all([run(36500, files[0], false), run(36510, files[1], true), run(36520, files[2], true)]);
  const O = R.on || {}, a = O.arm || {}, s = O.st || {};
  ok(D.n === 1 && AT && a.pvp && a.hidden && a.follow === 'beot' && a.vid === 7 && a.scr.pvp && a.scr.arrow === 'beot', '[전제] 다섯을 다 세웠고 화면도 켜짐 · 화살', R.why || J(a));
  ok(s.pvp === true && O.scr.pvp === true && O.pvpMsgs === 1, '★★① PvP — 서버도 화면도 켜짐(쪽지 한 번)', J({ st: s.pvp, scr: O.scr && O.scr.pvp, n: O.pvpMsgs }));
  ok(O.hit === true, '★★① 다시 붙은 몸이 때리면 상대가 맞는다', J(O.hit));
  ok(s.hidden === true && /다른 곳/.test(O.where || '') && !/걸음/.test(O.where || ''), '★★① 숨김 — 벗의 `/어디` 에 자리가 안 보인다', O.where);
  ok(s.follow === 'beot' && O.scr.arrow === 'beot', '★★① 따라가기 — 서버도 화살도 이어진다', J({ st: s.follow, scr: O.scr && O.scr.arrow }));
  ok(s.vid === 7 && s.first === 7 && O.offer === 7, '★★① 가입 권유 — 몸에도 「지금 할 일」 자료에도 남는다', J({ st: s.vid, first: s.first, join: O.offer }));
  ok(/마을 사람일세/.test(O.join || '') && O.member === 7, '★① 기여가 안 찬 사람도 권유를 받아들일 수 있다(`/소속`)', O.join);
  ok(s.mine === 5 && s.craft === 3, '★① 굴림 셈이 0 으로 안 돌아간다', J({ mine: s.mine, craft: s.craft }));
  const E = R.off || {}, e = E.st || {};
  ok(E.st && !e.pvp && !e.hidden && !e.follow && !E.scr.pvp && !E.scr.arrow && E.msgs === 0 && /걸음/.test(E.where), '★② 끈 채면 다시 붙어도 꺼짐 · 보내는 쪽지 0 · 벗에게 자리가 보인다', J(E));
  const L = R.left || {}, l = L.st || {};
  ok(L.arm && L.arm.pvp && L.arm.arrow && L.kicked === false && !l.pvp && !l.hidden && !l.follow && l.mine === 0 && !L.scr.pvp && !L.scr.arrow, '★★③ 몸이 나갔으면 서버도 화면도 꺼짐(글 · 화살 안 남음)', J({ arm: L.arm, st: l, scr: L.scr }));

  // ④ 정본 글자
  const cut = (n) => { const m = new RegExp(`^function ${n}\\([\\s\\S]*?^}`, 'm').exec(SRC0); return m ? m[0] : null; };
  const fo = cut('_t2417KeepOver');
  let U = null;
  if (fo) { const over = new Function(fo + '\nreturn _t2417KeepOver;')(); const n1 = { pvpEnabled: false, _mineN: 0 }, n2 = { pvpEnabled: false, _hidden: false }; over(n1, { pvpEnabled: true, _hidden: false, _memberOfferVid: 0, _mineN: 2 }); over(n2, {}); U = { n1, n2 }; }
  ok(U && U.n1.pvpEnabled === true && U.n1._hidden === false && U.n1._memberOfferVid === 0 && U.n1._mineN === 2 && !('_follow' in U.n1) && J(U.n2) === '{"pvpEnabled":false,"_hidden":false}', '★④ 있는 칸만 옮긴다(0 번 마을 권유도) · 빈 몸이면 그대로', U ? J(U) : '함수 없음');
  const WL = SRC0.split('\n').map((t) => t.trim()).filter((t) => /^_t2417KeepShow\((player|p)\);/.test(t)).length, SW = SRC0.split('\n').filter((t) => /^\s*sendWelcome\(/.test(t)).length;
  ok(WL === 3 && SW === 4, '★④ 몸이 받는 welcome 세 자리(접속 · 존 넘어옴 · 넘기 되돌림)가 다 뒤에 다시 세운다(남은 하나는 관측)', J({ show: WL, welcome: SW }));

  const Y1 = X1.on || {}, Y2 = X2.on || {};
  ok(B1.n === 1 && Y1.arm && Y1.arm.pvp && Y1.st && !Y1.st.pvp && !Y1.st.hidden && !Y1.st.follow && Y1.st.vid === null && Y1.st.mine === 0 && Y1.hit === false && /걸음/.test(Y1.where), '미끼 ㉠ 승계가 안 옮김 → ① 빨강(꺼짐 · 자리가 보임 · 안 맞음)', `바꾼 자리 ${B1.n} · ${X1.why || J({ st: Y1.st, hit: Y1.hit, where: Y1.where })}`);
  ok(B2.n === 1 && Y2.st && Y2.st.pvp && Y2.scr && !Y2.scr.pvp, '미끼 ㉡ welcome 뒤 안 보냄 → ① 빨강(서버는 켜짐인데 화면은 꺼짐)', `바꾼 자리 ${B2.n} · ${X2.why || J({ st: Y2.st && Y2.st.pvp, scr: Y2.scr })}`);
  const N3 = LB.swap(NET, CLR, ''), old3 = L.log ? screen(N3.src)(L.log) : null;
  ok(N3.n === 1 && old3 && old3.pvp && !!old3.arrow, '미끼 ㉢ 화면이 welcome 에서 안 걷음 → ③ 빨강(「켜짐」과 화살이 남는다)', `바꾼 자리 ${N3.n} · ${J(old3)}`);
  console.log(`\n=== ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===\n`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('예외:', e); process.exit(1); });
