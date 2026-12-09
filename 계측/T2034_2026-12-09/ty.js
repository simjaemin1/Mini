const fs=require('fs');for(const t of process.argv.slice(2)){const f=fs.readdirSync('.').find(x=>x.startsWith(t+'.o21.'));if(!f){console.log(t,'없음');continue;}const o=JSON.parse(fs.readFileSync(f));const L=o.D[o.D.length-1];let N=0,fd=0;const e=[];L[1].forEach((x,j)=>{N+=x[0];fd+=x[7];if(!x[0])e.push(o.names[j])});const fv=o.names.map((n,j)=>[n,L[1][j][7]]).filter(x=>x[1]>0);
let war='';try{const s=fs.readdirSync('sbc/'+t).find(x=>x.endsWith('.sbc.json'));const w=JSON.parse(fs.readFileSync('sbc/'+t+'/'+s)).war;war=`전쟁 선포 ${w.decl} · 전투 ${w.battle} · 사상 ${w.cas}`;}catch(e){}
const pop=[100,200,300,400].map(d=>{const r=o.D.find(x=>x[0]===d);return r?r[1].reduce((q,x)=>q+x[0],0):'-'});
console.log(t,'날',L[0],'사람',pop.join(' · '),'굶어',fd,JSON.stringify(fv),'빈',e.join(',')||0,war);}
