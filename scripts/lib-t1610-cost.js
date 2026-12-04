'use strict';
// (@regress 없음 — 러너 밖 · T1610 탐침 · 제품 무변 · 읽기만)
// === scripts/lib-t1610-cost.js — 어장 번짐 틱 한 번의 비용이 어디 드나(T1610 할 일 3) ===
//   쓰는 법: T1610_COST=<폴더> T1610_ARM=<팔> NODE_OPTIONS="--require scripts/lib-t1610-cost.js" node scripts/server-baseline-check.js --make … --days 20 --vclock
//   → <폴더>/cost-<팔>-<시드>.json  { ticks, tickMs(틱 콜백 통째 CPU), diffuseMs, upsertN/Ms, deleteN/Ms, sustainMs, cells(틱마다 장부 칸 수 합), procMs(프로세스 CPU) }
//   CPU 시간으로 잰다(가상 시계가 hrtime 을 바꿔 0 이 나온다 · 탐침 자신의 getrusage 비용이 짧은 호출에 얹힌다 — upsert 는 호출당 비용이 작아 위 쪽 어림이다).
//   틱 콜백 = `setInterval` 콜백 가운데 `Fishing.diffuse` 를 부르는 것(존 어장 틱) — 전역 setInterval 을 감싸 그 하나만 잰다.
//   ⚠env `T1610_COST` 가 없거나 아이 존(argv[1] = server/zone.js)이 아니면 아무것도 안 건다.
const path = require('path'), fs = require('fs');
const A1 = process.argv[1] || '';
if (!(process.env.T1610_COST && process.env.T577_SEED && /server[\/\\]zone\.js$/.test(A1))) return;
const OUT = path.join(process.env.T1610_COST, `cost-${process.env.T1610_ARM || 'x'}-${process.env.T577_SEED}.json`);
const ROOT = path.resolve(path.dirname(A1), '..');
const Module = require('module');
const C = global.__T1610C = { ticks: 0, tickMs: 0, diffuseN: 0, diffuseMs: 0, upsertN: 0, upsertMs: 0, deleteN: 0, deleteMs: 0, sustainN: 0, sustainMs: 0, cells: 0, prune: 0 };
const cpu = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1000; };
const timed = (fn, nKey, msKey) => function () { const c0 = cpu(); try { return fn.apply(this, arguments); } finally { C[msKey] += cpu() - c0; C[nKey]++; } };
const SNIP_F = `\n;(function(){ var C = global.__T1610C; if (!C) return; var _df = module.exports.diffuse; module.exports.diffuse = function(){ var u = process.cpuUsage(); try { return _df.apply(this, arguments); } finally { var d = process.cpuUsage(u); C.diffuseMs += (d.user + d.system) / 1000; C.diffuseN++; C.cells += fishCells.size; } }; })();\n`;
const SNIP_D = `\n;(function(){ var C = global.__T1610C; if (!C) return; var wrap = function(k, n, m){ var f = module.exports[k]; if (typeof f !== 'function') return; module.exports[k] = function(){ var u = process.cpuUsage(); try { return f.apply(this, arguments); } finally { var d = process.cpuUsage(u); C[m] += (d.user + d.system) / 1000; C[n]++; } }; }; wrap('upsertFishCell', 'upsertN', 'upsertMs'); wrap('deleteFishCell', 'deleteN', 'deleteMs'); })();\n`;
const SNIP_V = `\n;(function(){ var C = global.__T1610C; if (!C) return; var f = module.exports.refreshAllFishSustain; if (typeof f !== 'function') return; module.exports.refreshAllFishSustain = function(){ var u = process.cpuUsage(); try { return f.apply(this, arguments); } finally { var d = process.cpuUsage(u); C.sustainMs += (d.user + d.system) / 1000; C.sustainN++; } }; })();\n`;
const _compile = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  if (typeof filename === 'string') {
    if (filename === path.join(ROOT, 'server', 'fishing.js')) arguments[0] = content + SNIP_F;
    else if (filename === path.join(ROOT, 'server', 'zone-local-db.js')) arguments[0] = content + SNIP_D;
    else if (filename === path.join(ROOT, 'server', 'villages.js')) arguments[0] = content + SNIP_V;
  }
  return _compile.apply(this, arguments);
};
const _si = global.setInterval;
global.setInterval = function (fn, ms) {
  if (typeof fn === 'function' && /Fishing\.diffuse/.test(Function.prototype.toString.call(fn))) { const g = fn; fn = function () { const c0 = cpu(); try { return g.apply(this, arguments); } finally { C.tickMs += cpu() - c0; C.ticks++; } }; }
  return _si.apply(this, [fn, ...Array.prototype.slice.call(arguments, 1)]);
};
function save() { try { fs.writeFileSync(OUT, JSON.stringify(Object.assign({ procMs: cpu() }, C))); } catch (e) {} }
setTimeout(function t() { save(); setTimeout(t, 20000).unref(); }, 20000).unref();
process.on('exit', save);
process.on('SIGTERM', () => process.exit(0));
