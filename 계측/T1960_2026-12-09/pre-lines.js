// node pre-lines.js <prof...> — _wwPre 아래(포함) 시간을 함수 · 줄별로: _wwPreOne 자기 시간 줄(positionTicks) · 자식 함수
'use strict';
const fs = require('fs');
const lines = new Map(), kids = new Map(); let preIncl = 0, oneSelf = 0, tot = 0, preSelf = 0;
const preLines = new Map();
for (const f of process.argv.slice(2)) {
  const p = JSON.parse(fs.readFileSync(f, 'utf8')); const by = new Map(p.nodes.map((n) => [n.id, n])); const par = new Map();
  for (const n of p.nodes) for (const c of n.children || []) par.set(c, n.id);
  const dt = new Map(); for (let i = 0; i < p.samples.length; i++) dt.set(p.samples[i], (dt.get(p.samples[i]) || 0) + (p.timeDeltas[i + 1] || p.timeDeltas[i] || 0));
  const usPer = (n) => dt.get(n.id) || 0;
  for (const n of p.nodes) {
    const us = usPer(n); tot += us; if (!us) continue;
    // 조상 길
    let chain = [], q = n.id; while (q !== undefined) { chain.push(by.get(q)); q = par.get(q); }
    const iPre = chain.findIndex((x) => x.callFrame.functionName === '_wwPre' && /zone\.js/.test(x.callFrame.url));
    if (iPre < 0) continue;
    preIncl += us;
    const iOne = chain.findIndex((x) => x.callFrame.functionName === '_wwPreOne');
    const cf = n.callFrame;
    if (n === chain[iPre]) { preSelf += us; const pt = n.positionTicks || []; const s = pt.reduce((a, b) => a + b.ticks, 0) || 1; for (const t of pt) preLines.set(t.line, (preLines.get(t.line) || 0) + us * t.ticks / s); continue; }
    if (iOne === 0) { oneSelf += us; const pt = n.positionTicks || []; const s = pt.reduce((a, b) => a + b.ticks, 0) || 1; for (const t of pt) lines.set(t.line, (lines.get(t.line) || 0) + us * t.ticks / s); continue; }
    const top = iOne > 0 ? chain[iOne - 1] : chain[iPre - 1];   // _wwPreOne(또는 _wwPre) 바로 아래 자식
    const k = (iOne > 0 ? 'One→ ' : 'Pre→ ') + top.callFrame.functionName + ' ' + top.callFrame.url.split('/').pop() + ':' + (top.callFrame.lineNumber + 1);
    kids.set(k, (kids.get(k) || 0) + us);
  }
}
const S = (x) => (x / 1e6).toFixed(2);
console.log(`표본 ${S(tot)}초 · _wwPre 포함 ${S(preIncl)}초(${(100 * preIncl / tot).toFixed(1)} %) · _wwPre 자기 ${S(preSelf)} · _wwPreOne 자기 ${S(oneSelf)}`);
console.log('_wwPreOne 자기 시간 줄:'); for (const [l, us] of [...lines].sort((a, b) => b[1] - a[1]).slice(0, 15)) console.log(`  zone.js:${l} ${S(us)}`);
console.log('_wwPre 자기 시간 줄:'); for (const [l, us] of [...preLines].sort((a, b) => b[1] - a[1]).slice(0, 10)) console.log(`  zone.js:${l} ${S(us)}`);
console.log('자식:'); for (const [k, us] of [...kids].sort((a, b) => b[1] - a[1]).slice(0, 20)) console.log(`  ${k} ${S(us)}`);
