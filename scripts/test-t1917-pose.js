#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 3
// === scripts/test-t1917-pose.js — 몸짓 칸 `ps` 를 그림판 종(사슴 · 호랑이)에도 (T1917 · S8) · 덧: 맞을 때 번쩍(클라 · 끔 기본) ===
//
// ★왜: 세 종 다 `body_eat` · `body_lie` 판이 구워져 있는데 서버가 `ps` 를 고라니에게만 실어 뜯기 · 잠이 서기 그림이었다.
//   서버(wildlife.js 머리말 [D])는 블록 상태를 읽어 그림자 `_ps` 에 싣기만 한다 — 종 손잡이 끔이면 칸이 안 선다(틱 바이트 종전).
//  ① 서버 — 종 손잡이 술어(사슴 `T1424_DEER_SHEET` · 호랑이 `T1631_TIGER_SHEET` — '0' 만 끔) · 몸짓 표(잠 · 뜯기 · 늘어짐 · 사체 먹기)
//  ② 서버 — 동기(`_syncLab`)가 그 종일 때만 `_ps` 를 쓴다 · 굴림(`_rw`) 0
//  ③ 클라 — 같은 `modelClipFrame`(고라니 길)이 사슴 · 호랑이 `ps` 1 · 2 를 `lie` · `eat` 로 · 뛸 때는 `run`
//  ④ 덧 — 번쩍은 주소 꼬리표 `T1917_HIT_FLASH=1` 일 때만(끔 기본)
//  ⑤ 미끼 셋 — 손잡이 끔인데 칸이 서는 사본 · 경계(alert)를 엎드림으로 싣는 사본 · 번쩍 켬 기본 사본 → 빨강
// 실행: node scripts/test-t1917-pose.js   (1초 · 서버 안 띄움)
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const say = (m) => console.log(m);

const DEER = '\u{1F98C}', TIG = '\u{1F42F}';   // 블록 종 키(사슴 · 호랑이) — 판정 자리에 이모지 글자를 안 둔다(lint ②)
const cut = (src, head, endMark) => { const i = src.indexOf(head); if (i < 0) return null; const j = src.indexOf(endMark, i); return j < 0 ? null : src.slice(i, j + endMark.length); };

// ── 서버 몸짓 셈 — 머리말 [D] 의 두 글(술어 표 · 함수)을 잘라 vm 에서 ──
function serverChecks(W) {
  const R = []; const add = (id, c, m, x) => R.push({ id, ok: !!c, m, x });
  const decl = cut(W, 'const _T1917 = ', ';\n'), fn = cut(W, 'function _t1917Pose(lm) {', '\n}\n');
  if (!decl || !fn) { add('src', false, '① 머리말 [D] 글을 못 찾음'); return R; }
  const run = (env) => vm.runInNewContext(decl + fn + ';({ on: _T1917, pose: _t1917Pose })', { process: { env }, Math });
  const D = run({}), O = run({ T1424_DEER_SHEET: '0', T1631_TIGER_SHEET: '0' }), O1 = run({ T1424_DEER_SHEET: '1', T1631_TIGER_SHEET: '' });
  add('knob-on', D.on[DEER] === true && D.on[TIG] === true && O1.on[DEER] && O1.on[TIG] && Object.keys(D.on).length === 2, '① 손잡이 — 사슴 · 호랑이 켬 기본(\'0\' 만 끔) · 표에 두 종뿐(여우는 블록 종이 아님)', Object.keys(D.on).join(' '));
  add('knob-off', O.on[DEER] === false && O.on[TIG] === false, '① 손잡이 끔(\'0\') — 두 종 다 칸 안 섬');
  const P = D.pose, c0 = { px: 10, py: 10 }, far = { px: 14, py: 10 };
  const T = [
    [DEER, { st: 'sleep' }, 1], [DEER, { st: 'graze', pause: 5 }, 2], [DEER, { st: 'graze', pause: 0 }, 0], [DEER, { st: 'alert' }, 0], [DEER, { st: 'flee' }, 0],
    [TIG, { st: 'sleep' }, 1], [TIG, { st: 'rest', pause: 9 }, 1], [TIG, { st: 'feed', tgt: c0 }, 2], [TIG, { st: 'feed', tgt: far }, 0], [TIG, { st: 'prowl' }, 0], [TIG, { st: 'chase' }, 0], [TIG, { st: 'stalk' }, 0],
  ];
  const bad = T.filter(([type, o, want]) => P(Object.assign({ type, px: 10, py: 10.5 }, o)) !== want).map(([t, o, w]) => `${t}${o.st}${o.pause != null ? '/' + o.pause : ''}≠${w}`);
  add('table', bad.length === 0, '① 몸짓 표 — 사슴 잠 1 · 서서 뜯기 2 · 걸음 · 경계 · 도주 0 / 호랑이 잠 · 늘어짐 1 · 사체 1 m 안 먹기 2 · 다가감 · 엿봄 · 쫓음 · 포복 0', bad.join(' '));
  add('no-rng', !/_rw\(|Math\.random/.test(fn), '② 몸짓 셈에 굴림 0(세계 값 무변)');
  const sync = cut(W, 'function _syncLab(lm, liveSet, list) {', '\n}\n') || '';
  const lines = sync.split('\n').filter((l) => /\b_ps\b/.test(l));
  add('sync-gate', lines.length === 1 && /^\s*if \(_T1917\[lm\.type\]\) sh\._ps = _t1917Pose\(lm\);/.test(lines[0]), '② 동기 — `_ps` 를 쓰는 줄 하나 · 종 손잡이 문 뒤에서만', `${lines.length}줄`);
  return R;
}

// ── 클라 — modelClipFrame(고라니 길) 그대로 · 번쩍 문 ──
function clientChecks(S) {
  const R = []; const add = (id, c, m, x) => R.push({ id, ok: !!c, m, x });
  const fn = cut(S, '  function modelClipFrame(e, mob) {', '\n  }\n');
  if (!fn) { add('cf', false, '③ modelClipFrame 을 못 찾음'); return R; }
  const ctx = { uiCfg: {}, performance: { now: () => 1000 }, _mdl: { anim: new Map() }, Math };
  const f = vm.runInNewContext(fn + ';modelClipFrame', ctx);
  const img = { _ok: true }, clips = { idle: { frames: 4, fps: 1 }, walk: { frames: 8, strideM: 1 }, run: { frames: 8, strideM: 2 }, eat: { frames: 4, fps: 1 }, lie: { frames: 1, fps: 10 } };
  const e = { meta: { clips }, imgs: { idle: img, walk: img, run: img, eat: img, lie: img } };
  const got = [];
  let i = 0;
  for (const type of ['deer', 'tiger']) for (const [ps, v, want] of [[1, 0, 'lie'], [2, 0, 'eat'], [0, 0, 'idle'], [2, 300, 'run'], [1, 20, 'lie']]) {
    const k = f(e, { mid: 'm' + (i++), type, ps, vx: v, vy: 0 }); if (k.clip !== want) got.push(`${type} ps${ps} v${v} → ${k.clip}`);
  }
  add('clip', got.length === 0, '③ 클라 — 사슴 · 호랑이 `ps` 1 → lie · 2 → eat · 뛸 때 run(고라니 길 그대로 · 새 줄 0)', got.join(' · '));
  const q = cut(S, '  const T1917_HIT_FLASH = ', '\n') || '';
  add('flash-knob', /get\('T1917_HIT_FLASH'\) === '1'/.test(q) && S.split('T1917_HIT_FLASH').length - 1 === 4 && (S.match(/if \(T1917_HIT_FLASH/g) || []).length === 1, '④ 번쩍 — 주소 꼬리표 `T1917_HIT_FLASH=1` 일 때만(끔 기본) · 읽는 자리 하나 · 쓰는 자리 하나');
  return R;
}

const redIds = (R) => R.filter((r) => !r.ok).map((r) => r.id).sort();
const W = rd('server/wildlife.js'), S = rd('public/client/40-r2-sprites.js');
say('① ② 서버'); for (const r of serverChecks(W)) ok(r.ok, r.m, r.x);
say('\n③ ④ 클라'); for (const r of clientChecks(S)) ok(r.ok, r.m, r.x);

say('\n⑤ 미끼 — 같은 자를 고친 사본에 대어 빨강이어야 한다(사본은 메모리 안 글)');
{
  const from = "process.env.T1424_DEER_SHEET !== '0'", s1 = W.split(from).length - 1, r1 = redIds(serverChecks(W.replace(from, 'true')));
  ok(s1 === 1 && r1.includes('knob-off'), '미끼 1 — 사슴 손잡이를 안 보는 사본(끔인데 칸이 섬) → 끔 줄 빨강 · 바꾼 자리 ' + s1, r1.join(' '));
  const f2 = "  if (lm.st === 'sleep') return 1;\n  if (lm.type === '\u{1F98C}')", s2 = W.split(f2).length - 1, r2 = redIds(serverChecks(W.replace(f2, "  if (lm.st === 'sleep' || lm.st === 'alert') return 1;\n  if (lm.type === '\u{1F98C}')")));
  ok(s2 === 1 && r2.join(' ') === 'table', '미끼 2 — 경계(alert)를 엎드림으로 싣는 사본 → 몸짓 표 줄만 빨강 · 바꾼 자리 ' + s2, r2.join(' '));
  const f3 = "get('T1917_HIT_FLASH') === '1'", s3 = S.split(f3).length - 1, r3 = redIds(clientChecks(S.replace(f3, "get('T1917_HIT_FLASH') !== '0'")));
  ok(s3 === 1 && r3.join(' ') === 'flash-knob', '미끼 3 — 번쩍을 켬 기본으로 둔 사본 → 번쩍 줄만 빨강 · 바꾼 자리 ' + s3, r3.join(' '));
}
say(`\n=== ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===`);
process.exit(fail ? 1 : 0);
