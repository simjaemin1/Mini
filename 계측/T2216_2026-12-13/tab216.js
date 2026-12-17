// tab216.js <obs.jsonl> <T2174 sum.json> — 표 2: 마을마다 고리 16 ↔ 80 ↔ 275 m 칸 · 성목 · kg · 날치(하루 바람 = T2174 끔 판)
const fs = require('fs');
const T = fs.readFileSync(process.argv[2], 'utf8').trim().split('\n').map((l) => JSON.parse(l)).find((o) => o.table).table;
const W = {}; for (const o of JSON.parse(fs.readFileSync(process.argv[3], 'utf8')).out) W[o.n] = o.wantKg;
const f0 = (v, d = 0) => (v === Infinity ? '∞' : Number(v).toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d }));
const rows = []; const S = { 16: { tr: 0, kg: 0, u30: 0 }, 80: { tr: 0, kg: 0, u30: 0 }, 275: { tr: 0, kg: 0, u30: 0 } }; let want = 0;
for (const n in T) { const o = T[n], w = W[n] || 0; want += w; const r = { n, N: o.N, w };
  for (const R of [16, 80, 275]) { const x = o['r' + R]; const days = w > 0 ? x.kg / w : Infinity; r[R] = { ...x, days }; S[R].tr += x.tr; S[R].kg += x.kg; if (days < 30) S[R].u30++; }
  rows.push(r); }
rows.sort((a, b) => a[16].days - b[16].days);
console.log('| 마을 | 사람 | 하루 바람 kg | 16 m 칸 · 그루 · kg · 날치 | 80 m 칸 · 그루 · kg · 날치(나무 무게 가운데 거리 m) | 275 m 칸 · 그루 · kg · 날치(거리 m) |\n|---|---|---|---|---|---|');
for (const r of rows) console.log(`| ${r.n} | ${r.N} | ${f0(r.w, 1)} | ${f0(r[16].cells)} · ${f0(r[16].tr)} · ${f0(r[16].kg)} · ${f0(r[16].days, 1)} | ${f0(r[80].cells)} · ${f0(r[80].tr)} · ${f0(r[80].kg)} · ${f0(r[80].days, 1)}(${r[80].dKg ?? '—'}) | ${f0(r[275].cells)} · ${f0(r[275].tr)} · ${f0(r[275].kg)} · ${f0(r[275].days, 1)}(${r[275].dKg ?? '—'}) |`);
const med = (R) => { const a = rows.map((r) => r[R].days).sort((p, q) => p - q); return a[a.length >> 1]; };
for (const R of [16, 80, 275]) console.log(`\n${R} m: 성목 ${f0(S[R].tr)} · ${f0(S[R].kg)} kg · 세계 날치 ${f0(S[R].kg / want, 1)} · 30날치 밑 ${S[R].u30} / ${rows.length} · 가운데 마을 날치 ${f0(med(R), 1)}`);
const m = rows.find((r) => r.n === '어촌16'); if (m) console.log(`어촌16: 16 m ${f0(m[16].days, 1)} · 80 m ${f0(m[80].days, 1)} · 275 m ${f0(m[275].days, 1)} 날치`);
