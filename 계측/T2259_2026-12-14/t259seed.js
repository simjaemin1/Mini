// T2259 ① — T2248 판(끔) 둘째 봄 "씨 없음" 빈 칸-날을 ㉠ 남긴 양 모자람 · ㉡ 그 사이 먹음 · 썩음 · 팔림 · ㉢ 작물 어긋남으로 가름(제품 0)
// node t259seed.js <obs 폴더>
// 자료: t1690 마을 줄 [14] = 날 395 씨 표(작물마다 [곳간 씨, 몸 손 씨, 그 작물 갈래 밭 칸, 그중 빈 칸, 칸당 씨, 갈래]) · [1] 빈 칸 문 · [12] 밭 날
//       t1690 ps(마디마다 0 에서 · 거둘 때 남긴 씨 seedBack · 심어 쓴 씨 seedUse) · t1655 마디 끝 곳간 맨 위 25 품목(씨 섞임)
// ㉡: 씨는 먹을 것 밖(`sim/economy-sim.js` storageFoodPer `seed_` → 0) · 아래 씨 장부(마디 400 → 500)로 본다.
// ㉠ · ㉢: 날 395 마을마다 빈 칸 E · 4월 심을 작물 씨 S4 · 봄 작물 씨 전부 Sall → 4월 빈 칸 가운데 min(E, S4) 는 씨 있음 · min(E, Sall) − min(E, S4) = 다른 달 작물 씨만(㉢) · E − min(E, Sall) = 모자람(㉠).
//   5 ~ 7월 "씨 없음" 은 봄 작물이 다 심을 수 있는 달(7월은 셋)이라 ㉠ 으로 센다(7월의 어긋남은 따로 적음).
const fs = require('fs'), path = require('path'), C = require(path.join(__dirname, '../../server/crops'));
const dir = process.argv[2], B = C.T1201_BRONZE_SET;
const fmt = (x, d = 0) => (+x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const L = fs.readFileSync(path.join(dir, 't1690-on-1020.days.jsonl'), 'utf8').trim().split('\n').map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean);
const s = L.find((l) => l.day === 395);
const A4 = new Set(C.sowableMonth('밭', 4).filter((id) => B.has(id)));
let E = 0, c4 = 0, cAll = 0, S = 0;
for (const r of s.vil) { const o = r[14]; if (!o) continue; let e = 0, s4 = 0, sa = 0; for (const id in o) { const [st, h, , nE, u] = o[id]; e = Math.max(e, nE); const n = (st + h) / u; sa += n; if (A4.has(id)) s4 += n; } E += e; S += sa; c4 += Math.min(e, s4); cAll += Math.min(e, sa); }
const M = {}; for (const l of L) { if (l.day < 396 || l.day > 517) continue; const m = C.monthOf(l.vil[0] && l.vil[0][12]); const a = M[m] || (M[m] = [0, 0, 0, 0, 0, 0, 0, 0]); for (const r of l.vil) if (r[1]) for (let i = 0; i < 8; i++) a[i] += r[1][i]; }
const noSeed = Object.values(M).reduce((x, a) => x + a[2], 0);
const apr = M[4] ? M[4][2] : 0, aprMis = apr * ((cAll - c4) / E) / Math.max(1e-9, (E - c4) / E);   // 4월 씨 없음을 날 395 의 어긋남 : 모자람 비로 나눔
const P = (x) => process.stdout.write(x + '\n');
P(`# T2259 ① — 둘째 봄(날 396 ~ 517) "씨 없음" 빈 칸-날 가름 · T2248 판`);
P(`- 날 395(심는 철 들머리) 빈 칸 ${fmt(E)} · 그 마을 봄 작물 씨 합 ${fmt(S)}`);
P(`  - 4월에 심을 수 있는 작물(${[...A4].join(' · ')}) 씨로 덮이는 칸 ${fmt(c4 / E * 100, 1)} % · 봄 작물 씨 다 쳐야 덮이는 칸(다른 달 작물 씨만 = ㉢) ${fmt((cAll - c4) / E * 100, 1)} % · 어느 씨로도 못 덮는 칸(㉠) ${fmt((E - cAll) / E * 100, 1)} %`);
P(`- 달마다 빈 칸-날 · 씨 없음 몫: ` + Object.keys(M).map((m) => `${m}월 ${fmt(M[m][0])} · ${fmt(M[m][2] / M[m][0] * 100, 1)} %`).join(' / '));
P(`- 씨 없음 빈 칸-날 ${fmt(noSeed)} 가름: ㉢ 작물 어긋남(4월 몫) ${fmt(aprMis)}(${fmt(aprMis / noSeed * 100, 1)} %) · ㉠ 남긴 양 모자람(나머지) ${fmt(noSeed - aprMis)}(${fmt((noSeed - aprMis) / noSeed * 100, 1)} %) · ㉡ 0(아래)`);
// 씨 장부(마디 400 → 500 · 곳간 맨 위 25 품목에 든 씨만 — 어림)
const stor = {}; for (const f of fs.readdirSync(path.join(dir, 'keep')).filter((f) => f.startsWith('t1655'))) { const j = JSON.parse(fs.readFileSync(path.join(dir, 'keep', f), 'utf8')); for (const d in j.stor) stor[d] = j.stor[d].top.filter((x) => x[0].startsWith('seed_')).reduce((a, x) => a + x[1], 0); }
const ps = {}; for (const l of L) ps[l.day] = l.ps;
if (stor[400] != null && stor[500] != null && ps[499]) { const k = ps[499].seedBack, u = ps[499].seedUse, lost = stor[400] + k - u - stor[500]; P(`- ㉡ 씨 장부 날 400 → 500(곳간 맨 위 25 품목에 든 씨 · 어림): 400 ${fmt(stor[400])} + 남김 ${fmt(k)} − 심음 ${fmt(u)} − 500 ${fmt(stor[500])} = 사라진 씨 ${fmt(lost)}(남김의 ${fmt(lost / k * 100, 1)} %) · 씨는 먹을 것 밖(economy-sim.js storageFoodPer)`); }
P(`- 갈아 둔 칸(밭 세계 마을 합): ` + [150, 250, 350, 396].map((d) => { const l = L.find((x) => x.day === d); return `날 ${d} ${fmt(l.vil.reduce((a, r) => a + (r[10] || 0), 0))}`; }).join(' · ') + ' — 가을 거둠 때 목표를 세운 밭이 다음 봄 밭의 약 2/3');
