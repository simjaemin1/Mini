// v64.js <tag> — 여섯 마을별: 날 400 사람 · 석기 쥔 몫 · 농부 1인(같은 자) · 실려 온 먹을 것 · 농부 몫(농부 ÷ 사람)
const fs=require('fs');const t=process.argv[2];const SIX=['농촌9','농촌10','농촌14','농촌15','농촌18','농촌20'];
const pick=(p)=>fs.readdirSync('.').find(x=>x.startsWith(p)&&!x.endsWith('err'));const S=JSON.parse(fs.readFileSync(pick(t+'.srv.'))),E=JSON.parse(fs.readFileSync(pick(t+'.e.')));
for(const v of SIX){const i=S.names.indexOf(v);let a=0,n=0,fa=0,ff=0,fg=0,N=0,dN=0;for(const [d,R] of S.D){const x=R[i];if(!x[0])continue;if(x[2]){a+=x[3]*x[2];n+=x[2];}fa+=x[1];ff+=x[8];fg+=x[9]||0;N+=x[0];dN++;}
const af=E.ARR.filter(x=>x[3]===v).reduce((q,x)=>q+x[4],0);const last=S.D[S.D.length-1][1][i][0];
console.log(t,v,last,(100*a/n).toFixed(0)+'%',((ff+0.72*fg)/fa).toFixed(2),Math.round(af),(fa/N).toFixed(2));}
