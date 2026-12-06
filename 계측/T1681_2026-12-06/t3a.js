const {R,byDay,ser}=require('./load');
let n=0,mis=0,efpos=0,bodyZeroEfPos=[],bodyPosEf0=0,vd=0; const per={};
for(const d in byDay){for(const v in byDay[d]){const r=byDay[d][v];const s=ser[v]&&ser[v][d];if(!s)continue;vd++;const ef=s[2],b=r[4];
 if(ef>0)efpos++; if(ef!==b)mis++; if(ef>0&&b===0){bodyZeroEfPos.push([+d,+v,ef,b]);} if(ef===0&&b>0)bodyPosEf0++;}}
console.log({vd,efpos,mis,efPosBody0:bodyZeroEfPos.length,bodyPosEf0});
console.log(bodyZeroEfPos.slice(0,10));
const ds={};for(const x of bodyZeroEfPos)ds[x[0]]=(ds[x[0]]||0)+1;console.log(JSON.stringify(ds).slice(0,300));
// 농부 몸 0 마을-날 (몸 0 & econ 농부 0)
let b0=0;for(const d in byDay)for(const v in byDay[d])if(byDay[d][v][4]===0)b0++;console.log('body0 village-days',b0);
// village-days with farmSet>0, body0
let b0c=0;for(const d in byDay)for(const v in byDay[d]){const r=byDay[d][v];if(r[4]===0&&r[18]>0)b0c++;}console.log('body0 & fs>0',b0c);
