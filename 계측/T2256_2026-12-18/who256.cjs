// who256.cjs — 값 무변 · 존만: 몇 마을의 econ `storage.wood` 를 줄이는 자리(스택 함수 셋)를 날마다 셈 + 늘리는 자리
if (!/zone\.js$/.test(String(process.argv[1] || ''))) return;
if (!require('worker_threads').isMainThread) return;
const fs = require('fs'); const OUT = process.env.T2256_WHO || '/tmp/t2256/who.jsonl';
const NM = new Set((process.env.T2256_WHO_V || '광산2,광산4,어촌1,광산5,광산7,농촌3').split(','));
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
let VV = null, lastD = -1, D = {}, SQ = {}; const done = new WeakSet();
const who = () => { const s = new Error().stack.split('\n').slice(3, 9).map((l) => { const m = l.match(/at (?:Object\.)?([^\s(]+)[^(]*\(?([^)]*?)(?::(\d+)):\d+\)?$/); return m ? m[1] + ':' + (m[2] || '').split('/').pop() + ':' + m[3] : l.trim(); }); return s.join(' < '); };
setInterval(() => { try {
  if (!VV) VV = find(/[\\/]server[\\/]villages\.js$/); if (!VV || !VV.__t1551) return; const st = VV.__t1551.st(); if (!st || !st.ready || !st.world) return;
  for (const x of st.villages || []) { if (!NM.has(x.name) || !x.econ || !x.econ.storage) continue; const S = x.econ.storage; if (done.has(S)) continue; done.add(S);
    let val = S.wood || 0; const name = x.name;
    Object.defineProperty(S, 'wood', { configurable: true, enumerable: true, get() { return val; }, set(nv) { const d = (+nv || 0) - (+val || 0); if (d !== 0) { const k = who(); const v = D[name] || (D[name] = {}); const e = v[k] || (v[k] = [0, 0]); e[0] += d; e[1]++; const q = SQ[name] || (SQ[name] = []); if (q.length < 300) q.push([+d.toFixed(3), +(+nv || 0).toFixed(3), k.split(' < ')[0]]); } val = nv; } }); }
  const d = st.world.day | 0; if (d === lastD) return;
  if (lastD >= 0) fs.appendFileSync(OUT, JSON.stringify({ day: lastD, v: D, sq: SQ }) + '\n');
  lastD = d; D = {}; SQ = {};
} catch (er) { try { fs.appendFileSync(OUT, JSON.stringify({ err: String(er && er.stack).slice(0, 300) }) + '\n'); } catch (e) {} } }, 250);
