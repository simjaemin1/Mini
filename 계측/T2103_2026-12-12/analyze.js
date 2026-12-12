// node analyze.js <판 폴더>  → blocks-attr.json(막힘마다 함수) · 요약 출력
const fs = require('fs'), path = require('path');
const D = path.resolve(process.argv[2]);
const clock = JSON.parse(fs.readFileSync(`${D}/clock.json`, 'utf8'));
const bot = JSON.parse(fs.readFileSync(`${D}/bot.json`, 'utf8'));
const stopAbs = bot.stopAbs || Infinity;
const blocks = fs.readFileSync(`${D}/blocks.jsonl`, 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse).filter((b) => b.abs < stopAbs);
const pf = fs.readdirSync(`${D}/prof`).find((f) => f.includes(`.${clock.pid}.0.`));
const P = JSON.parse(fs.readFileSync(`${D}/prof/${pf}`, 'utf8'));
const off = clock.a.d - clock.a.hr / 1000;
const byId = new Map(); for (const nd of P.nodes) byId.set(nd.id, nd);
const par = new Map(); for (const nd of P.nodes) for (const c of nd.children || []) par.set(c, nd.id);
const N = P.samples.length, ts = new Float64Array(N); { let t = P.startTime; for (let i = 0; i < N; i++) { t += P.timeDeltas[i]; ts[i] = off + t / 1000; } }
const fn = (cf) => `${cf.functionName || '(anon)'} ${cf.url ? path.basename(cf.url) + ':' + (cf.lineNumber + 1) : ''}`.trim();
const chainCache = new Map();
function chain(id) { if (chainCache.has(id)) return chainCache.get(id); const out = []; let x = id; while (x != null) { const nd = byId.get(x); const cf = nd.callFrame; if (cf.url && /\/(server|sim|scripts)\//.test(cf.url)) out.push(fn(cf)); x = par.get(x); } out.reverse(); chainCache.set(id, out); return out; }
function lo(t) { let a = 0, b = N; while (a < b) { const m = (a + b) >> 1; if (ts[m] < t) a = m + 1; else b = m; } return a; }
const res = [];
for (const b of blocks) {
  const s = b.abs - b.ms - 10, e = b.abs; let n = 0, idle = 0, gc = 0; const self = new Map(), incl = new Map(), paths = new Map();
  for (let i = lo(s); i < N && ts[i] <= e; i++) { const nd = byId.get(P.samples[i]); const nm = nd.callFrame.functionName; n++;
    if (nm === '(idle)') { idle++; continue; } if (nm === '(garbage collector)') gc++;
    const k = fn(nd.callFrame); self.set(k, (self.get(k) || 0) + 1);
    const ch = chain(nd.id); const seen = new Set(); for (const f of ch) if (!seen.has(f)) { seen.add(f); incl.set(f, (incl.get(f) || 0) + 1); }
    const pk = ch.slice(0, 7).join(' > '); paths.set(pk, (paths.get(pk) || 0) + 1); }
  const srt = (m, k) => [...m].sort((x, y) => y[1] - x[1]).slice(0, k);
  res.push(Object.assign({}, b, { n, idle, gc, self: srt(self, 8), incl: srt(incl, 25), paths: srt(paths, 4) }));
}
fs.writeFileSync(`${D}/blocks-attr.json`, JSON.stringify({ pf, sampleN: N, profSpan: [ts[0], ts[N - 1]], blocks: res }, null, 1));
for (const r of res.sort((x, y) => y.ms - x.ms).slice(0, +(process.argv[3] || 10))) console.log(r.t, r.ms, 'n', r.n, 'idle', r.idle, 'gc', r.gc, '|', (r.paths[0] || [''])[0].slice(-220), '|self', r.self.slice(0, 3).map((x) => x.join(' ')).join(' ; '));
