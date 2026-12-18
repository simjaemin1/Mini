// b2.js — test-t2077-resume-100 의 B2(미끼 shelter · 0 → 104 · 마디 100) 와 U0(0 → 112 · 끊지 않음)만 OFFW 로 돌리고 ③ 견줌(하네스 글자 그대로 빌림)
const path=require('path'),fs=require('fs'),os=require('os'),{spawn}=require('child_process');
const R='/tmp/t1974/flip/scripts',H=path.join(R,'test-t2077-resume-100.js'),SBC=path.join(R,'server-baseline-check.js');
const BASE=process.argv[2]||'/dev/shm/t2077/a';fs.mkdirSync(BASE,{recursive:true});
const EXTRA=JSON.parse(process.argv[3]||'{}');
const ENV=Object.assign({},process.env,{T400_BUILD_ACT:'0',VILLAGE_CARAVAN_MAX:'0',T745_VCLOCK:'1',SBC_HOOK:'1',T699_ROUTE_CACHE:path.join(os.tmpdir(),'durango-route-cache'),NODE_OPTIONS:`--require ${SBC}`});
for(const k of ['T2077_BAIT','T2098_RD','T1340_RESUME_EXACT','T1308_BAIT_RNG','T1308_KEEP'])delete ENV[k];
const OFFW=Object.assign({T1625_KNOWN_WORLD:'0',T2093_SUBSIST_NO_FOOD:'0',T2112_SUBSIST_NO_DUP:'0',T2094_MASON_REAL_OUT:'0',T2114_DOOR_CAN_MAKE:'0'},EXTRA);
const NO=`--require ${SBC} --require ${H}`;
const run=(dir,days,every,extra)=>new Promise(res=>{const c=spawn(process.execPath,[path.join(R,'t1308-long-run.js'),String(days),'1020','--every',String(every),'--tag',dir,'--dir',path.join(BASE,dir)],{cwd:'/tmp/t1974/flip',env:Object.assign({},ENV,extra),stdio:['ignore','pipe','pipe']});let o='';c.stdout.on('data',d=>o+=d);c.stderr.on('data',d=>o+=d);c.on('exit',code=>{fs.writeFileSync(path.join(BASE,dir+'.out'),o);res(code);});});
const rd=f=>{try{return JSON.parse(fs.readFileSync(f,'utf8'))}catch(e){return null}};
const side=dir=>{const m=new Map();const D=path.join(BASE,dir);for(const f of fs.readdirSync(D).filter(f=>/^seg-\d+\.json\.t740\.json$/.test(f))){const o=rd(path.join(D,f));for(const x of (o&&o.days)||[])if(!m.has(x.d))m.set(x.d,x);}return m;};
(async()=>{const t0=Date.now();const [b,u]=await Promise.all([run('B2',104,100,Object.assign({T2077_BAIT:'shelter',NODE_OPTIONS:NO},OFFW)),run('U0',112,300,Object.assign({},OFFW))]);
 const k2=rd(path.join(BASE,'B2','seg-100.json.t2077-bait.json'));const a=side('U0'),c=side('B2');let both=0,same=0,first=null;const ch=[];let prev=null;
 for(const [d,x] of [...a].sort((p,q)=>p[0]-q[0])){const y=c.get(d);if(prev!=null&&x.f._shelter!==prev)ch.push(d);prev=x.f._shelter;if(!y)continue;both++;if((x.f._shelter||'')===(y.f._shelter||''))same++;else if(first==null)first=d;}
 console.log(JSON.stringify({codes:[b,u],k2,both,same,first,U0shelterChangeDays:ch.filter(d=>d>=95),sec:Math.round((Date.now()-t0)/1000)}));})();
