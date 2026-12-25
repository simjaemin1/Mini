// node segs.js <run.json> — 칸 글마다 시작 분 · 머문 분 · 허기 · 글
const r=JSON.parse(require('fs').readFileSync(process.argv[2]));const m=(s)=>(s/60).toFixed(1);
console.log(`첫 밥 ${r.meal?m(r.meal.sec)+'분 '+r.meal.what+' +'+r.meal.n:'없음'} · 끝 ${m(r.sec)}분 · 물 건넘 ${r.hops} · 막힘 ${r.stuck} · 던짐 ${r.casts.length} · 낮은 허기 ${r.low&&r.low.v} · 버섯밭 ${JSON.stringify(r.farPatch)}`);
let p=null;const o=[];r.segs.forEach((s,i)=>{const d=((r.segs[i+1]||{sec:r.sec}).sec-s.sec);if(p&&p.key===s.key){p.d+=d;return;}o.push(p={key:s.key,sec:s.sec,d,h:s.hunger,item:s.item,g:s.guide});});
for(const s of o)if(s.d>=+(process.argv[3]||0))console.log(`${m(s.sec).padStart(5)} ${String(s.d).padStart(4)}초 허기${s.h} [${s.item}] ${(s.g||'').slice(0,170)}`);
