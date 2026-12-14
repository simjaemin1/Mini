// T2064 100날 마디 표 — node tab.js <폴더 이름…>
const fs = require('fs'), D = '/tmp/t2064/';
const f0 = (x) => x == null ? '-' : Math.round(x).toLocaleString('en-US');
for (const a of process.argv.slice(2)) {
  const fl = fs.readdirSync(D + a).filter((f) => /^obs\.b\d+\.json$/.test(f)).map((f) => JSON.parse(fs.readFileSync(D + a + '/' + f))).sort((x, y) => x.first - y.first);
  const M = {}, G = {}, Z = {}, PP = {};
  for (const o of fl) { for (const d in o.M) if (!(d in M)) M[d] = o.M[d]; for (const d in o.G) if (!(d in G) && +d > o.first) G[d] = o.G[d]; for (const d in o.Z) if (+d > o.first) Z[d] = (Z[d] || 0) + o.Z[d]; }
  const P = JSON.parse(fs.readFileSync(D + a + '/progress.json')); const sec = {}; for (const s of P.segs) sec[s.to] = s.sec;
  const tot = (d) => { const R = M[d]; if (!R) return null; const t = { N: 0, fd: 0, nat: 0, war: 0, dead: 0, emig: 0, empty: 0, trap: 0 }; for (const r of Object.values(R)) { for (const k of ['N', 'fd', 'nat', 'war', 'dead', 'emig']) t[k] += r[k] || 0; if (r.N === 0) t.empty++; const h = r.hc != null ? r.hc : r.h; if (r.N > 0 && r.N - h >= 3 && r.wd < 1) t.trap++; } return t; };
  console.log(`\n### ${a}\n`);
  console.log('| 마디 | 끝 날 사람 | 늘어남 % | 출생(셈) | 굶어 · 늙어 · 싸움 · 그 밖 죽음 | 떠남 | 덫(끝 날) | 곳간 0 마을-날 | 빈(끝 날) | 출생 열림 % | 막힘 몫 집 · K · 그 밖 % | 분 |');
  console.log('|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (let b = 100; b <= 800; b += 100) { const a0 = b - 100, t1 = tot(b), t0 = tot(a0); if (!t1 || !t0) continue;
    const dN = t1.N - t0.N, dfd = t1.fd - t0.fd, dnat = t1.nat - t0.nat, dwar = t1.war - t0.war, doth = (t1.dead - t0.dead) - dfd - dnat, dem = t1.emig - t0.emig;
    const births = dN + (t1.dead - t0.dead) + dwar + dem;
    const g = { open: 0, house: 0, K: 0, other: 0 }; for (const d in G) if (+d > a0 && +d <= b) for (const k in g) g[k] += G[d][k]; const bl = g.house + g.K + g.other, all = bl + g.open;
    let z = 0; for (const d in Z) if (+d > a0 && +d <= b) z += Z[d];
    console.log(`| ${a0} → ${b} | ${f0(t1.N)} | ${(100 * dN / t0.N).toFixed(1)} | ${f0(births)} | ${dfd} · ${dnat} · ${dwar} · ${doth} | ${dem} | ${t1.trap} | ${z} | ${t1.empty} | ${(100 * g.open / all).toFixed(0)} | ${(100 * g.house / bl).toFixed(0)} · ${(100 * g.K / bl).toFixed(0)} · ${(100 * g.other / bl).toFixed(0)} | ${sec[b] ? (sec[b] / 60).toFixed(1) : '-'} |`); }
}
