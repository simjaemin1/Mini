#!/usr/bin/env node
// T2484 — node tab84.js <철>=<T2476 판 폴더>,<새 판 1>[,<새 판 2>] … : 두 판 돌린 철은 두 수를 나란히("앞 → 하나 / 둘")
//   ① 카드 표 ② 멈춤 갈래 분(tab62.js 의 가름 그대로) ③ 새 칸이 선 수와 때(「먼저 하기」 · 이웃 광석 · 「요사이 많이 낚아」) ④ 찌 기다린 분
'use strict';
const fs = require('fs'), path = require('path'), W = require('../../server/weights.js'), M = (s) => s == null ? '없음' : (s / 60).toFixed(1), row = (a) => console.log('| ' + a.join(' | ') + ' |'), head = (a) => { row(a); row(a.map(() => '---')); };
const rd = (d) => fs.existsSync(d + '/run.json') ? JSON.parse(fs.readFileSync(d + '/run.json')).guests : fs.readdirSync(d).filter((f) => /^part-/.test(f)).map((f) => JSON.parse(fs.readFileSync(d + '/' + f)));
const cut = (f, re) => { const l = fs.readFileSync(path.join(__dirname, f), 'utf8').split('\n').filter((x) => re.test(x)); if (l.length !== 1) throw new Error(f + ' 줄 ' + l.length); return l[0]; };
// tab76.js 의 q(손님 한 줄)와 그 도움 상수를 그대로 가져온다
const s76 = fs.readFileSync(path.join(__dirname, '../T2476_2026-12-30/tab76.js'), 'utf8'), q = new Function('W', 'M', s76.slice(s76.indexOf('const KO ='), s76.indexOf('const G = []')) + 'return q;')(W, M);
const s62 = fs.readFileSync(path.join(__dirname, '../T2462_2026-12-30/tab62.js'), 'utf8').replace(/^#!.*\n/, ''), cat = new Function('require', '__dirname', 'process', 'console', s62 + '\nreturn { B, S: typeof cut === "undefined" ? null : cut };')(require, path.join(__dirname, '../T2462_2026-12-30'), { argv: ['', ''] }, { log() {} });
const segs = (r) => (r.segs || []).filter((s) => s.dur > 0), of = (s) => (cat.B.find((b) => b[1](s)) || ['그 밖'])[0];
const G = []; for (const a of process.argv.slice(2)) { const [s, p] = a.split('='), D = p.split(',').map(rd); for (const x of D[0]) { const R = D.map((g) => g.find((z) => z.vname === x.vname)); if (R.every(Boolean)) G.push({ s, v: x.vname, R, Q: R.map(q) }); } }
const J = (g, f) => { const x = g.R.map((r, i) => f(r, g.Q[i])); return x[0] + ' → ' + x.slice(1).join(' / '); };
head(['철', '마을', '첫 부탁 채움', '집터', '움집 끝', '낮은 허기(언제)', '쓰러짐', '큰 물고기 낚음 ÷ 묾', '쏘가리 · 누치', '짐 덜기 분', '삯으로 받은 가장 무거운 짐']); for (const g of G) row([g.s, g.v, ...['ask', 'lot', 'hut', 'lo', 'down', 'big', 'mid', 'dump', 'pay'].map((k) => J(g, (r, y) => y[k]))]);
console.log('\n집: ' + [...new Set(G.map((g) => g.s))].map((s) => { const K = G.filter((g) => g.s === s); return `${s} ${K[0].R.map((_, i) => K.filter((g) => g.Q[i].hut !== '없음').length).map((n, i) => (i === 1 ? '→ ' : i > 1 ? '/ ' : '') + n).join(' ')} ÷ ${K.length}`; }).join(' · ') + '\n');
head(['철', '마을', '허기 30 밑 분', '걸음 0.5배 밑 분', '가장 무거운 짐 kg', '낚음 ÷ 입질', '화면 오류', '글 어긋남 ÷ 타']); for (const g of G) row([g.s, g.v, ...['low', 'slow', 'kg', 'all', 'err'].map((k) => J(g, (r, y) => y[k])), J(g, (r) => `${r.cmp.bad}/${r.cmp.taps}`)]);
console.log('\n찌가 문 뒤 보인 때 가운데 ms: ' + [...new Set(G.map((g) => g.s))].map((s) => { const K = G.filter((g) => g.s === s); return s + ' ' + K[0].R.map((_, i) => { const x = K.flatMap((g) => g.Q[i].seen).sort((a, b) => a - b); return x.length ? x[x.length >> 1] : '—'; }).join(' · '); }).join(' / ') + '\n\n## 멈춤 갈래 분\n');
head(['갈래', ...G.map((g) => g.s[0] + ' ' + g.v)]); for (const [n] of cat.B.concat(cat.B.some((b) => b[0] === '그 밖') ? [] : [['그 밖']])) row([n, ...G.map((g) => J(g, (r) => M(segs(r).filter((s) => of(s) === n).reduce((a, s) => a + s.dur, 0))))]);
// 철마다 셋 합 · 집 짓기 앞 몫(괄호)
console.log('\n## 멈춤 갈래 — 철마다 세 손님 합(괄호는 움집을 다 짓기 앞의 분)\n'); const SS = [...new Set(G.map((g) => g.s))], num = (r, n, pre) => segs(r).filter((s) => of(s) === n && (!pre || r.ms['움집'] == null || s.start < r.ms['움집'])).reduce((a, s) => a + s.dur, 0);
head(['갈래', ...SS, '네 철(두 판 돌린 철은 가운데)']); for (const [n] of cat.B) { const S = SS.map((s) => { const K = G.filter((g) => g.s === s); return K[0].R.map((_, i) => [0, 1].map((p) => K.reduce((a, g) => a + num(g.R[i], n, p), 0))); }), c = (x) => `${M(x[0])}(${M(x[1])})`, avg = (l) => [0, 1].map((p) => l.reduce((a, x) => a + x[p], 0) / l.length), add = (l) => [0, 1].map((p) => l.reduce((a, x) => a + x[p], 0)); row([n, ...S.map((x) => c(x[0]) + ' → ' + x.slice(1).map(c).join(' / ')), c(add(S.map((x) => x[0]))) + ' → ' + c(add(S.map((x) => avg(x.slice(1)))))]); }
console.log('\n## 새 칸이 선 수와 때(새 판만 · 분)\n'); head(['철', '마을', '판', '「먼저 하기」(배 · 물은 그다음에)', '이웃 광석 부탁', '「요사이 많이 낚아」 번 · 분']);
const run = (S, f) => { const o = []; let l = null; for (const s of S) { if (f(s)) { if (l && s.start - l.b < 20) l.b = s.start + s.dur; else o.push(l = { a: s.start, b: s.start + s.dur, s }); } } return o; };
for (const g of G) g.R.forEach((r, i) => { if (!i) return; const S = segs(r), T = (f) => { const o = run(S, f); return o.length ? `${o.length}번 · ${M(o.reduce((a, x) => a + x.b - x.a, 0))}분(${o.slice(0, 5).map((x) => M(x.a) + ' ' + x.s.item).join(', ')}${o.length > 5 ? ' …' : ''})` : '0'; };
  row([g.s, g.v, i, T((s) => /그다음에 (채워도|마셔도) 늦지/.test(s.guide)), T((s) => /둘레에서 캐서 들고 갑니다/.test(s.guide)), T((s) => /요사이 많이 낚아/.test(s.guide))]); });
// 찌 기다린 분 — T2464 waits.js 를 손님마다 부른다
console.log('\n## 찌 기다린 분(새 판만)\n'); const os = require('os'), cp = require('child_process'); let first = true;
for (const g of G) g.R.forEach((r, i) => { if (!i || !(r.fish && r.fish.bites.length)) return; const d = fs.mkdtempSync(path.join(os.tmpdir(), 'w84-')); fs.writeFileSync(d + '/run.json', JSON.stringify({ guests: [r] })); const o = cp.execFileSync('node', [path.join(__dirname, '../T2470_2026-12-30/waits.js'), `${g.s} ${g.v} ${i}=${d}`], { encoding: 'utf8' }).trim().split('\n'); console.log((first ? o : o.slice(2)).join('\n')); first = false; fs.rmSync(d, { recursive: true }); });
