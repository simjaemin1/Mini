// (@regress 없음 — 계측 훅 · 러너 밖 · T1778 할 일 1 · 판정 0 · 제품 무접촉)
// === scripts/t1778-farm.cjs — 농부 산출 줄의 곱 항 · 도구 낱개 · 직업 수 · 실제 들여옴(tradeStats.foodImported 날 차)을 마을 × 날마다 적는다 — 읽기만 ===
//   존 아이가 `sim/economy-sim.js` 를 읽는 순간 메모리 안 글자에 호출을 끼운다(앵커가 글자 그대로 한 번씩 없으면 던진다). 세계에 쓰는 것 0.
//     ① tickVillage 첫 줄 앞 — 아침: 직업 수(농부 · 어부 · 사냥 · 채집) · 곳간 도구 낱개(석기 · 청동 · 철) · `_toolQ` · `tradeStats.foodImported` · `_importEMA` · 지력(철 · 날씨 곱 뒤) · 개간 완료율
//     ② `let baseAmt = jdef.base * …` 앞 — 농부마다 곱 항(지력 landBoost · 숙련 skillMul · 도구 toolBoost · 투입 inputMult · 논 _paddyMul · 개간 _clearedFrac · 남는 시간 _t1422F · 몫 일 _t1642Rest ·
//        식 끔 productionFormulaOff · 포만 satMul('food', 1) · 건강 _hpm · 행복 _hwm · 생산 stat _prodMul · 부상 _laborMul · 포로)의 합 · 가장 작은 값 · 0 인 사람 수
//     ③ `// 7) 직업 자율 전환` 앞 — 저녁: 도구 낱개 · `tradeStats.foodImported` · `_importEMA` · `_toolDeps`
//   satMul 은 그 틱의 값 읽기 함수(곳간 · 국고에 안 쓴다)라 1 로 한 번 부른다.
//   T1778_OUT=<파일.json.gz>
'use strict';
const OUT = process.env.T1778_OUT;
if (OUT && /zone\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), zlib = require('zlib'), Module = require('module');
  const EF = path.join(process.cwd(), 'sim', 'economy-sim.js');
  const R4 = (x) => (x == null || !isFinite(x)) ? (x === Infinity ? 'inf' : null) : Math.round(x * 1e4) / 1e4;
  const rows = [], cur = new Map();
  const K = ['land', 'skill', 'tool', 'inp', 'paddy', 'clear', 't1422', 'rest', 'off', 'sat', 'hpm', 'hwm', 'prod', 'labor', 'cap'];
  const tools = (v) => { const s = v.storage || {}; return [R4(s.tool || 0), R4(s.bronze_tool || 0), R4(s.iron_tool || 0)]; };
  const imp = (v) => R4((v.tradeStats && v.tradeStats.foodImported) || 0);
  globalThis.__t1778 = {
    a(v, day) {
      const c = v.counts || {};
      cur.set(v.name, { d: day | 0, v: v.name, job: [c.farmer || 0, c.fisher || 0, c.hunter || 0, c.forager || 0], N: v.npcs.length, T0: tools(v), tq: R4(v._toolQ), I0: imp(v), E0: R4(v._importEMA || 0),
        fert: R4(v.land && v.land.fertility), clr: R4(v._clearedFrac), f: null });
    },
    f(v, o) {
      const r = cur.get(v.name); if (!r) return;
      const F = r.f || (r.f = { n: 0, sum: {}, min: {}, zero: {} });
      F.n++;
      for (const k of K) { let x = o[k]; if (typeof x === 'boolean') x = x ? 1 : 0; if (x == null) x = (k === 'clear' || k === 't1422' || k === 'rest' || k === 'labor') ? 1 : x; if (typeof x !== 'number') continue;
        F.sum[k] = (F.sum[k] || 0) + x; F.min[k] = F.min[k] == null ? x : Math.min(F.min[k], x); if (x === 0) F.zero[k] = (F.zero[k] || 0) + 1; }
      const prod = o.land * o.skill * o.tool * o.inp * o.paddy * (o.clear == null ? 1 : o.clear);
      F.base = (F.base || 0) + 1.5 * prod; if (prod === 0) F.base0 = (F.base0 || 0) + 1;
    },
    e(v) {
      const r = cur.get(v.name); if (!r) return;
      r.T1 = tools(v); r.I1 = imp(v); r.E1 = R4(v._importEMA || 0); r.td = v._toolDeps || 0;
      if (r.f) { for (const k of Object.keys(r.f.sum)) r.f.sum[k] = R4(r.f.sum[k]); for (const k of Object.keys(r.f.min)) r.f.min[k] = R4(r.f.min[k]); r.f.base = R4(r.f.base); }
      rows.push(r); cur.delete(v.name);
    },
  };
  function patch(src) {
    const cnt = (s, a) => s.split(a).length - 1;
    const A = {
      a: '  if (T1276_FARM_K) t1276Note(v);   // ★[T1276] 한 해 창 기록(끔 = 무동작)\n',
      f: '    let baseAmt = jdef.base * landBoost * skillMul * toolBoost * inputMult * jobScale\n',
      e: '  // 7) 직업 자율 전환',
    };
    for (const a of Object.values(A)) { const c = cnt(src, a); if (c !== 1) throw new Error('t1778-farm 앵커가 ' + c + '번: ' + a.slice(0, 60)); }
    src = src.replace(A.a, '  globalThis.__t1778.a(v, day);\n' + A.a);
    src = src.replace(A.f, "    if (npc.currentJob === 'farmer') globalThis.__t1778.f(v, { land: landBoost, skill: skillMul, tool: toolBoost, inp: inputMult, paddy: _paddyMul, clear: v._clearedFrac, t1422: npc._t1422F, rest: (T1642_WOOD_SHARE ? v._t1642Rest : null), off: productionFormulaOff(v, 'farmer'), sat: satMul('food', 1), hpm: _hpm, hwm: _hwm, prod: _prodMul, labor: v._laborMul, cap: npc.captive ? CAPTIVE_WORK_MUL : 1 });\n" + A.f);
    src = src.replace(A.e, '  globalThis.__t1778.e(v);\n' + A.e);
    return src;
  }
  const _p = Module._extensions['.js'];
  Module._extensions['.js'] = function (m, filename) {
    if (filename === EF) { const _c = m._compile; m._compile = function (src, fn) { return _c.call(this, patch(src), fn); }; }
    return _p(m, filename);
  };
  process.on('exit', () => { try { fs.writeFileSync(OUT, zlib.gzipSync(JSON.stringify({ rows }))); } catch (e) { /* 무시 */ } });
}
