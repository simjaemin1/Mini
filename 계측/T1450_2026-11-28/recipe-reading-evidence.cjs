'use strict';
// Static, scoped reading notes. This file never loads or evaluates product code.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),acorn=require('acorn');
const root=path.resolve(__dirname,'../..'),file='sim/economy-sim.js';
const {BASE,assertFiles}=require('./fixed-base.cjs');
assertFiles([file,'sim/war-core.js','lab/전쟁실험실.html']);
const source=fs.readFileSync(path.join(root,file),'utf8'),lines=source.split('\n');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const ast=acorn.parse(source,{ecmaVersion:'latest',locations:true});
const wanted=new Set(['_typedSmeltCandidates','_tryTypedSmelt','_trySmelt','smeltFuelTake',
 '_preserveSurplus','kilnWant','kilnDay','furnaceCharcoalTarget','smeltTarget',
 'jobCapacity','weaponsmithTarget','opportunityCost','stoneRealOn','stoneRealPer','derivedInputTarget']);
const functions={};
function walk(n){
 if(!n||!n.type)return;
 if(n.type==='FunctionDeclaration'&&wanted.has(n.id?.name)){
  if(functions[n.id.name])throw Error('duplicate '+n.id.name);
  functions[n.id.name]={file,name:n.id.name,line:n.loc.start.line,endLine:n.loc.end.line,
   sourceSha256:sha(source.slice(n.start,n.end))};
 }
 for(const [k,v] of Object.entries(n))if(k!=='loc'){
  if(Array.isArray(v))v.forEach(walk);else if(v&&typeof v.type==='string')walk(v);
 }
}
walk(ast);for(const n of wanted)if(!functions[n])throw Error('missing '+n);
const rows=[];
function add(ids,names,range,observation,remaining){
 for(const id of ids)rows.push({id,reviewKind:'partial-static-path-reading',
  reviewedFunctions:names,sourceRange:range?{file,line:range[0],endLine:range[1],
   sourceSha256:sha(lines.slice(range[0]-1,range[1]).join('\n'))}:null,
  directGateObservation:observation,remaining,fullRecipeVerdict:null,experiment:null});
}
add(['E09'],['_typedSmeltCandidates','_tryTypedSmelt','_trySmelt','smeltFuelTake','smeltTarget'],[5538,5547],
 '제련 본체는 재료·시대·산출 비축 4배·최소 원석·노동·연료 문이다. 채용 smeltTarget에는 금속 수율 기준값−원석 기준값>0 문이 있다. 이 식은 연료·노동 비용이나 시장 쓰임을 빼지는 않는다. 채용 때의 기준가 차익과 매 배치 순이익 문을 구분한다.',
 '직업 선택·가격 감산·몸 작업표·호출자 전체를 포함한 레시피 최종 C/V 판정은 남았다. 원석 쪼개기 켬/끔을 별도 대조한다.');
add(['E15','E16','E17','E18'],['_preserveSurplus'],[5438,5438],
 '갈무리는 식량 환산 비축일 문 뒤 재료 하루분을 남기고 노동 예산만큼 정해진 수율로 바꾼다. 이 함수에는 가공 산출 가치와 원물·노동 비용을 견주는 문이 없다. 네 T718 정체성은 같은 함수라도 보존한다.',
 '어종별 _t1192Preserve 전이 호출·로트·T877 열량 변환과 직업 선택까지의 최종 판정은 남았다. T1419 식량 문은 기존 표를 인용한다.');
add(['E20','E22'],['kilnWant','kilnDay','furnaceCharcoalTarget'],[6275,6275],
 '숯가마 건설은 나무꾼·목재 비축 초과·물리 건설 재료를 본다. 굽기는 집·영토 몫 뒤 잉여 목재와 원석 기반 숯 목표·실제 조업 배치를 본다. 건설/굽기 함수 안에 순이익 문은 없다.',
 '공유 woodSpareAfterLand의 상류 목표·서버 물리 가마·전이 정본을 모두 판정한 것은 아니다. 건설(E22)과 굽기(E20)는 별개 행이다.');
add(['E21'],['smeltFuelTake'],null,
 '숯이 모자라면 실제 목재를 정본의 목재/숯 환산으로 대신 소비하며 가능한 원석량을 줄인다. 이 함수 안에는 두 연료의 시장 가격을 견주는 선택 문이 없다.',
 'T443 켬·정본 모듈 존재 때의 범위다. 호출 제련의 최종 C/V 판정을 대신하지 않는다.');
add(['E26'],['stoneRealOn','stoneRealPer','derivedInputTarget'],[5843,5867],
 '막석기 자급은 도구 쓰는 사람의 커버리지 SELF_TOOL_COV=0.5 미만과 실제 재료를 본다. T419 켬은 정본 조잡한 석기 투입으로 양을 자르고, 끔은 옛 돌 투입이다. 이 분기는 addProduce를 거치지 않고 tool 재고를 직접 늘리며 공정 손익이나 산출 쓰임 가격을 직접 견주지 않는다. 같은0.5는 derivedInputTarget에서 자급 재료 수요에도 쓰인다.',
 '상류 도구 의존자 산정·전체 도구 효용·몸의 작업표 전달을 포함한 최종 C/V 판정은 남았다.0.5의 제조 허용과 재료 수요를 부분표의 별도 사용처로 나눴고 일일 수율0.02·품질1.1·실제 재료는 유지한다. 해제 뜻을 기록한 것이며 아직 팔을 구현하거나 실험한 것은 아니다.');
add(['E28'],['jobCapacity','weaponsmithTarget','opportunityCost'],[5579,5583],
 '현행 weaponsmith는 의도적으로 빈 분기다. 폐지된 직업이 일반 output 갈래로 떨어져 무재료 무기를 내지 않게 남겼다. 옛 T718 생산 레시피가 현행에도 돈다고 세지 않는다.',
 '현행 신규 제작 분기의 판정이다. 옛 저장의 미결 작업표 재생·다른 직업으로 전환한 뒤의 생산까지0이라고 주장하지 않는다. 무기 해제 실험은 S3 범위다.');
const retired=rows.find(r=>r.id==='E28');
retired.reviewKind='retired-new-production-path-reviewed';
retired.fullRecipeVerdict='retired-not-producing-new-recipe';
const warFile='sim/war-core.js',warSource=fs.readFileSync(path.join(root,warFile),'utf8');
const scan=JSON.parse(require('zlib').gunzipSync(fs.readFileSync(path.join(__dirname,'decision-candidates.json.gz'))));
if(scan.files[warFile].sourceSha256!==sha(warSource))throw Error('war scan source mismatch');
const daily=scan.functions.filter(f=>f.file===warFile&&f.name==='daily');
if(daily.length!==1)throw Error('war daily function coverage');
functions['war.daily']=daily[0];
const labFile='lab/전쟁실험실.html',labSource=fs.readFileSync(path.join(root,labFile),'utf8');
const range=(f,s,a,b)=>({file:f,line:a,endLine:b,sourceSha256:sha(s.split('\n').slice(a-1,b).join('\n'))});
rows.push({id:'L01',reviewKind:'partial-static-path-reading',reviewedFunctions:['war.daily'],
 sourceRange:range(warFile,warSource,1284,1284),relatedSourceRanges:[range(labFile,labSource,28804,28804)],
 directGateObservation:'목책 투자는 현행 war-core.daily에도 있다. 위협/원한>0.35·목재>40·방어<0.35를 보고 목재40을 빼 방어를0.12 올려0.35에서 자른다. 읽은 투자 문에는 방어 편익과 목재 시장값·노동을 견주는 식이 없다. 랩은 vil._palisade, 서버 공용 코어는 econ._palisade를 쓴다.',
 remaining:'위협/상한의 정책·물리 해석, 랩의 이 분기 실제 사용 여부와 세 사본·목책 실체·연결된 방어 효과까지의 최종 C/V 판정은 남았다. L01을 랩에만 있던 옛 레시피로 지우지 않는다.',
 fullRecipeVerdict:null,experiment:null});
if(rows.length!==11||new Set(rows.map(r=>r.id)).size!==11)throw Error('recipe identity coverage');
fs.writeFileSync(path.join(__dirname,'recipe-reading-evidence.json'),JSON.stringify({
 base:BASE,worldsLaunched:0,
 scope:'부분 경로의 정적 읽기만. 원래 83줄의 최종 C/V 판정·구현·실험을 완료한 자료가 아니다.',
 sourceFiles:{[file]:sha(source),[warFile]:sha(warSource),[labFile]:sha(labSource)},functions,rows},null,1)+'\n');
console.log(JSON.stringify({scopedRecipeReadings:rows.length,
 partialRecipeReadings:rows.filter(r=>r.fullRecipeVerdict===null).length,
 retiredNewProductionPaths:rows.filter(r=>r.fullRecipeVerdict==='retired-not-producing-new-recipe').length,worldsLaunched:0}));
