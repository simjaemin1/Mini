// [scripts/t2280-split-hook.cjs] — 계측 훅 · 러너 밖 · T2280 · 판정 0 · 제품 무접촉 (@regress 없음)
// === "안 바뀐 몸을 만지는" 두 덩이(화살·걸음 커널 준비 · 계단·낙하·게이지·HP)를 안쪽 일로 쪼개고, 건너뛸 후보 조건의 그림자 견줌을 센다 ===
//   쓰는 법(셈 판 — 시계 판과 따로 · 훅이 시간을 조금 얹는다):
//     T646_PRELOAD=$PWD/scripts/t2280-split-hook.cjs T2280_SPLIT_OUT=<파일> node scripts/t646-anatomy.js run inf <tag> --seg --ref <커밋>
//   · 존 글자(server/zone.js)를 컴파일 때 고친다(사본 트리 · 제품 파일 무접촉) — 덩이 안쪽에 시계 표식을 박는다:
//       커널 준비 = 화살(`stepArrows`) · 유령 지움 · 걸음 앞문(`_wwPre` = 몸 고리 `_wwPreOne` + 커널 열 채움 + `_WW.step`)
//       계단 덩이 = 계단 머리(사람 계단 · 몹 계단·낙하 고리 · 캐시) · 한 바퀴(`_sweepOne` 몸 고리)
//   · 표본 틱(`T2280_EVERY` 틱마다 · 기본 10)엔 시계를 안 재고(감싸기가 시간을 얹으니) 몸마다 갈래를 센다:
//       `_wwPreOne` — 건넘(T1467 서 있는 몸 줄) · 갈래 0(잠든 칸) · 1(커널 걷기) · 2(위층·계단) · 3(서 있음 · 새로 적음) · 거른 몸(사람 · 캐러밴 · 전쟁 · 넘김)
//       `_sweepOne` — T1467 앞 건넘 · 못 건넌 까닭(첫 어긋난 칸) · 그 몸의 앞뒤 지문(제 칸 전부)이 달라졌나 = 그림자 견줌(건너뛰었다면 달라졌을 몸)
//   · 창 = 세계 국면(낮 0.10 ~ 0.62 · 밤 0.72 ~ 0.97 · 나머지 기타) · 30초마다 · 끝날 때 파일에 쓴다.
'use strict';
const OUT = process.env.T2280_SPLIT_OUT;
if (OUT && /server[\\/]zone\.js$/.test(process.argv[1] || '')) {
  const Module = require('module'), _c = Module.prototype._compile, ZP = require('path').join('server', 'zone.js');
  const EVERY = +(process.env.T2280_EVERY || 10);
  const rep = (s, a, b) => { const i = s.indexOf(a); if (i < 0 || s.indexOf(a, i + 1) >= 0) throw new Error('[T2280 훅] 앵커 ' + a); return s.slice(0, i) + b + s.slice(i + a.length); };
  Module.prototype._compile = function (content, filename) {
    if (filename.endsWith(ZP) && content.indexOf('function _wwPreOne(p) {') >= 0) {
      const H = 'globalThis.__S80';
      content = rep(content, '  stepArrows(dt);\n', `  ${H}.m0(); stepArrows(dt); ${H}.m('화살');\n`);
      content = rep(content, '  if (_WW) _wwPre(moveDt);\n', `  ${H}.m('유령 지움 · 걸음 함수 정의'); if (_WW) _wwPre(moveDt); ${H}.m('걸음 앞문(_wwPre)');\n`);
      content = rep(content, '  if (T689_GC) { _wwCut = cut; players.forEach(_wwPreOne); }   // ★[T689] 같은 차례 · 같은 몸통(아래) — 반복 결과 객체 0\n  else for (const p of players.values()) _wwPreOne(p);',
        `  { const __t = ${H}.now(); if (T689_GC) { _wwCut = cut; players.forEach(${H}.S ? ${H}.preW : _wwPreOne); } else if (${H}.S) for (const p of players.values()) ${H}.preW(p); else for (const p of players.values()) _wwPreOne(p); ${H}.add('ㄴ 몸 고리(_wwPreOne)', ${H}.now() - __t); }`);
      content = rep(content, '  _WW.step(n, moveDt);\n', `  { const __t = ${H}.now(); _WW.step(n, moveDt); ${H}.add('ㄴ 커널 걸음(_WW.step)', ${H}.now() - __t); }\n`);
      //   결정 문 덩이 안 몫 — 결정 고리(T1415 깨움 줄 · 거울 · 몸 고리) · 몸 추위 한 걸음(`_t1861Sweep`) · 마감 조각(`deferLate`)은 아래 IIFE 에서 함수째 감싼다 · 나머지 = 밭 단계 · 머리
      content = rep(content, '  if (T1415Q) {   // ★[T1415 ②]', `  const __dl = ${H}.now();\n  if (T1415Q) {   // ★[T1415 ②]`);
      content = rep(content, '  _npcCursor = _curHit ? _stopAt : null;', `  ${H}.add('결정: 결정 고리(npcStep 포함)', ${H}.now() - __dl);\n  _npcCursor = _curHit ? _stopAt : null;`);
      content = rep(content, '  // === Phase 14.49-e: PZ식 다단 계단', `  ${H}.m0();\n  // === Phase 14.49-e: PZ식 다단 계단`);
      content = rep(content, '  // === [T385] 한 바퀴 — 뒤 묶음 다섯', `  ${H}.m('계단 머리(사람 계단 · 몹 계단·낙하 · 캐시)');\n  // === [T385] 한 바퀴 — 뒤 묶음 다섯`);
      content = rep(content, '    if (T689_GC) players.forEach(_sweepOne);   // ★[T689] 같은 몸통 · 같은 차례 · 반복 결과 객체 0\n    else for (const p of players.values()) _sweepOne(p);',
        `    { const __f = ${H}.S ? ${H}.swW(_sweepOne, _stairNone) : _sweepOne; if (T689_GC) players.forEach(__f); else for (const p of players.values()) __f(p); }`);
      content = rep(content, '  // === Mob AI ===', `  ${H}.m('한 바퀴(_sweepOne 몸 고리)');\n  // === Mob AI ===`);
      content += `
;(function () {   // [T2280 쪼갬 훅 · 계측기가 박았다 · 제품엔 없다]
  const H = globalThis.__S80;
  H.bind({ players, npcs, worldPhase, Q: () => _t67Q.length, code: () => (_wwCode.length ? _wwCode[_wwCode.length - 1] : -1), seq: () => _wwSeq.length,
    still: () => T1467_STILL, HM: HUNGER_MAX, TM: THIRST_MAX, B: T1197_BODY });
  H.preW = function (p) { const q0 = H.D.Q(), s0 = H.D.seq(); _wwPreOne(p); H.preCls(p, q0, s0); };
  { const f0 = _t1861Sweep; _t1861Sweep = function (now) { const t = H.now(); const r = f0(now); H.add('결정: 몸 추위 한 걸음(_t1861Sweep)', H.now() - t); return r; }; }
  if (SimVillages.deferLate) { const f0 = SimVillages.deferLate; try { SimVillages.deferLate = function (now) { const t = H.now(); const r = f0.apply(this, arguments); H.add('결정: 마감 조각(deferLate)', H.now() - t); return r; }; } catch (e) { console.log('[T2280 훅] deferLate 못 감쌈'); } }
  if (typeof _A6start === 'function') { const s0 = _A6start, e0 = _A6end; _A6start = function () { H.tickBeg(); s0(); }; _A6end = function () { e0(); H.tickEnd(); }; }
  else console.log('[T2280 훅] ⚠ _A6start 없음 — t646 --seg 로 띄운다');
})();
`;
      console.log('[T2280 쪼갬 훅] 끼움');
    }
    return _c.call(this, content, filename);
  };
  const fs = require('fs'), pf = require('perf_hooks').performance;
  let OFF = 0; { const dn = Date.now; Date.now = function () { return dn() - OFF; }; }   // 훅이 지문에 쓴 시간은 세계 시계에서 뺀다(t1467 훅과 같은 꼴)
  const R = {}; let W = 'other', tickN = 0, t0 = 0;
  const box = () => R[W] || (R[W] = { ticks: 0, tTicks: 0, sTicks: 0, popN: 0, ms: {}, pre: {}, sw: {}, swChg: {}, swKeys: {} });
  const fpv = (x) => { if (x === null || typeof x !== 'object') return x; if (Array.isArray(x)) return x.length; let s = 0, n = 0; for (const k in x) { if (++n > 16) break; const v = x[k]; if (typeof v === 'number') s += v; else if (typeof v === 'string') s += v.length; else if (typeof v === 'boolean') s += v ? 1 : 0; } return s; };
  const fp = (o) => { const ks = Object.keys(o), v = new Array(ks.length * 2); for (let i = 0; i < ks.length; i++) { const x = o[ks[i]]; v[2 * i] = x; v[2 * i + 1] = fpv(x); } return { ks, v }; };
  const IGN = new Set(['_t540StepAt', '_t540DecAt']), ign = (k) => IGN.has(k) || k.startsWith('_a6');
  const diff = (a, b) => { const d = [], m = new Map(); for (let i = 0; i < a.ks.length; i++) m.set(a.ks[i], i);
    for (let j = 0; j < b.ks.length; j++) { const k = b.ks[j], i = m.get(k); if (i === undefined) { d.push('+' + k); continue; } m.delete(k); if ((!Object.is(a.v[2 * i], b.v[2 * j]) || !Object.is(a.v[2 * i + 1], b.v[2 * j + 1])) && !ign(k)) d.push(k); }
    for (const k of m.keys()) d.push('-' + k); return d; };
  const inc = (o, k, v) => { o[k] = (o[k] || 0) + (v === undefined ? 1 : v); };
  //   한 바퀴 T1467 앞 건넘 술어를 칸마다(첫 어긋난 칸 = 못 건넌 까닭)
  const why = (p, D) => {
    if (!p.isNpc) return '사람(NPC 아님)'; if (!D.still()) return 'T1467 끔'; if (!H.sn) return '계단 있는 존'; if (p.simVillageId == null) return '마을 없음(캐러밴 · 떠돌이 등)';
    if (p.canadiaVillage) return '캐나다 마을'; if (p.floor) return '위층'; if (p.onStairId) return '계단 위'; if (p.falling) return '떨어지는 중'; if ((p.z || 0) > 0) return 'z > 0';
    if (p.hunger !== D.HM) return '허기 꽉 아님'; if (p.thirst !== D.TM) return '갈증 꽉 아님'; if (D.B) return 'T1197 몸 허기 켬'; if (p.handingOff) return '넘김 중'; return '(건넘 술어 참인데 안 건넘)'; };
  const H = globalThis.__S80 = {
    S: false, D: null,
    bind(d) { H.D = d; },
    now: () => pf.now(),
    m0() { t0 = pf.now(); },
    m(k) { const t = pf.now(); if (!H.S) inc(box().ms, k, t - t0); t0 = t; },
    add(k, ms) { if (!H.S) inc(box().ms, k, ms); },
    tickBeg() { tickN++; const ph = H.D.worldPhase(Date.now()); W = ph >= 0.10 && ph <= 0.62 ? 'day' : ph >= 0.72 && ph <= 0.97 ? 'night' : 'other';
      const B = box(); B.ticks++; B.popN += H.D.npcs.size; B.plN = (B.plN || 0) + H.D.players.size; H.S = tickN % EVERY === 0; if (H.S) B.sTicks++; else B.tTicks++; },
    tickEnd() { H.S = false; },
    preCls(p, q0, s0) { const B = box(); let k;
      if (H.D.Q() > q0) k = '건넘(T1467 서 있는 몸 줄)'; else if (H.D.seq() === s0) k = p.handingOff ? '거른 몸: 넘김' : !p.isNpc ? '거른 몸: 사람(NPC 아님)' : p.simCaravan ? '거른 몸: 캐러밴' : p.simWar ? '거른 몸: 출정' : '거른 몸: 사건 갈래'; else k = '갈래 ' + H.D.code();
      inc(B.pre, k); },
    swW(f, sn) { H.sn = sn; return function (p) { const h0 = pf.now(), B = box(), D = H.D, k = why(p, D);
      const pass = k === '(건넘 술어 참인데 안 건넘)';
      const a = (!pass && p.isNpc) ? fp(p) : null; OFF += pf.now() - h0;
      f(p);
      const h1 = pf.now();
      if (pass) inc(B.sw, 'T1467 건넘');
      else { inc(B.sw, k); if (a) { const d = diff(a, fp(p)); if (d.length) { inc(B.swChg, k); const K = B.swKeys[k] || (B.swKeys[k] = {}); for (const x of d) inc(K, x); } } }
      OFF += pf.now() - h1; }; },
  };
  const put = () => { try { fs.writeFileSync(OUT, JSON.stringify({ every: EVERY, win: R })); } catch (e) {} };
  process.on('exit', put); process.on('SIGTERM', () => { put(); process.exit(0); }); setInterval(put, 30000).unref();
}
