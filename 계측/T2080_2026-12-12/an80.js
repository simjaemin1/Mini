// an76.js 라벨=out76/<tag>[@sbc json] ... — T2076 세 시드 표 + 농촌 꼭대기 → 끝 표 (obs76 W 줄: [N, 집 상한, 집 문, K, 출생, 떠남 누계, 늙어 죽음 누계, 굶어 죽음 누계, 곳간 나무, 죽음 누계])
const fs = require('fs');
const ld = (p) => { const dir = p.slice(0, p.lastIndexOf('/')), t = p.slice(p.lastIndexOf('/') + 1); const f = fs.readdirSync(dir).find((x) => x.startsWith(t + '.o80.') && !x.endsWith('err')); return JSON.parse(fs.readFileSync(dir + '/' + f)); };
const sbcOf = (p) => { const dir = p.slice(0, p.lastIndexOf('/')), t = p.slice(p.lastIndexOf('/') + 1); const s = dir + '/sbc/' + t; const f = fs.readdirSync(s).find((x) => /^sbc-\d+\.json$/.test(x)); return JSON.parse(fs.readFileSync(s + '/' + f)); };
const fmt = (x) => x == null ? '–' : (typeof x === 'number' ? x.toLocaleString('en-US') : x);
const pct = (a, b) => b > 0 ? (100 * a / b).toFixed(0) + ' %' : '–';
const runs = process.argv.slice(2).map((a) => { const [l, p] = a.split('='); const O = ld(p); const S = sbcOf(p); return { l, D: O.D, S }; });
console.log('| 판 | 사람 날 100 / 365 / 400 | 출생 | 굶어 죽음 | 떠남 | 늙어 죽음 | 인구식 죽음(K 넘침 · 그 밖) | 빈 마을(끝 · 하루라도) | 소멸 | 집 덫 마을 날 100 · 250 · 400 | K 위에서 난 출생 몫 | 사람 > K 마을에서 떠난 몫 |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|');
const per = {};
for (const r of runs) {
  const D = r.D; const pop = (d) => { const x = D.find((q) => q[0] === d); return x ? Object.values(x[2]).reduce((a, w) => a + w[0], 0) : null; };
  let born = 0, bornAbove = 0, emig = 0, emigAbove = 0, everEmpty = new Set(); const trap = {}; const prev = {};
  for (const [d, , W] of D) { let tn = 0; for (const [n, w] of Object.entries(W)) { const p = prev[n];
      born += w[4]; if (p && p[3] != null && p[0] > p[3]) bornAbove += w[4];
      if (p) { const de = w[5] - p[5]; emig += de; if (p[3] != null && p[0] > p[3]) emigAbove += de; }
      if (w[0] === 0) everEmpty.add(n); if (w[0] > 0 && w[0] - w[1] >= 3 && w[8] < 1) tn++; prev[n] = w; }
    trap[d] = tn; }
  const L = D[D.length - 1][2]; let fd = 0, nat = 0, dead = 0, endEmpty = 0; for (const w of Object.values(L)) { fd += w[7]; nat += w[6]; dead += w[9]; if (w[0] === 0) endEmpty++; }
  const first = D[0][2]; let emig0 = 0; for (const w of Object.values(first)) emig0 += w[5]; emig += emig0;   // 날 1 몫
  const other = dead - fd - nat;
  per[r.l] = { D };
  console.log(`| ${r.l} | ${fmt(pop(100))} / ${fmt(pop(365))} / ${fmt(pop(400))} | ${fmt(born)} | ${fd} | ${fmt(emig)} | ${nat} | ${fmt(other)} | ${endEmpty} · ${everEmpty.size}${everEmpty.size ? '(' + [...everEmpty].join(' ') + ')' : ''} | ${r.S.dissolved} | ${trap[100] ?? '–'} · ${trap[250] ?? '–'} · ${trap[400] ?? '–'} | ${pct(bornAbove, born)} (${bornAbove}) | ${pct(emigAbove, emig)} (${emigAbove}) |`);
}
console.log('\n## 농촌 마을 꼭대기 → 끝 (내림 > 10 명만)\n');
console.log('| 판 | 마을 | 꼭대기(날) | 끝 | 내림 | 그 사이 굶어 죽음 | 떠남 | 늙어 죽음 | 인구식 죽음 | 출생 | 그 사이 사람 > K 날 |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|');
const tot = {};
for (const r of runs) { const D = r.D; const names = Object.keys(D[D.length - 1][2]).filter((n) => /^농촌/.test(n));
  const t = tot[r.l] = { drop: 0, fd: 0, emig: 0, nat: 0, other: 0, born: 0, n: 0 };
  for (const n of names) { let pk = -1, pd = 0, pi = 0; D.forEach(([d, , W], i) => { const w = W[n]; if (w && w[0] > pk) { pk = w[0]; pd = d; pi = i; } });
    const P = D[pi][2][n], E = D[D.length - 1][2][n]; const drop = pk - E[0]; if (drop <= 10) continue;
    let b = 0, ab = 0; for (let i = pi + 1; i < D.length; i++) { const w = D[i][2][n], p = D[i - 1][2][n]; b += w[4]; if (p[3] != null && p[0] > p[3]) ab++; }
    const fd = E[7] - P[7], em = E[5] - P[5], nat = E[6] - P[6], oth = (E[9] - P[9]) - fd - nat;
    Object.assign(t, { drop: t.drop + drop, fd: t.fd + fd, emig: t.emig + em, nat: t.nat + nat, other: t.other + oth, born: t.born + b, n: t.n + 1 });
    console.log(`| ${r.l} | ${n} | ${pk}(${pd}) | ${E[0]} | ${drop} | ${fd} | ${em} | ${nat} | ${oth} | ${b} | ${ab} |`); }
}
console.log('\n| 판 | 마을 수 | 내림 합 | 굶어 죽음 | 떠남 | 늙어 죽음 | 인구식 죽음 | 출생 |\n|---|---|---|---|---|---|---|---|');
for (const [l, t] of Object.entries(tot)) console.log(`| ${l} | ${t.n} | ${t.drop} | ${t.fd} | ${t.emig} | ${t.nat} | ${t.other} | ${t.born} |`);
