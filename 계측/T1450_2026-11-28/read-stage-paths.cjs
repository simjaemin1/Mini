'use strict';
// Bounded static comparison to T718 §8-3. Never imports product modules.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),acorn=require('acorn');
const {BASE,assertFiles}=require('./fixed-base.cjs');
const root=path.resolve(__dirname,'../..'),E='sim/economy-sim.js',V='sim/economy-sim-v2.js';
assertFiles([E,V]);
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const wanted={
 [E]:['_oppPrice','_meltSearch','_t1333ExportCast','_t1407FoodHand','t1419Days','derivedInputTarget','_alloyDeriv','smeltTarget'],
 [V]:['_targetCtxV2','_targetV2','_oreCapV2','_priceNowV2','computeShadowPrices','_settleParamsV2','_priceParamsV2','tickDecay','tickTradeV2Steps','_t1152Own','_t1152Food','_t1152CalParams']};
const constants={
 [E]:['T1333_ALLOY_ORDER','T1333_EXPORT_CAST','T1407_FOOD_FIRST','T1419_FOOD_NEED','COPPER_DERIV_ON'],
 [V]:['T726_ONE_TARGET','T1152_MARKET','T1152_CAL','T1152_POOL']};
const functions={},declarations={},sourceFiles={};
for(const file of [E,V]){
 const source=fs.readFileSync(path.join(root,file),'utf8');sourceFiles[file]=sha(source);
 const record=n=>({file,line:n.loc.start.line,endLine:n.loc.end.line,sourceSha256:sha(source.slice(n.start,n.end))});
 function walk(n){
  if(!n||!n.type)return;
  if(n.type==='FunctionDeclaration'&&wanted[file].includes(n.id?.name)){
   const k=file+'#'+n.id.name;if(functions[k])throw Error('duplicate '+k);
   functions[k]={...record(n),name:n.id.name};
  }
  if(n.type==='VariableDeclarator'&&constants[file].includes(n.id?.name)){
   const k=file+'#'+n.id.name;if(declarations[k])throw Error('duplicate '+k);
   declarations[k]={...record(n),name:n.id.name,expression:n.init?source.slice(n.init.start,n.init.end):null};
  }
  for(const [k,v] of Object.entries(n))if(k!=='loc'){
   if(Array.isArray(v))v.forEach(walk);else if(v&&typeof v.type==='string')walk(v);
  }
 }
 walk(acorn.parse(source,{ecmaVersion:'latest',locations:true}));
 for(const n of wanted[file])if(!functions[file+'#'+n])throw Error('missing function '+n);
 for(const n of constants[file])if(!declarations[file+'#'+n])throw Error('missing declaration '+n);
}
const cross=JSON.parse(fs.readFileSync(path.join(__dirname,'recipe-crosswalk-draft.json'),'utf8'));
const reference=fs.readFileSync(path.join(root,cross.reference),'utf8');
if(sha(reference)!==cross.referenceSha256)throw Error('T718 reference changed');
const rows=[
 {stage:'⓪',original:'목표 식 넷 맞춤',functions:[[V,'_targetV2'],[V,'_priceParamsV2'],[V,'_settleParamsV2'],[V,'tickDecay'],[V,'tickTradeV2Steps']],
  observed:'T726_ONE_TARGET 구현은 있으나 현행 선언 기본은 문자열1만 켬이다. T1152의 자체 품목 정산/출발 연결과 T1419 식량 날 수 변경은 다른 범위다.',
  remaining:'빈 env 기본·선택 손잡이·실제 라이브 채택을 구분. T726 존재를 기본 네 식 통일 완료로 세지 않음.'},
 {stage:'①',original:'일반 쓰임 상한 Y',functions:[[V,'computeShadowPrices'],[V,'_oreCapV2'],[V,'_targetV2']],
  observed:'읽은 결정값 본체의 명시 상한은 원석/쪼갠 원석의 제련수율×알려진 금속값이다. 이는 모든 중간재·가능 레시피의 max Y 순회와 다르다.',
  remaining:'입력/외부 정본/정산 등 전체 사본의 일반화 완료와 실제 팔은 미확정. 원석 한 레시피의 기존 구현을 전품목 Y 완료로 올리지 않음.'},
 {stage:'②',original:'Y에서 다른 투입/연료를 뺀 R',functions:[[V,'_oreCapV2'],[E,'_meltSearch'],[E,'_oppPrice']],
  observed:'원석 상한 본체는 다른 연료/노동 비용을 빼지 않는다. 배합 score의 재료 기회비용 차감은 생산 배합 선택으로, 모든 중간재 가격에 R 상한을 거는 것과 다르다.',
  remaining:'전체 전이 경로/가격 주입의 판정은 미완. 국소 비용식 존재와 T718 R 일반화를 같은 완료로 세지 않음.'},
 {stage:'③',original:'산출 부족에서 파생수요 일반화',functions:[[E,'derivedInputTarget'],[V,'_targetV2'],[E,'t1419Days']],
  observed:'현재 돌 도구 부족·자급 도구 재료·말뚝·숯·선택 합금 발주가 파생수요로 들어간다. 특히 T1333은 구리/주석 선택 갈래이며 기본 모든 옷감/보존 원물을 같은 레시피 부족식으로 도는 것은 이 함수 본체에 없다.',
  remaining:'호출자/외부 재료표와 시장/몸 전체 사슬은 미확정. T1419의 식량 기준/정책 문 변경을 중간재 파생수요 전수 구현으로 세지 않음.'},
 {stage:'④',original:'구리 식을 모든 중간재로 넓힘',functions:[[E,'derivedInputTarget'],[E,'_alloyDeriv'],[E,'_t1333ExportCast'],[E,'_t1407FoodHand']],
  observed:'옛 구리와 선택 청동 구리/주석 발주·수출 제조가 있고, 선택 T1407은 식량 쪽 손 값을 수출 주조의 기회비용과 견준다. 공정별 발주/수출 문이며 모든 중간재의 같은 구리 식 일반화와 구분한다.',
  remaining:'새 카드의 다른 꼴로 한 부분과 전체 완료를 구분. 기본/선택/실측 판정·전이 호출 전수는 계속 미확정.'},
 {stage:'⑤',original:'레시피에서 기준값 유도',functions:[[E,'smeltTarget'],[E,'_oppPrice'],[V,'_targetV2'],[V,'_t1152Own'],[V,'_t1152CalParams']],
  observed:'기존 별도 비교에서 v1/v2 초기 기준값29/24, 공통21 중17같음/4다름을 확인했다. T1152 선택 칼로리 가격은 food/선택 식량 풀의 범위로, 모든 가공품의 연료/노동 비용에서 v1/v2 초기표를 유도하는 것과 다르다.',
  remaining:'조건부 후속 대입·모든 원물/부산물 배분·호스트까지의 최종 유도 상태는 미확정. 초기식/부분 가격 보정만으로 전품목 비용 유도나 6단계 완료 수를 쓰지 않음.'}
];
for(const r of rows){
 r.functions=r.functions.map(([f,n])=>functions[f+'#'+n]);
 r.reviewKind='partial-static-stage-crosswalk';r.fullStageVerdict=null;r.actualRuntimeObserved=false;r.experiment=null;
}
const result={base:BASE,reference:cross.reference,referenceSha256:cross.referenceSha256,sourceFiles,functions,declarations,rows,
 worldsLaunched:0,productFilesChanged:0,completedStageCount:null,
 scope:'T718 §8-3와 읽은 현행 본체/선언의 한정 대조. 전체 전이 경로·기본 채택·라이브 설정·실험 완료 판정 아님.'};
fs.writeFileSync(path.join(__dirname,'stage-paths.json'),JSON.stringify(result,null,1)+'\n');
console.log(JSON.stringify({stagesRead:rows.length,functionsRead:Object.keys(functions).length,declarationsRead:Object.keys(declarations).length,worldsLaunched:0,completedStageCount:null}));
