'use strict';
const fs=require('fs'),assert=require('assert'),path=require('path');
const root='/workspace/scratch/t1639',key='2127,2102',read=f=>JSON.parse(fs.readFileSync(f));
const result={target:'광산1',coordinate:key,arms:{},meaning:'distinct dryfield coordinates, not the number of persisted rows'};
for(const arm of ['warm','cold']){
 const dir=path.join(root,arm),files=fs.readdirSync(dir).filter(f=>/^seg-\d+\.json\.dry\.json$/.test(f)).sort((a,b)=>parseInt(a.slice(4))-parseInt(b.slice(4)));
 const traces=files.map(f=>read(path.join(dir,f))),events=traces.flatMap(t=>t.events),days=traces.flatMap(t=>t.days);
 const snapshots=days.filter(d=>[32,33].includes(d.day)).map(d=>{const keys=new Set(d.dbCells.map(b=>b.cx+','+b.cy));assert.deepStrictEqual([...keys].sort(),[...d.keys].sort());return{day:d.day,tick:d.tick,N:d.N,setSize:d.size,physicalDryCells:keys.size,persistedRows:d.dbCells.length,duplicateCoordinateRows:d.dbCells.filter(b=>b.cx+','+b.cy===key)};});
 const mutation=events.find(e=>e.kind==='set'&&e.field==='_drySet'&&e.op==='add'&&e.had);
 assert(mutation&&mutation.args[0]===key);const counter=events.find(e=>e.kind==='counter'&&e.tick===mutation.tick&&e.after>e.size);
 assert(counter&&counter.before===311&&counter.after===312&&counter.size===311);
 result.arms[arm]={snapshots,firstDuplicateAdd:mutation,firstInflatedCounter:counter,originalAdd:events.find(e=>e.kind==='set'&&e.field==='_drySet'&&e.args[0]===key&&!e.had)||'before this restart segment'};
}
assert(result.arms.warm.snapshots[1].physicalDryCells===314);assert(result.arms.cold.snapshots[1].physicalDryCells===314);
result.conclusion='Both current arms count 314 at D33. The original accumulating count 315 includes a second completion of one existing cell. The first duplicate completion is native body work at D32; headless daily work already cleared the coordinate on D20.';
fs.writeFileSync(path.join(__dirname,'first-cell.json'),JSON.stringify(result,null,2)+'\n');console.log('D33 actual cells 314; persisted rows 315; first duplicate 2127,2102; both arms agree');
