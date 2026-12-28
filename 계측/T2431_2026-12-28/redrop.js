'use strict';
// T2431 — 판 기록에서 캐기 앞 · 길 떠나기 앞 내려놓기마다: 놓은 것을 그 뒤 만들 재료로 다시 모았나 · 다시 모으는 데 든 분 · 놓은 자리에서 다시 모으기 시작한 자리까지 걸음 · 도로 주운 번
// 쓰는 법: node redrop.js [-v] 이름=run.json …      (판틀 guest88 ~ 94 의 run.json)
const fs = require('fs'), V = process.argv.includes('-v'), KO = { 돌: 'stone', 나무: 'wood', 잔가지: 'twig', 풀: 'fiber', 자갈: 'pebble' };
const f1 = (x) => x.toFixed(1), T = { n: 0, re: 0, min: 0, near: 0 };
const at = (g, sec) => { let b = null; for (const p of g.pos || []) if (!b || Math.abs(p[0] - sec) < Math.abs(b[0] - sec)) b = p; if (b) return { x: b[1] * 32, y: b[2] * 32 };   /* R.pos 는 칸 */ let s0 = null; for (const s of g.segs) if (s.me && s.start <= sec) s0 = s.me; return s0; };
console.log('| 판 · 손님 | 캐기 앞 | 길 앞 | 그 가운데 다시 모은 번 | 다시 모은 분 | 10분 안에 다시 모으기 시작 | 도로 주운 번 | 곡괭이 다시 만들기(번 · 분) |\n|---|---|---|---|---|---|---|---|');
for (const a of process.argv.slice(2).filter((x) => x !== '-v')) {
  const [nm, f] = a.split(/=(.*)/), R = JSON.parse(fs.readFileSync(f, 'utf8'));
  for (const g of R.guests) {
    const segs = (g.segs || []).filter((s) => s.inv), c = { vein: 0, trip: 0, re: 0, min: 0, near: 0, back: 0 }, used = new Set(), W = [];
    let last = null;
    for (const ac of g.acts || []) {
      if (ac.acts.some((x) => /^단추 (?!사라짐|못).*줍기$/.test(x)) && segs.some((s) => s.start <= ac.sec && s.end >= ac.sec - 1 && /내려놓은 .*재료/.test(s.item + s.guide) && !/터 재료/.test(s.item))) c.back++;
      const b = ac.acts.map((x) => /^단추 (?:사라짐 |못 누름 )?(\S+) (\d+)개 내려놓기$/.exec(x)).find(Boolean); if (!b) continue;
      const s = segs.find((q) => q.start <= ac.sec + 0.5 && q.end >= ac.sec - 0.5 && /캘 수 없습니다\(지금|떠나기 전에 짐/.test(q.guide + q.item)); if (!s) continue;
      const kind = /떠나기 전에/.test(s.item) ? 'trip' : 'vein', k = KO[b[1]] || b[1], n = +b[2];
      if (last && last.k === k && last.n === n && ac.sec - last.sec < 6) continue; last = { k, n, sec: ac.sec };   // 한 번 놓은 것을 두 번 누른 토막
      c[kind]++;
      // 다시 모음 = 그 뒤 칸 글이 「… 만들려면 … k n개가 있어야 … 지금 … k m개」(m < n)를 말하는 첫 토막부터 그 재료가 찰 때까지, 그 만들기 칸에 선 분만
      const lackOf = (q) => { const m = new RegExp(`${b[1]} (\\d+)개[^.]*있어야[^.]*\\. 지금[^.]*${b[1]} (\\d+)개`).exec(q.guide); return m && +m[2] < +m[1] ? +m[1] : 0; };
      const i = segs.findIndex((q) => q.start > ac.sec && lackOf(q)), p0 = at(g, ac.sec);
      if (i < 0) { W.push(`  ${f1(ac.sec / 60)}분 ${kind} ${b[1]} ${n} · 다시 안 모음`); continue; }
      const need = lackOf(segs[i]), key = `${k}${i}`; let min = 0, j = i;
      for (; j < segs.length && (segs[j].inv[k] || 0) < need; j++) if (/만들려면|만들 수 있습니다|벌목|채굴|모으기/.test(segs[j].item + segs[j].guide) && !segs[j].body0) min += (segs[j].end - segs[j].start) / 60;
      const p1 = at(g, segs[i].start), d = p0 && p1 ? Math.hypot(p0.x - p1.x, p0.y - p1.y) / 32 : NaN, gap = (segs[i].start - ac.sec) / 60;
      c.re++; if (!used.has(key)) c.min += min; used.add(key); if (gap <= 10) c.near++;
      W.push(`  ${f1(ac.sec / 60)}분 ${kind} ${b[1]} ${n} → ${f1(segs[i].start / 60)}분(${f1(gap)}분 뒤) 다시 모음 ${f1(min)}분 · 놓은 자리에서 ${Math.round(d)}걸음 · ${segs[i].item}`);
    }
    // 곡괭이 다시 만들기 — 처음 가진 뒤 없어진(닳은) 순간부터 다시 「손에 들기 · 캐기」가 설 때까지(판 끝이면 거기까지)
    let had = false, t0 = null, rn = 0, rm = 0; const RP = [];
    for (const s of segs) { const no = /곡괭이를 만들려면|곡괭이에 .+ 듭니다|곡괭이 만들기|곡괭이가 있어야/.test(s.guide + s.item), yes = /곡괭이 손에 들기|여기가 .+ 광맥|광맥은 .+걸음입니다|광맥이 바로|캘 수 없습니다\(지금/.test(s.item + s.guide) && !no;
      if (yes) { if (t0 != null) { rn++; rm += (s.start - t0) / 60; RP.push(`${f1(t0 / 60)}→${f1(s.start / 60)}`); t0 = null; } had = true; } else if (no && had && t0 == null) t0 = s.start; }
    if (t0 != null) { const e = segs[segs.length - 1].end; rm += (e - t0) / 60; RP.push(`${f1(t0 / 60)}→끝`); }
    console.log(`| ${nm} ${g.vname} | ${c.vein} | ${c.trip} | ${c.re} | ${f1(c.min)} | ${c.near} | ${c.back} | ${rn}${t0 != null ? '+1(못 만듦)' : ''} · ${f1(rm)} |`);
    T.n += c.vein + c.trip; T.re += c.re; T.min += c.min; T.near += c.near;
    if (V) { for (const w of W) console.log(w); if (RP.length) console.log('  곡괭이 ' + RP.join(' · ')); }
  }
}
console.log(`\n모두: 내려놓은 ${T.n}번 · 다시 모은 ${T.re}번 · ${f1(T.min)}분 · 10분 안 ${T.near}번`);
