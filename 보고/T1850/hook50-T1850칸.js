// ===== T1850 관찰기(읽기만): 고른 길 · 세 값 · 옮김 길 · 옮김 > 10 이면 멈춤 =====
P['sim/economy-sim-v2.js'].push(['  _t1850Stat.n++; _t1850Stat.k[k]++;', '  if (global.__D50) global.__D50(c, day, k, A, B, C, alt); _t1850Stat.n++; _t1850Stat.k[k]++;']);
const H50=new WeakMap(); const R50=[]; const ALL50=[]; let W50=null;
global.__D50=(c,day,k,A,B,C,alt)=>{ let a=H50.get(c); if(!a){ a=[]; ALL50.push(a); } a.push([day,c.to.name,k,+A.toFixed(1),+(B===-Infinity?-1e18:B).toFixed(1),+C.toFixed(1),alt?alt.v.name:null,+(alt?alt.dist:0).toFixed(0)]); H50.set(c,a); R50.push([day,c.from.name,c.giveRes,k,c._rerouted||0]); };
const _d50=module.exports.day; module.exports.day=function(world,d){ const r=_d50.call(this,world,d); W50=world;
  for(const c of world.caravans||[]){ if((c._rerouted||0)>10){ fs.writeFileSync(OUT+'.stop50.json',JSON.stringify({day:world.day,from:c.from.name,res:c.giveRes,amt:c.giveAmt,rer:c._rerouted,path:H50.get(c)||[]})); fs.writeFileSync(OUT+'.r50.json',JSON.stringify(R50)); fs.writeFileSync(OUT+'.all50.json',JSON.stringify(ALL50)); console.error('T1850 STOP: 옮김 > 10', c.from.name, c.giveRes); process.exit(3); } }
  return r; };
const _e50=module.exports.end; module.exports.end=function(world,seed,days){ fs.writeFileSync(OUT+'.r50.json',JSON.stringify(R50)); return _e50.call(this,world,seed,days); };
