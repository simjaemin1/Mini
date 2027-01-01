const fs=require('fs');const out=[];
for(const [f,s] of [['winter_0','겨울'],['autumn_0','가을'],['spring_2','봄']]){const D=JSON.parse(fs.readFileSync('/tmp/o/out1/'+f+'.json')).V;
 for(const [id,v] of Object.entries(D)){const P=v.picks&&v.picks[0];if(!P||!P.pick||!P.pick.q)continue;
  const q=P.pick.q,t=(v.trip||[]).find(r=>r.vid==q.vid&&r.item==q.item);const len=t&&t.full&&t.full.len;if(q.vid!=null&&q.vid!=+id&&len>600)out.push({season:s,from:+id,name:v.name,to:q.vid,item:q.item,n:q.n,len:Math.round(len),walk:Math.round(t.full.walk),act:Math.round(t.full.act),log:t.full.log});}}
console.log(out.length);out.forEach(o=>console.log(o.season,o.name,o.to,o.item,o.n,o.len,o.walk,o.act,(o.log||'').slice(0,60)));fs.writeFileSync('/tmp/long.json',JSON.stringify(out));
