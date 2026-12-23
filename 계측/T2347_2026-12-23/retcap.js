'use strict';
// T2132 귀로 출발 틱 몫(50 ms) — RETCAP 으로 바꾸고 · 미룬 자리를 적는다
if (process.env.T577_OUT && require('worker_threads').isMainThread) {
  const M = require('module'), fs = require('fs'), VF = '/home/user/Mini/server/villages.js', old = M._extensions['.js'], A = 'if (state._t2132RetMs >= 50) { _rs.defer++; continue; }';
  const F = process.env.T577_OUT + '.defer.jsonl'; const cap = process.env.RETCAP || '50';
  global.__rc = (st, b) => { try { fs.appendFileSync(F, JSON.stringify({ d: st.world.day, ms: st._t2132RetMs, id: b.c && b.c.id, jobs: !!st.tickJobs, edge: !!st._t1253Edge }) + '\n'); } catch (e) {} };
  M._extensions['.js'] = function (m, f) { if (f !== VF) return old(m, f); const s = fs.readFileSync(f, 'utf8'), n = s.split(A).length - 1; if (n !== 1) { console.error('retcap 자리 ' + n); process.exit(3); }
    let q = s.replace(A, `if (state._t2132RetMs >= ${cap}) { _rs.defer++; state._t2132Left = true; global.__rc(state, body); continue; }`);
    if (process.env.FIX === '2') { const a = 'global.__rc(state, body); continue; }'; if (q.split(a).length !== 2) process.exit(3); q = q.replace(a, 'global.__rc(state, body); if (_tk) { body._t1253N = _n0 + _si; } break; }'); }
    if (process.env.FIX) { for (const [a, b] of [['  if (T731_ON) { _t731Tick(now); return; }', '  if (state._t2132Left) { state._t2132RetSt.hold = (state._t2132RetSt.hold | 0) + 1; return; }\n  if (T731_ON) { _t731Tick(now); return; }'], ['  state._t2132RetMs = 0;', '  state._t2132RetMs = 0; state._t2132Left = false;']]) { const k = q.split(a).length - 1; if (k !== 1) { console.error('FIX 자리 ' + k + ' ' + a); process.exit(3); } q = q.replace(a, b); }
      process.on('exit', () => { try { fs.writeFileSync(process.env.T577_OUT + '.fix.json', JSON.stringify(require(VF).t2132RetSt())); } catch (e) {} }); }
    m._compile(q, f); };
}
