#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 1   ← [T1638] 미끼 판정 줄에 바꾼 자리 수(파서 한 줄을 종전 `parseInt` 글자로 되돌린 사본 · lint ⑲b)
// === scripts/test-t1638-npc-cap-parse.js — `VILLAGE_NPC_CAP` 읽기: `Infinity`/`inf` = 무제한 · 수 · 엉뚱한 글자 = 경고 + 40 (T1638) ====
// ★왜: 종전 `parseInt('Infinity')` 가 NaN → 기본 40 으로 조용히 떨어져, 대본 213 파일이 "몸 무제한"이라 믿은 판이 몸 40 이었다(S13 T1588).
// ★묻는 것(결과): 값 여섯(미설정 · 1 · 40 · Infinity · inf · abc)을 **제품 모듈을 싣는 자식 프로세스**에 env 로 주고, 읽힌 상한 · stderr 경고를 본다.
//   미설정 = 무제한(라이브 불변) · `abc` 만 경고 한 줄 + 40 · 나머지는 조용.
// 실행: node scripts/test-t1638-npc-cap-parse.js   (존 안 띄움 · 몇 초)
'use strict';
const fs = require('fs'), path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const VIL = path.join(ROOT, 'server', 'villages.js');
let pass = 0, fail = 0;
const ok = (c, m, d) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (d !== undefined && d !== '' ? `  ${d}` : '')); };

// 모듈 경로 `mod` 를 싣고 읽힌 상한(문자열)과 stderr 를 돌려준다. val === undefined 면 env 에서 뺀다.
function read(val, mod) {
  const env = Object.assign({}, process.env); delete env.VILLAGE_NPC_CAP; delete env.T1638_TRACE;
  if (val !== undefined) env.VILLAGE_NPC_CAP = val;
  const r = spawnSync(process.execPath, ['-e', 'process.stdout.write(String(require(process.argv[1]).NPC_CAP_PER_VILLAGE))', mod || VIL], { env, encoding: 'utf8', cwd: ROOT, timeout: 60000 });
  return { cap: r.stdout, err: r.stderr || '', rc: r.status };
}
const warns = (e) => e.split('\n').filter((l) => /VILLAGE_NPC_CAP/.test(l)).length;

const CASES = [[undefined, 'Infinity', 0, '미설정'], ['1', '1', 0, '`1`'], ['40', '40', 0, '`40`'], ['Infinity', 'Infinity', 0, '`Infinity`'], ['inf', 'Infinity', 0, '`inf`'], ['abc', '40', 1, '`abc`']];
for (const [v, want, w, label] of CASES) {
  const r = read(v);
  ok(r.rc === 0 && r.cap === want && warns(r.err) === w, `① ${label} → 읽힌 상한 ${want} · 경고 ${w}줄`, `읽힌 ${r.cap} · 경고 ${warns(r.err)}줄`);
}
// 곁 값 — 대소문자 · 앞뒤 공백 · 큰 수 · 0(종전 40) · 빈 글자(= 미설정)
for (const [v, want, label] of [['INFINITY', 'Infinity', '대문자'], [' Inf ', 'Infinity', '앞뒤 공백'], ['7', '7', '`7`'], ['999999', '999999', '큰 수'], ['0', '40', '`0`(종전대로 40)'], ['', 'Infinity', '빈 글자(= 미설정)']]) {
  const r = read(v);
  ok(r.cap === want && warns(r.err) === 0, `② ${label} → ${want}`, `읽힌 ${r.cap}`);
}
// 수는 종전대로 — 같은 글자를 종전 식으로 읽은 것과 같은 답(1 이상 정수 · 작은 수 변화 = 작은 변화)
{
  const old = (s) => (s ? Math.max(1, parseInt(s, 10) || 40) : Infinity);
  const V = require(VIL);
  const bad = []; for (const s of ['1', '2', '3', '16', '40', '41', '100', '12abc']) if (V.parseNpcCap(s, () => {}) !== old(s)) bad.push(s);
  ok(bad.length === 0, '③ 수 글자 여덟은 종전 식(`parseInt`)과 같은 답', bad.join(','));
  const seen = []; V.parseNpcCap('abc', (m) => seen.push(m));
  ok(seen.length === 1 && /abc/.test(seen[0]), '③ 엉뚱한 글자의 경고는 글자를 담은 한 줄', seen[0]);
}
// ④ 미끼 — 파서 줄만 종전 글자로 되돌린 사본은 `Infinity` 를 40 으로 읽는다(① 이 문다)
{
  const src = fs.readFileSync(VIL, 'utf8');
  const a = 'const NPC_CAP_PER_VILLAGE = parseNpcCap(process.env.VILLAGE_NPC_CAP);';
  const na = src.split(a).length - 1;
  const bait = path.join(path.dirname(VIL), `._t1638-bait-${process.pid}.js`);
  fs.writeFileSync(bait, src.replace(a, "const NPC_CAP_PER_VILLAGE = process.env.VILLAGE_NPC_CAP ? Math.max(1, parseInt(process.env.VILLAGE_NPC_CAP, 10) || 40) : Infinity;"));
  let r = null; try { r = read('Infinity', bait); } finally { fs.rmSync(bait, { force: true }); }
  ok(na === 1 && r && r.cap === '40', '④ 미끼 — 종전 `parseInt` 글자로 되돌린 사본은 `Infinity` 를 40 으로 읽는다(① 이 문다)', `바꾼 자리 ${na} · 읽힌 ${r && r.cap}`);
}
console.log(`\n=== ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===`);
process.exit(fail ? 1 : 0);
