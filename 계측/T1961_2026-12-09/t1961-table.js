// T1961 ② 표: 판마다 품목별 (플레이어 가방 + 마을1 곳간 + 내 상자) — 행동 전(S0) · 죽기 직전(S1b) · 다시 뜬 뒤(S2) · 사람 행(central)
const fs = require('fs');
for (const dir of process.argv.slice(2)) {
  const R = JSON.parse(fs.readFileSync(dir + '/result.json', 'utf8'));
  for (const r of R) {
    if (r.err) { console.log(dir, r.k, 'err', r.err); continue; }
    const pick = (S) => { const inv = S.inv || {}, st = (S.vils && S.vils[0] && S.vils[0].storage) || {}, ch = (S.chests || []).filter((c) => c.owner === r.pid);
      const chi = {}; for (const c of ch) for (const [k, v] of Object.entries(c.items || {})) chi[k] = (chi[k] || 0) + v; return { inv, st, chi, row: S.row || null, stat: S.stat }; };
    const A = pick(r.S0), B = pick(r.S1b), C = pick(r.S2);
    const items = new Set([...Object.keys(A.inv), ...Object.keys(B.inv), ...Object.keys(C.inv), ...Object.keys(B.chi), ...Object.keys(C.chi)].filter((k) => !/^_/.test(k)));
    const rows = [];
    for (const it of items) { const f = (X) => [+(X.inv[it] || 0).toFixed(3), +(X.st[it] || 0).toFixed(3), +(X.chi[it] || 0).toFixed(3)];
      const b = f(B), c = f(C); const same = b.every((x, i) => Math.abs(x - c[i]) < 1e-6);
      if (!same || (A.inv[it] || 0) !== (B.inv[it] || 0)) rows.push({ it, S0: f(A), S1: b, S2: c, rowS1: r.S1.row ? r.S1.row[it] || 0 : null, rowS2: r.S2.row ? r.S2.row[it] || 0 : null, same }); }
    console.log(`${dir} 판 ${r.k} · 날 ${r.day} · 끊은 때 ${r.killAtFrac} · 같은 날 ${r.sameDay} · 다시 뜬 날 ${r.S2.wday} · 행동 ${JSON.stringify(Object.fromEntries(Object.entries(r.acts).map(([k, v]) => [k, typeof v === 'string' ? '못 함' : '○'])))}`);
    console.log('  저장 셈 죽기 직전', JSON.stringify(B.stat));
    for (const x of rows) console.log(`  ${x.it.padEnd(10)} 가방·곳간·상자 S0 ${JSON.stringify(x.S0)} → 죽기 직전 ${JSON.stringify(x.S1)} → 다시 뜸 ${JSON.stringify(x.S2)} · 사람 행 ${x.rowS1}→${x.rowS2} · ${x.same ? '같음' : '★다름'}`);
  }
}
