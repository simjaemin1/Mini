'use strict';
// (@regress 없음 — 러너 밖 · T1596 탐침 · 제품 무변 · 읽기만)
// === scripts/lib-t1596-live.js — 라이브 꼴(실시계 하루 24분) 판에서 어장 번짐 틱을 한 줄씩 적는다(T1596) ===
//   쓰는 법: T1596_LIVE=<폴더> T1596_ARM=<팔> NODE_OPTIONS="--require scripts/lib-t1596-live.js" node scripts/server-baseline-check.js --make … --body-day (--vclock 없음)
//   → <폴더>/live-<팔>.jsonl  한 줄 = { wall(ms · 틱 시작 Date.now), dt(날), moved, regen, cells(장부 칸 수), ms(번짐 걸린 시간) }
//   ★NODE_OPTIONS 에서 T1581 탐침보다 **앞**에 건다(탐침이 economy-sim 을 불러 fishing.js 를 올리므로 뒤에 걸면 스니펫이 안 붙는다).
//   ⚠env `T1596_LIVE` 가 없거나 아이 존(argv[1] = server/zone.js)이 아니면 아무것도 안 건다. fishing.js 끝에 스니펫을 붙여 `diffuse` 껍질만 씌운다.
const path = require('path'), fs = require('fs');
const A1 = process.argv[1] || '';
if (!(process.env.T1596_LIVE && /server[\/\\]zone\.js$/.test(A1))) return;
const OUT = path.join(process.env.T1596_LIVE, `live-${process.env.T1596_ARM || 'x'}.jsonl`);
const ROOT = path.resolve(path.dirname(A1), '..');
const Module = require('module');
global.__T1596L = { tick(t0, dt, r, cells, ms) { try { fs.appendFileSync(OUT, JSON.stringify({ wall: t0, dt, moved: r && r.moved, regen: r && r.regen, cells, ms }) + '\n'); } catch (e) {} } };
const SNIP = `\n;(function(){ var L = global.__T1596L; if (!L) return; var _df = module.exports.diffuse;
  module.exports.diffuse = function(dt, os){ var t0 = Date.now(), r = _df.apply(this, arguments); L.tick(t0, dt, r, fishCells.size, Date.now() - t0); return r; }; })();\n`;
const _compile = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  if (filename === path.join(ROOT, 'server', 'fishing.js')) arguments[0] = content + SNIP;
  return _compile.apply(this, arguments);
};
