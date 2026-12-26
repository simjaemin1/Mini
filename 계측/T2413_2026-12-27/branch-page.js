// [T2403] T2394 사본 — 갈래가 열리는 때만 넓힘: T2394 뒤로 집 지은 손님은 「쉬어 가기」 대신 마을 재료 · 보태기 · 이웃 부탁으로 가서 광석 갈래가 20분이 지나도 안 열렸다 → 그 셋도 쉬는 때로 친다
// [T2388] 쉬는 40분 갈래 — 손님 화면(페이지) 안에 넣는 것. 제품 칸 함수를 그대로 부르고(글 · 걸음 = 제품 것) 고르는 것만 이 틀이 한다.
//   ore = 게시판 광석 부탁 가운데 서버가 답한 분이 가장 짧은 것(15분 규칙만 뺌) · give = 마을이 짓는 것의 모자란 재료를 모아 「재료 가져오기」 · food = 낚시 · 굽기로 이틀치 먹을 것
//   trip = 이웃 마을 가운데 맨손 · 돌연장으로 채울 부탁(나무 · 돌 · 약초)이 걸린 가까운 마을로 걸어가 채움. ★어느 마을에 무엇이 걸렸는지는 틀이 알려 줌(__BR.trip = [마을 id…]) — 지금 화면은 이웃 마을 부탁을 안 보여 준다. 닿은 뒤는 그 마을 게시판 그대로
//   몸이 급한 칸(목마름 · 배고픔 · 추위)과 다 모은 부탁의 납품은 늘 제품 칸이 먼저. rest = 갈래 없음(제품 칸 그대로)
/* eslint-disable no-undef */
window.__brInit = (mode) => { window.__BR = { mode, on: false, t0: 0, pick: null, log: [], done: null, phase: 'fish' }; };
window.__brFx = (k) => { const f = (typeof foodEffects !== 'undefined' && foodEffects) || {}; return (f[k] && +f[k].hunger) || 0; };
window.__brRows = (I) => { const s = I.state || {}, a = I.nearVid != null ? I.boards(I.nearVid) : null, b = s.vid != null ? I.boards(s.vid) : null; const o = (x) => ((x && x.rows) || []).filter((r) => r && (r.remain | 0) > 0); return (I.nearVid === s.vid && o(a).length) ? o(a) : o(b); };
window.__brPlan = () => {
  const B = window.__BR, I = onbNextInputs(), K = (k) => ({ k }), base = onbNextPlan(I); if (window.__BR.force) I.homeOwn = I.homeOwn || {};
  if (!B || B.mode === 'rest') return base;
  if (!B.on) { if (B.force || (base && I.homeOwn && (base.item === '쉬어 가기' || base.matStep || base.tripStep || base.selfFood === 'give'))) { B.on = true; B.t0 = Date.now(); B.bag0 = Object.assign({}, inventory); } else return base; }
  if (B.mode === 'trip' && !B.done && base && base.deliver && base.gate !== (B.trip || [])[0] && !(I.bodyNeed && onbBodyPlan(I, K))) { /* 다른 마을에 내려고 든 것 — 아래 */ }
  else if (!base || B.done || (I.bodyNeed && onbBodyPlan(I, K)) || onbBagEat(I, K) || base.deliver) return base;
  const s = I.state, vid = s.vid, v = I.anchor(vid), at = I.nearVid === vid ? null : { x: v.x, y: v.y };
  if (B.mode === 'ore') {
    const rows = window.__brRows(I), M = onbOreMins(I, rows); B.mins = M;
    const ore = rows.filter((r) => onbIsOre(r.item));
    if (!ore.length) { B.none = (B.none || 0) + 1; if (I.boards(vid) && B.none > 40) { B.done = '남은 광석 부탁 없음'; B.log.push([Date.now() - B.t0, 'none']); } return base; }
    if (B.pick && !ore.some((r) => r.item === B.pick)) B.pick = null;
    if (!B.pick) { const c = ore.filter((r) => M[r.item] != null).sort((a, b) => M[a.item] - M[b.item]); if (!c.length) { B.wait = (B.wait || 0) + 1; return Object.assign({}, base, { item: '(광석 분 답 기다림)' }); } B.pick = c[0].item; B.log.push([Date.now() - B.t0, 'pick', B.pick, Object.assign({}, M)]); }
    const r = ore.find((q) => q.item === B.pick), L = I.itemKo(B.pick);
    const p = onbOreStep(I, K, B.pick, `${L} ${r.remain | 0}개를 구해 오면 됩니다. `, { stage: 'quest', item: `갈래 광석 — ${L}`, qVid: vid, qItem: B.pick }, r.give);
    if (p && p.noWay) { B.log.push([Date.now() - B.t0, 'noWay', B.pick]); B.pick = null; }
    return p ? onbMineHand(p, I) : Object.assign({}, base, { item: '(광맥 답 기다림)' });
  }
  if (B.mode === 'give') {
    const P = (vvData && vvData.projects && vvData.projects.active) || [], need = [];
    for (const q of P) for (const n of (q.needs || [])) { const ids = (n.give && n.give.length) ? n.give : [n.res], left = Math.floor(n.need - n.have + 1e-9), have = ids.reduce((a, x) => a + (inventory[x] | 0), 0); if (left >= 1) need.push({ q: q.name, ids, item: n.item, left, have }); }
    B.need = need.map((n) => [n.q, n.item, n.left, n.have]);
    if (!need.length) return { stage: 'self', item: '갈래 보태기 — 창 다시 보기', target: at, guide: ['마을 창을 ', K('Shift G'), ' 키로 엽니다.'], reopen: true };
    const heavy = I.carry && I.carry.cap > 0 && I.carry.kg > I.carry.cap, lack = need.filter((n) => n.have < n.left), any = need.some((n) => n.have >= 1);
    if (any && (heavy || !lack.length)) return { stage: 'self', item: '갈래 보태기 — 내기', target: at, gate: vid, guide: ['마을 창을 ', K('Shift G'), ' 키로 열고 위에서 프로젝트를 고른 뒤 재료 가져오기를 누르십시오.'] };
    for (const n of lack) for (const id of n.ids) { const t = onbQuestTier(I, id, n.left); if (t !== 1 && t !== 2) continue; const p = onbGetStep(I, K, id, t, `마을 ${n.q}에 ${n.item} ${n.left}개가 모자랍니다. `, [], { stage: 'self', item: `갈래 보태기 — ${n.item} 모으기` }); if (p && !p.noTree) return onbMineHand(p, I); }
    if (any) return { stage: 'self', item: '갈래 보태기 — 내기', target: at, gate: vid, guide: ['마을 창을 ', K('Shift G'), ' 키로 열고 위에서 프로젝트를 고른 뒤 재료 가져오기를 누르십시오.'] };
    B.noway = B.need; return Object.assign({}, base, { item: '(보탤 재료 얻는 길 없음)' });
  }
  if (B.mode === 'food') {   // 이틀치 = 곡식 하루 허기 × 2 를 물고기로만. 날 물고기가 그만큼 모이면 굽는다(한 마리마다 오가지 않게)
    const day = window.__brFx('food'), CR = I.cookRecipes || {}, raw = {}; for (const [id, r] of Object.entries(CR)) if (r && r.forItem) raw[r.forItem] = id;
    const okN = (k) => Math.floor(+inventory[k] || 0), grilled = new Set(Object.values(raw));
    B.prev = B.prev || {}; B.got = B.got || 0; for (const k of grilled) { const d = okN(k) - (B.prev[k] || 0); if (d > 0) B.got += d * window.__brFx(k); B.prev[k] = okN(k); }
    const have = B.got, rawH = Object.keys(raw).reduce((a, k) => a + okN(k) * window.__brFx(raw[k]), 0);
    B.have = +have.toFixed(1); B.rawH = +rawH.toFixed(1); B.goal = +(day * 2).toFixed(1);
    if (have >= day * 2) { B.done = '이틀치'; B.log.push([Date.now() - B.t0, 'done', B.have]); return base; }
    if (rawH + have >= day * 2) B.phase = 'cook'; else if (rawH < 0.5) B.phase = 'fish';
    const bag = Object.assign({}, I.bag); if (B.phase === 'cook') delete bag.food; else for (const k of Object.keys(raw)) delete bag[k];
    const J = Object.assign({}, I, { bag, selfLadder: true, vvNeed: null, smokeKnown: null }); if (B.phase === 'cook') J.foodFx = Object.assign({}, I.foodFx, { food: Object.assign({}, I.foodFx.food, { hunger: day * 4 }) });
    const p = onbSelfFoodPlan(J, K);
    return p ? p : Object.assign({}, base, { item: '(먹을 것 길 없음)' });
  }
  if (B.mode === 'trip') {
    const T = (B.trip || [])[0]; if (T == null) { B.done = '돌 마을 없음'; return base; }
    const a = I.anchor(T), here = I.nearVid === T, bd = I.boards(T), to = here ? null : window.__brWay(I.me, a, T);
    if (!bd && here) { try { if (!B.askAt || Date.now() - B.askAt > 5000) { B.askAt = Date.now(); B.hereN = (B.hereN || 0) + 1; } } catch (e) {} return { stage: 'quest', item: `갈래 이웃 — ${a.name} 게시판 보기`, target: null, guide: ['게시판은 마을 한복판에서 ', K('Shift G'), ' 키로 봅니다.'], reopen: true }; }
    if (!bd) return { stage: 'quest', item: `갈래 이웃 — ${a.name}으로 가기`, target: to, guide: [`${a.name} 마을로 갑니다.`] };
    if (B.seen !== T) { B.seen = T; B.log.push([Date.now() - B.t0, 'board', a.name, bd.rows.filter((r) => r.remain > 0).map((r) => `${r.item} ${r.remain}→${r.take} ${r.rewN}`)]); }
    const rows = bd.rows.filter((r) => r && (r.remain | 0) > 0 && onbQuestTier(I, r.item, r.remain | 0) <= 2);
    if (!rows.length) { B.log.push([Date.now() - B.t0, 'next', a.name, Object.assign({}, inventory)]); B.trip.shift(); return base; }
    const lack = rows.filter((r) => onbQuestTier(I, r.item, r.remain | 0) > 0), heavy = I.carry && I.carry.kg > I.carry.cap, ready = rows.length > lack.length;
    if (ready && (!lack.length || heavy || here)) return { stage: 'quest', item: `갈래 이웃 — ${a.name}에 내기`, target: to, gate: T, guide: ['마을 한복판에서 ', K('Shift N'), ' 키로 납품하십시오.'] };
    for (const r of lack.sort((x, y) => onbQuestTier(I, x.item, x.remain) - onbQuestTier(I, y.item, y.remain))) { const p = onbGetStep(I, K, r.item, onbQuestTier(I, r.item, r.remain | 0), `${a.name} 부탁입니다. ${I.itemKo(r.item)} ${r.remain}개. `, [], { stage: 'quest', item: `갈래 이웃 — ${I.itemKo(r.item)} 모으기` }); if (p && !p.noTree) return onbMineHand(p, I); }
    if (ready) return { stage: 'quest', item: `갈래 이웃 — ${a.name}에 내기`, target: to, gate: T, guide: ['마을 한복판에서 ', K('Shift N'), ' 키로 납품하십시오.'] };
    B.log.push([Date.now() - B.t0, 'noWay', a.name]); B.trip.shift(); return base;
  }
  return base;
};
// 먼 길(이웃 마을) — 판틀 걸음은 둘레 16칸만 봐 강 굽이에서 맴돈다(시험 판 7분) → 땅 · 물만 보고 칸 길을 한 번 찾아 그 길의 12칸 앞을 목표로(사람이 지도 · 길을 보고 도는 몫). 못 찾으면 곧은 쪽
window.__brWay = (me, a, T) => {
  const B = window.__BR, cl = (v) => Math.floor(v / 32), R = B.route = B.route || {}, fr = `${T}`;
  if (!R[fr]) {
    const x0 = cl(me.x), y0 = cl(me.y), x1 = cl(a.x), y1 = cl(a.y), M = 400, lx = Math.min(x0, x1) - M, ly = Math.min(y0, y1) - M, W = Math.abs(x1 - x0) + 2 * M + 1, H = Math.abs(y1 - y0) + 2 * M + 1, t0 = performance.now();
    const P = new Int32Array(W * H).fill(-2), id = (x, y) => (y - ly) * W + (x - lx), bad = (x, y) => isTerrainBlockedAtAbs(x * 32 + 16, y * 32 + 16);   // 다리는 걸을 수 있다(물 자를 덧대면 광산4 둘레가 다 막혀 길이 0 이었다)
    let q = [id(x0, y0)], end = -1; P[q[0]] = -1; const goal = (i) => Math.hypot(i % W + lx - x1, Math.floor(i / W) + ly - y1) < 6;
    while (q.length && end < 0) { const n = []; for (const i of q) { if (goal(i)) { end = i; break; } const x = i % W + lx, y = Math.floor(i / W) + ly; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < lx || ny < ly || nx >= lx + W || ny >= ly + H) continue; const j = id(nx, ny); if (P[j] !== -2) continue; if (bad(nx, ny)) { P[j] = -3; continue; } P[j] = i; n.push(j); } } q = n; }
    const pt = []; for (let i = end; i >= 0; i = P[i]) pt.push([i % W + lx, Math.floor(i / W) + ly]); pt.reverse(); R[fr] = { pt, at: 0 }; B.log.push([Date.now() - B.t0, 'route', T, pt.length, Math.round(Math.hypot(x1 - x0, y1 - y0)), Math.round(performance.now() - t0)]);
  }
  const r = R[fr]; if (!r.pt.length) return { x: a.x, y: a.y };
  //   강 굽이에서 가장 가까운 칸이 물 건너일 수 있다(판 3 광산4 가 두 칸 사이를 11분 오감) → 곧은 줄이 트인 칸만 제자리로 치고, 트인 칸이 없으면 지금 자리에서 길을 다시 찾는다
  const px = (i) => [r.pt[i][0] * 32 + 16, r.pt[i][1] * 32 + 16], open = (x, y) => { const L = Math.hypot(x - me.x, y - me.y); for (let t = 0; t <= L; t += 12) { const X = me.x + (x - me.x) * t / (L || 1), Y = me.y + (y - me.y) * t / (L || 1); if (isTerrainBlockedAtAbs(X, Y)) return false; } return true; };
  let best = 1e9, bi = -1; for (let i = Math.max(0, r.at - 30); i < Math.min(r.pt.length, r.at + 60); i++) { const [x, y] = px(i), d = Math.hypot(x - me.x, y - me.y); if (d < best && d < 8 * 32 && open(x, y)) { best = d; bi = i; } }
  if (bi < 0) { if (Date.now() - (B.reAt || 0) > 3000) { B.reAt = Date.now(); delete R[fr]; } bi = r.at; } else r.at = bi;
  if (r.top == null || r.at > r.top) { r.top = r.at; r.topAt = Date.now(); } else if (Date.now() - r.topAt > 20000) { delete R[fr]; B.log.push([Date.now() - B.t0, 'reroute', T, r.at]); }   // 20초 나아가지 않으면(멀 때 못 본 바위 · 도랑) 다시 찾음
  const e = r.pt[Math.min(r.pt.length - 1, bi + 12)]; return bi >= r.pt.length - 8 ? { x: a.x, y: a.y } : { x: e[0] * 32 + 16, y: e[1] * 32 + 16 };
};
// 그때 세계에 있던 일 — 칸 없이도 손님이 할 수 있었던 것(읽기만)
window.__brDump = () => {
  const I = onbNextInputs(), c = conns.get(primaryZoneId), me = I.me, off = I.off, near = {};
  if (c && c.resources) for (const r of c.resources.values()) { const d = Math.hypot(off.x + r.x - me.x, off.y + r.y - me.y) / 32; const q = near[r.type] = near[r.type] || { n: 0, d: 1e9 }; q.n++; if (d < q.d) q.d = Math.round(d); }
  const rows = window.__brRows(I), bag = Object.assign({}, inventory), can = (cost) => Object.entries(cost || {}).every(([k, v]) => (bag[k] || 0) >= v);
  const rec = Object.entries((typeof recipes !== 'undefined' && recipes) || {}).map(([k, r]) => [k, r.label || k, r.cost, can(r.cost), r.station || r.facility || null]);
  const bld = Object.entries((typeof buildingRecipes !== 'undefined' && buildingRecipes) || {}).map(([k, r]) => [k, r.label || k, r.cost || r, can(r.cost || {})]);
  const mine = []; if (c && c.buildings) for (const b of c.buildings.values()) if (b && ((b.data && b.data.owner) || b.ownerId) === myPlayerId) mine.push([b.type, Math.round(Math.hypot(off.x + b.x - me.x, off.y + b.y - me.y) / 32)]);
  return { rows, mins: onbOreMins(I, rows), tier: rows.map((r) => [r.item, onbQuestTier(I, r.item, r.remain | 0)]), vv: JSON.parse(JSON.stringify(vvData || null)), bag, tools: (toolItems || []).map((t) => [t.type, t.dur != null ? t.dur : t.durability]), equip: (typeof equipment !== 'undefined' && equipment || []).map((e) => e && (e.type || e.id)), near, rec, bld, mine, carry: myCarry, fxFood: window.__brFx('food'), fishWater: I.fishWater(), greet: onbGreetGot };
};
