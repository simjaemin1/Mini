// t21.js <fakeTag> <ctlTag> [V=농촌18] — 사슬 표 · 무너진 철 표
const fs=require('fs');const [FT,CT,VV]=process.argv.slice(2);const V=VV||'농촌18';
const pick=(p)=>fs.readdirSync('.').find(x=>x.startsWith(p)&&!x.endsWith('err'));
const ld=(t)=>({O:JSON.parse(fs.readFileSync(pick(t+'.o21.'))),E:JSON.parse(fs.readFileSync(pick(t+'.e.')))});
const F=ld(FT),C=ld(CT);const i=F.O.names.indexOf(V);
const FOODK=[0,1,2,3,4,5];
const day=(R,d)=>R.O.D.find(r=>r[0]===d);
const imp=(R,a,b)=>{const A=R.E.ARR.filter(r=>r[0]>=a&&r[0]<=b);const own=A.filter(r=>r[1]==='b'&&r[2]===V),oth=A.filter(r=>r[1]==='s'&&r[3]===V),outS=A.filter(r=>r[1]==='s'&&r[2]===V),outB=A.filter(r=>r[1]==='b'&&r[3]===V);const s=a=>+a.reduce((q,r)=>q+r[4],0).toFixed(1);return {own:s(own),ownN:own.length,oth:s(oth),othN:oth.length,out:s(outS)+s(outB),outN:outS.length+outB.length};};
// 처음 갈린 날
let div=null,divWhat=null;for(const rf of F.O.D){const rc=day(C,rf[0]);if(!rc)break;const a=JSON.stringify(rf[1][i]),b=JSON.stringify(rc[1][i]);const da=JSON.stringify(rf[2][V]),db=JSON.stringify(rc[2][V]);if(a!==b||da!==db){div=rf[0];const x=rf[2][V],y=rc[2][V];const w=[];if(a!==b)w.push('all '+a+' ↔ '+b);for(const k in x){if(JSON.stringify(x[k])!==JSON.stringify(y[k]))w.push(k+' '+JSON.stringify(x[k])+' ↔ '+JSON.stringify(y[k]));}divWhat=w.join(' | ');break;}}
console.log('처음 갈린 날',div,'\n  ',divWhat&&divWhat.slice(0,900));
// 빈 날
const emp=F.O.D.find(r=>r[0]>10&&r[1][i][0]===0);console.log('빈 날(가짜)',emp&&emp[0],'· 대조 날 400 사람',C.O.D[C.O.D.length-1][1][i][0]);
// 사슬 표
const row=(R,d0,d1)=>{const a=day(R,d0),b=day(R,d1);if(!a||!b)return null;let born=0,arr=0,mv=0,gone=0;for(const r of R.O.D)if(r[0]>d0&&r[0]<=d1){born+=r[1][i][2];arr+=r[1][i][3];mv+=r[1][i][4];gone+=r[1][i][5];}
 const x=b[1][i],dp=b[2][V]||{};const dead=x[6]-a[1][i][6],fd=x[7]-a[1][i][7],em=x[8]-a[1][i][8];let hv=0;for(const r of R.O.D)if(r[0]>d0&&r[0]<=d1){const q=r[2][V];if(q)hv+=FOODK.reduce((s,k)=>s+q.pb[k],0);}
 const im=imp(R,d0+1,d1);const c=dp.c||{};const jobs=Object.entries(c).filter(e=>e[1]>0).sort((p,q)=>q[1]-p[1]).slice(0,4).map(e=>e[0].slice(0,4)+e[1]).join(' ');
 return [d1,x[0],born,arr,mv,gone-dead,dead,fd,x[1],x[0]?+(x[1]/x[0]).toFixed(1):'-',c.farmer||0,dp.s?dp.s[6]:null,dp.fc,+hv.toFixed(0),im.own,im.oth,im.out,jobs,dp.tq];};
console.log('\n날 | 사람 | 출생 | 들어옴 | 옮겨 감 | 사라짐−죽음(걷는 중 떠남) | 죽음 | 굶어 | 곳간 FE | 날치 | 농부 | 연장 | 밭칸 | 거둠(그 열흘 FE어림) | 제 캐러밴 실어 옴 | 남 실어 옴 | 내보냄 | 직업 | 석기Q');
for(const R of [['가짜',F],['대조',C]]){console.log('==',R[0]);for(let d=0;d<400;d+=10){const r=row(R[1],d,d+10);if(r)console.log(r.join(' | '));}}
// 무너진 철
const nb=(()=>{const c0=F.O.coords[i];return F.O.names.map((n,j)=>[n,j,F.O.coords[j]?Math.hypot(F.O.coords[j][0]-c0[0],F.O.coords[j][1]-c0[1]):1e9]).filter(x=>x[1]!==i).sort((a,b)=>a[2]-b[2]).slice(0,5);})();
console.log('\n이웃 다섯',nb.map(x=>x[0]+'('+x[2].toFixed(0)+')').join(' · '));
let s30=null;for(const r of F.O.D){const x=r[1][i];if(r[0]>30&&x[0]>0&&x[1]/x[0]<30){s30=r[0];break;}}
// 30날치 밑 첫날(마지막으로 다시 안 오르는 구간의 시작)
let st=null;for(let k=F.O.D.length-1;k>=0;k--){const r=F.O.D[k],x=r[1][i];if(emp&&r[0]>emp[0])continue;if(x[0]>0&&x[1]/x[0]>=30){st=F.O.D[k+1]&&F.O.D[k+1][0];break;}}
console.log('30날치 밑 처음',s30,'· 마지막으로 30 밑에 들어간 날',st);
console.log('날 | 사람 | 죽음 | 굶어 | 떠남(옮겨 감+사라짐−죽음) | 출생 | 들어옴 | 곳간 날치 | 이웃 날치 | 제 캐러밴 FE | 남 캐러밴 FE');
const S=st||s30;if(S&&emp){let prev=day(F,S-1);for(const r of F.O.D){if(r[0]<S||r[0]>emp[0])continue;const x=r[1][i],p=prev[1][i];const dead=x[6]-p[6],fd=x[7]-p[7];const im=imp(F,r[0],r[0]);
 console.log([r[0],x[0],dead,fd,x[4]+x[5]-dead,x[2],x[3],x[0]?(x[1]/x[0]).toFixed(1):'-',nb.map(q=>{const y=r[1][q[1]];return y[0]?(y[1]/y[0]).toFixed(0):'-';}).join('/'),im.own,im.oth].join(' | '));prev=r;}}
