// 임시 계측(러너 밖 · 판정 0): econ srand 를 날마다 흐름별로 센다 + 날 1 ~ 3 첫 굴림 열 개의 부른 자리
'use strict';
const OUT = process.env.DICE_OUT;
if (OUT && /zone\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), Module = require('module');
  const ROOT = process.cwd(), EF = path.join(ROOT, 'sim', 'economy-sim.js'), V2F = path.join(ROOT, 'sim', 'economy-sim-v2.js');
  let W = null; const rec = {}; const site = [];
  const _p = Module._extensions['.js'];
  Module._extensions['.js'] = function (m, filename) {
    if (filename === EF) { const _c = m._compile; m._compile = function (src, fn) { src += '\n;module.exports.__dc = function (f) { const r0 = srand; srand = function () { f(_curV); return r0.apply(this, arguments); }; module.exports.srand = srand; };\n'; return _c.call(this, src, fn); }; }
    const r = _p(m, filename);
    if (filename === EF && m.exports.__dc) m.exports.__dc((cv) => { const d = W ? (W.day | 0) : -1; const k = d + (cv ? ':v' : ':w'); rec[k] = (rec[k] || 0) + 1; if (d >= 1 && d <= 3 && site.length < 40) { const st = new Error().stack.split('\n').slice(3, 6).map((s) => s.trim().replace(/^at /, '').replace(ROOT, '')).join(' < '); site.push(d + (cv ? ' v ' + cv.name : ' w') + ' · ' + st); } });
    if (filename === V2F && m.exports.createWorldV2) { const c0 = m.exports.createWorldV2; m.exports.createWorldV2 = function () { const w = c0.apply(this, arguments); W = w; return w; }; }
    return r;
  };
  process.on('exit', () => { try { fs.writeFileSync(OUT, JSON.stringify({ rec, site }, null, 1)); } catch (e) {} });
}
