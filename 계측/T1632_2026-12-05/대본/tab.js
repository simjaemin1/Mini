// T1632 판 표 — node tab.js [판 폴더] [마을표 판(기본 anone)]  → 판표.md (한 폴더 위) · 빠진 판은 '-'
'use strict';
const fs = require('fs'), path = require('path');
const P = process.argv[2] || path.join(__dirname, '..', '판'), PICK = process.argv[3] || 'anone', OUTMD = path.join(P, '..', '판표.md');
const OFF = 3299, YEAR = 365;   // OFF = T1588 끔 판 끝 인구 · 한 해 = 365 날(게임 달력 상수를 못 찾아 365 로 둔다)
const J = (f) => { try { return JSON.parse(fs.readFileSync(path.join(P, f), 'utf8')); } catch (e) { return null; } };
const n = (x, d = 0) => (x == null || !isFinite(x) ? '-' : Number(x).toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d }));
const CAPS = ['40', '60', '80', '120', 'none'], capName = (c) => (c === 'none' ? '무제한(none)' : c);
const L = [];
for (const [set, title] of [['a', 'A 판 — 아홉 다 켬'], ['b', 'B 판 — 밭 + 시계 넷(사냥 없음)']]) {
  L.push(`## ${title}`, '', `| 몸 상한 | 인구 끝 | 끔비(끔 ${n(OFF)} 대비) | 굶어 죽음 fd | 빈 마을 | 밭 거둠 | 사냥 | 걸린 초 | 하루 CPU 초 |`, '|---|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const c of CAPS) {
    const s = J(set + c + '.sum.json');
    L.push(s ? `| ${capName(c)} | ${n(s.popEnd)} | ${(s.popEnd / OFF).toFixed(2)} | ${n(s.fd)} | ${n(s.empty)} | ${n(s.farmFood)} | ${n(s.huntFood)} | ${n(s.sec)} | ${n(s.cpuPerDay, 2)} |` : `| ${capName(c)} | - | - | - | - | - | - | - | - |`);
  }
  L.push('');
}
const V = J(PICK + '.vil.json');
L.push(`## 마을별 — ${PICK} (끝 날 ${V ? V.day : '-'} · 서 있는 몸 많은 순)`, '');
if (!V) L.push('(판 없음)', '');
else {
  const rows = V.villages.map((r) => {
    const days = V.day + 1, fbY = r.farmerBodyDays / YEAR;   // 농부 몸-해
    return Object.assign({}, r, { bodyMean: r.bodyDays / days, farmerMean: r.farmerBodyDays / days, perFarmerYear: fbY > 0 ? r.harvest / fbY : null, perFarmerEnd: r.farmerBodies > 0 ? r.harvest * YEAR / (V.day + 1) / r.farmerBodies : null });
  });
  const hdr = '| 마을 | 인구(econ) | 서 있는 몸 | 농부 몸 | econ 농부 | 거둠 누계 | 밭 칸(심은/밭 자리) | fd | 몸-날 평균 | 농부 몸당 연 거둠(몸-해 기준) | 농부 몸당 연 거둠(끝 몸 기준) |', hs = '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|';
  const line = (r) => `| ${r.name} | ${n(r.pop)} | ${n(r.bodies)} | ${n(r.farmerBodies)} | ${n(r.econFarmers)} | ${n(r.harvest)} | ${n(r.fieldCrop)}/${n(r.fieldSet)} | ${n(r.fd)} | ${n(r.bodyMean, 1)} | ${n(r.perFarmerYear)} | ${n(r.perFarmerEnd)} |`;
  L.push(hdr, hs, ...rows.slice().sort((a, b) => b.bodies - a.bodies || b.pop - a.pop).map(line), '');
  const worst = rows.filter((r) => r.perFarmerYear != null).sort((a, b) => a.perFarmerYear - b.perFarmerYear).slice(0, 5);
  const fdTop = rows.slice().sort((a, b) => b.fd - a.fd).filter((r) => r.fd > 0).slice(0, 5);
  L.push('### 최악 다섯 — 농부 몸당 연 거둠 가장 낮은 마을', '', hdr, hs, ...worst.map(line), '', '### 굶어 죽음 가장 많은 다섯', '', hdr, hs, ...(fdTop.length ? fdTop.map(line) : ['| (굶어 죽음 0) |']), '');
  const tot = rows.reduce((a, r) => ({ pop: a.pop + r.pop, b: a.b + r.bodies, f: a.f + r.farmerBodies, h: a.h + r.harvest, fy: a.fy + r.farmerBodyDays / YEAR }), { pop: 0, b: 0, f: 0, h: 0, fy: 0 });
  L.push(`합계: 인구 ${n(tot.pop)} · 서 있는 몸 ${n(tot.b)} · 농부 몸 ${n(tot.f)} · 거둠 ${n(tot.h)} · 농부 몸당 연 거둠(몸-해) ${n(tot.fy > 0 ? tot.h / tot.fy : null)}. 한 해 = ${YEAR} 날로 둔다.`, '');
}
for (const t of ['anone', 'bnone']) {
  const W = J(t + '.win.json');
  L.push(`## 30날 흐름 — ${t}`, '', '| 날 | 창 거둠 | 창 사냥 | 곳간 식량등가 | 창 fd | fd 누계 | 인구 | 하루 CPU 초(누적 평균) |', '|---:|---:|---:|---:|---:|---:|---:|---:|');
  L.push(...(W ? W.map((w) => `| ${w.d} | ${n(w.harvestWin)} | ${n(w.huntWin)} | ${n(w.granaryFE)} | ${n(w.fdWin)} | ${n(w.fdCum)} | ${n(w.pop)} | ${n(w.cpuPerDay, 2)} |`) : ['| (판 없음) | | | | | | | |']), '');
}
const md = L.join('\n');
try { fs.writeFileSync(OUTMD, md + '\n'); } catch (e) { console.error('판표.md 못 씀', e.message); }
console.log(md);
