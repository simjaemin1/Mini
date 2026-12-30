// [T2471] sim71.js 의 WHY 줄을 뿌리로 묶기 — node why.js <h-w*.json …>
const fs = require('fs'), W = process.argv.slice(2).flatMap((f) => JSON.parse(fs.readFileSync(f))), T = {};
const root = (w) => w.why === '막힘' ? `막힘 → ${w.now} · ${w.walk == null ? '걷는 길 없음' : w.walk > 310 ? '길이 310걸음 너머' : w.walk <= 1.5 * w.d + 5 ? '조금 돌면 됨' : '많이 돌아감'}` : w.why === '쪽 없음' ? `쪽 없음 · ${/건너에 있어/.test(w.t) ? '보이는 것이 다 물 · 바위 건너' : /둘레에 보이는/.test(w.t) ? '둘레에 안 보임' : /마을 땅 안/.test(w.t) ? '마을 땅 안' : w.t.slice(-60)}(${w.now})` : w.why;
for (const w of W) (T[w.n + ' ' + root(w)] = T[w.n + ' ' + root(w)] || []).push(w);
for (const [k, L] of Object.entries(T).sort((a, b) => b[1].length - a[1].length)) console.log(`${L.length}명 ${new Set(L.map((l) => l.v)).size}마을 ${k} | ${L.slice(0, 6).map((l) => `${l.v}/${l.s} 칸${l.cell} 곧게${l.d} 걸어${l.walk} 터까지${l.home}·${l.siteWalk} 시작${l.start}`).join(' ; ')}`);
