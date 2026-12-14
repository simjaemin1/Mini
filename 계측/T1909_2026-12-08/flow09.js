const fs=require('fs');const A={off:'253DW5',on:'0jBOZX','㉮':'Cr4uLm','㉯':'go7BmJ','㉰':'GwbWB3'};
const FOOD=new Set(['food','wheat','rice','barley','millet','meat','fish','walnut','seaweed','bean','beans','acorn','shellfish','berry','berries','chestnut','soybean','sorghum','jujube','dried_fish','salted_fish','jerky','flour','bread','salmon','shrimp','crab','cooked_food','oyster','vegetable','mushroom','fruit','mulberry_fruit','honey']);
const [a,b]=[+process.argv[2]||110,+process.argv[3]||190];
const seen=new Set();
for(const vn of ['농촌10','농촌18']){console.log(`${vn} 날 ${a} ~ ${b} 먹을거리 짐(낱 수 · 품목 섞음)`);
for(const[k,d]of Object.entries(A)){const t=fs.readFileSync(`/tmp/sbc-${d}/sbc-1020.log`,'utf8');let inn=0,out=0,nin=0,nout=0;
 const re=/캐러밴#(\d+) (귀환 )?출발: (\S+)→(\S+) ([a-z_]+)×([\d.]+)[^\n]*?econ d(\d+)/g;let m;
 while((m=re.exec(t))){const day=+m[7];if(day<a||day>b)continue;const res=m[5];seen.add(res);if(!FOOD.has(res))continue;const q=+m[6];if(m[4]===vn){inn+=q;nin++;}if(m[3]===vn){out+=q;nout++;}}
 console.log(`  ${k}: 들어옴 ${inn.toFixed(0)}(${nin}번) · 나감 ${out.toFixed(0)}(${nout}번) · 순 ${(inn-out).toFixed(0)}`);}}
if(process.env.SEEN)console.log([...seen].join(' '));
