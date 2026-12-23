// T2359 그림 — 하루 20초 존에서 날고기가 실제로 상할 때까지 두고 모닥불 창 · [R] 요리 창 · 제작 창(내 요리)을 찍는다. 실행: node 계측/T2359_2026-12-23/shot.js <낼 폴더>
const path=require('path'),fs=require('fs');const ROOT=path.resolve(__dirname,'../..'),S=ROOT+'/scripts/';
const {spawn}=require('child_process');const FB=require(S+'fixture-boot');const D=fs.mkdtempSync('/tmp/shot-');
const CP=3010,ZP=3020;const ps=[];process.on('exit',()=>ps.forEach(p=>{try{p.kill('SIGKILL')}catch(e){}}));
const boot=(f,env)=>{const p=spawn(process.execPath,[ROOT+'/server/'+f],{cwd:ROOT,env:{...process.env,...env},stdio:['ignore','pipe','pipe']});p.stdout.on('data',()=>{});p.stderr.on('data',()=>{});ps.push(p);return p};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const OUT=process.argv[2];fs.mkdirSync(OUT,{recursive:true});
(async()=>{
 const {ZONES}=require(ROOT+'/server/zone-config');const T=require(ROOT+'/server/terrain');if(T.setZonesMeta)T.setZonesMeta(ZONES);
 const WOX=ZONES.hanbando.worldOffsetX||0,WOY=ZONES.hanbando.worldOffsetY||0;let site=null;
 for(let i=0;i<40000&&!site;i++){const x=3000+(i*977)%54000,y=3000+(i*1361)%54000;let g=true;for(let a=-160;a<=160&&g;a+=32)for(let b=-160;b<=160&&g;b+=32)if(T.isWaterCellLocal('hanbando',x+a,y+b)||T.isRockCellLocal('hanbando',x+a,y+b)||T.getForestMultiplier('hanbando',x+a,y+b)>1.5)g=false;if(g)site={x,y}}
 const c=boot('central.js',{PORT:''+CP,DB_PATH:D+'/c.db',PUBLIC_HOST:'localhost',ENABLED_ZONES:'hanbando'});await FB.waitUp(c,/central server up on/,{name:'c'});
 const z=boot('zone.js',{PORT:''+ZP,ZONE_ID:'hanbando',DB_PATH:D+'/z.db',CENTRAL_URL:`http://localhost:${CP}`,VILLAGE_MAX:'2',ENABLE_BANDITS:'0',ENABLE_ROADS:'0',ENABLE_WILDLIFE:'0',E2E_GIVE:'1',VILLAGE_DAY_MS:'20000',CRAFT_COOK_MS:'1500'});await FB.waitUp(z,/zone server up on/,{name:'z',capMs:300000});
 const b=await require('playwright').chromium.launch();const pg=await b.newPage({viewport:{width:1280,height:800},deviceScaleFactor:2});
 pg.on('pageerror',e=>console.log('ERR',e.message));
 const snd=o=>pg.evaluate(o=>window.__sendPrimary(o),o);
 await pg.goto(`http://localhost:${CP}/`,{waitUntil:'domcontentloaded'});await sleep(2500);const en=await pg.$('#enter');if(en)await en.click();
 for(let i=0;i<60&&!(await pg.evaluate(()=>!!(window.__getMyAbs&&window.__getMyAbs())));i++)await sleep(500);await sleep(1500);
 for(let i=0;i<20;i++){await snd({type:'teleport_debug',x:site.x,y:site.y});await sleep(700);const q=await pg.evaluate(()=>window.__getSrvAbs?window.__getSrvAbs():window.__getMyAbs());if(q&&Math.hypot(q.x-site.x-WOX,q.y-site.y-WOY)<200)break}
 await snd({type:'__e2e_give',items:{meat_raw:2,berry:3,wood:40}});
 const st=()=>pg.evaluate(()=>JSON.stringify(Object.fromEntries(Object.entries(window.__lots()).map(([k,l])=>[k,l.map(x=>x.stage+' '+x.fresh)]))));
 for(let i=0;i<40;i++){await sleep(3000);await snd({type:'__e2e_give',items:{}});await sleep(400);const s=await st();if(i%5==0)console.log(s);if(/"meat_raw":\["spoiled/.test(s))break}
 await snd({type:'__e2e_give',items:{item_campfire:1,wood:20,fiber:1}});await sleep(800);await snd({type:'build',buildType:'campfire',floor:0});await sleep(2500);
 console.log('fac',await pg.evaluate(()=>{const f=window.__getFacility();return JSON.stringify(f&&f.near&&{ko:f.near.ko,mine:f.near.mine,fire:f.near.fire})}));
 await snd({type:'__e2e_give',items:{}});await sleep(600);
 const shoot=async n=>{await pg.screenshot({path:`${OUT}/${n}.png`})};
 await pg.evaluate(()=>renderSide('facility'));await sleep(500);await shoot('0_모닥불창');
 if(!(await pg.evaluate(()=>cookOpen)))await pg.evaluate(()=>toggleCookPanel());await sleep(800);await shoot('1_요리창_짓기앞');console.log(await st());
 await snd({type:'cook',recipe:'meat_cooked'});await sleep(2500);await snd({type:'craft_collect'});
 const bid=await pg.evaluate(()=>window.__getFacility().near.bid);await snd({type:'craft_collect',buildingId:bid});await sleep(1500);
 await snd({type:'__e2e_give',items:{berry:3}});await sleep(600);
 console.log('dishes',await pg.evaluate(()=>JSON.stringify(dishes)));
 await pg.evaluate(()=>{const l=document.getElementById('cookList');l.scrollTop=1e6;const d=document.querySelector('.dish-stale');if(d)d.scrollIntoView({block:'center'})});await sleep(400);await shoot('2_요리창_내요리');
 await pg.evaluate(()=>{if(cookOpen)toggleCookPanel();craftCat='food';renderSide&&0});await pg.keyboard.press('k');await sleep(900);
 await pg.evaluate(()=>{craftCat='food';renderCraftPanel2(document.getElementById('spBody'));const d=document.querySelector('#spBody .dish-stale');if(d)d.scrollIntoView({block:'center'})});await sleep(400);await shoot('3_제작창_내요리');
 await b.close();process.exit(0)})().catch(e=>{console.log(e);process.exit(1)});
