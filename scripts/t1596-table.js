#!/usr/bin/env node
'use strict';
// (@regress 없음 — 러너 밖 · T1596 표 · 제품 무변)
// === scripts/t1596-table.js — T1596 판(끔 ↔ T1596 ↔ T1596+T1567)을 한 표로 ===
//   node scripts/t1596-table.js <runs 폴더> <표 .md> [<팔 이름 …>]   (기본 팔: off t1596 t1596-1567 · 첫 팔이 대조(끔비의 분모))
//   읽는 것: flow-<팔>-<시드>.json(T1581 탐침 · 번짐 횟수 · 뭍 몫 · 일터 원판 분포) · funnel- · share- · stock-<팔>-<시드>.json · <팔>.json(인구)
const fs = require('fs'), path = require('path');
const [DIR, OUTF, ...ARMS0] = process.argv.slice(2);
if (!DIR || !OUTF) { console.error('쓰는 법: t1596-table.js <runs> <out.md> [팔…]'); process.exit(2); }
const ARMS = ARMS0.length ? ARMS0 : ['off', 't1596', 't1596-1567'];
const SEED = '1020';
const load = (f) => { try { return JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')); } catch (e) { return null; } };
const sum = (a) => a.reduce((s, x) => s + x, 0), mean = (a) => (a.length ? sum(a) / a.length : null);
const f = (x, n = 1) => (x == null || !Number.isFinite(x) ? '—' : (+x).toFixed(n));
const pc = (a, b) => (b > 0 ? (100 * a / b).toFixed(1) : '—');
const R = {};
for (const a of ARMS) {
  const flow = load(`flow-${a}-${SEED}.json`), fun = load(`funnel-${a}-${SEED}.json`), share = load(`share-${a}-${SEED}.json`), stock = load(`stock-${a}-${SEED}.json`), run = load(`${a}.json`);
  const days = flow ? flow.days.filter((d) => !d.partial && d.day >= 1) : [];
  const iv = (lo, hi) => days.filter((d) => d.day >= lo && d.day <= hi);
  const vr = (ds) => { const o = []; for (const d of ds) for (const r of Object.values(d.vil)) if (r.U && r.U.zero != null) o.push(r); return o; };
  const late = vr(iv(101, 200));
  const bl = sum(days.map((d) => d.bodyLand || 0)), bw = sum(days.map((d) => d.bodyWater || 0)), bu = sum(days.map((d) => d.bodyUnk || 0));
  const e = run && run.byseed && run.byseed[SEED] && run.byseed[SEED].eight;
  const fr = fun && fun.rows && fun.rows.fisher, sh = share && share.acc && share.acc.fisher;
  R[a] = { flow, days, late, bl, bw, bu, e, fr, sh, stock, fun, nU: mean(late.map((r) => r.nU)), zero: mean(late.map((r) => r.U.zero)), full: mean(late.map((r) => r.U.full)),
    mid: mean(late.map((r) => r.nU - r.U.zero - r.U.full)), mean: mean(late.map((r) => r.stockMean)), min: mean(late.map((r) => r.stockMin)), end: days.length ? days[days.length - 1] : null };
}
const base = R[ARMS[0]];
const L = ['# T1596 판 표 (스크립트 `scripts/t1596-table.js` 가 쓴 파일)', '', `판 폴더 \`${DIR}\` · 시드 ${SEED} · 팔 ${ARMS.join(' · ')} · 날 ${ARMS.map((a) => R[a].days.length).join(' / ')} (끝 부분날 제외)`, ''];
L.push('## ① 한 줄 비교', '');
L.push('| 항목 | ' + ARMS.join(' | ') + ' |', '|' + '---|'.repeat(ARMS.length + 1));
const row = (name, g) => L.push(`| ${name} | ` + ARMS.map((a) => { try { return g(R[a], a); } catch (er) { return '—'; } }).join(' | ') + ' |');
row('일터 원판 칸수 평균(101–200 · 마을·날)', (r) => f(r.nU, 0));
row('**재고 0 인 칸**(101–200 · 마을·날 평균)', (r) => f(r.zero, 1));
row('**만땅 칸**(기록 없음 포함)', (r) => f(r.full, 1));
row('그 사이 칸', (r) => f(r.mid, 1));
row('일터 원판 재고비 평균(101–200)', (r) => f(r.mean, 3));
row('마을별 최솟값의 평균(101–200)', (r) => f(r.min, 3));
row('번짐(diffuse) 부른 수 — 200날', (r) => String(r.flow.meta.cnt.diffuse));
row('번짐 틱 수(존 계측 `t1596Stat`) · dtDays 합', (r) => { const t = r.flow.meta.t1596; return t && t.on ? `${t.ticks} · ${f(t.dtDays, 2)}` : '— (끔)'; });
row('번짐으로 새로 생긴 기록 · 그중 뭍', (r) => `${sum(r.days.map((d) => d.diff.newRecs))} · ${sum(r.days.map((d) => d.diff.newLand))}`);
row('장부 기록 수 끝 · 총 결손 끝', (r) => r.end ? `${r.end.size} · ${f(r.end.deficit, 1)}` : '—');
row('어부 일함 %(몸-날 · T1502 자)', (r) => r.fr ? pc(r.fr.work, r.fr.bd) : '—');
row('어부 몸-날', (r) => r.fr ? String(r.fr.bd) : '—');
row('곳간에 넣은 것 — 몸 (econ 단위)', (r) => r.sh ? f(r.sh.body, 1) : '—');
row('곳간에 넣은 것 — 일괄', (r) => r.sh ? f(r.sh.batch, 1) : '—');
row('곳간에 넣은 것 — 합', (r) => r.sh ? f(r.sh.body + r.sh.batch, 1) : '—');
row('**몸이 깎은 양 중 뭍 칸 몫 %**', (r) => `${pc(r.bl, r.bl + r.bw + r.bu)} (뭍 ${f(r.bl, 1)} · 물 ${f(r.bw, 1)} · 못 잼 ${f(r.bu, 1)})`);
row('인구 끝', (r) => r.e ? String(r.e.pop) : '—');
row('인구 끔비(÷ ' + ARMS[0] + ')', (r) => r.e && base.e ? f(r.e.pop / base.e.pop, 4) : '—');
row('소멸 마을', (r) => r.e ? `${r.e.dead}/${r.e.ever}` : '—');
L.push('');
L.push('## ② T1567 자리 저울 — 어부 몸이 서 본 일터 원판 재고 비(5날마다 표본)', '');
L.push('| 팔 | 표본 | 판 전체 가장 낮은 값 | 마을별 가장 낮은 값 중간 | < 0.10 인 마을 | 첫 표본 마을 평균 | 마지막 표본 마을 평균 | 저울 부름 · 옮김 · 머묾 |', '|' + '---|'.repeat(8));
for (const a of ARMS) {
  const s = R[a].stock; if (!s) { L.push(`| ${a} | — |`); continue; }
  const v = Object.values(s.vmin).sort((x, y) => x - y), med = v.length ? v[Math.floor(v.length / 2)] : null;
  L.push(`| ${a} | ${s.samples} | ${s.gmin} | ${f(med, 4)} | ${v.filter((x) => x < 0.1).length}/${v.length} | ${s.meanByDay.length ? s.meanByDay[0][1] : '—'} | ${s.lastMean} | ${s.stat && s.stat.on ? `${s.stat.q} · ${s.stat.move} · ${s.stat.stay}` : '끔'} |`);
}
L.push('');
const days = new Set(); for (const a of ARMS) if (R[a].stock) for (const m of R[a].stock.meanByDay) days.add(m[0]);
const dl = [...days].sort((x, y) => x - y).filter((d, i, arr) => d % 25 === 0 || i === arr.length - 1);
if (dl.length) {
  L.push('마을 평균 재고 비(표본 날):', '', '| 팔 | ' + dl.join(' | ') + ' |', '|' + '---|'.repeat(dl.length + 1));
  for (const a of ARMS) { const s = R[a].stock; if (!s) continue; const m = new Map(s.meanByDay.map((x) => [x[0], x[1]])); L.push(`| ${a} | ` + dl.map((d) => (m.has(d) ? m.get(d) : '—')).join(' | ') + ' |'); }
  L.push('');
}
L.push('## ③ 구간별 — 일터 원판 분포 · 하루 번짐 틱', '');
L.push('| 팔 | 구간 | 0 인 칸 | 만땅 | 그 사이 | 재고비 평균 | 번짐 틱/날 | moved/날 | 번짐 재생/날 | 기록 수 끝 |', '|' + '---|'.repeat(10));
for (const a of ARMS) {
  const r = R[a];
  for (const [lo, hi] of [[1, 25], [26, 100], [101, 200]]) {
    const ds = r.days.filter((d) => d.day >= lo && d.day <= hi); if (!ds.length) continue;
    const vs = []; for (const d of ds) for (const x of Object.values(d.vil)) if (x.U && x.U.zero != null) vs.push(x);
    L.push(`| ${a} | ${lo}–${hi} | ${f(mean(vs.map((x) => x.U.zero)), 1)} | ${f(mean(vs.map((x) => x.U.full)), 1)} | ${f(mean(vs.map((x) => x.nU - x.U.zero - x.U.full)), 1)} | ${f(mean(vs.map((x) => x.stockMean)), 3)} | ${f(mean(ds.map((d) => d.diff.calls)), 2)} | ${f(mean(ds.map((d) => d.diff.moved)), 2)} | ${f(mean(ds.map((d) => d.diff.regen)), 3)} | ${ds[ds.length - 1].size} |`);
  }
}
L.push('', '## ④ 장부 기록의 뭍 칸 몫(10날마다 표본 중 끝)', '', '| 팔 | 날 | 기록 수 | 뭍 | 물 | 못 잼 | 뭍 % |', '|' + '---|'.repeat(7));
for (const a of ARMS) { const ls = R[a].days.filter((d) => d.recLand); const d = ls[ls.length - 1]; if (d) L.push(`| ${a} | ${d.day} | ${d.size} | ${d.recLand.land} | ${d.recLand.water} | ${d.recLand.unk} | ${pc(d.recLand.land, d.recLand.land + d.recLand.water + d.recLand.unk)} |`); }
L.push('', '_정의(T1581 과 같다): 일터 원판 U = 어부 몸이 서 본 일터마다 반경 DRAW_R 원판의 합집합 · "0 인 칸" = U 안 s ≤ 1e-9 · "만땅" = s ≥ K − 1e-4(기록 없음 포함). 켬 팔의 U 는 뭍 칸을 포함해 재므로(탐침이 원판 전체를 훑는다) 뭍 칸(기록 없음 = 만땅)이 "만땅"에 섞인다 — 물 칸만 보려면 물 술어를 쓴 별도 집계가 필요하다(이 표는 안 한다 · 아래 해석 참조)._');
fs.writeFileSync(OUTF, L.join('\n') + '\n'); console.log('wrote', OUTF);
