// T1855 사람 장부 — t1855-people 줄(끔 · 켬)에서 날 덩이마다 출생 · 죽음(까닭별) · 떠남 · 들어옴 · 끝 사람 + 끝 사람 차 큰 마을 다섯
// 쓰기: node ledger.js <덩이 날> <끔.people.jsonl> <켬.people.jsonl> [켬.pick.jsonl]
const fs = require('fs');
const rd = (p) => fs.readFileSync(p, 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse);
const K = +process.argv[2], OFF = rd(process.argv[3]), ON = rd(process.argv[4]), PK = process.argv[5] ? rd(process.argv[5]) : [];
const cols = OFF[0].cols, ix = Object.fromEntries(cols.map((c, i) => [c, i]));
const days = (L) => L.filter((r) => r.r);
function ledger(L) {   // 날 → 세계 합 줄
  const D = days(L), out = [];
  for (let i = 1; i < D.length; i++) {
    const a = D[i - 1].r, b = D[i].r, o = { d: D[i].d, n: 0, born: 0, in: 0, gone: 0, dead: 0, fd: 0, nat: 0, war: 0, wild: 0, cap: 0, tk: 0, emig: 0 };
    for (const v of Object.keys(b)) { const x = b[v], y = a[v] || x.map(() => 0);
      o.n += x[ix.n]; o.born += x[ix.born]; o.in += x[ix.in]; o.gone += x[ix.gone];
      for (const k of ['dead', 'fd', 'nat', 'war', 'wild', 'cap', 'tk', 'emig']) o[k] += x[ix[k]] - y[ix[k]]; }
    out.push(o);
  }
  return out;
}
const LO = ledger(OFF), LN = ledger(ON);
const n0 = (L) => { const D = days(L); return Object.values(D[0].r).reduce((s, x) => s + x[ix.n], 0); };
console.log('| 날 | 팔 | 출생(본 · ΔN+떠남+죽음−들어옴) | 죽음 다(인구식 · 그중 굶음 · 나이) | 싸움 | 짐승 | 포로 | 행상 피살 | 떠남(사라짐−죽음 · 그중 T1641) | 들어옴 | 끝 사람 |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|');
for (let s = 0; s < Math.max(LO.length, LN.length); s += K) {
  for (const [nm, L, base] of [['끔', LO, OFF], ['켬', LN, ON]]) {
    const B = L.slice(s, s + K); if (!B.length) continue;
    const S = (k) => B.reduce((x, r) => x + r[k], 0);
    const nPrev = s === 0 ? n0(base) : L[s - 1].n, nEnd = B[B.length - 1].n;
    const deaths = S('dead') + S('war') + S('wild') + S('cap') + S('tk'), leave = S('gone') - deaths;
    const bornCalc = (nEnd - nPrev) + S('gone') - S('in');
    console.log(`| ${B[0].d}–${B[B.length - 1].d} | ${nm} | ${S('born')} · ${bornCalc} | ${S('dead')} (${S('fd')} · ${S('nat')}) | ${S('war')} | ${S('wild')} | ${S('cap')} | ${S('tk')} | ${leave} (${S('emig')}) | ${S('in')} | ${nEnd} |`);
  }
}
// 합 차
const tot = (L) => { const S = (k) => L.reduce((x, r) => x + r[k], 0); const deaths = S('dead') + S('war') + S('wild') + S('cap') + S('tk'); return { born: S('born'), dead: S('dead'), war: S('war'), wild: S('wild'), cap: S('cap'), tk: S('tk'), deaths, leave: S('gone') - deaths, in: S('in'), n: L[L.length - 1].n, emig: S('emig') }; };
const TO = tot(LO), TN = tot(LN), dN = TN.n - TO.n;
console.log(`\n차(켬 − 끔): 끝 사람 ${dN} = 출생 ${TN.born - TO.born} − 죽음 ${TN.deaths - TO.deaths}(인구식 ${TN.dead - TO.dead} · 싸움 ${TN.war - TO.war} · 짐승 ${TN.wild - TO.wild} · 포로 ${TN.cap - TO.cap} · 행상 ${TN.tk - TO.tk}) − 떠남 ${TN.leave - TO.leave}(T1641 ${TN.emig - TO.emig}) + 들어옴 ${TN.in - TO.in}`);
// 마을 다섯
const lastO = days(OFF).slice(-1)[0].r, lastN = days(ON).slice(-1)[0].r, firstO = days(OFF)[0].r;
const raidedHome = {}, raidTo = {};
for (const e of PK) if (e.ev === 'pick' && e.out && e.ok) { raidTo[e.ok.to] = (raidTo[e.ok.to] || 0) + 1; raidedHome[e.ok.from] = (raidedHome[e.ok.from] || 0) + 1; }
const sumV = (L, v, k) => { let s = 0; for (const r of days(L)) if (r.r[v]) s += r.r[v][ix[k]]; return s; };
const avgV = (L, v, k, d0) => { let s = 0, m = 0; for (const r of days(L)) if (r.d >= d0 && r.r[v]) { s += r.r[v][ix[k]]; m++; } return m ? s / m : 0; };
const vs = Object.keys(lastO).map((v) => ({ v, d: (lastN[v] ? lastN[v][ix.n] : 0) - lastO[v][ix.n] })).sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
const allNeg = vs.filter((x) => x.d < 0).reduce((s, x) => s + x.d, 0), allPos = vs.filter((x) => x.d > 0).reduce((s, x) => s + x.d, 0);
console.log(`\n마을별 끝 사람 차: 준 마을 ${vs.filter((x) => x.d < 0).length}곳 합 ${allNeg} · 는 마을 ${vs.filter((x) => x.d > 0).length}곳 합 +${allPos} · 같음 ${vs.filter((x) => !x.d).length}`);
const touched = new Set([...Object.keys(raidedHome), ...Object.keys(raidTo)]);
const tDiff = vs.filter((x) => touched.has(x.v)).reduce((s, x) => s + x.d, 0);
console.log(`약탈과 닿은 마을(나간 단이 노린 캐러밴 구간의 두 끝) ${touched.size}곳의 끝 사람 차 합 ${tDiff} · 나머지 ${dN - tDiff}`);
console.log('\n| 마을 | 끝 사람 끔 → 켬(차) | 약탈과 닿음(노린 구간 출발 · 도착 끝) | 출생(본) 끔 · 켬 | 죽음 끔 · 켬 | 떠남 끔 · 켬 | 출생 막힌 날(gated) 끔 · 켬 | dP 평균 끔 · 켬 | 위험 기억 평균(날 50~) 끔 · 켬 | 행복 끔 · 켬 | 곳간 식량(끝) 끔 · 켬 | 전사(끝) 끔 · 켬 | 상인(끝) 끔 · 켬 |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const { v, d } of vs.slice(0, 5)) {
  const o = lastO[v], n = lastN[v] || o.map(() => 0);
  const deadO = o[ix.dead] + o[ix.war] + o[ix.wild] + o[ix.cap] + o[ix.tk], deadN = n[ix.dead] + n[ix.war] + n[ix.wild] + n[ix.cap] + n[ix.tk];
  const goneO = sumV(OFF, v, 'gone'), goneN = sumV(ON, v, 'gone');
  console.log(`| ${v} | ${o[ix.n]} → ${n[ix.n]} (${d > 0 ? '+' : ''}${d}) | ${raidedHome[v] ? '출발 ' + raidedHome[v] : ''}${raidTo[v] ? (raidedHome[v] ? ' · ' : '') + '도착 ' + raidTo[v] : ''}${touched.has(v) ? '' : '무관'} | ${sumV(OFF, v, 'born')} · ${sumV(ON, v, 'born')} | ${deadO} · ${deadN} | ${goneO - deadO} · ${goneN - deadN} | ${sumV(OFF, v, 'gated')} · ${sumV(ON, v, 'gated')} | ${avgV(OFF, v, 'dP', 0).toFixed(2)} · ${avgV(ON, v, 'dP', 0).toFixed(2)} | ${avgV(OFF, v, 'risk', 50).toFixed(3)} · ${avgV(ON, v, 'risk', 50).toFixed(3)} | ${o[ix.hap]} · ${n[ix.hap]} | ${o[ix.food]} · ${n[ix.food]} | ${o[ix.warrior]} · ${n[ix.warrior]} | ${o[ix.merchant]} · ${n[ix.merchant]} |`);
}
