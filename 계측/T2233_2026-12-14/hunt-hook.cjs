// T2233 덧 — 사냥 고리 관찰(읽기만) · server/villages.js `_t1195HuntIn` 머리에 글자 덧: 부름마다 어느 문에서 돌아가나 + 그 마을 사냥꾼 몸 · 연 몫 · 예산 · 잡은 수.
// 출력 T2233_HUNT.<pid>.jsonl — 날(econ)마다 합 한 줄.
if (!require('worker_threads').isMainThread) return;
const fs = require('fs'), Module = require('module');
const OUT = process.env.T2233_HUNT; if (!OUT) return;
const FILE = OUT + '.' + process.pid + '.jsonl';
const A = 'function _t1195HuntIn(vil) {\n  const E = _lifeEcon();\n  if (!E.T1195_HUNT_REAL || !vil || !vil.econ || !E.huntActOn(vil.econ)) return;';
const B = 'function _t1195HuntIn(vil) {\n  const E = _lifeEcon();\n  if (globalThis.__t2233) globalThis.__t2233.look(vil, E, state.deps && state.deps.players);\n  if (!E.T1195_HUNT_REAL || !vil || !vil.econ || !E.huntActOn(vil.econ)) return;';
const oc = Module.prototype._compile;
Module.prototype._compile = function (src, fn) {
  if (/server[\/\\]villages\.js$/.test(fn)) { const n = src.split(A).length - 1; if (n === 1) src = src.replace(A, B); try { fs.appendFileSync(FILE, JSON.stringify({ hook: n === 1 ? 'ok' : 'MISS', n }) + '\n'); } catch (e) {} }
  return oc.call(this, src, fn);
};
let day = null, S = null;
const z = () => ({ vils: 0, real: 0, act: 0, econHunters: 0, bodies: 0, hunterBodies: 0, open: 0, bud: 0, kil: 0, gameRich: 0 });
function flush() { if (S && day != null) try { fs.appendFileSync(FILE, JSON.stringify(Object.assign({ day }, S)) + '\n'); } catch (e) {} }
globalThis.__t2233 = {
  look(vil, E, pl) {
    const d = vil && vil.econ && vil.econ._world ? vil.econ._world.day : null;
    if (d !== day) { flush(); day = d; S = z(); }
    S.vils++; if (E.T1195_HUNT_REAL) S.real++; if (vil.econ && E.huntActOn(vil.econ)) S.act++;
    S.econHunters += (vil.econ && vil.econ.counts && vil.econ.counts.hunter) || 0; if (vil._gameRich) S.gameRich++;
    for (const pid of (vil.npcPids || [])) { const p = pl && pl.get(pid); if (!p) continue; S.bodies++; if (p.simJob !== 'hunter') continue; S.hunterBodies++; if (p._t1195Open) S.open++; if ((p._huntBud || 0) > 0) S.bud++; if ((p._huntKil || 0) > 0) S.kil++; }
  },
};
process.on('exit', flush);
