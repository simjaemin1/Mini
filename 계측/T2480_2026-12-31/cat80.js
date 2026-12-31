// [T2480] node cat80.js <판 폴더…> — 긴 틈(50 ms 넘음)의 셈을 갈래로 모은 표. "없으면" = 그 갈래만 뺐을 때 50 밑으로 내려오는 틈 수
'use strict';
const fs = require('fs'), path = require('path'), LIM = 50;
const C = [['가비지 정리', /^\(garbage collector\)/], ['마을 창 짓기(열기 · 고침)', /village-view\.js|tryVillageBoard/], ['붙든 길 답(_t2315FromHold)', /_t2315FromHold/], ['그 밖 칸 물음 길 셈', /_t2262|_t2444|_t2426|_t2433|_t2477/], ['손님 접속 · 첫 짐', /_acceptConnection|httpStartInfo|websocket-server/], ['청크 켜기 · 건물 짓기', /updateActiveChunks|activateChunk/], ['공간 색인', /rebuildSpatialIndex/], ['마을 몸 추위 쓸기', /_t1861Sweep/], ['캐러밴 몸', /tickCaravanBodies/], ['마을 몸 결정 · 이동', /_decOne|_moveOne|sepNpcs|_wwPre|_t29P/], ['교역로 · 문 표(뒤 셈)', /_t1440Tick|_t678|chunk-gates|_routeWarm|deferLate|bakeRow|prebake/], ['하루 셈 · 그 밖 마을 틱', /onGameTick/], ['저장', /_periodicSave|walTick|savePlayer|saveDirty/], ['몸 게이지', /_sweepOne|_gauge/], ['보내기 · 보일 것 고르기', /visible|send |^write|_rec |broadcast/], ['받은 글 풀기 · 그 밖 손님 부름', /receiver\.js|permessage|websocket\.js|handlePlayerInput/]];
const lab = (S) => { for (const [n, r] of C) if (r.test(S)) return n; return '그 밖'; };
for (const d of process.argv.slice(2)) {
  const K = JSON.parse(fs.readFileSync(d + '/tick80.json')), P = JSON.parse(fs.readFileSync(d + '/prof.json')), N = new Map(P.nodes.map((n) => [n.id, n])); for (const n of P.nodes) for (const c of n.children || []) N.get(c).up = n;
  for (const n of P.nodes) { const S = []; for (let m = n; m && m.callFrame.functionName !== '(root)'; m = m.up) S.push(`${m.callFrame.functionName} ${m.callFrame.url.split('/').pop()}`); n.L = lab(S.reverse().join(' > ')); }
  let t = P.startTime, j = 0; const B = P.timeDeltas.map((x) => (t += x)), R = [{ n: 0 }, { n: 0 }];
  for (let i = 0; i + 1 < K.T.length; i++) { const a = K.T[i][0], b = K.T[i + 1][0], ms = (b - a) / 1e3; if (ms <= LIM) continue; const W = R[a - K.t0 < 30e6 ? 0 : 1], by = {}; W.n++; while (j < B.length && B[j] < a) j++; let p = a; for (let k = j; k < B.length && B[k] < b; k++) { const L = N.get(P.samples[k]).L; by[L] = (by[L] || 0) + (B[k] - p) / 1e3; p = B[k]; }
    for (const L in by) { const o = (W[L] = W[L] || { ms: 0, less: 0, max: 0 }); o.ms += by[L]; o.max = Math.max(o.max, by[L]); if (ms - by[L] <= LIM) o.less++; } }
  console.log(`\n## ${path.basename(d)}`); const T = R.map((W) => Object.values(W).reduce((a, o) => a + (o.ms || 0), 0)), min = [0.5, (K.t1 - K.t0) / 6e7 - 0.5];
  console.log(`긴 틈: 처음 30초 ${R[0].n} · 그 뒤 ${R[1].n}(분마다 ${(R[1].n / min[1]).toFixed(1)})\n| 갈래 | 처음 30초 ms(몫) · 없으면 | 그 뒤 ms(몫) · 한 틈 최대 · 없으면 |\n|---|---|---|`);
  for (const L of [...C.map((c) => c[0]), '그 밖'].filter((L) => R[0][L] || R[1][L]).sort((a, b) => ((R[1][b] || {}).ms || 0) - ((R[1][a] || {}).ms || 0))) { const z = { ms: 0, less: 0, max: 0 }, a = R[0][L] || z, b = R[1][L] || z; console.log(`| ${L} | ${a.ms.toFixed(0)}(${(a.ms / T[0] * 100).toFixed(0)}%) · ${a.less} | ${b.ms.toFixed(0)}(${(b.ms / T[1] * 100).toFixed(0)}%) · ${b.max.toFixed(0)} · ${b.less} |`); }
}
