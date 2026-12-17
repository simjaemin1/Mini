const fs=require('fs');const SIX=['농촌9','농촌10','농촌14','농촌15','농촌18','농촌20'];
for(const a of ['f0','f68'])for(const s of [1020,7,42]){const j=JSON.parse(fs.readFileSync(`lab-${a}-${s}.json`));const L=j.W[j.W.length-1];
 const per=SIX.map((n,k)=>{let pr=0,ea=0,ip=0,ie=0;const last=j.S[j.S.length-1][k+1];for(const r of j.S){const x=r[k+1];if(!x)continue;if(r[0]>=1&&r[0]<=800){pr+=x[2];ea+=x[3];}if(r[0]>=110&&r[0]<=190){ip+=x[2];ie+=x[3];}}return `${n.slice(2)} ${last?last[0]:'-'}·${ea?(pr/ea).toFixed(2):'-'}·${ie?Math.max(0,100*(1-ip/ie)).toFixed(0)+'%':'-'}`;});
 const rp=j.W.filter(w=>w[0]>=110&&w[0]<=190).map(w=>w[4]);console.log(a,s,'날',L[0],'사람',L[1],'굶',L[2],'빈',L[3],'쌀값(110-190 평균)',(rp.reduce((x,y)=>x+y,0)/rp.length).toFixed(2),'|',per.join(' | '));}
