'use strict';
// (@regress 없음 — 러너 밖 · T1572 판 자 프리로드 · 읽기 + 지정한 틱에서 자기에게 SIGTERM · 제품 무변)
// === midcut-hook.js — 하루 한가운데(틱 단위) 끊기 훅 ===
//   t1308-long-run.js 가 아이 존에 얹는 NODE_OPTIONS 뒤에 `-r` 로 붙인다(t745 가상 시계 · t722 멈춤 팔 · t1308 keep 훅 뒤).
//   `SimVillages.onGameTick` 을 감싸 한 프레임이 끝난 뒤 전쟁 몸(`state.warBodies`)의 `body.fight` 를 읽는다.
//   env: T1572_LOG=<파일>   프레임마다 전쟁 몸 지문이 바뀌면 한 줄(jsonl) — 읽기만(probe)
//        T1572_CUT=fight|phase   끊기 규칙(없으면 읽기만)
//          fight        : 아직 안 끊었고 fight≠null 인 몸이 처음 생긴 프레임(+T1572_SKIP 프레임) 끝에서
//          phase:<D>:<F> : 세계 날(world.day) = D 이고 그 날 안 프레임 번호(그 날 첫 프레임 = 0) = F 인 프레임 끝에서(대조 — 교전 없는 날 같은 자리)
//        끊기 = 멈춤 덤프(stop-<끊는 날 이름>.json = T722_DUMP) 쓰고 → process.kill(SIGTERM) (제품 종료 저장 문 `t728Shutdown`).
//   t722 멈춤 팔(T722_STOP_DAY = 러너가 준 끊는 날 이름)은 그 날 장부가 오기 전에 우리가 먼저 끊으니 안 쏜다(안 끊기면 T1572_LOG 에 'NOCUT' 가 남는다).
const fs = require('fs'), path = require('path');
if (!process.env.T577_SEED || !/server[\/\\]zone\.js$/.test(process.argv[1] || '')) return;
if (process.env.T577_RESUMED === '1') { /* 다시 뜬 쪽은 읽기만 */ }
const ROOT = path.resolve(path.dirname(process.argv[1]), '..');
const LOG = process.env.T1572_LOG || '';
const _t1608CarPrev=new Map();
const CUT = ((process.env.T577_RESUMED === '1' && process.env.T1608_CUT_RESUMED !== '1') || (process.env.T1608_CUT_MARK && fs.existsSync(process.env.T1608_CUT_MARK))) ? '' : (process.env.T1572_CUT || '');
const SKIP = parseInt(process.env.T1572_SKIP || '0', 10) || 0;
let V = null;
const st = () => (V && V.__t740 ? V.__t740() : null);
const out = (o) => { if (LOG) try { fs.appendFileSync(LOG, JSON.stringify(o) + '\n'); } catch (e) {} };
let frame = 0, dayNow = -1, dayFrame = 0, fired = false, firstFightAt = null, lastFp = '', seenSince = 0;
global.__t1572 = () => ({ frame, dayNow, dayFrame, fired, firstFightAt });
function scan(S) {
  const r = { bodies: 0, fights: 0, units: 0, st: {}, ph: {} };
  if (!S || !S.warBodies) return r;
  for (const b of S.warBodies.values()) {
    r.bodies++; r.ph[b.phase || '?'] = (r.ph[b.phase || '?'] || 0) + 1;
    if (b.fight) { r.fights++; const f = b.fight; r.st[f.state || '?'] = (r.st[f.state || '?'] || 0) + 1; r.units += (f.ctx && f.ctx.units ? f.ctx.units.length : 0); }
  }
  return r;
}
function install(VX) {
V = VX;
const _g = V.onGameTick;
V.onGameTick = function () {
  const r = _g.apply(this, arguments);
  try {
    const S = st(); if (!S || !S.world) return r;
    frame++;
    const d = S.world.day | 0; if (d !== dayNow) { dayNow = d; dayFrame = 0; } else dayFrame++;
    if (process.env.T1572_SHEL && dayFrame === 0 && d >= 56 && d <= 62) {   // 읽기만 — 갈린 칸(쉼터 · 집 칸 · 사냥터 장부)의 원값을 날마다 남긴다
      out({ SHEL: d, v: (S.villages || []).map((v) => [v.dbId, v._shelter ? v._shelter.cx : null, v._shelter ? v._shelter.cy : null, v._houseCells ? v._houseCells.length : null, v._gameRich ? v._gameRich.size : null, v._gameTot0 == null ? null : v._gameTot0]) });
    }
    const sc = scan(S), fp = JSON.stringify([sc.bodies, sc.fights, sc.units, sc.st, sc.ph]);
    if (fp !== lastFp) { lastFp = fp; out({ frame, day: d, dayFrame, V: Date.now(), lgd: S.lastGameDay, ...sc }); }
    if (sc.fights > 0 && firstFightAt == null) firstFightAt = { frame, day: d, dayFrame, V: Date.now() };
    if (sc.fights > 0) seenSince++;
    if (CUT && !fired) {
      let hit = false;
      if (CUT === 'fight') hit = sc.fights > 0 && seenSince > SKIP;
      else if (CUT === 'bandit') { const bs=[...S.deps.players.values()].filter(p=>p.simJob==='bandit'); hit=bs.length>0; sc.t1608Bandits=bs.length; sc.t1608BanditPids=bs.map(p=>p.pid); }
      else if (CUT === 'caravan') { const moving=[]; for(const body of (S.caravanBodies||new Map()).values()){const p=S.deps.players.get(body.pid);if(!p)continue;const prev=_t1608CarPrev.get(p.pid);if(prev&&(p.x!==prev.x||p.y!==prev.y)&&(body.phase==='outbound'||body.phase==='inbound'))moving.push({pid:p.pid,phase:body.phase,dx:p.x-prev.x,dy:p.y-prev.y,prog:body.prog,len:body.len});_t1608CarPrev.set(p.pid,{x:p.x,y:p.y});}hit=moving.length>0;sc.t1608Moving=moving; }
      else if (CUT.startsWith('phase:')) { const [, D, F] = CUT.split(':'); hit = d === +D && dayFrame === +F; }
      if (hit) {
        if (S.tickJobs || (S._t731)) { out({ note: 'busy-skip', frame, tickJobs: !!S.tickJobs, t731: !!S._t731 }); return r; }   // 마감 중이면 다음 프레임으로(저장 문이 마감을 기다리면 날이 넘어간다)
        fired = true;
        if(process.env.T1608_CUT_MARK)fs.writeFileSync(process.env.T1608_CUT_MARK,JSON.stringify({d,dayFrame,rule:CUT}));
        const info = { frame, day: d, dayFrame, V: Date.now(), lgd: S.lastGameDay, ...sc, rule: CUT };
        out({ CUT: info });
        const DUMP = process.env.T722_DUMP;
        try { if (DUMP) fs.writeFileSync(DUMP, JSON.stringify({ tag: 'stop', at: Date.now(), midcut: info })); } catch (e) { console.error('[t1572] 덤프 실패', e.message); }
        console.log(`[t1572] 틱 끊기 — frame ${frame} · 세계 날 ${d} · 날 안 프레임 ${dayFrame} · 전쟁 몸 ${sc.bodies} · 교전 ${sc.fights} · 병력 ${sc.units} · SIGTERM`);
        process.kill(process.pid, 'SIGTERM');
      }
    }
  } catch (e) { out({ err: String(e && e.message).slice(0, 200) }); }
  return r;
};
}
// villages 를 먼저 실으면 t577 훅의 시드 칸 바꾸기가 늦는다 — 실리는 순간에 낚는다(읽기만)
const Module = require('module'), _load = Module._load; let wrapped = false;
Module._load = function () { const ex = _load.apply(this, arguments); if (!wrapped && ex && typeof ex.onGameTick === 'function' && typeof ex.__t740 === 'function') { wrapped = true; install(ex); } return ex; };
process.on('exit', () => { if (CUT && !fired) out({ NOCUT: true, frame, dayNow }); });
