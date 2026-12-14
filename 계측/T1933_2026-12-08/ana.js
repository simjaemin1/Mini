// node ana.js <cats.json|-> <prof...> — 자기 시간 위 N · 계통별(뿌리 → 잎 길에서 가장 안쪽에 걸린 계통) · 포함 시간 위 N
'use strict';
const fs = require('fs');
const [catF, ...files] = process.argv.slice(2);
// PH=lo,hi (해 몫 · lo>hi 면 자정 넘김) 또는 AROUND=초 (econ 날 바뀐 순간 ±초) — 파일 옆 .meta.json 의 m0 · m1 · poll 로 표본 시각 → 해 몫(선형)
const PH = process.env.PH ? process.env.PH.split(',').map(Number) : null, AROUND = process.env.AROUND ? +process.env.AROUND : null;
const CATS = catF === '-' ? [] : JSON.parse(fs.readFileSync(catF, 'utf8')).map(([n, re, pri]) => [n, new RegExp(re), !!pri]);
const self = new Map(), incl = new Map(), cat = new Map(); let tot = 0;
const key = (cf) => `${cf.functionName || '(익명)'} ${cf.url.replace(/^.*\/(server|sim|scripts|shared|public)\//, '$1/').replace(/^node:/, 'node:')}:${cf.lineNumber + 1}`;
for (const f of files) {
  const p = JSON.parse(fs.readFileSync(f, 'utf8')); const by = new Map(p.nodes.map((n) => [n.id, n])); const par = new Map();
  for (const n of p.nodes) for (const c of n.children || []) par.set(c, n.id);
  let keep = () => true;
  if (PH || AROUND) {
    const M = JSON.parse(fs.readFileSync(f.replace(/\.cpuprofile$/, '.meta.json'), 'utf8')); const pts = [M.m0, ...M.poll, M.m1].filter(Boolean);
    const T0 = p.startTime / 1000, T1 = p.endTime / 1000, W0 = M.m0.up * 1000, W1 = M.m1.up * 1000;   // 프로파일 µs → ms 와 uptime ms 를 양끝으로 맞춤
    const wall = (tus) => W0 + (tus / 1000 - T0) / (T1 - T0) * (W1 - W0);
    const phAt = (ms) => { let a = pts[0], b = pts[pts.length - 1]; for (let i = 1; i < pts.length; i++) if (pts[i].up * 1000 >= ms) { a = pts[i - 1]; b = pts[i]; break; } let pa = a.ph, pb = b.ph; if (pb < pa) pb += 1; const r = (b.up - a.up) ? (ms - a.up * 1000) / ((b.up - a.up) * 1000) : 0; return (pa + (pb - pa) * Math.min(1, Math.max(0, r))) % 1; };
    let chg = null; for (let i = 1; i < pts.length; i++) if (pts[i].last !== pts[i - 1].last) { chg = (pts[i].up + pts[i - 1].up) / 2 * 1000; break; }
    keep = (tus) => { const ms = wall(tus); if (AROUND != null) return chg != null && Math.abs(ms - chg) <= AROUND * 1000; const h = phAt(ms); return PH[0] <= PH[1] ? (h >= PH[0] && h < PH[1]) : (h >= PH[0] || h < PH[1]); };
  }
  const w = new Map(); let tt = p.startTime; (p.samples || []).forEach((s, i) => { tt += p.timeDeltas[i] || 0; if (keep(tt)) w.set(s, (w.get(s) || 0) + (p.timeDeltas[i] || 0)); });
  for (const [nid, us] of w) {
    tot += us; const n = by.get(nid); const k = key(n.callFrame); self.set(k, (self.get(k) || 0) + us);
    const chain = []; let x = nid; while (x != null) { chain.push(by.get(x).callFrame); x = par.get(x); }   // 잎 → 뿌리
    const seen = new Set(); for (const cf of chain) { const kk = key(cf); if (!seen.has(kk)) { seen.add(kk); incl.set(kk, (incl.get(kk) || 0) + us); } }
    let c = '그 밖'; if (n.callFrame.functionName === '(idle)') c = '쉼(idle)'; else if (/\(garbage collector\)/.test(n.callFrame.functionName)) c = 'GC';
    else if (n.callFrame.functionName === '(program)') c = '(program)';
    else { const nm = (cf) => (cf.functionName || '') + ' ' + cf.url; pri: for (const [cn, re, pr] of CATS) { if (!pr) continue; for (const cf of chain) if (re.test(nm(cf))) { c = cn; break pri; } } if (c === '그 밖') outer: for (const cf of chain) { const s = (cf.functionName || '') + ' ' + cf.url; for (const [cn, re, pr] of CATS) if (!pr && re.test(s)) { c = cn; break outer; } } }
    cat.set(c, (cat.get(c) || 0) + us); if (process.env.CAT === c) { const cs = (globalThis.__cs || (globalThis.__cs = new Map())); cs.set(k, (cs.get(k) || 0) + us); }
  }
}
const pc = (us) => (us / tot * 100).toFixed(1);
console.log(`표본 ${(tot / 1e6).toFixed(1)}초 · 파일 ${files.length}`);
console.log('계통: ' + [...cat].sort((a, b) => b[1] - a[1]).map(([k, us]) => `${k} ${pc(us)} %(${(us / 1e6).toFixed(1)}초)`).join(' · '));
const N = +(process.env.TOP || 10);
if (globalThis.__cs) { console.log(`계통 ${process.env.CAT} 자기 시간 위:`); [...globalThis.__cs].sort((a, b) => b[1] - a[1]).slice(0, 15).forEach(([k, us]) => console.log(`  ${pc(us)} % ${k}`)); }
console.log('자기 시간 위:'); [...self].sort((a, b) => b[1] - a[1]).slice(0, N).forEach(([k, us], i) => console.log(`  ${i + 1}. ${pc(us)} % ${k}`));
console.log('포함 시간 위:'); [...incl].sort((a, b) => b[1] - a[1]).slice(0, +(process.env.ITOP || 40)).forEach(([k, us], i) => console.log(`  ${i + 1}. ${pc(us)} % ${k}`));
