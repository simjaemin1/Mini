// [T2440] 존에 덧붙이는 읽기 전용 훅 — 마을마다: 도착 자리 → 첫 불 자리(한복판에서 가까운 차례로 덤불 · 바위 · 갈대를 들른 뒤 가장 가까운 나무 — 칸의 돌도끼 차례 · 판 셋의 진짜 불 자리와 맞댐) → 마을 한복판 · 낚을 물까지 가는 길이 "불에서 세 덩이째 금"을 넘나 ·
//   넘은 자리에서 가장 가까운 나무가 금 안쪽인가(= 뒤집힘) · 쉼터(있으면 불 칸이 안 섬) · 첫 부탁(있으면 부탁 칸이 앞). 제품 글자 0줄.
//   HOOK=../T2440_2026-12-29/line-hook.js PORT=<포트> bash 계측/T2422_2026-12-27/lotmap.sh <세계 db> <나갈 json>
'use strict';
const Module = require('module'), c0 = Module.prototype._compile, ZF = require('path').join(__dirname, '..', '..', 'server', 'zone.js');
Module.prototype._compile = function (src, f) {
  if (f === ZF) src += `
;(() => { const fs = require('fs'), T0 = Date.now(), T = setInterval(() => {
  const V = SimVillages.clientVillages() || []; let n = 0; for (const v of V) if (Onboarding.arrivalOf(v.id)) n++; if (n < 40 && Date.now() - T0 < 240000) return; clearInterval(T);
  setTimeout(() => { const out = [], CH = chunkManager.chunkSize, R = Math.ceil(CHUNK_ACTIVE_RADIUS / CH), cd = (a, b) => Math.max(Math.abs(Math.floor(a.x / CH) - Math.floor(b.x / CH)), Math.abs(Math.floor(a.y / CH) - Math.floor(b.y / CH)));
  const MK = { tree: _t2365TreeGoal, reed: _t2304ReedGoal, rock: _t2262RockGoal, bush: (p) => _t2262ResGoal(p, (r) => r.type === 'berry_bush'), fish: _t2304FishGoal };
  const near = (p, k) => { try { _t2182Wake(p.x, p.y); const g = MK[k]({ x: p.x, y: p.y, playerId: 't2440probe', inventory: {}, equipped: {} }), get = typeof g === 'function' ? g : (x, y) => g.get(x * 131072 + y) || null; let at = null;
    const S = _t2262Open(p.x, p.y, true, T2190_FAR_STEPS, (x, y) => { const w = get(x, y); if (w) at = at || { x: x * 32 + 16, y: y * 32 + 16 }; return w; }); _t2262Run(S, Infinity); return S.res && at ? Object.assign(at, { d: Math.round(S.res.d) }) : null; } catch (e) { return { err: String(e).slice(0, 80) }; } };
  for (const v of V) { const a = Onboarding.arrivalOf(v.id); if (!a) continue; const c = { x: a.centerX, y: a.centerY }, ok = (q) => q && !q.err ? q : null; let at = c; const LL = ['bush', 'rock', 'reed']; while (LL.length) { const L = LL.map((k) => [k, ok(near(at, k))]).filter((q) => q[1]).sort((p, q) => p[1].d - q[1].d); if (!L.length) break; at = L[0][1]; LL.splice(LL.indexOf(L[0][0]), 1); } const F = near(at, 'tree'), W = near(c, 'fish');
    let q = null, sh = null; try { q = Onboarding.greetLines(v.id, 't2440probe', null).quest; } catch (e) { q = String(e); } try { sh = SimVillages.shelterOf(v.id); } catch (e) {}
    const o = { id: v.id, name: v.name, kind: a.kind, q: q && (q.item || q), sh: !!sh, a: [a.x, a.y], c: [c.x, c.y], F, W, R };
    if (F && !F.err) { const go = (t) => { const L = Math.hypot(t.x - F.x, t.y - F.y); for (let s = 0; s <= L; s += 32) { const p = { x: F.x + (t.x - F.x) * s / L, y: F.y + (t.y - F.y) * s / L }; if (cd(p, F) > R) { const w = near(p, 'tree'); return { at: Math.round(s / 32), tree: w && w.d, back: !!(w && !w.err && cd(w, F) <= R) }; } } return null; };
      o.steps = Math.round(Math.hypot(c.x - F.x, c.y - F.y) / 32); o.vill = go(c); o.water = W && !W.err ? go(W) : null; }
    out.push(o); }
  fs.writeFileSync(process.env.LOTMAP_OUT, JSON.stringify(out)); console.log('@@line ' + out.length); process.exit(0); }, +process.env.WAIT || 3000); }, 1000); })();
`;
  return c0.call(this, src, f);
};
