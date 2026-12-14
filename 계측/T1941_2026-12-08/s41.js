// s41.js <srv json> — 서버 석기 쥔 몫 · 농부 1인 먹을 것(food 만)
const fs=require('fs');const j=JSON.parse(fs.readFileSync(process.argv[2]));const SIX=['농촌9','농촌10','농촌14','농촌15','농촌18','농촌20'],WAT=['농촌7','농촌11','농촌8'];
const B=[[1,100],[60,259],[101,200],[201,300],[301,400],[1,400]];
for(const nm of SIX.concat(WAT)){const i=j.names.indexOf(nm);const o=[nm];for(const [a,b] of B){let s=0,n=0,fa=0,ff=0;for(const [d,R] of j.D){if(d<a||d>b)continue;const x=R[i];if(x[0]&&x[2]){s+=x[3]*x[2];n+=x[2];}if(x[0]){fa+=x[1];ff+=x[8];}}o.push(n?(s/n*100).toFixed(0)+'%':'—',fa?(ff/fa).toFixed(2):'—');}console.log(o.join(' '));}
const last=j.D[j.D.length-1];console.log('끝 날',last[0],'여섯 사람',SIX.reduce((t,nm)=>t+(last[1][j.names.indexOf(nm)][0]||0),0));
