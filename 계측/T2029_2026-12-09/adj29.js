// T2029 — 무리터 이웃 표(외딴 무리터 = 맞닿은 이웃 0): node adj29.js <w.db> — 몸 표를 정본 load 로 되읽어 _adjBuild 답(h.adj)을 센다(판 0)
const Database = require('better-sqlite3'), path = require('path');
const db = new Database(process.argv[2], { readonly: true });
const hab = db.prepare("SELECT vid, data FROM t1331_hab WHERE zone='hanbando' ORDER BY rowid").all().map((r) => [isNaN(+r.vid) ? r.vid : +r.vid, r.data]);
const body = db.prepare("SELECT * FROM t1331_body WHERE zone='hanbando'").all();
const BB = require(path.join(__dirname, '../../server/beast-body.js'));
const B = BB.create({ L_GAMEMAX: 100, L_GAMER: 0.002, huntTake: () => 0, scale: 5000 });
B.load([], hab, null);
B.homeAt(0, 0);   // _adjBuild
const vn = {}; for (const r of db.prepare('SELECT id, name FROM villages').all()) vn[r.id] = r.name;
let iso = [], rows = [];
for (const [v, h] of B.W.hab) { const nb = (h.adj || []).map((a) => a[0]); rows.push([v, vn[v] || v, h.set.size, nb.length]); if (!h.set.size) continue; if (!nb.length) iso.push(vn[v] || v); }
console.log(JSON.stringify({ habs: B.W.hab.size, withCells: rows.filter((r) => r[2] > 0).length, isolated: iso.length, iso, deg: rows.map((r) => r[3]).sort((a, b) => a - b), bodyRows: body.length }));
// 외딴 무리터에서 가장 가까운 남의 서식 칸까지(칸 = 1 m · 32 px) — 고증 흩어지는 거리(수 km)와 견줌
{
  const G = 64, grid = new Map();
  for (const [v, h] of B.W.hab) for (const k of h.set) { const x = BB.create ? (k / 65536 | 0) : 0, y = k % 65536, g = (x / G | 0) * 4096 + (y / G | 0); let a = grid.get(g); if (!a) grid.set(g, a = []); a.push([x, y, v]); }
  const out = [];
  for (const [v, h] of B.W.hab) {
    if (!h.set.size || (h.adj && h.adj.length)) continue;
    let best = Infinity;
    const cells = [...h.set]; const step = Math.max(1, Math.floor(cells.length / 400));
    for (let i = 0; i < cells.length; i += step) {
      const x = cells[i] / 65536 | 0, y = cells[i] % 65536, gx = x / G | 0, gy = y / G | 0;
      for (let r = 0; r < 80 && r * G < best + G; r++) for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const a = grid.get((gx + dx) * 4096 + gy + dy); if (!a) continue;
        for (const c of a) if (c[2] !== v) { const d = Math.hypot(c[0] - x, c[1] - y); if (d < best) best = d; }
      }
    }
    out.push([vn[v] || v, Math.round(best)]);
  }
  out.sort((a, b) => a[1] - b[1]);
  console.log(JSON.stringify(out));
}
