// T1729 ③ 가을 썩음 표 — 새 판 0 · T1697 490날 원자료만. node rot29.js <T1697 r490 폴더> > rot29.md
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const dir = process.argv[2], A = 'h';
const gz = (f) => zlib.gunzipSync(fs.readFileSync(path.join(dir, f + '.gz')));
const lines = (f) => gz(f).toString('utf8').trim().split('\n').map(JSON.parse);
const R = JSON.parse(gz(`t1655-${A}-1020.json`)), D79 = lines(`t1655-${A}-1020.days79.jsonl`), DL = lines(`t1655-${A}-1020.days.jsonl`);
const fmt = (x, d = 0) => (x == null || !isFinite(x)) ? '-' : (+x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const med = (a) => { a = a.filter((x) => x != null && isFinite(x)).sort((x, y) => x - y); return a.length ? a[Math.floor((a.length - 1) / 2)] : NaN; };
const P = (s) => console.log(s);
const dl = new Map(); for (const l of DL) { const m = new Map(); for (const r of l.rows) m.set(r[0], r); dl.set(l.day, m); }
const row = (d, v) => { const m = dl.get(d); return m ? m.get(v) : null; };
const V = [...dl.get(1).keys()];
const st = (v, a, b) => (row(b, v) ? row(b, v)[5] : 0) - (row(a - 1, v) ? row(a - 1, v)[5] : 0);
const STV = new Set(V.filter((v) => st(v, 361, 450) > 0));
const ROT = new Set(['soybean', 'sorghum', 'barley', 'wheat', 'millet', 'rice']);   // DECAY_V2 에 칸이 있는 곡식(코드 · probe)
// 품목: 판 전체 거둠 ↔ 썩음(fe · 관찰기 t79.items — 세계 합)
P('## 품목마다 판 전체(날 1 ~ 490 · 세계) 거둠 ↔ 썩음 (fe)');
P('| 품목 | DECAY_V2 기본 율/날 | 과잉 문턱 배수 xm | 몸 거둠 fe | 썩음 fe | 썩음 ÷ 거둠 |'); P('|---|---:|---:|---:|---:|---:|');
const it = R.t79.items, BASE = { soybean: 0.001, sorghum: 0.001, millet: 0.001, barley: 0.0012, wheat: 0.0012, rice: 0.0012 }, XM = { barley: 4, wheat: 4, rice: 4 };
const crops = Object.keys(it).filter((k) => k.startsWith('harvB|')).map((k) => k.slice(6)).sort((a, b) => it['harvB|' + b][0] - it['harvB|' + a][0]);
let hR = 0, sR = 0, hN = 0;
for (const c of crops) { const h = it['harvB|' + c][0], s = (it['spoil|' + c] || [0, 0])[1]; if (ROT.has(c)) { hR += h; sR += s; } else hN += h;
  P(`| ${c} | ${BASE[c] ?? '없음(안 썩음)'} | ${BASE[c] ? (XM[c] || 10) : '-'} | ${fmt(h)} | ${fmt(s)} | ${(100 * s / h).toFixed(1)} % |`); }
P(`썩는 여섯 곡식 거둠 ${fmt(hR)} 중 썩음 ${fmt(sR)}(${(100 * sR / hR).toFixed(1)} %) · 안 썩는 여섯 곡식 거둠 ${fmt(hN)}(썩음 0)`);
// 마을마다 거둔 곡식 가름(ev: [pid, vid, cell, crop, day, yr, units, kg …]) — 날 181 ~ 360
P('\n## 굶은 ↔ 안 굶은 마을: 날 181 ~ 360 몸 거둠 중 썩는 곡식 몫 (ev kg) · 30날마다 썩음 ÷ 곳간');
const kgOf = { g: {}, n: {} };
for (const e of R.ev) { if (e[4] < 181 || e[4] > 360) continue; const g = STV.has(e[1]) ? 'g' : 'n'; kgOf[g][e[3]] = (kgOf[g][e[3]] || 0) + (+e[7] || 0); }
for (const [g, nm] of [['g', '굶은 마을'], ['n', '안 굶은 마을']]) { const o = kgOf[g], tot = Object.values(o).reduce((a, b) => a + b, 0), rot = Object.entries(o).filter(([c]) => ROT.has(c)).reduce((a, [, x]) => a + x, 0);
  P(`- ${nm}: 몸 거둠 ${fmt(tot)} kg 중 썩는 곡식 ${(100 * rot / tot).toFixed(1)} % (${Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([c, x]) => `${c} ${(100 * x / tot).toFixed(0)} %`).join(' · ')})`); }
// 날마다 마을 썩음(spoil:g) ÷ 그날 곳간 fe
const d79 = new Map(); for (const d of D79) d79.set(d.day, d);
P('\n| 날 | 굶은: 썩음 fe · 썩음 ÷ 곳간(하루 · 가운데) | 안 굶은: 썩음 fe · 썩음 ÷ 곳간(하루 · 가운데) |'); P('|---|---|---|');
for (let a = 181; a <= 360; a += 30) { const b = a + 29, S = { g: [0, []], n: [0, []] };
  for (let d = a; d <= b; d++) { const x = d79.get(d); if (!x) continue; for (const v of V) { const F = (x.f || {})[v] || {}, sp = (F['spoil:g'] || [0, 0])[1], r0 = row(d - 1, v); if (!r0 || !(r0[3] > 0)) continue; const g = STV.has(v) ? 'g' : 'n'; S[g][0] += sp; S[g][1].push(sp / r0[3]); } }
  P(`| ${a} ~ ${b} | ${fmt(S.g[0])} · ${(100 * med(S.g[1])).toFixed(2)} % | ${fmt(S.n[0])} · ${(100 * med(S.n[1])).toFixed(2)} % |`); }
// 곳간 날치 ↔ 하루 썩는 몫(날 231 ~ 360 · 마을-날)
P('\n## 곳간이 높을수록 더 빨리 썩는가 (날 181 ~ 360 · 마을-날 · 썩음 ÷ 전날 곳간)');
P('| 전날 곳간 날치 | 마을-날 | 하루 썩는 몫 가운데 | 평균(썩음 합 ÷ 곳간 합) |'); P('|---|---:|---:|---:|');
const BIN = [[0, 30], [30, 60], [60, 100], [100, 150], [150, 250], [250, 1e9]];
for (const [lo, hi] of BIN) { const r = []; let s = 0, f = 0;
  for (let d = 181; d <= 360; d++) { const x = d79.get(d); if (!x) continue; for (const v of V) { const r0 = row(d - 1, v); if (!r0 || !(r0[1] > 0) || !(r0[3] > 0)) continue; const dd = r0[3] / r0[1]; if (dd < lo || dd >= hi) continue; const sp = (((x.f || {})[v] || {})['spoil:g'] || [0, 0])[1]; r.push(sp / r0[3]); s += sp; f += r0[3]; } }
  P(`| ${lo} ~ ${hi >= 1e9 ? '' : hi} | ${fmt(r.length)} | ${(100 * med(r)).toFixed(2)} % | ${(100 * s / f).toFixed(2)} % |`); }
