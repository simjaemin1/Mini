// 손 FE/낱개(cropFoodEq = econUnitsOf) vs 곳간 FE/낱개(storageFoodEquivalent 가 쓰는 storageFoodPer) · 곳간 입구(harvestToGranary) 낱개 배율
const path=require('path');const R=path.resolve(__dirname,'../../..');
const C=require(R+'/server/crops'),K=require(R+'/server/kcal'),E=require(R+'/sim/economy-sim');
console.log('flags T368_FARM_ACT',E.T368_FARM_ACT,'T1243_FARM_ON',E.T1243_FARM_ON,'T100',E.T100_FIELD_YIELD);
const ids=['foxtail_millet','millet','barnyard_millet','sorghum','adlay','rice','soybean','azuki','gourd','perilla'];
const cfe={};for(const id of ids)cfe[id]=+K.econUnitsOf(id,1);
console.log('crop  hand_FE/item  granary_FE/item  ratio');
for(const id of ids){
  const v={storage:{[id]:1},_world:{cropFoodEq:cfe}};
  const g=E.storageFoodEquivalent?E.storageFoodEquivalent(v):NaN;
  console.log(id,cfe[id].toFixed(4),(+g).toFixed(4),(g/cfe[id]).toFixed(4));
}
// 곳간 입구
if(E.harvestToGranary){
  for(const id of ['foxtail_millet','rice']){
    const v={storage:{},treasury:{},_world:{cropFoodEq:cfe}};
    const got=E.harvestToGranary(v,10,1,id,1);
    console.log('harvestToGranary 10 items mul1',id,'ret',got,'storage',JSON.stringify(v.storage),'treasury',JSON.stringify(v.treasury));
  }
}
