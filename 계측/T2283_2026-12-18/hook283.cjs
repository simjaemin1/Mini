// (@regress 없음 · T2283 관찰기 · 제품 무변) 존 프로세스 프리로드 — 손님 마을 둘레 "답" 표(잔가지 · 자갈 · 갈대 칸 · 나무 · 낚시 자리 · 쓸 수 있는 마을 화덕) + 봇 몸 값 · 먹기 · 낚음 기록
//   env: T2283_OUT(폴더) · T2283_VILS(마을 이름 쉼표) · T2283_R(찾는 반경 칸 · 기본 70)
//   값을 바꾸는 줄 0 — doEat 은 감싸서 앞뒤만 적는다(인자 · 반환 그대로).
const Module = require('module'), _c = Module.prototype._compile, fs = require('fs'), path = require('path');
const OUT = process.env.T2283_OUT; if (OUT) fs.mkdirSync(OUT, { recursive: true });
Module.prototype._compile = function (content, filename) {
  if (OUT && /server\/zone\.js$/.test(filename)) content += `
;global.__z283 = { F: Fishing, Fo: Forage, fctx: _forageCtx, SV: SimVillages, isW: isWaterTileLocal, terr: _terrain, ZID: ZONE_ID, sea: _fishSea, players, resources,
  facs: (n) => _facilities(n), pf: pfFindPath, wallB: isBlockedByWall, terrB: isTerrainBlockedLocal, F2117: (b) => _t2117F(b), mine: _facilityMine, Kcal, FISHING_DAY: Fishing.DAY_MS };
;(function(){ const _oe = doEat; doEat = function (player, item, amount, who) {
  const h0 = player.hunger, hp0 = player.hp, inv0 = (player.inventory && player.inventory[item]) || 0;
  const r = _oe.apply(this, arguments);
  try { const inv1 = (player.inventory && player.inventory[item]) || 0; const ate = Math.max(0, inv0 - inv1);
    if (!player.isNpc) require('fs').appendFileSync(${JSON.stringify(path.join(OUT || '/tmp', 'eats.jsonl'))}, JSON.stringify({ t: Date.now(), name: player.name, item, ate, kcal: ate * (Kcal.kcalOf(item) || 0), h0, h1: player.hunger, hp0, hp1: player.hp }) + '\\n'); } catch (e) {}
  return r; }; })();
`;
  if (OUT && /server\/villages\.js$/.test(filename)) content += `\n;global.__v283 = () => state; global.__vb283 = villageBoard;\n`;
  return _c.call(this, content, filename);
};
if (OUT) {
  const VILS = (process.env.T2283_VILS || '').split(',').filter(Boolean), R = +(process.env.T2283_R || 150);
  let done = false;
  const targets = () => {
    const Z = global.__z283, Vs = global.__v283 && global.__v283(); if (!Z || !Vs || !Vs.villages || !Vs.villages.length) return;
    const F = Z.F, ctx = Z.fctx({ inventory: {} }), now = Date.now();
    const facs = Z.facs(now) || [];
    const out = {};
    for (const v of Vs.villages) {
      if (VILS.length && !VILS.includes(v.name)) continue;
      const cx0 = v.ccx * 32 + 16, cy0 = v.ccy * 32 + 16;
      const fo = { twig: [], pebble: [], fiber: [] }, water = { river: [], lake: [], sea: [] };
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
        const cx = v.ccx + dx, cy = v.ccy + dy, px = cx * 32 + 16, py = cy * 32 + 16, d = Math.round(Math.hypot(dx, dy) * 32);
        if (Z.isW(px, py)) {
          const sp = F.spotAt(Z.terr, Z.ZID, px, py, Z.sea()); if (!sp.water) continue;
          const kind = sp.kind === 'mouth' ? 'river' : sp.kind; if (!water[kind]) continue;
          let st = null; for (const [ex, ey] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const qx = px + ex * 32, qy = py + ey * 32; if (!Z.isW(qx, qy)) { const dd = Math.hypot(qx - cx0, qy - cy0); if (!st || dd < st.dd) st = { x: qx, y: qy, dd }; } }
          if (st) water[kind].push({ d, wx: px, wy: py, sx: st.x, sy: st.y });
          continue;
        }
        let s = null; try { s = Z.Fo.sourceAt(px, py, ctx); } catch (e) { s = null; }
        if (s && fo[s.kind]) fo[s.kind].push({ d, x: px, y: py });
      }
      // 먼 훑기(반경 R2 · 두 칸 걸러) — 숲 바닥(잔가지) · 큰 물(낚시 자리) · 자갈 땅. 가까운 훑기(sourceAt 차례)에 없을 때 봇이 쓴다
      const R2 = +(process.env.T2283_R2 || 420), far = { twig: [], pebble: [], river: [], lake: [], sea: [] };
      for (let dy = -R2; dy <= R2; dy += 2) for (let dx = -R2; dx <= R2; dx += 2) {
        if (Math.abs(dx) <= R && Math.abs(dy) <= R) continue;
        const px = (v.ccx + dx) * 32 + 16, py = (v.ccy + dy) * 32 + 16, d = Math.round(Math.hypot(dx, dy) * 32);
        if (Z.isW(px, py)) {
          const sp = F.spotAt(Z.terr, Z.ZID, px, py, Z.sea()); if (!sp.water) continue;
          const kind = sp.kind === 'mouth' ? 'river' : sp.kind; if (!far[kind] || far[kind].length > 400) continue;
          for (const [ex, ey] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const qx = px + ex * 32, qy = py + ey * 32; if (!Z.isW(qx, qy)) { far[kind].push({ d, wx: px, wy: py, sx: qx, sy: qy }); break; } }
          continue;
        }
        if (far.twig.length < 2000 && ctx.forestMult(px, py) > 1.5) far.twig.push({ d, x: px, y: py });
        else if (far.pebble.length < 2000 && ctx.isRock(px + 32, py)) far.pebble.push({ d, x: px, y: py });
      }
      const trees = [];
      for (const r of Z.resources.values()) { if (!r || !/tree/.test(r.type || '')) continue; const d = Math.hypot(r.x - cx0, r.y - cy0); if (d < R * 32) trees.push({ d: Math.round(d), id: r.id, x: r.x, y: r.y, type: r.type }); }
      const hearths = [];
      for (const b of facs) { if (!b || !b.hearth) continue; const d = Math.hypot(b.x - cx0, b.y - cy0); if (d > R * 32) continue;
        let f = null; try { f = Z.F2117(b); } catch (e) {} let mine = null; try { mine = Z.mine({ playerId: '__nobody' }, b); } catch (e) {}
        hearths.push({ d: Math.round(d), id: b.id, x: b.x, y: b.y, f, anyone: mine }); }
      const top = (a, n) => a.sort((p, q) => p.d - q.d).slice(0, n);
      out[v.name] = { vid: v.id, cx: cx0, cy: cy0, water: v.econ && v.econ.land && v.econ.land.water, fisher: v.econ && v.econ.counts && v.econ.counts.fisher,
        twig: top(fo.twig.length ? fo.twig : far.twig, 60), twigOut: top((fo.twig.length ? fo.twig : far.twig).filter((c) => c.d > 700), 60), pebble: top(fo.pebble.length ? fo.pebble : far.pebble, 60), fiber: top(fo.fiber, 60),
        river: top(water.river.length ? water.river : far.river, 20), lake: top(water.lake.length ? water.lake : far.lake, 20), sea: top(water.sea.length ? water.sea : far.sea, 20),
        farUsed: { twig: !fo.twig.length, pebble: !fo.pebble.length, river: !water.river.length, lake: !water.lake.length, sea: !water.sea.length }, trees: top(trees, 40), hearths: top(hearths, 40),
        board: (() => { try { const vb = global.__vb283; let b = vb(v.id, cx0, cy0); if (b && b.err && v.dbId != null) b = vb(v.dbId, cx0, cy0); return b; } catch (e) { return { err: String(e) }; } })(),
        nFo: { twig: fo.twig.length, pebble: fo.pebble.length, fiber: fo.fiber.length } };
    }
    fs.writeFileSync(path.join(OUT, 'targets.json'), JSON.stringify(out, null, 1)); done = true;
  };
  const live = () => {
    const Z = global.__z283; if (!Z) return; const now = Date.now(); const facs = Z.facs(now) || []; const o = {};
    for (const p of Z.players.values()) { if (p.isNpc) continue;
      const trees = []; for (const r of Z.resources.values()) { if (!r || r.type !== 'tree') continue; const d = Math.hypot(r.x - p.x, r.y - p.y); if (d < 2500) trees.push({ d: Math.round(d), id: r.id, x: r.x, y: r.y, hp: r.hp }); }
      const hs = []; for (const b of facs) { if (!b || Facility_kind(b) !== 'cook') continue; const d = Math.hypot(b.x - p.x, b.y - p.y); if (d > 8000) continue;
        let f = null; try { f = Z.F2117(b); } catch (e) {} let ok = null; try { ok = Z.mine(p, b); } catch (e) {} hs.push({ d: Math.round(d), id: b.id, x: b.x, y: b.y, f, ok, hearth: !!b.hearth, type: b.type }); }
      const v = { hunger: p.hunger, thirst: p.thirst, hp: p.hp, trees: trees.sort((a, b) => a.d - b.d).slice(0, 15), fires: hs.sort((a, b) => a.d - b.d).slice(0, 15) };
      for (const k of [p.playerId, p.pid, p.id, p.name]) if (k != null) o[k] = v; }
    fs.writeFileSync(path.join(OUT, 'live.json.tmp'), JSON.stringify(o)); fs.renameSync(path.join(OUT, 'live.json.tmp'), path.join(OUT, 'live.json'));
  };
  const Facility_kind = (b) => { try { const Fa = require(path.join(__dirname, '..', '..', 'server', 'facility')); return (Fa.FACILITIES[b.type] || {}).kind; } catch (e) { return null; } };
  setInterval(() => { try { live(); } catch (e) { fs.appendFileSync(path.join(OUT, 'hook.err'), 'live ' + String(e && e.stack) + '\n'); } }, 4000).unref();
  // 길 찾기 창구(봇 전용 · 존 안 · 값 무변) — GET /path?ax&ay&bx&by → 몸 길찾기 정본(pfFindPath · 벽 · 물 · 바위) 그대로
  if (process.env.T2283_PFPORT) require('http').createServer((q, s) => {
    try { const u = new URL(q.url, 'http://x'); const g = (k) => +u.searchParams.get(k); const Z = global.__z283;
      const wp = Z ? Z.pf(g('ax'), g('ay'), g('bx'), g('by'), { floor: 0, isBlockedFn: Z.wallB, isWaterFn: Z.terrB, maxCells: Infinity, searchRadiusCells: 4000 }) : null;
      s.end(JSON.stringify(wp || null)); } catch (e) { s.end('null'); }
  }).listen(+process.env.T2283_PFPORT).unref();
  const snap = () => {
    const Z = global.__z283, Vs = global.__v283 && global.__v283(); if (!Z) return;
    const row = { t: Date.now(), day: Vs && Vs.world ? Vs.world.day : null, p: [] };
    for (const p of Z.players.values()) if (!p.isNpc) row.p.push([p.name, Math.round(p.x), Math.round(p.y), +(+p.hunger || 0).toFixed(1), +(+p.thirst || 0).toFixed(1), +(+p.hp || 0).toFixed(1), p._fish ? p._fish.state : null]);
    if (row.p.length) fs.appendFileSync(path.join(OUT, 'snaps.jsonl'), JSON.stringify(row) + '\n');
  };
  setInterval(() => { try { if (!done) targets(); snap(); } catch (e) { fs.appendFileSync(path.join(OUT, 'hook.err'), String(e && e.stack) + '\n'); } }, 10000).unref();
}
