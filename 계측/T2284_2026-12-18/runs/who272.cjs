// who272.cjs — 값 무변 · 존만: 고른 마을의 econ `storage.wood` 가 늘고 주는 자리(스택 맨 위 함수 이름)를 날마다 합 → T2272_WHO (줄 = {day, v:{마을:{함수:[합, 번]}}})
try { require("/home/user/t2284/cold284.cjs"); } catch (e) {}
if (!/zone\.js$/.test(String(process.argv[1] || ''))) return;
if (!require('worker_threads').isMainThread) return;
const fs = require('fs'); const OUT = process.env.T2272_WHO; if (!OUT) return;
const NM = new Set((process.env.T2272_WHO_V || '').split(',').filter(Boolean));
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
let VV = null, lastD = -1, D = {}; const done = new WeakSet();
const top = () => { const l = new Error().stack.split('\n')[3] || ''; const m = l.match(/at (?:Object\.)?([^\s(]+)/); return m ? m[1] : '?'; };
setInterval(() => { try {
  if (!VV) VV = find(/[\\/]server[\\/]villages\.js$/); if (!VV || !VV.__t1551) return; const st = VV.__t1551.st(); if (!st || !st.ready || !st.world) return;
  for (const x of st.villages || []) { if (!NM.has(x.name) || !x.econ || !x.econ.storage) continue; const S = x.econ.storage; if (done.has(S)) continue; done.add(S);
    let val = S.wood || 0; const name = x.name;
    Object.defineProperty(S, 'wood', { configurable: true, enumerable: true, get() { return val; }, set(nv) { const d = (+nv || 0) - (+val || 0); if (d !== 0) { const k = (d > 0 ? '+' : '-') + top(); const v = D[name] || (D[name] = {}); const e = v[k] || (v[k] = [0, 0]); e[0] += d; e[1]++; } val = nv; } }); }
  const d = st.world.day | 0; if (d === lastD) return;
  if (lastD >= 0) fs.appendFileSync(OUT, JSON.stringify({ day: lastD, v: D }) + '\n');
  lastD = d; D = {};
} catch (er) { try { fs.appendFileSync(OUT, JSON.stringify({ err: String(er && er.stack).slice(0, 300) }) + '\n'); } catch (e) {} } }, 250);
