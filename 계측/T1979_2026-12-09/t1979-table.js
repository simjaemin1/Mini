// (러너 밖 · T1979 ① 표) node t1979-table.js <판 폴더…> — 문마다 원자 저장 ms · 고리 멈춤 · 걷는 봇 틱 틈 · 바이트 갈래 · 열 번 거래
const fs = require('fs');
const q = (a, p) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(0); };
for (const dir of process.argv.slice(2)) {
  const R = JSON.parse(fs.readFileSync(dir + '/result.json', 'utf8')); const sv = R.obs.filter((x) => x.k === 'sv'), lag = R.obs.filter((x) => x.k === 'lag');
  // 걷는 봇 틱 틈(벽시계) — 시각은 탐침 프로세스 시계 · 존 시계는 T740 로 옮겨져 있어 저장 시각은 존 시계 → 탐침 시계로 맞춘다(첫 sv 와 그 근처 큰 틈)
  const T = R.ticks; const gaps = []; for (let i = 1; i < T.length; i++) gaps.push([T[i - 1], T[i] - T[i - 1]]);
  const calm = gaps.filter(([t]) => t >= R.calm[0] && t <= R.calm[1]).map((g) => g[1]);
  console.log(`== ${dir} · 부팅 ${R.bootS}초 · 날 ${R.day0} · 원자 모드 ${R.atomic} · 마을 ${R.vil.vid} · 손잡이 ${JSON.stringify(R.env)} ${R.knob || ''}`);
  console.log(`  평소 틈(15초 창) 가운데 ${q(calm, 0.5)} · p99 ${q(calm, 0.99)} · 최대 ${Math.max(...calm)} ms · 틱 쪽지 ${calm.length}`);
  console.log(`  원자 저장 ${sv.length}번(존 시계): ` + sv.map((s) => `${s.ms.toFixed(0)}ms·행 ${(s.rows / 1e6).toFixed(1)}MB·메타 ${(s.meta / 1e6).toFixed(1)}MB·[${(s.st || []).slice(0, 2).map((x) => x.split(' ')[0]).join('<')}]`).join(' | '));
  console.log(`  고리 멈춤 100ms+ ${lag.length}번 · 큰 것: ${lag.map((l) => l.ms).sort((a, b) => b - a).slice(0, 12).join(' ')}`);
  // 존 시계 → 탐침 시계: 첫 원자 저장 끝 ↔ 걷는 봇의 첫 1초 넘는 틈 끝(둘 다 같은 멈춤)
  const big = gaps.filter((g) => g[1] > 1000); const off = (sv[0] && big[0]) ? (sv[0].t + sv[0].ms) - (big[0][0] + big[0][1]) : 0;
  const svp = sv.map((x) => Object.assign({}, x, { p: x.t - off }));
  const marks = R.mark.slice().sort((x, y) => x.t - y.t); const doorOf = (p) => { let d = 'take-try'; for (const m of marks) if (m.t <= p + 50) d = m.door; return d; };
  const per = {}; for (const x of svp) (per[doorOf(x.p)] = per[doorOf(x.p)] || []).push(x.ms);
  console.log(`  시계 맞춤 off ${off.toFixed(0)} ms · 저장을 문에 붙임: ` + Object.entries(per).map(([d, a]) => `${d} ${a.length}번 가운데 ${q(a, 0.5)} · 최대 ${Math.max(...a).toFixed(0)} · 합 ${a.reduce((s, x) => s + x, 0).toFixed(0)} ms`).join(' | '));
  const tenM = R.mark.find((m) => m.door === 'ten'); if (tenM) { const g = gaps.filter(([t]) => t >= tenM.t && t <= tenM.end).map((x) => x[1]); console.log(`  열 번 거래: 저장 ${(per.ten || []).length}번 · 저장 합 ${(per.ten || []).reduce((s, x) => s + x, 0).toFixed(0)} ms · 그 동안 걷는 봇 틈 1초 넘음 ${g.filter((x) => x > 1000).length}번 · 합 ${g.filter((x) => x > 100).reduce((s, x) => s + x, 0)} ms`); }
  const doors = {}; for (const m of R.mark) { (doors[m.door] = doors[m.door] || []).push(m); }
  for (const [d, ms] of Object.entries(doors)) {
    const rows = ms.map((m) => { const end = m.end || (m.t + 3000); const g = gaps.filter(([t]) => t >= m.t && t <= end + 3000).map((x) => x[1]); return { gmax: g.length ? Math.max(...g) : null, note: m.note, ok: m.ok }; });
    console.log(`  문 ${d} ×${ms.length} · 걷는 봇 가장 긴 틈 ${rows.map((r) => r.gmax).join(' ')} ms · ${rows.map((r) => (r.note || '').slice(0, 30)).filter(Boolean).slice(0, 2).join(' / ')}`);
  }
  if (sv[0] && sv[0].rb) { const rb = new Map(sv[0].rb); const mine = rb.get(R.vil.vid) || 0; const tot = sv[0].rows + sv[0].meta;
    console.log(`  바이트 갈래(첫 저장): 그 마을 행 ${(mine / 1e6).toFixed(2)} MB(${(100 * mine / tot).toFixed(1)} %) · 다른 마을 ${sv[0].n - 1}행 ${((sv[0].rows - mine) / 1e6).toFixed(1)} MB · 메타 ${(sv[0].meta / 1e6).toFixed(1)} MB · 합 ${(tot / 1e6).toFixed(1)} MB`); }
}
