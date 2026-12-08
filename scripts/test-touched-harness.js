#!/usr/bin/env node
// @regress
// @bait 3   ← [T1356] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
// === scripts/test-touched-harness.js — 만진 함수 → 하네스 목록(`touched-harness.js`)이 바뀐 이름을 무는 하네스를 고르나 [T1356 ④] ==========
//   임시 git 저장소(제품 파일 하나 · 하네스 다섯)에서 갈림점 뒤 네 곳을 바꾸고 고른 목록을 본다 — 하네스 도구 검사(제품 무관):
//   ① 함수 몸통 속 한 줄(들여쓴 줄) → 둘레 함수 이름(`@@ … @@` 머리)으로 그 함수를 부르는 하네스를 고른다
//   ② 대문자 상수 → 그 상수를 무는 하네스 · ③ env 손잡이(`process.env.X`) → 그 손잡이를 무는 하네스 · ④ 바뀐 하네스 자신
//   ⑤ 안 바뀐 이름만 무는 하네스 · 흔한 낱말(지역 변수 `value` 같은)만 무는 하네스는 안 고른다 → 목록이 꼭 기대한 다섯
//   ⑥ 갈림점 뒤 커밋된 새 파일은 파일 이름으로만(그 파일을 싣는 하네스) — 안의 지역 이름(`walk` · `rows`)은 안 뽑는다
//   ★미끼 둘 — `touched-harness.js` 사본 한 곳씩: 둘레 함수를 안 읽는 사본 → ① 빨강 · env 손잡이를 안 뽑는 사본 → ③ 빨강.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), Module = require('module'), { execFileSync } = require('child_process');
const TH = path.join(__dirname, 'touched-harness.js');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x != null && x !== '' ? '  ' + x : '')); };

// 임시 저장소 — 베이스 커밋 뒤 작업 트리에 네 곳을 바꾼다(커밋 안 함 — 도구는 작업 트리까지 본다)
const R = fs.mkdtempSync(path.join(os.tmpdir(), 't1356-th-'));
const git = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...a], { cwd: R, encoding: 'utf8' });
const put = (f, s) => { fs.mkdirSync(path.dirname(path.join(R, f)), { recursive: true }); fs.writeFileSync(path.join(R, f), s); };
const A0 = ['function alphaWalk(x) {', '  const value = x + 1;', '  return value;', '}', '', 'function deltaRest(x) {', '  return x * 2;', '}', '', 'const BETA_LIMIT = 5;', 'module.exports = { alphaWalk, deltaRest, BETA_LIMIT };', ''];
put('server/a.js', A0.join('\n'));
put('scripts/test-uses-alpha.js', "// @regress\nconst A = require('../server/a');\nconsole.log(A.alphaWalk(1));\n");
put('scripts/test-uses-beta.js', "// @regress\nconst A = require('../server/a');\nconsole.log(A.BETA_LIMIT);\n");
put('scripts/test-uses-env.js', "// @regress\nprocess.env.GAMMA_KNOB = '1';\nrequire('../server/a');\n");
put('scripts/test-uses-delta.js', "// @regress\nconst A = require('../server/a');\nconsole.log(A.deltaRest(2));\n");
put('scripts/test-value.js', "// @regress\nconst value = 3;\nconsole.log(value);\n");
put('scripts/test-edit-me.js', '// @regress\nconsole.log(1);\n');
put('scripts/test-uses-walk.js', '// @regress\nconst rows = [1].map(function walk(x) { return x; });\nconsole.log(rows);\n');
put('scripts/test-uses-newmod.js', "// @regress\nconst N = require('../server/newmod');\nconsole.log(N.walk(1));\n");
git('init', '-q', '-b', 'main'); git('add', '-A'); git('commit', '-q', '-m', 'base'); git('checkout', '-q', '-b', 'work');   // 갈림점 = main
const A1 = A0.slice();
A1[1] = '  const value = x + 2;';                                                   // ① 몸통 속 한 줄(둘레 함수 = alphaWalk)
A1.splice(2, 0, "  if (process.env.GAMMA_KNOB === '1') return 0;");                   // ③ env 손잡이(같은 몸통)
A1[A1.indexOf('const BETA_LIMIT = 5;')] = 'const BETA_LIMIT = 6;';                   // ② 대문자 상수
put('server/a.js', A1.join('\n'));
put('scripts/test-edit-me.js', '// @regress\nconsole.log(2);\n');                    // ④ 바뀐 하네스
put('server/newmod.js', 'function walk(n) { const rows = []; return rows; }\nmodule.exports = { walk };\n');   // ⑥ 새 파일(갈림점 뒤 커밋) — 안의 흔한 이름(walk · rows)은 안 뽑는다
git('add', 'server/newmod.js'); git('commit', '-q', '-m', 'newmod', '--', 'server/newmod.js');   // 갈림점 뒤 커밋된 새 파일
const WANT = ['test-edit-me.js', 'test-uses-alpha.js', 'test-uses-beta.js', 'test-uses-env.js', 'test-uses-newmod.js', 'test-uses-walk.js'];

function planOf(src) {   // 도구(또는 그 사본)를 같은 자리에서 실어 plan() 을 부른다
  const m = new Module(TH, module); m.filename = TH; m.paths = Module._nodeModulePaths(path.dirname(TH));
  m._compile(src, TH);
  return m.exports.plan(R, 'main');
}
console.log('\n=== 만진 함수 → 하네스 목록 (touched-harness · 임시 저장소) ===');
const SRC = fs.readFileSync(TH, 'utf8');
const P = planOf(SRC);
const L = P.list;
ok(P.files.length === 2 && P.files.some((F) => F.file === 'server/a.js'), '[상황] 바뀐 코드 파일 둘(고친 것 · 새 것)을 읽었다(하네스 파일은 이름을 안 뽑는다)', JSON.stringify(P.files));
ok(L.includes('test-uses-alpha.js') && P.names.includes('alphaWalk'), '① 함수 몸통 속 한 줄 → 둘레 함수(alphaWalk)를 부르는 하네스를 고른다', P.names.join(' '));
ok(L.includes('test-uses-beta.js') && P.names.includes('BETA_LIMIT'), '② 대문자 상수(BETA_LIMIT) → 그 상수를 무는 하네스', '');
ok(L.includes('test-uses-env.js') && P.names.includes('GAMMA_KNOB'), '③ env 손잡이(GAMMA_KNOB) → 그 손잡이를 무는 하네스', '');
ok(L.includes('test-edit-me.js') && P.changedHarness.includes('test-edit-me.js'), '④ 바뀐 하네스 자신이 목록에 든다', P.changedHarness.join(' '));
ok(P.names.includes('newmod') && !P.names.includes('walk') && !P.names.includes('rows'), '⑥ 새 파일(갈림점 뒤 커밋)은 파일 이름(newmod)만 — 안의 흔한 이름(walk · rows)은 안 뽑는다', P.names.join(' '));
ok(JSON.stringify(L) === JSON.stringify(WANT.filter((h) => h !== 'test-uses-walk.js')) && !P.names.includes('value'), '⑤ 안 바뀐 함수(deltaRest) · 흔한 지역 변수(value · walk)만 무는 하네스는 안 고른다 — 목록이 꼭 기대한 다섯', L.join(' '));

// ★미끼 — 도구 사본 한 곳씩(바꾼 자리 수를 센다) · 어느 줄이 빨강이 되나를 단언한다
const bait = (FROM, TO) => { const n = SRC.split(FROM).length - 1; let Q = null, err = ''; if (n === 1) { try { Q = planOf(SRC.replace(FROM, TO)); } catch (e) { err = String(e.message || e).slice(0, 100); } } return { n, Q, err }; };
{
  const B = bait('ctx = declNames(m[1]); continue;', 'continue;');
  ok(B.n === 1 && !!B.Q && !B.Q.list.includes('test-uses-alpha.js') && B.Q.list.includes('test-uses-beta.js'), '미끼 — 둘레 함수(덩어리 머리)를 안 읽는 사본 → ① 빨강(alphaWalk 하네스 빠짐 · ② 는 그대로)', `바꾼 자리 ${B.n} · 사본 목록 ${B.Q ? B.Q.list.join(' ') : B.err}`);
}
{
  const B = bait('  /process\\.env\\.([A-Z][A-Z0-9_]+)/g,\n', '');
  ok(B.n === 1 && !!B.Q && !B.Q.list.includes('test-uses-env.js') && B.Q.list.includes('test-uses-alpha.js'), '미끼 — env 손잡이를 안 뽑는 사본 → ③ 빨강(GAMMA_KNOB 하네스 빠짐 · ① 은 그대로)', `바꾼 자리 ${B.n} · 사본 목록 ${B.Q ? B.Q.list.join(' ') : B.err}`);
}
try { fs.rmSync(R, { recursive: true, force: true }); } catch (e) { /* 임시 */ }

// ── ⑦ [T1638 · T1615 회부 2] 제품 소스를 `readFileSync` 로 읽는 하네스 — 바뀐 줄 둘레 글자를 쥔 것만 고른다(둘째 임시 저장소) ──────────────
//   T1518 이 붙어 있던 두 줄 사이에 한 줄을 끼우자 그 두 줄을 이어 읽던 `test-t1243-farm-on` ⑩ 이 낡았다 — 제품 탓이 아니라 하네스가 낡은 글자를 읽은 것.
//   ⓐ 같은 줄 `readFileSync(… 'src.js')` 로 읽는 하네스 · ⓑ 변수에 길을 담아 읽는 하네스 → 끼운 자리 둘레 글자를 쥐면 든다 · ⓒ 먼 자리 글자만 쥔 하네스 · ⓓ 읽지 않고 `require` 만 하는 하네스는 안 든다.
const R2 = fs.mkdtempSync(path.join(os.tmpdir(), 't1638-th-'));
const git2 = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...a], { cwd: R2, encoding: 'utf8' });
const put2 = (f, s) => { fs.mkdirSync(path.dirname(path.join(R2, f)), { recursive: true }); fs.writeFileSync(path.join(R2, f), s); };
const S0 = ['// 머리 줄', 'const ALPHA_MARKER_LINE = 1;', 'const BETA_MARKER_LINE = 2;'];
for (let i = 0; i < 40; i++) S0.push(`const FILLER_${i}_NOTHING = ${i};`);
S0.push('const FAR_AWAY_LINE_HERE = 3;', 'module.exports = {};');
put2('server/src.js', S0.join('\n'));
put2('scripts/test-read-pair.js', "// @regress\nconst fs = require('fs'), path = require('path');\nconst T = fs.readFileSync(path.join(__dirname, '..', 'server', 'src.js'), 'utf8');\nconsole.log(/const ALPHA_MARKER_LINE = 1;\\s*const BETA_MARKER_LINE = 2;/.test(T));\n");
put2('scripts/test-read-var.js', "// @regress\nconst fs = require('fs'), path = require('path');\nconst SRC = path.join(__dirname, '..', 'server', 'src.js');\nconst T = fs.readFileSync(SRC, 'utf8');\nconsole.log(T.includes('const BETA_MARKER_LINE = 2;'));\n");
put2('scripts/test-read-far.js', "// @regress\nconst fs = require('fs'), path = require('path');\nconst T = fs.readFileSync(path.join(__dirname, '..', 'server', 'src.js'), 'utf8');\nconsole.log(T.includes('const FAR_AWAY_LINE_HERE = 3;'));\n");
put2('scripts/test-require-only.js', "// @regress\n// const ALPHA_MARKER_LINE = 1; 를 글자로 읽지는 않는다\nrequire('../server/src.js');\n");
git2('init', '-q', '-b', 'main'); git2('add', '-A'); git2('commit', '-q', '-m', 'base'); git2('checkout', '-q', '-b', 'work');
const S1 = S0.slice(); S1.splice(2, 0, 'const INSERTED_BETWEEN_THEM = 9;');   // 두 줄 사이에 한 줄 — 둘레 글자를 이어 읽던 하네스만 낡는다
put2('server/src.js', S1.join('\n'));
function planOf2(src) { const m = new Module(TH, module); m.filename = TH; m.paths = Module._nodeModulePaths(path.dirname(TH)); m._compile(src, TH); return m.exports.plan(R2, 'main'); }
{
  const Q = planOf2(SRC), LQ = Q.list.filter((h) => /^test-(read|require)-/.test(h));
  ok(JSON.stringify(LQ) === JSON.stringify(['test-read-pair.js', 'test-read-var.js']), '⑦ 소스를 읽는 하네스 가운데 끼운 자리 둘레 글자를 쥔 둘만 든다(같은 줄 읽기 · 변수로 읽기) — 먼 자리만 쥔 것 · require 만 하는 것은 안 든다', LQ.join(' '));
  ok(JSON.stringify(Q.readers) === JSON.stringify([['server/src.js', 3, 2]]), '⑦ 표 줄 — 파일 · 읽는 수 3 → 문 수 2', JSON.stringify(Q.readers));
  const n = SRC.split('const changedProd = [...new Set(D.files.filter((F) => PROD_RE.test(F.file)').length - 1;
  let B = null, err = ''; if (n === 1) { try { B = planOf2(SRC.replace('const changedProd = [...new Set(D.files.filter((F) => PROD_RE.test(F.file)', 'const changedProd = [...new Set(D.files.filter((F) => false')); } catch (e) { err = String(e.message || e).slice(0, 100); } }
  ok(n === 1 && !!B && !B.list.includes('test-read-pair.js') && !B.list.includes('test-read-var.js'), '미끼 — 소스 읽는 하네스를 안 보는 사본 → ⑦ 빨강(끼운 자리 둘레를 읽던 둘이 빠진다)', `바꾼 자리 ${n} ${err}`);
}
try { fs.rmSync(R2, { recursive: true, force: true }); } catch (e) { /* 임시 */ }
console.log(`\n=== test-touched-harness 결과: ${pass} 통과 / ${fail} 실패 ===`);
process.exit(fail ? 1 : 0);
