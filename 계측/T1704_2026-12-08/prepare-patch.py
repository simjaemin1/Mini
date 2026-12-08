# Generate an INACTIVE patch; never write products while frozen boards run.
from pathlib import Path
import difflib,subprocess
root=Path(__file__).resolve().parents[2]
changes={}
def load(n):
 source=subprocess.check_output(['git','show','aa329657bbbb023e537d87c9cde3fdc81d5942dd:'+n],cwd=root,text=True);changes[n]=[source,source]
def replace(n,a,b):
 old,new=changes[n];assert new.count(a)==1,(n,a,new.count(a));changes[n]=[old,new.replace(a,b)]
v='server/villages.js';d='server/zone-local-db.js';load(v);load(d)
replace(v,"const LIFE_ON =", "// [T1704] Default OFF: retire clearing work as soon as its cell is farmland.\nconst T1704_CLEAR_ONCE = process.env.T1704_CLEAR_ONCE === '1';\nconst LIFE_ON =")
replace(v,'function _lifeDropTask(vil, npc) {', '''// A daily ledger completion can beat a body still walking to the same cell.
function _t1704DropClear(vil, npc) {
  const t = npc._lifeTask;
  if (!t || t.k !== 'clear') return;
  _t1323Touch(npc);   // Wake deferred movement state before changing its task/target.
  _lifeDropTask(vil, npc);
  npc._workT = null;
  if (npc.targetX === t.px && npc.targetY === t.py) {
    npc.targetX = npc.x; npc.targetY = npc.y; npc.gatherTarget = null;
  }
}
function _t1704RetireCell(vil, cx, cy, actor) {
  for (const pid of vil.npcPids || []) {
    const npc = state.deps.players.get(pid), t = npc && npc._lifeTask;
    if (npc !== actor && t && t.k === 'clear' && t.cx === cx && t.cy === cy) _t1704DropClear(vil, npc);
  }
}
// Restore may contain old duplicate rows and a task already completed by the ledger.
// Keep existing Set order/identity; SQLite's earliest farm row owns the cell type.
function _t1704RestoreClear(vil) {
  const farms = vil._farmSet, dry = new Set();
  if (!(farms instanceof Set) || !(vil._drySet instanceof Set)) return;
  state.db.eachVillageCell(vil.dbId, 'farm', (cx, cy, type) => {
    const k = cx + ',' + cy; if (farms.has(k) && type === 'dryfield') dry.add(k);
  });
  let changed = false;
  for (const k of vil._drySet) if (!dry.has(k)) { vil._drySet.delete(k); changed = true; }
  for (const k of dry) if (!vil._drySet.has(k)) { vil._drySet.add(k); changed = true; }
  if (vil._farmN !== farms.size - dry.size) changed = true;
  if (changed) { vil._farmN = farms.size - dry.size; vil._farmArr = null; _t1628RecountCells(vil); _fieldBridge(vil); t1399Bump(vil); }
  for (const pid of vil.npcPids || []) {
    const npc = state.deps.players.get(pid), t = npc && npc._lifeTask;
    if (t && t.k === 'clear' && farms.has(t.cx + ',' + t.cy)) _t1704DropClear(vil, npc);
  }
}
function _lifeDropTask(vil, npc) {''')
replace(v,'for (const vil of state.villages) { _t1608Recount(vil); _t1628RecountCells(vil); }\n  _t740Stat.restored = R;', 'for (const vil of state.villages) { if (T1704_CLEAR_ONCE) _t1704RestoreClear(vil); _t1608Recount(vil); _t1628RecountCells(vil); }\n  _t740Stat.restored = R;')
replace(v,'  _t747Stat.restored = R;', "  if (T1704_CLEAR_ONCE) for (const vil of state.villages) for (const pid of vil.npcPids || []) {\n    const npc = state.deps.players.get(pid), t = npc && npc._lifeTask;\n    if (t && t.k === 'clear' && vil._farmSet.has(t.cx + ',' + t.cy)) _t1704DropClear(vil, npc);\n  }\n  _t747Stat.restored = R;")
replace(v,'  if (!vil || !vil._terrSet || !vil._terrSet.size) return false;\n  _lifeVL();','  if (!vil || !vil._terrSet || !vil._terrSet.size) return false;\n  if (T1704_CLEAR_ONCE && npc._lifeTask && npc._lifeTask.k === \'clear\' && vil._farmSet.has(npc._lifeTask.cx + \',\' + npc._lifeTask.cy)) _t1704DropClear(vil, npc);\n  _lifeVL();')
replace(v,"_lifeLiveFarmTile(vil, t.cx, t.cy, t.f === '밭' ? 'dryfield' : 'farmland');", "_lifeLiveFarmTile(vil, t.cx, t.cy, t.f === '밭' ? 'dryfield' : 'farmland', npc);")
replace(v,'function _lifeLiveFarmTile(vil, cx, cy, type) {','''function _lifeLiveFarmTile(vil, cx, cy, type, actor) {
  if (T1704_CLEAR_ONCE && (vil._farmSet.has(cx + ',' + cy) || state.db.getVillageFarmCell(vil.dbId, cx, cy))) {
    _t1704RetireCell(vil, cx, cy, actor);
    return;
  }''')
replace(v,'  const bo = { id: `vb${rowid}`, dbId: null, sim: true, type: \'farmland\',',"  if (T1704_CLEAR_ONCE) _t1704RetireCell(vil, cx, cy, actor);\n  const bo = { id: `vb${rowid}`, dbId: null, sim: true, type: 'farmland',")
replace(d,'const db = new DatabaseSync(DB_PATH);',"const T1704_CLEAR_ONCE = process.env.T1704_CLEAR_ONCE === '1';\nconst db = new DatabaseSync(DB_PATH);")
replace(d,'function insertVillageBuilding(b) {','''// No migration: old rows remain intact. Read the earliest farm row for each cell.
let _t1704FarmCell;
function getVillageFarmCell(villageId, cx, cy) {
  if (!_t1704FarmCell) _t1704FarmCell = db.prepare("SELECT * FROM village_buildings WHERE village_id = ? AND cx = ? AND cy = ? AND type IN ('farmland','dryfield') ORDER BY id LIMIT 1");
  return _t1704FarmCell.get(villageId, cx | 0, cy | 0);
}
function _t1704FarmRows(rows) {
  const first = new Map();
  for (const r of rows) if (r.type === 'farmland' || r.type === 'dryfield') {
    const k = r.village_id + ':' + r.cx + ',' + r.cy, old = first.get(k);
    if (!old || r.id < old.id) first.set(k, r);
  }
  return rows.filter(r => (r.type !== 'farmland' && r.type !== 'dryfield') || first.get(r.village_id + ':' + r.cx + ',' + r.cy) === r);
}
function insertVillageBuilding(b) {
  if (T1704_CLEAR_ONCE && (b.type === 'farmland' || b.type === 'dryfield')) {
    const old = getVillageFarmCell(b.village_id, b.cx, b.cy);
    if (old) return old.id;
  }''')
replace(d,'function getVillageBuildings(villageId) { return stmtGetVillageBuildings.all(villageId); }','function getVillageBuildings(villageId) { const rows = stmtGetVillageBuildings.all(villageId); return T1704_CLEAR_ONCE ? _t1704FarmRows(rows) : rows; }')
replace(d,"  for (const r of st.iterate(villageId)) { if (Array.isArray(r)) fn(r[0], r[1], r[2]); else fn(r.cx, r.cy, r.type); }",'''  if (T1704_CLEAR_ONCE && (kind === 'farm' || kind === 'other')) {
    const seen = new Set();
    for (const r of st.iterate(villageId)) {
      const arr = Array.isArray(r), other = kind === 'other';
      const type = arr ? r[other ? 0 : 2] : r.type, cx = arr ? r[other ? 1 : 0] : r.cx, cy = arr ? r[other ? 2 : 1] : r.cy;
      if (type === 'farmland' || type === 'dryfield') { const k = cx + ',' + cy; if (seen.has(k)) continue; seen.add(k); }
      if (arr) fn(r[0], r[1], r[2]); else fn(r.cx, r.cy, r.type);
    }
    return;
  }
  for (const r of st.iterate(villageId)) { if (Array.isArray(r)) fn(r[0], r[1], r[2]); else fn(r.cx, r.cy, r.type); }''')
replace(d,'function getVillageFarmInCellRect(cx0, cx1, cy0, cy1) { return stmtGetVillageFarmInCellRect.all(cx0, cx1, cy0, cy1); }','function getVillageFarmInCellRect(cx0, cx1, cy0, cy1) { const rows = stmtGetVillageFarmInCellRect.all(cx0, cx1, cy0, cy1); return T1704_CLEAR_ONCE ? _t1704FarmRows(rows) : rows; }')
replace(d,'  db, walTick, walPerf,', '  getVillageFarmCell,\n  db, walTick, walPerf,')
p=''.join(''.join(difflib.unified_diff(a.splitlines(True),b.splitlines(True),fromfile='a/'+n,tofile='b/'+n)) for n,(a,b) in changes.items())
(root/'계측/T1704_2026-12-08/clear-once.patch').write_text(p)
print('inactive patch bytes',len(p.encode()))
