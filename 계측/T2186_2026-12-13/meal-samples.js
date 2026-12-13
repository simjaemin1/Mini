// T2186: 실제 시계 판(r3)에서 쓰러짐 알림 시각 ±(−3초, +1초) 안의 CPU 표본(1 ms) 가운데 `_villageMeal` 을 품은 것을 세고 그 안의 함수(일지 · 원자 저장 · 행 쓰기)를 가른다
// node meal-samples.js <판 폴더(/root/t2103/r3)>
const fs = require('fs'), D = process.argv[2];
const clock = JSON.parse(fs.readFileSync(D + '/clock.json')), b = JSON.parse(fs.readFileSync(D + '/bot.json'));
const pf = fs.readdirSync(D + '/prof').find((f) => f.includes('.' + clock.pid + '.0.')), P = JSON.parse(fs.readFileSync(D + '/prof/' + pf));
const off = clock.a.d - clock.a.hr / 1000, by = new Map(), par = new Map();
for (const n of P.nodes) by.set(n.id, n); for (const n of P.nodes) for (const c of n.children || []) par.set(c, n.id);
const N = P.samples.length, ts = new Float64Array(N); { let t = P.startTime; for (let i = 0; i < N; i++) { t += P.timeDeltas[i]; ts[i] = off + t / 1000; } }
const has = (id, re) => { let x = id; while (x != null) { const n = by.get(x); if (re.test(n.callFrame.functionName)) return true; x = par.get(x); } return false; };
for (const d of b.notices.filter((x) => /옮겨집니다/.test(x[1])).map((x) => b.t0 + x[0] * 1000)) {
  const c = {}; for (let i = 0; i < N; i++) { if (ts[i] < d - 3000 || ts[i] > d + 1000 || !has(P.samples[i], /^_villageMeal$/)) continue; c.all = (c.all || 0) + 1;
    for (const f of ['_t1996Write', 'appendDoorJournal', 't1005Save', '_warSnapAtomicSave', 'playerVillageWithdraw', 'doEat', '_t732Wrap']) if (has(P.samples[i], new RegExp('^' + f + '$'))) c[f] = (c[f] || 0) + 1; }
  console.log(((d - b.t0) / 1000).toFixed(2), JSON.stringify(c));
}
