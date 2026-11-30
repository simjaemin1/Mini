// (@regress 없음 — 계측 훅 · 러너 밖 · T1498 진단 · 판정 0 · 제품 무접촉)
// === scripts/t1498-diag-hook.cjs — 깬 몸 줄 진단: 바퀴마다 몸을 왜 읽나 · 결정 문은 왜 끊기나 · 잠든 몸이 그 틱 뒤 바퀴에서 바뀌나 ===
//   쓰는 법(t646 판 · `--seg` 탐침 `_A6start` · `_A6end` 가 틱 머리 · 꼬리):
//     us-line: `--arm diag=<커밋>:T646_PRELOAD=<이 파일>,T1498_DIAG_OUT=<파일>` · `T646_WINS=day`
//   · 존 글자(server/zone.js)를 컴파일 때 덧붙인다(사본 트리 · 제품 파일 무접촉). 셈에 쓴 시간은 세계 시계(Date.now)에서 뺀다(T1467 · T1491 훅 그 꼴).
//   · 틱마다 센다:
//       결정 문 — 끊김(`_npcCursor` 가 남음) · 끊은 쪽(제 예산 15ms / 공용 예산 T687 `skipped.decide`) · 틱 머리 → 결정 문 머리 ms · 결정 문 ms ·
//                 첫 거름 셈(`SS.stat` skip · gap · due · dusk · gone · wake · touch · grant)
//       색인 — 사람 쿼드트리를 통째로 다시 세웠나(`_spInc.rebuilt.pl`) / x · y 만 고쳤나(`kept.pl`)
//       밀기 — `sepNpcs` 앞뒤 자리: 민 몸 · 그 가운데 그 틱 첫 거름이 건넌(잠든) 몸
//       잠든 몸 — 첫 거름이 건넌 몸(`_t1322Skip` 참)을 틱 꼬리에서 다시 본다: x · y · vx · vy · floor · z · hunger · thirst · hp 가운데 바뀐 것
//       몸 꼴 — players · npcs · 사람(비 NPC) · 캐러밴 · 병사 · 도적 · 몹
//   · 창 = 세계 국면(낮 0.10 ~ 0.62 · 밤 0.72 ~ 0.97) · 끝날 때 파일에 쓴다.
'use strict';
const OUT = process.env.T1498_DIAG_OUT;
if (OUT && /server[\\/]zone\.js$/.test(process.argv[1] || '')) {
  const Module = require('module'), _c = Module.prototype._compile, ZP = require('path').join('server', 'zone.js');
  Module.prototype._compile = function (content, filename) {
    if (filename.endsWith(ZP) && content.indexOf('let _npcCursor = null;') >= 0) {
      content += `
;(function () {   // [T1498 진단 훅 · 계측기가 박았다 · 제품엔 없다]
  const H = globalThis.__T98;
  H.bind({ players, npcs, mobs, worldPhase, SS: typeof SS !== 'undefined' ? SS : null, sp: _spInc, cur: () => _npcCursor, TB });
  for (const [o, k] of [[Bandits, 'onGameTick'], [Roads, 'onGameTick'], [Soil, 'onGameTick'], [SimVillages, 'onGameTick']]) { const f0 = o[k], nm = (o === Bandits ? 'bandits' : o === Roads ? 'roads' : o === Soil ? 'soil' : 'econ'); o[k] = function () { const a = H.now(); try { return f0.apply(this, arguments); } finally { H.sub(nm, H.now() - a); } }; }
  { const f0 = _t696Prebuild; _t696Prebuild = function () { const a = H.now(); try { return f0.apply(this, arguments); } finally { H.sub('t696', H.now() - a); } }; }
  if (typeof _t678Tick === 'function') { const f0 = _t678Tick; _t678Tick = function () { const a = H.now(); try { return f0.apply(this, arguments); } finally { H.sub('t678', H.now() - a); } }; }
  { const f0 = sepNpcs; sepNpcs = function (dt) { H.sepBeg(); const r = f0.apply(this, arguments); H.sepEnd(); return r; }; }
  { const f0 = _t1322Skip; _t1322Skip = function (s, pid, now) { const r = f0(s, pid, now); if (r) H.skipped(s); return r; }; }
  { const b0 = TB.begin, lb = TB.lateBegin, le = TB.lateEnd; TB.begin = function (ms) { H.tbBeg(ms); return b0.apply(this, arguments); }; TB.lateBegin = function () { H.decBeg(); return lb.apply(this, arguments); }; TB.lateEnd = function (sp, own, cut) { H.decEnd(sp, cut); return le.apply(this, arguments); }; }
  if (typeof _A6start === 'function') { const s0 = _A6start, e0 = _A6end; _A6start = function () { H.tickBeg(); s0(); }; _A6end = function () { e0(); H.tickEnd(); }; }
  else console.log('[T1498 진단 훅] ⚠ _A6start 없음 — t646 --seg 로 띄운다');
})();
`;
      console.log('[T1498 진단 훅] 끼움');
    }
    return _c.call(this, content, filename);
  };
  const fs = require('fs'), pf = require('perf_hooks').performance;
  let OFF = 0; { const dn = Date.now; Date.now = function () { return dn() - OFF; }; }
  let D = null, W = 'other';
  const R = {};
  const box = () => R[W] || (R[W] = { ticks: 0, cut: 0, cutTB: 0, cutOwn: 0, preMs: 0, decMs: 0, preMsCut: 0, decMsCut: 0, tbMs: {}, ss: {}, idxRebuilt: 0, idxKept: 0,
    sepMovers: 0, sepMoved: 0, sepMovedAsleep: 0, asleep: 0, asleepChanged: 0, chg: {}, pop: { players: 0, npcs: 0, human: 0, caravan: 0, war: 0, bandit: 0, mob: 0 }, cutHist: {} });
  const win = () => { const ph = D.worldPhase(Date.now()); return ph >= 0.10 && ph <= 0.62 ? 'day' : ph >= 0.72 && ph <= 0.97 ? 'night' : 'other'; };
  let tTick = 0, tDec = 0, decMs = 0, decCut = false, tbMs = 0, ss0 = null, rb0 = 0, kp0 = 0, tbSkip0 = 0;
  const sk = [];            // 이 틱 첫 거름이 건넌 몸: [몸, x, y, vx, vy, floor, z, hunger, thirst, hp]
  const sepPre = new Map();
  let skSet = new Set();
  const F = ['x', 'y', 'vx', 'vy', 'floor', 'z', 'hunger', 'thirst', 'hp'];
  const H = globalThis.__T98 = {
    bind(d) { D = d; },
    now: () => pf.now(),
    sub(k, ms) { if (W === 'other') return; const B = box(); const o = B.subMs || (B.subMs = {}); o[k] = (o[k] || 0) + ms; const S0 = B.tbSkip || null; },
    tbBeg(ms) { tTick = Date.now(); tbMs = ms; },
    decBeg() { tDec = Date.now(); },
    decEnd(sp, cut) { decMs = sp; decCut = !!cut; },
    tickBeg() { const a = pf.now();
      W = win(); sk.length = 0; skSet = new Set();
      ss0 = D.SS ? Object.assign({}, D.SS.stat) : null; rb0 = D.sp.rebuilt.pl; kp0 = D.sp.kept.pl;
      const st = D.TB.stats(); tbSkip0 = (st.skipped && st.skipped.decide) || 0;
      OFF += pf.now() - a; },
    skipped(s) { const a = pf.now(); const p = D.SS.own[s]; if (p) { sk.push([p, p.x, p.y, p.vx, p.vy, p.floor, p.z, p.hunger, p.thirst, p.hp]); skSet.add(p); } OFF += pf.now() - a; },
    sepBeg() { const a = pf.now(); sepPre.clear(); for (const pid of D.npcs) { const p = D.players.get(pid); if (p) sepPre.set(p, [p.x, p.y]); } OFF += pf.now() - a; },
    sepEnd() { const a = pf.now(); if (W !== 'other') { const B = box(); for (const [p, v] of sepPre) { if (p.x !== v[0] || p.y !== v[1]) { B.sepMoved++; if (skSet.has(p)) B.sepMovedAsleep++; } } B.sepMovers += sepPre.size; } OFF += pf.now() - a; },
    tickEnd() { const a = pf.now();
      if (W !== 'other') {
        const B = box(); B.ticks++;
        const cut = D.cur() !== null; if (cut) B.cut++;
        const st = D.TB.stats(), tbs = (st.skipped && st.skipped.decide) || 0; if (cut) { if (tbs > tbSkip0) B.cutTB++; else B.cutOwn++; }
        const pre = tDec - tTick; B.preMs += pre; B.decMs += decMs; if (cut) { B.preMsCut += pre; B.decMsCut += decMs; const k = Math.min(40, Math.floor(pre + decMs)); B.cutHist[k] = (B.cutHist[k] || 0) + 1; }
        B.tbMs[tbMs] = (B.tbMs[tbMs] || 0) + 1;
        { const sk2 = st.skipped || {}; const o = B.tbSkip || (B.tbSkip = {}); for (const k in sk2) o[k] = sk2[k]; }
        if (ss0) for (const k of ['skip', 'gap', 'due', 'dusk', 'gone', 'wake', 'touch', 'grant', 'stamp']) { const v = (D.SS.stat[k] || 0) - (ss0[k] || 0); B.ss[k] = (B.ss[k] || 0) + v; }
        B.idxRebuilt += D.sp.rebuilt.pl - rb0; B.idxKept += D.sp.kept.pl - kp0;
        B.asleep += sk.length;
        for (const r of sk) { const p = r[0]; let any = false; for (let i = 0; i < F.length; i++) { if (!Object.is(p[F[i]], r[i + 1])) { any = true; B.chg[F[i]] = (B.chg[F[i]] || 0) + 1; } } if (any) B.asleepChanged++; }
        const P = B.pop; P.players += D.players.size; P.npcs += D.npcs.size; P.mob += D.mobs.size;
        for (const p of D.players.values()) { if (!p.isNpc) P.human++; else if (p.simCaravan) P.caravan++; else if (p.simWar) P.war++; else if (p.simJob === 'bandit' || p.simBandit) P.bandit++; }
      }
      OFF += pf.now() - a; },
  };
  const dump = () => { try { fs.writeFileSync(OUT, JSON.stringify(R, null, 1)); } catch (e) {} };
  setInterval(dump, 30000).unref();
  process.on('exit', dump);
  process.on('SIGTERM', () => { dump(); process.exit(0); });
}
