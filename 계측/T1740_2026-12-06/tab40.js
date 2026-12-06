// T1740 표 — 새 판 0 · 제품 코드 0 · T1697 490날 원자료(끔 판)만. node tab40.js <T1697 r490> <decay.json> > tab40.md
// 마을 품목 곳간: 관찰기 곳간 장부(rec.led · 마을 · 30날 창 · 품목마다 늘어난/줄어든 fe)를 쌓아 되짓고, 부팅 몫은 품목마다 "쌓은 합의 가장 낮은 값"을 메운다(꼴 A).
//   꼴 B = 그 마을이 그날까지 몸으로 거둔 품목 몫(ev). 두 꼴로 기본 율만의 썩음을 셈해 견준다(끊는 규칙: 차가 절반 넘으면 세계 합만).
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const dir = process.argv[2], DEC = JSON.parse(fs.readFileSync(process.argv[3]));
const gz = (f) => zlib.gunzipSync(fs.readFileSync(path.join(dir, f + '.gz')));
const lines = (f) => gz(f).toString('utf8').trim().split('\n').map(JSON.parse);
const R = JSON.parse(gz('t1655-h-1020.json')), DL = lines('t1655-h-1020.days.jsonl'), D79 = lines('t1655-h-1020.days79.jsonl'), T90 = lines('t1690-h-1020.days.jsonl');
const fmt = (x, d = 0) => (x == null || !isFinite(x)) ? '-' : (+x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const med = (a) => { a = a.filter((x) => x != null && isFinite(x)).sort((x, y) => x - y); return a.length ? a[Math.floor((a.length - 1) / 2)] : NaN; };
const P = (s) => console.log(s);
const dl = new Map(); for (const l of DL) { const m = new Map(); for (const r of l.rows) m.set(r[0], r); dl.set(l.day, m); }
const row = (d, v) => { const m = dl.get(d); return m ? m.get(v) : null; };
const LAST = DL[DL.length - 1].day, V = [...dl.get(1).keys()].sort((a, b) => a - b);
const d79 = new Map(); for (const d of D79) d79.set(d.day, d.f || {});
const fl = (d, v, tag) => { const F = (d79.get(d) || {})[v] || {}; let i = 0, o = 0; for (const k in F) if (k.split(':')[0] === tag) { i += F[k][0]; o += F[k][1]; } return [i, o]; };
const st = (v, a, b) => (row(b, v) ? row(b, v)[5] : 0) - (row(a - 1, v) ? row(a - 1, v)[5] : 0);
const STV = V.filter((v) => st(v, 361, 450) > 0), OKV = V.filter((v) => !STV.includes(v));
const NEW6 = ['barnyard_millet', 'adlay', 'foxtail_millet', 'azuki', 'perilla', 'gourd'];
const base = (k, add6) => { const r = DEC[k]; if (r && r[0] != null) return r[0]; if (add6 && NEW6.includes(k)) return 0.001; return 0; };
// ── 꼴 A: 마을 · 창 끝 품목 곳간 ─────
const NW = 17, winEnd = (w) => Math.min(LAST, (w + 1) * 30);
const compA = new Map();   // vid -> [w] -> {item: fe}
const checkA = [];
for (const v of V) { const W = R.led[String(v)] || {}; const cum = {}, mins = {}; const ends = [];
  for (let w = 0; w < NW; w++) { const x = W[w] || {}; for (const k in x) { if (!k.startsWith('S|')) continue; const it = k.slice(k.lastIndexOf('|') + 1); cum[it] = (cum[it] || 0) + x[k][0] - x[k][1]; } const snap = { ...cum }; ends.push(snap); for (const it in snap) mins[it] = Math.min(mins[it] ?? 0, snap[it]); }
  const S = ends.map((e) => { const o = {}; for (const it in e) o[it] = Math.max(0, e[it] - (mins[it] || 0)); return o; });
  compA.set(v, S);
  for (let w = 5; w < 12; w++) { const r = row(winEnd(w), v); if (!r) continue; const s = Object.values(S[w]).reduce((a, b) => a + b, 0); if (r[3] > 50) checkA.push(s / r[3]); } }
// 날 d 의 품목 몫(꼴 A) — 창 끝 둘 사이 곧은 섞음
function shareA(v, d) { const S = compA.get(v), w1 = Math.min(NW - 1, Math.floor((d - 1) / 30)), w0 = w1 - 1, t = ((d - 1) % 30 + 1) / 30;
  const a = w0 >= 0 ? S[w0] : {}, b = S[w1]; const o = {}; let tot = 0; for (const it of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = (1 - t) * (a[it] || 0) + t * (b[it] || 0); if (x > 0) { o[it] = x; tot += x; } }
  for (const it in o) o[it] /= tot || 1; return o; }
// 꼴 B: 그날까지 몸으로 거둔 품목 몫(fe = 낱 × 계수)
const harvCum = new Map(); { const evs = (R.ev || []).slice().sort((a, b) => a[4] - b[4]); for (const v of V) harvCum.set(v, []); for (const e of evs) { const f = R.keyF[e[3]] || 0; harvCum.get(e[1]).push([e[4], e[3], (+e[6] || 0) * f]); } }
function shareB(v, d) { const o = {}; let tot = 0; for (const [dd, c, fe] of harvCum.get(v)) { if (dd > d) break; o[c] = (o[c] || 0) + fe; tot += fe; } for (const it in o) o[it] /= tot || 1; return o; }
// 기본 율만의 썩음(마을-날 · fe) = 곳간 × Σ 몫 × 기본 율(옹기 몫 1 — 위 끝)
const memo = new Map();
function baseRot(v, d, form, add6) { const r = row(d - 1, v); if (!r || !(r[3] > 0)) return 0; const sh = form === 'A' ? shareA(v, d) : shareB(v, d); let x = 0; for (const it in sh) x += sh[it] * base(it, add6); return r[3] * x; }
// ── 정적 셈 ─────
function cf(v, form, add6) {   // 반환: 날마다 아낀 누계 · 꼭대기 등
  let saved = 0; const out = { s: {}, peak0: -1, peak1: -1 };
  for (let d = 181; d <= 450; d++) { const r = row(d, v); if (!r) continue; const act = fl(d, v, 'spoil')[1], b = baseRot(v, d, form, add6); saved += act - b; out.s[d] = saved;
    if (d <= 360 && r[1] > 0) { out.peak0 = Math.max(out.peak0, r[3] / r[1]); out.peak1 = Math.max(out.peak1, (r[3] + saved) / r[1]); } }
  // 곳간 하루치 밑 첫 날(실제 ↔ 정적): 실제가 밑으로 간 뒤에는 아낀 몫이 모자란 만큼(사람 × 1 − 실제 먹음)씩 줄어든다
  let t0 = null; for (let d = 181; d <= 450; d++) { const r = row(d, v); if (r && r[1] > 0 && r[3] / r[1] < 1) { t0 = d; break; } }
  out.t0 = t0; out.t1 = t0;
  if (t0) { let res = out.s[t0] || 0, d = t0; while (d <= 450 && res > 0) { const r = row(d, v); const eat = fl(d, v, 'eat')[1]; res -= Math.max(0, (r ? r[1] : 0) - eat); if (res > 0) d++; } out.t1 = d; }
  out.delay = t0 ? out.t1 - t0 : 0; return out; }
function sdays(v, delay) { let n = 0, n1 = 0; for (let d = 361; d <= 450; d++) { const a = row(d, v), b = row(d - 1, v); if (a && b && a[5] > b[5]) { n++; if (d + delay <= 450) n1++; } } return [n, n1]; }
P('# T1740 표 — 썩음 가속을 걷은 정적 셈 · 원자료 T1697 r490(끔 판 · 팔 h) · 새 판 0');
P(`\n마을 품목 곳간 되짓기(꼴 A) 확인: 날 180 ~ 360 창 끝 품목 합 ÷ 날 줄 곳간 fe 가운데 ${med(checkA).toFixed(3)}(마을-창 ${checkA.length}) — 1 에 가까우면 되짓기가 선다.`);
P('옹기 몫(진흙 충족)은 원자료에 없어 1 로 셈(기본 율만의 썩음을 크게 잡는 쪽 — 보리 · 밀 · 쌀 · 물고기 · 고기는 0.7 까지 작을 수 있다).');
P('정적 셈: 아낀 썩음을 그 마을 곳간에 그대로 더한다 — 뒤따르는 출생 · 교역 · 일 고름은 안 바뀐다고 친다. 곳간이 하루치 밑으로 간 날부터 아낀 몫은 "사람 × 1 − 실제 먹음"만큼 줄어 굶기 시작을 늦춘다.');
for (const form of ['A', 'B']) for (const add6 of [false, true]) {
  P(`\n## 꼴 ${form}${add6 ? ' + 새 작물 여섯 기본 율 0.001' : ''}`);
  P('| 무리 | 가을 꼭대기 날치 가운데 실제 → 정적 | 날 300 | 날 330 | 날 360 곳간 날치(합 ÷ 사람) 실제 → 정적 | 하루치 밑 첫 날 가운데 실제 → 정적(늦춰짐 가운데) | 굶어 죽은 마을-날 361 ~ 450 실제 → 정적 | 아낀 썩음 181 ~ 450 fe |'); P('|---|---|---|---|---|---|---|---:|');
  for (const [nm, vs] of [['굶은 20', STV], ['안 굶은 31', OKV]]) { const C = vs.map((v) => [v, cf(v, form, add6)]);
    const at = (d) => { let a = 0, b = 0, p = 0; for (const [v, c] of C) { const r = row(d, v); if (!r) continue; a += r[3]; b += r[3] + (c.s[d] || 0); p += r[1]; } return `${(a / p).toFixed(1)} → ${(b / p).toFixed(1)}`; };
    let n0 = 0, n1 = 0, sv = 0; for (const [v, c] of C) { const [a, b] = sdays(v, c.delay); n0 += a; n1 += b; sv += c.s[450] || 0; }
    const t0 = C.filter(([, c]) => c.t0).map(([, c]) => c.t0), t1 = C.filter(([, c]) => c.t0).map(([, c]) => c.t1), dly = C.filter(([, c]) => c.t0).map(([, c]) => c.delay);
    P(`| ${nm} | ${med(C.map(([, c]) => c.peak0)).toFixed(1)} → ${med(C.map(([, c]) => c.peak1)).toFixed(1)} | ${at(300)} | ${at(330)} | ${at(360)} | ${med(t0)} → ${med(t1)} (${med(dly)}날 · 마을 ${t0.length}) | ${n0} → ${n1} | ${fmt(sv)} |`); }
}
// 세계 품목: 판 전체 썩음 ÷ 거둠 — 실제 ↔ 기본 율만(꼴 A · B)
P('\n## 품목마다 판 전체(날 1 ~ 489) 썩음 ÷ 몸 거둠 — 실제 ↔ 기본 율만');
const it = R.t79.items, sumBase = { A: {}, B: {} };
for (const form of ['A', 'B']) for (const v of V) for (let d = 2; d <= LAST; d++) { const r = row(d - 1, v); if (!r || !(r[3] > 0)) continue; const sh = form === 'A' ? shareA(v, d) : shareB(v, d); for (const k in sh) { const b = base(k, true); if (b > 0) sumBase[form][k] = (sumBase[form][k] || 0) + r[3] * sh[k] * b; } }
P('| 품목 | 몸 거둠 fe | 실제 썩음 ÷ 거둠 | 기본 율만 꼴 A | 꼴 B |'); P('|---|---:|---:|---:|---:|');
const crops = Object.keys(it).filter((k) => k.startsWith('harvB|')).map((k) => k.slice(6)).sort((a, b) => it['harvB|' + b][0] - it['harvB|' + a][0]);
for (const c of crops) { const h = it['harvB|' + c][0], s = (it['spoil|' + c] || [0, 0])[1]; P(`| ${c}${NEW6.includes(c) ? ' (새 · 0.001 로 줌)' : ''} | ${fmt(h)} | ${(100 * s / h).toFixed(1)} % | ${(100 * (sumBase.A[c] || 0) / h).toFixed(1)} % | ${(100 * (sumBase.B[c] || 0) / h).toFixed(1)} % |`); }
// ── 3. 콩 43 % ─────
P('\n## 3. 콩 43 % 의 까닭 — 굶은 ↔ 안 굶은 마을');
const HJ = JSON.parse(gz('h.d/h.json')), fertOf = new Map((HJ.diag365 || []).map((q, i) => [i + 1, q.fert]));
let Crops = null; try { Crops = require(path.join(__dirname, '..', '..', 'server', 'crops')); } catch (e) {}
const grp = (v) => STV.includes(v) ? 'g' : 'n';
for (const [nm, a, b] of [['첫 봄', 30, 120], ['여름 · 가을', 121, 300], ['둘째 봄', 361, 450]]) { const o = { g: {}, n: {} }, nC = { g: 0, n: 0 };
  for (const key in R.cells) { const v = +key.split(':')[0], g = grp(v); for (const q of R.cells[key].seq || []) { if (q[3] !== 's' || q[0] < a || q[0] > b) continue; o[g][q[1]] = (o[g][q[1]] || 0) + 1; nC[g]++; } }
  for (const g of ['g', 'n']) P(`- ${nm} 심은 칸(${g === 'g' ? '굶은 20' : '안 굶은 31'}): ${fmt(nC[g])} · ${Object.entries(o[g]).sort((x, y) => y[1] - x[1]).slice(0, 7).map(([c, n]) => `${c} ${(100 * n / nC[g]).toFixed(0)} %`).join(' · ')}`); }
// 고르는 차례(_t1243Memo · villages.js — 칸당 kg × 물 × kcal 내림차순 · 값 안 읽음) — 마을 비옥(판 요약 diag365.fert) · 5월 밭
if (Crops) { const top = { g: {}, n: {} }; for (const v of V) { const f = fertOf.get(v); if (f == null) continue; const L = Crops.sowableMonth('밭', 5).filter((id) => Crops.T1201_BRONZE_SET.has(id)).map((id) => [id, Crops.cellKgAt(id, f) * Crops.waterMult(id, 1) * ((Crops.get(id) || {}).kcal || 0)]).sort((x, y) => y[1] - x[1]); const t = L.slice(0, 2).map((x) => x[0]).join('>'); top[grp(v)][t] = (top[grp(v)][t] || 0) + 1; }
  for (const g of ['g', 'n']) P(`- 5월 밭 고르는 차례 첫 둘(마을 수 · ${g === 'g' ? '굶은' : '안 굶은'}): ${Object.entries(top[g]).sort((x, y) => y[1] - x[1]).map(([t, n]) => `${t} ${n}`).join(' · ')} · 비옥 가운데 ${med(V.filter((v) => grp(v) === g).map((v) => fertOf.get(v))).toFixed(2)}`); }
// 씨(T1690 씨 장부 · 날 30 · 213 · 395) · 땅(밭 칸 몫 = ev 마른 밭 표지)
for (const sd of [30, 213, 395]) { const l = T90.find((x) => x.day === sd); if (!l) continue; const o = { g: {}, n: {} };
  for (const r of l.vil) { const s = r[14]; if (!s) continue; const g = grp(r[0]); for (const c in s) o[g][c] = (o[g][c] || 0) + s[c][0]; }
  for (const g of ['g', 'n']) { const t = Object.values(o[g]).reduce((x, y) => x + y, 0); P(`- 날 ${sd} 씨 곳간(${g === 'g' ? '굶은' : '안 굶은'}): ${Object.entries(o[g]).sort((x, y) => y[1] - x[1]).slice(0, 6).map(([c, n]) => `${c} ${(100 * n / t).toFixed(0)} %`).join(' · ')}`); } }
{ const o = { g: [0, 0], n: [0, 0] }; for (const e of R.ev) { const g = grp(e[1]); o[g][0]++; if (e[14]) o[g][1]++; } P(`- 땅: 몸 거둠 칸 중 밭(물 안 댐) 몫 굶은 ${(100 * o.g[1] / o.g[0]).toFixed(0)} % ↔ 안 굶은 ${(100 * o.n[1] / o.n[0]).toFixed(0)} %`); }
console.log('');
// 날 181 ~ 360 몸 거둠: 품목마다 거둔 칸 · kg · 칸당 kg (ev)
{ const o = { g: {}, n: {} }; for (const e of R.ev) { if (e[4] < 181 || e[4] > 360) continue; const g = grp(e[1]), q = o[g][e[3]] || (o[g][e[3]] = [0, 0]); q[0]++; q[1] += +e[7] || 0; }
  for (const g of ['g', 'n']) { const tk = Object.values(o[g]).reduce((x, y) => x + y[1], 0), tc = Object.values(o[g]).reduce((x, y) => x + y[0], 0);
    P(`- 날 181 ~ 360 몸 거둠(${g === 'g' ? '굶은' : '안 굶은'}) 칸 ${fmt(tc)} · kg ${fmt(tk)}: ${Object.entries(o[g]).sort((x, y) => y[1][1] - x[1][1]).slice(0, 7).map(([c, q]) => `${c} 칸 ${(100 * q[0] / tc).toFixed(0)} % · kg ${(100 * q[1] / tk).toFixed(0)} % · 칸당 ${(q[1] / q[0]).toFixed(1)} kg`).join(' / ')}`); } }
