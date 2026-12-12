// @harness-only
// [T1709 덧셈] health 만으로 난 식의 죽음(logi 0) 가운데 땔감 < 1 · 추운 날 · logi 음수 날 가운데 K' = 땔감 — `node 도구/t1709q.js base1020 …`(판/<이름>.x.json.gz)
const fs=require('fs');for(const n of process.argv.slice(2)){const J=JSON.parse(require("zlib").gunzipSync(fs.readFileSync(`판/${n}.x.json.gz`)));let a={hoFc:0,hoCold:0,ho:0,lgFuel:0,lg:0};
for(const o of J.v)for(let t=0;t<o.day.length;t++){const d=o.ds[t];if(!(d>0))continue;
if(o.lg[t]<0){a.lg+=d;if(o.kf[t]<=o.ks[t])a.lgFuel+=d;}else{a.ho+=d;if(o.fc[t]<0.999)a.hoFc+=d;if(o.cs[t]>0)a.hoCold+=d;}}
console.log(n,JSON.stringify(a));}
