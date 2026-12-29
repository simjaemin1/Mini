// 같은 칸이 이어지면 한 줄로 접는다: node fold.js <json> [시작분] [끝분]
const [,,f,a=0,b=99]=process.argv;let g=JSON.parse(require('fs').readFileSync(f));g=g.guests||g;const r=g.find?g[0]:g,S=r.segs;const kg=t=>{const k=(r.sick||[]).filter(x=>x[0]<=t+3).pop();return k?k[1].kg+'kg 허기'+Math.round(k[1].hu):''};
let o=[];for(let i=0;i<S.length;i++){const s=S[i],e=S[i+1]?S[i+1].start:r._ps,l=o[o.length-1];const st=(s.guide.match(/(\d[\d,]*)걸음/)||[])[1];if(l&&l.item===s.item){l.e=e;l.st2=st||l.st2}else o.push({item:s.item,s:s.start,e,st,g:s.guide})}
for(const x of o)if(x.e>=a*60&&x.s<=b*60)console.log((x.s/60).toFixed(1).padStart(5),String(x.e-x.s).padStart(4)+'초',x.item,x.st?`${x.st}→${x.st2||x.st}`:'',kg(x.s),/모으|두기|내려/.test(x.item)?'| '+x.g.slice(0,140):'')
