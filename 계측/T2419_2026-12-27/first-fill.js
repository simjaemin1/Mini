#!/usr/bin/env node
// T2419 할 일 3 — 손님이 낸 것이 단계를 처음 채우는 꼴마다 +1(`done`)이 붙나. 제품 `playerSiteGive` 와 크루 하루(`houseCrewDay`)의 단계 넘김(자재를 빼고 한 단계)을 그대로 쓴다.
'use strict';
const path = require('path'), R = path.join(__dirname, '..', '..'), l = console.log; console.log = () => {};
const V = require(path.join(R, 'server/villages.js')), E = require(path.join(R, 'sim/economy-sim.js')); console.log = l;
const mk = (stage, mat) => ({ _site: { stage, mat: Object.assign({}, mat) }, econ: { storage: {} } });
const give = (v, w) => { const r = V.playerSiteGive(v, Object.assign({}, w), w); return r.done ? 1 : 0; };
const adv = (v) => { const n = E.hutEconStage(v._site.stage); for (const k in n) v._site.mat[k] = (v._site.mat[k] || 0) - n[k]; v._site.stage++; };
const run = (name, f) => console.log(`${name}\t+${f()}`);
run('한 번에 이번 단계만(나무 6 · 돌 11) → 다음 단계(나무 4)', () => { const v = mk(1); let n = give(v, { wood: 6, stone: 11 }); adv(v); return n + give(v, { wood: 4 }); });
run('나눠서(나무 6 → 돌 6 → 돌 5) → 다음 단계(나무 4)', () => { const v = mk(1); let n = give(v, { wood: 6 }) + give(v, { stone: 6 }) + give(v, { stone: 5 }); adv(v); return n + give(v, { wood: 4 }); });
run('한 번에 두 단계 몫(나무 10 · 돌 11)', () => { const v = mk(1); let n = give(v, { wood: 10, stone: 11 }); adv(v); return n + give(v, { wood: 4 }); });
run('나무 10 먼저(두 단계 몫) → 돌 11', () => { const v = mk(1); let n = give(v, { wood: 10 }) + give(v, { stone: 11 }); adv(v); return n + give(v, { wood: 4 }); });
run('손님 나무 6 · 돌 10 → 크루가 0.63', () => { const v = mk(1); let n = give(v, { wood: 6, stone: 10 }); v._site.mat.stone = E.hutEconStage(1).stone; return n; });
run('크루가 돌을 다 놓고 손님이 나무 6', () => give(mk(1, { stone: E.hutEconStage(1).stone }), { wood: 6 }));
run('지붕 단계(자재 없음)에 나무 4', () => give(mk(3), { wood: 4 }));
