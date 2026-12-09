// T1851 표 — 날 덩이마다(나감 · 만남 · 약탈 · 빼앗긴 양 품목 · 행상 죽음 · 놓침 까닭 · 단 · 총원 · 굶어 흩어짐 + 세계 줄)
// 쓰기: node table.js <덩이 날> <이름=날줄.jsonl[:까닭줄.pick.jsonl]> ...
const fs = require('fs');
const rd = (p) => fs.existsSync(p) ? fs.readFileSync(p, 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse) : [];
const K = +process.argv[2];
for (const a of process.argv.slice(3)) {
  const [name, rest] = a.split('='), [dayF, pickF] = rest.split(':');
  const D = rd(dayF), P = pickF ? rd(pickF) : [];
  console.log(`\n### ${name}\n`);
  console.log('| 날 | 나감 | 만남 | 놓침(까닭) | 약탈 | 빼앗긴 양(품목) | 행상 죽음 | 단 · 총원(끝) | 굶어 흩어짐 | 사람(끝) | 굶어 죽음 | 곳간 합(끝) | 교역 줄 | 하루 CPU초 |');
  console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  let prev = null;
  for (let s = 0; s < D.length; s += K) {
    const blk = D.slice(s, s + K), last = blk[blk.length - 1], d0 = blk[0].d, d1 = last.d;
    const pk = P.filter((r) => r.ev === 'pick' && r.d >= d0 && r.d <= d1), en = P.filter((r) => r.ev === 'end' && r.d >= d0 && r.d <= d1);
    const out = pk.filter((r) => r.out).length, met = en.filter((r) => r.why === 'met').length, miss = {};
    for (const e of en) if (e.why !== 'met') miss[e.why.split(':')[0]] = (miss[e.why.split(':')[0]] || 0) + 1;
    let loot = 0, amt = 0, res = {}; for (const r of blk) { loot += r.loot || 0; amt += r.lootAmt || 0; for (const k in (r.lootRes || {})) res[k] = (res[k] || 0) + r.lootRes[k]; }
    const tk = last.tk - (prev ? prev.tk : 0), st = last.bSt ? last.bSt.starve - (prev && prev.bSt ? prev.bSt.starve : 0) : '—';
    const fd = last.fd - (prev ? prev.fd : 0), tl = last.tl - (prev ? prev.tl : 0), cpu = blk.reduce((x, r) => x + (r.cpu || 0), 0) / blk.length;
    const resS = Object.entries(res).sort((x, y) => y[1] - x[1]).slice(0, 4).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(' · ');
    console.log(`| ${d0}–${d1} | ${out} | ${met} | ${Object.keys(miss).length ? Object.entries(miss).map(([k, v]) => k + ' ' + v).join(' · ') : 0} | ${loot} | ${amt.toFixed(0)}${resS ? ' (' + resS + ')' : ''} | ${tk} | ${last.gangs} · ${last.members} | ${st} | ${last.pop} | ${fd} | ${last.gran} | ${tl} | ${cpu.toFixed(1)} |`);
    prev = last;
  }
  const L = D[D.length - 1]; let loot = 0, amt = 0; for (const r of D) { loot += r.loot || 0; amt += r.lootAmt || 0; }
  console.log(`\n합: 날 ${L.d} · 약탈 ${loot} · 빼앗긴 양 ${amt.toFixed(1)} · 행상 죽음 ${L.tk} · 사람 ${L.pop} · 굶어 죽음 ${L.fd} · 곳간 ${L.gran} · 교역 줄 ${L.tl} · 떠난 캐러밴 ${L.car}${L.t1104 ? ' · t1104 ' + JSON.stringify(L.t1104) : ''}${L.bSt ? ' · 도적 ' + JSON.stringify(L.bSt) : ''}`);
}
