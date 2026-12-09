// T1920 ③ — 같은 철(날 110 ~ 190)에 두 마을로 오는 먹을 것이 어디서 끊겼나(T1892 존 로그 · 새 판 0)
// 갈래: ⓐ 남의 캐러밴이 실어 옴(출발: X→마을 먹을것) ⓑ 이 마을 캐러밴이 사 옴(귀환 출발: X→마을 먹을것) ⓒ 이 마을이 내보낸 원정(출발: 마을→X · 무엇을 실었나) ⓓ 이 마을 원정이 빈손으로 돌아옴
const fs = require('fs');
const A = { 끔: '253DW5', 켬: '0jBOZX', '㉯ 쌀': 'go7BmJ' };
const FOOD = new Set(['food','wheat','rice','barley','millet','meat','fish','walnut','seaweed','bean','beans','acorn','shellfish','berry','berries','chestnut','soybean','sorghum','jujube','dried_fish','salted_fish','jerky','flour','bread','salmon','shrimp','crab','cooked_food','oyster','vegetable','mushroom','fruit','mulberry_fruit','honey']);
const [a0, b0] = [+process.argv[2] || 110, +process.argv[3] || 190];
for (const vn of ['농촌10', '농촌18']) {
  console.log(`\n### ${vn} 날 ${a0} ~ ${b0}\n\n| 팔 | ⓐ 남이 실어 옴 먹을것(번 · 낱) | ⓑ 제 캐러밴이 사 옴 먹을것(번 · 낱) | 제 캐러밴 귀환 전체(번) · 빈손 | ⓒ 제가 내보낸 원정(번) · 그중 먹을것(번 · 낱) | 내보낸 품목 위 셋 |\n|---|---|---|---|---|---|`);
  for (const [k, d] of Object.entries(A)) {
    const t = fs.readFileSync(`/tmp/sbc-${d}/sbc-1020.log`, 'utf8');
    let an = 0, aq = 0, bn = 0, bq = 0, rn = 0, re = 0, on = 0, ofn = 0, ofq = 0; const og = {};
    // 출발 줄: 캐러밴#id 출발: A→B res×n ... econ dX→dY
    const reO = /캐러밴#(\d+) 출발: (\S+)→(\S+) ([a-z_]+)×([\d.]+)[^\n]*?econ d(\d+)/g; let m;
    while ((m = reO.exec(t))) { const day = +m[6]; if (day < a0 || day > b0) continue; const [_, id, f, to, res, q] = m;
      if (to === vn && FOOD.has(res)) { an++; aq += +q; }
      if (f === vn) { on++; og[res] = (og[res] || 0) + (+q); if (FOOD.has(res)) { ofn++; ofq += +q; } } }
    const reR = /캐러밴#(\d+) 귀환 출발: (\S+)→(\S+)( [a-z_]+×[\d.]+| \(빈손\)| \(정산[^)]*\))[^\n]*?econ d(\d+)/g;
    while ((m = reR.exec(t))) { const day = +m[5]; if (day < a0 || day > b0) continue; if (m[3] !== vn) continue; rn++;
      const mm = /([a-z_]+)×([\d.]+)/.exec(m[4]); if (!mm) { re++; continue; } if (FOOD.has(mm[1])) { bn++; bq += +mm[2]; } }
    const top = Object.entries(og).sort((p, q) => q[1] - p[1]).slice(0, 3).map(([r, q]) => `${r} ${Math.round(q)}`).join(' · ');
    console.log(`| ${k} | ${an} · ${Math.round(aq)} | ${bn} · ${Math.round(bq)} | ${rn} · ${re} | ${on} · ${ofn} · ${Math.round(ofq)} | ${top} |`);
  }
}
