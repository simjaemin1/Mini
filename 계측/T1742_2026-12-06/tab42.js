// T1742 덧표 — 끔(T1697 r490 · 팔 h) ↔ T1742_CROP_ROT 켬(r460 · 팔 k). node tab42.js <h 폴더> <k 폴더> [끝날=459] > tab42b.md
// 30날 줄 · 요약은 tab29.js(같은 열)로: node ../T1729_2026-12-06/tab29.js <h> <k> 460
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const [HD, KD] = [process.argv[2], process.argv[3]], END = +(process.argv[4] || 459);
const fmt = (x, d = 0) => (x == null || !isFinite(x)) ? '-' : (+x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const med = (a) => { a = a.filter((x) => x != null && isFinite(x)).sort((x, y) => x - y); return a.length ? a[Math.floor((a.length - 1) / 2)] : NaN; };
function load(dir, A) {
  const rd = (f) => { const p = path.join(dir, f); return fs.existsSync(p) ? fs.readFileSync(p) : zlib.gunzipSync(fs.readFileSync(p + '.gz')); };
  const ln = (f) => rd(f).toString('utf8').trim().split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean);
  const dl = new Map(); for (const l of ln(`t1655-${A}-1020.days.jsonl`)) { const m = new Map(); for (const r of l.rows) m.set(r[0], r); dl.set(l.day, m); }
  const d79 = new Map(); for (const d of ln(`t1655-${A}-1020.days79.jsonl`)) d79.set(d.day, d.f || {});
  let R = null; try { R = JSON.parse(rd(`t1655-${A}-1020.json`)); } catch (e) {}
  return { dl, d79, R, last: Math.max(...dl.keys()) };
}
const H = load(HD, 'h'), K = load(KD, 'k'), last = Math.min(END, H.last, K.last);
const row = (X, d, v) => { const m = X.dl.get(d); return m ? m.get(v) : null; };
const st = (X, v, a, b) => (row(X, b, v) ? row(X, b, v)[5] : 0) - (row(X, a - 1, v) ? row(X, a - 1, v)[5] : 0);
const V = [...H.dl.get(1).keys()].sort((a, b) => a - b);
const STV = V.filter((v) => st(H, v, 361, 450) > 0), OKV = V.filter((v) => !STV.includes(v));   // 무리는 끔 판으로(T1740 과 같은 20 · 31)
const P = (s) => console.log(s);
P(`# T1742 덧표 — 끔 ↔ 켬 · 무리는 끔 판의 굶은 ${STV.length} · 안 굶은 ${OKV.length} 마을 · 날 1 ~ ${last}`);
const days = (X, vs, d) => { let g = 0, n = 0; for (const v of vs) { const r = row(X, d, v); if (r) { g += r[3]; n += r[1]; } } return n ? g / n : NaN; };
const popG = (X, vs, d) => vs.reduce((s, v) => s + ((row(X, d, v) || [])[1] || 0), 0);
const peak = (X, vs) => med(vs.map((v) => { let m = -1; for (let d = 181; d <= 360; d++) { const r = row(X, d, v); if (r && r[1] > 0 && r[3] / r[1] > m) m = r[3] / r[1]; } return m < 0 ? NaN : m; }));
const firstLow = (X, vs) => { const a = []; for (const v of vs) for (let d = 181; d <= last; d++) { const r = row(X, d, v); if (r && r[1] > 0 && r[3] / r[1] < 1) { a.push(d); break; } } return [med(a), a.length]; };
const bornG = (X, vs, a, b) => vs.reduce((s, v) => s + ((row(X, b, v) || [])[8] || 0) - (a > 1 ? ((row(X, a - 1, v) || [])[8] || 0) : 0), 0);
P('\n## 무리마다 가을 · 겨울 곳간 (끔 → 켬)');
P('| 무리 | 가을 꼭대기 날치 가운데 | 날 300 곳간 날치(합 ÷ 사람) | 날 330 | 날 360 | 하루치 밑 첫 날 가운데(마을 수) | 날 1 ~ 360 출생 | 사람 날 360 | 굶어 죽음 날 361 ~ 450 | 사람 날 ' + last + ' |');
P('|---|---|---|---|---|---|---|---|---|---|');
for (const [nm, vs] of [[`굶은 ${STV.length}`, STV], [`안 굶은 ${OKV.length}`, OKV]]) {
  const fH = firstLow(H, vs), fK = firstLow(K, vs);
  const sd = (X) => vs.reduce((s, v) => s + st(X, v, 361, Math.min(450, last)), 0);
  P(`| ${nm} | ${peak(H, vs).toFixed(1)} → ${peak(K, vs).toFixed(1)} | ${days(H, vs, 300).toFixed(1)} → ${days(K, vs, 300).toFixed(1)} | ${days(H, vs, 330).toFixed(1)} → ${days(K, vs, 330).toFixed(1)} | ${days(H, vs, 360).toFixed(1)} → ${days(K, vs, 360).toFixed(1)} | ${fH[0]}(${fH[1]}) → ${fK[0]}(${fK[1]}) | ${fmt(bornG(H, vs, 1, 360))} → ${fmt(bornG(K, vs, 1, 360))} | ${fmt(popG(H, vs, 360))} → ${fmt(popG(K, vs, 360))} | ${fmt(sd(H))} → ${fmt(sd(K))} | ${fmt(popG(H, vs, last))} → ${fmt(popG(K, vs, last))} |`); }
// 썩음 ÷ 거둠
P('\n## 품목마다 썩음 ÷ 몸 거둠 (관찰기 t79.items · 판 전체 — 끔은 날 1 ~ 490 · 켬은 날 1 ~ ' + K.last + ')');
P('| 품목 | 끔 거둠 fe | 끔 썩음 ÷ 거둠 | 켬 거둠 fe | 켬 썩음 ÷ 거둠 |'); P('|---|---:|---:|---:|---:|');
const IH = H.R ? H.R.t79.items : {}, IK = K.R ? K.R.t79.items : {};
const crops = Object.keys(IH).filter((k) => k.startsWith('harvB|')).map((k) => k.slice(6)).sort((a, b) => IH['harvB|' + b][0] - IH['harvB|' + a][0]);
const rr = (I, c) => { const h = (I['harvB|' + c] || [0])[0], s = (I['spoil|' + c] || [0, 0])[1]; return [h, h ? 100 * s / h : NaN]; };
let sh = [0, 0], sk = [0, 0];
for (const c of crops) { const a = rr(IH, c), b = rr(IK, c); sh[0] += a[0]; sh[1] += a[0] * a[1] / 100; sk[0] += b[0]; sk[1] += b[0] * (b[1] || 0) / 100;
  P(`| ${c} | ${fmt(a[0])} | ${a[1].toFixed(1)} % | ${fmt(b[0])} | ${isFinite(b[1]) ? b[1].toFixed(1) + ' %' : '-'} |`); }
P(`| 합 | ${fmt(sh[0])} | ${(100 * sh[1] / sh[0]).toFixed(1)} % | ${fmt(sk[0])} | ${(100 * sk[1] / sk[0]).toFixed(1)} % |`);
// 같은 창(날 1 ~ last) 곡식 칸: days79 harvB ↔ spoil:g
const win = (X) => { let h = 0, s = 0; for (const [d, f] of X.d79) { if (d > last) continue; for (const v in f) for (const k in f[v]) { const [t, c] = k.split(':'); if (t === 'harvB') h += f[v][k][0]; if (t === 'spoil' && c === 'g') s += f[v][k][1]; } } return [h, s]; };
const wh = win(H), wk = win(K);
P(`- 같은 창(날 1 ~ ${last}) 곡식 칸: 몸 거둠 ${fmt(wh[0])} → ${fmt(wk[0])} fe · 썩음 ${fmt(wh[1])} → ${fmt(wk[1])} fe · 썩음 ÷ 거둠 ${(100 * wh[1] / wh[0]).toFixed(1)} → ${(100 * wk[1] / wk[0]).toFixed(1)} %`);
// 교역 먹을 것 · 빈 마을
const trade = (X, a, b) => { let i = 0, o = 0; for (const [d, f] of X.d79) { if (d < a || d > b) continue; for (const v in f) for (const k in f[v]) if (k.split(':')[0] === 'trade') { i += f[v][k][0]; o += f[v][k][1]; } } return [i, o]; };
for (const [a, b] of [[1, 360], [361, last]]) { const x = trade(H, a, b), y = trade(K, a, b); P(`- 교역 먹을 것 날 ${a} ~ ${b} 들어옴 · 나감 fe: 끔 ${fmt(x[0])} · ${fmt(x[1])} ↔ 켬 ${fmt(y[0])} · ${fmt(y[1])}`); }
