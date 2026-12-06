// (@regress 없음 — 표 스크립트 · 제품 무접촉 · T1694 할 일 1 · 2) T1674 가 판 원자료(probe · leave74) 위에서 떠남 식의 P(오늘 거둠)를 다른 흐름으로 바꿔 q* 를 다시 센다(정적 — 세계는 그대로)
// 쓰는 법: node scripts/t1694-recount.js <판 폴더(probe · leave74)> <내보낼 JSON> <제품 나무(economy-sim 을 읽을 곳)>
//   팔 셋: ⓞ 원식(P = 오늘 거둠 · 다시 짠 셈이 탐침 q 와 같은지 잰다) · Ⓛ 장부(하루 흐름 = 장부 H 날 들어올 것 ÷ H · 들여옴 몫은 그 안에서 뺌 — n = N 에서 흐름 = inH/H)
//            · Ⓔ EMA(P = 그날 거둠의 EMA · α = `_importEMA` 의 0.01)
//            · Ⓐ 일꾼 한 사람 EMA(PM 답 12-07 · a = (그날 거둠 ÷ 그날 식량 일꾼 cntF)의 EMA · α 0.01 · 마을 첫날 값에서 · W 는 그날 것 그대로 → P 자리 = a_EMA × 그날 cntF)
//   ★[T1750] 팔 둘 더: Ⓑ a 의 EMA 를 그날 α = 1 ÷ H(H = 그 마을 그날 줄의 H = t1297NeedDays) 로 · Ⓒ a = 지난해 그날 ~ 그날 + H 의 한 사람 거둠 평균(그 창이 원자료 앞이면 Ⓐ)
//     env WINTER=1 이면 겨울 칸: 곳간 식량 등가 < 1 이고 그날 거둠 + 들여옴 < 사람인 마을-날(T1694 Ⓐ 판 271) 가운데 팔의 흐름 + 들여옴 ≥ 사람인 날 · 그 날 출생 몫(dP) 합 · 팔 P ÷ 그날 거둠 가운데 값(철 넷)
//   ★[T1750 덧붙임] 팔 Ⓓ: 남을 때 한 사람 몫 = min(Ⓐ 가 본 몫, 오늘 실제 몫) · 오늘 실제 몫 = (곳간 식량 등가(짐을 낸 뒤) + 그날 거둠(n 명 일 배정) + 그날 들여옴) ÷ n 을 1 에서 자름
//     → 모형 Rf_D(n, dF) = min(Rf_Ⓐ(n, dF), F − dF + Pn_오늘(n)) · cF = min(1, Rf_D ÷ n) · c = min(cF, cB) · 출생(Rf(N + 1))도 같은 줄 · 받는 곳도 같은 팔
//   집 · 받는 곳 둘 다 같은 팔로(받는 곳 = 들은 날 줄 · 그 마을 그날 장부 흐름 inH/H — 받는 곳의 H 는 그 마을 그날 H).
//   빚: 탐침 줄은 빚 수(nd) · 평균(md)만 적었다 → nd 명이 md·N/nd 빚 · 나머지 0(어림 — ⓞ 이 탐침 q 와 맞는지로 잰다).
//   그날 걷는 사람 = floor(q* + 1e-9)(T1652 가) — 뒤따르는 날은 안 바뀐 셈(정적).
//   장부 ÷ 실제: 실제 H 날 듦 = Σ_{d..d+H−1}(곳간 차 + 먹은 것 + 썩은 것)(장부가 "든 것"으로 적는 그 셈 · 탐침 lead 의 S0 · eat · rot) — 창이 원자료 안에 드는 날만.
'use strict';
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const [DIR, OUTF, TREE] = process.argv.slice(2);
const E = require(path.join(TREE, 'sim', 'economy-sim.js'));
const U = E.DAILY_FOOD_CONSUMPTION || 1, D = E.t1197DieDays(), ALPHA = 0.01;
const gz = (f) => JSON.parse(zlib.gunzipSync(fs.readFileSync(f)));
const P = gz(path.join(DIR, 'probe.json.gz')), ci = Object.fromEntries(P.cols.map((c, i) => [c, i]));
const L = gz(path.join(DIR, 'leave74.json.gz'));
const R3 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 1000) / 1000;
const pr = new Map(); for (const r of P.rows) { const o = {}; for (const c of P.cols) o[c] = r[ci[c]]; o.name = P.names[o.v]; pr.set(o.name + '|' + o.d, o); }
const lv = new Map(); for (const r of L.rows) lv.set(r.v + '|' + r.d, r);
// EMA(그날 거둠) — 마을마다 첫날 값에서
const ema = new Map(); { const byV = {}; for (const o of pr.values()) (byV[o.name] || (byV[o.name] = [])).push(o); for (const [v, a] of Object.entries(byV)) { a.sort((x, y) => x.d - y.d); let e = null; for (const o of a) { const p = Math.max(0, o.prod || 0); e = e == null ? p : (1 - ALPHA) * e + ALPHA * p; ema.set(v + '|' + o.d, e); } } }
// Ⓐ — a = 그날 거둠 ÷ 그날 식량 일꾼의 EMA(마을마다 첫날 값에서 · 일꾼 0 인 날은 안 고침)
const emaA = new Map(); { const byV = {}; for (const o of pr.values()) (byV[o.name] || (byV[o.name] = [])).push(o); for (const [v, a] of Object.entries(byV)) { a.sort((x, y) => x.d - y.d); let e = null; for (const o of a) { if (o.cntF > 0) { const x = Math.max(0, o.prod || 0) / o.cntF; e = e == null ? x : (1 - ALPHA) * e + ALPHA * x; } emaA.set(v + '|' + o.d, e); } } }
// ★[T1750] Ⓑ · Ⓒ — 마을마다 a(그날 거둠 ÷ 그날 일꾼 · 일꾼 0 인 날은 a 없음)
const aDay = new Map(), emaB = new Map(), aC = new Map();
{ const byV = {}; for (const o of pr.values()) (byV[o.name] || (byV[o.name] = [])).push(o);
  for (const [v, a] of Object.entries(byV)) { a.sort((x, y) => x.d - y.d);
    for (const o of a) if (o.cntF > 0) aDay.set(v + '|' + o.d, Math.max(0, o.prod || 0) / o.cntF);
    let e = null; for (const o of a) { const x = aDay.get(v + '|' + o.d), r = lv.get(v + '|' + o.d), H = r && r.H > 0 ? r.H : 30; if (x != null) { const al = Math.min(1, 1 / H); e = e == null ? x : (1 - al) * e + al * x; } emaB.set(v + '|' + o.d, e); }
    for (const o of a) { const r = lv.get(v + '|' + o.d), H = Math.max(1, Math.round(r && r.H > 0 ? r.H : 30)), d0 = o.d - 365; if (d0 < 1) continue; let s = 0, n = 0; for (let x = d0; x < d0 + H; x++) { const y = aDay.get(v + '|' + x); if (y != null) { s += y; n++; } } if (n > 0) aC.set(v + '|' + o.d, s / n); } } }
// 팔마다 하루 흐름(들여옴 뺀 P 자리) — 집 줄 x(F · P · Imp · H · lead)
function flowP(arm, name, d, P0, Imp, H, inH) {
  if (arm === 'P') return P0;
  if (arm === 'E') { const e = ema.get(name + '|' + d); return e == null ? P0 : e; }
  if (arm === 'A') { const e = emaA.get(name + '|' + d), o = pr.get(name + '|' + d); return (e == null || !o) ? P0 : e * Math.max(0, o.cntF || 0); }
  if (arm === 'B') { const e = emaB.get(name + '|' + d), o = pr.get(name + '|' + d); return (e == null || !o) ? P0 : e * Math.max(0, o.cntF || 0); }
  if (arm === 'C') { const e = aC.get(name + '|' + d), o = pr.get(name + '|' + d); if (e == null || !o) return flowP('A', name, d, P0, Imp, H, inH); return e * Math.max(0, o.cntF || 0); }
  if (arm === 'L') { if (inH == null || !(H > 0)) return P0; return Math.max(0, inH / H - Imp); }
}
const mk = (o) => E.t1652Model(o, U);
// ★[T1750 Ⓓ] Ⓐ 모형과 오늘 모형을 받아 Ⓓ 모형을 낸다
function mkD(oA, oT) { const A = mk(oA), T = mk(oT); const Rf = (n, dF) => Math.min(A.Rf(n, dF), Math.max(0, A.F - (dF || 0)) + T.Pn(n)); const cF = (n, dF) => n <= 0 ? 1 : Math.min(1, Rf(n, dF) / n);
  return Object.assign({}, A, { Rf, cF, c: (n, dF) => n <= 0 ? 1 : Math.min(cF(n, dF), A.cB(n)) }); }
function destModel(arm, name, hd, H) {   // 들은 줄(probe = t1641Day 의 그 칸) + 팔
  const o = pr.get(name + '|' + hd); if (!o) return null;
  const r = lv.get(name + '|' + hd), inH = r && r.lead ? r.lead.inH : null, Hd = r ? r.H : null;
  if (arm === 'D') { const base = { H, N: o.homeN, F: o.fe, Imp: Math.max(0, o.imp || 0), cntF: o.cntF, capF: o.capF, beds: o.mapBeds == null ? undefined : o.mapBeds };
    return mkD(Object.assign({ P: flowP('A', name, hd, Math.max(0, o.prod || 0), Math.max(0, o.imp || 0), Hd, inH) }, base), Object.assign({ P: Math.max(0, o.prod || 0) }, base)); }
  const Pf = flowP(arm, name, hd, Math.max(0, o.prod || 0), Math.max(0, o.imp || 0), Hd, inH);
  return mk({ H, N: o.homeN, F: o.fe, P: Pf, Imp: Math.max(0, o.imp || 0), cntF: o.cntF, capF: o.capF, beds: o.mapBeds == null ? undefined : o.mapBeds });
}
function qOf(arm, b) {
  const inH = b.lead ? b.lead.inH : null;
  const Pf = flowP(arm === 'D' ? 'A' : arm, b.v, b.d, b.P, b.Imp, b.H, inH);
  const oP = pr.get(b.v + '|' + b.d), Ptoday = oP ? Math.max(0, oP.prod || 0) : b.P;
  const M = arm === 'D' ? mkD({ N: b.N, H: b.H, F: b.F * U, P: Pf * U, Imp: b.Imp * U, cntF: b.cntF, capF: b.capF, beds: b.beds == null ? undefined : b.beds }, { N: b.N, H: b.H, F: b.F * U, P: Ptoday * U, Imp: b.Imp * U, cntF: b.cntF, capF: b.capF, beds: b.beds == null ? undefined : b.beds }) : mk({ N: b.N, H: b.H, F: b.F * U, P: Pf * U, Imp: b.Imp * U, cntF: b.cntF, capF: b.capF, beds: b.beds == null ? undefined : b.beds });
  const cands = [];
  for (const c of b.cs || []) { const Mu = destModel(arm, c[0], c[2], b.H); if (Mu) cands.push({ key: c[0], t: c[1], add: c[4] || 0, M: Mu }); }
  const ds = []; const nd = b.nd || 0, dd = nd > 0 ? (b.md || 0) * b.N / nd : 0; for (let i = 0; i < b.N; i++) ds.push(i < nd ? dd : 0);
  const Q = E.t1652Q(M, cands, ds, { D, pack: b.pack });
  return { q: Q.q, g0: Q.g0, cN: M.c(M.N, 0), flow: Pf + b.Imp };
}
// 실제 H 날 듦(장부의 "든 것" 셈)
function actualIn(name, d, H) {
  const h = Math.round(H); let s = 0;
  for (let x = d; x < d + h; x++) { const a = lv.get(name + '|' + x), b = lv.get(name + '|' + (x + 1)); if (!a || !b || !a.lead || !b.lead || a.lead.err || b.lead.err) return null; s += (b.lead.S0 - a.lead.S0) + a.lead.eat + a.lead.rot; }
  return s;
}
const ARMS = ['P', 'L', 'E', 'A', 'B', 'C', 'D'];
const Z = () => Object.fromEntries(ARMS.map((a) => [a, 0])), tot = Z(), bigN = Z(), bigOut = Z(), maxDay = Z(), split = { '1-100': Z(), '101-400': Z() };
const qD = new Map(), cND = new Map(); let recOut = 0, repro = { n: 0, same: 0, maxErr: 0 };
const big = [], brk = {};
for (const b of L.rows) {
  if (!b.cs || !b.cs.length) continue;
  const o = pr.get(b.v + '|' + b.d), out = o ? (o.out || 0) : 0; recOut += out;
  const r = {}; for (const a of ARMS) r[a] = qOf(a, b); qD.set(b.v + '|' + b.d, Math.floor(r.D.q + 1e-9)); cND.set(b.v + '|' + b.d, r.D.cN);
  repro.n++; const e = Math.abs(r.P.q - b.q); if (e < 0.05) repro.same++; if (e > repro.maxErr) repro.maxErr = e;
  for (const a of ARMS) { const g = Math.floor(r[a].q + 1e-9); tot[a] += g; split[b.d <= 100 ? '1-100' : '101-400'][a] += g; { const k = a + '|' + Math.floor((b.d - 1) / 100) + '|' + b.v.replace(/[0-9]+$/, ''); const t = brk[k] || (brk[k] = [0, 0, 0]); t[0] += g; if (b.N > 1 && g > b.N / 10) { t[1]++; t[2] += g; } } if (b.N > 1 && g > b.N / 10) { bigN[a]++; bigOut[a] += g; } if (g > maxDay[a]) maxDay[a] = g; }
  if (b.N > 1 && out > b.N / 10) {
    const act = actualIn(b.v, b.d, b.H), inH = b.lead ? b.lead.inH : null;
    big.push({ v: b.v, d: b.d, N: b.N, out, qRec: b.q, H: b.H, P: b.P, Imp: b.Imp, inHperH: inH != null ? R3(inH / b.H) : null, ema: R3(ema.get(b.v + '|' + b.d)), emaA: R3((emaA.get(b.v + '|' + b.d) || 0) * b.cntF), aDay: R3(b.cntF > 0 ? b.P / b.cntF : null), aEma: R3(emaA.get(b.v + '|' + b.d)), cntF: b.cntF,
      q: Object.fromEntries(ARMS.map((a) => [a, R3(r[a].q)])), g0: Object.fromEntries(ARMS.map((a) => [a, R3(r[a].g0)])), cN: Object.fromEntries(ARMS.map((a) => [a, R3(r[a].cN)])),
      ratio: act != null && act > 0 && inH != null ? R3(inH / act) : null, act: R3(act), inH: R3(inH) });
  }
}
big.sort((x, y) => x.d - y.d || x.v.localeCompare(y.v));
// ★[T1750] 겨울 칸
let winter = null;
if (process.env.WINTER === '1') {
  winter = { n: 0, flowGE: Z(), birthShare: Z(), born: 0 };
  for (const o of pr.values()) { if (!(o.fe < 1 && (o.prod || 0) + (o.imp || 0) < o.N)) continue; const b = lv.get(o.name + '|' + o.d); if (!b) continue; winter.n++;
    for (const a of ARMS) { const f = flowP(a, o.name, o.d, Math.max(0, o.prod || 0), Math.max(0, o.imp || 0), b.H, b.lead ? b.lead.inH : null); if (f + Math.max(0, o.imp || 0) >= o.N) { winter.flowGE[a]++; winter.birthShare[a] += Math.max(0, o.dP || 0); } } }
  // Ⓓ 는 흐름이 아니라 몫 c(N) ≥ 1 로 센다(곳간 + 오늘 거둠 + 들여옴 을 같이 본다)
  winter.flowGE.D = 0; winter.birthShare.D = 0;
  for (const o of pr.values()) { if (!(o.fe < 1 && (o.prod || 0) + (o.imp || 0) < o.N)) continue; const c = cND.get(o.name + '|' + o.d); if (c != null && c >= 1 - 1e-9) { winter.flowGE.D++; winter.birthShare.D += Math.max(0, o.dP || 0); } }
  for (const a of ARMS) winter.birthShare[a] = R3(winter.birthShare[a]);
  // Ⓓ 겨울 떠남이 곳간 0 첫날에 몰리나 — 마을마다 겨울 칸 첫날 · 그날 Ⓓ 떠남 ÷ 그 마을 겨울 칸 Ⓓ 떠남
  const fv = {}; for (const o of [...pr.values()].sort((x, y) => x.d - y.d)) { if (!(o.fe < 1 && (o.prod || 0) + (o.imp || 0) < o.N)) continue; const g = qD.get(o.name + '|' + o.d) || 0; const t = fv[o.name] || (fv[o.name] = { first: o.d, firstOut: 0, all: 0, days: 0, maxDay: 0 }); t.days++; t.all += g; if (o.d === t.first) t.firstOut = g; if (g > t.maxDay) t.maxDay = g; }
  winter.dFirst = fv; let fo = 0, fa = 0; for (const t of Object.values(fv)) { fo += t.firstOut; fa += t.all; } winter.dFirstShare = fa > 0 ? R3(fo / fa) : null; winter.dWinterOut = fa;
}
// ★[T1750] 팔 P ÷ 그날 거둠 가운데 값 — 철 넷(해의 날 1 ~ 91 · 92 ~ 182 · 183 ~ 273 · 274 ~ 365) · 그날 거둠 > 0 인 마을-날
const ratio = {}; { const acc = {}; for (const o of pr.values()) { const p = Math.max(0, o.prod || 0); if (!(p > 0)) continue; const b = lv.get(o.name + '|' + o.d); if (!b) continue; const q = Math.min(3, Math.floor(((o.d - 1) % 365) / 91.25)); for (const a of ARMS) { const f = flowP(a, o.name, o.d, p, Math.max(0, o.imp || 0), b.H, b.lead ? b.lead.inH : null); (acc[a + q] || (acc[a + q] = [])).push(f / p); } }
  for (const a of ARMS) ratio[a] = [0, 1, 2, 3].map((q) => { const x = (acc[a + q] || []).sort((u, v) => u - v); return x.length ? R3(x[Math.floor(x.length / 2)]) : null; }); }
const res = { recOut, repro, tot, split, bigN, bigOut, maxDay, winter, ratio, big, brk };
fs.writeFileSync(OUTF, JSON.stringify(res, null, 1));
console.log(JSON.stringify({ recOut, repro, tot, split, bigN, bigOut, maxDay, winter, ratio, big23: big.length }));
{
  const f = (x) => x == null ? '—' : x, M = [];
  M.push('## 1. 떠남 식의 P 자리 — 원식 · 장부 · EMA(정적 셈 · T1674 가 판 원자료)', '', `다시 짠 원식이 탐침 q 와 0.05 안에서 같은 마을-날 ${repro.same}/${repro.n} · 가장 큰 차 ${R3(repro.maxErr)} · 원판 떠남(탐침 날) ${recOut}`, '',
    '| 팔 | 하루 1/10 넘는 마을-날 | 그 날 떠남 | 하루 가장 큰 떠남 | 400날 떠남 합(정적) |', '|---|---|---|---|---|');
  const lab = { P: 'ⓞ 원식(P = 그날 거둠)', L: 'Ⓛ 장부 H 날 듦 ÷ H', E: 'Ⓔ 그날 거둠 EMA(α 0.01)', A: 'Ⓐ 일꾼 한 사람 거둠 EMA × 그날 일꾼(α 0.01)', B: 'Ⓑ 한 사람 거둠 EMA(α = 1 ÷ 그날 H) × 그날 일꾼', C: 'Ⓒ 지난해 그날 ~ + H 한 사람 거둠 평균 × 그날 일꾼(없으면 Ⓐ)', D: 'Ⓓ min(Ⓐ 몫, 오늘 실제 몫)' };
  for (const a of ARMS) M.push(`| ${lab[a]} | ${bigN[a]} | ${bigOut[a]} | ${maxDay[a]} | ${tot[a]} |`);
  M.push('', '### 원판의 큰 날 ' + big.length + ' — 팔마다 첫 득 · q*', '', '| 마을 | 날 | N | 떠남 | H | P 그날 | 장부 inH/H | EMA | 집 몫 c(N) ⓞ · Ⓛ · Ⓔ | 첫 득 ⓞ · Ⓛ · Ⓔ | q* ⓞ · Ⓛ · Ⓔ | 장부 H 날 듦 ÷ 실제 H 날 듦 |', '|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const r of big) M.push(`| ${r.v} | ${r.d} | ${r.N} | ${r.out} | ${r.H} | ${r.P} | ${f(r.inHperH)} | ${f(r.ema)} | ${ARMS.map((a) => f(r.cN[a])).join(' · ')} | ${ARMS.map((a) => f(r.g0[a])).join(' · ')} | ${ARMS.map((a) => f(r.q[a])).join(' · ')} | ${r.ratio == null ? '창 밖' : r.ratio + '(' + r.inH + ' / ' + r.act + ')'} |`);
  fs.writeFileSync(OUTF.replace(/\.json$/, '.md'), M.join('\n') + '\n');
}
