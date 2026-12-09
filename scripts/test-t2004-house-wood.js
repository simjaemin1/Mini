#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 3
// === scripts/test-t2004-house-wood.js — 집 지을 나무를 마을 값이 읽게(T2004 · S1 · 끔 기본 `T2004_HOUSE_WOOD`) ===
//
// ★왜: T1999 — 덫 마을(사람 − 주거 ≥ 3 · 곳간 나무 < 1)의 나무 값은 사람 수만 읽었다. 짓는 파생수요 `buildInputTarget` 이
//   `T1213_ON`(= `T1207_TERR_REAL=1`) 뒤에 있어 끈 세계에선 집 항(`houseBuildWant`)이 0 이었다.
//  ① 미설정 — 통나무 · 돌 짓는 항 0(종전)
//  ② 켬 — 통나무 짓는 항 = 집 항만(`houseBuildWant`) · 주거가 모자란 마을(주거 < 사람 × HOUSE_BUFFER)만 > 0 · 주거에 틈이 있으면 0 ·
//     말뚝(`_t1207Need`) · 다리(`_t1213Bridge`) 항 0 · 돌 0
//  ③ 켬 + `T1207_TERR_REAL=1` — T1213 합과 같은 값(집 항을 두 번 세지 않음)
//  ④ 미끼 셋 — 손잡이를 안 보는 사본 · 말뚝 항까지 얹는 사본 · T1213 판에 집 항을 또 더하는 사본 → 빨강
// 실행: node scripts/test-t2004-house-wood.js   (2초 · 서버 안 띄움)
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
const Module = require('module'); const fs = require('fs');
const F = process.argv[1], SRC = process.argv[2];
const m = new Module(F, null); m.filename = F; m.paths = Module._nodeModulePaths(require('path').dirname(F));
m._compile(fs.readFileSync(SRC, 'utf8'), F);
const E = m.exports;
const mk = (N, h, x) => Object.assign({ npcs: Array.from({ length: N }, () => ({})), housing: h, storage: { grain: 5000, wood: 0, charcoal: 999 } }, x || {});
const tight = mk(40, 30), roomy = mk(40, 47), stake = mk(40, 30, { _t1207Need: 5, _t1213Bridge: { wood: 3, stone: 2 } });
process.stdout.write(JSON.stringify({
  hbw: E.houseBuildWant(tight, 'wood'), hbwStake: E.houseBuildWant(stake, 'wood'),
  tight: E.buildInputTarget(tight, 'wood'), roomy: E.buildInputTarget(roomy, 'wood'),
  stake: E.buildInputTarget(stake, 'wood'), stone: E.buildInputTarget(tight, 'stone'), stoneStake: E.buildInputTarget(stake, 'stone'),
  on: E.T2004_HOUSE_WOOD, t1213: E.T1213_ON,
}));
`;
function run(env, srcFile) {
  const e = Object.assign({}, process.env);
  delete e.T2004_HOUSE_WOOD; delete e.T1207_TERR_REAL; delete e.T1213_DERIV_ADD;
  Object.assign(e, env);
  const out = execFileSync(process.execPath, ['-e', CHILD, SRC_PATH, srcFile || SRC_PATH], { env: e, cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  return JSON.parse(out.trim().split('\n').pop());
}

// 판정 — 줄 id 를 돌려 미끼가 어느 줄을 붉히는지 본다
function checks(srcFile) {
  const R = []; const add = (id, c, m, x) => R.push({ id, ok: !!c, m, x });
  const off = run({}, srcFile), on = run({ T2004_HOUSE_WOOD: '1' }, srcFile);
  const t13 = run({ T1207_TERR_REAL: '1' }, srcFile), both = run({ T1207_TERR_REAL: '1', T2004_HOUSE_WOOD: '1' }, srcFile);
  add('off', off.on === false && off.tight === 0 && off.stake === 0 && off.stone === 0, '① 미설정 — 통나무 · 돌 짓는 항 0(종전)', `${off.tight} · ${off.stake} · ${off.stone}`);
  add('on-tight', on.on === true && on.hbw > 0 && on.tight === on.hbw, '② 켬 — 주거 모자란 마을(사람 40 · 주거 30) 통나무 항 = 집 항 > 0', `${on.tight} = ${on.hbw}`);
  add('on-roomy', on.roomy === 0, '② 켬 — 주거에 틈(사람 40 · 주거 47 ≥ 40 × 1.15) 이면 0', on.roomy);
  add('on-stake', on.stake === on.hbwStake, '② 켬 — 말뚝 5 · 다리 3 이 있어도 집 항만(말뚝 · 다리 · 숯 0)', `${on.stake} = ${on.hbwStake}`);
  add('on-stone', on.stone === 0 && on.stoneStake === 0, '② 켬 — 돌 0(안 만짐)', `${on.stone} · ${on.stoneStake}`);
  add('no-double', t13.t1213 === true && both.stake === t13.stake && both.tight === t13.tight && both.stone === t13.stone && t13.stake > t13.hbwStake,
    '③ 켬 + T1207 — T1213 합과 같음(집 항 두 번 0)', `${both.stake} = ${t13.stake}`);
  return R;
}

say('T2004 — 집 지을 나무 손잡이');
const R0 = checks();
for (const r of R0) ok(r.ok, r.m, r.x);

say('\n④ 미끼 — 같은 자를 고친 사본에 대어 빨강이어야 한다');
const lt = require('./lib-tmp');
const dir = lt.dir('t2004');
const SRC = fs.readFileSync(SRC_PATH, 'utf8');
const LINE = "  if (!T1213_ON) return (T2004_HOUSE_WOOD && r === 'wood' && v && v.storage) ? houseBuildWant(v, 'wood') : 0;";
const SUM = "let t = (v._t1207Need > 0 ? v._t1207Need : 0) + houseBuildWant(v, 'wood') + ((br && br.wood) || 0);";
function bait(n, from, to) {
  const k = SRC.split(from).length - 1;
  const f = path.join(dir, `bait${n}.js`);
  fs.writeFileSync(f, SRC.split(from).join(to));
  return { k, red: checks(f).filter((r) => !r.ok).map((r) => r.id).join(' ') };
}
const b1 = bait(1, LINE, "  if (!T1213_ON) return (r === 'wood' && v && v.storage) ? houseBuildWant(v, 'wood') : 0;");
ok(b1.k === 1 && b1.red === 'off', '미끼 1 — 손잡이를 안 보는 사본(끔인데 집 항이 섬) → off 줄만 빨강 · 바꾼 자리 ' + b1.k, b1.red);
const b2 = bait(2, LINE, "  if (!T1213_ON) return (T2004_HOUSE_WOOD && r === 'wood' && v && v.storage) ? houseBuildWant(v, 'wood') + (v._t1207Need > 0 ? v._t1207Need : 0) : 0;");
ok(b2.k === 1 && b2.red === 'on-stake', '미끼 2 — 켬에 말뚝 항까지 얹는 사본 → on-stake 줄만 빨강 · 바꾼 자리 ' + b2.k, b2.red);
const b3 = bait(3, SUM, SUM.replace("houseBuildWant(v, 'wood')", "houseBuildWant(v, 'wood') * (T2004_HOUSE_WOOD ? 2 : 1)"));
ok(b3.k === 1 && b3.red === 'no-double', '미끼 3 — T1213 판에 집 항을 또 더하는 사본 → no-double 줄만 빨강 · 바꾼 자리 ' + b3.k, b3.red);

say(`\n결과: ${pass}/${pass + fail} 통과`);
process.exit(fail ? 1 : 0);
