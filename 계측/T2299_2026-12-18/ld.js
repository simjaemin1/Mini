// 판 폴더의 dep.* · obs.* (마디마다 존 pid 하나씩)를 합쳐 읽는다 — dep · ret 은 날 차례로 잇고 obs days 는 합친다
const fs=require('fs'),path=require('path');
function all(dir,pre){return fs.readdirSync(dir).filter(x=>x.startsWith(pre+'.')&&x.endsWith('.json')).map(x=>JSON.parse(fs.readFileSync(path.join(dir,x))));}
function dep(d){const R={ok:[],bad:[],dep:[],ret:[]};for(const r of all(d,'dep')){R.ok.push(...r.ok);R.bad.push(...r.bad);R.dep.push(...r.dep);R.ret.push(...r.ret);}R.dep.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);R.ret.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);return R;}
function obs(d){let O=null;for(const r of all(d,'obs')){if(!r.cols)continue;if(!O)O={cols:r.cols,st:r.st,days:{}};for(const[k,v]of Object.entries(r.days))if(!O.days[k]||!v._seg0)O.days[k]=v;}return O;}
module.exports={dep,obs};
