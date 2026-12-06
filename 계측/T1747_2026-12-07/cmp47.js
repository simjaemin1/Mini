// T1747 ① 대조 — 한 번에 돈 판(c) ↔ 끊어 이은 판(L)의 날 줄(t1655 days.jsonl: 마을마다 [id, 사람, econ 농부, 곳간 fe, 죽음, 굶어 죽음, 늙어 죽음, 떠남, 출생(관찰기 셈), 밭 칸]).
// 출생 칸은 관찰기가 세는 것이라 마디마다 0 에서 다시 — 날마다 늘어난 몫으로 견주고 마디 첫날은 뺀다. node cmp47.js <c obs> <L obs> [끝날] [끊는 날 …]
const fs = require('fs');
const [CD, LD, ENDS, ...CUT] = process.argv.slice(2), END = +(ENDS || 120), CUTS = new Set(CUT.map(Number).map((d) => d + 1));
const rd = (f) => { const m = new Map(); for (const l of fs.readFileSync(f, 'utf8').trim().split('\n')) { try { const o = JSON.parse(l); m.set(o.day, new Map(o.rows.map((r) => [r[0], r]))); } catch (e) {} } return m; };
const C = rd(CD + '/t1655-c-1020.days.jsonl'), L = rd(LD + '/t1655-L-1020.days.jsonl');
let n = 0, first = null, diff = 0, bd = 0;
const COLS = ['id', '사람', 'econ 농부', '곳간 fe', '죽음', '굶어 죽음', '늙어 죽음', '떠남', '출생', '밭 칸'];
for (let d = 1; d <= END; d++) { const a = C.get(d), b = L.get(d); if (!a || !b) continue; n++; let dd = false;
  for (const [v, r] of a) { const q = b.get(v); if (!q) { dd = true; continue; }
    for (const i of [1, 2, 3, 4, 5, 6, 7, 9]) if (r[i] !== q[i]) { dd = true; if (!first) first = { day: d, v, col: COLS[i], c: r[i], L: q[i] }; }
    if (!CUTS.has(d)) { const ra = r[8] - (((C.get(d - 1) || new Map()).get(v) || [])[8] || 0), qa = q[8] - (((L.get(d - 1) || new Map()).get(v) || [])[8] || 0); if (d > 1 && ra !== qa) bd++; } }
  if (a.size !== b.size) dd = true; if (dd) diff++; }
console.log(JSON.stringify({ compared: n, diffDays: diff, first, birthDeltaDiff: bd }));
