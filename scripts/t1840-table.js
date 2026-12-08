// (@regress 없음 — 러너 밖 · T1840 읽은 승산 ↔ 실제: <seg>.t1840.json(선포 관찰기) + <seg>.t1813.json(교전) + 마을 인구(체크포인트 villages.population) 를 잇는다)
// node scripts/t1840-table.js <run 폴더> <pop0.json> [pop1.json]
'use strict';
const fs = require('fs'), path = require('path');
const dir = process.argv[2], pop0 = JSON.parse(fs.readFileSync(process.argv[3], 'utf8')), pop1 = process.argv[4] ? JSON.parse(fs.readFileSync(process.argv[4], 'utf8')) : null;
const segs = fs.readdirSync(dir).filter(f => /\.t1840\.json$/.test(f)).sort();
let cons = [], fights = [], pre = [];
for (const f of segs) { const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); cons = cons.concat(j.cons); }
for (const f of fs.readdirSync(dir).filter(f => /\.t1813\.json$/.test(f)).sort()) { const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); for (const x of j.fights) { const i = fights.findIndex(y => y.wid === x.wid); if (i >= 0) fights[i] = x; else fights.push(x); } }
for (const f of fs.readdirSync(dir).filter(f => /\.t1830rel\.json$/.test(f)).sort()) { const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); if (j.pre) pre = pre.concat(j.pre); }
// 날 줄(⚔️ 전쟁 day N: 선포 a … 전투 b(공승 c/방승 d) 사상 e) 에서 전투가 늘어난 날 = 결판 · 그날 사상 Δ
const ev = []; { let prev = null; for (const f of fs.readdirSync(dir).filter(f => /^seg-\d+\.log$/.test(f)).sort()) for (const l of fs.readFileSync(path.join(dir, f), 'utf8').split('\n')) {
  const m = l.match(/전쟁 day (\d+): 선포 (\d+)\[[^\]]*\] 전투 (\d+)\(공승(\d+)\/방승(\d+)\) 사상 (\d+)/); if (!m) continue; const c = m.slice(1).map(Number);
  if (prev && c[2] > prev[2]) ev.push({ day: c[0], n: c[2] - prev[2], atkWin: c[3] - prev[3], defWin: c[4] - prev[4], cas: c[5] - prev[5], used: 0 }); prev = c; } }
const L = [];
const decl = cons.filter(r => r.ok);
L.push(`선포 평가(rng 를 뽑은 날 · EU > 1.5) ${cons.length}줄 · 선포 ${decl.length} · 뽑았으나 rng 에 막힘 ${cons.filter(r => !r.go).length} · rng 통과했으나 출정 실패 ${cons.filter(r => r.go && !r.ok).length}`);
L.push('', '| 날(달) | 공 → 방 | 명분 | EU | 읽은 승산 | 식 상한 까닭 | 공 NV · 전사 · 사냥 | 방 NU · 전사 · 사냥 | 식이 본 방 응전(dEng) | 식 attEff ÷ dEff | 실제 공 ↔ 방 | 결과(사망 공 · 방) | 곳간 일수(공) | 공 인구 1130 → 끝 |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const r of decl) {
  const s = r.plan && r.plan.s, p = r.plan && r.plan.r, f = fights.find(x => x.wid === r.wid);
  const pw = p ? p.pWin : null, aEff = pw != null && s ? s.dEff * pw / (1 - pw) : null;
  const e = f && f.engaged ? ev.find(x => !x.used && x.day >= f.d1 && x.day <= f.d1 + 2) : null; if (e) e.used = 1;
  const res = f ? (f.engaged ? `${e ? (e.atkWin ? '공격승' : '방어승') + ' · 사상 ' + e.cas : '?'} · 몸 사망 ${f.deadA} · ${f.deadB}` : `교전 없음(${f.state})`) : '—';
  L.push(`| ${r.day}(${r.mo + 1}월) | ${r.atk} → ${r.def} | ${r.casus} | ${r.EU} | ${pw != null ? (pw * 100).toFixed(0) + '%' : '—'} | ${p ? p.capReason : '—'} | ${s ? s.NV + ' · ' + s.warriors + ' · ' + s.hunters : '—'} | ${s ? s.NU + ' · ' + s.dWar + ' · ' + s.dHun : '—'} | ${s ? s.dEng : '—'} | ${aEff != null ? aEff.toFixed(1) + ' ÷ ' + s.dEff.toFixed(1) : '—'} | ${f ? f.startA + ' ↔ ' + f.startB : r.force + ' ↔ ?'} | ${res} | ${r.fdV} | ${pop0[r.atk]} → ${pop1 ? pop1[r.atk] : '?'} |`);
}
// 뽑았으나 안 나간 쌍 — 쌍마다 줄 수 · 읽은 값 범위
const g = {}; for (const r of cons.filter(r => !r.ok)) { const k = r.atk + ' → ' + r.def; (g[k] = g[k] || []).push(r); }
L.push('', '| 안 나간 쌍 | 뽑은 날 수 | 달 | 철 배수 | EU 범위 | 읽은 승산 범위 | 식 dEng | 방 NU |', '|---|---|---|---|---|---|---|---|');
for (const k of Object.keys(g).sort((a, b) => g[b].length - g[a].length)) { const a = g[k]; const mm = (f) => { const v = a.map(f).filter(x => x != null); return v.length ? Math.min(...v).toFixed(2) + ' ~ ' + Math.max(...v).toFixed(2) : '—'; };
  L.push(`| ${k} | ${a.length} | ${[...new Set(a.map(r => r.mo + 1))].join(',')} | ${[...new Set(a.map(r => r.seasonMul))].join(',')} | ${mm(r => r.EU)} | ${mm(r => r.plan && r.plan.r && r.plan.r.pWin)} | ${[...new Set(a.map(r => r.plan && r.plan.s && r.plan.s.dEng))].join(',')} | ${[...new Set(a.map(r => r.plan && r.plan.s && r.plan.s.NU))].slice(0, 4).join(',')} |`); }
// 교전 전부(선포 관찰 밖 포함)
L.push('', '교전(t1813): ' + fights.map(f => `W${f.wid} ${f.atk}→${f.def} D${f.d0} ${f.startA}↔${f.startB} 사망 ${f.deadA}·${f.deadB} ${f.engaged ? f.advSide : f.state}`).join(' · '));
if (pre.length) { const hs = pre.map(x => x[3] / x[4]).sort((a, b) => a - b), hurt = hs.filter(x => x < 1);
  L.push('', `풀림 직전 HP: 몸 ${pre.length} · 다친 몸(HP < 최대) ${hurt.length} · HP÷최대 가운데 ${hs[hs.length >> 1].toFixed(2)} · 다친 몸 가운데 ${hurt.length ? hurt[hurt.length >> 1].toFixed(2) : '—'} · 가장 낮음 ${hs[0].toFixed(2)} · 60 % 밑(요양 문턱) ${hs.filter(x => x < 0.6).length} · 날 ${[...new Set(pre.map(x => x[0]))].join(',')}`); }
L.push('', '결판 날(날 줄): ' + ev.map(x => `D${x.day} 전투 +${x.n} ${x.atkWin ? '공격승' : '방어승'} 사상 +${x.cas}`).join(' · '));
console.log(L.join('\n'));
