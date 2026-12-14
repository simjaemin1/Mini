#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 6   ← [T1356] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
// === scripts/test-t1549-fight-len.js — 싸움 길이(T1549 · 손잡이 `T1549_FIGHT_LEN` 끔 기본 · battle-core 한 곳) =============================
//
// ★왜 [지시 T1549 · ★재민 12-01 "두 대 맞으면 죽는 게 너무 이상한데 · 전투도 너무 재미가 없나?" · 판정 103 "NPC 도 막기를 하는 거 맞지? · 지나치게 똑똑해서 플레이어가 NPC 를 절대 못 이길 상황"]
//   민병 ↔ 석검은 두 대 · 0.8초에 죽는다(사기가 따라가는 τ ≈ 2초보다 짧다 — 꺾이기 전에 죽는다). 길 둘: ㉠ k(손 무기 한 대의 세기) · ㉡ dir(방향 타격 · 누르는 막기 · 지구력 · 몸의 한계).
// 판(운영 함수 그대로 · 사본 0): `sim/battle-core.js`(createBattle · hurt · _t1549Strike · _t1549Pre · 손 몸 pc).
//   ① 끔 = 바이트 같음 — 싸움 꼴 여섯 × 씨 넷의 판 지문(T1462 하네스와 같은 셈)이 T1549 전 코어와 같다
//   ② ㉠ k — 손 무기 한 대 × k · 방패 치는 힘도 × k · 화살은 손 0(정확한 값 — 난수 0.5 고정)
//   ③ ㉡ 부채꼴 — 잠근 얼굴 방향의 부채꼴 안이면 맞고 · 옆(90°) · 손 닿는 길이 밖이면 빗나간다
//   ④ ㉡ 막기는 정면 호만 — 앞에서 온 것은 막는 몫 β 만큼 줄고(지구력 1) · 뒤에서 온 것은 안 막히고 뒤 × 1.4 · 등 뒤 예비 동작은 못 본다(막기 안 섬)
//   ⑤ ㉡ 방패 막음을 두 번 곱하지 않는다 — 방패 든 몸이 들어 막으면 피해 = 한 대 × (1 − β) 하나(β 안에 방패가 있다)
//   ⑥ ㉡ 지구력 — 막을 때마다 막은 세기만큼 깎이고 · 막는 몫은 지구력에 이어서(바닥 0 · 0.5 근처 작은 차 → 작은 차 · 계단 0)
//   ⑦ 같은 식 — 손으로 모는 몸(pc)과 NPC 몸이 같은 예비 동작 시간 · 같은 피해(난수 0.5 고정 · 같은 자리)
//   ⑧ NPC 는 사람 + 핑보다 빠르지 않다 — 창 NPC 반응 시간 = 사람 0.25초 + 50 ~ 110 ms · 사람 흉내 봇(0.25초 + 핑) ↔ 창 NPC 1 대 1(dir,k=0.45 · 40판): 핑 0 봇 이김 ≥ 55 % · 핑 100 봇 이김 ≤ 45 %
//   ⑨ 과녁(권고 k=0.45 · 사기 팔 다) — 민병 20 ↔ 석검 20 · 창 20 ↔ 20: 한 몸이 죽기까지 가운데 ≥ 4초(죽은 몸이 있으면) · 진 편 죽음 ≤ 50 % · 이긴 편 죽음 ≤ 15 % · 끔은 안 선다
//   ⑩ 정적 — 손잡이는 battle-core 한 곳(`_bcKnob`) · 판마다 다시 읽음 · 끔이면 dir 갈래가 하나도 안 돈다
//   미끼(이 파일 안 · 자리 꼭 한 번 · 빨강 줄 단언): 끔에서 한 칸 다름 · 반응 시간 0 NPC · 뒤에서 온 것도 막음 · 방패 두 번 곱함 · 지구력 안 깎임 · 손 몸만 다른 식
// 실행: node scripts/test-t1549-fight-len.js
'use strict';
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const BCF = path.join(ROOT, 'sim', 'battle-core.js');
const BAITS = {
  offDiff: { f: BCF, at: ['  dmg*=(0.75+ctx.rng()*0.5);\n', '  dmg*=(0.75+ctx.rng()*0.5)*1.0001;   // 미끼 — 끔에서도 한 칸 다르다\n'] },
  rt0: { f: BCF, at: ['function _t1549Rt(A,u,j){ const jj=j==null?1:j; if(u._rtOver!=null)return u._rtOver*jj;', 'function _t1549Rt(A,u,j){ const jj=j==null?1:j; if(u._rtOver!=null)return u._rtOver*jj; return 0;   // 미끼 — NPC 반응 시간 0(늘 본다)\n'] },
  backBlock: { f: BCF, at: ["function _t1549BlockArc(u){ const D=UNITS[u.type]; return", "function _t1549BlockArc(u){ const D=UNITS[u.type]; return 3.2; return   // 미끼 — 뒤에서 온 것도 막는다\n"] },
  doubleShield: { f: BCF, at: ['  if(blk!==undefined){ dmg*=(1-blk);', '  if(blk!==undefined){ dmg*=(1-blk)*(D.shield>0&&(target.shp||0)>0?(1-D.shield):1);   // 미끼 — 방패 막음을 두 번 곱한다\n'] },
  noStamina: { f: BCF, at: ['  if(blk>0){ A.n.blk++; best._st=Math.max(0,(best._st==null?1:best._st)-T1549_ST_BLOCK*sw.atk*blk); }', '  if(blk>0){ A.n.blk++; }   // 미끼 — 막아도 지구력이 안 깎인다\n'] },
  playerDiff: { f: BCF, at: ['  if(P.atk&&!u._sw&&!u._blk&&u.cd<=0){ u.cd=D.cd; _t1549Start(ctx,u,u.broken?uMAtk*0.5:uAtk,', '  if(P.atk&&!u._sw&&!u._blk&&u.cd<=0){ u.cd=D.cd; _t1549Start(ctx,u,u.broken?uMAtk*0.5:uAtk*1.1,   // 미끼 — 손 몸만 다른 식\n'] },
};
const FP_OFF = '9c44cd2ec5c5027e';   // T1549 전 코어(main `3a7f247e` · T1462 하네스 ① 과 같은 셈)의 판 지문
const short = (x) => JSON.stringify(x).slice(0, 380);

if (process.argv[2] === '--child') {
  const Module = require('module');
  const bait = process.argv[3] && process.argv[3] !== '-' ? BAITS[process.argv[3]] : null;
  const _c = Module.prototype._compile;
  Module.prototype._compile = function (content, filename) {
    if (bait && filename === bait.f) {
      const n = content.split(bait.at[0]).length - 1;
      if (n !== 1) { process.stdout.write('@@' + JSON.stringify({ baitErr: `미끼 자리 ${n}번` }) + '\n'); process.exit(3); }
      content = content.replace(bait.at[0], bait.at[1]);
    }
    return _c.call(this, content, filename);
  };
  const BC = require(BCF);
  const arm = (a) => { process.env.T1549_FIGHT_LEN = a || '0';   /* [T2027] 켬 기본 — 끔은 '0' */ };
  const mk = (s) => { s = (s >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
  const HALF = () => 0.5;
  const SC = [[{ militia: 20 }, { dagger: 20 }], [{ spear: 20 }, { spear: 20 }], [{ spear: 30, archer: 10, champion: 3 }, { spear: 20, dagger: 15, archer: 10 }], [{ spear: 2, form: 'circle' }, { dagger: 3 }], [{ greataxe: 8 }, { spear: 6, archer: 4, form: 'wall' }], [{ militia: 1 }, { dagger: 1 }]];
  function fp() {
    const h = crypto.createHash('sha1');
    for (const [a, b] of SC) for (let s = 1; s <= 4; s++) {
      const H = BC.createBattle({ A: Object.assign({ form: 'line' }, a), B: Object.assign({ form: 'line' }, b), terrain: 'plain' }, { rng: mk(s * 97 + 1) }); if (s === 2) H.ctx.sides.A.armyMrl = 0.6;
      for (let t = 0; t < 3000 && !H.result; t++) H.step(0.1);
      h.update(JSON.stringify([H.result, H.ctx.tick.toFixed(3), H.units.map((u) => [u.hp.toFixed(4), +u.x.toFixed(4), +u.y.toFixed(4), u.mrl.toFixed(5), !!u.routing])]));
    }
    return h.digest('hex').slice(0, 16);
  }
  //   몸 둘을 붙여 세운다(A 가 +x 를 본다) — 낱 함수 판
  function pair(a, b, bx, by, bface) {
    const H = BC.createBattle({ terrain: 'plain', A: { form: 'line', units: [{ type: a, x: 60, y: 65, face: 0 }] }, B: { form: 'line', units: [{ type: b, x: bx, y: by, face: bface }] } }, { rng: HALF });
    BC._buildGrid(H.ctx); return { H, ctx: H.ctx, A: H.units[0], B: H.units[1], T: BC._t1549Arms(H.ctx) };
  }
  function swing(P, atk, shBrk) { const sw = { t0: 0, t1: 0, atk, shBrk, r: 0.5 }; BC._t1549Strike(P.ctx, P.T, P.A, sw); }
  const L = [];
  // ① 끔
  process.env.T1462_MORALE = '0'; arm(null); const f0 = fp();
  L.push(['①', f0 === FP_OFF, '① 끔 = 바이트 같음 — 싸움 꼴 여섯 × 씨 넷의 판 지문이 T1549 전 코어와 같다', `${f0} ↔ ${FP_OFF}`]);
  // ② ㉠ k
  { arm('k=0.5'); const C = BC.createContext(); C.rng = HALF; BC._t1549Arms(C);
    BC._spawn(C, 'B', 'militia', 60, 65, 'line'); BC._spawn(C, 'B', 'spear', 70, 65, 'line'); BC._spawn(C, 'B', 'militia', 80, 65, 'line');
    const [m, s, m2] = C.units; m.face = 0; s.face = 0; m2.face = 0;
    BC._hurt(C, m, 40, 61, 65, 'melee', 5); BC._hurt(C, s, 24, 71, 65, 'melee', 8); BC._hurt(C, m2, 44, 81, 65, 'arrow', 0);
    arm(null); const C0 = BC.createContext(); C0.rng = HALF; BC._t1549Arms(C0); BC._spawn(C0, 'B', 'militia', 60, 65, 'line'); C0.units[0].face = 0; BC._hurt(C0, C0.units[0], 40, 61, 65, 'melee', 5);
    const ok = Math.abs(m.hp - 48) < 1e-9 && Math.abs(s.shp - 56) < 1e-9 && Math.abs(s.hp - (120 - 24 * 0.5 * 0.45)) < 1e-9 && Math.abs(m2.hp - 24) < 1e-9 && Math.abs(C0.units[0].hp - 28) < 1e-9;
    L.push(['②', ok, '② ㉠ k=0.5 — 민병이 석검 한 대(40)에 68 → 48(끔 28) · 창방패 앞 한 대 방패 내구 60 → 56(부숨 8 × 0.5) · 화살 44 는 그대로(68 → 24)', short({ m: m.hp, shp: s.shp, s: s.hp, arrow: m2.hp, off: C0.units[0].hp })]); }
  // ③ ㉡ 부채꼴
  { arm('dir'); const P1 = pair('spear', 'militia', 61.5, 65, Math.PI); swing(P1, 24, 8);
    const P2 = pair('spear', 'militia', 60, 66.4, -Math.PI / 2); swing(P2, 24, 8);
    const far = BC.UNITS.spear.reach + BC.UNITS.militia.r + 0.3; const P3 = pair('spear', 'militia', 60 + far, 65, Math.PI); swing(P3, 24, 8);
    const ok = P1.B.hp < 68 && P2.B.hp === 68 && P3.B.hp === 68 && P1.T.n.hit === 1 && P2.T.n.miss === 1 && P3.T.n.miss === 1;
    L.push(['③', ok, '③ ㉡ 잠근 얼굴의 부채꼴 안(앞 1.5 m)은 맞고 · 옆(90°) · 손 닿는 길이 + 몸 반지름 + 0.3 m 밖은 빗나간다', short({ front: P1.B.hp, side: P2.B.hp, far: P3.B.hp })]); }
  // ④ ⑤ 막기 · 방패
  { arm('dir'); const beta = BC._t1549Beta({ type: 'spear', shp: 60 });
    const F = pair('militia', 'spear', 61.2, 65, Math.PI); F.B._blk = true; F.B._st = 1; swing(F, 24, 5);
    const Bk = pair('militia', 'spear', 61.2, 65, 0); Bk.B._blk = true; Bk.B._st = 1; swing(Bk, 24, 5);
    //   보기 — 등 뒤에서 휘두르는 예비 동작은 못 본다 · 앞이면 반응 시간 뒤 막는다
    const V1 = pair('dagger', 'spear', 61.2, 65, 0); V1.A._sw = { t0: -2, t1: 5, atk: 40, shBrk: 6, r: 0.5 }; V1.ctx.tick = 0; BC._t1549Pre(V1.ctx, V1.T, V1.B, 0.1);
    const V2 = pair('dagger', 'spear', 61.2, 65, Math.PI); V2.A._sw = { t0: -2, t1: 5, atk: 40, shBrk: 6, r: 0.5 }; V2.ctx.tick = 0; BC._t1549Pre(V2.ctx, V2.T, V2.B, 0.1);
    const dF = 120 - F.B.hp, dB = 120 - Bk.B.hp;
    L.push(['④', Math.abs(dF - 24 * (1 - beta)) < 1e-9 && Math.abs(dB - 24 * 1.4) < 1e-9 && !V1.B._blk && V2.B._blk,
      '④ ㉡ 막기는 정면 호만 — 앞에서 온 한 대 24 → 24 × (1 − β) · 뒤에서 온 것은 안 막히고 × 1.4 · 등 뒤 예비 동작은 못 봐 안 막고 · 앞이면 막는다', short({ beta: +beta.toFixed(3), front: +dF.toFixed(4), back: +dB.toFixed(4), seeBack: V1.B._blk, seeFront: V2.B._blk })]);
    L.push(['⑤', Math.abs(dF - 24 * (1 - (BC.UNITS.spear.shield + (1 - BC.UNITS.spear.shield) * BC.T1549_PARRY))) < 1e-9 && F.B.shp === 55,
      '⑤ ㉡ 방패 든 몸이 들어 막으면 피해 = 한 대 × (1 − β) 하나(β = 방패 0.55 + 0.45 × 무기 막음 0.6 · 방패 막음을 또 곱하지 않는다) · 방패 내구는 부숨만큼 닳는다', short({ dmg: +dF.toFixed(4), shp: F.B.shp })]); }
  // ⑥ 지구력
  { arm('dir'); const F = pair('dagger', 'spear', 61.2, 65, Math.PI); F.B._blk = true; F.B._st = 1; const beta = BC._t1549Beta(F.B);
    swing(F, 40, 6); const st1 = F.B._st; for (let i = 0; i < 12; i++) swing(F, 40, 6);
    const e = BC._t1549Eff; const cont = Math.abs(e(0.5) - e(0.5001)) < 1e-3 && e(0) === 0 && e(1) === 1;
    L.push(['⑥', Math.abs(st1 - (1 - 0.008 * 40 * beta)) < 1e-9 && F.B._st < 0.05 && cont,
      '⑥ ㉡ 지구력 — 석검 한 대를 막으면 1 → 1 − 0.008 × 40 × β · 열세 번 막으면 바닥 · 막는 몫 = β × (1 − (1 − 지구력)³)(바닥 0 · 이어서)', short({ st1: +st1.toFixed(5), st13: +F.B._st.toFixed(4), e05: +e(0.5).toFixed(4) })]); }
  // ⑦ 같은 식 — 손 몸 ↔ NPC 몸
  { arm('dir'); const run = (pc) => { const H = BC.createBattle({ terrain: 'plain', A: { form: 'line', units: [{ type: 'spear', x: 60, y: 65, face: 0 }] }, B: { form: 'line', units: [{ type: 'militia', x: 61.4, y: 65, face: Math.PI }] } }, { rng: HALF });
      const a = H.units[0], b = H.units[1]; b.ctl = true; if (pc) { a.pc = true; H.ctx.pin = { mx: 0, my: 0, aim: 0, blk: false, atk: true }; }
      let ts = null, th = null, dmg = null; for (let t = 0; t < 60 && th == null; t++) { H.step(0.05); if (ts == null && a._sw) ts = H.ctx.tick; if (th == null && b.hp < 68) { th = H.ctx.tick; dmg = 68 - b.hp; } }
      return { wind: ts == null || th == null ? null : +(th - ts).toFixed(4), dmg: dmg == null ? null : +dmg.toFixed(6) }; };
    const n = run(false), p = run(true);
    L.push(['⑦', n.wind != null && n.wind === p.wind && n.dmg === p.dmg, '⑦ 같은 식 — 손으로 모는 몸 ↔ NPC 몸: 예비 동작 시작 → 맞음 시간 · 피해가 같다(창 → 민병 · 난수 0.5 고정)', short({ npc: n, pc: p })]); }
  // ⑧ 봇 ↔ NPC
  { arm('dir,k=0.45'); const duel = (ping, seed) => { const H = BC.createBattle({ terrain: 'plain', A: { form: 'line', units: [{ type: 'spear', x: 60, y: 65, face: 0 }] }, B: { form: 'line', units: [{ type: 'spear', x: 65, y: 65, face: Math.PI }] } }, { rng: mk(seed) });
      H.units[0]._rtOver = 0.25 + ping / 1000; for (let t = 0; t < 3000 && !H.result; t++) H.step(0.1); return H.result && H.result.win; };
    const W = {}; for (const ping of [0, 100]) { let w = 0; for (let i = 0; i < 40; i++) if (duel(ping, 1020 * 7919 + i * 104729) === 'A') w++; W[ping] = Math.round(100 * w / 40); }
    const T = BC._t1549Arms({}); const rtS = BC._t1549Rt(T, { type: 'spear', mrl: 0.85, _st: 1 });
    L.push(['⑧', rtS >= 0.30 && rtS <= 0.36 && W[0] >= 55 && W[100] <= 45, '⑧ NPC 는 사람 + 핑보다 빠르지 않다 — 창 NPC(쉼 · 사기 0.85) 반응 = 사람 0.25초 + 50 ~ 110 ms · 봇(0.25초 + 핑) ↔ 창 NPC(dir,k=0.45 · 40판): 핑 0 봇 이김 ≥ 55 % · 핑 100 ≤ 45 %', short({ rtSpear: +rtS.toFixed(4), W })]); }
  // ⑨ 과녁(권고 — k=0.45 · 사기 팔 다): ⓐ 한 몸이 죽기까지 ≥ 4초(죽은 몸이 있으면) · ⓑ 진 편 죽음 ≤ 50 % · 이긴 편 죽음 ≤ 15 % · 끔(사기 끔 · 길이 끔)은 ⓑ 가 안 선다
  { const run = (A, B) => { const v = []; let lD = 0, lN = 0, wD = 0, wN = 0; for (let s = 0; s < 8; s++) { const H = BC.createBattle({ A: Object.assign({ form: 'line' }, A), B: Object.assign({ form: 'line' }, B), terrain: 'plain' }, { rng: mk(1020 * 7919 + s * 104729 + 13) });
      const t1 = new Map(); for (let t = 0; t < 6000 && !H.result; t++) { const hp0 = H.units.map((u) => u.hp); H.step(0.1); H.units.forEach((u, i) => { if (u.hp < hp0[i] && !t1.has(u)) t1.set(u, H.ctx.tick); if (u.hp <= 0 && hp0[i] > 0 && t1.has(u)) v.push(H.ctx.tick - t1.get(u)); }); }
      const w = H.result && H.result.win; if (w === 'A' || w === 'B') for (const u of H.units) { if (u.side === w) { wN++; if (u.hp <= 0) wD++; } else { lN++; if (u.hp <= 0) lD++; } } }
      v.sort((a, b) => a - b); return { ttk: v.length ? +v[Math.floor(v.length / 2)].toFixed(2) : null, lose: lN ? Math.round(100 * lD / lN) : null, win: wN ? Math.round(100 * wD / wN) : null }; };
    const good = (r) => (r.ttk == null || r.ttk >= 4) && r.lose != null && r.lose <= 50 && r.win <= 15;
    arm('k=0.45'); process.env.T1462_MORALE = 'self,nodesp,wound,nocommit,instant,breaknow'; const a1 = run({ militia: 20 }, { dagger: 20 }), a2 = run({ spear: 20 }, { spear: 20 });
    arm(null); process.env.T1462_MORALE = '0'; const o1 = run({ militia: 20 }, { dagger: 20 }), o2 = run({ spear: 20 }, { spear: 20 });
    L.push(['⑨', good(a1) && good(a2) && !good(o1) && !good(o2), '⑨ 과녁(권고 k=0.45 · 사기 팔 다 · 8판) — ⓐ 한 몸이 죽기까지 가운데 ≥ 4초(죽은 몸이 있으면) · ⓑ 진 편 죽음 ≤ 50 % · 이긴 편 죽음 ≤ 15 %(민병 20 ↔ 석검 20 · 창 20 ↔ 20) · 끔은 안 선다', short({ a1, a2, o1, o2 })]); }
  process.stdout.write('@@' + JSON.stringify(L) + '\n');
  process.exit(0);
}

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const child = (bait) => {
  const env = Object.assign({}, process.env); env.T1549_FIGHT_LEN = '0'; env.T1462_MORALE = '0';   // [T2027] 켬 기본 — 아이는 끈 세계에서 시작
  const r = spawnSync(process.execPath, [__filename, '--child', bait || '-'], { cwd: ROOT, env, encoding: 'utf8', maxBuffer: 1 << 26, timeout: 600000 });
  const line = (r.stdout || '').split('\n').find((l) => l.startsWith('@@'));
  try { const o = JSON.parse(line.slice(2)); return Array.isArray(o) ? o : [['0', false, '[전제] ' + JSON.stringify(o), '']]; } catch (e) { return [['0', false, '[전제] 아이 판이 돌았다', `rc ${r.status} · ${(r.stderr || '').slice(-400)}`]]; }
};
console.log('\n=== T1549 — 싸움 길이(`T1549_FIGHT_LEN` 끔 기본 · battle-core 한 곳) ===');
for (const [, c, m, d] of child()) ok(c, m, d);
{
  const src = fs.readFileSync(BCF, 'utf8');
  ok(/function _t1549Arms\(ctx\)\{ if\(ctx\._t1549\)return ctx\._t1549; const x=_t2027Knob\('T1549_FIGHT_LEN'\);/.test(src) && /ctx\._t1549=null;/.test(src) && (src.match(/_t2027Knob\('T1549_FIGHT_LEN'\)/g) || []).length === 1 && /if\(_T\.dir\)\{ _t1549Pre\(/.test(src),
    '⑩ 정적 · 손잡이는 battle-core 한 곳(`_bcKnob` — env · 브라우저 window) · 판마다 다시 읽음 · dir 갈래는 `_T.dir` 뒤에만');
}
console.log('\n  ── 미끼(이 파일 안 · 자리 꼭 한 번 · 빨강 줄 단언)');
const RED = { offDiff: ['①', '②', '④', '⑤'], rt0: ['⑧'], backBlock: ['④'], doubleShield: ['④', '⑤'], noStamina: ['⑥'], playerDiff: ['⑦'] };
const BR = {};
for (const [name, Bt] of Object.entries(BAITS)) {
  const n = fs.readFileSync(Bt.f, 'utf8').split(Bt.at[0]).length - 1;
  const red = n === 1 ? child(name).filter((r) => !r[1]).map((r) => r[0]).sort() : null;
  BR[name] = { n, red, same: !!red && JSON.stringify(red) === JSON.stringify(RED[name].slice().sort()) };
}
ok(BR.offDiff.n === 1 && BR.offDiff.same, `미끼 — 끔에서 한 칸 다른 사본 → 빨강 줄이 꼭 {${RED.offDiff.join(', ')}}`, `바꾼 자리 ${BR.offDiff.n} · 빨강 {${(BR.offDiff.red || []).join(', ')}}`);
ok(BR.rt0.n === 1 && BR.rt0.same, `미끼 — 반응 시간 0 NPC(늘 본다) → 빨강 줄이 꼭 {${RED.rt0.join(', ')}}`, `바꾼 자리 ${BR.rt0.n} · 빨강 {${(BR.rt0.red || []).join(', ')}}`);
ok(BR.backBlock.n === 1 && BR.backBlock.same, `미끼 — 뒤에서 온 것도 막는 사본 → 빨강 줄이 꼭 {${RED.backBlock.join(', ')}}`, `바꾼 자리 ${BR.backBlock.n} · 빨강 {${(BR.backBlock.red || []).join(', ')}}`);
ok(BR.doubleShield.n === 1 && BR.doubleShield.same, `미끼 — 방패 막음을 두 번 곱하는 사본 → 빨강 줄이 꼭 {${RED.doubleShield.join(', ')}}`, `바꾼 자리 ${BR.doubleShield.n} · 빨강 {${(BR.doubleShield.red || []).join(', ')}}`);
ok(BR.noStamina.n === 1 && BR.noStamina.same, `미끼 — 막아도 지구력이 안 깎이는 사본 → 빨강 줄이 꼭 {${RED.noStamina.join(', ')}}`, `바꾼 자리 ${BR.noStamina.n} · 빨강 {${(BR.noStamina.red || []).join(', ')}}`);
ok(BR.playerDiff.n === 1 && BR.playerDiff.same, `미끼 — 손 몸만 다른 식 사본 → 빨강 줄이 꼭 {${RED.playerDiff.join(', ')}}`, `바꾼 자리 ${BR.playerDiff.n} · 빨강 {${(BR.playerDiff.red || []).join(', ')}}`);
console.log(`\n=== ${pass}/${pass + fail} 통과 ===`);
process.exit(fail ? 1 : 0);
