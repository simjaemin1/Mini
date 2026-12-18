// ═══════════════════════════════════════════════════════════════════════════
// battle-core.js — 전투실험실.html 전투 시뮬 코어를 복사 추출(0리스크: 전투실험실은 무수정).
//   DOM·렌더·컨트롤 제외한 순수 계산만. window.BattleCore(브라우저) / module.exports(Node) 겸용 노출.
//   전쟁실험실이 이 파일을 <!-- BATTLE-CORE --> 마커 사이에 인라인해서 씀(sim/inline-battle.js).
//   ★ 로직·상수·이름은 전투실험실과 동일. deploy()→buildArmies(spec)만 DOM 읽기를 데이터 주입으로 치환.
//     spawn()에 선택적 quality 인자 추가(미지정=배수 1.0 → 전투실험실과 완전 동일 동작).
// ═══════════════════════════════════════════════════════════════════════════
;(function(root){
'use strict';

// ★[T284 2026-09-14 · 좌표계 하나] 이 파일엔 **전장 상자가 없다.** 아래 DEPLOY_W/H 는 독립 실행(전투실험실·
//   war-core runBattleHeadless·랩) 이 buildArmies 표준 배치를 펼 때 쓰는 **배치 폭**일 뿐 좌표계가 아니다.
//   존(server/villages.js)은 buildArmies 를 부르지 않는다 — 병사 위치는 존 좌표(셀 = m) 그대로이고,
//   장애물·시야·궤주 방향은 ctx.world 어댑터(존의 술어)가 답한다. 어댑터 없음 = 빈 들판(독립 실행 종전 동작).
const DEPLOY_W=130, DEPLOY_H=130;        // 표준 배치 폭(전투실험실과 동일 — 독립 실행 전용)
// ★[T995 2026-10-29 · T956 회부 3 ㉠ · 시험 손잡이로 끔 발급 → ★T1008 2026-10-30 재민 ㉠ **켬 기본** · 되돌림 `T995_BACK_AMMO=0` = 종전 글자] 사수의 3.5m 물러섬은 **탄이 있을 때만**.
//   종전: 사수는 적이 3.5m 안이면 탄이 있든 없든 반걸음 물러선다(아래 원거리 절 첫 줄) — 탄 없는 사수는 그 밖(15m 안)에선 다가서므로
//   탄 없는 사수 둘이 3.5m 에서 물러섬 ↔ 다가섬을 되풀이해 손(1.2m)이 한 번도 안 닿는다(보고 T956 §2-3 ⓑ · 존은 시간 상한이 없다).
//   켬: 탄이 없으면 그 물러섬 줄을 건너뛰고 탄 없는 절(15m 안 다가섬 · 손 닿으면 친다)로 간다. 새 수 0(3.5 · 15 · reach 그대로).
//   ★[T1008] 켬 기본 — 노드(서버 · 하네스)는 env 가 `'0'` 일 때만 끔 · 브라우저(전쟁실험실 인라인 — env 없음) = 켬.
const T995_BACK_AMMO=!(typeof process!=='undefined'&&process.env&&process.env.T995_BACK_AMMO==='0');   // ★[T1008 10-30] 켬 기본 · 되돌림 `=0`
// ★★[T1019 2026-10-31 · T1008 회부 1 ⓒ] **막힌 칸 안에 선 몸은 걸어 나온다** — 손잡이 `T1019_UNTRAP`(켬 기본 후보 · 되돌림 `=0` = 종전 글자 · 서버 war-live · villages 와 같은 손잡이 하나).
//   종전: 아래 몸 클램프(sep 끝)는 새 자리가 막혔으면 축별로 미끄러지고 둘 다 막히면 **이전 자리**로 되돌린다 — 이전 자리도 막힌 칸이면(대형 원점이 건물 발자국에 섰다 ·
//     집 안에 있던 몸이 징발됐다 · 그 뒤 지은 집) 한 걸음이 칸보다 작아 칸 안 다음 점은 늘 막힘이라 **영원히 못 나온다**(T295 후속 · T541 ⓑ · T790 주석의 그 덫 · 보고 T1008 ⓒ 401날 전쟁).
//   켬: 이전 자리가 막힌 칸이면 클램프를 건너뛴다(걸음은 그대로 — 밖으로 나오면 그다음 걸음부터 종전 클램프). war-live T790 `inBlk`(걷는 대형 몸)와 같은 규칙 · 새 수 0.
//   노드(서버 · 하네스)는 env 가 `'0'` 일 때만 끔 · 브라우저(전쟁실험실 인라인 — env 없음) = 켬(랩은 ctx.world 가 없어 클램프 줄 자체가 안 돈다 — 무변).
const T1019_UNTRAP=!(typeof process!=='undefined'&&process.env&&process.env.T1019_UNTRAP==='0');   // ★[T1019 10-31] 켬 기본 후보 · 되돌림 `=0`

// ═══════════ 병종 정의 (전투실험실 UNITS 복사) ═══════════
const UNITS={
  spear   : {name:'창방패', hp:120, atk:24, reach:1.8,  spd:1.5, chg:2.2, cd:1.0, shield:0.55, shHP:60, shBrk:8,  ranged:0,  mAtk:24, col:'#5a8ad0', r:0.42, role:'front'},
  pike    : {name:'장창',   hp:110, atk:30, reach:2.5,  spd:1.4, chg:2.0, cd:1.1, shield:0,    shHP:0,  shBrk:16, ranged:0,  mAtk:30, col:'#57a8a8', r:0.42, role:'front', standoff:1},
  greataxe: {name:'양손도끼',hp:115, atk:40, reach:1.6, spd:1.5, chg:2.1, cd:1.0, shield:0,    shHP:0,  shBrk:58, ranged:0,  mAtk:40, col:'#b5563a', r:0.44, role:'front'},
  dagger  : {name:'석검',   hp:84,  atk:40, reach:1.35, spd:1.9, chg:3.9, cd:0.7, shield:0,    shHP:0,  shBrk:6,  ranged:0,  mAtk:40, col:'#9a9488', r:0.36, role:'front'},
  archer  : {name:'궁수',   hp:58,  atk:44, reach:1.2,  spd:1.9, chg:1.9, cd:8.0, shield:0,    shHP:0,  shBrk:4,  ranged:40, arrowV:52, mAtk:10, col:'#5fbf6a', r:0.36, role:'back'},
  slinger : {name:'투석병', hp:46,  atk:22, reach:1.2,  spd:2.0, chg:1.9, cd:4.2, shield:0,    shHP:0,  shBrk:3,  ranged:52, arrowV:42, spread:1.9, ammo:'stones', mAtk:8, col:'#c9a24b', r:0.34, role:'back'},   // ★[밸런스] 돌 직사(곡사X)·활보다 사거리↑(40→52 명확한 standoff)·재장전 5.0→4.2·명중 2.2→1.9(궁수 하위호환 탈피, 견제역). 여전히 근접 약·방패 못 부숨
  champion: {name:'청동전사',hp:175, atk:46, reach:1.5, spd:1.8, chg:3.0, cd:0.65,shield:0.35, shHP:80, shBrk:20, ranged:0,  mAtk:46, col:'#c8862e', r:0.5, role:'front', champ:1},
  militia : {name:'농기구민병',hp:68, atk:22, reach:1.4, spd:1.6, chg:2.0, cd:1.0, shield:0,    shHP:0,  shBrk:5,  ranged:0,  mAtk:22, col:'#8a7a5a', r:0.38, role:'front'},   // ★[밸런스] 조악한 징집병(농기구): hp60→68·공격18→22(머릿수로 의미 — 무의미 전멸 회피). 방패X·사기 낮아 쉽게 궤주·파손 잦음
};
const SIDE_COL={A:'#7ab0ff', B:'#ff8a7a'};
const ARROWS_PER=20;   // 궁수당 화살(부대 원정 보급)
const STONES_PER=15;   // 투석병당 돌(부대 원정 보급) — 소진 시 백병/후퇴
const BREAK_P={dagger:0.05, spear:0.018, pike:0.025, greataxe:0.012, champion:0.004, archer:0, slinger:0, militia:0.06};   // 무기 파손 확률(타격당). 민병=농기구라 높음, 투석병=투사만
// ═══════════ 사기(개별) 상수 ═══════════
const MRL0={champion:1.0, spear:0.85, pike:0.80, greataxe:0.80, dagger:0.72, archer:0.70, slinger:0.68, militia:0.62};   // ★[밸런스] 민병=징집병이라 낮음(쉽게 궤주). 0.55→0.62: 즉시 사기붕괴로 머릿수 못살린 채 전멸하던 것 완화(여전히 최저·궤주 잦음)
const M_BREAK=0.45, M_RALLY=0.62;
const M_RATE=1.4;
const M_KODDS=0.45, M_KCONTAG=0.22, M_KCHAMP=0.20, M_KRELCAS=1.0, M_KABS=0.5;
const M_KCOMMIT=0.38, M_KWOUND=0.30, M_KDESP=0.55, COMMIT_D=6;
const M_BREAKRATE=2.5;
const SUP_ARROW=0.05, SUP_DEATH=0.05, SUP_R=3.0;
const FORM_SPD={line:1, wall:0.85, open:1.15, column:1.25, circle:0};   // 대형별 이동속도
const FORM_KO={line:'선형', wall:'방패벽', open:'산개', circle:'원형', column:'종대'};

// ═══════════ 상태 → 컨텍스트 객체(ctx) ═══════════
// ★ 다중 인스턴스화: 전역 싱글톤이던 상태를 ctx 객체로 묶음. 각 함수가 ctx를 첫 인자로 받아 ctx.* 참조.
//   전역 API는 단일 _defaultCtx에 위임(전투실험실·기존 전쟁실험실 경로 100% 보존).
//   _grid·_cen 도 반드시 ctx 소속 — 두 전투가 동시 구동 시 서로 밟으면 안 됨.
//   rng: 인스턴스 RNG 훅(기본 Math.random). 본체 코드는 Math.random()→ctx.rng() 관례.
//   origin/heading: 맵 배치용(기본 0 — 이번 단계 배치 로직 불변, 훅만 마련).
function createContext(){
  return {
    units:[], arrows:[], corpses:[],
    sides:{A:{start:0,dead:0,rout:false}, B:{start:0,dead:0,rout:false}},
    tick:0, result:null,
    world:null, terrain:'plain',   // ★[T284] 장애물은 ctx 가 갖지 않는다 — world 어댑터(존)가 답한다(null=빈 들판)
    playerMode:false, keys:{}, commander:null, cmdHeading:0,
    _grid:new Map(),
    _cen:{A:{x:0,y:0,n:0,march:2.2},B:{x:0,y:0,n:0,march:2.2}},
    rng:Math.random,          // 인스턴스 RNG 훅(하네스가 시드 주입 시 교체)
    origin:{cx:0,cy:0}, heading:0,   // 맵 배치용(기본 0)
  };
}

// ═══════════ 지형 — concealed / treeBlocks (★[T284] 존 어댑터 위임) ═══════════
// ★[T284] 전투실험실의 genForest(무작위 나무·가짜 건물 22채)는 **제거**했다 — 장애물은 존의 것이다.
//   ctx.world = { blocked(x,y), losBlocked(x1,y1,x2,y2), coverAt(x,y,pad), advance(ctx,u), flee(ctx,u) } (좌표 = 존 셀 = m).
//   ★[T1090] advance · flee · hold 는 골라 줄 수 있다 — 없으면 독립 실행 식(빈 들판의 행군 · 궤주 방향 · 지키지 않음).
//     push(ctx,u,dt) 도 골라 준다 — 주면 sep 끝의 몸 클램프 대신 어댑터가 몸을 장애물 밖으로 민다.
//     존(server)은 advance · flee · hold 를 주고 push 는 안 준다(무변). 전투실험실(lab)은 장애물 · 사선 · 은폐 · push 를 준다 —
//     길찾기 없이 곧게 걷는 독립 실행 판에서 클램프는 나무 앞에서 몸을 세운다(보고 T1090 §3 · 숲 판 47.8 → 97.9초) — 07-10 밀어내기(둘레로 미끄러짐)가 그 판의 지형 규칙이다.
//   아래 여유(1.4·1.8)는 전투실험실 concealed 의 수 그대로다(나무 1.4 · 건물 1.8 → 어댑터가 둘 중 가까운 쪽 규칙으로 쓴다).
function concealed(ctx,u){ return !!(ctx.world&&ctx.world.coverAt(u.x,u.y,1.8)); }
function treeBlocks(ctx,x1,y1,x2,y2){ return !!(ctx.world&&ctx.world.losBlocked(x1,y1,x2,y2)); }

// ═══════════ spawn (전투실험실 복사 + 선택적 quality 인자) ═══════════
// ★ quality 미지정 → 배수 1.0 = 전투실험실과 완전 동일(atk 손 안 댐, RNG 소비 순서 동일).
//   quality 지정 → u.atk *= (0.85 + 0.3×(weapQ−0.5)) 최소침습(전쟁실험실 마을 무기품질 반영용).
//   weapQ 기본 0.5(=배수 1.0). spawn 시그니처 끝에 추가라 기존 호출(4~5인자)은 그대로.
function spawn(ctx,side,type,x,y,form,quality){const D=UNITS[type];
  const u={id:ctx.units.length,side,type,x,y,hp:D.hp,maxHp:D.hp, shp:D.shHP||0, shMax:D.shHP||0, tgt:null, st:'adv', cd:ctx.rng()*D.cd, face:side==='A'?0:Math.PI, _rt:0, mrl:MRL0[type]||0.8, routing:false, form:form||'line'};
  if(quality){ const weapQ=(quality.weapQ!=null?quality.weapQ:0.5); u.atk=D.atk*(0.85+0.3*(weapQ-0.5)); }   // 미지정이면 u.atk 미설정 → hurt/stepBattle이 D.atk 사용(동일). 지정 시만 개체 atk 배수
  ctx.units.push(u);}

// ═══════════ buildArmies(spec) — 전투실험실 deploy()의 배치 로직 복사, DOM 읽기만 spec 주입 ═══════════
// spec = { A:{champion,greataxe,spear,pike,dagger,archer, form}, B:{...}, terrain:'plain', playerCmd:false,
//          quality:{ A:{weapQ}, B:{weapQ} } }   // quality 생략 시 전투실험실과 완전 동일
// ★ 초기 위치 주입(선택): spec.A.units / spec.B.units = [{type, x, y, face?, cmd?}] (로컬좌표 0~130)이 있으면
//   그 진영은 표준 라인 배치 대신 각 유닛을 그 위치로 spawn(행군/포진 대형 위치 승계 → 스냅 0). count(champion 등)는 무시.
//   위치 미주입(units 없음) 진영은 기존 표준 배치 100% 동일 → 전투실험실·골든마스터 비트동일. 화살/돌/지휘관/슬롯/품질은 표준과 동일하게 세팅.
function buildArmies(ctx,spec){
  spec=spec||{};
  ctx.units=[]; ctx.arrows=[]; ctx.corpses=[]; ctx.tick=0; ctx.result=null; ctx._t1462=null; ctx._t1549=null;   // ★[T1462 · T1549] 팔은 판마다 새로 읽는다(랩 전역 판이 같은 ctx 를 다시 쓴다)
  ctx.terrain=(spec.terrain!=null)?spec.terrain:'plain';   // ★[T284] 지형 이름만 기록(가짜 지형 생성 제거 — 장애물은 ctx.world)
  ctx.sides={A:{start:0,dead:0,rout:false}, B:{start:0,dead:0,rout:false}};
  ctx.playerMode=!!spec.playerCmd;
  const sideSpec=s=>spec[s]||{};
  const rd=(side,sfx)=>{const v=sideSpec(side)[BC_KEY[sfx]]; return +(v||0);};   // rd('a_champ') → spec.A.champion 치환
  const gf=side=>{const f=sideSpec(side).form; return f||'line';};
  const qOf=side=>spec.quality?spec.quality[side]:null;   // 품질 배수(선택)
  const cyc=DEPLOY_H/2;
  const place=(side)=>{
    const dir = side==='A' ? 1 : -1;
    const form = gf(side); ctx.sides[side].form=form;
    const frontX = side==='A' ? 40 : DEPLOY_W-40;
    const backX  = side==='A' ? 22 : DEPLOY_W-22;
    const front=[], back=[];
    const add=(sfx,key,arr)=>{const n=rd(side,sfx);for(let i=0;i<n;i++)arr.push(key);};
    add('champ','champion',front); add('axe','greataxe',front); add('spear','spear',front); add('pike','pike',front); add('dagger','dagger',front); add('militia','militia',front);
    add('archer','archer',back); add('slinger','slinger',back);
    const q=qOf(side);   // 이 진영 품질(spawn에 전달)
    if(form==='circle'){
      const outer=[],inner=[];
      for(const u of front)(u==='dagger'?inner:outer).push(u);
      for(const u of back)inner.push(u);
      const cx=frontX-dir*12, cy=cyc, oR=Math.max(4, outer.length*0.42);
      for(let i=0;i<outer.length;i++){const a=i/Math.max(1,outer.length)*6.283; spawn(ctx,side,outer[i],cx+Math.cos(a)*oR,cy+Math.sin(a)*oR,form,q);}
      for(let i=0;i<inner.length;i++){const a=i/Math.max(1,inner.length)*6.283+0.4, rr=Math.max(1.2,(oR-3)*(inner.length>8?(0.55+0.45*(i%2)):0.62)); spawn(ctx,side,inner[i],cx+Math.cos(a)*rr,cy+Math.sin(a)*rr,form,q);}
      return;
    }
    let sp,per,dep;
    if(form==='wall'){sp=2.4;per=16;dep=2.4;}
    else if(form==='open'){sp=8;per=8;dep=7;}
    else if(form==='column'){sp=2.8;per=5;dep=2.8;}
    else {sp=4.5;per=10;dep=3;}
    const lay=(arr,x0,s2,base,d2,zz)=>{const n=arr.length;if(!n)return;
      const p2=form==='column'?base:Math.min(Math.max(base,Math.floor(DEPLOY_H*0.9/s2)),Math.max(base,Math.ceil(n/2)));
      for(let i=0;i<n;i++){const c=(i/p2)|0, r=i%p2, colN=Math.min(p2,n-c*p2);
        const zig=(form==='open'||zz)?(c%2)*s2*0.55:0;
        spawn(ctx,side,arr[i], x0 - dir*c*d2, cyc+(r-(colN-1)/2)*s2+zig, form,q);}};
    if(form==='open'||form==='column'){
      lay(front,frontX,sp,per,dep); lay(back,backX, form==='open'?8:4.5, 12, 3);
    } else {
      const fl=[],sl=[],fk=[];
      for(const u of front){ if(u==='spear'||u==='champion')fl.push(u); else if(u==='dagger')fk.push(u); else sl.push(u); }
      if(!fl.length){fl.push(...sl);sl.length=0;}
      if(!fl.length){fl.push(...fk);fk.length=0;}
      lay(fl,frontX,sp,per,dep);
      if(sl.length)lay(sl,frontX-dir*(dep+2),sp,per,dep);
      {const aw=back.length, pr=Math.max(1,Math.floor(DEPLOY_H*0.84/5.0));
        for(let i=0;i<aw;i++){const c=(i/pr)|0,r=i%pr,rn=Math.min(pr,aw-c*pr); spawn(ctx,side,back[i], backX-dir*c*5, cyc+(r-(rn-1)/2)*5.0+(c%2)*2.5, form,q);}}
      if(fk.length){const half=Math.ceil(fk.length/2),fy=DEPLOY_H*0.30;
        for(let i=0;i<fk.length;i++){const top=i<half,idx=top?i:i-half,cnt=top?half:fk.length-half;
          spawn(ctx,side,fk[i], frontX-dir*3, (top?cyc-fy:cyc+fy)+(idx-(cnt-1)/2)*2.6, form,q);}}
    }
  };
  // ═══ 초기 위치 주입(선택) — spec.A/B.units=[{type,x,y,face?,cmd?}] 있으면 표준 라인 배치 대신 그 위치로 spawn ═══
  // ★[행군→전투 연속] 전쟁실험실이 행군/포진 대형의 개별 병사 로컬좌표를 넘기면, 표준 재배치(측방 스냅) 없이
  //   병사가 서 있던 그 자리에서 전투 유닛이 됨. 위치 미주입(count-only spec)이면 아래 place()가 표준 배치(전투실험실·골든마스터 100% 동일).
  //   ★결정론: 주입 경로는 RNG 무소비(위치 확정). 표준 place() 경로는 손대지 않음 → 시드-오프셋 불변(골든마스터 비트동일).
  const placeInjected=(side,list)=>{
    const form=gf(side); ctx.sides[side].form=form; const q=qOf(side);
    const CL=(v)=>v<0.5?0.5:(v>DEPLOY_W-0.5?DEPLOY_W-0.5:v);   // 로컬 WORLD(0~130) 범위 클램프(가장자리)
    let cmdU=null;
    for(const it of list){ if(!it||!UNITS[it.type])continue;
      const x=CL(+it.x), y=CL(+it.y);
      spawn(ctx,side,it.type,x,y,form,q);
      const u=ctx.units[ctx.units.length-1];
      if(it.face!=null)u.face=+it.face;   // 지정 시 향(미지정=spawn 기본: A→+x, B→π=적 방향, origin/θ 정합)
      if(it.agent)u.agent=it.agent;   // ★[S1 미러] injected unit의 agent 참조를 유닛에 그대로 부착(순수 데이터 — step 로직·RNG 무영향). 전쟁실험실 _lbSyncAgents가 매 프레임 u→agent 단방향 미러. 표준 place() 경로는 it 없음 → 무영향(골든마스터 비트동일).
      if(it.cmd)cmdU=u;
    }
    if(!cmdU){ const arr=ctx.units.filter(u=>u.side===side); if(arr.length)cmdU=arr.reduce((a,b)=>(side==='A'?b.x>a.x:b.x<a.x)?b:a,arr[0]); }   // cmd 미지정 → 최전방(A=최대x, B=최소x=적에 가장 가까운 열)
    if(cmdU)cmdU._injCmd=true;   // 표식(플레이어 지휘블록이 이 지휘관을 우선 채택)
  };
  const _uA=sideSpec('A').units, _uB=sideSpec('B').units;
  if(Array.isArray(_uA)&&_uA.length) placeInjected('A',_uA); else place('A');
  if(Array.isArray(_uB)&&_uB.length) placeInjected('B',_uB); else place('B');
  ctx.sides.A.start=ctx.units.filter(u=>u.side==='A').length;
  ctx.sides.B.start=ctx.units.filter(u=>u.side==='B').length;
  ctx.sides.A.arrows=ctx.units.filter(u=>u.side==='A'&&u.type==='archer').length*ARROWS_PER;
  ctx.sides.B.arrows=ctx.units.filter(u=>u.side==='B'&&u.type==='archer').length*ARROWS_PER;
  ctx.sides.A.stones=ctx.units.filter(u=>u.side==='A'&&u.type==='slinger').length*STONES_PER;   // ★부대 돌 재고=투석병수×보급(소진 시 백병/후퇴)
  ctx.sides.B.stones=ctx.units.filter(u=>u.side==='B'&&u.type==='slinger').length*STONES_PER;
  ctx.sides.A.hadChamp=ctx.units.some(u=>u.side==='A'&&u.type==='champion');
  ctx.sides.B.hadChamp=ctx.units.some(u=>u.side==='B'&&u.type==='champion');
  if(ctx.playerMode){ const As=ctx.units.filter(u=>u.side==='A'); if(As.length){
    // ★주입 경로: placeInjected가 표식한 지휘관(_injCmd) 우선. 표준 경로(_injCmd 없음)는 기존대로 최전방(최대x) — 골든마스터 불변.
    const inj=As.find(u=>u._injCmd);
    ctx.commander=inj||As.reduce((a,b)=>b.x>a.x?b:a,As[0]); ctx.commander.cmd=true; ctx.cmdHeading=0;
    for(const u of As){u.slx=u.x-ctx.commander.x; u.sly=u.y-ctx.commander.y;}
  }}
  return { A:ctx.sides.A.start, B:ctx.sides.B.start };
}
// deploy()의 rd(side.toLowerCase()+'_'+sfx) 접미사 → spec 키 매핑 (champ→champion 등)
const BC_KEY={champ:'champion', axe:'greataxe', spear:'spear', pike:'pike', dagger:'dagger', archer:'archer', slinger:'slinger', militia:'militia'};

// ═══════════ 헬퍼 (전투실험실 복사) ═══════════
// ★ dist2/gkey/frontal 은 상태 무참조 순수 함수 → 전역 유지(ctx 불필요, 바이트 동일).
//   _grid·_cen 은 ctx 소속(동시 구동 시 격리). buildGrid/nearestEnemy/screened/frontBlocked/hurt 는 ctx 인자화.
function dist2(a,b){const dx=a.x-b.x,dy=a.y-b.y;return dx*dx+dy*dy;}
const BK=2.5;
const SEP_CORE=0.5;   // ★[몸=단단한 하한 0.5m — 고증(성인 어깨폭)] 랩 정본 NPC_BODY와 수동 동기(battle-core는 독립 파일). 1.0m는 몸이 아니라 전투 간격(행동) — 압착 시 몸까지 압축, 그 밑은 불가
function gkey(x,y){return ((Math.floor(x/BK)+256)*8192)+(Math.floor(y/BK)+256);}
function buildGrid(ctx){ctx._grid.clear(); let ax=0,ay=0,an=0,bxx=0,byy=0,bn=0,aM=1e9,bM=1e9;
  const gl=ctx._gl||(ctx._gl=[]); gl.length=0;   // ★[T1235] 칸에 든 몸 줄(몸 차례 · 지은 때 칸) — nearestEnemy 빠른 길(아래)
  for(const u of ctx.units){if(u.hp<=0)continue; const k=gkey(u.x,u.y); const c=ctx._grid.get(k); if(c)c.push(u); else ctx._grid.set(k,[u]);
    gl.push(u, Math.floor(u.x/BK), Math.floor(u.y/BK));
    const mn=(u.type==='spear'||u.type==='pike'||u.type==='greataxe'||u.type==='champion');
    if(u.side==='A'){ax+=u.x;ay+=u.y;an++; if(mn&&UNITS[u.type].spd<aM)aM=UNITS[u.type].spd;}else{bxx+=u.x;byy+=u.y;bn++; if(mn&&UNITS[u.type].spd<bM)bM=UNITS[u.type].spd;}}
  ctx._cen.A.x=an?ax/an:0;ctx._cen.A.y=an?ay/an:0;ctx._cen.A.n=an;ctx._cen.A.march=aM<1e9?aM:2.2; ctx._cen.B.x=bn?bxx/bn:0;ctx._cen.B.y=bn?byy/bn:0;ctx._cen.B.n=bn;ctx._cen.B.march=bM<1e9?bM:2.2;}
// ★★[T1235 · 큰 인구 전쟁 몸 성능 — 값 0] 고리 찾기는 적이 멀면 고리 80(161² ≈ 2만 6천 칸)까지 칸마다 Map 을 묻는다(몸 1천 · 걸음마다 → 하루 40초).
//   고리 찾기의 답 = 고리 0, 1, 2 … 차례로 그 고리 안 적을 (ix · iy · 칸 안 차례)로 훑어 더 가까운(엄격히 작은) 것으로 바꾸고(사선 술어는 바꿀 때만),
//   고리 r 을 마치면 bd ≤ (r·BK)² 일 때 멈춘 것이다. 칸은 지은 때 칸(걸음 사이 몸이 옮겨 칸과 자리가 어긋날 수 있다) · 거리는 지금 자리.
//   그래서 훑은 칸 수(× 16)가 칸에 든 몸 수를 넘으면 몸 줄을 한 번 훑어 적을 고리별 통에 나누고, 고리 차례 · 고리 안 (거리 · ix · iy · 몸 차례) 열쇠로
//   같은 바꿈 · 같은 멈춤을 그대로 되풀이한다(같은 답 · 하네스 `test-t1235-nearest`).
function _neDirect(ctx,u,R,los,bx,by){ const gl=ctx._gl; const B=ctx._neB||(ctx._neB=[]);
  for(let r=0;r<=R;r++){ if(B[r])B[r].length=0; else B[r]=[]; }
  const _nc=!!(ctx._t1462&&ctx._t1462.nochase);   // ★[T1462 ㉱] 달아나는 몸을 안 겨눈다
  for(let k=0;k<gl.length;k+=3){ const e=gl[k]; if(e.side===u.side||e.hp<=0||(_nc&&e.routing))continue;
    const r=Math.max(Math.abs(gl[k+1]-bx),Math.abs(gl[k+2]-by)); if(r>R)continue; B[r].push(k); }
  let best=null,bd=1e18;
  for(let r=0;r<=R;r++){ const L=B[r];
    if(L.length){ let rb=null,rd=1e18,rix=0,riy=0;
      for(let q=0;q<L.length;q++){ const k=L[q],e=gl[k],ix=gl[k+1],iy=gl[k+2]; const dx=u.x-e.x,dy=u.y-e.y,d=dx*dx+dy*dy;
        if(d>=bd)continue;   // 앞 고리의 답보다 엄격히 가깝지 않으면 고리 찾기도 안 바꾼다
        if(rb!==null&&!(d<rd||(d===rd&&(ix<rix||(ix===rix&&iy<riy)))))continue;
        if(los&&ctx.world&&treeBlocks(ctx,u.x,u.y,e.x,e.y))continue;
        rb=e;rd=d;rix=ix;riy=iy; }
      if(rb!==null){ best=rb; bd=rd; } }
    if(best){const rm=r*BK; if(bd<=rm*rm)break;}
  }
  return best?{e:best,d:Math.sqrt(bd)}:null; }
function nearestEnemy(ctx,u,maxR,los){const bx=Math.floor(u.x/BK),by=Math.floor(u.y/BK); let best=null,bd=1e18; const _nc=!!(ctx._t1462&&ctx._t1462.nochase);
  const nG=ctx._gl?ctx._gl.length/3:Infinity;
  for(let r=0;r<=(maxR||80);r++){
    if((2*r+1)*(2*r+1)*16>nG) return _neDirect(ctx,u,(maxR||80),los,bx,by);   // ★[T1235] 훑은 칸 × 16 이 몸 수를 넘으면 몸 줄로(같은 답 · 위 · 칸 하나 Map 묻기 ≈ 몸 줄 열여섯 칸 — 잰 값)
    //   ★[T1235] 고리 테만 돈다 — 옛 글자는 (2r+1)² 네모를 다 돌며 속을 건너뛰었다(같은 차례: ix 오름 · 가장자리 열은 iy 다 · 가운데 열은 iy 위 · 아래 끝 둘만)
    for(let ix=bx-r;ix<=bx+r;ix++){ const edge=(ix===bx-r||ix===bx+r), st=edge?1:2*r;
    for(let iy=by-r;iy<=by+r;iy+=(st||1)){
      const c=ctx._grid.get(((ix+256)*8192)+(iy+256)); if(!c)continue;
      for(const e of c){if(e.side===u.side||e.hp<=0||(_nc&&e.routing))continue; const dx=u.x-e.x,dy=u.y-e.y,d=dx*dx+dy*dy; if(d<bd&&!(los&&ctx.world&&treeBlocks(ctx,u.x,u.y,e.x,e.y))){bd=d;best=e;}}}}
    if(best){const rm=r*BK; if(bd<=rm*rm)break;}
  }
  return best?{e:best,d:Math.sqrt(bd)}:null;}
function frontal(target,fromX,fromY){
  const aTo=Math.atan2(fromY-target.y,fromX-target.x); let da=aTo-target.face;
  while(da>Math.PI)da-=6.283; while(da<-Math.PI)da+=6.283; return Math.abs(da)<(target.form==='wall'?2.0:1.22);}
function screened(ctx,u,tx,ty){
  const dx=tx-u.x,dy=ty-u.y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d;
  const pts=[[u.x,u.y],[u.x+ux*4,u.y+uy*4]];
  for(const p of pts){const bx=Math.floor(p[0]/BK),by=Math.floor(p[1]/BK);
    for(let ix=bx-1;ix<=bx+1;ix++)for(let iy=by-1;iy<=by+1;iy++){const c=ctx._grid.get(((ix+256)*8192)+(iy+256));if(!c)continue;
      for(const o of c){if(o===u||o.side!==u.side||o.hp<=0)continue; const ox=o.x-u.x,oy=o.y-u.y,t=ox*ux+oy*uy;
        if(t<0.6||t>Math.min(d,7))continue; if(Math.abs(ox*uy-oy*ux)<0.85)return true;}}}
  return false;}
function frontBlocked(ctx,u,e){const bx=Math.floor(e.x/BK),by=Math.floor(e.y/BK);
  for(let ix=bx-1;ix<=bx+1;ix++)for(let iy=by-1;iy<=by+1;iy++){const c=ctx._grid.get(((ix+256)*8192)+(iy+256));if(!c)continue;
    for(const o of c){if(o===u||o.side!==u.side||o.hp<=0)continue; const dx=o.x-e.x,dy=o.y-e.y; if(dx*dx+dy*dy<2.3*2.3&&frontal(e,o.x,o.y))return true;}}
  return false;}
function hurt(ctx,target,dmg,fromX,fromY,kind,shBrk,blk){
  const D=UNITS[target.type];
  dmg*=(0.75+ctx.rng()*0.5);
  { const _T=ctx._t1549; if(_T&&_T.k!==1&&kind!=='arrow'){ dmg*=_T.k; shBrk=(shBrk||8)*_T.k; } }   // ★[T1549 ㉠] 손에 든 무기 한 대의 세기 × k — 살에 드는 깊이도 방패를 치는 힘도 같이(끔 = 1 · 이 줄 무변) · 화살 · 돌은 손 0(빗맞음 · 탄 수가 이미 있다)
  const front=target.form==='circle'?true:frontal(target,fromX,fromY);
  if(!front && kind!=='arrow'){ const col=target.form==='column'; dmg*=col?1.75:1.4; target.mrl=Math.max(0,(target.mrl||1)-(col?0.11:0.07)); }
  if(blk!==undefined){ dmg*=(1-blk); if(D.shield>0&&(target.shp||0)>0){ target.shp-=(shBrk||8); if(target.shp<0)target.shp=0; } }   // ★[T1549 ㉡] 들어 막은 몫 — 방패 막음은 β 안에 이미 있다(두 번 곱하지 않는다) · 방패 내구는 막을 때마다 닳는다
  else if(D.shield>0 && (target.shp||0)>0 && front){
    const wall=target.form==='wall';
    const wArc=wall||target.form==='circle';
    if(kind==='arrow'){ target.shp-=wArc?0.15:0.5;
      if(ctx.rng()<(wArc?0.99:0.95))dmg=0; else dmg*=0.5;
    } else { dmg*=(1-D.shield)*(wall?0.88:1); target.shp-=(shBrk||8); }
    if(target.shp<0)target.shp=0;
  }
  if(target._onHurt){ target._onHurt(dmg,kind); return; }   // ★[T2287] 서버 나선 플레이어 — 세기는 호스트가 플레이어 몸에 낸다(이 몸은 결판 셈 밖 · 없으면 이 줄 무변)
  target.hp-=dmg;
  if(target.hp<=0 && !target._dead){target._dead=1; ctx.corpses.push({x:target.x,y:target.y,side:target.side,rot:1}); ctx.sides[target.side].dead++;
    const bx=Math.floor(target.x/BK),by=Math.floor(target.y/BK);
    for(let ix=bx-1;ix<=bx+1;ix++)for(let iy=by-1;iy<=by+1;iy++){const c=ctx._grid.get(((ix+256)*8192)+(iy+256));if(!c)continue;for(const o of c){if(o.side===target.side&&o.hp>0)o.mrl=Math.max(0,(o.mrl||1)-SUP_DEATH);}}
  }
}

// ═══════════ ★★[T1549 2026-12-04 · ★재민 12-01 "두 대 맞으면 죽는 게 너무 이상한데" · 판정 103] 싸움 길이 — 손잡이 `T1549_FIGHT_LEN` ═══════════
//   끔 기본 · 끔 = 이 파일 바이트 같은 동작(k 1 · dir 없음 — 아래 함수는 하나도 안 불린다 · 난수 소비 0).
//   값 = 쉼표 묶음(브라우저 랩 `window.T1549_FIGHT_LEN` · 서버 env):
//     k=<수>   ㉠ 손에 든 무기 한 대가 몸에 들어가는 깊이(돌 · 청동 날이 살을 얼마나 가르나 · 방패를 치는 힘도 같이) — 무기의 성질을 적는 수다(과정을 대신하지 않는다). 화살 · 돌은 손 0.
//     dir      ㉡ 방향 있는 타격 + 누르고 있는 막기 + 지구력 + 몸의 한계(판정 103) — "제대로 들어갈 확률 p" 는 박지 않는다. 아래 식에서 나온다(계수기 ctx._t1549.n).
//     rt=<초>  NPC 반응 시간 바탕(기본 0.26 — 사람 고르기 반응 ≈ 0.25초(Kosinski 2008 대학생 단순 시각 반응 0.19 ~ 0.25초 · 고를 것이 있으면 길어진다 Hick 1952) 위에
//              창(솜씨 0.85 · 쉬고 · 사기 0.85)의 NPC 가 0.32초 = 사람 0.25 + 핑 70 ms 가 되게 맞췄다 — 서버 안 NPC 는 지연 0 이라 "사람 + 핑보다 빠르지 않게"(판정 103)).
//     turn=<rad/초> 몸 도는 빠르기 바탕(기본 7 — 사람이 제자리에서 반 바퀴 ≈ 0.45초).
//     ㉢ = dir,k=<수>.
//   ㉡ 의 식(플레이어 몸 · NPC 몸 · 사람 흉내 봇이 다 같은 함수를 지난다 — 다른 것은 "언제 무엇을 고르나"의 출처뿐: 손 입력 · 반응 시간이 지난 뒤 본 것):
//     ① 한 대 = 예비 동작(무기마다 T1549_WIND · 지치면 길어짐) → 끝나는 순간 **잠근 얼굴 방향의 부채꼴**(거리 = 손 닿는 길이 + 맞는 몸 반지름 · 반각 T1549_ARC — 창 좁고 길게 · 도끼 넓고 짧게) 안 가장 가까운 적 하나.
//        그 사이 맞을 몸이 옆으로 · 뒤로 빠지면 빗나간다.
//     ② 막기 = 막는 몸이 누르고 있는 동안 **정면 호**(방패 있으면 frontal 의 1.22 · 방패벽 2.0 · 없으면 무기로 T1549_PARRY_ARC) 안에서 온 타격만.
//        막는 몫 β = 방패 있으면 방패 + (1 − 방패) × T1549_PARRY · 없으면 T1549_PARRY · × 지구력 효과(1 − (1 − 지구력)³ — 바닥이면 0 · 이어서).
//        막을 때마다 지구력이 막은 세기만큼 · 방패 내구가 그 무기의 방패 부숨만큼 닳는다. 옆 · 뒤에서 오면 맞는다(뒤 × 1.4 는 종전 식 그대로).
//     ③ NPC 의 몸의 한계 — 칠 틈(쉼 끝 · 적이 부채꼴 안)도 반응 시간이 지나야 친다 · 상대의 예비 동작을 **보는 호**(T1549_VIEW × (0.7 + 0.3 × 솜씨)) 안에서 보고 **반응 시간**(rt × (2 − 솜씨) × 지침 × 사기)이 지나야 막는다 · 몸은 도는 빠르기만큼만 돈다.
//        솜씨 = 병종 처음 사기 MRL0(있는 칸 — 민병 0.62 · 창 0.85 · 청동전사 1.0 · 새 칸 0).
//     ④ 지구력 0 ~ 1 — 휘두르면 세기만큼 · 막으면 막은 만큼 깎이고, 쉬면 초당 T1549_ST_REC 로 찬다(막는 중엔 0.3 배 · 휘두르는 중엔 0).
const T1549_WIND={spear:0.40, pike:0.45, greataxe:0.50, dagger:0.35, champion:0.32, militia:0.50, archer:0.45, slinger:0.45};   // 예비 동작 초(찌르기 짧고 · 내려치기 길다)
const T1549_ARC={spear:0.30, pike:0.22, greataxe:1.00, dagger:0.55, champion:0.70, militia:0.60, archer:0.50, slinger:0.50};    // 부채꼴 반각(rad)
const T1549_PARRY=0.6, T1549_PARRY_ARC=0.7, T1549_RT0=0.26, T1549_TURN0=7.0, T1549_VIEW=1.75;
const T1549_ST_REC=0.20, T1549_ST_SWING=0.002, T1549_ST_BLOCK=0.008;   // 지구력: 쉼 초당 · 휘두름 세기 1 당 · 막은 세기 1 당
function _t1549Arms(ctx){ if(ctx._t1549)return ctx._t1549; const x=_t2027Knob('T1549_FIGHT_LEN');
  const S={on:!!x, k:1, dir:false, rt:T1549_RT0, turn:T1549_TURN0, n:{sw:0,hit:0,blk:0,miss:0}};
  if(x)for(const kv of String(x).split(',')){ const p=kv.split(/[=:]/), a=(p[0]||'').trim(); if(!a)continue; if(p.length<2)S[a]=true; else { const v=parseFloat(p[1]); if(Number.isFinite(v))S[a]=v; } }
  return (ctx._t1549=S); }
function _t1549Ang(a,b){ let d=a-b; while(d>Math.PI)d-=6.283185307179586; while(d<-Math.PI)d+=6.283185307179586; return d; }
function _t1549Skill(u){ return MRL0[u.type]||0.8; }
function _t1549Rt(A,u,j){ const jj=j==null?1:j; if(u._rtOver!=null)return u._rtOver*jj; const st=u._st==null?1:u._st, m=u.mrl<0?0:u.mrl>1?1:u.mrl;
  return A.rt*(2-_t1549Skill(u))*(1+0.5*(1-st))*(1.5-0.5*m)*jj; }   // 솜씨 · 지침 · 사기에 이어서(문턱 0) · j = 그때그때의 흔들림(사람 반응 시간은 한 번마다 다르다 — 0.75 ~ 1.25)
function _t1549Jit(r,id){ const x=Math.sin(r*12345.678+id*12.9898)*43758.5453; return 0.75+0.5*(x-Math.floor(x)); }   // 휘두름 하나 × 보는 몸 하나의 흔들림(난수 하나를 휘두름에 실어 보는 몸마다 가른다)
function _t1549View(u){ return T1549_VIEW*(0.7+0.3*_t1549Skill(u)); }
function _t1549Face(A,u,want,dt){ if(u._sw)return; const d=_t1549Ang(want,u.face), m=A.turn*(0.5+0.5*_t1549Skill(u))*dt; u.face+=Math.abs(d)<=m?d:(d>0?m:-m); }   // 휘두르는 중엔 얼굴을 잠근다
function _t1549Eff(st){ const q=1-st; return 1-q*q*q; }
function _t1549BlockArc(u){ const D=UNITS[u.type]; return (D.shield>0&&(u.shp||0)>0)?(u.form==='wall'?2.0:1.22):T1549_PARRY_ARC; }
function _t1549Beta(u){ const D=UNITS[u.type]; return (D.shield>0&&(u.shp||0)>0)?D.shield+(1-D.shield)*T1549_PARRY:T1549_PARRY; }
function _t1549Start(ctx,u,atk,shBrk){ const st=u._st==null?1:u._st, w=(T1549_WIND[u.type]||0.45)*(1+0.5*(1-st));
  u._sw={t0:ctx.tick, t1:ctx.tick+w, atk, shBrk, r:ctx.rng()}; u._st=Math.max(0,st-T1549_ST_SWING*atk); if(u.cd<w)u.cd=w; }
//   부채꼴 안 가장 가까운 적(죽은 몸 · 같은 편 제외) — 휘두름이 닿는가(타격 · 보기 둘 다 이 식)
function _t1549InFan(u,e,pad,apad){ const D=UNITS[u.type], dx=e.x-u.x, dy=e.y-u.y, R=D.reach+UNITS[e.type].r+(pad||0);
  if(dx*dx+dy*dy>R*R)return false; return Math.abs(_t1549Ang(Math.atan2(dy,dx),u.face))<=(T1549_ARC[u.type]||0.5)+(apad||0); }
function _t1549Strike(ctx,A,u,sw){ A.n.sw++; if(u.routing)return;
  const D=UNITS[u.type], rr=Math.ceil((D.reach+0.6)/BK), bx=Math.floor(u.x/BK), by=Math.floor(u.y/BK); let best=null, bd=1e18;
  for(let ix=bx-rr;ix<=bx+rr;ix++)for(let iy=by-rr;iy<=by+rr;iy++){ const c=ctx._grid.get(((ix+256)*8192)+(iy+256)); if(!c)continue;
    for(const e of c){ if(e.side===u.side||e.hp<=0)continue; if(!_t1549InFan(u,e))continue; const dd=dist2(u,e); if(dd<bd){bd=dd;best=e;} } }
  if(!best){ A.n.miss++; return; }
  let blk=0;
  if(best._blk&&!best._sw&&Math.abs(_t1549Ang(Math.atan2(u.y-best.y,u.x-best.x),best.face))<=_t1549BlockArc(best)) blk=_t1549Beta(best)*_t1549Eff(best._st==null?1:best._st);
  if(blk>0){ A.n.blk++; best._st=Math.max(0,(best._st==null?1:best._st)-T1549_ST_BLOCK*sw.atk*blk); } else A.n.hit++;
  hurt(ctx,best,sw.atk,u.x,u.y,'melee',sw.shBrk,blk>0?blk:undefined);
  if(u.pc&&best.hp<=0&&best._dead===1&&!best._pcK){ best._pcK=1; u._kills=(u._kills|0)+1; }   // ★[T2287] 손 몸이 쓰러뜨린 수(셈만 · pc 없으면 무동작)
  if(!u.broken&&ctx.rng()<(BREAK_P[u.type]||0))u.broken=true; }
//   걸음마다 몸 하나: 지구력 · 휘두름 끝 · 본 것(NPC · 봇 — 손 몸은 막기를 손이 고른다)
function _t1549Pre(ctx,A,u,dt){
  if(u._st==null)u._st=1;
  if(u.routing){ u._sw=null; u._blk=false; u._thr=null; }
  u._st=Math.min(1,u._st+T1549_ST_REC*(u._sw?0:u._blk?0.3:1)*dt);
  if(u._sw&&ctx.tick>=u._sw.t1){ const sw=u._sw; u._sw=null; _t1549Strike(ctx,A,u,sw); }
  if(u.pc||u.routing)return;
  const now=ctx.tick, vw=_t1549View(u), bx=Math.floor(u.x/BK), by=Math.floor(u.y/BK); let thr=null, tEnd=1e18;
  for(let ix=bx-2;ix<=bx+2;ix++)for(let iy=by-2;iy<=by+2;iy++){ const c=ctx._grid.get(((ix+256)*8192)+(iy+256)); if(!c)continue;
    for(const e of c){ if(e.side===u.side||e.hp<=0||!e._sw)continue;
      if(now-e._sw.t0<_t1549Rt(A,u,_t1549Jit(e._sw.r,u.id)))continue;   // 아직 못 봤다(반응 시간 · 이 휘두름에서의 흔들림)
      if(!_t1549InFan(e,u,0.5,0.3))continue;                          // 그 휘두름이 내게 오지 않는다
      if(Math.abs(_t1549Ang(Math.atan2(e.y-u.y,e.x-u.x),u.face))>vw)continue;   // 보는 호 밖(등 뒤 기습)
      if(e._sw.t1<tEnd){tEnd=e._sw.t1; thr=e;} } }
  u._thr=thr; u._blk=!!thr&&!u._sw; }
//   손으로 모는 몸(ctx.pin = {mx,my,aim,blk,atk}) — 같은 몸 식 · 걸음은 막는 중 반
function _t1549Player(ctx,A,u,D,dt,uAtk,uMAtk){ const P=u.pin||ctx.pin||{};   // ★[T2287] 몸마다 손(`u.pin` — 서버 나선 플레이어 · 없으면 종전 ctx.pin)
 
  const m=Math.hypot(P.mx||0,P.my||0); if(m>0){ const s=D.spd*(u._blk?0.5:1)*dt/m; u.x+=P.mx*s; u.y+=P.my*s; }
  if(P.aim!=null)_t1549Face(A,u,P.aim,dt);
  u._blk=!!P.blk&&!u._sw;
  if(P.atk&&!u._sw&&!u._blk&&u.cd<=0){ u.cd=D.cd; _t1549Start(ctx,u,u.broken?uMAtk*0.5:uAtk,u.broken?4:D.shBrk); P.atk=false; }
  u.st=u._sw?'melee':'adv'; }
//   ★[T2287] 손 몸 · 방향 없는 판(T1549 `dir` 없음 — 서버 기본) — 누른 한 대 = 아래 stepBattle 근접 갈래의 한 줄 그대로(쉼 끝 · 손 닿는 거리 · `ctx.rng() < mf` · 꺾인 무기 반 · 꺾임 주사위).
//   걸음 · 다가섬은 없다(몸은 손이 옮긴다) · 손 닿는 적이 없으면 그 누름은 헛손(누름을 쌓아 두지 않는다).
function _t2287Hand(ctx,u,D,uAtk,uMAtk){ const P=u.pin; if(!P||!P.atk)return; if(u.cd>0)return; P.atk=false;
  const r=nearestEnemy(ctx,u,Math.ceil(D.reach/BK)+1,true); const e=r&&r.e; if(!e||r.d>D.reach){ u._miss=(u._miss|0)+1; return; }
  u.face=Math.atan2(e.y-u.y,e.x-u.x);
  const mf=u.mrl>=0.5?1:Math.max(0.35,(u.mrl-0.15)/0.35);
  u.cd=D.cd; const atk=u.broken?uMAtk*0.5:uAtk; if(ctx.rng()<mf){ hurt(ctx,e,atk,u.x,u.y,'melee',u.broken?4:D.shBrk); if(e.hp<=0&&e._dead===1&&!e._pcK){ e._pcK=1; u._kills=(u._kills|0)+1; } } if(!u.broken&&ctx.rng()<(BREAK_P[u.type]||0))u.broken=true; }
// ═══════════ 시뮬 (전투실험실 stepBattle 복사) ═══════════
function stepBattle(ctx,dt){
  ctx.tick+=dt;
  buildGrid(ctx);
  updateMorale(ctx,dt);
  const _T=_t1549Arms(ctx);   // ★[T1549] 싸움 길이 팔(끔 = k 1 · dir 없음 — 아래 갈래가 다 안 돈다)
  const order=ctx.units.slice(); for(let i=order.length-1;i>0;i--){const j=(ctx.rng()*(i+1))|0;const t=order[i];order[i]=order[j];order[j]=t;}
  for(const u of order){
    if(u.hp<=0||u.ctl)continue;   // ★[T284] ctl=대형이 모는 병사(대치·후퇴 중) — 전투 스텝이 움직이지 않는다(격자·사기·피격 대상엔 그대로 있다)
    u._ox=u.x; u._oy=u.y;         // ★[T284] 몸 클램프 기준(이 스텝 시작 위치)
    const D=UNITS[u.type]; u.cd-=dt;
    const uAtk=u.atk!=null?u.atk:D.atk, uMAtk=u.atk!=null?(D.mAtk*(u.atk/D.atk)):D.mAtk;   // ★품질 배수: u.atk 설정 시 근접·백병에 반영. 미설정(전투실험실)이면 D.atk/D.mAtk 그대로.
    if(u.pc&&!_T.dir){ _t2287Hand(ctx,u,D,uAtk,uMAtk); continue; }   // ★[T2287] 손 몸(서버 나선 플레이어) · 방향 없는 판 — NPC 근접 줄과 같은 식(손 닿는 거리 안 가장 가까운 적 · 쉼 · 사기 몫 · 꺾임) · 언제 치나만 손(pc 없으면 이 줄 무동작)
    if(_T.dir){ _t1549Pre(ctx,_T,u,dt); if(u.hp<=0)continue;
      if(u.pc){ _t1549Player(ctx,_T,u,D,dt,uAtk,uMAtk); sep(ctx,u,dt); continue; } }   // ★[T1549 ㉡] 손으로 모는 몸 — 같은 몸 식(예비 동작 · 부채꼴 · 막기 · 지구력 · 도는 빠르기) · 고르는 것만 손
    // ── 지휘 모드: 지휘관 WASD 직접 조작 ──
    if(ctx.playerMode && u.cmd){ let mx=0,my=0; if(ctx.keys.w)my-=1; if(ctx.keys.s)my+=1; if(ctx.keys.a)mx-=1; if(ctx.keys.d)mx+=1;
      const m=Math.hypot(mx,my);
      if(m>0){mx/=m;my/=m; u.x+=mx*D.spd*dt; u.y+=my*D.spd*dt; u.face=Math.atan2(my,mx); ctx.cmdHeading=u.face;}
      const ce=(nearestEnemy(ctx,u,Math.ceil((D.ranged>0?D.ranged+2:13)/BK)+1,true)||{}).e;
      if(ce){const cd=Math.sqrt(dist2(u,ce)); if(m===0)u.face=Math.atan2(ce.y-u.y,ce.x-u.x);
        if(D.ranged>0){ if(cd<=D.ranged&&u.cd<=0){const los=ctx.world?!treeBlocks(ctx,u.x,u.y,ce.x,ce.y):true; if(los){u.st='shoot';u.cd=D.cd;shoot(ctx,u,ce);}} }
        else if(cd<=D.reach&&u.cd<=0){u.cd=D.cd;u.st='melee';hurt(ctx,ce,uAtk,u.x,u.y,'melee',D.shBrk);} }
      sep(ctx,u,dt); continue; }
    // ── 궤주(개별) ──
    if(u.routing){u.st='rout';
      if(ctx.world&&ctx.world.flee){ const f=ctx.world.flee(ctx,u); u.face=Math.atan2(f.dy,f.dx); u.x+=f.dx*D.spd*1.25*dt; u.y+=f.dy*D.spd*1.25*dt; sep(ctx,u,dt); continue; }   // ★[T284] 존: 방향만 어댑터(속도식 그대로)
      const gx=u.side==='A'?-40:DEPLOY_W+40; const dx=gx-u.x,dy=0, dd=Math.hypot(dx,dy)||1; u.face=Math.atan2(dy,dx);
      u.x+=dx/dd*D.spd*1.25*dt; sep(ctx,u,dt); continue;}
    const engR=D.ranged>0?D.ranged+2:13;
    const mf=u.mrl>=0.5?1:Math.max(0.35,(u.mrl-0.15)/0.35);
    const fSpd=FORM_SPD[u.form]||1;
    const isMain=(u.type==='spear'||u.type==='pike'||u.type==='greataxe'||u.type==='champion');
    const mSpd=isMain?ctx._cen[u.side].march:D.spd;
    u._detCd=(u._detCd||0)-dt;
    const tgtOk = u.tgt && u.tgt.hp>0 && dist2(u,u.tgt)<25*25 && !(ctx.world&&treeBlocks(ctx,u.x,u.y,u.tgt.x,u.tgt.y)) && !(ctx._t1462&&ctx._t1462.nochase&&u.tgt.routing);   // ★[T1462 ㉱]
    let e;
    if(tgtOk && u._detCd>0) e=u.tgt;
    else { u._detCd=0.35+ctx.rng()*0.12; e=(nearestEnemy(ctx,u,Math.ceil(engR/BK)+1,true)||{}).e; }
    if(!e){
      if(ctx.playerMode && u.side==='A' && ctx.commander && ctx.commander.hp>0){
        const cs=Math.cos(ctx.cmdHeading),sn=Math.sin(ctx.cmdHeading);
        const tx=ctx.commander.x + u.slx*cs - u.sly*sn, ty=ctx.commander.y + u.slx*sn + u.sly*cs;
        const dx=tx-u.x,dy=ty-u.y,dd=Math.hypot(dx,dy);
        if(dd>0.25){const st=Math.min(D.spd*dt,dd); u.x+=dx/dd*st; u.y+=dy/dd*st;} u.face=ctx.cmdHeading; sep(ctx,u,dt); continue;
      }
      u.st='adv'; const c=ctx._cen[u.side==='A'?'B':'A'];
      if(ctx.world&&ctx.world.advance){ const a=ctx.world.advance(ctx,u); if(a){u.face=Math.atan2(a.dy,a.dx); u.x+=a.dx*mSpd*fSpd*dt; u.y+=a.dy*mSpd*fSpd*dt;} sep(ctx,u,dt); continue; }   // ★[T284] 존: 방향만 어댑터(속도식 그대로 · null=제자리 · 적 본대가 없으면 목표로)
      if(c.n){const s=c.x>u.x?1:-1; u.face=s>0?0:Math.PI; u.x+=s*mSpd*fSpd*dt; sep(ctx,u,dt);} continue; }
    u.tgt=e; const d=Math.sqrt(dist2(u,e));
    if(_T.dir){ const c=ctx._cen[u.side==='A'?'B':'A'], th=u._thr&&u._thr.hp>0?u._thr:null;   // ★[T1549 ㉡] 몸은 한 번에 못 돌아선다 — 본 타격 쪽(막으려고) · 아니면 적 쪽으로 도는 빠르기만큼
      _t1549Face(_T,u,th?Math.atan2(th.y-u.y,th.x-u.x):(u.form==='wall'&&c.n?Math.atan2(c.y-u.y,c.x-u.x):Math.atan2(e.y-u.y,e.x-u.x)),dt); }
    else if(u.form==='wall'){const c=ctx._cen[u.side==='A'?'B':'A']; u.face=c.n?Math.atan2(c.y-u.y,c.x-u.x):Math.atan2(e.y-u.y,e.x-u.x);}
    else u.face=Math.atan2(e.y-u.y,e.x-u.x);
    // ── 궁수·투석병(원거리) ──
    if(D.ranged>0){
      const ak=D.ammo||'arrows';   // 탄약 재고 키: 궁수=arrows, 투석병=stones
      const ammo=ctx.sides[u.side][ak]>0;
      if(d<3.5&&(ammo||!T995_BACK_AMMO)){   // ★[T995 ㉠] 켬 = 탄이 있을 때만 물러선다(끔 = 종전 — 탄과 무관)
        u.st='melee'; const bd=Math.hypot(e.x-u.x,e.y-u.y)||1;
        u.x+=(u.x-e.x)/bd*D.spd*0.5*fSpd*dt; u.y+=(u.y-e.y)/bd*D.spd*0.5*fSpd*dt;
        if(d<D.reach && u.cd<=0){u.cd=D.cd; if(ctx.rng()<mf)hurt(ctx,e,uMAtk,u.x,u.y,'melee',D.shBrk);} sep(ctx,u,dt); continue;
      }
      if(ammo){
        if(d<=D.ranged){
          if(u.cd<=0){ const los=ctx.world?!treeBlocks(ctx,u.x,u.y,e.x,e.y):true;
            if(los){u.st='shoot'; u.cd=D.cd; if(ctx.rng()<mf){shoot(ctx,u,e); ctx.sides[u.side][ak]--;}} else {u.st='block'; u.cd=1;} }
        } else if(ctx.world&&ctx.world.hold&&ctx.world.hold(ctx,u,e)){ u.st='hold'; }   // ★[T284] 지키는 쪽은 물러나는 적을 쫓지 않는다
        else { u.st='adv'; const dd=d||1,ms=D.spd*(0.55+0.45*mf)*fSpd; u.x+=(e.x-u.x)/dd*ms*dt; u.y+=(e.y-u.y)/dd*ms*dt; }
      } else {
        if(d<15&&ctx.world&&d>D.reach&&ctx.world.hold&&ctx.world.hold(ctx,u,e)){ u.st='hold'; }   // ★[T284] 추격 없음
        else if(d<15){ u.st='melee'; const dd=d||1,ms=(D.chg||D.spd)*(0.55+0.45*mf)*fSpd; if(d>D.reach){u.x+=(e.x-u.x)/dd*ms*dt; u.y+=(e.y-u.y)/dd*ms*dt;} else if(u.cd<=0){u.cd=D.cd; if(ctx.rng()<mf)hurt(ctx,e,uMAtk,u.x,u.y,'melee',D.shBrk);} }
        else if(ctx.world&&ctx.world.flee){ u.st='adv'; const f=ctx.world.flee(ctx,u); u.x+=f.dx*D.spd*fSpd*dt; u.y+=f.dy*D.spd*fSpd*dt; }   // ★[T284] 탄 떨어진 사수 이탈 — 방향만 어댑터
        else { u.st='adv'; const gx=u.side==='A'?-40:DEPLOY_W+40,dd=Math.abs(gx-u.x)||1; u.x+=(gx-u.x)/dd*D.spd*fSpd*dt; }
      }
      sep(ctx,u,dt); continue;
    }
    // ── 근접 ──
    if(d>D.reach&&ctx.world&&ctx.world.hold&&ctx.world.hold(ctx,u,e)){ u.st='hold'; }   // ★[T284] 지키는 쪽(holder)은 물러나는 적(대형으로 돌아간 병사)을 쫓지 않는다
    else if(d>D.reach){ u.st='adv'; let gx=e.x,gy=e.y;
      if(u.form!=='wall'&&u.form!=='circle'&&UNITS[e.type].ranged===0&&e.form!=='wall'&&e.form!=='circle'&&frontBlocked(ctx,u,e)){
        const efx=Math.cos(e.face),efy=Math.sin(e.face),rx=u.x-e.x,ry=u.y-e.y,sd=(rx*(-efy)+ry*efx)>0?1:-1;
        gx=e.x+(-efy*sd)*2.4-efx*0.9; gy=e.y+(efx*sd)*2.4-efy*0.9;
      }
      const asp=(D.chg||D.spd)*((u.type==='greataxe'&&(UNITS[e.type].shield>0||e.form==='wall'))?1.25:1);
      const dd=Math.hypot(gx-u.x,gy-u.y)||1,ms=asp*(0.55+0.45*mf)*fSpd; u.x+=(gx-u.x)/dd*ms*dt; u.y+=(gy-u.y)/dd*ms*dt; }
    else if(_T.dir){ u.st='melee';   // ★[T1549 ㉡] 예비 동작을 시작한다(막는 중 · 휘두르는 중이 아니고 · 적이 제 부채꼴 안일 때) — 맞는 것은 예비 동작이 끝나는 순간의 부채꼴(_t1549Strike)
      const _ready=u.cd<=0&&!u._sw&&!u._blk&&Math.abs(_t1549Ang(Math.atan2(e.y-u.y,e.x-u.x),u.face))<=(T1549_ARC[u.type]||0.5);   // 칠 수 있는 틈(쉼 끝 · 안 막음 · 적이 부채꼴 안)
      if(!_ready)u._rdy=null; else if(u._rdy==null){ u._rdy=ctx.tick; u._rdyJ=0.75+0.5*ctx.rng(); }   // 틈을 본 뒤 반응 시간이 지나야 친다(몸의 한계 — 막기와 같은 반응 시간)
      if(_ready&&ctx.tick-u._rdy>=_t1549Rt(_T,u,u._rdyJ)){ u._rdy=null; u.cd=D.cd; if(ctx.rng()<mf){ const amb=(concealed(ctx,u)&&!concealed(ctx,e))?1.5:1; _t1549Start(ctx,u,u.broken?uMAtk*0.5:uAtk*amb,u.broken?4:D.shBrk); } }
      if(D.standoff){const eR=UNITS[e.type].reach; if(eR<D.reach-0.3 && d<eR+0.5){const dd=d||1,sb=(D.chg||D.spd)*0.85; u.x-=(e.x-u.x)/dd*sb*fSpd*dt; u.y-=(e.y-u.y)/dd*sb*fSpd*dt;}}
    }
    else { u.st='melee'; if(u.cd<=0){u.cd=D.cd; const amb=(concealed(ctx,u)&&!concealed(ctx,e))?1.5:1; const atk=u.broken?uMAtk*0.5:uAtk*amb; if(ctx.rng()<mf)hurt(ctx,e,atk,u.x,u.y,'melee',u.broken?4:D.shBrk); if(!u.broken&&ctx.rng()<(BREAK_P[u.type]||0))u.broken=true;}
      if(D.standoff){const eR=UNITS[e.type].reach; if(eR<D.reach-0.3 && d<eR+0.5){const dd=d||1,sb=(D.chg||D.spd)*0.85; u.x-=(e.x-u.x)/dd*sb*fSpd*dt; u.y-=(e.y-u.y)/dd*sb*fSpd*dt;}}
    }
    sep(ctx,u,dt);
  }
  // ── 화살 ──
  for(let i=ctx.arrows.length-1;i>=0;i--){const ar=ctx.arrows[i]; ar.px=ar.x; ar.py=ar.y; const mx=ar.vx*dt,my=ar.vy*dt; ar.x+=mx; ar.y+=my; ar.trav+=Math.hypot(mx,my); let done=false, hitU=null;
    if(ctx.world&&treeBlocks(ctx,ar.px,ar.py,ar.x,ar.y))done=true;
    if(!done){const dx=ar.x-ar.px,dy=ar.y-ar.py,L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L; const bx=Math.floor(ar.x/BK),by=Math.floor(ar.y/BK); let hu=null,hd=1e9;
      for(let ix=bx-1;ix<=bx+1;ix++)for(let iy=by-1;iy<=by+1;iy++){const c=ctx._grid.get(((ix+256)*8192)+(iy+256));if(!c)continue;
        for(const o of c){if(o.hp<=0||o===ar.sh)continue; const ox=o.x-ar.px,oy=o.y-ar.py,t=ox*ux+oy*uy; if(t<-0.25||t>L+0.35)continue; const perp=Math.abs(ox*uy-oy*ux); const rr=UNITS[o.type].r+0.22; if(perp<rr&&t<hd&&(o.side!==ar.side||ar.trav>6.0)){hd=t;hu=o;}}}
      if(hu){ if(hu.side!==ar.side){ hurt(ctx,hu,ar.dmg,hu.x,hu.y,'arrow',0); hitU=hu;
          const hbx=Math.floor(hu.x/BK),hby=Math.floor(hu.y/BK);
          for(let ix=hbx-1;ix<=hbx+1;ix++)for(let iy=hby-1;iy<=hby+1;iy++){const c=ctx._grid.get(((ix+256)*8192)+(iy+256));if(!c)continue;for(const en of c){if(en.side!==ar.side&&en.hp>0){const ex=en.x-hu.x,ey=en.y-hu.y;if(ex*ex+ey*ey<SUP_R*SUP_R)en.mrl=Math.max(0,(en.mrl||1)-SUP_ARROW);}}}
        } done=true; }
    }
    if(done||ar.trav>=ar.range){ if(ctx.onArrow)ctx.onArrow(hitU?'hit':'end',ar,hitU); ctx.arrows.splice(i,1); }   // ★[T458] 화살 사건 — 보기만 하는 훅(상태 무변 · 없으면 종전)
  }
  // ── 종료 판정 ──
  if(!ctx.result && !ctx.world) judge(ctx);   // ★[T284] 존(연속 전투)엔 판 결과가 없다 — 정산 계기는 호스트가 행위(궤주·항복·철수)로 본다
  // 시체 페이드
  for(const c of ctx.corpses)c.rot=Math.max(0,c.rot-dt*0.03);
}
// ★[T1090] 판 결과 식을 함수 하나로(같은 식 · 같은 자리에서 부른다 — 바이트 동작 무변). 전투실험실처럼 지형 어댑터(ctx.world)를 단
//   독립 판은 stepBattle 이 결과를 안 내므로(존 규약) 판 뒤에 이것을 부른다 — 식을 랩에 다시 적지 않는다(사본 0).
function judge(ctx){
  if(ctx.result)return ctx.result;
  const la=ctx.units.filter(u=>u.side==='A'&&u.hp>0).length, lb=ctx.units.filter(u=>u.side==='B'&&u.hp>0).length;
  const fa=ctx.units.filter(u=>u.side==='A'&&u.hp>0&&!u.routing).length, fb=ctx.units.filter(u=>u.side==='B'&&u.hp>0&&!u.routing).length;
  if(fa===0&&fb>0)ctx.result={win:'B'};
  else if(fb===0&&fa>0)ctx.result={win:'A'};
  else if(fa===0&&fb===0)ctx.result={win:la>lb?'A':lb>la?'B':'무'};
  else if(ctx.tick>120)ctx.result={win:la>lb?'A':lb>la?'B':'무'};
  return ctx.result;
}
function shoot(ctx,u,e){const D=UNITS[u.type]; const dist=Math.hypot(e.x-u.x,e.y-u.y);
  const ft=dist/D.arrowV; const lx=e.x+(e._vx||0)*ft, ly=e.y+(e._vy||0)*ft;
  const scatter=(0.015+dist*0.0022)*(D.spread||1);   // 투석병 spread>1=명중 낮음(궁수는 spread 없음→동일)
  const ang=Math.atan2(ly-u.y,lx-u.x)+(ctx.rng()-0.5)*2*scatter;
  const aDmg=u.atk!=null?u.atk:D.atk;   // ★궁수 품질: u.atk 설정 시 화살 피해 반영, 미설정이면 D.atk(전투실험실 동일)
  ctx.arrows.push({x:u.x,y:u.y,px:u.x,py:u.y,vx:Math.cos(ang)*D.arrowV,vy:Math.sin(ang)*D.arrowV,dmg:aDmg,side:u.side,range:D.ranged*1.5,trav:0,sh:u});
  if(ctx.onArrow)ctx.onArrow('fire',ctx.arrows[ctx.arrows.length-1],u);}   // ★[T458] 쏜 순간(보기만 · 상태 무변)
function sep(ctx,u,dt){let sx=0,sy=0,n=0,hxx=0,hyy=0,hn=0; const bx=Math.floor(u.x/BK),by=Math.floor(u.y/BK);
  for(let ix=bx-1;ix<=bx+1;ix++)for(let iy=by-1;iy<=by+1;iy++){const c=ctx._grid.get(((ix+256)*8192)+(iy+256)); if(!c)continue;
    for(const o of c){if(o===u||o.hp<=0)continue; const dx=u.x-o.x,dy=u.y-o.y,d2=dx*dx+dy*dy; if(d2<1.0*1.0&&d2>1e-4){const d=Math.sqrt(d2);sx+=dx/d;sy+=dy/d;n++;
      if(d<SEP_CORE){hxx+=dx/d*(SEP_CORE-d)*0.5;hyy+=dy/d*(SEP_CORE-d)*0.5;hn++;}}}}   // ★[몸 하한] 지름 0.5m 침범 위치보정 누적(1.0m 소프트 간격과 별개 층)
  if(n){u.x+=sx/n*1.0*dt; u.y+=sy/n*1.0*dt;}
  if(hn){const hl=Math.hypot(hxx,hyy); if(hl>1e-9){const hk=Math.min(1,Math.max(1.0*dt,0.08)/hl); u.x+=hxx*hk; u.y+=hyy*hk;}}   // 몸 겹침 해소 — dt 무관 최소 0.08m/스텝(압착에도 관통 불가), 나무·건물 클램프가 뒤에서 지형 보정
  if(ctx.world&&ctx.world.push){ ctx.world.push(ctx,u,dt); }   // ★[T1090] 어댑터가 몸을 장애물 밖으로 민다(주면 아래 클램프 대신 · 전투실험실 = 07-10 나무 · 집 밀어내기 · 존은 안 준다 = 무변)
  else if(ctx.world&&u._ox!=null&&ctx.world.blocked(u.x,u.y)&&!(T1019_UNTRAP&&ctx.world.blocked(u._ox,u._oy))){   // ★[T284] 몸 클램프 — 존의 장애물(지형·건물 행). 축별로 미끄러지고, 둘 다 막히면 제자리 · ★[T1019] 켬 = 이전 자리도 막혔으면(갇힌 몸) 안 묶는다 — 걸어 나온다
    const nx=u.x, ny=u.y;
    if(!ctx.world.blocked(nx,u._oy)){u.y=u._oy;}
    else if(!ctx.world.blocked(u._ox,ny)){u.x=u._ox;}
    else {u.x=u._ox; u.y=u._oy;}
  }
}
// ★★[T295 ② 2026-09-19] **군량이 모자라면 사기가 떨어진다** — 손잡이 `T295_RATION_MRL` (기본 **끔**).
//   ⓐ **값이 곧 손잡이다**(새 수 0): 손잡이에 적힌 수가 사기 항의 가중치다 — 값은 재민(랩 A/B 표 뒤).
//     미설정·0 이면 아래 항 자체가 안 돌아 사기 식은 **한 글자도 안 바뀐다**(비트 동일).
//   ⓑ **부족분은 호스트가 준다**: `ctx.sides[side].ration` = 그 편의 군량 충족도(1 = 넉넉 · 0 = 바닥).
//     미주입이면 1(무해) — 독립 실행(전투실험실·runBattleHeadless)은 종전 그대로다.
function _bcKnob(name){ const g=(typeof window!=='undefined')?window:null;
  if(g&&g[name]!==undefined&&g[name]!==null)return String(g[name]);
  if(typeof process!=='undefined'&&process.env&&process.env[name]!==undefined)return String(process.env[name]);
  return null; }
// ★★[T2027 2026-12-09 · 재민 판정 78 / 113 · PM 족보 1428] 싸움 식 두 손잡이 켬 기본 — 미설정 = 도적 켬 묶음 값(서버 · 브라우저 랩 같음) · `0` = 종전(끔 · 미설정 때 글자 그대로) · 그 밖 값 = 종전 읽기.
//   전쟁 교전에도 그대로 든다(싸움 식 정본 하나 · 판정 113 은 싸움 일반).
const _T2027_ON={T1462_MORALE:'self,nodesp,wound,nocommit,instant,breaknow', T1549_FIGHT_LEN:'k=0.45'};
function _t2027Knob(name){ const x=_bcKnob(name); if(x===null)return _T2027_ON[name]; if(x==='0')return null; return x; }
function rationMrlW(){ const x=_bcKnob('T295_RATION_MRL'); if(x===null)return 0; const n=parseFloat(x); return Number.isFinite(n)&&n>0?n:0; }
// ★★[T1462 2026-11-23 · ★재민 11-23 "도적이라고 다르면 안 돼.. 혹시 전투실험실도 문제가 있는 건 아니지..?"] **싸움의 사기 — 고를 수 있는 팔**(손잡이 `T1462_MORALE` · 끔 기본 · 끔 = 이 파일 바이트 같은 동작).
//   값 = 팔 이름을 쉼표로(브라우저 랩 `window.T1462_MORALE` · 서버 env) · 새 수 0 — 있는 항을 걷거나 세는 법을 고치는 것만:
//     self   ㉮ 곁 아군에 자기를 센다 — 수 우열 항의 제 편 = 곁 아군 + 1(1 대 1 = 0 · 분모 = 곁 몸 전부 그대로)
//     nodesp ㉯ 붙어 다치면 사기가 오르는 항(`M_KDESP` × 다친 몫 × 교전)을 걷는다
//     wound  ㉰ 다친 몫이 붙어 있어도 사기를 깎는다 — `M_KWOUND` × 다친 몫(종전 × (1 − 교전))
//     nochase ㉱ 달아나는 몸을 겨누지 않는다 — 적 고르기(`nearestEnemy`)가 궤주 중인 몸을 건너뛴다(이긴 편이 쫓아가 베지 않는다 · 자리를 지킨다)
//   ㉲ 진단에서 찾은 것(T1462 보고 §1 — 붙은 뒤 두 대 · 1초 안에 죽는데 사기는 1초 넘게 늦게 따라온다 · 꺾일 몫도 초당 몇 % 라 꺾이기 전에 죽는다):
//     nocommit 붙어 있으면 사기가 오르는 항(`M_KCOMMIT` × 교전)을 걷는다
//     instant  사기가 목표로 곧장 간다(종전 = 초당 `M_RATE` 몫으로 다가감)
//     breaknow 궤주 문턱 밑이면 그 걸음에 꺾인다(종전 = 초당 (문턱 − 사기) × `M_BREAKRATE` 몫의 확률)
//     norally  꺾인 몸이 싸움 중에 다시 돌아오지 않는다(종전 = 사기가 `M_RALLY` 위 + 곁 적 0 이면 다시 싸움에 든다)
//   판(싸움) 하나마다 한 번 읽어 `ctx._t1462` 에 둔다(판 중간에 안 바뀐다 · 랩은 판을 새로 열 때 고른다).
function _t1462Arms(ctx){ if(ctx._t1462)return ctx._t1462; const x=_t2027Knob('T1462_MORALE'); const S={}; if(x)for(const k of String(x).split(','))if(k)S[k.trim()]=true; return (ctx._t1462=S); }
//   붙기 전 사기 목표(만나는 순간 판단 — `sim/caravan-battle.js decide` 가 이 함수 하나를 읽는다 · 식을 따로 갖지 않는다):
//     곁 아군 fN · 보이는 적 eN · 편 칸 armyMrl — 교전 · 다친 몫 · 사상률 · 전염 · 대형 항은 0(아직 안 붙었다 · 길 위 행렬). 팔(self)은 손잡이 그대로.
function _t1462Odds(A,fN,eN){ return M_KODDS*((A.self?fN+1:fN)-eN)/(fN+eN+1); }   // 수 우열 항 — 싸움 안(`updateMorale`) · 붙기 전(`preMorale`)이 같은 한 줄(㉮ self 도 여기)
function preMorale(type,fN,eN,armyMrl){ const A=_t1462Arms({}); let t=(MRL0[type]||0.8)+_t1462Odds(A,fN,eN);
  if(armyMrl!=null&&armyMrl<1)t*=Math.max(0,armyMrl); return t<0?0:t>1?1:t; }
function updateMorale(ctx,dt){
  const _ratW=rationMrlW(); const _A=_t1462Arms(ctx);
  for(const u of ctx.units)u._rPrev=u.routing;
  const relA=ctx.sides.A.start?ctx.sides.A.dead/ctx.sides.A.start:0, relB=ctx.sides.B.start?ctx.sides.B.dead/ctx.sides.B.start:0;
  const ord=ctx.units.slice(); for(let i=ord.length-1;i>0;i--){const j=(ctx.rng()*(i+1))|0;const t=ord[i];ord[i]=ord[j];ord[j]=t;}
  for(const u of ord){if(u.hp<=0)continue;
    const bx=Math.floor(u.x/BK),by=Math.floor(u.y/BK); let fN=0,eN=0,rN=0,champ=0,dMin2=1e9;
    for(let ix=bx-1;ix<=bx+1;ix++)for(let iy=by-1;iy<=by+1;iy++){const c=ctx._grid.get(((ix+256)*8192)+(iy+256));if(!c)continue;
      for(const o of c){if(o===u||o.hp<=0)continue; if(o.side===u.side){fN++; if(o._rPrev)rN++; if(o.type==='champion')champ=1;} else {eN++; const dx=u.x-o.x,dy=u.y-o.y,dd=dx*dx+dy*dy; if(dd<dMin2)dMin2=dd;}}}
    const myRel=u.side==='A'?relA:relB, enRel=u.side==='A'?relB:relA;
    const commit=u.st==='melee'?1:(dMin2<COMMIT_D*COMMIT_D?1-Math.sqrt(dMin2)/COMMIT_D:0);
    const wound=1-u.hp/u.maxHp;
    let tgt=(MRL0[u.type]||0.8)+_t1462Odds(_A,fN,eN)-M_KCONTAG*rN+M_KCHAMP*champ+M_KRELCAS*(enRel-myRel)-M_KABS*myRel   // ★[T1462 ㉮] self = 제 편에 자기를 센다
      +(_A.nocommit?0:M_KCOMMIT*commit)-M_KWOUND*wound*(_A.wound?1:(1-commit))+(_A.nodesp?0:M_KDESP*wound*commit)   // ★[T1462 ㉰ wound · ㉯ nodesp · ㉲ nocommit]
      +(u.form==='wall'?0.30:u.form==='circle'?0.15:u.form==='open'?-0.08:0) - (u.broken?0.18:0);
    if(_ratW>0){ const _r=ctx.sides[u.side].ration; if(_r!=null&&_r<1) tgt-=_ratW*(1-Math.max(0,_r)); }   // ★[T295 ②] 굶은 편은 먼저 흔들린다(손잡이 켤 때만)
    { const _am=ctx.sides[u.side].armyMrl; if(_am!=null&&_am<1) tgt*=Math.max(0,_am); }   // ★[T1076] 원정 사기(0~1)가 목표를 누른다 — 호스트가 칸을 실을 때만(켬 · 랩 · 헤드리스는 칸 없음 = 무변)
    if(tgt<0)tgt=0;else if(tgt>1)tgt=1;
    if(_A.instant)u.mrl=tgt; else u.mrl+=(tgt-u.mrl)*Math.min(1,M_RATE*dt);   // ★[T1462 ㉲ instant]
    if(u.mrl<0)u.mrl=0;else if(u.mrl>1)u.mrl=1;
    if(u.pc){ u.routing=false; }   // ★[T1549] 손으로 모는 몸은 사람이 달아난다(사기는 보이기만 · pc 는 랩 손 판에만 선다 — 없으면 이 줄 무변)
    else if(!u.routing){ if(u.mrl<M_BREAK && (_A.breaknow || ctx.rng()<(M_BREAK-u.mrl)*M_BREAKRATE*dt))u.routing=true; }   // ★[T1462 ㉲ breaknow]
    else if(!_A.norally && u.mrl>M_RALLY && eN===0)u.routing=false;   // ★[T1462 ㉲ norally]
  }
}
// ★유닛 속도 추적(궁수 리드사격용) — 전투실험실 루프의 trackVel
function trackVel(ctx,dt){for(const u of ctx.units){if(u.hp<=0)continue;u._vx=((u.x-(u._px||u.x))/dt)||0;u._vy=((u.y-(u._py||u.y))/dt)||0;u._px=u.x;u._py=u.y;}}

// ═══════════ 인스턴스 편의 핸들 ═══════════
// _makeHandle(ctx) = 인스턴스 편의객체. step(dt)=trackVel+stepBattle 한 틱. getter/setter는 ctx에 위임.
// ★[T874 2026-10-23] 손잡이 `T874_BATTLE_FAST`(★T900 켬 기본 · `=0` 끔 = 종전 그대로) — 아래 리터럴의 접근자 열둘(`get units()` …)은
//   리터럴이 먼저 깐 칸 위에 덮여 핸들이 만들어지자마자 사전 모드다(V8 `AccessorsOverwritingNonLast`). 켬이면 같은 리터럴을 지은 뒤
//   같은 이름 · 같은 차례 · 같은 속성(열거 · 고칠 수 있음 · 읽기만)으로 빠른 꼴 핸들에 옮긴다(`_t874Handle`) — 접근자는 핸들마다 새 닫힘이 아니라
//   모두가 같이 쓰는 함수 하나(`this.ctx` 를 읽는다 · 핸들의 `ctx` 칸 = 같은 ctx)라 칸이 생길 때 같이 달려 사전으로 안 떨어진다. 메서드 넷 · step 은 같은 함수 그대로.
//   ★★[T900 2026-10-23] **켬 기본**(★PM 10-23 · T874 회부 1) — `!== '0'`(env · 브라우저 랩은 `window.T874_BATTLE_FAST`) · 되돌림 `=0`(= T900 전 바이트 · 끔 = 리터럴 그대로).
const _T874_HG={ get units(){return this.ctx.units;}, get arrows(){return this.ctx.arrows;}, get corpses(){return this.ctx.corpses;},
  get sides(){return this.ctx.sides;}, get world(){return this.ctx.world;},
  get result(){return this.ctx.result;}, get tick(){return this.ctx.tick;},
  get commander(){return this.ctx.commander;}, get cmdHeading(){return this.ctx.cmdHeading;},
  get terrain(){return this.ctx.terrain;}, get playerMode(){return this.ctx.playerMode;}, get keys(){return this.ctx.keys;} };
const _T874_HD=Object.getOwnPropertyNames(_T874_HG).map(k=>[k,Object.getOwnPropertyDescriptor(_T874_HG,k)]);
function _t874Handle(h0){
  const h={ctx:h0.ctx, step:h0.step};
  for(const [k,d] of _T874_HD)Object.defineProperty(h,k,d);
  h.setKeys=h0.setKeys; h.setCmdHeading=h0.setCmdHeading; h.setPlayerMode=h0.setPlayerMode; h.addUnits=h0.addUnits;
  return h;
}
function _makeHandle(ctx){
  const h0=_makeHandleLit(ctx);
  return _bcKnob('T874_BATTLE_FAST')!=='0'?_t874Handle(h0):h0;
}
function _makeHandleLit(ctx){
  return {
    ctx,
    step(dt){ trackVel(ctx,dt); stepBattle(ctx,dt); },
    // getter
    get units(){return ctx.units;}, get arrows(){return ctx.arrows;}, get corpses(){return ctx.corpses;},
    get sides(){return ctx.sides;}, get world(){return ctx.world;},
    get result(){return ctx.result;}, get tick(){return ctx.tick;},
    get commander(){return ctx.commander;}, get cmdHeading(){return ctx.cmdHeading;},
    get terrain(){return ctx.terrain;}, get playerMode(){return ctx.playerMode;}, get keys(){return ctx.keys;},
    // setter(ctx에)
    setKeys(k){ctx.keys=k||{};}, setCmdHeading(h){ctx.cmdHeading=h;}, setPlayerMode(v){ctx.playerMode=!!v;},
    // ★[제3자 참전 삽입 구조 — 사용자 지시 "중립 난입·원군을 언제든지 꽂을 수 있게"] addUnits(side, list, quality?):
    //   진행 중 전투에 유닛 증원. list=[{type,x,y,face?,agent?,cmd?}] 로컬좌표(0~130). 반환=투입 수.
    //   start·화살/돌 보급·챔프 플래그 동기(사상비·궤주 분모 정합). 결판 후(result)면 0. additive —
    //   이 API를 안 부르는 기존 전투는 비트 동일(골든마스터 무영향). '적대 인식'은 측 선택으로 표현:
    //   중립이 A를 공격하면 B측으로 투입(그 역도 동일) — 3진영 FFA는 battle-core 구조 확장(별도 설계).
    addUnits(side, list, quality){
      if((side!=='A'&&side!=='B')||!Array.isArray(list)||!list.length||ctx.result)return 0;
      const CL=v=>ctx.world?v:(v<0.5?0.5:(v>DEPLOY_W-0.5?DEPLOY_W-0.5:v));   // ★[T284] 존 좌표는 자르지 않는다
      const form=(ctx.sides[side]&&ctx.sides[side].form)||'line';
      let n=0;
      for(const it of list){ if(!it||!UNITS[it.type])continue;
        spawn(ctx,side,it.type,CL(+it.x),CL(+it.y),form,quality||null);
        const u=ctx.units[ctx.units.length-1];
        if(it.face!=null)u.face=+it.face;
        if(it.agent)u.agent=it.agent;
        if(it.cmd)u.cmd=true;
        ctx.sides[side].start++;
        if(it.type==='archer')ctx.sides[side].arrows=(ctx.sides[side].arrows||0)+ARROWS_PER;
        if(it.type==='slinger')ctx.sides[side].stones=(ctx.sides[side].stones||0)+STONES_PER;
        if(it.type==='champion')ctx.sides[side].hadChamp=true;
        n++;
      }
      return n;
    },
  };
}
// createBattle(spec,opts) — 독립 인스턴스 생성. opts.rng/origin/heading 적용 → buildArmies → 핸들.
//   ★ 맵 위 여러 전투 동시 구동의 토대: 각 호출이 독립 ctx(units/grid/cen/rng 전부 격리).
function createBattle(spec,opts){
  opts=opts||{};
  const ctx=createContext();
  if(opts.rng) ctx.rng=opts.rng;
  if(opts.origin){ ctx.origin.cx=opts.origin.cx||0; ctx.origin.cy=opts.origin.cy||0; }
  if(opts.heading!=null) ctx.heading=opts.heading;
  buildArmies(ctx,spec);
  return _makeHandle(ctx);
}

// ═══════════ 노출 (economy-engine이 window.EconEngine 노출하는 것과 동형) ═══════════
// ★ 전역 싱글톤 경로 = 단일 _defaultCtx 위임(전투실험실·기존 전쟁실험실 100% 보존).
//   기존 전역 API(buildArmies/stepBattle/…) 시그니처는 불변(ctx 없이) — 내부에서 _defaultCtx 주입.
//   인스턴스 경로는 createBattle/_makeHandle 또는 _-접두 raw(ctx 인자) 함수를 씀.
const _defaultCtx=createContext();
// ★ 전역 경로는 '살아있는' Math.random 을 매 호출 참조해야 함(전투실험실·전쟁실험실 하네스가
//   Math.random 을 재바인딩[시드 주입]하며, 레거시는 매 draw마다 Math.random() 직접 호출).
//   createContext의 rng:Math.random 은 생성 시점 참조를 캡처 → 재바인딩을 못 따라감(골든마스터 시드-오프셋 불일치).
//   _defaultCtx만 live indirection 으로 교체(인스턴스 ctx는 opts.rng 명시 캡처 유지 = 격리).
_defaultCtx.rng=()=>Math.random();
const BattleCore={
  // 상수
  UNITS, ARROWS_PER, STONES_PER, BREAK_P, MRL0, SIDE_COL, BK,
  M_BREAK, M_RALLY, M_RATE, M_KODDS, M_KCONTAG, M_KCHAMP, M_KRELCAS, M_KABS, preMorale,   // ★[T1462] 붙기 전 사기 목표
  M_KCOMMIT, M_KWOUND, M_KDESP, COMMIT_D, M_BREAKRATE,
  T1549_WIND, T1549_ARC, T1549_PARRY, T1549_PARRY_ARC, T1549_RT0, T1549_TURN0, T1549_VIEW, _t1549Arms, _t1549Rt, _t1549Beta, _t1549Eff, _t1549Strike, _t1549Pre, _t1549Start,   // ★[T1549] 싸움 길이 팔(하네스가 낱 함수를 부른다)
  SUP_ARROW, SUP_DEATH, SUP_R, FORM_SPD, FORM_KO, DEPLOY_W, DEPLOY_H,
  // ── 다중 인스턴스 API ──
  createContext, createBattle,
  // raw(ctx 인자) 함수 — 인스턴스 직접 구동/디버깅용
  _buildArmies:buildArmies, _stepBattle:stepBattle, _trackVel:trackVel, _updateMorale:updateMorale,
  _hurt:hurt, _shoot:shoot, _buildGrid:buildGrid, _nearestEnemy:nearestEnemy, _sep:sep,
  _spawn:spawn, _concealed:concealed, _treeBlocks:treeBlocks,
  _screened:screened, _frontBlocked:frontBlocked, _makeHandle, _judge:judge,
  // ── 전역 API: 단일 _defaultCtx 위임(시그니처 불변) ──
  // 지형
  concealed(u){return concealed(_defaultCtx,u);},
  treeBlocks(x1,y1,x2,y2){return treeBlocks(_defaultCtx,x1,y1,x2,y2);},
  // 시뮬
  spawn(side,type,x,y,form,quality){return spawn(_defaultCtx,side,type,x,y,form,quality);},
  stepBattle(dt){return stepBattle(_defaultCtx,dt);},
  updateMorale(dt){return updateMorale(_defaultCtx,dt);},
  hurt(target,dmg,fromX,fromY,kind,shBrk){return hurt(_defaultCtx,target,dmg,fromX,fromY,kind,shBrk);},
  shoot(u,e){return shoot(_defaultCtx,u,e);},
  buildGrid(){return buildGrid(_defaultCtx);},
  nearestEnemy(u,maxR,los){return nearestEnemy(_defaultCtx,u,maxR,los);},
  frontal, dist2, gkey,   // 상태 무참조 순수 함수(ctx 불필요)
  screened(u,tx,ty){return screened(_defaultCtx,u,tx,ty);},
  frontBlocked(u,e){return frontBlocked(_defaultCtx,u,e);},
  trackVel(dt){return trackVel(_defaultCtx,dt);},
  judge(){return judge(_defaultCtx);},   // ★[T1090] 판 결과(지형 어댑터를 단 독립 판 — 전투실험실)
  sep(u,dt){return sep(_defaultCtx,u,dt);},
  // 핵심 인터페이스
  buildArmies(spec){return buildArmies(_defaultCtx,spec);},
  // 상태 컨테이너 접근 (_defaultCtx 위임) — ★[T818 ②] 접근자 칸은 리터럴 밖(바로 아래 끝)에서 단다
  // 지휘 입력(전쟁실험실이 씀) — _defaultCtx에
  setKeys(k){_defaultCtx.keys=k||{};}, setPlayerMode(v){_defaultCtx.playerMode=!!v;}, setCmdHeading(h){_defaultCtx.cmdHeading=h;},
};
// ★[T818 ②] 접근자 14개를 리터럴 밖으로(T806 ② 꼴 — 리터럴 안 접근자 = 사전 모드 · 같은 이름 · 같은 몸통 · 열거 · 고칠 수 있음 · 값 무변 · 키 차례만 이 칸들이 끝으로)
for(const [k,g] of [['_defaultCtx',function(){return _defaultCtx;}],['units',function(){return _defaultCtx.units;}],['arrows',function(){return _defaultCtx.arrows;}],['corpses',function(){return _defaultCtx.corpses;}],['sides',function(){return _defaultCtx.sides;}],['_grid',function(){return _defaultCtx._grid;}],['_cen',function(){return _defaultCtx._cen;}],['tick',function(){return _defaultCtx.tick;}],['result',function(){return _defaultCtx.result;}],['commander',function(){return _defaultCtx.commander;}],['cmdHeading',function(){return _defaultCtx.cmdHeading;}],['keys',function(){return _defaultCtx.keys;}],['playerMode',function(){return _defaultCtx.playerMode;}],['terrain',function(){return _defaultCtx.terrain;}]])Object.defineProperty(BattleCore,k,{get:g,enumerable:true,configurable:true});
root.BattleCore=BattleCore;
if(typeof module!=='undefined'&&module.exports)module.exports=BattleCore;

})(typeof window!=='undefined'?window:globalThis);
