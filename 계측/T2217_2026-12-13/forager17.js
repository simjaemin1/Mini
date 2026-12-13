#!/usr/bin/env node
// (@regress 없음 · T2217 · 값 무변) 마을 채집꾼 하루 몫 — 뜬 세계 db 의 마을 econ_state 로 econ 채집 식(JOBS.forager · foragerYieldsFor · storageFoodPer)을 그대로 셈.
//   1 econ 먹을 것 단위 = 2,450 kcal(T2152 와 같은 자). 쓰는 법: node 계측/T2217_2026-12-13/forager17.js <db> 마을,마을…
'use strict';
const path = require('path'); const ROOT = path.join(__dirname, '..', '..');
const E = require(path.join(ROOT, 'sim/economy-sim.js'));
const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync(process.argv[2], { readOnly: true });
for (const name of (process.argv[3] || '임업1').split(',')) {
  const row = db.prepare('select econ_state, day from villages where name = ?').get(name); if (!row) { console.log(name, '없음'); continue; }
  const v = JSON.parse(row.econ_state);
  const npcs = (v.npcs || []).filter((n) => n.currentJob === 'forager');
  const J = E.JOBS.forager, lb = J.landBoost(v), sc = v._forageScale != null ? v._forageScale : 1;
  const y = E.foragerYieldsFor(v), sw = Object.values(y).reduce((a, b) => a + b, 0);
  const sk = npcs.map((n) => ((n.skills && n.skills.foraging) || 0));
  const skMean = sk.length ? sk.reduce((a, b) => a + b, 0) / sk.length : 0;
  // 한 사람 하루(스킬 배수는 econ 의 skillMul = 1 + 스킬 꼴로 어림하지 않고 0 · 가운데 둘로 적음)
  const per = (skm) => { const base = J.base * lb * sc * skm; let fu = 0; const parts = {}; for (const [r, w] of Object.entries(y)) { const a = base * w / sw; const f = a * (E.storageFoodPer(v, r) || 0); if (f > 0) parts[r] = +(f * 2450).toFixed(0); fu += f; } return { units: +fu.toFixed(3), kcal: Math.round(fu * 2450), parts }; };
  console.log(JSON.stringify({ name, day: row.day, foragers: npcs.length, land: v.land && { fert: +(v.land.fertility || 0).toFixed(2), wood: +(v.land.wood || 0).toFixed(2), stone: +(v.land.stone || 0).toFixed(2) }, landBoost: +lb.toFixed(3), forageScale: sc, skillMean: +skMean.toFixed(2), perSkill1: per(1), perSkillMean: per(1 + skMean) }));
}
