// T2455 — 손님 판의 누름을 다른 창에 다시 대 봄: 창 0.9초 붕어 · 피라미의 (보인 때 · 누른 때)만 씀(창이 길어 누름이 안 잘린다) → 창 111 · 211 · 350 · 501 이면 낚였을 몫. 끝 = max(창 + 150, 보인 때 + 창) = 제품 _fishEndAt
const fs=require('fs'),A=[];for(const f of process.argv.slice(2))for(const g of JSON.parse(fs.readFileSync(f)).guests)if(g&&g.fish)for(const b of g.fish.bites)if(b.win===900&&b.seen!=null&&b.press!=null&&b.press-b.seen<1200&&b.press>b.seen)A.push(b);
const m=(z)=>z.sort((a,b)=>a-b)[z.length>>1];console.log('누름',A.length,'보임 가운데',m(A.map(b=>b.seen)),'보임→누름 가운데',m(A.map(b=>b.press-b.seen)));
for(const w of [111,211,350,501,900])console.log('창',w,'낚음 %',(100*A.filter(b=>b.press<=Math.max(w+150,b.seen+w)).length/A.length).toFixed(0));
