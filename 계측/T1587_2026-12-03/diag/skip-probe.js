'use strict';
// (T1587 진단 귀 — 읽기만 · 제품 파일 무변) 메모리에서만 server/villages.js 의 T1382 PreSpawn "건넘" 줄 앞에 한 줄 로그를 끼워 읽는다. env T1587_SKIPLOG=<파일>
if (!process.env.T577_SEED || !/server[\/\\]zone\.js$/.test(process.argv[1] || '') || !process.env.T1587_SKIPLOG) return;
const Module = require('module'), _c = Module.prototype._compile;
const A = "if (x.vil.npcPids.length !== x.i || x.vil.npcPids.length >= cap(x.vil)) { _t1382Stat.skip++; continue; }";
const B = "if (x.vil.npcPids.length !== x.i || x.vil.npcPids.length >= cap(x.vil)) { try { require('fs').appendFileSync(process.env.T1587_SKIPLOG, JSON.stringify({ v: x.vil.dbId, i: x.i, len: x.vil.npcPids.length, cap: cap(x.vil), econN: x.vil.econ.npcs.length, pid: x.pid }) + '\\n'); } catch (e) {} _t1382Stat.skip++; continue; }";
Module.prototype._compile = function (content, filename) {
  if (/server[\/\\]villages\.js$/.test(filename) && content.includes(A)) content = content.replace(A, B);
  return _c.call(this, content, filename);
};
