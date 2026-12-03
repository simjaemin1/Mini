#!/usr/bin/env node
// === 계측/T1573_2026-12-03/table.js — T1573 표(판 자료만 읽는다 · 제품 무변) ===
// 쓰는 법: R=<판 자료 폴더(runs/ 가 든 곳)> OUTDIR=<표 폴더> node table.js
// 읽는 것: $R/runs/t1573-off-1020.json(관찰기) · $R/done.txt · $R/runs/off-1020.json(판 지문)
// 내는 것: $OUTDIR/table.txt · table.json · daily-<마을>.tsv
// 굶는 마을 = 첫 겨울(275~364날) 굶어 죽음 ≥ 1 (T1557 과 같은 잣대) · 가을 = 175~274날 · 곳간 차 = 274날 끝 곳간/명 중앙값(안 굶음 − 굶음).
'use strict';
const fs = require('fs'), path = require('path');
const R = process.env.R || path.join(__dirname, 'out2'), OUTDIR = process.env.OUTDIR || __dirname;
const A0 = 175, A1 = 274, W0 = 275, W1 = 364;
const ob = JSON.parse(fs.readFileSync(path.join(R, 'runs', 't1573-off-1020.json'), 'utf8'));
let done = ''; try { done = fs.readFileSync(path.join(R, 'done.txt'), 'utf8').trim(); } catch (e) {}
let hash = null; try { const mk = JSON.parse(fs.readFileSync(path.join(R, 'runs', 'off-1020.json'), 'utf8')); hash = mk.byseed && mk.byseed[1020] && (mk.byseed[1020].runHash || mk.byseed[1020].hash); } catch (e) {}
const med = (a) => { a = a.filter((v) => v != null && isFinite(v)).sort((x, y) => x - y); const n = a.length; return n ? (n % 2 ? a[n >> 1] : (a[n / 2 - 1] + a[n / 2]) / 2) : null; };
const mean = (a) => { a = a.filter((v) => v != null && isFinite(v)); return a.length ? a.reduce((x, y) => x + y, 0) / a.length : null; };
const f1 = (x) => x == null ? '—' : x.toFixed(1), f2 = (x) => x == null ? '—' : x.toFixed(2);
const L = [], J = {};
const ids = Object.keys(ob.day);
const name = (id) => ob.day[id].name;
// ---- 새 oth: 하루 변화에서, 잰 조각(마을 · 장 · 대상 · 꼬리)에 안 든 조각들의 FE 차를 마저 뺀다 ----
//   조각 이름표별 FE 차(ob.job[마을][이름표][날]). 마을 조각 앞(머리 쪽) 이름표는 다음 날 칸, 뒤쪽은 같은 날 칸에 놓인다.
const MEASURED = /^J:econ:econ:(vil|trade|caravan|tail)$/;
const BEFORE = /^J:(xzone|roads|bandit|econ:econ:head)$/;   // 마을 조각 앞에서 도는 것(머리) — 날 d+1 머리는 oth[d] 몫
const othNew = {}, residByLab = {};
for (const id of ids) {
  const o = ob.day[id].oth, job = ob.job[id] || {}, out = [];
  for (let d = 1; d < o.length; d++) {
    if (o[d] == null) { out[d] = null; continue; }
    let x = o[d];
    for (const lab in job) { if (MEASURED.test(lab)) continue; const m = job[lab]; const v = BEFORE.test(lab) ? m[d + 1] : m[d]; if (v) { x -= v; residByLab[lab] = (residByLab[lab] || 0) + v; } }
    out[d] = Math.round(x * 100) / 100;
  }
  othNew[id] = out;
}
// ---- ① 판 한 줄 ----
L.push('## ① 판'); L.push('');
L.push(`- ${done || '(done.txt 없음)'} · runHash ${hash || '—'} (T1538 끔-1020 = c6de036ea65df647 · 이 관찰기는 접근자 · 감싸개를 달아 도므로 같은지는 따로 안 잼) · 관찰기 오류 ${ob.errN} · 마지막 날 ${ob.lastDay} · 건 접근자 ${ob.hooked} · 감싼 econ 함수 ${ob.wrapped ? ob.wrapped.length : 0} · 못 감싼 서버 함수 ${JSON.stringify(ob.skipped)}`);
L.push('');
// ---- (a) +100 사건 ----
const ct = (ob.ct || []);
const cts = ct.filter((e) => Math.abs((e.toFE1 - e.toFE0) - 100) < 0.6 || Math.abs(e.delivered - 100) < 0.6);
const jobEv = (ob.ev || []).filter((e) => e.kind === 'job' && Math.abs(e.dFE - 100) < 1.5);
const wrEv = (ob.ev || []).filter((e) => e.kind === 'write');
const othEv = []; for (const id of ids) { const o = ob.day[id].oth; for (let d = 1; d < o.length; d++) if (o[d] != null && o[d] > 99.5 && o[d] < 100.5) othEv.push({ id, day: d }); }
const fd = (id, d) => ob.day[id].fd[d] || 0;
const dead = {}; for (const id of ids) dead[id] = fd(id, W1) - fd(id, A1);
const isBad = (id) => dead[id] > 0;
L.push('## (a) +100 사건'); L.push('');
L.push(`- 못 잡은 나머지(옛 oth)가 정확히 +100 인 마을날: ${othEv.length}(굶는 마을 ${othEv.filter((e) => isBad(e.id)).length} · 안 굶는 마을 ${othEv.filter((e) => !isBad(e.id)).length}).`);
L.push(`- 곳간이 거의 빈(<5 FE) 마을에 캐러밴 도착 정산(\`_caravanTrade\`)이 ≥20 FE 를 한 번에 넣은 사건 ${ct.length}건 가운데 +100(짐 100 단위)인 것 ${cts.length}건. 조각 앞뒤 FE 차가 +100 인 \`J:*\` 사건 ${jobEv.length}건(빈 곳간에서 시작한 것만 기록).`);
const byLab = {}; for (const e of jobEv) byLab[e.lab] = (byLab[e.lab] || 0) + 1;
L.push(`- 조각별: ${JSON.stringify(byLab)} · 쓰기 낱낱 사건 ${wrEv.length}건(상위 스택 첫 줄 ${JSON.stringify(Object.entries(wrEv.reduce((a, e) => { const k = e.stack[0] || ''; a[k] = (a[k] || 0) + 1; return a; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 3))}).`);
// 이 날에 이 마을 곳간에 들어온 +100 을 캐러밴 정산 기록과 맞춘다(정산은 머리에서 · oth[d] 칸 = 날 d+1 머리)
const ctBy = {}; for (const e of ct) { const k = e.vid + '|' + e.day; (ctBy[k] || (ctBy[k] = [])).push(e); }
const rows100 = [];
for (const e of othEv) {
  const c = (ctBy[e.id + '|' + (e.day + 1)] || ctBy[e.id + '|' + e.day] || [])[0] || null;
  const hd = ((ob.job[e.id] || {})['J:econ:econ:head'] || {})[e.day + 1];
  rows100.push({ day: e.day, id: e.id, vil: name(e.id), starving: isBad(e.id), step: c ? 'J:econ:econ:head > P.head > settleMarketsV2 > _caravanTrade' : (hd ? 'J:econ:econ:head(정산 기록 못 맞춤)' : '?'),
    where: c ? 'sim/economy-sim-v2.js:2666 (c.to.storage[c.giveRes] += deliveredGive)' : '', fe0: c ? c.toFE0 : null, fe1: c ? c.toFE1 : null, item: c ? `${c.c.giveRes} ${c.delivered}` : '', from: c ? c.fromName : '', fromFE: c ? `${c.fromFE0}→${c.fromFE1}` : '', dep: c && c.dep ? `${c.dep.day}날 ${c.dep.from} 곳간에서 ${c.dep.res} ${c.dep.amt} 뗌(곳간 뗀 뒤 FE ${c.dep.fromFEafter})` : '' });
}
rows100.sort((a, b) => a.day - b.day);
L.push(''); L.push('| 날 | 마을 | 굶 | 단계 | 들어간 줄 | 곳간 앞→뒤 FE | 품목 | 보낸 마을 | 보낸 마을 FE(정산 앞→뒤) | 출발 기록 |'); L.push('|---|---|---|---|---|---|---|---|---|---|');
for (const r of rows100) L.push(`| ${r.day} | ${r.vil} | ${r.starving ? '굶' : ''} | ${r.step} | ${r.where} | ${r.fe0 == null ? '—' : r.fe0 + '→' + r.fe1} | ${r.item} | ${r.from} | ${r.fromFE} | ${r.dep} |`);
L.push('');
J.events = rows100; J.ctAll = ct.length; J.ct100 = cts.length; J.jobEv100 = jobEv.length; J.oth100 = othEv.length;
// 짐 · 보낸 쪽 통계
const items = {}; for (const e of cts) { const k = e.c.giveRes + (e.c.giveAmt2 ? '+' + e.c.giveRes2 : ''); items[k] = (items[k] || 0) + 1; }
J.ct100Items = items;
L.push(`- +100 정산 품목: ${JSON.stringify(items)} · 보낸 마을 곳간 FE 가 정산 앞뒤로 안 변함(= 짐은 이미 출발 때 떼였다): ${cts.filter((e) => Math.abs(e.fromFE1 - e.fromFE0) < 1e-6).length}/${cts.length}`);
const dep = cts.filter((e) => e.dep); L.push(`- 출발 기록이 맞은 것 ${dep.length}/${cts.length} · 출발~도착 날수 중앙값 ${f1(med(dep.map((e) => e.day - e.dep.day)))}`); L.push('');
// ---- 마을별 가을 몫 ----
function vil(id) {
  const r = ob.day[id], pop0 = r.pop[A1]; if (!pop0 || r.fe[A1] == null || r.fe[A0 - 1] == null) return null;
  const S = (k, a = A0, b = A1) => { let s = 0; for (let d = a; d <= b; d++) s += +r[k][d] || 0; return s; };
  const fe0 = r.fe[A1], feS = r.fe[A0 - 1];
  // 이 길(캐러밴 정산이 머리에서 +100 을 넣음): oth 칸이 정확히 +100 인 날의 합(가을)
  let p100 = 0, n100 = 0, oth = 0, othN = 0;
  for (let d = A0; d <= A1; d++) { const x = r.oth[d]; if (x != null && x > 99.5 && x < 100.5) { p100 += x; n100++; } oth += +r.oth[d] || 0; othN += +(othNew[id][d]) || 0; }
  // 머리 조각 FE 차 총합(가을 · 날 d+1 머리가 oth[d] 몫)
  const hj = (ob.job[id] || {})['J:econ:econ:head'] || {}; let head = 0; for (let d = A0; d <= A1; d++) head += +hj[d + 1] || 0;
  return { id, name: r.name, dead: dead[id], pop0, nal0: fe0 / pop0, feS, fe0, n100, p100, pp100: p100 / pop0, oth, othNew: othN, head, ppHead: head / pop0, ppOth: oth / pop0, ppOthNew: othN / pop0 };
}
const V = ids.map(vil).filter(Boolean), bad = V.filter((w) => w.dead > 0), ok = V.filter((w) => w.dead === 0);
const gapNal = med(ok.map((w) => w.nal0)) - med(bad.map((w) => w.nal0)), gapNalMean = mean(ok.map((w) => w.nal0)) - mean(bad.map((w) => w.nal0));
// ---- (c) ----
const share = (k) => ({ med: { ok: med(ok.map((w) => w[k])), bad: med(bad.map((w) => w[k])) }, mean: { ok: mean(ok.map((w) => w[k])), bad: mean(bad.map((w) => w[k])) } });
const S100 = share('pp100'), SHD = share('ppHead'), SO = share('ppOth'), SON = share('ppOthNew');
const gap = (s, t) => s[t].ok - s[t].bad;
L.push(`## (c) 굶는 마을 ${bad.length} 대 안 굶는 마을 ${ok.length} — 가을(${A0}~${A1}날) 곳간 차 몫`); L.push('');
L.push(`곳간 차(274날 끝 곳간/명): 중앙값끼리 ${f1(gapNal)} FE/명(안 굶음 ${f1(med(ok.map((w) => w.nal0)))} · 굶음 ${f1(med(bad.map((w) => w.nal0)))}) · 평균끼리 ${f1(gapNalMean)}.`); L.push('');
L.push('| 몫(사람당 가을 합) | 안 굶음 중앙값 | 굶음 중앙값 | 차(중앙값) | 곳간 차 대비 | 안 굶음 평균 | 굶음 평균 | 차(평균) | 곳간 차(평균) 대비 |'); L.push('|---|---|---|---|---|---|---|---|---|');
const rowS = (nm, s) => L.push(`| ${nm} | ${f1(s.med.ok)} | ${f1(s.med.bad)} | ${f1(gap(s, 'med'))} | ${f1(100 * gap(s, 'med') / gapNal)} % | ${f1(s.mean.ok)} | ${f1(s.mean.bad)} | ${f1(gap(s, 'mean'))} | ${f1(100 * gap(s, 'mean') / gapNalMean)} % |`);
rowS('+100 길(캐러밴 정산 · 머리)에서 정확히 +100 인 날의 합', S100); rowS('머리 조각(`J:econ:econ:head`) FE 차 전부', SHD); rowS('옛 못 잡은 나머지(oth)', SO); rowS('새 못 잡은 나머지(oth − 안 잰 조각)', SON);
L.push('');
L.push(`- +100 마을날(가을) 굶음 ${bad.reduce((s, w) => s + w.n100, 0)} · 안 굶음 ${ok.reduce((s, w) => s + w.n100, 0)} (마을 하나당 ${f1(mean(bad.map((w) => w.n100)))} 대 ${f1(mean(ok.map((w) => w.n100)))}).`);
const allOthNew = [], allOthOld = []; for (const id of ids) for (let d = A0; d <= A1; d++) { if (othNew[id][d] != null) { allOthNew.push(Math.abs(othNew[id][d])); allOthOld.push(Math.abs(ob.day[id].oth[d])); } }
L.push(`- 나머지 크기(마을날 |oth|): 옛 중앙값 ${f2(med(allOthOld))} · 새 중앙값 ${f2(med(allOthNew))} · 옛 |oth|>1 인 날 ${allOthOld.filter((x) => x > 1).length} · 새 ${allOthNew.filter((x) => x > 1).length} (전체 ${allOthOld.length}).`);
L.push(`- 마을 가을 합 나머지(사람당) 중앙값: 옛 안 굶음 ${f1(SO.med.ok)} · 굶음 ${f1(SO.med.bad)} → 새 안 굶음 ${f1(SON.med.ok)} · 굶음 ${f1(SON.med.bad)}.`);
L.push(`- oth 에서 마저 뺀 이름표별 합(전체 400날): ${JSON.stringify(Object.fromEntries(Object.entries(residByLab).map(([k, v]) => [k, Math.round(v)])))}`);
L.push('');
J.c = { nBad: bad.length, nOk: ok.length, gapNal, gapNalMean, pp100: S100, ppHead: SHD, ppOth: SO, ppOthNew: SON, shareMed: 100 * gap(S100, 'med') / gapNal, shareMean: 100 * gap(S100, 'mean') / gapNalMean, shareHeadMed: 100 * gap(SHD, 'med') / gapNal, othMedOld: med(allOthOld), othMedNew: med(allOthNew) };
// ---- (b) 여섯 마을 날별 표 ----
// 굶는 마을 3 = 굶는 마을 가운데 +100 날이 많은 순 · 안 굶는 3 = 안 굶는 마을 가운데 +100 날(가을)이 많은 순(같으면 사람 많은 순)
const pickBad = bad.slice().sort((a, b) => b.n100 - a.n100 || b.pop0 - a.pop0).slice(0, 3), pickOk = ok.slice().sort((a, b) => b.n100 - a.n100 || b.pop0 - a.pop0).slice(0, 3);
L.push(`## (b) 마을 여섯의 날별 곳간 들고남(FE) — 굶는 마을 ${pickBad.map((w) => w.name).join(' · ')} / 안 굶는 마을 ${pickOk.map((w) => w.name).join(' · ')}`); L.push('');
L.push('열 = 날 · 사람 · 곳간(마을 조각 앞) · 먹음 · 썩음 · 몸 · 마을 조각 · 장 · 대상 · 꼬리 · 머리 조각(`J:econ:econ:head` 앞뒤 FE 차 = 캐러밴 정산 도착이 여기) · 그 밖 조각(나머지 이름표 합) · 새 oth · +100. 날 d 칸의 머리는 날 d 머리(그날 마을 조각 앞).'); L.push('');
const COLS = ['날', '사람', '곳간FE', '먹음', '썩음', '몸', '마을조각', '장', '대상', '꼬리', '머리조각', '그밖조각', '새oth', '+100'];
const daily = {};
for (const w of [...pickBad, ...pickOk]) {
  const id = w.id, r = ob.day[id], job = ob.job[id] || {}, T = [COLS.join('\t')];
  const days100 = new Set(othEv.filter((e) => e.id === id).map((e) => e.day));
  const rowsOut = [];
  for (let d = 1; d <= ob.lastDay; d++) {
    const inRange = (d >= A0 && d <= W1) || days100.has(d) || days100.has(d - 1);
    if (!inRange) continue;
    const g = (k) => +r[k][d] || 0, hd = +((job['J:econ:econ:head'] || {})[d]) || 0;
    let other = 0; for (const lab in job) { if (MEASURED.test(lab) || lab === 'J:econ:econ:head') continue; other += +(job[lab][d]) || 0; }
    const row = [d, r.pop[d], r.fe[d] == null ? '' : r.feA[d], g('eat'), g('rot'), (+r.body[d] || 0) + (+r.bodyB[d] || 0), g('bulk'), g('trI') - g('trO'), g('cvI') - g('cvO'), g('tail'), hd, Math.round(other * 100) / 100, othNew[id][d] == null ? '' : othNew[id][d], days100.has(d) ? '+100' : ''];
    rowsOut.push(row); T.push(row.join('\t'));
  }
  daily[w.name] = rowsOut;
  fs.writeFileSync(path.join(OUTDIR, `daily-${w.name}.tsv`), T.join('\n') + '\n');
  L.push(`### ${w.name} (${w.dead > 0 ? '굶는 마을' : '안 굶는 마을'} · 274날 사람 ${w.pop0} · 가을 +100 ${w.n100}날 · 274날 곳간/명 ${f1(w.nal0)})`); L.push('');
  L.push('| ' + COLS.join(' | ') + ' |'); L.push('|' + COLS.map(() => '---').join('|') + '|');
  for (const row of rowsOut) L.push('| ' + row.map((x) => (typeof x === 'number' ? (Math.round(x * 100) / 100) : x)).join(' | ') + ' |');
  L.push('');
}
J.pick = { bad: pickBad.map((w) => w.name), ok: pickOk.map((w) => w.name) };
J.villages = V.map((w) => ({ name: w.name, dead: w.dead, pop0: w.pop0, nal0: w.nal0, n100: w.n100, pp100: w.pp100, ppOth: w.ppOth, ppOthNew: w.ppOthNew }));
fs.writeFileSync(path.join(OUTDIR, 'table.txt'), L.join('\n') + '\n');
fs.writeFileSync(path.join(OUTDIR, 'table.json'), JSON.stringify(J, null, 1));
console.log('table.txt', L.length, 'lines · events', rows100.length, '· ct', ct.length, '/', cts.length, '· share med', J.c.shareMed && J.c.shareMed.toFixed(1), 'mean', J.c.shareMean && J.c.shareMean.toFixed(1), '· oth med old/new', J.c.othMedOld, J.c.othMedNew);
