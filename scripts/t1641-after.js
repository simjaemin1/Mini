// (@regress 없음 — 표 스크립트 · 제품 무접촉 · T1641 할 일 5) 켬 판(T1641_LEAVE_MBMC=1)과 끔 판(표-먼저의 세 판)의 같은 쪽 값을 낸다
// 쓰는 법: node scripts/t1641-after.js <끔 srv 뿌리> <켬 srv 뿌리> <내보낼 JSON>
'use strict';
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const [OFF, ON, OUTF] = [process.argv[2] || '/root/t1641runs/srv', process.argv[3] || '/root/t1641k/srv', process.argv[4] || '/tmp/t1641-after.json'];
const RUNS = [
  { tag: 'new-1020-on-base', seed: 1020, starve: ['농촌10', '농촌15', '농촌20'] },
  { tag: 'new-42-on-v02', seed: 42, starve: ['농촌6', '농촌9', '농촌18'] },
  { tag: 'old-1020-on-v02', seed: 1020, starve: ['농촌14'] },
];
const CROWD = ['어촌2', '임업2'];
const gz = (f) => JSON.parse(zlib.gunzipSync(fs.readFileSync(f)));
function load(root, tag, seed) {
  const J = gz(path.join(root, tag, 'probe.json.gz')), ci = Object.fromEntries(J.cols.map((c, i) => [c, i]));
  const rows = J.rows.map((r) => { const o = {}; for (const c of J.cols) o[c] = r[ci[c]]; o.name = J.names[o.v]; return o; });
  let road = null; const rf = path.join(root, tag, 'road.json.gz'); if (fs.existsSync(rf)) road = gz(rf);
  const run = JSON.parse(fs.readFileSync(path.join(root, tag, `run-${seed}.json`), 'utf8'));
  return { rows, road, run };
}
const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
function one(root, spec) {
  const { rows, road, run } = load(root, spec.tag, spec.seed);
  const by = (names) => rows.filter((r) => names.includes(r.name));
  const S = by(spec.starve), C = by(CROWD);
  // 길 장부(켬 판만) — 떠난 줄(n) · 닿음 · 길에서 죽음
  let rd = null;
  if (road) {
    const from = road.filter((r) => spec.starve.includes(r.from));
    rd = { rows: from.length, n: sum(from, (r) => r.n || 0), arrived: sum(from, (r) => r.arrived || 0), dead: sum(from, (r) => r.dead || 0), to: [...new Set(from.map((r) => r.to))],
      all: { n: sum(road, (r) => r.n || 0), arrived: sum(road, (r) => r.arrived || 0), dead: sum(road, (r) => r.dead || 0) },
      winterShare: null };
  }
  const bl = (rs) => rs.filter((r) => (r.born || 0) > 0 && (r.out || 0) > 0).length;
  const vill = new Map(); for (const r of rows) { if (!vill.has(r.name)) vill.set(r.name, []); vill.get(r.name).push(r); }
  for (const a of vill.values()) a.sort((x, y) => x.d - y.d);
  // 출생이 멎은 자리 vs 떠남 시작: 떠난 적 있는 마을 가운데, 첫 떠남 날(포함) 앞 3날 · 그날 · 뒤 3날에 출생 0 인 마을 = 앞(앞서 멎음)
  let leavers = 0, stopFirst = 0; const lv = [];
  for (const [nm, a] of vill) {
    const f = a.find((r) => (r.out || 0) > 0); if (!f) continue; leavers++;
    const w = a.filter((r) => r.d >= f.d - 3 && r.d <= f.d + 3), nb = sum(w, (r) => r.born || 0);
    if (nb === 0) stopFirst++; lv.push({ nm, d: f.d, nb, N: f.N });
  }
  // 세계 떠남이 어느 날에 몰리나 — 날별 합 · 그 마을이 그날 "굶는 몫"(곳간 + 흐름이 한 사람 하루치 미만)인가
  const byDay = new Map(); let famOut = 0, totOut = 0, outAny = 0;
  for (const r of rows) {
    const o = r.out || 0; if (!o) continue; totOut += o; byDay.set(r.d, (byDay.get(r.d) || 0) + o);
    const need = Math.max(1, r.nd || 30), share = (r.N > 0) ? ((r.fe || 0) / need + (r.prod || 0) + (r.imp || 0)) / (r.N * 1) : 1;   // 단위: fe·prod 는 식량등가 · N × 하루치로 나눈다(아래 DAILY 로 맞춤)
    r._share = share;
  }
  const days = [...byDay.entries()].sort((a, b) => b[1] - a[1]); const topN = Math.max(1, Math.round(400 * 0.1));
  const top10 = sum(days.slice(0, topN), (x) => x[1]);
  const fdd = (rs) => sum(rs, (r) => r.fdd || 0), outS = (rs) => sum(rs, (r) => r.out || 0);
  const recv = rd ? new Set(rd.to) : null;
  return { tag: spec.tag, S: { pop0: null, fdd: fdd(S), out: outS(S), fdel: sum(S, (r) => r.fdel || 0), bornLeave: bl(S) }, C: { out: outS(C), fdd: fdd(C), bornLeave: bl(C) },
    world: { out: totOut, outDays: days.length, top10pct: top10, topDays: days.slice(0, 5), fdel: sum(rows, (r) => r.fdel || 0), fdd: fdd(rows), born: sum(rows, (r) => r.born || 0), bornLeave: bl(rows), vilDaysBL: bl(rows),
      leavers, stopFirst, empty: run.empty, firstEmpty: run.firstEmpty, pop: run.eight && run.eight.pop, bodyExit: run.bodyExit && { arrive: run.bodyExit.arrive, move: run.bodyExit.walk && run.bodyExit.walk.move, died: run.bodyExit.died } },
    road: rd, recvFdd: recv ? [...recv].map((n) => [n, sum(vill.get(n) || [], (r) => r.fdd || 0)]) : null, byDay: [...byDay.entries()].sort((a, b) => a[0] - b[0]) };
}
const out = { off: {}, on: {} };
for (const s of RUNS) { out.off[s.tag] = one(OFF, s); if (fs.existsSync(path.join(ON, s.tag, 'probe.json.gz'))) out.on[s.tag] = one(ON, s); }
// 받은 마을 굶어 죽음 — 켬 판의 받는 마을 집합을 끔 판의 같은 마을들에 대 본다
for (const s of RUNS) {
  const on = out.on[s.tag]; if (!on || !on.recvFdd) continue;
  const names = on.recvFdd.map((x) => x[0]), off = load(OFF, s.tag, s.seed).rows;
  on.recvCmp = { names, on: sum(on.recvFdd, (x) => x[1]), off: sum(off.filter((r) => names.includes(r.name)), (r) => r.fdd || 0) };
}
fs.writeFileSync(OUTF, JSON.stringify(out, null, 1));
for (const s of RUNS) {
  const a = out.off[s.tag], b = out.on[s.tag];
  console.log(s.tag, '끔', JSON.stringify({ Sfdd: a.S.fdd, Sout: a.S.out, Cout: a.C.out, bl: a.world.bornLeave, fdel: a.world.fdel, lead: a.world.stopFirst + '/' + a.world.leavers, empty: a.world.empty, pop: a.world.pop, out: a.world.out }));
  if (b) console.log(s.tag, '켬', JSON.stringify({ Sfdd: b.S.fdd, Sout: b.S.out, road: b.road && { n: b.road.n, a: b.road.arrived, d: b.road.dead }, Cout: b.C.out, bl: b.world.bornLeave, fdel: b.world.fdel, lead: b.world.stopFirst + '/' + b.world.leavers, empty: b.world.empty, pop: b.world.pop, out: b.world.out, recv: b.recvCmp }));
}
