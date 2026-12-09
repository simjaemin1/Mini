#!/usr/bin/env node
'use strict';
// T1605 진단표: 제품 t1295S 그대로 호출. 세계 초기화/판/제품 수정 없음.
const { execFileSync } = require('child_process');
const path = require('path');
const root = path.resolve(__dirname, '..');
const code = `const V=require('./server/villages'); const s=V.__t740();
s.deps=Object.assign({},s.deps,{zoneAwake:()=>true});
const rows=[];for(const dayMs of [250,1440000]){s.dayMs=dayMs;
rows.push({dayMs,hunter:V.t1295S({simVillageId:1,simJob:'hunter'}),player:V.t1295S({})});}
console.log(JSON.stringify(rows));`;
const rows = [];
for (const farm of [0,1]) for (const clock of [0,1]) {
  const env = { ...process.env, T1243_FARM_ON:String(farm), T1499_VCLOCK_WALK:String(clock), T1316_BODY_CLOCK:'1', T1326_HUNT_CLOCK:'1' };
  delete env.NODE_OPTIONS;
  rows.push({farm,clock,rows:JSON.parse(execFileSync(process.execPath,['-e',code],{cwd:root,env,encoding:'utf8'}))});
}
console.log(JSON.stringify(rows,null,2));
