// T2446 — 앞 손님 판(run.json)에서 날 물고기를 든 시간: 알림 줄로 낚음 → 굽기(오래된 것부터) · 판 끝까지 남은 것. 제품 0줄 · 판 0
//   node hold.js <run.json …>
'use strict';
const fs = require('fs'), RAW = /^(붕어|메기|뱀장어|미꾸라지|가물치|쏘가리|누치|은어|피라미|잉어|송어)\s+[\d.]+\s*kg ×(\d+)/;
console.log('판\t손님\t낚음\t구움\t바침\t굽기까지 가운데 분\t가장 긴 분\t24분 넘김\t58분 넘김\t끝에 남은 날것\t그 가장 긴 분');
for (const f of process.argv.slice(2)) { let J; try { J = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { continue; }
  for (const r of Object.values(J.guests || {})) { if (!r || !r.notices) continue; const q = {}, ages = []; let c = 0, g = 0, b = 0, last = 0;
    for (const [s, t] of r.notices) { let m; last = Math.max(last, s);
      if ((m = RAW.exec(t))) { (q[m[1]] = q[m[1]] || []).push(...Array(+m[2]).fill(s)); c += +m[2]; }
      else if ((m = /에 구운 (\S+?)을\(를\) 얹|에 구운 (\S+?)[을를] 얹/.exec(t))) { const k = m[1] || m[2], a = (q[k] || []).shift(); if (a != null) { ages.push((s - a) / 60); g++; } }
      else if ((m = /에 (\S+) (\d+)을\(를\) 바쳤|에 (\S+) (\d+)개?[을를] 바쳤/.exec(t))) { const k = m[1] || m[3], n = +(m[2] || m[4]); if (q[k]) { q[k].splice(0, n); b += n; } } }
    const left = Object.values(q).flat().map((s) => (last - s) / 60); ages.sort((x, y) => x - y); if (!c) { console.log([f.split('/').slice(-3, -1).join('/'), r.vname, 0].join('\t')); continue; }
    console.log([f.split('/').slice(-3, -1).join('/'), r.vname, c, g, b, (ages[ages.length >> 1] || 0).toFixed(1), (ages[ages.length - 1] || 0).toFixed(1), ages.filter((x) => x > 24).length, ages.filter((x) => x > 58).length, left.length, left.length ? Math.max(...left).toFixed(1) : '-'].join('\t')); } }
