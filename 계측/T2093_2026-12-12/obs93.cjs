// T2093 관찰기(값 무변 · 메모리 안 글자 덧 · 정본 파일 무접촉): 자급 인출(`tickSubsistence`)이 칸마다 뺀 단위 · 식단(`consumeFood`)이 먹은 단위를 400날 누계로.
//   열량 = 단위 × `storageFoodPer`(하루치 배수) × 2,450. 출력 = T2093_OBS 폴더의 obs93-<pid>.json(마을-날 510 번마다 덮어씀 · 끝 줄 = 마지막 쓰기).
'use strict';
const OUT = process.env.T2093_OBS; if (!OUT) return;
const fs = require('fs'), path = require('path'), Module = require('module');
const A = { sub: {}, eat: {}, calls: 0, days: 0, lastDay: null, hooks: {} };
let E = null;
const per = (v, r) => { try { return E ? (+E.storageFoodPer(v, r) || 0) : 0; } catch (e) { return 0; } };
const diet = (v, r) => { try { return E ? !!E.t2093DietEats(v, r) : null; } catch (e) { return null; } };
const add = (T, v, r, q) => { if (!(q > 0)) return; const o = T[r] || (T[r] = { u: 0, kcal: 0, diet: null }); o.u += q; o.kcal += q * per(v, r) * 2450; if (o.diet === null) o.diet = diet(v, r); };
const dump = () => { try { fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, `obs93-${process.pid}.json`), JSON.stringify(A)); } catch (e) {} };
globalThis.__t2093Sub = (v, r, q, day) => { add(A.sub, v, r, q); if (day !== A.lastDay) { A.lastDay = day; A.days++; } if (++A.calls % 6000 === 0) dump(); };
globalThis.__t2093Eat = (v, eaten) => { for (const r in eaten) add(A.eat, v, r, +eaten[r] || 0); };
const N1 = '    const take = Math.min(need, have);\n    v.storage[r] = have - take;';
const N2 = '  if (foodConsOn()) for (const r in eaten) _cons(v, r, eaten[r]);';
const orig = Module.prototype._compile;
Module.prototype._compile = function (src, fn) {
  if (/sim[\\/]economy-sim-v2\.js$/.test(fn)) { A.hooks.v2 = src.split(N1).length - 1; src = src.replace(N1, N1 + '\n    if (globalThis.__t2093Sub) globalThis.__t2093Sub(v, r, take, day);'); }
  else if (/sim[\\/]economy-sim\.js$/.test(fn)) { A.hooks.v1 = src.split(N2).length - 1; src = src.replace(N2, '  if (globalThis.__t2093Eat) globalThis.__t2093Eat(v, eaten);\n' + N2); }
  const r = orig.call(this, src, fn);
  if (/sim[\\/]economy-sim\.js$/.test(fn)) E = this.exports;
  return r;
};
process.on('exit', dump);
