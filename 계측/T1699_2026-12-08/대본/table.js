// T1699 표: node table.js <S 폴더> <판 폴더>   (읽기만 — 탐침 파일 → 판/표.md · 판/표.json)
'use strict';
const fs = require('fs'), path = require('path');
const S = process.argv[2], PAN = process.argv[3];
const R = path.join(__dirname, '..', '..', '..');
const K = require(path.join(R, 'server', 'kcal.js')), WG = require(path.join(R, 'server', 'weights.js'));
const rd = (f) => fs.existsSync(f) ? fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse) : [];
const LED = rd(path.join(S, 'anone.t1699.led.jsonl')), FUN = rd(path.join(S, 'anone.t1699.fun.jsonl')), TOPD = rd(path.join(S, 'anone.t1699.top.jsonl'));
const TOP = ['광산1', '임업5', '농촌14', '광산3', '농촌6'];
const out = []; const J = {};
const p = (s) => out.push(s);
const f0 = (x) => (x == null || !isFinite(x)) ? '—' : Math.round(x).toLocaleString('en-US');
const f1 = (x) => (x == null || !isFinite(x)) ? '—' : (+x).toFixed(1);
const pc = (a, b) => b ? (100 * a / b).toFixed(1) : '—';
// ── 장부 줄 → 갈래 ── (줄 번호는 탐침이 주입한 뒤의 줄: sim-v2 는 원본 +2(2175 → 2177 출발 · 2679 → 2681 도착 · 2781 → 2783 되삼 · 2838 → 2840 귀환 · 2844 → 2846 교역세) · economy-sim 은 6400 줄 뒤 +1)
function cat(label) {
  const [site] = label.split('|'); const fn = site.split(':')[0]; const ln = parseInt(site.split(':')[2] || '0', 10);
  if (label === 'REWRAP' || label.startsWith('REWRAP')) return 'X 곳간 바꿔침';
  if (label.includes('huntToGranary')) return '+ 몸 사냥';
  if (label.includes('harvestToGranary')) return '+ 몸 밭 거둠';
  if (label.includes('fishToGranary')) return '+ 몸 고기잡이';
  if (label.includes('forageToGranary')) return '+ 몸 채집';
  if (fn === 'addProduce') return '+ econ 식 · ' + (label.split('|')[1] || '?');
  if (fn === '_caravanTrade' && ln < 2730) return '+ 대상 들어옴(받는 마을)';
  if (fn === '_homeDepositV2' && ln < 2843) return '+ 대상 들어옴(돌아온 짐)';
  if (fn === 'tickTradeV2Steps') return '− 대상 나감(출발 짐)';
  if (fn === '_caravanTrade') return '− 대상 나감(되사 가는 짐)';
  if (fn === '_homeDepositV2') return '− 세금(교역세)';
  if (fn === 'consumeFood') return '− 먹음 econ 끼니';
  if (fn === 'tickSubsistence') return '− 먹음 econ 생계';
  if (fn === 'tickVillage' && ln >= 6680) return '− 먹음 econ 약초';
  if (fn === 'tickDecay') return '− 썩음';
  if (fn === '_lifeDailySteps') return '− 약초(몸 요양)';
  if (fn === '_t1080Pack') return '− 이주 짐 꾸림(떠나는 몸)';
  if (fn === '_t1080Arrive') return '+ 이주 짐 부림(닿은 몸)';
  if (/tribute|Tribute|공물/.test(label)) return '± 공물';
  if (/seed|Seed|sow|Sow|plant/.test(label)) return '− 씨';
  if (/tax|Tax/.test(label)) return '− 세금';
  return '? ' + label.replace(/\|[^|]*$/, '');
}
function agg(rows) {   // 창 × 마을 줄들 → 갈래 합
  const c = {}; let head = 0, tail = 0, sum = 0, gap = 0, hs = 0, sfe = 0;
  for (const r of rows) { head += r.head; tail += r.tail; sum += r.sum; gap += r.gap; hs += r.hs; sfe += r.sfe;
    for (const [k, a] of Object.entries(r.fl)) { const g = cat(k); c[g] = (c[g] || 0) + a[0]; } }
  return { c, head, tail, sum, gap, hs, sfe };
}
const wins = [...new Set(LED.map((r) => r.d1))].sort((a, b) => a - b);
const byW = (d1, pred) => LED.filter((r) => r.d1 === d1 && (!pred || pred(r)));
// ── ② 장부 표(세계 · 다섯) ──
const allCats = new Set(); for (const r of LED) for (const k of Object.keys(r.fl)) allCats.add(cat(k));
const cats = [...allCats].sort();
function ledTable(title, pred) {
  p(`\n### ${title}\n`);
  p('| 창 | 머리 | ' + cats.join(' | ') + ' | 꼬리 | 틈(무게 고정) | 틈 % | 신선 틈(로트 썩음 · 자름) |');
  p('|' + '---|'.repeat(cats.length + 6));
  const T = { head: 0, tail: 0, gap: 0, c: {}, sgap: 0, inflow: 0 };
  const rowsJ = [];
  for (const d1 of wins) {
    const A = agg(byW(d1, pred)); const d0 = byW(d1, pred)[0] ? byW(d1, pred)[0].d0 : '';
    const inflow = Object.entries(A.c).filter(([k, v]) => k.startsWith('+')).reduce((s, [, v]) => s + Math.max(0, v), 0);
    const thr = Math.max(1, A.head, inflow);
    const sgap = (A.sfe - A.hs) - A.sum;
    p(`| ${d0}~${d1} | ${f0(A.head)} | ` + cats.map((k) => f0(A.c[k] || 0)).join(' | ') + ` | ${f0(A.tail)} | ${f1(A.gap)} | ${(100 * Math.abs(A.gap) / thr).toFixed(3)} | ${f0(sgap)} |`);
    rowsJ.push({ d0, d1, head: A.head, tail: A.tail, gap: A.gap, sgap, c: A.c, inflow });
    for (const [k, v] of Object.entries(A.c)) T.c[k] = (T.c[k] || 0) + v; T.gap += A.gap; T.sgap += sgap; T.inflow += inflow;
  }
  return { rowsJ, T };
}
p('# T1699 표 — seed 1020 · anone(아홉 켬 · 몸 상한 없음) · 날 0 ~ 129\n');
p('단위: 식량등가(FE = 사람-하루). 갈래 = 곳간 쓰기 한 줄마다 부른 함수(:파일:줄). 틈(무게 고정) = 꼬리 − 머리 − Σ쓰기. 신선 틈 = 신선(로트 썩음 뺀) 곳간 변화 − Σ쓰기(쓰기 없이 줄어드는 몫).');
const W = ledTable('세계 (100 마을 합)', null);
J.world = W.rowsJ; J.worldTot = W.T;
J.top = {};
for (const t of TOP) { const x = ledTable(t, (r) => r.name === t); J.top[t] = x.rowsJ; }
const top5 = ledTable('굶는 다섯 합', (r) => TOP.includes(r.name)); J.top5 = top5.rowsJ;
// 안 잡힌 이름(?)
const unk = {}; for (const r of LED) for (const [k, a] of Object.entries(r.fl)) { const g = cat(k); if (g.startsWith('?') || g.startsWith('X')) unk[k] = (unk[k] || 0) + a[0]; }
p('\n### 갈래에 안 든 쓰기 줄(이름 그대로)\n');
for (const [k, v] of Object.entries(unk).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 15)) p(`- \`${k}\` ${f1(v)}`);
J.unk = unk;
// ── 날 0 ~ 99 들어옴 몫 ──
const IN = {}; let INt = 0;
for (const r of LED) if (r.d1 <= 99) for (const [k, a] of Object.entries(r.fl)) { const g = cat(k); if (g.startsWith('+') && a[0] > 0) { IN[g] = (IN[g] || 0) + a[0]; INt += a[0]; } }
p('\n### 날 0 ~ 99 곳간 들어옴 몫(세계)\n');
p('| 갈래 | FE | 몫 % |\n|---|---|---|');
for (const [k, v] of Object.entries(IN).sort((a, b) => b[1] - a[1])) p(`| ${k} | ${f0(v)} | ${pc(v, INt)} |`);
J.in0_99 = { IN, INt };
// 날 0 ~ 99 · 첫 거둠 앞 같은 표(다섯)
// ── ③ 어부 · 채집 몸 ──
const kgFish = WG.kgOf('fish'), uFish = K.econUnitsOf('fish', 1);
const itemU = (it) => K.econUnitsOf(it, 1) || 0;
function handSplit(pred, job, items) {   // items: 그 일의 제 잡이 품목만(다른 품목 · '*' 는 따로 셈)
  const o = { caught: 0, caughtU: 0, toGran: 0, eat: 0, gone: 0, other: {}, bodyDays: 0, econFE: 0, econDays: 0, sites: {}, offItem: {} };
  for (const r of LED) { if (!pred(r)) continue;
    o.bodyDays += (r.jobB && r.jobB[job]) || 0; o.econDays += (r.jobE && r.jobE[job]) || 0;
    for (const [k, a] of Object.entries(r.fl)) if (k.startsWith('addProduce') && k.split('|')[1] === job) o.econFE += a[0];
    for (const [k, a] of Object.entries(r.hf || {})) {
      const parts = k.split('|'); const it = parts[parts.length - 1], jb = parts[parts.length - 2], site = parts[0];
      if (jb !== job) continue;
      const q = a[2], u = it === '*' ? a[0] : q * itemU(it);
      if (items && !items.includes(it)) { o.offItem[site.split(':')[0] + '|' + it] = (o.offItem[site.split(':')[0] + '|' + it] || 0) + u; continue; }
      o.sites[site + '|' + it] = (o.sites[site + '|' + it] || 0) + u;
      if (u > 0 && it !== '*') { o.caught += q; o.caughtU += u; continue; }
      const fn = site.split(':')[0];
      if (/[Dd]eath|_bxDie/.test(site)) o.gone += -u;
      else if (/Granary|Deliver|Deposit|Give|Put/.test(fn)) o.toGran += -u;
      else if (/[Ee]at|[Mm]eal|[Hh]unger|Food|_t1316|_lifeEat/.test(fn)) o.eat += -u;
      else if (/^(GONE|LEFT|SWAP)$/.test(site) || parts.includes('DEL')) o.gone += -u;
      else o.other[site] = (o.other[site] || 0) - u;
    }
  }
  return o;
}
p('\n### 어부 몸 — 잡은 것과 간 곳(세계 · 날 0 ~ 129)\n');
const FI = handSplit(() => true, 'fisher', ['fish']); J.fisher = FI;
const FO = handSplit(() => true, 'forager', ['mushroom', 'berry', 'herb', 'nut', 'walnut', 'acorn', 'chestnut', 'wild_greens']); J.forager = FO;
for (const [nm, o, kgPer] of [['어부', FI, kgFish], ['채집꾼', FO, null]]) {
  const oth = Object.values(o.other).reduce((s, v) => s + v, 0);
  const left = o.caughtU - o.toGran - o.eat - o.gone - oth;
  p(`- ${nm} 몸-날 ${f0(o.bodyDays)} · 잡음 ${f0(o.caught)} 개(${f1(o.caughtU)} FE${kgPer ? ' · ' + f0(o.caught * kgPer) + ' kg' : ''}) → 몸-날당 ${o.bodyDays ? (kgPer ? (o.caught * kgPer / o.bodyDays).toFixed(2) + ' kg' : (o.caughtU / o.bodyDays).toFixed(3) + ' FE') : '—'}`);
  p(`  - 간 곳(FE 몫): 곳간 ${pc(o.toGran, o.caughtU)} % · 손에서 먹음 ${pc(o.eat, o.caughtU)} % · 사라짐(죽음 · 바꿔침 · 지움) ${pc(o.gone, o.caughtU)} % · 그 밖 ${pc(oth, o.caughtU)} % · 손에 남음 ${pc(left, o.caughtU)} %`);
  p(`  - 같은 마을 · 같은 날 econ 식 ${nm} 산출: ${f1(o.econFE)} FE(${kgPer ? f0(o.econFE * (K.DAY_KCAL || 2450) / 495) + ' kg · ' : ''}econ 사람-날 ${f0(o.econDays)} · 사람-날당 ${o.econDays ? (o.econFE / o.econDays).toFixed(3) : '—'} FE)`);
  p('  - 제 잡이 아닌 손 쓰기(따로 · FE · \'*\' = 떠난 · 바꿔친 손 전체 어림): ' + (Object.entries(o.offItem).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 6).map(([k, v]) => `\`${k}\` ${f1(v)}`).join(' · ') || '없음'));
  p('  - 손 쓰기 자리: ' + Object.entries(o.sites).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 8).map(([k, v]) => `\`${k}\` ${f1(v)}`).join(' · '));
}
// 어부 마을 × 창(같은 날 · 같은 마을) 상위 10
p('\n#### 어부 몸 vs econ 식 어부 — 마을 × 10날 창(몸 잡음 상위 12 줄)\n');
p('| 창 | 마을 | 몸 어부-날 | 몸 잡음 kg | 몸-날당 kg | econ 어부-날 | econ 식 fish FE | econ kg | econ 사람-날당 kg |\n|---|---|---|---|---|---|---|---|---|');
const fr = [];
for (const r of LED) { const bd = (r.jobB && r.jobB.fisher) || 0; let q = 0; for (const [k, a] of Object.entries(r.hf || {})) { const ps = k.split('|'); if (ps[ps.length - 2] === 'fisher' && ps[ps.length - 1] === 'fish' && a[2] > 0) q += a[2]; }
  let e = 0; for (const [k, a] of Object.entries(r.fl)) if (k.startsWith('addProduce') && k.split('|')[1] === 'fisher') e += a[0];
  fr.push({ w: `${r.d0}~${r.d1}`, n: r.name, bd, kg: q * kgFish, ed: (r.jobE && r.jobE.fisher) || 0, e }); }
for (const x of fr.sort((a, b) => b.kg - a.kg).slice(0, 12)) p(`| ${x.w} | ${x.n} | ${x.bd} | ${f1(x.kg)} | ${x.bd ? (x.kg / x.bd).toFixed(2) : '—'} | ${x.ed} | ${f1(x.e)} | ${f0(x.e * 2450 / 495)} | ${x.ed ? (x.e * 2450 / 495 / x.ed).toFixed(2) : '—'} |`);
// ── ④ 대상(다섯 · 날 60 ~ 110) ──
p('\n### 굶는 다섯 마을로 가는 먹을 것 대상(날 60 ~ 110)\n');
const arr = {}; for (const r of LED) { if (!TOP.includes(r.name) || r.d1 < 60 || r.d0 > 110) continue; for (const [k, a] of Object.entries(r.fl)) if (cat(k) === '+ 대상 들어옴(받는 마을)') { const it = k.split('|').pop(); const o = arr[r.name] || (arr[r.name] = { n: 0, fe: 0, kg: 0, it: {} }); o.n += a[1]; o.fe += a[0]; o.it[it] = (o.it[it] || 0) + a[0]; } }
let arrN = 0, arrFE = 0; for (const o of Object.values(arr)) { arrN += o.n; arrFE += o.fe; }
p(`- 도착(창 날 60 ~ 119 · 받는 마을 곳간 쓰기): ${arrN} 번 · ${f1(arrFE)} FE ≈ ${f0(arrFE * 2450 / 3400)} kg(곡물 3,400 kcal/kg 어림)`);
for (const t of TOP) { const o = arr[t]; p(`  - ${t}: ${o ? o.n + ' 번 · ' + f1(o.fe) + ' FE · ' + Object.entries(o.it).map(([k, v]) => k + ' ' + f1(v)).join(', ') : '0'}`); }
J.arr = { arr, arrN, arrFE };
// 깔때기
const ST = { pairs: 0, skip: 0, notNear: 0, near: 0, reached: 0, pos: 0, best: 0, lau: 0 }; const bySrc = {}; const tdH = {};
let wonFood = 0, wonOther = 0; const wonRes = {};
for (const x of FUN) { if (x.d < 60 || x.d > 110) continue; for (const o of x.rows) {
  const [d, a, b] = o.k.split('|'); ST.pairs++;
  if (o.skipLoop && o.s === 0) { ST.skip++; continue; }
  if (!o.near) ST.notNear++; else ST.near++;
  if (o.s >= 2) ST.reached++; if (o.s >= 3) ST.pos++; if (o.s >= 4) ST.best++; if (o.s >= 5) ST.lau++;
  const k = a; const sb = bySrc[k] || (bySrc[k] = { pairs: 0, near: 0, reached: 0, pos: 0, best: 0, lau: 0, td: o.td, pp: x.pp ? x.pp[a] : null, to: {} }); sb.pairs++; if (o.near) sb.near++; if (o.s >= 2) sb.reached++; if (o.s >= 3) sb.pos++; if (o.s >= 4) sb.best++; if (o.s >= 5) sb.lau++; sb.to[b] = (sb.to[b] || 0) + 1;
  if (o.td != null) tdH[o.td] = (tdH[o.td] || 0) + 1;
  if (o.won) { const fr = ['wheat', 'barley', 'sorghum', 'soybean', 'rice', 'millet', 'meat', 'fish', 'vegetable', 'fruit', 'food'].includes(o.won[0]); wonRes[o.won[0]] = (wonRes[o.won[0]] || 0) + 1; }
} }
p(`\n깔때기(보내는 마을 그날 먹을 것 후보 있음 × 받는 마을 ∈ 다섯 · 날 × 짝): 짝 ${ST.pairs}`);
p('| 칸 | 짝 수 | 앞 칸 대비 남음 % |\n|---|---|---|');
const stg = [['0 후보 있음(고리 안 돎 — 여유 일손 0)', ST.skip, ST.pairs], ['1 후보 있음(고리 돎)', ST.pairs - ST.skip, ST.pairs], ['1a 받는 마을이 가까운 20 안', ST.near, ST.pairs - ST.skip], ['2 다리 계산됨(막힘 · 이미 보냄 · 정보 거리 통과)', ST.reached, ST.near], ['3 남는 값 > 0', ST.pos, ST.reached], ['4 그 고리 최고 다리', ST.best, ST.pos], ['5 출발(기회비용 관문 통과)', ST.lau, ST.best]];
for (const [n, v, prev] of stg) p(`| ${n} | ${v} | ${pc(v, prev)} |`);
p('\n길 날(보내는 → 받는) 분포: ' + Object.entries(tdH).sort((a, b) => +a[0] - +b[0]).map(([k, v]) => `${k}날 ${v}`).join(' · '));
p('\n그 고리의 실제 최고 다리 품목(짝 기준): ' + Object.entries(wonRes).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => `${k} ${v}`).join(' · '));
p('\n보내는 마을(짝 많은 12) — 그날 1인 FE 는 마지막 날 값:');
p('| 보내는 마을 | 짝 | 가까운20 | 다리 계산 | 이익>0 | 최고 | 출발 | 길 날 | 받는 마을 |\n|---|---|---|---|---|---|---|---|---|');
for (const [k, o] of Object.entries(bySrc).sort((a, b) => b[1].pairs - a[1].pairs).slice(0, 12)) p(`| ${k} | ${o.pairs} | ${o.near} | ${o.reached} | ${o.pos} | ${o.best} | ${o.lau} | ${o.td} | ${Object.entries(o.to).map(([a, b]) => a + ' ' + b).join(', ')} |`);
J.funnel = { ST, bySrc, tdH, wonRes };
// 다섯 마을 날 줄(fd)
p('\n### 다섯 마을 날 줄(날 40 ~ 129 · 10 날마다)\n');
p('| 날 | ' + TOP.map((t) => t + ' 사람 · 곳간 FE · 굶어 죽음 누적').join(' | ') + ' |\n|' + '---|'.repeat(TOP.length + 1));
for (let d = 40; d <= 129; d += 10) { const row = TOP.map((t) => { const x = TOPD.find((y) => y.d === d && y.name === t); return x ? `${x.pop} · ${f0(x.fe)} · ${x.fd}` : '—'; }); p(`| ${d} | ${row.join(' | ')} |`); }
fs.writeFileSync(path.join(PAN, '표.md'), out.join('\n') + '\n');
fs.writeFileSync(path.join(PAN, '표.json'), JSON.stringify(J));
console.log(out.join('\n'));
