// pair.js <손님 수> <CPU 느리게 배수> <이어 찍을 짝 수> — e2e-nature 강가 자리의 「두 장」만 거듭. 갈리면 화면 요소 글자 · 화소 무리.
'use strict';
const R='/home/user/Mini/',fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const {PNG}=require(R+'node_modules/pngjs'),{chromium}=require('playwright');
const N=+process.argv[2],THR=+process.argv[3]||1,K=+process.argv[4]||6,OUT=process.argv[5];fs.mkdirSync(OUT,{recursive:true});
const src=fs.readFileSync(R+'scripts/e2e-nature.js','utf8');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const DAY=86400000;fs.writeFileSync('/tmp/zw.js',`const path=require('path');const ROOT=${JSON.stringify(R)};const cfg=require(path.join(ROOT,'server','zone-config'));cfg.WORLD.dayLengthMs=${DAY};cfg.WORLD.worldEpoch=Date.now()-${DAY/4};Object.assign(cfg.ZONES.hanbando,JSON.parse(process.env.WRAP_ZONE_PATCH));require(path.join(ROOT,'server','zone.js'));`);
const kids=[];function boot(f,env,re){const p=spawn('node',[f],{cwd:R,env:{...process.env,...env},stdio:['ignore','pipe','pipe']});kids.push(p);return new Promise((ok,no)=>{let b='';const h=d=>{b+=d;if(re.test(b))ok()};p.stdout.on('data',h);p.stderr.on('data',h);p.on('exit',c=>no(new Error('exit '+c+b.slice(-500))))})}
process.on('exit',()=>kids.forEach(k=>{try{k.kill('SIGKILL')}catch(e){}}));
const BOX=[40,200,1360,880];
(async()=>{
 process.env.T1653_LEAF_DATES='0';process.env.T1658_FRUIT_OVER='0';
 await boot(R+'server/central.js',{PORT:'3010',PUBLIC_HOST:'localhost',ENABLED_ZONES:'hanbando'},/central server up on/);
 await boot('/tmp/zw.js',{PORT:'3020',ZONE_ID:'hanbando',DB_PATH:'/tmp/pair.db',CENTRAL_URL:'http://localhost:3010',ENABLE_VILLAGES:'1',ENABLE_BANDITS:'0',WRAP_ZONE_PATCH:JSON.stringify({mainSquare:{x:1490*32+16,y:2477*32+16,name:'자연물 river'}})},/zone server up on/);
 await sleep(4000);
 for(let g=0;g<N;g++){
  const br=await chromium.launch({headless:true});const page=await(await br.newContext({viewport:{width:1400,height:900}})).newPage();
  if(THR>1){const c=await page.context().newCDPSession(page);await c.send('Emulation.setCPUThrottlingRate',{rate:THR});}
  await page.route('**/client/34-m-renderloop.js*',async r=>{const q=await r.fetch();let t=await q.text();const A="for (const m of c.mobs.values()) {";if(t.split(A).length!==2)throw new Error('자리 '+t.split(A).length);
   t=t.replace(A,"if (window.__fakeV != null) { const _t = performance.now() / 1000, _R = 200, _w = window.__fakeV * 32 / _R, _th = _w * _t, _fx = worldCx - ox + _R * Math.cos(_th), _fy = worldCy - oy + _R * Math.sin(_th); c.mobs.set('fake', { mid: 'fake', x: _fx, y: _fy, z: 0, floor: 0, vx: -Math.sin(_th) * window.__fakeV * 32, vy: Math.cos(_th) * window.__fakeV * 32, _fvx: -Math.sin(_th) || 1, _fvy: Math.cos(_th), hp: 10, maxHp: 10, type: 'deer', buf: [], lastX: _fx, lastY: _fy, lastT: _t }); }\n      "+A);const h={...q.headers()};delete h['content-length'];delete h['content-encoding'];await r.fulfill({status:200,headers:h,body:t})});
  await page.goto('http://localhost:3010/');await sleep(2500);
  await page.waitForFunction(()=>{const b=document.getElementById('enter');return !!(b&&b.onclick&&!b.disabled)},{timeout:45000}).catch(()=>{});
  await page.click('#enter').catch(()=>{});const t0=Date.now();await sleep(20000);
  const V=(process.env.PAIR_V||'0').split(',').map(Number)[g%(process.env.PAIR_V||'0').split(',').length];await page.evaluate(v=>{window.__fakeV=v;window.__acc=null;const f=()=>{if(window.__acc&&window.__entBoxes)for(const e of window.__entBoxes())window.__acc[e.join()]=e;requestAnimationFrame(f)};f()},V);
  await page.evaluate(()=>{window.__rainForce&&window.__rainForce({precip:0});Object.assign(window.__terrain19,{legacy:false,freezeT:100,natOff:false,fringeOff:false,propOff:false,propNoAvoid:false,entBoxes:true})});await sleep(1500);
  const ents=()=>page.evaluate(()=>window.__entBoxes?window.__entBoxes():[]).catch(()=>[]);
  const dom=()=>page.evaluate(()=>{const o={};let i=0;document.querySelectorAll('body *').forEach(e=>{const r=e.getBoundingClientRect();if(!r.width||r.bottom<200||r.right<40||e.tagName==='CANVAS')return;const t=[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).join('');const cs=getComputedStyle(e);if(cs.visibility==='hidden')return;if(t||e.className)o[(e.id||e.className||e.tagName)+'#'+(i++)]=t+'|'+cs.opacity+'|'+[r.x,r.y,r.width,r.height].map(Math.round)});return o}).catch(()=>({}));
  const grab=async()=>{const e0=await ents(),d=await dom(),t=Date.now()-t0;await page.evaluate(()=>{window.__acc={}});const s0=Date.now();const buf=await page.screenshot();const sms=Date.now()-s0;const e1=await ents();const im=PNG.sync.read(buf);im.e=[...e0,...e1];im.f=[...im.e,...await page.evaluate(()=>{const o=Object.values(window.__acc);window.__acc=null;return o})];im.sms=sms;im.d=d;im.t=t;im.buf=buf;return im};
  let prev=await grab(),line=[];
  for(let k=0;k<K;k++){const b=await grab(),a=prev,M=new Uint8Array(a.width*a.height);
   for(const [,sx,sy] of [...a.e,...b.e])for(let y=Math.max(0,sy-120);y<Math.min(a.height,sy+48);y++)for(let x=Math.max(0,sx-80);x<Math.min(a.width,sx+80);x++)M[y*a.width+x]=1;
   const G=new Map();let n=0;for(let y=BOX[1];y<BOX[3];y++)for(let x=BOX[0];x<BOX[2];x++){if(M[y*a.width+x])continue;const i=(y*a.width+x)*4;if(a.data[i]!==b.data[i]||a.data[i+1]!==b.data[i+1]||a.data[i+2]!==b.data[i+2]){n++;const q=(x/40|0)*40+','+(y/40|0)*40;G.set(q,(G.get(q)||0)+1)}}
   const M2=new Uint8Array(M.length);let mk=0;for(const [,sx,sy] of [...a.f,...b.f])for(let y=Math.max(0,sy-120);y<Math.min(a.height,sy+48);y++)for(let x=Math.max(0,sx-80);x<Math.min(a.width,sx+80);x++)M2[y*a.width+x]=1;
   let n2=0,raw=0;for(let y=BOX[1];y<BOX[3];y++)for(let x=BOX[0];x<BOX[2];x++){const i=(y*a.width+x)*4;if(M2[y*a.width+x])mk++;if(a.data[i]!==b.data[i]||a.data[i+1]!==b.data[i+1]||a.data[i+2]!==b.data[i+2]){raw++;if(!M2[y*a.width+x])n2++}}
   (g<99)&&console.log(`   v=${V} 짝${k} 찍기 ${a.sms}/${b.sms}ms · 가리기 전 ${raw} · 종전 가림 ${n} · 프레임마다 가림 ${n2} (가린 ${(mk/897600*100).toFixed(1)}%)`);
   line.push(n);
   if(n){const kk=new Set([...Object.keys(a.d),...Object.keys(b.d)]);const dd=[...kk].filter(q=>a.d[q]!==b.d[q]).slice(0,8).map(q=>`${q}: ${a.d[q]} → ${b.d[q]}`);
    console.log(`  손님${g} 짝${k} t=${a.t}→${b.t}ms n=${n} 생물=${JSON.stringify([...new Set([...a.e,...b.e].map(String))]).slice(0,300)}\n    칸 ${[...G].slice(0,12).map(x=>x.join(':')).join(' ')}\n    글자 ${dd.join(' ‖ ')}`);
    if(k<2){fs.writeFileSync(`${OUT}/${g}-${k}-a.png`,a.buf);fs.writeFileSync(`${OUT}/${g}-${k}-b.png`,b.buf)}}
   prev=b}
  console.log(`손님${g} 두 장 n=${line[0]} · 이어 ${line.slice(1).join(' ')} · 끝 t=${prev.t}`);
  await br.close()}
 process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
