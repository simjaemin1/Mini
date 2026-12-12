// 작물별 낱개 kg · kcal/kg · 낱개당 식량등가(손) · 곳간(_t368FoodPer)
const path=require('path');const R=path.resolve(__dirname,'../../..');
const C=require(R+'/server/crops'),K=require(R+'/server/kcal'),E=require(R+'/sim/economy-sim');
const out=[];
for(const id of ['foxtail_millet','millet','barnyard_millet','sorghum','adlay','rice','soybean','azuki','gourd','perilla']){
  const kg=C.kgOf(id),kpk=K.kcalPerKg?K.kcalPerKg(id):null,fe=K.econUnitsOf(id,1);
  const gr=E._t368FoodPer?E._t368FoodPer({_world:{cropFoodEq:{[id]:fe}}},id):'n/a';
  out.push([id,kg,kpk,fe.toFixed(4),gr,(fe/kg).toFixed(3)]);
}
console.log('id kgOf kcal/kg FE/unit(hand) _t368FoodPer FE/kg');
out.forEach(r=>console.log(r.join('  ')));
console.log('DAY_KCAL',K.DAY_KCAL);
