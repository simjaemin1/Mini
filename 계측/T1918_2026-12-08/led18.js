// T1918 장부 표: node led18.js <a.jsonl> <b.jsonl> [d0 d1] — 열흘 덩이 · 처음 갈린 날 · 곳간 0 날
const fs = require('fs');
const rd = (f) => fs.readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const [A, B] = [rd(process.argv[2]), rd(process.argv[3])];
const d0 = +(process.argv[4] || 150), d1 = +(process.argv[5] || 320);
const full = (R) => { const m = new Map(); for (const r of R) if (r.d != null && !r.slim && r.st) m.set(r.d, r); return m; };
const slim = (R) => { const m = new Map(); for (const r of R) if (r.d != null && (r.slim || r.st)) m.set(r.d, r.slim ? r : { d: r.d, N: r.N, g: r.st[8] }); return m; };
const FA = full(A), FB = full(B), SA = slim(A), SB = slim(B);
// 처음 갈린 날 · 칸(전 판 — 빈 칸 N · g 먼저, 장부 칸은 창 안)
let first = null;
for (let d = 1; d <= 800 && !first; d++) { const a = SA.get(d), b = SB.get(d); if (!a || !b) continue; if (a.N !== b.N) first = [d, 'N', a.N, b.N]; else if (Math.abs(a.g - b.g) > 0.005) first = [d, '곳간 식량', a.g, b.g]; }
console.log('처음 갈림(어촌9):', JSON.stringify(first));
// 창 안 처음 갈린 장부 칸
const zero = (S) => { let n = 0, f = null; for (const [d, r] of S) if (r.g < 1) { n++; if (f == null || d < f) f = d; } return [n, f]; };
console.log('곳간 0(<1) 날 · 첫 날: 끔', zero(SA), ' ⓓ', zero(SB));
const sum = (R, a, b, fn) => { let s = 0; for (let d = a; d < b; d++) { const r = R.get(d); if (r) s += fn(r); } return s; };
const S = (k) => (r) => (r[k] ? Object.values(r[k]).reduce((x, y) => x + y, 0) : 0);
const st = (i, j) => (r) => (r.st[j] - r.st[i]);
const trOut = (r) => { let s = 0; for (const t of r.trade || []) { if (t.from === '어촌9' && t.sent) s += t.sent[2]; } return s; };
const trIn = (r) => { let s = 0; for (const t of r.trade || []) { if (t.to === '어촌9' && t.sent) s += t.sent[2]; if (t.from === '어촌9' && t.bought) s += 0; } return s; };
const rows = ['| 덩이 | 팔 | N | 농 · 어 · 채 · 사냥 / 그 밖 | 곳간 끝(날치) | 생산 곡 · 어 · 고기 · 채 | 먹음 | econ 틱 그 밖 | 생계 · 썩음 | 머리(닿음 · 장) | 교역(떠남) | 캐러밴(돌아옴) | 값 곡 ÷ 중앙 |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|'];
for (let a = d0; a < d1; a += 10) {
  for (const [nm, R] of [['끔', FA], ['ⓓ', FB]]) {
    const L = R.get(a + 9) || R.get(a); if (!L) continue;
    const P = { grain: 0, fish: 0, meat: 0, forage: 0 }; let eat = 0, oth = 0, sd = 0, hd = 0, tr = 0, cv = 0, pf = 0, pm = 0, n = 0;
    for (let d = a; d < a + 10; d++) { const r = R.get(d); if (!r) continue; n++;
      for (const k in P) P[k] += r.prod[k] || 0; eat += S('eat')(r);
      oth += (r.st[2] - r.st[1]) - S('prod')(r) + S('eat')(r); sd += r.st[4] - r.st[2]; hd += r.st[1] - r.st[0]; tr += r.st[6] - r.st[5]; cv += r.st[7] - r.st[6]; pf += r.pF || 0; pm += r.pMed || 0; }
    const j = L.jobs, other = L.N - j.farmer - j.fisher - j.forager - j.hunter;
    const f = (x) => Math.round(x);
    rows.push(`| ${a}–${a + 9} | ${nm} | ${L.N} | ${j.farmer} · ${j.fisher} · ${j.forager} · ${j.hunter} / ${other} | ${f(L.st[8])} (${L.fdays}) | ${f(P.grain)} · ${f(P.fish)} · ${f(P.meat)} · ${f(P.forage)} | ${f(-eat)} | ${f(oth)} | ${f(sd)} | ${f(hd)} | ${f(tr)} | ${f(cv)} | ${(pf / n).toFixed(2)} ÷ ${(pm / n).toFixed(2)} |`);
  }
}
console.log(rows.join('\n'));
// 팔려 나감 누구에게(창 안 합)
const who = (R) => { const m = {}; for (const [d, r] of R) if (d >= d0 && d < d1) for (const t of r.trade || []) { const k = t.from === '어촌9' ? '→' + t.to : '←' + t.from; const x = m[k] || (m[k] = { n: 0, sent: 0, got: 0, items: {} }); x.n++; if (t.sent) { x.sent += t.sent[2]; x.items[t.sent[0]] = (x.items[t.sent[0]] || 0) + t.sent[2]; } if (t.bought) x.got += t.bought[2]; } return Object.entries(m).sort((p, q) => q[1].sent - p[1].sent).slice(0, 8).map(([k, x]) => `${k} ${x.n}번 보냄 ${Math.round(x.sent)} 받음 ${Math.round(x.got)} [${Object.entries(x.items).map(([i, q]) => i + ' ' + Math.round(q)).join(', ')}]`); };
console.log('끔 교역:', who(FA).join(' | ')); console.log('ⓓ 교역:', who(FB).join(' | '));
