#!/usr/bin/env node
// [T2463] T2460 aim-count.js 그대로 + 자갈 줄은 칸의 줍기 지목(`pickAim`)을 실어 누른다 · 돌괭이를 든 자갈 줄 둘을 더함. 쓰는 법: node aim63.js [마을마다 개체 수]
'use strict';
const fs = require('fs'), path = require('path'), F = path.join(__dirname, '..', 'T2460_2026-12-30', 'aim-count.js'); let s = fs.readFileSync(F, 'utf8').replace(/^#!.*/, '');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error('자리 ' + a.slice(0, 50)); s = s.replace(a, () => b); };
rep("['바위 곁 자갈', 'rock', '도끼', 100]", "['바위 곁 자갈', 'rock', '도끼', 100], ['바위 곁 자갈', 'rock', '돌괭이', 100], ['바위 곁 자갈', 'rock', '도끼', 80]");
rep('return a && a.id; }"', 'return a && (a.pick ? { pick: a.pick } : a.id); }"');
rep("guide: [{ k: 'E' }] }, I(p))", "guide: [{ k: 'E' }], ...(t.k[0].indexOf('자갈') >= 0 ? { pickAim: X.onbPickOf(I(p), { item: 'pebble', res: 'rock', at: r }) } : {}) }, I(p))");
rep('H.tryGather(p, id == null ? undefined : id);', 'if (id && id.pick) H.tryGather(p, undefined, undefined, id.pick); else H.tryGather(p, id == null ? undefined : id);');
new Function('require', '__dirname', 'process', s)((p) => require(p), path.dirname(F), process);
