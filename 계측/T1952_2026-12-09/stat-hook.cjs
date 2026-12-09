// T1952 — 존 아이에서 t1952Stat 을 파일로(판 끝 · 그리고 econ 하루마다)
const Module = require('module'), _c = Module.prototype._compile;
const OUT = process.env.T1952_STAT_OUT || '/tmp/t1952/stat.json';
Module.prototype._compile = function (content, filename) {
  if (/server\/villages\.js$/.test(filename)) {
    content += "\n;{ const __fs = require('fs'); let __ld = -1; const __w = () => { try { __fs.writeFileSync(" + JSON.stringify(OUT) + " + '.' + process.pid, JSON.stringify(Object.assign({ day: state.world && state.world.day, pid: process.pid, land: (typeof _t1466L !== 'undefined') ? { st: _t1466L.st, ready: _t1466L.ready, k: _t1466L.k, cpu: _t1466L.cpu } : null }, module.exports.t1952Stat ? module.exports.t1952Stat() : {}))); } catch (e) {} };\n"
      + "  const __o = module.exports.onGameTick; if (__o) module.exports.onGameTick = function (now) { const r = __o.apply(this, arguments); const d = state.world ? state.world.day | 0 : -1; if (d !== __ld) { __ld = d; __w(); try { const t = module.exports.t1952Stat ? module.exports.t1952Stat() : {}; __fs.appendFileSync(" + JSON.stringify(OUT) + " + '.days.' + process.pid, JSON.stringify({ d, ms: Date.now(), add: t.add, again: t.again, dug: t.dug, changed: t.changed, q: t.q }) + '\\n'); } catch (e) {} } return r; };\n"
      + "  process.on('exit', __w); }\n";
  }
  return _c.call(this, content, filename);
};
