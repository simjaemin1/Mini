#!/usr/bin/env node
// [T2471 · 할 일 3] 지난 60분 판들에서 돌도끼 재료 모으기가 배고픔 · 목마름에 끊긴 자리 — node axe.js 이름=<run.json> …
//   첫 「조잡한 돌도끼 만들기」 칸이 선 때부터 돌도끼를 손에 들라는 칸까지. 끊김 = 그 사이 몸 칸(배 · 목) 묶음 수 · 되감김 = 끊기기 직전 말한 걸음보다 돌아와 늘어난 걸음
const fs = require('fs'), body = (g) => /^배가 고픕|^목이 마릅|^배가 몹시|^목이 몹시/.test(g);
console.log('| 판 | 마을 | 처음 선 분 | 다 만든 분 | 끊긴 번 | 먹고 마신 분 | 모은 분 | 그 밖 분 | 끊긴 뒤 늘어난 걸음 |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
let n = 0, cutN = 0, sum = 0, walk = 0;
for (const a of process.argv.slice(2)) { const [nm, f] = a.split('='); for (const g of JSON.parse(fs.readFileSync(f)).guests) {
  const S = g.segs, i0 = S.findIndex((s) => /조잡한 돌도끼 만들기/.test(s.item)), i1 = S.findIndex((s, i) => i > i0 && /조잡한 돌도끼 손에/.test(s.item)); n++;
  if (i0 < 0) { console.log(`| ${nm} | ${g.vname} | 안 섬 | | | | | | |`); continue; }
  const E = i1 < 0 ? S.length : i1; let eat = 0, get = 0, etc = 0, cuts = 0, was = false, st = null, plus = 0;
  for (let i = i0; i < E; i++) { const s = S[i], d = (S[i + 1] ? S[i + 1].start : g._ps) - s.start, m = (s.guide.match(/([\d,]+)걸음/) || [])[1], q = m ? +m.replace(',', '') : null;
    if (body(s.guide)) { eat += d; if (!was) cuts++; was = true; } else if (/조잡한 돌도끼 만들기/.test(s.item)) { get += d; if (was && st != null && q != null) plus += Math.max(0, q - st); was = false; if (q != null) st = q; } else etc += d; }
  if (cuts) { cutN++; sum += eat; walk += plus; } console.log(`| ${nm} | ${g.vname} | ${(S[i0].start / 60).toFixed(1)} | ${i1 < 0 ? '못 만듦' : (S[i1].start / 60).toFixed(1)} | ${cuts} | ${(eat / 60).toFixed(1)} | ${(get / 60).toFixed(1)} | ${(etc / 60).toFixed(1)} | ${plus} |`); } }
console.log(`\n손님 ${n} · 끊긴 손님 ${cutN} · 그 사이 먹고 마신 ${(sum / 60).toFixed(1)}분 · 되감긴 걸음 ${walk}(걸으면 ${(walk / 2 / 60).toFixed(1)}분)`);
