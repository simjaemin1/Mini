'use strict';
process.env.T1517_WAR_SNAP='1';
const assert=require('assert'),path=require('path'),fs=require('fs');
const R=path.resolve(__dirname,'../..'),F=require(R+'/scripts/lib-war-snap-fixture'),V=require(R+'/server/villages'),Core=require(R+'/sim/war-core'),{semantic}=require(R+'/scripts/test-war-snapshot');
const rows=[];
function current(f){for(const v of f.villages){f.H.syncVillagePop(v,0);assert.strictEqual(v.pop,v.econ.npcs.length);}return f.villages.map(v=>({name:v.name,pop:v.pop,roster:v.econ.npcs.length,bodies:v.npcPids.length}));}
{
 const f=F.create(42);f.mobilize();f.day();for(let i=0;i<100;i++)f.tick();
 assert([...f.H.state.warBodies.values()].some(b=>b.fight&&b.fight.ctx),'actual native fight');
 current(f);const s=f.at(()=>f.H._warSnapPack()),before=semantic(s);f.at(()=>f.H._warSnapRestore(s));
 assert.deepStrictEqual(semantic(f.at(()=>f.H._warSnapPack())),before);rows.push({corner:'fight restore',pass:true,counts:current(f)});
}
{
 const f=F.create(42),[home,host]=f.villages;
 const c=Core.warCapture(home,host,10,20,1,f.world.day,null,{});assert(c.take.length>0);Core.warCaptiveIntake(host,c.take);
 const person=c.take[0],id=person.id;assert(person.captive);assert(Core._capComplete(host,home,person));
 assert(home.econ.npcs.includes(person)&&!host.econ.npcs.includes(person)&&!person.captive);rows.push({corner:'released captive arrives home',pass:true,id,counts:current(f)});
}
{
 const f=F.create(42),v=f.villages[0];v.econ.npcs.length=0;current(f);assert.strictEqual(v.pop,0);rows.push({corner:'zero residents',pass:true,counts:current(f)});
}
rows.push({corner:'abducted by bandits',pass:null,reason:'No abduction path exists in current bandits product. Separate real formGang observation follows; no replacement claim.'});
{
 const B=require(R+'/server/bandits'),f=F.create(42),v=f.villages[0],before=v.econ.npcs.map(n=>n.id);
 B._t765Probe.setHost(Object.assign(V.banditHost(),{ta:{isBlocked:()=>false,forestMult:()=>1},cellsW:800,cellsH:600}),{});B._t1039Probe.reset();
 const g=f.at(()=>B._t1391Probe.form(v,3,f.world.day,'T1621 observer'));assert(g,'actual formGang creates a destination');
 assert.strictEqual(v.econ.npcs.length,before.length-3);const after=new Set(v.econ.npcs.map(n=>n.id));
 rows.push({observation:'bandit formGang departure (not abduction)',pass:true,departed:before.filter(id=>!after.has(id)),gangPeople:g.npc1079&&g.npc1079.map(n=>n.id),counts:current(f)});
}
fs.writeFileSync(path.join(__dirname,'corners.json'),JSON.stringify(rows,null,2));console.log('required corners 3/4; abduction unsupported; independent formGang observation passed');
