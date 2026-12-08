// T1809 ① 있는 판 줄(T1802 hook02 · 새 판 0): 숲 0 마을(해 10 끝 서 있는 몫 < 0.1)의 해 줄 + ④ 세계 한 줄
const fs=require('fs');const Y='/tmp/t1802/y/';
const FOOD=new Set(['food','wheat','rice','meat','fish','barley','millet','beans','cooked_food','fruit','nuts','shellfish','seaweed']);
const TOOL=new Set(['tool','bronze_tool','iron_tool']);const grp=r=>FOOD.has(r)?'food':TOOL.has(r)?'tool':r==='clothes'?'clothes':r==='wood'?'wood':'etc';
const f=(x,d=0)=>x==null||!isFinite(x)?'—':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const yD=D=>Math.min(10,Math.max(1,Math.floor((D-1825)/365)+1));
let out='';const SUM={};
for(const seed of ['1020','7'])for(const arm of ['off','on']){const A='f'+seed+arm,P=Y+A+'.jsonl';
 const L=fs.readFileSync(P,'utf8').trim().split('\n').map(JSON.parse).filter(l=>l.year!=null);const YS=JSON.parse(fs.readFileSync(P+'.ys.json'));
 const YL={};for(const l of L)YL[l.year-5]=Object.fromEntries(l.vil.map(x=>[x[0],x]));
 const zero=Object.keys(YL[10]).filter(n=>YL[10][n][7]!=null&&YL[10][n][7]<0.1);const Z=new Set(zero);
 // 받아 온 짐(CW home) · 땔감 모자란 날(DV fuelCov<1)
 const H={};for(const r of JSON.parse(fs.readFileSync(P+'.cw.json'))){if(!Z.has(r[1]))continue;const h=(r[9]||{}).home;if(!h)continue;const y=yD(r[0]);const o=(H[r[1]]||(H[r[1]]={}))[y]||(H[r[1]][y]={food:0,tool:0,clothes:0,wood:0,etc:0});for(const k in h)o[grp(k)]+=h[k];}
 const SH={},W={};for(const r of JSON.parse(fs.readFileSync(P+'.dv.json'))){const y=yD(r[0]);const w=W[y]||(W[y]={sh:0,shZ:0,pd:0,pdZ:0});if(r[2]>0&&r[12]!=null&&r[12]<1){w.sh++;if(Z.has(r[1])){w.shZ++;(SH[r[1]]||(SH[r[1]]={}))[y]=((SH[r[1]]||{})[y]||0)+1;}}}
 SUM[A]={zero,W:{}};for(const y of [1,5,10]){const v=YL[y];let p=0,pz=0,nz=0;for(const n in v){p+=v[n][1];if(v[n][7]!=null&&v[n][7]<0.1){nz++;pz+=v[n][1];}}SUM[A].W[y]={nz,pzs:pz/p,sh:W[y].sh,shZ:0};
   // 그해 숲 0 마을(그해 끝 < 0.1)의 모자란 날
   let s=0;for(const n in v)if(v[n][7]!=null&&v[n][7]<0.1)s+=(SH[n]||{})[y]||0; SUM[A].W[y].shZ=s; }
 out+=`\n### 시드 ${seed} · ${arm==='on'?'켬':'끔'} — 숲 0 마을 ${zero.length}: ${zero.join(' · ')}\n`;
 for(const n of zero){let first=null;for(let y=1;y<=10;y++)if(first==null&&YL[y][n][7]<0.1)first=y;
  out+=`\n**${n}** — 0.1 을 처음 밑돈 해 ${first}\n\n| 해 | 서 있는 몫 | 벤 그루 | 다시 선 그루 | 나무 내보냄 | 나무 들여옴 | 땔감 탄 양 | 땔감 모자란 날 | 사람 | 받아 온 짐 먹을 것 · 도구 · 옷 · 나무 · 그 밖 |\n|---|---|---|---|---|---|---|---|---|---|\n`;
  for(let y=1;y<=10;y++){const x=YL[y][n],s=YS[n][5+y]||{},h=(H[n]||{})[y]||{};out+=`| ${y} | ${f(x[7],3)} | ${f(s.cutT)} | ${f(s.rgT)} | ${f(x[6])} | ${f(x[5])} | ${f(s.fuel)} | ${f((SH[n]||{})[y]||0)} | ${f(x[1])} | ${f(h.food)} · ${f(h.tool)} · ${f(h.clothes)} · ${f(h.wood)} · ${f(h.etc)} |\n`;}}
}
out+=`\n### 세계 한 줄(그해 끝 서 있는 몫 < 0.1 인 마을)\n\n| 판 | 해 | 숲 0 마을 수 | 그 마을 사람 몫 | 땔감 모자란 마을-날(세계) | 그중 숲 0 마을 |\n|---|---|---|---|---|---|\n`;
for(const A in SUM)for(const y of [1,5,10]){const w=SUM[A].W[y];out+=`| ${A} | ${y} | ${w.nz} | ${f(100*w.pzs,1)} % | ${w.sh} | ${w.shZ} |\n`;}
fs.writeFileSync('/tmp/t1802/an09a.md',out);console.log(out.length);
