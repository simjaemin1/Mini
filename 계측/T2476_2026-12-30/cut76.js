#!/usr/bin/env node
// T2476 — node cut76.js <이름>=<판 폴더> … : 끼니 · 물이 가던 길을 끊은 자리.
//   가던 일 = 빈터 가기(사유지 터 잡기) · 집터로 가기 · 움집 짓기 · 촌장에게 다시 · 이웃 길. 끊김 = 바로 뒤 토막이 "배가 고픕니다 / 목이 마릅니다" 또는 "먹고 마신 뒤 이 자리로 돌아와" 내려놓기.
//   남은 걸음 = 끊기기 바로 앞 글의 (모두) n걸음 · 돌아온 때 = 같은 가던 일(또는 내려놓은 터 재료 줍기)이 다시 선 때
'use strict';
const fs = require('fs'), K = [['빈터', /사유지 터 잡기/], ['집터', /내 집터로 가기|간이 움집 터파기|기둥 세우기|도리·서까래|이엉 지붕|집터에 둔/], ['촌장', /촌장에게 다시|마을 창 열기/], ['이웃 길', /마을로 가기/]], body = (s) => /배가 고픕니다|목이 마릅니다/.test(s.guide) || /먹고 마신 뒤/.test(s.guide), M = (s) => (s / 60).toFixed(1);
const far = (g) => { const m = /모두 ([\d,]+)걸음/.exec(g) || /([\d,]+)걸음(?:입니다| 옮기)/.exec(g); return m ? +m[1].replace(',', '') : /바로 앞|여기가 빈터/.test(g) ? 1 : null; };
const T = {}; console.log('| 판 | 마을 | 끊긴 분 | 가던 일 | 남은 걸음 | 허기 | 짐 kg · 걸음 배수 | 까닭 | 내려놓음 | 돌아오기까지 분 |\n|---|---|---|---|---|---|---|---|---|---|');
for (const a of process.argv.slice(2)) { const [n, d] = a.split('='), R = JSON.parse(fs.readFileSync(d + '/run.json')).guests; for (const r of R) { const S = r.segs.filter((s) => s.dur > 0), at = (t) => (r.sick.filter((x) => x[0] <= t + 1).pop() || [0, {}])[1];
  for (let i = 1; i < S.length; i++) { if (!body(S[i]) || body(S[i - 1])) continue; const k = K.find((x) => x[1].test(S[i - 1].item)) || (/무거운 짐 내려놓기/.test(S[i - 1].item) && /내 집터(는|가)/.test(S[i - 1].guide) ? K[1] : null); if (!k) continue; let j = i; while (j < S.length && !((k[1].test(S[j].item) || (k[0] === '집터' && /내 집터(는|가)/.test(S[j].guide))) && !body(S[j])) && !(k[0] === '빈터' && /내려놓은 터 재료 줍기|터에 쓸/.test(S[j].item) && !body(S[j]) && S[j].start - S[i].start > 15)) j++;
    let g = i, drop = false; while (g < j && g < i + 5) { if (/내려놓기/.test(S[g].item) && /먹고 마신/.test(S[g].guide)) drop = true; g++; } const b = at(S[i].start), back = j < S.length ? S[j].start - S[i].start : null, first = S.slice(i, i + 5).find((s) => /배가 고픕니다|목이 마릅니다/.test(s.guide)), why = first ? (/목이/.test(first.guide) ? '물' : '끼니') : '?', w = far(S[i - 1].guide); if (back != null && back < 20) continue;
    console.log(`| ${n} | ${r.vname} | ${M(S[i].start)} | ${k[0]} | ${w ?? '—'} | ${Math.floor(b.hu)} | ${b.kg} · ${b.mv} | ${why} | ${drop ? '○' : ''} | ${back == null ? '끝까지' : M(back)} |`); const o = T[k[0] + ' ' + why] = T[k[0] + ' ' + why] || [0, 0, 0]; o[0]++; o[1] += back == null ? S[S.length - 1].start + S[S.length - 1].dur - S[i].start : back; if (w != null && w <= 50) o[2]++; } } }
console.log('\n' + Object.entries(T).map(([k, o]) => `${k}: ${o[0]}번 · ${M(o[1])}분 · 50걸음 안에서 ${o[2]}번`).join('\n'));
