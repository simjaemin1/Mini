// [T2433] 읽기 전용 훅 — 빈터 터 자리에서 거꾸로 퍼진 걸음 지도를 상한 CAP(2000)까지 풀어, 문이 열릴 수 있는 자리(제 마을 · 온 마을 한복판)마다 걷는 걸음 · 이어짐 · 지금 답(상한 650) · 고친 답.
//   HOOK=../T2433_2026-12-28/far-hook.js PART=i/n PORT=… bash 계측/T2422_2026-12-27/lotmap.sh <세계 db | none> <낼 json>   · PROBE="마을:칸x:칸y;…"
//   이어짐 = 온 존을 네 쪽 걸음(땅 + 벽 · 길 찾기와 같은 술어)으로 한 번 칠한 덩이가 같은가(대각은 곧은 두 걸음이 다 돼야 하니 덩이는 네 쪽으로 충분).
//   row.C[155 | 310 | 650] = 터 자리에서 곧게 그 걸음 안의 마른 칸(6칸 걸러): [칸, 걸어서도 그 안, 걸어서는 넘지만 이어짐, 안 이어짐] — `pile` · `spot` · `home`/`lot` 갈래의 상한
'use strict';
const Module = require('module'), c0 = Module.prototype._compile, ZF = require('path').join(__dirname, '..', '..', 'server', 'zone.js');
Module.prototype._compile = function (src, f) {
  if (f === ZF) src += `
;(() => { const fs = require('fs'), C = (t) => t * 32 + 16, F0 = Math.floor, CAP = +process.env.CAP || 2000, [pi, pn] = (process.env.PART || '0/1').split('/').map(Number), T = setInterval(() => {
  const V = SimVillages.clientVillages() || []; let n = 0; for (const v of V) if (Onboarding.vacantZoneOf(v.id)) n++; if (n < 40) return; clearInterval(T);
  setTimeout(() => { const t0 = process.uptime(), NW = F0(ZONE.zoneWidth / 32), NH = F0(ZONE.zoneHeight / 32), LB = new Uint16Array(NW * NH), dry = new Uint8Array(NW * NH), B = {}, PR = (process.env.PROBE || '').split(';').filter(Boolean).map((q) => q.split(':'));
  for (let y = 0; y < NH; y++) for (let x = 0; x < NW; x++) dry[y * NW + x] = isTerrainBlockedLocal(C(x), C(y)) ? 0 : 1;
  let nl = 0; const paint = (x0, y0) => { const q = [y0 * NW + x0]; LB[q[0]] = ++nl; while (q.length) { const k = q.pop(), x = k % NW, y = (k - x) / NW; for (const [u, v] of _T2262_ORTH) { const a = x + u, b = y + v, j = b * NW + a; if (a < 0 || b < 0 || a >= NW || b >= NH || LB[j] || !dry[j]) continue; if (!_t2358Bare(B, x, y) && isBlockedByWall(C(a), C(b), C(x), C(y), 0)) continue; LB[j] = nl; q.push(j); } } return nl; };
  const lab = (x, y) => (x < 0 || y < 0 || x >= NW || y >= NH || !dry[y * NW + x]) ? 0 : (LB[y * NW + x] || paint(x, y));
  const open = (x, y) => { for (let r = 0; r < 30; r++) for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && !isTerrainBlockedLocal(C(x + dx), C(y + dy))) return [x + dx, y + dy]; return null; };
  const at = new Map(); for (const v of V) at.set(v.id, open(v.cx, v.cy));
  const out = []; V.forEach((v, vi) => { if (vi % pn !== pi) return; const z = Onboarding.vacantZoneOf(v.id); if (!z) { out.push({ id: v.id, name: v.name, nolot: 1 }); return; }
    const F = _t2426Open('lot', 'far' + v.id, z, _t2424Sites, undefined, 0, CAP); while (F.mk) _t2426Step(F, 1e9);
    const zx = F0(z.x / 32), zy = F0(z.y / 32), sites = [...F.site].map((k) => { const x = F0(k / 131072); return [x, k - x * 131072]; }); if (!sites.length) { out.push({ id: v.id, name: v.name, nosite: 1 }); return; }
    const SL = new Set(sites.map(([x, y]) => lab(x, y))), bd = SimVillages.villageBoard(v.id, C(v.cx), C(v.cy)) || {}, nb = new Set((bd.nbr || []).map((r) => r.vid)), P = [];
    for (const w of V) { const s = at.get(w.id); P.push({ vid: w.id, name: w.name, s, h: Math.hypot(s[0] - zx, s[1] - zy), con: SL.has(lab(s[0], s[1])), nbr: nb.has(w.id), own: w.id === v.id }); }
    for (const [nm, a, b] of PR) if (nm === v.name) P.push({ name: 'probe', s: [+a, +b], h: Math.hypot(a - zx, b - zy), con: SL.has(lab(+a, +b)), nbr: true });
    const want = new Set(P.filter((p) => p.con && p.h < 1500).map((p) => p.s[0] * 131072 + p.s[1])), S = F.S; S.goal = (x, y) => { want.delete(x * 131072 + y); return (!want.size && S.dist[(y - S.oy) * S.N + x - S.ox] > 655) ? [x, y] : null; }; _t2262Run(S, Infinity);
    const top = S.res ? S.res.d : CAP, D = (x, y) => { const a = x - S.ox, b = y - S.oy; if (a < 0 || b < 0 || a >= S.N || b >= S.N) return Infinity; const d = S.dist[b * S.N + a]; return d <= top ? d : Infinity; };
    for (const p of P) { const [x, y] = p.s, d = D(x, y); p.d = d < Infinity ? +d.toFixed(1) : null; const win = Math.max(Math.abs(x - S.sx), Math.abs(y - S.sy)) <= 653; F.reach = 650; const a = win ? _t2424Way(F, C(x), C(y)) : null; p.now = !win ? 'out' : !a.ok ? 'none' : a.line ? 'line' : 'way'; p.h = +p.h.toFixed(1);
      if (p.d != null) { F.reach = top; const b = _t2424Way(F, C(x), C(y)); p.full = !b.ok ? 'none' : b.line ? 'line' : [b.dir, b.n, b.steps]; } }
    const Q = {}; for (const R of [155, 310, 650]) { const c = Q[R] = [0, 0, 0, 0]; for (let y = zy - R; y <= zy + R; y += 6) for (let x = zx - R; x <= zx + R; x += 6) { if (Math.hypot(x - zx, y - zy) > R) continue; const l = lab(x, y); if (!l) continue; c[0]++; if (!SL.has(l)) c[3]++; else if (D(x, y) <= R) c[1]++; else c[2]++; } }
    out.push({ id: v.id, name: v.name, lot: [zx, zy], P: P.filter((p) => p.nbr || p.own || p.h < 1500), C: Q }); _t2424Fields.clear(); });
  if (process.env.POCKET) { for (let y = 0; y < NH; y++) for (let x = 0; x < NW; x++) lab(x, y); const M = new Map(); for (let y = 0; y < NH; y++) for (let x = 0; x < NW; x++) { const l = LB[y * NW + x]; if (!l) continue; const m = M.get(l); if (!m) M.set(l, [1, x, y, x, y]); else { m[0]++; m[1] = Math.min(m[1], x); m[2] = Math.min(m[2], y); m[3] = Math.max(m[3], x); m[4] = Math.max(m[4], y); } } out.push({ pocket: [...M.values()].sort((a, b) => b[0] - a[0]).slice(0, 25), all: M.size }); }   // 덩이 [칸, 테두리]
  fs.writeFileSync(process.env.LOTMAP_OUT, JSON.stringify(out)); console.log('@@far ' + out.length + ' 존 ' + NW + 'x' + NH + ' 초 ' + (process.uptime() - t0).toFixed(0)); process.exit(0); }, 3000); }, 1000); })();
`;
  return c0.call(this, src, f);
};
