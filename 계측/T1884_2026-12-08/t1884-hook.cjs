// (@regress 없음 — 계측 훅 · 러너 밖 · T1884 · 판정 0 · 제품 파일 무접촉) — 메모리 안 글자 바꿈 + 관찰기(랩 `t17-metrics.js` 뜬 세계 판).
//   NODE_OPTIONS 맨 앞에 `--require` 로 싣는다(뒤에 두면 다른 훅이 sim 을 먼저 실어 안 걸린다 · T1815 교훈).
//   T1884_ARM = a | b | c | d | ka | kb  (a = 그대로 · b = 밀 · 쌀 · 보리 기본 율 → 여덟 달 10 % 꼴 · c = 2 % 꼴 · d = 옷 하루 마모 0.004 → 0.00137 ·
//     ka = a + 첫 날 쌀 가장 많은 마을 곳간 쌀 −40 · kb = a + 첫 날 옷 가장 많은 마을 곳간 옷 −5)
//   T1884_OUT = 결과 JSON. 바꾼 자리(파일 · 글자 · 번 수)를 머리(meta.edits)에 적고, 값 바꿈 팔(b · c · d)에서 바꾼 번 수가 0 이면 곧바로 멈춘다(rc 3).
//   읽기 끼움 둘(모든 팔 같음 · 값 무변): v2 썩음 율 줄 뒤에 곡식 썩음 기록 부름 · v2 끝에 BASE_VALUE_V2 를 globalThis 로.
'use strict';
const ARM = process.env.T1884_ARM || '';
const OUT = process.env.T1884_OUT;
if (ARM && OUT && /t17-metrics\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), Module = require('module');
  const ROOT = process.cwd(), V1F = path.join(ROOT, 'sim', 'economy-sim.js'), V2F = path.join(ROOT, 'sim', 'economy-sim-v2.js');
  const R_B = 1 - Math.pow(1 - 0.10, 1 / 243), R_C = 1 - Math.pow(1 - 0.02, 1 / 243);   // 1 − (1 − r)^243 = 0.10 · 0.02
  const fmt = (x) => String(+x.toPrecision(6));
  const GR = ['wheat', 'rice', 'barley'];
  const meta = { arm: ARM, edits: [], compiled: [], rB: R_B, rC: R_C };
  const EDITS = [];   // [파일, 글자, 바꿀 글자, 값 바꿈?]
  EDITS.push([V2F, '    const rate = Math.min(0.95, baseRate * (1 + excess * 5) * (POTTERY_FOODS[r] ? _potMul : 1));\n',
    '    const rate = Math.min(0.95, baseRate * (1 + excess * 5) * (POTTERY_FOODS[r] ? _potMul : 1));\n    if (globalThis.__t1884R) globalThis.__t1884R(v, r, s, rate, baseRate * (POTTERY_FOODS[r] ? _potMul : 1));\n', false]);
  if (ARM === 'b' || ARM === 'c') { const x = fmt(ARM === 'b' ? R_B : R_C); EDITS.push([V2F, '  wheat: 0.0012, rice: 0.0012, barley: 0.0012,', `  wheat: ${x}, rice: ${x}, barley: ${x},`, true]); }
  if (ARM === 'd') EDITS.push([V1F, 'const CLOTH_WEAR_PC = 0.004;', 'const CLOTH_WEAR_PC = 0.00137;', true]);
  const _c = Module.prototype._compile;
  Module.prototype._compile = function (content, filename) {
    if (/\/sim\/|economy/.test(filename)) meta.compiled.push(path.relative(ROOT, filename));
    for (const [f, a, b, val] of EDITS) {
      if (filename !== f) continue;
      const n = content.split(a).length - 1;
      content = content.split(a).join(b);
      meta.edits.push({ file: path.relative(ROOT, f), from: a.trim().slice(0, 90), to: b.trim().slice(0, 140), n, value: val });
      if (val && n !== 1) { process.stderr.write(`[T1884] 바꾼 수 ${n} — 판 버림\n`); process.exit(3); }
    }
    if (filename === V2F) content += '\n;globalThis.__t1884BV = BASE_VALUE_V2;\n';
    return _c.call(this, content, filename);
  };
  // ── 관찰기 ──
  let V1 = null, E = null, first = true, curDay = 0;
  const rows = [];   // 날마다 [날, 사람, 굶어 죽음, 죽음, 출생, 곡식 곳간(식량 환산), 곡식 썩음(개), 과잉 썩음(개), 곡식 거둠(개), 농부, 재봉사, 옷 덮임×사람, 곡식 값비×사람, 옷 값비×사람, 교역 값, 마을 수, 곡식 썩음 기본 율만(개)]
  let day = null;
  const newDay = (d) => { day = { d, pop: 0, fd: 0, dead: 0, born: 0, grFE: 0, rot: 0, rotX: 0, harv: 0, farm: 0, tail: 0, cov: 0, gp: 0, cp: 0, gpN: 0, cpN: 0, trade: 0, nv: 0, rotB: 0 }; };
  globalThis.__t1884R = (v, r, s, rate, base) => { if (!day || !GR.includes(r)) return; const a = s * rate, b = s * Math.min(rate, base); day.rot += a; day.rotB += b; day.rotX += a - b; };
  const seenCar = new Set();
  const wrapV1 = (m) => {
    if (m.__t1884 || typeof m.tickVillage !== 'function') return; m.__t1884 = 1; V1 = m;
    const t0 = m.tickVillage;
    m.tickVillage = function (v, d) {
      const pre = (v && v.npcs) ? new Set(v.npcs) : null, fd0 = (v && v._fdDeadTot) || 0, dd0 = (v && v._deadTot) || 0;
      const x = t0.apply(this, arguments);
      try { if (day && pre) { let b = 0; for (const p of v.npcs) if (!pre.has(p)) b++; day.born += b; day.fd += ((v._fdDeadTot || 0) - fd0); day.dead += ((v._deadTot || 0) - dd0);
        const buf = v.dailyProductionBuf || {}; for (const r of GR) day.harv += buf[r] > 0 ? buf[r] : 0; } } catch (e) { meta.err1 = String(e.stack || e).slice(0, 300); }
      return x;
    };
  };
  const wrapV2 = (m) => {
    if (m.__t1884 || typeof m.tickWorldV2 !== 'function') return; m.__t1884 = 1; E = m;
    const t0 = m.tickWorldV2;
    m.tickWorldV2 = function (w) {
      if (!(w && w.day >= 800)) return t0.apply(this, arguments);   // 뜨기 앞(부팅 날) · 뜬 세계 판만 적는다
      if (first) { first = false; meta.startDay = w.day;
        const ka = ARM === 'ka' ? 'rice' : ARM === 'kb' ? 'clothes' : null, amt = ARM === 'ka' ? 40 : 5;
        if (ka) { let best = null; for (const v of w.villages) if (v.npcs && v.npcs.length && (!best || (v.storage[ka] || 0) > (best.storage[ka] || 0))) best = v;
          if (best) { const b0 = best.storage[ka] || 0; best.storage[ka] = Math.max(0, b0 - amt); meta.fake = { res: ka, village: best.name, before: b0, after: best.storage[ka], day: w.day }; } } }
      newDay(w.day + 1);
      const x = t0.apply(this, arguments);
      try {
        const BV = globalThis.__t1884BV || {};
        for (const v of w.villages) { const N = (v.npcs && v.npcs.length) || 0; if (!N) continue; day.nv++; day.pop += N;
          let g = 0; for (const r of GR) { const s = v.storage[r] || 0; if (s > 0) g += s * (V1.storageFoodPer(v, r) || 0); } day.grFE += g;
          const k = v.counts || {}; day.farm += k.farmer || 0; day.tail += k.tailor || 0; day.cov += Math.min(1.5, (v.storage.clothes || 0) / Math.max(1, N)) * N;
          const pc = v._priceCache || {}; let gs = 0, gn = 0; for (const r of GR) if (pc[r] > 0 && BV[r] > 0) { gs += pc[r] / BV[r]; gn++; }
          if (gn) { day.gp += (gs / gn) * N; day.gpN += N; } if (pc.clothes > 0 && BV.clothes > 0) { day.cp += (pc.clothes / BV.clothes) * N; day.cpN += N; } }
        for (const c of (w.caravans || [])) { if (!c || seenCar.has(c) || c.state !== 'outbound' || !c.from) continue; seenCar.add(c);
          const pc = c.from._priceCache || {}; for (const [r, a] of [[c.giveRes, c.giveAmt], [c.giveRes2, c.giveAmt2]]) if (r && a > 0) day.trade += a * (pc[r] || 0); }
        if (seenCar.size > 50000) { const keep = new Set(w.caravans || []); for (const c of seenCar) if (!keep.has(c)) seenCar.delete(c); }
        day.d = w.day; rows.push([day.d, day.pop, day.fd, day.dead, day.born, +day.grFE.toFixed(3), +day.rot.toFixed(4), +day.rotX.toFixed(4), +day.harv.toFixed(3), day.farm, day.tail, +day.cov.toFixed(3),
          day.gpN ? +(day.gp / day.gpN).toFixed(5) : null, day.cpN ? +(day.cp / day.cpN).toFixed(5) : null, +day.trade.toFixed(3), day.nv, +day.rotB.toFixed(4)]);
      } catch (e) { meta.err2 = String(e.stack || e).slice(0, 300); }
      return x;
    };
  };
  const _p = Module._extensions['.js'];
  Module._extensions['.js'] = function (m, filename) { const r = _p(m, filename); if (filename === V1F) wrapV1(m.exports); if (filename === V2F) wrapV2(m.exports); return r; };
  process.on('exit', () => { try { meta.daily = V1 ? V1.DAILY_FOOD_CONSUMPTION : null;
    fs.writeFileSync(OUT, JSON.stringify({ meta, cols: ['d', 'pop', 'fd', 'dead', 'born', 'grFE', 'rot', 'rotX', 'harv', 'farm', 'tail', 'covN', 'gp', 'cp', 'trade', 'nv', 'rotB'], rows })); } catch (e) { } });
}
