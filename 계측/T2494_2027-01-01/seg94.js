#!/usr/bin/env node
// [T2494] 60분 판 한 손님의 시간을 갈래로 나눔(분) — node seg94.js <마을> <판 폴더> …   (칸이 바뀐 때부터 다음 칸까지를 그 칸의 몫으로)
const fs = require('fs'), [, , V, ...DD] = process.argv;
const K = (s) => { const i = s.item, g = s.guide; if (/구운/.test(i)) return '굽기 · 받기'; if (/먹기/.test(i)) return '먹기'; if (/물고기 낚기/.test(i)) return '낚기'; if (/물가/.test(i) && !/돌아가기/.test(i)) return '물가까지'; if (/물 마시기/.test(i)) return '물'; if (/^이웃|마을로 가기/.test(i)) return '이웃 길'; if (/낼 나무/.test(i)) return '낼 나무'; if (/낚싯대/.test(i) || /낚싯대를 만들|낚싯대에 쓸/.test(g)) return '낚싯대'; if (/내려놓/.test(i)) return '짐 덜기'; if (/모닥불/.test(g)) return '불 준비'; if (/터|움집/.test(i)) return '터 · 움집'; if (/캐기|광맥|흑요석|광석|곡괭이/.test(i + g)) return '광석'; return i; };
for (const d of DD) { const r = JSON.parse(fs.readFileSync(d + '/run.json')).guests.find((x) => x.vname === V), S = r.segs.filter((x) => x.dur > 0), c = {}; let low = 99; for (const q of r.sick || []) if (q[1].hu > 0) low = Math.min(low, q[1].hu);
  S.forEach((s, n) => { const m = ((r.sick || []).filter((x) => x[0] <= s.start + 3).pop() || [0, {}])[1].mv; let k = K(s); if (k === '이웃 길') k += m < 0.95 ? '(무거움)' : ''; c[k] = (c[k] || 0) + (n + 1 < S.length ? S[n + 1].start : 3600) - s.start; });
  const e = ['낚기', '굽기 · 받기', '먹기', '물가까지', '낚싯대', '불 준비'].reduce((a, k) => a + (c[k] || 0), 0);
  console.log(`${d.split('/').pop()}: 먹는 일 모두 ${(e / 60).toFixed(1)} · 가장 낮은 허기 ${low.toFixed(0)} | ` + Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / 60).toFixed(1)}`).join(' · ')); }
