// (@regress 없음 — 표 기계 · T1711 · 판정 0 · 제품 무접촉)
// === scripts/t1711-table.js — t1703-observe(`T1707_X=1 T1711_X=1`) 원자료로 ① 바닥 칸 목표의 이긴 항 ② 보내는 쪽 바닥의 까닭 ③ 열량 하나 팔 ④ 셈 ㉠㉡㉢ ===
//   node scripts/t1711-table.js <원자료 폴더(off-1020.json · off-7.json · pool-1020.json · pool-7.json)>
'use strict';
const fs = require('fs'), path = require('path');
const D = process.argv[2] || '/tmp/t1711', SEEDS = ['1020', '7'];
const GR = /rice|barley|millet|wheat|bean|grain|sorghum|buckwheat|foxtail/;
const q = (a, p) => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); if (!s.length) return NaN; const i = (s.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); };
const f2 = (x) => (Number.isFinite(x) ? (Math.abs(x) < 0.01 && x !== 0 ? x.toExponential(1) : (Math.abs(x) >= 1000 ? Math.round(x).toLocaleString('en') : x.toFixed(2))) : '—'), pc = (x) => (Number.isFinite(x) ? (100 * x).toFixed(1) + ' %' : '—');
const load = (arm) => { const X = { rows: [], H: {}, W: {} };
  for (const s of SEEDS) { const f = path.join(D, `${arm}-${s}.json`); if (!fs.existsSync(f)) continue; const j = JSON.parse(fs.readFileSync(f, 'utf8')); const C = Object.fromEntries(j.meta.cols.map((k, i) => [k, i]));
    for (const r of j.car) { const o = {}; for (const k in C) o[k] = r[C[k]]; o.seed = s; if (o.bel > 0 && o.kind >= 0) X.rows.push(o); }
    for (const [k, h] of Object.entries(j.h7 || {})) { const t = X.H[k] || (X.H[k] = { bins: {}, n: 0 }); for (const [b, c] of Object.entries(h.bins)) t.bins[b] = (t.bins[b] || 0) + c; t.n += h.n; }
    for (const [k, n] of Object.entries(j.w11 || {})) X.W[k] = (X.W[k] || 0) + n; }
  return X; };
const OFF = load('off'), POOL = load('pool');
const hq = (h, p) => { if (!h || !h.n) return NaN; const ks = Object.keys(h.bins).map(Number).sort((x, y) => x - y); let c = 0; for (const k of ks) { c += h.bins[k]; if (c >= p * h.n) return Math.pow(10, k * 0.02); } return NaN; };
const out = [], P = (x) => out.push(x);
P('# T1711 표 — 바닥 칸 목표를 항으로 · 보내는 쪽 바닥 · 열량 하나 팔 · 셈 ㉠㉡㉢(랩 t17 · 시드 1020 · 7 × 400날)');
P('');
P('계측기 `scripts/t1703-observe.cjs`(`T1707_X=1 T1711_X=1` — 끄면 T1703 출력 같음 · 켬 ↔ 끔 60날 짐 칸 diff 0). 팔: 끔 · 열량 하나 = `T1152_MARKET=1 T1152_ONLY=cal T1152_POOL=1`(운반비 `tc` 는 끔 — 곡선만 견주려고).');
P('');
// 1
P('## 1. 바닥 칸(짐으로 오간 품목) 목표의 이긴 항 — 끔');
P('');
P('항은 `_targetV2`(1062 ~ 1104)의 항을 관찰기에서 다시 셈: 생존 몫 × 30(`SUBSISTENCE_PER_NPC` × N × 30 · `T1419` 끔) · 장식 덧(장식재 N × 0.08) · 흐름 × 30(`subsGuard` 가 막으면 0) · 파생(`derivedInputTarget`) · 짓기 덧(`buildInputTarget` 이 max 보다 크면) · 다양성 덧(목표 = N × 0.6) · 자본재(`CAP_TARGET`). 세계 몫 상한 = 다시 센 목표보다 제품 목표가 작으면.');
P('');
const TERMS = ['생존 몫 × 30', '흐름 × 30', '파생', '짓기', '다양성 덧', '장식 덧', '자본재', '목표 0', '그 밖(겨울 · 물고기 · 열량)'];
const W = OFF.W;
P('| 쓰임 갈래 | 칸 | ' + TERMS.join(' | ') + ' | 세계 몫 상한 걸림 |'); P('|---|---|' + TERMS.map(() => '---').join('|') + '|---|');
const sum1 = {};
for (const [cat, nm] of [['a', 'ⓐ 안 씀'], ['b', 'ⓑ 써도 해 없음'], ['c', 'ⓒ 해 있음'], ['u', 'ⓤ 해 칸 없음']]) { const tot = TERMS.reduce((s, t) => s + (W[cat + '|모두|' + t] || 0), 0); if (!tot) continue;
  sum1[cat] = Object.fromEntries(TERMS.map((t) => [t, (W[cat + '|모두|' + t] || 0) / tot]));
  P(`| ${nm} | ${tot.toLocaleString('en')} | ${TERMS.map((t) => pc((W[cat + '|모두|' + t] || 0) / tot)).join(' | ')} | ${pc((W[cat + '|모두|ws'] || 0) / tot)} |`); }
{ const tot = ['a', 'b', 'c', 'u'].reduce((s, c) => s + TERMS.reduce((x, t) => x + (W[c + '|모두|' + t] || 0), 0), 0); sum1.all = Object.fromEntries(TERMS.map((t) => [t, ['a', 'b', 'c', 'u'].reduce((s, c) => s + (W[c + '|모두|' + t] || 0), 0) / tot]));
  P(`| 모두 | ${tot.toLocaleString('en')} | ${TERMS.map((t) => pc(sum1.all[t])).join(' | ')} | ${pc(['a', 'b', 'c', 'u'].reduce((s, c) => s + (W[c + '|모두|ws'] || 0), 0) / tot)} |`); }
P('');
P('품목 갈래별(ⓐ 안 씀만):');
P('');
P('| 갈래 | 칸 | ' + TERMS.slice(0, 5).join(' | ') + ' | 목표 0 |'); P('|---|---|---|---|---|---|---|---|');
for (const cl of ['food', 'fuel', 'cloth', 'tool', 'other']) { const tot = TERMS.reduce((s, t) => s + (W['a|' + cl + '|' + t] || 0), 0); if (!tot) continue;
  P(`| ${{ food: '먹을 것', fuel: '땔감', cloth: '옷감', tool: '도구', other: '그 밖' }[cl]} | ${tot.toLocaleString('en')} | ${TERMS.slice(0, 5).map((t) => pc((W['a|' + cl + '|' + t] || 0) / tot)).join(' | ')} | ${pc((W['a|' + cl + '|목표 0'] || 0) / tot)} |`); }
P('');
P('### 생존 몫 품목 — 목표(사람 × 몫 × 30) ÷ 지난 30날 실제 쓴 양 × 30(모든 사람 있는 마을-날 · 쓴 양 = `_consEMA` + 먹은 것 30날 흐름)');
P('');
const items = Object.keys(OFF.H).filter((k) => /^R\|[^|]+$/.test(k)).map((k) => k.slice(2));
const R = items.map((r) => { const h = OFF.H['R|' + r], z = (OFF.H['R|' + r + '|0'] || { n: 0 }).n; return { r, n: h.n + z, z, med: hq(h, 0.5), p10: hq(h, 0.1), p90: hq(h, 0.9) }; });
for (const r of Object.keys(OFF.H).filter((k) => /^R\|[^|]+\|0$/.test(k)).map((k) => k.slice(2, -2))) if (!items.includes(r)) R.push({ r, n: OFF.H['R|' + r + '|0'].n, z: OFF.H['R|' + r + '|0'].n, med: NaN, p10: NaN, p90: NaN });
R.sort((a, b) => b.n - a.n);
P('| 품목 | 마을-날 | 쓴 양 0 | 비 10 · 50 · 90 %(쓴 양 > 0) |'); P('|---|---|---|---|');
for (const x of R.slice(0, 30)) P(`| ${x.r} | ${x.n.toLocaleString('en')} | ${pc(x.z / x.n)} | ${f2(x.p10)} · ${f2(x.med)} · ${f2(x.p90)} |`);
P(`(생존 몫 품목 ${R.length} 가지 · 위 30 가지만 · 마을-날 합 ${R.reduce((s, x) => s + x.n, 0).toLocaleString('en')} · 그 가운데 쓴 양 0 ${pc(R.reduce((s, x) => s + x.z, 0) / R.reduce((s, x) => s + x.n, 0))})`);
P('');
// 2
P('## 2. 보내는 쪽 값이 바닥(기준값 × 0.01)인 짐 — 끔');
P('');
const rows = OFF.rows, bot = rows.filter((r) => r.fAdj != null && r.fAdj <= 0.0101);
P(`떠난 짐 ${rows.length.toLocaleString('en')} 가운데 보내는 쪽 값 ÷ 기준값 ≤ 0.01: ${bot.length.toLocaleString('en')}(${pc(bot.length / rows.length)}) · 보내는 쪽 값 ÷ 기준값 가운데 ${f2(q(rows.map((r) => r.fAdj), 0.5))} (값은 떠난 날 끝 곳간으로 다시 셈 — 떠날 때 값표와 하루 안 차이).`);
P('');
const why = (r) => (!(r.fT > 0) ? '목표 0' : r.fWs ? '세계 몫 상한 걸림' : '재고가 목표를 넘음');
P('| 까닭 | 짐 | 몫 | 재고 ÷ 목표 가운데 | 이긴 항(가장 많은 둘) |'); P('|---|---|---|---|---|');
const sum2 = {};
for (const w of ['목표 0', '세계 몫 상한 걸림', '재고가 목표를 넘음']) { const X = bot.filter((r) => why(r) === w); sum2[w] = X.length / bot.length; const cnt = {}; for (const r of X) cnt[r.fWin] = (cnt[r.fWin] || 0) + 1;
  P(`| ${w} | ${X.length} | ${pc(X.length / bot.length)} | ${f2(q(X.filter((r) => r.fT > 0).map((r) => r.fS / r.fT), 0.5))} | ${Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k, n]) => `${k} ${pc(n / X.length)}`).join(' · ')} |`); }
P('');
const grp = (r) => (GR.test(r) ? '곡식' : /wood|timber|log|plank|charcoal|bark/.test(r) ? '나무' : /stone|flint|granite|slate|clay|salt/.test(r) ? '돌' : '그 밖');
{ const cnt = {}; for (const r of bot) cnt[grp(r.res)] = (cnt[grp(r.res)] || 0) + 1; const top = {}; for (const r of bot) top[r.res] = (top[r.res] || 0) + 1;
  P('품목 갈래: ' + Object.entries(cnt).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${pc(n / bot.length)}`).join(' · ') + ' · 많은 품목: ' + Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, n]) => `${k} ${n}`).join(' · ')); }
P('');
// 3
P('## 3. 열량 하나 팔(`T1152_POOL`) — 표 1 다시');
P('');
const nk = (X, k) => (X.H[k] ? X.H[k].n : 0);
const starvG = (X) => X.rows.filter((r) => r.toFEd < 1 && GR.test(r.res)).length, empS = (X) => X.rows.filter((r) => r.st0 <= 0).length / X.rows.length;
P('| 팔 | 먹을 것 바닥 칸(짐으로 오간 품목) | 안 씀 | 써도 해 없음 | 해 있음 | 안 씀 칸 값 ÷ 기준값 가운데 | 짐 | 빈 곳간으로 | 굶는 마을로 가는 곡식 짐 | 손절 |'); P('|---|---|---|---|---|---|---|---|---|---|');
const sum3 = {};
for (const [nm, X] of [['끔', OFF], ['열량 하나', POOL]]) { const t = ['a', 'b', 'c', 'u'].reduce((s, c) => s + nk(X, 'T' + c + '|food'), 0);
  sum3[nm] = { a: nk(X, 'Ta|food') / t, emp: empS(X), sg: starvG(X), n: X.rows.length, bail: X.rows.filter((r) => r.kind >= 1).length };
  P(`| ${nm} | ${t.toLocaleString('en')} | ${pc(nk(X, 'Ta|food') / t)} | ${pc(nk(X, 'Tb|food') / t)} | ${pc(nk(X, 'Tc|food') / t)} | ${f2(hq(X.H['Ta|food'], 0.5))} | ${X.rows.length} | ${pc(sum3[nm].emp)} | ${sum3[nm].sg} | ${sum3[nm].bail} |`); }
P('');
P('열량 하나 팔에서 먹을 것 품목은 `_t1152CalParams` 로 값이 선다(목표 = 인구 × H · 재고 = 곳간 열량 전부) — 그래서 칸마다 "바닥"(유효 재고 ≤ 0.1)이 마을 열량 0 일 때만 선다. 위 안 씀 · 꼭대기 몫은 그 정의 그대로 센 것.');
P('');
// 4
P('## 4. 셈만 — ㉠ 목표를 실제 쓴 양으로(먹을 것은 합쳐서) · ㉡ + 치를 수 있는 값 · ㉢ + 제 짐 적분(원자료 위 · 세계 되먹임 없음)');
P('');
P('㉠ 값 = 기준값 × clamp(0.01, 상한, (목표′ ÷ 유효 재고)^e) — 상한 · e · 유효 재고는 `_targetV2` 그대로. 목표′: 먹지 않는 생존 몫 품목 = `_consEMA` × 30 · 먹을 것(`t1113IsFood`) = 목표 사람 × 먹을 것 생존 몫 × 30, 유효 재고 = 마을 먹을 것 전부(`totalFoodEquivalent`) — 그래서 굶는 마을은 모자란 그대로 · 그 밖 품목 = 그대로. 믿은 값′ = 믿은 값 × (받는 마을 ㉠ 값 ÷ 지금 값) · 보내는 값′ = 같은 비로. ㉡ = min(믿은 값′, 내놓을 수 있던 것 ÷ 양) · ㉢ = min(제 짐을 ㉠ 곡선으로 적분한 평균, 내놓을 수 있던 것 ÷ 양). 떠나는 셈은 T1707 §4 와 같다. 80 % 미만은 닿은 값도 ㉠ 곡선이어야 해서 ㉠ 이후 줄은 적지 않는다(—).');
P('');
const TAU = 0.03, MARGIN = 0.95, TC = 2.0;
const profit = (b, pf, r) => b * MARGIN * (1 - TAU) - (pf || 0) * (1 + TAU) - TC * r.dist / 1000;
const top0 = (W['top0|1'] || 0) / ((W['top0|1'] || 0) + (W['top0|0'] || 0)), top1 = (W['top1|1'] || 0) / ((W['top1|1'] || 0) + (W['top1|0'] || 0));
P(`꼭대기(값 ≥ 기준값 × 10) 마을-날 × 품목(짐으로 오간 품목 · 모든 칸): 지금 ${pc(top0)} → ㉠ ${pc(top1)} · 지금 꼭대기 칸 가운데 ㉠ 에서도 꼭대기 ${pc((W['top01|1'] || 0) / ((W['top01|1'] || 0) + (W['top01|0'] || 0)))}. ㉡ · ㉢ 은 떠나는 셈만 바꾸므로 마을-날 칸은 ㉠ 과 같다.`);
P('');
P('| 셈 | 떠난 짐 | 안 떠남 | 빈 곳간으로 | 손절 | 80 % 미만 | 교역량(양) | 굶는 마을로 가는 곡식 짐 | 먹을 것 빚 마을로 가는 곡식 짐 |'); P('|---|---|---|---|---|---|---|---|---|');
const cf = {}, amtAll = rows.reduce((a, r) => a + r.amt, 0);
const cap = (r, b) => Math.min(b, (r.offD || 0) / r.amt);
for (const [nm, fb, fp, lt] of [['지금(끔)', (r) => r.bel, (r) => r.pFd, true], ['㉠ 쓴 양 목표', (r) => r.bel1, (r) => r.pf1, false], ['㉡ ㉠ + 치를 수 있는 값', (r) => cap(r, r.bel1), (r) => r.pf1, false], ['㉢ ㉡ + 제 짐 적분', (r) => cap(r, r.own1), (r) => r.pf1, false]]) {
  let go = 0, stay = 0, bail = 0, ltn = 0, amt = 0, emp = 0, gs = 0, gd = 0;
  for (const r of rows) { const b = fb(r), pf = fp(r); if (!(b > 0) || (profit(b, pf, r) <= 0 && profit(r.bel, r.pFd, r) > 0)) { stay++; continue; } go++; amt += r.amt; if (r.kind >= 1) bail++; if (r.pArr / b < 0.8) ltn++; if (r.st0 <= 0) emp++; if (GR.test(r.res) && r.toFEd < 1) gs++; if (GR.test(r.res) && r.toDebt > 0) gd++; }
  cf[nm] = { go, stay, emp: emp / go, bail, lt: lt ? ltn / go : null, amt: amt / amtAll, gs, gd };
  P(`| ${nm} | ${go} | ${stay}(${pc(stay / rows.length)}) | ${pc(emp / go)} | ${bail} | ${lt ? pc(ltn / go) : '—'} | ${pc(amt / amtAll)} | ${gs} | ${gd} |`); }
P('');
fs.writeFileSync(path.join(D, 'sum.json'), JSON.stringify({ sum1, sum2, sum3, cf, top0, top1, subsItems: R.slice(0, 40) }, null, 1));
console.log(out.join('\n'));
