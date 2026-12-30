#!/usr/bin/env node
// [T2473] far73.js ore 산출 모으기 — node ore-tab.js <낼 폴더> : 철마다 어림이던 자리 · 말한 걸음 ÷ 참 걸음(마을까지 걷는 걸음 + 마을에서 광맥까지) · 고른 부탁이 갈린 자리와 마을
'use strict'; const fs = require('fs'), D = process.argv[2], med = (a) => (a.sort((x, y) => x - y), a.length ? +a[a.length >> 1].toFixed(2) : null);
for (const s of ['spring', 'summer', 'autumn', 'winter']) {
  const R = fs.readdirSync(D).filter((f) => f.startsWith('ore-' + s) && f.endsWith('.json')).flatMap((f) => JSON.parse(fs.readFileSync(D + '/' + f))), far = R.filter((r) => r.far), A = [], B = [], ch = [], est = { n: 0, ok: 0 }; let same = 0, big = 0, bigB = 0, said = 0;
  for (const r of far) { let hit = false; for (const k in r.a) { const a = r.a[k], b = r.b[k]; if (!a || !a.est || !b || !b.home) continue; const leg = a.steps - r.line, t = r.walk == null ? null : r.walk + leg; if (t == null) continue; said++; A.push(a.steps / t); B.push(b.steps / t); if (a.steps / t < 0.5) big++; if (b.steps / t < 0.5) bigB++; if (b.est) est.n++; }
    if ((r.pa && r.pa.k) !== (r.pb && r.pb.k)) ch.push(`${r.v} (${r.x},${r.y}) ${r.pa && r.pa.k} ${r.pa && r.pa.m} → ${r.pb && r.pb.k} ${r.pb && r.pb.m} [걸어서 ${r.walk} · 곧게 ${r.line}]`); }
  console.log(`${s}: 자리 ${R.length} · 마을 ${new Set(R.map((r) => r.v)).size} · 어림이던 자리 ${far.length}(${new Set(far.map((r) => r.v)).size}마을 · 못 닿는 자리 ${far.filter((r) => r.walk == null).length}) · 광석 답 ${said} | 말한 ÷ 참 가운뎃값 ${med(A)} → ${med(B)} · 가장 작은 ${A[0] && A[0].toFixed(2)} → ${B[0] && B[0].toFixed(2)} · 큰 ${B.length && B[B.length - 1].toFixed(2)} · 절반도 안 되게 말한 답 ${big} → ${bigB} · 아직 어림 ${est.n} | 부탁 갈림 ${ch.length}자리 ${new Set(ch.map((q) => q.split(' ')[0])).size}마을`); ch.forEach((q) => console.log('   ' + q));
}
