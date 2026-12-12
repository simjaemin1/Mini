const fs=require('fs');const M=[['DB 열기','로컬 zone DB 준비됨'],['경제 모듈 싣기','specialty.js 통합'],['지형 · 개울 · 자원 · 몹','답압 길 준비'],['마을 init ⓐ(경제 되살림 · 나무 치움 · 고리 표 · 영토 다툼 칸)','연대기 1742행'],['마을 init ⓑ(전쟁 스냅숏 일찍 · 장부)','짐이 먹는다 켬'],['마을 init ⓒ(실물화 · 영토 · 거리 표 · 직업)','NPC 직업 배정'],['마을 init ⓓ(T728 재기동 영속 되돌림)','T728] 재기동 영속'],['몸 · 캐러밴 되살림 · 마을 시뮬 준비','마을 시뮬 준비'],['야생 · 광맥 · 길 닳음 되돌림','길 닳음 되돌림'],['듣기 시작','zone server up'],['listen 뒤 되돌림(문 그래프 · 건물 조각 · 곳간)','곳간 로트 장부'],['첫 손님 welcome','첫 welcome']];
const runs=process.argv.slice(2);const tab=M.map(()=>[]);
for(const f of runs){const L=fs.readFileSync(f,'utf8').split('\n').slice(1);let prev=0;M.forEach(([n,k],i)=>{const l=L.find(x=>x.includes(k));const t=l?+l.split('\t')[0]:NaN;tab[i].push(t-prev);prev=t;});}
const med=a=>{const s=a.slice().sort((x,y)=>x-y);return s[Math.floor(s.length/2)];};
const rows=M.map(([n],i)=>[n,med(tab[i]),tab[i]]);let tot=0;for(const r of rows)tot+=r[1];
rows.forEach(r=>console.log(String(r[1]).padStart(6),r[0],'  ['+r[2].join(',')+']'));console.log('합',tot);
