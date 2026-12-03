#!/usr/bin/env node
// @regress
// @bait 2
// T1595: running atomic save is observationally read-only; shutdown still drains.
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), VF = path.join(ROOT, 'server/villages.js');
const patches = {
  consume: ['checkpoint ? _t719Snapshot() : _t719Take()', "checkpoint ? (() => { state._t1340Shut = true; try { return _t719Take(); } finally { delete state._t1340Shut; } })() : _t719Take()"],
  cache: ['if (!checkpoint) _t1167Pref.clear();', '_t1167Pref.clear();']
};
if (process.argv[2] === '--child') {
  require('./lib-port').noCentral();
  const mode = process.argv[3];
  const Module = require('module'), compile = Module.prototype._compile;
  Module.prototype._compile = function (s, f) {
    if (f === VF) {
      if (patches[mode]) { const [a,b] = patches[mode]; if (s.split(a).length !== 2) throw Error('bait slot not 1'); s = s.replace(a,b); }
      s += `
module.exports.__t1595Read = { _t719Snapshot: () => typeof _t719Snapshot === 'function' ? _t719Snapshot() : ({it:!!_t719It,np:!!_t719NpcIt,taken:!!_t719Taken}), _t719Take, t719ReachPreX, _t719Stat, _t562Stat, _t742Stat, _t1340Stat, _t1382RtStat, _t1034Stat, _t1025Stat, _t728Stat };`;
    }
    return compile.call(this,s,f);
  };
  const f = require('./lib-war-snap-fixture').create(42), H = f.H;
  require('../server/bandits');
  Object.assign(H, require('../server/villages').__t1595Read);
  Object.assign(f.deps, { collGenAll: () => 5, collGenAround: () => 5,
    npcReachBegin: (ax,ay) => ({ ax,ay,done:false,q:[1] }), npcReachStep: (S) => { S.done = true; return true; } });
  for (const p of f.deps.players.values()) { p.simJob = 'hunter'; p.npcHomeX = p.x; p.npcHomeY = p.y; }
  for (const v of f.villages) { v._t427R = new Map(); for (let i=0;i<30;i++) v._t427R.set('r'+i,{stamp:5,S:{ax:i,ay:0,done:true}}); }
  let row = null; H.state.db.saveVillagesAndMeta = (rows,z,meta) => { row = { rows, meta:JSON.parse(meta) }; };
  H._t1167Pref.set('finished-war', new Map([['past','hunter']]));
  f.at(() => H.t719ReachPreX(Infinity));
  const stats = () => JSON.stringify([H._t719Stat,H._t562Stat,H._t742Stat,H._t1340Stat,H._t1382RtStat,H._t1034Stat,H._t1025Stat,H._t728Stat]);
  const cursor = () => H._t719Snapshot();
  const before = cursor(), st = stats();
  if (mode !== 'none') { f.at(() => H._warSnapAtomicSave()); f.at(() => H._warSnapAtomicSave()); }
  const after = cursor();
  const clean = JSON.stringify(before) === JSON.stringify(after), quiet = st === stats(), cache = H._t1167Pref.has('finished-war');
  const saved = mode === 'none' || (row && JSON.stringify(row.meta.t742['vil.t719']) === JSON.stringify(before) && row.rows.every(r => JSON.parse(r.econ)._t740Side.$all));
  const days = [];
  for (let n=0;n<12;n++) { f.at(() => H.t719ReachPreX(Infinity)); days.push([cursor(), f.villages.map(v => [...(v._t719N || new Map())]), {...H._t719Stat}]); }
  H.state._t1340Shut = true;
  const shutdown = H._t719Take(), shutdown2 = H._t719Take(); delete H.state._t1340Shut;
  console.log('@@'+JSON.stringify({clean,quiet,cache,saved,days,shutdown:shutdown===shutdown2 && shutdown.np!=null, before}));
  process.exit(0);
}
let pass=0,fail=0;
const ok=(v,m)=>{if(v)pass++;else fail++;console.log((v?'  ✓ ':'  ✗ ')+m);};
function child(mode) {
 const r=spawnSync(process.execPath,[__filename,'--child',mode],{cwd:ROOT,encoding:'utf8',timeout:120000,maxBuffer:1<<24});
 const l=(r.stdout||'').split('\n').find(l=>l.startsWith('@@'));
 if(r.status!==0||!l) throw Error(mode+': '+r.status+' '+r.stderr.slice(-1000));
 return JSON.parse(l.slice(2));
}
const Module = require('module'), compile = Module.prototype._compile;
Module.prototype._compile = function(s,f) { if(f===VF)s += "\nmodule.exports.__t1595Cursor = typeof _t719Cursor === 'function' ? _t719Cursor : null;"; return compile.call(this,s,f); };
const cursorFactory = require('../server/villages').__t1595Cursor;
Module.prototype._compile = compile;
// Native iterator semantics under additions/deletions, clear/reinsert and done.
let sem=true;
for (const kind of cursorFactory ? ['set','map'] : []) {
 const make=()=>kind==='set'?new Set(['a','b','c','d']):new Map(['a','b','c','d'].map(k=>[k,{k}]));
 const a=make(), b=make(), native=a.values(), wrapped=cursorFactory(b);
 const add=(s,k)=>kind==='set'?s.add(k):s.set(k,{k});
 const step=()=>{sem=sem&&JSON.stringify(native.next())===JSON.stringify(wrapped.next());};
 const snap=()=>{ const p=wrapped.position();sem=sem&&p===wrapped.position();};
 step();snap();a.delete('a');b.delete('a');a.delete('c');b.delete('c');add(a,'e');add(b,'e');snap();step();snap();
 a.clear();b.clear();add(a,'z');add(b,'z');snap();step();snap();step();add(a,'late');add(b,'late');snap();step();snap();
}
ok(sem && !!cursorFactory,'① native next delegation retains order, edits, clear/reinsert, repeated saves and permanent done');
const no=child('none'), yes=child('save');
const checks=r=>({cursor:r.clean, stats:r.quiet, cache:r.cache, saved:r.saved, world:JSON.stringify(r.days)===JSON.stringify(no.days), shutdown:r.shutdown});
const good=checks(yes);
for(const [k,v] of Object.entries(good))ok(v,'② '+k+' — running save = unsaved small world; exact checkpoint / true shutdown');
const want={consume:['cursor','world'],cache:['cache']};
function baitResult(bait) {
 const got=Object.entries(checks(child(bait))).filter(([,v])=>!v).map(([k])=>k);
 return JSON.stringify(got)===JSON.stringify(want[bait]);
}
if (cursorFactory) {
 ok(baitResult('consume'),'미끼 consume — 바꾼 자리 1 · 빨강 {cursor,world}');
 ok(baitResult('cache'),'미끼 cache — 바꾼 자리 1 · 빨강 {cache}');
}
console.log(`T1595 ${pass}/${pass+fail} PASS`);process.exit(fail?1:0);
