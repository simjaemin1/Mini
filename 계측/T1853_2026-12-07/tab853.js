// T1853 — tab810 표에 더하는 칸 + 바닥 표. node tab853.js '<덩이 a-b,...>' <progress.json> <obs 폴더>...
//   더하는 칸: 곳간 날치 1 할 · 곳간 30날치 밑 마을 수(덩이 끝날 · 덩이 안 최대) · 거둠 fe(harvB) · 곡식 생산(prod:g) · 채집(prod:w) · 물고기(prod:f) · 사냥 · 교역 먹을 것 fe · 먹음 fe · 하루 초(마디 sec ÷ 날)
//   바닥 표: 곳간 날치 가운데가 가장 낮은 날 · 그날 가장 낮은 마을 다섯
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const W = process.argv[2].split(',').map((s) => s.split('-').map(Number)), prog = JSON.parse(fs.readFileSync(process.argv[3])), dirs = process.argv.slice(4);
const rdL = (p) => { if (fs.existsSync(p)) return fs.readFileSync(p, 'utf8'); if (fs.existsSync(p + '.gz')) return zlib.gunzipSync(fs.readFileSync(p + '.gz')).toString('utf8'); return ''; };
const V79 = new Map(), F = new Map(), D = new Map();
for (const dir of dirs) {
  for (const l of rdL(path.join(dir, 't1655-k-1020.days79.jsonl')).split('\n')) if (l) { const j = JSON.parse(l); V79.set(j.day, j.v); F.set(j.day, j.f || {}); }
  for (const l of rdL(path.join(dir, 't1655-k-1020.days.jsonl')).split('\n')) if (l) { const j = JSON.parse(l); D.set(j.day, new Map(j.rows.map((r) => [r[0], r]))); }
}
const q = (a, f) => { a = a.filter(Number.isFinite).sort((x, y) => x - y); return a.length ? a[Math.min(a.length - 1, Math.floor((a.length - 1) * f))] : NaN; };
const gdOf = (d) => (V79.get(d) || []).filter((r) => r[11] > 0).map((r) => [r[0], r[12] / r[11], r]);
const fl = (d, pick) => { let s = 0; const f = F.get(d) || {}; for (const v in f) for (const k in f[v]) { const [t, c] = k.split(':'); s += pick(t, c, f[v][k], +v) || 0; } return s; };
const FOOD = new Set(['g', 'm', 'f']);
const near = (d) => { for (let e = d; e > 0; e--) if (D.has(e)) return D.get(e); };
const secOf = (d) => { const s = prog.segs.find((x) => x.from < d && d <= x.to); return s ? (s.sec / (s.to - s.from)).toFixed(0) : '–'; };
const H = ['날', '곳간 날치 1 할', '30날치 밑 마을(끝날 · 덩이 최대)', '거둠 fe(몸 · harvB)', '곡식 생산 fe(prod:g)', '채집 fe(prod:w)', '물고기 fe', '사냥 고기 fe', '교역 먹을 것 fe', '먹음 fe(하루 사람당)', '하루 초'];
console.log('| ' + H.join(' | ') + ' |'); console.log('|' + H.map(() => '---').join('|') + '|');
const f0 = (x) => Math.round(x).toLocaleString('en-US');
for (const [a, b] of W) {
  const g10 = []; let mx = 0, endN = '–', hv = 0, fo = 0, fi = 0, hu = 0, tr = 0, eat = 0, pd = 0, pg = 0;
  for (let d = a; d <= b; d++) { const g = gdOf(d); if (!g.length) continue; for (const x of g) g10.push(x[1]); const n = g.filter((x) => x[1] < 30).length; mx = Math.max(mx, n); endN = n;
    hv += fl(d, (t, c, v) => t === 'harvB' ? v[0] : 0); pg += fl(d, (t, c, v) => t === 'prod' && c === 'g' ? v[0] : 0); fo += fl(d, (t, c, v) => t === 'prod' && c === 'w' ? v[0] : 0); fi += fl(d, (t, c, v) => t === 'prod' && c === 'f' ? v[0] : 0);
    hu += fl(d, (t, c, v) => t === 'hunt' && c === 'm' ? v[0] : 0); tr += fl(d, (t, c, v) => t === 'trade' && FOOD.has(c) ? v[0] : 0);
    const e = fl(d, (t, c, v) => t === 'eat' && FOOD.has(c) ? v[1] : 0), m = near(d); let N = 0; if (m) for (const r of m.values()) N += r[1]; if (N) { eat += e / N; pd++; } }
  console.log(`| ${a} ~ ${b} | ${q(g10, 0.1).toFixed(1)} | ${endN} · ${mx} | ${f0(hv)} | ${f0(pg)} | ${f0(fo)} | ${f0(fi)} | ${f0(hu)} | ${f0(tr)} | ${pd ? (eat / pd).toFixed(2) : '–'} | ${secOf(b)} |`);
}
// 바닥 표
const all = [...V79.keys()].filter((d) => d >= W[0][0] && d <= W[W.length - 1][1]).sort((x, y) => x - y);
let bd = null, bm = Infinity; for (const d of all) { const m = q(gdOf(d).map((x) => x[1]), 0.5); if (m < bm) { bm = m; bd = d; } }
const names = (() => { try { return JSON.parse(rdL(path.join(dirs[dirs.length - 1], 'yield-k-1020.json'))).vil; } catch (e) { return {}; } })();
console.log(`\n바닥 날 ${bd} · 곳간 날치 가운데 ${bm.toFixed(1)}\n`);
console.log('| 마을 | 사람 | 곳간 날치 | 그날 먹음 fe(사람당) | 날 ' + (bd - 29) + ' ~ ' + bd + ' 굶어 죽음 | 그 30날 들어온 먹을 것 fe: 거둠 · 곡식 생산 · 채집 · 물고기 · 사냥 · 교역 |'); console.log('|---|---|---|---|---|---|');
const low = gdOf(bd).sort((x, y) => x[1] - y[1]).slice(0, 5);
for (const [v, g, r] of low) {
  const B = near(bd).get(v), A = near(bd - 30).get(v), st = (B ? B[5] : 0) - (A ? A[5] : 0);
  const e = fl(bd, (t, c, x, vv) => vv === v && t === 'eat' && FOOD.has(c) ? x[1] : 0);
  const s = (pick) => { let t = 0; for (let d = bd - 29; d <= bd; d++) t += fl(d, (tt, c, x, vv) => vv === v ? pick(tt, c, x) : 0); return f0(t); };
  console.log(`| ${v} ${(names[v] || {}).name || ''} | ${r[11]} | ${g.toFixed(1)} | ${(e / r[11]).toFixed(2)} | ${st} | ${s((t, c, x) => t === 'harvB' ? x[0] : 0)} · ${s((t, c, x) => t === 'prod' && c === 'g' ? x[0] : 0)} · ${s((t, c, x) => t === 'prod' && c === 'w' ? x[0] : 0)} · ${s((t, c, x) => t === 'prod' && c === 'f' ? x[0] : 0)} · ${s((t, c, x) => t === 'hunt' && c === 'm' ? x[0] : 0)} · ${s((t, c, x) => t === 'trade' && FOOD.has(c) ? x[0] : 0)} |`);
}
