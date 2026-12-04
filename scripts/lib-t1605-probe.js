'use strict';
// T1605 읽기 전용 보충 탐침: 기존 탐침의 not_dispatched 몸날과 실제 생활 라벨을 결합.
require('./lib-t1589-probe');
const H = global.__T1589P;
if (!H) return;
const fs = require('fs'), path = require('path');
const rows = [], seen = new Map();
const origPost = H.postLife;
H.postLife = function(p, now, R) {
  origPost.apply(this, arguments);
  if (!R) return;
  let o = seen.get(p.pid); if (!o) seen.set(p.pid, o = { R, labels: {}, n: 0, s: {} });
  const lab = p._lifeAct || '(없음)'; o.labels[lab] = (o.labels[lab] || 0) + 1; o.n++;
  const V = require('../server/villages'); const s = V.t1295S(p); o.s[s] = (o.s[s] || 0) + 1;
};
const origPre = H.preIn;
H.preIn = function(v) {
  const pl = H.V && H.V.state.deps.players, day = v.econ && v.econ._world && v.econ._world.day;
  if (pl) for (const pid of v.npcPids || []) {
    const p = pl.get(pid), o = seen.get(pid); if (!p || p.simJob !== 'hunter') continue;
    const R = o && o.R;
    const top0 = !(R && R.own) && !p._t1195At && !(R && R.at) && !(R && R.maxD > 300) && !(R && R.see) && !(R && R.chase) && !(Math.max(R ? R.kil : 0, p._huntKil || 0) > 0);
    const nd = top0 && !(R && R.rest) && !!p._workSite && !(R && R.wsD > 0 && R.wsD <= 300) && !(R && R.huntOn);
    rows.push({ v: v.name, day, pid, notDispatched: !!nd, labels: o ? o.labels : {}, calls: o ? o.n : 0, scale: o ? o.s : {}, maxD: R ? R.maxD : null, site: p._workSite ? [p._workSite.x,p._workSite.y] : null, pos:[p.x,p.y], target:[p.targetX,p.targetY], behavior:p.behavior, lifeTask:p._lifeTask && p._lifeTask.k });
    seen.delete(pid);
  }
  return origPre.apply(this, arguments);
};
process.on('exit', () => fs.writeFileSync(path.join(process.env.T1589_PROBE, 'actual.json'), JSON.stringify(rows)));
