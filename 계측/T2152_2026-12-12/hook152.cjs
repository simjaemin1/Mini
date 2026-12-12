// (@regress 없음 · T2152 관찰기 · 제품 무변) 존 프로세스 프리로드 — 낚시 자리 찾기 + 30초마다 마을 어부 · 어장 칸 표
//   env: T2152_OUT(폴더) · T2152_VILS(마을 이름 쉼표) · T2152_R(찾는 반경 셀 · 기본 45)
const Module = require('module'), _c = Module.prototype._compile, fs = require('fs'), path = require('path');
const OUT = process.env.T2152_OUT; if (OUT) fs.mkdirSync(OUT, { recursive: true });
Module.prototype._compile = function (content, filename) {
  if (OUT && /server\/zone\.js$/.test(filename)) content += `\n;global.__z152 = { F: Fishing, SV: SimVillages, isW: isWaterTileLocal, terr: _terrain, ZID: ZONE_ID, sea: _fishSea, players, st: () => (typeof _t2152Stat !== 'undefined' ? _t2152Stat : null) };\n`;
  if (OUT && /server\/villages\.js$/.test(filename)) content += `\n;global.__v152 = () => state;\n`;
  return _c.call(this, content, filename);
};
if (OUT) {
  const VILS = (process.env.T2152_VILS || '').split(',').filter(Boolean), R = +(process.env.T2152_R || 45);
  let spots = null; const snapF = path.join(OUT, 'snaps.jsonl');
  const tick = () => {
    const Z = global.__z152, Vs = global.__v152 && global.__v152(); if (!Z || !Vs || !Vs.villages || !Vs.villages.length) return;
    const F = Z.F;
    if (!spots) {
      spots = {};
      for (const v of Vs.villages) {
        if (VILS.length && !VILS.includes(v.name)) continue;
        const best = {};
        for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
          const cx = v.ccx + dx, cy = v.ccy + dy, px = cx * 32 + 16, py = cy * 32 + 16;
          if (!Z.isW(px, py)) continue;
          const sp = F.spotAt(Z.terr, Z.ZID, px, py, Z.sea()); if (!sp.water) continue;
          const kind = sp.kind === 'mouth' ? 'river' : sp.kind, d = Math.hypot(dx, dy);
          if (best[kind] && best[kind].d <= d) continue;
          let st = null; for (const [ex, ey] of [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const qx = px + ex * 32, qy = py + ey * 32; if (!Z.isW(qx, qy)) { const dd = Math.hypot(qx / 32 - v.ccx, qy / 32 - v.ccy); if (!st || dd < st.dd) st = { x: qx, y: qy, dd }; } }
          if (!st) continue;
          best[kind] = { d: +d.toFixed(1), wx: px, wy: py, sx: st.x, sy: st.y, spot: sp.spot || null };
        }
        spots[v.name] = { vid: v.id, ccx: v.ccx, ccy: v.ccy, water: v.econ && v.econ.land && v.econ.land.water, fisher: v.econ && v.econ.counts && v.econ.counts.fisher, kinds: best };
      }
      fs.writeFileSync(path.join(OUT, 'spots.json'), JSON.stringify(spots, null, 1));
    }
    const now = Date.now(), row = { t: now, day: Vs.world ? Vs.world.day : null, cells: F.fishCells.size, st: Z.st(), v: {}, s: {}, p: [] };
    for (const v of Vs.villages) {
      if (!spots[v.name]) continue; const e = v.econ || {}, L = e.land || {};
      row.v[v.name] = { N: (e.npcs || []).length, fisher: (e.counts || {}).fisher || 0, water: L.water, tq: e._toolQ, fs: L.fishSustain, fb: L._fishBase, raw: e._fishRawLast, out: e._fishOutLast, prod: e.dailyProductionBuf ? e.dailyProductionBuf.fish : null, fishSt: e.storage ? e.storage.fish : null };
      for (const [k, s] of Object.entries(spots[v.name].kinds)) row.s[v.name + ':' + k] = +F.stockRatioAt(Math.floor(s.wx / 32), Math.floor(s.wy / 32), now).toFixed(4);
    }
    for (const p of Z.players.values()) if (!p.isNpc) row.p.push([p.name, Math.round(p.x), Math.round(p.y), p._fish ? p._fish.state : null]);
    fs.appendFileSync(snapF, JSON.stringify(row) + '\n');
  };
  // 봇 배·목 채움(T2152_FEED=1 · 게임 사흘 판에서 봇이 굶주림 · 목마름으로 쓰러져 쉼터로 옮겨지던 것 — 낚시 재기 밖의 일)
  if (process.env.T2152_FEED === '1') setInterval(() => { try { const Z = global.__z152; if (Z) for (const p of Z.players.values()) if (!p.isNpc) { p.hunger = 100; p.thirst = 100; } } catch (e) {} }, 20000).unref();
  setInterval(() => { try { tick(); } catch (e) { fs.appendFileSync(path.join(OUT, 'hook.err'), String(e && e.stack) + '\n'); } }, 30000).unref();
}
