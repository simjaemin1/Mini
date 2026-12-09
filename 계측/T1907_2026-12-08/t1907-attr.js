// T1907 둘째 해 귀속 — node t1907-attr.js <판 폴더> → 귀속.md · attr.json(이 폴더에)
//   판 = o{a|s}-{시드}.json(T1907 관찰기 · 부팅 800날). 칸: 해 1(1 ~ 365) · 해 2(366 ~ 730) · 해 3 머리(731 ~ 800).
'use strict';
const fs = require('fs'), path = require('path');
const D = process.argv[2];
const P = [['해 1', 1, 365], ['해 2', 366, 730], ['해 3 머리(731 ~ 800)', 731, 800]];
const med = (a) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };
function st(j, a, b) {
  const c = j.cols, I = (k) => c.indexOf(k);
  const o = { vd: 0, fd: [], need: [], famine: 0, gated: 0, houseLow: 0, born: 0, dead: 0, fdDead: 0, emig: 0 };
  const hcapEnd = {}, popEnd = {}, hcap0 = {};
  for (const r of j.rows) {
    const d = r[I('d')]; if (d < a || d > b) continue;
    o.born += r[I('born')]; o.dead += r[I('dead')]; o.fdDead += r[I('fdDead')]; o.emig += r[I('emig')];
    if (r[I('N')] > 0) { o.vd++; o.fd.push(r[I('fd100')] / 100); o.need.push(r[I('need100')] / 100); o.famine += r[I('famine')]; o.gated += r[I('gated')]; o.houseLow += r[I('houseLow')]; }
    if (d === a) hcap0[r[I('vi')]] = Math.max(0, r[I('hcap')]);
    if (d === b) { hcapEnd[r[I('vi')]] = Math.max(0, r[I('hcap')]); popEnd[r[I('vi')]] = r[I('N')]; }
  }
  const sum = (m) => Object.values(m).reduce((x, y) => x + y, 0);
  const J = {}; let tot = 0, nd = 0;
  for (const r of j.jrows) { const d = r[0]; if (d < a || d > b) continue; nd++; j.jobs.forEach((k, i) => { J[k] = (J[k] || 0) + r[i + 1]; tot += r[i + 1]; }); }
  const pop = j.world.filter((w) => w[0] >= a && w[0] <= b);
  const popDays = j.rows.reduce((s, r) => s + (r[I('d')] >= a && r[I('d')] <= b ? r[I('N')] : 0), 0);
  const share = {}; for (const k of j.jobs) share[k] = popDays ? J[k] / popDays : 0;
  return { famine: o.famine / o.vd, gated: o.gated / o.vd, houseLow: o.houseLow / o.vd, fdMed: med(o.fd), needMed: med(o.need), born: o.born, dead: o.dead, fdDead: o.fdDead, emig: o.emig,
    hcap0: sum(hcap0), hcapEnd: sum(hcapEnd), popEnd: sum(popEnd), share, workShare: popDays ? tot / popDays : 0 };
}
const out = {}, L = ['# T1907 둘째 해 귀속 — 랩 부팅 800날 · 끔(ⓐ) ↔ 고친 seen(ⓢ = T1905 ㉮ 와 같은 수) · 시드 셋\n'];
const f2 = (x) => (x * 100).toFixed(1) + ' %', f1 = (x) => Number.isFinite(x) ? x.toFixed(1) : '—';
for (const s of [1020, 7, 42]) {
  const A = JSON.parse(fs.readFileSync(path.join(D, `oa-${s}.json`), 'utf8')), S = JSON.parse(fs.readFileSync(path.join(D, `os-${s}.json`), 'utf8'));
  L.push(`## 시드 ${s}\n`);
  L.push('| 칸 | ' + P.map(([n]) => `${n} ⓐ · ⓢ`).join(' | ') + ' |');
  L.push('|---|' + P.map(() => '---|').join(''));
  const rows = [];
  const R = P.map(([, a, b]) => [st(A, a, b), st(S, a, b)]);
  out[s] = R;
  const line = (lab, f) => L.push(`| ${lab} | ` + R.map(([x, y]) => `${f(x)} · ${f(y)}`).join(' | ') + ' |');
  line('사람(칸 끝)', (x) => x.popEnd);
  line('출생 · 죽음 · 굶어 죽음', (x) => `${x.born}/${x.dead}/${x.fdDead}`);
  line('쌓으려는 날 가운데', (x) => f1(x.needMed));
  line('곳간 날치 가운데', (x) => f1(x.fdMed));
  line('기근 문 안(곳간 < 쌓으려는 날) 마을-날', (x) => f2(x.famine));
  line('출생 주거 문 막힘(gated) 마을-날', (x) => f2(x.gated));
  line('집 짓기 느림(곳간 < 25날치) 마을-날', (x) => f2(x.houseLow));
  line('주거 상한 합(칸 머리 → 끝)', (x) => `${x.hcap0} → ${x.hcapEnd}`);
  for (const k of ['farmer', 'fisher', 'hunter', 'forager', 'lumberjack', 'mason', 'miner', 'tailor', 'merchant', 'warrior']) line(`몫 ${k}`, (x) => f2(x.share[k]));
  line('일하는 몫(직업 합 ÷ 사람)', (x) => f2(x.workShare));
  L.push('');
}
fs.writeFileSync(path.join(__dirname, '귀속.md'), L.join('\n') + '\n');
fs.writeFileSync(path.join(__dirname, 'attr.json'), JSON.stringify(out));
console.log(L.join('\n'));
