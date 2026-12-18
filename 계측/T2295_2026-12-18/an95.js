// T2295 사실 표 짜개: node an95.js <판 폴더 접두(/home/user/runs/a4-1020)> <시드> → 표 md 를 stdout
//   root-hook(T2279) · born-hook(T2295) 의 pid 별 json 을 날로 합친다(같은 날이 둘이면 뒤 pid). 마디 첫 날(_seg0)의 출생 · 들어옴은 0 으로.
//   반 넘게 잃음 = 날 365 뒤 어느 날 N < 0.5 × (앞 5날 N 최대). 돌아옴 = N ≥ 0.9 × 그 앞 N 인 첫 날.
'use strict';
const fs = require('fs'), path = require('path');
const pre = process.argv[2], seed = process.argv[3] || '';
const dir = path.dirname(pre), base = path.basename(pre);
const fl = (k) => fs.readdirSync(dir).filter(f => f.startsWith(base + '-' + k + '.') && f.endsWith('.json')).map(f => [f, fs.statSync(path.join(dir, f)).mtimeMs]).sort((a, b) => a[1] - b[1]).map(x => path.join(dir, x[0]));
let cols = null; const R = {}, B = {}, ST = {};
for (const f of fl('root')) { const j = JSON.parse(fs.readFileSync(f)); cols = j.cols; Object.assign(ST, j.st); for (const [d, row] of Object.entries(j.days)) if (d !== '_err') R[d] = row; }
for (const f of fl('born')) { const j = JSON.parse(fs.readFileSync(f)); for (const [d, row] of Object.entries(j)) if (d !== '_err') B[d] = row; }
const ci = Object.fromEntries(cols.map((c, i) => [c, i]));
const days = Object.keys(R).map(Number).filter(Number.isFinite).sort((a, b) => a - b);
const vils = Object.keys(R[days[days.length - 1]]).filter(k => !k.startsWith('_'));
const g = (d, v, c) => { const r = R[d] && R[d][v]; return r ? r[ci[c]] : null; };
const bb = (d, v) => (B[d] && B[d][v]) || null;
const seg0 = (d) => !!(R[d] && R[d]._seg0);
const f1 = (x) => x == null ? '—' : (Math.round(x * 10) / 10).toString();
const f2 = (x) => x == null ? '—' : (Math.round(x * 100) / 100).toString();
const out = []; const P = (s) => out.push(s);
P(`# T2295 사실 표 — 시드 ${seed} · ④(T2149_DECL_READS_ALL=1 T2239_ENGAGE_FREE=1) · 날 ${days[0]} ~ ${days[days.length - 1]} (관찰 날 ${days.length})`);
const EV = [];
for (const v of vils) { let skipTo = -1;
  for (let i = 0; i < days.length; i++) { const d = days[i]; if (d < 365 || d <= skipTo) continue; const N = g(d, v, 'N'); if (N == null) continue;
    let mx = 0, md = null; for (let j = Math.max(0, i - 5); j < i; j++) { const n = g(days[j], v, 'N'); if (n > mx) { mx = n; md = days[j]; } }
    if (mx > 0 && N < 0.5 * mx) { // 사건
      let lo = N, lod = d; for (let j = i; j < Math.min(days.length, i + 4); j++) { const n = g(days[j], v, 'N'); if (n < lo) { lo = n; lod = days[j]; } }
      let rec = null; for (let j = i; j < days.length; j++) if (g(days[j], v, 'N') >= 0.9 * mx) { rec = days[j]; break; }
      EV.push({ v, d, pre: mx, preD: md, lo, lod, rec }); skipTo = rec == null ? 1e9 : rec; }
  } }
P(`\n반 넘게 잃은 마을-사건 ${EV.length}\n`);
P('| 마을 | 잃은 날 | 앞 N | 바닥 N(날) | 잃은 수 | 싸움 죽음 | 그 밖 죽음 | 끌려감(남는 몫) | 90 % 돌아온 날 | 걸린 날 | 그동안 출생 · 들어옴 · 죽음 · 떠남 | 하루 출생 평균 |');
P('|---|---|---|---|---|---|---|---|---|---|---|---|');
const sum = (v, a, b, c) => { let s = 0; for (const d of days) if (d > a && d <= b) { if (c === 'born' || c === 'arr') { if (!seg0(d)) s += g(d, v, c) || 0; } } return s; };
const dlt = (v, a, b, c) => (g(b, v, c) || 0) - (g(a, v, c) || 0);
for (const e of EV) { const a = e.preD, b = e.lod;
  const war = dlt(e.v, a, b, 'war'), dead = dlt(e.v, a, b, 'dead'), born = sum(e.v, a, b, 'born'), arr = sum(e.v, a, b, 'arr');
  const cap = (e.pre - e.lo) - war - dead + born + arr;  // 남는 몫 = 끌려감 · 떠남
  const end = e.rec == null ? days[days.length - 1] : e.rec;
  const B2 = sum(e.v, b, end, 'born'), A2 = sum(e.v, b, end, 'arr'), D2 = dlt(e.v, b, end, 'dead') + dlt(e.v, b, end, 'war'), E2 = dlt(e.v, b, end, 'emig');
  P(`| ${e.v} | ${e.d} | ${e.pre}(${a}) | ${e.lo}(${b}) | ${e.pre - e.lo} | ${war} | ${dead} | ${cap} | ${e.rec == null ? '안 돌아옴(판 끝 ' + end + ' N ' + g(end, e.v, 'N') + ')' : e.rec} | ${end - b} | ${B2} · ${A2} · ${D2} · ${E2} | ${f1(B2 / Math.max(1, end - b))} |`); }
// 날마다 줄
for (const e of EV) { const a = e.preD; const end = Math.min(days[days.length - 1], (e.rec == null ? days[days.length - 1] : e.rec) + 3);
  P(`\n## ${e.v} · 날 ${e.d} 잃음 · 앞 N ${e.pre}\n`);
  P('| 날 | 달 | N | 출생 | 들어옴 | 죽음 · 싸움(누계 차) | K | 자리 · 식량 · 땔감 K | N/K | logi | 자연사 기대 | 건강 항 | 행복 항 | 위신 항 | dP(상한 앞) | 상한 0.06N | 누적 | 새 사람 나이 평균(최소 ~ 최대) | 새 사람 일 | 곳간 날치 | 나이 평균 | 아이(<16) |');
  P('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  let prev = null;
  for (const d of days) { if (d < a - 1 || d > end) continue; const v = e.v; const N = g(d, v, 'N'); const x = bb(d, v) || {};
    const nb = x.nb || []; const ages = nb.map(q => q[0]); const jobs = {}; for (const q of nb) jobs[q[1]] = (jobs[q[1]] || 0) + 1;
    const dd = prev == null ? '' : `${(g(d, v, 'dead') || 0) - (g(prev, v, 'dead') || 0)} · ${(g(d, v, 'war') || 0) - (g(prev, v, 'war') || 0)}`;
    P(`| ${d}${seg0(d) ? '*' : ''} | ${R[d]._mo} | ${N} | ${seg0(d) ? '—' : g(d, v, 'born')} | ${seg0(d) ? '—' : g(d, v, 'arr')} | ${dd} | ${g(d, v, 'K')} | ${g(d, v, 'kSlot')} · ${g(d, v, 'kProd')} · ${g(d, v, 'kFuel')} | ${f2(N / Math.max(1, g(d, v, 'K')))} | ${x.logi} | ${x.nat} | ${g(d, v, 'healthT')} | ${g(d, v, 'happyT')} | ${x.pres} | ${g(d, v, 'dP')} | ${f2(0.06 * N)} | ${x.acc} | ${ages.length ? f1(ages.reduce((s, y) => s + y, 0) / ages.length) + '(' + Math.min(...ages).toFixed(0) + ' ~ ' + Math.max(...ages).toFixed(0) + ')' : ''} | ${Object.entries(jobs).map(([k, n]) => k + ' ' + n).join(' · ')} | ${f1(g(d, v, 'foodDays'))} | ${x.ageMean} | ${x.child} |`);
    prev = d; }
  // 앞 ↔ 뒤 짜임
  const cA = g(a, e.v, 'counts') || {}, recD = e.rec == null ? end : e.rec, cB = g(recD, e.v, 'counts') || {};
  const ks = [...new Set([...Object.keys(cA), ...Object.keys(cB)])].filter(k => (cA[k] || 0) + (cB[k] || 0) > 0);
  P(`\n직업 짜임 앞(날 ${a}) → 돌아온 날(${recD}): ` + ks.map(k => `${k} ${cA[k] || 0} → ${cB[k] || 0}`).join(' · '));
  P(`곳간 날치 ${f1(g(a, e.v, 'foodDays'))} → ${f1(g(recD, e.v, 'foodDays'))} · 먹을 것 ${f1(g(a, e.v, 'food'))} → ${f1(g(recD, e.v, 'food'))} · 나무 ${f1(g(a, e.v, 'wood'))} → ${f1(g(recD, e.v, 'wood'))} · 연장 ${f1(g(a, e.v, 'tool'))} → ${f1(g(recD, e.v, 'tool'))} · 나이 평균 ${(bb(a, e.v) || {}).ageMean} → ${(bb(recD, e.v) || {}).ageMean}`);
}
// 식 맞춤 검사: dP = logi + nat + hunger + health + happy + pres(행복 항 ≥ 0 인 날 · 상한 앞) — 날 365 뒤 모든 마을-날 · 사건 마을 따로
let nAll = 0, bad = 0, nEv = 0, badEv = 0, capAll = 0, capEv = 0; const evV = new Set(EV.map(e => e.v)); const badRows = [];
for (const d of days) { if (d < 365) continue; for (const v of vils) { const x = bb(d, v); if (!x || x.logi == null) continue; const ht = g(d, v, 'happyT'); if (ht < 0) continue;
  const s = x.logi + (x.nat || 0) + (g(d, v, 'hungerT') || 0) + (g(d, v, 'healthT') || 0) + ht + (x.pres || 0); const dp = g(d, v, 'dP'); const gated = g(d, v, 'gated');
  const ok = gated ? dp === 0 : Math.abs(s - dp) < 0.02; nAll++; if (!ok) { bad++; if (badRows.length < 8) badRows.push(`${d} ${v} 합 ${f2(s)} ↔ dP ${dp}`); }
  if (dp > 0.06 * g(d, v, 'N')) capAll++;
  if (evV.has(v)) { nEv++; if (!ok) badEv++; if (dp > 0.06 * g(d, v, 'N')) capEv++; } } }
P(`\n## 식 맞춤 검사(날 365 뒤 · 행복 항 ≥ 0 인 마을-날)\n- 모든 마을-날 ${nAll} 가운데 dP ≠ 항 합 ${bad} · 사건 마을 ${nEv} 가운데 ${badEv}` + (badRows.length ? '\n- 보기: ' + badRows.join(' / ') : ''));
P(`- dP > 0.06N(상한이 묶는 날): 모든 마을-날 ${capAll} · 사건 마을 ${capEv}`);
fs.writeFileSync(pre + '-ev.json', JSON.stringify(EV));
console.log(out.join('\n'));
