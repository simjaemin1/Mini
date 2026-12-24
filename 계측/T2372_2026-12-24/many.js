// 존 하나를 띄워 +8시간을 여러 번 뛰게 하고, 뛸 때마다 붙어 있던 손님이 달력을 받는지 · 좀비로 끊기는지 센다
// 쓰기: [KILL=1 | GAP=<ms>] node many.js <이름> <뜀 수> <포트> · KILL = 뜀 바로 뒤 청소 한 번 · GAP = 다음 청소 그 ms 앞에 뜀(청소는 제 타이머)
'use strict';
const path=require('path'),fs=require('fs'),{spawn}=require('child_process');
const ROOT=path.join(__dirname,'..','..'),tag=process.argv[2],N=+process.argv[3]||40,port=+process.argv[4];
const TMP='/tmp/w/'+tag;fs.rmSync(TMP,{recursive:true,force:true});fs.mkdirSync(TMP,{recursive:true});
const H=fs.readFileSync(ROOT+'/scripts/test-t2097-resume-at-stop.js','utf8');
const HOOK=TMP+'/hook.js';fs.writeFileSync(HOOK,`setInterval(()=>{let V=null;for(const k of Object.keys(require.cache))if(/server[\\\\/]villages\\.js$/.test(k))V=require.cache[k].exports;if(!V||!V.__t1551)return;const st=V.__t1551.st();if(!st||!st.ready||!st.world)return;console.log('T2097H st '+st.world.day)},5000).unref();`);
if(process.env.KILL==='1')fs.appendFileSync(HOOK,`
const si=global.setInterval;global.setInterval=function(f,ms,...a){if(ms===5000&&/STALE_WS_MS/.test(String(f))){const J=global.__t2104Jump,o=J.add;J.add=(d)=>{const r=o(d);if(d>60000)f();return r;};console.log('KILLH on');}return si(f,ms,...a);};`);
if(process.env.GAP)fs.appendFileSync(HOOK,`
{const si=global.setInterval,P=require('perf_hooks').performance;let next=0,pend=false;global.setInterval=function(f,ms,...a){if(ms===5000&&/STALE_WS_MS/.test(String(f))){const J=global.__t2104Jump,o=J.add;
J.add=(d)=>{if(d<60000)return o(d);if(!pend){pend=true;let w=next-P.now()-${+process.env.GAP};while(w<0)w+=5000;setTimeout(()=>{o(d);pend=false},w);}return J.off();};
next=P.now()+5000;return si(()=>{next=P.now()+5000;f()},ms);}return si(f,ms,...a);};}`);
const JF=TMP+'/jump';fs.writeFileSync(JF,'0');const PH0=+require(ROOT+'/scripts/lib-phase').pin(6).off,LOG=TMP+'/log';
const lf=fs.openSync(LOG,'w');
const env=Object.assign({},process.env,{ZONE_ID:'hanbando',PORT:String(port),DB_PATH:TMP+'/w.db',ENABLE_VILLAGES:'1',VILLAGE_MAX:'6',CENTRAL_URL:'http://127.0.0.1:1',CENTRAL_SECRET:'t2097',T2097_RESUME_AT_STOP:'0',T315_MAPBEDS:'0',VILLAGE_NPC_CAP:'1',T640_BOOT_SLICE:'0',ENABLE_WILDLIFE:'0',T1299_PHASE_HOUR:'6',T1299_PHASE_OFF:String(PH0),T2104_JUMP_FILE:JF,
 NODE_OPTIONS:`--require ${ROOT}/scripts/phase-pin.js --require ${HOOK} --require ${ROOT}/scripts/clock-jump.js`});
const T0=performance.now(),c=spawn(process.execPath,[ROOT+'/server/zone.js'],{cwd:ROOT,env,stdio:['ignore',lf,lf]});
const sl=(ms)=>new Promise(r=>setTimeout(r,ms)),rd=()=>fs.readFileSync(LOG,'utf8');
const WS=require(ROOT+'/node_modules/ws');
let got=[],closed=0,wel=0,ws=null,pi=null;
const conn=()=>{got=[];closed=0;wel=0;const w=new WS(`ws://127.0.0.1:${port}/`);ws=w;clearInterval(pi);pi=setInterval(()=>{if(w.readyState===1)w.send('{"type":"ping"}')},2000);
 w.on('message',r=>{if(w!==ws)return;const m=JSON.parse(String(r));if(m.type==='welcome')wel=performance.now();if(m.type==='sim_village_day')got.push(m.day)});w.on('close',()=>{if(w===ws)closed=performance.now()});w.on('error',()=>{})};
(async()=>{while((rd().match(/T2097H st/g)||[]).length<2)await sl(300);
 console.log(tag,'부팅',((performance.now()-T0)/1000).toFixed(1)+'초');
 const R={ok:0,killedFirst:0,miss:0};let off=0,conn2;
 for(let i=0;i<N;i++){const t=performance.now();conn();while(!wel&&performance.now()-t<30000)await sl(20);const tw=wel-t;await sl(300+Math.random()*2500);
  const l0=rd().length;off+=8*3600000;const tj=performance.now();fs.writeFileSync(JF,String(off));
  while(!got.length&&!closed&&performance.now()-tj<8000)await sl(10);await sl(400);
  const seg=rd().slice(l0),z=seg.indexOf('좀비'),w=seg.indexOf('[T2120] 얼었다');
  const k=got.length?'ok':closed?'killedFirst':'miss';R[k]++;if(k!=='ok'||i<2)console.log(tag,i,k,'welcome',tw.toFixed(0)+'ms','좀비줄',z,'깬줄',w,'st',(rd().match(/T2097H st/g)||[]).length);
  if(k!=='ok'&&i<200){const old=got;conn2=await new Promise(r=>{const w=new WS(`ws://127.0.0.1:${port}/`);w.on('message',b=>{const m=JSON.parse(String(b));if(m.type==='welcome'){r(m.calendar&&m.calendar.label);w.terminate()}});w.on('error',()=>r('err'))});const wk=/econ 날 (\d+) → (\d+)/.exec(seg);console.log(tag,i,'다시 붙은 welcome 달력',conn2,'깬 줄 날',wk&&wk[0]);}
 ws.terminate();}
 console.log(tag,'결과',JSON.stringify(R));c.kill('SIGKILL');process.exit(0)})();
setTimeout(()=>{console.log(tag,'시한');c.kill('SIGKILL');process.exit(2)},540000);
