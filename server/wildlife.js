// =============================================================================
// server/wildlife.js — §4-4 마지막 조각: 마을실험실 '동물 AI 블록' 이식 (캐논 §4-4 "환산 계수 1, 그대로 복사")
//
// 구조(3부):
//   [A] 어댑터 심볼 — 블록이 참조하는 랩 전역(상수·TR·inG/idx/N·lifeGM·setPath)을 본체 등가물로 정의.
//       랩 상수 값은 마을실험실.html 원본과 동일(주석의 랩 라인 참조). 여기 값을 바꾸면 블록 거동이 랩과 갈라짐.
//   [B] 원본 블록 — 마을실험실.html의 '// ═══ 야생 몹 생태계' ~ 'const L_CLEAR=' 직전을 rebuild-huntlab.py와
//       동일한 앵커로 텍스트 추출해 그대로 삽입(무수정 — 원본 갱신 시 sim/rebuild-huntlab.py처럼 재추출).
//   [C] 본체 브리지 — zone.js와의 접합: 활성 청크 bbox=뷰(LOD), players/NPC→agents 프록시, 랩몹↔본체 mobs
//       (shadow) 동기, 피해 양방향(hurtNPC→damagePlayer / tryAttack·화살→onMobHit), 사망→spawnCorpse.
//
// ★시간 스케일(캐논 §1): 랩 1유닛 = 시계 1분 = 실전 1초. 본체 30Hz → updateMobs(s, 1/30)/틱 = 1유닛/초.
//   물리 상수(m/유닛)가 그대로 m/초가 됨 = 환산 계수 1. 예: 사슴 질주 spd5×2.6=13m/s=416px/s.
//   좌표: 랩 1셀=1m ↔ 본체 32px=1셀. 랩(셀) ↔ 본체(px) 변환은 ×32 한 곳(shadow 동기)뿐.
//
// ENABLE_WILDLIFE=0 → init/tick/onMobHit 전부 no-op (ENABLE_VILLAGES 패턴). 기본 켜짐.
// 1차 범위 밖(인계): NPC 사냥꾼의 실제 사냥(블록 내 job==='hunter'&&state==='work' 경로는 잠재 — 프록시가
//   state 'idle'이라 미발동), 핏자국(s._blood) 렌더, 🐗 밭 습격(s.crop 빈 Map — 본체 farmland 연결 시 활성),
//   도축·econ 연결(사냥 산출은 econ 추상이 담당), 도적 접점.
// =============================================================================
'use strict';

// ═══ [A] 어댑터 — 랩 전역 심볼 (값은 마을실험실.html 원본과 동일) ═══
const L_WALK = 2, L_MINDAY = 1440;                    // 랩 4254: 걷기 2m/유닛 · 하루 1440분
const L_DAWN = 0.25, L_DUSK = 0.833;                  // 랩 4256: 낮 06~20시 (f 0~1)
const NPC_MAXHP = 100, NPC_REST_IN = 60, NPC_DMG_BOAR = 30, NPC_DMG_WOLF = 25, NPC_DMG_TIGER = 65, NPC_MELEE_HP = 75; // 랩 4255 — 본체 PLAYER_MAX_HP=100과 1:1 스케일
const L_GAMEMAX = 100;                                // 랩 4358: 셀 서식한계 K (스폰 target 분모)
const L_QMIN = 0.25;                                  // 랩 4248: 작물 품질 하한 (🐗 습격 — 1차는 s.crop 빈 Map이라 미도달)
// ★★[T350 2026-09-22 · 주사위 0] 야생 생태의 굴림 **예순**을 **주입 자리 하나**로 모은다.
//   이 블록은 몹의 위치·결정·전투를 매 틱 움직인다 ⇒ 세계 자리다. 그런데 자리마다 씨를 짓는 것은
//   위험이 값보다 크다(한 줄짜리 밀집 코드 예순 자리). ⇒ `bandit-raid.js`·`predator-bandit.js` 가 쓰는
//   **그 꼴 그대로**(`host.rng`) 호스트가 흐름을 넣는다 — 존은 씨 뿌린 흐름을 넣고(주사위 0),
//   랩 하네스는 제가 갈아 끼운 `Math.random` 을 그대로 쓴다.
//   ⚠★이 꼴이라야 `test-hunt-vis` 가 산다 — 그 하네스는 **전역 `Math.random` 을 갈아** 세 판을 같은
//     난수열로 묶는다(줄 179). 여기서 제 흐름을 쥐면 그 조종간이 끊겨 픽스처가 다른 세계가 된다
//     (실측: 사냥 2마리 → 0마리). 주입 자리면 안 끊긴다.
let _rw = () => { throw new Error('wildlife: rng 미주입(init 전 호출)'); };
const setPath = () => {};                             // 랩 NPC 귀가 경로 — 본체 프록시엔 무의미(피해 반영은 [C]의 damagePlayer 브리지가 담당)
const { T761_CLOCKS: _T761C, lonPhaseOff } = require('./zone-config');   // ★[T761] 손잡이(기본 끔) · 시각 한 식
const _T761_MOB = !!(_T761C && _T761C.mob);
let lifeGM = 0;                                       // 게임분 — tick()이 본체 월드시계(worldPhase)에서 환산 주입(밤 경계 정렬 피스와이즈)
let NX = 0, NY = 0, N = 0;                            // 존 셀 그리드(px/32). N=max(NX,NY) — 블록은 도주 목표점 클램프에만 사용
const inG = (x, y) => x >= 0 && y >= 0 && x < NX && y < NY;
const idx = (x, y) => y * NX + x;
// TR: 지형 인터페이스 — 블록 사용면: TR.terrain.isBlocked(셀) / TR.rock[idx] / TR.forest[idx].
//   본체 terrain(물+바위 isTerrainBlockedLocal, 바위 isRockCellLocal, 숲 getForestMultiplier>1.5)을
//   셀 단위 Uint8Array(0/1) 격자로 노출 — 활성 청크 스캔이 eager 채움(플레인 인덱싱 = LoS 샘플링 고속).
const TR = { rock: null, forest: null, terrain: { isBlocked: () => true } };

// ═══ [B] 원본 블록 — 마을실험실.html '// ═══ 야생 몹 생태계' ~ 'const L_CLEAR=' 직전 (텍스트 추출, 무수정) ═══
// ═══ 야생 몹 생태계(in-view 엔티티, LOD) — gameRich 밀도서 spawn. ★필드가 진실: 실제 gameRich 고갈은 lifeDayAll(L_HUNT)만(사냥꾼·늑대 포식은 연출 — 이중집계 X). 뷰 밖=몹 없음(필드만). ═══
// 설계(싸고 똑똑하게): ①종 스탯+성격(MOB_DEF; brave=호전성, 개체별 tmp 편차) ②무리=스폰 gid 단위 집계 O(n)(동종 전수 스캔 O(n²) 대체)+먹이 웨이포인트 순회(무리가 함께 '이동')
//   ③위협 통합 인지(NPC·포식자 — 나중에 플레이어는 act 배열에 push만 하면 전 종이 반응) ④패닉 전파(무리원 도주→떼 스탬피드) ⑤도주=숲 엄폐각 선택+부상·탈진 감속(추격사냥 성립)
//   ⑥포식: 늑대 팩(굶주림 주기→잠행→요격 추격→사체 공유·평소 빈둥) + 🐯희귀 단독(사람 3+ 몰이만 회피) ⑦🐗밤 밭 습격(작물 품질 소폭 실피해, 야간 상한)
//   ⑧NPC 개별 hp(hurtNPC): 맹수 피해→hp<60 요양(노동 손실)·치사 가능(reapDead=진짜 인구감소) ⑨위험이 가격이 됨: 부상·사망→econ._huntRisk EMA→엔진 hunter 한계가치 할인(직업선택 기회비용) — 위험한 숲은 사냥꾼이 줄고, 호환 나면 마을이 한동안 사냥 기피
const MOB_DEF={   // hp·atk·spd(m/게임분)·flee/alert(도주·경계 반경 m)·brave(0겁쟁이~1호전)·grp(스폰 무리)·pred(0초식·1중형·2최상위)·r(표시 크기)
  // ★스케일: 1셀=1m. 반경은 실제 야생 도주거리(사슴 50~100m 등)의 ~1/4 압축 — 완전 실측이면 맵(400m)·마을~숲 거리상 전 개체 영구 도주. 종간 서열은 보존(토끼<사슴 겁, 멧돼지 최대담, 늑대 탐지≫활). 신체 접촉·분리(1~2m)는 실척 그대로.
  '🦌':{hp:3, atk:0, spd:5, flee:50, alert:110,brave:0,   grp:[3,7], pred:0, col:'#cd9b63', r:1,    slp:[0.92,0.17]},   // ★1셀=1m 실축: 도주 개시 ~50m·경계 ~110m(실측 흰꼬리사슴 경계권). 한밤(22~04시) 숲 취침
  '🐇':{hp:1, atk:0, spd:5.5, flee:8,  alert:20, brave:0,   grp:[2,4], pred:0, col:'#d8d0c0', r:0.62, slp:[0.95,0.21], zig:1},   // 실축: 은신(crypsis) 의존 — 8m까지 웅크리고 버티다 발밑에서 튐(실제 토끼)
  '🐗':{hp:6, atk:2, spd:4.2, flee:12, alert:45, brave:0.7, grp:[1,3], pred:0, col:'#5a4636', r:1.12, slp:[0.42,0.67], raid:1},  // 실축: 12m까지 버팀→돌진 반격(저돌). 야행성: 낮잠 10~16시, 밤 밭 습격
  '🐺':{hp:4, atk:2, spd:5.5,flee:25, alert:120,brave:0.5, grp:[3,5], pred:1, col:'#8a92a0', r:0.95, slp:[0.46,0.71]},          // 실축: 먹잇감 탐지 ~120m(후각), 사람은 25m서 회피. 팩 요격·사체 공유
  '🐯':{hp:14,atk:5, spd:5.5,flee:8,  alert:120,brave:1,   grp:[1,1], pred:2, col:'#d98f3a', r:1.45, slp:[0.4,0.71]}};          // 실축: 최상위 단독 야행성, 탐지 ~120m. 사람 3+ 몰이만 회피
const MOB_CAP=50, MOB_DENS=0.02, MOB_SEP_R=1.3, MOB_SEP_F=0.45, MOB_COH=0.9, MOB_ALI=0.6, MOB_WPT=0.7, MOB_TURN=0.25;   // 분리·응집·정렬·무리 웨이포인트 조향 가중치
// ★밀도 고증: 한국 산림 대형 포유류 ~10~20마리/km²(고라니·멧돼지 합산 수준) → 이 맵은 거리 4× 압축(면적 16×)이라 '보이는 재미' 보정 포함 셀당 ~0.01(숲 100칸에 1마리꼴)이 상한선.
//   DENS 0.02 = vg(서식지 풍부도 합)/100 × 0.02 → 마을 권역 ~20-30마리, 줌인 화면 5~15마리. 이전(DENS 1.2·CAP 70)은 셀당 0.35 — 압축 감안해도 ~30배 과밀이었음.
const MOB_WILD_R=250, MOB_WILD_RICH=60, MOB_AV0=100, MOB_AV1=225;   // ★서식 밴드 60~180→100~250(§3b 거리 압축 확정값)·미개척 숲 기본 풍부도·인가 회피 램프(AV0 100m 안≈0 → 225m+ 자유, 램프 비율은 구 60→160과 동일 83%) — 취락 주변 야생 공백(고증) + 사냥터는 숲 가장자리 너머
const MOB_CATCH_R=2, MOB_HUNT_R=22, MOB_SNEAK_IN=55, MOB_STILL=3, MOB_ARROW_V=50, MOB_PREY=['🦌','🦌','🦌','🐗','🐇','🐇'];   // 사냥꾼: 근접타 2m(창·방심 급소×3)+활 22m(방심 사격 창 성립). ARROW_V=화살 실속도 m/게임분(실전 60×에서 화면 50m/s — 20m 비행 0.4초, 피해는 착탄 시). PREY=초식 스폰 가중치
const MOB_WOLF_P=0.0012, MOB_TIG_P=0.00018;   // 포식자 출현율/게임분(부재 시) — 늑대팩 ~1.2일, 호랑이 ~7일 간격(이벤트성)
function _mobView(){const v=(typeof view!=='undefined')?view:{z:1,ox:0,oy:0},c=(typeof CELL!=='undefined')?CELL:1.9;   // 현재 카메라 가시 셀범위(+여백) = 몹 존재 구간(LOD)
  return {x0:Math.max(0,Math.floor(-v.ox/v.z/c)-2),x1:Math.min(N,Math.ceil((760-v.ox)/v.z/c)+2),y0:Math.max(0,Math.floor(-v.oy/v.z/c)-2),y1:Math.min(N,Math.ceil((760-v.oy)/v.z/c)+2)};}
function reapDead(s){if(!s._anyDead)return;s._anyDead=0;   // ★사망 처리: agent 제거 + econ.npcs 하나 제거(진짜 인구감소 — 리싱크 부활 방지). 인구 0 마을은 lifeDayAll이 소멸시킴.
  for(let i=s.agents.length-1;i>=0;i--){const a=s.agents[i];if(!a._dead)continue;s.agents.splice(i,1);
    if(s.econ&&s.econ.npcs&&s.econ.npcs.length){let k=-1;for(let j=0;j<s.econ.npcs.length;j++)if(s.econ.npcs[j].currentJob===a.job){k=j;break;}if(k<0)k=(_rw()*s.econ.npcs.length)|0;const _rd=s.econ.npcs.splice(k,1)[0];if(s.econ.counts&&_rd&&_rd.currentJob)s.econ.counts[_rd.currentJob]=Math.max(0,(s.econ.counts[_rd.currentJob]||0)-1);s.econ._wildDeadTot=(s.econ._wildDeadTot||0)+1;}   /* ★[T1315] 야생에 죽은 사람 누계 — 서버 몸 꼬리표(`_bxObserve`)가 읽는다 · 세계 무변 */ /* ★[T1432 · T1414 회부 2] 직업 수 줄(랩 T311 그 식 — 서버 상태엔 econ 칸이 없어 잠든 줄 · 깨어나도 counts 가 남지 않게) */   // 같은 직업 우선 제거(직업분포 유지)
    s._deaths=(s._deaths||0)+1;}
  if(s.econ)s.pop=s.econ.npcs.length;}
const HSK_W=a=>{const n=a._esk||a;return Math.min(10,n.skills?(n.skills.archery||0):(a._hsk||0));};   /* ★활 숙련(사격): 명중·시위. 마을=연결된 econ NPC(_esk), 랩=_hsk */
const HSK_F=a=>{const n=a._esk||a;return Math.min(10,n.skills?(n.skills.hunting||0):(a._hsk||0));};   /* ★사냥 숙련(야외기술): 잠행·추적·도살·수율 */
const goCharge=(m2,t2)=>{if(!m2||m2.hp<=0||m2.st==='dead')return;m2.tgt=t2;m2.pause=0;/*★돌진도 pause 소거*/if(t2&&t2.job!==undefined){t2._dvM=m2;t2._dvS=0;}
  if(m2.type==='🐗'){m2.st='huff';m2.hf=2.4;}else{m2.st='charge';m2.chg=28;}};   /* ★돌진 진입 공통: 🐗=발구르기 텔레그래프 1.2분(읽고 피할 기회), 그 외 즉발. 표적 사냥꾼에겐 회피 신호(_dvM) */
const losRk=(x1,y1,x2,y2)=>{if(!TR.rock)return false;const d9=Math.hypot(x2-x1,y2-y1),n9=Math.ceil(d9);for(let i9=1;i9<n9;i9++){const t9=i9/n9,xx=Math.floor(x1+(x2-x1)*t9),yy=Math.floor(y1+(y2-y1)*t9);if(inG(xx,yy)&&TR.rock[idx(xx,yy)])return true;}return false;};   /* ★시야(LoS): 바위=차단. 셀 샘플링 — 60m 캡 통과 쌍에만 호출(만 명 벤치 +0.3ms 이내) */
const losFT=(x1,y1,x2,y2)=>{if(!TR.forest)return 0;const d9=Math.hypot(x2-x1,y2-y1),n9=Math.ceil(d9/2);let f9=0;for(let i9=1;i9<n9;i9++){const t9=i9/n9,xx=Math.floor(x1+(x2-x1)*t9),yy=Math.floor(y1+(y2-y1)*t9);if(inG(xx,yy)&&TR.forest[idx(xx,yy)])f9++;}return f9*2;};   /* ★숲 시야 감쇠용: 시선이 통과하는 숲 미터(나무 개별 콜라이더 대신 밀도 통계 — 1m 셀에서 AI 결과는 '숲 몇 m 통과'만이 결정. 본체는 per-tree 유지, §9 하단) */
function nextBlood(s,a,tgt){if(a._bkT!==tgt){a._bkT=tgt;a._bk=0;}if(!s._blood||!s._blood.length)return null;   // ★핏자국 추적: 내 표적의 핏방울 중 아직 안 밟은 가장 오래된 것 — 사슴이 지난 경로를 그대로 밟아감(전지적 직진 금지)
  for(;;){let bt=null,bk=1e18;for(const b of s._blood){if(b.o!==tgt||b.k<=(a._bk||0))continue;if(b.k<bk){bk=b.k;bt=b;}}
    if(!bt)return null;if(Math.hypot(bt.x-a.px,bt.y-a.py)<2+HSK_F(a)*0.15){a._bk=bt.k;continue;}return bt;}}   /* ★추적 숙련: 핏방울 포착 반경 레벨0 2m→레벨10 3.5m — 능숙한 추적자는 자국을 덜 놓치고 빠르게 잇는다 */
const _sgC=[],_sgCmp=(a,b)=>a-b,_sgN={m:0,p:0};   // ★[T1429 ③] 분리 이웃 후보(빌려 쓰는 배열 하나 · updateMobs 는 다시 들어오지 않는다)
function updateMobs(s,step){
  if(!s.gameRich||!s.forestCells||!s.agents)return; if(!s.mobs)s.mobs=[]; if(!s._wp)s._wp=new Map();
  const vr=_mobView(),inV=(x,y)=>x>=vr.x0&&x<vr.x1&&y>=vr.y0&&y<vr.y1,dt=Math.min(8,step||1);
  const f=(typeof lifeGM!=='undefined')?(lifeGM%L_MINDAY)/L_MINDAY:0.5,night=f<L_DAWN||f>=L_DUSK; if(!night)s._raidQ=0;   // 밤 판정(🐗 밭 습격 시간대) · 주간엔 야간 피해 상한 리셋
  s.mobs=s.mobs.filter(m=>{const ok=m.st==='hide'||((m.hp>0||(m.st==='dead'&&(m.rot-=dt)>0))&&inV(m.px,m.py));if(!ok)m.rot=-1;return ok;});   /* ★굴속(hide·px=-99)은 뷰밖 정리 예외 — 개체수 집계 유지로 리스폰 억제(굴 셔틀 봉인) */   // despawn: 뷰밖·소멸(사체는 썩을 때까지 잔존. 제거 시 rot=-1 → 늘어진 참조 안전)
  const hall0=s.V&&(s.V.hall||s.V.center);
  if(!s._wild){const me=s.center||(s.V&&s.V.center),cs=(typeof VILS!=='undefined'&&VILS.length)?VILS.map(v3=>v3.center).filter(Boolean):[];   // ★몹 서식지 = 사냥터 밴드(huntCells)와 동일 실체(마을 안 하드 제외) — 개체만 보로노이(최근접 마을 권역)로 이웃과 중복 방지(gameRich 장부 겹침은 공유 사냥터로 허용)
    const src=(s.huntCells&&s.huntCells.length)?s.huntCells:s.forestCells;
    s._wild=src.filter(c=>{if(!me)return true;const d2=(c.cx-me.cx)*(c.cx-me.cx)+(c.cy-me.cy)*(c.cy-me.cy);
      for(const c3 of cs){if(!c3||(c3.cx===me.cx&&c3.cy===me.cy))continue;if((c.cx-c3.cx)*(c.cx-c3.cx)+(c.cy-c3.cy)*(c.cy-c3.cy)<d2)return false;}return true;});
    if(!s._wild.length)s._wild=src.slice();}   // 폴백(전부 이웃 권역이면 그냥 사용)
  const _vfs=vr.x0+'|'+vr.x1+'|'+vr.y0+'|'+vr.y1+'|'+s.day+'|'+s.gameRich.size;   // ★뷰내 서식지 캐시: 뷰·날짜·벌채 변화 때만 재구축(매 프레임 O(숲셀) 스캔 제거)
  if(s._vfSig!==_vfs){s._vfSig=_vfs;let v2=0;const vf=[];for(const c of s._wild){if(!inV(c.cx,c.cy)||!TR.forest[idx(c.cx,c.cy)])continue;c.r=s.gameRich.get(c.cx+','+c.cy)||MOB_WILD_RICH;v2+=c.r;vf.push(c);}s._vf=vf;s._vfVg=v2;}   // 벌채 셀 제외. 노동권=실측 gameRich(남획 반영), 그 밖 야생=기본 풍부도
  const visForest=s._vf,vg=s._vfVg;
  const dfOf=(x,y,ty)=>{const d=hall0?Math.hypot(x-hall0.cx,y-hall0.cy):999,f0=Math.max(0,Math.min(1,(d-MOB_AV0)/(MOB_AV1-MOB_AV0)));return ty==='🐗'?(1-Math.abs(f0-0.25)*0.8):f0;};   // ★인가 회피 계수: 사람 소리·발자국·개 — 영토 안≈0, 85m+ 자유. 멧돼지는 뒷산 선호(피크 f0=0.25≈51m, 경계선 0.8·깊은 숲 0.4): 경작지 주변 서식밀도가 높은 상리공생종(고증)이되 무리 궤도가 40m 선을 넘나들지 않게 피크를 살짝 바깥으로
  const target=Math.min(MOB_CAP,Math.max(visForest.length>0?5:0,Math.round(vg/L_GAMEMAX*MOB_DENS)));   // ★초식 마릿수 = 총 개체수 비례(밀도) + 서식지 있으면 최소 5(항상 보이게)
  const W=s.V&&s.V.walls,hall=s.V&&(s.V.hall||s.V.center);   // 건물벽 Set + 마을 중심(포식자 회피 기준)
  const canWalk=(x,y)=>inG(x,y)&&!(typeof TR!=='undefined'&&TR.terrain&&TR.terrain.isBlocked(x,y))&&!(W&&W.has(x+','+y));   // ★물(다리 제외)·바위 + 건물벽 통과 불가 — NPC 경로와 동일 판정(TR.terrain.isBlocked). 구 TR.isBlocked 오참조로 강을 헤엄치던 버그 수정
  const kill=t=>{s._kAll=(s._kAll||0)+1;t.hp=0;t.st='dead';t.rot=52+_rw()*36;t.tgt=null;t.raidK=null;};/*랩단독 계측*/   // 사체화 — 늑대 먹이·서서히 소멸
  const hurtNPC=(a,dmg,tag)=>{if(!a||a.state==='trading'||!a.home)return;if(a.hp===undefined)a.hp=NPC_MAXHP;a.hp-=dmg*(1-0.35*Math.min(1,a._arm||0));a.action=tag;/*★가죽 갑옷=부상 경감(장비율×35%): 갑옷 재고→사냥꾼 보호→부상↓→huntRisk 학습이 자동으로 사냥 기회비용을 낮춤 — 가죽 수요의 자기 강화 순환(§9)*/   // ★NPC 피해: hp<=0 사망(인구손실), hp<60 요양 귀가. 교역 중 면제(짐 보호)
    if(a.job==='hunter')s._hEvD=(s._hEvD||0)+2;   // ★위험 학습(→직업선택 기회비용): 사냥꾼 부상=이틀치 손실 가중
    if(a.hp<=0){a.hp=0;a._dead=1;s._anyDead=1;s._hDeadN=(s._hDeadN||0)+(a.job==='hunter'?1:0);
      if(a.job==='hunter'&&s.econ)s.econ._huntRisk=Math.min(0.6,(s.econ._huntRisk===undefined?0.08:s.econ._huntRisk)+0.18);}   // 호환 사망 충격: 마을의 위험 인식 즉시 점프(EMA가 서서히 잊음)
    else{a.target=null;if(a.hp<NPC_REST_IN){a.rest=1;a.state='toHome';setPath(a,a.home.cx,a.home.cy);}s._inj=(s._inj||0)+1;}};
  let preyN=0,wolfN=0,tigN=0; const preds=[],preyL=[],carc=[];
  for(const m of s.mobs){if(m.st==='dead'){carc.push(m);continue;}const D=MOB_DEF[m.type];if(!D.pred){preyN++;preyL.push(m);}else{preds.push(m);if(D.pred===1)wolfN++;else tigN++;}}
  s._gid=s._gid||1;
  const spawnGrp=(type,n,cell)=>{const gid=s._gid++,D=MOB_DEF[type];let sp=0;   // ★무리 스폰(같은 gid) — tmp=개체 성격 편차(겁 많은/대담한 개체), flk=팩 측면 오프셋
    for(let g=0;g<n;g++){const px=cell.cx+0.5+(_rw()-0.5)*8,py=cell.cy+0.5+(_rw()-0.5)*8;
      if(canWalk(Math.floor(px),Math.floor(py))){s.mobs.push({px,py,type,gid,hp:D.hp,tmp:0.72+_rw()*0.56,stam:1,hun:_rw()*0.4,ang:_rw()*6.283,pause:0,cd:0,fcd:0,cvo:0,cvt:0,flk:(g%3-1)*0.55,st:D.pred?'prowl':'graze'});sp++;}}
    return sp;};
  let _sg=0;
  while(preyN<target&&visForest.length&&_sg++<80){const t=MOB_PREY[(_rw()*MOB_PREY.length)|0],D=MOB_DEF[t];
    let c=null,bs=-1;for(let t2=0;t2<6;t2++){const cc=visForest[(_rw()*visForest.length)|0];if(!cc)break;   // ★스폰 셀 = 표본 6 중 풍부도×인가회피 가중 최고 — 마을 근처(영토+완충)엔 거의 안 생기고 먼 숲에 골고루(멧돼지는 예외적으로 근접 허용)
      const sc=(cc.r||MOB_WILD_RICH)*(0.06+0.94*dfOf(cc.cx,cc.cy,t))*(0.5+_rw());if(sc>bs){bs=sc;c=cc;}}
    if(!c)break;preyN+=spawnGrp(t,D.grp[0]+((_rw()*(D.grp[1]-D.grp[0]+1))|0),c);}
  if(preyN>target+4)for(let k=0,i=(_rw()*s.mobs.length)|0;k<s.mobs.length&&preyN>target+4;k++){const j=(i+k)%s.mobs.length,m=s.mobs[j];if(m&&m.st!=='dead'&&m.st!=='hide'&&!MOB_DEF[m.type].pred){s.mobs.splice(j,1);preyN--;}   /* ★hide는 정리 금지(굴속 대기) */}   // 초과분 이탈(초식만)
  if(visForest.length&&preyN>=10){const far=()=>{let bc=null,bd2=-1;for(let t2=0;t2<10;t2++){const c=visForest[(_rw()*visForest.length)|0];const d=hall?Math.hypot(c.cx-hall.cx,c.cy-hall.cy):999;if(d>70)return c;if(d>bd2){bd2=d;bc=c;}}return bc;};   // ★포식자 스폰: 마을서 45m+ 숲(없으면 표본 중 최원거리 — 작은 숲에서도 출현 보장)
    if(!wolfN&&_rw()<MOB_WOLF_P*dt){const c=far();if(c)spawnGrp('🐺',3+((_rw()*3)|0),c);}
    if(!tigN&&preyN>=14&&_rw()<MOB_TIG_P*dt){const c=far();if(c)spawnGrp('🐯',1,c);}}
  if(!s.mobs.length)return;   // 몹 0(뷰 밖 마을 등) → 그리드 구축 생략
  s._raidCd=(s._raidCd||0)-dt;   // 🐗 밭 전수스캔 스로틀 타이머(마을당)
  const BK=64,gkey=(x,y)=>((x/BK)|0)*4096+((y/BK)|0);   // ★공간 해시(버킷 64m): 3×3 조회가 반경 ≥64m 보장 — 사람 소음 인지 상한 60m(숲 차폐, 실축) 커버. 수천~만 NPC에도 몹당 비용 일정
  const agrid=new Map();for(const a of s.agents){if(a.state==='home')continue;const k=gkey(a.px,a.py),l=agrid.get(k);l?l.push(a):agrid.set(k,[a]);}   // 활동 NPC=위협원. ★플레이어를 붙일 땐 여기(agrid)에 같이 넣으면 전 종이 즉시 반응(범용 위협 인터페이스)
  const nearIn=(grid,x,y,cb)=>{const bx=(x/BK)|0,by=(y/BK)|0;for(let ix=bx-1;ix<=bx+1;ix++)for(let iy=by-1;iy<=by+1;iy++){const l=grid.get(ix*4096+iy);if(l)for(const o of l)cb(o);}};
  const G=new Map();   // ★무리 집계(gid 단위, 한 패스 O(n)): 중심·평균방향·패닉 수 — 이전 동종 전수 스캔 O(n²) 대체
  for(const m of s.mobs){if(m.st==='dead')continue;let g=G.get(m.gid);if(!g){g={n:0,cx:0,cy:0,ax:0,ay:0,pn:0,px:0,py:0,pred:MOB_DEF[m.type].pred,ty:m.type};G.set(m.gid,g);}
    g.n++;g.cx+=m.px;g.cy+=m.py;g.ax+=Math.cos(m.ang);g.ay+=Math.sin(m.ang);
    if(m.st==='flee'||m.st==='charge'||m.fcd>0){g.pn++;g.px+=Math.cos(m.ang);g.py+=Math.sin(m.ang);}}   // 패닉 멤버 수+평균 도주방향(스탬피드 전파용)
  for(const[gid,g]of G){g.cx/=g.n;g.cy/=g.n;   // ★무리 웨이포인트: 먹이 많은 숲 셀을 골라 무리 단위로 회유(제자리 배회 대신 '이동하는 떼') — 포식자는 마을서 먼 곳 가산
    let wp=s._wp.get(gid);
    if(!wp||(wp.t-=dt)<=0||(Math.abs(wp.x-g.cx)+Math.abs(wp.y-g.cy))<5){let best=null,bs=-1e9;
      for(let t2=0;t2<8;t2++){const c=visForest[(_rw()*visForest.length)|0];if(!c)break;const d=Math.hypot(c.cx-g.cx,c.cy-g.cy);if(d>60||d<10)continue;   // 이주 구간 10~60m(실축 일일 이동의 일부)
        let sc=(c.r||MOB_WILD_RICH)*(g.pred?1:(0.25+0.75*dfOf(c.cx,c.cy,g.ty)))-d*0.15;if(g.pred&&hall)sc+=Math.min(80,Math.hypot(c.cx-hall.cx,c.cy-hall.cy))*0.3;   // ★초식 웨이포인트도 인가 회피 — 무리가 마을 쪽으로 회유해 오지 않음(먹이가 아무리 좋아도 감가)
        if(sc>bs){bs=sc;best=c;}}
      wp={x:best?best.cx:g.cx,y:best?best.cy:g.cy,t:60+_rw()*90};s._wp.set(gid,wp);}   // 한자리 오래 머묾(잦은 이주 방지)
    g.wp=wp;}
  if(s._wp.size>G.size+24)for(const k of s._wp.keys())if(!G.has(k))s._wp.delete(k);   // 사라진 무리 웨이포인트 청소
  const SG=MOB_SEP_R,sgk=(x,y)=>(Math.floor(x/SG)+1048576)*2097152+(Math.floor(y/SG)+1048576),sgrid=new Map();for(let i=0;i<s.mobs.length;i++){const o=s.mobs[i],k=sgk(o.px,o.py);o._si=i;o._sk=k;const l=sgrid.get(k);l?l.push(i):sgrid.set(k,[i]);}   /*★[T1429 ③] 분리 이웃 격자(칸 = 분리 반경) — 몸 줄 번호를 칸에. 고리 안에서 자리를 바꾸는 것은 그 몸 자신뿐이라 다음 몸 차례 첫머리에서 앞 몸의 칸만 고치면 격자가 늘 지금 자리다*/
  let sgPrev=null;const sgFix=(o)=>{const k=sgk(o.px,o.py);if(k===o._sk)return;const l=sgrid.get(o._sk);if(l){const j=l.indexOf(o._si);if(j>=0)l.splice(j,1);}o._sk=k;const l2=sgrid.get(k);l2?l2.push(o._si):sgrid.set(k,[o._si]);};
  for(const m of s.mobs){ if(sgPrev)sgFix(sgPrev);sgPrev=m; if(m.st==='dead')continue;
    if(m.st==='hide'){if((m._hid-=dt)<=0){m.st='alert';m.fcd=0;m.px=m._den.x;m.py=m._den.y;m.pause=6;}continue;}   // ★🐇 굴속: 개체수 집계엔 포함(리스폰 억제=진짜 '기회 상실'), 25~50분 뒤 굴에서 재등장
    const D=MOB_DEF[m.type],g=G.get(m.gid)||{n:1,cx:m.px,cy:m.py,ax:0,ay:0,pn:0,px:0,py:0},wnd=(0.55+0.45*(m.hp/D.hp))*(1-(m.bld||0));   // wnd=부상 감속 × ★출혈 피로(1-bld): 화살 박힌 채 달릴수록 점점 느려짐(이동 거리 비례 누적, 최대 절반) → 핏자국 추적·지구력 사냥이 성립
    m.cd-=dt;m.fcd-=dt;m.cvt-=dt;m._mv=0;
    const move=(vx,vy)=>{const k=Math.min(1,dt*(1.3/(D.r||1)));/*유닛 통일: dt 계수 ÷2*/   // ★유한 가속(Reynolds steering): 원하는 스텝을 향해 '기울어져 감' — 급출발·급정지·순간 반전(무한 가속) 제거. 몸집(r) 클수록 관성↑
      m._vx=(m._vx||0)+(vx-(m._vx||0))*k;m._vy=(m._vy||0)+(vy-(m._vy||0))*k;
      const nx=m.px+m._vx,ny=m.py+m._vy;
      if(canWalk(Math.floor(nx),Math.floor(ny))&&!(_t1416Path&&_t1416Cross(m.px,m.py,nx,ny))){m.px=nx;m.py=ny;m._mv=1;   /*★[T1416 ③] 벽 켬 판 걸음만 — 지나는 칸도(한 걸음 13 m 가 집채를 건너뛰지 않게 · 막히면 블록 옆걸음 대안이 선다)*/
        const dd2=Math.hypot(m._vx,m._vy);m._spd=dd2/Math.max(0.05,dt);m._gp=(m._gp||0)+m._spd*dt*1.9;   // 실속도·보행 위상(렌더의 바운스·기울임·몸늘임에 사용)
        if(Math.abs(m._vx)>0.02)m._fc=m._vx>0?1:-1;   // 바라보는 방향(좌우) — 데드밴드로 파닥임 방지
        if(m.hp<D.hp){m.bld=Math.min(0.5,(m.bld||0)+dd2*0.00125);   // ★출혈: 부상 상태 이동 거리만큼 피로 누적(서 있으면 악화 정지 — 응혈)
          if((m._bdd=(m._bdd||0)+dd2)>2.2){m._bdd=0;(s._blood=s._blood||[]).push({x:m.px,y:m.py,t:90,o:m,k:(s._bq=(s._bq||0)+1)});if(s._blood.length>400)s._blood.shift();}}   // ★핏자국: ~1.4m마다 핏방울(45분)
        return true;}return false;};
    const slpW=D.slp?(D.slp[0]<D.slp[1]?(f>=D.slp[0]&&f<D.slp[1]):(f>=D.slp[0]||f<D.slp[1])):false;   // 종별 취침 시간대(사슴·토끼=한밤, 멧돼지·늑대·호랑이=낮잠) ※지각 앞 호이스트(절대 근접 감지가 참조)
    let thr=null,thrA=null,td2=1e18;   // ── 위협 인지(가중 거리: 포식자는 더 무섭게 느낌) — 초식: NPC+포식자 / 늑대: NPC+호랑이 / 호랑이: 사람을 덜 겁냄
    const seen=(o,w,isA)=>{const dx=m.px-o.px,dy=m.py-o.py,d2=(dx*dx+dy*dy)*w*w;if(d2<td2){td2=d2;thr=o;thrA=isA?o:null;}};   // 제곱거리 비교(후보당 sqrt 없음 — 밀집 버킷에서도 쌈)
    {const wA=D.pred===2?1.6:1;nearIn(agrid,m.px,m.py,a=>{const ddx=a.px-m.px,ddy=a.py-m.py,_r2=ddx*ddx+ddy*ddy;if(_r2>3600)return;   // ★사람 소음 인지 상한 60m
      if(losRk(a.px,a.py,m.px,m.py))return;   /* ★바위 너머는 못 봄·못 들음(협곡·산 차폐) */
      if(_r2<(slpW?6.25*m.tmp*m.tmp:36)){seen(a,0.2,true);return;}/*랩단독 ★취침 기상 반경=개체 성격(1.75~3m): 예민한 놈(tmp>1.04)은 창 리치(2.6) 밖에서 깨서 스니크 킬 실패 — 자는 놈 찌르기가 무조건 성공(최적 전략화)하지 않게*//*랩단독 ★취침도 발밑 2.5m에선 깬다(종전 완전면제 → 밤 창 학살이 주력화: 킬 198/209가 근접. 스니크 킬은 드문 보상으로)*/   // ★절대 근접 감지 6m: 발소리·지면 진동은 은신 무관(crypsis는 시각 은폐일 뿐) — 잠행 2m 근접타 '토끼 양식장' 봉인. 취침 중 예외=밤 급소 사냥 유지
      seen(a,wA*(a.job==='hunter'?(a.sneak?5.5+HSK_F(a)*0.35:((a._sp2||0)>3?0.8:(a._hold?2:1.2))):1),true);});}   /*랩단독 ★소음=실속도 기준: 달리기(>6/u)만 시끄러움(0.8) — 종전 라벨(추적) 기준은 조깅·자국 밟기까지 전부 시끄러워 부상 링(97m)을 재발동시켰음*/   /* ★조준 정지 자세(_hold)=평보보다 조용(2.0) — 서서 기다리는 사수 곁에서 사슴이 다시 진정할 수 있게(잠행 5.5보단 노출) */   /* ★달리기=소음: 추적·회수 질주는 평보(1.2)보다 잘 들킴(0.8) — 옆 사슴 무리가 흩어짐 */   // ★잠행 은신=숙련 5.5+0.35/레벨: 레벨0 은신5.5(사슴 실효 탐지 ~20m=standoff 턱걸이 — 초보는 자주 들킴) · 레벨5 7.25(기존 튜닝) · 레벨10 9(~12m 무영접근) vs 평보 1.2배(66~117m서 들킴)
    if(!D.pred){for(const p of preds){const stk=p.st==='stalk',hnt=p.st==='chase'||p.st==='charge';seen(p,(MOB_DEF[p.type].pred===2?0.6:0.8)*(stk?3.2:(hnt?0.6:1.7)),false);}}   // ★포식자 위협=상태 의존(실축): 포복(stalk)=3.2배 은신 → 110m 경계에도 ~20m까지 접근(실제 늑대 사냥법) / 노출 추격=멀리서 감지 / 배회·취침=거리두기 공존
    else if(D.pred===1){for(const p of preds)if(MOB_DEF[p.type].pred===2)seen(p,0.6,false);}
    const td=thr?Math.sqrt(td2):1e9;   // 최종 1회만 sqrt
    const fl=D.flee*m.tmp*(m.hp<D.hp?1.3:1),al=D.alert*m.tmp;   // 개체 성격(tmp)·부상(아드레날린=더 예민) 반영 반경
    let sx=0,sy=0,scn=0;   // 분리(전종·근접) — 겹침 방지
    {const bx=Math.floor(m.px/SG),by=Math.floor(m.py/SG),cand=_sgC;cand.length=0;for(let ix=bx-1;ix<=bx+1;ix++)for(let iy=by-1;iy<=by+1;iy++){const l=sgrid.get((ix+1048576)*2097152+(iy+1048576));if(l)for(let q=0;q<l.length;q++)cand.push(l[q]);}if(cand.length>1)cand.sort(_sgCmp);_sgN.m++;_sgN.p+=cand.length;   /*★[T1429 ③] 둘레 3×3 칸만(분리 반경 안 몸은 다 여기 있다) · 몸 줄 차례로 — 전수 고리와 같은 몸 · 같은 차례 · 같은 합(비트 같음)*/
    for(let q=0;q<cand.length;q++){const o=s.mobs[cand[q]];if(o===m||o.st==='dead')continue;const dx=m.px-o.px,dy=m.py-o.py,d2=dx*dx+dy*dy;
      if(d2<MOB_SEP_R*MOB_SEP_R&&d2>1e-4){const d=Math.sqrt(d2),ov=1-d/MOB_SEP_R;sx+=dx/d*ov;sy+=dy/d*ov;scn++;}}}   // ★겹침 깊이 비례(경계선 근처 미는 힘→0) — 무리 내 프레임 진동 제거
    if(m.st==='huff'){const t=m.tgt;if(!t||(t.hp!==undefined&&t.hp<=0)){m.st='alert';m.tgt=null;}
      else{m.ang=Math.atan2(t.py-m.py,t.px-m.px);if((m.hf-=dt)<=0){m.st='charge';m.chg=28;}}}   // ★🐗 발구르기: 제자리 조준 — 직후 직선 돌진(이 순간이 회피 타이밍)
    else if(m.st==='charge'){const t=m.tgt;m.chg-=dt;   // ══ 공통: 돌진(🐗 반격·🐺 역습 — 대상이 NPC든 몹이든 동일 처리) ══
      if(!t||(t.hp!==undefined&&t.hp<=0)||m.chg<=0){m.st='flee';m.fcd=12;m.tgt=null;}
      else{const dx=t.px-m.px,dy=t.py-m.py,d=Math.hypot(dx,dy)||1;
        {const ta=Math.atan2(dy,dx);let da=ta-m.ang;while(da>Math.PI)da-=6.283;while(da<-Math.PI)da+=6.283;const tr=(m.type==='🐗'?0.25:m.type==='🐯'?0.55:1.3)*dt;m.ang+=Math.max(-tr,Math.min(tr,da));}   // ★돌진 비유도: 🐗 조향 제한(직선 저돌 — 옆으로 비켜서기가 실제로 통함)·🐯 중간·🐺 민첩
        const sp=D.spd*1.7*dt,px0=m.px,py0=m.py;move(dx/d*sp,dy/d*sp)||move(-dy/d*sp*0.7,dx/d*sp*0.7);
        const ex=m.px-px0,ey=m.py-py0,el=ex*ex+ey*ey,tt=el>0?Math.max(0,Math.min(1,((t.px-px0)*ex+(t.py-py0)*ey)/el)):0,qx=px0+ex*tt-t.px,qy=py0+ey*tt-t.py;
        if(qx*qx+qy*qy<1.3225){   /*★돌진 히트=이동 선분-표적 거리(1.15m): 종전 '이동 전 거리' 판정은 프레임당 7m 돌진이 표적을 건너뛰는 터널링(돌진 58회 피격 1 실측)*/if(t.job!==undefined)hurtNPC(t,m.type==='🐯'?NPC_DMG_TIGER:m.type==='🐗'?NPC_DMG_BOAR:NPC_DMG_WOLF,m.type+'습격');else{t.hp-=D.atk;t.fcd=16;if(t.hp<=0)kill(t);}   // 들이받기(리치 ~1m): NPC=HP피해(치사 가능) / 몹=피해+강제 도주
          m.st='flee';m.fcd=16;m.cd=(m.hp<D.hp&&m.type==='🐗')?16:(m.hp<D.hp&&m.type==='🐯')?12:50;m.tgt=null;m.ang+=Math.PI;}
        else if(d>2.2&&m.chg<12&&Math.abs(((Math.atan2(dy,dx)-m.ang+9.42)%6.283)-3.14)>1.2){m.st='flee';m.fcd=4;m.tgt=null;}}}   // ★빗나감: 표적이 측면으로 빠지면 지나쳐 감(회피 성공) · ★부상 🐗/🐯는 재돌진 쿨 8/6분(포기 안 함)   // 치고 빠지기(재돌진 쿨다운)
    else if(!D.pred){   // ══ 초식 ══
      const panic=g.pn>0&&g.n>1;   // ★패닉 전파: 무리원이 튀면 위협을 직접 못 봐도 동요
      if(m.st==='sleep'&&slpW&&!(m.fcd>0||panic||(thr&&td<al*0.1))){m.stam=Math.min(1,m.stam+0.03*dt);}   // 😴 숙면: 둔감(경계의 1/10 — 실축 al 110이면 포복 늑대 기준 ~4m까지 접근 허용, 잠든 놈은 급습에 취약). 무리 패닉엔 즉시 기상
      else if(thr&&td<fl&&D.brave>0&&m.cd<=0&&_rw()<D.brave*m.tmp*(m.hp<D.hp?1.5:1)*0.175*dt){goCharge(m,thr);m.cd=60;}   // 🐗 호전 판정(다치면 더 사나움) — ★dt 보정(이전: 프레임당 무보정 재판정=근접 시 돌진 사실상 확정+프레임률 의존 버그). 지속 대치 ~수분당 1회꼴, 겁쟁이 개체(tmp↓)는 그냥 튐
      else if((thr&&td<fl)||(m.fcd>0&&(m.fT===undefined||m.fT>0))||(panic&&thr&&td<al*1.5)||(m.st==='flee'&&(m.fT||0)>0)){/*★도주 래치: 래더=매 프레임 조건 재평가라 링 밖으로 뛰는 순간 유지 조건이 사라져 15초 버스트가 실측 2초였음 — 일단 뛰면 fT가 다 탈 때까지(조기 종료는 4301 내부 규칙만)*/if(m.st!=='flee'&&m.fcd<=0){(s._fW=s._fW||{});const _c=(thr&&td<fl)?((thr.sneak?'ring잠행':'ring'))+((td<2?'/근접':'')):'panic';s._fW[_c]=(s._fW[_c]||0)+1;}m.st='flee';
        if(m._fst!==1){m._fst=1;m.pause=0;/*★도주 진입=멈춤 잔값 소거: '풀뜯기 pause'가 flee에 살아남아 pause>0=취약·방심 게이트를 전부 오염(도주 호랑이에 커밋 들러붙던 진짜 뿌리)*/m.spr=(m.hp<D.hp?5:10)+_rw()*(m.hp<D.hp?4:8);m.fT=15;   /*★도주 재설계: 발동 순간 '사냥꾼 반대 방향 × 15초 주행거리' 지점을 난수(각 ±0.35rad·거리 ±20%) 섞어 확정*/
          const aw=thr?Math.atan2(m.py-thr.py,m.px-thr.px):m.ang,fa=aw+(_rw()-0.5)*0.7,fd=D.spd*2.0*m.fT*(0.8+_rw()*0.4);
          m.fgx=Math.max(2,Math.min(N-2,m.px+Math.cos(fa)*fd));m.fgy=Math.max(2,Math.min(N-2,m.py+Math.sin(fa)*fd));}
        let ax=Math.atan2((m.fgy!==undefined?m.fgy:m.py)-m.py,(m.fgx!==undefined?m.fgx:m.px)-m.px)+(_rw()-0.5)*0.12;   /*★고정 목표점 직진(+미세 흔들림) — 도달 못 해도 15초(fT)에 정지, 장애물은 프로브가 우회. U자 원인(매 프레임 위협 반대 재계산+무리 평균) 제거*/
        if(m.cvt<=0){m.cvt=3;let fb=null,fo=null;for(const o of[0,0.6,-0.6,1.1,-1.1,1.6,-1.6]){const tx=(m.px+Math.cos(ax+o)*7)|0,ty=(m.py+Math.sin(ax+o)*7)|0;
            if(!inG(tx,ty)||(TR.terrain&&TR.terrain.isBlocked(tx,ty))||(_t1416Path&&_t1416Path(m.px,m.py,ax+o)))continue;   // ★물·바위 방향은 도주 후보에서 제외 — 강둑에 끼여 몸 비비다 화살받이 되던 버그 수정 · ★[T1416 ③] 벽 켬 판 걸음만 — 끝점까지 지나는 칸도(얇은 집채 너머 끝점 = 열림으로 보던 자리)
            if(fb===null)fb=o;if(TR.forest&&TR.forest[idx(tx,ty)]){fo=o;break;}}
          m.cvo=(fo!==null)?fo:(fb!==null)?fb:2.4;}   // 숲 방향 > 아무 열린 방향 > 전방위 막힘(곶·반도)이면 크게 꺾어 되돌아 나옴
        if(D.zig&&m._den){const _dd=Math.hypot(m._den.x-m.px,m._den.y-m.py);   // ★🐇 도주=굴로 질주(방향 고정): 도달하면 굴속으로 사라짐(뷰 정리가 제거 — '놓침' 발생)
          if(_dd<1.5){m.px=-99;m.py=-99;m.st='hide';m._hid=50+_rw()*50;continue;}ax=Math.atan2(m._den.y-m.py,m._den.x-m.px);}
        ax+=m.cvo; if(D.zig)ax+=Math.sin(m.ph=(m.ph||0)+dt*1.3)*0.7;   // 🐇 갈지자(굴 방향 위에 얹힘)
        {let _da=ax-m.ang;while(_da>Math.PI)_da-=6.283;while(_da<-Math.PI)_da+=6.283;m.ang+=Math.max(-1.2*dt,Math.min(1.2*dt,_da));}   /*랩단독 ★도주 회전 제한(2.4rad/유닛): 사수 3인이 수렴하면 '가장 가까운 위협'이 바뀔 때마다 도주각이 90~180° 순간 반전하던 와리가리 — 이제 호를 그리며 돎*/
        const spr=(m.spr=(m.spr||0)-dt)>0;m.stam=Math.max(0,m.stam-(spr?0.05:0.0225)*dt);   // 질주는 체력을 배로 태움
        const sp=D.spd*(spr?2.6:1.4)*wnd*(m.stam>0.2?1:0.55)*dt;   // 질주 ~5.5m/분 → 속보 ~2.9 → 부상·출혈·탈진 겹치면 결국 따라잡힘(지구력 사냥)
        move(Math.cos(ax)*sp,Math.sin(ax)*sp)||move(-Math.sin(ax)*sp,Math.cos(ax)*sp)||move(Math.sin(ax)*sp,-Math.cos(ax)*sp)||(m.ang+=2.5);
        if((m.fT=(m.fT===undefined?15:m.fT)-dt)<=0){if(thr&&td<fl*2){m._fst=0;}else{m.st='alert';m._fst=0;}}else if((!thr||td>al*(m.hp<D.hp?0.25:1.6))&&m.fcd<=0&&m.fT<11){m.st='alert';m._fst=0;}}/*★버스트 연장: 소진 시 위협이 코앞(fl×2)이면 정지 대신 새 버스트(목표점 재계산) — '위협 무관 강제 정지'는 22m서 멈추는 사냥꾼 기준이라 코싱 늑대 상대 100% 피살(사용자 프로브 실측). 지구력전 종점은 스태미나(질주 소진→감속)가 맡는다*//*★최소 4초 주행: 위협 미지각(잠행 사수) 즉시 탈출→재진입마다 새 목표점=1~2초 와리가리(실측 800회/4일)이던 것 — 버스트는 약속*/   /*★최대 15초만 달림 — 소진 시 위협 여부 무관 강제 정지(경계로): '60m 안 사수 존재=영구 도주'였던 만성 flee 차단. 링 재침입 시에만 새 버스트*/   /*랩단독 ★부상 개체 조기 정지(bed down): 출혈로 오래 못 뛰어 추격자 ~30m 앞에서도 멈춰 서서 버팀(실제 부상 사슴) → 활 마무리 창 생성. 건강체는 1.6배(150m) 이탈 후 정지*/
      else if((thr&&td<(slpW?al*(m.tmp>1.1?0.45:0.25):al)*(m.st==='alert'?1.15:1))||panic||((m._alH||0)>lifeGM)){m.st='alert';m._fst=0;if(thr){m._thx=thr.px;m._thy=thr.py;m._thT=lifeGM+60;m._alH=lifeGM+4;}/*★경계 히스테리시스: 탈출 반경 ×1.15 + 마지막 지각 후 4초 유지 — 링 경계 graze↔alert 프레임 플리커 제거*/m.stam=Math.min(1,m.stam+0.01*dt);/*★경계 기억: 위협 위치 60초 저장*/   // 👀 경계 = 얼어붙어 주시(freeze)가 기본 — 가끔만 뭉침·슬금 후퇴. ★밤 보초 모델: 예민한 개체(tmp>1.1, ~1/3)만 넓게 망보고 무던한 개체는 포식자가 꽤 붙어야 경계 → 늑대가 근처를 어슬렁거려도 무리 대부분은 잠(보초 몇이 서서 감시 — 실제 반추동물 vigilance 분담). 위험 감지는 보초→패닉 전파가 담당
        if((m.alT=(m.alT||0)+dt)>50&&thr){m.alT=0;m.fcd=16;(s._fW=s._fW||{}).timeout=(s._fW.timeout||0)+1;}/*랩단독 계측*/   // ★대치 타임아웃: 위협이 25분째 버티고 서 있으면 자리를 뜸(무한 '얼음 동상' 교착 방지 — 실제 사슴도 결국 트로팅으로 이탈)
        if(thr){const dx=m.px-thr.px,dy=m.py-thr.py,dd=Math.hypot(dx,dy)||1;m.ang=Math.atan2(-dy,-dx);
          if(_rw()<0.06*dt)move(dx/dd*D.spd*0.5*dt,dy/dd*D.spd*0.5*dt);}
        if(g.n>1&&_rw()<0.075*dt){const cx=g.cx-m.px,cy=g.cy-m.py,cl=Math.hypot(cx,cy)||1;if(cl>1.8)move(cx/cl*D.spd*0.35*dt,cy/cl*D.spd*0.35*dt);}}
      else{m.stam=Math.min(1,m.stam+0.015*dt);m.alT=0;m._fst=0;if(D.zig&&!m._den)m._den={x:m.px,y:m.py};   // ★🐇 굴 기억(첫 평시 위치)
        if(m.hp<D.hp&&m.pause<=0&&_rw()<0.15*dt)m.pause=10+_rw()*14;   /*랩단독 ★부상 개체=자주 멈춰 섬(출혈 허약·응혈은 서 있을 때만) — 저격 창이 자연히 열림*/
        // 🌿 평시(풀뜯기·무리 이동·😴 취침·🐗 밤 습격)
        if(!slpW&&D.raid&&night&&!m.raidK&&(s._raidQ||0)<2&&m.cd<=0&&_rw()<0.01*dt){   // 🐗 밤: 반경 90m 내 경작지 목표(마을당 야간 총피해 상한) — 숲가 멧돼지가 밭까지 원정(실제 수 km의 압축)
          if(s._raidCd>0)m.cd=6;   // crop 전수스캔은 마을당 ~4게임분 1회로 제한(수만 셀 경작지에도 싸게)
          else{s._raidCd=4;let bk=null,bd=90;
            for(const[k2,e]of s.crop){const d=Math.abs(e.cx-m.px)+Math.abs(e.cy-m.py);if(d<bd){bd=d;bk=k2;m.rx=e.cx;m.ry=e.cy;if(d<25)break;}}   // 충분히 가까우면 조기 종료
            if(bk)m.raidK=bk;else m.cd=60;}}
        if(m.raidK&&(!night||!s.crop.has(m.raidK)||(s._raidQ||0)>=2))m.raidK=null;   // 새벽·다 먹음·상한 도달 → 복귀
        if((slpW||m.hp<D.hp)&&!m.raidK&&!((m._alH||0)+4>lifeGM)){const fx=Math.floor(m.px),fy=Math.floor(m.py);   // 😴 취침 시간 ★부상=시간 무관 눕기(bed down 고증: 부상 멧돼지는 덤불에 눕는다 — 창밖 취침이라 al 감쇠 없이 경계 유지) ★경계 종료 8초 내 재취침 금지(alert↔sleep 플리커만 차단 — 기억 60초 가드는 순찰 사냥꾼이 계속 갱신해 늑대 낮잠 절멸→방심 창 소멸시켰음) — 무리가 웨이포인트 주변에 모여 자니 '잠자리'가 생김
          if(TR.forest&&TR.forest[idx(fx,fy)]&&(!hall0||Math.hypot(m.px-hall0.cx,m.py-hall0.cy)>=MOB_AV0))m.st='sleep';   // ★잠자리는 반드시 마을 완충(40m) 밖 — 밤 습격 왔던 멧돼지도 날 밝으면 돌아가서 잠(마을 숲에 눌러앉기 방지)
          else{m.st='graze';const wx=(g.wp?g.wp.x:m.px+Math.cos(m.ang))-m.px,wy=(g.wp?g.wp.y:m.py+Math.sin(m.ang))-m.py,wl=Math.hypot(wx,wy)||1;m.ang=Math.atan2(wy,wx);const sp=D.spd*0.5*dt;if(!move(Math.cos(m.ang)*sp,Math.sin(m.ang)*sp))m.ang+=1.5;}}   // 숲 밖이면 은신처로 걸어가 눕기
        else if(m.raidK){const dx=m.rx+0.5-m.px,dy=m.ry+0.5-m.py,d=Math.hypot(dx,dy);
          if(d>1.1){m.st='graze';m.ang=Math.atan2(dy,dx);const sp=D.spd*0.8*dt;if(!move(Math.cos(m.ang)*sp,Math.sin(m.ang)*sp))m.ang+=1.5;}
          else{m.st='raid';if((m.eat=(m.eat||0)-dt)<=0){m.eat=5;const e=s.crop.get(m.raidK);   // 우적우적: 작물 품질 잠식(가벼운 실피해)
            if(e&&e.q>L_QMIN){e.q=Math.max(L_QMIN,e.q-0.05);s._raidQ=(s._raidQ||0)+0.05;s._raidN=(s._raidN||0)+1;}else m.raidK=null;}}}
        else{m.st='graze';   // ★뜯기-걷기 듀티사이클: 대부분 서서 뜯고(3~12분) 가끔 짧게 걸음(1.5~4.5분) → 차분한 정지-이동 리듬. 웨이포인트 멀면 계속 걸어 이주
          if(m.pause>0)m.pause-=dt;   // 서서 뜯는 중(대부분의 시간)
          else if((m.wkt=(m.wkt||0)-dt)>0){let dx=0,dy=0;   // 이동 버스트
            if(m.hp>=D.hp&&g.n>1){const cx=g.cx-m.px,cy=g.cy-m.py,cl=Math.hypot(cx,cy)||1,ah=Math.hypot(g.ax,g.ay)||1;dx+=cx/cl*MOB_COH+g.ax/ah*MOB_ALI;dy+=cy/cl*MOB_COH+g.ay/ah*MOB_ALI;}   // 응집+정렬 — ★부상 개체는 제외(무리 견인이 버스트마다 방향을 새로 뽑아 와리가리 유발)
            if(m.hp>=D.hp&&g.wp){const wx=g.wp.x-m.px,wy=g.wp.y-m.py,wl=Math.hypot(wx,wy)||1;if(wl>2.5){dx+=wx/wl*MOB_WPT;dy+=wy/wl*MOB_WPT;}}   // 무리 목적지 회유도 건강체만
            if(dx||dy){let da=Math.atan2(dy,dx)-m.ang;while(da>Math.PI)da-=6.283;while(da<-Math.PI)da+=6.283;m.ang+=da*Math.min(1,MOB_TURN*0.45*dt);}   // ★평시 조향 절반: 목적지로 '대충' 향하며 헤맴 허용(도주의 직진과 대비)
            m.ang+=(_rw()-0.5)*(m.hp<D.hp?0.05:0.25)*dt;if((m._thT||0)>lifeGM){const ta2=Math.atan2(m._thy-m.py,m._thx-m.px);let dth=m.ang-ta2;while(dth>Math.PI)dth-=6.283;while(dth<-Math.PI)dth+=6.283;if(Math.abs(dth)<1.0)m.ang=ta2+Math.PI+(_rw()-0.5)*0.6;}/*★경계 기억(60초): 위협을 봤던 방향으로 배회하지 않음 — '사수 쪽으로 걸어오는 컨베이어' 차단*/if(!canWalk(Math.floor(m.px+Math.cos(m.ang)*3),Math.floor(m.py+Math.sin(m.ang)*3)))m.ang+=1.2;/*★3셀 전방 프로브: 물가·바위 닿기 전에 미리 꺾음(강 몸비비기 방지)*/const sp=D.spd*(m.wsp||0.35)*wnd*dt;   /*랩단독 ★부상=흔들림 1/5: 한 방향으로 절뚝 직진(멈췄다 재개해도 같은 방향)*/   // ★느긋한 어슬렁: 걸음마다 다른 속도·큰 각도 흔들림 — 기계적 직선 제거
            if(!move(Math.cos(m.ang)*sp,Math.sin(m.ang)*sp)){m.ang+=2+_rw();if((m.blk=(m.blk||0)+1)>2){m.blk=0;const wpp=s._wp.get(m.gid);if(wpp)wpp.t=0;}}else m.blk=0;}   // ★강둑 등에 연속으로 막히면 무리 목적지 재선정(물가 밀치기 루프 방지)
          else{const wl2=g.wp?Math.abs(g.wp.x-m.px)+Math.abs(g.wp.y-m.py):0;
            if(wl2>15||_rw()<0.22){m.wkt=1.6+_rw()*6.4;m.wsp=0.22+_rw()*0.28;m.ang+=(_rw()-0.5)*(wl2>15?0.35:1.8);}else m.pause=8+_rw()*20;}}}}   // 다음 모드: 이주=직진 유지, 뜯기 배회=버스트마다 방향 크게 틈(±0.9rad — 어슬렁 지그재그). 걷다 서다 리듬
    else{   // ══ 포식자 ══
      m.hun=Math.min(1,m.hun+(m.st==='sleep'?0.0008:0.002)*dt);const hungry=m.hun>0.55;   // 굶주림 주기(하루 ~2사냥): 배부르면 사냥 안 함(늘 학살 방지). 잘 땐 대사 저하 → 낮잠 유지, 박명·밤 사냥 집중
      if(D.pred===2&&m.st!=='flee'){let nn=0;nearIn(agrid,m.px,m.py,a=>{const ddx=a.px-m.px,ddy=a.py-m.py;if(ddx*ddx+ddy*ddy<625)nn++;});if(nn>=3){m.st='flee';m.fcd=20;}}   // 🐯 사람 3+가 25m 내 몰이 → 회피(실축)
      if(m.st==='sleep'&&slpW&&!(m.fcd>0||(thr&&td<fl*1.5))){m.stam=Math.min(1,m.stam+0.03*dt);}   // 😴 낮잠: 위협이 바짝 붙어야 깸
      else if(m.st==='feed'){const c=m.tgt;   // 사체 포식(팩 공유·머묾)
        if(!c||c.rot<=0){m.st='prowl';m.tgt=null;}
        else if(thrA&&td<10){let pk=0;for(const p3 of preds)if(p3.gid===m.gid&&p3.hp>0)pk++;
          if((D.pred===1&&pk>=2||D.pred===2)&&m.cd<=0){goCharge(m,thrA);m.cd=D.pred===2?80:40;}else if(D.pred===1&&pk<2){m.st='prowl';m.tgt=null;}}   // ★사체 방어: 🐺 팩(2+)·🐯는 제 먹이에 온 사냥꾼에게 돌진 — 단독 늑대만 양보(사체 회수=늑대 팩과의 담력 싸움)
        else{const dx=c.px-m.px,dy=c.py-m.py,d=Math.hypot(dx,dy);
          if(d>1){m.ang=Math.atan2(dy,dx);move(dx/d*D.spd*0.5*dt,dy/d*D.spd*0.5*dt);}
          else{m.hun=Math.max(0,m.hun-0.03*dt);c.rot-=dt*0.75;if(m.hun<=0.1){m.st='rest';m.pause=20+_rw()*30;m.tgt=null;}}}}   // 포식 후 늘어짐. ★먹는 만큼 사체 소모(rot 가속) — 사냥꾼과 도살 경쟁
      else if(m.st==='flee'||m.fcd>0||(thr&&td<fl)){m.st='flee';   // 사냥꾼 공격·호랑이 → 이탈
        const ax=(thr&&td<al)?Math.atan2(m.py-thr.py,m.px-thr.px):m.ang;m.ang=ax;
        const sp=D.spd*1.4*wnd*dt;move(Math.cos(ax)*sp,Math.sin(ax)*sp)||move(-Math.sin(ax)*sp,Math.cos(ax)*sp)||(m.ang+=2.5);
        if(m.fcd<=0&&(!thr||td>al))m.st='prowl';}
      else if(m.st==='chase'){const t=m.tgt;const isTig=D.pred===2;m.stam-=(isTig?0.11:0.0175)*dt;   // ★추격 성향 분리(고증): 늑대=지구력 코싱(느린 소진, 수 km), 호랑이=매복(폭발 후 급소진 — 스토킹 사거리 추격서 ~40% 성공, 놓치면 곧 포기). 실측 튜닝: 0.11=12%(과너프)·0.06=87%(과함)·0.09≈40%
        if(!t||t.hp<=0||t.st==='dead'){if(t&&t.st==='dead'&&t.rot>0)m.st='feed';else{m.st='rest';m.pause=24;m.tgt=null;}}
        else if(m.stam<=0){m.st='rest';m.pause=28+_rw()*20;m.tgt=null;}   // 소진 → 포기(호랑이는 ~4초 만에 여기 도달=폭발 실패 시 즉시 단념 / 늑대는 오래 버팀)
        else{const dx=t.px-m.px,dy=t.py-m.py,d=Math.hypot(dx,dy)||1,lead=Math.min(8,d*0.45)*(t.st==='flee'?1:0.3);
          const gx=t.px+Math.cos(t.ang)*lead-m.px,gy=t.py+Math.sin(t.ang)*lead-m.py;   // ★요격: 도주 방향 앞지점 조준(꼬리물기 X)
          m.ang=Math.atan2(gy,gx)+(d>2.5?m.flk*0.4:0);   // 팩 측면 분산(포위 인상)
          const sp=D.spd*(m.stam>0.5?(isTig?3.2:2.75):1.7)*wnd*dt;if(!move(Math.cos(m.ang)*sp,Math.sin(m.ang)*sp))if(!move(dx/d*sp,dy/d*sp))m.ang+=1.2;   // ★호랑이 폭발 러시 3.2×(17.6m/s — 늑대 15.1보다 빠르나 4초면 소진: 16m서 3초 만에 덮치거나 놓치면 끝) vs 늑대 2.75×(지구력)
          if(d<1.1&&m.cd<=0){m.cd=2.8;t.hp-=D.atk;t.fcd=12;   // 물기(도약 리치 ~1m) — 물린 놈은 필사 도주
            if(t.hp<=0){kill(t);m.st='feed';for(const p2 of preds)if(p2!==m&&p2.gid===m.gid&&Math.abs(p2.px-m.px)+Math.abs(p2.py-m.py)<30){p2.st='feed';p2.tgt=t;}}}   // 팩 전원 사체로(나눠먹기)
          else if(d>(isTig?24:60)){m.st='rest';m.pause=16;m.tgt=null;}}}   // ★호랑이=28m 벌어지면 포기(24m는 첫 juke에 바로 포기=과너프), 늑대=60m(지구력 코싱)
      else if(m.st==='stalk'){const t=m.tgt;   // 잠행 접근(초식의 경계 반경이 자연스럽게 긴장을 만듦)
        if(!t||(t.hp!==undefined&&t.hp<=0)||t.st==='dead'||t._dead){m.st='prowl';m.tgt=null;}
        else if(t.job!==undefined){const dx=t.px-m.px,dy=t.py-m.py,d=Math.hypot(dx,dy)||1;   // ★호환: 사람 표적=잠행 후 도약 돌진(물기 경로 아님 — hurtNPC로 치사)
          if((hall0&&Math.hypot(t.px-hall0.cx,t.py-hall0.cy)<70)||!night){m.st='prowl';m.tgt=null;}   // 표적이 마을로 들어가거나·날 밝으면 포기(밤 한정)
          else if(d<14&&m.cd<=0){goCharge(m,t);}   // 도약권(~14m) → 돌진 발동
          else{m.ang=Math.atan2(dy,dx);const sp=D.spd*0.5*dt;if(!move(Math.cos(m.ang)*sp,Math.sin(m.ang)*sp))m.ang+=1;}}
        else{const dx=t.px-m.px,dy=t.py-m.py,d=Math.hypot(dx,dy)||1;m.ang=Math.atan2(dy,dx);
          if(t.st==='flee'||d<22){m.st='chase';m.stam=1;}   // 들킴·러시권(~22m) → 전력 추격(실축)
          else{const sp=D.spd*0.5*dt;if(!move(Math.cos(m.ang)*sp,Math.sin(m.ang)*sp))m.ang+=1;}}}
      else if(m.st==='rest'){m.stam=Math.min(1,m.stam+0.025*dt);if((m.pause-=dt)<=0)m.st='prowl';}
      else{m.st='prowl';m.stam=Math.min(1,m.stam+0.02*dt);
        if((slpW||m.hp<D.hp)&&m.hun<0.95&&!((m._alH||0)+4>lifeGM)){const fx=Math.floor(m.px),fy=Math.floor(m.py);   // 😴 낮잠 ★부상=시간 무관 눕기(부상 맹수가 눕는 순간이 '방심 시 재교전' 마무리 창과 맞물림) ★경계 종료 8초 내 금지
          if(TR.forest&&TR.forest[idx(fx,fy)]&&(!hall0||Math.hypot(m.px-hall0.cx,m.py-hall0.cy)>=MOB_AV0))m.st='sleep';   // 잠자리도 마을 완충 밖
          else{const wx=(g.wp?g.wp.x:m.px+Math.cos(m.ang))-m.px,wy=(g.wp?g.wp.y:m.py+Math.sin(m.ang))-m.py,wl=Math.hypot(wx,wy)||1;m.ang=Math.atan2(wy,wx);const sp=D.spd*0.5*dt;if(!move(Math.cos(m.ang)*sp,Math.sin(m.ang)*sp))m.ang+=1.5;}}
        else{if(hungry){let bt=null,bs=1e9;   // 사냥 개시: 사체 우선(스캐빈저) → 초식(부상 개체 가중 우선=약자 선별)
          for(const c of carc)if(c.rot>6){const d2=(c.px-m.px)*(c.px-m.px)+(c.py-m.py)*(c.py-m.py);if(d2<bs&&d2<al*al){bs=d2;bt=c;}}
          if(bt){m.st='feed';m.tgt=bt;}
          else{for(const p2 of preyL){if(p2.hp<=0)continue;if(D.pred===1&&p2.type==='🐗')continue;   // 늑대는 성체 멧돼지 기피(위험 대비 수지 안 맞음)
              const d2=((p2.px-m.px)*(p2.px-m.px)+(p2.py-m.py)*(p2.py-m.py))*(p2.hp<MOB_DEF[p2.type].hp?0.35:1);
              if(d2<bs&&d2<al*al){bs=d2;bt=p2;}}
            if(D.pred===2&&night&&hall0){nearIn(agrid,m.px,m.py,a=>{if(a._dead||a.state==='trading')return;const d2=(a.px-m.px)*(a.px-m.px)+(a.py-m.py)*(a.py-m.py);if(d2>=al*al)return;if(Math.hypot(a.px-hall0.cx,a.py-hall0.cy)<80)return;let near=0;nearIn(agrid,a.px,a.py,o=>{if(o!==a&&!o._dead&&((o.px-a.px)*(o.px-a.px)+(o.py-a.py)*(o.py-a.py))<2500)near++;});if(near>=1)return;const sc=d2*3;if(sc<bs){bs=sc;bt=a;}});}   /*★제한적 호환(착호 고증): 배고픈 호랑이가 밤에·마을완충(80m) 밖·반경50m 고립된 사람을 먹잇감으로. 위험 페널티 ×3 → 사슴 있으면 사슴 우선, 정말 외딴 사람만. 3명+ 몰이엔 회피(4335). ★hall0 필수 — 마을 없는 사냥랩엔 호환 없음(정주지 고유 현상)*/
            if(bt){m.st='stalk';m.tgt=bt;}}}
        if(m.st==='prowl'){   // 배회 듀티사이클: 대부분 늘어져 쉬고(4~14분) 가끔 이동 버스트(2~5분) — 실제 포식자처럼 빈둥. 웨이포인트 멀면 계속 이동
          if(m.pause>0)m.pause-=dt;
          else if((m.wkt=(m.wkt||0)-dt)>0){let dx=0,dy=0;
            if(g.n>1){const cx=g.cx-m.px,cy=g.cy-m.py,cl=Math.hypot(cx,cy)||1,ah=Math.hypot(g.ax,g.ay)||1;dx+=cx/cl*0.8+g.ax/ah*0.5;dy+=cy/cl*0.8+g.ay/ah*0.5;}
            if(g.wp){const wx=g.wp.x-m.px,wy=g.wp.y-m.py,wl=Math.hypot(wx,wy)||1;if(wl>2.5){dx+=wx/wl*0.8;dy+=wy/wl*0.8;}}
            if(dx||dy){let da=Math.atan2(dy,dx)-m.ang;while(da>Math.PI)da-=6.283;while(da<-Math.PI)da+=6.283;m.ang+=da*Math.min(1,MOB_TURN*dt);}
            m.ang+=(_rw()-0.5)*0.2*dt;const sp=D.spd*0.45*dt;
            if(!move(Math.cos(m.ang)*sp,Math.sin(m.ang)*sp)){m.ang+=2+_rw();if((m.blk=(m.blk||0)+1)>2){m.blk=0;const wpp=s._wp.get(m.gid);if(wpp)wpp.t=0;}}else m.blk=0;}   // 강둑 막힘 → 목적지 재선정
          else{const wl2=g.wp?Math.abs(g.wp.x-m.px)+Math.abs(g.wp.y-m.py):0;
            if(wl2>15||_rw()<0.3)m.wkt=4+_rw()*6;else m.pause=10+_rw()*24;}
          if(D.pred===2&&hungry&&thrA&&td<6&&m.cd<=0){hurtNPC(thrA,NPC_DMG_TIGER,'🐯습격');m.cd=180;m.st='flee';m.fcd=24;}}}}}   // 🐯 극히 드문 낙오자 습격(긴 쿨다운) 후 숲으로 이탈
    if(scn)move(sx/scn*MOB_SEP_F*dt,sy/scn*MOB_SEP_F*dt);   // 분리 밀어냄(모든 상태) — 유한가속 필터를 거치므로 무리 내 진동 없음
    if(!m._mv&&((m._vx||0)||(m._vy||0))){const dk=Math.max(0,1-dt*1.4);m._vx*=dk;m._vy*=dk;   // ★관성 감속(follow-through): 서던 참이면 미끄러지듯 잦아들며 멈춤 — 뚝 멈춤 제거
      if(Math.abs(m._vx)+Math.abs(m._vy)>0.02){const nx2=m.px+m._vx,ny2=m.py+m._vy;if(canWalk(Math.floor(nx2),Math.floor(ny2))&&!(_t1416Path&&_t1416Cross(m.px,m.py,nx2,ny2))){m.px=nx2;m.py=ny2;}}
      m._spd=Math.hypot(m._vx,m._vy)/Math.max(0.05,dt);m._gp=(m._gp||0)+m._spd*dt*1.9;}
    else if(!m._mv)m._spd=0;
  }
  const mgrid=new Map();for(const m of s.mobs){if(m.hp<=0)continue;const k=gkey(m.px,m.py),l=mgrid.get(k);l?l.push(m):mgrid.set(k,[m]);}   // 몹 그리드(사냥꾼 근접 조회용 — 사냥꾼 수백 명이어도 일정)
  for(const a of s.agents){if(a.job!=='hunter'||a.state!=='work')continue;   // ── 사냥꾼 전투(연출) — 실제 gameRich 고갈은 lifeDayAll(L_HUNT)이 별도 담당(이중집계 X)
    if(a._carc){if(a._carc.st!=='dead'||a._carc.rot<=0){if((a._carc._bp||0)<6+MOB_DEF[a._carc.type].hp*6&&a._carc.st==='dead')s._lostK=(s._lostK||0)+1;a._carc=null;}   // ★사체 소멸(부패·늑대가 먹음) → 사냥감 손실
      else{const rdc=Math.hypot(a._carc.px-a.px,a._carc.py-a.py);
        if(rdc<1.6){a._carc._bp=(a._carc._bp||0)+dt*(1+HSK_F(a)*0.03);a.action='도살';   // ★도살 시간=3+사체크기(hp)×3분: 토끼 6·사슴 12·멧돼지 21·호랑이 45. 숙련 ×1.03/레벨 — 주 보상은 수율
          if(a._carc._bp>=6+MOB_DEF[a._carc.type].hp*6){a._carc.rot=-0.01;s._mobKills=(s._mobKills||0)+1;if(a._carc.type==='🐯'&&s.econ&&s.econ.storage)s.econ.storage.herb=(s.econ.storage.herb||0)+12;/*★호골(§9 2차): 호랑이 도축=약재 12 등가(사체크기 14의 위신·약효 프리미엄) → econ 곳간. 사냥랩(econ 없음)은 무시*/if(s.econ&&s.econ.storage){if(a._carc.type==='🦌'||a._carc.type==='🐗')s.econ.storage.bone=(s.econ.storage.bone||0)+1;else if(a._carc.type==='🐯')s.econ.storage.tigerhide=(s.econ.storage.tigerhide||0)+1;}/*★§9 3차: 대물 도축 뼈+1(활대 심 — 무기장 활 티어 투입재) · 호피+1(최고가 위신재 — 교역·위신). "호랑이는 고기가 아니라 명예와 돈"(§8). 사냥랩(econ 없음)은 무시*/const _yb=MOB_DEF[a._carc.type]?MOB_DEF[a._carc.type].hp:1;s._mobYield=(s._mobYield||0)+_yb*(1+HSK_F(a)*0.06);a.action='수확';a._carc=null;}}   /* ★도축 수율=사냥 숙련 주 보상: 사체크기(hp)×(1+0.06/레벨), 레벨10=1.6× — 숙련 도축은 덜 찢고 더 건짐 */
        continue;}}   // 사체 있으면 사냥 중단(이동은 far-AI/드라이버가 사체로 향함)
    a._acd=(a._acd||0)-dt;let best=null,bd=MOB_HUNT_R;
    {const mvd=Math.hypot(a.px-(a._lx===undefined?a.px:a._lx),a.py-(a._ly===undefined?a.py:a._ly));a._lx=a.px;a._ly=a.py;   // ★사수 자신의 정지 판정(이동 시 조준 리셋)
     a._aimT=mvd<0.05?(a._aimT||0)+dt:0;a._sp2=mvd/Math.max(0.05,dt);}a._hold=0;   /*랩단독 ★사수 실속도(소음 판정용)*/
    if(a._dvM){const cm=a._dvM;
      if(cm.hp<=0||cm.st==='dead'||((cm.st!=='charge'&&cm.st!=='huff')||cm.tgt!==a)){a._dvM=null;a._dvS=0;a._dvT=0;}
      else if(cm.st==='charge'){const dx6=cm.px-a.px,dy6=cm.py-a.py,d6=Math.hypot(dx6,dy6)||1;
        if(!a._dvT)a._dvT=lifeGM+(1.2-HSK_F(a)*0.09);   /*★회피 반응 지연=발놀림 숙련: Lv1 1.1초·Lv9 0.4초 — 지연 동안 얼음(완벽 타이밍 100% 회피의 형해화 수정: 돌진 43회 피격 0 실측)*/
        if(d6<14&&lifeGM>=a._dvT){if(!a._dvS)a._dvS=_rw()<0.5?1:-1;const vsp=(1.25+HSK_F(a)*0.125)*dt,nx6=a.px-dy6/d6*a._dvS*vsp,ny6=a.py+dx6/d6*a._dvS*vsp;
          if(!(TR.terrain&&TR.terrain.isBlocked(Math.floor(nx6),Math.floor(ny6)))){a.px=nx6;a.py=ny6;}a.action='회피';a._hold=1;continue;}}}
    if(a._bkOff){if(lifeGM>=a._bkOff)a._bkOff=0;else{const bt2=(a._bm2&&a._bm2.hp>0&&a._bm2.st!=='dead')?a._bm2:((a._tgt&&a._tgt.hp>0)?a._tgt:null);
      if(bt2){const dxo=a.px-bt2.px,dyo=a.py-bt2.py,do2=Math.hypot(dxo,dyo)||1;
        if(do2<42){const bsp=L_WALK*0.6*dt,nxo=a.px+dxo/do2*bsp,nyo=a.py+dyo/do2*bsp;if(!(TR.terrain&&TR.terrain.isBlocked(Math.floor(nxo),Math.floor(nyo)))){a.px=nxo;a.py=nyo;}a.action='물러남';a._hold=1;continue;}
        else{a._bkOff=0;a._bm2=null;}}
      else{a._bkOff=0;a._bm2=null;}}}   /*랩단독 ★손절 후퇴 지속: 교전존과 무관하게 42m까지 기어서 이탈(사슴 시야 밖) → 진정 후 재스토킹*/   // ★돌진 읽고 옆으로 몸 던지기(발놀림=사냥 숙련) — 🐗 직선 저돌엔 통하고 🐺 민첩 돌진엔 어려움
    if(a._tgt&&(a._tgt.hp<=0||a._tgt.st==='dead'||(lifeGM-(a._tgtG||0))>240)){a._tgt=null;a._lbx=undefined;}   // ★표적 고정 해제(잡음/2시간 포기) + 흔적 리셋
    if(a._tgt){const rr=Math.hypot(a._tgt.px-a.px,a._tgt.py-a.py);if(rr<MOB_HUNT_R*2.5)best=a._tgt;else if(!(a._tgt.hp<MOB_DEF[a._tgt.type].hp&&rr<130))a._tgt=null;}   // ★한 놈 전담: 교전 참조는 55m — 단 부상 표적은 130m(포착 한계)까지 전담 유지(피 냄새). 종전 55m 하드컷이 핏자국 추적 분기를 사문화시켰음(도주 한 번=50m+)
    if(!best&&!(a._tgt&&a._tgt.hp>0&&a._tgt.st!=='dead'))nearIn(mgrid,a.px,a.py,m=>{if(m!==a._cm)return;/*★교전=커밋 표적 전용(지나가는 놈 즉석 사격 폐지 — 표적 변경은 단일 규칙로만)*/if(m.hp<=0||m.type==='🐯')return;const rr=Math.hypot(m.px-a.px,m.py-a.py);   // (고정 표적 없을 때만) 신규 표적 점수: 핏자국 ×0.55 · 방심 ×0.6 · 도주 ×2.6 후순위 · 동료 전담 ×3 회피(분산)
      const calm2=m.st==='graze'||m.st==='raid'||m.st==='prowl'||m.st==='sleep'||m.st==='feed'||m.pause>0,cl=(m._hcl&&m._hcl!==a&&!m._hcl._dead&&(lifeGM-(m._hclG||0))<20)?3:1;
      const d=rr*((m.hp<MOB_DEF[m.type].hp&&rr<MOB_HUNT_R*1.8)?0.55:1)*(calm2?0.6:((m.st==='flee'||m.fcd>0)?2.6:1))*cl;if(d<bd){bd=d;best=m;}});
    if(!best){a._eng=0;a._stH=0;if(a.action==='조준'||a.action==='저격'||a.action==='대치'||a.action==='재장전'||a.action==='접근'||a.action==='추적')a.action='수색';continue;}   /*랩단독 ★표적 상실 대기 라벨='수색'(비이동) — '접근' 라벨이 재틱 대기를 교착 지표에 오탐시키던 것*/   /*랩단독 ★라벨 스틱 수정: 표적이 빠졌는데 조준 라벨이 far-AI 재틱(최대 20유닛)까지 눌어붙던 것*/
    best._hcl=a;best._hclG=lifeGM;   // 표적 전담 등록(10분 유효 — 동료 분산용)
    const rd=Math.hypot(best.px-a.px,best.py-a.py),BD=MOB_DEF[best.type],calm=(best.st==='graze'||best.st==='raid'||best.st==='prowl'||best.st==='sleep'||best.st==='feed'||best.pause>0)&&!(best.fcd>0);/*★feed=방심(먹는 데 정신 팔림 — 사체 미끼 매복 저격의 근거)*/   // 잠든 놈=최고의 잠행 표적. ★도주 직후 숨 고르기(fcd 잔여+pause)는 방심 아님 — 고개 들고 사수 주시(경계): string jump 유효·정지 문턱 1.5
    if(rd<(best.st==='sleep'?2.6:MOB_CATCH_R)&&a._acd<=0&&(a.hp===undefined||a.hp>=NPC_MELEE_HP)){a._acd=3.2;best.hp-=calm?3:1;best.fcd=12;a.action='사냥';   /*랩단독 ★잠든 표적 리치 2.6m: 기상 반경(2.5)이 창 리치(2.0)보다 길어 '깨우기만 하고 못 찌르던' 역전 수정 — 깨는 순간 이미 창이 닿는다*/   // 근접타: 방심한 상대=급소(×3). ★다친 사냥꾼(hp<75)은 근접 안 붙고 활만 — 재부상 나선 차단(나감/안 나감 미시 균형)
      if(best.hp<=0){s._kM=(s._kM||0)+1;kill(best);best.rot=60+BD.hp*8;/*★부패=크기 비례(대물 도축 45분 확보)*/best._hk=a;a._carc=best;a._tgt=null;a.action='명중';}   // ★즉시 포획 아님: 사체(40분 유지)를 걸어가 도살해야 수확 — 그 전에 늑대가 먹거나 썩으면 손실
      else{a._tgt=best;a._tgtG=lifeGM;a._lbx=best.px;a._lby=best.py;   // ★생존 → 표적 고정(끝까지 전담)
        if(BD.brave>0&&_rw()<BD.brave*best.tmp*0.45)goCharge(best,a);}}   // ★부상 멧돼지·늑대의 반격 — 무장한 사냥꾼 상대론 위축(×0.45 ≈ 최종 ~28%)
    else if(best.st!=='sleep'&&rd<MOB_HUNT_R*(a._eng?1.18:1)){a._eng=1;   // ★교전 존(진입 22m·이탈 26m 히스테리시스): 절차 ①표적 멈춤 확인 ②사수 정지 ③시위 충전 ④발사. (잠든 표적은 근접 급소로)
      const stTh=calm?0.8:0.6,_sRaw=(best._spd||0)<(a._stH?stTh+0.5:stTh);a._stH=_sRaw?1:0;   /*랩단독 ★정지 판정 3차 교정: 종전 히스테리시스(+2)가 '유지' 구멍 — 조준 진입 후 사슴이 5.5(화면 2.75m/s)로 걸어 나가도 조준·발사 유지됐음. 이제 방심 1.6/해제 2.6·경계 1.2/2.2 — 보이는 보행=즉시 조준 해제*/
      a._bStil=_sRaw?(a._bStil||0)+dt:Math.max(0,(a._bStil||0)-dt*2);const stl=_sRaw&&a._bStil>=5;a._hold=stl?1:0;/*랩단독 ★정지 확인 5유닛(사용자 지정) — 잔걸음은 완전 리셋 대신 2배속 감쇠(연속 5초를 영영 못 채우는 교착 방지). 발사 순간 정지(_sRaw)는 불변*/   /*랩단독 ★완전 정지 '확인': 표적이 2유닛 연속 멈춰 있는 걸 보고 나서야 조준 개시(멈추는 척에 활 안 듦)*/   // ★정지 문턱: 방심=3.5(멈춰 뜯는 중 + 잔걸음까지 — 화면 ~1.75m/s. 종전 6은 어슬렁 보행(3m/s)에도 조준하는 시각 부조화) vs 도주·경계=1.5(완전 정지). 1.5 전면 적용은 가감속 노이즈로 '조준 70% 마비' 전력 — 히스테리시스 +2
      if(!stl){a._alW=0;a.action=((a._sp2||0)<((a.action==='주시')?0.6:0.18))?'주시':(a.sneak?'잠행':'추적');}/*★주시 라벨 히스테리시스: 잠행 가다서다가 0.25 문턱을 스치며 잠행↔주시 진동(78회/4일)*/   /*랩단독 ★존 안 표적 대기: 사수가 실제로 서서 기다리면 '주시'(정지 확인 카운트 중) — 걷는 중엔 잠행/추적. 5초 확인 도입으로 늘어난 정당 대기가 교착 지표에 오탐되던 것 정리*/
      else if(!(calm||best.hp<BD.hp)&&(a._alW=(a._alW||0)+dt)>8){a._bkOff=lifeGM+28;a._bm2=best;a._alW=0;}   /*랩단독 ★눈싸움 손절 → 지속 후퇴 상태 발령(아래 블록이 42m까지 완주 — 종전엔 26m 존 경계 이탈 순간 리셋돼 조준↔물러남 진동)*/
      else if(BD.atk>0&&(()=>{let al2=0,na=null,nd=1e9;const R7=a._mzOK?18:12;/*★몰이 히스테리시스: 성립 12/해제 18(동일 문턱=사격↔집결 진동)*/for(const o of s.agents){if(o===a||o._dead||o.job!=='hunter')continue;const d7=Math.abs(o.px-a.px)+Math.abs(o.py-a.py);if(d7<R7)al2++;if(d7<nd){nd=d7;na=o;}}
        if(al2>=1)a._mzT=lifeGM+10;if(al2>=1||((a._mzT||0)>lifeGM)){a._mzOK=1;return false;}a._mzOK=0;/*★몰이 시간 래치 10초: 수렴-발산 루프 차단, 단독 고립은 짧게*/   // 몰이 성립 → 사격 절차로
        a.action='집결';a._hold=0;if(na){const dx7=na.px-a.px,dy7=na.py-a.py,d8=Math.hypot(dx7,dy7)||1,mv7=Math.min(d8,L_WALK*1.25*dt);
          const nx7=a.px+dx7/d8*mv7,ny7=a.py+dy7/d8*mv7;if(!(TR.terrain&&TR.terrain.isBlocked(Math.floor(nx7),Math.floor(ny7)))){a.px=nx7;a.py=ny7;}}return true;})()){}   // ★위험 종 사격은 동료 1+ 대동 — 부족하면 가장 가까운 동료에게 걸어가 합류(라벨만 붙이고 서 있던 교착 수정)
      else if(!(calm||best.hp<BD.hp)||losRk(a.px,a.py,best.px,best.py)){if(a.action!=='저격')a.action='대치';}   /*★사선 미확보(바위)도 대치 — 8초 손절·후퇴가 자동으로 각을 바꿔줌*/   /*랩단독 ★경계 표적 진정 대기=대치(최대 8유닛 후 손절 후퇴) — 조준 라벨과 분리*/
      else if(!(a._acd<=0&&a._aimT>=4.0-HSK_W(a)*0.14)){if(a.action!=='저격')a.action=a._acd>0?'재장전':'조준';}   /*랩단독 ★재장전(6유닛)·조준(시위 1.4~1.9유닛) 분리 — '조준 10초' 착시 제거*/
      else{a._alW=0;a._acd=12;if(BD.pred===2){a._bkOff=lifeGM+20;a._bm2=best;}/*★호랑이=쏘고 즉시 물러나기(치고 빠지기): 커밋 고착 후 18m 소모전 지속 노출→돌진 사망 3/3일(H15 위반) — 발사마다 후퇴 발령, 다시 누우면 재접근*/const sk=HSK_W(a),pc=Math.max(0.3,0.80+sk*0.015-rd*0.009);   // ★숙련 반영 명중률(정지 표적·조준 완료): 20m 레벨0 62%→레벨5 69%→레벨10 77%, 10m 71~86% — 궁술은 수련. 어려운 건 여전히 접근
        const _sz=Math.min(1,Math.pow(BD.r,1.7));   // ★표적 크기 보정 r^1.7: 사슴 1·토끼 0.44·늑대 0.92 — 활로 토끼가 어려운 건 물리(그래서 실제론 덫이 정도)
        const ph=Math.min(0.95,_sz*(calm?pc:pc*(best.hp<BD.hp?0.45:0.25))*(best.hp<BD.hp?1.3:1)),hit=_rw()<ph;   // 경계 표적=string jump ×0.25(활 유효사거리가 짧은 실제 이유), ★부상 표적은 회피 둔화 ×0.45 — 출혈 피로로 몸을 못 던짐. 부상 보정 ×1.3, 명중 선판정+착탄 재검(비유도)
      const T=Math.max(0.1,rd/MOB_ARROW_V)/*랩단독 ★최소비행 0.5→0.1유닛: 옛 클램프가 50m 이내 전 사격을 1초(실전)로 고정 — 실효 20m/s로 명목(50m/s)의 40%였음. 이제 20m=0.4초 진짜 50m/s*/,bs2=Math.hypot(best._vx||0,best._vy||0);   // 비행시간 + ★리드 = 실측 속도(관성 필터 뒤 실제 이동 벡터) × 비행시간 — 질주·속보·출혈 감속이 자동 반영(상태 추정 리드는 질주 도입 후 계속 빗나갔음)
      const axp=best.px+(bs2>1e-3?best._vx/bs2:0)*(best._spd||0)*T*0.9,ayp=best.py+(bs2>1e-3?best._vy/bs2:0)*(best._spd||0)*T*0.9;
      const aer=(best._spd||0)*T*0.55;   // ★조준 오차 ∝ 표적 속도×비행시간: 방심(정지)=정확, 질주자=리드가 크게 흔들려 자주 빗겨감 — 실측 리드의 저격수화 방지
      const ix=hit?axp+(_rw()-0.5)*aer:axp+(_rw()-0.5)*(4+aer),iy=hit?ayp+(_rw()-0.5)*aer:ayp+(_rw()-0.5)*(4+aer);
      let cc=false;if(hit&&BD.brave>0){let grp=0;if(BD.pred)for(const o of s.agents)if(!o._dead&&o.job==='hunter'&&Math.abs(o.px-a.px)+Math.abs(o.py-a.py)<10)grp++;   // ★몰이: 사수 곁 3인+이면 맹수가 돌진 못 함(협동사냥의 가치)
        cc=_rw()<BD.brave*best.tmp*(BD.pred?(grp>=3?0.08:(BD.pred===2&&best.hp<BD.hp?0.75:(BD.pred===1?0.5:0.35))):(rd<8?0.3:0));}   /* ★부상 🐯=역습 75%(사냥감이 아니라 재앙 — 몰이 3인만이 억제) · 🐺 0.5 */   // ★반격 선판정: 초식=근거리 피격 시만, 맹수=원거리 화살에도 사수에게 돌진
      (s._fx=s._fx||[]).push({x1:a.px,y1:a.py,x2:ix,y2:iy,T:T,t:T,h:hit,tg:best,dmg:(calm?2:1)*(s.econ&&s.econ._bowQ||1)/*★활 티어(§9 3차): 데미지=장비(제작 품질) 몫(§6) — 마을 활 품질 ×1.0~1.25(발수 보존: 사슴2·멧돼지3 유지, 호랑이만 7→6발). 랩(econ 없음)=1*/,cc:cc,a:a});s._shots=(s._shots||0)+1;if(hit)s._hitsN=(s._hitsN||0)+1;a.action='저격';}}
    else{a._eng=0;a._stH=0;a._alW=0;a.action=a.sneak?'잠행':(best.st==='flee'?'추적':'접근');}}   // ★추적(달리기 2×)=진짜 도주(flee) 전용. ★경계(fcd 잔여)는 도주가 아님 — 접근/잠행 유지(경계 사슴에 달려들면 스스로 도주 트리거: 55m 개시 후 관측된 무한 추격 루프의 주범)
  if(s._fx&&s._fx.length){for(const q of s._fx){q.t-=dt;   // ★화살 비행 → 착탄 처리(피해·반격·놀람은 화살이 닿는 순간)
    if(q.t>0&&!q.done){const pr2=1-q.t/(q.T||1),ax2=q.x1+(q.x2-q.x1)*pr2,ay2=q.y1+(q.y2-q.y1)*pr2;   // ★휙— 스침 감지: 비행 중 화살 2.5m 안의 동물(표적이든 옆의 무리원이든)은 45%로 놀라 튐(빗맞아도 조용하지 않음)
      if(pr2>0.15)for(const m2 of s.mobs){if(m2.hp<=0||m2.st==='flee'||m2.fcd>0)continue;const ddx=m2.px-ax2,ddy=m2.py-ay2,_zg=MOB_DEF[m2.type].zig,_w2=ddx*ddx+ddy*ddy;if(_w2>(_zg?16:6.25))continue;
        if(!q._wz)q._wz=new Set();if(q._wz.has(m2))continue;q._wz.add(m2);if(_rw()<(_zg?(_w2<4?0.9:0.55):(_w2<1.44?0.45:0.18))){m2.fcd=12;(s._fW=s._fW||{}).whizz=(s._fW.whizz||0)+1;}}/*계측*/}   // 개체당 1발 1회 판정 — 귓전(1.2m) 45%·근처 통과 18%(살깃 소리는 늘 알아채진 못함). 질주는 도주 진입이 자동 발동
    if(q.t<=0&&!q.done){q.done=1;const tg=q.tg;
      if(TR.rock){const dq=Math.hypot(q.x2-q.x1,q.y2-q.y1),nq=Math.ceil(dq);for(let iq=1;iq<nq;iq++){const tq=iq/nq,xx=Math.floor(q.x1+(q.x2-q.x1)*tq),yy=Math.floor(q.y1+(q.y2-q.y1)*tq);if(inG(xx,yy)&&TR.rock[idx(xx,yy)]){q.x2=q.x1+(q.x2-q.x1)*tq;q.y2=q.y1+(q.y2-q.y1)*tq;q.h=false;break;}}}   /*★화살 바위 차단: 벽에 박힘*/
      {const dq2=Math.hypot(q.x2-q.x1,q.y2-q.y1),nq2=Math.max(2,Math.ceil(dq2/1.2));let icp=null,icT=1;   /*★몸통 콜라이더: 비행 선분의 첫 몸이 가로챔 — 겹친 사슴은 가까운 놈이 맞고, 빗나간 화살도 몸엔 박힘*/
        for(let iq=1;iq<=nq2&&!icp;iq++){const tq=iq/nq2,ax9=q.x1+(q.x2-q.x1)*tq,ay9=q.y1+(q.y2-q.y1)*tq;
          for(const m9 of s.mobs){if(m9.hp<=0||m9.st==='dead'||m9.st==='hide')continue;const r9=MOB_DEF[m9.type].r*1.3;
            if(Math.abs(m9.px-ax9)<r9&&Math.abs(m9.py-ay9)<r9){icp=m9;icT=tq;break;}}}
        if(icp&&icp!==q.tg){q.x2=q.x1+(q.x2-q.x1)*icT;q.y2=q.y1+(q.y2-q.y1)*icT;q.tg=icp;q.h=true;q.dmg=(((icp.st==='graze'||icp.st==='raid'||icp.st==='prowl'||icp.st==='sleep'||icp.pause>0)&&!(icp.fcd>0))?2:1)*(s.econ&&s.econ._bowQ||1)/*★활 티어(§9 3차) — 가로챈 몸에도 같은 활*/;q.cc=false;}}
      for(const m3 of s.mobs){if(m3.hp<=0||m3.st==='flee'||m3.fcd>0||(q.h&&m3===tg))continue;const dx3=m3.px-q.x2,dy3=m3.py-q.y2,_z3=MOB_DEF[m3.type].zig,_w3=dx3*dx3+dy3*dy3;if(_w3>(_z3?16:6.25))continue;
        if(_rw()<(_z3?(_w3<4?0.9:0.55):(_w3<1.44?0.45:0.18))){m3.fcd=12;(s._fW=s._fW||{}).impact=(s._fW.impact||0)+1;}}   // ★착탄 소음(계측): 화살이 땅에 박히는 소리에 주변 놀람 — 20m 단거리는 1프레임 착탄이라 비행 스침 체크가 못 돌던 구멍. 🐇=4m·55~90%(한 발 실패=무리째 굴로)
      if(q.h&&tg&&tg.hp>0&&tg.st!=='dead'&&Math.abs(tg.px-q.x2)+Math.abs(tg.py-q.y2)<1.6*MOB_DEF[tg.type].r){/*★착탄 유효반경=몸통 크기(사슴 1.6 유지·토끼 1.0)*/tg.hp-=q.dmg;tg.fcd=20;   // ★유도탄 금지: 화살은 조준점(리드 예측)에 떨어질 뿐 — 표적이 비행 중 벗어났으면 회피(방심·직선 이동은 리드가 맞아 명중, 갈지자·급변침은 빠져나감)
        if(tg.hp<=0){s._kA=(s._kA||0)+1;kill(tg);tg.rot=60+MOB_DEF[tg.type].hp*8;if(q.a&&!q.a._dead){tg._hk=q.a;q.a._carc=tg;q.a.action='명중';q.a._tgt=null;}}   // ★사체 클레임 — 도살하러 가야 함
        else{if(q.a&&!q.a._dead&&!(q.a._tgt&&q.a._tgt!==tg&&q.a._tgt.hp>0&&q.a._tgt.st!=='dead')){q.a._tgt=tg;q.a._tgtG=lifeGM;q.a._lbx=tg.px;q.a._lby=tg.py;}/*랩단독 ★기존 전담이 살아있으면 lock 덮어쓰기 금지(이놈저놈 찔끔 봉인). 부상 대기 제거 — 즉시 자국 추적(72m 포복 수정으로 재도주 트리거 해소됨)*/   // ★피 냄새: 부상 입힌 사수는 이 개체를 끝까지 전담(마무리 책임)
          if(q.cc){goCharge(tg,q.a);if(tg.type==='🐺')for(const o2 of s.mobs){if(o2===tg||o2.type!=='🐺'||o2.hp<=0||o2.st==='dead'||o2.gid!==tg.gid)continue;if(Math.abs(o2.px-tg.px)+Math.abs(o2.py-tg.py)<25){goCharge(o2,q.a);break;}}}}}   /* ★🐺 협공: 팩원 1마리 동시 돌진(양방향 포위 — 혼자 늑대 팩 건드리면 감당 못 함) */
      else if(tg&&tg.hp>0&&tg.st!=='dead'&&Math.abs(tg.px-q.x2)+Math.abs(tg.py-q.y2)<5){if(q.h)s._dodgeN=(s._dodgeN||0)+1;if(_rw()<0.5){tg.fcd=14;(s._fW=s._fW||{}).nearMiss=(s._fW.nearMiss||0)+1;}}}}   // 회피/빗나감 — 곁에 박힌 화살 소리에 놀라 멀리 이탈(50%)
    s._fx=s._fx.filter(q=>q.t>-0.6);}   // 착탄 후 0.6분 잔상(빗나간 화살이 땅에 박혀 있음)
  if(s._blood&&s._blood.length){for(const b of s._blood)b.t-=dt;s._blood=s._blood.filter(b=>b.t>0);}   // 핏자국 증발(45분)
  reapDead(s);   // ★사망자 정리(agent 제거 + 인구 감소)
}

// =============================================================================
// ═══ [C] 본체 브리지 — 여기부터는 블록이 아니라 이식 어댑터(zone.js 접합부) ═══
// =============================================================================
const ENABLED = process.env.ENABLE_WILDLIFE !== '0';   // 기본 켜짐. '0'만 완전 no-op (ENABLE_VILLAGES 패턴)

// 랩 종 → 본체 animals.js 카탈로그 id (클라 렌더·사체 drops가 카탈로그 기반이라 본체 파이프 그대로 탐).
// hp 스케일: 랩 hp ×10 ≈ 카탈로그 hp (사슴 3→30, 토끼 1→10, 멧돼지 6→60, 늑대 4→40, 호랑이 14→140≈130).
const MAIN_TYPE = { '🦌': 'deer', '🐇': 'arctic_hare', '🐗': 'wild_boar', '🐺': 'wolf', '🐯': 'tiger' };
// ★[T1195] 사냥 고기 = 몸이 잡은 마리 × kg — econ 정본 손잡이(`sim/economy-sim.js T1195_HUNT_REAL` · 켬 기본 · `=0` = 종전)와 같은 env 를 읽는다(종 기록만 · 세계 규칙 0).
const T1195_HUNT_REAL = process.env.T1195_HUNT_REAL === '1'; // ★[PM land1049] 끔 기본(`=1` 켬) — 켬 판 서버 1020 400날 인구 3,617 → 1,848 · 빈 마을 1 → 15(사냥 · 식사 몸 같이 · 가상 시계) · 켤 날 T1209
const HP_SCALE = 10;
const Animals = require('./animals');   // ★[T622] 존 짐승 칸(`faunaOn`·`faunaOut`) — 아래 5a 가 부른다

const H = {};                       // zone.js 주입(호스트)
let _ready = false;
const S = { mobs: [], agents: [], gameRich: new Map(), crop: new Map(), forestCells: [], day: 0, V: null };
let _viewRect = { x0: 0, x1: 0, y0: 0, y1: 0 };
let _rockM = null, _forM = null;    // 셀 lazy 메모(0=미계산 1=아님 2=맞음)
const _chunkForest = new Map();     // chunkKey → [{cx,cy}...] (지형 정적 — 청크 단위 캐시)
let _activeSig = '', _setVer = 0, _dayI = 0;
const _proxies = new Map();         // pid → agent 프록시 (지속 객체 — 몹 m.tgt 참조가 tick을 넘어 살아있어야 함)
const _shadows = new Map();         // mid → 본체 mobs 브리지(shadow)
const _gidSeen = new Set();         // 무리 스폰 로그 1회용
let _nextWid = 1, _tickAgents = []; // _tickAgents: 이번 틱 프록시 스냅샷(reapDead splice와 무관하게 피해 정산)
let _warProxyPool = null;           // §4-4 P3: 실체 전쟁 병사 위협 프록시 풀(warThreats 주입 — GC 최소, index 재사용)
const _stats = { ms: 0, peak: 0, ticks: 0, spawned: 0, deaths: 0, hits: 0, charges: 0, flees: 0, maxSpd: {} };
let _lastStatLog = 0;

// ═══ [C] ★[T1237 · T1255] 고라니 — 손잡이 `T1237_WATER_DEER`(켬 기본 · `=0` 끔 · 부팅 때 읽는다) ═══
//   ★무엇: 사슴(🦌 → `deer` · 꽃사슴 쪽) 자리는 그대로 두고 **고라니가 제 자리(물가)에서 따로** 선다. 블록(B)은 **한 글자도 안 고친다** —
//     블록의 `updateMobs(s, step)` 는 상태 `s` 하나를 받는 함수다 ⇒ 고라니는 **둘째 상태 `SW`** 로 같은 함수를 한 번 더 부른다(규칙 사본 0 ·
//     풀뜯기 · 경계 · 도주 · 지침 · 출혈 · 부상 눕기 · 잠 · 무리 웨이포인트 · 분리가 사슴과 같은 줄이다 — "같은 몸 · 같은 규칙").
//   ★왜 둘째 상태인가(한 상태에 섞으면): 블록의 초식 마릿수 식(`preyN` ↔ 숲 서식 `target` · 넘치면 아무 초식이나 지운다)이 고라니를 사슴 몫으로 센다 —
//     ⓐ 고라니가 서는 만큼 사슴 · 멧돼지 · 토끼가 덜 서고(카드 "지금 사슴과 겹치지 않게"의 반대) ⓑ 물가 고라니가 넘치면 숲 사슴이 지워진다(서로 밀어내기).
//     둘째 상태면 마릿수 · 서식 · 무리 번호 · 웨이포인트가 따로다 ⇒ 같은 칸에 둘이 서도 서로의 몫을 안 건드린다(보고 §6 코너 케이스 표).
//   ★둘째 상태가 다른 것 셋(이 판 동안만 · `finally` 로 되돌린다):
//     ① 먹잇감 섞음 `MOB_PREY` = [고라니] — 블록 스폰이 고르는 종(사슴3 · 멧돼지1 · 토끼2 → 고라니). 내보내는 `preyIds`(T1195)는 모듈 적재 때 이미 지었다(무변).
//     ② 숨을 곳 `TR.forest` = 고라니 칸(물가 ∪ 숲) — 블록이 숲을 읽는 세 자리가 고라니에겐 "숨을 곳"이다: 서식 칸 거름 · 도주 방향(숲 쪽 먼저) · 잠자리.
//        서식 칸(스폰 · 웨이포인트) = 물가(`chunk._wildClass` 'riverside' — `decideVillageType` 의 220px 네 방향 물 · 사본 0) ∩ 마을 100m(`MOB_AV0`) 밖(숲 밴드와 같은 규칙).
//        습지 · 갈대 술어는 세계에 없다(T450 머리말) → 물가 하나(회부).
//     ③ 위협 = 사람 · NPC · 병사 프록시를 **그대로 비춘 그림자**(같은 자리 · 같은 소음 칸 · 일은 'idle' — 사냥꾼 실행층(287행)은 이 판에서 안 돈다 ·
//        실행은 첫 판이 이미 했다) + 첫 판의 맹수(늑대 · 호랑이 — 사람과 같은 무게 1). 둘째 상태엔 맹수가 안 선다: 지킴이 둘(🐺 · 🐯 · 굴속 `hide` ·
//        무한 대기 · 그림자 0)이 블록의 맹수 출현 문(`!wolfN` · `!tigN`)을 닫는다(굴림 0).
//   ★고라니 값(랩 단위 · 새 수 = 출처 · 셈 · 보고 §1 고증 표):
//     hp 2 = 카탈로그 같은 몸 칸(small) 가운데 21.5 → ÷ HP_SCALE · spd 5.4 = 질주 14.1 m/s(Garland 1983 곡선식 · 18.5kg — 종 실측 없음) ÷ 블록 질주 배 2.6 ·
//     flee 36 = 도주 개시 평균 36m(Cooke & Farrell 1981 · 야생 22번) · alert 44 = 36 × 쳐다봄 23m ÷ 도주 19m(Tian · 둘 다 그 연구의 평균) ·
//     grp [1, 2] = 혼자 · 짝(발정기 짝 · 어미와 새끼 — Deer Initiative · 위키 "solitary") · r 0.59 = 사슴 r 1 × (18.5 ÷ 88.5)^⅓(몸 크기 비 · 같은 꼴 몸) ·
//     slp [0.42, 0.67] = 멧돼지 칸 그대로(낮 쉼) — 북한산 무인 카메라(정상민 · 신금철 · 김의경 2025 『농업생명과학연구』 59(5) 111~118): 숲에서 밤 몫이 고라니 70.27% ·
//       멧돼지 70.85%(거의 같다 · 습지 83.64 · 77.03%) · 두 종 다 해 진 직후 · 해 뜨기 전 봉우리. (Δ 0.92 · 0.93 은 초록에 종마다 따로 적힌 값 — 두 종 사이 겹침이 아니다 ·
//       종 사이 겹침은 미확인) · 백과(2024) "낮에도 하지만 교란이 있는 곳에서는 주로 밤" ·
//     col = 사슴 색(랩 그림 전용 · 서버 미사용) · atk 0 · brave 0(사람에게 대들지 않는다 — Tian "공격 반응 0").
//   ★몸짓 칸 `_ps`(그림자 → 존 몹 칸 `ps` · 끔이면 안 선다): 1 = 엎드림(잠 · 숨을 곳에서 경계 — "덤불에 낮게 엎드려 버티다 마지막에 튄다" ·
//     "뛰고 나서 조금 가서 엎드린다" — 보고 §1) · 2 = 풀 뜯기(풀뜯기 중 서 있는 때 `pause > 0`) · 0 = 그 밖(서기 · 걷기 · 뛰기는 클라가 속도로).
//   ⚠끔 = 아래 함수들이 한 번도 안 불린다(훑기 · 재합성 · 틱 · 동기 자리마다 `if (T1237)` 하나) — 블록 굴림 · 그림자 · 로그 · 존 몹 칸 그대로.
const T1237 = Animals.waterDeerOn();
const WD = '고라니';                // 랩 종 키(이모지가 없는 종 — 블록은 종 키를 MOB_DEF 조회 · 몇 종 비교에만 쓴다)
const WD_DEF = { hp: 2, atk: 0, spd: 5.4, flee: 36, alert: 44, brave: 0, grp: [1, 2], pred: 0, col: '#cd9b63', r: 0.59, slp: [0.42, 0.67] };
if (T1237) { MOB_DEF[WD] = WD_DEF; MAIN_TYPE[WD] = 'water_deer'; }
const _wdSentinel = (type, gid) => ({ px: -99, py: -99, type, gid, hp: MOB_DEF[type].hp, tmp: 1, stam: 1, hun: 0, ang: 0, pause: 0, cd: 0, fcd: 0, cvo: 0, cvt: 0, flk: 0, st: 'hide', _hid: Infinity, _t1237Sentinel: 1 });
const SW = { mobs: [_wdSentinel('🐺', -1), _wdSentinel('🐯', -2)], agents: [], gameRich: null, crop: new Map(), forestCells: [], huntCells: [], day: '', V: null, _gid: 1e9 };
let _wdCov = null, _wdVer = 0, _wcF = null;
const _wdAg = new WeakMap(), _wdPredPool = [];
// ═══ [D] ★[T1917] 몸짓 칸 `_ps` 를 그림판 종에도 — 사슴(🦌 → `deer` · 손잡이 `T1424_DEER_SHEET`) · 호랑이(🐯 → `tiger` · `T1631_TIGER_SHEET`) ═══
//   종 손잡이(켬 기본 · `'0'` 만 끔 — welcome 칸과 같은 술어 · 부팅 때 읽는다)가 끔이면 그 종 그림자엔 칸이 안 선다(틱 바이트 종전).
//   상태를 읽기만 한다 — 짐승 행동 · 굴림(`_rw`) · 세계 값 0. 값은 고라니 길(`_wdPose`)과 같은 뜻: 1 엎드림 · 2 뜯기(머리 숙임) · 0 그 밖(클라가 속도로).
//   🦌: 잠 `sleep` → 1 · 풀뜯기 중 서 있음(`graze` · `pause > 0`) → 2 · 경계 `alert` 는 서서 얼어붙기라 0(고라니의 "숨을 곳에서 엎드림"은 고라니만).
//   🐯: 잠 `sleep` · 늘어짐 `rest`(포식 뒤 · 추격 포기 뒤 — 블록이 제자리에 둔다) → 1 · 사체에 닿아 먹는 `feed`(사체 1 m 안 — 다가가는 걸음은 0) → 2.
//   여우(`red_fox`)는 블록 종이 아니다(레거시 배회 몹 — 멈춤은 1.5초 서기뿐) → 칸 없음(보고 §1).
const _T1917 = { '🦌': process.env.T1424_DEER_SHEET !== '0', '🐯': process.env.T1631_TIGER_SHEET !== '0' };
function _t1917Pose(lm) {
  if (lm.st === 'sleep') return 1;
  if (lm.type === '🦌') return (lm.st === 'graze' && lm.pause > 0) ? 2 : 0;
  if (lm.st === 'rest') return 1;
  if (lm.st === 'feed') { const c = lm.tgt; return (c && Math.hypot(c.px - lm.px, c.py - lm.py) <= 1) ? 2 : 0; }
  return 0;
}
const _wdStats = { runs: 0, skips: 0, cut: 0, maxN: 0, lastN: 0, habitat: 0, scanned: 0, riverside: 0 };
/** 그 자리(px)의 야생 서식 — 호스트가 주면 그것(하네스의 가짜 땅), 아니면 정본 `chunk._wildClass`(사본 0). */
function _wdClassOf(px, py) {
  if (!_wcF) { const C = require('./chunk'); _wcF = (typeof H.wildClass === 'function') ? H.wildClass : ((x, y) => C._wildClass(H.ZONE_ID, x, y)); }
  return _wcF(px, py);
}
/** 고라니 훑기 — 첫 판 훑기(`_stepScans` · 숲 · 바위)가 끝낸 청크를 **따로** 한 줄씩 · 숨을 곳 격자(물가 ∪ 숲 — 숲은 첫 판이 이미 잰 `_forM`)와
 *  서식 칸(물가 ∩ 마을 100m 완충 밖 — 숲 밴드와 같은 완충 규칙).
 *  ★몫 = 첫 판 훑기와 **한 주머니 4ms**(같은 수 · 새 수 0): `t0` = 이 틱 첫 판 훑기를 열기 전 시각 — 첫 판이 쓰고 남은 만큼만 돈다
 *    (첫 판이 4ms 를 다 쓴 틱엔 0줄 · 첫 판 큐가 비면 4ms 통째). 실존 판(보고 §6 µs 표 — 훑는 동안 고라니 몫을 따로 두면 그 틱이 4 → 8ms) 뒤 고쳤다.
 *  ⚠첫 판 훑기 안에 끼우지 않는다 — 그 고리는 벽시계 4ms 로 줄을 끊는다(칸마다 일이 늘면 판마다 끝내는 줄 수가 바뀌어 사슴 서식이 서는 판이 밀린다 ·
 *    하네스 ④ 가 잡은 그 자리). 첫 판이 먼저 제 4ms 를 다 돌고 나서 이 고리가 남은 시간만 본다 → 첫 판 줄 수 · 차례 그대로. 끝낸 청크가 있으면 true(→ 서식 재합성). */
let _wdJob = null;
function _t1237StepScans(keys, t0) {
  const cc = H.chunkManager.chunkSize / 32, vils = _villageCells(), AV2 = MOB_AV0 * MOB_AV0;
  let done = false;
  while (Date.now() - t0 < 4) {
    if (!_wdJob) {   // 다음 일감 = 첫 판이 끝냈고 고라니 몫이 아직 없는 활성 청크
      for (const k of keys) { const e = _chunkForest.get(k); if (e && !e.wd) { const p = k.split('_'); _wdJob = { e, cx: +p[0], cy: +p[1], row: 0, wd: [] }; break; } }
      if (!_wdJob) break;
    }
    const j = _wdJob, y = j.cy * cc + j.row;
    if (y < NY) for (let x = j.cx * cc, xe = Math.min(NX, j.cx * cc + cc); x < xe; x++) {
      const i = y * NX + x, riv = _wdClassOf(x * 32 + 16, y * 32 + 16) === 'riverside';
      _wdCov[i] = (riv || _forM[i]) ? 1 : 0;
      _wdStats.scanned++;
      if (!riv) continue;
      _wdStats.riverside++;
      let inBuf = false;
      for (const v of vils) { const dx = x - v.cx, dy = y - v.cy; if (dx * dx + dy * dy < AV2) { inBuf = true; break; } }
      if (!inBuf) j.wd.push({ cx: x, cy: y });
    }
    if (++j.row >= cc) { j.e.wd = j.wd; _wdJob = null; done = true; }
  }
  return done;
}
/** 서식 재합성 — 숲 밴드 재합성(`_rebuildHabitat`)과 같은 때 · 같은 청크. */
function _t1237Habitat(keys) {
  const wc = [];
  for (const k of keys) { const e = _chunkForest.get(k); if (e && e.wd) for (const c of e.wd) wc.push(c); }
  SW.huntCells = wc; SW.forestCells = wc; SW._wild = null; _wdVer++;
  _wdStats.habitat = wc.length;
}
/** 고라니 판 — 첫 판(사슴 · 멧돼지 · 토끼 · 맹수 · 사냥꾼) 뒤에 같은 블록 함수를 둘째 상태로 한 번. */
function _t1237Tick() {
  if (Animals.faunaOut('water_deer', H.ZONE_ID)) {   // [T622] 존 칸 — 열도는 고라니 '없음'(손잡이 켬일 때만 참) · 낳지도 않는다(5a 처럼 낳고 거두는 되풀이 0)
    let cut = 0;
    for (const lm of SW.mobs) if (lm.type === WD) { lm.rot = -1; if (lm._shadow) _dropShadow(lm); cut++; }
    if (cut) { SW.mobs = SW.mobs.filter((lm) => lm.type !== WD); _wdStats.cut += cut; }
    return;
  }
  let live = 0;
  for (const lm of SW.mobs) if (lm.type === WD) live++;
  if (!live && !SW.huntCells.length) { _wdStats.skips++; return; }   // 뷰에 물가도 고라니도 없으면 판을 안 연다(굴림 0)
  SW.agents.length = 0;
  for (const pr of S.agents) {
    let c = _wdAg.get(pr);
    if (!c) { c = { job: pr.job, state: 'idle', home: pr.home || { cx: 0, cy: 0 }, _arm: 0 }; _wdAg.set(pr, c); }
    c.job = pr.job; c.px = pr.px; c.py = pr.py; c.hp = pr.hp; c.sneak = pr.sneak; c._sp2 = pr._sp2; c._hold = pr._hold; c._esk = pr._esk || null; c._hsk = pr._hsk;
    SW.agents.push(c);
  }
  let np = 0;
  for (const m of S.mobs) {
    if (m.st === 'dead' || m.st === 'hide') continue;
    const D = MOB_DEF[m.type]; if (!D || !D.pred) continue;
    let c = _wdPredPool[np]; if (!c) { c = { job: 'pred', state: 'idle', home: { cx: 0, cy: 0 }, _arm: 0, hp: 1 }; _wdPredPool[np] = c; }
    c.px = m.px; c.py = m.py; np++;
    SW.agents.push(c);
  }
  SW.gameRich = S.gameRich; SW.V = S.V; SW.day = S.day + '/' + _wdVer;
  const keep = MOB_PREY.slice(), f0 = TR.forest;
  MOB_PREY.length = 0; MOB_PREY.push(WD); TR.forest = _wdCov;
  try { updateMobs(SW, 1 / H.TICK_HZ); }
  finally { TR.forest = f0; MOB_PREY.length = 0; for (const t of keep) MOB_PREY.push(t); }
  _wdStats.runs++;
  let n = 0; for (const lm of SW.mobs) if (lm.type === WD && lm.st !== 'dead') n++;
  _wdStats.lastN = n; if (n > _wdStats.maxN) _wdStats.maxN = n;
}
/** 몸짓 칸 — 1 엎드림 · 2 풀 뜯기 · 0 그 밖(머리말 ★몸짓 칸). */
function _wdPose(lm) {
  if (lm.st === 'sleep') return 1;
  if (lm.st === 'alert') { const x = Math.floor(lm.px), y = Math.floor(lm.py); return (inG(x, y) && _wdCov[idx(x, y)]) ? 1 : 0; }
  return (lm.st === 'graze' && lm.pause > 0) ? 2 : 0;
}

// ★어댑터 주입점: 랩 카메라 뷰 → 본체 '활성 청크 bbox'(셀). 블록 텍스트 무수정 — 함수 선언 바인딩 재할당.
//   (랩 원본 _mobView도 전역 view/CELL을 typeof 가드로 읽는 주입 설계 — 본체에선 이 재바인딩이 그 주입.)
_mobView = function () { return _viewRect; };

// 마을 셀 좌표 목록(시뮬+레거시 — 서식 밴드 필터 기준). 지형·마을은 부팅 후 정적 → 1회 구축.
let _vilCells = null;
function _villageCells() {
  if (_vilCells) return _vilCells;
  _vilCells = [];
  const sim = (H.simVillages && H.simVillages()) || null;
  if (sim) for (const v of sim) _vilCells.push({ cx: v.cx, cy: v.cy });
  if (H.legacyVillages) for (const v of H.legacyVillages) _vilCells.push({ cx: v.x / 32, cy: v.y / 32 });
  return _vilCells;
}

// 활성 청크 스캔(1회 캐시): 숲 셀 목록 + rock/forest 격자 eager 채움(0/1 — TR가 플레인 배열로 조회).
//   ★서식 밴드: 랩과 동일 실체 — 블록의 s.huntCells 주입점에 '전 마을 100m(MOB_AV0) 완충 밖 숲'을 공급.
//   (뷰가 마을을 품으면 근처 숲이 전부 완충 안 → 서식지 0 = 취락 주변 야생 공백(고증). dfOf 소프트 회피는
//   앵커 마을만 알지만 이 필터는 전 마을 하드 컷 — 랩 '마을 안 하드 제외 huntCells'의 본체 등가물.)
//   ★비용: 지형 판정 ~12-16ms/청크(1024셀) — 한 틱에 다 하면 히치. 행 슬라이스 큐로 틱당 ≤4ms 상환,
//   청크 하나 끝날 때마다 서식지 재합성(스폰이 점진 개시 — 텔레포트 후 풀 뷰 ~2-3초).
let _scanQ = [];   // [{key,cx,cy,row,band[]}] — 뒤에서 꺼냄
function _enqueueScans(keys) {
  _scanQ.length = 0;
  for (const k of keys) if (!_chunkForest.has(k)) { const p = k.split('_'); _scanQ.push({ key: k, cx: +p[0], cy: +p[1], row: 0, band: [] }); }
}
function _stepScans() {
  if (!_scanQ.length) return false;
  const t0 = Date.now(), cc = H.chunkManager.chunkSize / 32, vils = _villageCells(), AV2 = MOB_AV0 * MOB_AV0;
  let done = false;
  while (_scanQ.length && Date.now() - t0 < 4) {
    const j = _scanQ[_scanQ.length - 1], y = j.cy * cc + j.row;
    if (j.pre) { _t1416Pub(j.key, j.pre, cc); _scanQ.pop(); done = true; continue; }   // ★[T1416 ①] 미리 훑어 둔 청크 — 이 차례에 격자로 옮긴다(훑은 것과 같은 값 · 같은 차례)
    const L = j.rm ? (j.row * cc - j.cx * cc) : 0;   // ★[T1416 ①] 미리 훑기 일감(`rm`) = 청크 제 칸에 · 그 밖 = 종전 격자
    if (y < NY) for (let x = j.cx * cc, xe = Math.min(NX, j.cx * cc + cc); x < xe; x++) {
      const i = y * NX + x, px = x * 32 + 16, py = y * 32 + 16;
      if (j.rm) j.rm[L + x] = H.isRockTileLocal(px, py) ? 1 : 0; else
      _rockM[i] = H.isRockTileLocal(px, py) ? 1 : 0;
      const f = H.terrainMod.getForestMultiplier(H.ZONE_ID, px, py) > 1.5;
      if (j.rm) j.fm[L + x] = f ? 1 : 0; else
      _forM[i] = f ? 1 : 0;
      if (!f) continue;
      let inBuf = false;
      for (const v of vils) { const dx = x - v.cx, dy = y - v.cy; if (dx * dx + dy * dy < AV2) { inBuf = true; break; } }
      if (!inBuf) j.band.push({ cx: x, cy: y });
    }
    if (++j.row >= cc) {
      if (j.rm) { _t1416Rdy.set(j.key, { rm: j.rm, fm: j.fm, band: j.band }); _scanQ.pop(); continue; }   // ★[T1416 ①] 미리 훑기 끝 — 격자 · 청크 캐시엔 아직 안 싣는다(깨움 차례에 `_t1416Pub`)
      if (_chunkForest.size > 4096) _chunkForest.clear();   // 메모리 봉인(장기 운행 시 존 전체 캐시 방지)
      _chunkForest.set(j.key, { band: j.band });
      _scanQ.pop(); done = true;   // 청크 완성 — 서식지 재합성 신호
    }
  }
  return done;
}

// 서식지 재합성: 활성 청크의 캐시된 밴드 셀 합집합 → 블록의 huntCells 우선 경로(src=huntCells)로 주입.
//   forestCells도 같은 밴드: huntCells가 비면 블록 폴백(src=forestCells)이 완충 안 숲으로 되돌아가
//   마을 옆 스폰이 부활하는 구멍을 막는다(밴드 0 = 스폰 0 = 취락 야생 공백).
function _rebuildHabitat(keys) {
  const fc = [];
  for (const k of keys) { const e = _chunkForest.get(k); if (e) for (const c of e.band) fc.push(c); }
  S.huntCells = fc;
  S.forestCells = fc;
  S._wild = null; _setVer++;   // 서식지 재계산 트리거(블록 if(!s._wild) 경로) + _vfs 서명 무효화
  if (T1237) _t1237Habitat(keys);   // ★[T1237] 고라니 서식 칸도 같은 때 같은 청크에서(끔 = 이 줄 안 돈다)
}

// 마을 완충(MOB_AV0/AV1) 기준점: 뷰 중심 최근접 마을(시뮬 마을 → 없으면 레거시 마을) — 랩은 단일 마을 설계라
//   hall 하나만 받음. 다마을 존에선 '뷰에 가장 가까운 마을'로 근사(뷰=플레이어 주변이므로 체감상 정확). §인계.
function _updateVillageAnchor() {
  const vcx = (_viewRect.x0 + _viewRect.x1) / 2, vcy = (_viewRect.y0 + _viewRect.y1) / 2;
  let best = null, bd = Infinity;
  const sim = (H.simVillages && H.simVillages()) || null;
  if (sim) for (const v of sim) { const d = (v.cx - vcx) * (v.cx - vcx) + (v.cy - vcy) * (v.cy - vcy); if (d < bd) { bd = d; best = { cx: v.cx, cy: v.cy }; } }
  if (H.legacyVillages) for (const v of H.legacyVillages) { const cx = v.x / 32, cy = v.y / 32, d = (cx - vcx) * (cx - vcx) + (cy - vcy) * (cy - vcy); if (d < bd) { bd = d; best = { cx, cy }; } }
  if (best) { if (!S.V) S.V = { hall: { cx: 0, cy: 0 } }; S.V.hall.cx = best.cx; S.V.hall.cy = best.cy; }
  else S.V = null;   // 마을 0 → 완충 없음(자유 서식)
}

// ── 본체 mobs 브리지(shadow) ──
// ═══ [C] ★사냥꾼 두뇌 — 전쟁실험실 7998~8037 이식(생활 층 100% 마감) ═══
//   블록(287행~)은 a._bm(표적)·a.sneak·a._carc를 '소비'하는 실행층(조준·사격·근접·도살·회피) — 원문 무수정 원칙.
//   여기는 그걸 '정하는' 두뇌: 사냥 우선순위 = 회수(내 사체) > 부상 lock 추적(핏자국) > 커밋 표적 > 신규 스캔
//   (경제화 스코어: (거리+30)×상태×위험÷수율) > 사냥터 밀도 셀 수색. 잠행 판정·프레임 가드(몰림 감지·갈아타기·
//   잠행 히스테리시스)까지 랩 동형. 이동은 본체 소유(좌표 단일 작성자): moveTo 대신 목표 셀 기록(_hgx/_hgy) →
//   tick()이 본체 npc.targetX/Y로 역전달(경로 스무딩·벽·물은 zone.js 이동층 담당). 치환: life→s · dGM→dt ·
//   a._fgl(econ 식량 잉여 가중)=0 폴백(식 유지 — 미연결 시 무효과).
// ★[T1326] 사냥꾼 몸의 판 시계 배율 — 생활층 정본(`villages.t1295S` — 직업 · 손잡이 · 시계 판정 하나)을 읽는다 · 없으면 1.
let _t1326V = null;
function _t1326S(rp) { if (!rp) return 1; if (_t1326V === null) { try { _t1326V = require('./villages'); } catch (e) { _t1326V = false; } } return (_t1326V && _t1326V.t1295S) ? _t1326V.t1295S(rp) : 1; }
function _hunterBrain(a, s, dt) {
  const bMoveTo = (a2, cx, cy) => { a2._hgx = cx; a2._hgy = cy; a2._hgo = 1; return true; };   // 목표 기록(성공은 본체 경로층이 판정 — stuck·재경로 흡수)
  // ★★[T158 2026-09-07] **보이는 사냥은 장부의 연출이다.**
  //   여태 이 두뇌는 제 속도로 잡았고 그 kill 은 곳간·장부와 무관했다(랩 규약 "전투는 연출").
  //   그러니 **관객이 보는 사냥과 세계가 세는 사냥이 다른 수**였다. 이제 하루 예산을 장부에서 읽는다.
  //   ⓐ 잡은 수 세기 — 실행층(287행 블록 · **원문 무수정**)이 사체를 물리면 `a._carc` 가 새로 앉는다.
  //      그 갈림을 여기서 본다(블록을 안 고치고 세는 유일한 자리).
  if (a._carc && a._carc !== a._carcSeen) { if (T1439_CALL_CARRY) _t1439CoOf(a, s); a._carcSeen = a._carc; const rp0 = a._real; if (rp0) { if (T1416_CARRY_HOME && a._t1393) a._t1416P = MAIN_TYPE[a._carc.type] || null; else { rp0._huntKil = (rp0._huntKil || 0) + 1; if (T1195_HUNT_REAL) { const sp = MAIN_TYPE[a._carc.type]; if (sp) { const o = rp0._t1195Sp || (rp0._t1195Sp = {}); o[sp] = (o[sp] || 0) + 1; } } } } }   // ★[T1416 ④] 켬(사냥판 대리) = 잡은 수 대신 도살을 기다린다 — 다 바르면 손에(`_t1416Done`)
  //   ★[T1195] 켬 = 쓰러뜨린 그 짐승의 종도 같은 자리에서 적는다 — 하루 경계에 그 마리 그대로 곳간에 든다(`villages._t1195HuntIn` · 끔 = 이 칸이 안 선다)
  //   ⓑ 예산 소진 — **새 표적을 안 잡는다**. 이미 물어 둔 사체는 마저 바른다(그건 어제 센 그 마리다).
  //      예산을 못 읽는 판(주입 없음·되돌림)은 `Infinity` 라 종전 그대로다.
  if (typeof H.huntBudgetOf === 'function' && !(a._carc && a._carc.st === 'dead' && a._carc.rot > 0)) {
    let left = Infinity; try { left = H.huntBudgetOf(a._real); } catch (e) {}
    if (!(left > 0)) {
      a._bm = null; a._tgt = null; a._cm = null; a.sneak = false;
      if ((a.dwell = (a.dwell || 0) - dt) > 0) return;
      bMoveTo(a, a.home.cx, a.home.cy); a.action = '귀환'; a.dwell = 24 + _rw() * 24;
      return;
    }
  }
  // ── 프레임 가드(랩 8030~8037 — dwell 무관 매 프레임) ──
  if (a._bm) {
    const b2 = a._bm, ded = b2.hp <= 0 || b2.st === 'dead', fle = b2.st === 'flee';
    if (b2.st === 'flee' || b2.fcd > 0) { if ((a._cpt = (a._cpt || 0) - dt) <= 0) { a._crn = (a._cpx !== undefined && Math.hypot(b2.px - a._cpx, b2.py - a._cpy) < 6 && Math.hypot(b2.px - a.px, b2.py - a.py) < 30) ? 1 : 0; a._cpx = b2.px; a._cpy = b2.py; a._cpt = 4; } } else { a._crn = 0; a._cpx = undefined; }   /*★몰림 감지*/
    if (!ded && b2 !== a._tgt && (b2.st === 'flee' || b2.fcd > 0) && Math.hypot(b2.px - a.px, b2.py - a.py) > 60) {   /*★부상 lock(핏자국)은 예외 — 무조건 끝까지*/ /*★유일한 갈아타기: 표적이 도주로 60m+ 벌어짐 → 근처(55m) 방심 사슴 체크*/
      let sw = null, sd = 1e9;
      for (const m2 of s.mobs) {
        if (m2 === b2 || m2.hp <= 0 || m2.st === 'dead' || m2.st === 'hide' || MOB_DEF[m2.type].pred) continue;
        if (!((m2.st === 'graze' || m2.st === 'prowl' || m2.st === 'sleep' || m2.pause > 0) && !(m2.fcd > 0))) continue;
        const r2 = Math.hypot(m2.px - a.px, m2.py - a.py); if (r2 < 55) { const s2 = (r2 + 30) / Math.pow(MOB_DEF[m2.type].hp, 0.7); if (s2 < sd) { sd = s2; sw = m2; } }
      }
      if (sw) { a._cm = sw; a._bm = sw; a.dwell = 0; }
    }
    const _sn2 = (b2.hp < MOB_DEF[b2.type].hp) ? 72 : Math.min(MOB_SNEAK_IN, MOB_DEF[b2.type].alert * 1.2);
    const d2b = ded ? 1e9 : Math.hypot(b2.px - a.px, b2.py - a.py), want = !ded && !fle && d2b < _sn2 + (a.sneak ? 8 : 0);
    if (want !== a.sneak) { a.sneak = want; a.dwell = Math.min(a.dwell || 0, 0.5); }   // ★프레임 잠행 가드: 낡은 플래그로 기어가거나 도주 링까지 걸어 들어가는 것 방지 — 전환 즉시 재계획
  }
  // ── 재조준(랩 7998~8022 — 사냥 우선순위: 회수 > 전담 추적 > 신규 표적 > 밀도 셀 수색) ──
  if ((a.dwell = (a.dwell || 0) - dt) > 0) return;
  if (a._carc && a._carc.st === 'dead' && a._carc.rot > 0) { a.sneak = false; a._bm = null; bMoveTo(a, Math.round(a._carc.px), Math.round(a._carc.py)); a.action = '회수'; a.dwell = 8; return; }   // ★내 사냥감 사체로 직행(도살·수확은 전투 루프. 부패·늑대와 시간 싸움)
  let best = null, bm = null;
  if (s.mobs && s.mobs.length) {
    let bd = 1e9;   // ★원거리 발견(포착 130m)
    if (a._tgt && a._tgt.hp > 0 && a._tgt.st !== 'dead' && Math.hypot(a._tgt.px - a.px, a._tgt.py - a.py) < (a._tgt.hp < MOB_DEF[a._tgt.type].hp ? 130 : MOB_HUNT_R * 2.5)) bm = (MOB_DEF[a._tgt.type].pred && !((a._tgt.st === 'sleep' || a._tgt.st === 'feed' || a._tgt.st === 'rest' || a._tgt.pause > 0) && !(a._tgt.fcd > 0))) ? bm : a._tgt;   // ★부상 lock: 초식=끝까지 · 맹수=방심일 때만 재교전
    if (!bm && a._cm && a._cm.hp > 0 && a._cm.st !== 'dead' && a._cm.st !== 'hide' && lifeGM - (a._cmG || 0) < 60 && (!MOB_DEF[a._cm.type].pred || a._cm.st === 'sleep' || a._cm.st === 'feed' || a._cm.st === 'rest' || a._cm.pause > 0)) bm = a._cm; else if (!bm) a._cm = null;   /*★무부상 커밋 손절 60초 — 죽거나 잃기 전엔 자동 재평가 없음*/
    if (!bm) {
      for (const mo of s.mobs) {
        if (mo.hp <= 0 || mo.type === '🐯' || mo.st === 'hide') continue; if (losRk(a.px, a.py, mo.px, mo.py)) continue; /*★포착=시야 확보만*/ const MD3 = MOB_DEF[mo.type];
        const rr = Math.hypot(mo.px - a.px, mo.py - a.py);
        const calm3 = mo.st === 'graze' || mo.st === 'raid' || mo.st === 'prowl' || mo.st === 'sleep' || mo.st === 'feed' || mo.pause > 0;
        if (MOB_DEF[mo.type].pred && !(mo.st === 'sleep' || mo.st === 'feed' || mo.st === 'rest' || (mo.pause > 0 && mo.st !== 'stalk' && mo.st !== 'chase'))) continue;   /*★맹수 커밋=진짜 취약 상태만(사체 미끼·취침 기회 사냥)*/
        const cl3 = (mo._hcl && mo._hcl !== a && !mo._hcl._dead && (lifeGM - (mo._hclG || 0)) < 20) ? (MD3.atk > 0 ? 0.5 : 3) : 1;   // ★위험 종=동료 표적에 수렴(협동), 초식=분산
        const wnd3 = mo.hp < MD3.hp && rr < MOB_HUNT_R * 1.8;
        if (rr > (wnd3 ? MOB_HUNT_R * 1.8 : (calm3 ? 216 : ((mo.st === 'flee' || mo.fcd > 0) ? 50 : 130)) * Math.pow(0.85, losFT(a.px, a.py, mo.px, mo.py) / 4))) continue;   /*★반경 게이트=지각 한계 × 숲 감쇠(4m당 0.85)*/
        const d = (rr + 30) * (wnd3 ? 0.55 : 1) * (calm3 ? 0.6 : ((mo.st === 'flee' || mo.fcd > 0) ? 2.6 : 1)) * cl3 * (1 + MD3.atk * 0.8) / (Math.pow(MD3.hp, 0.7) * (MD3.atk ? 1 : (1 - 0.5 * (a._fgl || 0))));   /*★표적 경제화: 가까운 토끼보다 60m 사슴, 사슴 멀면 멧돼지가 창발*/
        if (d < bd) { bd = d; bm = mo; }
      }
      if (bm) { if (a._cm !== bm) a._cmG = lifeGM; a._cm = bm; }
    }
    if (bm) {
      bm._hcl = a; bm._hclG = lifeGM; a._onTrail = false; const dx = a.px - bm.px, dy = a.py - bm.py, dd = Math.hypot(dx, dy) || 1;
      if (bm === a._tgt && bm.hp < MOB_DEF[bm.type].hp && dd > 26) {   /*★추종 26m — 부상 표적 60m 밖=눈에서 사라짐 → 핏방울을 순서대로 밟아 추적*/
        const bb = nextBlood(s, a, bm);
        if (bb) { best = { cx: Math.round(bb.x), cy: Math.round(bb.y) }; a._onTrail = true; a._lbx = bb.x; a._lby = bb.y; }
        else if (a._lbx !== undefined && Math.hypot(a._lbx - a.px, a._lby - a.py) > 3) { best = { cx: Math.round(a._lbx), cy: Math.round(a._lby) }; a._onTrail = true; }   // 다음 방울이 없으면 마지막 자국 지점까지
        else { a._tgt = null; a._lbx = undefined; bm = null; }   /*★자국 끊김=진짜 놓침 — 실위치 직행(ESP) 금지, 수색 전환*/
      }
      if (bm && !best) {
        const fin = MOB_DEF[bm.type].atk === 0 && ((bm === a._tgt && bm.hp < MOB_DEF[bm.type].hp && bm.st === 'flee') || (a._crn && (bm.st === 'flee' || bm.fcd > 0)));   /*★마무리 돌입=초식 전용(부상 도주·몰림)*/
        const so = (bm.st === 'sleep' || fin) ? 0 : (dd < MOB_HUNT_R * 0.6 ? MOB_HUNT_R * 0.92 : Math.min(dd, MOB_HUNT_R * 0.92));
        best = { cx: Math.round(bm.px + dx / dd * so), cy: Math.round(bm.py + dy / dd * so) };   // 20m 잠복 간격, 잠든 표적만 바짝(급소)
      }
    }
  }
  a._bm = bm || null; const _snR = (bm && bm.hp < MOB_DEF[bm.type].hp) ? 72 : (bm ? Math.min(MOB_SNEAK_IN, MOB_DEF[bm.type].alert * 1.2) : MOB_SNEAK_IN);   /*★부상 표적=72m부터 포복(도주 링 밖)*/
  a.sneak = !!(bm && Math.hypot(bm.px - a.px, bm.py - a.py) < _snR && bm.st !== 'flee');   /*★잠행 개시=종별 min(55, 경계×1.2)*/
  if (!best) { const m = s.gameRich, src = (s.huntCells && s.huntCells.length) ? s.huntCells : s.forestCells; for (let t2 = 0; t2 < 8; t2++) { const c = src[(_rw() * src.length) | 0]; if (!c) break; if (Math.hypot(c.cx - a.work.cx, c.cy - a.work.cy) <= 9 && m && (m.get(c.cx + ',' + c.cy) || 0) > 8) { best = c; break; } } }   // 몹 없으면 사냥터 밴드의 밀도 셀(작업 앵커 ±9)
  if (best && bMoveTo(a, best.cx, best.cy)) a.action = bm ? ((bm.st === 'flee' || a._onTrail) ? '추적' : (a.sneak ? '잠행' : '접근')) : '수색'; else a.action = '사냥';   /*★추적=flee·핏자국 전용*/
  a.dwell = 16 + _rw() * 28;   // 추격 시 더 자주 재조준(몹 따라감)
}

function _makeShadow(lm) {
  const mt = MAIN_TYPE[lm.type] || 'deer';
  const sh = {
    mid: 'w' + (_nextWid++), dbId: null, isWild: true, type: mt,
    x: lm.px * 32, y: lm.py * 32, z: 0, floor: 0, homeX: lm.px * 32, homeY: lm.py * 32,
    packId: 'wild' + lm.gid, vx: 0, vy: 0,
    hp: Math.max(1, Math.round(lm.hp * HP_SCALE)), maxHp: Math.round((MOB_DEF[lm.type] || { hp: 1 }).hp * HP_SCALE),
    aggroTarget: null, lastAttackAt: 0, wanderUntil: 0, tameProgress: 0, tameOwner: null, tameOwnerName: null,
    dirty: false, _wildRef: lm,
  };
  H.mobs.set(sh.mid, sh); H.chunkManager.insertMob(sh);
  _shadows.set(sh.mid, sh); lm._shadow = sh; lm._lsh = sh.hp;
  _stats.spawned++;
  return sh;
}
function _dropShadow(lm, keepInMobs) {
  const sh = lm._shadow; if (!sh) return; lm._shadow = null;
  _shadows.delete(sh.mid);
  if (!keepInMobs && H.mobs.has(sh.mid)) {
    H.mobs.delete(sh.mid); H.chunkManager.removeMob(sh);
    H.broadcast({ type: 'mob_removed', mid: sh.mid });
  }
}
// kill() 미러 — 랩 kill은 updateMobs 클로저 내부라 외부 호출 불가. 동일 5필드 + rot(랩 kill과 동일 분포).
//   corpsed: 본체 경로(tryAttack/화살)가 이미 spawnCorpse 하므로 사체 중복 생성 방지 플래그.
function _extKill(lm) {
  lm.hp = 0; lm.st = 'dead'; lm.rot = 52 + _rw() * 36; lm.tgt = null; lm.raidK = null;
  lm._corpsed = 1; _stats.deaths++;
  _dropShadow(lm, true);   // 본체 mobs 제거·broadcast는 본체 사망 경로가 수행(중복 제거 방지) — 링크만 해제
}

// 본체 전투 경로(근접 tryAttack·화살 stepArrows)가 wild 몹을 때렸을 때 — hp는 본체가 이미 차감(sh.hp).
function onMobHit(sh, dmgMain, attacker) {
  if (!ENABLED || !_ready) return;
  const lm = sh && sh._wildRef; if (!lm || lm.st === 'dead') return;
  lm.hp = sh.hp / HP_SCALE; lm._lsh = sh.hp;      // 본체 hp → 랩 hp 동기(브리지 단일 진실)
  if (lm.hp <= 0) { _extKill(lm); return; }
  lm.fcd = 20; lm.pause = 0;                      // 피격 놀람(랩 화살 착탄 fcd=20 등가)
  const D = MOB_DEF[lm.type];
  if (attacker && D && D.brave > 0) {             // 랩 근접 반격 규칙 미러(멧돼지·늑대·호랑이 ×0.45)
    const pr = _proxies.get(attacker.pid);
    if (pr && pr.hp > 0 && _rw() < D.brave * (lm.tmp || 1) * 0.45) { goCharge(lm, pr); _stats.charges++; }
  }
}

function init(host) {
  if (!ENABLED) { console.log(`[${host.ZONE_ID}] 🐾 wildlife: ENABLE_WILDLIFE=0 — 비활성(no-op)`); return; }
  Object.assign(H, host);
  // ★★[T146 2026-09-06] **빈 Map 을 채운다.** `S.gameRich` 는 여태 빈 Map 이라 몹이 늘
  //   `MOB_WILD_RICH` 기본값으로만 섰다 — 마릿수 식(`vg/L_GAMEMAX×MOB_DENS` :89)은 이미 개체군을
  //   읽게 짜여 있었는데 **읽을 것이 없었다.** 마을 생활층이 그 장부를 갖게 됐으니 여기 연결한다.
  //   ⚠사본을 만들지 않는다 — 값을 복사해 오면 두 장부가 갈린다. `get`/`has` 만 위임하는 **얇은 보기**다
  //     (이 파일이 쓰는 것은 `get`·`has`·`size`·`delete`·`set` 뿐이고, 쓰기는 정본으로 간다).
  if (typeof host.gameRichAt === 'function') {
    S.gameRich = {
      get: (k) => host.gameRichAt(k), has: (k) => host.gameRichAt(k) !== undefined,
      set: () => {}, delete: () => false,            // 쓰기는 정본(마을 하루 틱)이 한다 — 여기서 안 쓴다
      get size() { return host.gameRichSize ? host.gameRichSize() : 0; },
      values: function* () {}, entries: function* () {}, [Symbol.iterator]: function* () {},
    };
  }
  NX = Math.ceil(host.ZONE.zoneWidth / 32); NY = Math.ceil(host.ZONE.zoneHeight / 32); N = Math.max(NX, NY);
  _rockM = new Uint8Array(NX * NY); _forM = new Uint8Array(NX * NY);   // ~NX×NY bytes ×2 (한반도 8.9M셀 ≈ 17.8MB)
  TR.terrain.isBlocked = (x, y) => H.isTerrainBlockedLocal(x * 32 + 16, y * 32 + 16);   // 물+바위 — NPC 이동과 동일 판정
  // rock/forest는 플레인 Uint8Array(0/1) 직접 인덱싱 — 활성 청크 스캔(_scanChunk)이 eager 채움.
  //   미활성 영역은 0(=없음)으로 읽힘: LoS·숲 판정이 완화되는 fail-open — 몹은 뷰(활성 bbox) 안에만 존재해 영향 미미.
  TR.rock = _rockM;
  TR.forest = _forM;
  if (T1237) { _wdCov = new Uint8Array(NX * NY); SW.gameRich = S.gameRich; _wcF = null; }   // ★[T1237] 숨을 곳 격자(물가 ∪ 숲 · 훑은 칸만 1) — 켬일 때만 짓는다
  // ★[T350] 흐름 주입 — 호스트가 주면 그걸, 안 주면 종전 그대로(`Math.random` · 랩·하네스 전용 가지)
  _rw = (typeof host.rng === 'function') ? host.rng : Math.random;
  _ready = true;
  console.log(`[${host.ZONE_ID}] 🐾 wildlife ON — 동물 AI 블록(마을실험실 §4-4) 이식: 5종(🦌🐇🐗🐺🐯)${T1237 ? ' + 고라니(T1237 · 둘째 상태)' : ''}, 그리드 ${NX}×${NY}셀, dt=1/${host.TICK_HZ}유닛(1유닛=1초=1게임분)`);
}

// 6) 의 몸통 — 랩몹 하나 → shadow 동기(+신규 스폰 로그·상태 전이 계측·사망/hide/디스폰 처리). ★[T1237] 두 상태(첫 판 `S` · 고라니 `SW`)가 같은 이 함수를 지난다
//   (종전 6) 고리의 몸통 글자 그대로 — `continue` → `return` · 무리 마릿수를 세는 목록만 인자 `list`).
function _syncLab(lm, liveSet, list) {
  if (lm.st === 'dead') {
    if (!lm._corpsed) {   // 랩 내부 사인(포식·돌진 반격 등) — 본체 사체 생성(도살 가능·💀 렌더)
      lm._corpsed = 1; _stats.deaths++;
      _dropShadow(lm);
      try { H.spawnCorpse({ type: MAIN_TYPE[lm.type] || 'deer', x: lm.px * 32, y: lm.py * 32 }, null); } catch (e) {}
    }
    return;   // 사체는 랩에만 잔존(늑대 feed) — rot 소진 시 랩 필터가 정리
  }
  if (lm.st === 'hide') { if (lm._shadow) _dropShadow(lm); lm._sx = lm._sy = undefined; liveSet.add(lm); return; }   // 🐇 굴속 — 본체에선 사라짐(재등장 시 속도 측정 리셋)
  const sh = lm._shadow || _makeShadow(lm);
  sh.x = lm.px * 32; sh.y = lm.py * 32;
  // 실측 속도 = 틱간 변위 × TICK_HZ (m/s). ※랩 내부 m._spd는 dt를 max(0.05,dt)로 나누는 '표시용 지표'라
  //   dt=1/30에선 ×0.667 저평가(실제 이동량은 정확) — 브리지·속도 검증은 변위 실측을 쓴다.
  const dxp = lm.px - (lm._sx !== undefined ? lm._sx : lm.px), dyp = lm.py - (lm._sy !== undefined ? lm._sy : lm.py);
  lm._sx = lm.px; lm._sy = lm.py;
  const rl = Math.hypot(dxp, dyp), rSpd = rl * H.TICK_HZ;
  sh.vx = rl > 1e-9 ? (dxp / rl) * rSpd * 32 : 0; sh.vy = rl > 1e-9 ? (dyp / rl) * rSpd * 32 : 0;   // px/s(클라 facing)
  H.setMobHp(sh, Math.max(1, Math.round(lm.hp * HP_SCALE)), 'wild'); lm._lsh = sh.hp;   // ★[T954] 존 몹 hp 는 존의 짐승 HP 문으로(조용한 낱말 · 하한 1 은 이 식 그대로)
  if (_T1917[lm.type]) sh._ps = _t1917Pose(lm);   // ★[T1917] 그림판 종 몸짓 칸(머리말 [D]) · 종 손잡이 끔 = 안 선다
  H.chunkManager.updateMobChunk(sh);
  liveSet.add(lm);
  // 계측: 상태 전이(도주·돌진) + 종별 최고 실측 속도(검증: 🦌 질주 ≈13m/s=416px/s). <60 가드=텔레포트성 잡값 배제
  if (rSpd > (_stats.maxSpd[lm.type] || 0) && rSpd < 60) _stats.maxSpd[lm.type] = rSpd;
  if (lm.st !== lm._pst) {
    if (lm.st === 'flee') _stats.flees++;
    if (lm.st === 'charge' || lm.st === 'huff') { _stats.charges++; if (process.env.WILDLIFE_DEBUG) console.log(`[wl] ${lm.type} ${lm._pst || '?'}→${lm.st} @(${lm.px | 0},${lm.py | 0})`); }
    lm._pst = lm.st;
  }
  if (!_gidSeen.has(lm.gid)) {   // 무리 스폰 로그(gid당 1회)
    _gidSeen.add(lm.gid); if (_gidSeen.size > 800) _gidSeen.clear();
    let n = 0; for (const o of list) if (o.gid === lm.gid) n++;
    const hd = S.V ? Math.round(Math.hypot(lm.px - S.V.hall.cx, lm.py - S.V.hall.cy)) : -1;
    console.log(`[${H.ZONE_ID}] 🐾 spawn ${lm.type}×${n} gid=${lm.gid} @(${lm.px | 0},${lm.py | 0})셀${hd >= 0 ? ` 마을거리 ${hd}m` : ''}`);
  }
}

// ═══ [C] ★★[T1331 2026-11-16] 짐승 몸 보임 다리 — 손잡이 `T1331_BEAST_BODY`(끔 기본 · `'1'` 만 켬 · villages · zone 과 같은 글자) ═══
//   켬: 블록(B)을 **안 돌린다** — 블록은 뷰에 든 서식 칸의 풍부도로 몹을 낳고(스폰 · 맹수 굴림) 뷰를 떠나면 지운다(디스폰 · 넘친 초식 이탈) = 없던 몸 · 사라진 몸이다.
//   대신 몸 표(`beast-body.current` — 마을 하루가 쥔 그 몸들)에서 켜진 청크 칸에 선 몸을 **존 몹으로 세운다**(1초에 한 번 · `mid = 'b' + 몸 id` · DB 행 없음 — 몸 표가 정본).
//   존 몹이 된 몸은 존 몹 고리(배회 · 도주)가 걷기고 · 사람 공격 · 화살 · NPC 의 죽음 길 셋이 죽인다(zone `respawnMobLater` 켬 갈래가 몸 표에 죽음으로 적는다 · 다시 낳기 0) ·
//   먹이 길들이기(`tryFeed`)가 길들이면 몸 표에서 나가 길든 짐승(DB 행)이 된다 · 존 경계 띠는 T1321 문이 몸 칸을 실어 넘긴다(zone 켬 갈래).
//   청크가 꺼지면 그 자리(px → 칸)를 몸 표에 적고 존 몹만 걷는다(몸은 그 칸에 그대로 — 사라짐 0). 사냥꾼 두뇌(블록 몹 표적)는 이 판에서 안 선다(회부 — 랩 블록 무수정).
//   ⚠끔 = 이 절이 한 번도 안 불린다(`tick` 첫 줄 · 아래 `if (T1331)`).
const T1331 = process.env.T1331_BEAST_BODY === '1';
const _t1331Mat = new Map();   // 존 몹 mid → 몸
let _t1331Tk = 0;
const _t1331St = { show: 0, hide: 0, tame: 0, lost: 0, peak: 0 };
function _t1331Show() {
  const B = require('./beast-body').current; if (!B) return;
  if ((++_t1331Tk) % ((H.TICK_HZ | 0) || 30)) return;
  const act = H.getActiveChunkKeys(), cm = H.chunkManager, cs = cm.chunkSize;
  const on = (x, y) => act.has(cm.keyOf(Math.floor(x / cs), Math.floor(y / cs)));
  for (const [mid, b0] of _t1331Mat) {
    const b = B.W.bodies.get(b0.id);
    if (!b) { _t1331Mat.delete(mid); continue; }        // 죽음 · 넘어감 · 길듦 — 존 문이 이미 몸 표에 적었다
    if (b.tr) continue;                                  // 넘는 중(T1321 문이 쥐고 있다 — 숨김 · 답 기다림)
    const m = H.mobs.get(mid);
    if (!m) { _t1331Mat.delete(mid); B.diedAt(b.id, 'seen'); _t1331St.lost++; continue; }   // 존 몹이 문 밖에서 빠졌다(다시 낳기 손잡이 끔 등) — 죽음으로 센다
    if (m.tameOwner) {                                   // 길듦 — 몸 표에서 나가 길든 짐승(DB 행)으로
      B.tameAt(b.id); delete m._t1331; _t1331Mat.delete(mid); _t1331St.tame++;
      try { if (H.t1331Keep) H.t1331Keep(m); } catch (e) {}
      continue;
    }
    if (!on(m.x, m.y)) {                                 // 청크가 꺼졌다 — 몸은 그 칸에 남는다
      H.mobs.delete(mid); cm.removeMob(m); H.broadcast({ type: 'mob_removed', mid });
      _t1331Mat.delete(mid); B.hideAt(b, m.x, m.y, m.hp); _t1331St.hide++;
      continue;
    }
    B.follow(b, m.x, m.y);
  }
  for (const b of B.W.bodies.values()) {
    if (b.mat || b.tr) continue;
    const x = b.cx * 32 + 16, y = b.cy * 32 + 16;
    if (!on(x, y)) continue;
    const A = Animals.ANIMALS[b.sp] || {}, maxHp = A.hp || 10, hp = b.hp > 0 ? Math.min(b.hp, maxHp) : maxHp;
    const m = { mid: 'b' + b.id, dbId: null, type: b.sp, x, y, z: 0, floor: 0, homeX: x, homeY: y, packId: null, vx: 0, vy: 0, hp, maxHp,
      aggroTarget: null, lastAttackAt: 0, wanderUntil: 0, tameProgress: 0, tameOwner: null, tameOwnerName: null, dirty: false, _t1331: b.id };
    H.mobs.set(m.mid, m); cm.insertMob(m);
    H.broadcast({ type: 'mob_spawn', mob: { mid: m.mid, type: m.type, x: m.x, y: m.y, hp: m.hp, maxHp: m.maxHp, tameOwner: null, tameOwnerName: null } });
    B.showAt(b, m.mid, hp); _t1331Mat.set(m.mid, b); _t1331St.show++;
  }
  if (_t1331Mat.size > _t1331St.peak) _t1331St.peak = _t1331Mat.size;
}
// ═══ [C] ★★[T1393 2026-11-20 · S7 · ★재민 11-19 판정 10 "사냥꾼이나 플레이어가 근처로 오면 도망가야 하고"] 사냥판 — 손잡이 `T1393_HUNT_CHASE`(끔 기본 · `'1'` 만 · 몸 판 `T1331_BEAST_BODY` 켬 안에서만) ═══
//   몸 표의 몸은 평소 표의 행이다(하루 30걸음 · 7날 번식 — `beast-body.js`). 깨우는 이(일하는 사냥꾼 몸 · 사람)가 다가오면 그 둘레 몸이 **깨어나**
//   랩 블록 두뇌(위 [B] `updateMobs` — 경계 · 도주 · 무리 패닉 · 탈진 · 사냥꾼 실행층 · 무수정)로 선다. 사람이 떠나고 몸이 가라앉으면 그 자리 · 그 상처 그대로 표로 돌아간다.
//   ★생성 0 · 사라짐 0 — 깨어남 = 그 몸(`b.mat = 1`) · 잠듦 = `hideAt`(칸 · hp) · 죽음 = `diedAt`(사냥꾼이 쓰러뜨림 'hunt' · 그 밖 'seen'). 몸 표 보존식(`audit`) 그대로.
//   ★깨우는 문 하나 — 보는 사람 곁(종전 `_t1331Show` 의 존 몹)과 사냥꾼 곁이 같은 문이다: 깨어남 반경 = 그 종의 경계 반경(`MOB_DEF.alert`)과
//     사냥꾼 두뇌의 방심 포착 반경(`_hunterBrain` 줄의 216 m — 랩 `driveHunters` 같은 수) 가운데 큰 쪽(경계 반경만이면 토끼 20 m 는 사냥꾼이 못 본다 — 보고 회부).
//     보는 사람의 활성 청크 안에 선 깬 몸은 존 몹 그림자(`_syncLab` — 종전 블록 판 그대로)로도 선다(맞히기 · 그리기).
//   ★판 = 깨우는 이의 무리터(몸 표 `homeAt` — 사냥꾼 일터 칸 · 사람 칸) 하나에 블록 상태 하나. 깬 몸은 깨운 이의 판에 든다. 판마다 초식 ≤ `MOB_CAP`(50 — 랩 한 화면 상한 ·
//     블록이 그 위를 덜어 내니 그 수에서 깨우기를 멈춘다 · 센다). 블록의 스폰 · 덜기 · 맹수 출현은 이 판에서 안 선다(뷰 숲 0 · 목표 = 깬 초식 수 — 아래 `_t1393Vf`).
//   ★시간 — 랩 1유닛 = 1게임분 · 판은 1유닛씩 걷는다(랩 `driveHunters(1); updateMobs(s, 1)` — T1396 자 그대로). 틱의 유닛 = 사냥꾼 몸 배율(`t1295S` · 판 시계 5,760)
//     ÷ TICK_HZ(사냥꾼 두뇌 dt 와 같은 축 · 운영 시계 = 1/30). 판 시계(게임분)는 `_gmOfEl`(DL = 운영 하루 ÷ 배율) — 밤 · 경계 기억이 사냥꾼 하루와 같은 축.
//   ★사냥꾼 몸 — 일하는 사냥꾼(생활층 `_huntOn` · T1393 은 뷰 밖도 두뇌 갈래)이 일터 900 px 안에 들면 판이 그 몸을 쥔다(`_t1393Own` — 존 이동 문이 안 옮긴다).
//     두뇌(`_hunterBrain` 그대로)가 정한 목표로 랩 걸음(`L_WALK` × 잠행 0.5 · 추적/회수 2 · 속보 1.25 · 조준 0.02 — 아래 tick 4b 와 같은 배속)으로 걷고,
//     틱 끝에 그 자리를 몸에 적는다(`H.t1393Put` — 존 `_desPut` 문). 막히면 옆으로(랩 `walk` 의 앞 세 갈래) · 랩 BFS · 여울 길은 없다(회부).
//     `_huntOn` 이 0(밤 · 요양 · 귀가)이 되면 놓는다. 다침은 tick 7) 과 같은 문(`damagePlayer`).
//   ★죽는 길 = 쫓아 잡은 것 하나 — 하루 규칙(`beast-body.hunt`)은 이 켬에서 안 부른다(villages `_t1331DaySteps`). 잡은 마리 → 두뇌 ⓐ 가 `_huntKil` · 종(`_t1195Sp`) →
//     하루 경계 `_t1195HuntIn` ① 이 정본 드롭 kg 그대로 곳간에(T1195).
//   ⚠끔 = 이 절이 한 번도 안 불린다(`tick` 첫 줄 · `T1393` 거짓).
const T1393 = T1331 && process.env.T1393_HUNT_CHASE === '1';
// ★★[T1461 2026-11-23 · T1432 회부 1 · 2 · 3 · PM 11-22 · ★재민 판정 36] 보는 사람이 없어도 짐승은 사람을 친다 — 손잡이 `T1461_BEAST_UNSEEN`('1' 만 켬 · `T1432_NPC_DEATH` 안 ·
//   사냥판(T1393) 세계 — 짐승이 몸으로 사는 세계). 끔 = 아래 한 줄도 안 돈다(깨우는 이 = 일하는 사냥꾼 · 활성 자리 사람 — 종전).
//   종전: 판을 깨우는 이가 **일하는 사냥꾼 몸**과 **보는 사람 곁 사람**뿐이었다(아래 `_t1393Tick` 1) — 채집꾼 · 나무꾼 · 농부 · 캐러밴 · 다쳐 귀가하는 사냥꾼은
//     짐승 몸 곁에 서 있어도 판에 안 들어 맞을 수가 없었다(보는 이 없는 판 야생 피해 0타 · 사냥꾼은 HP 60 밑이면 판에서 놓여 다시 안 맞는다 — 랩은 요양 귀가 중에도 맞는다).
//   켬: 마을 밖(제 마을 영토 칸 밖 — 마을이 묻는다 `H.t1461Out`)에 서 있는 NPC 몸(캐러밴 · 마을 없는 몸 포함 · 출정 몸은 전투 층 몫 — 위 `simWar` 줄)도 깨우는 이다 —
//     '사람' 대리(사냥 두뇌 없음 · 보는 사람 곁 사람과 같은 갈래)로 판에 들어가 같은 블록 규칙(지각 · 습격 · `hurtNPC` 피해 · 요양 귀가)을 탄다. 새 확률 식 0 · 새 수 0.
//     짐승 몸이 그 둘레에 없으면 판이 안 선다(그 자리 무리터가 없으면 `homeAt` null) — 몸과 몸이 실제로 만나야 맞는다.
const T1461 = T1393 && process.env.T1432_NPC_DEATH === '1' && process.env.T1461_BEAST_UNSEEN === '1';
// ★★[T1594 2026-12-03 · ★재민 판정 110 "가" · T1570 회부 3] 짐승은 마을 사람을 죽일 수 있다 — 손잡이 `T1594_BEAST_KILL`('1' 만 · ★끔 기본 · 사냥판(T1393) + `T1432_NPC_DEATH` 위에서만 뜻 · 끔 = 아래 줄 무동작 = 종전 바이트).
//   종전(멈추던 자리): 판이 다친 사냥꾼(대리 `rest` — 랩 `hurtNPC` 의 HP 60 밑 요양 귀가)을 **그 틱에 판에서 놓고**(아래 7) 정산 줄 `F.ag.delete`) ·
//     몸은 `_huntOn` 0(요양)이라 다시 깨우는 이가 아니었다 — 귀가 길에선 짐승이 그 몸을 못 봤다(랩은 요양 귀가 중에도 맞는다 · 그래서 HP 10 = 멧돼지 세 대에서 멈췄다).
//   켬: 다친 몸은 판에 남는다(몸 쥠 `_own` 만 놓는다 — 걸음은 생활층 요양 귀가 그대로 = "이미 있는 달아남") · 몸에 `_t1594Hurt` ·
//     제 마을 영토 칸 밖(마을이 답한다 `H.t1594Out` — T1461 과 같은 칸 술어)인 동안 깨우는 이(사람 대리 · 사람을 칠 수 있는 종만 깨운다 — T1461 줄 그대로) ·
//     짐승이 따라잡으면(랩 블록 규칙 그대로 — 돌진 쿨 · 추격 · 새 수 0) 또 맞고 0 이면 `damagePlayer` → T1432 죽음 길(주검 · 짐 낙하 · 명부 −1 · 소식).
//     영토 안에 들면 표시를 지운다(판이 안 쥔다). 새 확률 0 · 새 수 0 · 문턱 0(멈춤 하나를 걷을 뿐).
const T1594 = T1393 && process.env.T1432_NPC_DEATH === '1' && process.env.T1594_BEAST_KILL === '1';
const _t1594St = { kept: 0, wakers: 0, cleared: 0, rehunt: 0 };
function _t1461Waker(p, hunter, h) { const Hh = h || H; return T1461 && p.isNpc && !hunter && !p._bxExit && !!(Hh && Hh.t1461Out && Hh.t1461Out(p)); }   // 마을 밖 NPC 몸 = 깨우는 이(사냥꾼은 제 갈래 · 걸어 나가는 몸 · 주검은 아님)
let _t1461G = null;
function _t1461Near(cx, cy) { if (!_t1461G) return true; const bx = (cx / 64) | 0, by = (cy / 64) | 0, R = Math.ceil(T1393_SEE / 64); for (let ix = bx - R; ix <= bx + R; ix++) for (let iy = by - R; iy <= by + R; iy++) if (_t1461G.has(ix * 65536 + iy)) return true; return false; }
// ★★[T1495 2026-11-28 · T1461 회부 2 · 판정 32] 켬 값 덜기 — 손잡이 `T1495_BEAST_LEAN`('1' 만 · ★끔 기본 · T1461 켬 위에서만 뜻 · 끔 = 아래 한 줄 무동작 = 종전 그대로):
//   켬이 더 쓰던 몫의 주인 = 깨우는 이 고리의 집 무리터 고르기(`B.homeAt` — 대리가 판에 들 때마다 그 칸을 가진 무리터가 없으면 무리터 칸 전부를 훑는다 ·
//   마을 밖 몸은 둘레 문에 들락날락해 대리를 자주 새로 짓는다). 켜면 몸 표가 그 답을 칸마다 메모한다(무리터가 바뀌면 비운다 — `beast-body.js` `t1495HomeMemo`) — 같은 답 · 새 수 0 · 규칙 무변.
const T1495_LEAN = T1461 && process.env.T1495_BEAST_LEAN === '1';
let _t1495Hm = null;   // 몸 표 메모 셈(켬 · 몸 표가 바뀌면 다시 연다)
// ★★[T1534 2026-11-30 · ★재민 11-29 판정 95 "ㅇㅋ 나" · T1495 회부 1 · 판정 32] 아무도 안 보는 곳의 짐승은 "닿기까지 걸릴 시간"에 맞춰 걷는다 — 손잡이 `T1534_BEAST_SPARSE`
//   ('1' 만 · ★끔 기본 · T1495_LEAN(= T1461 켬) 위에서만 뜻 · 끔 = 아래 줄 무동작 = 종전 바이트):
//   켬: 판 걸음(`_t1393Tick` 3))에서 성길 수 있는 판(켜진 청크에 깬 몸 · 대리 0 — `_t1416Obs` · 플레이어 대리 0 · 일하는 사냥꾼 대리 0)은
//   다음 걸음까지의 간격 = 깬 몸 하나하나가 그 판의 사람 대리 하나하나에 "닿기"까지 걸릴 시간의 가장 작은 값(`_t1534Gap`):
//     (곧은 거리 − 사람 인지 반경 `_T1534_R`) ÷ (짐승 가장 빠른 빠르기 + 사람 가장 빠른 빠르기)
//     · 사람 인지 반경 = 블록 사람 소음 인지 상한 `_r2>3600`(60 m — 그 밖의 사람은 짐승이 못 보고 못 듣는다 · 짐승이 사람에게 하는 일은 다 그 안에서 시작한다)
//     · 짐승 = 종 spd × 블록 가장 빠른 걸음 배수(초식 질주 `spr?2.6:1.4` · 추격 `isTig?3.2:2.75`) + 분리 밀어냄 `MOB_SEP_F` · 사람 = 랩 걷기 `L_WALK` × 존 달리기 `SPRINT_MULT`(host)
//     · 곧은 거리 ≤ 걸어가는 거리 · 둘 다 서로에게 가장 빨리 다가오는 쪽으로 잡는다(사람이 달아나는 쪽이 아니라) — 놓치는 만남 0.
//     · 깬 몸 하나라도 싸움 · 노림 · 달아남(블록 상태 `_T1534_FIGHT` · 도주 기억 `fcd` · 표적 `tgt`)이면 0(판 분마다).
//   간격이 그 걸음 분보다 길면 판 시계(`F.gm`)는 그 자리에서 기다리고(틱을 건너뛴다) 모인 분이 간격에 닿으면 한 걸음에 간격만큼 걷는다 —
//   위끝은 블록 제 적분 상한 `dt=Math.min(8,step||1)`(`_T1534_DT` — 그보다 길게 주면 블록이 시간을 버린다). 간격은 거리의 연속 함수(문턱 · 계단 0) · 닿기 전엔 1 로 돌아온다.
//   깨움 틱엔 기다리지 않는다(판 시계를 지금까지 다 걷는다 — 잠듦 판정 · 몸 표 자리 · 존 되읽기가 늘 지금 자리를 본다). 판이 촘촘해지면(보는 사람 · 사냥꾼이 듦) 밀린 분을 판 분마다 먼저 걷는다.
//   성긴 걸음은 지나는 칸을 다 본다 — T1416 ③ 의 지난 칸 문(`_t1416Path` · `_t1416Cross` · 걸음 뒤 되돌림)을 그 걸음 동안 막힘 술어(`TR.terrain.isBlocked` — 물(다리 빼고) · 바위 · (벽 켬이면) 집채) 하나로 켠다 —
//   산 · 물을 넘지 않는다. 걸음 뒤 몸의 걸음 속도(`_vx/_vy` — 블록은 "이 걸음의 자리 옮김"으로 쓴다)는 1분 몫으로 되돌린다(다음 판 분 걸음이 성긴 걸음 한 몫을 미끄러지지 않게).
//   배고픔 · 기운 · 멈춤 · 굴 · 무리 길잡이 시계는 블록이 걸음 분(`dt`)만큼 흘린다 — 건너뛴 분만큼 그대로 흐른다. 새 수 0 · 새 굴림 0 · 블록 글자 0.
const T1534 = T1495_LEAN && process.env.T1534_BEAST_SPARSE === '1';
const _T1534_R = 60;                  // 블록 `_r2>3600` 의 √(하네스가 같은 글자인지 본다)
const _T1534_DT = 8;                  // 블록 `dt=Math.min(8,step||1)`(하네스가 같은 글자인지 본다)
const _T1534_VM = [2.6, 2.75, 3.2];   // 블록 가장 빠른 걸음 배수 — pred 0 초식 질주 · 1 늑대 추격 · 2 범 추격(하네스가 같은 글자인지 본다)
const _T1534_FIGHT = new Set(['flee', 'charge', 'huff', 'chase', 'stalk', 'feed']);
const _T1564_RH = 216;                // ★[T1564] 블록 사냥꾼 포착 상한 `calm3 ? 216`(`_hunterBrain` 반경 게이트의 가장 큰 값 · 숲 감쇠 앞 — 하네스가 같은 글자인지 본다)
const _T1534_NOAG = Object.freeze([]);   // 간격 걸음의 대리 자리(빈 줄)
const _t1534St = { fields: 0, sparse: 0, min: 0, wait: 0, catch: 0, ms: 0, ms0: 0, hfields: 0, hms: 0, hms0: 0, hforce: 0 };   // ★[T1564] h* = 일하는 사냥꾼이 든 판 몫(판-틱 · 걸은 몸-걸음 · 판 분마다였다면 · 사냥꾼 셈을 돌리려 당겨 걸린 무리)
let _t1564H = false;   // ★[T1564] 지금 걷는 판에 일하는 사냥꾼이 있나(계측 칸만 — 값 무관)   // 성길 수 있는 판-틱 · 성긴 걸음 · 그 분 · 기다린 무리-판분 · 밀린 무리 따라잡기 · 걸은 몸-걸음 · 판 분마다였다면 몸-걸음
let _t1534P0 = null, _t1534B0 = null;   // 성긴 걸음 동안 덮어 둔 지난 칸 문(걸음이 끝나면 되돌린다)
function _t1534Hit(cx, cy) { return !inG(cx, cy) || (_t1416Blk0 || TR.terrain.isBlocked)(cx, cy) || !!(_t1534B0 && _t1534B0(cx, cy)); }   // 막힘 술어 하나(벽 켬이면 그 집채 칸도) — 재귀 0(벽 켬 술어는 `_t1416Bld` 를 부르므로 원래 술어 · 집채를 따로 본다)
function _t1534V(type) { const D = MOB_DEF[type]; return D ? D.spd * _T1534_VM[D.pred | 0] + MOB_SEP_F : Infinity; }
function _t1534Reach(m, agents) {   // 깬 몸 m 이 사람 대리들 가운데 하나에 닿기까지 걸릴 시간(분) — 대리 0 이면 Infinity · 굴속 토끼는 굴 자리(다시 나올 자리)에서
  //   ★[T1564] 일하는 사냥꾼(`state 'work'` — 판 걸음이 `_hunterBrain` 을 부르는 몸)은 짐승을 블록 포착 상한 `_T1564_RH`(216 m) 밖에서부터 본다 → 그 몸과의 닿음 반경은 216 ·
  //   그 사냥꾼이 쥔 몸(전담 `_cm` · 노림 `_bm` · 표적 `_tgt` · 물러설 상대 `_bm2` · 돌진 피할 상대 `_dvM` · 사체 `_carc`)은 거리와 무관하게 자리를 읽으므로 0(판 분마다).
  //   다른 대리(마을 사람 · 가는 길의 몸)는 종전 60 m(짐승이 사람을 보는 상한) — 사냥꾼 없는 판은 종전과 같은 답(곧은 거리에 단조 · 같은 셈 차례).
  const x = (m.st === 'hide' && m._den) ? m._den.x : m.px, y = (m.st === 'hide' && m._den) ? m._den.y : m.py;
  const v = _t1534V(m.type) + L_WALK * H.SPRINT_MULT;
  let t = Infinity;
  for (const a of agents) {
    if (a.state === 'home') continue;
    let R = _T1534_R;
    if (a.state === 'work') { if (a._cm === m || a._bm === m || a._tgt === m || a._bm2 === m || a._dvM === m || a._carc === m) return 0; R = _T1564_RH; }
    const dx = a.px - x, dy = a.py - y, r = (Math.sqrt(dx * dx + dy * dy) - R) / v; if (r < t) t = r;
  }
  return t;
}
function _t1534Gap(mobs, agents) {   // 무리의 다음 걸음까지 간격(분) — 그 무리 깬 몸 가운데 가장 이른 닿음 · 싸움 · 노림 · 달아남이면 0
  let g = Infinity;
  for (const m of mobs) {
    if (m.st === 'dead') continue;
    if (_T1534_FIGHT.has(m.st) || m.fcd > 0 || m.tgt) return 0;
    const t = _t1534Reach(m, agents); if (t < g) g = t;
  }
  return g;
}
//   무리마다 제 시계(`F._hc` — 무리 gid → { t 걸은 데까지 · g 간격 · at 셈한 틱 }) — "한 마리가 촘촘해지면 무리가 같이"(무리 = 블록 `gid` · 무리 셈 `G` · 공황 전파가 한 부름 안).
//   맹수(늑대 · 범)가 깬 판은 판 전체가 한 무리(초식이 맹수를 보는 줄 · 맹수가 초식을 고르는 줄이 한 부름 안에 있어야 한다).
//   판 분(`st`)마다: 간격 ≤ 판 분인 무리 = 촘촘(밀린 분을 먼저 한 걸음에 — 그 분은 앞 간격이 닿음 0 을 셈해 둔 몫 — 그리고 판과 같이) ·
//   밀린 분이 간격에 닿은 무리 = 간격만큼 한 걸음 · 그 밖 = 기다림. 깨움 틱의 마지막 판 분엔 다 판 시계까지.
function _t1534Herds(B, F, s, st, last) {
  const t1 = F.gm, t0 = t1 - st, all = s.mobs;
  let pred = false; for (const m of all) if (m.st !== 'dead' && MOB_DEF[m.type] && MOB_DEF[m.type].pred) { pred = true; break; }
  if (F._hc && F._hc.size && (pred !== F._hc.has(0))) _t1534Catch(B, F, s, t0);   // 맹수가 막 들거나 다 잠든 판 — 밀린 무리를 먼저(맹수 든 판 = 판 하나가 무리 0)
  const hc = F._hc || (F._hc = new Map()), all2 = s.mobs, grp = new Map(), dense = [];
  for (const m of all2) { if (m.st === 'dead') { dense.push(m); continue; } const k = pred ? 0 : m.gid, l = grp.get(k); l ? l.push(m) : grp.set(k, [m]); }
  for (const k of hc.keys()) if (!grp.has(k)) hc.delete(k);   // 다 잠든 무리
  const pre = [], late = [], dec = [];
  let hw = false; for (const a of s.agents) if (a.state === 'work') { hw = true; break; }   // ★[T1564] 일하는 사냥꾼이 든 판
  _t1564H = hw; if (hw) _t1534St.hfields++;
  for (const [k, ms] of grp) {
    _t1534St.ms0 += ms.length; if (hw) _t1534St.hms0 += ms.length;
    let h = hc.get(k); if (!h) { h = { t: t0, g: 0, at: -1 }; hc.set(k, h); }
    if (h.t > t0 || h.t < t0 - _T1534_DT) h.t = t0;   // 새 무리 · 판 시계가 다시 선 판(종전 `F.gm` 다시 세우기 — 하루 넘게 밀림)
    if (h.at !== _t1393St.ticks) { h.g = Math.min(_T1534_DT, _t1534Gap(ms, s.agents)); h.at = _t1393St.ticks; }   // 간격은 셈한 때(틱 머리)부터 사람이 가장 빨리 다가와도 닿지 않는 몫 — 틱 안에서 사냥꾼이 걸어도 그 몫 안은 맞다 · 걸으면 다시 셈
    const lag = t1 - h.t;
    dec.push([ms, h, lag, h.g <= st + 1e-9 ? 0 : (lag >= h.g - 1e-9 ? 1 : (last ? 2 : 3))]);
  }
  //   ★[T1564] 사냥꾼의 블록 셈(겨눔 · 쿨다운 · 붙듦 `_hold` 풀기 · 물러남 · 모임 — 블록 `updateMobs` 의 사냥꾼 고리)은 깬 몸이 하나라도 든 부름에서만 돈다(블록 `if(!s.mobs.length)return`).
  //   사냥꾼이 든 판에서 이 분 촘촘한 산 몸이 0 이면 다음 걸음이 가장 이른 무리 하나를 이 분 촘촘하게 당겨 건다(더 자주 걷는 것 = 끔과 같은 걸음 · 새 수 0) — 사냥꾼 셈이 판 분마다 그대로 돈다.
  if (hw && dec.length && !dec.some((d) => d[3] === 0) && !dense.some((m) => m.st !== 'dead')) {
    let b = null; for (const d of dec) if (!b || d[1].t + d[1].g < b[1].t + b[1].g) b = d;
    b[3] = 0; _t1534St.hforce++;
  }
  for (const [ms, h, lag, kd] of dec) {
    if (kd === 0) { if (lag - st > 1e-9) pre.push([ms, lag - st, t0]); for (const m of ms) dense.push(m); h.t = t1; h.at = -1; }
    else if (kd === 1) { late.push([ms, h.g, h.t + h.g]); h.t += h.g; h.at = -1; }
    else if (kd === 2) { late.push([ms, lag, t1]); h.t = t1; h.at = -1; }
    else _t1534St.wait++;
  }
  for (const [ms, dt, te] of pre) _t1534Run(B, F, s, all2, ms, dt, te, 2);
  if (dense.length) _t1534Run(B, F, s, all2, dense, st, t1, 0);
  for (const [ms, dt, te] of late) _t1534Run(B, F, s, all2, ms, dt, te, 1);
  s.mobs = all2.filter((m) => m.rot !== -1);   // 블록이 덜어 낸 몸(썩어 사라진 사체) — 종전 한 부름의 `s.mobs` 거름과 같다
}
function _t1534Run(B, F, s, all, ms, dt, te, gap) {   // 무리 하나(몸 몇) 한 걸음 — 블록 시계(`lifeGM`)는 그 걸음 끝 분
  //   gap = 간격이 닿음 0 을 셈해 둔 걸음(1 기다렸다 걷기 · 2 밀린 분 따라잡기) — 그 분 동안엔 사람이 인지 반경 밖이었다(셈이 그렇게 골랐다) → 대리 없이 걷는다
  //   (블록은 60 m 밖 사람을 안 본다 = 같은 걸음 · 밀린 분을 지금 막 다가온 사람 자리로 거꾸로 걷지 않는다)
  const gm = lifeGM, ag = s.agents; s.mobs = ms; lifeGM = te; if (gap) s.agents = _T1534_NOAG; _t1534St.ms += ms.length; if (_t1564H) _t1534St.hms += ms.length;
  _t1393MobStep(B, F, s, dt, dt > 1 + 1e-9);
  s.mobs = all; s.agents = ag; lifeGM = gm;
}
function _t1534Catch(B, F, s, te) {   // 밀린 무리 다 판 시계(te)까지 — 판이 촘촘해질 때 · 맹수가 막 들 때 · 깨움 틱 끝
  const hc = F._hc; F._hc = null; if (!hc) return;
  _t1564H = false; for (const a of s.agents) if (a.state === 'work') { _t1564H = true; break; }   // ★[T1564] 계측 칸만
  const all = s.mobs;
  for (const [k, h] of hc) { const dt = te - h.t; if (!(dt > 1e-9) || dt > _T1534_DT + 1) continue; const ms = all.filter((m) => m.st !== 'dead' && (k === 0 || m.gid === k)); if (ms.length) { _t1534St.catch++; _t1534Run(B, F, s, all, ms, dt, te, 2); } }
  s.mobs = all.filter((m) => m.rot !== -1);
}
//   판 걸음 한 번의 짐승 몫 — 깬 몸 걷기(블록 `updateMobs`) · 집채를 지난 걸음 되돌림(T1416 ③) · 죽음 · 자리(종전 판 걸음 고리 안 줄 그대로 — 끔 = 같은 줄 같은 차례).
//   ★[T1534] sp = 성긴 걸음(1분보다 긴 걸음) — 그 걸음 동안만 지난 칸 문을 막힘 술어 하나로 켜고(산 · 물 · 집채를 넘지 않는다) · 걸음 뒤 걸음 속도를 1분 몫으로.
function _t1393MobStep(B, F, s, st, sp) {
  if (sp) { _t1534St.sparse++; _t1534St.min += st; _t1534P0 = _t1416Path; _t1534B0 = _t1416Bld; _t1416Path = _t1416PathW; _t1416Bld = _t1534Hit; }
  _t1393Vf(s);
  const _w16 = !!_t1416Path; if (_w16) for (const lm of s.mobs) { lm._t16x = lm.px; lm._t16y = lm.py; }   // ★[T1416 ③] 걸음 앞 자리
  updateMobs(s, st);
  if (_w16) for (const lm of s.mobs) if (lm._t16x !== undefined && lm.st !== 'dead' && lm.st !== 'hide' && lm.px > -50 && lm._t16x > -50 && _t1416Cross(lm._t16x, lm._t16y, lm.px, lm.py)) {   // ★[T1416 ③] 집채를 지난 걸음 — 벽 앞 마지막 빈 칸까지만(시작 칸이면 제자리)
    const lx = _t1416LX + 0.5, ly = _t1416LY + 0.5;
    if ((_t1416LX === Math.floor(lm._t16x) && _t1416LY === Math.floor(lm._t16y)) || _t1416Cross(lm._t16x, lm._t16y, lx, ly)) { lm.px = lm._t16x; lm.py = lm._t16y; } else { lm.px = lx; lm.py = ly; }   // 그 칸 가운데로 가는 길도 모서리를 스치면 제자리
    lm._vx = 0; lm._vy = 0; _t1416St.cross++; }
  if (sp) { _t1416Path = _t1534P0; _t1416Bld = _t1534B0; _t1534P0 = _t1534B0 = null; for (const lm of s.mobs) if (lm._vx || lm._vy) { lm._vx = (lm._vx || 0) / st; lm._vy = (lm._vy || 0) / st; } }   // ★[T1534] 지난 칸 문 되돌림 · 걸음 속도 = 1분 몫
  for (const lm of s.mobs) if (lm._b != null) { if (lm.st === 'dead') _t1393Dead(B, F, lm); else if (lm.st !== 'hide') { lm._bx = lm.px; lm._by = lm.py; } }
}
function _t1534Ok(s, act, on) {   // 성길 수 있는 판 — 플레이어 대리 · 보는 사람의 켜진 청크는 판 분마다 그대로
  //   ★[T1564 · T1534 회부 1 (가)] 사냥꾼의 사냥판도 성길 수 있다 — "사냥꾼 판이면 매분"이라는 판 단위 스위치를 걷고 그 판의 사냥꾼을 닿음 셈의 사람으로 센다(`_t1534Reach` — 포착 216 m · 쥔 몸 0).
  for (const a of s.agents) if (a._real && !a._real.isNpc) return false;
  return !_t1416Obs(s, act, on);
}
const _t1461St = { farSkip: 0, ticks: 0, wakers: 0, wakerPeak: 0, byKind: { hunter: 0, out: 0, car: 0, lone: 0 }, hits: 0, dmg: 0, outHits: 0 };
const T1393_SEE = 216;   // `_hunterBrain` 방심 포착 반경(그 줄 `calm3 ? 216` 글자 — 하네스가 같은 글자인지 본다)
const _t1393F = new Map();      // 판 키(무리터) → { key, s(블록 상태), gm, ag: Set(대리), scan }
const _t1393Px = new Map();     // 사냥꾼 · 사람 pid → 대리(블록 agent)
const _t1393St = { wake: 0, sleep: 0, hunt: 0, seen: 0, cap: 0, cut: 0, steps: 0, ticks: 0, cpuUs: 0, cpuMax: 0, awakeSum: 0, awakeN: 0, awakePeak: 0, own: 0, ownPeak: 0, fields: 0, fieldPeak: 0, put: 0, lost: 0, scanChunks: 0, huntMin: 0, scanUs: 0, scanMax: 0, butch: 0, carcLost: 0, lostWhy: {} };
const _t1393Em = {}; for (const k of Object.keys(MAIN_TYPE)) _t1393Em[MAIN_TYPE[k]] = k;   // 몸 종 id → 랩 종(사본 0 — 위 `MAIN_TYPE` 를 뒤집는다)
const _T1393_CALM = new Set(['graze', 'sleep', 'feed', 'rest', 'prowl']);
// ═══ ★★[T1416 2026-11-21 · S15 · T1393 회부 3 · 4 · T1396 회부 3] 사냥판의 뒷일 넷 — 손잡이 넷(다 끔 기본 · `'1'` 만 · 사냥판 `T1393` 켬 안에서만 · 끔 = 종전 바이트) ═══
//   ① `T1416_WAKE_PRE` — 첫 깨움 훑기(무리터 청크의 숲 · 바위 칸 — 무리터 하나 최대 0.1초 · 몇 판이 한 틱에 깨면 0.25초)를 **미리** 한다:
//      사냥판 첫 틱에 몸 표 무리터 전부의 청크를 따로 줄에 세우고 틱마다 `_stepScans` 한 번(종전 활성 청크 훑기의 틱당 4 ms 상환 그대로).
//      깨움 때 아직 안 훑은 청크만 그 자리에서 마저 훑는다(종전 문). 훑은 값은 언제 훑어도 같다 — 판 값 같음.
//   ② `T1416_FIELD_UNIT` — 보는 이 없는 판(판의 몸 · 사냥꾼이 켜진 청크에 하나도 없다)은 **랩 1유닛씩만** 걷는다(`driveHunters(1); updateMobs(s, 1)` — T1396 자 ·
//      판 시계 판이 이미 걷는 걸음). 운영 시계에선 1/30 유닛 걸음 서른 번이 1유닛 한 번이 된다(보는 판은 종전 그대로 — 존 몹 그림자가 틱마다 선다).
//      판들이 같은 틱에 1유닛을 넘지 않게 운영 시계 판(배율 1)은 판 열쇠의 해시로 시작 몫을 TICK_HZ 칸 가운데 하나만큼 늦춘다(새 수 0 — TICK_HZ).
//   ③ `T1416_BEAST_WALL` — 짐승이 건물을 못 지난다: 사냥판이 걷는 동안 막힘 술어(`TR.terrain.isBlocked` — 블록 `canWalk` · 도주 방향 후보 · 사냥꾼 걸음이 다 읽는
//      그 걸음 술어 · 블록 글자 0 · 새 술어 0)에 마을 집채 발자국(`villages._vbFootprint` — 랩 `_insideBldgV` 와 같은 칸: 큰집 8×8 · 움집 · 의뢰 집 · 쉼터 6×4 · 곳간 5×3)
//      ∪ 플레이어 벽 · 문(닫힘) · 울(존 벽 문 — 켜진 청크에 실린 것)을 더한다. 블록의 벽 칸(`s.V.walls`)에만 실으면 도주 방향 후보(물 · 바위만 보는 줄)가 막힌 쪽을 골라
//      달아나던 몸이 벽에 붙어 선다(막다른 곳 판 — 하네스 ④) — 술어 하나에 실어야 셋이 같은 벽을 본다. 걸음이 끝나면 종전 술어로 되돌린다(사냥판 밖 · 끔 = 무변).
//   ④ `T1416_CARRY_HOME` — 도살이 끝난 마리(블록 실행층 '수확')의 정본 드롭(`animals.dropsOf`)을 사냥꾼 **손**(`_t1416H`)에 싣는다 —
//      손 상한 = 짐 정본 `carry.CFG.CAP_KG`(어부 T1180 "한 마리를 더 못 실으면 귀환"과 같은 수 · 같은 꼴). 못 실은 몫은 그 자리에 두고(`_t1416C`) 다음 길에 '회수'(랩 회수 걸음 · 1.6 m 도착 — 블록 도살 거리 글자),
//      손이 차거나 둔 몫이 남으면 판이 몸을 놓고 생활층 곳간 길(T720 `_t720Step` — 곳간 사다리 · 없으면 회관 · '운반' → '저장')로 걸어가 넣는다(`villages._t1416Deliver`).
//      그날 못 가져온 몫은 두고 온다(센다). 끔 = 잡은 마리는 하루 경계 `_t1195HuntIn` ① 로(종전).
const T1416_WAKE_PRE = T1393 && process.env.T1416_WAKE_PRE === '1';
const T1416_FIELD_UNIT = T1393 && process.env.T1416_FIELD_UNIT === '1';
const T1416_BEAST_WALL = T1393 && process.env.T1416_BEAST_WALL === '1';
const T1416_CARRY_HOME = T1393 && process.env.T1416_CARRY_HOME === '1';
// ★★[T1439 2026-11-22 · ★재민 11-22 판정 40 "좋아"] **잡은 짐승은 사람을 불러 한 번에 나른다** — 손잡이 `T1439_CALL_CARRY`(끔 기본 · `'1'` 만 · ④ 켬 안에서만 뜻 · 끔 = 종전 바이트).
//   ⓐ 몰이에 온 사람이 먼저 진다 — 사체가 앉는 순간(실행층이 `a._carc` 를 물린 갈림 · T158 자리) 그 사냥꾼 곁 몰이 반경(해제 18 — 블록 히스테리시스 그 수 · 맨해튼)에
//      선 살아 있는 사냥꾼 대리를 명단(`a._t1439Co`)에 적는다 — 판 대리 칸이라 판이 지면(사체가 썩으면) 같이 사라진다.
//      도살이 끝나 한 손에 다 못 실은 몫이 남으면(`_t1416Done` 의 남은 몫) 명단의 몸마다 제 손 빈 자리만큼 나눠 그 몸의 둔 몫(`_t1416C` — 제 둔 몫이 없는 몸만)으로 —
//      그 몸은 있는 '회수' 걸음으로 사체 자리까지 걸어가 지고(`_t1416Fetch`) 곧장 곳간 길에 오른다(`_t1439Go` 표지 → `_t1416Go`).
//   ⓑ 그래도 남으면 마을에서 데려온다 — 쏜 사냥꾼이 제 짐을 지고 곳간까지 걸어와 넣은 순간(T720 정산 `_t720Settle` — villages `_t1439Call`)
//      그날 둔 몫이 남았으면 그 마을 몸을 ⌈남은 kg ÷ 한 사람 짐⌉ 명 데리고 간다(둔 몫을 그 몸들이 나눠 진다) · 불려 온 몸도 걸어가 지고 걸어온다(`villages` 생활층 일감 'meat').
//   새 수 0 — 짐 상한 `carry.CFG.CAP_KG` · 몰이 반경 18 · 썩음 = 날 바뀜(T1416 · T1429 규칙 그대로).
const T1439_CALL_CARRY = T1416_CARRY_HOME && process.env.T1439_CALL_CARRY === '1';
const _t1439St = { kills: 0, coKills: 0, coN: 0, coShare: 0, coShareKg: 0, coLoadKg: 0, coMiss: 0, calls: 0, callBodies: 0, callKg: 0, loadKg: 0, miss: 0, missKg: 0 };
const _t1416St = { cross: 0, preQ: 0, preDone: 0, preTicks: 0, preUs: 0, preMax: 0, wakeN: 0, wakeUs: [], unitSteps: 0, fracSteps: 0, obsFields: 0, wallQ: 0, wallHit: 0, bldCells: 0,
  load: 0, loadKg: 0, cacheKg: 0, fetchKg: 0, leftKg: 0, lostCarc: 0, goHome: 0, held: 0 };
let _t1416Q = null;   // ① 미리 훑기 줄(종전 `_scanQ` 와 따로 — 깨움 문의 마저 훑기가 이 줄까지 한 틱에 다 비우지 않게)
let _t1416Bld = null, _t1416BldT = -1, _t1416Edge = null;   // ③ 이 틱의 건물 칸 집합(존이 준다 · 틱에 한 번)
let _t1416Path = null;   // ③ 켬 판 걸음 동안만 — 블록 도주 방향 후보가 끝점(7 m)까지 지나는 칸을 같은 막힘 술어로 본다(끔 · 판 밖 = null → 그 줄 종전 그대로)
function _t1416PathW(x, y, a) { return _t1416Walk(x, y, x + Math.cos(a) * 7, y + Math.sin(a) * 7, (cx, cy) => inG(cx, cy) && TR.terrain.isBlocked(cx, cy)); }   // 후보 끝점(7 m — 그 줄 글자)까지 지나는 칸 전부
//   ③ 지나간 칸 — 블록 `canWalk` 는 도착 칸만 본다. 1유닛 걸음(판 시계 · ②)이면 사슴 도주 한 걸음이 13 m(spd 5 × 2.6)라 두께 4칸 집채를 건너뛴다.
//      판 걸음 뒤 몸마다 이 걸음 선분이 지난 칸(격자 따라가기 — 칸마다 하나)에 건물 칸이 있으면 그 걸음을 되돌린다(속도 0 · 블록 `move` 가 막힌 걸음에 하는 것과 같은 뜻).
function _t1416Cross(x0, y0, x1, y1) { return _t1416Walk(x0, y0, x1, y1, _t1416Bld); }
let _t1416LX = 0, _t1416LY = 0;   // `_t1416Walk` 가 막혔을 때 그 앞 마지막 빈 칸
function _t1416Walk(x0, y0, x1, y1, hit) {   // 선분이 지나는 칸(시작 칸 빼고 · 끝 칸까지)마다 hit · 넘는 변마다 존 벽 문(`H.t1416Edge` — 플레이어 벽 · 닫힌 문 · 울) — 하나라도 참이면 참(그 앞 칸을 `_t1416LX/LY` 에)
  let cx = Math.floor(x0), cy = Math.floor(y0); const ex = Math.floor(x1), ey = Math.floor(y1); _t1416LX = cx; _t1416LY = cy;
  if (cx === ex && cy === ey) return false;
  const dx = x1 - x0, dy = y1 - y0, sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1;
  const tdx = dx !== 0 ? Math.abs(1 / dx) : Infinity, tdy = dy !== 0 ? Math.abs(1 / dy) : Infinity;
  let tmx = dx !== 0 ? ((sx > 0 ? cx + 1 - x0 : x0 - cx) * tdx) : Infinity, tmy = dy !== 0 ? ((sy > 0 ? cy + 1 - y0 : y0 - cy) * tdy) : Infinity;
  for (let n = 0; n < 4096 && (cx !== ex || cy !== ey); n++) {
    const pcx = cx, pcy = cy;
    if (tmx < tmy) { cx += sx; tmx += tdx; } else { cy += sy; tmy += tdy; }
    if (hit(cx, cy) || (_t1416Edge && _t1416Edge(pcx, pcy, cx - pcx, cy - pcy))) return true;
    _t1416LX = cx; _t1416LY = cy;
  }
  return false;
}
let _t1416Blk0 = null;   // ③ 판 걸음 동안 막힘 술어에 건물 칸을 더한다(아래 `_t1416BlkW`) — 걸음이 끝나면 종전 술어로 되돌린다
function _t1416BlkW(x, y) { if (_t1416Blk0(x, y)) return true; if (!_t1416Bld) return false; _t1416St.wallQ++; if (_t1416Bld(x, y)) { _t1416St.wallHit++; return true; } return false; }
let _t1416A = null, _t1416W = null, _t1416C = null;
function _t1416Mods() { if (!_t1416A) { _t1416A = require('./animals'); _t1416W = require('./weights'); _t1416C = require('./carry'); } }
function _t1393R(em) { const D = MOB_DEF[em]; return Math.max(D ? D.alert : 0, T1393_SEE); }
function _t1393Field(key) {
  let F = _t1393F.get(key);
  if (!F) {
    F = { key, gm: null, ag: new Set(), scan: 0,
      s: { mobs: [], agents: [], gameRich: null, crop: new Map(), forestCells: [], huntCells: [], V: null, day: 0, _wp: new Map(), _gid: 1 } };
    _t1393F.set(key, F);
  }
  return F;
}
//   판의 사냥터 — 그 무리터 서식 칸(몸 표) · 칸 풍부도 = 무리터가 찬 몫(`L_GAMEMAX × min(1, n/K)` — `beast-body.hunt` 가 읽는 그 g) — 두뇌 수색(`> 8`)이 읽는다
function _t1393Hab(F, B) {
  const h = B.W.hab.get(F.key); if (!h) return;
  if (F._hv === h.set.size) return; F._hv = h.set.size;
  const cells = []; for (const k of h.set) cells.push({ cx: B.KX(k), cy: B.KY(k) });
  F.s.huntCells = cells; F.s.forestCells = cells; F.s._wild = null;
  const K = B.Kof(F.key);
  F.s.gameRich = { get: (k) => { const ci = k.indexOf(','); return h.set.has(B.KEY(+k.slice(0, ci), +k.slice(ci + 1))) ? L_GAMEMAX * Math.min(1, B.nOf(F.key) / (K || 1)) : undefined; },
    has: (k) => F.s.gameRich.get(k) !== undefined, set: () => {}, delete: () => false, get size() { return h.set.size; } };
  //   ★LoS · 숲 감쇠 칸(바위 · 숲 격자) — 그 무리터 칸이 든 청크를 한 번 다 훑는다(종전 활성 청크 훑기 그대로 · 몫 나눔 없이 끝까지)
  if (!F.scan) {
    F.scan = 1; const cs = H.chunkManager.chunkSize / 32, seen = new Set(), u0 = process.cpuUsage();
    for (const c of cells) { const k = Math.floor(c.cx / cs) + '_' + Math.floor(c.cy / cs); if (seen.has(k) || _chunkForest.has(k)) continue; seen.add(k); const p = k.split('_'); const pre = T1416_WAKE_PRE ? _t1416Rdy.get(k) : undefined; _scanQ.push(pre ? { key: k, cx: +p[0], cy: +p[1], row: 0, band: [], pre } : { key: k, cx: +p[0], cy: +p[1], row: 0, band: [] }); }
    while (_scanQ.length) _stepScans();
    _t1393St.scanChunks += seen.size;
    const u = process.cpuUsage(u0), us = u.user + u.system; _t1393St.scanUs += us; if (us > _t1393St.scanMax) _t1393St.scanMax = us;   // ★[T1416] 계측 — 첫 깨움 훑기 CPU(켬만)
  }
}
//   블록의 뷰 숲 캐시를 미리 채운다 — 뷰 숲 0(스폰 · 맹수 출현 0) · 목표 = 지금 깬 초식 수(블록이 덜어 낼 몫 0) · 서명은 블록 글자 그대로(`_vfs`)
function _t1393Vf(s) {
  let n = 0; for (const m of s.mobs) if (m.st !== 'dead' && !MOB_DEF[m.type].pred) n++;
  const vr = _viewRect;
  s._vfSig = vr.x0 + '|' + vr.x1 + '|' + vr.y0 + '|' + vr.y1 + '|' + s.day + '|' + s.gameRich.size;
  s._vf = []; s._vfVg = n * L_GAMEMAX / MOB_DENS;
  return n;
}
function _t1393Wake(B, F, b, em) {
  const D = MOB_DEF[em], s = F.s;
  let gid = 0;   // 무리 — 같은 판 같은 종 8 m 안(블록 무리 스폰 퍼짐 ±4 m)에 깬 몸이 있으면 그 무리 · 없으면 새 무리
  for (const o of s.mobs) if (o.type === em && o.st !== 'dead' && Math.abs(o.px - b.cx) < 8 && Math.abs(o.py - b.cy) < 8) { gid = o.gid; break; }
  if (!gid) gid = s._gid++;
  const g = s.mobs.reduce((a, o) => a + (o.gid === gid ? 1 : 0), 0);
  const lm = { px: b.cx + 0.5, py: b.cy + 0.5, type: em, gid, hp: b.hp > 0 ? b.hp / HP_SCALE : D.hp, tmp: 0.72 + _rw() * 0.56, stam: 1, hun: _rw() * 0.4, ang: _rw() * 6.283,
    pause: 0, cd: 0, fcd: 0, cvo: 0, cvt: 0, flk: (g % 3 - 1) * 0.55, st: 'graze', _b: b.id, _bx: b.cx + 0.5, _by: b.cy + 0.5 };   // 블록 무리 스폰(`spawnGrp`)의 칸 그대로 — 자리 · hp 는 그 몸의 것
  s.mobs.push(lm); B.showAt(b, 'c' + b.id, b.hp); _t1393St.wake++;   // 몸 표 보임 문 그대로(`mat` · 셈)
  return lm;
}
function _t1393Sleep(B, F, lm) {
  const b = B.W.bodies.get(lm._b); if (lm._shadow) _dropShadow(lm);
  lm.rot = -1; lm._b = null;
  if (!b) { _t1393St.lost++; return; }
  B.hideAt(b, lm._bx * 32, lm._by * 32, Math.max(1, Math.round(lm.hp * HP_SCALE)));   // 그 자리 · 그 상처 그대로 표로
  _t1393St.sleep++;
}
function _t1393Dead(B, F, lm) {
  const b = lm._b != null ? B.W.bodies.get(lm._b) : null; lm._b = null;
  if (!b) return;
  let byH = false; for (const a of F.s.agents) if (a._carc === lm) { byH = true; break; }
  B.follow(b, lm._bx * 32, lm._by * 32);
  B.diedAt(b.id, byH ? 'hunt' : 'seen'); _t1393St[byH ? 'hunt' : 'seen']++;
}
//   사냥꾼 대리의 걸음 — 랩 `walk` 의 앞 세 갈래(곧장 · 왼옆 · 오른옆 — 막힘 판정 `TR.terrain.isBlocked`)
function _t1393Walk(a, dt) {
  if (a._tx == null) return;
  const sp = L_WALK * (a._hold ? 0.02 : (a.sneak ? 0.5 : ((a.action === '추적' || a.action === '회수') ? 2 : 1.25)));
  const dx = a._tx - a.px, dy = a._ty - a.py, d = Math.hypot(dx, dy); if (d < 1e-6) return;
  const mv = Math.min(d, sp * dt), bl = _t1416Path ? (x, y) => TR.terrain.isBlocked(Math.floor(x), Math.floor(y)) || _t1416Cross(a.px, a.py, x, y) : (x, y) => TR.terrain.isBlocked(Math.floor(x), Math.floor(y));   // ★[T1416 ③] 벽 켬 판 걸음 = 지난 칸도
  const nx = a.px + dx / d * mv, ny = a.py + dy / d * mv;
  if (!bl(nx, ny)) { a.px = nx; a.py = ny; return; }
  const px2 = a.px - dy / d * mv, py2 = a.py + dx / d * mv; if (!bl(px2, py2)) { a.px = px2; a.py = py2; return; }
  const px3 = a.px + dy / d * mv, py3 = a.py - dx / d * mv; if (!bl(px3, py3)) { a.px = px3; a.py = py3; }
}
//   ★[T1416 ①] 미리 훑기 — 첫 부름에 몸 표 무리터 전부의 청크를 줄에 세운다(이미 훑은 청크 · 겹친 청크 빼고) · 부를 때마다 종전 `_stepScans` 한 번(틱당 4 ms 상환 글자 그대로)
//   값 같음: 미리 훑은 칸은 청크 제 칸(`rm` · `fm` · 1,024칸씩)에만 적고 격자(`_rockM` · `_forM` — 시야 · 숲 감쇠가 읽는 칸)엔 안 싣는다. 종전 판이 그 청크를 훑었을
//   바로 그 차례(깨움 문의 마저 훑기 줄 · LIFO)에 옮긴다(`_t1416Pub`) — 안 훑은 칸이 0 으로 읽히는 동안(fail-open)도 종전과 같다.
const _t1416Rdy = new Map(), _t1416Seen = new Set();   // 미리 훑은 청크 → { rm, fm, band } · 줄에 세운 청크
let _t1416HabN = -1;
function _t1416Pre(B) {
  if (!_t1416Q) _t1416Q = [];
  if (B.W.hab.size !== _t1416HabN) {   // 무리터가 늘면(마을마다 첫 하루에 몸 표로 옮겨 온다) 그 청크를 더 세운다
    _t1416HabN = B.W.hab.size; const cs = H.chunkManager.chunkSize / 32;
    for (const h of B.W.hab.values()) for (const k0 of h.set) { const k = Math.floor(B.KX(k0) / cs) + '_' + Math.floor(B.KY(k0) / cs); if (_t1416Seen.has(k)) continue; _t1416Seen.add(k); if (_chunkForest.has(k)) continue; const p = k.split('_'); _t1416Q.push({ key: k, cx: +p[0], cy: +p[1], row: 0, band: [], rm: new Uint8Array(cs * cs), fm: new Uint8Array(cs * cs) }); _t1416St.preQ++; }
  }
  if (!_t1416Q.length) return;
  const u0 = process.cpuUsage(), q0 = _scanQ; _scanQ = _t1416Q;
  while (_scanQ.length && _chunkForest.has(_scanQ[_scanQ.length - 1].key) && !_scanQ[_scanQ.length - 1].row) _scanQ.pop();   // 깨움 문이 그새 훑은 청크는 건너뛴다
  if (_scanQ.length) _stepScans();
  _t1416Q = _scanQ; _scanQ = q0;
  _t1416St.preDone = _t1416Rdy.size; _t1416St.preTicks++;
  const u = process.cpuUsage(u0), us = u.user + u.system; _t1416St.preUs += us; if (us > _t1416St.preMax) _t1416St.preMax = us;
}
function _t1416Pub(key, e, cc) {   // 미리 훑은 청크를 격자 · 청크 캐시에 — 종전 `_stepScans` 청크 끝 줄 그대로(캐시 봉인 포함)
  const p = key.split('_'), x0 = +p[0] * cc, y0 = +p[1] * cc;
  for (let r = 0; r < cc; r++) { const y = y0 + r; if (y >= NY) break; for (let x = x0, xe = Math.min(NX, x0 + cc); x < xe; x++) { const i = y * NX + x, l = r * cc + (x - x0); _rockM[i] = e.rm[l]; _forM[i] = e.fm[l]; } }
  if (_chunkForest.size > 4096) _chunkForest.clear();
  _chunkForest.set(key, { band: e.band });
  _t1416Rdy.delete(key); _t1416St.pub = (_t1416St.pub || 0) + 1;
}
//   ★[T1416 ④] 사냥꾼 손 — 한 마리(종 sp)의 정본 드롭을 손 상한까지 싣고 남은 몫을 그 자리에 둔다. 손 = { kg, it: {품목: 낱개} } · 둔 몫 = { x, y, d, kg, it }
function _t1416KgOf(it) { _t1416Mods(); return _t1416W.kgOf(it) || 0; }
function _t1416Take(rp, it, cx, cy, d) {   // it = { 품목: 낱개 } 를 손에(상한까지 · 품목 차례 그대로) — 못 실은 낱개는 둔 몫으로 돌려준다
  _t1416Mods();
  const cap = (_t1416C.CFG && _t1416C.CFG.CAP_KG) || 0, Hh = rp._t1416H || (rp._t1416H = { kg: 0, it: {} });
  let left = null, got = 0;
  for (const k in it) {
    const q = it[k] | 0, w = _t1416KgOf(k); let n = 0;
    while (n < q && Hh.kg + w <= cap + 1e-9) { Hh.kg = +(Hh.kg + w).toFixed(3); n++; got += w; }
    if (n > 0) Hh.it[k] = (Hh.it[k] || 0) + n;
    if (n < q) { if (!left) left = { x: cx, y: cy, d, kg: 0, it: {} }; left.it[k] = q - n; left.kg = +(left.kg + (q - n) * w).toFixed(3); }
  }
  return { got: +got.toFixed(3), left };
}
function _t1416Ph(key) { const t = String(key); let h = 0; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0; return h; }
//   ★[T1416 ②] 판을 보는 이가 있나 — 판의 깬 몸 · 대리가 켜진 청크(보는 사람의 청크 — 존 몹 그림자가 서는 곳)에 하나라도 있나
function _t1416Obs(s, act, on) {
  if (!act.size) return false;
  for (const lm of s.mobs) if (lm.st !== 'hide' && on(lm.px * 32, lm.py * 32)) return true;
  for (const a of s.agents) if (on(a.px * 32, a.py * 32)) return true;
  return false;
}
//   ★[T1416 ④] 도살 끝 — 블록 실행층이 다 바르면 `a.action = '수확'` · `a._carc = null`(블록 글자). 그 마리의 정본 드롭을 손에(남는 몫은 그 자리에 둔다).
//     '수확' 아닌데 사체가 없어졌으면 잃은 것(블록 `_lostK` — 부패 · 늑대).
function _t1416Done(a, F) {
  const sp = a._t1416P, rp = a._real; a._t1416P = undefined;
  if (!sp || !rp) return;
  if (a.action !== '수확') { _t1416St.lostCarc++; return; }
  _t1416Mods(); const d = _t1416A.dropsOf(sp, H.ZONE_ID || 'hanbando'); if (!d) return;
  const it = {}; for (const k in d) if (d[k] > 0) it[k] = d[k] | 0;
  const r = _t1416Take(rp, it, a.px, a.py, Math.floor(F.gm / L_MINDAY));
  _t1416St.load++; _t1416St.loadKg = +(_t1416St.loadKg + r.got).toFixed(3);
  const o = rp._t1416Sp || (rp._t1416Sp = {}); o[sp] = (o[sp] || 0) + 1;   // 계측 — 손에 실은 종(곳간에 들 때 비운다)
  if (r.left && T1439_CALL_CARRY) _t1439Share(a, r.left, F);   // ★[T1439 ⓐ] 몰이에 온 몸이 먼저 나눠 진다(남은 몫이 줄어든다 · 끔 = 이 줄 안 선다)
  if (r.left && r.left.kg > 0) { r.left.t0 = F.gm; r.left.trips = 1; r.left.sp = sp; rp._t1416C = r.left; _t1416St.cacheKg = +(_t1416St.cacheKg + r.left.kg).toFixed(3); a._t1416Go = 1; }
  else if (r.left) a._t1416Go = 1;   // ★[T1439] 남은 몫을 몰이 몸이 다 나눠 가졌다 — 쏜 몸은 제 짐을 지고 곳간 길로   // 한 마리를 다 못 실었다 — 둔 몫을 남기고 곳간 길로 · ★[T1429 ④] 생애 셈(처음 게임분 · 길 수 · 종)
}
//   ★[T1439 ⓐ] 사체가 앉는 순간 — 몰이 반경(해제 18 · 맨해튼 · 블록 히스테리시스 그 수) 안 살아 있는 다른 사냥꾼 대리 = 함께 몬 몸
function _t1439CoOf(a, s) {
  const co = []; for (const o of s.agents) { if (o === a || o._dead || o.job !== 'hunter' || !o._real) continue; if (Math.abs(o.px - a.px) + Math.abs(o.py - a.py) < 18) co.push(o); }
  a._t1439Co = co.length ? co : null; _t1439St.kills++; if (co.length) { _t1439St.coKills++; _t1439St.coN += co.length; }
}
//   ★[T1439 ⓐ] 남은 몫(`left` — 그 자리 · 품목 낱개)을 명단 몸마다 제 손 빈 자리만큼 나눠 그 몸의 둔 몫으로(제 둔 몫 · 곳간 길에 오른 몸 · 죽은 몸 · 판을 떠난 몸은 건너뛴다)
function _t1439Share(a, left, F) {
  const co = a._t1439Co; a._t1439Co = null; if (!co) return;
  _t1416Mods(); const cap = (_t1416C.CFG && _t1416C.CFG.CAP_KG) || 0;
  for (const o of co) {
    if (!(left.kg > 1e-9)) break;
    const rp = o._real; if (!rp || o._dead || o._t1416Go || !F.ag.has(o) || rp._t1416C) continue;
    const room = cap - ((rp._t1416H && rp._t1416H.kg) || 0); if (!(room > 1e-9)) continue;
    const part = { x: left.x, y: left.y, d: left.d, kg: 0, it: {}, t0: F.gm, trips: 1, sp: a._t1416P || left.sp, co: 1 };
    for (const k in left.it) { const w = _t1416KgOf(k); let n = 0; while (n < left.it[k] && part.kg + w <= room + 1e-9) { part.kg = +(part.kg + w).toFixed(3); n++; } if (n > 0) part.it[k] = n; }
    if (part.kg > 0) { for (const k in part.it) { left.it[k] -= part.it[k]; if (!(left.it[k] > 0)) delete left.it[k]; } left.kg = +(left.kg - part.kg).toFixed(3); rp._t1416C = part; _t1439St.coShare++; _t1439St.coShareKg = +(_t1439St.coShareKg + part.kg).toFixed(3); }   // 무게 있는 짐을 하나라도 질 때만 뗀다
  }
}
//   ★[T1439 ⓑ] 불려 온 몸이 사체 자리에 닿았다 — 그날(그 몸의 몸 시계 날 = 둔 몫 날 축 · T1429)이면 제 손 상한까지 싣는다 · 날이 바뀌었으면 썩음(헛걸음)
function t1439Load(rp, C, now) {
  if (!T1439_CALL_CARRY || !rp || !C) return { got: 0, miss: 1 };
  if (C.d !== _t1429DayOf(now, _t1326S(rp))) { _t1439St.miss++; _t1439St.missKg = +(_t1439St.missKg + C.kg).toFixed(3); _t1429Life(C, null, false); return { got: 0, miss: 1 }; }
  const keep = rp._t1416H; rp._t1416H = rp._t1439H || null;   // 불려 온 몸의 손은 따로(`_t1439H` — 사냥꾼 손 장부 `_t1429Who` 가 "사냥꾼 아님"으로 땅에 떨구지 않게)
  const r = _t1416Take(rp, C.it, C.x, C.y, C.d); _t1439St.loadKg = +(_t1439St.loadKg + r.got).toFixed(3);
  rp._t1439H = rp._t1416H; rp._t1416H = keep;
  if (r.left) { C.it = r.left.it; C.kg = r.left.kg; } else { C.it = {}; C.kg = 0; }
  return { got: r.got, miss: 0 };
}
function t1439Cap() { _t1416Mods(); return (_t1416C.CFG && _t1416C.CFG.CAP_KG) || 0; }
//   ★[T1416 ④] 둔 몫 회수 — 그날(판 시계 날) 둔 몫이면 그 자리로 걸어가(랩 '회수' 걸음) 손에 싣는다 · 지난날 몫은 두고 온 것으로 센다
function _t1416Fetch(a, st, F) {
  const rp = a._real, C = rp && rp._t1416C; if (!C) return false;
  if (C.d !== Math.floor(F.gm / L_MINDAY)) { if (T1439_CALL_CARRY && C.co) _t1439St.coMiss++; _t1416St.leftKg = +(_t1416St.leftKg + C.kg).toFixed(3); _t1429Life(C, F.gm, false); rp._t1416C = null; return false; }   // ★[T1429 ④] 지난날 둔 몫 = 썩음(다음 날 안 가져온다)
  a._bm = null; a.sneak = 0; a._hold = 0;
  if (Math.hypot(C.x - a.px, C.y - a.py) >= 1.6) { a.action = '회수'; a._tx = C.x; a._ty = C.y; _t1393Walk(a, st); return true; }
  const r = _t1416Take(rp, C.it, C.x, C.y, C.d);
  _t1416St.fetchKg = +(_t1416St.fetchKg + r.got).toFixed(3);
  if (r.left) { r.left.t0 = C.t0; r.left.trips = (C.trips || 1) + 1; r.left.sp = C.sp; } else _t1429Life(C, F.gm, true);   // ★[T1429 ④] 생애 셈 — 다 가져왔다
  rp._t1416C = r.left; a.action = '수확';
  if (r.left) a._t1416Go = 1;   // 또 다 못 실었다 — 또 곳간 길로(남은 몫은 그 자리에)
  if (T1439_CALL_CARRY && C.co) { a._t1416Go = 1; _t1439St.coLoadKg = +(_t1439St.coLoadKg + r.got).toFixed(3); }   // ★[T1439 ⓐ] 몰이 몸은 지고 곧장 곳간 길로(함께 걸어온다)
  return true;
}
// ★★[T1429 ④ · 코너] 두고 온 몫이 어디로 가나 — 둔 몫 생애(처음 둔 게임분 → 다 가져옴 / 썩음 · 길 수) · 땅 더미(주인이 사라진 손 · 둔 몫)
//   손이나 둔 몫을 가진 몸은 장부(`_t1429Who`)에 오른다. 깨움 틱마다 그 몸이 존에서 사라졌거나 · 죽었거나 · 사냥꾼이 아니거나 · 마을이 바뀌었으면
//   손 몫은 마지막으로 본 자리에 · 둔 몫은 제자리에 **땅 더미**(`_t1429Gnd`)로 떨어진다(사라짐 0). 땅 더미는 떨어진 그날(떨군 몸의 몸 시계 날 — 둔 몫의 판 시계 날과 같은 축 · 더미마다 제 축 · 섞지 않는다)이 지나면 썩는다(센다) —
//   아무도 줍지 않는다(다른 사냥꾼 · 사람 줍기는 회부). 새 수 0.
const _t1429Who = new Map(), _t1429Gnd = [];
let _t1429Day = -1;
function _t1429DayOf(now, S) { const s = S > 0 && Number.isFinite(S) ? S : 1; return Math.floor(_gmOfEl(now - (H.WORLD.worldEpoch || 0), H.WORLD.dayLengthMs / s, H.WORLD.dayPhaseRatio) / L_MINDAY); }   // 더미 날 = 떨군 몸의 몸 시계(판 시계 판과 같은 축 — `_t1326S`) · 운영 시계 = 1
const _t1429St = { lifeDone: 0, lifeDoneMin: 0, lifeDoneTrips: 0, lifeRot: 0, lifeRotKg: 0, lifeRotTrips: 0, drop: 0, dropKg: 0, gndRot: 0, gndRotKg: 0, why: {} };
function _t1429Life(C, gm, done) {
  if (!C || C.t0 == null) return;
  if (done) { _t1429St.lifeDone++; _t1429St.lifeDoneMin += gm - C.t0; _t1429St.lifeDoneTrips += (C.trips || 1) + 1; }
  else { _t1429St.lifeRot++; _t1429St.lifeRotKg = +(_t1429St.lifeRotKg + C.kg).toFixed(3); _t1429St.lifeRotTrips += C.trips || 1; }
}
function _t1429Drop(rp, e, why) {   // 그 몸의 손 · 둔 몫을 땅에(주인 표지를 지운다)
  const Hh = rp._t1416H, C = rp._t1416C;
  if (Hh && Hh.kg > 0) { _t1429Gnd.push({ x: e.x, y: e.y, d: null, s: _t1326S(rp), kg: Hh.kg, it: Hh.it, why }); _t1429St.drop++; _t1429St.dropKg = +(_t1429St.dropKg + Hh.kg).toFixed(3); }
  if (C && C.kg > 0) { _t1429Gnd.push({ x: C.x, y: C.y, d: null, s: _t1326S(rp), kg: C.kg, it: C.it, why }); _t1429St.drop++; _t1429St.dropKg = +(_t1429St.dropKg + C.kg).toFixed(3); }
  _t1429St.why[why] = (_t1429St.why[why] || 0) + 1;
  rp._t1416H = null; rp._t1416C = null; rp._t1416Go = 0;
}
function _t1429Check(players, now) {
  for (const [pid, e] of _t1429Who) {
    const p = players.get(pid);
    const why = p !== e.rp ? 'gone' : (p.hp <= 0 ? 'dead' : (p.simJob !== 'hunter' ? 'job' : (p.simVillageId !== e.vid ? 'move' : null)));
    if (why) { _t1429Drop(e.rp, e, why); _t1429Who.delete(pid); continue; }
    if (!p._t1416H && !p._t1416C) { _t1429Who.delete(pid); continue; }
    e.x = p.x / 32; e.y = p.y / 32;
  }
  for (let i = _t1429Gnd.length - 1; i >= 0; i--) { const g = _t1429Gnd[i], dd = _t1429DayOf(now, g.s); if (g.d == null) { g.d = dd; continue; } if (g.d < dd) { _t1429St.gndRot++; _t1429St.gndRotKg = +(_t1429St.gndRotKg + g.kg).toFixed(3); _t1429Gnd.splice(i, 1); } }
}
//   바깥(villages 다시 뜬 판의 남는 몸 줄 · 하네스) — 그 몸 없이 손 · 둔 몫을 땅에
function t1429Ground(x, y, kg, it, why, rp) { if (kg > 0) { _t1429Gnd.push({ x, y, d: null, s: rp ? _t1326S(rp) : 1, kg, it, why }); _t1429St.drop++; _t1429St.dropKg = +(_t1429St.dropKg + kg).toFixed(3); _t1429St.why[why] = (_t1429St.why[why] || 0) + 1; } }
function _t1393Tick(now) {
  const B = require('./beast-body').current; if (!B) return;
  if (T1495_LEAN && B._t1495L !== 1 && B.t1495HomeMemo) { _t1495Hm = B.t1495HomeMemo(); B._t1495L = 1; }   // ★[T1495] 집 무리터 칸 메모를 연다(몸 표 하나에 한 번)
  const u0 = process.cpuUsage(), cm = H.chunkManager, cs = cm.chunkSize, act = H.getActiveChunkKeys();
  //   ★[T1429 ③] 켜진 청크를 틱에 한 번 숫자 집합으로(`cx_cy` 꼴 — 존 `chunkManager.keyOf`) — 몸마다 글자 열쇠를 안 만든다 · 꼴이 다르면 종전 글자 길(같은 답)
  let actN = null; if (act.size && cm.keyOf(3, 7) === '3_7') { actN = new Set(); for (const k of act) { const i = k.indexOf('_'); const cx = +k.slice(0, i), cy = +k.slice(i + 1); if (!Number.isInteger(cx) || !Number.isInteger(cy)) { actN = null; break; } actN.add(cx * 1048576 + cy); } }
  const on = actN ? (x, y) => actN.has(Math.floor(x / cs) * 1048576 + Math.floor(y / cs)) : (x, y) => act.has(cm.keyOf(Math.floor(x / cs), Math.floor(y / cs)));
  _t1393St.ticks++;
  if (T1461) _t1461St.ticks++;
  if (T1416_WAKE_PRE) _t1416Pre(B);
  if (T1416_BEAST_WALL && _t1416BldT !== _t1393St.ticks) { _t1416BldT = _t1393St.ticks; _t1416Bld = (H.t1416Bldg && H.t1416Bldg()) || (() => false); _t1416Edge = H.t1416Edge || null; }
  //   ★[T1461] 사람을 칠 수 있는 짐승 몸(호전 brave > 0)이 있는 칸 통(64 · 깨움 반경 묶음) — 1게임분에 한 번 다시 짓는다(깨움 박자와 같은 TICK_HZ 틱). 마을 밖 몸은 그 둘레에 그런 몸이 있을 때만 판에 든다(없으면 맞을 일 0 — 판을 안 세운다 · 값만 아낀다)
  if (T1461 && (!_t1461G || (_t1393St.ticks % ((H.TICK_HZ | 0) || 30)) === 1)) {
    _t1461G = new Set();
    for (const b of B.W.bodies.values()) { if (b.mat || b.tr) continue; const em = _t1393Em[b.sp], D = em && MOB_DEF[em]; if (!D || !(D.brave > 0)) continue; _t1461G.add(((b.cx / 64) | 0) * 65536 + ((b.cy / 64) | 0)); }
  }
  // 1) 깨우는 이 — 일하는 사냥꾼 몸 · 사람(활성) → 대리 · 판
  const live = new Set();
  for (const p of H.players.values()) {
    if (T1416_CARRY_HOME && (p._t1416H || p._t1416C) && !_t1429Who.has(p.pid)) _t1429Who.set(p.pid, { rp: p, vid: p.simVillageId, x: p.x / 32, y: p.y / 32 });   // ★[T1429] 손 · 둔 몫 장부
    if (p.hp <= 0 || p.isDown || p.handingOff || p.simWar) continue;
    const hunter = p.isNpc && p.simJob === 'hunter' && p._huntOn && !(T1416_CARRY_HOME && p._t1416Go);   // ★[T1416 ④] 곳간에 지고 가는 몸은 판이 안 쥔다(놓는다)
    let out = _t1461Waker(p, hunter);   // ★[T1461] 켬 = 마을 밖에 선 NPC 몸도 깨우는 이(사람 대리)
    if (T1594 && p._t1594Hurt && !hunter) { const o = !!(H.t1594Out && H.t1594Out(p)); if (!o) { p._t1594Hurt = 0; _t1594St.cleared++; } else if (!out) { out = true; _t1594St.wakers++; } }   // ★[T1594] 다쳐 귀가하는 몸 — 영토 밖인 동안 깨우는 이
    if (out && !_t1461Near(p.x / 32, p.y / 32)) { out = false; _t1461St.farSkip++; }   // 둘레(깨움 반경)에 사람을 칠 수 있는 짐승 몸이 없다 — 판 0
    if (p.isNpc ? !(hunter || out) : !H.isPositionActive(p.x, p.y)) continue;
    if (T1461) { _t1461St.wakers++; const k = hunter ? 'hunter' : (p.simCaravan ? 'car' : (p.simVillageId == null ? 'lone' : 'out')); _t1461St.byKind[k]++; }
    let pr = _t1393Px.get(p.pid);
    if (!pr) { pr = { job: 'hunter', state: 'idle', home: { cx: 0, cy: 0 }, _arm: 0, _real: p, _fk: null, _t1393: 1 }; _t1393Px.set(p.pid, pr); }
    if (T1461 || T1594) pr._t1461 = out ? 1 : 0;   // ★[T1461] 마을 밖 몸(사냥꾼 · 사람 아님) — 사람을 칠 수 있는 종만 깨운다(아래 2)
    if (hunter) {
      const ws = p._workSite;
      if (!pr._own) { if (!ws || Math.hypot(p.x - ws.x, p.y - ws.y) > 900) { if (p._t1393Own) p._t1393Own = 0; continue; } if (T1594 && pr.rest) { pr.rest = 0; _t1594St.rehunt++; } pr._own = 1; p._t1393Own = 1; pr.px = p.x / 32; pr.py = p.y / 32; pr._tx = null; pr._carcSeen = pr._carc = null; pr._bm = pr._tgt = pr._cm = null; pr.dwell = 0; }   // 일터에 닿았다 — 판이 몸을 쥔다
      pr.state = 'work';
      if (p._huntWk) { if (!pr.work) pr.work = { cx: 0, cy: 0 }; pr.work.cx = p._huntWk.cx; pr.work.cy = p._huntWk.cy; }
      if (!pr.work) pr.work = { cx: pr.px | 0, cy: pr.py | 0 };
      pr.home.cx = pr.work.cx; pr.home.cy = pr.work.cy;
      pr._esk = p._esk || null; pr._fgl = p._fgl || 0; pr._arm = p._arm || 0;
    } else { pr.state = 'idle'; pr.px = p.x / 32; pr.py = p.y / 32; pr.home.cx = pr.px | 0; pr.home.cy = pr.py | 0; pr._sp2 = Math.hypot(p.vx || 0, p.vy || 0) / 32; }
    pr.hp = p.hp; pr._hp0 = p.hp; pr._dead = 0;
    if (pr._fk == null || !_t1393F.has(pr._fk)) { const w = pr.work || { cx: pr.px | 0, cy: pr.py | 0 }; pr._fk = B.homeAt(w.cx | 0, w.cy | 0); }
    if (pr._fk == null) continue;
    const F = _t1393Field(pr._fk); F.ag.add(pr); live.add(pr);
  }
  for (const [pid, pr] of _t1393Px) if (!live.has(pr)) {   // 떠난 대리 — 판에서 빼고 몸을 놓는다
    if (pr._own && pr._real) { pr._real._t1393Own = 0; pr._real._huntSpd = 0; }
    for (const F of _t1393F.values()) F.ag.delete(pr);
    _t1393Px.delete(pid);
  }
  // 2) 깨움 — 깬 몸 아닌 몸 가운데 깨우는 이에서 반경 안(64 m 통 · 3×3 ~ 반경 칸 통) · 판 시계로 1게임분에 한 번(운영 시계 = TICK_HZ 틱마다 · 판 시계 = 틱마다 — 깨우는 이는 1분에 몇 m 만 걷는다)
  let fast = false; for (const pr of live) if (pr.state === 'work' && _t1326S(pr._real) > 1) { fast = true; break; }
  const wakeNow = fast || (_t1393St.ticks % ((H.TICK_HZ | 0) || 30)) === 1;
  if (T1416_CARRY_HOME && wakeNow) { _t1429Day = _t1429DayOf(now, 1); _t1429Check(H.players, now); }   // ★[T1429] 손 · 둔 몫 주인 살피기 · 땅 더미 썩음
  const BK = 64, grid = new Map();
  if (wakeNow) for (const b of B.W.bodies.values()) { if (b.mat || b.tr) continue; const k = ((b.cx / BK) | 0) * 65536 + ((b.cy / BK) | 0); const l = grid.get(k); l ? l.push(b) : grid.set(k, [b]); }
  const RR = Math.ceil(T1393_SEE / BK);
  if (wakeNow) for (const F of _t1393F.values()) {
    const _wu0 = process.cpuUsage(), _wk0 = _t1393St.wake, _sc0 = F.scan;   // ★[T1416 ①] 계측 — 판 하나의 깨움 구간(훑기 · 깨움) CPU(켬 · 끔 같이 잰다 · 값 무관)
    _t1393Hab(F, B);
    let nPrey = _t1393Vf(F.s);
    for (const pr of F.ag) {
      const bx = (pr.px / BK) | 0, by = (pr.py / BK) | 0;
      for (let ix = bx - RR; ix <= bx + RR; ix++) for (let iy = by - RR; iy <= by + RR; iy++) {
        const l = grid.get(ix * 65536 + iy); if (!l) continue;
        for (const b of l) {
          if (b.mat) continue; const em = _t1393Em[b.sp]; if (!em) continue;
          if ((T1461 || T1594) && pr._t1461 && !(MOB_DEF[em] && MOB_DEF[em].brave > 0)) continue;   // ★[T1461] 마을 밖 몸이 깨우는 종 = 사람을 칠 수 있는 종(호전 brave > 0 — 🐗 · 🐺 · 🐯)만 · 사슴 · 토끼는 그 몸을 못 친다(깨워도 맞는 일 0 — 값만 든다 · 규칙 무변)
          const R = _t1393R(em); if ((b.cx + 0.5 - pr.px) ** 2 + (b.cy + 0.5 - pr.py) ** 2 > R * R) continue;
          if (nPrey >= MOB_CAP) { _t1393St.cap++; continue; }
          _t1393Wake(B, F, b, em); nPrey++;
        }
      }
    }
    if (_t1393St.wake > _wk0 || !_sc0) { const u = process.cpuUsage(_wu0), us = u.user + u.system; _t1416St.wakeN++; if (_t1416St.wakeUs.length < 4096) _t1416St.wakeUs.push(us); }
  }
  // 3) 판마다 걷기 — 1유닛씩(랩) · 틱 몫 = 사냥꾼 몸 배율 ÷ TICK_HZ(사람만 있는 판 = 1/TICK_HZ)
  const vr0 = _viewRect, gm0 = lifeGM; _viewRect = { x0: 0, x1: NX, y0: 0, y1: NY };
  if (T1416_BEAST_WALL && (H.t1416Bldg || H.t1416Edge)) { _t1416Blk0 = TR.terrain.isBlocked; TR.terrain.isBlocked = _t1416BlkW; _t1416Path = _t1416PathW; }   // ★[T1416 ③] 판 걸음 동안만
  let awake = 0, own = 0;
  for (const [key, F] of _t1393F) {
    const s = F.s;
    s.agents = [...F.ag];
    let S95 = 1; for (const a of s.agents) if (a.state === 'work') { const v = _t1326S(a._real); if (v > S95) S95 = v; }
    if (S95 > 1) F.s95 = S95; else S95 = F.s95 || 1;   // 사냥꾼이 떠난 판도 그 축으로 가라앉는다(운영 축으로 갈아타면 판 시계에서 도주가 날 수십 개를 끈다)
    const DL = H.WORLD.dayLengthMs / S95, g1 = _gmOfEl(now - (H.WORLD.worldEpoch || 0), DL, H.WORLD.dayPhaseRatio);
    if (F.gm == null || g1 < F.gm || g1 - F.gm > L_MINDAY) { F.gm = g1 - S95 / H.TICK_HZ; if (T1416_FIELD_UNIT && S95 === 1) F.gm -= (_t1416Ph(key) % H.TICK_HZ) / H.TICK_HZ; }   // ★[T1416 ②] 운영 시계 판 = 시작 몫을 판마다 엇갈린다
    if (!s.agents.length && !s.mobs.length) { _t1393F.delete(key); continue; }
    if (!s.gameRich) continue;   // ★[T1416] 무리터를 아직 안 실은 판(깨움 틱이 아닌 틱에 생긴 판 — 운영 시계)은 다음 깨움 틱까지 안 걷는다(종전: `_t1393Vf` 가 null 에서 던져 그 틱 사냥판이 멎었다 · 실은 판은 무변)
    const unit = T1416_FIELD_UNIT && !_t1416Obs(s, act, on);   // ★[T1416 ②] 보는 이 없는 판 = 1유닛씩만
    if (T1416_FIELD_UNIT && !unit) _t1416St.obsFields++;
    const sp34 = T1534 && _t1534Ok(s, act, on);   // ★[T1534] 성길 수 있는 판(보는 이 · 사냥꾼 · 플레이어 0) — 무리마다 제 시계로 걷는다(`_t1534Herds`)
    if (sp34) _t1534St.fields++; else if (F._hc) _t1534Catch(B, F, s, F.gm);   // ★[T1534] 촘촘해진 판 — 밀린 무리를 판 시계까지 먼저(그 간격은 닿음 0 이 이미 셈해 둔 몫)
    while (unit ? F.gm <= g1 - 1 + 1e-9 : F.gm < g1 - 1e-9) {
      const st = unit ? 1 : Math.min(1, g1 - F.gm); F.gm += st; lifeGM = F.gm; _t1393St.steps++;
      if (T1416_FIELD_UNIT) { if (unit) _t1416St.unitSteps++; else _t1416St.fracSteps++; }
      for (const a of s.agents) {
        if (a.state !== 'work') { if (a._carc) a._t1429Off = a._carc; continue; }   // ★[T1429 ①] 계측 — 사체를 둔 채 일 밖(값 무관)
        if (T1416_CARRY_HOME && a._t1416Go) continue;   // ★[T1416 ④] 곳간에 지고 갈 몸 — 틱 끝에 놓는다
        _t1393St.huntMin += st;   // 계측 — 사냥꾼 판 분(사냥 한 번 분 = 이 합 ÷ 사냥 죽음)
        if (T1416_CARRY_HOME && _t1416Fetch(a, st, F)) continue;   // ★[T1416 ④] 둔 몫 회수
        _hunterBrain(a, s, st);
        if (a._hgo) { a._tx = a._hgx; a._ty = a._hgy; a._hgo = 0; }
        if (a._carc) a._hold = 0;   // ★[T1429 ① · T1416 ④] 사체가 있으면 조준 자세가 아니다(사냥판 켬 — 걸어 나르기 끔 길도) — 블록 실행층은 사체 있는 사냥꾼을 `a._hold = 0` 줄 앞에서 넘긴다(쏜 때의 0.02 배속이 남아 회수가 사체 썩기 전에 못 닿았다 · T1393 은 잡은 순간 세어 안 드러났다)
        _t1393Walk(a, st);
      }
      if (sp34) _t1534Herds(B, F, s, st, wakeNow && !(unit ? F.gm <= g1 - 1 + 1e-9 : F.gm < g1 - 1e-9)); else _t1393MobStep(B, F, s, st, false);   // ★[T1534] 켬 · 성길 수 있는 판 = 무리마다 · 끔 = 종전 한 걸음
      if (T1416_CARRY_HOME) for (const a of s.agents) if (a._t1416P !== undefined && a._t1416P !== false && !a._carc) _t1416Done(a, F);
      for (const a of s.agents) if (a._carcSeen && !a._carc && a._t1429B !== a._carcSeen) { a._t1429B = a._carcSeen; if (a.action === '수확') _t1393St.butch++; else { _t1393St.carcLost++; const c = a._carcSeen, w = c.st !== 'dead' ? 'eaten' : (c.rot <= 0 ? ((c._bp || 0) > 0 ? 'rotCut' : 'rot') : 'other'); const w2 = w + (a._t1429Off === c ? '·일밖' : '') + (S95 > 1 ? '·판시계' : ''); _t1393St.lostWhy[w2] = (_t1393St.lostWhy[w2] || 0) + 1; } }   // ★[T1429 ①] 계측 — 사체가 도살 끝났나 · 잃었나(값 무관)   // ★[T1416 ④] 도살 끝 · 사체 잃음
    }
    if (sp34 && wakeNow && F._hc) _t1534Catch(B, F, s, F.gm);   // ★[T1534] 깨움 틱 — 잠듦 판정 · 몸 표 자리가 지금 자리를 본다(마지막 판 분이 이미 다 걸었으면 무동작)
    // 잠듦 — 깨우는 이가 반경 밖 · 몸이 가라앉음(방심 상태) · 굴 밖
    const ags = s.agents;
    if (wakeNow) for (const lm of s.mobs) {
      if (lm._b == null || lm.st === 'dead' || !_T1393_CALM.has(lm.st) || lm.fcd > 0) continue;
      const R = _t1393R(lm.type); let near = false;
      for (const a of ags) if ((a.px - lm.px) ** 2 + (a.py - lm.py) ** 2 <= R * R) { near = true; break; }
      if (!near) _t1393Sleep(B, F, lm);
    }
    if (wakeNow) {
      s.mobs = s.mobs.filter((lm) => lm.rot !== -1 || lm._b != null);
      for (const lm of s.mobs) if (lm._b != null && lm.st !== 'hide') { const b = B.W.bodies.get(lm._b); if (b) B.follow(b, lm._bx * 32, lm._by * 32); }   // 깬 몸의 자리를 몸 표에(새끼 자리 · 저장)
      // 블록이 덜어 낸 몸(목표 위 · 뷰 밖 — 이 판엔 없어야 한다) — 잃지 않게 표로(센다)
      if (F._seen) { const cur = new Set(s.mobs); for (const lm of F._seen) if (lm._b != null && !cur.has(lm)) { _t1393St.cut++; _t1393Sleep(B, F, lm); } }
      F._seen = s.mobs.filter((lm) => lm._b != null);
      F.nAw = F._seen.length;
    }
    // 보는 사람 활성 청크 안의 깬 몸 = 존 몹 그림자(종전 블록 판 동기 그대로)
    if (act.size) { const liveSet = new Set(); for (const lm of s.mobs) { if (lm.st === 'dead' && !lm._shadow) continue; if (on(lm.px * 32, lm.py * 32)) _syncLab(lm, liveSet, s.mobs); else if (lm._shadow) _dropShadow(lm); } }
    // 사냥꾼 몸에 자리 · 배속 · 라벨 · 다침
    for (const a of (T1594 ? [...F.ag] : ags)) {   // ★[T1594] 판에서 죽은 대리는 랩 `reapDead` 가 이 걸음에 `s.agents` 에서 이미 뺐다 — 판 명부(F.ag)로 돌아야 치사타가 몸(`damagePlayer`)에 닿는다(끔 = 종전 줄 — 그래서 HP 10 에서 멈췄다)
      const rp = a._real; if (!rp) continue;
      if (a.state === 'work' && a._own) { own++; if (H.t1393Put) { H.t1393Put(rp, a.px * 32, a.py * 32); _t1393St.put++; } rp._huntSpd = a._hold ? 0.02 : (a.sneak ? 0.5 : ((a.action === '추적' || a.action === '회수') ? 2 : 1.25)); if (a.action && rp._lifeAct !== a.action) { rp._lifeAct = a.action; rp._lifeActAt = Date.now(); } }
      const d = a._hp0 - a.hp;
      if (d > 0.01) { _stats.hits++; if (T1461) { _t1461St.hits++; _t1461St.dmg += d; if (rp.isNpc && a.state !== 'work') _t1461St.outHits++; } try { H.damagePlayer(rp, Math.round(d), 'wild:' + (a.action || '습격')); } catch (e) {} }
      if (T1416_CARRY_HOME && a._t1416Go && !a.rest && !a._dead) { rp._t1416Go = 1; _t1416St.goHome++; }   // ★[T1416 ④] 곳간 길로 — 생활층이 T720 문으로 걷긴다(아래 줄이 몸을 놓는다)
      if (T1594 && a.rest && !a._dead && !(T1416_CARRY_HOME && a._t1416Go)) { if (a._own) { a._own = 0; rp._t1393Own = 0; rp._huntSpd = 0; } if (!rp._t1594Hurt) { rp._t1594Hurt = 1; _t1594St.kept++; } a.state = 'idle'; }   // ★[T1594] 다쳐도 판에 남는다(몸 쥠만 놓는다 — 걸음은 요양 귀가)
      else if (a.rest || a._dead || (T1416_CARRY_HOME && a._t1416Go)) { if (a._own) { a._own = 0; rp._t1393Own = 0; rp._huntSpd = 0; } F.ag.delete(a); _t1393Px.delete(rp.pid); }   // 다쳐 물러남 · 죽음 — 몸을 놓는다(존 요양 · 귀가 문)
    }
    awake += F.nAw || 0;
  }
  _viewRect = vr0; lifeGM = gm0;
  if (_t1416Blk0) { TR.terrain.isBlocked = _t1416Blk0; _t1416Blk0 = null; _t1416Path = null; }   // ★[T1416 ③] 종전 술어로
  _t1393St.awakeSum += awake; _t1393St.awakeN++; if (awake > _t1393St.awakePeak) _t1393St.awakePeak = awake;
  _t1393St.own = own; if (own > _t1393St.ownPeak) _t1393St.ownPeak = own;
  _t1393St.fields = _t1393F.size; if (_t1393F.size > _t1393St.fieldPeak) _t1393St.fieldPeak = _t1393F.size;
  const u = process.cpuUsage(u0), us = u.user + u.system; _t1393St.cpuUs += us; if (us > _t1393St.cpuMax) _t1393St.cpuMax = us;
}
// 본체 월드시계 경과(ms) → 게임분(밤 경계 정렬 피스와이즈 — 낮 p<DR → 랩 06~20시 · 밤 → 20~06시). `tick` 1) 과 ★[T1393] 사냥판 시계가 같은 식을 부른다(사본 0).
function _gmOfEl(el, DL, DR) {
  const dI = Math.floor(el / DL);
  const p = (((el % DL) + DL) % DL) / DL;
  const f = p < DR ? (L_DAWN + (p / DR) * (L_DUSK - L_DAWN)) : (L_DUSK + ((p - DR) / (1 - DR)) * (1 - L_DUSK + L_DAWN));
  return (dI + f) * L_MINDAY;
}
function tick(now) {
  if (!ENABLED || !_ready) return;
  if (T1331) { if (T1393) _t1393Tick(now); else _t1331Show(); return; }   // ★[T1331] 켬 = 블록 대신 몸 표 보임 다리 · ★[T1393] 켬 = 사냥판(깨어난 몸 = 랩 블록 두뇌) · 끔 = 무동작
  const t0 = Date.now();
  // 1) 시계: 본체 월드시계 → lifeGM(게임분). 낮(p<0.7)→랩 06~20시, 밤→랩 20~06시 피스와이즈(밤 경계 정렬,
  //    단조·연속). lifeGM 절대시각 타이머(경계기억 등)는 본체 하루 10분 압축만큼 짧아짐 — dt 물리(속도)는 불변.
  {
    const DL = H.WORLD.dayLengthMs, DR = H.WORLD.dayPhaseRatio;
    let el = now - (H.WORLD.worldEpoch || 0);
    // ★[T761] 켬(`T761_LOCAL_CLOCKS` 의 `mob`)이면 **뷰(활성 청크) 가운데 자리의 현지 시계** — 종전 해 몫에 그 자리 경도 몫
    //   (`lonPhaseOff` · `localPhase` 와 같은 식)을 더한다(새 수 0). 블록(랩 원본) 무수정 — 존 하나 = 시계 하나라 뷰 가운데를 쓴다.
    //   뷰가 서쪽으로 옮아 현지 시각이 되돌면 lifeGM 을 붙든다(단조 — 경계 기억 등 절대시각 타이머가 거꾸로 안 간다). 끔 = 종전 그대로.
    if (_T761_MOB) el += lonPhaseOff((H.ZONE.worldOffsetX || 0) + ((_viewRect.x0 + _viewRect.x1) / 2 || (H.ZONE.zoneWidth || 0) / 64) * 32) * DL;
    const dI = Math.floor(el / DL);
    const g = _gmOfEl(el, DL, DR);
    if (!_T761_MOB || g >= lifeGM) { _dayI = dI; lifeGM = g; }
  }
  // 2) 활성 청크 → 뷰 bbox(셀)·서식지·마을 기준점 (활성 셋이 바뀔 때만 재구축)
  const keys = H.getActiveChunkKeys();
  if (!keys.size) return;
  let hs = 0, hx = 0;
  for (const k of keys) { let h = 0; for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) | 0; hs = (hs + h) | 0; hx ^= h; }
  const sig = keys.size + '|' + hs + '|' + hx;
  if (sig !== _activeSig) {
    _activeSig = sig; _setVer++;
    const cc = H.chunkManager.chunkSize / 32;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const k of keys) {
      const p = k.split('_'), cx = +p[0], cy = +p[1];
      if (cx * cc < x0) x0 = cx * cc; if (cy * cc < y0) y0 = cy * cc;
      if ((cx + 1) * cc > x1) x1 = (cx + 1) * cc; if ((cy + 1) * cc > y1) y1 = (cy + 1) * cc;
    }
    _viewRect = { x0: Math.max(0, x0), x1: Math.min(NX, x1), y0: Math.max(0, y0), y1: Math.min(NY, y1) };
    _enqueueScans(keys);     // 미스캔 청크 → 슬라이스 큐(틱당 ≤4ms)
    _rebuildHabitat(keys);   // 이미 캐시된 청크 분으로 즉시 재합성(미완성분은 완성 시 재합성)
    _updateVillageAnchor();
  }
  const _tS = T1237 ? Date.now() : 0;   // ★[T1237] 훑기 한 주머니(4ms)의 시작 — 켬만 시각 한 번(끔 = 이 틱 시각 읽기 그대로)
  if (_stepScans()) _rebuildHabitat(keys);   // 청크 완성분 반영 — 스폰 점진 개시
  if (T1237 && _t1237StepScans(keys, _tS)) _t1237Habitat(keys);   // ★[T1237] 고라니 훑기 — 첫 판 훑기 뒤 따로 · 첫 판이 남긴 몫만(첫 판 줄 수 · 차례 무접촉)
  S.day = _dayI * 100000 + _setVer;   // _vfs 서명 재료(뷰·날짜 변화 시 서식 캐시 갱신)
  // 3) 사람(플레이어)+활성 NPC → agents 프록시. job:'hunter'(지각 가중 — 랩 소음 모델), state:'idle'(사냥 AI 미발동).
  S.agents.length = 0; _tickAgents.length = 0;
  for (const p of H.players.values()) {
    if (p.hp <= 0 || p.isDown || p.handingOff) continue;
    if (p.simWar) continue;   // §4-4 P3: 출정(징발) 병사 — 위협 등록은 아래 warThreats() 단일 채널(_buildWarThreats 서버판)이 전담(이중 등록 방지). 피해 정산도 여기서 제외(전투는 battle-core 소유).
    if (!H.isPositionActive(p.x, p.y)) continue;
    let pr = _proxies.get(p.pid);
    if (!pr) { pr = { job: 'hunter', state: 'idle', home: { cx: 0, cy: 0 }, _arm: 0 }; _proxies.set(p.pid, pr); }
    pr.px = p.x / 32; pr.py = p.y / 32;
    pr.home.cx = pr.px | 0; pr.home.cy = pr.py | 0;
    pr.hp = p.hp; pr._hp0 = p.hp; pr._real = p; pr._dead = 0; pr.action = '';
    // ★[사냥꾼 완전체 — 생활 층 100% 마감] 마을 사냥꾼 일과 중(villages.js npcLifeTick이 p._huntOn 마킹)이면
    //   랩 'work' 승격 — 블록의 사냥꾼 전투(조준·사격·근접·도살·손절 후퇴·돌진 회피 — 287행)와 _hunterBrain
    //   (표적 선정·잠행·핏자국 — 아래 [C])이 그대로 발동. 프록시는 pid 지속 객체라 dwell·_bm·_tgt·sneak·_carc
    //   등 사냥 상태가 틱을 넘어 보존된다. 그 외(플레이어·타 직업)=종전 'idle'(지각 위협원 전용 — 랩 소음 모델).
    if (p.isNpc && p.simJob === 'hunter' && p._huntOn) {
      pr.state = 'work';
      if (p._huntWk) { if (!pr.work) pr.work = { cx: 0, cy: 0 }; pr.work.cx = p._huntWk.cx; pr.work.cy = p._huntWk.cy; }
      if (!pr.work) pr.work = { cx: pr.px | 0, cy: pr.py | 0 };
      // ★[HSK↔econ] villages._lifeHunterEconLink가 일일로 심어둔 econ NPC 살아있는 참조를 프록시로 전달.
      //   HSK_W(활 숙련→명중률·시위 시간)·HSK_F(사냥 숙련→잠행·추적·도살 수율)가 _esk.skills를 그대로 읽는다
      //   (종전엔 _esk 미설정 → a._hsk 폴백 0, 즉 전 사냥꾼 레벨0 고정). _arm=가죽 갑옷 부상 경감, _fgl=식량 잉여 가중.
      pr._esk = p._esk || null;
      pr._fgl = p._fgl || 0;
      pr._arm = p._arm || 0;
    } else { pr.state = 'idle'; if (p._huntSpd) p._huntSpd = 0; }
    pr._sp2 = Math.hypot(p.vx || 0, p.vy || 0) / 32;   // 실속도 m/s — 본체 걷기 6.9m/s는 랩 '달리기' 소음대(>3)로 지각됨(정지=조용)
    S.agents.push(pr); _tickAgents.push(pr);
  }
  // §4-4 P3: 실체 전쟁 병사(행군·전투·귀환) pid 위치를 야생 위협원으로 주입 — 전쟁실험실 _buildWarThreats → agrid 병합 패턴.
  //   deps 확장(H.warThreats)만 — updateMobs 몹 로직 무수정. 공간 전용 프록시(job='soldier'=지각 가중 1·평범한 위협). 피해 미정산(_real 없음 → 전투는 battle-core 소유).
  if (typeof H.warThreats === 'function') {
    let wt = null; try { wt = H.warThreats(); } catch (e) { }
    if (wt && wt.length) {
      if (!_warProxyPool) _warProxyPool = [];
      for (let i = 0; i < wt.length; i++) {
        const t = wt[i]; if (!t) continue;
        let pr = _warProxyPool[i]; if (!pr) { pr = { job: 'soldier', state: 'idle', home: { cx: 0, cy: 0 }, _arm: 0, _real: null }; _warProxyPool[i] = pr; }
        pr.px = t.x / 32; pr.py = t.y / 32; pr.state = 'idle'; pr.hp = 1; pr._dead = 0; pr._sp2 = 0;
        S.agents.push(pr);   // ★agrid(updateMobs 117행) 위협원 — 전 종이 즉시 반응(토끼 flee 등)
      }
    }
  }
  if (_proxies.size > S.agents.length * 2 + 64) {   // 떠난 플레이어 프록시 청소(몹 tgt 안전: hp=0 → 블록이 표적 해제)
    const live = new Set(); for (const pr of S.agents) live.add(pr);
    for (const [pid, pr] of _proxies) if (!live.has(pr)) { pr.hp = 0; pr._dead = 1; pr._real = null; _proxies.delete(pid); }
  }
  // 4) 외부 피해 폴링 보정(onMobHit 미경유 경로 방어 — 예: 미래의 새 피해원)
  for (const [, sh] of _shadows) {
    const lm = sh._wildRef; if (!lm || lm.st === 'dead') continue;
    if (sh.hp < (lm._lsh ?? sh.hp)) {
      lm.hp = sh.hp / HP_SCALE; lm._lsh = sh.hp; lm.fcd = 20;
      if (lm.hp <= 0) { _extKill(lm); if (H.mobs.has(sh.mid)) { H.mobs.delete(sh.mid); H.chunkManager.removeMob(sh); H.broadcast({ type: 'mob_removed', mid: sh.mid }); } }
    }
  }
  // 4b) ★사냥꾼 두뇌(표적·잠행·핏자국 — [C] _hunterBrain) + 본체 역전달: 블록 구동 전에 a._bm을 정해야
  //     실행층(조준·사격·근접·도살)이 이번 틱에 소비한다. 이동 목표(_hgx/_hgy 셀)는 본체 npc.targetX/Y로 —
  //     경로(직선 우선→A*→스무딩)·벽·물·stuck은 zone.js 이동층 소유(좌표 단일 작성자 유지).
  //     속도 배속 _huntSpd: 잠행 0.5×·추적/회수 2×(도주 표적·부패와 시간 싸움)·평시 속보 1.25×·정지(_hold)≈0 — 랩 moveNPC 동형.
  for (const pr of S.agents) {
    if (pr.state !== 'work' || !pr._real) continue;
    const _s95 = _t1326S(pr._real);   // ★[T1326] 켬(판 시계 · 밭 세계 · 사냥꾼 축) = 두뇌 시간도 게임 분 축(끔 · 운영 시계 = 1 — 종전 dt 그대로)
    try { _hunterBrain(pr, S, _s95 > 1 ? _s95 / H.TICK_HZ : 1 / H.TICK_HZ); } catch (e) { if (!S._hbErr) { S._hbErr = 1; console.error('[wildlife] 사냥꾼 두뇌 오류:', e.message); } }
    const rp = pr._real;
    if (pr._hgo) { rp.behavior = 'wander'; rp.targetX = pr._hgx * 32 + 16; rp.targetY = pr._hgy * 32 + 16; rp.gatherTarget = null; pr._hgo = 0; }
    rp._huntSpd = pr._hold ? 0.02 : (pr.sneak ? 0.5 : ((pr.action === '추적' || pr.action === '회수') ? 2 : 1.25));
    if (pr.action && rp._lifeAct !== pr.action) { rp._lifeAct = pr.action; rp._lifeActAt = Date.now(); }   // ★[액션 라벨 가시화] 잠행·추적·조준·도살 등 실행층 라벨 → 본체(zone AOI가 클라 전송)
  }
  // 5) ★블록 구동 — dt = 1/TICK_HZ 유닛/틱 (30Hz × 1/30 = 1유닛/초 = 환산 계수 1)
  updateMobs(S, 1 / H.TICK_HZ);
  // 5a) ★[T622 · 손잡이 `T622_ZONE_FAUNA` 기본 끔] 존 짐승 칸 — 이 존에서 '없음'인 본체 종으로 비치는 랩 종(닛폰 🐯 → tiger)이
  //   이번 틱에 섰으면 **그림자를 짓기 전에**(아래 6) 거둔다 · 블록(B)은 무수정 — 블록의 디스폰과 같은 꼴(rot=-1 · 목록에서 뺀다).
  //   판정은 `animals.js faunaOut` 하나(스폰 목록 · DB 적재와 같은 함수 · 사본 0). 끔이면 이 줄은 아무것도 안 한다(굴림 0 · 바이트 동일).
  if (Animals.faunaOn()) {
    let cut = 0;
    for (const lm of S.mobs) if (Animals.faunaOut(MAIN_TYPE[lm.type] || 'deer', H.ZONE_ID)) { lm._t622 = 1; lm.rot = -1; cut++; }
    if (cut) {
      for (const lm of S.mobs) if (lm._t622 && lm._shadow) _dropShadow(lm);
      S.mobs = S.mobs.filter((lm) => !lm._t622);
      _stats.t622 = (_stats.t622 || 0) + cut;
    }
  }
  // 5b) ★화살 이펙트 브로드캐스트 — 실행층이 이번 틱에 만든 사격(S._fx 신규 항목)만 1회 발신.
  //   랩 좌표(m) → 존 로컬 px(×32). 비행시간 T는 실초 단위(dt 환산 계수 1) → ms로 전달해
  //   클라가 서버와 같은 속도로 보간한다(유도탄 금지 원칙 유지 — 화살은 조준점까지 직선).
  //   빈도는 활성 마을 사냥꾼 사격 수준이라 브로드캐스트 부담 낮음. 피해·명중 판정은 여기서 안 함(시각 전용).
  if (S._fx && S._fx.length && typeof H.broadcast === 'function') {
    for (const q of S._fx) {
      if (q._fxSent) continue;
      q._fxSent = 1;
      H.broadcast({
        type: 'arrow_fx',
        x0: q.x1 * 32, y0: q.y1 * 32,
        x1: q.x2 * 32, y1: q.y2 * 32,
        ms: Math.max(80, Math.min(1500, Math.round((q.T || 0.4) * 1000))),
      });
      _stats.arrowFx = (_stats.arrowFx || 0) + 1;
    }
  }
  // 5c) ★[T1237] 고라니 판 — 첫 판 뒤 같은 블록 함수를 둘째 상태로(끔 = 이 줄 안 돈다 · 머리말 [C] T1237)
  if (T1237) _t1237Tick();
  // 6) 랩몹 → shadow 동기 (+신규 스폰 로그·상태 전이 계측·사망/hide/디스폰 처리)
  const liveSet = new Set();
  for (const lm of S.mobs) _syncLab(lm, liveSet, S.mobs);
  if (T1237) for (const lm of SW.mobs) { _syncLab(lm, liveSet, SW.mobs); if (lm._shadow) lm._shadow._ps = _wdPose(lm); }   // ★[T1237] 고라니(둘째 상태) — 같은 동기 + 몸짓 칸
  for (const [mid, sh] of _shadows) {   // 랩에서 디스폰(뷰 밖·정리)된 shadow 제거
    if (liveSet.has(sh._wildRef)) continue;
    _shadows.delete(mid);
    if (sh._wildRef) sh._wildRef._shadow = null;
    if (H.mobs.has(mid)) { H.mobs.delete(mid); H.chunkManager.removeMob(sh); H.broadcast({ type: 'mob_removed', mid }); }
  }
  // 7) 프록시 피해 정산 → 본체 damagePlayer (NPC 요양·사망·플레이어 다운은 본체 규칙이 처리)
  for (const pr of _tickAgents) {
    const d = pr._hp0 - pr.hp;
    if (d > 0.01 && pr._real) { _stats.hits++; try { H.damagePlayer(pr._real, Math.round(d), 'wild:' + (pr.action || '습격')); } catch (e) {} }
  }
  // 계측·페이스 로그(15초)
  const ms = Date.now() - t0;
  _stats.ticks++; _stats.ms += ms; if (ms > _stats.peak) _stats.peak = ms;
  if (now - _lastStatLog > 15000) {
    _lastStatLog = now;
    const cnt = {}; let nAll = 0; for (const lm of S.mobs) { if (lm.st === 'dead') continue; cnt[lm.type] = (cnt[lm.type] || 0) + 1; nAll++; }
    const sp = Object.entries(_stats.maxSpd).map(([t, v]) => `${t}${v.toFixed(1)}`).join(' ');
    console.log(`[${H.ZONE_ID}] 🐾 mobs=${nAll}(${Object.entries(cnt).map(([t, n]) => t + n).join(' ')}) flee=${_stats.flees} chg=${_stats.charges} kill=${_stats.deaths} hit사람=${_stats.hits} tick avg=${(_stats.ms / Math.max(1, _stats.ticks)).toFixed(2)}ms peak=${_stats.peak}ms maxSpd[m/s]=${sp}${T1237 ? ` · 고라니=${_wdStats.lastN}(서식 ${_wdStats.habitat}칸)` : ''}`);
    _stats.ms = 0; _stats.ticks = 0; _stats.peak = 0;
  }
}

module.exports = { init, tick, onMobHit, _debug: { S, stats: _stats, get lifeGM() { return lifeGM; }, SW, t1237: _wdStats, get wdCov() { return _wdCov; } } };   // ★[T1237] 고라니 둘째 상태 · 셈(읽기 · 하네스)
// ★[T818 ②] 접근자 `enabled` 를 리터럴 밖으로(T806 ② 꼴 — 리터럴 안 접근자 하나 = 사전 모드 · 값 무변 · 키 차례만 이 하나가 끝 · `_debug` 안 접근자는 그 안쪽 객체 몫이라 그대로)
Object.defineProperty(module.exports, 'enabled', { get() { return ENABLED; }, enumerable: true, configurable: true });
// ★[T1195] 보이는 사냥의 먹잇감 섞음을 종 id 로(초식 스폰 가중치 `MOB_PREY` 그대로 · 사슴3 · 멧돼지1 · 토끼2) — 뷰 밖 사냥꾼이 든 마리의 종 차례(`villages._t1195HuntIn`).
module.exports.preyIds = Object.freeze(MOB_PREY.map((t) => MAIN_TYPE[t]));
if (T1331) { module.exports.t1331Stat = () => Object.assign({ mat: _t1331Mat.size }, _t1331St); module.exports.t1331Adopt = (m, b) => { _t1331Mat.set(m.mid, b); }; }
if (T1393) module.exports.t1393Stat = () => Object.assign({ on: true, fieldsNow: _t1393F.size }, _t1393St);
if (T1461) module.exports.t1461Stat = () => Object.assign({}, _t1461St, { byKind: Object.assign({}, _t1461St.byKind) });   // ★[T1461]
if (T1594) module.exports.t1594Stat = () => Object.assign({}, _t1594St);   // ★[T1594] 다쳐 판에 남은 몸 · 깨운 수 · 영토 안 지움 · 다시 사냥
module.exports.T1461 = T1461; module.exports._t1461Waker = _t1461Waker;   // ★[T1461] 하네스가 같은 술어를 부른다
module.exports.T1534 = T1534; module.exports.t1534Stat = () => Object.assign({ on: T1534 }, _t1534St); module.exports.t1534Reach = _t1534Reach; module.exports.t1534V = _t1534V; module.exports.t1534Gap = _t1534Gap;   // ★[T1534] 손잡이 · 셈 · 닿기까지 시간(하네스 · 계측기가 같은 식을 부른다)
module.exports.T1495_LEAN = T1495_LEAN; module.exports.t1495Stat = () => (_t1495Hm ? Object.assign({ on: true }, _t1495Hm) : { on: T1495_LEAN, hit: 0, miss: 0, clr: 0 });   // ★[T1495] 손잡이 · 메모 셈(맞음 · 훑음 · 비움)
//   ★[T1416] 켬 손잡이 · 셈(깨움 CPU 표본 · 미리 훑기 · 1유닛 걸음 · 벽 칸 질의 · 손 · 둔 몫) — 사냥판 켬만
if (T1393) module.exports.t1416Stat = () => { const w = _t1416St.wakeUs.slice().sort((x, y) => x - y), q = (p) => (w.length ? w[Math.min(w.length - 1, Math.floor(p * w.length))] : null);
  return Object.assign({ pre: T1416_WAKE_PRE, unit: T1416_FIELD_UNIT, wall: T1416_BEAST_WALL, carry: T1416_CARRY_HOME, preLeft: _t1416Q ? _t1416Q.length : null }, _t1416St, { wakeUs: undefined, wakeP50: q(0.5), wakeP99: q(0.99), wakeMax: w.length ? w[w.length - 1] : null }); };   // ★[T1393] 켬만 — 사냥판 셈(끔 = 칸 없음)
module.exports.T1393 = T1393; module.exports.T1393_SEE = T1393_SEE;
module.exports.T1416 = { pre: T1416_WAKE_PRE, unit: T1416_FIELD_UNIT, wall: T1416_BEAST_WALL, carry: T1416_CARRY_HOME };
module.exports.T1439 = { on: T1439_CALL_CARRY, load: (rp, C, now) => t1439Load(rp, C, now), cap: () => t1439Cap(), stat: () => JSON.parse(JSON.stringify(_t1439St)), coOf: (a, s) => _t1439CoOf(a, s), share: (a, left, F) => _t1439Share(a, left, F) };   // ★[T1439] 손잡이 · 문(villages 생활층 · 하네스)   // ★[T1416] 손잡이 넷(하네스)
module.exports.t1429Ground = t1429Ground;
module.exports.t1429Sep = () => ({ m: _sgN.m, p: _sgN.p });   // ★[T1429 ③] 분리 이웃 셈 — 몸 걸음 수 · 견준 이웃 수(전수면 몸 수에 가깝다 · 하네스)   // ★[T1429] 손 · 둔 몫을 땅에(villages 다시 뜬 판의 남는 몸 줄)
module.exports.t1429Stat = () => Object.assign({ gnd: _t1429Gnd.length, gndKg: +_t1429Gnd.reduce((a, g) => a + g.kg, 0).toFixed(3), who: _t1429Who.size, day: _t1429Day }, JSON.parse(JSON.stringify(_t1429St)));   // ★[T1429] 두고 온 몫 갈래 셈
if (T1393) module.exports._t1416Mobs = () => { const o = []; for (const F of _t1393F.values()) for (const lm of F.s.mobs) if (lm._b != null) o.push({ b: lm._b, st: lm.st, x: lm.px, y: lm.py }); return o; };   // ★[T1416] 관찰자(하네스) — 깬 몸 상태 · 자리(읽기만)   // ★[T1331] 켬만 — 보임 다리 셈(끔 = 칸 없음)
