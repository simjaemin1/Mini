'use strict';
// T2430 — 앞 판에서 손님이 내려놓기를 누른 순간마다 그때 가방 · 짐 무게를 그대로 놓고 칸 셈에 다시 물음(판 없이 몇 초)
// 쓰는 법: node replay.js <run.json> [70-lobby.js 길 …]      (광석 부탁의 「곡괭이 만들기 — 재료가 다 있습니다」 순간만 · 칸 셈 틀 = scripts/test-t2430-make-hold.js)
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..'), HP = path.join(ROOT, 'scripts', 'test-t2430-make-hold.js');
const H = fs.readFileSync(HP, 'utf8'), head = H.slice(H.indexOf("const path = require('path')"), H.indexOf('\nfunction table('));
const { client, W } = new Function('require', '__dirname', 'process', head + '\nreturn { client, W };')((m) => require(m.startsWith('./') ? path.join(ROOT, 'scripts', m) : m), path.join(ROOT, 'scripts'), process);
const R = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), files = process.argv.slice(3); if (!files.length) files.push(path.join(ROOT, 'public/client/70-lobby.js'));
for (const f of files) {
  const C = client(fs.readFileSync(f, 'utf8')), n = { 물음: 0, 재료버림: 0, 안내려놓음: 0, 남는몫만: 0, 못맞춤: 0 };
  for (const g of R.guests) for (const s of g.segs) {
    if (s.item !== '곡괭이 만들기' || !/재료가 다 있습니다/.test(s.guide) || !g.acts.some((a) => a.sec >= s.start - 1 && a.sec <= s.end + 1 && a.acts.some((x) => /^단추 (사라짐 )?\S+ \d+개 내려놓기$/.test(x)))) continue;
    const k = g.sick.reduce((a, q) => (Math.abs(q[0] - s.start) < Math.abs(a[0] - s.start) ? q : a)), bag = {}; for (const x of Object.keys(s.inv)) if (W[x] != null) bag[x] = s.inv[x];
    const rest = k[1].kg - Object.keys(bag).reduce((a, x) => a + bag[x] * W[x], 0), i = C.I(bag, { tools: [C.T.a, C.T.p], held: 'p' }, rest), p = C.ore(i); n.물음++;
    if (!p || p.item !== s.item) { n.못맞춤++; continue; }
    const d = C.pack(i, p); if (!d) n.안내려놓음++; else if (bag[d.item] - d.n < ({ wood: 3, stone: 5 }[d.item] || 0)) n.재료버림++; else n.남는몫만++;
  }
  console.log(path.basename(f), JSON.stringify(n));
}
