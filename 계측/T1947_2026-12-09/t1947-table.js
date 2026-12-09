#!/usr/bin/env node
// [T1947] 받는 차례 표 — runs.jsonl 의 한 줄(--line N · 0 부터)을 읽어 나무 그림 요청마다 차례 · 갈래 · 바이트 · 받기 시작 · 끝 · 쓰이나를 낸다. 갈래별 합 줄 · 첫 그림 앞/뒤.
'use strict';
const fs = require('fs'), path = require('path');
const A = process.argv.slice(2), arg = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
const FILE = arg('--file', path.join(__dirname, 'runs.jsonl')), N = +arg('--line', '0');
const L = fs.readFileSync(FILE, 'utf8').split('\n').filter(Boolean).map((x) => JSON.parse(x));
const R = L[N]; const T = JSON.parse(fs.readFileSync(path.join(__dirname, '../../public/assets/trees/tree_species.json'), 'utf8')).species;
const cls = {};   // 이름 → 갈래
for (const [id, e] of Object.entries(T)) {
  const conifer = !e.sprites_autumn && !e.sprites_winter && !(e.over && e.over.length);
  for (const n of e.sprites || []) cls[n] = conifer ? '침엽' : '여름 잎';
  for (const n of e.sprites_autumn || []) cls[n] = '철 잎';
  for (const n of e.sprites_winter || []) cls[n] = '철 잎';
  for (const n of e.over || []) cls[n] = '열매';
  for (const n of e.autumn || []) cls[n] = '열매';
  for (const n of e.summer || []) cls[n] = '열매';
  if (e.sapling) cls[e.sapling] = '줄기(묘목 · 그루터기)';
}
cls.stump01 = '줄기(묘목 · 그루터기)';
const tb = R.tbl, tc = R.tClick, f1 = R.frame1Sec;
const used = (n) => {   // 10/31(그 판 날)에 이 클라가 아는 나무 · 화면 안 나무가 고르는 판인가 · 여름 잎 판은 철 판이 고른 나무의 대체판이면 △
  const a = tb.all[n] || 0, s = tb.scr[n] || 0; if (s) return '○화면 ' + s; if (a) return '○알려진 ' + a;
  // 같은 줄 번호의 철 판이 골려졌으면 이 여름 판은 첫 장면의 대체판(△)
  for (const e of Object.values(T)) { const i = (e.sprites || []).indexOf(n); if (i >= 0) for (const k of ['sprites_autumn', 'sprites_winter']) { const m = (e[k] || [])[i]; if (m && (tb.scr[m] || tb.all[m])) return '△대체판'; } }
  return '✗';
};
const ck = tb.tblEpOk; const click = (R.tblEp + R.tClick);   // 벽시계 ms
const rows = R.trq.filter((r) => !r[7]).map((r) => ({ ord: r[0], name: r[1], q: (r[2] - click) / 1000, sent: ((r[3] || r[2]) - click) / 1000, end: (r[4] - click) / 1000, bytes: r[5], prio: r[6], cls: cls[r[1]] || '(그 밖)' })).sort((a, b) => a.ord - b.ord);
const f = (x) => x.toFixed(1);
let o = `| 차례 | 그림 | 갈래 | 바이트 | 우선 | 청함 s | 첫 응답 s | 끝 s | 첫 그림(${f1}s) 앞에 끝남 | 10/31 에 쓰나 |\n|---|---|---|---|---|---|---|---|---|---|\n`;
rows.forEach((r, i) => { o += `| ${i + 1} | ${r.name} | ${r.cls} | ${r.bytes} | ${r.prio} | ${f(r.q)} | ${f(r.sent)} | ${f(r.end)} | ${r.end <= f1 ? '앞' : '뒤'} | ${used(r.name)} |\n`; });
o += `\n갈래별 합(첫 그림 앞 끝남 / 뒤 끝남 / 쓰나)\n\n| 갈래 | 개수 | 바이트 합 | 앞에 끝남(개 · 바이트) | 뒤에 끝남(개 · 바이트) | 첫 끝 s | 마지막 끝 s | 10/31 쓰는 것(개 · 바이트) |\n|---|---|---|---|---|---|---|---|\n`;
const by = {}; for (const r of rows) (by[r.cls] = by[r.cls] || []).push(r);
let tot = 0, totUse = 0;
for (const [c, a] of Object.entries(by)) {
  const sum = (x) => x.reduce((s, r) => s + r.bytes, 0), fa = a.filter((r) => r.end <= f1), fb = a.filter((r) => r.end > f1), us = a.filter((r) => used(r.name)[0] === '○');
  tot += sum(a); totUse += sum(us);
  o += `| ${c} | ${a.length} | ${sum(a)} | ${fa.length} · ${sum(fa)} | ${fb.length} · ${sum(fb)} | ${f(Math.min(...a.map((r) => r.end)))} | ${f(Math.max(...a.map((r) => r.end)))} | ${us.length} · ${sum(us)} |\n`;
}
o += `| 합 | ${rows.length} | ${tot} | | | | ${f(Math.max(...rows.map((r) => r.end)))} | ${totUse} |\n`;
console.log(`판: ${R.arm} run ${R.run} · ${R.date} · 첫 그림 ${R.frame1Sec}s · 바뀜 ${R.swapSec}s · 다 받음 ${R.allDoneSec}s · 화면 안 나무 ${tb.nScr}(알려진 ${tb.nAll}) · 캔버스 ${tb.W}x${tb.H}\n`); console.log(o);
