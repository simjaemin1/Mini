#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 2   ← [T1356] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다 — 미끼 하나에 판정 줄 하나)
// === scripts/test-t1619-birth-ahead.js — 출생 문턱 = 한 사람 더 먹일 앞날 골(`T1619_BIRTH_AHEAD=1` · T1297 켬 안 · 끔 기본 · T1585 회부 1) ===
//
// ★지키는 것(존을 부팅하지 않는다 — econ 정본 함수 · 꾸민 마을(사람 30 · 420날 · 정본 장부 함수 `t1452Day` · `t1452Rot` · `t1452Eat`) · 날짜 상수 0):
//   ① 손잡이 — `'1'` 만 켬(T1297 켬 안에서만) · 켬이면 장부(`T1452_LEDGER`) 같이 선다 · 끔이면 장부 0(재는 판 · `T1419_FOOD_NEED` 가 따로 켜지 않는 한) · T1297 끔 = 손잡이 끔
//   ② 끔 = 종전 — 끔이면 `t1297NeedDays` = 종전 `max(30, 겨울에 남은 날)` 그대로(출생 · 이주 · 마을 없음) · 켬이면 출생 자리만 바뀌고 `'mig'` 는 종전 ·
//      두 문 줄 글자가 main 과 같다 · `t1297NeedDays` 안 T1619 갈래 한 곳 · 문턱 곳간 `(집 사람 + 1) × 하루치 × t1297NeedDays` = `t1619NeedFood` · v2 철 배수 줄이 손잡이를 읽는다(글자)
//   ③ 이어짐 — 날마다 (문턱 − 곳간)이 뛰지 않는다(종전은 겨울 들머리에 30 → 90날 계단) · 여유분 몫 `w` 가 이력 한 해 되는 날 계단을 안 탄다(장부 `_t1452Buf` 는 탄다)
//   ④ 부호 — 곳간이 많을수록 문 몫 줄지 않음 · 들어온 이력이 많을수록 문턱 낮음 · 뜻밖의 차 이력이 클수록 문턱 높음 · 입 하나 더 = 안 센 것보다 높음
//   ⑤ 따로 걷기 — 이 파일이 같은 식을 장부 칸과 달력만 읽고 따로 걷는다(이력 없는 날 · 한 해 안 된 날 · 둘째 해) = 정본 함수와 1e-6 안
//   ⑥ 모서리 — 어촌(밭 없음 · 흐름만) · 길 위 식량 짐 · 갓 선 마을 · 빈 마을 · 지난해 나쁜 거둠 · 끔 → 켬 갈아끼움(둘을 별도 아이로)
//   ⑦ 미끼 둘(이 파일 안 · 바꾼 자리가 정확히 1곳인지 센다 · 정본 파일 무변 — 한 줄만 바꾼 사본을 아이에 싣는다):
//      nomouth(입 하나 더를 안 셈 → ④ 입 줄 빨강) · stepbuf(여유분 몫을 이력 한 해 날 계단으로 → ③ 여유분 줄 빨강)
//
// 실행: node scripts/test-t1619-birth-ahead.js
'use strict';
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const ARM = process.env.T1619_HARNESS_ARM || '', MUT = process.env.T1619_MUTANT || '';
const V1F = 'sim/economy-sim.js', V2F = 'sim/economy-sim-v2.js';
// 미끼 — 이름: [파일 · 바꿀 글자(그 파일에 정확히 1곳) · 새 글자 · 돌릴 팔]
const BAITS = {
  nomouth: [V1F, 'C1 = C + DAILY_FOOD_CONSUMPTION;', 'C1 = C;', 'on'],
  stepbuf: [V1F, 'const L = Math.min(R.hL, Y), w = L / Y;', 'const L = Math.min(R.hL, Y), w = R.hL >= Y ? 1 : 0;', 'on'],
};
const KNOBS = ['T1297_BIRTH_FOOD', 'T1619_BIRTH_AHEAD', 'T1306_BIRTH_GRADE', 'T1306_MIGRATE_FOOD', 'T1319_AUTUMN_LOOK', 'T1346_BIRTH_FLOW', 'T1419_FOOD_NEED', 'T1437_READS', 'T1437_BUF_AT',
  'T1437_RULER', 'T1452_AT', 'T1452_READS', 'T1452_YEAR', 'T1452_SHADOW', 'T1243_FARM_ON', 'T1374_BIRTH_HARV', 'T1374_FAMINE_HARV', 'T1276_FARM_K', 'T1421_BIRTH_YEAR', 'T570_CALENDAR'];
const N0 = 30, DS = 420, ROT = 0.0005;   // 꾸민 마을 사람 · 날 수 · 썩음 율
// 꾸민 마을의 하루(이 파일이 정한 세계 — 정본 장부 함수만 부른다): 흐름 = 사람 × 하루치 × (0.9 + 0.5 × 한 해 주기 물결) · 밭 거둠 없음(날마다 흐르는 세계)
const flowAt = (d, C) => C * (0.9 + 0.5 * Math.sin(2 * Math.PI * d / 365));

// ── 아이 판 ─────────────────────────────────────────────────────────────────────
if (ARM) {
  for (const k of KNOBS) delete process.env[k];
  process.env.T1419_FOOD_NEED = '0';   // ★[T1926] 켬 기본(미설정 = seen) — 아이 팔의 바탕은 끔(되돌림 글자 '0') · 켜는 팔만 아래에서 갈음
  if (ARM === 'on') { process.env.T1297_BIRTH_FOOD = '1'; process.env.T1619_BIRTH_AHEAD = '1'; }
  else if (ARM === 'off') process.env.T1297_BIRTH_FOOD = '1';
  else if (ARM === 'nobirth') process.env.T1619_BIRTH_AHEAD = '1';
  else if (ARM === 'shadow') { process.env.T1297_BIRTH_FOOD = '1'; process.env.T1452_SHADOW = '1'; }
  else if (ARM === 'fneed') { process.env.T1297_BIRTH_FOOD = '1'; process.env.T1419_FOOD_NEED = 'ahead'; }
  else if (ARM.startsWith('k:')) { process.env.T1297_BIRTH_FOOD = '1'; process.env.T1619_BIRTH_AHEAD = ARM.slice(2); }
  process.env.ENABLE_VILLAGES = '0';
  const out = { arm: ARM, mut: MUT || null, loadErr: null, knob: null, ledger: null, birth: null, syn: null, leg: null };
  if (MUT) {   // 미끼 — 정본 파일을 읽어 한 자리만 바꾼 사본으로 싣는다(파일 무변 · 자리 수는 어미가 이미 셌다)
    const M = require('module'), old = M._extensions['.js'], B = BAITS[MUT];
    if (!B) out.loadErr = 'bait unknown ' + MUT;
    else M._extensions['.js'] = function (m, f) {
      if (f !== path.join(ROOT, B[0])) return old(m, f);
      const x = fs.readFileSync(f, 'utf8');
      if (x.split(B[1]).length !== 2) throw new Error('bait site count ' + MUT);
      m._compile(x.replace(B[1], B[2]), f);
    };
  }
  let E = null, V2 = null;
  const quiet = (f) => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
  try { quiet(() => { E = require(path.join(ROOT, V1F)); V2 = require(path.join(ROOT, V2F)); }); }
  catch (e) { out.loadErr = String((e && e.message) || e).slice(0, 300); }
  if (E && V2) { out.knob = E.T1619_BIRTH_AHEAD; out.ledger = E.T1452_LEDGER; out.birth = E.T1297_BIRTH_FOOD; }
  if (E && V2) try {
    quiet(() => {
      const Cal = require(path.join(ROOT, 'server/calendar'));
      const DAILY = E.DAILY_FOOD_CONSUMPTION;
      const ix = (d) => ((d % 366) + 366) % 366;
      const legacyDays = (d) => Math.max(E.T1297_FAMINE_DAYS || 30, E.t1297WinterLeft(d));   // 종전 날 수(T1319 · T1346 끔)
      const legacy = (v, homeN, d) => (homeN + 1) * DAILY * legacyDays(d);
      const gate = (v, d) => (E.t1159HomeN(v) + 1) * DAILY * E.t1297NeedDays(d, v);   // 두 문 줄이 읽는 문턱 곳간(글자 = main)
      const mk = (o) => {
        o = o || {};
        if (E.setSeed) E.setSeed(1);
        const v = E.createVillage({ fertility: o.fert == null ? 1.0 : o.fert, water: o.water == null ? 0.5 : o.water, stone: 0.5, ore: 0, wood: 0.5, game: 0.5, arable: o.arable == null ? 1 : o.arable, size: 70, initialPop: N0, name: 'T1619S' });
        const C = N0 * DAILY;
        v.counts = o.counts || { farmer: 10 }; v.surplusEMA = { food: -0.1 * C }; v._importEMA = 0; v._t368FoodTot = 0;
        for (const k of Object.keys(v.storage)) if (typeof v.storage[k] === 'number') v.storage[k] = 0;
        v.storage.food = 250 * C;
        v._world = { day: 0, caravans: [] };
        return v;
      };
      // 이 파일이 따로 걷는 식 — 장부 칸(`R`)과 달력만 읽는다(mouth = 1: 한 사람 더 · 0: 안 센 판)
      const ref = (v, mouth) => {
        const R = v._t1452, N = v.npcs.length, C = N * DAILY, C1 = C + mouth * DAILY, d0 = R.d;
        const Y = (Cal.ON && Cal.dateOf) ? Cal.dateOf(d0).yearLen : 365;
        const cv = {};
        for (const c of (v._world.caravans || [])) if (c.state === 'outbound' && c.to === v && c.arriveDay > d0) cv[c.arriveDay] = (cv[c.arriveDay] || 0) + c.giveAmt * E.storageFoodPer(v, c.giveRes);
        let F = null;
        if (R.hL < Y) {
          F = E._t1419Parts(v, d0);
          if (F && R.hL > 0) {   // 바닥 흐름 = 이력 평균 ÷ 이력 날들의 철 모양 합 · 그날 흐름 = 바닥 × 그 철 모양
            const L = Math.min(R.hL, Y), F1 = Object.assign({}, F, { P: 1, I: 0 }); let a = 0, gs = 0;
            for (let j = 1; j <= L; j++) { a += R.hI[ix(d0 - j)]; gs += E._t1419FlowAt(F1, Cal.seasonOf(d0 - j)); }
            F = Object.assign({}, F, { P: Math.max(0, gs > 0 ? a / gs : a / L), I: 0 }); }
        }
        const nf = (d, s) => { const b = d - Y; if (b >= d0 - R.hL && b <= d0 - 1) return R.hI[ix(b)]; if (b === d0 && R.hL >= Y) return R.hI[ix(d0 - 1)]; return F ? E._t1419FlowAt(F, s) : 0; };
        let x = R.S, minW = x;
        for (let k = 1; k <= Y; k++) {
          const d = d0 + k, fm = v._t1452Fm;
          const inK = ((fm && fm[d]) || 0) + nf(d, Cal.seasonOf(d)) * C1 / C + (cv[d] || 0);
          x = x - R.rho * Math.max(0, x) + inK - C1;
          if (x < minW) minW = x;
        }
        const L = Math.min(R.hL, Y), w = L / Y;
        let pk = -Infinity, dd = 0;
        for (let d = d0 - L; d <= d0 - 1; d++) { const h = R.hX[ix(d)]; if (h > pk) pk = h; else if (pk - h > dd) dd = pk - h; }
        const buf = w * dd + (1 - w) * (E.t1437DroughtDays() || 0);
        return Math.max(0, R.S - minW) + buf * C;
      };
      const stepDay = (v, d, mul) => {   // 날 d 의 하루 — 흐름 → 썩음 → 끼니(정본 장부 함수만)
        const C = N0 * DAILY;
        v.storage.food += flowAt(d, C) * (mul ? mul(d) : 1);
        const s0 = v.storage.food, rot = s0 * ROT; v.storage.food -= rot; E.t1452Rot(v, rot, s0);
        const eat = Math.min(C, v.storage.food); v.storage.food -= eat; E.t1452Eat(v, eat, C - eat);
      };
      if (ARM === 'off') {   // 끔 — 장부 없음 · 종전 식과 한 함수의 답 · 날 · 사람 여럿
        const v = mk(), days = [1, 50, 100, 200, 250, 270, 274, 275, 276, 300, 330, 364, 365, 366, 400, 420, 500, 640], hs = [0, 1, 5, 30, 100];
        const eq = [], bad = [];
        for (const d of days) for (const h of hs) { const a = (h + 1) * DAILY * E.t1297NeedDays(d, v), b = legacy(v, h, d), c = E.t1297NeedDays(d, v, 'mig') === legacyDays(d) && E.t1297NeedDays(d, null) === legacyDays(d) && E.t1297NeedDays(d, v, 'birth') === legacyDays(d); eq.push(a === b && c); if (a !== b || !c) bad.push([d, h, a, b]); }
        out.leg = { n: eq.length, bad: bad.slice(0, 3), nullEq: E.t1297NeedDays(275, null) === legacyDays(275), ledgerKeyed: '_t1452' in v && !!v._t1452,
          series: Array.from({ length: DS }, (_, i) => legacy(v, N0, i + 1) === (N0 + 1) * DAILY * E.t1297NeedDays(i + 1, v) ? legacy(v, N0, i + 1) : -1) };
      }
      if (ARM === 'on' || ARM.startsWith('k:') || ARM === 'nobirth' || ARM === 'shadow' || ARM === 'fneed') {
        const v0 = mk();
        out.leg = out.leg || {};
        out.leg.noLedger = [1, 100, 275, 300, 420].map((d) => E.t1297NeedDays(d, v0) === legacyDays(d) && E.t1297NeedDays(d, v0, 'mig') === legacyDays(d));
        out.leg.nullEq = E.t1297NeedDays(275, null) === legacyDays(275);
      }
      if (ARM === 'on') {
        const S = out.syn = {};
        const C = N0 * DAILY, YR = (d) => (Cal.ON && Cal.dateOf) ? Cal.dateOf(d).yearLen : 365;
        const REFD = { 1: 1, 60: 1, 100: 1, 200: 1, 300: 1, 366: 1, 420: 1 };
        // 본 마을 — 420날(날 DS 아침까지 · 그날 흐름은 안 넣는다)
        const v = mk();
        const ser = { d: [], q: [], S: [], buf: [], hL: [], leg: [], need: [] }; S.refs = []; let minStock = Infinity;
        for (let d = 1; d <= DS; d++) {
          v._world.day = d; E.t1452Day(v, d);
          const R = v._t1452, q = E.t1619NeedFood(v);
          ser.d.push(d); ser.q.push(q); ser.S.push(R.S); ser.buf.push(R.t19.buf); ser.hL.push(R.hL); ser.leg.push(legacy(v, N0, d)); ser.need.push(gate(v, d));
          if (R.S < minStock) minStock = R.S;
          if (REFD[d]) S.refs.push({ d, hL: R.hL, q, ref: ref(v, 1) });
          if (d === DS) break;
          stepDay(v, d);
        }
        S.ser = ser; S.minStock = minStock; S.maxF = Math.max(...ser.d.map((d) => flowAt(d, C))); S.C1 = C + DAILY; S.dr = E.t1437DroughtDays();
        { const Rr = v._t1452; S.mig = { mig: E.t1297NeedDays(DS, v, 'mig') === legacyDays(DS), birth: E.t1297NeedDays(DS, v) !== legacyDays(DS), tagBirth: E.t1297NeedDays(DS, v, 'birth') === E.t1297NeedDays(DS, v), at: Rr.d }; }
        S.cross = ser.hL.findIndex((h, i) => h >= YR(ser.d[i]));
        // 부호 — 날 DS 에서 하나씩 바꿔 다시 잰다(같은 날 캐시 `t19` 는 지운다)
        const R = v._t1452, S0 = R.S, q0 = E.t1619NeedFood(v);
        const re = () => { R.t19 = null; return E.t1619NeedFood(v); };
        S.q0 = q0; S.refMouth = ref(v, 1); S.refNo = ref(v, 0);
        S.stock = [0.25, 0.5, 1, 2, 4].map((m) => { R.S = S0 * m; const q = re(); return { fe: R.S, q, ratio: E.t1306Ratio(R.S, q) }; }); R.S = S0; R.t19 = null;
        { const keep = R.hI.slice(); R.hI = keep.map((x) => x * 1.25); S.qHi = re(); R.hI = keep.map((x) => x * 0.75); S.qLo = re(); R.hI = keep; R.t19 = null; }
        { const keep = R.hX.slice(); let mx = -Infinity; for (let d = DS - 366; d < DS; d++) mx = Math.max(mx, keep[ix(d)]);
          R.hX = keep.slice(); R.hX[ix(DS - 200)] = mx + 30; R.hX[ix(DS - 100)] = mx - 10; S.qBuf = re();   // 꼭대기 → 40 깊은 바닥
          R.hX = keep.map(() => 0); S.qFlat = re(); R.hX = keep; R.t19 = null; }
        // ⑥ 길 위 식량 짐 — 열흘 뒤 100날치
        v._world.caravans = [{ from: {}, to: v, giveRes: 'food', giveAmt: 100 * C, wantRes: 'stone', wantAmt: 1, state: 'outbound', arriveDay: DS + 10, returnArriveDay: DS + 20 }];
        R.t19 = null; S.cv = { q0, q1: E.t1619NeedFood(v), ref: ref(v, 1) }; v._world.caravans = []; R.t19 = null;
        // ⑥ 어촌 — 밭 없음 · 흐름만(날 60 = 이력 59)
        { const f = mk({ fert: 0.2, water: 1.0, arable: 0, counts: { fisher: 12 } }); let q = null, r = null, hL = null;
          for (let d = 1; d <= 60; d++) { f._world.day = d; E.t1452Day(f, d); if (d === 60) { q = E.t1619NeedFood(f); r = ref(f, 1); hL = f._t1452.hL; break; } stepDay(f, d); }
          S.fish = { q, ref: r, hL, farm: !!f._t1452Fm }; }
        // ⑥ 갓 선 마을 — 이력 0 · 첫 줄은 위 refs 의 날 1
        S.fresh = { q: ser.q[0], buf: ser.buf[0], hL: ser.hL[0], dr: S.dr };
        // ⑥ 지난해 나쁜 거둠 — 날 100 ~ 189 흐름 반토막
        { const b = mk(); let st = Infinity, qb = null;
          for (let d = 1; d <= DS; d++) { b._world.day = d; E.t1452Day(b, d); if (b._t1452.S < st) st = b._t1452.S; if (d === DS) { qb = E.t1619NeedFood(b); break; } stepDay(b, d, (x) => (x >= 100 && x < 190) ? 0.5 : 1); }
          S.bad = { q: qb, minStock: st }; }
        // ⑥ 빈 마을 — 사람 0
        { const e = mk(); for (let d = 1; d <= 5; d++) { e._world.day = d; E.t1452Day(e, d); stepDay(e, d); }
          const keep = e.npcs; e.npcs = [];
          S.empty = { q: E.t1619NeedFood(e), fall: E.t1297NeedDays(5, e) === legacyDays(5) };
          e.npcs = keep; const nl = mk(); S.empty.noLedger = E.t1619NeedFood(nl) === null; }
      }
    });
  } catch (e) { out.syn = { err: String((e && e.stack) || e).slice(0, 600) }; }
  console.log('@@T1619 ' + JSON.stringify(out));
  process.exit(0);
}

// ── 어미 ─────────────────────────────────────────────────────────────────────────
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.log('  ✗ ' + m + (d !== undefined ? '  ← ' + (typeof d === 'string' ? d : JSON.stringify(d)) : '')); } };
const J = (x) => JSON.stringify(x);
const child = (arm, mut) => {
  const env = Object.assign({}, process.env, { T1619_HARNESS_ARM: arm }); if (mut) env.T1619_MUTANT = mut; else delete env.T1619_MUTANT;
  const r = spawnSync(process.execPath, [__filename], { cwd: ROOT, env, encoding: 'utf8', maxBuffer: 64 << 20 });
  const line = String(r.stdout || '').split('\n').find((l) => l.startsWith('@@T1619 '));
  if (!line) return { loadErr: 'no output rc=' + r.status + ' ' + String(r.stderr || '').slice(-300) };
  return JSON.parse(line.slice(8));
};
const near = (a, b, e) => a != null && b != null && isFinite(a) && isFinite(b) && Math.abs(a - b) <= (e || 1e-6);
const SRC = { [V1F]: fs.readFileSync(path.join(ROOT, V1F), 'utf8'), [V2F]: fs.readFileSync(path.join(ROOT, V2F), 'utf8') };
const cnt = (f, s) => SRC[f].split(s).length - 1;
const maxAbsDiff = (a, lo, hi) => { let m = 0; for (let i = Math.max(1, lo); i <= Math.min(a.length - 1, hi); i++) m = Math.max(m, Math.abs(a[i] - a[i - 1])); return m; };

// 판정(진짜 사본과 미끼 사본이 같은 식을 읽는다)
const contOk = (S) => {
  const g = S.ser.q.map((q, i) => q - S.ser.S[i]), jump = maxAbsDiff(S.ser.leg, 1, 1e9), m = maxAbsDiff(g, 2, 1e9);   // 날 2 부터(날 1 → 2 = 이력 0 → 1 칸 · 첫 칸)
  return { ok: m <= 2 * (S.C1 + S.maxF) && m < jump / 5, m, bound: 2 * (S.C1 + S.maxF), jump };
};
const bufOk = (S) => {
  const i = S.cross, b = S.ser.buf, tol = 0.05;
  if (!(i > 3 && i < b.length - 3)) return { ok: false, why: 'cross ' + i };
  let m = 0; for (let j = i - 3; j <= i + 3; j++) m = Math.max(m, Math.abs(b[j] - b[j - 1]));
  const lim = ((S.dr || 0) + Math.max(...b)) / 366 + tol;
  return { ok: m <= lim, m, lim, dr: S.dr, at: S.ser.d[i] };
};
const mouthOk = (S) => ({ ok: S.q0 - S.refNo > 1, got: S.q0, noMouth: S.refNo });

console.log('\n① 손잡이 — `\'1\'` 만 켬(T1297 켬 안에서만)');
const K = ['k:0', 'k:true', 'k:yes', 'k:'].map((a) => child(a));
const A = { on: child('on'), off: child('off'), nobirth: child('nobirth'), shadow: child('shadow'), fneed: child('fneed') };
ok(!A.on.loadErr && A.on.knob === true && A.on.ledger === true && A.on.birth === true, '① `T1619_BIRTH_AHEAD=1` + T1297 켬 = 켬 · 장부 같이 선다', J([A.on.loadErr, A.on.knob, A.on.ledger]));
ok(A.off.knob === false && A.off.ledger === false && K.every((x) => x.knob === false && x.ledger === false), '★① 없음 · `0` · `true` · `yes` · 빈 글자 = 끔 · 끔이면 장부 0', J([A.off.knob, A.off.ledger, ...K.map((x) => [x.knob, x.ledger])]));
ok(A.nobirth.birth === false && A.nobirth.knob === false && A.nobirth.ledger === false, '★① T1297 끔이면 손잡이 `1` 이어도 끔 · 장부 0', J([A.nobirth.birth, A.nobirth.knob, A.nobirth.ledger]));
ok(A.shadow.knob === false && A.shadow.ledger === true && A.fneed.knob === false && A.fneed.ledger === true, '① 장부는 재는 판(`T1452_SHADOW`) · 앞날 판(`T1419_FOOD_NEED=ahead`)이 따로 켜면 서지만 이 손잡이는 끔 그대로', J([A.shadow.knob, A.shadow.ledger, A.fneed.knob, A.fneed.ledger]));

const S = A.on.syn || {}, S0 = S;
console.log('\n② 끔 = 종전');
{
  const L = A.off.leg || {};
  ok(!A.off.loadErr && L.n >= 80 && Array.isArray(L.series) && L.series.length === DS, '② [전제] 끔 아이가 돌았다 · 날 18 × 사람 5 = 90 쌍을 쟀다(0 이면 아래가 자명 통과다)', J({ err: A.off.loadErr, n: L.n }));
  ok(L.bad && L.bad.length === 0 && L.nullEq === true && L.ledgerKeyed === false, '★② 끔 — `t1297NeedDays` = 종전 `max(30, 겨울에 남은 날)` 그대로(출생 · 이주 · 마을 없음 · 가을 · 겨울 들머리 275 · 겨울 · 사람 0 ~ 100 · 마을 없음) · 장부 칸 0', J({ bad: L.bad, nullEq: L.nullEq, keyed: L.ledgerKeyed }));
  const N = (A.on.leg || {}).noLedger;
  ok(Array.isArray(N) && N.every((x) => x === true) && (A.on.leg || {}).nullEq === true, '★② 켬이어도 장부 없는 마을 · 마을 없음 = 종전 식으로 돌아간다(문 몫 · 계단 문이 빈 장부에 안 막힌다)', J(A.on.leg));
  ok(cnt(V1F, '  const need = (homeN + 1) * DAILY_FOOD_CONSUMPTION * t1297NeedDays(day, v), fe = totalFoodEquivalent(v);') === 1
    && cnt(V1F, 'totalFoodEquivalent(v) < (_homeN + 1) * DAILY_FOOD_CONSUMPTION * t1297NeedDays(day, v)) { dP = 0; v._t1297Gate = 1; }') === 1
    && cnt(V1F, 't1297NeedFood') === 0,
  '★② 글자 — 두 문 줄(단계 문 · 계단 문)이 main 과 글자 그대로(`(집 사람 + 1) × 하루치 × t1297NeedDays`) · 옛 문턱 함수 이름 0');
  ok(cnt(V1F, "if (T1619_BIRTH_AHEAD && v && (tag || 'birth') === 'birth') { const q = t1619NeedFood(v); if (q != null) return q / ((t1159HomeN(v) + 1) * DAILY_FOOD_CONSUMPTION); }") === 1,
  '② 글자 — `t1297NeedDays` 안 T1619 갈래 한 곳(출생 자리만 · 장부 없음 = 종전 식으로 흘러감)');
  { const M = S0.mig || {};
    ok(M.mig === true && M.birth === true && M.tagBirth === true, '★② 켬 — 출생 자리(태그 없음 · `birth`)만 바뀌고 `mig` 는 종전 날 수 그대로', J(M)); }
  ok(cnt(V2F, 'if (v1.T1419_FOOD_NEED || v1.T1619_BIRTH_AHEAD) v1.t1419Season(SEASON_MULT);') === 1, '② 글자 — v2 철 배수 줄이 손잡이를 읽는다(켬이면 첫 해 흐름이 철 모양을 본다 · 끔 = 무동작)');
}

console.log('\n③ 이어짐 — 꾸민 마을 420날(철 따라 흐르는 흐름 · 사람 30)');
ok(!A.on.loadErr && !S.err && S.ser && S.ser.q.length === DS && S.ser.q.every((q) => isFinite(q)) && S.minStock > 0 && S.dr > 0 && S.cross > 300, '③ [전제] 420날이 돌았다 · 문턱 날마다 유한 · 곳간 0 밑으로 안 갔다 · 가뭄 날 > 0 · 이력이 한 해 되는 날이 있다', J({ err: A.on.loadErr || S.err, min: S.minStock, dr: S.dr, cross: S.cross }));
{
  const R = S.ser ? contOk(S) : { ok: false };
  ok(R.ok, '★③ 날 사이 (문턱 − 곳간) 최대 변화 ≤ 2 × (한 사람 더 하루치 + 하루 흐름 꼭대기) · 종전 겨울 들머리 계단의 1/5 밑', J(R));
  { const g2 = S.ser ? S.ser.q.map((q, i) => q - S.ser.S[i]) : [], from = S.ser ? S.ser.hL.findIndex((h, i) => h >= 366 || (i === S.cross)) : 0, m2 = maxAbsDiff(g2, from + 1, 1e9);
    ok(S.ser && m2 <= 2 * (S.C1 + S.maxF), '③ 이력이 한 해 찬 뒤(둘째 해)만 보면 같은 한도 안 — 철 경계 · 겨울 들머리에 계단 0', J({ m2, bound: 2 * (S.C1 + S.maxF), from })); }
}
{
  const R = S.ser ? bufOk(S) : { ok: false };
  ok(R.ok, '★③ 여유분 — 이력이 한 해 되는 날 앞뒤로 하루 변화 ≤ (가뭄 + 겪은 낙폭) ÷ 한 해 + 오차(장부 `_t1452Buf` 의 가뭄 → 이력 계단을 이 문은 안 탄다) [여유분 줄]', J(R));
}
ok(S.ser && S.ser.need.every((x, i) => Math.abs(x - S.ser.q[i]) <= 1e-9 * Math.max(1, S.ser.q[i])), '★③ 켬 — 두 문 줄이 읽는 문턱 곳간 `(t1159HomeN + 1) × 하루치 × t1297NeedDays` = 장부가 선 날마다 `t1619NeedFood`(1e-9 상대)', J(S.ser ? S.ser.need.findIndex((x, i) => Math.abs(x - S.ser.q[i]) > 1e-9 * Math.max(1, S.ser.q[i])) : null));

console.log('\n④ 부호');
{
  const st = S.stock || [], rs = st.map((x) => x.ratio);
  ok(st.length === 5 && rs.every((r, i) => i === 0 || r >= rs[i - 1] - 1e-12) && rs[4] > rs[0], '★④ 곳간이 많을수록 문 몫 `t1306Ratio(곳간, 문턱)` 이 줄지 않는다(곳간 1/4 → 4배)', J(rs));
  ok(S.qHi < S.q0 && S.q0 < S.qLo, '★④ 들어온 이력이 많을수록 문턱 낮다(이력 흐름 ×1.25 < 그대로 < ×0.75)', J({ hi: S.qHi, base: S.q0, lo: S.qLo }));
  ok(S.qFlat <= S.q0 + 1e-9 && S.q0 < S.qBuf, '★④ 뜻밖의 차 이력이 클수록 문턱 높다(이력 0 ≤ 그대로 < 꼭대기에서 40 판 이력)', J({ flat: S.qFlat, base: S.q0, big: S.qBuf }));
  const R = S.ser ? mouthOk(S) : { ok: false };
  ok(R.ok, '★④ 입 하나 더 — 문턱 > 이 파일이 따로 걸은 입 안 센 판(`C1 = C`) [입 줄]', J(R));
}

console.log('\n⑤ 따로 걷기 — 이 파일이 같은 식을 장부 칸 · 달력만 읽고 걷는다');
{
  const rf = S.refs || [];
  ok(rf.length === 7 && rf.some((x) => x.hL === 0) && rf.some((x) => x.hL > 0 && x.hL < 365) && rf.some((x) => x.hL >= 365), '⑤ [전제] 이력 없는 날 · 한 해 안 된 날(60 · 100 · 200 · 300) · 한 해 된 뒤(366 · 420)를 다 쟀다', J(rf.map((x) => [x.d, x.hL])));
  ok(rf.length > 0 && rf.every((x) => near(x.q, x.ref, 1e-6)), '★⑤ 정본 `t1619NeedFood` = 이 파일이 따로 걸은 값(1e-6 안) — 날 1 · 60 · 100 · 200 · 300 · 366 · 420', J(rf.map((x) => [x.d, x.q, x.ref])));
}

console.log('\n⑥ 모서리');
{
  const F = S.fish || {};
  ok(F.q != null && isFinite(F.q) && F.q >= 0 && near(F.q, F.ref, 1e-6) && F.hL === 59 && F.farm === false, '⑥ 어촌(밭 칸 없음 · 흐름만 · 이력 59) — 문턱 유한 ≥ 0 · 따로 걸은 값과 같다', J(F));
  const C = S.cv || {};
  ok(C.q1 < C.q0 && near(C.q1, C.ref, 1e-6), '⑥ 길 위 식량 짐(열흘 뒤 100날치) — 문턱 더 낮다 · 짐을 넣고 따로 걸은 값과 같다', J(C));
  const N = S.fresh || {};
  ok(N.hL === 0 && N.q != null && isFinite(N.q) && N.q >= N.buf * (N0 * 1.0) - 1e-9 && near(N.q, (S.refs || [])[0] && S.refs[0].ref, 1e-6), '⑥ 갓 선 마을(이력 0 · (가) 길) — 문턱 유한 · ≥ 여유분 × 사람 하루치 · 따로 걸은 값과 같다', J(N));
  ok(S.empty && S.empty.q === null && S.empty.fall === true && S.empty.noLedger === true, '⑥ 빈 마을(사람 0) = `null` · `t1297NeedDays` 는 종전 날 수로 · 장부 없는 마을도 `null`', J(S.empty));
  const B = S.bad || {};
  ok(B.minStock > 0 && B.q > S.q0 + 1, '⑥ 지난해 나쁜 거둠(날 100 ~ 189 흐름 반토막) — 다음 해 문턱 더 높다', J({ bad: B.q, ok: S.q0, minStock: B.minStock }));
  const O = A.off.leg || {}, On = S.ser || {};
  ok(Array.isArray(O.series) && On.leg && O.series.every((x, i) => x === On.leg[i]) && On.q.some((q, i) => i > 366 && q !== On.leg[i]), '★⑥ 끔 → 켬 갈아끼움(두 아이) — 끔 아이의 문턱 420날 = 켬 아이가 적어 둔 종전 식 · 켬은 둘째 해에 종전과 다르다', J({ off: O.series ? O.series.length : null }));
}

console.log('\n⑦ 미끼 — 한 자리만 바꾼 사본은 빨강');
//   미끼마다 판정 줄 하나(⑲b — 줄 글자에 이름 · 바꾼 자리 수)
function baitRun(nm) {
  const B = BAITS[nm], n = cnt(B[0], B[1]);
  if (n !== 1) return { n, red: false, info: `바꿀 자리 ${n}` };
  const M = child(B[3], nm), T = M.syn || {};
  if (M.loadErr || T.err || !T.ser) return { n, red: false, info: J({ err: M.loadErr || T.err }) };
  let red, other;
  if (nm === 'nomouth') { red = !mouthOk(T).ok; other = bufOk(T).ok; }
  else { red = !bufOk(T).ok; other = mouthOk(T).ok; }
  return { n, red: red && other, info: red && other ? undefined : J({ red, otherStillGreen: other }) };
}
{ const R = baitRun('nomouth'); ok(R.n === 1 && R.red, `★⑦ 미끼 nomouth — 입 하나 더를 안 세는 사본 → ④ 입 줄만 빨강(바꾼 자리 ${R.n})`, R.info); }
{ const R = baitRun('stepbuf'); ok(R.n === 1 && R.red, `★⑦ 미끼 stepbuf — 여유분 몫을 이력 한 해 날 계단으로 바꾼 사본 → ③ 여유분 줄만 빨강(바꾼 자리 ${R.n})`, R.info); }

console.log(`\n결과: ${pass} 통과 / ${fail} 실패`);
process.exit(fail ? 1 : 0);
