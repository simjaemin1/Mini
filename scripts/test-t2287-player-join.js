#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 2
// === scripts/test-t2287-player-join.js — 「지휘」(켬 = 함께 싸우기)를 누른 플레이어가 제 마을 편으로 싸움에 든다(T2287 · 끔 기본 `T2287_PLAYER_JOIN` · 2026-12-18) ===
//
// ★왜(재민 판정 127 "나서고 싶으면 나섬" — "단추를 누르면 제 편으로 싸우고 맞아. 안 누르면 구경."): 지금 「지휘」는 뜻만 적는 빈 훅이고 싸움 몸의 과녁은 소집된 마을 몸뿐이다(T2189 · T2247).
// 지키는 것(존 0 · 운영 문 그대로 — villages `t2287Join` · `_t2287Pre` · war-live `stepFight` · battle-core 판정 103 손 몸 길):
//   ① 들어감 — 내 마을 싸움만(남의 싸움 · 싸움 없음 거절) · 결판 셈(처음 수 · 살아 있는 수) 무변 · 안 누른 플레이어는 교전 병사 명부에 없다
//   ② 맞음 — 적 몸이 나선 플레이어를 친다(체력이 준다) · 세기 → 플레이어 체력 환산이 비례(연속 — 두 배 세기 = 두 배 깎임)
//   ③ 침 — 내 공격(손 몸 길)이 적 몸 체력을 깎는다 · 공격 안 누르면 적 체력 무변(같은 씨 대조)
//   ④ 빠짐 — 다시 누름 · 싸움터 벗어남(320 px) · 쓰러짐 · 접속 끊김 · 교전 끝 — 빠지면 명부에서 사라지고 그 뒤로 안 맞는다 · 죽은 수 셈 무변
//   ⑤ 저장 — 스냅 쌀 때 플레이어 병사는 빠졌다가 같은 자리로 돌아온다
//   ⑤b 같은 ① ~ ⑤ 를 방향 있는 판(T1549 `dir` — 판정 103 손 몸 식)으로 한 번 더(서버 기본은 방향 없는 판 `k=0.45`)
//   ⑥ 끔(미설정 · `=0` 두 팔 — 아이 판) — `t2287Join` 은 거절 · 같은 교전 400걸음의 몸 자리 · 체력 지문 = 켬 판에서 아무도 안 누른 교전과 같다
//   ⑦ 미끼: M1 맞은 세기를 플레이어에 안 냄 ⇒ ② 빨강 · M2 빠짐 반경 검사를 없앰 ⇒ ④ 빨강(바꾼 자리 villages.js 각 한 곳)
// 실행: node scripts/test-t2287-player-join.js   (약 5초)
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module');
const { execFileSync } = require('child_process');
if (require.main === module) require('./lib-port').noCentral();   // [T1288] central 없이 존 모듈을 싣는다 — 기본 localhost:3010(남의 central)에 안 붙게
const ROOT = path.join(__dirname, '..');
const MODE = process.argv[2] || 'main';
const HURT_LINE = '    if (hooks && hooks.hurt) hooks.hurt(hp, w.atk && side === \'B\' ? w.atk.name : w.def && w.def.name, kind);';
const FAR_LINE = '    if (!near) { _t2287Drop(f, pid, \'far\'); continue; }';
const BAITS = { m1: ['M1 맞은 세기를 플레이어에 안 냄', HURT_LINE, '    void hooks;'], m2: ['M2 빠짐 반경 검사 없앰', FAR_LINE, '    void near;'] };

function load() {
  process.env.ENABLE_VILLAGES = '0';
  const B = BAITS[process.env.T2287_BAIT || ''];
  if (B) {   // 미끼 — villages.js 한 곳만 바꾼 사본을 같은 자리 이름으로 싣는다
    const f = path.join(ROOT, 'server', 'villages.js'); const orig = Module._extensions['.js'];
    Module._extensions['.js'] = function (m, file) { if (file !== f) return orig(m, file);
      let s = fs.readFileSync(f, 'utf8'); const n = s.split(B[1]).length - 1; if (n !== 1) { console.log(JSON.stringify({ err: 'bait n=' + n })); process.exit(3); } s = s.replace(B[1], B[2]); return m._compile(s, f); };
  }
  const WL = require('../server/war-live').createWarLive({ cellPx: 32, pxPerM: 32, tickHz: 30 });
  const V = require('../server/villages');
  return { WL, V };
}
// 꾸민 교전 — 갑(A · dbId 1) 창 셋 ↔ 을(B · dbId 2) 창 셋 · 자리는 m(px = m × 32)
function world(WL, V, players) {
  const H = V.__p3Bind({ warLive: WL, deps: { isTerrainBlockedLocal: () => false, players, moveSpeed: 64, broadcast: () => {} }, _warNoCollide: true, _warStat: {}, warBodies: new Map() });
  const w = { id: 7, born: 3, phase: 'battle', atk: { dbId: 1, name: '갑' }, def: { dbId: 2, name: '을' } };
  const f = WL.makeFight(w, null); f.physical = false;
  let k = 0;
  const npc = (side, x, y) => { const pid = 'n' + (++k); const p = { pid, isNpc: true, x: x * 32, y: y * 32, hp: 100, maxHp: 100 }; players.set(pid, p); WL.enlist(f, side, { pid, type: 'spear' }, p); return p; };
  return { H, w, f, npc, body: { w, fight: f } };
}
function guest(players, pid, x, y) { const p = { pid, x: x * 32, y: y * 32, hp: 100, maxHp: 100, isDown: false, aimX: 1, aimY: 0 }; players.set(pid, p); return p; }
function hooksFor(p, vid, log) {
  return { vid, hurt: (hp) => { log.hurt.push(hp); if (p.isDown || log.god) return; p.hp = Math.max(0, p.hp - hp); if (p.hp <= 0) p.isDown = true; }, left: (why, out) => log.left.push([why, out]) };
}
const step = (WL, H, body, n, each) => { for (let i = 0; i < n; i++) { if (each) each(i); if (H._t2287Pre) H._t2287Pre(body); WL.stepFight(body.fight); } };
const finger = (f) => require('crypto').createHash('sha1').update(JSON.stringify(f.ctx.units.map((u) => [u.side, +u.x.toFixed(6), +u.y.toFixed(6), +u.hp.toFixed(6), u.st]))).digest('hex').slice(0, 12);
// 같은 교전 400걸음(아무도 안 누름) — 켬 · 끔 지문
function plain() { const { WL, V } = load(); const P = new Map(); const S = world(WL, V, P);
  for (const [s, x] of [['A', 40], ['A', 40.5], ['A', 41], ['B', 44], ['B', 44.5], ['B', 45]]) S.npc(s, x, 40 + (x % 1) * 2);
  WL.orderAdvance(S.f, 'A'); WL.orderAdvance(S.f, 'B'); step(WL, S.H, S.body, 400); return finger(S.f); }

if (MODE === 'plain') { console.log(JSON.stringify({ fp: plain() })); process.exit(0); }
if (MODE === 'offjoin') {   // 끔 팔 — 들어감 거절
  const { WL, V } = load(); const P = new Map(); const S = world(WL, V, P); S.npc('A', 40, 40); S.npc('B', 44, 40); step(WL, S.H, S.body, 2);
  S.H.state.warBodies.set(7, S.body); const g = guest(P, 'G', 41, 40); const r = V.t2287Join(g, 'W7', hooksFor(g, 2, { hurt: [], left: [] }));
  console.log(JSON.stringify({ ok: r.ok, reason: r.reason, units: S.f.ctx.units.length, flag: !!S.H.T2287_PLAYER_JOIN })); process.exit(0);
}

let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) pass++; else fail++; console.log(`  ${c ? '✓' : '✗'} ${m}${d !== undefined ? '  ' + d : ''}`); };
const J = (o) => JSON.stringify(o);
const R = {};   // 미끼 판이 읽는 칸

function core() {
  process.env.T2287_PLAYER_JOIN = '1';
  const { WL, V } = load();
  // ① 들어감
  console.log('\n① 들어감');
  const P = new Map(); const S = world(WL, V, P);
  const e1 = S.npc('A', 40, 40); const al = S.npc('B', 90, 90);   // 적 하나는 곁에 · 우리 편은 멀리(혼자 맞붙게)
  S.H.state.warBodies.set(7, S.body);
  const g = guest(P, 'G', 41.2, 40), log = { hurt: [], left: [] };
  WL.orderAdvance(S.f, 'A'); WL.orderAdvance(S.f, 'B'); step(WL, S.H, S.body, 1);
  const startB = S.f.ctx.sides.B.start, startA = S.f.ctx.sides.A.start, ac0 = J(WL.aliveCounts(S.f));
  const other = guest(P, 'O', 41, 41), olog = { hurt: [], left: [] };
  ok(!V.t2287Join(other, 'W7', hooksFor(other, 9, olog)).ok, '남의 마을 싸움 = 거절');
  ok(!V.t2287Join(other, 'W8', hooksFor(other, 2, olog)).ok, '없는 싸움 = 거절');
  const r = V.t2287Join(g, 'W7', hooksFor(g, 2, log));
  ok(r.ok && r.side === 'B', '내 마을(막는 쪽) 싸움 = 들어감 · 편 B', J(r));
  ok(S.f.ctx.sides.B.start === startB && S.f.ctx.sides.A.start === startA && J(WL.aliveCounts(S.f)) === ac0, '결판 셈(처음 수 · 살아 있는 수) 무변', J({ startB, now: S.f.ctx.sides.B.start, ac: WL.aliveCounts(S.f) }));
  ok(S.f.ctx.units.filter((u) => u.pc).length === 1 && !S.f.ctx.units.some((u) => u.x === other.x / 32 && u.y === other.y / 32), '명부의 손 몸 = 누른 사람 하나 · 안 누른 사람은 없음');
  // ② 맞음
  console.log('\n② 맞음');
  const hp0 = g.hp, eHp0 = S.f.ctx.units.find((u) => u.agent === e1.pid).hp;
  for (let i = 0; i < 600 && !log.hurt.length; i++) step(WL, S.H, S.body, 1);
  R.hit = log.hurt.length; R.hp = g.hp;
  ok(log.hurt.length > 0 && g.hp < hp0, '적 몸이 나선 플레이어를 친다(공격 안 함 · 첫 대까지)', J({ hits: log.hurt.length, hp: +g.hp.toFixed(1) }));
  const eu = S.f.ctx.units.find((u) => u.agent === e1.pid);
  ok(Math.abs(eu.hp - eHp0) < 1e-9, '공격 안 누름 = 적 체력 무변(내 몸은 혼자 안 친다)', J({ e0: eHp0, e1: eu.hp }));
  { const pu = S.f.ctx.units.find((u) => u.pc), h0 = g.hp, n0 = log.hurt.length; pu._onHurt(2); const a = h0 - g.hp; const h1 = g.hp; pu._onHurt(4); const b = h1 - g.hp; log.hurt.length = n0;
    ok(a > 0 && Math.abs(b - 2 * a) < 1e-9, '세기 → 체력 환산 비례(2 → ' + a.toFixed(3) + ' · 4 → ' + b.toFixed(3) + ' — 문턱 0)'); g.hp = h0; }
  ok(S.f.ctx.sides.B.dead === 0, '맞아도 막는 쪽 죽은 수 셈 무변', S.f.ctx.sides.B.dead);
  // ③ 침
  console.log('\n③ 침');
  g.hp = 100; g.isDown = false; log.god = true;   // 이 칸은 내 공격만 본다(맞아도 안 깎이게 — 맞는 것은 ② 가 봤다)
  const eBefore = eu.hp;
  step(WL, S.H, S.body, 300, () => { const dx = e1.x - g.x, dy = e1.y - g.y; V.t2287Swing(g, dx, dy); });
  log.god = false;
  R.dealt = eBefore - eu.hp;
  ok(eu.hp < eBefore, '내 공격(손 몸 길)이 적 몸 체력을 깎는다', J({ before: +eBefore.toFixed(2), after: +eu.hp.toFixed(2), sw: S.f.ctx._t1549 && S.f.ctx._t1549.n }));
  // ④ 빠짐
  console.log('\n④ 빠짐');
  ok(V.t2287Leave(g, 'self') && !S.f.ctx.units.some((u) => u.pc) && g._t2287 == null, '다시 누름 → 명부에서 빠짐');
  const nh = log.hurt.length; step(WL, S.H, S.body, 120); ok(log.hurt.length === nh, '빠진 뒤로 안 맞는다', log.hurt.length - nh);
  g.hp = 100; g.isDown = false; V.t2287Join(g, 'W7', hooksFor(g, 2, log)); g.x = 41.2 * 32 + 900; R.dbg = S.f.ctx.units.filter((u) => !u.pc).map((u) => [u.side, Math.round(u.x * 32), Math.round(u.y * 32), +u.hp.toFixed(1)]); R.g = [g.x, g.y, g._t2287]; step(WL, S.H, S.body, 1);
  R.far = log.left.some((x) => x[0] === 'far');
  ok(R.far && !S.f.ctx.units.some((u) => u.pc), '싸움터 벗어남(가장 가까운 싸우는 몸까지 320 px 넘음) → 빠짐', J({ left: log.left.map((x) => x[0]), u: R.dbg, g: R.g }));
  g.x = 41.2 * 32; V.t2287Join(g, 'W7', hooksFor(g, 2, log)); g.hp = 0; g.isDown = true; step(WL, S.H, S.body, 1);
  ok(log.left.some((x) => x[0] === 'down') && S.f.ctx.sides.B.dead === 0, '쓰러짐 → 빠짐 · 죽은 수 셈 무변(포로 · 노획 · 마을 사람 죽음 수에 안 든다)');
  g.hp = 100; g.isDown = false; V.t2287Join(g, 'W7', hooksFor(g, 2, log)); P.delete('G'); step(WL, S.H, S.body, 1);
  ok(log.left.some((x) => x[0] === 'gone'), '접속 끊김 → 빠짐'); P.set('G', g);
  V.t2287Join(g, 'W7', hooksFor(g, 2, log)); S.H._t2287End(S.f);
  ok(log.left.some((x) => x[0] === 'end') && !S.f.ctx.units.some((u) => u.pc), '교전 끝 → 빠짐');
  const sur = WL.buildRes ? null : null; void sur; void al;
  // ⑤ 저장
  console.log('\n⑤ 저장');
  V.t2287Join(g, 'W7', hooksFor(g, 2, log)); const n0 = S.f.ctx.units.length, at = S.f.ctx.units.findIndex((u) => u.pc);
  const b = S.H._t2287Strip(); const mid = S.f.ctx.units.some((u) => u.pc); S.H._t2287Unstrip(b);
  ok(!mid && S.f.ctx.units.length === n0 && S.f.ctx.units.findIndex((u) => u.pc) === at, '쌀 때만 빠지고 같은 자리로 돌아온다');
  // 결판 몫 — 살아 있는 손 몸이 있어도 결판 살아남은 수 · 궤주 셈에 안 든다
  { const res = WL.settle ? null : null; void res; const ac = WL.aliveCounts(S.f); const own = S.f.ctx.units.filter((u) => u.side === 'B' && u.hp > 0 && !u.pc).length; ok(ac.aliveB === own, '살아 있는 수(궤주 계기 · 화면 A · B) = 마을 몸만', J({ ac, own })); }
}

function sub(mode, env) { const e = Object.assign({}, process.env, env); delete e.T2287_PLAYER_JOIN; if (env.T2287_PLAYER_JOIN != null) e.T2287_PLAYER_JOIN = env.T2287_PLAYER_JOIN;
  try { return JSON.parse(execFileSync(process.execPath, [__filename, mode], { env: e, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim().split('\n').pop()); } catch (x) { return { err: String(x.message).slice(0, 200) }; } }

if (MODE === 'core') { try { core(); } catch (e) { R.err = String(e.message); } console.log(JSON.stringify({ pass, fail, R })); process.exit(0); }
if (MODE === 'bait') { try { core(); } catch (e) { R.err = String(e.message); } console.log(JSON.stringify({ pass, fail, R })); process.exit(0); }

console.log('\n=== T2287 나선 플레이어(`T2287_PLAYER_JOIN`) ===');
console.log('\n0 글자');
{ const V = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8'), Z = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8');
  ok(/const T2287_PLAYER_JOIN = process\.env\.T2287_PLAYER_JOIN === '1';/.test(V) && /const T2287_PLAYER_JOIN = process\.env\.T2287_PLAYER_JOIN === '1';/.test(Z), '손잡이 끔 기본(`=== \'1\'`) · 존 · 마을 두 자리');
  ok(V.split(HURT_LINE).length === 2 && V.split(FAR_LINE).length === 2, '미끼 자리 각 한 곳'); }
core();
console.log('\n⑤b 방향 있는 판(`T1549_FIGHT_LEN=dir,k=0.45` — 판정 103 손 몸 식) · 같은 ① ~ ⑤');
{ const d = sub('core', { T2287_PLAYER_JOIN: '1', T1549_FIGHT_LEN: 'dir,k=0.45' });
  ok(!d.err && d.pass >= 14 && d.fail === 0 && d.R.hit > 0 && d.R.dealt > 0, '방향 있는 판도 맞고 · 친다 · 빠진다', J(d)); }
console.log('\n⑥ 끔 두 팔');
{ const on = sub('plain', { T2287_PLAYER_JOIN: '1' }), off = sub('plain', {}), off0 = sub('plain', { T2287_PLAYER_JOIN: '0' });
  ok(on.fp && on.fp === off.fp && off.fp === off0.fp, '아무도 안 누른 교전 400걸음 지문 — 켬 = 미설정 = `=0`', J({ on: on.fp, off: off.fp, off0: off0.fp }));
  const j0 = sub('offjoin', {}), j00 = sub('offjoin', { T2287_PLAYER_JOIN: '0' });
  ok(j0.ok === false && j00.ok === false && j0.reason === '꺼져 있음' && !j0.flag && !j00.flag, '끔(미설정 · `=0`) — 들어감 거절 · 명부 무변', J({ j0, j00 })); }
console.log('\n⑦ 미끼');
{ const m1 = sub('bait', { T2287_PLAYER_JOIN: '1', T2287_BAIT: 'm1' }), m2 = sub('bait', { T2287_PLAYER_JOIN: '1', T2287_BAIT: 'm2' });
  ok(!m1.err && m1.R && m1.R.hit === 0 && m1.R.hp === 100 && m1.fail > 0, '미끼 ' + BAITS.m1[0] + ' — 바꾼 자리 1곳(server/villages.js · 맞은 세기를 플레이어에 안 냄) ⇒ ② 빨강', J({ fail: m1.fail, R: m1.R, err: m1.err }));
  ok(!m2.err && m2.R && m2.R.far === false && m2.fail > 0, '미끼 ' + BAITS.m2[0] + ' — 바꾼 자리 1곳(server/villages.js · 빠짐 반경 검사 없앰) ⇒ ④ 빨강', J({ fail: m2.fail, R: m2.R && { far: m2.R.far }, err: m2.err })); }
console.log(`\nT2287 ${pass}/${fail}`);
process.exit(fail ? 1 : 0);
