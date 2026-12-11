#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 2
// === scripts/test-t2029-beast-reenter.js — 빈 숲에 이웃 숲의 어린 짐승이 걸어 든다(T2029 · 손잡이 `T2029_BEAST_REENTER` 끔 기본) · 몸 표 정본 함수 · 자식 판 · 미끼 둘 ======
//
// ★왜 [T2029 · PM 권고 갈래 · 재민 답 전] `resettle` 의 문턱 둘(받는 쪽 2 % 미만 · 주는 쪽 30 % 초과)을 걷고 어린 몸의 흩어짐(고증 p · 나이 창)과 받는 쪽 빈 몫(1 − n/K)으로 잇는다.
//   판은 정본 `server/beast-body.js create()` 하나로 꾸민다(지형 · 존 0) — 무리터 A(20 × 20 칸 · 칸마다 몸 하나 · 나이 고루) · B(곁 20 × 20 칸 · 비었거나 채움) · 600날.
//   ① [상황] 손잡이 기본 끔(`'1'` 만 켬) — 끔 판은 흩어짐 셈 칸(`re29`)이 아예 안 선다 · 같은 판 몸 수 바이트 같음(미설정 = '0')
//   ② ★보존 — 날마다 살아 있는 몸 = 처음 + 태어남 − 죽음(어긋남 0) · B 의 몸은 다 A 에서 걸어 왔거나 B 에서 난 몸(없던 몸 0) · 옮겨 든 몸 > 0 · 암수 · 난 날 그대로
//   ③ ★받는 쪽이 찰수록 덜 든다 — B 빈 판 > 50 % 판 > 0 · 90 % 판 ≤ 50 % 판 · 빈 판의 1/4 아래 · B 꽉 찬 판 = 0
//   ④ ★암컷이 든 뒤 번식 — B 에서 난 새끼의 어미가 A 에서 걸어 온 몸
//   ⑤ 박자 무관 — 14일 박자 ↔ 7일 박자 떠난 몸 수가 ±20 % 안(굴림 확률 = 1 − exp(−d × 겹친 날))
// 미끼(MUT · 빨강이어야 한다 · 바꾼 자리 하나씩): room(받는 쪽 빈 몫을 안 읽음 → ③) · spawn(걸어 가는 대신 B 에 새 몸 → ②)
// 실행: node scripts/test-t2029-beast-reenter.js   (존 0 · DB 0 · 몇 초)
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const MODE = process.env.T2029_TB_MODE || '';
const MUT_SWAP = {
  room: ['beast-body.js', '      const room = 1 - nOf(a[0]) / Ka; if (!(room > 0)) continue;', '      const room = 1;'],
  spawn: ['beast-body.js', '      b.walk = { to: a[0], at: a[2] }; W.st.walkers++;', "      _put({ id: W.next++, sp: b.sp, sex: b.sex, born: b.born, mom: -1, home: a[0], cx: KX(a[2]), cy: KY(a[2]), mat: 0, mid: null, hp: 0, tr: 0, walk: null }); W.st.walkers++;"],
};
if (MODE) child(); else parent();

function child() {
  const MUT = process.env.T2029_MUTANT || '';
  if (MUT) {   // 메모리 안 글자 바꿈(정본 파일 무접촉)
    const [f, needle, rep] = MUT_SWAP[MUT];
    const orig = Module.prototype._compile;
    Module.prototype._compile = function (src, fn) { if (fn.endsWith(path.sep + f)) src = src.split(needle).join(rep); return orig.call(this, src, fn); };
  }
  const BB = require(path.join(ROOT, 'server/beast-body.js'));
  const fillB = +process.env.T2029_TB_FILLB || 0, beat = +process.env.T2029_TB_BEAT || 14;
  const B = BB.create({ L_GAMEMAX: 100, L_GAMER: 0.002, huntTake: () => 0, species: ['deer', 'wild_boar', 'arctic_hare'], scale: 100 });
  const la = new Map(), lb = new Map();
  for (let x = 10; x < 30; x++) for (let y = 10; y < 30; y++) la.set(x + ',' + y, 100);
  for (let x = 31; x < 51; x++) for (let y = 10; y < 30; y++) lb.set(x + ',' + y, fillB);
  B.migrate('A', la, 10); B.migrate('B', lb, 10);
  for (const b of B.W.bodies.values()) b.born = 400 - (BB.h32(b.id, 1, 2029) % 400);   // 판은 날 401 부터 · 나이 고루(1 ~ 400날) — 흩어지는 창을 판 안에서 지난다
  const idsA = new Set([...B.W.homes.get('A')]), idsB0 = new Set([...(B.W.homes.get('B') || [])]);
  const born0 = new Map(); for (const b of B.W.bodies.values()) born0.set(b.id, [b.sex, b.born, b.sp]);
  let bad = 0, sent = 0;
  for (let day = 401; day <= 1000; day++) {
    const a = B.audit(day); if (a && a.bad) bad++;
    for (const v of ['A', 'B']) {
      if (day % 7 === 0) B.breedWeek(v, day);
      B.walkDay(v, day);
      if (day % beat === 0) sent += B.resettle(v, day);
    }
  }
  const inB = [...(B.W.homes.get('B') || [])].map((id) => B.W.bodies.get(id));
  let fromA = 0, bornB = 0, alien = 0, kept = 0, momFromA = 0;
  for (const b of inB) {
    if (idsA.has(b.id)) { fromA++; const o = born0.get(b.id); if (o && o[0] === b.sex && o[1] === b.born && o[2] === b.sp) kept++; }
    else if (idsB0.has(b.id)) {}
    else if (b.mom > 0 && born0.has(b.id) === false && (B.W.bodies.has(b.mom) ? B.W.bodies.get(b.mom) : true)) { bornB++; if (idsA.has(b.mom)) momFromA++; }
    else alien++;
  }
  // 없던 몸 = 처음 몸도 아니고 어미가 있는 새끼도 아닌 몸
  for (const b of B.W.bodies.values()) if (!born0.has(b.id) && !(b.mom > 0)) alien++;
  const st = B.W.st;
  fs.writeFileSync(process.env.T2029_TB_OUT, JSON.stringify({ re29: st.re29, sent, bad, alive: B.alive(), expect: B.expect(), born: st.born, inB: inB.length, fromA, kept, bornB, momFromA, alien, nA: B.nOf('A') }));
}

function parent() {
  let pass = 0, fail = 0;
  const ok = (c, name, info) => { if (c) pass++; else fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${name}${info ? ' — ' + info : ''}`); };
  const MUT = process.env.T2029_MUTANT || '';
  const dir = require('./lib-tmp').dir('t2029_tb');
  let n = 0;
  const run = (extra) => {
    const out = path.join(dir, 'o' + (n++) + '.json');
    const env = Object.assign({}, process.env, { T2029_TB_MODE: 'run', T2029_TB_OUT: out, T2029_MUTANT: MUT }, extra);
    for (const k of Object.keys(extra)) if (extra[k] === undefined) delete env[k];
    const r = spawnSync(process.execPath, [__filename], { cwd: ROOT, env, encoding: 'utf8' });
    if (r.status !== 0) console.log(r.stdout.slice(-1500) + r.stderr.slice(-2500));
    try { return JSON.parse(fs.readFileSync(out, 'utf8')); } catch (e) { return {}; }
  };
  // ① 손잡이 기본 끔
  const off = run({ T2029_BEAST_REENTER: undefined }), off0 = run({ T2029_BEAST_REENTER: '0' }), offT = run({ T2029_BEAST_REENTER: 'true' });
  ok(off.re29 === undefined && offT.re29 === undefined && JSON.stringify(off) === JSON.stringify(off0), '① 끔 기본(미설정 · \'0\' · \'true\') — 흩어짐 칸 안 섬 · 미설정 = \'0\' 같은 판', `미설정 inB ${off.inB} · '0' inB ${off0.inB}`);
  const on = run({ T2029_BEAST_REENTER: '1' });
  ok(on.bad === 0 && on.alive === on.expect, '② 보존 — 날마다 어긋남 0 · 살아 있는 몸 = 처음 + 태어남 − 죽음', `어긋난 날 ${on.bad} · ${on.alive}/${on.expect}`);
  ok(on.fromA > 0 && on.alien === 0 && on.kept === on.fromA && on.re29 === on.sent, '② B 의 몸 = A 에서 걸어 온 몸 + B 에서 난 몸(없던 몸 0 · 암수 · 난 날 · 종 그대로)', `걸어 든 ${on.fromA} · 그대로 ${on.kept} · 없던 ${on.alien} · 떠남 ${on.re29}`);
  const f50 = run({ T2029_BEAST_REENTER: '1', T2029_TB_FILLB: '50' }), f90 = run({ T2029_BEAST_REENTER: '1', T2029_TB_FILLB: '90' }), f100 = run({ T2029_BEAST_REENTER: '1', T2029_TB_FILLB: '100' });
  ok(on.sent > 20 && f50.sent < on.sent && f50.sent > 0 && f90.sent <= f50.sent && f90.sent < on.sent / 4 && f100.sent === 0, '③ 받는 쪽이 찰수록 덜 든다 — 빈 B ↔ 50 % ↔ 90 % ↔ 꽉 찬 B', `${on.sent} ↔ ${f50.sent} ↔ ${f90.sent} ↔ ${f100.sent}`);
  ok(on.momFromA > 0, '④ 암컷이 든 뒤 번식 — B 에서 난 새끼의 어미가 A 에서 걸어 온 몸', `B 새끼 ${on.bornB} · 그 가운데 어미가 A 몸 ${on.momFromA}`);
  const b7 = run({ T2029_BEAST_REENTER: '1', T2029_TB_BEAT: '7' });
  ok(Math.abs(b7.sent - on.sent) <= 0.2 * on.sent, '⑤ 박자 무관 — 14일 ↔ 7일 떠난 몸 ±20 % 안', `${on.sent} ↔ ${b7.sent}`);
  console.log(`\n=== ${pass + fail}건 중 PASS ${pass} · FAIL ${fail}${MUT ? ' · 미끼 ' + MUT : ''} ===`);
  if (!MUT && !fail) {   // 미끼 — 하나하나 빨강이어야 한다(바꾼 자리 = 정본에 바늘이 꼭 한 번)
    const src = fs.readFileSync(path.join(ROOT, 'server/beast-body.js'), 'utf8');
    const bait = (m) => ({ n: src.split(MUT_SWAP[m][1]).length - 1, red: spawnSync(process.execPath, [__filename], { cwd: ROOT, env: Object.assign({}, process.env, { T2029_MUTANT: m }), encoding: 'utf8' }).status !== 0 });
    { const r = bait('room'); ok(r.n === 1 && r.red, '★미끼 room — 받는 쪽 빈 몫(1 − n/K)을 안 읽으면 ③ 이 빨강', `바꾼 자리 ${r.n} · ${r.red ? '빨강' : '초록'}`); }
    { const r = bait('spawn'); ok(r.n === 1 && r.red, '★미끼 spawn — 걸어 가는 대신 B 에 새 몸을 세우면 ② 가 빨강', `바꾼 자리 ${r.n} · ${r.red ? '빨강' : '초록'}`); }
    console.log(`\n=== 미끼 뒤 ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===`);
  }
  process.exit(fail ? 1 : 0);
}
