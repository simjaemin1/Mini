// @harness-only
// (@regress 없음 — 계측 훅 · 판정 0 · 제품 무접촉) === T1696: 광부가 원석을 곳간에 넣으려 한 양(OreGoods.split 부름 · 배합 칸별 · 100날 묶음) — satMul 앞의 양
//   node -r ./scripts/t1696-ore-split-probe.cjs scripts/t17-metrics.js 500 1020  → $T1696_SPLIT
const OG=require(require('path').join(process.cwd(),'server','ore-goods'));const s0=OG.split;const acc={};let day=0;
OG.split=function(n,mix){const r=s0.apply(this,arguments);const k=JSON.stringify(Object.fromEntries(Object.entries(mix||{}).map(([a,b])=>[a,Math.round(b*100)/100])));const b=Math.floor(day/100);acc[k]=acc[k]||{};acc[k][b]=(acc[k][b]||0)+n;return r;};
const Module=require('module'),path=require('path');const V2F=path.join(process.cwd(),'sim','economy-sim-v2.js'),_p=Module._extensions['.js'];
Module._extensions['.js']=function(m,f){const r=_p(m,f);if(f===V2F&&m.exports.tickWorldV2&&!m.exports.__s){const t0=m.exports.tickWorldV2;m.exports.__s=1;m.exports.tickWorldV2=function(w){day=w.day|0;return t0.apply(this,arguments)}}return r};
process.on('exit',()=>{require('fs').writeFileSync(process.env.T1696_SPLIT||'t1696-split.json',JSON.stringify(acc))});
