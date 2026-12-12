// (@regress 없음 — 표 낳는 자 · T1625 할 일 7 광맥 번짐 + 할 일 8 코너 · 판정 0) 사용: node scripts/t1625-corner-table.js <판 폴더> <출력 폴더>
'use strict';
const fs = require('fs'), path = require('path');
const D = process.argv[2] || '/tmp/t1625pan', O = process.argv[3] || '.';
const J = (f) => { try { return JSON.parse(fs.readFileSync(path.join(D, f + '.json'), 'utf8')); } catch (e) { return null; } };
const f2 = (x) => (Math.round(x * 100) / 100).toString();
const sum = (a) => a.reduce((s, x) => s + x, 0);
const out = [], P = (s) => out.push(s), cor = [], C = (s) => cor.push(s);
const baseOn = J('lab-on-base'), baseOff = J('lab-off-base');
const sp = baseOn.meta.speed, N = baseOn.names.length, dist = baseOn.dist, name = baseOn.names;
const del = (i, j) => (dist[i][j] < 0 ? Infinity : dist[i][j] / sp);
// ─ 광맥 한 줄 번짐
const V0 = 20;
function spread(door) {
  const base = J(`lab-${door}-base`), vn = J(`lab-${door}-vein`); if (!base || !vn) return null;
  const vi = vn.names.indexOf(vn.meta.vein.name), res = [], first = new Array(N).fill(null), firstTin = new Array(N).fill(null);
  for (let t = V0; t <= 100; t++) {
    const bi = base.days.findIndex((x) => x.d === t), ci = vn.days.findIndex((x) => x.d === t); if (bi < 0 || ci < 0) continue;
    let nh = 0, nt = 0;
    for (let i = 0; i < N; i++) {
      if (i === vi) continue;
      const dh = base.px[bi][i] !== vn.px[ci][i], dt = base.tinPx[bi][i] !== vn.tinPx[ci][i];
      if (dh) { nh++; if (first[i] == null) first[i] = t - V0; }
      if (dt) { nt++; if (firstTin[i] == null) firstTin[i] = t - V0; }
    }
    res.push({ s: t - V0, nh, nt });
  }
  return { vi, res, first, firstTin, base, vn };
}
const SP = { off: spread('off'), on: spread('on') };
P('# T1625 할 일 7 — 주석 광맥 하나가 새로 열린 날부터 값이 움직인 마을 수 (랩 · 시드 1020)\n');
if (SP.off && SP.on) {
  const m = SP.off.vn.meta.vein; P('날마다 세면 값표 지문이 가격 캐시를 새로 매기는 날에만 갈라져 들쭉날쭉하다(끔 3날 50 → 4날 0 → 5날 44 …) — 그래서 아래 한 줄 요약은 **한 번이라도 달라진 마을** 누적(T1574 "11~15날에 50곳" 과 같은 셈)을 쓴다.\n');
  P(`광맥: 날 ${m.day} · 마을 **${m.name}**(번호 ${SP.off.vi}) \`land.tin\` ${f2(m.before)} → ${SP.off.vn.meta.vein.name ? '0.6' : ''} (\`T1625_OBS_VEIN=20:25:0.6\` — 관찰기가 그 한 칸만 바꾼다 · 그 밖 세계 무변). 짝 = 같은 문의 본판(광맥 없음) · 같은 시드 · 같은 날 · 마을마다 값표 전체 지문(\`_priceCache\` 모든 칸 · 소수 셋째) 이 다르면 "움직였다"(광맥 마을 자신 제외 — 마을 50곳이 분모). 주석 값 열 = 주석 칸만.\n`);
  P('| 열린 뒤 날 | 끔: 값표 달라진 마을 | 끔: 주석 값 달라진 | 켬: 값표 달라진 | 켬: 주석 값 달라진 |\n|---|---|---|---|---|');
  const show = new Set([0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 14, 16, 20, 25, 30, 40, 60, 80]);
  for (let s = 0; s <= 80; s++) { if (!show.has(s)) continue; const a = SP.off.res.find((x) => x.s === s), b = SP.on.res.find((x) => x.s === s); P(`| ${s} | ${a ? a.nh : '—'} | ${a ? a.nt : '—'} | ${b ? b.nh : '—'} | ${b ? b.nt : '—'} |`); }
  const reach = (R, key, n) => { const x = R.res.find((r) => r[key] >= n); return x ? x.s : '못 닿음(80날 안)'; };
  const cum = (R, arr, n) => { for (let s = 0; s <= 80; s++) if (arr.filter((x) => x != null && x <= s).length >= n) return s; return '못 닿음(80날 안)'; };
  const tinMade = (R) => { const a = R.base.days.filter((x) => x.d > V0 && x.d <= 100).reduce((t, x) => t + (x.prod.ore_tin || 0), 0), b = R.vn.days.filter((x) => x.d > V0 && x.d <= 100).reduce((t, x) => t + (x.prod.ore_tin || 0), 0); return `주석 광석 생산 합(날 21~100) 본판 ${f2(a)} → 광맥 ${f2(b)}`; };
  P('');
  for (const [k, R] of [['끔', SP.off], ['켬', SP.on]]) {
    const mx = Math.max(...R.res.map((r) => r.nh)), mxT = Math.max(...R.res.map((r) => r.nt));
    P(`- **${k}** (${tinMade(R)}): **한 번이라도 달라진 마을이 50곳에 닿은 날(누적 · 열린 뒤 날수) ${cum(R, R.first, 50)}** · 25곳 ${cum(R, R.first, 25)} · 10곳 ${cum(R, R.first, 10)} · 하루치 곧바로 세면: 첫 달라진 날(값표) ${(R.res.find((r) => r.nh > 0) || {}).s ?? '없음'} · 10곳 ${reach(R, 'nh', 10)} · 25곳 ${reach(R, 'nh', 25)} · 40곳 ${reach(R, 'nh', 40)} · **50곳 ${reach(R, 'nh', 50)}날** · 최대 ${mx}곳 · 주석 값 50곳 ${reach(R, 'nt', 50)} · 주석 값 최대 ${mxT}곳 · 80날 뒤 값표 달라진 ${R.res[R.res.length - 1].nh}곳`);
  }
  P('\n끔은 값표 지문이 "세계 곳간 합" 한 항으로 거의 바로 번지고, 켬은 마을마다 아는 세계가 소문 지연(거리÷소문 걸음) · 캐러밴 닿은 틱에만 갈라지므로 번짐 곡선이 다르다. 두 판 모두 열린 뒤 몸(교역 · 사람)이 번져 80날쯤엔 대부분이 달라진다 — 지문은 곳간 · 사람이 조금만 달라도 달라지므로 "값이 움직임"의 상한이다.');
  fs.writeFileSync(path.join(O, '표-광맥.md'), out.join('\n') + '\n');
  fs.writeFileSync(path.join(O, '요약-광맥.json'), JSON.stringify({ vein: m, off: SP.off.res, on: SP.on.res }));
}
// ─ 코너
C('# T1625 할 일 8 — 코너 여섯 (랩 · 시드 1020 · 켬 기준 · 판 = `/tmp` 밖으로 안 둔 원자료는 표 안 숫자로 옮김)\n');
const sp2 = SP.on, vi = sp2 ? sp2.vi : 25;
C(`소문 지연 = 거리 ÷ ${sp}: 가장 가까운 쌍 ${f2(Math.min(...dist.flat().filter((x) => x > 0)) / sp)}날 · 가장 먼 쌍 ${f2(Math.max(...dist.flat()) / sp)}날 · 막힌 쌍 ${dist.flat().filter((x) => x < 0).length / 2}(1275 쌍 가운데). 곧 51곳이 가장 먼 곳까지도 **2날 안**에 서로를 안다 — 소문 하나만으로도 \`껍질\`이 아니라 하루 이틀이다.\n`);
// 1 farthest
{
  let far = -1, fd = -1; for (let j = 0; j < N; j++) if (j !== vi && dist[vi][j] > fd) { fd = dist[vi][j]; far = j; }
  C('## ① 광산에서 가장 먼 마을\n');
  if (sp2 && SP.off) {
    const R = sp2, Ro = SP.off;
    C(`광맥 마을 ${name[vi]}(번호 ${vi}) 에서 가장 먼 마을 = **${name[far]}**(번호 ${far} · 거리 ${fd} · 소문 ${f2(fd / sp)}날). 광맥이 열린 날(날 20)부터 이 마을 값표 · 주석 값이 처음 달라진 날(광맥 뒤 날수): 켬 값표 **${R.first[far] ?? '못 닿음'}** · 켬 주석 값 **${R.firstTin[far] ?? '못 닿음'}** · 끔 값표 ${Ro.first[far] ?? '못 닿음'} · 끔 주석 값 ${Ro.firstTin[far] ?? '못 닿음'}.`);
    C(`켬에서 가장 가까운 마을 ${(() => { let b = -1, bd = 1e9; for (let j = 0; j < N; j++) if (j !== vi && dist[vi][j] < bd) { bd = dist[vi][j]; b = j; } return `${name[b]}(거리 ${bd}) 값표 ${R.first[b] ?? '못 닿음'}날 · 주석 값 ${R.firstTin[b] ?? '못 닿음'}날`; })()}. 켬에서 값표가 달라진 마을의 첫 날 분포(날수: 곳수): ${(() => { const h = {}; R.first.forEach((x, i) => { if (i !== vi) { const k = x == null ? '못 닿음' : x; h[k] = (h[k] || 0) + 1; } }); return Object.keys(h).sort((a, b) => (a === '못 닿음') - (b === '못 닿음') || a - b).map((k) => `${k}: ${h[k]}`).join(' · '); })()}.`);
    C(`⇒ 가장 먼 마을도 ${R.firstTin[far] != null ? `광맥이 열린 ${R.firstTin[far]}날 뒤 주석 값이 달라진다(소문 지연 ${f2(fd / sp)}날 + 몸 번짐)` : '영영 주석을 모르는 것이 아니라 80날 안에 주석 값이 안 달라진다'}.\n`);
  }
}
// 2 island: 가장 외딴(가장 가까운 이웃이 가장 먼) 마을
{
  let iso = -1, id = -1; for (let i = 0; i < N; i++) { let m = 1e9; for (let j = 0; j < N; j++) if (j !== i && dist[i][j] > 0 && dist[i][j] < m) m = dist[i][j]; if (m > id) { id = m; iso = i; } }
  const nL = (nm) => baseOn.learn.filter((r) => r[1] === nm || r[2] === nm).length;
  const coastal = baseOn.meta.coastal;
  let farAvg = 0; for (let j = 0; j < N; j++) if (j !== iso) farAvg += dist[iso][j]; farAvg /= (N - 1);
  C('## ② 섬 마을(가장 외딴 마을)\n');
  C(`1020 판에는 **막힌 쌍이 0** — 영영 닿지 않는 섬 마을이 없다(거리 Infinity 0). 가장 외딴 마을 = **${name[iso]}**(번호 ${iso} · 가장 가까운 이웃까지 ${id} · 소문 ${f2(id / sp)}날 · 다른 50곳까지 평균 ${Math.round(farAvg)} · 해안 ${coastal[iso]}). 막힌 쌍(거리 Infinity)이면 \`_t1625Desc\` 가 날 0 스냅에 머문다(영영 새 소식 0 — 함수 머리말 ②) — 이 판에서 그 가지는 한 번도 안 탄다. 이 마을이 200날 켬 판에서 캐러밴 닿은 틱에 새 소식을 얻은 횟수 ${nL(name[iso])} (51곳 평균 ${f2(2 * baseOn.learn.length / N)}). 광맥 판에서 이 마을 값표 첫 달라진 날 ${sp2 ? (sp2.first[iso] ?? '못 닿음') : '—'} · 주석 값 ${sp2 ? (sp2.firstTin[iso] ?? '못 닿음') : '—'}.\n`);
}
// 3 zone
C('## ③ 존 경계 (읽기만)\n');
C('단일 존 판(랩 · 서버 t577)에는 이웃 존 스텁(`u._xz`)이 **0**이라 이 판으로는 못 잰다 — 코드 읽기: `_t1625Desc` 는 `a._xz` 또는 `b._xz` 면 `undefined` 를 돌려 장부 밖으로 둔다(스냅 · 합 · 캐러밴 재경로 모두 `_xz` 제외). 호출 쪽(`_t1625Dest` · `_t1625PbOf` · `_t1625CarDesc`)은 `undefined` 를 받으면 **종전 줄**(스텁이 가진 핸드오프 값표 `_xzPrices` ≤1날 · 지금 값)을 탄다. 곧 다른 존 마을은 켬에서도 **끔과 같게** 지금 값표(≤1날 묵은 핸드오프)로 읽는다 — 소문 시각표를 안 거친다(표-읽는자리 18번 · 회부 ④). 이 판에서 직접 센 것: 스텁 0 · `T525` 두 존 판 안 돌림.\n');
// 4 daily caravan pair
{
  const L = baseOn.learn, cnt = new Map();
  for (const [d, a, b, sd] of L) { const k = a + '|' + b; cnt.set(k, (cnt.get(k) || 0) + 1); }
  // 날마다 오가는 쌍 = 무방향 쌍으로 모은 장부 칸 변경 횟수 최대
  const und = new Map(); for (const [k, v] of cnt) { const [a, b] = k.split('|'); const kk = [a, b].sort().join('|'); und.set(kk, (und.get(kk) || 0) + v); }
  const top = [...und.entries()].sort((x, y) => y[1] - x[1]).slice(0, 3);
  C('## ④ 캐러밴이 날마다 오가는 쌍 (소문보다 늘 새 소식인가)\n');
  C('장부 칸(A 가 B 를 아는 시각)이 캐러밴으로 바뀐 횟수가 가장 많은 쌍 셋(양방향 합 · 200날):\n');
  C('| 쌍 | 거리 | 소문 지연(날) | 장부 갱신 | 도착 때 캐러밴 소식 나이 평균(날) | 그 소문 나이(날) | 캐러밴이 더 새것(도착 틱) | 캐러밴이 이긴 날 몫(일일 읽기) |\n|---|---|---|---|---|---|---|---|');
  for (const [k, n] of top) {
    const [a, b] = k.split('|'), ia = name.indexOf(a), ib = name.indexOf(b), dl = del(ia, ib);
    const ev = L.filter((r) => (r[1] === a && r[2] === b) || (r[1] === b && r[2] === a));
    const ages = ev.map((r) => r[0] - r[3]), fresher = ev.filter((r) => (r[0] - r[3]) < dl).length;
    // 일일 읽기: 날 t 마다 (a→b) 가 아는 가장 새 캐러밴 소식 = 그 방향 마지막 갱신 snapDay
    let win = 0, tot = 0;
    for (const [x, y] of [[a, b], [b, a]]) {
      const evs = L.filter((r) => r[1] === x && r[2] === y).sort((p, q) => p[0] - q[0]); let ci = -1, cs = null;
      for (let t = 1; t <= 200; t++) { while (ci + 1 < evs.length && evs[ci + 1][0] <= t) { ci++; cs = evs[ci][3]; } tot++; if (cs != null && cs > t - dl) win++; }
    }
    C(`| ${a}↔${b} | ${dist[ia][ib]} | ${f2(dl)} | ${n} | ${f2(sum(ages) / ev.length)} | ${f2(dl)} | ${fresher}/${ev.length} | ${win}/${tot} = ${f2(win / tot)} |`);
  }
  // 전체
  let fr = 0, eq = 0, tt = 0;
  for (const [d, a, b, sd] of L) { const ia = name.indexOf(a), ib = name.indexOf(b); if (ia < 0 || ib < 0) continue; const dl = del(ia, ib), age = d - sd; tt++; if (age < dl) fr++; else if (age === dl) eq++; }
  C(`\n전체 장부 갱신 ${tt}번 가운데 도착 틱에 캐러밴 소식이 그 쌍의 소문 소식보다 **더 새것** ${fr}번(${f2(fr / tt * 100)}%) · 같음 ${eq}. 캐러밴 소식은 도착 틱에 꽂히지만 그 나이는 길 걸린 날(≈ 소문 지연 + 올림)이라 **늘 새것은 아니다** — 새것인 몫은 위 표. 한 번 꽂힌 소식은 소문이 그 시각을 지나가면(지연 ${f2(Math.min(...dist.flat().filter((x) => x > 0)) / sp)}~${f2(Math.max(...dist.flat()) / sp)}날 안) 낡는다 — "이긴 날 몫"이 그 뜻.\n`);
}
// 5 emptied
{
  const E = J('lab-on-empty'), Eo = J('lab-off-empty');
  C('## ⑤ 마을이 비어 버린 뒤 (낡은 소식으로 캐러밴이 빈 마을로 가나 · 닿아서 알게 되나)\n');
  if (E) {
    const m = E.meta.emptied, ei = E.names.indexOf(m.name), d0 = m.day;
    const after = (r) => r[0] >= d0, L = E.learn;
    const arrivedAtEmpty = L.filter((r) => r[1] === m.name && after(r)), arrivedBefore = L.filter((r) => r[1] === m.name && !after(r));
    const homeLearn = L.filter((r) => r[2] === m.name && after(r) && r[3] >= d0);
    const firstHome = homeLearn.length ? Math.min(...homeLearn.map((r) => r[0])) - d0 : null;
    const popEnd = E.pops[E.pops.length - 1][ei], pe = E.pops.map((p) => p[ei]);
    C(`판 \`T1625_OBS_EMPTY=30:20\`: 날 ${d0} 에 **${m.name}**(번호 ${ei} · 사람 ${m.pop}) 의 사람을 0 으로(한 칸 · 관찰기). 끝(날 100) 사람 ${popEnd}${pe.slice(d0).every((x) => x === 0) ? ' (그대로 빔)' : ''}.`);
    C(`- 빈 뒤 70날 동안 캐러밴이 이 빈 마을에 닿아 이 마을 장부에 새 소식이 꽂힌 횟수(도착 틱) **${arrivedAtEmpty.length}** (비기 전 29날 ${arrivedBefore.length}) — 낡은 소식으로 빈 마을로 간 캐러밴이 있다(소문 지연 ≤ 2날 동안 · 이후도 값표가 곳간을 읽어 가는 길은 끔과 같다).`);
    C(`- 빈 뒤 도착 틱 날: ${arrivedAtEmpty.map((r) => r[0]).join(', ') || '없음'} · 도착 소식을 낸 마을 ${arrivedAtEmpty.map((r) => r[2]).join(', ') || '—'}. 비기 전 29날 ${arrivedBefore.length}번(날마다 ${f2(arrivedBefore.length / 29)}) → 뒤 ${arrivedAtEmpty.length}번 — 빈 뒤에는 캐러밴이 거의 안 간다.`);
    C(`- 닿아서 알게 되나: 닿은 틱에 도착 마을(빈 마을)이 보낸 마을을 알고, 캐러밴은 **빈 마을의 그날 스냅(사람 0)** 을 싣고 돌아와 집에 내린다 → 집이 "빈 마을의 날 ≥ ${d0} 소식"을 얻은 장부 갱신 ${homeLearn.length}번 · 첫 번 = 빈 날 뒤 **${firstHome ?? '없음'}날**.`);
    // 끔 비교: 빈 마을 앞 교역 장부
    C(`- 비교(끔 \`lab-off-empty\`): 끔은 값을 곳간 합으로 즉시 읽으므로 빈 마을이 그날 값에 반영된다 — 끝 인구 켬 ${E.days[E.days.length - 1].pop} · 끔 ${Eo ? Eo.days[Eo.days.length - 1].pop : '—'} · 끝 빈 마을 켬 ${E.days[E.days.length - 1].empty} · 끔 ${Eo ? Eo.days[Eo.days.length - 1].empty : '—'}.`);
    C(`⇒ 소식이 낡아 빈 마을로 가는 길은 있고(≤ 소문 지연 날수) 닿으면 그 틱에 안다(캐러밴이 사람 0 스냅을 집에 싣고 감).\n`);
  }
}
// 6 founded
{
  const F = J('lab-on-found'), Fo = J('lab-off-found');
  C('## ⑥ 새로 선 마을\n');
  if (F && F.meta.founded && F.meta.founded.idx != null) {
    const m = F.meta.founded, nm = '새마을', L = F.learn, fd = F.meta.foundDist || [], pe = F.pops.map((p) => p[m.idx]);
    const learnedBy = L.filter((r) => r[2] === nm), learnsOf = L.filter((r) => r[1] === nm);
    const firstOther = learnedBy.length ? Math.min(...learnedBy.map((r) => r[0])) - m.day : null;
    const fdv = fd.filter((x) => x > 0 && isFinite(x));
    C(`판 \`T1625_OBS_FOUND=30:3\`: 날 ${m.day} 에 **${nm}**(번호 ${m.idx} · ${m.near} 곁 +600,+600 · \`createVillage\` 한 곳 · 사람 8)을 \`world.villages\` 에 붙인다(관찰기 · 집 행위 · 개간은 안 붙음). 거리: 새마을 ↔ 51곳 ${Math.min(...fdv)}~${Math.max(...fdv)}(소문 ${f2(Math.min(...fdv) / sp)}~${f2(Math.max(...fdv) / sp)}날). 끝 사람 ${pe[pe.length - 1] ?? '없음'}(빈 곳 ${F.days[F.days.length - 1].empty}).`);
    C(`- 다른 마을이 새마을을 안 첫날: 캐러밴 장부 갱신 첫 번 = 선 뒤 **${firstOther ?? '없음'}날** · 총 ${learnedBy.length}번 · 소문으로는 선 뒤 거리÷걸음 날(위 소문 ${f2(Math.min(...fdv) / sp)}~${f2(Math.max(...fdv) / sp)}날)에 장부 스냅이 쌓이기 시작해야 알게 된다(선 날 이전 스냅이 없어 모르면 합에서 빠진다 — 함수 머리말 ⑤).`);
    C(`- 새마을이 다른 마을을 아는 길: 장부 링 안(\`keep\` 날) 스냅 + 캐러밴 닿은 틱 ${learnsOf.length}번.`);
    C(`- 비교 끔: 끝 인구 켬 ${F.days[F.days.length - 1].pop} · 끔 ${Fo ? Fo.days[Fo.days.length - 1].pop : '—'}. 새마을 끝 사람 끔 ${Fo ? (Fo.pops[Fo.pops.length - 1][m.idx] ?? '없음') : '—'}.\n`);
  } else C('판이 안 섰다: ' + JSON.stringify(F && F.meta.founded) + '\n');
}
fs.writeFileSync(path.join(O, '표-코너.md'), cor.join('\n') + '\n');
console.log(cor.length, 'lines');
