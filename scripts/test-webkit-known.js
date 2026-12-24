#!/usr/bin/env node
// @regress
// @harness-only
// @bait 2
// === scripts/test-webkit-known.js — 웹킷 잡의 판정 자(`webkit-known.js`)가 새 빨강을 놓치지 않는가 (T2367) ===============
//
// ★무엇: 가짜 러너 로그 · 하네스 출력으로 진짜 `webkit-known.js` 를 그대로 부른다(판정 사본 0). 지키는 것:
//   ① 다 초록 = 0 · 알려진 줄만 빨강 = 0(요약에 수) · 새 줄 하나라도 = 1 · 다른 하네스의 같은 글자 = 새 빨강
//   ② 조용한 초록 0 — 안 돈 하네스 · 까닭 줄 없는 실패(시한) · 이름을 안 줌 = 1   ③ 표가 틀리면(칸 빠짐 · 짧은 글자 · 날짜 아님) = 1
//   ④ 저장소의 진짜 표가 읽힌다 — 틀린 줄 0 · 적힌 하네스가 다 있는 파일
// ★미끼(자 사본): ⓐ 하네스 이름을 안 보는 사본 → "다른 하네스의 같은 글자" 가 초록이 된다 ⓑ 까닭 줄 없는 실패를 빈 목록으로 내는 사본 → "시한" 이 초록이 된다.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { spawnSync } = require('child_process');
const JS = path.join(__dirname, 'webkit-known.js'), SRC = fs.readFileSync(JS, 'utf8');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x != null && x !== '' ? '  ' + x : '')); };
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'twkn-')); process.on('exit', () => fs.rmSync(T, { recursive: true, force: true }));
const KN = 'e2e-a.js | 카메라 오프셋 복귀 | 프레임이 느림 | 2026-12-24\ne2e-b.js | Target crashed | 화면이 죽음 | 2026-12-24\n';
const G = '=== 결과: 통과 3 · 실패 0 ===';
//   P = { 하네스: [rc, 출력] } → 러너 로그 + 출력 파일
function run(P, names, o) {
  o = o || {}; const d = fs.mkdtempSync(path.join(T, 'r-')); let log = '';
  for (const [n, [rc, out]] of Object.entries(P)) { log += `\n##### ${n} #####\n${out.split('\n').filter((l) => /✗/.test(l)).join('\n')}\n  [소요] 3초\n  ${rc === 0 ? '✓ RC=0' : `✗ RC=${rc} · 결과줄 1개 → **실패로 센다**`}\n`; fs.writeFileSync(path.join(d, n + '.out'), out); }
  fs.writeFileSync(path.join(d, 'run.log'), log); fs.writeFileSync(path.join(d, 'known.txt'), o.known != null ? o.known : KN);
  const f = path.join(d, 'wk.js'); fs.writeFileSync(f, o.src || SRC);
  const r = spawnSync(process.execPath, [f, ...(o.args ? o.args(d) : [path.join(d, 'run.log'), d, ...names])], { encoding: 'utf8', env: Object.assign({}, process.env, { WEBKIT_KNOWN: path.join(d, 'known.txt') }) });
  return { rc: r.status, out: (r.stdout || '') + (r.stderr || '') };
}
const CAM = '  ✓ 하나\n  ✗ 카메라 오프셋 복귀 2.791px ≈ 0\n' + G, DIE = '  ✓ 하나\npage.evaluate: Target crashed \n    at x';

console.log('\n① 알려진 줄 ↔ 새 줄');
{
  let r = run({ 'e2e-a.js': [0, G], 'e2e-b.js': [0, G] }, ['e2e-a.js', 'e2e-b.js']); ok(r.rc === 0 && /알려진 줄 0/.test(r.out), '다 초록 = 초록 · 알려진 줄 0', r.out.split('\n')[0]);
  r = run({ 'e2e-a.js': [1, CAM], 'e2e-b.js': [1, DIE] }, ['e2e-a.js', 'e2e-b.js']); ok(r.rc === 0 && /알려진 줄 2/.test(r.out), '★알려진 줄만 빨강(하나는 화면 죽음) = 초록 · 요약에 "알려진 줄 2"', r.out.split('\n')[0]);
  r = run({ 'e2e-a.js': [1, CAM.replace('\n=', '\n  ✗ 다른 줄이 틀림\n=')] }, ['e2e-a.js']); ok(r.rc === 1 && /새 빨강\*\* e2e-a\.js — ✗ 다른 줄/.test(r.out), '★★새 줄이 하나라도 섞이면 빨강 — 그 줄을 말한다', r.out.split('\n')[0]);
  r = run({ 'e2e-b.js': [1, CAM] }, ['e2e-b.js']); ok(r.rc === 1, '★다른 하네스의 같은 글자는 새 빨강이다', r.out.split('\n')[0]);
}
console.log('\n② 조용한 초록 0');
{
  let r = run({ 'e2e-a.js': [0, G] }, ['e2e-a.js', 'e2e-b.js']); ok(r.rc === 1 && /안 돎/.test(r.out), '★안 돈 하네스는 빨강', r.out.split('\n')[1]);
  r = run({ 'e2e-a.js': [124, '  ✓ 하나'] }, ['e2e-a.js']); ok(r.rc === 1 && /까닭 줄 없음\(rc 124\)/.test(r.out), '★까닭 줄 없는 실패(시한)는 모르는 빨강', r.out.split('\n')[1]);
  r = run({}, []); ok(r.rc === 1, '이름을 하나도 안 주면 빨강');
  r = run({ s: [1, '오류 page.evaluate: Target crashed'] }, [], { known: 's | Target crashed | 화면이 죽음 | 2026-12-24', args: (d) => ['--one', 's', '1', path.join(d, 's.out')] }); ok(r.rc === 0, '러너 밖 자 하나(--one) — 알려진 죽음 = 초록', r.out.split('\n')[0]);
  r = run({ s: [1, '오류 다른 까닭'] }, [], { args: (d) => ['--one', 's', '1', path.join(d, 's.out')] }); ok(r.rc === 1, '러너 밖 자 하나 — 모르는 까닭 = 빨강', r.out.split('\n')[1]);
}
console.log('\n③ 표가 틀리면 빨강');
for (const [k, m] of [['e2e-a.js | 카메라 오프셋 복귀 |  | 2026-12-24', '까닭이 빔'], ['e2e-a.js | ✗ | 까닭 | 2026-12-24', '글자가 너무 짧음(무엇이든 문다)'], ['e2e-a.js | 카메라 오프셋 복귀 | 까닭 | 어제', '날짜 아님']]) {
  const r = run({ 'e2e-a.js': [0, G] }, ['e2e-a.js'], { known: k }); ok(r.rc === 1 && /표가 틀림/.test(r.out), m);
}
console.log('\n④ 저장소의 표');
{
  const t = require(JS).table(fs.readFileSync(path.join(__dirname, 'webkit-known.txt'), 'utf8'));
  ok(t.bad.length === 0, '틀린 줄 0', t.bad.join(' / ')); ok(t.rows.every((x) => fs.existsSync(path.join(__dirname, x.name))), '적힌 하네스가 다 있는 파일이다', `${t.rows.length}줄`);
}
console.log('\n⑤ 미끼');
{
  const cut = (a, b) => { const n = SRC.split(a).length - 1; return { n, s: SRC.replace(a, () => b) }; };
  const A = cut('w.name === x.name && ', ''), ra = run({ 'e2e-b.js': [1, CAM] }, ['e2e-b.js'], { src: A.s });
  ok(A.n === 1 && ra.rc === 0, '미끼 ⓐ 하네스 이름을 안 보는 사본은 남의 줄을 덮는다(바꾼 자리 1)', ra.out.split('\n')[0]);
  const B = cut('r.length ? r : [`까닭 줄 없음(rc ${rc})`]', 'r'), rb = run({ 'e2e-a.js': [124, '  ✓ 하나'] }, ['e2e-a.js'], { src: B.s });
  ok(B.n === 1 && rb.rc === 0, '미끼 ⓑ 까닭 줄 없는 실패를 빈 목록으로 내는 사본은 시한을 초록으로 읽는다(바꾼 자리 1)', rb.out.split('\n')[0]);
}
console.log(`\n=== test-webkit-known 결과: 통과 ${pass} · 실패 ${fail} ===`);
process.exit(fail ? 1 : 0);
