// T1820 끔 ↔ 켬 견줌: 전사가 된 사람 · 장부 일 사람날 · 굶어 죽음 · 사람 · 방어 편성(날 200)
const fs = require('fs'), zlib = require('zlib');
const J = (f) => JSON.parse(fs.readFileSync(f));
function arm(label, pick, runDir, seg, fdFile, war, wday, from, to) {
  const o = J(pick), ev = o.ev.filter((e) => e.d > from && e.d <= to);
  const ins = ev.filter((e) => e.dir === 'in'), outs = ev.filter((e) => e.dir === 'out');
  const fromJ = {}; for (const e of ins) fromJ[e.from] = (fromJ[e.from] || 0) + 1;
  const fdAt = ins.map((e) => (o.day[e.d] && o.day[e.d][e.v]) ? o.day[e.d][e.v][5] : null).filter((x) => x != null).sort((a, b) => a - b);
  const back = ins.filter((e) => outs.some((x) => x.v === e.v && x.d > e.d && x.d <= e.d + 50)).length;
  const L = J(`${runDir}/${seg}.t1696obs`).ledger; const bi = []; for (let d = from; d < to; d += 50) bi.push(Math.floor(d / 50));
  const J0 = {}; let pd = 0; for (const n in L) for (const b of bi) { const x = L[n].blk[b]; if (!x) continue; pd += x.pd; for (const [j, c] of Object.entries(x.jobs)) J0[j] = (J0[j] || 0) + c; }
  const fd = J(fdFile); const fdAtD = (d) => { const r = fd.rows.find((x) => x[0] === d); return r ? r[1] : null; };
  let defl = ''; if (war) { const w = J(war)[wday]; if (w) { let def = 0, sw = 0, ch = 0, left = 0, bzl = 0;
    for (const r of w.rows) { if (!r.def) continue; const c = r.def.comp; def += r.def.total; ch += c.champion; sw += c.champion + c.dagger; const s = Math.floor((r.weapon || 0) * (r.swordFrac ?? 0.5)); const bz = Math.min(s, Math.round(s * Math.max(0, Math.min(1, r.q1344 || 0)))); left += Math.max(0, s - c.champion - c.dagger); bzl += Math.max(0, bz - c.champion); }
    defl = `방어(날 ${wday}) ${def} 명 · 검 든 ${sw}(청동 ${ch}) · 곳간에 남은 검 ${left}(청동 ${bzl})`; } }
  const days = to - from;
  console.log(`| ${label} | ${ins.length} (${Object.entries(fromJ).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(' · ')}) | ${fdAt.length ? fdAt[0] + ' ~ ' + fdAt[fdAt.length - 1] + '(가운데 ' + fdAt[Math.floor(fdAt.length / 2)] + ')' : '-'} | ${outs.length}(${back} 은 들어온 마을) | ${(pd / days).toFixed(0)} | ${((J0.mason || 0) / days).toFixed(1)} · ${((J0.forager || 0) / days).toFixed(1)} · ${((J0.smith || 0) / days).toFixed(1)} · ${((J0.warrior || 0) / days).toFixed(1)} | ${fdAtD(to)}(+${fdAtD(to) - (fdAtD(from) || 0)}) | ${defl} |`);
}
console.log('| 팔 | 전사가 된 사람(어느 일에서) | 그 마을 곳간 일 | 빠짐(그 가운데 같은 마을에서 50날 안) | 사람(날 평균) | 하루 석공 · 채집 · 대장장이 · 전사 | 굶어 죽음 누계(구간 +) | 방어 편성 |');
console.log('|---|---|---|---|---|---|---|---|');
const T15 = '/home/user/t1815', T20 = '/home/user/t1820';
arm('㉠ 끔 101 ~ 150', `${T15}/nocap/pick.json`, `${T15}/nocap/run`, 'seg-100', `${T15}/nocap/run/nocap-1020.fd-deaths.json`, `${T15}/nocap/war.json`, '150', 100, 150);
arm('㉠ 켬 101 ~ 150', `${T20}/nocap-on/pick.json`, `${T20}/nocap-on/run`, 'seg-100', `${T20}/nocap-on/run/nocap-on-1020.fd-deaths.json`, `${T20}/nocap-on/war.json`, '150', 100, 150);
arm('㉠ 끔 151 ~ 200', `${T15}/nocap/pick.json`, `${T15}/nocap/run`, 'seg-100', `${T15}/nocap/run/nocap-1020.fd-deaths.json`, `${T15}/nocap/war.json`, '200', 150, 200);
arm('㉠ 켬 151 ~ 200', `${T20}/nocap-on/pick.json`, `${T20}/nocap-on/run`, 'seg-100', `${T20}/nocap-on/run/nocap-on-1020.fd-deaths.json`, `${T20}/nocap-on/war.json`, '200', 150, 200);
arm('끔 세계 끔 401 ~ 450', `${T20}/off-off/pick.json`, `${T20}/off-off/run`, 'seg-400', `${T20}/off-off/run/off-off-1020.fd-deaths.json`, null, null, 400, 450);
arm('끔 세계 켬 401 ~ 450', `${T20}/off-on/pick.json`, `${T20}/off-on/run`, 'seg-400', `${T20}/off-on/run/off-on-1020.fd-deaths.json`, null, null, 400, 450);
