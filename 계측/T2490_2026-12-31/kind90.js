// [T2490] node kind90.js <판 폴더…> — 긴 멈춤을 갈래 하나씩에 넣은 표. 가비지 정리의 표시 구간은 존 로그(--trace-gc)의 "walltime since start of marking" 으로 되찾는다(PerformanceObserver 는 안 준다)
//   차례: 현장 훑기(결정 문이 절반 넘게 · 60 ms 넘게) → 하루 덩이(마감 조각 · 저장이 절반 넘게) → 접속(틈 안에 conn · welcome) → 정리 중(표시 구간과 겹침) → 그 밖
'use strict';
const fs = require('fs'), path = require('path'), MIN = +(process.env.MIN || 100), FROM = +(process.env.FROM || 60);
for (const d of process.argv.slice(2)) {
  const K = JSON.parse(fs.readFileSync(d + '/tick80.json')), B = JSON.parse(fs.readFileSync(d + '/lab90.json')), LG = fs.readFileSync(d + '/zone.js.log', 'utf8').split('\n').filter((l) => / ms: Mark-Compact/.test(l)).map((l) => ({ t: +l.match(/\]\s+(\d+) ms:/)[1], w: +((l.match(/walltime since start of marking (\d+)/) || [])[1] || 0), m: +((l.match(/\(\+ ([\d.]+) ms in/) || [])[1] || 0), p: +((l.match(/MB, ([\d.]+) \/ [\d.]+ ms/) || [])[1] || 0) }));
  const g4 = K.G.filter((g) => g[2] === 4).map((g) => (g[0] + g[1] * 1e3) / 1e3); let best = null, bn = -1;   // 로그 시계 ↔ 단조 시계: 가장 많이 맞는 어긋남
  for (const a of g4.slice(0, 6)) for (const l of LG) { const o = a - l.t; let n = 0; for (const x of LG) if (g4.some((y) => Math.abs(y - x.t - o) < 6)) n++; if (n > bn) { bn = n; best = o; } }
  const M = LG.map((l) => [(l.t + best - l.w - l.p) * 1e3, (l.t + best) * 1e3, l.m]), dec = B.L.findIndex((l) => /^if \(T1415Q\)/.test(l[2])), RM = new Map(B.R.map((r) => [Math.round(r[0] / 1e3), r])), C = {}, U = { un: 0, all: 0 }, min = (K.t1 - K.t0) / 6e7 - FROM / 60, all = [];
  for (let i = 0; i + 1 < K.T.length; i++) { const a = K.T[i][0], b = K.T[i + 1][0], ms = (b - a) / 1e3; if (ms <= MIN || (a - K.t0) / 1e6 < FROM) continue; const r = RM.get(Math.round(a / 1e3)) || RM.get(Math.round(a / 1e3) + 1), at = r && r[2].find((q) => q[0] === dec), D = at ? at[1] / 1e3 : 0;
    const day = K.J.filter((q) => q[0] >= a && q[0] < b).reduce((s, q) => s + q[1] / 1e3, 0) + K.M.filter((m) => m[1] === 'fn' && /^(meta|t1005) /.test(m[2]) && m[0] >= a && m[0] < b).reduce((s, m) => s + +m[2].split(' ')[1], 0);
    const k = D > ms / 2 && D > 60 ? '현장 훑기' : day > ms / 2 ? '하루 덩이' : K.M.some((m) => (m[1] === 'conn' || m[1] === 'welcome') && m[0] >= a && m[0] < b) ? '접속' : M.some((q) => q[0] < b && q[1] > a) ? '정리 중' : '그 밖'; U.all += ms; if (k === '그 밖') U.un += Math.max(0, ms - (r ? r[2].reduce((s, q) => s + q[1] / 1e3, 0) : 0) - B.O.filter((o) => o[0] >= a && o[0] < b && !/^setInterval zone\.js/.test(o[2])).reduce((s, o) => s + o[1] / 1e3, 0)); (C[k] = C[k] || []).push(Math.round(ms)); all.push(Math.round(ms)); }
  const S = (A) => A.sort((p, q) => q - p).slice(0, 5).join(' '), inM = M.filter((q) => q[0] > K.t0 + FROM * 1e6 && q[1] < K.t1), md = (A) => A.sort((p, q) => p - q)[A.length >> 1] || 0;
  const over = inM.map((q) => { let x = 0; for (let i = 0; i + 1 < K.T.length; i++) if (K.T[i][0] < q[1] && K.T[i + 1][0] > q[0]) x = Math.max(x, (K.T[i + 1][0] - K.T[i][0]) / 1e3); return Math.round(x); });
  console.log(`\n## ${path.basename(d)} — ${min.toFixed(1)}분 · ${MIN} 넘은 것 ${all.length}(분마다 ${(all.length / min).toFixed(2)}) · 300 넘은 것 ${all.filter((x) => x > 300).length} · 가장 긴 셋 ${all.sort((p, q) => q - p).slice(0, 3).join(' ')}`);
  console.log(`   갈래도 이름표도 없는 몫 ${(U.un / (U.all || 1) * 100).toFixed(1)} %(멈춘 ms 가운데)`);
  for (const k of ['현장 훑기', '하루 덩이', '접속', '정리 중', '그 밖']) console.log(`   ${k}: ${(C[k] || []).length}번 (${S(C[k] || [])})`);
  console.log(`   큰 정리 ${inM.length}번(맞은 시계 ${bn}/${LG.length}) · 표시 구간 가운뎃값 ${md(inM.map((q) => (q[1] - q[0]) / 1e3)).toFixed(0)} ms · 셈 줄기가 직접 한 몫 ${md(inM.map((q) => q[2])).toFixed(0)} ms · 그 구간의 가장 긴 틈 가운뎃값 ${md(over.slice())} · 최대 ${Math.max(0, ...over)} ms`);
}
