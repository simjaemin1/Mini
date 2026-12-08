const fs=require('fs');const [f,d0,d1]=[process.argv[2],+process.argv[3],+process.argv[4]];const j=JSON.parse(fs.readFileSync(f));
const NM=['솜씨','도구','논','개간','과잉줄임','건강','행복','생산','노동','상한'];
console.log(`| 마을(지력) | 농부-날 | 일한 몫 | ${NM.join(' | ')} | 곱 | 잰 M(food ÷ 농부 ÷ 1.5지력) | 농부 1인 FE |`);console.log('|'+'---|'.repeat(NM.length+6));
j.K.forEach((nm,k)=>{let nF=0,tr=0,wd=0,nW=0,L=new Array(11).fill(0),food=0,gr=0,fert=0,days=0;
 for(const r of j.R){if(r[0]<d0||r[0]>d1)continue;const x=r[k+1];nF+=x[1];tr+=x[2];wd+=x[3];nW+=x[4];if(x[6])for(let q=1;q<11;q++)L[q]+=x[6][q];food+=x[7];gr+=x[8];fert=x[9];days++;}
 const g=L.slice(1).map(v=>Math.exp(v/nW));const prod=g.reduce((a,b)=>a*b,1);const share=nW/nF;
 console.log(`| ${nm}(${fert}) | ${nF} | ${share.toFixed(3)} | ${g.map(v=>v.toFixed(3)).join(' | ')} | ${(share*prod).toFixed(3)} | ${(food/nF/(1.5*fert)).toFixed(3)} | ${((food+0.72*gr)/nF).toFixed(3)} |`);});
