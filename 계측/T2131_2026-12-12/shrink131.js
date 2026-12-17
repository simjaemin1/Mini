// 줄어든 마을: 날 400 사람이 날 200 보다 10 % 넘게 적은 마을 (o109 N 칸)
const fs=require('fs');for(const f of process.argv.slice(2)){const j=JSON.parse(fs.readFileSync(f));const by={};for(const [d,rows] of j.D)by[d]=rows;
const a=by[200],b=by[400]||by[399];const L=[];j.names.forEach((n,i)=>{const x=a[i][0],y=b[i][0];if(x>0&&y<x*0.9)L.push(n+' '+x+'→'+y);});console.log(f,'줄어든',L.length,L.join(' · '));}
