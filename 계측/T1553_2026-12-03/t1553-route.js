#!/usr/bin/env node
// 0-가 고정 경로 만들기 — 출발 = 존 광장 → 가까운 마을부터 차례로 가운데(청크 경계 · 마을 안 · 들판을 다 지난다) · 300초 × 64 px/s = 19,200 px 를 넘길 때까지.
// 쓰는 법: node t1553-route.js > route-300s.json (한 번 만들어 커밋 — 모든 판이 이 파일을 읽는다)
'use strict';
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const SY = require(path.join(ROOT, 'scripts', 't1446-synth'));
const l = console.log; console.log = () => {}; let V; try { V = SY.villageCenters(); } finally { console.log = l; }
const { ZONES } = require(path.join(ROOT, 'server', 'zone-config')), SQ = ZONES.hanbando.mainSquare;
const left = V.vils.map((v) => [v.cx * 32 + 16, v.cy * 32 + 16]); const pts = [[SQ.x, SQ.y]]; let dist = 0;
while (left.length && dist < 19200 + 600) { const [x, y] = pts[pts.length - 1]; let bi = 0, bd = Infinity; for (let i = 0; i < left.length; i++) { const d = Math.hypot(left[i][0] - x, left[i][1] - y); if (d < bd) { bd = d; bi = i; } } dist += bd; pts.push(left.splice(bi, 1)[0]); }
console.log(JSON.stringify({ speedPxPerSec: 64, seconds: 300, totalPx: Math.round(dist), start: pts[0], waypoints: pts }));
