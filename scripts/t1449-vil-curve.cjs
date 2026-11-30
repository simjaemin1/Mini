// (@regress 없음 — 계측 훅 · 러너 밖 · T1449 할 일 0 · 판정 0)
// === scripts/t1449-vil-curve.cjs — 서버 판(t577 · 가상 시계) 마을 곡선: 마을마다 날마다 사람 · 먹을 것 · 주석 · 구리 · 청동 · 굶주림 · 직업 (존 아이 프리로드 · 제품 무접촉) ===
//   T1449_CURVE_OUT=<파일> — 판 끝에 JSON 한 덩이 { names, days: [[날, [마을마다 [사람, 먹을 것(food + cooked_food), 나무, 주석, 구리, 원석, 근접검, 청동 근접검, 허기 평균, 어제보다 준 사람, 전사, 직업 줄]]]] }.
//     읽는 문 = 서버 장부 `scanDay`(econ 하루 끝 · `server-baseline-check` 훅과 같은 문) — 세계에 아무것도 안 쓴다.
//   T1449_NUDGE=<마을>:<칸>:<더할 수>[,…] — **흔들림 판**(카드 덧붙임 셋 "옛 지도에 아무 뜻 없는 작은 흔들림 세 가지"): 첫 장부 날(1일) 끝에 그 마을 곳간 칸 하나에 그 수를 더한다(난수 무소비).
//     흔들림이 없으면(빈 값) 관찰만 — 같은 판이 기준선 지문과 같아야 한다.
//   ★[T1532 할 일 2 · 3] 줄 끝에 칸을 덧붙인다(앞 열두 칸 차례 그대로 — T1449 표 스크립트 무변):
//     [12] 밭 칸(`_fieldCells`) · [13] 오늘 거둔 먹을 것(`dailyProductionBuf` 의 먹는 칸 합 — 조리식 뺌) · [14] 오늘 먹은 것(`_foodEaten` 합 · 조리식 포함)
//     [15] 오늘 지은 조리식 · [16] 굶어 죽음 누계(`_fdDeadTot`) · [17] 자연사 누계(`_natDeadTot`) · [18] 떠남 누계(`_emigTot`) ·
//     [19] 그날 날씨(0 없음 · 1 가뭄 · 2 폭풍 · 3 풍요 · 4 안개 — v2 `WEATHER_KINDS`) · [20] 풍흉(1 풍년 · −1 흉년 · 0 — v2 `_yearShockOne`).
//     첫 장부 날에 한 번 `land`: 마을마다 { 비옥 · 물 · 밭 몫 · 나무 · 돌 · 짐승 · 원석 · 주석 · 흑요석 · 옥 · 크기 · 가까운 이웃 셋(이름 · `villageDist`) }. 먹는 칸 = 다양성 군(`FOOD_GROUP` 꼴) + 그 판에서 먹힌 칸.
//     ⚠읽기만 — 세계에 아무것도 안 쓴다(흔들림은 `T1449_NUDGE` · 아래 `T1532_EPS` 가 따로).
//   ★[T1532 할 일 2] `T1532_EPS=<날>` — **흔들림 판(굴림 하나 버림)**: econ 세계가 그날(`world.day ≥ 날`)에 처음 굴리는 주사위(`srand` — 날씨 · 약탈 · 싸움 · 교역 흐름) 하나를 버린다.
//     S9 의 T1495 자(`t1495-why-probe.js` `T1495_EPS` — 그날 첫 야생 굴림 하나를 버린다 · 호스트 흐름을 한 번 더 굴린다)와 **같은 자를 서버 자 세계의 굴림 흐름에** 건다:
//     서버 자(t577 · 몸 세계 아님)에는 야생 굴림이 없다(그 계측기를 실어 6날 — `eps` 가 끝까지 null · 판 지문 같음) → 그 세계에서 굴리는 흐름은 econ `srand` 하나다.
//     세계 흐름(`_seed` — 마을 흐름 `_curV` 가 안 선 굴림)만 센다 = 호스트 흐름(마을 하나의 제 흐름이 아니라 세계가 굴리는 흐름 — 날씨 · 약탈 · 싸움 · 사건).
//     규칙 · 수 무변 · 세계에 든 것은 굴림 차례 한 칸뿐(그 굴림을 한 번 더 부른다). 버린 날은 출력 `epsFired` 에.
'use strict';
const OUT = process.env.T1449_CURVE_OUT;
if (OUT && /zone\.js$/.test(process.argv[1] || '')) {   // 존 아이만(t577 바깥 판은 장부가 없다 — 끝에 빈 글자로 덮지 않게)
  const path = require('path'), fs = require('fs');
  const ROOT = process.cwd();   // 존 아이의 뿌리(t577 이 cwd = 그 트리로 띄운다 — 다른 작업 트리 판에서도 그 트리의 장부 모듈을 문다)
  const NUDGE = String(process.env.T1449_NUDGE || '').split(',').filter(Boolean).map((s) => { const [v, k, d] = s.split(':'); return { v, k, d: +d }; });
  const R = (x) => Math.round((+x || 0) * 100) / 100;
  const days = [];
  let last = -1, names = null, nudged = false, land = null;
  const EDIBLE = new Set(['food', 'fish', 'meat', 'fruit', 'vegetable', 'mushroom']);   // 다양성 군 칸(economy-sim `FOOD_GROUP` 꼴) — 그 판에서 먹힌 칸을 더 받는다
  const dead = new Map();   // 마을 → 앞날 사람 수(줄면 죽음 · 떠남으로 센다)
  const EPS = process.env.T1532_EPS ? parseInt(process.env.T1532_EPS, 10) : null;
  const EPS_ANY = process.env.T1532_EPS_ANY === '1';   // 켬 = 마을 흐름(`_curV`)이 선 굴림도 센다(그날 첫 굴림이 어느 흐름이든)
  const EPS_VIL = process.env.T1532_EPS_VIL || '';   // 마을 이름 — 그 마을 흐름의 그날 첫 굴림 하나만 버린다(서버 자 세계의 날마다 굴림 = 마을마다 날씨 한 번 · 마을 흐름)
  let epsW = null, epsFired = null, epsWho = null;
  if (EPS != null) {   // econ 두 파일이 처음 실릴 때 감싼다(S9 계측기 `villages.js` 꼴 — 소스 끝에 내보냄 한 줄 · 값 무변)
    const Module = require('module');
    const EF = path.join(ROOT, 'sim', 'economy-sim.js'), V2F = path.join(ROOT, 'sim', 'economy-sim-v2.js');
    const _p = Module._extensions['.js'];
    Module._extensions['.js'] = function (m, filename) {
      if (filename === EF) {
        const _c = m._compile;
        m._compile = function (src, fn) { if (src.indexOf('__t1532Eps') < 0) src += '\n;module.exports.__t1532Eps = function (f, any) { const r0 = srand; srand = function () { if (any || !_curV) f(r0, _curV); return r0.apply(this, arguments); }; module.exports.srand = srand; };\n'; return _c.call(this, src, fn); };
      }
      const r = _p(m, filename);
      if (filename === EF && typeof m.exports.__t1532Eps === 'function') m.exports.__t1532Eps((r0, cv) => { if (epsFired == null && epsW && (epsW.day | 0) >= EPS && (!EPS_VIL || (cv && cv.name === EPS_VIL))) { epsFired = epsW.day | 0; epsWho = cv ? cv.name : '세계'; r0(); } }, EPS_ANY || !!EPS_VIL);
      if (filename === V2F && typeof m.exports.createWorldV2 === 'function') { const c0 = m.exports.createWorldV2; m.exports.createWorldV2 = function () { const w = c0.apply(this, arguments); epsW = w; return w; }; }
      return r;
    };
  }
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
          if (!names) names = V.map((v) => v.name);
          if (!land) {
            let vd = null; try { vd = require(path.join(ROOT, 'sim', 'economy-sim')).villageDist; } catch (e) {}
            land = V.map((v) => {
              const L = v.land || {}; let nb = [];
              if (vd) { try { nb = V.filter((u) => u !== v).map((u) => [u.name, +vd(v, u) || 0]).sort((a, b) => a[1] - b[1]).slice(0, 3).map(([n, d]) => [n, R(d)]); } catch (e) { nb = []; } }
              return { f: R(L.fertility), w: R(L.water), a: L.arable != null ? R(L.arable) : null, wood: R(L.wood), stone: R(L.stone), game: R(L.game), ore: R(L.ore), tin: R(L.tin), obs: R(L.obsidian), jade: R(L.jade), size: R(L.size), nb };
            });
          }
          const row = [];
          for (const v of V) {
            const st = v.storage || {}, np = v.npcs || [];
            let hu = 0; const jobs = {};
            for (const n of np) { if (n && typeof n === 'object') { hu += +n.hunger || 0; const j = n.currentJob || '-'; jobs[j] = (jobs[j] || 0) + 1; } }
            const pop = np.length, p0 = dead.has(v.name) ? dead.get(v.name) : pop;
            dead.set(v.name, pop);
            const sw = (+st.weapon || 0) * (v._swordFrac != null ? v._swordFrac : 0.5);   // 근접검 곳간(경제 장부 꼴 — `weapon × _swordFrac`)
            row.push([pop, R((+st.food || 0) + (+st.cooked_food || 0)), R(st.wood), R(st.tin), R(st.copper), R(st.ore), R(sw), R(sw * Math.max(0, Math.min(1, +v._t1344Q || 0))),
              pop ? R(hu / pop) : 0, Math.max(0, p0 - pop), (v.counts && v.counts.warrior) || 0, Object.entries(jobs).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([j, n]) => j + n).join(' '),
              ...(() => {   // ★[T1532] 덧붙인 칸 — 밭 · 거둔 것 · 먹은 것 · 조리식 · 죽음 · 떠남(읽기만)
                const dp = v.dailyProductionBuf || {}, fe = v._foodEaten || {};
                let got = 0, ate = 0;
                for (const k in fe) { const q = +fe[k] || 0; ate += q; if (k !== 'cooked_food' && q > 0) EDIBLE.add(k); }
                for (const k of EDIBLE) got += +dp[k] || 0;
                const wx = v._weather && v._weather.untilDay >= d ? (/가뭄/.test(v._weather.name) ? 1 : /폭풍/.test(v._weather.name) ? 2 : /풍요/.test(v._weather.name) ? 3 : 4) : 0;
                const ys = v._yearShock && v._yearShock.untilDay >= d ? (/흉년/.test(v._yearShock.name) ? -1 : 1) : 0;
                return [v._fieldCells || 0, R(got), R(ate), R(dp.cooked_food), v._fdDeadTot || 0, v._natDeadTot || 0, v._emigTot || 0, wx, ys];
              })()]);
          }
          days.push([d, row]);
          if (!nudged && NUDGE.length && d >= 1) {
            nudged = true;
            for (const n of NUDGE) { const v = V.find((x) => x.name === n.v); if (v) { v.storage = v.storage || {}; v.storage[n.k] = (+v.storage[n.k] || 0) + n.d; } }
          }
        }
      } catch (e) { /* 관찰 실패는 세계에 아무것도 안 한다 */ }
      return sd.apply(this, arguments);
    };
    return L;
  };
  process.on('exit', () => { try { fs.writeFileSync(OUT, JSON.stringify({ names, nudge: NUDGE, eps: EPS, epsAny: EPS_ANY, epsVil: EPS_VIL || null, epsFired, epsWho, land, edible: [...EDIBLE], days })); } catch (e) {} });
}
