'use strict';
// T1843 작은 판 — 출정에서 풀리는 몸(`_warReleasePid`)의 HP 와 그 뒤 마을 몸 회복 길(요양 문 `npcLifeTick` · 날 경계 회복 `_lifeDaily`).
// env: T1843_HP(풀리기 앞 HP · 기본 30) · T1843_SOURCE_REF(그 커밋의 villages.js 로) · T1843_BAIT(제품 한 줄 바꾼 미끼: 'default' 끔 기본을 켬으로 · 'noknob' 켬 줄을 지움)
const Module = require('module'), path = require('path'), cp = require('child_process'), assert = require('assert');
const root = path.join(__dirname, '..'), VF = path.join(root, 'server/villages.js');
const compile = Module.prototype._compile;
Module.prototype._compile = function (src, file) {
  if (file === VF) {
    if (process.env.T1843_SOURCE_REF) { const r = cp.spawnSync('git', ['show', process.env.T1843_SOURCE_REF + ':server/villages.js'], { cwd: root, encoding: 'utf8', maxBuffer: 1e8 }); assert.strictEqual(r.status, 0, r.stderr); src = r.stdout; }
    const bait = process.env.T1843_BAIT;
    if (bait === 'default') { const a = "process.env.T1843_RELEASE_HP === '1'"; assert(src.includes(a)); src = src.replace(a, "process.env.T1843_RELEASE_HP !== '0'"); }
    if (bait === 'noknob') { const a = "if (!T1843_RELEASE_HP) _setHp(p, p.maxHp || 100, 'release');"; assert(src.includes(a)); src = src.replace(a, "_setHp(p, p.maxHp || 100, 'release');"); }
  }
  return compile.call(this, src, file);
};
const base = require(path.join(root, 'scripts/lib-war-snap-fixture')).create(42), H = base.H, V = require(VF), E = require(path.join(root, 'sim/economy-sim'));
const v = base.villages[0]; v._terrSet = new Set([1]); v._houseCells = v._houseCells || [];   // 생활층 문(땅 칸 · 집 칸)만 연다 — 몸 판정은 제품 그대로
const pid = v.npcPids[0], p = base.deps.players.get(pid);
p._muster = true; p.simWar = true; base.deps.npcs.delete(pid); p.maxHp = 100; p.hp = +(process.env.T1843_HP || 30);
H._warReleasePid(pid);
const out = { hp0: p.hp, inNpcs: base.deps.npcs.has(pid), days: [] };
for (let d = 0; d < 12; d++) {
  V.npcLifeTick(p, base.now());   // 요양 문(hp < 60 % 이면 든다 · 가득이면 나온다)
  const rest = p._rest ? 1 : 0, hp = p.hp, mul = E.npcRegenMul(v.econ, v.npcPids.length), herb = (v.econ.storage && v.econ.storage.herb) || 0;
  let restN = 0; for (const q of v.npcPids) { const a = base.deps.players.get(q); if (a && a.isNpc && a._rest && (a.hp || 0) < (a.maxHp || 100)) restN++; }
  V.__labProbe._t743Probe.daily(v);   // 날 경계(회복 줄 · `NPC_HP_DAY` × `npcRegenMul`)
  out.days.push({ d, rest, hp, mul, herb, restN, after: +p.hp.toFixed(6) });
  if (p.hp >= p.maxHp && !rest && d > 0) break;
}
out.rest = E.NPC_HP_DAY.rest; out.work = E.NPC_HP_DAY.work;
process.stdout.write(JSON.stringify({ answer: out, bytes: JSON.stringify(out) }));
