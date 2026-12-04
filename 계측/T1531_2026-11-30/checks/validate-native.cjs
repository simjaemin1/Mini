'use strict';
const fs=require('fs'),path=require('path'),z=require('zlib'),assert=require('assert'),util=require('util');
const root=process.env.T1531_ROOT||process.cwd(),G=require(path.join(root,'server/war-snapshot'));
function normal(s) {
 const refs=new Map(),r=G.unpack(s,{types:['path','fight','context','detour'],resolve:k=>{if(!refs.has(k))refs.set(k,{external:k});return refs.get(k)},pid:k=>k,time:t=>t}),seen=new Map();
 function walk(o){if(o===undefined)return['undefined'];if(typeof o==='number'&&(!Number.isFinite(o)||Object.is(o,-0)))return[String(o),Object.is(o,-0)];if(!o||typeof o!=='object')return o;if(seen.has(o))return['ref',seen.get(o)];seen.set(o,seen.size);if(o instanceof Map)return['map',[...o].map(([k,v])=>[walk(k),walk(v)])];if(o instanceof Set)return['set',[...o].map(walk)];if(o instanceof ArrayBuffer)return['buffer',Buffer.from(o).toString('base64')];if(ArrayBuffer.isView(o))return[o.constructor.name,o.byteOffset,o.length,walk(o.buffer)];if(Array.isArray(o))return o.map(walk);return Object.fromEntries(Object.keys(o).sort().filter(k=>!(o===r&&k==='at')).map(k=>[k,walk(o[k])]));}
 return walk(r);
}
const all=[];
for(const dir of process.argv.slice(2)) {
 const files=fs.readdirSync(dir),result=[];
 for(const after of files.filter(f=>/^post-boot-[1-9][0-9]*-\d+\.json\.gz$/.test(f))) {
  const [,day,pid]=/^post-boot-(\d+)-(\d+)\.json\.gz$/.exec(after),before=files.filter(f=>f.startsWith('saved-'+day+'-')&&f.endsWith('.gz')&&!f.includes('-'+pid+'.')).sort()[0];assert(before,'matching prior process checkpoint');
  const a=normal(JSON.parse(z.gunzipSync(fs.readFileSync(path.join(dir,before))))),b=normal(JSON.parse(z.gunzipSync(fs.readFileSync(path.join(dir,after)))));
  const read=f=>JSON.parse(fs.readFileSync(path.join(dir,f))),liveA=read(before.replace('.json.gz','-live.json')),liveB=read(after.replace('.gz','')),finish=read('finish-'+day+'-'+pid+'.json'),safe=read(files.find(f=>f.startsWith('first-safe-')&&f.endsWith('-'+pid+'.json')));
  const different=Object.keys(a).filter(k=>!util.isDeepStrictEqual(a[k],b[k])),liveDifferent=Object.keys(liveA).filter(k=>!util.isDeepStrictEqual(liveA[k],liveB[k]));
  assert.deepStrictEqual(different,[],'entire graph; only root clock origin omitted');assert.deepStrictEqual(liveDifferent,[],'entire live actor/owner observation');
  assert(finish.restored&&finish.ready&&liveB.ready&&safe.ready);assert.deepStrictEqual(finish.before,finish.after,'canonical rebind spawn/allocator/global RNG/actors zero change');
  for(const row of liveB.aliases)assert(row.canonical&&row.foodGetter&&row.food&&row.armsProxy&&row.arms,'canonical food getter/arms proxy/camp alias');
  for(const row of safe.aliases)assert(row.canonical&&row.foodGetter&&row.food&&row.armsProxy&&row.arms,'first safe boundary aliases');
  assert.deepStrictEqual(safe.players,liveB.players,'first safe actor IDs/order');assert.deepStrictEqual(safe.npcs,liveB.npcs,'first safe NPC IDs/order');assert.deepStrictEqual(safe.rng,liveB.rng,'first safe global RNG');assert.strictEqual(safe.next,liveB.next,'first safe allocator');assert.deepStrictEqual(safe.registry,liveB.registry,'first safe complete visible registry');
  result.push({day:+day,before,after,graphEqual:true,liveEqual:true,actors:liveB.players.length,npcs:liveB.npcs.length,bandits:liveB.bodies.length,ids:liveB.bodies.map(p=>p.id),actorPose:!!liveB.actorPose,registry:{gangs:liveB.registry.bodies.length,road:liveB.registry.road.length},canonicalAliases:liveB.aliases.length,firstSafe:true,rebindSpawnRngAllocatorActorsEqual:true});
 }
 all.push({dir,exclusions:['root at only'],transitions:result});
}
process.stdout.write(JSON.stringify(all,null,2)+'\n');
