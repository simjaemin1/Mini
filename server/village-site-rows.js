'use strict';
// NPC structures are regenerated at boot. An unfinished village house is an
// existing logical entity: keep its row/id while its housesite cell exists.
// Older saves have no site.bo; only those use the stable oldest-row fallback.
function _t1608SiteIds(db) {
  const rows = db.prepare(`SELECT site.id,site.owner_id,site.x,site.y,site.data,vb.cx,vb.cy,v.id AS vid,v.econ_state
    FROM buildings site JOIN village_buildings vb
      ON vb.type='housesite' AND site.owner_id='npc_simvil_' || vb.village_id
      AND site.x=(vb.cx-2.5)*32 AND site.y=(vb.cy-3.5)*32
    JOIN villages v ON v.id=vb.village_id
    WHERE site.type='hut_site' ORDER BY site.id`).all();
  const groups = new Map();
  for (const r of rows) {
    let data; try { data = JSON.parse(r.data); } catch (e) { continue; }
    if (!data || data.psite || (data.floor != null && data.floor !== 0) || !Number.isFinite(data.stage)) continue;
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
  return keep;
}
function wipeNpcBuildings(db) {
  const keep = _t1608SiteIds(db);
  const where = keep.length ? ' AND id NOT IN (' + keep.map(() => '?').join(',') + ')' : '';
  return db.prepare("DELETE FROM buildings WHERE owner_id LIKE 'npc_%'" + where).run(...keep);
}
module.exports = { wipeNpcBuildings };

// Only identity is inherited. The normal boot generator remains authoritative
// for row data/name/created_at: this does not restore old damage/HP or change
// the existing regeneration order. This map exists only during boot.
function identity(row) {
  let d; try { d = typeof row.data === 'string' ? JSON.parse(row.data) : row.data; } catch (e) { d = null; }
  d = d || {};
  return JSON.stringify([row.type,row.owner_id,row.x,row.y,
    d.floor || 0,d.side || null,d.psite || null,d.bld || null,d.hut || null,
    d.shelter || null,d.gran || null,d.den || null]);
}
function beginNpcRebuild(host, onRemove) {
  const db = host.db;
  // The three existing public reset chests are rebuilt just below village boot.
  // Remember their identities too; only the normal chest generator can consume
  // them, and unused rows are discarded before gameplay starts.
  const before = db.prepare("SELECT * FROM buildings WHERE owner_id LIKE 'npc_%' OR (type='chest' AND owner_id='public') ORDER BY id").all();
  const wiped = wipeNpcBuildings(db);
  const kept = new Set(db.prepare("SELECT id FROM buildings WHERE owner_id LIKE 'npc_%'").all().map((r) => r.id));
  const buckets = new Map();
  for (const row of before) if (!kept.has(row.id)) {
    const k = identity(row); if (!buckets.has(k)) buckets.set(k, []); buckets.get(k).push(row.id);
  }
  const original = host.insertBuilding;
  const stat = { changes: wiped.changes, reused: 0, fresh: 0, unused: 0, staleSites: [] };
  const insert = function (b) {
    if ((typeof b.owner_id === 'string' && /^npc_/.test(b.owner_id)) || (b.type === 'chest' && b.owner_id === 'public')) {
      const ids = buckets.get(identity(b));
      if (ids && ids.length) { const id = ids.shift(); stat.reused++; return original.call(this, b, id); }
      stat.fresh++;
    }
    return original.call(this, b);
  };
  host.insertBuilding = insert;
  return { changes: wiped.changes, finish() {
    if (host.insertBuilding === insert) host.insertBuilding = original;
    stat.unused = [...buckets.values()].reduce((n, ids) => n + ids.length, 0);
    // Land repair can move/delete a housesite during village boot. Revalidate
    // only the initially preserved ids; never sweep newly generated entities.
    const valid = new Set(_t1608SiteIds(db));
    for (const id of kept) if (!valid.has(id)) {
      const r = db.prepare("DELETE FROM buildings WHERE id=? AND type='hut_site' AND owner_id LIKE 'npc_%'").run(id);
      if (r.changes) { stat.staleSites.push(id); if (onRemove) onRemove(id); }
    }
    buckets.clear(); return stat;
  } };
}
module.exports.beginNpcRebuild = beginNpcRebuild;
