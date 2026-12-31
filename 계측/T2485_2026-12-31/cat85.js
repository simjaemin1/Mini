// [T2485] node cat85.js <판 폴더…> — 50 ms 넘은 멈춤(틱 머리 → 다음 틱 머리)을 때로 가름: ㉮ 열둘이 들어오는 동안(접속 하나마다 받은 때 → 3초) · ㉯ 늦게 온 손님 저마다 3초 · ㉰ 날 바뀜(첫 조각 목록 → 꼬리 끝) · 평소
//   갈래 = cat80 의 표 + 세분. V=1 이면 때마다 가장 긴 멈춤 다섯의 줄기. LIM 기본 50
'use strict';
const fs = require('fs'), path = require('path'), LIM = +(process.env.LIM || 50), V = process.env.V === '1';
const C = eval(/const C = (\[\[[\s\S]*?\]\]);/.exec(fs.readFileSync(path.join(__dirname, '..', 'T2480_2026-12-31', 'cat80.js'), 'utf8'))[1]);
C.splice(1, 0, ['하루 마감 조각', /_drainTickJobs/]);
const lab = (S) => { for (const [n, r] of C) if (r.test(S)) return n; return '그 밖'; };
for (const d of process.argv.slice(2)) {
  const K = JSON.parse(fs.readFileSync(d + '/tick80.json')), has = fs.existsSync(d + '/prof.json'), con = K.M.filter((m) => m[1] === 'conn'), day = K.M.filter((m) => m[1] === 'day');
  const late = con.filter((c) => c[0] - K.t0 > 75e6), day0 = (day.find((m) => m[0] > K.t0) || [Infinity])[0], day1 = ((day.filter((m) => m[2] === 'end').pop()) || [Infinity])[0];
  const wh = (t) => { if (t >= day0 - 5e4 && t < day1 + 1e5) return '㉰ 날 바뀜'; if (late.some((c) => t >= c[0] - 6e4 && t < c[0] + 3e6)) return '㉯ 늦은 손님'; if (t - K.t0 < 63e6) return con.some((c) => t >= c[0] - 6e4 && t < c[0] + 3e6) ? '㉮ 접속 3초' : '㉮ 사이'; return '평소'; };
  const N = new Map(); let P = null, B = []; if (has) { P = JSON.parse(fs.readFileSync(d + '/prof.json')); for (const n of P.nodes) N.set(n.id, n); for (const n of P.nodes) for (const c of n.children || []) N.get(c).up = n;
    for (const n of P.nodes) { const S = []; for (let m = n; m && m.callFrame.functionName !== '(root)'; m = m.up) S.push(`${m.callFrame.functionName || '()'} ${m.callFrame.url.split('/').pop()}:${m.callFrame.lineNumber + 1}`); n.S = S.reverse(); n.L = lab(n.S.join(' > ')); } let t = P.startTime; B = P.timeDeltas.map((x) => (t += x)); }
  console.log(`\n## ${path.basename(d)} — 접속 ${con.length} · 날 바뀜 ${((day0 - K.t0) / 1e6).toFixed(0)} ~ ${((day1 - K.t0) / 1e6).toFixed(0)}초`);
  const W = {}; let j = 0;
  for (let i = 0; i + 1 < K.T.length; i++) { const a = K.T[i][0], b = K.T[i + 1][0], ms = (b - a) / 1e3, k = wh(a), w = (W[k] = W[k] || { s: 0, g: [], by: {}, n: 0 }); w.s += ms / 1e3; if (ms <= LIM) continue; w.n++; const g = { a, ms, by: {}, st: {} }; w.g.push(g);
    while (j < B.length && B[j] < a) j++; let p = a; for (let q = j; q < B.length && B[q] < b; q++) { const n = N.get(P.samples[q]), dt = (B[q] - p) / 1e3; p = B[q]; g.by[n.L] = (g.by[n.L] || 0) + dt; const s = n.S.filter((x) => /\.js:\d/.test(x) && !/node:/.test(x) || /garbage/.test(x)).slice(0, +(process.env.DEP || 7)).join(' > '); g.st[s] = (g.st[s] || 0) + dt; }
    for (const L in g.by) { const o = (w.by[L] = w.by[L] || { ms: 0, less: 0, max: 0 }); o.ms += g.by[L]; o.max = Math.max(o.max, g.by[L]); if (ms - g.by[L] <= LIM) o.less++; } }
  for (const k of Object.keys(W).sort()) { const w = W[k], tot = Object.values(w.by).reduce((a, o) => a + o.ms, 0); w.g.sort((a, b) => b.ms - a.ms);
    console.log(`\n### ${k}: ${w.s.toFixed(0)}초 · 50 넘은 멈춤 ${w.n}(분마다 ${(w.n / w.s * 60).toFixed(1)}) · 가장 긴 것 ${w.g.slice(0, 5).map((g) => g.ms.toFixed(0)).join(' ')}`);
    for (const [L, o] of Object.entries(w.by).sort((a, b) => b[1].ms - a[1].ms).slice(0, 11)) console.log(`  ${L}: ${o.ms.toFixed(0)} ms(${(o.ms / tot * 100).toFixed(0)}%) · 최대 ${o.max.toFixed(0)} · 없으면 ${o.less}`);
    if (V) for (const g of w.g.slice(0, 5)) { console.log(`   -- ${((g.a - K.t0) / 1e6).toFixed(1)}초 ${g.ms.toFixed(0)} ms`); for (const [s, v] of Object.entries(g.st).sort((a, b) => b[1] - a[1]).slice(0, 7)) console.log(`      ${v.toFixed(0)} ${s}`); } }
  const J = {}; for (const [t, us, n] of K.J) { const o = (J[n] = J[n] || { n: 0, ms: 0, max: 0 }); o.n++; o.ms += us / 1e3; o.max = Math.max(o.max, us / 1e3); }
  console.log('\n하루 조각(2 ms 넘은 것): ' + Object.entries(J).sort((a, b) => b[1].max - a[1].max).slice(0, 14).map(([n, o]) => `${n} ${o.n}번 최대 ${o.max.toFixed(0)} 모두 ${o.ms.toFixed(0)}`).join(' · '));
  { const q = (k) => { const L = K.M.filter((m) => m[1] === k).map((m) => +m[2]).sort((a, b) => a - b); return L.length ? `${L.length}번 가운데 ${L[L.length >> 1]} · 최대 ${L[L.length - 1]} · 모두 ${L.reduce((a, b) => a + b, 0).toFixed(0)}` : '-'; }; console.log(`시작 화면 답 ms: ${q('start')}\n접속 때 청크 켜기 ms: ${q('chunk')}`); }
  const we = K.M.filter((m) => m[1] === 'welcome').map((m) => { const c = con.find((c) => c[2] === m[2].split(' ')[0]); return c ? Math.round((m[0] - c[0]) / 1e3) : null; }); console.log('접속 받음 → welcome ms: ' + we.join(' '));
  try { const R = fs.readFileSync(d + '/stdout.log', 'utf8').match(/@@in .*/g).map((x) => x.split(' ').pop()); console.log('누름 → 세계 안 ms: ' + R.join(' ')); } catch (e) {}
}
