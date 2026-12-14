// T1951 표: 팔마다 날 72 · 73(온 날 · 날 71 은 뜬 뒤 반날) — 날 마감 멈춤(원자 저장 든 틱의 합) · 가장 긴 틱 · 원자 저장 수 · 한 번 ms · 메타 MB · 사람
const fs = require('fs'); const R = '/home/user/t1951/';
const arms = process.argv.slice(2);
const med = (a) => { const b = a.slice().sort((x, y) => x - y); return b.length ? (b.length % 2 ? b[b.length >> 1] : (b[b.length / 2 - 1] + b[b.length / 2]) / 2) : null; };
const out = [];
for (const a of arms) {
  const L = fs.readFileSync(R + a + '.obs.jsonl', 'utf8').trim().split('\n').map(JSON.parse).filter((x) => x.d != null && x.why === 'day');
  const rows = L.map((x) => { const st = x.big.filter((b) => b[2] > 0); const svr = x.sv.filter((s) => s[4]);
    return { d: x.d, stop: st.reduce((s, b) => s + b[0], 0), stopN: st.length, max: x.maxMs, maxPh: x.maxPh, nSave: svr.length, oneMs: svr.map((s) => s[0] + s[1] + s[2]), meta: svr.map((s) => s[3] / 1e6), parts: svr.map((s) => [s[0], s[1], s[2]]), pop: x.pop, car: x.car, sumS: x.sumS }; });
  const full = rows.filter((r) => r.d >= 72);
  out.push({ arm: a, days: rows.map((r) => ({ d: r.d, stop: r.stop, stopTicks: r.stopN, max: Math.round(r.max), maxPh: r.maxPh, nSave: r.nSave, oneMs: r.oneMs.map(Math.round), metaMB: r.meta.map((m) => +m.toFixed(1)), parts: r.parts, pop: r.pop, car: r.car, sumS: r.sumS })),
    full: { stopMed: med(full.map((r) => r.stop)), stopMax: Math.max(...full.map((r) => r.stop)), maxTick: Math.max(...full.map((r) => r.max)) | 0,
      oneMsMed: med(full.flatMap((r) => r.oneMs)) | 0, metaMed: +med(full.flatMap((r) => r.meta)).toFixed(1), savesPerDay: full.map((r) => r.nSave), pop: rows.map((r) => r.pop), sumS: full.map((r) => r.sumS) } });
}
for (const o of out) console.log(o.arm.padEnd(8), JSON.stringify(o.full));
if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify(out, null, 1));
