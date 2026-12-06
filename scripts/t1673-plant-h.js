#!/usr/bin/env node
// t1673-plant-h — 덤불 · 약초의 키를 **제 그림에서** 다시 잰다 [T1673 할 일 1]
//   키 = 그림 여섯 장(`public/assets/nature/bush0N.png` · `herb0N.png`)의 불투명(α > 8) 높이를 그리는 크기로 옮긴 평균 ÷ 32 px/m.
//   그리는 폭 = `NATURE_BASE_W[cls]` × 배율(덤불 기본 1.5 · 약초 1.25 — `40-r2-sprites.js` 를 읽는다 · 박음 0) · 그리는 높이 = 폭 × 그림 높이 ÷ 그림 폭.
//   서버 `server/snow.js SURF_H.bush · .herb` 와 반올림 cm 가 같아야 초록.
'use strict';
const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');
const ROOT = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(ROOT, 'public', 'client', '40-r2-sprites.js'), 'utf8');
const bw = JSON.parse(src.match(/const NATURE_BASE_W = (\{[^}]*\})/)[1].replace(/(\w+):/g, '"$1":'));
const scaleOf = (cls) => { const m = src.match(new RegExp(`drawNatureSprite\\('${cls}', x, y, seedX, seedY(?:, ([0-9.]+))?\\)`)); return m && m[1] ? +m[1] : 1.5; };
const PX_PER_M = 32;   // 1칸 = 1 m = 32 px(캐논 · server/war-live.js · rescue.js)
const SURF_H = require(path.join(ROOT, 'server', 'snow.js')).SURF_H;
let bad = 0;
for (const cls of ['bush', 'herb']) {
  const sc = scaleOf(cls), w = bw[cls] * sc, hs = [];
  for (let i = 1; i <= 6; i++) {
    const png = PNG.sync.read(fs.readFileSync(path.join(ROOT, 'public', 'assets', 'nature', `${cls}0${i}.png`)));
    let y0 = png.height, y1 = -1;
    for (let y = 0; y < png.height; y++) for (let x = 0; x < png.width; x++) if (png.data[(y * png.width + x) * 4 + 3] > 8) { if (y < y0) y0 = y; if (y > y1) y1 = y; }
    hs.push((y1 - y0 + 1) / png.height * (w * png.height / png.width));
  }
  const px = hs.reduce((a, b) => a + b, 0) / hs.length, cm = Math.round(px / PX_PER_M * 100);
  const okk = SURF_H && SURF_H[cls] === cm; if (!okk) bad++;
  console.log(`${okk ? '✓' : '✗'} ${cls}: 폭 ${w} px · 장마다 ${hs.map((h) => h.toFixed(1)).join(' · ')} px · 평균 ${px.toFixed(2)} px → ${cm} cm · 서버 SURF_H ${SURF_H && SURF_H[cls]}`);
}
process.exit(bad ? 1 : 0);
