#!/usr/bin/env node
// (@regress 없음 · T2283 표 도구) node tab283.js <판 폴더> … → 손님마다: 사다리 걸음 초 · 첫 끼 분 · 한 시간 먹은 kcal · 낚은 마리 · 끝 배고픔/체력 · 배 0 · 체력 첫 깎임 분 · 막힌 걸음
'use strict';
const fs = require('fs'), path = require('path');
const out = {};
for (const dir of process.argv.slice(2)) {
  const rec = JSON.parse(fs.readFileSync(path.join(dir, 'rec.json'), 'utf8'));
  const snaps = fs.existsSync(path.join(dir, 'snaps.jsonl')) ? fs.readFileSync(path.join(dir, 'snaps.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)) : [];
  const eats = fs.existsSync(path.join(dir, 'eats.jsonl')) ? fs.readFileSync(path.join(dir, 'eats.jsonl'), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
  const guests = Object.keys(rec).filter((k) => !k.startsWith('_'));
  // 존의 몸 이름 ↔ 손님: 처음 본 차례 = 들어온 차례(봇이 3초 사이로 들임)
  const order = []; for (const r of snaps) for (const p of r.p) if (!order.includes(p[0])) order.push(p[0]);
  const runOut = out[path.basename(dir)] = { env: rec._env, guests: {} };
  guests.forEach((g, i) => {
    const R = rec[g], nm = order[i]; if (!R || R.err && !R.steps) { runOut.guests[g] = { err: R && R.err }; return; }
    const S = snaps.filter((r) => r.p.some((p) => p[0] === nm)).map((r) => { const p = r.p.find((q) => q[0] === nm); return { t: r.t, h: p[3], th: p[4], hp: p[5] }; });
    const t0 = S.length ? S[0].t - ((R.steps[0] && R.steps[0].sec) || 0) * 1000 : 0;
    const E = eats.filter((e) => e.name === nm);
    const st = {}; for (const s of R.steps) if (st[s.k] == null) st[s.k] = s.sec;
    const hp0 = S.find((x) => x.hp < 99.9), h0 = S.find((x) => x.h <= 0.05);
    const last = S[S.length - 1] || {};
    const firstEat = E.length ? Math.round((E[0].t - t0) / 1000) : null;
    runOut.guests[g] = {
      fire: R.fireMode, spot: R.spot && { kind: R.spot.kind, d: R.spot.d }, hearthLit: R.hearthsLit,
      steps: st, firstMealMin: firstEat != null ? +(firstEat / 60).toFixed(1) : null,
      kcal: Math.round(E.reduce((a, e) => a + e.kcal, 0)), eaten: E.length, fish: (R.catches || []).length,
      fishKinds: [...new Set((R.catches || []).map((c) => c[1]))],
      endHunger: last.h, endHp: last.hp, endThirst: last.th, startHunger: S[0] && S[0].h,
      hungerZeroMin: h0 ? +((h0.t - t0) / 60000).toFixed(1) : null, hpFirstDropMin: hp0 ? +((hp0.t - t0) / 60000).toFixed(1) : null,
      ateBeforeHpDrop: firstEat != null && (!hp0 || firstEat * 1000 <= hp0.t - t0), blocked: R.blocked, stalls: R.stalls | 0, noPath: R.noPath | 0, chops: R.chops,
    };
  });
}
console.log(JSON.stringify(out, null, 1));
