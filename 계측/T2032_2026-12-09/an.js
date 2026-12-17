// T2032 표 — node an.js <시드>
const fs = require('fs'); const s = process.argv[2]; const D = '/tmp/t2032/';
const rd = (f) => { try { return JSON.parse(fs.readFileSync(D + f, 'utf8')); } catch (e) { return null; } };
const isTrap = (r) => { const h = r.hcap != null ? r.hcap : r.housing; return r.N - h >= 3 && r.wood < 1; };
const sbc = (a) => { try { const t = fs.readFileSync(D + a + '-' + s + '.txt', 'utf8'); const m = t.match(/판 (\/tmp\/sbc-\w+)/); if (!/^rc=/m.test(t)) return null; const j = JSON.parse(fs.readFileSync(m[1] + '/sbc-' + s + '.json', 'utf8')); const fd = JSON.parse(fs.readFileSync(m[1] + '/sbc-' + s + '.fd-deaths.json', 'utf8')); const sec = (t.match(/sec=(\d+)/) || [])[1]; return { pop: j.eight.pop, fd: fd.fdDeadTot, empty: j.empty, sec }; } catch (e) { return null; } };
const f0 = (x) => x == null ? '-' : Math.round(x).toLocaleString('en-US');
const ARMS = [['canon', '정본'], ['a', 'ⓐ 땔감 한 명 문'], ['b', 'ⓑ 저울'], ['c', 'ⓒ 저울 + ⓚ₂']];
const R = {};
for (const [a, nm] of ARMS) { const o = rd(`obs-${a}.s${s}.json`), t = rd(`t04-${a}.s${s}.json`), b = sbc(a); if (!o || !t) { console.log(nm, '없음'); continue; }
  const traps = ['100', '250', '400'].map((d) => t.snaps[d] ? Object.entries(t.snaps[d]).filter(([n, r]) => isTrap(r)).map(([n]) => n) : null);
  let cut = 0, house = 0; for (const X of Object.values(o.LED)) { cut += (X['economy-sim.js:6494'] || [0])[0]; house += (X['economy-sim.js:7447'] || [0, 0])[1]; }
  let lj = 0; for (const L of Object.values(o.LJ)) lj += L[0];
  const hg = t.snaps['400'] && t.snaps['50'] ? Object.keys(t.snaps['400']).reduce((x, n) => x + (t.snaps['400'][n].housing - ((t.snaps['50'][n] || {}).housing || 0)), 0) : null;
  const K = { '㉠': 0, '㉡': 0, '㉢': 0, '㉢ʹ': 0, '㉣': 0, '창 밖': 0 }; for (const r of o.VD) { const [day, v, lj1, cap, lw, wd, pk, S] = r; const g = (k) => S[k] || 0;
    const cut1 = g('economy-sim.js:6494'), burn = -(g('economy-sim.js:7401') + g('economy-sim-v2.js:1273')), hs = -g('economy-sim.js:7447'), out = -(g('economy-sim-v2.js:2206') + g('economy-sim-v2.js:2893') + g('economy-sim-v2.js:2966')), inn = g('economy-sim-v2.js:2850') + g('economy-sim-v2.js:2960');
    if (lj1 === 0) K['㉠']++; else if (!Object.keys(S).length) K['창 밖']++; else if (out > 0 && out >= burn) K['㉣']++; else if (cut1 > 0 && burn >= 0.9 * (cut1 + inn)) K['㉢']++; else if (cut1 > 0 && burn + hs >= 0.9 * (cut1 + inn)) K['㉢ʹ']++; else K['㉡']++; }
  const n = o.VD.length - K['창 밖'];
  R[a] = { traps, starveV: o.EX.starveV };
  console.log(`[${nm}] ${b ? `사람 ${f0(b.pop)} · 굶어 죽음 ${b.fd} · 빈 ${b.empty} · 판 ${b.sec}초` : '판 없음'} · 덫 날 100/250/400 ${traps.map((x) => x ? x.length : '-').join('/')} · 숲 있는데 나무 0 마을-날 ${n}(창 밖 ${K['창 밖']} 뺌) ㉠ ${(100 * K['㉠'] / n).toFixed(1)} % ㉡ ${(100 * K['㉡'] / n).toFixed(1)} % ㉢ ${(100 * K['㉢'] / n).toFixed(1)} % ㉢ʹ(태우고 지음) ${(100 * K['㉢ʹ'] / n).toFixed(1)} % ㉣ ${(100 * K['㉣'] / n).toFixed(1)} % · 나무꾼 명-날 ${f0(lj)} · 벰 ${f0(cut)} · 집에 든 나무 ${f0(house)} · 주거 늘어남(날 50 → 400) ${f0(hg)} · 출생 ${f0(o.EX.births)} · 굶어 죽은 마을-날 ${o.EX.starveVD} · 땔감 모자란 마을-날 ${f0(o.EX.fuelShortVD)}`);
}
if (R.canon) for (const [a, nm] of ARMS.slice(1)) { if (!R[a]) continue; const c4 = R.canon.traps[2] || [], a4 = R[a].traps[2] || [];
  const freed = c4.filter((x) => !a4.includes(x)), newT = a4.filter((x) => !c4.includes(x)); const ns = Object.keys(R[a].starveV).filter((x) => !(x in R.canon.starveV));
  console.log(`  ${nm}: 날 400 덫에서 풀린 마을 ${freed.join(' ') || '없음'} · 새로 덫 ${newT.join(' ') || '없음'} · 새로 굶어 죽음이 난 마을 ${ns.map((x) => x + ' ' + R[a].starveV[x]).join(' · ') || '없음'}`); }
