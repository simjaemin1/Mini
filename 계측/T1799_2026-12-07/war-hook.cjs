// T1799 — 정한 날에 마을마다 진짜 편성 함수(_warConscriptIndividual)를 사본에 대고 불러 청동전사/석검/전체를 읽는다(세계엔 안 씀 · 앞뒤 지문)
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const OUT = process.env.T1799_OUT, AT = String(process.env.T1799_AT || '450,500').split(',').map(Number);
if (OUT && /zone\.js$/.test(process.argv[1] || '')) {
  const R = '/home/user/wt-farm';
  const WC = require(path.join(R, 'sim', 'war-core'));
  const Ev = require(path.join(R, 'server', 'events')), mk = Ev.createLedger;
  const res = {}; const done = new Set();
  const fp = (world) => { const h = crypto.createHash('sha1');
    for (const v of world.villages || []) { h.update(v.name + JSON.stringify(v.storage || {}) + JSON.stringify(v.counts || {}) + String(v._weapQ) + String(v._swordFrac));
      for (const n of v.npcs || []) h.update(JSON.stringify([n.id, n.currentJob, n._veteranWType, n._wsSword, n._wsSpear, n._wsSling, n._wsInit, n.skills, n.captive])); }
    return h.digest('hex'); };
  const clone = (v) => { const c = Object.assign({}, v); c.storage = Object.assign({}, v.storage || {}); c.counts = Object.assign({}, v.counts || {});
    c.npcs = (v.npcs || []).map(n => Object.assign({}, n, { skills: n.skills ? Object.assign({}, n.skills) : n.skills })); return c; };
  const pick = (m) => m ? { champ: m.composition.champion || 0, dagger: m.composition.dagger || 0, total: WC._warCompTotal ? WC._warCompTotal(m.composition) : Object.values(m.composition).reduce((a, b) => a + b, 0), comp: m.composition, weapQ: m.weapQ } : null;
  Ev.createLedger = function () {
    const L = mk.apply(this, arguments), sd = L.scanDay;
    L.scanDay = function (world, day) {
      try {
        const d = world.day | 0;
        if (AT.includes(d) && !done.has(d)) { done.add(d);
          const f0 = fp(world); const rows = [];
          for (const v of world.villages || []) {
            let def = null, war = null, err = null;
            try { def = pick(WC._warConscriptIndividual(clone(v), 'full', { defense: true })); } catch (e) { err = String(e.message).slice(0, 120); }
            try { war = pick(WC._warConscriptIndividual(clone(v), 'war', {})); } catch (e) { err = (err || '') + String(e.message).slice(0, 120); }
            rows.push({ name: v.name, N: (v.npcs || []).length, warrior: WC.warChampSlots(v), weapon: v.storage && v.storage.weapon, weapQ: v._weapQ, swordFrac: v._swordFrac,
              landTin: v.land && v.land.tin, tin: v.storage && v.storage.tin, capable: WC._warBronzeCapable(v), bzMade: v._bronzeWeaponMade || 0, stMade: v._stoneWeaponMade || 0, def, war, err });
          }
          const f1 = fp(world);
          res[d] = { fpBefore: f0, fpAfter: f1, same: f0 === f1, rows };
          fs.writeFileSync(OUT, JSON.stringify(res));
        }
      } catch (e) { res.__err = String(e && e.stack || e).slice(0, 400); fs.writeFileSync(OUT, JSON.stringify(res)); }
      return sd.apply(this, arguments);
    };
    return L;
  };
}
