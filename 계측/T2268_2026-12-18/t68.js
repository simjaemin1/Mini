// T2268 표 — node t68.js [dir=/home/user/t2268] · 판 = 지금 main + `T2147_HANBANDO_NORMALS=1`(켬) · 끔 수는 ring 정본에서(사람만)
'use strict';
const fs = require('fs');
const A = process.argv[2] || '/home/user/t2268';
const RING = require('../서버기준선_2026-12-14_ring.json');
const ld = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { return null; } };
const ix = (X) => { const o = {}; X.cols.forEach((c, i) => (o[c] = i)); return o; };
const dk = (X) => Object.keys(X.days).filter((k) => /^\d+$/.test(k)).map(Number).sort((a, b) => a - b);
const f0 = (x) => (x == null || !isFinite(x)) ? '—' : Math.round(x).toLocaleString('en-US');
const pc = (x) => (x == null || !isFinite(x)) ? '—' : (Math.round(x * 1000) / 10) + ' %';
const r1 = (x) => Math.round(x * 10) / 10;
const out = [], top = {}, tl = {};
out.push('| 시드 | 사람 끔(ring) | 사람 켬 | 차 | 굶어 죽음 | 빈 마을 | 겨울(12 ~ 2월) 화덕 1 밑 마을-날 | 겨울 나무 곳간 1 밑 마을-날 | 5날치 밑 마을-날(%) | 1월 낮 가장 추운 · 8월 낮 가장 더운 |');
out.push('|---|---|---|---|---|---|---|---|---|---|');
for (const s of ['1020', '7', '42']) {
  const sbc = ld(`${A}/sbc-on-${s}.json`), fd = ld(`${A}/fd-on-${s}.json`), k = ld(`${A}/k-on-${s}.json`), w = ld(`${A}/w-on-${s}.json`), t = ld(`${A}/t-on-${s}.json`);
  const off = RING.byseed[s].eight.pop;
  if (!sbc || !k || !w) { out.push(`| ${s} | ${f0(off)} | (판 없음) |`); continue; }
  const K = ix(k), W = ix(w), mo = {};
  for (const d of dk(w)) mo[d] = w.days[d]._mo;
  let low = 0, wlow = 0, wd = 0, g5 = 0, all = 0, jan = Infinity, aug = -Infinity;
  for (const d of dk(k)) { if (![12, 1, 2].includes(mo[d])) continue; const row = k.days[d]; for (const v in row) { if (v[0] === '_') continue; wd++; if (row[v][K.fuelCov] < 1) low++; if (row[v][K.wood] < 1) wlow++; } }
  const days = dk(w);
  for (const d of days) { const row = w.days[d]; for (const v in row) { if (v[0] === '_') continue; const q = row[v]; if (q[W.N] > 0) { all++; if (q[W.food] / q[W.N] < 5) g5++; }
    if (mo[d] === 1) jan = Math.min(jan, q[W.tDay]); if (mo[d] === 8) aug = Math.max(aug, q[W.tDay]); } }
  // 가장 깎인 마을: 12월 첫날 사람 ↔ 날 400(끝) 사람
  const dDec = days.find((d) => mo[d] === 12), dEnd = days[days.length - 1];
  const cut = []; for (const v in w.days[dEnd]) { if (v[0] === '_') continue; const a = w.days[dDec] && w.days[dDec][v] ? w.days[dDec][v][W.N] : null, b = w.days[dEnd][v][W.N]; if (a > 0) cut.push([v, a, b, (b - a) / a]); }
  cut.sort((x, y) => x[3] - y[3]); top[s] = cut.slice(0, 3).map((c) => `${c[0]} ${c[1]} → ${c[2]}(${pc(c[3])})`).join(' · ') + ` (12월 첫날 = 날 ${dDec})`;
  out.push(`| ${s} | ${f0(off)} | ${f0(sbc.eight.pop)} | ${pc(sbc.eight.pop / off - 1)} | ${fd ? f0(fd.fdDeadTot) : '—'} | ${sbc.empty} | ${f0(low)} / ${f0(wd)} | ${f0(wlow)} | ${f0(g5)} / ${f0(all)} (${pc(g5 / all)}) | ${r1(jan)} ℃ · ${r1(aug)} ℃ |`);
  if (t) { const T = ix(t); let sh = 0, n = 0, shm = 0, nm = 0, sht = 0; const run = {}, best = {};
    for (const d of dk(t)) { const row = t.days[d]; for (const v in row) { const q = row[v]; if (!(q[T.deps] > 0)) continue; n++; const short = q[T.made] < q[T.wear]; if (q[T.mason] > 0) { nm++; if (short) shm++; } if (short && q[T.tool] < q[T.deps] * 0.5) sht++; if (short) { sh++; run[v] = (run[v] || 0) + 1; if (!best[v] || run[v] > best[v][0]) best[v] = [run[v], d]; } else run[v] = 0; } }
    const b = Object.entries(best).sort((x, y) => y[1][0] - x[1][0]).slice(0, 3).map(([v, [r, d]]) => `${v} ${r}날(날 ${d - r + 1} ~ ${d})`);
    tl[s] = `${f0(sh)} / ${f0(n)} (${pc(sh / n)}) · 석공 있는 마을-날만 ${pc(shm / nm)} · 모자라고 곳간도 도구 쓰는 이 절반 밑 ${f0(sht)}(${pc(sht / n)}) · 가장 긴 마을 셋 ${b.join(' · ')} · 관찰기 닻 ${t.patched}`; }
}
console.log(out.join('\n'));
console.log('\n### 가장 깎인 마을 셋(평년값 켬 · 12월 첫날 사람 → 날 400)'); for (const s in top) console.log(`- ${s}: ${top[s]}`);
console.log('\n### 덧 — 연장이 모자란 마을-날(그날 든 석기 < 그날 닳은 양 · 도구 쓰는 이 > 0 · 평년값 켬 판)'); for (const s in tl) console.log(`- ${s}: ${tl[s]}`);
