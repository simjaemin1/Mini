'use strict';
// Read-only daily observer, active only in the actual server child.
if (process.env.T577_OUT && process.env.T1621_POP_OUT) {
  const fs = require('fs'), path = require('path');
  const root = path.resolve(__dirname, '../..'), Ev = require(path.join(root, 'server/events'));
  const mk = Ev.createLedger, rows = [], seen = new Map();
  Ev.createLedger = function (...args) {
    const L = mk.apply(this, args), scan = L.scanDay;
    L.scanDay = function (world, day, ...rest) {
      const V = require(path.join(root, 'server/villages')), S = V.__t740 ? V.__t740() : null;
      const villages = (world.villages || []).map(e => {
        const v = S && S.villages.find(v => v.econ === e), ids = e.npcs.map(n => n.id == null ? n.pid : n.id), prev = seen.get(e.name);
        const added = prev ? e.npcs.filter(n => !prev.has(n.id == null ? n.pid : n.id)).map(n => ({ id:n.id, pid:n.pid, age:n.age, hp:n.hp, currentJob:n.currentJob })) : [];
        seen.set(e.name, new Set(ids));
        return {name:e.name, pop:v && v.pop, econ:e.npcs.length, roster:ids.length, bodies:v && v.npcPids.length, added};
      });
      rows.push({day, villages});
      return scan.call(this, world, day, ...rest);
    };
    return L;
  };
  process.on('exit', () => fs.writeFileSync(process.env.T1621_POP_OUT, JSON.stringify(rows)));
}
