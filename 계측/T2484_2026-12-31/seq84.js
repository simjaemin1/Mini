#!/usr/bin/env node
// T2484 — node seq84.js <판 폴더> <마을> [몇 분부터] [몇 분까지] [글자 수] : 한 손님의 칸 차례를 같은 칸끼리 접어 본다(시작 분 · 든 초 · 처음 걸음 → 끝 걸음 · 허기 · 물 · 짐)
'use strict';
const fs = require('fs'), [, , d, v, a = 0, b = 99, w = 60] = process.argv, r = JSON.parse(fs.readFileSync(d + '/run.json')).guests.find((x) => x.vname === v), O = [], st = (g) => { const m = /모두 ([\d,]+)걸음/.exec(g) || /([\d,]+)걸음/.exec(g); return m ? m[1] : /바로 앞/.test(g) ? '앞' : ''; };
for (const s of r.segs.filter((x) => x.dur > 0)) { if (s.start + s.dur < a * 60 || s.start > b * 60) continue; const l = O[O.length - 1]; if (l && l.item === s.item) { l.dur = s.start + s.dur - l.start; l.to = st(s.guide) || l.to; } else O.push({ start: s.start, dur: s.dur, item: s.item, g: s.guide, from: st(s.guide), to: st(s.guide) }); }
for (const o of O) { const k = ((r.sick || []).filter((x) => x[0] <= o.start + 3).pop() || [0, {}])[1]; console.log(`${(o.start / 60).toFixed(1)} ${o.dur}s ${o.item}${o.from || o.to ? ` [${o.from}→${o.to}]` : ''} ${k.hu | 0}/${k.th | 0} ${k.kg}kg×${k.mv} ${o.g.replace(/^(배가 고픕니다|목이 마릅니다)\. /, '').slice(0, +w)}`); }
