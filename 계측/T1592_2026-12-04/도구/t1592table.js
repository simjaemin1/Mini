// [T1592 표 기계 — 읽기만] 두 판의 `.t1592.json` · 판 JSON 을 읽어 표_tools가름.md 를 쓴다.  node t1592table.js <off 폴더> <tools 폴더> <출력 md>
const fs = require('fs'), path = require('path');
const [A, B, OUT] = process.argv.slice(2);
const load = (d) => { const t = path.basename(d); return { t, j: JSON.parse(fs.readFileSync(path.join(d, t + '-1020.json'))), h: JSON.parse(fs.readFileSync(path.join(d, t + '-1020.json.t1592.json'))) }; };
const R = { off: load(A), tools: load(B) };
const f1 = (x) => (Math.round(x * 10) / 10).toString();
function ana(r) {
  const h = r.h, last = h.day[h.day.length - 1], first = h.day[0];
  const mixKey = new Map(h.vd.map((x) => [x[0] + '|' + x[1], x]));
  const cause = { fd: 0, nat: 0, rest: 0, war: 0, emig: 0, out: 0 };
  const jobDeath = {}, jobAll = {}, vilDeath = {}, vilOut = {}, ageDeath = [], addJob = {}, addVil = {};
  const mixN = {}; for (const x of h.vd) mixN[x[0] + '|' + x[1]] = 0;
  const byJob = {};  // 직업 × 까닭(분수)
  for (const p of h.rm) {
    const k = p[0] + '|' + p[1], job = p[3], w = {};
    if (p[5] === 'mix') { const x = mixKey.get(k); const n = x[2]; w.fd = x[3] / n; w.nat = x[4] / n; w.rest = x[5] / n; w.war = x[6] / n; w.emig = x[7] / n; w.out = x[8] / n; } else w[p[5]] = 1;
    for (const c in w) { cause[c] += w[c]; (byJob[job] = byJob[job] || {})[c] = ((byJob[job] || {})[c] || 0) + w[c]; }
    const d = (w.fd || 0) + (w.nat || 0) + (w.rest || 0); vilDeath[p[1]] = (vilDeath[p[1]] || 0) + d; vilOut[p[1]] = (vilOut[p[1]] || 0) + (w.out || 0);
  }
  const births = {}; for (const p of h.add) { if (p[5] === 'birth') { addJob[p[3]] = (addJob[p[3]] || 0) + 1; addVil[p[1]] = (addVil[p[1]] || 0) + 1; } }
  return { r, h, last, first, cause, byJob, vilDeath, vilOut, addJob, addVil };
}
const a = ana(R.off), b = ana(R.tools);
const L = [];
const rowT = (arr) => '| ' + arr.join(' | ') + ' |';
const cum = (x) => ({ pop0: x.h.pop0, popEnd: x.last[1], birth: x.last[2], back: x.last[3], rm: x.last[9], dead: x.last[4], fd: x.last[5], nat: x.last[6], war: x.last[7], emig: x.last[8] });
const ca = cum(a), cb = cum(b);
L.push('# T1592 · tools 가름 — 판 1020 · 200날 · 몸 세계 · off(`T1533_LOOT_TOOLS` 끔) ↔ tools');
L.push('', '관찰기 `도구/t1592death.js`(읽기만 · 세계 0) — econ 마을 명부를 날마다 견주어 빠진/는 사람을 센다. 표 기계 `도구/t1592table.js`. 판 폴더 둘은 같은 조건(sbc · 200날 · 시드 1020 · 힙 4608 · 같은 손잡이 · tools 만 `T1533_LOOT_TOOLS=tools`).', '');
L.push('## (a) 합계 — 장부 맞춤', '');
L.push(rowT(['칸', 'off', 'tools', '차(tools−off)']), rowT(['---', '---:', '---:', '---:']));
const ln = (n, x, y) => L.push(rowT([n, f1(x), f1(y), f1(y - x)]));
ln('첫 관찰(날 ' + a.h.pop0day + ') 인구', ca.pop0, cb.pop0); ln('끝 인구(날 ' + a.last[0] + ')', ca.popEnd, cb.popEnd);
ln('판 JSON 인구(eight.pop)', a.r.j.eight.pop, b.r.j.eight.pop);
ln('출생(새 id)', ca.birth, cb.birth); ln('들어옴(전에 빠졌던 id 가 다시 듦 · 이주 · 복귀)', ca.back, cb.back);
ln('빠진 사람 합', ca.rm, cb.rm);
ln('죽음 deadTot(econ 누계)', ca.dead, cb.dead); ln('판 JSON deadTot', a.r.j.deadTot, b.r.j.deadTot);
ln('  굶어 죽음(`_fdDeadTot`)', ca.fd, cb.fd); ln('  늙음(`_natDeadTot`)', ca.nat, cb.nat); ln('  인구식 기근 고리(deadTot − 둘)', ca.dead - ca.fd - ca.nat, cb.dead - cb.fd - cb.nat);
ln('전사(`_warDeadTot` — deadTot 밖)', ca.war, cb.war); ln('마을 떠남(`_emigTot`)', ca.emig, cb.emig);
ln('그 밖 나감(= 빠진 합 − deadTot − 전사 − 떠남 · 음수 = 떠난 사람이 같은 날 다른 마을에 들어 명부 차에 안 보인 몫 · 도적 전환 conv/exo 는 둘 다 0)', ca.rm - ca.dead - ca.war - ca.emig, cb.rm - cb.dead - cb.war - cb.emig);
const bs = (x) => x.r.h.bstats || {};
for (const k of ['conv', 'exo', 'loot', 'starve', 'disband', 'supDead', 'peak', 'dens', 'denForm']) ln('도적 stats.' + k + (k === 'loot' ? ' (약탈 = raids)' : ''), bs(a)[k] | 0, bs(b)[k] | 0);
ln('판 JSON 도적 loot', (a.r.j.bandit || {}).loot | 0, (b.r.j.bandit || {}).loot | 0);
ln('행상 피살 tradersKilled', a.r.j.tradersKilled, b.r.j.tradersKilled);
ln('끝 단원 합 · 단 수', a.last[11], b.last[11]); L.push(rowT(['끝 단 수', a.last[12], b.last[12], b.last[12] - a.last[12]]));
L.push('', '맞춤(인구 = 처음 + 출생 + 들어옴 − 빠짐):', '');
for (const [n, x] of [['off', ca], ['tools', cb]]) L.push(`- ${n}: ${x.pop0} + ${x.birth} + ${x.back} − ${x.rm} = ${x.pop0 + x.birth + x.back - x.rm} ↔ 끝 인구 ${x.popEnd} ${x.pop0 + x.birth + x.back - x.rm === x.popEnd ? '(맞음)' : '(안 맞음)'} · 관찰기 deadTot ${x.dead} ↔ 판 JSON ${(n === 'off' ? a : b).r.j.deadTot} ${x.dead === (n === 'off' ? a : b).r.j.deadTot ? '(맞음)' : '(안 맞음)'}`);
L.push('', '※ 사람 단위 까닭은 "마을-날"의 econ 누계 증분으로 갈랐다. 한 마을 그날에 까닭이 둘 이상이면(mix) 그 사람들에게 증분 비율로 분수 배분했다(아래 직업 · 마을 표의 소수). 관찰기는 하루 한 번(장부 scanDay 뒤) 보므로 같은 날 태어나 죽은 사람은 명부 차에 안 보이나 누계 증분(죽음)은 잡힌다 — 그 차이는 위 "맞춤"에 드러난다.');
// 까닭 × 직업
L.push('', '### 죽음(deadTot 몫) 직업별 — 굶음 · 늙음 · 기근고리', '');
const jobs = [...new Set([...Object.keys(a.byJob), ...Object.keys(b.byJob)])];
const dsum = (m) => (m ? (m.fd || 0) + (m.nat || 0) + (m.rest || 0) : 0);
jobs.sort((x, y) => dsum(b.byJob[y]) + dsum(a.byJob[y]) - dsum(b.byJob[x]) - dsum(a.byJob[x]));
L.push(rowT(['직업', 'off 죽음', 'tools 죽음', '차', 'off 굶음/늙음/기근고리', 'tools 굶음/늙음/기근고리', 'off 나감(전사·떠남·그 밖)', 'tools 나감']), rowT(['---', '---:', '---:', '---:', '---', '---', '---', '---']));
const tri = (m) => m ? [m.fd || 0, m.nat || 0, m.rest || 0].map(f1).join('/') : '0/0/0';
const oth = (m) => m ? f1((m.war || 0) + (m.emig || 0) + (m.out || 0)) : '0';
for (const j of jobs) L.push(rowT([j, f1(dsum(a.byJob[j])), f1(dsum(b.byJob[j])), f1(dsum(b.byJob[j]) - dsum(a.byJob[j])), tri(a.byJob[j]), tri(b.byJob[j]), oth(a.byJob[j]), oth(b.byJob[j])]));
// 마을
L.push('', '### 마을별 죽음 — 차가 큰 위 12 + 아래 3', '');
const names = a.h.names; const vs = names.map((n, i) => [i, n, a.vilDeath[i] || 0, b.vilDeath[i] || 0]); vs.sort((x, y) => (y[3] - y[2]) - (x[3] - x[2]));
L.push(rowT(['마을', 'off 죽음', 'tools 죽음', '차', 'off 끝 인구', 'tools 끝 인구', 'off 출생', 'tools 출생']), rowT(['---', '---:', '---:', '---:', '---:', '---:', '---:', '---:']));
for (const x of vs.slice(0, 12).concat(vs.slice(-3))) L.push(rowT([x[1], f1(x[2]), f1(x[3]), f1(x[3] - x[2]), a.h.popNow[x[0]], b.h.popNow[x[0]], a.addVil[x[0]] || 0, b.addVil[x[0]] || 0]));
const nz = (o) => Object.values(o).filter((v) => v > 0).length;
L.push('', `죽음이 있는 마을 수: off ${nz(a.vilDeath)} · tools ${nz(b.vilDeath)} / 마을 ${names.length}. 위 12곳 차 합 ${f1(vs.slice(0, 12).reduce((s, x) => s + x[3] - x[2], 0))} ↔ 전체 차 ${cb.dead - ca.dead}(전사·떠남 포함 전 마을의 deadTot 합이 아니라 죽음 몫만).`);
// 죽은 날(구간)
L.push('', '### 죽음 · 출생 · 빠짐 — 날 구간(50날)', '');
const bucket = (x) => { const o = {}; for (const p of x.h.rm) { const k = Math.floor(p[0] / 50) * 50; o[k] = o[k] || { rm: 0 }; o[k].rm++; } return o; };
const ba = bucket(a), bb = bucket(b);
L.push(rowT(['날', 'off 빠짐', 'tools 빠짐']), rowT(['---', '---:', '---:']));
for (const k of [0, 50, 100, 150]) L.push(rowT([k + '~' + (k + 49), (ba[k] || {}).rm | 0, (bb[k] || {}).rm | 0]));
// 죽은 나이
const ageStat = (x) => { const v = x.h.rm.filter((p) => p[5] === 'fd' || p[5] === 'nat' || p[5] === 'rest').map((p) => p[4]).sort((p, q) => p - q); return v.length ? `n=${v.length} · 중앙 ${f1(v[v.length >> 1])} · 평균 ${f1(v.reduce((s, y) => s + y, 0) / v.length)}` : '-'; };
L.push('', `단일 까닭 죽음의 나이: off ${ageStat(a)} · tools ${ageStat(b)}`);
// (b) 날표
L.push('', '## (b) 10날마다 — off ↔ tools', '');
L.push(rowT(['날', 'off 인구', 'tools 인구', 'off 출생누계', 'tools 출생누계', 'off 죽음누계(굶/늙/고리)', 'tools 죽음누계(굶/늙/고리)', 'off 전사+떠남', 'tools 전사+떠남', 'off 약탈', 'tools 약탈', 'off 단원', 'tools 단원']), rowT(Array(13).fill('---')));
const at = (x, d) => { let best = null; for (const r of x.h.day) if (r[0] <= d) best = r; return best; };
for (let d = 10; d <= 200; d += 10) { const p = at(a, d), q = at(b, d); if (!p || !q) continue; L.push(rowT([d, p[1], q[1], p[2], q[2], `${p[4]} (${p[5]}/${p[6]}/${p[4] - p[5] - p[6]})`, `${q[4]} (${q[5]}/${q[6]}/${q[4] - q[5] - q[6]})`, p[7] + p[8], q[7] + q[8], p[10][2], q[10][2], p[11], q[11]])); }
L.push('', '날표의 날은 관찰기가 본 가장 가까운 앞 날. 약탈 = 도적 stats.loot 누계. 출생 = 새 id 누계(`back` 제외).');
L.push('', '## (c) 요약', '', '(아래는 손으로 쓴다 — 위 수치 근거)');
fs.writeFileSync(OUT, L.join('\n') + '\n');
console.log(L.length, 'lines');
