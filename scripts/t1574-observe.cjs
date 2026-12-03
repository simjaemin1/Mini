// (@regress 없음 — 계측 훅 · 러너 밖 · T1574 · 판정 0)
// === scripts/t1574-observe.cjs — 서버 판(t577 · 가상 시계) 짝 판 관찰기: 직업 칸 전부 · 값표 · 사람 흐름 · 직업 바꿈 · 교역 장부 (존 아이 프리로드 · 제품 무접촉) ===
//   T1574_OUT=<파일> — 판 끝에 JSON 한 덩이. t1449 관찰기(`T1449_CURVE_OUT`)와 **같이** 싣는다(사람 · 곳간 · 직업 상위 여섯 · 밭 · 거둔/먹은 · 죽음 · 떠남 · 날씨 · 땅 칸은 그쪽 — 겹쳐 적지 않는다).
//   { names, day0Src: 'createWorldV2' | 'scanDay' | null, day0: [마을마다 { pop, jobs: {npc id: currentJob}, storage: {칸: 수} }],
//     days: [[날, [마을마다 [직업 칸 전부 {직업: 수}, 행복, 값표 | null]]]],      // 값표 = [_priceCacheDay, {키: 수(소수 셋째 반올림)}] — `_priceCacheDay` 가 지난번 적은 것과 달라진 날만
//     moves: [[날, id, 옛 마을 | null, 새 마을 | null, 비었던 날수?]],   // 옮김 · 남(처음 봄 · 옛 null) · 사라짐(새 null) · 사라졌다 다른 마을에 나타남(다섯째 칸 = 비었던 날수)
//     jobChanges: [[날, 마을, id, 옛 직업, 새 직업]],                      // 같은 마을에 어제 · 오늘 다 있는 id
//     trades: [[날 수, 행(얕은 사본 — 수 · 글자 · 참/거짓 그대로 · `.name` 물체는 이름만 · 배열 · 물체는 깊이 3 까지)]] }   // `world.tradeLog` 를 날마다 끝에서부터 훑어 처음 보는 행(WeakSet)만
//   ★규칙: 세계에 아무것도 안 쓴다 · econ 함수(값표 · 그림자값 계산)를 안 부른다 · srand 안 건드린다 · 감싼 함수는 같은 인자로 원본을 부르고 값을 그대로 돌려준다 · 관찰 실패는 삼킨다.
'use strict';
const OUT = process.env.T1574_OUT;
if (OUT && /zone\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), Module = require('module');
  const ROOT = process.cwd();
  const R3 = (x) => Math.round((+x || 0) * 1000) / 1000;
  const names = []; let namesSet = false;
  const days = [], moves = [], jobChanges = [], trades = [];
  let day0 = null, day0Src = null, last = -1, w0 = null;
  const seenRows = new WeakSet();
  const lastPx = new Map();     // 마을 이름 → 마지막으로 적은 _priceCacheDay
  let prevLoc = null;           // id → { v: 마을 이름, j: currentJob }
  const gone = new Map();       // id → { v: 마지막 마을, d: 사라진 날 }
  const snapOf = (world) => (world.villages || []).map((v) => {
    const jobs = {}; const st = {};
    for (const n of (v.npcs || [])) if (n && typeof n === 'object') jobs[n.id] = n.currentJob || '-';
    for (const k in (v.storage || {})) { const q = +v.storage[k]; if (q) st[k] = R3(q); }
    return { pop: (v.npcs || []).length, jobs, storage: st };
  });
  const locOf = (world) => {
    const m = new Map();
    for (const v of (world.villages || [])) for (const n of (v.npcs || [])) if (n && typeof n === 'object' && n.id != null) m.set(n.id, { v: v.name, j: n.currentJob || '-' });
    return m;
  };
  const ser = (x, dep) => {
    if (x == null) return x;
    const t = typeof x;
    if (t === 'number' || t === 'string' || t === 'boolean') return x;
    if (t !== 'object') return undefined;
    if (x.name != null && !Array.isArray(x)) return x.name;
    if (dep <= 0) return undefined;
    if (Array.isArray(x)) return x.map((y) => ser(y, dep - 1));
    const o = {};
    for (const k of Object.keys(x)) { const y = ser(x[k], dep - 1); if (y !== undefined) o[k] = y; }
    return o;
  };
  const rowOf = (r) => {
    const o = {};
    for (const k of Object.keys(r)) { const y = ser(r[k], 3); if (y !== undefined) o[k] = y; }
    return o;
  };
  try {   // 날 0 — createWorldV2 가 처음 실릴 때 감싼다(같은 world 를 그대로 돌려준다)
    const V2F = path.join(ROOT, 'sim', 'economy-sim-v2.js');
    const _p = Module._extensions['.js'];
    Module._extensions['.js'] = function (m, filename) {
      const r = _p(m, filename);
      if (filename === V2F && typeof m.exports.createWorldV2 === 'function') {
        const c0 = m.exports.createWorldV2;
        m.exports.createWorldV2 = function () {
          const w = c0.apply(this, arguments);
          try { if (!day0) { w0 = w; day0 = snapOf(w); day0Src = 'createWorldV2'; prevLoc = locOf(w); for (const v of (w.villages || [])) names.push(v.name); namesSet = true; } } catch (e) {}
          return w;
        };
      }
      return r;
    };
  } catch (e) {}
  const Ev = require(path.join(ROOT, 'server', 'events'));
  const mk = Ev.createLedger;
  Ev.createLedger = function () {
    const L = mk.apply(this, arguments);
    const sd = L.scanDay;
    L.scanDay = function (world, day) {
      try {
        const d = day | 0;
        if (d !== last) {
          last = d;
          const V = world.villages || [];
          if (!namesSet) { for (const v of V) names.push(v.name); namesSet = true; }
          if (!day0) { day0 = snapOf(world); day0Src = 'scanDay'; prevLoc = locOf(world); }
          else {
            const cur = locOf(world);
            for (const [id, c] of cur) {
              const p = prevLoc.get(id);
              if (!p) {
                const g = gone.get(id);
                if (g) { gone.delete(id); if (g.v !== c.v) moves.push([d, id, g.v, c.v, d - g.d]); }
                else moves.push([d, id, null, c.v]);
              } else if (p.v !== c.v) moves.push([d, id, p.v, c.v]);
              else if (p.j !== c.j) jobChanges.push([d, c.v, id, p.j, c.j]);
            }
            for (const [id, p] of prevLoc) if (!cur.has(id)) { moves.push([d, id, p.v, null]); gone.set(id, { v: p.v, d }); }
            prevLoc = cur;
          }
          const row = [];
          for (const v of V) {
            const jobs = {};
            for (const n of (v.npcs || [])) if (n && typeof n === 'object') { const j = n.currentJob || '-'; jobs[j] = (jobs[j] || 0) + 1; }
            const hp = v.lastStats && v.lastStats.happiness;
            let px = null;
            if (v._priceCacheDay !== lastPx.get(v.name) && v._priceCache) {
              lastPx.set(v.name, v._priceCacheDay);
              const t = {}; for (const k in v._priceCache) { const q = v._priceCache[k]; if (typeof q === 'number') t[k] = R3(q); }
              px = [v._priceCacheDay, t];
            }
            row.push([jobs, hp == null ? null : (typeof hp === 'number' ? R3(hp) : hp), px]);
          }
          days.push([d, row]);
          const TL = world.tradeLog || [], add = [];
          for (let i = TL.length - 1; i >= 0; i--) { const r = TL[i]; if (r && typeof r === 'object' && !seenRows.has(r)) { seenRows.add(r); add.push(r); } }
          for (let i = add.length - 1; i >= 0; i--) trades.push([d, rowOf(add[i])]);
        }
      } catch (e) { /* 관찰 실패는 세계에 아무것도 안 한다 */ }
      return sd.apply(this, arguments);
    };
    return L;
  };
  process.on('exit', () => { try { fs.writeFileSync(OUT, JSON.stringify({ names, day0Src, day0, days, moves, jobChanges, trades })); } catch (e) {} });
}
