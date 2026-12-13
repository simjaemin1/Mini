'use strict';
const fs = require('fs'), Module = require('module'), crypto = require('crypto');
const OUT = process.env.T2200_OUT, BAIT = process.env.T2200_BAIT || '', MODE = process.env.T2200_MODE || '';
if (!OUT || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const w = (o) => fs.writeFileSync(OUT, JSON.stringify(o));
if (BAIT) { const B = JSON.parse(BAIT); const prev = Module._extensions['.js']; Module._extensions['.js'] = function (m, f) {
  if (!new RegExp('[\\\\/]server[\\\\/]' + B[0] + '\\.js$').test(f)) return prev(m, f);
  let s = fs.readFileSync(f, 'utf8'); const n = s.split(B[1]).length - 1; if (n !== 1) { w({ err: 'bait n=' + n }); process.exit(3); } s = s.replace(B[1], B[2]); return m._compile(s, f); }; }
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
const h = (u8) => u8 ? crypto.createHash('sha1').update(Buffer.from(u8.buffer, u8.byteOffset, u8.byteLength)).digest('hex').slice(0, 12) : null;
function dump(Vv, dp) {
  const st = Vv.__t1551.st(), out = {};
  for (const v of st.villages) { if (!Number.isFinite(v.dbId)) continue; const o = {};
    for (const k of ['_t427R', '_t719N']) { const M = v[k]; if (!(M instanceof Map)) continue; o[k] = {};
      for (const [key, e] of M) { const one = (x) => x && x.S ? { done: !!x.S.done, n: x.S.n, h: h(x.S.seen), lite: !!x.S.$t2200, ans: x.S.done && dp ? (() => { let a = ''; for (let i = 0; i < 24; i++) { const bx = x.S.ax + ((i * 37) % 13 - 6) * 32, by = x.S.ay + ((i * 53) % 11 - 5) * 32; a += dp.npcReachHas(x.S, bx, by) ? '1' : '0'; } return a; })() : null } : null;
        o[k][key] = { e: one(e), pre: e && e.pre ? one(e.pre) : undefined }; } }
    o.ore = v._oreCells ? crypto.createHash('sha1').update(JSON.stringify(v._oreCells)).digest('hex').slice(0, 12) : (v._oreCells === null ? 'null' : 'undef');
    out[v.dbId] = o; }
  return out;
}
let Vv = null, Bd = null, forced = false, done = false, waited = 0;
const t = setInterval(() => {
  if (done) return;
  if (!Vv) Vv = find(/[\\/]server[\\/]villages\.js$/); if (!Bd) Bd = find(/[\\/]server[\\/]bandits\.js$/);
  if (Bd && !forced) { Bd.t1544NeedsCheckpoint = () => true; forced = true; }
  if (!Vv || !Vv.__t1551 || !Vv.__t2200) return; const st = Vv.__t1551.st();
  if (!st.ready || !st.world || !st.db || st.tickJobs || st._t731 || st._t1340Restamp || !st.deps || !st.deps.npcReachBegin) return;   // 도장 다시 찍기(첫 틱) 뒤 — 앞이면 실린 도장이 다 지나 보여 통째로 간다
  const dp = st.deps;
  if (MODE === 'boot') { const S = Vv.__t2200.stat(); if (S.pend) return; if (++waited < 3) return;   // 첫 틱(다시 넓힘) 뒤
    done = true; clearInterval(t); w({ mode: MODE, stat: S, d: dump(Vv, dp) }); setTimeout(() => process.kill(process.pid, 'SIGKILL'), 20); return; }
  //   save: 집합이 넉넉히 서기를 기다림(다 넓힌 것 3 넘음 · 상한 120초 — 몸 상한 1 이라 마을당 한둘)
  let nDone = 0; for (const v of st.villages) for (const k of ['_t427R', '_t719N']) if (v[k] instanceof Map) for (const e of v[k].values()) if (e && e.S && e.S.done) nDone++;
  if (nDone < 3 && ++waited < 2400) return;
  if (!st.villages.some((v) => v._oreCells) && waited < 2400) { waited++; return; }
  done = true; clearInterval(t);
  try {
    const vil = st.villages.find((v) => v.econ && Number.isFinite(v.dbId));
    const a0 = Vv.__t2200.stat().snaps; Vv.t983Save(vil);   // 원자 모드 = 온 세계 원자 저장(체크포인트)
    w({ mode: MODE, nDone, snaps: Vv.__t2200.stat().snaps - a0, stat: Vv.__t2200.stat(), d: dump(Vv, dp) });
  } catch (e) { w({ err: String(e && e.stack || e).slice(0, 800) }); }
  setTimeout(() => process.kill(process.pid, 'SIGKILL'), 50);
}, 50);
