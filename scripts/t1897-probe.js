'use strict';
// Read-only module-load observation; no source file or simulation state writes.
const fs = require('fs'),
  path = require('path'),
  Module = require('module');
if (!process.env.T1897_OUT || !/server[\\/]zone\.js$/.test(process.argv[1] || '')) return;
const ROOT = path.resolve(__dirname, '..'),
  DIR = process.env.T1897_OUT;
fs.mkdirSync(DIR, { recursive: true });
const C = require('../server/crops'),
  K = require('../server/kcal');
let ST,
  ctx = null,
  task = null,
  seq = 0;
const planted = [],
  cropIds = new WeakMap(),
  readyCache = new Map(),
  seen = new Set(),
  names = new Set(),
  byEcon = new WeakMap();
const matches = {},
  counts = { daily: 0, switches: 0, farmerDepartures: 0, plants: 0, harvests: 0 };
function emit(file, o) {
  fs.appendFileSync(path.join(DIR, file + '.jsonl'), JSON.stringify(o) + '\n');
}
function rd(e) {
  const k = e.c + ':' + e.p;
  if (!readyCache.has(k)) readyCache.set(k, C.readyDay(e.c, e.p));
  return readyCache.get(k);
}
function stand(v, day) {
  let flow = 0,
    ripe = 0,
    noReady = 0,
    n = 0;
  const remaining = {};
  for (const [k, e] of v._crop || []) {
    n++;
    const r = rd(e);
    if (r == null) {
      noReady++;
      continue;
    }
    const left = Math.max(0, r - day);
    remaining[left] = (remaining[left] || 0) + 1;
    if (r <= day) {
      ripe++;
      continue;
    }
    const u = Math.max(
      0,
      Math.floor(
        C.harvestUnits(e.c, { supply: v._drySet.has(k) ? 1 : 5, seedFresh: 1 }) *
          Math.max(0, Math.min(1, e.q ?? 1)) +
          1e-9,
      ),
    );
    flow += (+K.econUnitsOf(e.c, u) || 0) / (r - day);
  }
  return { cells: n, futureFoodPerDay: flow, ripe, unresolvedReady: noReady, remaining };
}
const G = (global.__T1897 = {
  start(v, d) {
    const p = ctx;
    ctx = {
      v,
      day: d,
      trace: {
        gates: [],
        filters: [],
        prices: {},
        costs: [],
        population: v.npcs.length,
        tool: (v.storage.tool || 0) + (v.storage.bronze_tool || 0) + (v.storage.iron_tool || 0),
        stone: v.storage.stone || 0,
      },
    };
    return p;
  },
  end(old) {
    ctx = old;
  },
  actual(gain, cost) {
    if (ctx) ctx.trace.actual = { gain, cost };
  },
  gate(line) {
    if (ctx) ctx.trace.gates.push(line);
  },
  startPick(v, data) {
    if (ctx && ctx.v === v) Object.assign(ctx.trace, data);
  },
  filter(v, j, score, cap, count, yes) {
    if (ctx && ctx.v === v)
      ctx.trace.filters.push({ job: j, score, cap, count, included: yes, why: yes ? null : 'slot_full' });
    return yes;
  },
  rank(v, a, kind) {
    if (ctx && ctx.v === v) {
      ctx.trace.rank = a.map((x) => [x[0], x[1]]);
      ctx.trace.kind = kind;
    }
  },
  terms(v, o) {
    if (ctx && ctx.v === v) ctx.trace.terms = o;
  },
  price(v, k, val) {
    if (ctx && ctx.v === v) ctx.trace.prices[k] = val;
    return val;
  },
  cost(v, n, val) {
    if (ctx && ctx.v === v) ctx.trace.costs.push({ id: n.id, job: n.currentJob, cost: val });
    return val;
  },
  switched(v, n, d, oldJob) {
    counts.switches++;
    if (oldJob !== 'farmer' || n.currentJob === 'farmer') return;
    counts.farmerDepartures++;
    const V = byEcon.get(v) || ST.byEcon.get(v);
    const s = V ? stand(V, d) : null;
    const tr = ctx && ctx.v === v ? ctx.trace : null;
    emit('departures', {
      day: d,
      name: v && v.name,
      id: n.id,
      to: n.currentJob,
      counts: { ...v.counts },
      trace: tr,
      standing: s,
    });
  },
  daily(v, d) {
    if (!ST || !ST.ready) return;
    const V = ST.byEcon.get(v);
    if (!V) return;
    byEcon.set(v, V);
    const key = V.dbId + ':' + d;
    if (seen.has(key)) throw Error('duplicate econ day ' + key);
    seen.add(key);
    names.add(V.name);
    const P = ST.deps.players;
    let body = 0;
    for (const id of V.npcPids || []) {
      const p = P.get(id);
      if (p && p.simJob === 'farmer') body++;
    }
    const crops = [];
    let ripe = 0;
    for (const [k, e] of V._crop || []) {
      if (C.isReady(e.c, e.p, d)) ripe++;
      crops.push([k, e.c, e.p, e.q ?? 1]);
    }
    counts.daily++;
    emit('days', {
      day: d,
      name: V.name,
      id: V.dbId,
      bodyFarmers: body,
      econFarmers: (v.npcs || []).filter((n) => n.currentJob === 'farmer').length,
      cells: crops.length,
      ripe,
      crops,
      pop: v.npcs.length,
      fd: v._fdDeadTot || 0,
    });
  },
  task(v, p, k, d, f) {
    const prev = task,
      old = v._crop.get(k);
    const t = (task = { v, k, d, harvest: false });
    let ok;
    try {
      ok = f();
    } finally {
      task = prev;
    }
    const e = v._crop.get(k);
    if (!old && e) {
      const x = { id: ++seq, name: v.name, k, c: e.c, p: e.p, day: d, harvested: false };
      cropIds.set(e, x);
      planted.push(x);
      counts.plants++;
      emit('plants', x);
    }
    if (t.harvest && old) {
      const x = cropIds.get(old);
      counts.harvests++;
      if (x && !x.harvested) {
        x.harvested = true;
        x.harvestDay = d;
      }
      emit('harvests', { id: x && x.id, name: v.name, k, day: d, c: old.c, p: old.p, tracked: !!x });
    }
    return ok;
  },
  cropResult(r) {
    if (task && r === 'harvest') task.harvest = true;
    return r;
  },
});
function once(s, a, b, name) {
  const n = s.split(a).length - 1;
  if (n !== 1) throw Error(name + ' matches ' + n);
  matches[name] = n;
  return s.replace(a, b);
}
const comp = Module.prototype._compile;
Module.prototype._compile = function (src, file) {
  if (file === path.join(ROOT, 'server/villages.js'))
    src += `\n;global.__T1897.state=state;global.__T1897.cap=NPC_CAP_PER_VILLAGE;
 var _t1897Do=_lifeDoTask0;_lifeDoTask0=function(v,p,k,d){return global.__T1897.task(v,p,k,d,()=>_t1897Do(v,p,k,d));};
 var _t1897Crop=cropDoTask;cropDoTask=function(){return global.__T1897.cropResult(_t1897Crop.apply(this,arguments));};`;
  if (file === path.join(ROOT, 'sim/economy-sim.js')) {
    let a = src.indexOf('function pickDeficitJob_rational('),
      b = src.indexOf('\nfunction ', a + 20);
    let part = src.slice(a, b);
    part = once(
      part,
      '  // ★S2 도구 자본 우선',
      '  global.__T1897.startPick(v,{N,cap:{...cap},counts:{...counts},foodEquiv,land:{...v.land}});\n  // ★S2 도구 자본 우선',
      'pick-start',
    );
    part = once(
      part,
      '].filter(([j]) => hasSlot(v, j, cap, counts));',
      '].filter(([j,score]) => global.__T1897.filter(v,j,score,cap[j]||0,counts[j]||0,hasSlot(v,j,cap,counts)));',
      'food-filter',
    );
    part = once(
      part,
      '  foodOpts.sort((a, b) => b[1] - a[1]);',
      "  global.__T1897.rank(v,foodOpts,'famine_food_per_day');\n  foodOpts.sort((a, b) => b[1] - a[1]);",
      'food-rank',
    );
    part = once(
      part,
      '  _cands.sort((a, b) => b[1] - a[1]);',
      "  global.__T1897.rank(v,_cands,'normal_100day_value');\n  _cands.sort((a, b) => b[1] - a[1]);",
      'normal-rank',
    );
    part = once(
      part,
      '    _t1545Stat.picks++;',
      "    global.__T1897.rank(v,_r,'scale');\n    _t1545Stat.picks++;",
      'scale-rank',
    );
    let offset = src.slice(0, a).split('\n').length;
    part = part
      .split('\n')
      .map((l, i) =>
        l.trim().startsWith('//')
          ? l
          : l.replace(
              /return ('[^']+'|_r\[0\]\[0\]|foodOpts\[0\]\[0\]|_cands\[0\]\[0\]|_t1545R\[0\]\[0\]);/g,
              (m, x) => `return (global.__T1897.gate(${offset + i}),${x});`,
            ),
      )
      .join('\n');
    src = src.slice(0, a) + part + src.slice(b);
    src = once(
      src,
      "  const farmerGain = v.land.fertility * 0.4 * period * FOOD_VALUE * w('food');",
      "  const farmerGain = v.land.fertility * 0.4 * period * FOOD_VALUE * w('food');\n  global.__T1897.terms(v,{period,fertility:v.land.fertility,farmerGain,foodUnit:FOOD_VALUE});",
      'farmer-terms',
    );
    const pa = src.indexOf('function _ratCandsOf('),
      pb = src.indexOf('\nfunction ', pa + 20);
    let pp = src.slice(pa, pb);
    pp = once(pp, '  const w = oreWeights(', '  const _t1897w = oreWeights(', 'price-original');
    const idx = pp.indexOf('\n', pp.indexOf('  const _t1897w = oreWeights('));
    pp = pp.slice(0, idx) + '\n  const w=(r)=>global.__T1897.price(v,r,_t1897w(r));' + pp.slice(idx);
    src = src.slice(0, pa) + pp + src.slice(pb);
    src = once(
      src,
      '      _t1545Stat.switches++;',
      '      global.__T1897.actual(gain,bestCost);\n      _t1545Stat.switches++;',
      'scale-switch',
    );
    src += `\n;var _t1897Auto=autoSwitchJob;autoSwitchJob=function(v,d,w){const old=global.__T1897.start(v,d);try{return _t1897Auto(v,d,w);}finally{global.__T1897.end(old);}};
 var _t1897Switch=switchNPCJob;switchNPCJob=function(n,j,d,v){const old=n.currentJob;const r=_t1897Switch(n,j,d,v);if(old!==n.currentJob)global.__T1897.switched(v,n,d,old);return r;};
 var _t1897Cost=opportunityCost;opportunityCost=function(n,v,w){return global.__T1897.cost(v,n,_t1897Cost(n,v,w));};
 var _t1897Day=tickVillage;tickVillage=function(v,d){const r=_t1897Day(v,d);global.__T1897.daily(v,d);return r;};module.exports.tickVillage=tickVillage;`;
  }
  const result = comp.call(this, src, file);
  if (file === path.join(ROOT, 'server/villages.js')) ST = G.state;
  return result;
};
process.on('exit', () => {
  const final = [];
  if (ST)
    for (const v of ST.villages || []) {
      for (const [k, e] of v._crop || []) {
        const x = cropIds.get(e);
        final.push({
          name: v.name,
          k,
          c: e.c,
          p: e.p,
          q: e.q,
          id: x && x.id,
          ripe: C.isReady(e.c, e.p, 200),
        });
      }
    }
  fs.writeFileSync(
    path.join(DIR, 'final.json'),
    JSON.stringify({
      day: ST && ST.world && ST.world.day,
      cap: String(G.cap),
      childCap: process.env.VILLAGE_NPC_CAP ?? null,
      names: [...names],
      counts,
      matches,
      cohorts: planted,
      final,
      cpu: process.cpuUsage(),
    }),
  );
});
