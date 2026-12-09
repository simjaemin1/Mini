// T1809 ②(있는 줄) 베는 결정: 숲 0 마을 · 끔 ↔ 켬 · 해별 어린나무 벰 ↔ 큰 나무 벰 · 나무 값 ÷ 바탕 · 곳간 · 들여옴/내보냄 · 해 1 날 줄의 T1746 상한
const fs=require('fs');const Y='/tmp/t1802/y/';const f=(x,d=0)=>x==null||!isFinite(x)?'—':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const yD=D=>Math.min(10,Math.max(1,Math.floor((D-1825)/365)+1));let out='';
for(const seed of ['1020','7']){
 const zero=new Set();const LY={};for(const arm of ['off','on']){const L=fs.readFileSync(Y+'f'+seed+arm+'.jsonl','utf8').trim().split('\n').map(JSON.parse).filter(l=>l.year===15).pop();for(const x of L.vil)if(x[7]!=null&&x[7]<0.1)zero.add(x[0]);}
 const D={};for(const arm of ['off','on']){const P=Y+'f'+seed+arm+'.jsonl';const YX=JSON.parse(fs.readFileSync(P+'.yx.json')),YS=JSON.parse(fs.readFileSync(P+'.ys.json'));
  const PR={};for(const r of JSON.parse(fs.readFileSync(P+'.dv.json'))){if(!zero.has(r[1])||r[15]==null)continue;const y=yD(r[0]);const o=(PR[r[1]]||(PR[r[1]]={}))[y]||(PR[r[1]][y]={s:0,n:0,st:0,hi:0});o.s+=r[15];o.n++;o.st+=r[9];if(r[15]>1)o.hi++;}
  const DL={};for(const r of JSON.parse(fs.readFileSync(P+'.daily.json'))){if(!zero.has(r[1])||!r[24])continue;const o=DL[r[1]]||(DL[r[1]]={n:0,bind:0,lj:0});o.n++;const pl=r[24];if(pl[14]!=null&&pl[13]!=null&&pl[14]<pl[13])o.bind++;o.lj+=r[12];}
  D[arm]={YX,YS,PR,DL};}
 out+=`\n### 시드 ${seed} — 숲 0 마을(끔이든 켬이든 해 10 끝 < 0.1): ${[...zero].join(' · ')}\n\n| 마을 | 해 | 어린나무 벰(끔 / 켬) | 큰 나무 벰 | 나무 값 ÷ 바탕(해 평균) | 값 ÷ 바탕 > 1 인 날 | 나무 곳간(평균) | 나무 들여옴 | 나무 내보냄 | 땔감 탄 양 |\n|---|---|---|---|---|---|---|---|---|---|\n`;
 for(const n of zero)for(const y of [1,2,5,10]){const c=a=>{const x=(D[a].YX[n]||{})[5+y]||{};return x;},s=a=>(D[a].YS[n]||{})[5+y]||{},p=a=>((D[a].PR[n]||{})[y])||{s:0,n:1,st:0,hi:0};
  out+=`| ${n} | ${y} | ${f(c('off').sapCut)} / ${f(c('on').sapCut)} | ${f(c('off').matCut)} / ${f(c('on').matCut)} | ${f(p('off').s/p('off').n,2)} / ${f(p('on').s/p('on').n,2)} | ${f(p('off').hi)} / ${f(p('on').hi)} | ${f(p('off').st/p('off').n)} / ${f(p('on').st/p('on').n)} | ${f(s('off').imp)} / ${f(s('on').imp)} | ${f(s('off').exp)} / ${f(s('on').exp)} | ${f(s('off').fuel)} / ${f(s('on').fuel)} |\n`;}
 out+=`\n해 1 날 줄(T1746 어린나무 상한이 숲 하루 양보다 작아 묶은 날 · 나무꾼-날): `+[...zero].map(n=>`${n} ${f((D.off.DL[n]||{}).bind)} / ${f((D.on.DL[n]||{}).bind)} · ${f((D.off.DL[n]||{}).lj,0)} / ${f((D.on.DL[n]||{}).lj,0)}`).join(' · ')+'\n';
}
fs.writeFileSync('/tmp/t1809/an09b.md',out);console.log(out);
