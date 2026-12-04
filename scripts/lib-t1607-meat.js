'use strict';
// (@regress 없음 — 러너 밖 · T1607 탐침 · 제품 무변 · 읽기만)
// === scripts/lib-t1607-meat.js — 마을-날마다 econ 고기 산출(`dailyProductionBuf.meat`)을 하루 경계에 적는다(몫 가르기 팔 넷이 같은 자로 고기를 재게) ===
//   쓰는 법: T1607_MEAT=<폴더> NODE_OPTIONS="--require scripts/lib-t1607-meat.js" node scripts/t1331-run.js …  (env 없거나 존 아이가 아니면 무동작 · 세계 0 — 읽기만)
//   감는 곳: villages `_t1195HuntIn`(하루 경계 · 마을마다 한 번 — lib-t1589-probe 와 같은 자리). 줄: {d, v, pre, post, stock} (pre/post = 경계 앞뒤 `dailyProductionBuf.meat` · stock = 곳간 고기)
const path = require('path'), fs = require('fs');
const A1 = process.argv[1] || '';
if (!(process.env.T1607_MEAT && /server[\/\\]zone\.js$/.test(A1))) return;
const DIR = process.env.T1607_MEAT, ROOT = path.resolve(path.dirname(A1), '..');
try { fs.mkdirSync(DIR, { recursive: true }); } catch (e) {}
const JL = path.join(DIR, 'meat.jsonl'); try { fs.writeFileSync(JL, ''); } catch (e) {}
const buf = [];
const flush = () => { if (buf.length) { try { fs.appendFileSync(JL, buf.join('\n') + '\n'); } catch (e) {} buf.length = 0; } };
global.__T1607M = { rec(vil, pre, post) { try { const ev = vil.econ, w = ev && ev._world; const d = w && typeof w.day === 'number' ? w.day : (ev && ev.day); buf.push(JSON.stringify({ d, v: vil.name, pre, post, stock: +((ev && ev.storage && ev.storage.meat) || 0).toFixed(2) })); if (buf.length >= 400) flush(); } catch (e) {} },
  read(vil) { try { return +((vil.econ.dailyProductionBuf && vil.econ.dailyProductionBuf.meat) || 0).toFixed(3); } catch (e) { return null; } } };
process.on('exit', flush);
const Module = require('module');
const SNIP = `\n;(function(){ var M = global.__T1607M; if (!M || typeof _t1195HuntIn !== 'function') return; var o = _t1195HuntIn; _t1195HuntIn = function(vil){ var a; try { a = M.read(vil); } catch (e) {} var r = o.apply(this, arguments); try { M.rec(vil, a, M.read(vil)); } catch (e) {} return r; }; })();\n`;
const _compile = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  if (typeof filename === 'string' && filename === path.join(ROOT, 'server', 'villages.js')) arguments[0] = content + SNIP;
  return _compile.apply(this, arguments);
};
