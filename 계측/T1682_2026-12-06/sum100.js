// 100날 요약: node sum100.js <days.jsonl> <날...> — 행 [id, 인구, econ 농부, 곳간 fe, 죽음, 굶음, 늙음, 떠남, 출생, 밭 칸]
const L=require('fs').readFileSync(process.argv[2],'utf8').trim().split('\n').map(JSON.parse);
for(const d of process.argv.slice(3).map(Number)){const o=L.find(x=>x.day===d);if(!o)continue;let p=0,fe=0,st=0,lv=0,b=0,fs=0,em=0,fa=0;for(const r of o.rows){p+=r[1];fe+=r[3];st+=r[5];lv+=r[7];b+=r[8];fs+=r[9];fa+=r[2];if(r[1]===0)em++;}
console.log(`날 ${d}: 인구 ${p} · 곳간 ${(fe/p).toFixed(1)}날치 · 굶어 죽음 누계 ${st} · 떠남 ${lv} · 출생 ${b} · 빈 마을 ${em} · econ 농부 ${fa} · 갈아 둔 칸 ${fs}(사람당 ${(fs/p).toFixed(1)})`);}
