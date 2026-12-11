#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2
// === scripts/test-t2061-scale-house-first.js — 저울 안에서 집 안전망을 먼저(T2061 · S1 · 끔 기본 `T2061_SCALE_HOUSE_FIRST`) ===
//
// ★왜: T2056 덧 — 직업 저울(`T1545_JOB_SCALE`) 켠 묶음은 피커가 저울 식량 줄에서 먼저 나가 맨 끝 집 안전망(`★주거 압박` · 저울 켬이면
//   `!T1545_JOB_SCALE` 로 닫힘)에 한 번도 안 닿았다(정본 첫 100날 371번 ↔ 묶음 0번 · 나무꾼-날 17,176 ↔ 965). 곳간이 넉넉한 덫 마을도 식량 일을 골랐다.
//  ① 손잡이 값 — `=1` 은 저울 켬일 때만 1 · `=2` 는 저울 끔일 때만 2 · 그 밖(미설정 · 'true' · 짝 안 맞음) = 0
//  ② 저울 끔 + 미설정 ↔ `=1` — 열흘 궤적(직업 · 주거 · 피커 답) 글자 같음(저울 끔에 `=1` 은 무동작)
//  ③ 저울 켬(묶음) + 미설정 ↔ T2061 줄을 걷어낸 사본 — 열흘 궤적 글자 같음(= T2056 묶음 코드 그대로) · `=2` 도 같음
//  ④ 저울 켬 + `=1` — 곳간 넉넉한 덫 마을(사람 24 · 지은 침상 20 · 나무 0 · 식량 5,000 ≥ 24 × 30)에서 피커가 나무꾼을 답한다 ·
//     ★자명 통과 금지: 같은 마을에서 묶음(미설정)은 나무꾼을 안 답한다(결함이 실제로 보인다)
//  ⑤ 저울 끔 + `=2` — 정본 세계에서 같은 당김(맞음 셈 > 0 · 나무꾼)
//  ⑥ 곳간이 기근 문(N × 30날) 밑이면 `=1` 도 안 당긴다(맞음 셈 0)
//  ⑦ 미끼 둘 — 손잡이를 안 보는 사본 · 기근 문 조건을 뺀 사본 → 빨강
// 실행: node scripts/test-t2061-scale-house-first.js   (몇 초 · 서버 안 띄움)
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const SRC_PATH = path.join(ROOT, 'sim', 'economy-sim.js');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const say = (m) => console.log(m);

// ── 아이 판: 손잡이는 모듈 적재 때 읽는 상수라 env 마다 새 프로세스 · 사본은 sim/ 자리 이름으로 컴파일(상대 require 그대로) ──
const CHILD = `
const Module = require('module'); const fs = require('fs'); const path = require('path');
const F = process.argv[1], SRC = process.argv[2], FOOD = +process.argv[3];
const _l = console.log; console.log = () => {};
const m = new Module(F, null); m.filename = F; m.paths = Module._nodeModulePaths(path.dirname(F));
m._compile(fs.readFileSync(SRC, 'utf8'), F);
const E = m.exports; if (E.setSeed) E.setSeed(1);
const OG = require(path.join(path.dirname(F), '..', 'server', 'ore-goods'));
const lp = { fertility: 1.2, arable: 1, water: 0.8, wood: 0.67, game: 0.74, stone: 0.2, ore: 0.1, size: 400, baseSize: 400, woodSustain: 12.61, fishSustain: null,
  forageSustain: 9.87, marginalQ: 0.497, coastal: false };
const fill = (v) => { v.storage.wood = 0; v.storage.food = FOOD; v.storage.tool = 40; v.storage.clothes = 40; v.storage.stone = 0; v.storage.weapon = 0;
  v.storage.ore = 0; for (const k of OG.ids) if (k in v.storage) v.storage[k] = 0; };
const v = E.createVillage({ ...lp, name: '시험농촌', initialPop: 24 });
v._world = { picker: 'rational', villages: [v], day: 0 };
v.housing = 20; fill(v); for (const n of v.npcs) n.lastJobChangeDay = -100;
v._t400Live = true; v._mapBeds = 20;
const tr = [];
for (let d = 1; d <= 10; d++) { v._world.day = d; fill(v); E.tickVillage(v, d);
  tr.push([String(E._pickDeficitJobRationalForTest(v, v._world)), v.npcs.map((n) => n.currentJob).join(','), +v.housing.toFixed(6), v.npcs.length]); }
console.log = _l;
process.stdout.write(JSON.stringify({ knob: E.T2061_SCALE_HOUSE_FIRST, scale: E.T1545_JOB_SCALE, st: Object.assign({}, E._t2061Stat), tr }));
`;
const BUNDLE = { T1545_JOB_SCALE: '1', T1769_K_FOOD_MARG: '1', T1769_BIRTH_IN_K: '1', T1783_K_FIELD_FULL: '1' };
function run(env, srcFile, food) {
  const e = Object.assign({}, process.env);
  for (const k of ['T2061_SCALE_HOUSE_FIRST', 'NODE_OPTIONS', ...Object.keys(BUNDLE)]) delete e[k];
  Object.assign(e, env);
  const out = execFileSync(process.execPath, ['-e', CHILD, SRC_PATH, srcFile || SRC_PATH, String(food || 5000)], { env: e, cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 << 20 });
  return JSON.parse(out.trim().split('\n').pop());
}
const J = (r) => JSON.stringify(r.tr);
const firstPick = (r) => r.tr[0][0];

const lt = require('./lib-tmp');
const dir = lt.dir('t2061');
const SRC = fs.readFileSync(SRC_PATH, 'utf8');
const GUARD = "  if (T2061_SCALE_HOUSE_FIRST && foodEquiv >= N * t1419Days(v, null, 30, 'famine')) {";
// T2061 피커 줄(넷)을 걷어낸 사본 = T2056 묶음 코드
const BLOCK_RE = /\n  if \(T2061_SCALE_HOUSE_FIRST && foodEquiv >= N \* t1419Days\(v, null, 30, 'famine'\)\) \{[^\n]*\n[^\n]*_t2061Stat\.looks\+\+;\n[^\n]*_t2061Stat\.picks\+\+; return 'lumberjack'; \}\n  \}/;
const stripped = path.join(dir, 'stripped.js');
const nBlock = (SRC.match(new RegExp(BLOCK_RE.source, 'g')) || []).length;
fs.writeFileSync(stripped, SRC.replace(BLOCK_RE, ''));

function checks(srcFile) {
  const R = []; const add = (id, c, m, x) => R.push({ id, ok: !!c, m, x });
  const offU = run({}, srcFile), off1 = run({ T2061_SCALE_HOUSE_FIRST: '1' }, srcFile), off2 = run({ T2061_SCALE_HOUSE_FIRST: '2' }, srcFile);
  const kU = run(BUNDLE, srcFile), k1 = run({ ...BUNDLE, T2061_SCALE_HOUSE_FIRST: '1' }, srcFile), k2 = run({ ...BUNDLE, T2061_SCALE_HOUSE_FIRST: '2' }, srcFile);
  const kT = run({ ...BUNDLE, T2061_SCALE_HOUSE_FIRST: 'true' }, srcFile);
  const kS = run(BUNDLE, stripped);
  const k1lean = run({ ...BUNDLE, T2061_SCALE_HOUSE_FIRST: '1' }, srcFile, 100);   // 식량 100 < 24 × 30 = 720
  add('knob', offU.knob === 0 && off1.knob === 0 && off2.knob === 2 && kU.knob === 0 && k1.knob === 1 && k2.knob === 0 && kT.knob === 0,
    '① 손잡이 값 — =1 은 저울 켬만 · =2 는 저울 끔만 · 그 밖 0', [offU.knob, off1.knob, off2.knob, kU.knob, k1.knob, k2.knob, kT.knob].join(' '));
  add('off-same', J(offU) === J(off1) && off1.st.looks === 0, '② 저울 끔 — 미설정 ↔ =1 열흘 궤적 글자 같음 · 셈 0', off1.st.looks);
  add('k-same', J(kU) === J(kS) && J(k2) === J(kU) && J(kT) === J(kU) && kU.st.looks === 0, '③ 저울 켬 — 미설정 = T2061 줄 걷은 사본(T2056 묶음) · =2 · \'true\' 도 같음', `걷은 줄 덩이 ${nBlock}`);
  add('k1-lj', firstPick(k1) === 'lumberjack' && k1.st.picks > 0, '④ 저울 켬 + =1 — 곳간 넉넉한 덫 마을(사람 24 · 침상 20 · 나무 0) 피커가 나무꾼', `${firstPick(k1)} · 맞음 ${k1.st.picks}/${k1.st.looks}`);
  add('k-defect', firstPick(kU) !== 'lumberjack' && kU.tr.slice(0, 3).every((t) => t[0] !== 'lumberjack'), '④ 자명 통과 금지 — 같은 마을 묶음(미설정)은 나무꾼을 안 답함', kU.tr.slice(0, 3).map((t) => t[0]).join(' '));
  add('c2-lj', firstPick(off2) === 'lumberjack' && off2.st.picks > 0, '⑤ 저울 끔 + =2 — 정본 세계 같은 당김(나무꾼 · 맞음 > 0)', `${firstPick(off2)} · 맞음 ${off2.st.picks}/${off2.st.looks}`);
  add('lean', k1lean.knob === 1 && k1lean.st.picks === 0, '⑥ 곳간이 기근 문(N × 30날) 밑이면 =1 도 안 당김', `맞음 ${k1lean.st.picks}/${k1lean.st.looks}`);
  return R;
}

say('T2061 — 저울 안에서 집 안전망을 먼저');
ok(nBlock === 1 && SRC.split(GUARD).length === 2, 'T2061 피커 줄 덩이 한 자리', nBlock);
const R0 = checks();
for (const r of R0) ok(r.ok, r.m, r.x);

say('\n⑦ 미끼 — 같은 자를 고친 사본에 대어 빨강이어야 한다');
function bait(n, from, to) {
  const k = SRC.split(from).length - 1;
  const f = path.join(dir, `bait${n}.js`);
  fs.writeFileSync(f, SRC.split(from).join(to));
  return { k, red: checks(f).filter((r) => !r.ok).map((r) => r.id) };
}
const b1 = bait(1, GUARD, "  if (foodEquiv >= N * t1419Days(v, null, 30, 'famine')) {");
ok(b1.k === 1 && b1.red.includes('k-same') && b1.red.includes('k-defect'), '미끼 1 — 손잡이를 안 보는 사본 → 묶음 같음 줄 빨강 · 바꾼 자리 ' + b1.k, b1.red.join(' '));
const b2 = bait(2, GUARD, '  if (T2061_SCALE_HOUSE_FIRST) {');
ok(b2.k === 1 && b2.red.includes('lean'), '미끼 2 — 기근 문 조건을 뺀 사본 → ⑥ 빨강 · 바꾼 자리 ' + b2.k, b2.red.join(' '));

say(`\n=== ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===`);
process.exit(fail ? 1 : 0);
