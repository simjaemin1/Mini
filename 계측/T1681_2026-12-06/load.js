// T1681 공통 읽기 — T1679 원자료(읽기만)
const fs=require('fs'),zlib=require('zlib'),path=require('path');
const D=path.join(__dirname,'..','T1679_2026-12-06','run','full');
const gz=f=>zlib.gunzipSync(fs.readFileSync(path.join(D,f))).toString();
const R=JSON.parse(gz('t1655-inf400-1020.json.gz'));
const DAYS=gz('t1655-inf400-1020.days79.jsonl.gz').trim().split('\n').map(JSON.parse);
const byDay={};for(const o of DAYS){byDay[o.day]={};for(const r of o.v)byDay[o.day][r[0]]=r;}
const ser={};for(const v in R.ser){ser[v]={};for(const r of R.ser[v])ser[v][r[0]]=r;}
// 칸 → 마을, 심은 날(씨 s) 목록
const sows=[];for(const k in R.cells){const vid=+k.split(':')[0];for(const s of R.cells[k].seq)if(s[3]==='s')sows.push({vid,day:s[0],crop:s[1],k});}
module.exports={R,DAYS,byDay,ser,sows,D,gz};
