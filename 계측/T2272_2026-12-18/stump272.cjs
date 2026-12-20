// stump272.cjs — T2272 틀(존만 · 판 머리 한 번): T2272_STUMP_V 마을들의 80 m 나무꾼 고리(`_t398Cells` · obs83 의 __t2183x.ring) 안 서 있는 성목(type 'tree')을
//   게임이 나무를 벨 때 부르는 그 문(`_takeResourceEntity` → `_markHarvested` · 벤 날 = 오늘 → 그루터기 22해)으로 다 뺀다. 결과 한 줄 → T2272_STUMP_OUT
//   ★obs83.cjs 뒤에 실을 것(ring 내보내기를 그것이 붙인다). 값 바꿈 = 이 틀 하나(판에 "틀로 바닥을 만든 판"이라 적음).
if (!/zone\.js$/.test(String(process.argv[1] || ''))) return;
if (!require('worker_threads').isMainThread) return;
const fs = require('fs'), Module = require('module');
const NM = new Set((process.env.T2272_STUMP_V || '').split(',').filter(Boolean)); if (!NM.size) return;
const OUT = process.env.T2272_STUMP_OUT || '/home/user/t2272/stump.jsonl';
const oc = Module.prototype._compile;
Module.prototype._compile = function (src, fn) {
  if (/[\\/]server[\\/]zone\.js$/.test(fn)) { src = src + '\n;global.__t2272take = _takeResourceEntity; global.__t2272trees = _t325TreesAtCell;\n'; fs.appendFileSync(OUT, JSON.stringify({ hook: fn }) + '\n'); }
  return oc.call(this, src, fn); };
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
const FW = (() => { try { return require(require('path').join(process.cwd(), 'server/fell-work.js')); } catch (e) { return null; } })();
let VV = null, done = false;
const iv = setInterval(() => { try {
  if (done) return; if (!VV) VV = find(/[\\/]server[\\/]villages\.js$/); if (!VV || !VV.__t1551 || !VV.__t2183x || !global.__t2272take) return;
  const st = VV.__t1551.st(); if (!st || !st.ready || !st.world) return;
  done = true; const row = { day: st.world.day | 0, v: {} };
  for (const x of st.villages || []) { if (!NM.has(x.name)) continue; const xy = VV.__t2183x.ring(x); let n = 0, kg = 0, left = 0, sap = 0;
    for (let i = 0; i < xy.length; i += 2) { if (xy[i] < 0 || xy[i + 1] < 0) continue; const a = global.__t2272trees(xy[i], xy[i + 1]) || [];
      for (const t of a.slice()) { if (t.type === 'tree') { kg += FW ? FW.massKg(t.r, t.type, 1) : 0; global.__t2272take(t, false); n++; } else if (t.type === 'sapling') sap++; }
      const b = global.__t2272trees(xy[i], xy[i + 1]) || []; for (const t of b) if (t.type === 'tree') left++; }
    row.v[x.name] = { cells: xy.length / 2, felled: n, kg: Math.round(kg), leftTree: left, sapling: sap }; }
  fs.appendFileSync(OUT, JSON.stringify(row) + '\n'); clearInterval(iv);
} catch (er) { try { fs.appendFileSync(OUT, JSON.stringify({ err: String(er && er.stack).slice(0, 400) }) + '\n'); } catch (e) {} } }, 200);
