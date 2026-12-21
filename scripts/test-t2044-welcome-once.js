#!/usr/bin/env node
// @regress
// @bait 2
// === scripts/test-t2044-welcome-once.js — 접속 welcome 에 이미 실린 건물이 같은 줄의 켜짐 방송으로 또 안 간다 [T2044 · S15 · T2020 회부 1] =========
//
// ★무엇을 재나 — T2020 이 찾은 것: 광장 청크가 막 켜져 `_buildingSendQueue`(틱당 `BUILDING_SEND_PER_TICK` 채씩 `buildings_spawn` 방송)가 덜 빠진 틱에 사람이 접속하면,
//   welcome 은 켜진 청크 건물 전부(큐에 남은 것까지)를 싣고, 큐의 남은 몫이 그 소켓에도 또 간다(광장 604채 ≈ 120 KB 두 번). 이 하네스는 그 판을 **일부러** 만든다:
//   서버 판(ws 클라 · 브라우저 없음 · 마을 켠 한반도 · 임시 DB) · 존 아이 프리로드가 컴파일 직전 `BUILDING_SEND_PER_TICK` 을 120 → 8 로 바꿔(픽스처 — 큐가 3초쯤 걸쳐 빠지게) 접속 틈을 넓힌다 ·
//   이미 있던 손님 P0(광장을 보는 관측 소켓 — welcome 은 청크가 켜지기 앞이라 빈 채 · 방송으로 다 받는다)이 광장 청크를 켜고(큐가 찬다) → 큐가 도는 사이에 P1 이 접속한다. 소켓마다 welcome 건물 id · 그 뒤 `buildings_spawn` id 를 적는다.
//   Ⓐ 켬 기본(고침 켬 · welcome-box 켬 = 제품 기본) · Ⓑ `T1529_WELCOME_BOX=0`(끔 팔 — 끔에서도 같은 길 · 같은 고침) · Ⓒ `T2044_WELCOME_ONCE=0`(되돌림 · 두 번 실림이 서는 팔 = 전제) · Ⓓ 끔 + 되돌림(끔 팔의 옛 모습).
//   단언: ① 전제 — 되돌림 팔에서 P1 은 welcome 뒤 `buildings_spawn` 으로 welcome 에 있던 id 를 다시 받는다(≥ 100 · 픽스처가 정말 두 번 실림을 만든다) ·
//   ② 켬 팔 · 끔 팔에서 그 수 0 · ③ P1 이 쥔 건물 id 집합 = 되돌림 팔의 것(같은 box 손잡이끼리 · 빠짐 0 · 늘음 0) · ④ 이미 있던 손님 P0 이 받는 방송 id 열 = 되돌림 팔과 한 글자도 안 다르다(방송은 그대로) ·
//   ⑤ P1 이 welcome + 뒤 방송으로 받은 id 의 수 = 집합 크기(한 번씩).
//   미끼 둘(이 파일 안 · 바꾼 자리 정확히 1 · 사본은 존 아이 프리로드가 컴파일 직전 글자를 바꾼다 — 파일 무변):
//      ① 끔 기본 사본(`T2044_WELCOME_ONCE !== '0'` → `=== '1'` — env 없음이 되돌림이 된다) → Ⓐ ② 빨강
//      ② 모든 손님에게 적는 사본(welcome 이 새 소켓만이 아니라 `players` · 관측 소켓 전부에 "이미 실림" 적바림을 붙인다) → ④ 빨강(이미 있던 P0 이 방송을 잃는다)
// ★자명 통과 금지 — 되돌림 팔의 겹침 ≥ 100 · P1 welcome 건물 ≥ 100 · P0 이 방송으로 받은 건물 ≥ 300 · 미끼마다 어느 단언이 빨강인지 센다.
// 실행: node scripts/test-t2044-welcome-once.js   (존 기동 여섯 · 약 9분)
'use strict';
if (require.main === module) require('./lib-port').hold(3010, 3020);   // [T1288] 제품 고정 포트(central · hanbando)
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const WebSocket = require('ws');
const LB = require('./lib-bait');
const FB = require('./fixture-boot');
const ROOT = path.join(__dirname, '..');
const { ZONES } = require(path.join(ROOT, 'server', 'zone-config'));
const J = JSON.stringify;
const Z = ZONES.hanbando, ZID = 'hanbando', CPORT = 3010, ZPORT = Z.port;
const ZSRC = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8');
const WD = require('./lib-tmp').dir('t2044');
const PER_TICK = 8;   // 픽스처 — 틱당 건물 방송 몫(제품 120 · 같은 줄의 숫자만 바꾼다)
const FIX = { from: 'const BUILDING_SEND_PER_TICK = 120;', to: `const BUILDING_SEND_PER_TICK = ${PER_TICK};` };
// ★[T2126] 세계 시각 못 박기 — 팔마다 새 세계를 실제 시계로 띄워, 띄운 벽시계 때가 갈리면 세계 시각(낮밤 · 날)이 갈려 마을 사람이 세운 것 하나가 들고 났다
//   (land1146 세 판 다 rc=1 · 갈리는 팔이 판마다 다름 · 건물 725 ↔ 724). 기점(`zone-config WORLD.worldEpoch`)을 팔마다 "지금 − 하네스 처음 시각"으로 주면
//   모든 팔이 같은 세계 시각에서 뜬다(아이는 `lib-epoch-pin.js` 프리로드 · env `E2E_WORLD_EPOCH`). `T2044_NO_PIN=1` = 종전(기점 0 · 벽시계).
const PIN = process.env.T2044_NO_PIN !== '1', W0 = Date.now(), PINF = path.join(__dirname, 'lib-epoch-pin.js');
const KNOBS = ['T2044_WELCOME_ONCE', 'T1529_WELCOME_BOX', 'T1453_VIEW_SEND', 'T1493_ROAD_BOX', 'T1163_WELCOME_SIG'];

let pass = 0, fail = 0;
const say = (s) => console.log(s);
const ok = (c, m, d) => { if (c) pass++; else fail++; say(`  ${c ? '✓' : '✗'} ${m}${d !== undefined && d !== '' ? '  ' + d : ''}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── 띄우기 ──────────────────────────────────────────────────────────────────────────
const procs = [];
function sp(file, env) { const p = spawn(process.execPath, (env.E2E_WORLD_EPOCH != null ? ['-r', PINF] : []).concat([path.join(ROOT, 'server', file)]), { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] });
  p._o = ''; p.stdout.on('data', (b) => { if (p._o.length < 4e6) p._o += b; }); p.stderr.on('data', (b) => { if (p._o.length < 4e6) p._o += b; }); procs.push(p); return p; }
async function stopAll() { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } procs.length = 0; await sleep(800); }
function prePatch(pairs) {   // 존 아이가 컴파일 직전에 글자를 바꾼다(파일 무변)
  const f = path.join(WD, `pre-${Math.random().toString(36).slice(2, 7)}.cjs`);
  fs.writeFileSync(f, `'use strict';const M=require('module'),_c=M.prototype._compile,P=${J(pairs)},S=${J(path.join(ROOT, 'server', 'zone.js'))};
M.prototype._compile=function(c,fn){if(fn===S)for(const [a,b] of P)c=c.replace(a,()=>b);return _c.call(this,c,fn);};`);
  return f;
}
async function boot(env, bait) {
  await stopAll();
  const D = path.join(WD, 'run-' + Math.random().toString(36).slice(2, 7)); fs.mkdirSync(D);
  const epoch = PIN ? Date.now() - W0 : 0, pinEnv = PIN ? { E2E_WORLD_EPOCH: String(epoch) } : {};   // ★[T2126] 띄우는 순간의 세계 시각 = W0(팔마다 같음)
  const c = sp('central.js', Object.assign({ PORT: String(CPORT), DB_PATH: path.join(D, 'central.db'), PUBLIC_HOST: 'localhost', ENABLED_ZONES: ZID }, pinEnv));
  const cu = await FB.waitUp(c, /central server up on/, { name: 'central' }); if (!cu.ok) return { ok: false, why: 'central ' + cu.why };
  const zenv = Object.assign({ PORT: String(ZPORT), ZONE_ID: ZID, DB_PATH: path.join(D, 'w.db'), CENTRAL_URL: `http://localhost:${CPORT}`, PUBLIC_HOST: 'localhost',
    ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0' }, pinEnv, env);
  const e = Object.assign({}, process.env, zenv); for (const k of KNOBS) if (!(k in env)) delete e[k];
  const pre = prePatch([[FIX.from, FIX.to]].concat(bait ? [[bait.from, bait.to]] : []));
  const z = spawn(process.execPath, ['-r', pre].concat(PIN ? ['-r', PINF] : []).concat([path.join(ROOT, 'server', 'zone.js')]), { cwd: ROOT, env: e, stdio: ['ignore', 'pipe', 'pipe'] });
  z._o = ''; z.stdout.on('data', (b) => { if (z._o.length < 4e6) z._o += b; }); z.stderr.on('data', (b) => { if (z._o.length < 4e6) z._o += b; }); procs.push(z);
  const zu = await FB.waitUp(z, /zone server up on/, { name: ZID, capMs: 300000 });
  return { ok: zu.ok, why: zu.why, z, worldMs: Date.now() - epoch };   // ★[T2126] 존이 선 때의 세계 시각(적기만)
}

// ── 소켓 — welcome 건물 id · welcome 앞 방송 id · welcome 뒤 방송 id(받은 차례 그대로) ─────────────────────────
function sock(q) {
  const ws = new WebSocket(`ws://127.0.0.1:${ZPORT}/?${q}`, { perMessageDeflate: false });
  const S = { ws, wel: null, welIds: new Set(), pre: [], post: [], removed: new Set(), ticks: 0, info: new Map() };
  const keep = (b) => { if (!b || S.info.has(b.id)) return; const o = {}; for (const [k, v] of Object.entries(b)) if (v == null || typeof v !== 'object') o[k] = v; S.info.set(b.id, o); };   // ★[T2126] 갈린 건물을 적으려고 — 원시 칸만
  ws.on('message', (d) => {
    let m; try { m = JSON.parse(String(d)); } catch (e) { return; }
    if (m.type === 'welcome' && !S.wel) { S.wel = m; for (const b of m.buildings || []) { S.welIds.add(b.id); keep(b); } }
    else if (m.type === 'buildings_spawn') { const a = S.wel ? S.post : S.pre; for (const b of m.buildings || []) { a.push(b.id); keep(b); } }
    else if (m.type === 'buildings_removed') for (const id of m.ids || []) S.removed.add(id);
    else if (m.type === 'tick') S.ticks++;
  });
  ws.on('error', () => {});
  S.ready = (async () => { for (let k = 0; k < 400 && !(S.wel && (S.ticks > 0 || /observer=1/.test(q))); k++) await sleep(50); return !!S.wel; })();
  const iv = setInterval(() => { try { ws.send(J({ type: 'ping', t: Date.now() })); } catch (e) {} }, 3000);
  S.close = () => { clearInterval(iv); try { ws.close(); } catch (e) {} };
  return S;
}
const held = (S) => { const h = new Set([...S.welIds, ...S.pre, ...S.post]); for (const id of S.removed) h.delete(id); return h; };

// ── 판 하나 — P0 이 먼저 들어 광장 청크를 켠다 → 큐가 도는 사이 P1 접속 → 큐가 다 빠질 때까지 ───────────────────────
async function runArm(env, bait) {
  const R = { why: null };
  const bt = await boot(env, bait); if (!bt.ok) { R.why = bt.why; return R; }
  await sleep(6000);   // 마을 시딩
  const SQ = Z.mainSquare, P0 = sock(`observer=1&vx=${SQ.x}&vy=${SQ.y}`); if (!(await P0.ready)) { R.why = 'P0 welcome 없음'; return R; }
  await sleep(150);    // P0(관측 소켓 · welcome 이 광장 청크가 켜지기 앞) 의 자리가 다음 틱에 광장 청크를 켜 큐가 찬다(틱당 8채 — 3초쯤 걸려 빠진다)
  const P1 = sock('name=t2044b'); if (!(await P1.ready)) { R.why = 'P1 welcome 없음'; return R; }
  let last = -1, still = 0;
  for (let k = 0; k < 400 && still < 30; k++) { await sleep(100); const n = P0.pre.length + P0.post.length + P1.post.length; if (n === last) still++; else { still = 0; last = n; } }
  R.P0 = { pre: P0.pre.slice(), post: P0.post.slice(), wel: P0.welIds.size, held: held(P0), info: P0.info };
  R.P1 = { welN: P1.welIds.size, welIds: new Set(P1.welIds), pre: P1.pre.length, post: P1.post.slice(), held: held(P1), info: P1.info };
  R.worldMs = bt.worldMs;
  R.again = P1.post.filter((id) => P1.welIds.has(id)).length;   // welcome 에 실린 건물을 welcome 뒤 방송으로 또 받은 수
  const seen = new Set(P1.welIds); R.dupAfter = 0; for (const id of P1.post) { if (seen.has(id)) R.dupAfter++; seen.add(id); }
  P0.close(); P1.close(); return R;
}
// ★[T2126] 갈린 건물 — 이 팔에만 · 되돌림 팔에만 쥔 id 와 그 건물 칸(종류 · 자리 · 임자 · 세운 때)
function heldDiff(R, OLD) {
  const only = (A, B, info) => [...A.held].filter((x) => !B.held.has(x)).slice(0, 4).map((id) => J(info.get(id) || { id }));
  const a = only(R.P1, OLD.P1, R.P1.info), b = only(OLD.P1, R.P1, OLD.P1.info);
  return (a.length || b.length) ? ` · 이 팔만 ${a.join(' ') || '-'} · 되돌림만 ${b.join(' ') || '-'} · 세계 ms ${R.worldMs} ↔ ${OLD.worldMs}` : '';
}
//   ★[T2318] P0 방송 열이 갈린 자리 — 처음 갈린 차례 · 한쪽에만 있는 id 와 그 건물 칸(읽기만)
function p0Diff(R, OLD) {
  const a = R.P0.pre.concat(R.P0.post), b = OLD.P0.pre.concat(OLD.P0.post); let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (i === a.length && i === b.length) return '';
  const A = new Set(a), B = new Set(b), oa = a.filter((x) => !B.has(x)).slice(0, 3).map((id) => J(R.P0.info.get(id) || { id })), ob = b.filter((x) => !A.has(x)).slice(0, 3).map((id) => J(OLD.P0.info.get(id) || { id }));
  return ` · 처음 갈린 차례 ${i}/${a.length}·${b.length} · 이 팔만 ${oa.join(' ') || '-'} · 되돌림만 ${ob.join(' ') || '-'} · 세계 ms ${R.worldMs} ↔ ${OLD.worldMs}`;
}
const sameSet = (a, b) => a.size === b.size && [...a].every((x) => b.has(x));
const sameSeq = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
function judge(R, OLD, label) {   // R = 이 팔 · OLD = 같은 box 손잡이의 되돌림 팔
  const out = [];
  const add = (id, c, m, d) => out.push({ id, c: !!c, m, d });
  if (R.why || OLD.why) { add('pre', false, `[전제] ${label} 판이 섰다`, R.why || OLD.why); return out; }
  add('once', R.dupAfter === 0 && R.again === 0, `${label} ★P1 이 welcome 에 실린 건물을 welcome 뒤 방송으로 또 받지 않는다`, `또 받음 ${R.again} · 겹침 ${R.dupAfter}`);
  add('held', sameSet(R.P1.held, OLD.P1.held) && R.P1.held.size >= 100, `${label} ★P1 이 쥔 건물 id 집합 = 되돌림 팔(빠짐 0 · 늘음 0)`, `고침 ${R.P1.held.size} · 되돌림 ${OLD.P1.held.size}${heldDiff(R, OLD)}`);
  //   ★[T2318 · 하네스만 · 단언 무변(뜻)] P0 방송 열은 **P1 welcome 에 실린 건물(고침이 손대는 몫 · 두 팔 공통)** 로 좁혀 견준다 — 보는 동안 마을 사람이 새로 낸 밭 한 칸(\`vb<rowid>\` 켜짐 방송)이
  //     한 팔에만 P0 둘레에 들어 724 ↔ 725 로 갈렸다(CI 12-20 Ⓑ · P1 이 쥔 집합은 724 ↔ 724 같음). 미끼 ② 는 이 몫을 P0 에서 빼므로 그대로 빨강.
  const W1 = new Set([...R.P1.welIds].filter((id) => OLD.P1.welIds.has(id))), only = (a) => a.filter((id) => W1.has(id));
  add('p0', sameSeq(only(R.P0.pre.concat(R.P0.post)), only(OLD.P0.pre.concat(OLD.P0.post))) && R.P0.post.length >= 300 && W1.size >= 100, `${label} ★이미 있던 손님 P0 이 받는 방송 id 열 = 되돌림 팔(방송은 그대로)`, `고침 ${R.P0.post.length} · 되돌림 ${OLD.P0.post.length} · 견준 몫(P1 welcome 공통) ${W1.size} → ${only(R.P0.pre.concat(R.P0.post)).length} ↔ ${only(OLD.P0.pre.concat(OLD.P0.post)).length}${p0Diff(R, OLD)}`);
  add('count', R.P1.welN + R.P1.pre + R.P1.post.length - R.dupAfter >= R.P1.held.size, `${label} P1 이 받은 건물 수(welcome + 방송 − 겹침)가 쥔 집합을 덮는다`, `${R.P1.welN} + ${R.P1.pre} + ${R.P1.post.length}`);
  return out;
}

(async () => {
  try {
    say('Ⓒ 되돌림(`T2044_WELCOME_ONCE=0`) — 두 번 실림이 서는 팔(전제)');
    const OFF = await runArm({ T2044_WELCOME_ONCE: '0' }, null);
    ok(!OFF.why && OFF.again >= 100 && OFF.P1.welN >= 100 && OFF.P0.post.length >= 300, '[전제] 되돌림 팔 — P1 welcome 건물 ≥ 100 · welcome 에 실린 건물을 방송으로 또 받음 ≥ 100 · P0 방송 ≥ 300', OFF.why || `P1 welcome ${OFF.P1.welN} · 또 받음 ${OFF.again} · 앞 방송 ${OFF.P1.pre} · P0 방송 ${OFF.P0.post.length}`);
    say('Ⓓ 끔 + 되돌림(`T1529_WELCOME_BOX=0` · `T2044_WELCOME_ONCE=0`) — 끔 팔의 옛 모습(③ 같은 길)');
    const OFF0 = await runArm({ T2044_WELCOME_ONCE: '0', T1529_WELCOME_BOX: '0' }, null);
    ok(!OFF0.why && OFF0.again >= 100, '[전제] 끔에서도 같은 길이 선다 — welcome-box 끔 + 되돌림 팔의 "또 받음" ≥ 100', OFF0.why || `P1 welcome ${OFF0.P1.welN} · 또 받음 ${OFF0.again}`);
    say('Ⓐ 켬 기본(env 없음 — 고침 켬 · welcome-box 켬)');
    const ON = await runArm({}, null); for (const x of judge(ON, OFF, 'Ⓐ')) ok(x.c, x.m, x.d);
    say('Ⓑ welcome-box 끔(`T1529_WELCOME_BOX=0`) + 고침 켬');
    const ON0 = await runArm({ T1529_WELCOME_BOX: '0' }, null); for (const x of judge(ON0, OFF0, 'Ⓑ')) ok(x.c, x.m, x.d);

    // ★[T2318] 하네스 스스로 시험(존 기동 0) — 되돌림 팔 P0 열 한가운데에 ㉠ P1 welcome 밖 새 id 하나(마을 사람이 새로 낸 밭 흉내)를 끼우면 p0 초록 · ㉡ P1 welcome 몫 id 하나를 또 끼우면 빨강
    { const k = OFF0.P0 && OFF0.P0.post ? OFF0.P0.post.length >> 1 : 0, mk = (id) => Object.assign({}, OFF0, { P0: Object.assign({}, OFF0.P0, { post: OFF0.P0.post.slice(0, k).concat([id], OFF0.P0.post.slice(k)) }) });
      const w1 = ON0.P1 && [...ON0.P1.welIds][0], a = judge(ON0, mk('vb_t2318_noise'), 'Ⓑ').find((x) => x.id === 'p0'), b = judge(ON0, mk(w1), 'Ⓑ').find((x) => x.id === 'p0');
      ok(!ON0.why && !OFF0.why && a && a.c && b && !b.c, '[T2318] 스스로 시험 — P0 열에 끼운 새 밭 id(welcome 밖)는 안 갈리고 · welcome 몫 id 를 또 끼우면 갈린다', `㉠ ${a && a.c} · ㉡ ${b && b.c}`); }

    // 미끼
    say('\n미끼 둘(파일 무변 · 바꾼 자리 1 · 어느 단언이 빨강인지)');
    { const from = "const T2044_WELCOME_ONCE = process.env.T2044_WELCOME_ONCE !== '0';", to = "const T2044_WELCOME_ONCE = process.env.T2044_WELCOME_ONCE === '1';";
      const n = LB.count(ZSRC, from), r = await runArm({}, { from, to }), j = judge(r, OFF, 'Ⓐ'), red = j.filter((x) => !x.c).map((x) => x.id);
      ok(n === 1 && !r.why && red.includes('once'), '미끼 ① 끔 기본 사본(env 없음이 되돌림이 된다) → Ⓐ "또 받지 않는다" 빨강', `바꾼 자리 ${n} · 빨강 ${red.join(',') || '없음'}${r.why ? ' · ' + r.why : ''}`); }
    { const from = 'ws._t2044 = new Set(blds.map((b) => b.id)); _t2044Socks.add(ws);', to = 'for (const p of players.values()) if (p.ws) { p.ws._t2044 = new Set(blds.map((b) => b.id)); _t2044Socks.add(p.ws); } for (const o of observers.keys()) { o._t2044 = new Set(blds.map((b) => b.id)); _t2044Socks.add(o); }';
      const n = LB.count(ZSRC, from), r = await runArm({}, { from, to }), j = judge(r, OFF, 'Ⓐ'), red = j.filter((x) => !x.c).map((x) => x.id);
      ok(n === 1 && !r.why && red.includes('p0') && !red.includes('once'), '미끼 ② 모든 손님에게 적는 사본(P0 도 "이미 실림"으로 방송을 잃는다) → Ⓐ "P0 방송 그대로" 빨강(또 받지 않는다는 초록)', `바꾼 자리 ${n} · 빨강 ${red.join(',') || '없음'}${r.why ? ' · ' + r.why : ''}`); }
  } finally { await stopAll(); }
  say(`\n=== T2044: ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===`);
  process.exit(fail ? 1 : 0);
})().catch(async (e) => { console.error(e); await stopAll(); process.exit(1); });
