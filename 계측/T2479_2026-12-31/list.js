const fs=require('fs');const t=JSON.parse(fs.readFileSync('scripts/ci-class.json'));const {execSync}=require('child_process');
const g=k=>new Set(execSync('node scripts/ci-class.js --'+k,{encoding:'utf8'}).split('\n').map(s=>s.trim()).filter(s=>/\.js$/.test(s)));
const core=g('core'),srv=g('srv'),brow=g('brow'),long=g('long');console.error(core.size,srv.size,brow.size,long.size);
const all=fs.readdirSync('scripts').filter(f=>/^(test|e2e)-.*\.js$/.test(f));const out=[];
for(const f of all){ if(core.has(f)||srv.has(f))continue;const r=t.rows[f]||{};const src=fs.readFileSync('scripts/'+f,'utf8');
out.push([f,brow.has(f)?'brow':long.has(f)?'long':'-',r.cls||r.cls0||'?',r.maxSec||r.logSec||'',(r.runs||[]).map(x=>x.green?'G':'R').join(''),/T2352_SHORT|_SHORT/.test(src)?'S':'',/playwright|browser-driver|e2e-browser/.test(src)?'B':''].join('\t'))}
fs.writeFileSync('/tmp/off.tsv',out.join('\n')+'\n');const c={};out.forEach(l=>{const a=l.split('\t');const k=a[1]+'/'+(a[0].startsWith('e2e')?'e2e':'test');c[k]=c[k]||[0,0];c[k][0]++;c[k][1]+=Math.min(600,+a[3]||0)});console.log(all.length,c)
