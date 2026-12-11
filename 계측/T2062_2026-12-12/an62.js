// T2062 분석: node an62.js <out 폴더>
const fs = require('fs'), path = require('path'); const DIR = process.argv[2] || 'out';
const rd = (tag, ext) => { const f = fs.readdirSync(DIR).find((x) => x.startsWith(tag + '.' + ext + '.')); return f ? JSON.parse(fs.readFileSync(path.join(DIR, f))) : null; };
const sbc = (tag) => { try { return JSON.parse(fs.readFileSync(path.join(DIR, 'sbc', tag, 'sbc-' + tag.split('-').pop() + '.json'))); } catch (e) { return null; } };
const kind = (n) => n.replace(/[0-9]+$/, ''); const med = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
const fx = (x, d = 1) => x == null ? '–' : (+x).toFixed(d);
const mode = process.argv[3] || 'all';
// ── 표 1: 되팖(미설정 판 u-1020)
if (mode === 'all' || mode === 'rx') { const RX = rd('u-1020', 'rx'); if (RX) {
  const out = []; // [날, 판 마을 vi, 산 마을 vi, 누구 캐러밴, 나무 양, 대가]
  for (const [d, F, T, g1, dg, g2, ga2, rr, q, cost] of RX.ROWS) {
    if (rr === 'wood' && T[2] === 1 && q > 0) out.push({ d, s: T, b: F, who: F[0] + '(산 쪽)', w: q, pay: `값 ${fx(cost, 0)}(실어 온 ${g1} ${fx(dg)} 판 돈)`, how: 'ret' });
    if (g1 === 'wood' && F[2] === 1 && dg > 0) out.push({ d, s: F, b: T, who: F[0] + '(판 쪽)', w: dg, pay: rr ? `${rr} ${fx(q)}` : '빈 수레', how: 'give', rr });
    if (g2 === 'wood' && F[2] === 1 && ga2 > 0) out.push({ d, s: F, b: T, who: F[0] + '(판 쪽 둘째 짐)', w: ga2, pay: rr ? `${rr} ${fx(q)}` : '빈 수레', how: 'give', rr });
  }
  const W = out.reduce((t, x) => t + x.w, 0); const by = (f) => { const m = {}; for (const x of out) { const k = f(x); m[k] = (m[k] || 0) + x.w; } return Object.entries(m).sort((a, b) => b[1] - a[1]); };
  const sh = (f) => (out.filter(f).reduce((t, x) => t + x.w, 0) / W * 100).toFixed(0) + ' %';
  console.log(`## 1. 집 문 닫힌 마을이 내보낸 나무(미설정 1020 · 정산 줄 ${RX.ROWS.length} 가운데 · 훅 ${RX.SUB})\n`);
  console.log(`건수 ${out.length} · 나무 ${W.toFixed(0)} · 길: 찾아온 상인에게 팖 ${sh((x) => x.how === 'ret')} · 제 캐러밴이 실어 감 ${sh((x) => x.how === 'give')}`);
  console.log(`받은 마을이 판 마을보다 큼 ${sh((x) => x.b[1] > x.s[1])} · 받은 마을 곳간 나무 < 1 ${sh((x) => x.b[4] < 1)} · 받은 마을 문 열림 ${sh((x) => x.b[2] === 0)} · 받은 마을 값 > 판 마을 값 ${sh((x) => x.b[3] != null && x.s[3] != null && x.b[3] > x.s[3])}`);
  console.log(`판 마을 사람 가운데 ${med(out.map((x) => x.s[1]))} · 값 가운데 ${fx(med(out.map((x) => x.s[3]).filter((x) => x != null)))} ↔ 받은 마을 사람 가운데 ${med(out.map((x) => x.b[1]))} · 값 가운데 ${fx(med(out.map((x) => x.b[3]).filter((x) => x != null)))}`);
  console.log(`받은 마을 갈래: ${by((x) => kind(x.b[0])).map(([k, v]) => `${k} ${(v / W * 100).toFixed(0)} %`).join(' · ')}`);
  console.log(`판 마을 갈래: ${by((x) => kind(x.s[0])).map(([k, v]) => `${k} ${(v / W * 100).toFixed(0)} %`).join(' · ')}`);
  console.log(`제 캐러밴이 실어 간 나무의 대가(되사 온 짐): ${by((x) => x.how === 'give' ? (x.rr || '빈') : '—').filter(([k]) => k !== '—').map(([k, v]) => `${k} ${v.toFixed(0)}`).join(' · ')}`);
  console.log(`날 갈래: ${by((x) => (Math.floor(x.d / 100) * 100) + '~').map(([k, v]) => `${k} ${v.toFixed(0)}`).join(' · ')}`);
  console.log(`판 마을 위 다섯: ${by((x) => x.s[0]).slice(0, 5).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(' · ')}`);
  console.log(`받은 마을 위 다섯: ${by((x) => x.b[0]).slice(0, 5).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(' · ')}`);
  console.log('\n큰 것 30 건(나무 양 순): 날 · 판 마을(사람 · 나무 값 · 곳간) · 받은 마을(사람 · 값 · 곳간 · 문) · 누구 캐러밴 · 대가 · 나무\n\n| 날 | 판 마을 | 사람 | 값 | 곳간 | 받은 마을 | 사람 | 값 | 곳간 | 문 | 캐러밴 | 대가 | 나무 |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const x of [...out].sort((a, b) => b.w - a.w).slice(0, 30)) console.log(`| ${x.d} | ${x.s[0]} | ${x.s[1]} | ${fx(x.s[3])} | ${fx(x.s[4])} | ${x.b[0]} | ${x.b[1]} | ${fx(x.b[3])} | ${fx(x.b[4])} | ${x.b[2] ? '닫힘' : '열림'} | ${x.who} | ${x.pay} | ${fx(x.w)} |`);
  fs.writeFileSync(path.join(DIR, 'rx-rows.json'), JSON.stringify(out));
} }
// ── 표 2: 판별 수
if (mode === 'all' || mode === 'runs') {
  const cat = (s) => /economy-sim\.js:74\d\d$/.test(s) && /:740[0-9]$/.test(s) ? '불' : null;
  const C = (s) => { const m = s.match(/(economy-sim(?:-v2)?\.js):(\d+)$/); if (!m) return '그밖'; const [f, n] = [m[1], +m[2]];
    if (f === 'economy-sim.js' && n >= 7395 && n <= 7415) return '불'; if (f === 'economy-sim.js' && n >= 7445 && n <= 7460) return '집';
    if (f === 'economy-sim-v2.js' && ((n >= 2200 && n <= 2215) || (n >= 2885 && n <= 2900))) return '되팖'; if (f === 'economy-sim-v2.js' && n >= 1265 && n <= 1280) return '생존 인출'; return null; };
  const tags = fs.readdirSync(DIR).filter((x) => /\.o59\./.test(x)).map((x) => x.split('.o59.')[0]);
  console.log('\n## 2. 판별 수\n\n| 판 | 사람 100 · 200 · 300 · 400 | 굶어 죽음 | 빈 | 덫 100 · 250 · 400 | 닫힌 마을-날 | 닫힌 마을 나감 몫(불 · 되팖 · 생존 · 집) | 지은 집(나무 ÷ 1.5) | 출생 | 세계 나무 짐 |\n|---|---|---|---|---|---|---|---|---|---|');
  const SITES = {};
  for (const tag of tags.sort()) { const O = rd(tag, 'o59'); const S = sbc(tag); if (!O) continue;
    const at = (d) => { const r = O.D.find((x) => x[0] === d) || O.D[O.D.length - 1]; return Object.values(r[1]).reduce((t, x) => t + x[0], 0); };
    const last = O.D[O.D.length - 1]; const empty = Object.values(last[1]).filter((x) => x[0] === 0).length;
    const tr = (d) => { const r = O.TRAP.find((x) => x[0] === d); return r ? r[1] : '–'; };
    let gd = 0, born = 0; const gc = {}, nd = {}; for (const [d, R] of O.D) for (const [n, x] of Object.entries(R)) { gd += x[3]; born += x[14]; if (d > 100) { gc[n] = (gc[n] || 0) + x[3]; nd[n] = (nd[n] || 0) + 1; } }
    const closed = Object.keys(gc).filter((n) => gc[n] / nd[n] >= 0.5);
    const A = { 불: 0, 되팖: 0, '생존 인출': 0, 집: 0, 그밖: 0 }; let houseW = 0;
    for (const [n, L] of Object.entries(O.LED || {})) for (const [s, [a, b]] of Object.entries(L)) { const c = C(s); SITES[s] = c; if (c === '집') houseW += b; if (closed.includes(n)) A[c || '그밖'] += b; }
    const tot = Object.values(A).reduce((t, x) => t + x, 0); const p = (k) => (A[k] / tot * 100).toFixed(0);
    const ww = O.WW.reduce((t, x) => t + x[1], 0);
    const fd = S ? S.eight.dead : '–', pop = S ? S.eight.pop : '–';
    console.log(`| ${tag} | ${at(100)} · ${at(200)} · ${at(300)} · ${pop}(관찰기 ${at(400)}) | ${fd} | ${S ? S.empty : empty} | ${tr(100)} · ${tr(250)} · ${tr(400)} | ${gd}(닫힌 마을 ${closed.length}) | ${p('불')} · ${p('되팖')} · ${p('생존 인출')} · ${p('집')} % | ${(houseW / 1.5).toFixed(0)} | ${born} | ${ww} |`);
  }
  // 덧붙임: 사람 하루 땔감(날 101~400 · 장부 불 줄 ÷ 사람-날) — 닫힌 마을 ↔ 열린 마을
  console.log('\n## 3. 덧붙임 — 하루 사람당 땔감(불 줄 나감 ÷ 사람-날 · 날 101 ~ 400 · 절반 넘게 닫힘 ↔ 절반 넘게 열림)\n\n| 판 | 닫힌 마을 | 열린 마을 |\n|---|---|---|');
  for (const tag of tags.sort()) { const O = rd(tag, 'o59'); if (!O) continue; const gc = {}, pd = {}, nd = {};
    for (const [d, R] of O.D) if (d > 100) for (const [n, x] of Object.entries(R)) { gc[n] = (gc[n] || 0) + x[3]; nd[n] = (nd[n] || 0) + 1; pd[n] = (pd[n] || 0) + x[0]; }
    const g = { c: [0, 0, 0], o: [0, 0, 0] }; for (const [n, L] of Object.entries(O.LED || {})) { const f = Object.entries(L).filter(([s]) => C(s) === '불').reduce((t, [, [a, b]]) => t + b, 0); const k = gc[n] / nd[n] >= 0.5 ? 'c' : 'o'; g[k][0] += f; g[k][1] += pd[n] || 0; g[k][2]++; }
    console.log(`| ${tag} | ${(g.c[0] / g.c[1]).toFixed(4)}(${g.c[2]} 곳) | ${(g.o[0] / g.o[1]).toFixed(4)}(${g.o[2]} 곳) |`); }
  console.log('\n장부 줄 갈래: ' + Object.entries(SITES).map(([s, c]) => `${s}=${c || '그밖'}`).join(' · '));
}
// ── 표 4: 판별 닫힌 마을 나무 내보냄(정산 훅)
if (mode === 'all' || mode === 'runs') { console.log('\n## 4. 판별 — 닫힌 마을이 내보낸 나무(정산 훅 · 판 · 받는 이 문)\n\n| 판 | 건수 | 나무 | 찾아온 상인에게 | 제 캐러밴 | 날 100 전 | 날 100 뒤 |\n|---|---|---|---|---|---|---|');
  for (const tag of fs.readdirSync(DIR).filter((x) => /\.rx\./.test(x)).map((x) => x.split('.rx.')[0]).sort()) { const RX = rd(tag, 'rx'); let n = 0, w = 0, r = 0, g = 0, e = 0, l = 0;
    for (const [d, F, T, g1, dg, g2, ga2, rr, q] of RX.ROWS) { const add = (x, k) => { n++; w += x; if (k) r += x; else g += x; if (d < 100) e += x; else l += x; };
      if (rr === 'wood' && T[2] === 1 && q > 0) add(q, 1); if (g1 === 'wood' && F[2] === 1 && dg > 0) add(dg, 0); if (g2 === 'wood' && F[2] === 1 && ga2 > 0) add(ga2, 0); }
    console.log(`| ${tag} | ${n} | ${w.toFixed(0)} | ${r.toFixed(0)} | ${g.toFixed(0)} | ${e.toFixed(0)} | ${l.toFixed(0)} |`); } }
