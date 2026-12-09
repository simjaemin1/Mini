// T1857 표: node table.js <시드> <끔 이름 경로머리> <ⓝ 경로머리> <켬 경로머리>  (경로머리 = .jsonl · .people.jsonl 앞)
const fs = require('fs');
const rd = (f) => fs.readFileSync(f, 'utf8').trim().split('\n').map(JSON.parse);
const [seed, ...heads] = process.argv.slice(2); const names = ['끔', 'ⓝ', '켬'];
const W = heads.map((h) => rd(h + '.jsonl')), P = heads.map((h) => rd(h + '.people.jsonl'));
const C = P[0][0].cols, ix = (k) => C.indexOf(k);
const popAt = (L, d) => { const r = L.find((x) => x.d === d) || L[L.length - 1]; return r.pop; };
const stat = (Pl) => { let born = 0, dp = 0, g = 0, m = 0; for (const r of Pl.slice(1)) for (const v in r.r) { born += r.r[v][ix('born')]; if (r.d >= 151 && r.d <= 200) { dp += r.r[v][ix('dP')]; g += r.r[v][ix('gated')]; m++; } } return { born, dp: dp / m, g: g / m }; };
const off199 = popAt(W[0], 199);
console.log(`| 시드 ${seed} | 날 100 | 날 150 | 날 199 (끔 대비) | 200날 출생 | 굶어 죽음 | 날 151–200 dP | gated |`);
console.log('|---|---|---|---|---|---|---|---|');
W.forEach((L, i) => { const s = stat(P[i]); const p = popAt(L, 199); const last = L[L.length - 1];
  console.log(`| ${names[i]} | ${popAt(L, 100)} | ${popAt(L, 150)} | ${p} (${i ? ((p - off199) >= 0 ? '+' : '') + (p - off199) + ' · ' + ((p / off199 - 1) * 100).toFixed(1) + ' %' : '—'}) | ${s.born} | ${last.fd} | ${s.dp.toFixed(3)} | ${s.g.toFixed(3)} |`); });
// ⓝ − 끔 마을 다섯
const lastO = P[0][P[0].length - 1].r, lastN = P[1][P[1].length - 1].r;
const sumV = (Pl, v, k) => Pl.slice(1).reduce((s, r) => s + (r.r[v] ? r.r[v][ix(k)] : 0), 0);
const avgV = (Pl, v, k) => { let s = 0, m = 0; for (const r of Pl.slice(1)) if (r.r[v]) { s += r.r[v][ix(k)]; m++; } return s / m; };
const vs = Object.keys(lastO).map((v) => ({ v, d: lastN[v][ix('n')] - lastO[v][ix('n')] })).sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
const neg = vs.filter((x) => x.d < 0), pos = vs.filter((x) => x.d > 0);
console.log(`\nⓝ − 끔 마을: 준 ${neg.length}곳 ${neg.reduce((s, x) => s + x.d, 0)} · 는 ${pos.length}곳 +${pos.reduce((s, x) => s + x.d, 0)} · 같음 ${vs.length - neg.length - pos.length}`);
const fake = rd(heads[1] + '.fake.jsonl')[0];
const firstDiff = {}; for (let i = 1; i < P[1].length; i++) { const a = P[0][i], b = P[1][i]; if (!a) break; for (const v in b.r) if (firstDiff[v] == null && JSON.stringify(a.r[v]) !== JSON.stringify(b.r[v])) firstDiff[v] = b.d; }
console.log(`넣은 마을 ${fake.village} (날 ${fake.worldDay} 머리 · ${fake.res} ${(+fake.took).toFixed(1)})\n`);
console.log('| 마을 | 끝 사람 끔 → ⓝ (차) | 넣은 마을? | 처음 갈린 날 | 출생 끔 · ⓝ | gated 날 끔 · ⓝ | dP 평균 끔 · ⓝ | 곳간 식량(끝) 끔 · ⓝ |');
console.log('|---|---|---|---|---|---|---|---|');
for (const x of vs.slice(0, 5)) console.log(`| ${x.v} | ${lastO[x.v][ix('n')]} → ${lastN[x.v][ix('n')]} (${x.d > 0 ? '+' : ''}${x.d}) | ${x.v === fake.village ? '넣은 마을' : '아님'} | ${firstDiff[x.v] ?? '-'} | ${sumV(P[0], x.v, 'born')} · ${sumV(P[1], x.v, 'born')} | ${sumV(P[0], x.v, 'gated')} · ${sumV(P[1], x.v, 'gated')} | ${avgV(P[0], x.v, 'dP').toFixed(2)} · ${avgV(P[1], x.v, 'dP').toFixed(2)} | ${lastO[x.v][ix('food')]} · ${lastN[x.v][ix('food')]} |`);
const fd = Object.values(firstDiff).sort((a, b) => a - b); console.log(`\n갈린 마을 수: 넣은 뒤 5날 안 ${fd.filter((d) => d <= fake.worldDay + 5).length} · 20날 안 ${fd.filter((d) => d <= fake.worldDay + 20).length} · 끝까지 ${fd.length} / ${vs.length}`);
// 장부 차
const tot = (Pl) => { const S = (k) => Pl.slice(1).reduce((s, r) => s + Object.values(r.r).reduce((a, x) => a + x[ix(k)], 0), 0); const L = (k) => Object.values(Pl[Pl.length - 1].r).reduce((a, x) => a + x[ix(k)], 0); return { born: S('born'), dead: L('dead'), tk: L('tk'), emig: L('emig'), in: S('in'), gone: S('gone') }; };   // dead · tk · emig 은 누계 칸 → 끝 날 값
const a = tot(P[0]), b = tot(P[1]); console.log(`장부 차(ⓝ − 끔): 출생 ${b.born - a.born} · 인구식 죽음 ${b.dead - a.dead} · 사라짐(떠남+죽음) ${b.gone - a.gone} · 들어옴 ${b.in - a.in} · T1641 ${b.emig - a.emig}`);
