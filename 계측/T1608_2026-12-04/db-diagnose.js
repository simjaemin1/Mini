'use strict';
const fs=require('fs'),path=require('path'),{DatabaseSync}=require('node:sqlite');
const root=process.argv[2],f=path.join(root,'d45/cut.db'),db=new DatabaseSync(f,{readOnly:true});
const skips=fs.readFileSync(path.join(root,'d45/skip.jsonl'),'utf8').trim().split(/\\n|\n/).filter(Boolean).map(JSON.parse);
const villages=db.prepare('SELECT id,name,econ_state FROM villages ORDER BY id').all();
const result=[];
for(const v of villages){const e=JSON.parse(v.econ_state),rows=e._t747Body?.rows||[],mine=skips.filter(s=>s.v===v.id);if(!mine.length)continue;
 const order=rows.map(r=>r.$p),sorted=order.slice().sort((a,b)=>+a.slice(1)-+b.slice(1));
 result.push({id:v.id,name:v.name,saved:order,sorted,skips:mine.map(s=>({...s,row:rows[s.i]}))});}
const sites=db.prepare("SELECT b.id,b.type,b.owner_id,b.x,b.y,b.data FROM buildings b WHERE b.type='hut_site' ORDER BY b.id").all();
console.log(JSON.stringify({skips:result,sites},null,2));
