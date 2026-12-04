'use strict';
// NPC structures are regenerated at boot. An unfinished village house is an
// existing logical entity: keep its row/id while its housesite cell exists.
// Older saves have no site.bo; only those use the stable oldest-row fallback.
function wipeNpcBuildings(db) {
  const rows = db.prepare(`SELECT b.id,b.owner_id,b.x,b.y,b.data,vb.cx,vb.cy,v.id AS vid,v.econ_state
    FROM buildings b JOIN village_buildings vb
      ON vb.type='housesite' AND b.owner_id='npc_simvil_' || vb.village_id
      AND b.x=(vb.cx-2.5)*32 AND b.y=(vb.cy-3.5)*32
    JOIN villages v ON v.id=vb.village_id
    WHERE b.type='hut_site' ORDER BY b.id`).all();
  const groups = new Map();
  for (const r of rows) {
    let data; try { data = JSON.parse(r.data); } catch (e) { continue; }
    if (!data || data.psite || !Number.isFinite(data.stage)) continue;
    const k = r.vid + ':' + r.cx + ':' + r.cy;
    if (!groups.has(k)) groups.set(k, []);
    if (!groups.get(k).some((x) => x.id === r.id)) groups.get(k).push(r);
  }
  const keep = [];
  for (const rs of groups.values()) {
    const r = rs[0]; let saved = null;
    try { saved = JSON.parse(r.econ_state)._t740Side?.site; } catch (e) {}
    const ref = saved && saved.cx === r.cx && saved.cy === r.cy && Number.isFinite(saved.bo) ? saved.bo : null;
    const chosen = ref == null ? r : rs.find((x) => x.id === ref);
    if (chosen) keep.push(chosen.id);
  }
  const where = keep.length ? ' AND id NOT IN (' + keep.map(() => '?').join(',') + ')' : '';
  return db.prepare("DELETE FROM buildings WHERE owner_id LIKE 'npc_%'" + where).run(...keep);
}
module.exports = { wipeNpcBuildings };
