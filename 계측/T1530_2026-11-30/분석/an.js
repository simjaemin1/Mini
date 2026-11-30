// T1530 진단 표 — 판 JSON(.t1530.json · .t1422.json · .t1408.json · .json) 에서 표 셋을 낸다
// 쓰는 법: node an.js <판 디렉터리…>   (예: /tmp/t1530/srv/OFF-1020 …)
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const rd = (d, tag) => { const f = path.join(d, tag + '.t1530.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : JSON.parse(zlib.gunzipSync(fs.readFileSync(f + '.gz'))); };
const dirs = process.argv.slice(2);
const SS = ['봄', '여름', '가을', '겨울'];
const JOBS = ['farmer', 'fisher', 'hunter', 'forager', 'lumberjack', 'miner', 'mason', 'smith', 'tailor', 'armorsmith', 'warrior', 'cook'];
const med = (h, n) => { let c = 0; for (let i = 0; i < h.length; i++) { c += h[i]; if (c * 2 >= n) return i / (h.length - 1); } return 1; };
const q = (a, p) => { if (!a.length) return NaN; const b = [...a].sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(p * (b.length - 1) + 0.5))]; };
const f2 = (x, d = 1) => Number.isFinite(x) ? x.toFixed(d) : '—';
// 합친 H(시드 합)
const H = {}, V = {}; let K = null, NB = 0; const per = [];
for (const d of dirs) {
  const tag = path.basename(d); const r = rd(d, tag);
  K = r.K; NB = r.NB; per.push({ tag, r });
  for (const S in r.H) for (const j in r.H[S]) {
    const x = r.H[S][j], a = ((H[S] || (H[S] = {}))[j]) || (H[S][j] = { n: 0, s: K.map(() => 0), h: K.map(() => new Array(NB + 1).fill(0)), a: 0, ha: new Array(NB + 1).fill(0), hw: new Array(NB + 1).fill(0) });
    a.n += x.n; a.a += x.a; for (let i = 0; i < K.length; i++) { a.s[i] += x.s[i]; for (let b = 0; b <= NB; b++) a.h[i][b] += x.h[i][b]; } for (let b = 0; b <= NB; b++) { a.ha[b] += x.ha[b]; a.hw[b] += x.hw[b]; }
  }
  for (const vn in r.V) (V[tag + ':' + vn] = r.V[vn]);
}
const out = [];
const P = (s) => out.push(s);
// 표 A — 몸-날 가운데(시간 = 몫 × 24) · 직업 × 철
const show = ['일', '걸음', '불려감', '순찰', '쉼', '귀가동', '귀가섬', '요양', '밖', '잠', '잠길', '곁일'];
P('## 표 A — 몸-날 가운데 시간(몫 × 24 · 괄호 = 평균) · 직업 × 철 · 시드 합');
P('| 철 | 직업 | 몸-날 | ' + show.join(' | ') + ' | 깬 창 안 쉼 몫 가운데 | 깬 창 안 일+걸음 몫 가운데 |');
P('|' + '---|'.repeat(show.length + 5));
const all = {};
for (const S of SS) { if (!H[S]) continue; const js = Object.keys(H[S]).sort((a, b) => H[S][b].n - H[S][a].n);
  for (const j of js) { const x = H[S][j]; if (x.n < 50) continue;
    P(`| ${S} | ${j} | ${x.n} | ` + show.map((k) => { const i = K.indexOf(k); return `${f2(med(x.h[i], x.n) * 24)} (${f2(x.s[i] / x.n * 24)})`; }).join(' | ') + ` | ${f2(med(x.ha, x.n), 3)} | ${f2(med(x.hw, x.n), 3)} |`); } }
// 모든 직업 철마다(평균만 — 가운데는 합친 칸)
P('\n## 표 A′ — 철마다 모든 직업(가운데 · 평균)');
P('| 철 | 몸-날 | ' + show.join(' | ') + ' | 깬 창 안 쉼 몫 |');
P('|' + '---|'.repeat(show.length + 3));
const ALL = { n: 0, h: K.map(() => new Array(NB + 1).fill(0)), s: K.map(() => 0), ha: new Array(NB + 1).fill(0) };
for (const S of SS) { if (!H[S]) continue; const z = { n: 0, h: K.map(() => new Array(NB + 1).fill(0)), s: K.map(() => 0), ha: new Array(NB + 1).fill(0) };
  for (const j in H[S]) { const x = H[S][j]; for (const T of [z, ALL]) { T.n += x.n; for (let i = 0; i < K.length; i++) { T.s[i] += x.s[i]; for (let b = 0; b <= NB; b++) T.h[i][b] += x.h[i][b]; } for (let b = 0; b <= NB; b++) T.ha[b] += x.ha[b]; } }
  P(`| ${S} | ${z.n} | ` + show.map((k) => { const i = K.indexOf(k); return `${f2(med(z.h[i], z.n) * 24)} (${f2(z.s[i] / z.n * 24)})`; }).join(' | ') + ` | ${f2(med(z.ha, z.n), 3)} |`); }
P(`| 한 해 | ${ALL.n} | ` + show.map((k) => { const i = K.indexOf(k); return `${f2(med(ALL.h[i], ALL.n) * 24)} (${f2(ALL.s[i] / ALL.n * 24)})`; }).join(' | ') + ` | ${f2(med(ALL.ha, ALL.n), 3)} |`);
// 표 B — 장부 여가 ↔ 몸 쉼(마을 평균 · 깬 창 안 몫)
P('\n## 표 B — 마을마다(판 전체 평균) 장부 여가 ↔ 몸 쉼 몫(깬 창 안) · 시드마다');
P('| 판 | 마을 | 장부 여가 가운데 | idleFrac 가운데 | 몸 쉼 가운데 | 몸 쉼(쥔 깸 안) 가운데 | 몸 쉼+순찰 가운데 | 몸 쉼+순찰+귀가 섬 가운데 | 밖 몫 가운데 | 상관(장부 ↔ 몸 쉼) | 장부 여가 0 인 마을-날 몫 | 몸 쉼 0 인 마을-날 몫 |');
P('|---|---|---|---|---|---|---|---|---|---|---|---|');
const corr = (a, b) => { const n = a.length; if (n < 3) return NaN; const ma = a.reduce((x, y) => x + y, 0) / n, mb = b.reduce((x, y) => x + y, 0) / n; let s = 0, sa = 0, sb = 0; for (let i = 0; i < n; i++) { s += (a[i] - ma) * (b[i] - mb); sa += (a[i] - ma) ** 2; sb += (b[i] - mb) ** 2; } return s / Math.sqrt(sa * sb); };
const byTag = {};
for (const k in V) { const [tag] = k.split(':'); (byTag[tag] || (byTag[tag] = [])).push(V[k]); }
const allL = [], allR = [];
for (const tag in byTag) { const L = [], I = [], R = [], RO = [], RP = [], RPH = [], OUTF = []; let z0 = 0, zr = 0, nn = 0;
  for (const rows of byTag[tag]) { let l = 0, i2 = 0, aw = 0, re = 0, pa = 0, hs = 0, ou = 0, c = 0;
    for (const x of rows) { if (!(x[5] > 0)) continue; c++; l += x[3]; i2 += x[4]; aw += x[5]; re += x[6]; pa += x[7]; hs += x[8]; ou += x[10]; nn++; if (x[3] === 0) z0++; if (x[6] === 0) zr++; }
    if (!c) continue; L.push(l / c); I.push(i2 / c); R.push(re / aw); RO.push(aw - ou > 0 ? re / (aw - ou) : 0); OUTF.push(ou / aw); RP.push((re + pa) / aw); RPH.push((re + pa + hs) / aw); }
  allL.push(...L); allR.push(...R);
  P(`| ${tag} | ${L.length} | ${f2(q(L, .5), 3)} | ${f2(q(I, .5), 3)} | ${f2(q(R, .5), 3)} | ${f2(q(RO, .5), 3)} | ${f2(q(RP, .5), 3)} | ${f2(q(RPH, .5), 3)} | ${f2(q(OUTF, .5), 3)} | ${f2(corr(L, R), 2)} | ${f2(z0 / nn, 2)} | ${f2(zr / nn, 2)} |`); }
// 표 C 자료 — 행복 구간 몫 · 사람 수
P('\n## 표 C 자료 — 마을-날 행복 구간(산 마을) · 사람 가운데');
P('| 판 | 마을-날 | h < 0.25 | 0.25 ~ 0.75 | h > 0.75 | h 가운데 | 사람 가운데 | 장부 여가 > 0 몫 |');
P('|---|---|---|---|---|---|---|---|');
for (const tag in byTag) { let n = 0, lo = 0, mid = 0, hi = 0, lp = 0; const hs = [], ns = [];
  for (const rows of byTag[tag]) for (const x of rows) { n++; const h = x[2]; if (h < 0.25) lo++; else if (h > 0.75) hi++; else mid++; hs.push(h); ns.push(x[1]); if (x[3] > 0) lp++; }
  P(`| ${tag} | ${n} | ${f2(lo / n, 3)} | ${f2(mid / n, 3)} | ${f2(hi / n, 3)} | ${f2(q(hs, .5), 3)} | ${q(ns, .5)} | ${f2(lp / n, 3)} |`); }
// 라벨 표(깬 창 · 시드 합 · 상위)
const LAB = {}; let LT = 0; for (const { r } of per) for (const k in r.lab) { LAB[k] = (LAB[k] || 0) + r.lab[k]; LT += r.lab[k]; }
P('\n## 라벨 × 깸/잠 × 움직임(몸-ms 몫 % · 시드 합 · 상위 30)');
P(Object.entries(LAB).sort((a, b) => b[1] - a[1]).slice(0, 30).map(([k, v]) => `${k} ${(v / LT * 100).toFixed(2)}`).join(' · '));
P('\n표본 덮음(몸-날 반 이상 표본) ' + per.map(({ tag, r }) => `${tag} ${r.cov[1]}/${r.cov[0]}`).join(' · ') + ' · 훅 ' + per.map(({ r }) => r.hooks.join('')).join(' ') + ' · 오류 ' + per.map(({ r }) => r.err ? '有' : '0').join(' '));
fs.writeFileSync(process.env.OUT || '/tmp/t1530/an/diag.md', out.join('\n') + '\n');
console.log('ok', out.length);
// 표 D — 어림: 여가 밑변을 몸 쉼으로 바꾸면 행복 몫(LEISURE_HAPPY_W 0.25 × 몫 · 마을 평균의 가운데) · 남는 시간 일(곁일)이 깬 창에서 먹은 몫
{ const o = []; o.push('\n## 표 D — 어림: 여가 항 0.25 × 몫(마을 판 평균의 가운데 · 1/4 · 3/4)');
  o.push('| 판 | 장부 여가 | 몸 쉼 | 몸 쉼 + 순찰 | 남는 시간 일(깬 창 몫) | 요양(깬 창 몫) |'); o.push('|---|---|---|---|---|---|');
  for (const tag in byTag) { const A = [[], [], [], []];
    for (const rows of byTag[tag]) { let l = 0, aw = 0, re = 0, pa = 0, sd = 0, c = 0; for (const x of rows) { if (!(x[5] > 0)) continue; c++; l += x[3]; aw += x[5]; re += x[6]; pa += x[7]; sd += x[9]; } if (!c) continue; A[0].push(0.25 * l / c); A[1].push(0.25 * re / aw); A[2].push(0.25 * (re + pa) / aw); A[3].push(sd / aw); }
    const g = (a) => `${f2(q(a, .5), 3)} (${f2(q(a, .25), 3)} ~ ${f2(q(a, .75), 3)})`;
    const yo = (() => { const r = per.find((p) => p.tag === tag).r; let y = 0, t = 0; for (const S in r.H) for (const j in r.H[S]) { const x = r.H[S][j]; y += x.s[K.indexOf('요양')]; t += x.a; } return t ? y / t : NaN; })();
    o.push(`| ${tag} | ${g(A[0])} | ${g(A[1])} | ${g(A[2])} | ${g(A[3])} | ${f2(yo, 4)} |`); }
  fs.appendFileSync(process.env.OUT || '/tmp/t1530/an/diag.md', o.join('\n') + '\n'); }
