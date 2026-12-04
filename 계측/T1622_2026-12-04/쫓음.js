'use strict';
// (계측 자 · 제품 0 · 읽기만 — lib.fight 의 걸음 루프 사본 + 위치 기록) T1622 할 일 4 — 쫓겨 죽은 몫 97 %: 쫓는 쪽은 얼마나 멀리 · 몇 초 쫓나.
//   권고 값(사기 팔 다 + k=0.45) · 큰 싸움 넷(lib.BIG) · 씨 셋 × 판수. node 쫓음.js [판수=16] [씨 쉼표=1020,7,42] → 표_쫓음.md · 쫓음.json
//   · 달아나다 죽은 몸(죽을 때 `routing`): 꺾인 자리(처음 `routing` 인 걸음) → 죽은 자리 직선 거리(m) · 쫓긴 초 · 걸은 길이(걸음 합).
//   · 그 몸을 친 쪽 = 죽는 걸음에 그 몸을 `tgt` 로 둔 살아 있는 비궤주 적 가운데 가장 가까운 몸(없으면 가장 가까운 비궤주 적): 그 몸이 그 표적을 잡은 뒤(`tgt` 가 바뀐 걸음)부터 걸은 길이(m) · 초.
//   · 쫓다 죽은 쫓는 몸: 죽는 걸음에 `tgt` 가 궤주 중인 적인 비궤주 몸 — 제 편 비궤주 산 몸의 무게중심에서의 거리(m) · 그 거리가 TH(기본 10m · 20m) 넘은 수.
const fs = require('fs'), path = require('path');
const L = require('../T1549_2026-12-04/lib.js');
const N = +(process.argv[2] || 16), SEEDS = (process.argv[3] || '1020,7,42').split(',').map(Number);
const BC = L.BC; L.setKnobs('다', 'k=0.45');
const med = L.med, mx = (a) => a.length ? Math.max(...a) : null;
const pct = (a, q) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : null; };
const f1 = (x) => x == null ? '—' : x.toFixed(1);
function run(spec, seed, acc) {
  const h = BC.createBattle(Object.assign({ terrain: 'plain' }, spec), { rng: L.mkRng(seed) });
  const U = h.units, S = new Map();
  for (const u of U) S.set(u, { odo: 0, px: u.x, py: u.y, alive: true, routAt: null, routX: 0, routY: 0, routOdo: 0, tgt: null, tgtAt: 0, tgtOdo: 0, snap: null });
  for (let t = 0; t < 6000 && !h.result; t++) {
    h.step(0.1); const now = h.ctx.tick;
    for (const u of U) { const s = S.get(u); if (!s.alive) continue;
      s.odo += Math.hypot(u.x - s.px, u.y - s.py); s.px = u.x; s.py = u.y;
      if (u.tgt !== s.tgt) { s.tgt = u.tgt; s.tgtAt = now; s.tgtOdo = s.odo; }
      if (u.hp > 0 && u.routing && s.routAt == null) { s.routAt = now; s.routX = u.x; s.routY = u.y; s.routOdo = s.odo; s.snap = new Map(U.map((v) => [v, S.get(v).odo])); } }
    for (const u of U) { const s = S.get(u); if (!s.alive || u.hp > 0) continue; s.alive = false;
      const live = U.filter((v) => S.get(v).alive && v.hp > 0), mine = live.filter((v) => v.side === u.side && !v.routing);
      let cx = 0, cy = 0; if (mine.length) { for (const v of mine) { cx += v.x; cy += v.y; } cx /= mine.length; cy /= mine.length; }
      if (u.routing && s.routAt != null) {   // 달아나다 죽은 몸
        const sec = now - s.routAt; acc.fleeSec.push(sec); acc.fleeStr.push(Math.hypot(u.x - s.routX, u.y - s.routY)); acc.fleePath.push(s.odo - s.routOdo);
        const foes = live.filter((v) => v.side !== u.side && !v.routing); const on = foes.filter((v) => v.tgt === u); const pool = on.length ? on : foes;
        let best = null, bd = 1e18; for (const v of pool) { const d = (v.x - u.x) ** 2 + (v.y - u.y) ** 2; if (d < bd) { bd = d; best = v; } }
        if (best) { const q = S.get(best), tFrom = Math.max(q.tgtAt, s.routAt), oFrom = q.tgtAt >= s.routAt ? q.tgtOdo : (s.snap.get(best) || 0); acc.chaseSecDirect.push(on.length ? now - tFrom : null); acc.chasePath.push(on.length ? q.odo - oFrom : null); acc.chaseSecWin.push(sec); acc.chaseTargeting.push(on.length ? 1 : 0); acc.chaseGap.push(Math.sqrt(bd)); }
      } else if (!u.routing && u.tgt && u.tgt.routing && u.tgt.hp > 0) {   // 쫓다 죽은 쫓는 몸
        acc.chaserDead.push(mine.length ? Math.hypot(u.x - cx, u.y - cy) : null); }
      else acc.otherDead++;
      acc.deadAll++; }
  }
  return h;
}
const BIG = L.BIG, OUT = []; const J = {};
for (const [nm, spec] of BIG) { const acc = { fleeSec: [], fleeStr: [], fleePath: [], chaseSecDirect: [], chasePath: [], chaseSecWin: [], chaseTargeting: [], chaseGap: [], chaserDead: [], otherDead: 0, deadAll: 0 };
  for (const seed of SEEDS) for (let i = 0; i < N; i++) run(spec, seed * 7919 + i * 104729 + 13, acc);
  const nz = (a) => a.filter((x) => x != null);
  const cd = nz(acc.chaserDead), n = acc.fleeSec.length;
  const r = { nm, deadAll: acc.deadAll, fleeDead: n, chaserDeadN: acc.chaserDead.length, otherDead: acc.otherDead,
    flee: { secMed: med(acc.fleeSec), secMax: mx(acc.fleeSec), strMed: med(acc.fleeStr), strMax: mx(acc.fleeStr), pathMed: med(acc.fleePath), pathMax: mx(acc.fleePath) },
    chase: { n: nz(acc.chaseSecDirect).length, secMed: med(nz(acc.chaseSecDirect)), secMax: mx(nz(acc.chaseSecDirect)), pathMed: med(nz(acc.chasePath)), pathMax: mx(nz(acc.chasePath)), targetingShare: n ? acc.chaseTargeting.reduce((a, b) => a + b, 0) / n : null, gapMed: med(acc.chaseGap) },
    chaser: { distMed: med(cd), distMax: mx(cd), over10: cd.filter((d) => d > 10).length, over20: cd.filter((d) => d > 20).length, n: cd.length } };
  J[nm] = r;
  OUT.push(`| ${nm} | ${acc.deadAll} | ${n} (${acc.deadAll ? Math.round(100 * n / acc.deadAll) : 0} %) | ${f1(r.flee.secMed)} · ${f1(r.flee.secMax)} | ${f1(r.flee.strMed)} · ${f1(r.flee.strMax)} | ${f1(r.chase.secMed)} · ${f1(r.chase.secMax)} (${r.chase.n}) | ${f1(r.chase.pathMed)} · ${f1(r.chase.pathMax)} | ${f1(r.chase.gapMed)} | ${r.chaser.n} | ${f1(r.chaser.distMed)} · ${f1(r.chaser.distMax)} | ${r.chaser.over10} · ${r.chaser.over20} |`); }
const md = [`# T1622 할 일 4 — 쫓는 거리 · 초 (권고 값 = 사기 팔 다 + k=0.45 · 큰 싸움 넷 · 씨 ${SEEDS.join(' · ')} × ${N}판)`, '',
  '"쫓긴 초 · 직선 · 길이" = 달아나다 죽은 몸(꺾인 자리 → 죽은 자리) · "쫓은 초 · 길이" = 그 몸을 친 쪽(그 몸을 표적으로 둔 가장 가까운 비궤주 적 — 표적을 잡은 뒤 또는 그 몸이 꺾인 뒤 중 늦은 때부터 · 괄호 = 표적 잡은 표본 수) · 단위 m(1셀 = 1m) · 칸 = 가운데 · 가장 긴 것.',
  '"쫓다 죽은 쫓는 몸" = 죽는 걸음에 궤주 중인 적을 표적으로 둔 비궤주 몸 · 무게중심 = 제 편 비궤주 산 몸의 평균 자리 · 거리 가운데 · 가장 큼 · 10m · 20m 넘은 수.', '',
  '| 싸움 | 죽은 몸 | 달아나다 죽음 | 쫓긴 초(가운데 · 최대) | 쫓긴 직선 m | 쫓은 초(가운데 · 최대) | 쫓은 길이 m(가운데 · 최대) | 죽을 때 쫓는 몸과의 틈 m(가운데) | 쫓다 죽은 쫓는 몸 | 대열 무게중심에서 m(가운데 · 최대) | >10m · >20m |', '|---|---|---|---|---|---|---|---|---|---|---|', ...OUT, ''];
fs.writeFileSync(path.join(__dirname, '표_쫓음.md'), md.join('\n')); fs.writeFileSync(path.join(__dirname, '쫓음.json'), JSON.stringify(J));
console.log(md.slice(5).join('\n'));
