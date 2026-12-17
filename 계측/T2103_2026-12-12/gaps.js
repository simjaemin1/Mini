// node gaps.js <판 폴더> → 손님 틱 틈 표 + 막힘 겹침
const fs = require('fs'); const D = process.argv[2];
const T = JSON.parse(fs.readFileSync(`${D}/ticks.json`, 'utf8')); const bot = JSON.parse(fs.readFileSync(`${D}/bot.json`, 'utf8'));
const L = JSON.parse(fs.readFileSync(`${D}/days.jsonl`, 'utf8').split('\n')[0]).listen;
const A = JSON.parse(fs.readFileSync(`${D}/blocks-attr.json`, 'utf8')).blocks;
const tW = bot.t0 + bot.welcome * 1000 + 3000, tE = bot.stopAbs || Infinity;
const g = []; for (let i = 1; i < T.length; i++) { if (T[i][0] < tW || T[i][0] > tE) continue; g.push([T[i][0] - T[i - 1][0], T[i][0], T[i][1] - T[i - 1][1]]); }
const v = g.map((x) => x[0]).sort((a, b) => a - b); const q = (p) => v[Math.min(v.length - 1, Math.floor(p * v.length))];
const over = (ms) => g.filter((x) => x[0] > ms).length;
const top = [...g].sort((a, b) => b[0] - a[0]).slice(0, 8).map(([ms, at, srv]) => { const t = at - L; const ov = (b) => Math.min(b.abs, at) - Math.max(b.abs - b.ms, at - ms); let b = null, bo = 0; for (const x of A) { const o = ov(x); if (o > bo) { bo = o; b = x; } } return { ms, t: +(t / 1000).toFixed(1), srvGap: srv, block: b ? [+(b.t / 1000).toFixed(1), b.ms, (b.paths[0] || [''])[0].split(' > ').slice(-2).join(' > ')] : null }; });
const out = { n: g.length, min: +((tE - tW) / 60000).toFixed(1), med: q(0.5), p90: q(0.9), p99: q(0.99), p999: q(0.999), max: v[v.length - 1], over100: over(100), over200: over(200), over500: over(500), over1000: over(1000), top };
fs.writeFileSync(`${D}/gaps.json`, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out, null, 0));
