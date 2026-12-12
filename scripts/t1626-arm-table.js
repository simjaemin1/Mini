// (@regress 없음 — 표 낳는 자 · T1626 덧붙임 하나(고침) · 판정 0) 사용: node scripts/t1626-arm-table.js <T1625 판 폴더(.json.gz)> <T1626 판 폴더(.json)> <출력 폴더>
//   판 넷(시드 1020 × 200날 랩 t17): T1625 끔 · T1625 켬(옛 꼴 — 거리 ÷ 소문 걸음 + 캐러밴 떠난 마을 제 소식만) · ㉮ · ㉯.
//   옛 꼴의 "아는 나이"는 판에 남은 거리 · 소문 걸음 · 캐러밴 앎 기록(learn)으로 다시 센다(장부 식 그대로: 나이 = 오늘 − max(소문 시각, 캐러밴 소식 날)).
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const [D25, D26, O] = [process.argv[2] || '계측/T1625_2026-12-05/판', process.argv[3] || '계측/T1626_2026-12-05/판', process.argv[4] || '계측/T1626_2026-12-05'];
const G = (d, f) => { for (const x of [f + '.gz', f]) { const p = path.join(d, x); if (fs.existsSync(p)) { const b = fs.readFileSync(p); return JSON.parse(x.endsWith('.gz') ? zlib.gunzipSync(b) : b); } } return null; };
const R = { off: { base: G(D25, 'lab-off-base.json'), vein: G(D25, 'lab-off-vein.json') }, old: { base: G(D25, 'lab-on-base.json'), vein: G(D25, 'lab-on-vein.json') },
  a1: { base: G(D26, 'lab-a1-base.json'), vein: G(D26, 'lab-a1-vein.json') }, a2: { base: G(D26, 'lab-a2-base.json'), vein: G(D26, 'lab-a2-vein.json') } };
const COLS = [['off', 'T1625 끔'], ['old', 'T1625 켬(옛 꼴)'], ['a1', '㉮ 접점만'], ['a2', '㉯ 접점 + 사슬']];
const q = (a, p) => a.length ? a[Math.min(a.length - 1, Math.floor(p * a.length))] : null;
const f2 = (x) => x == null ? '—' : (Math.round(x * 100) / 100).toString();
const DAY0 = 1, MARKS = [10, 20, 50, 100, 150, 200];
// 옛 꼴 — 날마다 쌍마다 나이 · 캐러밴이 소문보다 새로웠던 쌍-날 · 광맥 아는 마을 수
function oldForm(r, veinDay, veinName) {
  const n = r.names.length, sp = r.meta.speed, idx = new Map(r.names.map((x, i) => [x, i]));
  const car = Array.from({ length: n }, () => new Array(n).fill(DAY0)); let li = 0; const L = r.learn.slice().sort((a, b) => a[0] - b[0]);
  const per = new Map(); let carWin = 0, pd = 0, evN = 0, evNew = 0;
  for (const row of r.days) { const t = row.d;
    while (li < L.length && L[li][0] <= t) { const [, a, b, sd] = L[li++]; const i = idx.get(a), j = idx.get(b); if (i != null && j != null) { evN++; const dd = r.dist[i][j], tR = dd < 0 ? DAY0 : Math.max(DAY0, t - dd / sp); if (sd > tR) evNew++; if (sd > car[i][j]) car[i][j] = sd; } }
    const ag = []; let vk = 0, nf = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { if (i === j) continue; const dd = r.dist[i][j];
      const tauR = dd < 0 ? DAY0 : Math.max(DAY0, t - dd / sp); const tau = Math.max(tauR, car[i][j]); ag.push(t - tau); pd++; if (car[i][j] > tauR) carWin++;
      if (tau === DAY0) nf++;
      if (veinName && r.names[j] === veinName && tau > veinDay) vk++; }
    ag.sort((x, y) => x - y); per.set(t, { med: q(ag, 0.5), p90: q(ag, 0.9), max: ag[ag.length - 1], vk, nf }); }
  return { per, carShare: carWin / pd, evShare: evN ? evNew / evN : 0 };
}
const S = {};
for (const [k] of COLS) {
  const b = R[k].base, v = R[k].vein; if (!b) continue;
  const last = b.days[b.days.length - 1], o = { pop: last.pop, cargo: last.cargo, bail: last.bail, reroute: last.reroute, sent: last.sent, empty: last.empty };
  if (k === 'off') { o.age = new Map(MARKS.map((d) => [d, { med: 0, p90: 0, max: 0 }])); o.nf = 0; o.vk = (d) => (d > 20 ? 50 : 0); }
  else if (k === 'old') { const X = oldForm(b), Y = v ? oldForm(v, v.meta.vein.day, v.meta.vein.name) : null; o.age = X.per; o.nf = X.per.get(last.d).nf; o.carShare = X.carShare; o.evShare = X.evShare; o.vk = Y ? (d) => (Y.per.get(d) || {}).vk : null; o.learn = b.learn.length; }
  else { o.age = new Map(b.days.map((x) => [x.d, x.kw])); o.nf = last.kw.nf; o.stat = last.kw.stat; o.R = last.kw.R; o.vk = v ? (d) => ((v.days.find((x) => x.d === d) || {}).kw || {}).vk : null; }
  if (v) { const vd = v.meta && v.meta.vein ? v.meta.vein.day : 20; o.veinDay = {}; for (const N of [10, 25, 50]) { let hit = null; for (let d = vd; d <= 200; d++) { const c = o.vk(d); if (c != null && c >= N) { hit = d - vd; break; } } o.veinDay[N] = hit; }
    o.veinEnd = o.vk(v.days[v.days.length - 1].d); }
  S[k] = o;
}
// ㉯ 사슬 — 1020 지도에서 반경 · 고리 · 걷는 지연 대조
const ref = R.a2.base || R.old.base, c = ref.meta.coord, Dm = ref.dist, n = c.length, Rr = S.a2 ? S.a2.R : 0, sp = ref.meta.speed;
const nb = [...Array(n)].map(() => []); let links = 0;
for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (Dm[i][j] >= 0 && Math.hypot(c[i][0] - c[j][0], c[i][1] - c[j][1]) <= 2 * Rr * (1 + 1e-9) + 1) { nb[i].push(j); nb[j].push(i); links++; }
let faster = 0, worst = Infinity, hs = [], unreach = 0;
for (let s = 0; s < n; s++) { const d = new Array(n).fill(-1); d[s] = 0; const qq = [s]; while (qq.length) { const u = qq.shift(); for (const w of nb[u]) if (d[w] < 0) { d[w] = d[u] + 1; qq.push(w); } }
  for (let k = 0; k < n; k++) { if (k === s) continue; if (d[k] < 0) { unreach++; continue; } hs.push(d[k]); const walk = Dm[s][k] / sp; if (d[k] < walk) faster++; if (d[k] - walk < worst) worst = d[k] - walk; } }
hs.sort((a, b) => a - b);
const P = []; const p = (x) => P.push(x);
p('# T1626 덧붙임 하나(고침) — 팔 둘 판 표 (시드 1020 × 200날 · 랩 t17)\n');
p('판 넷: **T1625 끔** · **T1625 켬(옛 꼴** — 거리 ÷ 소문 걸음 7,200 econ/일 소문 + 캐러밴이 떠난 마을 제 소식만**)** · **㉮** `T1625_KNOWN_WORLD=1`(배경 소문 0 · 접점마다 아는 것 전부 합침) · **㉯** `T1625_KNOWN_WORLD=2`(㉮ + 이웃 사슬 한 고리에 하루).');
p('T1625 두 판은 `계측/T1625_2026-12-05/판` 의 것을 그대로 읽었다(새로 안 돌림). ㉮ · ㉯ 는 판틀 `계측/T1626_2026-12-05/판틀/lab.sh` · 관찰기 `scripts/t1625-pan-observe.cjs`(T1626 칸 `kw` 더함) · 표 자 `scripts/t1626-arm-table.js`.');
p('옛 꼴의 나이는 판에 남은 거리 · 소문 걸음 · 캐러밴 앎 기록으로 장부 식 그대로 다시 셌다(나이 = 오늘 − max(오늘 − 거리 ÷ 걸음, 캐러밴 소식 날) · 날 0 = 1).\n');
p(`## 0. ㉯ 사슬 반경 (시드 1020 · 장부가 선 날 지도에서 셈 — \`t1625ChainRadius\`)\n`);
p(`- 반경 R = **${f2(Rr)} econ = ${f2(Rr * 0.4)} m**(econ 1 = 0.4 m · 표-사슬지연.md 의 "모두 이어짐 286 m" 와 같다) · 고리 ${links} · 사슬이 안 닿는 쌍 ${unreach / 2}`);
p(`- 사슬 지연(고리 수 = 날): 가운데 ${q(hs, 0.5)}날 · 가장 긴 ${hs[hs.length - 1]}날(세계 끝)`);
p(`- **사슬 지연 ≥ 걷는 지연(길 거리 ÷ 7,200 econ/일): 소문이 걷는 사람보다 빠른 (순서 있는) 쌍 ${faster} / ${hs.length}** · 가장 빠듯한 쌍 차 ${f2(worst)}날\n`);
p('## 1. 쌍마다 아는 소식의 나이 (날 · 가운데 / 90 % / 가장 늙은 — 순서 있는 쌍 2,550)\n');
p('| 날 | ' + COLS.map((x) => x[1]).join(' | ') + ' |\n|---|' + COLS.map(() => '---').join('|') + '|');
for (const d of MARKS) p(`| ${d} | ` + COLS.map(([k]) => { const a = S[k] && S[k].age.get(d); return a ? `${f2(a.med)} / ${f2(a.p90)} / ${f2(a.max)}` : '—'; }).join(' | ') + ' |');
p('\n- 옛 꼴은 소문 시각이 소수 날이라 나이도 소수다(소수 둘째 자리로 반올림). 옛 꼴은 51곳 모두 소문이 2날 안에 닿아 날마다 같은 값이다.\n');
p('## 2. 광맥 소식이 마을 10 · 25 · 50곳에 닿은 날 (열린 뒤 날수)\n');
p('광맥 = T1625 관찰자와 같은 한 칸: 날 20 · 어촌8(번호 25) `land.tin` 0 → 0.6(`T1625_OBS_VEIN=20:25:0.6`). **"안다" = 그 마을이 아는 어촌8 스냅의 날이 21 이상(바뀐 뒤 스냅)** — 값표 지문 차이가 아니다. 끔은 모두가 오늘을 읽으므로 다음 날 50곳.\n');
p('| 마을 수 | ' + COLS.map((x) => x[1]).join(' | ') + ' |\n|---|' + COLS.map(() => '---').join('|') + '|');
for (const N of [10, 25, 50]) p(`| ${N} | ` + COLS.map(([k]) => { const o = S[k]; return o && o.veinDay ? (o.veinDay[N] == null ? '못 닿음' : String(o.veinDay[N])) : '—'; }).join(' | ') + ' |');
p(`| 200날 끝 아는 곳 | ` + COLS.map(([k]) => (S[k] && S[k].veinEnd != null ? String(S[k].veinEnd) : '—')).join(' | ') + ' |');
p('\n## 3. 200날 내내 새 소식을 한 번도 못 들은 쌍 (날 0 소식뿐 · 순서 있는 쌍 2,550)\n');
p('| ' + COLS.map((x) => x[1]).join(' | ') + ' |\n|' + COLS.map(() => '---').join('|') + '|');
p('| ' + COLS.map(([k]) => (S[k] ? String(S[k].nf) : '—')).join(' | ') + ' |');
p('\n## 4. 앎의 출처 — 접점 종류별 몫\n');
p('㉮ · ㉯ = 장부 칸 `world._t1625.stat`(합침이 더 새 소식으로 덮은 칸 수 · 200날 누계). 랩 t17 에는 전쟁 층이 없어 원정 · 조공 칸은 0 이다(표-접점.md).\n');
p('| 종류 | ㉮ | ㉯ |\n|---|---|---|');
const kinds = new Set([...Object.keys((S.a1 && S.a1.stat) || {}), ...Object.keys((S.a2 && S.a2.stat) || {})]);
const tot = (o) => Object.values((o && o.stat) || {}).reduce((s, x) => s + x, 0);
for (const kd of ['caravan_arrive', 'caravan_home', 'chain', 'war', 'tribute', ...kinds]) { if (!kinds.has(kd) && !['war', 'tribute'].includes(kd)) continue; kinds.delete(kd);
  p(`| ${kd} | ` + ['a1', 'a2'].map((k) => { const x = (S[k] && S[k].stat && S[k].stat[kd]) || 0, t = tot(S[k]); return `${x} (${t ? f2(100 * x / t) : 0} %)`; }).join(' | ') + ' |'); }
p(`| 합 | ${tot(S.a1)} | ${tot(S.a2)} |`);
if (S.old) p(`\n옛 꼴: 캐러밴 앎 기록 ${S.old.learn} 번 · 캐러밴 앎 사건 가운데 그때 소문보다 새로웠던 몫 **${f2(100 * S.old.evShare)} %**(T1625 보고의 0.39 % 와 같은 분모) · 쌍-날 가운데 캐러밴 소식이 소문보다 새로웠던 몫 ${f2(100 * S.old.carShare)} %(나머지는 소문).`);
p('\n## 5. 세계 (끝 날 200 · 본판 — 광맥 없음)\n');
p('| 칸 | ' + COLS.map((x) => x[1]).join(' | ') + ' |\n|---|' + COLS.map(() => '---').join('|') + '|');
for (const [lab, key] of [['인구', 'pop'], ['빈 마을', 'empty'], ['교역량(보낸 짐 수량 누계 `cargoSent`)', 'cargo'], ['캐러밴 보냄(누계)', 'sent'], ['도착 손절(빈손 귀환) 합', 'bail'], ['캐러밴 재경로 합', 'reroute']])
  p(`| ${lab} | ` + COLS.map(([k]) => (S[k] ? String(S[k][key]) : '—')).join(' | ') + ' |');
p('\n- 판마다 시드 1020 한 판씩이다. 짝 판이 아니라 한 줄 비교다. 켬이 세계를 갈라 놓으면 그 뒤 인구 · 교역 차이는 운과 섞인다.');
p('\n## 6. 팔 고르는 손잡이 · 바뀐 것\n');
p('- 손잡이 하나 `T1625_KNOWN_WORLD`: 빈 값 · 밖의 값 = 끔(바이트 같음) · `1` = ㉮ · `2` = ㉯. **`1` 의 뜻이 바뀌었다** — T1625 의 옛 꼴(거리 ÷ 소문 걸음)은 두 팔 다 뺐다(카드). 옛 꼴을 다시 보려면 main 250d1896 의 `sim/economy-sim-v2.js` 를 쓴다.');
p('- 반경은 econ 한 자리(`t1625ChainRadius(world)` — 장부가 선 날 지도에서 셈 · `world._t1625.R`)에만 있다. 새 상수 0. 판 중간에 새로 선 마을은 그 반경으로 이웃을 다시 셈(반경은 그대로).');
p('- 캐러밴 바구니 길(`T1136_BASKET` 켬 · 끔 기본)도 떠날 때 칸을 싣는다(T1625 가 빠뜨린 길).');
p('\n## 7. 연속 원칙(문턱)\n');
p('| 자리 | 문턱인가 | 처리 |\n|---|---|---|');
p('| ㉯ 이웃 = 곧은 거리 ≤ 2R | 문턱(이웃 · 아님) | 반경은 판 안에서 고정이라 판 안에서 안 튄다. 지도가 조금 바뀌면(시드) R 과 고리가 바뀐다. "가장 작은 이음 반경"이라 R 바로 위에서 한 변이 붙는다 |');
p('| 한 고리 = 1날(정수) | 계단 | 카드 글자 그대로(PM — "한 고리에 하루"). 옛 꼴의 두 날 잇기(이어진 함수)는 없어졌다 |');
p('| 합침 = 더 새 날만 덮음 | 고르기(둘 중 새 것) | 판정 112 "아는 것 전부를 나눈다"의 뜻 그대로. 값이 섞이지 않는다(스냅 통째) |');
p('\n## 8. 회부\n');
p('1. **어느 팔로 갈지(재민)** — 위 표가 재료다. 판정 112 의 "천천히 거리비례 소문"을 건드린다.');
p('2. `server/rumor.js` 55줄 `_t489Speed` → `rumorDaySpeed()`(사건 소문 시계)는 안 건드렸다. 사건 소문도 사슬 · 접점으로 갈지 따로 정해야 한다.');
p('3. 포로(탈출 · 몸값으로 집에 돌아온 사람 · `war-core` `warCaptiveDaily`)는 떠나온 사람인데 배선 안 했다 — 돌아온 날 무엇을 아는가(잡힌 날 고향 소식 · 잡힌 마을이 아는 것 전부)가 갈린다.');
p('4. 존 경계(이웃 존 캐러밴 · T1324 이웃 존 이주)는 T1625 회부 4 그대로 장부 밖.');
p('5. 조공은 곡식이 그날 바로 옮겨지는 그 시각에 두 마을이 서로 아는 것을 나눈다(전쟁 층에 조공 나르는 길 날수가 없다). 원정은 선포 · 진 침 · 귀환 날을 따른다.');
p('6. 서버 판(전쟁 층이 도는 판)의 ㉮ · ㉯ 는 안 돌렸다(이번 단계 판은 랩만 — 카드).');
fs.writeFileSync(path.join(O, '표-팔둘.md'), P.join('\n') + '\n');
fs.writeFileSync(path.join(O, '요약-팔둘.json'), JSON.stringify(Object.fromEntries(Object.entries(S).map(([k, o]) => [k, Object.assign({}, o, { age: Object.fromEntries(MARKS.map((d) => [d, o.age.get(d)])), vk: undefined })])), null, 1));
console.log(P.join('\n'));
