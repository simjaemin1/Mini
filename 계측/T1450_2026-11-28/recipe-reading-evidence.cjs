'use strict';
// Static, scoped reading notes. This file never loads or evaluates product code.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),acorn=require('acorn');
const root=path.resolve(__dirname,'../..'),file='sim/economy-sim.js';
const {BASE,assertFiles}=require('./fixed-base.cjs');
const relatedFiles=['sim/economy-sim-v2.js','server/villages.js'];
assertFiles([file,'sim/war-core.js','lab/전쟁실험실.html','server/stone-uses.js',...relatedFiles]);
const relatedSources=Object.fromEntries(relatedFiles.map(f=>[f,fs.readFileSync(path.join(root,f),'utf8')]));
const source=fs.readFileSync(path.join(root,file),'utf8'),lines=source.split('\n');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const ast=acorn.parse(source,{ecmaVersion:'latest',locations:true});
const wanted=new Set(['_typedSmeltCandidates','_tryTypedSmelt','_trySmelt','smeltFuelTake',
 '_preserveSurplus','kilnWant','kilnDay','furnaceCharcoalTarget','smeltTarget',
 'jobCapacity','weaponsmithTarget','opportunityCost','stoneRealOn','stoneRealPer','derivedInputTarget',
 'toolDepCount','_econOnly','_t1196Begin','_t1196End','_t635ShellItem','_t635Init',
 '_t1192Preserve','_t860Begin','_t860Dry','cookTarget','pickDeficitJob_rational','_ratCandsOf','_t1260CookStaple',
 'masonTarget','tailorTarget','craftLaborTarget','_oppPrice','_masonWeaponCost','_smithWeaponCost','_smithBeatsMason','_bronzeCapable',
 'productionFormulaOff','mineActOn','foragerYieldsFor','forageActItemsOf',
 'farmLandBoost','t100EvenRelease','t368EvenRelease','huntActOn','woodActOn','woodFormulaOff','fishActOn',
 'houseDayBuild','houseCostPerCap','hutEconMaterials','hutEconStage','houseCrewDay','granaryEconMaterials',
 '_meltSearch','_alloyMelt','_ironWeaponCapable','_t1333ExportCast','armorsmithTarget']);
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
const serverFile='server/villages.js',serverSource=relatedSources[serverFile];
const serverWanted=new Set(['_t400BuildDay','_lifeGranAdd','_t435GranaryDay','_t527BridgeDay','_t1213BridgeNeed','_t1181Task','_t1181Step']);
function readServer(n){
 if(!n||!n.type)return;
 if(n.type==='FunctionDeclaration'&&serverWanted.has(n.id?.name)){
  const key='server.'+n.id.name;if(functions[key])throw Error('duplicate '+key);
  functions[key]={file:serverFile,name:n.id.name,line:n.loc.start.line,endLine:n.loc.end.line,
   sourceSha256:sha(serverSource.slice(n.start,n.end))};
 }
 for(const [k,v] of Object.entries(n))if(k!=='loc'){
  if(Array.isArray(v))v.forEach(readServer);else if(v&&typeof v.type==='string')readServer(v);
 }
}
readServer(acorn.parse(serverSource,{ecmaVersion:'latest',locations:true}));
for(const name of serverWanted)if(!functions['server.'+name])throw Error('missing server.'+name);
const rows=[];
function add(ids,names,range,observation,remaining){
 for(const id of ids)rows.push({id,reviewKind:'partial-static-path-reading',
  reviewedFunctions:names,sourceRange:range?{file,line:range[0],endLine:range[1],
   sourceSha256:sha(lines.slice(range[0]-1,range[1]).join('\n'))}:null,
  directGateObservation:observation,remaining,fullRecipeVerdict:null,experiment:null});
}
add(['E01','E02','E03','E04'],['productionFormulaOff','opportunityCost','_ratCandsOf'],[5658,5731],
 '일반 산출 분기는 실제 투입/보조 투입을 처리하고 직업 산출·부산물을 addProduce로 보낸다. 이 직접 분기는 직업 원재료·손의 값과 산출 쓰임을 비교하지 않으며, 산출 콜백의 가격 감산과 상류 일자리 값은 별도다.',
 '작물/어로/사냥/벌목의 실제 몸 호스트와 생산 대체·상류 일자리 선택 전체의 최종 C/V/실험은 미확정이다. T718 당시의 산출 비율을 지금 실물 수확량으로 쓰지 않음.');
for(const id of ['E01','E02','E03','E04']){
 const r=rows.find(r=>r.id===id);
 r.relatedSourceRanges=[[221,258],[5280,5289],[5306,5320],[5327,5347],[5752,5805]].map(([a,b])=>({file,line:a,endLine:b,
  sourceSha256:sha(lines.slice(a-1,b).join('\n'))}));
}
const farm=rows.find(r=>r.id==='E01');
farm.reviewedFunctions.push('farmLandBoost','t100EvenRelease','t368EvenRelease');
farm.directGateObservation+=' 농사 식량은 T100_FIELD_YIELD일 때 일반 지급에서 빠지지만 이 조건만으로 모든 부산물이 사라지는 것은 아니다. T368 품목/분할 지급과 T1374 곡물 부산물 제외는 다른 경로다.';
farm.relatedSourceRanges.push(...[[1476,1476],[2524,2524],[5831,5840]].map(([a,b])=>({file,line:a,endLine:b,sourceSha256:sha(lines.slice(a-1,b).join('\n'))})));
const fish=rows.find(r=>r.id==='E02');fish.reviewedFunctions.push('fishActOn');
fish.directGateObservation+=' 어부는 fishActOn의 현지 칸 조건과 productionFormulaOff의 호스트 조건이 다르며 어종/해안 소금 부산물 선택도 별도다.';
const hunter=rows.find(r=>r.id==='E03');hunter.reviewedFunctions.push('huntActOn');
hunter.directGateObservation+=' 사냥은 huntIncomeFn 반환값이 baseAmt를 바꿀 수 있고 T1195 몸 생산 호스트 연결은 수식 지급을 대체한다.';
const wood=rows.find(r=>r.id==='E04');wood.reviewedFunctions.push('woodActOn','woodFormulaOff');
wood.directGateObservation+=' 벌목은 woodIncomeFn이 baseAmt를 바꿀 수 있으며 woodFormulaOff의 현지 칸/연료 손잡이와 productionFormulaOff의 호스트 조건을 따로 읽는다. T1516 몸 먼저 손잡이의 서버 동작을 이 식만으로 검증하지 않음.';
add(['E05'],['productionFormulaOff','mineActOn','opportunityCost','_ratCandsOf'],[5605,5657],
 '광부 직접 분기는 산지·숙련·도구·품위/거리와 구리/흑요석/옥 글럿을 읽어 수식 산출을 정한다. 실제 채굴 연결이면 원석 수식 지급을 건너뛰며 원석 쪼개기 끔·조성 없음일 때만 옛 금속 부산물을 낸다. 이 분기 안에 광석값과 도구/손 비용의 직접 손익 비교는 없다.',
 '실제 광맥/몸 생산 호스트·광부 가치/파생수요의 상류 전체·시장 산출 감산의 최종 C/V와 실험은 미확정이다. 기본 켬 원석 쪼개기와 몸 호스트 연결을 별도로 봐야 한다.');
const miner=rows.find(r=>r.id==='E05');
miner.relatedSourceRanges=[[5172,5173],[5327,5347],[3458,3458],[1517,1520]].map(([a,b])=>({file,line:a,endLine:b,
 sourceSha256:sha(lines.slice(a-1,b).join('\n'))}));
miner.sourceCommentCaution='옛 금속 글럿 주석은 금속 부산물만이라고 쓰지만 현행5618의 원석 oAmt에도 (1-_metalGlut)가 곱해진다. 주석을 현재 지급 경계로 쓰지 않음.';
add(['E06'],['foragerYieldsFor','forageActItemsOf','productionFormulaOff','stoneRealOn'],[5350,5411],
 '채집 직접 분기는 토지 성분으로 만든 품목 가중치를 정규화하며 품목 가격으로 믹스를 고르지 않는다. 실제 채집 대체 목록과 몸 행위 목록을 각각 수식 지급에서 빼고, 채석량은 별도 산지/예산 함수로 만든다. 산출 콜백의 가격 감산과 이 품목 선택은 다른 범위다.',
 'forageTakeFn·stoneBudgetFn·몸 행위/시장·상류 직업 배치 전체의 최종 C/V와 실험은 미확정이다. 기본 손잡이/주입 목록을 실제 팔에서 확인해야 하며 목록만으로 세계 전체 지급0을 주장하지 않음.');
rows.find(r=>r.id==='E06').relatedSourceRanges=[[5327,5347],[3604,3611],[1517,1520]].map(([a,b])=>({file,line:a,endLine:b,
 sourceSha256:sha(lines.slice(a-1,b).join('\n'))}));
add(['E07'],['stoneRealOn','stoneRealPer','masonTarget','craftLaborTarget','opportunityCost','_t1196Begin','_t1196End'],[5474,5481],
 '전문 간석기는 도구 비축 감산·실제 돌·무기 긴급 몫과의 차례를 본다. 이 직접 도구 분기는 산출값과 돌/손 비용을 견주지 않으며 일반 addProduce와 표준 T1196 포착을 탄다.',
 '상류 장인 목표·무기 우선 차례·모든 몸/시장 사슬의 최종 C/V와 실험은 미확정. 무기 해제는 S3 소관이다.');
add(['E08'],['stoneRealOn','stoneRealPer','masonTarget','opportunityCost'],[5445,5508],
 '마제석검은 전사 긴급 수요·병기고 부족·청동 가용·돌 재료·도구 제작 뒤 여유로 갈라진다. 직접 제작 분기는 명목 재료값/노동값의 순이익을 견주지 않는다.',
 '상류 _smithBeatsMason 등 가격/품질 비교와 전체 무기 사슬은 최종 미확정. 걷기 실험은 S3 T1449 소관이다.');
rows.find(r=>r.id==='E08').liftOwner='S3 T1449';
for(const id of ['E07','E08']){
 const r=rows.find(r=>r.id===id);
 r.reviewedFunctions.push('_oppPrice','_masonWeaponCost','_smithWeaponCost','_smithBeatsMason','_bronzeCapable');
 r.actorAllocationReview={
  upstreamMaterialValue:'_smithBeatsMason은 대장장이/석공의 재료 기회비용÷품질을 견준다. _oppPrice는 연결된 순수출가와 현지가 중 큰 값을 읽을 수 있다.',
  scope:'직접 도구/석검 제작 분기와 이 상류 부분 비용 비교를 구분. 재료비/품질 비교가 전체 연료·손 비용을 뺀 제조 순이익이나 모든 레시피 V 완료는 아님.',
  experiment:'무기 해제는 S3 소관. 이 정적 읽기의 새 실험0.'};
}
add(['E13'],['tailorTarget','craftLaborTarget','opportunityCost','pickDeficitJob_rational','_ratCandsOf','_t1196Begin','_t1196End'],[5584,5604],
 '재봉은 보온 환산 재료를 재고 비례로 소비하며 가장 싼 옷감을 고르지 않는다. 채용 준비량1과 생산 최소 절반은 별도 문이다. 이 직접 제작 분기는 옷값과 옷감/손 비용을 견주지 않는다.',
 '일반 산출 콜백·몸 작업표·상류 배치와 전체 가치 사슬/실험의 최종 판정은 미확정. 실제 보온 재료량·품질·마모는 유지한다.');
const cloth=rows.find(r=>r.id==='E13');
cloth.materialGateRelation={jobBase:0.5,warmthPerCloth:3,exampleSkillMultiplier:1,
 exampleProductionThreshold:0.5*3*1*0.5,hiringThreshold:1,
 scope:'소스 수식에서 유도한 예시. 새 모델 상수·실제 판 측정값이 아님. 두 문턱을 같은 물리 최소 재료로 세지 않음.'};
cloth.relatedSourceRanges=[[303,307],[3944,3944],[3969,3969],[7072,7076]].map(([a,b])=>({file,line:a,endLine:b,
 sourceSha256:sha(lines.slice(a-1,b).join('\n'))}));
add(['E09'],['_typedSmeltCandidates','_tryTypedSmelt','_trySmelt','smeltFuelTake','smeltTarget'],[5538,5547],
 '제련 본체는 재료·시대·산출 비축 4배·최소 원석·노동·연료 문이다. 채용 smeltTarget에는 금속 수율 기준값−원석 기준값>0 문이 있다. 이 식은 연료·노동 비용이나 시장 쓰임을 빼지는 않는다. 채용 때의 기준가 차익과 매 배치 순이익 문을 구분한다.',
 '직업 선택·가격 감산·몸 작업표·호출자 전체를 포함한 레시피 최종 C/V 판정은 남았다. 원석 쪼개기 켬/끔을 별도 대조한다.');
add(['E10'],['_meltSearch','_alloyMelt','_oppPrice','_t1333ExportCast','_smithBeatsMason','_trySmelt'],[5512,5566],
 '주조는 제련에 쓴 노동을 뺀 뒤 배합을 고르고 병기고 또는 선택 수출 주조 문에서 생산한다. 배합 score는 품질/주조성을 반영한 무기값에서 금속 기회비용을 뺀 순위지만 음수 최고점도 반환한다. 기본 병기고 경로와 T1333/T1398 수출 경로의 양수/손 값 조건을 구분한다.',
 '현재 하루 실제 산출·제련 뒤 남은 노동·시장/몸 작업표 전체의 최종 C/V는 미확정이다. 읽기만 하며 걷기는 S3 T1449 소관이다.');
add(['E11'],['_ironWeaponCapable','_alloyMelt','_oppPrice','_t1196Begin','_t1196End'],[5567,5578],
 '철검은 앞선 합금 주조 if가 선택되지 않은 때 시대가 철을 알고 철0.4·선택 돌0.2가 있어야 만든다. 직접 철검 분기는 철/손 비용과 무기값을 견주지 않는다. IRON_WEAPON_MIN_PC/ABS의 옛 인당/절대 자격은 현행 함수가 읽지 않는다.',
 '상류 직업/무기 쓰임·합금과 철 선택의 전체 C/V/실제 몸 판은 미확정이다. 무기 해제 실험은 S3 소관이며 물리 재료를 걷지 않는다.');
add(['E12'],['armorsmithTarget','craftLaborTarget','opportunityCost','_t1196Begin','_t1196End'],[5658,5690],
 '갑옷은 일반 산출 분기 앞의 jdef.stockCap을 읽는 유일한 현재 직업 정의다. 상한은 max(2,전사×1.3)+인구×0.1이며 도달하면 투입/보조 투입과 산출을 모두 건너뛴다. 채용 craft 목표는 전사×1.0·60날 보충이라 이 생산 상한과 다른 자리다.',
 '보조재/갑옷 품질·마모·몸 작업표와 상류 직업 가치 전체의 최종 C/V는 미확정이다. 갑옷 재료/실제 수율은 유지하며 해제는 S3 소관이다.');
for(const id of ['E10','E11','E12'])rows.find(r=>r.id===id).liftOwner='S3 T1449';
rows.find(r=>r.id==='E10').relatedSourceRanges=[[4774,4858],[6841,6863]].map(([a,b])=>({file,line:a,endLine:b,sourceSha256:sha(lines.slice(a-1,b).join('\n'))}));
rows.find(r=>r.id==='E12').relatedSourceRanges=[[289,302],[7067,7069]].map(([a,b])=>({file,line:a,endLine:b,sourceSha256:sha(lines.slice(a-1,b).join('\n'))}));
add(['E14'],['_t1260CookStaple','cookTarget','opportunityCost','pickDeficitJob_rational','_ratCandsOf'],[5412,5426],
 '전문 조리는 본재료와 있는 곁재료를 정한 양으로 쓰며 직접 제조 순이익을 견주지 않는다. 대체 곡물은 값이 싼 순서가 아니라 보유 식량등가가 가장 큰 칸을 고른다. 일반 산출 콜백의 가격 반응과 제조 전 비용/쓰임 문은 다르다.',
 'T1279/T1286 대체 경로·몸 작업표·전체 직업/시장 사슬과 실제 실험의 최종 판정은 남았다.');
add(['E15','E16','E17','E18'],['_preserveSurplus'],[5438,5438],
 '갈무리는 식량 환산 비축일 문 뒤 재료 하루분을 남기고 노동 예산만큼 정해진 수율로 바꾼다. 이 함수에는 가공 산출 가치와 원물·노동 비용을 견주는 문이 없다. 네 T718 정체성은 같은 함수라도 보존한다.',
 '어종별 _t1192Preserve 전이 호출·로트·T877 열량 변환과 직업 선택까지의 최종 판정은 남았다. T1419 식량 문은 기존 표를 인용한다.');
for(const id of ['E15','E16','E17','E18']){
 const r=rows.find(r=>r.id===id);
 r.reviewedFunctions.push('_t860Begin','_t860Dry');
 r.directDecisionReview={costComparison:false,useValueComparison:false,
  scope:'직접 갈무리 재료/예산/변환 선택만. 전체 가치 사슬·실험 판정이 아님.',
  sharedGate:'식량 비축·오늘 먹을 원물·처리 예산을 보며 재료/연료/손 값과 산출값의 직접 비교는 없음.',
  catchDryVariant:'T860_CATCH_DRY는 문자열1만 켬인 별도 기본끔 경로. 요리사 갈무리 전체가 꺼졌다는 뜻이 아님.'};
 r.remaining='직접 분기의 C/V 부재는 확인했으나 로트·열량 정본 내부/전이 호출 전체와 직업 가치 사슬의 최종 판정·실제 실험은 남았다. T1419 식량 문은 기존 표를 인용한다.';
 r.relatedSourceRanges=[[553,554],[5327,5338],[5663,5663]].map(([a,b])=>({file,line:a,endLine:b,
  sourceSha256:sha(lines.slice(a-1,b).join('\n'))}));
 if(!['E15','E17'].includes(id))r.directDecisionReview.catchDryVariant='T860의 CATCH_FROM은 어부/사냥꾼만이며 이 과실/남새 행의 호출자로 세지 않음.';
 if(id==='E15'){
  r.reviewedFunctions.push('_t1192Preserve');
  r.directDecisionReview.fishVariant='T1192의 fish/인식 어종은 실제 소금 여유만으로 말림/절임을 고른다. 두 산출의 상대값·소금 기회비용은 직접 견주지 않음. exactPreserve=true는 일반 satMul·건강·세금 등의 경로 앞에서 정량 보존량을 더하고 돌아간다.';
 }else r.directDecisionReview.outputVariant='비생선 과실·고기·남새는 일반 addProduce 콜백을 탄다. 이 산출 콜백의 가격 감산을 제조 전 C/V 문과 같은 것으로 세지 않음.';
}
for(const id of ['E14','E15','E16','E17','E18']){
 const r=rows.find(r=>r.id===id);
 for(const name of ['cookTarget','opportunityCost','pickDeficitJob_rational','_ratCandsOf'])
  if(!r.reviewedFunctions.includes(name))r.reviewedFunctions.push(name);
 r.actorAllocationReview={
  forcedTarget:'7533의 cookTarget 우선 반환은7562의 일반 시장 후보 읽기 앞이다. 앞선 우선 분기들을 통과한 때만 여기 온다.',
  opportunityValue:'opportunityCost의 요리사는 목표 초과0.005, 아니면0.4×조리식 값×숙련이다. 보존식 순가치나 원료/연료/손 비용을 뺀 값은 아님.',
  baseCandidateSet:'기본 _ratCandsOf는 여덟 직업이며 cook/tailor가 없다. 후속 allocReal/allocFn 대체까지 없다고 단정하지 않음.',
  scope:'정적 직접/상위 배치 읽기만. 실제 배치 결과·전이 경로 전수·가치 사슬/실험 완료가 아님.'};
}
add(['E19'],['opportunityCost'],[5872,5907],
 '활 자급은 사냥꾼 수·활 커버리지1.2·목재0.6 준비 문 뒤 저율0.04로 직접 무기 재고를 늘린다. addProduce와 표준 T1196 포착 구간 밖이며 직접 제조 손익을 견주지 않는다. 뼈/흑요석/깃/수지/삼은 별도 선택 투입이다.',
 '상류 사냥/활 쓰임과 품질/마모 전체의 C/V는 미확정이다. 무기 행의 걷기 실험은 S3 T1449 소관이며 여기서 적용하지 않는다.');
const bow=rows.find(r=>r.id==='E19');bow.liftOwner='S3 T1449';
bow.relatedSourceRanges=[[1108,1110],[5732,5733],[6031,6039]].map(([a,b])=>({file,line:a,endLine:b,sourceSha256:sha(lines.slice(a-1,b).join('\n'))}));
bow.materialGateCaution='SELF_BOW_WOOD0.6은 실제 자루당 투입이면서 시작 때 한 자루분 준비 문에도 쓰인다. 사냥꾼1명의 일일0.04×0.6=0.024보다 준비량이 크다는 수식 예시이며 실제 판 측정/새 모델 수가 아니다. 전역0 치환은 물리와 나눗셈을 바꾸므로 금지.';
add(['E20','E22'],['kilnWant','kilnDay','furnaceCharcoalTarget'],[6275,6275],
 '숯가마 건설은 나무꾼·목재 비축 초과·물리 건설 재료를 본다. 굽기는 집·영토 몫 뒤 잉여 목재와 원석 기반 숯 목표·실제 조업 배치를 본다. 건설/굽기 함수 안에 순이익 문은 없다.',
 '공유 woodSpareAfterLand의 상류 목표·서버 물리 가마·전이 정본을 모두 판정한 것은 아니다. 건설(E22)과 굽기(E20)는 별개 행이다.');
add(['E21'],['smeltFuelTake'],null,
 '숯이 모자라면 실제 목재를 정본의 목재/숯 환산으로 대신 소비하며 가능한 원석량을 줄인다. 이 함수 안에는 두 연료의 시장 가격을 견주는 선택 문이 없다.',
 'T443 켬·정본 모듈 존재 때의 범위다. 호출 제련의 최종 C/V 판정을 대신하지 않는다.');
add(['E23','S50'],['houseDayBuild','houseCostPerCap','hutEconMaterials','hutEconStage','houseCrewDay','server._t400BuildDay'],[6221,6274],
 'NPC 주거 수식은 주거 결손·식량 여유·일일 상한·재료/침상 한도를 읽으며 직접 주거 편익과 재료/손 가격의 순이익을 견주지 않는다. T400 크루는 정본 단계 재료와 운반/노동 예산을 읽는다. S50의 NPC 혼합 경로만 같이 읽었으며 플레이어 선택 전체를 완료한 판정은 아니다.',
 '집터 선택·현재 실물/생활층 연결·정본 건축 단계의 모든 입력·플레이어 경로 전체 C/V/실험은 미확정이다. 옛 인당 수식과 실제 집 한 채의 정본 단가를 같은 지급 경로로 세지 않음.');
add(['E24','S51'],['granaryEconMaterials','server._lifeGranAdd','server._t435GranaryDay','server._t1181Task','server._t1181Step'],null,
 'NPC 곳간 증설은 식량/G_CAP을 올림하고 최소1·최대G_MAX로 동수를 정한 뒤 자리/대기/완공 재료를 확인한다. productionActsBound면 옛 하루 가상 운반은 빠지고 T1181 몸 작업이 재료를 놓는다. 읽은 직접 건설/운반 결정은 곳간 편익과 재료/손 가격을 견주지 않는다.',
 'PM 11-30 답에 따라 한 채 수용2500은 물리로 유지하고 건설 동수 환산은 별도 목표 문으로 분리했다. 플레이어 S51 혼합 경로·정본 단계/몸 운반 모듈 전체의 C/V와 실제 판은 미확정이다.');
add(['E25','S54'],['server._t527BridgeDay','server._t1213BridgeNeed','server._t1181Task','server._t1181Step'],null,
 '다리는 미완성 연결 공사에서 정본 단계 재료·여유 크루·운반/노동과 집/영토 뒤 목재 여유를 본다. productionActsBound면 옛 하루 진척을 건너뛰고 몸 도착과 현장 작업 시간이 단계를 올린다. 이 직접 진행 분기의 재료 여유는 공사 순이익 비교와 다르다.',
 '공사를 처음 선택하는 지름길/관문/다리 유지 편익·플레이어/정본 단계·운반 모듈 전체의 C/V와 실제 실험은 미확정이다. 진행 문만 읽고 다리 선택 전체에 값 문이 없다고 판정하지 않음.');
for(const [ids,ranges] of [
 [['E23','S50'],[[18617,18649],[21809,21809]]],
 [['E24','S51'],[[19294,19338],[20075,20139],[20141,20171]]],
 [['E25','S54'],[[19370,19379],[19595,19656],[20075,20139],[21811,21811]]]]){
 for(const id of ids)rows.find(r=>r.id===id).relatedSourceRanges=ranges.map(([a,b])=>({file:serverFile,line:a,endLine:b,
  sourceSha256:sha(serverSource.split('\n').slice(a-1,b).join('\n'))}));
}
add(['E26'],['stoneRealOn','stoneRealPer','derivedInputTarget','toolDepCount','_econOnly','_t1196Begin','_t1196End'],[5843,5867],
 '막석기 자급은 도구 쓰는 사람의 커버리지 SELF_TOOL_COV=0.5 미만과 실제 재료를 본다. T419 켬은 정본 조잡한 석기 투입으로 양을 자르고, 끔은 옛 돌 투입이다. 이 분기는 addProduce를 거치지 않고 tool 재고를 직접 늘리며 공정 손익이나 산출 쓰임 가격을 직접 견주지 않는다. 같은0.5는 derivedInputTarget에서 자급 재료 수요에도 쓰인다.',
 '직접 분기의 C/V 부재와 표준 T1196 작업표 밖임은 아래 범위로 확인했다. 상류 직업·도구 효용·시장 전체 사슬의 최종 판정과 실제 해제 실험은 남았다.0.5의 제조 허용과 재료 수요를 별도 사용처로 나눴고 일일 수율0.02·품질1.1·실제 재료는 유지한다.');
const crude=rows.find(r=>r.id==='E26');
crude.directDecisionReview={costComparison:false,useValueComparison:false,
 scope:'현재 직접 자급 분기만. 전체 레시피 가치 사슬·실험 완료 수가 아님.',
 actorCounting:'직접 자급의 toolDeps는 NPC 실제 직업을 센다. 재료 파생수요의 toolDepCount는 v.counts를 읽어 서로 같은 저장값이라고 전제하지 않음.',
 bodyPath:'NPC별 T1196 포착은5348에서 시작해5732에서 끝난다. 자급은5844 이후라 이 작업표 포착 구간 밖이며 addProduce도 거치지 않음.',
 materialPath:'T419는 고정 stone-uses의 세 조잡한 석기 평균 재료를 RESOURCES로 투영한다. 이 재료 선택은 가격 비교가 아님.'};
crude.relatedSourceRanges=[[5131,5133],[5348,5348],[5732,5733]].map(([a,b])=>({file,line:a,endLine:b,sourceSha256:sha(lines.slice(a-1,b).join('\n'))}));
const stoneFile='server/stone-uses.js',stoneSource=fs.readFileSync(path.join(root,stoneFile),'utf8');
crude.canonicalRecipeRange={file:stoneFile,line:25,endLine:41,sourceSha256:sha(stoneSource.split('\n').slice(24,41).join('\n'))};
add(['E27'],['_t635ShellItem','_t635Init'],[5726,5726],
 'T635_SHELL_ORNAMENT는 엄격히 문자열1을 선택할 때만 켜지므로 빈env기본끔이다. 선택했을 때도 실제 품목 존재·어부·산지 단계가 있어야 부산물로 낸다. 초기화는 v1 비축/위신/봉헌/기준값과 v2 탄력/효용/위신/부패 사본에 옥의 칸을 복사한다. 이미 기본끔인 레시피를 활성 C/V 누락이나 폐지 제조로 세지 않는다.',
 '옵션을 켠 몸 어로 경로·가격/쓰임 전체 사슬과 실제 실험 판정은 남았다. sourceDefaultLiftEligibility는 기본 조건에서의 추가 해제 제외만 뜻하며 실제 라이브 설정이나 구조적 사망 판정이 아니다.');
const shell=rows.find(r=>r.id==='E27');
shell.sourceDefaultLiftEligibility={excludeAlreadyInactive:true,
 appliesIf:"T635_SHELL_ORNAMENT is absent or not the string '1'",actualRuntimeObserved:false};
shell.relatedSourceRanges=[[file,712,712],[file,1332,1343],[file,4860,4860],[file,4908,4910],
 ['sim/economy-sim-v2.js',255,260],['server/villages.js',1244,1261]].map(([f,a,b])=>({file:f,line:a,endLine:b,
 sourceSha256:sha((f===file?source:relatedSources[f]).split('\n').slice(a-1,b).join('\n'))}));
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
if(rows.length!==32||new Set(rows.map(r=>r.id)).size!==32)throw Error('recipe identity coverage');
fs.writeFileSync(path.join(__dirname,'recipe-reading-evidence.json'),JSON.stringify({
 base:BASE,worldsLaunched:0,
 scope:'부분 경로의 정적 읽기만. 원래 83줄의 최종 C/V 판정·구현·실험을 완료한 자료가 아니다.',
 sourceFiles:{[file]:sha(source),[warFile]:sha(warSource),[labFile]:sha(labSource),[stoneFile]:sha(stoneSource),
 ...Object.fromEntries(Object.entries(relatedSources).map(([f,s])=>[f,sha(s)]))},functions,rows},null,1)+'\n');
console.log(JSON.stringify({scopedRecipeReadings:rows.length,
 partialRecipeReadings:rows.filter(r=>r.fullRecipeVerdict===null).length,
 retiredNewProductionPaths:rows.filter(r=>r.fullRecipeVerdict==='retired-not-producing-new-recipe').length,worldsLaunched:0}));
