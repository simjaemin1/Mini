// T2044 덧붙임 — 첫 의뢰: 뜬 세계(live-d100b)에서 새 손님이 도착 자리에서 걸어 낼 수 있는 게시판 의뢰. 읽기만(고침 0) · 서버 안 띄움.
// 쓰는 법: node first-request.js <w.db 읽기 사본> — 의뢰 = village_requests(filled<qty) · 새 사람 품목 = wood(나무) · stone(바위) · herb(풀) 만(맨손·조잡한 도구 — 광석·가죽은 아님)
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const { DatabaseSync } = require('node:sqlite');
const { ZONES } = require(path.join(ROOT, 'server', 'zone-config'));
const CH = require(path.join(ROOT, 'server', 'chunk.js'));
const Z = ZONES.hanbando, CS = CH.CHUNK_SIZE, SPD = 64;   // 걸음 px/초(존 `MOVE_SPEED`)
const db = new DatabaseSync(process.argv[2]);
const VN = ['임업3', '농촌5', '농촌17'];
const SRC = { wood: ['tree'], stone: ['rock'], herb: ['herb'] };
const log = console.log; console.log = () => {};
const out = [];
for (const name of VN) {
  const v = db.prepare('select id,name,cx,cy,population from villages where name=?').get(name);
  const a = JSON.parse(db.prepare('select a from onboarding_arrival where vid=?').get(v.id).a);
  const reqs = db.prepare('select item,qty,filled,rew_item,rew_qty,day from village_requests where vid=? and filled<qty').all(v.id).map((r) => ({ ...r }));
  const R = { v: v.name, vid: v.id, pop: v.population, arrive: [a.x, a.y], board: [a.centerX, a.centerY], boardWalkSec: Math.round(Math.hypot(a.x - a.centerX, a.y - a.centerY) / SPD), reqs: [] };
  const [c0x, c0y] = [Math.floor(a.x / CS), Math.floor(a.y / CS)];
  const res = [];
  for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 3; dy++) { const cx = c0x + dx, cy = c0y + dy; if (cx < 0 || cy < 0) continue; try { for (const r of CH.generateChunkResources('hanbando', Z.biome, cx, cy, CS, new Set(), 100) || []) res.push(r); } catch (e) {} }
  for (const q of reqs) {
    const types = SRC[q.item]; const row = { item: q.item, qty: q.qty, rew: q.rew_item + '×' + q.rew_qty, day: q.day, newbie: !!types };
    if (types) { const ds = res.filter((r) => types.includes(r.type)).map((r) => Math.hypot(r.x - a.x, r.y - a.y)).sort((x, y) => x - y); row.srcWithin600s = ds.filter((d) => d / SPD <= 600).length; row.nearestSec = ds.length ? Math.round(ds[0] / SPD) : null; row.nearestPx = ds.length ? Math.round(ds[0]) : null; }
    R.reqs.push(row);
  }
  out.push(R);
}
console.log = log; console.log(JSON.stringify(out, null, 1));
