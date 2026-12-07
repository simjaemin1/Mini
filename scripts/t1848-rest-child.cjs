'use strict';
// T1848 작은 판 — 같은 HP 30 몸을 스폰(날마다 몸 걸음 `npcLifeTick` + 날 경계) ↔ 헤드리스(날 경계만)로 가득까지 · 그리고 전쟁 장부 낱 줄 501번째.
// env: T1848_MODE('sp' | 'hl' | 'log') · T1848_SOURCE_REF(그 커밋의 villages.js · war-core.js 로) · T1848_BAIT('default' 끔 기본을 켬으로 · 'nogate' 날 경계의 문 부름을 지움 · 'nolog' 순환을 지움)
const Module = require('module'), path = require('path'), cp = require('child_process'), assert = require('assert');
const root = path.join(__dirname, '..'), VF = path.join(root, 'server/villages.js'), WF = path.join(root, 'sim/war-core.js');
const compile = Module.prototype._compile;
Module.prototype._compile = function (src, file) {
  if (file === VF || file === WF) {
    if (process.env.T1848_SOURCE_REF) { const r = cp.spawnSync('git', ['show', process.env.T1848_SOURCE_REF + ':' + path.relative(root, file)], { cwd: root, encoding: 'utf8', maxBuffer: 1e8 }); assert.strictEqual(r.status, 0, r.stderr); src = r.stdout; }
    const bait = process.env.T1848_BAIT;
    if (file === VF && bait === 'default') { const a = "process.env.T1848_REST_ANY === '1'"; assert(src.includes(a)); src = src.replace(a, "process.env.T1848_REST_ANY !== '0'"); }
    if (file === VF && bait === 'nogate') { const a = 'if (T1848_REST_ANY) _restGate(a);'; assert(src.includes(a)); src = src.replace(a, ''); }
    if (file === WF && bait === 'nolog') { const a = 'if (st.log.length >= 500) st.log.shift();'; assert(src.includes(a)); src = src.replace(a, 'if (st.log.length >= 500) return;'); }
  }
  return compile.call(this, src, file);
};
const base = require(path.join(root, 'scripts/lib-war-snap-fixture')).create(42), V = require(VF), E = require(path.join(root, 'sim/economy-sim'));
if (process.env.T1848_MODE === 'log') {
  const st = base.war.stats(), n0 = st.log.length; for (let i = n0; i < 501; i++) base.war.warLog(2000, 'L' + i);
  const out = { n: st.log.length, first: st.log[0], last: st.log[st.log.length - 1] };
  process.stdout.write(JSON.stringify({ answer: out, bytes: JSON.stringify(out) })); process.exit(0);
}
const v = base.villages[0]; v._terrSet = new Set([1]); v._houseCells = v._houseCells || [];   // 생활층 문(땅 칸 · 집 칸)만 연다
const pid = v.npcPids[0], p = base.deps.players.get(pid); p.maxHp = 100; p.hp = 30;
const sp = process.env.T1848_MODE === 'sp', out = { mode: sp ? 'sp' : 'hl', days: [] };
for (let d = 0; d < 12; d++) {
  if (sp) V.npcLifeTick(p, base.now());   // 스폰 = 몸 걸음이 그날 돈다(요양 문)
  let restN = 0; for (const q of v.npcPids) { const a = base.deps.players.get(q); if (a && a.isNpc && (a._rest || (!sp && process.env.T1848_REST_ANY === '1' && a.hp < 60)) && (a.hp || 0) < (a.maxHp || 100)) restN++; }
  const hp = p.hp, mul = E.npcRegenMul(v.econ, v.npcPids.length), herb = (v.econ.storage && v.econ.storage.herb) || 0;
  V.__labProbe._t743Probe.daily(v);   // 날 경계(헤드리스 켬 = 여기서 같은 요양 문 → 회복 → 일 몫)
  out.days.push({ d, hp, rest: p._rest ? 1 : 0, mul, herb, restN, after: +p.hp.toFixed(6), lab: +v.econ._laborMul.toFixed(6), n: v.npcPids.length });
  if (p.hp >= 100 && d > 0 && !p._rest) break;
}
out.rest = E.NPC_HP_DAY.rest; out.work = E.NPC_HP_DAY.work;
process.stdout.write(JSON.stringify({ answer: out, bytes: JSON.stringify(out) }));
