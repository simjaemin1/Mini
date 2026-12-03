// (@regress 없음 — 러너 밖 · T1574 · T1532 판 126 을 읽기만)
// scripts/t1574-pairs.js — 서버 자 400날 판 짝(old ↔ new · 같은 시드 · 같은 꼬리표) 63 개의 곡선을 읽어 계통인지 셈한다. 판을 돌리지 않는다 · 제품 무접촉.
//   node scripts/t1574-pairs.js [판 뿌리=/root/t1532runs/srv] [내보낼 폴더=계측/T1574_2026-12-03]
'use strict';
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const ROOT = process.argv[2] || '/root/t1532runs/srv';
const OUTD = process.argv[3] || path.join(__dirname, '..', '계측', 'T1574_2026-12-03');
const SEEDS = ['1020', '7', '42'];
const tags = fs.readdirSync(ROOT).filter((d) => /^old-\d+-(base|v\d\d)$/.test(d)).map((d) => d.replace(/^old-\d+-/, '')).filter((t, i, a) => a.indexOf(t) === i).sort();
function load(dir) {
  const f = path.join(ROOT, dir, 'curve.json.gz');
  if (!fs.existsSync(f)) return null;
  try {
    const d = JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString());
    const by = new Map(); for (const r of d.days) by.set(r[0], r[1]);
    if (!by.has(400)) return null;
    return { names: d.names, by };
  } catch (e) { return null; }
}
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const median = (a) => { const s = a.slice().sort((x, y) => x - y); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : null; };
function binom2(k, n) { if (!n) return null; const m = Math.min(k, n - k); let c = 1, cum = 0; const lg = (x) => { let s = 0; for (let i = 2; i <= x; i++) s += Math.log(i); return s; }; for (let i = 0; i <= m; i++) cum += Math.exp(lg(n) - lg(i) - lg(n - i) - n * Math.log(2)); return Math.min(1, 2 * cum); }
function ranks(a) { const idx = a.map((v, i) => [v, i]).sort((x, y) => x[0] - y[0]); const r = new Array(a.length); for (let i = 0; i < idx.length;) { let j = i; while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++; const rk = (i + j) / 2 + 1; for (let k = i; k <= j; k++) r[idx[k][1]] = rk; i = j + 1; } return r; }
function spearman(x, y) { const n = x.length; if (n < 3) return null; const a = ranks(x), b = ranks(y), ma = mean(a), mb = mean(b); let sab = 0, saa = 0, sbb = 0; for (let i = 0; i < n; i++) { sab += (a[i] - ma) * (b[i] - mb); saa += (a[i] - ma) ** 2; sbb += (b[i] - mb) ** 2; } return saa && sbb ? sab / Math.sqrt(saa * sbb) : null; }
const lj = (s) => { const m = /lumberjack(\d+)/.exec(s || ''); return m ? +m[1] : 0; };
const VN = ['농촌11', '농촌21'];
function feats(c) {
  const f = {}; const row = (d) => c.by.get(d);
  const wv = (d) => row(d).reduce((s, v) => s + v[2], 0);
  const wm = (a, b) => { let s = 0, n = 0; for (let d = a; d <= b; d++) { s += wv(d); n++; } return s / n; };
  f['세계 나무 곳간 합 날121-180 평균'] = wm(121, 180); f['세계 나무 곳간 합 날181-270 평균'] = wm(181, 270);
  for (const vn of VN) {
    const k = c.names.indexOf(vn); const g = (d, i) => row(d)[k][i];
    const t = vn + ' ';
    f[t + '나무 곳간 날61-180 평균'] = mean(Array.from({ length: 120 }, (_, i) => g(61 + i, 2)));
    for (const d of [60, 120, 150, 184]) f[t + `사람 날${d}`] = g(d, 0);
    let mx = -1, mxd = 0; for (let d = 1; d <= 400; d++) if (g(d, 0) > mx) { mx = g(d, 0); mxd = d; }
    f[t + '사람 최대'] = mx; f[t + '사람 최대 난 날'] = mxd;
    f[t + '밭 칸 날180'] = g(180, 12);
    let fl = null; for (let d = 61; d <= 400; d++) if (g(d, 1) < 1) { fl = d; break; }
    f[t + '곳간 1 밑 첫 날(날60 뒤)'] = fl; f[t + '그날 사람'] = fl == null ? null : g(fl, 0);
    let emp = 0; for (let d = 1; d <= 400; d++) if (g(d, 0) === 0) { emp = 1; break; } f[t + '빈 판(사람0 날 있음)'] = emp;
    let cnt = 0; for (let d = 100; d <= 170; d += 10) { const df = g(d + 10, 1) - g(d, 1), dp = g(d + 10, 0) - g(d, 0); if (df < 0 && dp > 0) cnt++; } f[t + '곳간↓·사람↑ 열흘 수(100→180 · 8칸)'] = cnt;
  }
  for (const vn of ['농촌2', '임업1']) { const k = c.names.indexOf(vn); const t = vn + ' '; f[t + 'lumberjack 날60'] = lj(row(60)[k][11]); f[t + 'lumberjack 날120'] = lj(row(120)[k][11]); f[t + '사람 날120'] = row(120)[k][0]; }
  return f;
}
const pairs = []; const skipped = [];
for (const s of SEEDS) for (const t of tags) {
  const o = load(`old-${s}-${t}`), n = load(`new-${s}-${t}`);
  if (!o || !n) { skipped.push(`${s}-${t}`); continue; }
  try { pairs.push({ seed: s, tag: t, o: feats(o), n: feats(n) }); } catch (e) { skipped.push(`${s}-${t}(${e.message})`); }
}
const keys = Object.keys(pairs[0].o);
const rows = [];
for (const k of keys) {
  const ov = [], nv = []; let gt = 0, lt = 0, eq = 0; const bs = {};
  for (const p of pairs) { const a = p.o[k], b = p.n[k]; if (a == null || b == null) continue; ov.push(a); nv.push(b); const bsk = bs[p.seed] || (bs[p.seed] = { gt: 0, lt: 0, eq: 0, n: 0 }); bsk.n++; if (b > a) { gt++; bsk.gt++; } else if (b < a) { lt++; bsk.lt++; } else { eq++; bsk.eq++; } }
  rows.push({ k, n: ov.length, oldMed: median(ov), newMed: median(nv), oldMean: ov.length ? mean(ov) : null, newMean: nv.length ? mean(nv) : null, gt, lt, eq, p: binom2(gt, gt + lt), seed: bs });
}
const corr = {};
for (const m of ['old', 'new']) {
  const src = pairs.map((p) => p[m === 'old' ? 'o' : 'n']); const c = {};
  c['농촌11 나무곳간61-180 ~ 사람150'] = spearman(src.map((f) => f['농촌11 나무 곳간 날61-180 평균']), src.map((f) => f['농촌11 사람 날150']));
  c.n = src.length;
  for (const vn of VN) {
    const key = vn + ' '; const fl = src.filter((f) => f[key + '곳간 1 밑 첫 날(날60 뒤)'] != null);
    const e = fl.filter((f) => f[key + '빈 판(사람0 날 있음)']).map((f) => f[key + '그날 사람']), ne = fl.filter((f) => !f[key + '빈 판(사람0 날 있음)']).map((f) => f[key + '그날 사람']);
    c[vn + ' 바닥 날 사람'] = { 빈판수: src.filter((f) => f[key + '빈 판(사람0 날 있음)']).length, 바닥있는판: fl.length, 빈판_가운데: median(e), 빈판_n: e.length, 안빈판_가운데: median(ne), 안빈판_n: ne.length };
    c[vn + ' 바닥날 사람 ~ 빈판 스피어만'] = spearman(fl.map((f) => f[key + '그날 사람']), fl.map((f) => f[key + '빈 판(사람0 날 있음)']));
  }
  corr[m] = c;
}
fs.mkdirSync(OUTD, { recursive: true });
fs.writeFileSync(path.join(OUTD, '요약-짝63.json'), JSON.stringify({ pairs: pairs.length, skipped, tags: tags.length, rows, corr }, null, 1));
const f2 = (x) => x == null ? '–' : (Math.round(x * 100) / 100).toString();
let md = `# T1574 짝 ${pairs.length} (시드 ${SEEDS.join('·')} × 꼬리표 ${tags.length}) — old ↔ new\n\n읽기만 · 제외한 판: ${skipped.length ? skipped.join(', ') : '없음'}\n\n- 곳간 Δ = 먹을 것(열 1) · 나무 = 열 2 · 직업 글자는 상위 여섯만 담기므로 lumberjack 이 안 보이면 0 으로 센다.\n- 부호 검정 = 같은 값 짝 뺀 양쪽 이항 1/2. 시드별 = 시드마다 new>old 짝/(같지 않은 짝 포함 전체 짝).\n\n| 수 | n | old 가운데 | new 가운데 | new>old | new<old | 같음 | p | 시드별 new>old(1020/7/42) |\n|---|---|---|---|---|---|---|---|---|\n`;
for (const r of rows) md += `| ${r.k} | ${r.n} | ${f2(r.oldMed)} | ${f2(r.newMed)} | ${r.gt} | ${r.lt} | ${r.eq} | ${r.p == null ? '–' : r.p < 0.001 ? r.p.toExponential(1) : f2(r.p)} | ${SEEDS.map((s) => r.seed[s] ? `${r.seed[s].gt}/${r.seed[s].n}` : '–').join(' · ')} |\n`;
md += `\n## 한 지도 안 상관 (판 ${pairs.length}개씩 · 같은 시드 흔들림 판끼리라 서로 독립이 아니다)\n\n\`\`\`json\n${JSON.stringify(corr, null, 1)}\n\`\`\`\n`;
fs.writeFileSync(path.join(OUTD, '표-짝63.md'), md);
console.log(pairs.length, skipped.length); for (const r of rows) console.log(r.k, '|', f2(r.oldMed), f2(r.newMed), `${r.gt}/${r.lt}/${r.eq}`, r.p && r.p.toPrecision(2), SEEDS.map((s) => r.seed[s] ? r.seed[s].gt : '-').join('/')); console.log(JSON.stringify(corr));
