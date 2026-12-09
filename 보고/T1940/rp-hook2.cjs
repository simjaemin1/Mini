const Module = require('module'), _c = Module.prototype._compile;
const LOG = '/tmp/t1940/rp2.log';
const W = new Set((process.env.T1940_KEYS || '1_12,24_29,17_20,17_33').split(','));
Module.prototype._compile = function (content, filename) {
  if (/server\/villages\.js$/.test(filename)) {
    const lines = content.split('\n');
    for (let i = 0; i < lines.length; i++) if (lines[i].includes('state.routeCache.set(')) lines[i] = lines[i].split('state.routeCache.set(').join(`__RS('L${i + 1}', `);
    content = lines.join('\n');
    content = "function __RS(tag, k, v) { if (" + JSON.stringify([...W]) + ".includes(String(k))) { let L = 0; if (v) for (let i = 1; i < v.length; i++) L += Math.hypot(v[i].x - v[i-1].x, v[i].y - v[i-1].y); require('fs').appendFileSync('" + LOG + "', process.pid + ' SET ' + k + ' ' + tag + ' len=' + (v ? v.length : 0) + ' plen=' + Math.round(L) + ' day=' + (state.world && state.world.day) + ' ' + new Error().stack.split('\\n').slice(2, 6).map((s) => s.trim().replace(/\\(.*villages\\.js:/, '(:')).join(' < ') + '\\n'); } return state.routeCache.set(k, v); }\n" + content;
  }
  return _c.call(this, content, filename);
};
