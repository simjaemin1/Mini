#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2   ← [T1356] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
// === scripts/test-t2159-finish-slice.js — 교역로 끝 줄 고치기를 틱 몫으로(T2159 · 손잡이 없음 · 값 무변) ===================================
// ★왜(보고 T2139 · T2159): 마감 뒤 길 데우기 조각 300 ~ 590 ms 는 A* 가 아니라 A* 가 끝난 뒤 끝 줄(`_t1327Finish` + `RoadRule.fixRoute`)이 한 번에 돈 것.
//   고침 = 재개형 문(`_routeResume`)이 끝 줄을 같은 생성기(`_t1327FinishG` · `fixRouteG`)로 몫(A* 와 같은 벽시계 · `Y.clk`)을 보며 끊고 다음 틱에 잇는다 ·
//   그사이 구조물 표가 바뀌면(판 번호) 끝 줄만 처음부터.
// 판(운영 함수 그대로 · 사본 0): 꾸민 세계(240 × 400 칸 · 띠 벽 · 마을 여덟 · 마을 것 벽 여섯 — `test-t1492-road-slice` 의 들) · `Date.now` 를 부를 때마다 60 ms 밀어 몫마다 서게 한다.
//   ① 한 번에(예산 0) 판 28쌍 캐시 = 몫으로(예산 1) 판 28쌍 캐시(바이트 같음 · sha1) · 끝 줄이 실제로 섰다(`t2159Stat().slices` > 0 · 쌍마다 일 하나)
//   ② 도중 읽기 — 끝 줄 몫 도중(떠 있는 일의 `f2`)에 같은 쌍을 동기 문(`getRoute`)으로 읽으면 한 번에 판 길 · 재개형 문 다음 부름이 같은 길을 받는다
//   ③ 도중 칸 바뀜 — 끝 줄 몫 도중에 그 쌍 첫 마디를 비켜 가게 한 마을 것 벽이 헐리면 끝 줄만 처음부터(`restart` 1) · 다 이은 길 = 새 세계에서 같은 노드열로 한 번에 고친 길
//   ⑤ 무거운 끊김 보기(T1466 켬 · 긴 벽이 가른 마디의 두 끝 넓히기 — 실제 판 m5 의 300 ~ 380 ms 조각이 이 꼴) — 몫으로 끊은 답 = 한 번(선 수 > 1)
//   ④ `RoadRule.fixRouteG` 몫 시계 `Y.clk` — 막힌 곧은 줄(틈 있는 벽 건너)을 고치는 일을 벽시계 몫으로 끊어 민 답 = `fixRoute` 한 번(선 수 > 0) · `Y.clk` 없으면 종전 CPU 시계(대조)
//   미끼(이 파일 안 · 자리 꼭 한 번): ㉠ 판 번호를 안 보는 사본(도중 벽이 헐려도 이어 민다 — 이미 비켜 둔 마디가 남는다) → ③ 빨강 · ㉡ 끝 줄을 몫으로 안 나누는 사본(종전 한 번에) → ① 빨강
// 실행: node scripts/test-t2159-finish-slice.js
'use strict';
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const VFILE = path.join(ROOT, 'server', 'villages.js');
if (require.main === module && !process.env.T2159_ARM) require('./lib-port').noCentral();   // [T1288] central 없이 존 모듈을 싣는다
const BAITS = {
  noVer: { file: VFILE, at: ['if (J.f2v !== RoadRule._S.ver) {', 'if (false) {   /* 미끼 ㉠ */'] },
  oneShot: { file: VFILE, at: ['&& !J.rec && !auditNodes && budgetMs > 0) {   // ★[T2159]', '&& !J.rec && !auditNodes && budgetMs > 0 && false) {   /* 미끼 ㉡ */ // ★[T2159]'] },
};
if (process.env.T2159_ARM) {
  const bait = BAITS[process.env.T2159_BAIT || ''];
  if (bait) {
    const Module = require('module'), _c = Module.prototype._compile;
    Module.prototype._compile = function (content, filename) {
      if (filename === bait.file) {
        const n = content.split(bait.at[0]).length - 1;
        if (n !== 1) { process.stdout.write('@@' + JSON.stringify({ baitErr: `미끼 자리 ${n}번` }) + '\n'); process.exit(3); }
        content = content.replace(bait.at[0], bait.at[1]);
      }
      return _c.call(this, content, filename);
    };
  }
  process.env.ENABLE_VILLAGES = '0';
  if (require.main === module) require('./lib-port').noCentral();
  const out = (o) => process.stdout.write('@@' + JSON.stringify(o) + '\n');
  console.log=()=>{}; console.warn=()=>{};

  const V=require(path.join(ROOT, 'server')+'/villages.js'), RR=require(path.join(ROOT, 'server')+'/road-rule.js'), T=V.__t1440;
  const SZ=32,W=240,H=400; const NA=[150,154],NB=[260,264];
  const band=(x,y)=>x>=100&&x<=107&&!(y>=NA[0]&&y<=NA[1])&&!(y>=NB[0]&&y<=NB[1]);
  const terr=(cx,cy)=>cx<0||cy<0||cx>=W||cy>=H||band(cx,cy);
  const ta={isBlocked:terr,isWater:()=>false,isRock:()=>false,isStream:()=>false};
  const mkV=(dbId,name,cx,cy)=>({dbId,name,ccx:cx,ccy:cy,econ:{name,npcs:[]},npcPids:[]});
  const vils=[mkV(1,'가',40,152),mkV(2,'나',200,152),mkV(3,'다',88,152),mkV(4,'라',120,152),mkV(5,'마',40,262),mkV(6,'바',200,262),mkV(7,'사',60,60),mkV(8,'아',180,340)];
  const fdb={rows:new Map(),upsertTradeRoute(z,k,s,j){this.rows.set(k,j);},deleteTradeRoute(){return 1;},t1440FirstAll(){return [];},t1440FirstPut(){}};
  const deps={players:new Map(),npcs:new Set(),broadcast:()=>{},isPositionActive:()=>true,isTerrainBlockedLocal:(px,py)=>terr(Math.floor(px/SZ),Math.floor(py/SZ)),isBlockedByWall:(nx,ny,ox,oy)=>T.stepPx(ox,oy,nx,ny)};
  T.setup({ta,ZONE:{zoneWidth:W*SZ,zoneHeight:H*SZ},villages:vils,byDbId:new Map(vils.map(v=>[v.dbId,v])),byEcon:new Map(vils.map(v=>[v.econ,v])),zoneId:'test',db:fdb,world:{day:10,caravans:[],tradeLog:[]},caravanBodies:new Map(),deps,
   pathfind:require(path.join(ROOT, 'server')+'/pathfind'),dayMs:require(path.join(ROOT, 'server')+'/zone-config').WORLD.dayLengthMs});
  const st=T.state(); st.ready=true; RR.claimsUse(function*(){});
  const pcells=(p)=>{const o=p.cells.slice(); for(const e of p.edges) o.push(...RR.edgeCells(e)); return o;};
  const put=(id,p,cls)=>{RR.sAdd(id,p,cls); V.t1440Touch(pcells(p),false,cls);};
  // 울타리: 곧은 줄을 가로지르는 가는 벽 몇
  const WALLS=[[60,120,60,180],[150,130,150,175],[70,240,70,290],[160,250,160,280],[120,50,121,110],[140,300,140,380]];
  WALLS.forEach((w,i)=>put('w'+i,RR.pieceRect(w[0],w[1],w[2],w[3]),'V'));
  const arm=process.env.T2159_ARM;
  const PAIRS=[]; for(let i=0;i<vils.length;i++) for(let j=i+1;j<vils.length;j++) PAIRS.push([vils[i],vils[j]]);
  const RDN=Date.now; let TT=1e12; const stub=()=>{Date.now=()=>(TT+=60);};
  const fx0=RR._st.fix|0; let n=0;
  for(const [a,b] of PAIRS){
    if(arm==='one'){ V.__t1527.getR(a,b,0); continue; }
    stub(); let r, k=0; do{ r=V.__t1527.getR(a,b,1); k++; if(k>1e6) break; }while(!r.done); Date.now=RDN; n+=k;
  }
  const rc={}; for(const [k,v] of [...st.routeCache.entries()].sort()) rc[k]=v;
  out({arm, calls:n, fix:(RR._st.fix|0)-fx0, s:V.t2159Stat(), h:require('crypto').createHash('sha1').update(JSON.stringify(rc)).digest('hex'), n:Object.keys(rc).length, nul:Object.values(rc).filter(v=>!v).length});
  if(arm==='mid'||arm==='change'){
    // 쌍 가 ↔ 다 를 다시: 캐시에서 빼고 끝 줄 몫 도중에 읽기 / 벽 세우기
    const a=vils[0], b=vils[2], key='1_3'; st.routeCache.delete(key); if(arm==='change'){ put('late',RR.pieceRect(43,140,43,158),'V'); put('late2',RR.pieceRect(43,162,43,166),'V'); }
    const s0=V.t2159Stat(); stub(); let r=V.__t1527.getR(a,b,1), k=1; let J=null;
    while(!r.done && V.t2159Stat().slices===s0.slices){ r=V.__t1527.getR(a,b,1); k++; }
    J=V.__t2159.job(); const inF=!!(J&&J.f2);
    if(arm==='mid'){ Date.now=RDN; const g=V.__t1527.get(a,b); stub(); r=V.__t1527.getR(a,b,1); Date.now=RDN; out({mid:1,inF,J:JSON.stringify(g)===JSON.stringify(r.pts),pathJob:!!V.__t2159.job()}); }
    else { for (const id of ['late','late2']) { const o = RR.sGet ? RR.sGet(id) : null; const pc = o && (o.piece || o); RR.sDel(id); if (pc && pc.cells) V.t1440Touch(pcells(pc), true, 'V'); }
      while(!r.done){ r=V.__t1527.getR(a,b,1); k++; } Date.now=RDN;
      const exp=V.__t2159.fin(J,J.f2p); out({change:1,inF,same:JSON.stringify(exp)===JSON.stringify(J.f2z),s:V.t2159Stat(),len:[exp&&exp.length,J.f2z&&J.f2z.length]}); }
  }

  if (arm === 'unit') {
    const RR2 = require(path.join(ROOT, 'server', 'road-rule.js')); RR2.setFastFix(false);
    const blk = (x, y) => x === 50 && y >= 20 && y <= 100 && !(y >= 88 && y <= 90);
    const pts = [{ x: 40 * 32 + 16, y: 60 * 32 + 16 }, { x: 60 * 32 + 16, y: 60 * 32 + 16 }, { x: 70 * 32 + 16, y: 64 * 32 + 16 }];
    const one = RR2.fixRoute(pts, blk, () => false);
    let T0 = 0; const Y = { c0: 0, b: 1, n: 0, clk: () => (T0 += 60) };
    const g = RR2.fixRouteG(pts, blk, () => false, Y, null); let r = g.next(), y = 0; while (!r.done) { y++; Y.c0 = T0; r = g.next(); }
    const Y2 = { c0: 1e18, b: 1, n: 0 }; const g2 = RR2.fixRouteG(pts, blk, () => false, Y2, null); let r2 = g2.next(), y2 = 0; while (!r2.done) { y2++; r2 = g2.next(); }
    //   ⑤ 무거운 끊김 보기(T1466 켬 · 긴 벽이 가른 마디 — 두 끝을 넓히다 한쪽이 다 도는 일 · m5 의 300 ~ 380 ms 조각 꼴) — 몫 시계로 끊은 답 = 한 번
    RR2.setFastFix(true); let nb = 0;
    const blkH = (x2, y2) => { nb++; return x2 === 500 || (x2 === 700 && y2 > 300); };
    const P = (x2, y2) => ({ x: x2 * 32 + 16, y: y2 * 32 + 16 }), ptsH = [P(480, 500), P(520, 500), P(560, 520), P(690, 510), P(720, 505)];
    const t0h = RDN(); const oneH = RR2.fixRoute(ptsH, blkH, () => false); const oneMs = RDN() - t0h, nbH = nb;
    let ck = 0; const YH = { c0: 0, b: 50, n: 0, clk: () => ++ck }; const gH = RR2.fixRouteG(ptsH, blkH, () => false, YH, null); let rH, slH = 0, mxH = 0;
    for (;;) { YH.c0 = ck; const t1 = RDN(); rH = gH.next(); const d = RDN() - t1; if (d > mxH) mxH = d; slH++; if (rH.done) break; }
    out({ heavy: { same: JSON.stringify(oneH) === JSON.stringify(rH.value), slices: slH, blk: nbH, oneMs, maxSliceMs: mxH } });
    out({ unit: 1, same: JSON.stringify(one) === JSON.stringify(r.value), fixed: one.length > pts.length, yields: y, cpuYields: y2, same2: JSON.stringify(one) === JSON.stringify(r2.value) });
  }
  process.exit(0);
}
let pass = 0, fail = 0;
const ok = (c, name, extra) => { if (c) { pass++; console.log('  ✓ ' + name + (extra ? ' — ' + extra : '')); } else { fail++; console.log('  ✗ ' + name + (extra ? ' — ' + extra : '')); } };
const run = (arm, bait) => { const r = spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { T2159_ARM: arm, T2159_BAIT: bait || '' }), encoding: 'utf8', timeout: 300000 });
  const L = (r.stdout || '').split('\n').filter((l) => l.startsWith('@@')).map((l) => JSON.parse(l.slice(2)));
  if (!L.length) return { err: (r.stderr || '').split('\n').slice(-6).join(' | ') }; return Object.assign({}, ...L); };
console.log('=== T2159 교역로 끝 줄 고치기를 틱 몫으로 ===');
const one = run('one'), sl = run('slice'), mid = run('mid'), ch = run('change'), un = run('unit');
ok(one.h && one.h === sl.h && one.n === 28 && sl.s && sl.s.slices > 0 && sl.s.jobs === 28 && sl.s.done === 28, '① 몫으로 판 28쌍 캐시 = 한 번에 판 캐시(바이트) · 끝 줄이 실제로 섰다', JSON.stringify({ one: one.h, slice: sl.h, n: one.n, s: sl.s, err: one.err || sl.err }));
ok(mid.inF && mid.J === true && mid.pathJob === false, '② 끝 줄 도중 같은 쌍 동기 읽기 = 재개형 다음 부름 길 · 떠 있던 일은 놓음', JSON.stringify(mid));
ok(ch.inF && ch.same === true && ch.s && ch.s.restart === 1, '③ 끝 줄 도중 첫 마디가 비켜 간 벽이 헐림 → 끝 줄만 처음부터 · 다 이은 길 = 새 세계 한 번 고침', JSON.stringify(ch));
ok(un.same && un.fixed && un.yields > 0 && un.same2 && un.cpuYields === 0, '④ fixRouteG 벽시계 몫(Y.clk)으로 끊은 답 = fixRoute 한 번 · Y.clk 없으면 종전 CPU 시계', JSON.stringify(un));
ok(un.heavy && un.heavy.same && un.heavy.slices > 1 && un.heavy.blk > 1e6, '⑤ 무거운 끊김 보기(긴 벽 · 술어 부름 백만 넘게)를 몫으로 끊은 답 = 한 번', JSON.stringify(un.heavy));
const b1 = run('change', 'noVer'), b2 = run('slice', 'oneShot');
ok(!b1.baitErr && b1.inF && b1.same === false, '미끼 ㉠ 판 번호를 안 보는 사본 → ③ 빨강', b1.baitErr || `바꾼 자리 1 · ${JSON.stringify({ same: b1.same, s: b1.s, len: b1.len })}`);
ok(!b2.baitErr && b2.s && b2.s.slices === 0, '미끼 ㉡ 끝 줄을 몫으로 안 나누는 사본 → ① 빨강', b2.baitErr || `바꾼 자리 1 · ${JSON.stringify(b2.s)}`);
console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
