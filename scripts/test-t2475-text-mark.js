#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 2
// === scripts/test-t2475-text-mark.js — T2475: 사람에게 가는 글에 글자로 보이는 표시(`**` · `__` · 백틱) 0 ==========
// ★왜: 알림 · 채팅 답 · 창 글은 다 글자 그대로 그린다(`showNotice` = 글자 마디 · 창 = innerHTML 의 태그만). 표시를 풀어 그리는 자리는 한 곳도 없어 `**월척입니다.**` 처럼 별표가 그대로 보였다.
//   명령을 적으라는 글은 큰따옴표로 적는다: "/소속"이라고 적으면 …
// 무엇: 서버 · 화면 · index.html 의 한글 든 글자(정본 자 `t1069-text-census` 의 `collect` — 주석 · 로그 · 열쇠 뺌)에서 표시를 찾는다. 아래 KEEP 은 사람에게 안 가는 자리(자료 표의 근거 칸 · 진단 줄)다.
// 실행: node scripts/test-t2475-text-mark.js
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
const { collect, files } = require('./t1069-text-census.js');
const MARK = /\*\*|__|`|~~/;
const KEEP = [   // [파일, 자리, 까닭] — 화면에 안 가는 글
  ['server/central.js', 'call:exec', 'SQL 표 글'],
  ['server/decay.js', 'prop:farmland', '낡지 않는 것 표의 까닭'],
  ['server/freshfish.js', 'prop:note', '물고기 표의 근거'], ['server/seafish.js', 'prop:note', '물고기 표의 근거'],
  ['server/region-profiles.js', 'prop:where', '고증 표'], ['server/region-profiles.js', 'prop:ev', '고증 표'],
  ['server/villages.js', 'prop:_', 'env 표의 까닭'],
  ['public/client/00-const.js', 'array', '`__lagReport()` 진단 줄(콘솔에서 부른 사람만 본다)'],
];
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x ? `  ${x}` : '')); };
const kept = (r) => KEEP.some(([f, p]) => f === r.file && p === r.place);
const scan = (rel) => { const all = collect(rel), hit = all.filter((r) => MARK.test(r.text)); return { n: all.length, keep: hit.filter(kept), bad: hit.filter((r) => !kept(r)) }; };

console.log('\n=== T2475 사람에게 가는 글에 글자로 보이는 표시 0 ===');
let n = 0; const bad = [], keep = [];
for (const f of files([])) { const r = scan(f); n += r.n; bad.push(...r.bad); keep.push(...r.keep); }
ok(n > 4000, '[전제] 글을 실제로 읽었다', `${n}`);
ok(bad.length === 0, '★★ `**` · `__` · 백틱이 든 글 0 — 강조는 말로, 명령은 큰따옴표로("/소속"이라고)', bad.map((r) => `${r.file}:${r.line} ${r.text.slice(0, 60)}`).join(' | ') || '0');
ok(KEEP.every(([f, p]) => keep.some((r) => r.file === f && r.place === p)), '★ 예외 표에 쓰임 없는 줄 0(낡은 예외가 새 글을 숨기지 않게)', KEEP.filter(([f, p]) => !keep.some((r) => r.file === f && r.place === p)).map((k) => k.slice(0, 2).join(' ')).join(' · ') || `${KEEP.length}줄 다 쓰임`);
const html = fs.readFileSync(path.join(ROOT, 'public/index.html'), 'utf8').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, '');
ok(/[가-힣]/.test(html) && !/\*\*|`/.test(html), '★ index.html 의 글에도 0');

const TMP = require('./lib-tmp').dir('t2475');
function bait(rel, from, to) {   // 제품 사본 한 곳만 옛 꼴로
  const src = fs.readFileSync(path.join(ROOT, rel), 'utf8'), hits = src.split(from).length - 1, f = path.join(TMP, path.basename(rel));
  fs.writeFileSync(f, src.replace(from, () => to)); const r = scan(path.relative(ROOT, f)).bad.filter((x) => x.text.includes(to.slice(0, 12)));
  return { hits, red: r.length };
}
const A = bait('server/zone.js', '어느 마을 것도 아닙니다.', '**어느 마을 것도 아닙니다.**'), B = bait('server/friends.js', '"/친구 <이름>"이라고', '`/친구 <이름>`이라고');
ok(A.hits === 1 && A.red === 1, '미끼 ㉠ 쉼터 알림에 별표를 도로 넣은 사본 → 빨강 · 바꾼 자리 1', JSON.stringify(A));
ok(B.hits === 1 && B.red === 1, '미끼 ㉡ 벗 청하는 글에 백틱을 도로 넣은 사본 → 빨강 · 바꾼 자리 1', JSON.stringify(B));
console.log(`\n=== T2475 글 표시: ${pass} 통과 / ${fail} 실패 ===`);
process.exit(fail ? 1 : 0);
