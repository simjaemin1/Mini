// 정본 덫 집합(날 250 ∪ 400)이 400날 동안 제 캐러밴으로 사 온 것 중 나무 몫 · 남이 보낸 나무 · 덫 집합이 내보낸 나무
const fs = require('fs'); const isTrap = (r) => { const h = r.hcap != null ? r.hcap : r.housing; return r.N - h >= 3 && r.wood < 1; };
for (const s of [1020, 7, 42]) { let b; try { b = JSON.parse(fs.readFileSync('/tmp/t2004/obs-canon.s' + s + '.json')); } catch (e) { continue; }
  const SET = new Set(); for (const d of ['250', '400']) if (b.snaps[d]) for (const [n, r] of Object.entries(b.snaps[d])) if (isTrap(r)) SET.add(n);
  for (const a of ['canon', 'on', 'fake']) { let o; try { o = JSON.parse(fs.readFileSync('/tmp/t2004/obs-' + a + '.s' + s + '.json')); } catch (e) { continue; }
    let buyAll = 0, buyWood = 0, buyFood = 0; for (const n of SET) for (const [k, v] of Object.entries(o.buy[n] || {})) { buyAll += v; if (k === 'wood') buyWood += v; if (k === 'food') buyFood += v; }
    let inWood = 0, inN = 0, outWood = 0; for (const w of o.wl) { if (w[6] === 9) continue; if (SET.has(w[2]) && !w[6]) { inWood += w[3]; inN++; } if (SET.has(w[1])) outWood += w[3]; }
    console.log(`시드 ${s} ${a.padEnd(6)} 집합 ${SET.size} · 제 캐러밴이 사 온 것 ${buyAll | 0} 중 나무 ${buyWood | 0}(${(100 * buyWood / buyAll).toFixed(1)} %) · 먹을 것 ${buyFood | 0} · 남이 보낸 나무 ${inWood} (${inN}번) · 집합이 내보낸 나무 ${outWood}`); } }
