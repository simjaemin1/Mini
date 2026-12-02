// 보고용 줄인 표 — 직업 × 철 평균 시간(시드 합) · 일 / 걸음 / 불려 감 / 순찰 / 쉼 / 귀가 / 요양 / 밖 / 잠(+잠길) · 곁일
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const rd = (f) => JSON.parse(f.endsWith('.gz') ? zlib.gunzipSync(fs.readFileSync(f)) : fs.readFileSync(f));
const H = {}; let K;
for (const d of process.argv.slice(2)) { const tag = path.basename(d); const f = fs.existsSync(path.join(d, tag + '.t1530.json')) ? path.join(d, tag + '.t1530.json') : path.join(d, tag + '.t1530.json.gz'); const r = rd(f); K = r.K;
  for (const S in r.H) for (const j in r.H[S]) { const x = r.H[S][j], a = ((H[j] || (H[j] = {}))[S]) || (H[j][S] = { n: 0, s: K.map(() => 0) }); a.n += x.n; for (let i = 0; i < K.length; i++) a.s[i] += x.s[i]; } }
const SS = ['봄', '여름', '가을', '겨울'], I = (k) => K.indexOf(k), h = (a, k) => a.s[I(k)] / a.n * 24;
const o = ['| 직업 | 철 | 몸-날 | 일 | 걸음 | 순찰 | 쉼 | 귀가 | 요양 | 밖 | 잠 | 곁일 |', '|---|---|---|---|---|---|---|---|---|---|---|---|'];
const js = Object.keys(H).sort((a, b) => Object.values(H[b]).reduce((x, y) => x + y.n, 0) - Object.values(H[a]).reduce((x, y) => x + y.n, 0));
for (const j of js) for (const S of SS) { const a = H[j][S]; if (!a || a.n < 300) continue;
  o.push(`| ${j} | ${S} | ${a.n} | ${h(a, '일').toFixed(1)} | ${h(a, '걸음').toFixed(1)} | ${h(a, '순찰').toFixed(1)} | ${h(a, '쉼').toFixed(1)} | ${(h(a, '귀가동') + h(a, '귀가섬')).toFixed(1)} | ${h(a, '요양').toFixed(2)} | ${h(a, '밖').toFixed(1)} | ${(h(a, '잠') + h(a, '잠길')).toFixed(1)} | ${h(a, '곁일').toFixed(1)} |`); }
console.log(o.join('\n'));
