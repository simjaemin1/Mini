// T2273 표 — Ⓐ(㉣ + T2259_SEED_ALL=1) ↔ Ⓑ(Ⓐ + T2273_SEED_FROM_STORE=1) · 같은 판틀(run73 · 1020 · 760날)
// node t273.js <Ⓐ obs> <Ⓑ obs> > 표.md
//   가 · 나 · 나-2 · 사람 = T2248 표 글(t248.js)을 두 판에 돌려 같은 줄 이름끼리 붙임(T2259 t259.js 꼴)
//   다 = 곳간 · 씨로 꺼낸 것(stock-hook) · 라 = 사실 표 ㉢(Ⓐ 둘째 봄 · 씨 없음 빈 칸에 드는 씨 kg ↔ 곳간의 그 달 후보 작물 kg)
//   마 = 덧(Ⓐ 날 600 ~ 699 · N > K 이고 묶는 K 가 kProd 인 마을-날 · kProd ↔ 실제 거둠 ↔ 곳간 날치)
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), C = require(path.join(ROOT, 'server', 'crops'));
const [dA, dB] = process.argv.slice(2);
for (const d of [dA, dB]) { const k = path.join(d, 'keep'); if (!fs.existsSync(k)) { fs.mkdirSync(k); fs.copyFileSync(path.join(d, 'yield-on-1020.json'), path.join(k, 'yield-on-1020.1.json')); } }
const T = path.join(__dirname, '../T2248_2026-12-14/t248.js');
const run = (d) => execFileSync(process.execPath, [T, d], { encoding: 'utf8', maxBuffer: 1 << 26 });
const sA = run(dA), sB = run(dB);
const fmt = (x, d = 0) => (x == null || !isFinite(x)) ? '-' : (+x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const med = (a) => { a = a.filter((x) => isFinite(x)).sort((x, y) => x - y); return a.length ? a[Math.floor((a.length - 1) / 2)] : NaN; };
const rowsOf = (s) => { const m = new Map(); let sec = ''; for (const l of s.split('\n')) { if (l.startsWith('#')) sec = l.replace(/^#+\s*/, '').slice(0, 12); if (!l.startsWith('| ') || l.startsWith('| 줄') || l.startsWith('| 시간')) continue; const c = l.split('|').slice(1, -1).map((x) => x.trim()); m.set(sec + '|' + c[0], c.slice(1)); } return m; };
const lineOf = (s, re) => (s.split('\n').find((l) => re.test(l)) || '-');
const RA = rowsOf(sA), RB = rowsOf(sB);
const P = (s) => process.stdout.write(s + '\n');
P('# T2273 표 — Ⓐ ㉣ + `T2259_SEED_ALL=1` ↔ Ⓑ Ⓐ + `T2273_SEED_FROM_STORE=1` · 판틀 `계측/T2273_2026-12-18/run73.sh`(1020 · 몸 무제한 · 가상 시계 · 100날 마디 · 760날)');
P('\n## 가. 둘째 해(날 366 ~ 730) · 첫 해는 괄호');
P('| 줄 | Ⓐ | Ⓑ |'); P('|---|---|---|');
for (const [k, v] of RA) { if (!k.startsWith('가. 첫 해 ↔ 둘')) continue; const w = RB.get(k) || []; P(`| ${k.split('|')[1]} | ${v[1]}(${v[0]}) | ${w[1] || '-'}(${w[0] || '-'}) |`); }
P(`\n- Ⓐ ${lineOf(sA, /^- 사람:/).slice(2)}`); P(`- Ⓑ ${lineOf(sB, /^- 사람:/).slice(2)}`);
P(`- Ⓐ ${lineOf(sA, /^- 판 끝/).slice(2)}`); P(`- Ⓑ ${lineOf(sB, /^- 판 끝/).slice(2)}`);
P('\n## 나. 둘째 해 심는 철(밭 4 ~ 7월) — 빈 칸-날 까닭(Ⓑ 의 "씨 없음" = 씨 장부도 없고 곳간에서도 못 꺼냄)');
P('| 줄 | Ⓐ | Ⓑ |'); P('|---|---|---|');
for (const [k, v] of RA) { if (!k.startsWith('나. 둘째 해 심')) continue; const w = RB.get(k) || []; P(`| ${k.split('|')[1]} | ${v[1]} | ${w[1] || '-'} |`); }
P('\n## 나-2. 심는 철 농부 몸 하루(h · 온 세계 둘째 해)');
P('| 줄 | Ⓐ | Ⓑ |'); P('|---|---|---|');
for (const [k, v] of RA) { if (!k.startsWith('나-2. 심는 철')) continue; const w = RB.get(k) || []; P(`| ${k.split('|')[1]} | ${v[1]} | ${w[1] || '-'} |`); }

// ── stock-hook 읽기
function stock(d) { const D = {}; for (const f of fs.readdirSync(d).filter((f) => /^stock\.\d+\.json$/.test(f)).sort((x, y) => fs.statSync(path.join(d, x)).mtimeMs - fs.statSync(path.join(d, y)).mtimeMs)) {   /* 늦게 쓴 판(이어 돈 판)이 같은 날을 덮음 */ const j = JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')); for (const k in j.days) if (k !== '_err') D[k] = j.days[k]; } return D; }
const SA = stock(dA), SB = stock(dB);
const daysOf = (S) => Object.keys(S).map(Number).sort((a, b) => a - b);
function granary(S, lo, hi) {   // 곳간 사람당 날치(먹을 것 합 ÷ 사람 ÷ 하루 먹는 양) 가운데(마을-날) · 마을마다 그 철 가장 낮은 값
  const all = [], low = {}; for (const d of daysOf(S)) { if (d < lo || d > hi) continue; for (const [nm, r] of Object.entries(S[d])) { if (!(r[0] > 0)) continue; const x = r[1] / r[0] / (r[7] || 1); all.push(x); if (low[nm] == null || x < low[nm][0]) low[nm] = [x, d]; } }
  return { med: med(all), low: Object.entries(low).sort((a, b) => a[1][0] - b[1][0]).slice(0, 5) };
}
function drawn(S, lo, hi) { const ds = daysOf(S).filter((d) => d >= lo && d <= hi); if (!ds.length) return { kg: 0, vd: 0, vil: 0 };
  let kg = 0, vd = 0; const vs = new Set(); const prev = {};
  for (const d of daysOf(S)) { for (const [nm, r] of Object.entries(S[d])) { const c = r[5] || 0, p = prev[nm]; const dlt = (p == null) ? c : (c >= p ? c - p : c); prev[nm] = c; if (d >= lo && d <= hi && dlt > 1e-9) { kg += dlt; vd++; vs.add(nm); } } }
  return { kg, vd, vil: vs.size }; }
P('\n## 다. 곳간 · 씨로 꺼낸 것');
P('| 줄 | Ⓐ | Ⓑ |'); P('|---|---|---|');
for (const [lab, lo, hi] of [['첫 해(1 ~ 365)', 1, 365], ['둘째 해(366 ~ 730)', 366, 730], ['둘째 봄 심는 철(396 ~ 517)', 396, 517]]) {
  const a = granary(SA, lo, hi), b = granary(SB, lo, hi); P(`| 곳간 사람당 날치 가운데 — ${lab} | ${fmt(a.med)} | ${fmt(b.med)} |`);
  const xa = drawn(SA, lo, hi), xb = drawn(SB, lo, hi); P(`| 씨로 꺼낸 kg · 마을-날 · 마을 수 — ${lab} | ${fmt(xa.kg, 1)} · ${fmt(xa.vd)} · ${fmt(xa.vil)} | ${fmt(xb.kg, 1)} · ${fmt(xb.vd)} · ${fmt(xb.vil)} |`); }

function under5(S, lo, hi) { let n = 0, all = 0; for (const d of daysOf(S)) { if (d < lo || d > hi) continue; for (const r of Object.values(S[d])) { if (!(r[0] > 0)) continue; all++; if (r[1] / r[0] / (r[7] || 1) < 5) n++; } } return [n, all]; }
for (const [lab, lo, hi] of [['둘째 해(366 ~ 730)', 366, 730], ['둘째 봄 심는 철(396 ~ 517)', 396, 517]]) { const a = under5(SA, lo, hi), b = under5(SB, lo, hi); P(`| 곳간 5날치 밑 마을-날 — ${lab} | ${fmt(a[0])} / ${fmt(a[1])}(${fmt(a[0] / Math.max(1, a[1]) * 100, 1)} %) | ${fmt(b[0])} / ${fmt(b[1])}(${fmt(b[0] / Math.max(1, b[1]) * 100, 1)} %) |`); }
{ const a = granary(SA, 366, 730), b = granary(SB, 366, 730); P(`\n- 둘째 해 곳간 날치 가장 낮은 다섯 마을(그 해 최저 · 날) — Ⓐ ${a.low.map(([n, [x, d]]) => `${n} ${fmt(x, 1)}(날 ${d})`).join(' · ')}`); P(`- Ⓑ ${b.low.map(([n, [x, d]]) => `${n} ${fmt(x, 1)}(날 ${d})`).join(' · ')}`); }
{ // Ⓑ 마을별 씨로 꺼낸 kg(판 전체) 가장 큰 다섯 · 그 마을 곳간 날치(첫 꺼낸 날 앞날 ↔ 마지막 꺼낸 날 다음날) · 같은 날 Ⓐ 곳간 날치
  const ds = daysOf(SB), first = {}, lastD = {}, tot = {}, prev = {}, big = {};
  for (const d of ds) for (const [nm, r] of Object.entries(SB[d])) { const c = r[5] || 0, p = prev[nm]; const dlt = (p == null) ? c : (c >= p ? c - p : c); if (dlt > 1e-9) { if (first[nm] == null) first[nm] = d; lastD[nm] = d; if (!big[nm] || dlt > big[nm][1]) big[nm] = [d, dlt]; } tot[nm] = (tot[nm] || 0) + dlt; prev[nm] = c; }   /* 누계는 존(마디)마다 0 에서 → 날 차로 더함 */
  const gd = (S, d, nm) => { for (let e = d; e >= d - 3; e--) { const r = S[e] && S[e][nm]; if (r && r[0] > 0) return r[1] / r[0] / (r[7] || 1); } return NaN; };
  const top = Object.entries(tot).filter(([, k]) => k > 0).sort((a, b) => b[1] - a[1]).slice(0, 5);
  P('\n- Ⓑ 씨로 꺼낸 kg 가장 큰 다섯 마을(판 전체 · 첫 날 ~ 끝 날) · 곳간 사람당 날치 첫 꺼낸 날 앞날 → 끝 꺼낸 날 다음날(괄호 = 같은 날 Ⓐ)');
  for (const [nm, k] of top) P(`  - ${nm} ${fmt(k, 2)} kg(날 ${first[nm]} ~ ${lastD[nm]}) · 날치 ${fmt(gd(SB, first[nm] - 1, nm), 1)}(${fmt(gd(SA, first[nm] - 1, nm), 1)}) → ${fmt(gd(SB, lastD[nm] + 1, nm), 1)}(${fmt(gd(SA, lastD[nm] + 1, nm), 1)}) · 하루 가장 큰 꺼냄 날 ${big[nm][0]} ${fmt(big[nm][1], 2)} kg · 날치 ${fmt(gd(SB, big[nm][0] - 1, nm), 1)} → ${fmt(gd(SB, big[nm][0] + 1, nm), 1)}(Ⓐ ${fmt(gd(SA, big[nm][0] - 1, nm), 1)} → ${fmt(gd(SA, big[nm][0] + 1, nm), 1)})`);
  P(`- Ⓑ 판 전체 씨로 꺼낸 kg ${fmt(Object.values(tot).reduce((a, b) => a + b, 0), 1)} · 꺼낸 마을 ${top.length ? Object.values(tot).filter((k) => k > 0).length : 0} / 51`);
}

// ── 라. 사실 표 ㉢ — Ⓐ 둘째 봄
const ln = (p) => fs.existsSync(p) ? fs.readFileSync(p, 'utf8').trim().split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean) : [];
const name = {}; try { const y = JSON.parse(fs.readFileSync(path.join(dA, 'yield-on-1020.json'), 'utf8')); for (const k in y.vil) name[k] = y.vil[k].name; } catch (e) {}
function fact(dir, S, lo, hi) {
  const T90 = new Map(); for (const l of ln(path.join(dir, 't1690-on-1020.days.jsonl'))) T90.set(l.day, l.vil || []);
  const per = {}; let vd = 0, short = 0; const ratio = [];
  for (const d of [...T90.keys()].sort((a, b) => a - b)) { if (d < lo || d > hi || !S[d]) continue;
    for (const r of T90.get(d)) { const nm = name[r[0]]; const st = S[d][nm]; if (!st || !r[1]) continue; const noSeed = r[1][2] || 0; if (!(noSeed > 0)) continue;
      const fd = r[12] != null ? r[12] : d, mo = C.monthOf(fd); const cand = new Set([...C.sowableMonth('밭', mo), ...C.sowableMonth('논', mo)].filter((id) => C.T1201_BRONZE_SET.has(id)));
      let kg = 0; for (const [id, u] of Object.entries(st[2] || {})) if (cand.has(id)) kg += u * C.kgOf(id);
      const need = noSeed * C.SEED_KG; vd++; ratio.push(kg / need); const o = per[nm] || (per[nm] = { n: 0, sh: 0 }); o.n++; if (kg < need) { short++; o.sh++; } } }
  const vils = Object.keys(per), shortV = vils.filter((v) => per[v].sh > per[v].n / 2);
  return { vd, short, ratio: med(ratio), vils: vils.length, shortV };
}
const F = fact(dA, SA, 396, 517);
P('\n## 라. 사실 표 ㉢ — Ⓐ 둘째 봄(날 396 ~ 517) · 씨 없음 빈 칸에 드는 씨 kg(빈 칸 × `SEED_KG` 0.02) ↔ 그날 곳간의 그 달 후보 작물 kg');
P(`- 씨 없음 빈 칸이 있던 마을-날 ${fmt(F.vd)} · 곳간이 못 미친 마을-날 ${fmt(F.short)} · 곳간 kg ÷ 드는 씨 kg 가운데 ${fmt(F.ratio, 0)} 배`);
P(`- 그 철 마을-날의 절반 넘게 못 미친 마을 ${F.shortV.length} / 51${F.shortV.length ? ' — ' + F.shortV.join(' · ') : ''}`);

// ── 마. 덧 — Ⓐ 날 600 ~ 699
function addOn(dir, S) {
  let VH = null; for (const f of fs.readdirSync(dir).filter((f) => /^vil\.\d+\.json$/.test(f))) { const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); const ds = Object.keys(j.days).map(Number); if (ds.includes(650)) VH = j; }
  if (!VH) return null; const ci = (c) => VH.cols.indexOf(c);
  const D = new Map(); for (const l of ln(path.join(dir, 't1655-on-1020.days.jsonl'))) D.set(l.day, new Map(l.rows.map((r) => [r[0], r])));
  const p0 = D.get(599) || D.get(598), p1 = D.get(699) || D.get(698); const drop = [];
  for (const [v, r] of p1 || []) { const a = p0 && p0.get(v); if (a) drop.push([name[v], a[1] - r[1]]); } drop.sort((a, b) => b[1] - a[1]);
  const out = [];
  const s0 = S[600] || S[601], s1 = S[699] || S[698];
  for (const [nm, dN] of drop.slice(0, 5)) { let n = 0, kp = 0, kpN = 0, K = 0, N = 0;
    for (let d = 600; d <= 699; d++) { const c = VH.days[d] && VH.days[d][nm]; if (!c) continue; const Kv = c[ci('K')], Nv = c[ci('N')]; if (Kv == null || !(Nv > Kv)) continue; const ks = ['kSlot', 'kProd', 'kFuel'].map((k) => [k, c[ci(k)]]).filter((x) => x[1] != null).sort((x, y) => x[1] - y[1]); if (!ks.length || ks[0][0] !== 'kProd') continue; n++; kp += c[ci('kProd')]; K += Kv; N += Nv; }
    // 거둔 식량 누계 _t368FoodTot 는 존(마디)마다 0 에서 다시 센다 → 날 차로 더함. 거둠은 한 해 몇 달에 몰리니 100날 창과 한 해 창(날 335 ~ 699) 둘 다.
    const hv = (lo, hi) => { let prev = null, t = 0; for (const d of daysOf(S)) { if (d > hi) break; const r = S[d][nm]; if (!r) continue; const c = r[4] || 0; const dl = prev == null ? 0 : (c >= prev ? c - prev : c); prev = c; if (d >= lo) t += dl; } return t; };
    const flow100 = hv(600, 699) / 100, flowPpl = hv(335, 699) / 365;   // 하루 거둔 fe ÷ 하루 먹는 양(1) = 실제 거둠이 먹이는 사람
    const g = s1 && s1[nm] ? s1[nm][1] / Math.max(1, s1[nm][0]) : NaN;
    out.push({ nm, dN, n, kp: n ? kp / n : NaN, N: n ? N / n : NaN, flow100, flowPpl, g }); }
  return out;
}
const AO = addOn(dA, SA);
P('\n## 마. 덧 — Ⓐ 날 600 ~ 699 · 가장 많이 준 다섯 마을 · N > K 이고 묶는 K 가 kProd 인 날의 평균');
P('- 이 판틀은 `T1276_FARM_K` 끔(env 에 없음) — kProd 는 밭 흐름(`t1276FieldFlow`)을 안 읽는다. 하루 먹는 양 = 1 fe/사람.');
P('| 마을 | 599 → 699 준 사람 | 그 날 수 | 사람 N | 식의 kProd(사람) | 실제 거둠 ÷ 하루 먹는 양(사람) — 날 600 ~ 699 평균 · 한 해(335 ~ 699) 평균 | kProd ÷ 한 해 실제 거둠 | 날 699 곳간 사람당 날치 |'); P('|---|---|---|---|---|---|---|---|');
if (AO) for (const o of AO) P(`| ${o.nm} | ${fmt(o.dN)} | ${o.n} | ${fmt(o.N)} | ${fmt(o.kp)} | ${fmt(o.flow100)} · ${fmt(o.flowPpl)} | ${fmt(o.kp / o.flowPpl, 2)} | ${fmt(o.g)} |`);
P('\n---\n\n# Ⓑ 판 표 전문(t248.js)\n'); P(sB);
