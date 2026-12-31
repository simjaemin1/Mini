// [T2483] node tab83.js <판 폴더…> — 첫 손님 30초 뒤부터: 틱 본문 · 틈 · 색인 셈(zone80 의 X) · 이동 입력 답 · 강제 정리 뒤 힙
'use strict';
const fs = require('fs'), path = require('path');
const q = (L, p) => { const s = L.slice().sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * p))].toFixed(1) : '-'; };
console.log('| 판 | 틱 | 본문 가운데 · 99 % · 최대 | 50 넘은 본문 | 틈 99 % · 최대 | 50 넘은 틈(분마다) | 색인 가운데 · 99 % · 최대 · 모두 | 다시 짓기 · 갈아 끼움 | 입력 답 가운데 · 99 % | 정리 합 | 힙 |\n|' + '---|'.repeat(11));
for (const d of process.argv.slice(2)) {
  const K = JSON.parse(fs.readFileSync(d + '/tick80.json')), T = K.T, i0 = T.findIndex((t) => t[0] - K.t0 >= 30e6), B = [], G = [];
  for (let i = i0; i + 1 < T.length; i++) { if (T[i][1]) B.push((T[i][1] - T[i][0]) / 1e3); G.push((T[i + 1][0] - T[i][0]) / 1e3); }
  const X = K.X.slice(-(T.length - i0)), xm = X.map((x) => x[0]), min = (K.t1 - K.t0 - 30e6) / 6e7;
  let inp = '-', heap = '-'; try { const I = JSON.parse(fs.readFileSync(d + '/in.json')), L = I.filter((x) => x[0] > 30).map((x) => x[1]); inp = q(L, .5) + ' · ' + q(L, .99) + ` (${L.length})`; } catch (e) {}
  try { heap = /"heap":([\d.]+)/.exec(fs.readFileSync(d + '/z.jsonl', 'utf8'))[1]; } catch (e) {}
  const gc = K.G.filter((g) => g[0] - K.t0 >= 30e6).reduce((a, g) => a + g[1], 0);
  console.log(`| ${path.basename(d)} | ${B.length} | ${q(B, .5)} · ${q(B, .99)} · ${q(B, 1)} | ${B.filter((x) => x > 50).length} | ${q(G, .99)} · ${q(G, 1)} | ${(G.filter((x) => x > 50).length / min).toFixed(1)} | ${q(xm, .5)} · ${q(xm, .99)} · ${q(xm, 1)} · ${xm.reduce((a, b) => a + b, 0).toFixed(0)} | ${X[X.length - 1][3] - X[0][3]} | ${inp} | ${gc.toFixed(0)} | ${heap} |`);
}
