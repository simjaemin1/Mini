// usage: node analyze.js <dir> <minLagMs> -> table (md) to stdout. 정지마다: 판·팔·시각·길이·프로파일 1위·서버 쪽 포함 1위·그때 마감 줄
const fs = require('fs'), path = require('path');
const dir = process.argv[2], MIN = +process.argv[3] || 1000;
const files = fs.readdirSync(dir);
const rd = (f) => { try { return fs.readFileSync(path.join(dir, f), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch (e) { return []; } };
const rows = [];
for (const f of files.filter((x) => x.endsWith('.lag.jsonl'))) {
  const tag = f.replace('.lag.jsonl', '');
  const m = /^(.*)\.([0-9x]+)-(\d+)$/.exec(tag); const run = m ? m[1] : tag, arm = m ? m[2] : '?';
  const lags = rd(f).filter((e) => e.gapMs >= MIN);
  const profs = files.filter((x) => x.startsWith(tag + '.prof')).map((x) => ({ f: x, p: JSON.parse(fs.readFileSync(path.join(dir, x), 'utf8')) }));
  for (const L of lags) {
    let best = null;
    for (const { p } of profs) { // 프로파일 시간 안에 정지가 든 조각
      if (p.startTime <= L.s1 && p.endTime >= L.s0 - 50000) { best = p; break; }
    }
    let self = '?', incl = '?', top3 = '';
    if (best) {
      const nodes = new Map(best.nodes.map((n) => [n.id, n])); const par = new Map();
      for (const n of best.nodes) for (const c of n.children || []) par.set(c, n.id);
      let t = best.startTime; const selfC = new Map(), inclC = new Map(); let tot = 0;
      for (let i = 0; i < best.samples.length; i++) {
        t += best.timeDeltas[i]; if (t < L.s0 || t > L.s1) continue; tot++;
        const id = best.samples[i], cf = nodes.get(id).callFrame;
        const k = (cf.functionName || '(anon)') + ' ' + cf.url.replace(/^.*\/Mini\//, '').replace(/^file:\/\//, '') + ':' + (cf.lineNumber + 1);
        selfC.set(k, (selfC.get(k) || 0) + 1);
        const seen = new Set(); let cur = id;
        while (cur != null) { const c = nodes.get(cur).callFrame; if (/\/server\/|\/sim\//.test(c.url) && !/node_modules/.test(c.url)) { const kk = (c.functionName || '(anon)') + ' ' + c.url.replace(/^.*\/Mini\//, '') + ':' + (c.lineNumber + 1); if (!seen.has(kk)) { seen.add(kk); inclC.set(kk, (inclC.get(kk) || 0) + 1); } } cur = par.get(cur); }
      }
      const srt = (m) => [...m.entries()].sort((a, b) => b[1] - a[1]);
      const s = srt(selfC); self = s[0] ? `${s[0][0]} (${Math.round(100 * s[0][1] / tot)}%)` : '표본 0';
      top3 = s.slice(1, 3).map(([k, v]) => `${k} ${Math.round(100 * v / tot)}%`).join(' · ');
      const ic = srt(inclC).filter(([k]) => !/zone\.js:\d+$/.test(k)); incl = ic.slice(0, 3).map(([k, v]) => `${k} ${Math.round(100 * v / tot)}%`).join(' · ');
    }
    // 그때 마감(closes) · 조각(slices) · GC
    const closes = rd(tag + '.closes.jsonl');
    const mine = closes.filter((c) => c.t != null && c.t >= L.tRel - 300 && c.t <= L.tRel + L.gapMs + 700);
    const near = mine.map((c) => `d${c.day} 마감 wall ${c.wall}ms cpu ${c.cpu}`).join('; ');
    const gcs = rd(tag + '.gc.jsonl').filter((g) => g.tRel >= L.tRel - 200 && g.tRel <= L.tRel + L.gapMs + 200);
    let slice = '';
    if (mine.length) {
      const d = mine[mine.length - 1].day;
      const sl = rd(f.replace('.lag.jsonl', '.jsonl').replace(run + '.', run + '.slices.')).filter((x) => x.d === d || x.d === d - 1 || x.d === d + 1);
      const mx = {}; for (const r of sl) for (const [n, sum, max] of r.top || []) mx[n] = Math.max(mx[n] || 0, max);
      slice = Object.entries(mx).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n, v]) => `${n} ${Math.round(v)}ms`).join(' · ');
    }
    const trig = mine.length ? '날 경계 마감' : (gcs.length ? 'GC' : '마감 밖(프로파일 참조)');
    if (L.tRel < 1000) continue; rows.push({ run, arm, iso: L.iso, tRel: L.tRel, gap: L.gapMs, self, top3, incl, near, slice, trig, gc: gcs.length });
  }
}
rows.sort((a, b) => a.run.localeCompare(b.run, 'en', { numeric: true }) || a.tRel - b.tRel);
console.log('| 판 | 팔(슬라이스ms) | 존 시작 후(s) | 길이(ms) | 프로파일 1위(자기 시간) | 서버 쪽 포함 상위 | 부른 것 | 근처 마감 | 그 마감 조각 최대 |\n|---|---|---|---|---|---|---|---|---|');
for (const r of rows) console.log(`| ${r.run} | ${r.arm} | ${(r.tRel / 1000).toFixed(1)} | ${r.gap} | ${r.self} | ${r.incl} | ${r.trig} | ${r.near} | ${r.slice} |`);
