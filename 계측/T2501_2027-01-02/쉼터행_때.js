// 쉼터 행 · 도착 지점이 언제 몇 곳인지 (100ms 마다)
const ROOT=require('path').join(__dirname,'..','..');process.chdir(ROOT); require(ROOT+'/scripts/lib-port').hold(3010,3020);
const {spawn}=require('child_process'),fs=require('fs'),{DatabaseSync}=require('node:sqlite');
const C='/tmp/t2501-c.db',Z='/tmp/t2501-z.db';for(const f of[C,Z])for(const s of['','-wal','-shm'])try{fs.unlinkSync(f+s)}catch(e){}
const P=[];const boot=(f,e)=>{const p=spawn(process.execPath,['server/'+f],{env:{...process.env,...e}});P.push(p);p.stdout.on('data',b=>{for(const l of String(b).split('\n'))if(/up on|백필|도착/.test(l))console.log(Date.now()-t0,l.slice(0,160))});p.stderr.resume();return p};
const t0=Date.now();
boot('central.js',{PORT:'3010',DB_PATH:C,PUBLIC_HOST:'localhost',ENABLED_ZONES:'hanbando'});
boot('zone.js',{PORT:'3020',ZONE_ID:'hanbando',DB_PATH:Z,CENTRAL_URL:'http://localhost:3010',ENABLE_VILLAGES:'1',ENABLE_BANDITS:'0',ENABLE_ROADS:'0',ENABLE_WILDLIFE:'0',VILLAGE_MAX:'12',VILLAGE_DAY_MS:'500',SHELTER_BACKFILL_MS:'10000'});
let last='';setInterval(async()=>{let n='-';try{const d=new DatabaseSync(Z,{readOnly:true});n=d.prepare("SELECT group_concat(village_id) g, count(*) n FROM village_buildings WHERE type='shelter'").get();n=n.n+':'+n.g;d.close()}catch(e){n='err '+e.message.slice(0,40)}
let i='';try{const j=await(await fetch('http://localhost:3020/startinfo')).json();i=(j.villages||[]).map(v=>v.vid+(v.arrive?v.arrive.kind[0]:'-')).join(' ')}catch(e){i='x'}
const s=n+' | '+i;if(s!==last){last=s;console.log(Date.now()-t0,s)}},60);
setTimeout(()=>{P.forEach(p=>p.kill('SIGKILL'));process.exit()},+process.argv[2]||40000);
