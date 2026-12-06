// 단계 A: T1667 400날 원자료(칸마다 줄 없음)로 대는 표 1 — node stepA.js <t1655.json.gz>
const fs=require('fs'),zlib=require('zlib'),path=require('path');
const Crops=require('/home/user/Mini/server/crops');
const R=JSON.parse(zlib.gunzipSync(fs.readFileSync(process.argv[2])));
const vids=Object.keys(R.ser), last=R.lastDay;
const endEmpty=new Set(vids.filter(v=>{const a=R.ser[v],l=a[a.length-1];return !(l[0]>=last&&l[1]>0);}));
const st={all:{}, E:{}, S:{}};
const mk=()=>({plant:0,harvB:0,ripeNever:0,ripeNeverKg:0,notRipe:0,notRipeKg:0,harvKg:0,waitSum:0,waitN:0,waits:[]});
for(const g of ['all','E','S']) st[g]=mk();
// kg per crop 평균(몸 수확 기록에서)
const ck={}; for(const e of R.ev){const c=e[3]; (ck[c]||(ck[c]=[0,0])); ck[c][0]+=e[8]==null?e[7]:e[8]; ck[c][1]++;}
const ckm=c=>ck[c]?ck[c][0]/ck[c][1]:15;
for(const id in R.cells){const c=R.cells[id], vid=id.split(':')[0], grp=endEmpty.has(vid)?'E':'S';
  // 사이클: s 뒤 첫 h 를 짝으로
  const seq=c.seq; let open=null;
  const close=(rec)=>{};
  const add=(g,f)=>{f(st.all);f(st[g]);};
  for(const s of seq){ if(s[3]==='s'){ if(open){ // 앞 심음이 안 거둬진 채 새로 심음 → 앞 것 안 거둠(잃음)
        const rd=Crops.readyDay(open[1],open[0]); add(grp,(S)=>{S.plant++; if(rd!=null&&rd<=last){S.ripeNever++;S.ripeNeverKg+=ckm(open[1]);} else {S.notRipe++;S.notRipeKg+=ckm(open[1]);}}); }
      open=[s[0],s[1]]; }
    else if(s[3]==='h'){ const rd=open?Crops.readyDay(open[1],open[0]):null; add(grp,(S)=>{S.plant++;S.harvB++; if(rd!=null){S.waitSum+=s[0]-rd;S.waitN++;S.waits.push(s[0]-rd);}}); open=null; } }
  if(open){ const rd=Crops.readyDay(open[1],open[0]); add(grp,(S)=>{S.plant++; if(rd!=null&&rd<=last){S.ripeNever++;S.ripeNeverKg+=ckm(open[1]);} else {S.notRipe++;S.notRipeKg+=ckm(open[1]);}}); }
}
let kgB=0; for(const e of R.ev) kgB+=e[7];
const f=(x,d=0)=>(+x).toFixed(d);
const med=a=>{if(!a.length)return NaN;a=a.slice().sort((x,y)=>x-y);return a[a.length>>1];};
console.log('lastDay',last,'villages',vids.length,'end empty',endEmpty.size,'seq 상한 60 · 헤드리스 수확',R.tot.harvH,'몸 수확',R.tot.harvB,'몸 kg',f(kgB));
for(const g of ['all','E','S']){const S=st[g];console.log(g,JSON.stringify({plant:S.plant,harvB:S.harvB,ripeNever:S.ripeNever,ripeNeverKg:f(S.ripeNeverKg),notRipe:S.notRipe,wait평균:f(S.waitSum/S.waitN,1),wait가운데:f(med(S.waits),0)}));}
