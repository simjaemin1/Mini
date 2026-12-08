// T1729 ①② — 끔(T1697 r490 팔 h) ↔ T1374 켬(r460 팔 k). node tab29.js <h 폴더> <k 폴더> [끝날=460] > tab29.md
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const [HD, KD] = [process.argv[2], process.argv[3]], END = +(process.argv[4] || 460);
const fmt = (x, d = 0) => (x == null || !isFinite(x)) ? '-' : (+x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const med = (a) => { a = a.filter((x) => x != null && isFinite(x)).sort((x, y) => x - y); return a.length ? a[Math.floor((a.length - 1) / 2)] : NaN; };
const q25 = (a) => { a = a.filter((x) => x != null && isFinite(x)).sort((x, y) => x - y); return a.length ? a[Math.floor((a.length - 1) / 4)] : NaN; };
function load(dir, A) {
  const rd = (f) => { const p = path.join(dir, f); return fs.existsSync(p) ? fs.readFileSync(p) : zlib.gunzipSync(fs.readFileSync(p + '.gz')); };
  const ln = (f) => rd(f).toString('utf8').trim().split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean);
  const DL = ln(`t1655-${A}-1020.days.jsonl`), D79 = ln(`t1655-${A}-1020.days79.jsonl`), T90 = ln(`t1690-${A}-1020.days.jsonl`);
  let R = null; try { R = JSON.parse(rd(`t1655-${A}-1020.json`)); } catch (e) {}
  let HJ = null; try { HJ = JSON.parse(rd(`${A}.d/${A}.json`)); } catch (e) {}
  const dl = new Map(); for (const l of DL) { const m = new Map(); for (const r of l.rows) m.set(r[0], r); dl.set(l.day, m); }
  const d79 = new Map(); for (const d of D79) { const m = new Map(); for (const r of d.v) m.set(r[0], r); d79.set(d.day, { m, f: d.f || {} }); }
  const harvDays = new Map(); if (R) for (const e of R.ev || []) { const a = harvDays.get(e[1]) || harvDays.set(e[1], []).get(e[1]); a.push(e[4]); }
  // ev 가 없으면(판이 끝나기 전 · 관찰기 JSON 은 100날마다) days79 의 harvB 들어옴으로 거둠 날을 잡는다
  const hd2 = new Map(); for (const [d, x] of d79) for (const v in x.f) { const F = x.f[v]; let h = 0; for (const k in F) if (k.startsWith('harvB:')) h += F[k][0]; if (h > 0) { const a = hd2.get(+v) || hd2.set(+v, []).get(+v); a.push(d); } }
  return { DL, dl, d79, T90, R, HJ, last: DL[DL.length - 1].day, harvDays: hd2 };
}
const H = load(HD, "h"), K = load(KD, "k"), last = Math.min(END, K.last, H.last);
const clamp = (d) => Math.min(d, last);
const row = (X, d, v) => { const m = X.dl.get(d); return m ? m.get(v) : null; };
const tot = (m, i) => { let s = 0; for (const r of m.values()) s += r[i]; return s; };
const V = [...H.dl.get(1).keys()];
function flow(X, d, v) { const o = { harv: 0, eat: 0, tin: 0, tout: 0, spoil: 0, oth: 0 }; const x = X.d79.get(d); if (!x) return o; const F = x.f[v] || {};
  for (const k in F) { const t = k.split(':')[0], [i, u] = F[k]; if (t === 'harvB') o.harv += i; else if (t === 'eat') o.eat += u; else if (t === 'trade') { o.tin += i; o.tout += u; } else if (t === 'spoil') o.spoil += u; else o.oth += i - u; } return o; }
const sownIn = (X, a, b) => X.T90.filter((l) => l.day >= a && l.day <= b).reduce((s, l) => s + (l.sown || []).length, 0);
const popAt = (X, d) => { const m = X.dl.get(d); return m ? tot(m, 1) : NaN; };
const stS = (X, a, b) => tot(X.dl.get(b), 5) - (a > 1 ? tot(X.dl.get(a - 1), 5) : 0);
const bornS = (X, a, b) => tot(X.dl.get(b), 8) - (a > 1 ? tot(X.dl.get(a - 1), 8) : 0);
const nextH = (X, v, d) => { const a = (X.harvDays.get(v) || []).filter((x) => x > Math.max(d, 360)).sort((x, y) => x - y); return a.length ? a[0] : null; };
const out = []; const P = (s) => out.push(s);
P(`# T1729 표 — 끔(T1697 · 팔 h) ↔ T1374 켬(+ T1408 날 축 · 팔 k) · 날 1 ~ ${last} · 시드 1020`);
// 판 머리
{ let kn = null; try { kn = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(KD, 't1682-k-1020.knobs.json.gz')))); } catch (e) {}
  const g = K.d79.get(5); const s = g ? [...g.m.values()].slice(0, 3).map((r) => JSON.stringify(r[16])).join(' ') : '-';
  P(`- 판 머리(k): knobs econ ${kn ? JSON.stringify(kn.econ) : '-'} · 날 5 문 줄(마을 셋) ${s}`); }
// 30날 줄
P('\n## 1. 30날 줄 (끔 ↔ 켬)');
P('| 날 | 사람 끔 · 켬 | 출생 끔 · 켬 | 굶어 죽음 끔 · 켬 | 곳간 세계 · 아래 사분위 끔 | 켬 | 1인 하루 들어옴 끔 · 켬 | 밭 칸 끔 · 켬 | 심긴 칸 끔 · 켬 |'); P('|---|---|---|---|---|---|---|---|---|');
function inflowPer(X, a, b) { let n = 0, i = 0; for (let d = a; d <= b; d++) { const x = X.d79.get(d); if (!x) continue; for (const r of x.m.values()) n += r[11]; for (const v in x.f) for (const k in x.f[v]) { const t = k.split(':')[0]; if (['harvB', 'prod', 'forage', 'hunt', 'trade'].includes(t)) i += x.f[v][k][0]; } } return i / n; }
const gr = (X, d) => { const m = X.dl.get(d); const g = [...m.values()].filter((r) => r[1] > 0).map((r) => r[3] / r[1]); return `${(tot(m, 3) / tot(m, 1)).toFixed(1)} · ${q25(g).toFixed(1)}`; };
for (let a = 1; a <= last; a += 30) { const b = Math.min(a + 29, last);
  P(`| ${a} ~ ${b} | ${fmt(popAt(H, b))} · ${fmt(popAt(K, b))} | ${fmt(bornS(H, a, b))} · ${fmt(bornS(K, a, b))} | ${stS(H, a, b)} · ${stS(K, a, b)} | ${gr(H, b)} | ${gr(K, b)} | ${inflowPer(H, a, b).toFixed(2)} · ${inflowPer(K, a, b).toFixed(2)} | ${fmt(tot(H.dl.get(b), 9))} · ${fmt(tot(K.dl.get(b), 9))} | ${fmt(sownIn(H, a, b))} · ${fmt(sownIn(K, a, b))} |`); }
// 요약
const emptyAt = (X, d) => [...X.dl.get(d).values()].filter((r) => r[1] === 0).length;
P(`\n- 날 ${last} 사람 ${fmt(popAt(H, last))} ↔ ${fmt(popAt(K, last))} · 빈 마을(날 ${last}) ${emptyAt(H, last)} ↔ ${emptyAt(K, last)}`);
P(`- 날 1 ~ 96 출생 ${fmt(bornS(H, 1, clamp(96)))} ↔ ${fmt(bornS(K, 1, clamp(96)))} · 날 1 ~ 30 ${fmt(bornS(H, 1, clamp(30)))} ↔ ${fmt(bornS(K, 1, clamp(30)))}`);
P(`- 해 1(날 1 ~ 364) 굶어 죽음 ${stS(H, 1, clamp(364))} ↔ ${stS(K, 1, clamp(364))} · 날 361 ~ ${Math.min(450, last)} 굶어 죽음 ${last > 361 ? stS(H, 361, Math.min(450, last)) : "-"} ↔ ${last > 361 ? stS(K, 361, Math.min(450, last)) : "-"}`);
for (const [nm, a, b] of [['첫 봄', 30, clamp(120)], ['둘째 봄', 395, Math.min(485, last)]]) if (b > a) P(`- ${nm}(날 ${a} ~ ${b}) 사람당 심은 칸: ${(sownIn(H, a, b) / popAt(H, b)).toFixed(1)}(심은 ${fmt(sownIn(H, a, b))} · 사람 ${fmt(popAt(H, b))}) ↔ ${(sownIn(K, a, b) / popAt(K, b)).toFixed(1)}(심은 ${fmt(sownIn(K, a, b))} · 사람 ${fmt(popAt(K, b))})`);
// 가을 꼭대기
for (const [nm, X] of [['끔', H], ['켬', K]]) { const pv = [], gp = [];
  for (const v of V) { let m = -1, pk = 0; for (let d = 181; d <= 360; d++) { const r = row(X, d, v); if (r && r[1] > 0 && r[3] / r[1] > m) { m = r[3] / r[1]; pk = d; } } if (m < 0) continue; pv.push(m); const nh = nextH(X, v, pk); gp.push((nh || 455) - pk); }
  P(`- 가을 곳간 꼭대기(날 181 ~ 360 · 마을마다) ${nm}: 가운데 ${med(pv).toFixed(1)} · 아래 사분위 ${q25(pv).toFixed(1)}날치 ↔ 다음 거둠까지 가운데 ${med(gp)}날(날 360 뒤 첫 몸 거둠 · 없으면 455)`); }
// ② 이 문이 막은 것
P('\n## 2. T1374 문이 선 마을-날 (켬 판 · 문 줄 `_t1374Gate`)');
P('| 철(날) | 마을-날 | 문 닫힘 | 그 가운데 그 밖 들어옴(물고기 · 사냥 · 채집 · prod) ≥ 0.8/사람 | 문턱 날 수 가운데 | T1297 단계 몫 < 1 이던 날(같은 날) |'); P('|---|---:|---:|---:|---:|---:|');
const SEAS = [['봄 1 ~ 92', 1, 92], ['여름 93 ~ 183', 93, 183], ['가을 184 ~ 274', 184, 274], ['겨울 275 ~ 365', 275, 365], ['봄 366 ~ ' + last, 366, last]];
let allN = 0, allG = 0, allO = 0;
for (const [nm, a, b] of SEAS) { let n = 0, g = 0, o = 0, p97 = 0; const nd = [];
  for (let d = a; d <= Math.min(b, last); d++) { const x = K.d79.get(d); if (!x) continue; for (const [v, r] of x.m) { if (!(r[11] > 0)) continue; const q = (r[16] || []).find((z) => z[0] === '1374'); if (!q) continue; n++; nd.push(q[1]); if (!q[2]) continue; g++;
    const f = flow(K, d, v); if (f.oth / r[11] >= 0.8) o++; const q97 = (r[16] || []).find((z) => z[0] === '1297'); if (q97 && q97[2]) p97++; } }
  allN += n; allG += g; allO += o;
  P(`| ${nm} | ${fmt(n)} | ${(100 * g / n).toFixed(1)} % | ${g ? (100 * o / g).toFixed(1) : '-'} % | ${med(nd)} | ${g ? (100 * p97 / g).toFixed(1) : '-'} % |`); }
P(`- 전체: 문 닫힘 ${(100 * allG / allN).toFixed(1)} % · 그 가운데 그 밖 들어옴 ≥ 0.8/사람 ${(100 * allO / allG).toFixed(1)} %`);
P('- 문 닫힘 = 그날 늘림이 있었는데(dP > 0) 곳간 < (사람 + 1) × 1.0 × 다음 거둠까지 날 · dP ≤ 0 인 날은 0 으로 적힌다(economy-sim.js:7105).');
console.log(out.join('\n'));
