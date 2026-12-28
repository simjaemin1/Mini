// 요약.js <줄 파일…> — probe.js 줄들을 태그 앞글자로 묶어 센다. 옛 자가 빨강이 될 틈 = idle → fish_catch 도착 사이
const fs = require('fs'), G = {};
for (const f of process.argv.slice(2)) for (const l of fs.readFileSync(f, 'utf8').split('\n')) { const i = l.indexOf('{'); if (i < 0) continue; let o; try { o = JSON.parse(l.slice(i)); } catch (e) { continue; } const k = o.tag.replace(/-?\d+(-\d+)?$/, ''); (G[k] = G[k] || []).push(o); }
for (const [k, A] of Object.entries(G)) { const q = (n) => { const v = A.map((o) => o[n]).filter((x) => x != null).sort((a, b) => a - b); return v.length ? `${v[0]} / ${v[v.length >> 1]} / ${v[v.length - 1]}` : '-'; };
  console.log(`${k}: ${A.length}판 · 빨강 ${A.filter((o) => o.rc !== 0).length} · c1=0 ${A.filter((o) => o.c1 === 0).length}`); for (const n of ['문때부터_채기', '채기부터_idle', 'idle부터_낚음', 'idle부터_셈']) if (A[0][n] !== undefined) console.log(`   ${n} ms 최소/가운데/최대 ${q(n)}`);
  for (const o of A.filter((x) => x.rc !== 0)) console.log('   빨강 ' + JSON.stringify(o)); }
