// T2179 덧 — 나무 곳간을 줄이는 자리 전수(읽기만 · 값 무변 · 랩 · 서버 둘 다). NODE_OPTIONS 맨 앞 --require · env T2179_WS=<파일 머리>.
//   마을마다 `v.storage` 의 'wood' 칸을 접근자(getter/setter)로 감싸 줄어든 몫을 부른 자리(스택의 첫 sim/server 줄 · 파일:줄)별로 더한다.
//   감싸는 때 = economy-sim.js 땔감 줄(마을 틱마다 한 번)을 처음 지날 때. 늘어난 몫도 자리별로(벤 · 받은 짐 · 되돌림).
'use strict';
const OUT = process.env.T2179_WS; if (!OUT) return;
const Module = require('module'), _c = Module.prototype._compile, fs = require('fs');
const DEC = {}, INC = {}, done = new WeakSet(); let n = 0;
function site() { const st = new Error().stack.split('\n'); for (let i = 3; i < st.length; i++) { const m = st[i].match(/(sim|server)[\/\\]([\w.-]+\.js):(\d+)/); if (m) return m[2] + ':' + m[3]; } return '?'; }
function wrap(s) { if (!s || done.has(s)) return; done.add(s); n++; let val = s.wood || 0;
  Object.defineProperty(s, 'wood', { configurable: true, enumerable: true, get() { return val; },
    set(x) { const d = (+x || 0) - (+val || 0); if (d < -1e-12) { const k = site(); DEC[k] = (DEC[k] || 0) - d; } else if (d > 1e-12) { const k = site(); INC[k] = (INC[k] || 0) + d; } val = x; } }); }
global.__t2179WS = (v) => wrap(v && v.storage);
const ANC = 'v._fuelCov = fuelNeed > 0 ? (strawFuel + _lowFuel + fuelFromWood) / fuelNeed : 1;';
Module.prototype._compile = function (content, filename) {
  if (/sim[\/\\]economy-sim\.js$/.test(filename) && content.includes(ANC)) content = content.replace(ANC, ANC + ' if (global.__t2179WS) global.__t2179WS(v);');
  return _c.call(this, content, filename);
};
function dump() { try { fs.writeFileSync(OUT + '.' + process.pid + '.json', JSON.stringify({ n, DEC, INC })); } catch (e) {} }
setInterval(dump, 30000).unref(); process.on('exit', dump);
