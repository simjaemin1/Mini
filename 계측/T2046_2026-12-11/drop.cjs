// T2046 PM 읽음 확인 — 고침 하나를 빼고 돈다(메모리 안 글자만 · T2046_DROP=1 ① 뺌 · =2 ② 뺌)
const Module = require('module'), _c = Module.prototype._compile, path = require('path');
const D = process.env.T2046_DROP;
const R1 = [["      if (T1438_DECAY && _t2046Out(b)) continue;", "      // ① 뺌"], ["  _t2046TabSlice();   // ★[T2046 ①]", "  // ① 뺌"]];
const R2 = [["...((T1438_DECAY && Number.isFinite(b._born)) ? { _born: b._born } : null)", "...null"], ["  if (T1438_DECAY && Number.isFinite(b._born)) e._born = b._born;", "  // ② 뺌"],
  [", _born: r.created_at })) n++;", " })) n++;"], ["b._born = (buildings.get(b.id) !== b && b.dbId) ? _t2046Created(b.dbId) : Date.now();", "b._born = Date.now();"]];
Module.prototype._compile = function (content, filename) {
  if (D && filename.endsWith(path.join('server', 'zone.js'))) {
    for (const [a, b] of (D === '1' ? R1 : R2)) { const n = content.split(a).length - 1; if (!n) { process.stdout.write('@@' + JSON.stringify({ err: 'drop 자리 0: ' + a }) + '\n'); process.exit(3); } content = content.split(a).join(b); }
  }
  return _c.call(this, content, filename);
};
