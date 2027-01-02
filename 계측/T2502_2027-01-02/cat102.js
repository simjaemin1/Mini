#!/usr/bin/env node
// T2502 — node cat102.js <철>:<앞|새|…>=<판 폴더>[,<판 폴더>…] … (이름은 둘까지 나란히)
//   ① 멈춤 갈래(T2462 tab62 의 가름 그대로) — 철마다 세 마을 합 · 괄호는 움집 앞 · 판 여럿은 " / "(임업2 는 앞 바퀴에 없어 합에서 빼고 따로 줄)
//   ② 집을 지은 뒤 한 일 — 손님마다 · 집 뒤 남은 분을 쉬기 · 이웃 부탁(오가기 + 재료) · 광석 · 먹기 · 물 · 마을 짓기 보태기 · 짐 · 그 밖으로 + 그 사이 낸 부탁 수 · 걸은 몫(자리가 바뀐 2.5초 몫)
'use strict';
const fs = require('fs'), path = require('path'), M = (s) => (s / 60).toFixed(1), row = (a) => console.log('| ' + a.join(' | ') + ' |'), head = (a) => { row(a); row(a.map(() => '---')); };
const P = path.join(__dirname, '../T2462_2026-12-30'), s62 = fs.readFileSync(P + '/tab62.js', 'utf8').replace(/^#!.*\n/, ''), B = new Function('require', '__dirname', 'process', 'console', s62 + '\nreturn B;')(require, P, { argv: ['', ''] }, { log() {} });
const of = (s) => (B.find((b) => b[1](s)) || ['그 밖'])[0], NB = B.map((b) => b[0]), rd = (d) => fs.existsSync(d + '/run.json') ? JSON.parse(fs.readFileSync(d + '/run.json')).guests : [];
const A = process.argv.slice(2).map((a) => { const [k, p] = a.split('='), [s, n] = k.split(':'); return { s, n, R: p.split(',').map(rd) }; }), SS = [...new Set(A.map((x) => x.s))], NS = [...new Set(A.map((x) => x.n))];
const cat = (r, c, w) => r.segs.filter((s) => s.dur > 0 && of(s) === c && (w !== 1 || r.ms['움집'] == null || s.start < r.ms['움집']) && (w !== 2 || (r.ms['움집'] != null && s.start >= r.ms['움집']))).reduce((a, s) => a + s.dur, 0);
const tot = (x, c, f) => x ? x.R.map((g) => { const L = g.filter(f); return [L.reduce((a, r) => a + cat(r, c), 0), L.reduce((a, r) => a + cat(r, c, 1), 0)]; }) : [], sh = (t) => t.map((q) => `${M(q[0])}(${M(q[1])})`).join(' / ') || '—', avg = (t) => t.length ? [0, 1].map((i) => t.reduce((a, q) => a + q[i], 0) / t.length) : [0, 0];
const base = (r) => r.vname !== '임업2';
console.log('## ① 멈춤 갈래(분)\n'); head(['갈래', ...SS, '네 철(여러 판은 평균)']);
for (const c of [...new Set(NB)]) { const all = NS.map(() => [0, 0]); const cells = SS.map((s) => NS.map((n, i) => { const t = tot(A.find((x) => x.s === s && x.n === n), c, base); const a = avg(t); all[i][0] += a[0]; all[i][1] += a[1]; return sh(t); }).join(' → ')); row([c, ...cells, all.map((q) => `${M(q[0])}(${M(q[1])})`).join(' → ')]); }
for (const x of A) { const t = x.R.flatMap((g) => g.filter((r) => !base(r))); if (t.length) console.log(`\n${x.s} ${x.n} 임업2(따로): ` + [...new Set(NB)].map((c) => [c, t.map((r) => `${M(cat(r, c))}(${M(cat(r, c, 1))})`).join(' / ')]).filter((q) => /[1-9]/.test(q[1])).map((q) => q.join(' ')).join(' · ')); }
const GR = [['쉬기', /^쉬어/], ['이웃 부탁', /^이웃/], ['광석', /^광석/], ['먹기', /^낚아|^불 곁/], ['물', /^물$/], ['마을 짓기 보태기', /^마을 짓기/], ['짐 덜기 · 가져오기', /^짐/], ['그 밖', /./]], gr = (c) => GR.find((g) => g[1].test(c))[0];
console.log('\n## ② 집을 지은 뒤 한 일(분)\n'); head(['철', '판', '마을', '움집 끝', '집 뒤 분', ...GR.map((g) => g[0]), '낸 부탁(제 마을 · 이웃)', '그 밖에 든 칸']); const Z = {};
for (const x of A) x.R.forEach((g, i) => { for (const r of g) { const h = r.ms['움집']; if (h == null) continue; const o = {}, oth = {}; let t = 0; for (const s of r.segs) { if (!(s.dur > 0) || s.start + s.dur <= h) continue; const d = Math.min(s.dur, s.start + s.dur - h), k = gr(of(s)); o[k] = (o[k] || 0) + d; t += d; if (k === '그 밖') oth[s.item] = (oth[s.item] || 0) + d; }
  const gv = r.notices.filter((n) => n[0] > h).map((n) => /^(\S+?)에 .+바쳤습니다/.exec(n[1])).filter(Boolean).map((m) => m[1]), z = Z[x.n + '|' + x.s] = Z[x.n + '|' + x.s] || { n: 0, t: 0, o: {}, g: [0, 0] }; z.n++; z.t += t; for (const k in o) z.o[k] = (z.o[k] || 0) + o[k]; const own = gv.filter((v) => v === r.vname).length; z.g[0] += own; z.g[1] += gv.length - own;
  row([x.s, x.n + (x.R.length > 1 ? ' ' + (i + 1) : ''), r.vname, M(h), M(t), ...GR.map((g) => M(o[g[0]] || 0)), `${own} · ${gv.length - own}`, Object.entries(oth).sort((a, b) => b[1] - a[1]).slice(0, 2).map((q) => `${q[0]} ${M(q[1])}`).join(' · ') || '—']); } });
console.log(''); head(['판', '철', '집 지은 손님 · 판', '집 뒤 분 합', ...GR.map((g) => g[0] + ' %'), '낸 부탁(제 마을 · 이웃)']); for (const k in Z) { const z = Z[k]; row([...k.split('|'), z.n, M(z.t), ...GR.map((g) => Math.round(100 * (z.o[g[0]] || 0) / (z.t || 1))), z.g.join(' · ')]); }
