#!/usr/bin/env node
'use strict';
// (@regress 없음 — 러너 밖 · T1590b 표 도구 · 제품 무변) 쓰는 법: [RAW=/var/tmp/t1590b] node scripts/t1590b-table.js [시드]
//   입력 $RAW/raw/s<시드>.{long,job,dayagg,day}.jsonl (t1590b-probe) → 계측/T1590_2026-12-03/b-table.md · b-table.json
const fs = require('fs'), path = require('path');
const RAW = process.env.RAW || '/var/tmp/t1590b';
const OUT = path.join(__dirname, '..', '계측', 'T1590_2026-12-03');
const seed = process.argv[2] || '1020';
fs.mkdirSync(OUT, { recursive: true });
const rd = (k) => { try { return fs.readFileSync(`${RAW}/raw/s${seed}.${k}.jsonl`, 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean); } catch (e) { return []; } };
const r1 = (x) => Math.round(x * 10) / 10;
const L = rd('long').filter((o) => o.k === 'L'), J = rd('job'), DA = rd('dayagg'), DAY = rd('day');
const post = (o) => o.d != null && o.d >= 1;      // 날 0 = 부팅 틱 제외
const ticks = L.filter((o) => o.tick === 1 && post(o));
const jobsOf = new Map(); for (const j of J) { if (!jobsOf.has(j.tick)) jobsOf.set(j.tick, []); jobsOf.get(j.tick).push(j); }
const dom = (o) => (o.jobs && o.jobs.length ? o.jobs[0] : null);
const wtxt = (w) => Object.keys(w || {}).filter((k) => w[k]).map((k) => `${k}=${w[k]}`).join(' ');
const days = DA.filter((d) => post(d)).length;
const maxDay = DA.length ? Math.max(...DA.map((d) => d.d)) : 0;
const o100 = DA.filter(post).reduce((a, d) => a + d.o100, 0), o33 = DA.filter(post).reduce((a, d) => a + d.o33, 0), nT = DA.filter(post).reduce((a, d) => a + d.n, 0);
const md = [], R = { seed, maxDay, gameTicksPost: nT, o33, o100 };
md.push(`# T1590b — 마을 하루 마감 조각 안 한 단계 아래 (계측 · 제품 무변)\n`);
md.push(`판: 새 세계 · 시드 ${seed} · ${maxDay}날 · 가상 시계 · 귀 \`scripts/t1590b-probe.js\`(t1578-probe 사본 + 조각 안 함수 감싸개). ms = process.uptime 축. **날 0(부팅 틱 · \`T640_BOOT_SLICE=0\` 동기 부팅)은 표에서 뺐다.** 다른 판이 같은 상자에서 나란히 돌았다(CPU 공유 — ms 절대값에 영향).\n`);
md.push(`게임 틱(날 ≥ 1) ${nT}개 · 33 ms 넘는 것 ${o33} · 100 ms 넘는 것 **${o100}**\n`);
// (a)
const top = ticks.slice().sort((a, b) => b.ms - a.ms).slice(0, 20);
md.push('## (a) 가장 긴 틱 20 (날 ≥ 1)\n');
md.push('| # | 날 | 틱 ms | 조각(ms) | 속 함수 · 파일:줄 | 그 ms(self/통) | 일 양 | 조각 안 둘째 |\n|---|---|---|---|---|---|---|---|');
R.top20 = [];
top.forEach((o, i) => {
  const dj = dom(o), js = (jobsOf.get(o.s) || []).filter((j) => dj && j.nm === dj[0]).sort((a, b) => b.ms - a.ms)[0];
  let inner = '-', inMs = '-', wk = '-', second = '-';
  if (js && js.fx && js.fx.length) { const f = js.fx[0]; inner = `${f.n} · ${f.loc}`; inMs = `${r1(f.self)}/${r1(f.ms)} (${f.calls}회 · max ${r1(f.max)})`; wk = wtxt(f.w) + (js.vil != null ? ` · 마을 ${js.vil}` : ''); if (js.fx[1]) second = `${js.fx[1].n} ${r1(js.fx[1].self)}`; }
  const uncovered = js ? r1(js.ms - js.top0) : null;
  md.push(`| ${i + 1} | ${o.d} | ${r1(o.ms)} | ${dj ? dj[0] + ' ' + r1(dj[1]) : '(조각 없음 · ' + o.o + ')'} | ${inner} | ${inMs} | ${wk} | ${second}${uncovered > 5 ? ` · 감싸 안 잡힌 ${uncovered}` : ''} |`);
  R.top20.push({ day: o.d, ms: o.ms, slice: dj, inner: js && js.fx && js.fx[0] ? js.fx[0] : null, jobMs: js ? js.ms : null, uncovered, vil: js ? js.vil : null, jobs: o.jobs });
});
// (b)
const by = {};
for (const o of ticks.filter((x) => x.ms > 100)) { const dj = dom(o); const k = dj ? dj[0] : 'other:' + o.o; by[k] = by[k] || { n: 0, sum: 0, max: 0, days: [] }; by[k].n++; by[k].sum += o.ms; by[k].max = Math.max(by[k].max, o.ms); by[k].days.push(o.d); }
md.push('\n## (b) 100 ms 넘는 틱 — 딸린 조각별(그 틱에서 ms 가장 큰 조각)\n');
md.push(`L 줄에서 센 수 = ${ticks.filter((x) => x.ms > 100).length} (날 모음 \`dayagg.o100\` = ${o100})\n`);
md.push('| 조각 | 틱 수 | 합 ms | 최대 ms | 날 |\n|---|---|---|---|---|');
R.over100 = {};
for (const [k, v] of Object.entries(by).sort((a, b) => b[1].n - a[1].n)) { md.push(`| ${k} | ${v.n} | ${r1(v.sum)} | ${r1(v.max)} | ${[...new Set(v.days)].slice(0, 25).join(',')}${new Set(v.days).size > 25 ? '…' : ''} |`); R.over100[k] = { n: v.n, sum: r1(v.sum), max: r1(v.max), nDays: new Set(v.days).size }; }
// 큰 조각(>100 ms 한 번)
const bigJobs = J.filter((j) => post(j) && j.ms > 100), bj = {};
for (const j of bigJobs) { bj[j.nm] = bj[j.nm] || { n: 0, max: 0 }; bj[j.nm].n++; bj[j.nm].max = Math.max(bj[j.nm].max, j.ms); }
md.push('\n조각 하나(한 번 불림)가 100 ms 넘은 수: ' + Object.entries(bj).map(([k, v]) => `${k} ${v.n}회(최대 ${r1(v.max)})`).join(' · ') + '\n');
R.bigJobs = bj;
// (c) 속 함수별 합 · 단위당
const F = new Map();
for (const j of J.filter(post)) for (const f of (j.fx || [])) {
  let e = F.get(f.n); if (!e) { e = { loc: f.loc, slices: {}, calls: 0, ms: 0, self: 0, max: 0, w: {}, pts: [] }; F.set(f.n, e); }
  e.calls += f.calls; e.ms += f.ms; e.self += f.self; e.max = Math.max(e.max, f.max); e.slices[j.nm] = (e.slices[j.nm] || 0) + f.self;
  for (const k of Object.keys(f.w || {})) e.w[k] = (e.w[k] || 0) + f.w[k];
  e.pts.push([f.self, f.w || {}]);
}
const corr = (xs, ys) => { const n = xs.length; if (n < 3) return null; const mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n; let sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; syy += (ys[i] - my) ** 2; } return sxx && syy ? sxy / Math.sqrt(sxx * syy) : null; };
md.push('\n## (c) 속 함수 — 조각 한 번이 30 ms 넘은 기록(`job` 줄)에서 모은 합 · 단위당 ms\n');
md.push('(합은 30 ms 넘은 조각 기록만 — 작은 조각은 안 센다. 단위 = 그 함수가 낸 일 양 가운데 가장 큰 쪽. 상관 = 조각 기록마다 (self ms, 일 양) 피어슨)\n');
md.push('| 함수 · 파일:줄 | 조각 | 기록 수 | 부름 | self 합 ms | 통 합 ms | 최대 한 부름 ms | 일 양(합) | ms/단위 | 상관 r |\n|---|---|---|---|---|---|---|---|---|---|');
R.inner = [];
for (const [n, e] of [...F.entries()].sort((a, b) => b[1].self - a[1].self).slice(0, 14)) {
  const wk = Object.entries(e.w).filter(([k]) => !/^y_|^steps$/.test(k)).sort((a, b) => b[1] - a[1]);
  const unit = wk.length ? wk[0][0] : 'calls', units = wk.length ? wk[0][1] : e.calls;
  const r = corr(e.pts.map((p) => p[0]), e.pts.map((p) => (p[1][unit] != null ? p[1][unit] : 0)));
  const sl = Object.entries(e.slices).sort((a, b) => b[1] - a[1])[0][0];
  md.push(`| ${n} · ${e.loc} | ${sl} | ${e.pts.length} | ${e.calls} | ${r1(e.self)} | ${r1(e.ms)} | ${r1(e.max)} | ${wtxt(e.w)} | ${units ? (e.self / units).toFixed(3) : '-'} /${unit} | ${r == null ? '-' : r.toFixed(2)} |`);
  R.inner.push({ n, loc: e.loc, slice: sl, records: e.pts.length, calls: e.calls, self: r1(e.self), ms: r1(e.ms), max: r1(e.max), w: e.w, unit, msPerUnit: units ? e.self / units : null, r });
}
// 날별 조각 합(큰 조각 3 이름)
const perDay = {};
for (const j of J.filter(post)) { perDay[j.d] = perDay[j.d] || {}; perDay[j.d][j.nm] = (perDay[j.d][j.nm] || 0) + j.ms; }
R.perDaySlice = perDay;
md.push('\n## (d) 마을 수 · 인구(날 줄)\n');
const dd = DAY.filter((d) => d.d % 10 === 0 || d.d === maxDay).map((d) => `날 ${d.d}: 마을 ${d.vil} · 인구 ${d.pop}`);
md.push(dd.join(' · ') + '\n');
fs.writeFileSync(path.join(OUT, 'b-table.md'), md.join('\n') + '\n');
fs.writeFileSync(path.join(OUT, 'b-table.json'), JSON.stringify(R, null, 1));
console.log('ticks>100', o100, 'top1', top[0] ? r1(top[0].ms) : null, 'jobs', J.length);
