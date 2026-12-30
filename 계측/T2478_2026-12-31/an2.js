const fs=require('fs'),T=require('/home/user/Mini/계측/T2472_2026-12-30/tab.js');
const J=[0,1].flatMap(i=>JSON.parse(fs.readFileSync(`o/ask.p${i}.json`))),by=Object.fromEntries(J.map(v=>[v.name,v]));
const O=[0,1].flatMap(i=>Object.values(JSON.parse(fs.readFileSync(`o/winter_0.p${i}.json`)).V));let ov=0;
for(const lim of [10,15,20,25]){let n=0,q=0,t=0,ms=0,own=0,bad=0;for(const v of O){v.pick=v.picks[0].pick;const c=T.C.now(v),s=c.bad?1/0:c.s;if(s<=lim*60)continue;n++;const a=by[v.name];if(!a.nb.length)continue;if(!a.A)q++;else own++;if(c.bad)bad++;t+=a.T.length;ms+=a.B.warm-(a.A?a.A.warm:0);}
console.log(`권한 것이 ${lim}분 넘거나 없음: 마을 ${n}(없음 ${bad}) · 새 물음 ${q} · 품목만 더함 ${own} · 이웃마다 물으면 ${t} · 더운 ms 합 +${ms.toFixed(0)}`)}
for(const v of O){const a=by[v.name];for(const q of v.trip)if(/^ore/.test(q.item)&&q.min<=15&&a.own.includes(q.item)&&(q.full.arms||[]).some(x=>x.how==='모아서 감')){v.pick=v.picks[0].pick;const c=T.C.now(v),x=q.full.arms.find(x=>x.how==='모아서 감');if(c.bad||x.s<c.s-60)console.log('이미 물은 품목과 겹쳐 빨라짐',v.name,q.name,q.item,(x.s/60).toFixed(1),c.bad||c.name)}}
// 네 철 셋째까지 세계(T2474 산출) 에서 자주 묻게 되나
for(const [s,F] of Object.entries(T.SEA)){let r=[];for(const f of F){const W=JSON.parse(fs.readFileSync(`f/${f}.json`));let n=0,o=0,e=0;for(const v of Object.values(W.V)){v.pick=v.picks[0].pick;const c=T.C.now(v),nb=v.trip.some(q=>/^ore/.test(q.item)&&q.min<=15);if(!nb)continue;if(!v.rows.some(q=>/^ore/.test(q.item)))e++;if(c.bad||c.s>900){n++;}}r.push(`${n}(아무 때나 새 물음 ${e})`)}console.log(s,'15분 넘거나 없는 마을(세계 셋)',r.join(' · '))}
// T2474 산출의 세 마감 이어서: 겨울 30분
const W=T.SEA['겨울'].map(n=>JSON.parse(fs.readFileSync('f/'+n+'.json')));for(const w of W)for(const v of Object.values(w.V))v.pick=v.picks[0].pick;for(const i in W[0].V){const m=T.run(W.map(w=>w.V[i]),'now');if(m.min>30)console.log('T2474 뒤 겨울 30분 넘음',W[0].V[i].name,m.min.toFixed(1),m.name)}
