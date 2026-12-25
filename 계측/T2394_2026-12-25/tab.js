#!/usr/bin/env node
// [T2394] 판 표 — 손님마다 칸별 분 · 쉬어 가기 분 · 이웃 다녀오기 · 1분 넘게 선 칸. 쓰는 법: node tab.js <판 폴더>
'use strict';
const fs = require('fs'), path = require('path'), D = process.argv[2];
for (const f of fs.readdirSync(D).filter((x) => /^part-.*\.json$/.test(x))) {
  const R = JSON.parse(fs.readFileSync(path.join(D, f))), S = R.segs || [], by = {}; const m = (s) => (s / 60).toFixed(1);
  for (const s of S) { const k = String(s.item).replace(/\d+개/, 'n개').replace(/^(마을 부탁|.+ 부탁) — .*/, '$1 …'); by[k] = (by[k] || 0) + (s.end - s.start); }
  const hut = R.ms && R.ms['움집'];
  console.log(`\n== ${f.slice(5, -5)} · 집 ${hut != null ? m(hut) : '-'}분 · 끝 ${m(S.length ? S[S.length - 1].end : 0)}분 · 쉬어 가기 ${m(by['쉬어 가기'] || 0)}분`);
  console.log(Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => `${k} ${m(v)}`).join(' · '));
  for (const s of S) if (/이웃|마을로 가기|로 돌아가기|부탁 보기|마을 재료|짐 덜기|보태기/.test(s.item) || / 부탁 — /.test(s.item) || s.end - s.start >= 90) console.log(`${m(s.start)} ~ ${m(s.end)} ${s.item} | ${String(s.guide).slice(0, 110)}`);
  for (const a of R.acts || []) for (const x of a.acts) if (/납품|보태기 쪽|내려놓기/.test(x)) console.log(`  @${m(a.sec)} ${x}`);
}
