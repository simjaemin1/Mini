// T2018 표 — node table.js <이름>=<판 폴더(sbc-* 들어 있는 곳)> ... [--seeds 1020,7,42]
// 판 JSON(여덟 수 · 빈 · 털려 죽은 행상) · fd-deaths(굶어 죽음 합) · 관찰기 t2018(마을별 굶어 죽음 · 벽에 붙는 몸) · 존 로그(캐러밴 · 도적 · 전쟁 요약)
'use strict';
const fs = require('fs'), path = require('path');
const FOOD = new Set(['food', 'fish', 'meat', 'cooked_food', 'rice', 'wheat', 'barley', 'millet', 'bean', 'berry', 'fruit', 'herb_food']);
const seeds = (process.argv.find((a) => a.startsWith('--seeds=')) || '--seeds=1020,7,42').slice(8).split(',');
const pairKey = (a, b) => [a, b].sort().join('↔');
function one(dir, seed, obs) {
  const J = JSON.parse(fs.readFileSync(path.join(dir, `sbc-${seed}.json`)));
  const F = JSON.parse(fs.readFileSync(path.join(dir, `sbc-${seed}.fd-deaths.json`)));
  const r = { seed, pop: J.eight.pop, starve: F.fdDeadTot, empty: J.empty, eight: J.eight, tradersKilledJson: J.tradersKilled, bandit: J.bandit };
  let dep = 0, food = 0, enc = 0, fled = 0, repel = 0, robbedOther = 0, kTrader = 0, kGuard = 0, kBandit = 0, loot = 0, lootFood = 0;
  const pairDep = new Map(), pairRob = new Map(), gangs = new Set(), outc = new Map();
  let lastWar = '';
  const rd = /캐러밴#(\d+) 출발: (\S+)→(\S+) (\w+)×(\d+)/, rr = /캐러밴#(\d+) 귀환 출발: (\S+)→(\S+) (\w+)×(\d+)/;
  const re = /D(\d+) 캐러밴#(\d+)\((\S+)→(\S+) (가는 길|귀로)[^)]*\) ↔ 도적단#(\d+) (\d+)명 — (.*?) \[T/;
  const rl = /D(\d+) 약탈 (\S+)→(\S+) (\w+) ([\d.]+) → 단#/;
  for (const line of fs.readFileSync(path.join(dir, `sbc-${seed}.log`), 'utf8').split('\n')) {
    let m = rd.exec(line);
    if (m) { dep++; const k = pairKey(m[2], m[3]); pairDep.set(k, (pairDep.get(k) || 0) + 1); if (FOOD.has(m[4])) food += +m[5]; continue; }
    m = rr.exec(line); if (m) { if (FOOD.has(m[4])) food += +m[5]; continue; }
    if (/전쟁 day \d+:/.test(line)) { lastWar = line; continue; }
    if (line.indexOf('[도적]') < 0) continue;
    m = re.exec(line);
    if (m) { enc++; gangs.add(m[6]); const o = m[8]; const k = pairKey(m[3], m[4]);
      const kind = /달아났다/.test(o) ? 'fled' : /물리쳤다/.test(o) ? 'repel' : 'other'; outc.set(kind + ':' + o.replace(/[\d.]+/g, 'N').slice(0, 60), (outc.get(kind + ':' + o.replace(/[\d.]+/g, 'N').slice(0, 60)) || 0) + 1);
      if (kind === 'fled') fled++; else if (kind === 'repel') repel++; else robbedOther++;
      if (kind !== 'repel') pairRob.set(k, (pairRob.get(k) || 0) + 1);
      const d = /쓰러짐 호위 (\d+) · 행상 (\d+) · 도적 (\d+)/.exec(o); if (d) { kGuard += +d[1]; kTrader += +d[2]; kBandit += +d[3]; }
      continue; }
    m = rl.exec(line); if (m) { loot++; if (FOOD.has(m[4])) lootFood += +m[5]; }
  }
  const w = /전투 (\d+)\(공승(\d+)\/방승(\d+)\) 사상 (\d+)/.exec(lastWar) || [];
  const top = [...pairRob].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => `${k} ${n}/${pairDep.get(k) || 0}`);
  Object.assign(r, { dep, tradeFood: Math.round(food), enc, robbed: enc - repel, fled, repel, robbedOther, robPct: dep ? +(100 * (enc - repel) / dep).toFixed(2) : 0,
    kTrader, kGuard, kBandit, loot, lootFood: Math.round(lootFood), gangsSeen: gangs.size, top,
    war: { battles: +w[1] || 0, atkWin: +w[2] || 0, defWin: +w[3] || 0, cas: +w[4] || 0 }, outcomes: Object.fromEntries(outc) });
  if (obs && obs.fight) Object.assign(r, { fdBy: obs.fd || null, stuckFight: obs.fight.length, stuckRet: obs.ret.length, stuckRetRout: obs.ret.filter((x) => x.rout).length, retGroups: obs.retGroups, fights: obs.fights });
  return r;
}
const rows = [];
for (const a of process.argv.slice(2).filter((x) => !x.startsWith('--'))) {
  const [name, base] = a.split('=');
  const dir = fs.readdirSync(base).filter((x) => x.startsWith('sbc-')).map((x) => path.join(base, x))[0];
  // 관찰기 파일은 시드 차례로 생긴다(판틀이 1020 → 7 → 42 차례) — 고친 때 차례로 짝짓는다
  const obsF = fs.readdirSync(base).filter((x) => /^obs\.\d+\.json$/.test(x)).map((x) => path.join(base, x)).sort((p, q) => fs.statSync(p).birthtimeMs - fs.statSync(q).birthtimeMs);
  seeds.forEach((s, i) => { if (!fs.existsSync(path.join(dir, `sbc-${s}.json`))) return; const o = obsF[i] ? JSON.parse(fs.readFileSync(obsF[i])) : null; rows.push({ arm: name, ...one(dir, s, o) }); });
}
for (const r of rows) console.log(JSON.stringify(r));
