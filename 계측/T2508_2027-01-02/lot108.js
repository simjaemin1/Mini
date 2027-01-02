#!/usr/bin/env node
// [T2508] 온 마을 셈 — 첫 부탁을 먼 이웃에서 내고 빈터로 돌아오는 손님이 터 값(나무 12 · 돌 8)을 갖춰 빈터에 설 때까지. 추위 · 목마름 · 허기를 몸에 달고 칸대로만 한다.
//   서는 자리 = 어느 마을에서도 서버가 칸 물음을 안 받는 들판(마을 반지름 + 155걸음 밖) 가운데 빈터에서 곧게 190 ~ 310걸음 · 여덟 쪽 · 손님 꼴 BAGS(0 = T2504 겨울 둘째 판 임업2 가 선 꼴).
//   그 들판에서는 나무 · 바위 · 갈대 물음이 out(물은 155걸음 답) · 안에서는 155걸음(갈대는 650). 「조금 걸어 보십시오」뿐이면 60분 판틀처럼 다섯 걸음씩 곧게(막히면 다음 쪽).
//   추위 = cold97.js 와 같은 식(한데 목표 WARM — 겨울 0.9(T2504 둘째 판 임업2 의 밤 0.84 ~ 0.94) · 봄가을 0.75 · 여름 0) · 몸 식 = hut103.js. MEM=0 이면 아는 갈대 없음(새로 고침 꼴).
//   적는 것: sec · blind(쪽 없이 걸은 초) · fire(불) · cut(나무 벤 번) · drop · back(내려놓은 것 도로 줍기) · loop(불에 터 나무를 쓴 뒤 다시 벤 번) · st2(급한 단계로 들어간 번 — 추위 · 목마름 · 허기) · st3
//   node lot108.js <지도.json(map-hook.js)> <철> 이름=<70-lobby.js> …   (PART=0/4 · OUT · ONLY=마을 · LOG=글자 수 · K=쪽 · B=꼴 · MEM=0)
'use strict';
const fs = require('fs'), path = require('path'), HS = fs.readFileSync(path.join(__dirname, '../T2503_2027-01-02/hut103.js'), 'utf8').replace(/^#!.*/, ''), M = { exports: {} };
new Function('require', '__dirname', 'module', 'process', HS.slice(0, HS.indexOf('const stT =')) + '\nmodule.exports = { world, X, B, D, kgOf, mp, SRC, DW, FX, SE, ANG };')(require, path.join(__dirname, '../T2503_2027-01-02'), M, process);
const { world, X, B, D, kgOf, mp, SRC, DW, FX, SE, ANG } = M.exports, { SITE, S32: S, OX, OY } = X, season = process.argv[3], SUM = season === '여름', WARM = +(process.env.WARM || { 겨울: 0.9, 봄: 0.75, 가을: 0.75, 여름: 0 }[season]), [pi, pn] = (process.env.PART || '0/1').split('/').map(Number), LOG = +process.env.LOG || 0, MEM = process.env.MEM !== '0';
const A = Math.ceil(mp.act / mp.CH), TAU = B.CFG.COLD_TAU_SEC, FIRE = B.CFG.COLD_FIRE_TARGET, BR = { item_campfire: { wood: 3, _buildType: 'campfire' } };
// 돌기 고르기(onbLotTour)가 견주는 수와 못 고른 뒤 다시 셀 번을 줄임 — 한 번에 150 ms 라 셈의 여덟 할이었다. 앞뒤 코드에 똑같이 · TOUR=full 이면 제품 그대로
const TOUR = (s) => { const a = 'const ONB_TOUR_BY = [8, 4, 4, 5];'; if (s.split(a).length !== 2) throw new Error('ONB_TOUR_BY 자리'); return process.env.TOUR === 'full' ? s : s.replace(a, 'const ONB_TOUR_BY = [3, 2, 2, 1];').replace('else if (T && now - T.t > ONB_TOUR_MS) T = null;', 'else if (T && now - T.t > ONB_TOUR_MS * 6) T = null;'); };
const stg = (ax, s, was) => { const at = B.STAGE_AT[ax]; let n = was; while (n < 3 && s >= at[n] + 0.04) n++; while (n > 0 && s < at[n - 1] - 0.04) n--; return n; };
function go(src, w, s0, o0, v) {
  const C = X.client(TOUR(src)), G = X.G0({ me: { x: s0.x, y: s0.y }, bag: Object.assign({}, o0.bag), tools: ['crude_axe', 'crude_rod'], held: 'crude_axe', rest: 6 }), R = { sec: 0, blind: 0, fire: 0, cut: 0, drop: 0, back: 0, loop: 0, cold2: 0, thirst2: 0, hunger2: 0, st3: 0, why: '' }, dead = new Set();
  const V = { cold: o0.cold, thirst: o0.th, hunger: o0.hu }, st = {}, sv = (k) => (k === 'cold' ? V.cold : 1 - V[k] / 100); for (const k of ['cold', 'thirst', 'hunger']) st[k] = stg(k, sv(k), 0);
  let ck = '', fire = null, burnt = false, wan = 0, cgo = false, was = -1, fed = false, pile = [], ngi = 0, drank = null; const memo = new Map(), FC = w.FC = w.FC || new Map(), fld = (k, f) => { if (!FC.has(k)) { if (FC.size > 150) FC.delete(FC.keys().next().value); FC.set(k, f()); } return FC.get(k); };
  C.run('var __T = 1e12; Date = class extends Date { static now() { return __T; } }; this.__tick = (s) => { __T += s * 1000; }; this.__set = (a, b) => { isTerrainBlockedAtAbs = a; isWaterAtAbs = b; }; this.__c = conns.get("z"); this.DirWord = null; this.__setW = (f) => { DirWord = f; }'); C.run('__set')(w.wall, w.wet); C.run('__setW')(DW); const tick = C.run('__tick'), c = C.run('__c');
  C.run('var __w = (x, y) => DirWord.dirWord(x, y), __nr = (t, o) => onbResHold(__c, t, o, __w), __rr = (t) => onbResRound(__c, t, __w), __rh = (t) => onbResHeldAt(t), __lc = (t) => onbLineCut(t), __bs = (t, n) => onbBushAll(__c, t, n), __sc = () => onbScout(__c, __w), __sw = () => onbResSweep(__c)');
  const nr = C.run('__nr'), rr = C.run('__rr'), rh = C.run('__rh'), lc = C.run('__lc'), bs = C.run('__bs'), sct = C.run('__sc'), sweep = C.run('__sw'), NEW = C.run("typeof onbReedSeen === 'function'");
  if (NEW && MEM && v.reedAt) C.run('onbReedSeen')(v.reedAt.x - OX, v.reedAt.y - OY); C.run('this.__k = () => (typeof onbReedKnown === "function" ? onbReedKnown(__c) : null)'); const known = C.run('__k');
  const warm = () => fire && D(fire, G.me) <= 2, pass = (s) => { R.sec += s; tick(s); for (let t = 0; t < s; t += 0.5) V.cold += ((warm() ? FIRE : WARM) - V.cold) * (1 - Math.exp(-Math.min(0.5, s - t) / TAU)); V.thirst = Math.max(0, V.thirst - B.decayRate(V.thirst, 1440) * 1.05 * (SUM ? 1.6 : 1) * s); V.hunger = Math.max(0, V.hunger - B.decayRate(V.hunger, 2880) * SE.d * s);
    for (const k of ['cold', 'thirst', 'hunger']) { const q = st[k]; st[k] = stg(k, sv(k), q); if (st[k] >= 2 && q < 2) R[k + '2']++; if (st[k] >= 3 && q < 3) R.st3++; } };
  const step = (f, max) => { const q = w.way(f, G.me); if (!q) return false; if (!q.P.length) return true; const n = Math.min(max, q.P.length), e = q.P[n - 1], d = q.steps - f[e[1] * w.N + e[0]] / 10, m = X.mulOf(G.rest + kgOf(G.bag)); G.me = w.pt(...e); pass(d / (2 * m)); return true; };
  const straight = (u, n) => { let m = 0; for (let k = 0; k < n * 4; k++) { const q = { x: G.me.x + u.x * 8, y: G.me.y + u.y * 8 }; if (w.wall(q.x, G.me.y)) q.x = G.me.x; if (w.wall(G.me.x, q.y)) q.y = G.me.y; if (w.wall(q.x, q.y)) break; const d = Math.hypot(q.x - G.me.x, q.y - G.me.y); if (d < 1) break; G.me = q; m += d / 32; } pass(Math.max(0.5, m / (2 * X.mulOf(G.rest + kgOf(G.bag))))); return m; };
  const to = (at) => { const g = w.near(at, 4); return g && fld('c' + g, () => w.field([g])); };
  const ans = (kind, item, f) => { const q = w.way(f, G.me), a = { kind, item, x: G.me.x - OX, y: G.me.y - OY }; if (!q) return Object.assign(a, { ok: false }); const P = q.P; if (!P.length) return Object.assign(a, { ok: true, here: true, steps: 0, ex: a.x, ey: a.y }); const e = w.pt(...P[P.length - 1]), n = Math.min(10, P.length), z = w.pt(...P[n - 1]); return Object.assign(a, { ok: true, steps: Math.max(1, Math.round(q.steps)), dir: DW.dirWord(z.x - G.me.x, z.y - G.me.y), n, ex: e.x - OX, ey: e.y - OY, gx: e.x - OX, gy: e.y - OY, around: true }); };
  const out = (kind) => ({ kind, ok: false, out: true, x: G.me.x - OX, y: G.me.y - OY }), lim = (a, n) => (a.ok && a.steps > n ? { kind: a.kind, ok: false, x: a.x, y: a.y } : a), inK = () => v.known(G.me);
  const resF = (t) => fld(t + [...dead].filter((q) => w.by[q].type === t).sort().join(), () => w.field(w.L.filter((e) => e.type === t && !dead.has(e.id)).map((e) => w.near({ x: e.x + OX, y: e.y + OY }, 1)).filter(Boolean)));
  const cell = () => w.cell(G.me).join(), rc = (k, f) => { const q = cell() + '|' + dead.size, m = memo.get(k); if (m && m.q === q) return m.a; const a = f(); memo.set(k, { q, a }); return a; }, end = (why) => Object.assign(R, { why });
  for (let i = 0; i < 1500 && R.sec < 2700; i++) {
    if (R.sec === was) pass(1); was = R.sec;
    if (!w.way(w.home, G.me)) for (let r = 1; r < 9; r++) { const g = w.near(G.me, r), h = g && w.pt(...(Array.isArray(g) ? g : String(g).split(',').map(Number))); if (h && w.way(w.home, h)) { G.me = h; break; } }   // 곧게 걷다 벽 모서리에 낀 것 — 사람은 한 걸음 비켜선다
    const x = Math.floor((G.me.x - w.dx) / mp.CH), y = Math.floor((G.me.y - w.dy) / mp.CH), k = x + ',' + y + ',' + dead.size; if (k !== ck) { ck = k; c.resources.clear(); for (const r of w.L) if (!dead.has(r.id) && Math.abs(r.c[0] - x) <= A && Math.abs(r.c[1] - y) <= A) c.resources.set(r.id, r); }
    const full = (G.bag.wood | 0) >= 12 && (G.bag.stone | 0) >= 8, d0 = D(G.me, SITE), rd = w.way(w.reed, G.me), wd = w.way(w.wat, G.me); if (full && d0 < 3) return end('터');
    const re = !SUM && rd && rd.steps <= 20 ? Object.assign({ d: rd.steps * S }, rd.P.length ? w.pt(...rd.P[rd.P.length - 1]) : G.me) : null, reedA = () => rc('reed', () => (inK() ? lim(ans('reed', null, w.reed), SUM ? 155 : 650) : out('reed')));
    const reach = (kind, item) => (kind === 'reed' ? reedA() : kind === 'water' ? rc('water', () => lim(ans(kind, item, w.wat), 155)) : kind === 'lot' || kind === 'spot' || kind === 'home' ? rc(kind, () => ans(kind, item, w.home)) : kind === 'tree' || kind === 'rock' ? rc(kind, () => (inK() ? lim(ans(kind, item, resF(kind)), 155) : out(kind))) : kind === 'twig' ? rc(kind, () => (inK() ? ans(kind, item, resF('tree')) : out(kind))) : kind === 'pile' ? (pile[0] ? ans(kind, item, to(pile[0])) : null) : null);
    for (const q of ['reed']) { const a = reach(q); if (NEW && a && a.ok) C.run('onbReedSeen')(a.ex, a.ey); }
    const o = { bodyNeed: { hunger: st.hunger, thirst: st.thirst, cold: st.cold }, thirst: V.thirst, hunger: V.hunger, fed, foodFx: FX, winterOff: !SUM, nearRes: nr, resRound: rr, resHeld: rh, scout: sct, lineCut: lc, bushAll: bs, nearReed: () => re, reedKnown: known, reedWas: () => { const a = memo.get('reed') && memo.get('reed').a; return (a && a.out && known()) || a || null; }, bldRecipes: BR, indoor: false, coldGo: cgo, litFire: () => (fire && D(fire, G.me) < 40 ? { x: fire.x, y: fire.y } : null), seenShelter: () => null, fireLand: () => false, fireSpot: () => null, day: true, boardFood: () => null,
      state: { vid: 1, lotOk: true, firstDone: true, lot: { x: SITE.x - OX, y: SITE.y - OY, r: 320 }, shelter: { vid: 1, x: SITE.x - OX, y: SITE.y - OY } }, join: { member: { vid: 1 } }, myLot: null, myLot9: null, mySite: null, lotKeep: () => C.run('onbLotKeep || (onbLotKeep = {})'), water: () => (wd && wd.steps < 1 ? { adj: true, x: G.me.x, y: G.me.y } : wd && wd.steps <= 64 ? Object.assign({ adj: false, kind: 'stream', d: wd.steps * S }, w.pt(...wd.P[wd.P.length - 1])) : null), waterWas: () => drank, reach };
    if (pile.length) o.groundKeep = pile;
    sweep(); let p; C.run('conns.get("z").groundItems.clear()'); for (const q of pile) c.groundItems.set(q.id, { id: q.id, item: q.k, type: q.k, qty: q.n, n: q.n, x: q.x - OX, y: q.y - OY });
    C.plan(G, o); p = C.run('(() => { const p = onbPayPack(__I, onbNextPlan(__I)); onbColdNote(p); return p; })()'); if (!p) return end('칸 없음'); cgo = C.run('onbColdGo');
    const t = (p.guide || []).map((e) => (e && e.k ? `[${e.k}]` : e)).join('');
    if (LOG) console.log(R.sec.toFixed(0), `추${V.cold.toFixed(2)} 물${V.thirst.toFixed(0)} 배${V.hunger.toFixed(0)} 터${d0.toFixed(0)}${inK() ? '' : ' 들판'} ${(G.rest + kgOf(G.bag)).toFixed(0)}kg |`, p.item, '|', JSON.stringify(G.bag), '|', t.slice(0, LOG));
    if (p.btn === 'drop') { const L = p.dropLot; if (!((G.bag[L.item] || 0) >= L.n)) return end('내려놓기 헛말'); G.bag[L.item] -= L.n; if (/도로 주우면/.test(t)) pile.push({ id: 'g' + ngi++, k: L.item, n: L.n, x: G.me.x, y: G.me.y }); R.drop++; pass(3); if (R.drop > 60) return end('맴돎'); continue; }
    if (p.body !== 'thirst' && p.body !== 'cold' && pile.length && !st.hunger2 && st.thirst < 2) { const q = pile[0]; if (D(G.me, q) <= 1.5) { for (const z of pile) G.bag[z.k] = (G.bag[z.k] || 0) + z.n; pile = []; R.back++; pass(3); } else { const f = to(q); if (!f || !step(f, 8)) pile = []; } continue; }   // 두고 간 재료는 몸을 채운 뒤 도로(제품 칸 「내려놓은 터 재료 줍기」와 같은 일 · 이 셈에는 바닥 짐 기억이 없어 손으로)
    if (p.food) { if (!(G.bag[p.food] >= 1)) return end('먹기 헛말'); G.bag[p.food]--; V.hunger = Math.min(100, V.hunger + (FX[p.food] || { hunger: 50 }).hunger); fed = true; pass(3); continue; }
    if (p.fireReady) { if (!(G.bag.wood >= 3)) return end('불 헛말'); G.bag.wood -= 3; fire = { x: G.me.x, y: G.me.y }; R.fire++; burnt = true; pass(4); continue; }
    if (/불 곁으로|몸 녹이기/.test(p.item)) { if (fire && D(fire, G.me) > 1.5) { const f = to(fire); if (!f || !step(f, 8)) return end('불 못 감'); } else pass(2); continue; }
    if (p.item === '쉼터 안으로 들어가기') { if (!step(w.home, 8)) return end('쉼터 못 감'); if (!w.way(w.home, G.me).P.length) { V.cold = 0.4; pass(20); } continue; }
    if (p.body === 'thirst') { if (wd && wd.steps < 1) { pass(6); V.thirst = 92; pass(0.5); drank = null; drank = { x: G.me.x, y: G.me.y, drank: true }; continue; } if (!step(w.wat, 8)) return end('물 못 감'); continue; }
    if (/손에 들어야|손에 들기/.test(p.item + t)) { const z = G.tools.find((e) => t.includes(X.KO[e] + '를') || t.includes(X.KO[e] + '을') || p.item.startsWith(X.KO[e])); if (z && G.held !== z) { G.held = z; pass(3); continue; } }
    if (/손을 비우/.test(t) && G.held) { G.held = null; pass(1); continue; }
    const mk = t.match(/제작 창에서 ([^.]+?)[을를] 만드십시오/); if (mk) { const z = X.OK[mk[1]], co = X.RCP[z] && X.RCP[z].cost; if (!co) return end('모름 ' + mk[1]); for (const e of Object.keys(co)) { if ((G.bag[e] || 0) < co[e]) return end('재료 헛말'); G.bag[e] -= co[e]; } G.tools.push(z); pass(3); continue; }
    if (p.item === '사유지 터 잡기' && !p.cItem) { if (!step(w.home, 8)) return end('터 못 감'); continue; }
    const reedC = /갈대/.test(p.noun || '');
    if (reedC && rd && rd.steps < 1) { G.bag.fiber = (G.bag.fiber || 0) + 1; pass(2); continue; }
    if (!p.target) {
      const m = t.match(/걸어서 닿는 ([^.]+?)[은는] ([^.]+?)으로 (?:돌아 )?(\d+)걸음입니다/);
      if (m) { const F = /빈터/.test(m[1]) ? w.home : reedC ? w.reed : /나무/.test(m[1]) ? resF('tree') : /바위/.test(m[1]) ? resF('rock') : null, kn = reedC && !inK();   // 들판의 갈대 쪽은 곧은 쪽 글 — 사람처럼 그 쪽으로 곧게(막히면 미끄러짐), 더 못 가면 걸음 지도로
        if (kn && !/빈터/.test(m[1])) { if (straight(ANG[m[2]], Math.min(6, +m[3])) < 1 && !step(w.reed, 8)) return end('갈대 못 감'); continue; }
        if (F) { const q = w.way(F, G.me); if (q && !q.P.length) { const ty = F === resF('tree') ? 'tree' : 'rock', r = w.L.filter((e) => e.type === ty && !dead.has(e.id)).sort((a, b) => D({ x: a.x + OX, y: a.y + OY }, G.me) - D({ x: b.x + OX, y: b.y + OY }, G.me))[0]; if (!r) return end('헛것'); take(r); continue; } if (!step(F, 8)) return end('길 못 감'); continue; }
        const u = ANG[m[2]]; if (u) { straight(u, Math.min(4, +m[3])); continue; } }
      if (/빈터 쪽으로 가면서/.test(t)) { if (!step(w.home, 8)) return end('터 못 감'); continue; }
      if (/조금 걸어 보십시오|둘레에 보이는/.test(t)) { const b = R.sec, a = wan * Math.PI / 4; if (straight({ x: Math.cos(a), y: Math.sin(a) }, 5) < 1) wan = (wan + 1) % 8; R.blind += R.sec - b; continue; }
      if (/사유지|빈터/.test(p.item + t)) { if (!step(w.home, 8)) return end('터 못 감'); continue; }
      return end('쪽 없음 ' + p.item);
    }
    const at = p.target; if (D(G.me, at) < 1.6) { if (reedC) { G.bag.fiber = (G.bag.fiber || 0) + 1; pass(2); continue; } const dd = (e) => D({ x: e.x + OX, y: e.y + OY }, at), r = w.L.filter((e) => !dead.has(e.id) && dd(e) < 0.2).sort((a, b) => dd(a) - dd(b))[0]; if (!r) return end('헛것 ' + p.item); take(r, t); continue; }
    const f = to(at); if (!f || !step(f, D(G.me, at) > 12 ? 6 : 2)) return end('막힘 ' + p.item); if (!w.way(f, G.me).P.length) G.me = { x: at.x + 20, y: at.y };
  }
  function take(r, t) { if (r.type === 'tree') { G.bag.wood = (G.bag.wood || 0) + 6; dead.add(r.id); R.cut++; if (burnt) { R.loop++; burnt = false; } pass(5); } else if (r.type === 'rock') { if (G.tools.includes('crude_pick') && G.held === 'crude_pick') { G.bag.stone = (G.bag.stone || 0) + 6; pass(5); } else { G.bag.pebble = (G.bag.pebble || 0) + 1; pass(2); } } else { const e = (G.bag.fiber || 0) < 2 && /풀/.test(t || '') ? 'fiber' : 'twig'; G.bag[e] = (G.bag[e] || 0) + 1; pass(2); } }
  return end('못 끝냄');
}
const BAGS = [{ bag: { wood: 4, twig: 5, pebble: 1, food: 25 }, cold: 0.5, th: 78, hu: 90 }, { bag: { wood: 4, twig: 5, pebble: 1, fiber: 2, food: 25 }, cold: 0.5, th: 78, hu: 90 }, { bag: { wood: 12, twig: 5, pebble: 4, food: 25 }, cold: 0.8, th: 50, hu: 60 }, { bag: { twig: 5, food: 10 }, cold: 0.5, th: 78, hu: 56 }], DIST = [240, 200, 280, 310];
const THIN = +process.env.THIN || 0, thin = (i, bi, k) => { for (let z = 0; z < THIN; z++) if ((i * 3 + bi * 2 + z * 3) % 8 === k) return true; return false; };   // THIN=n — 마을 · 꼴마다 n 쪽만(쪽을 돌려 가며)
const rows = []; mp.out.forEach((v, i) => { if (i % pn !== pi || (process.env.ONLY && v.name !== process.env.ONLY)) return; const w = world(v); w.by = {}; for (const r of w.L) w.by[r.id] = r;
  v.known = (p) => { const x = p.x - w.dx, y = p.y - w.dy; return mp.vil.some((q) => Math.hypot(x - (q.cx * 32 + 16), y - (q.cy * 32 + 16)) <= q.r + 155 * 32); };
  const rs = w.way(w.reed, SITE); v.reedAt = rs && (rs.P.length ? w.pt(...rs.P[rs.P.length - 1]) : SITE); let n = 0;
  for (let k = 0; k < 8; k++) { if (process.env.K && +process.env.K !== k) continue; if (THIN && !BAGS.some((b, bi) => thin(i, bi, k))) continue; let g = null; for (const d of DIST) { const a = k * Math.PI / 4 + 0.2, q = w.near({ x: SITE.x + Math.cos(a) * d * S, y: SITE.y + Math.sin(a) * d * S }, 10), h = q && w.way(w.home, w.pt(...q)); if (h && h.steps < 600 && !v.known(w.pt(...q))) { g = w.pt(...q); break; } } if (!g) continue; n++;
    BAGS.forEach((b, bi) => { if (process.env.B && +process.env.B !== bi) return; if (THIN && !thin(i, bi, k)) return; const x = { s: season, v: v.name, k, bi, reed: rs ? Math.round(rs.steps) : null };
      for (const [nm, src] of SRC) { if (LOG) console.log('##', nm, JSON.stringify(x)); try { x[nm] = go(src, w, g, b, v); } catch (e) { x[nm] = { why: '오류 ' + e.message, sec: 0 }; if (LOG) console.log(e.stack); } if (LOG) console.log('=>', JSON.stringify(x[nm])); } rows.push(x); }); }
  if (!n) rows.push({ s: season, v: v.name, none: 1 }); });
const txt = rows.map((r) => JSON.stringify(r)).join('\n') + '\n'; if (process.env.OUT) fs.writeFileSync(process.env.OUT, txt); else console.log(txt);
