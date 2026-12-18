#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T691 서버 판 기준선 게이트 · 제품 무변 · 판정 0)
// === scripts/server-baseline-check.js — **서버 판 기준선**: T650 자 3시드 400일 지문을 정본으로 두고, 지금 트리로 같은 판을 돌려 바이트로 견준다 ===
//
// ★왜 [T691 · T680] T661 켬 위에서 T650 자(`t577-server-run.js` · `VILLAGE_CARAVAN_MAX=0` · `T400_BUILD_ACT=0` · 빠른 시계 250ms · 새 세계 · 손님 0)가
//   따로 띄운 쌍도 400일 바이트 같다(6/6 · 상자가 달라도). 그래서 서버 판도 랩 3시드(t17 여덟 수)처럼 기준선을 둘 수 있다.
//   이 파일은 "결과가 바뀌면 안 되는 변경"의 **서버 쪽 게이트**다(랩 3시드 `cmp` 와 짝). 자는 하나도 안 바꾼다 — 같은 판을 같은 env 로 띄운다.
//
// ★지문(읽기만 · 세계에 0) — 서버 장부 `scanDay`(econ 하루 끝 · t577 훅 · t634 · t650 · t663 과 같은 문)에서 날마다:
//   마을마다 네 칸 = st(곳간 전 칸 · 1e-6) · pp(인구 · econ 주민 [id · 나이 · 직업 · 허기 · hp]) · hs(주거 · 확장 · 해체 표) · tr(금고 전 칸)
//   → 칸마다 sha1 앞 4자리(어느 칸이 갈렸나 찾는 용도) · 그날 전체 = 네 칸 원문 전부의 sha1 앞 12자리(같음 판정은 이것으로)
//   + 판 끝 여덟 수 · 판 JSON(env · days · 세는 자 bodyExit · warCorpse 칸 뺌 — `lib-run-hash` · T1315) sha1.
//
// 쓰는 법:
//   만들기: node scripts/server-baseline-check.js --make 계측/서버기준선_<날짜>.json [--days 400] [--seeds 1020,7,42] [--par 2]
//   견주기: node scripts/server-baseline-check.js 계측/서버기준선_<날짜>.json [--days 400|60] [--seeds …] [--par 2]
//           ⇒ 시드마다 ○/✗ · 다르면 첫 갈림 날 · 마을 · 칸(st/pp/hs/tr) · 지금 판의 그 칸 값. 짧은 판(--days N < 기준선 날)은 날 지문 앞 N 날만 견준다.
//   짧은 판(시드마다 날을 따로): --plan 1020:400,7:60,42:60 — 긴 판부터 띄우고 `--par` 개씩 같이 돈다(시드마다 t577 판 하나).
//   교역로 디스크 캐시(T699): 기본 켬(os 임시 폴더) · `--route-cache off` 로 끈다 · 첫 판이 적고 다음 판부터 물려받는다.
//   가상 시계(T745): `--vclock` — 아이 존의 벽시계 · 타이머를 가상 시각 하나에 묶는다(`scripts/t745-vclock.js` · 서버 마을 칸까지 결정론).
//   집 행위 켬 판(T990): `--house` — 판 조건의 `T400_BUILD_ACT` 만 `'1'`(T914 판 자 — 아이에 `T315_MAPBEDS=1` · `T627_TRIP_DAY=1` 은 t577 이 기본으로 싣는다).
//     다른 세계다 — `--house` 로 만든 기준선은 `--house` 로만 견준다(기준선 `cond` 칸과 다르면 판 실패 2).
//   운영 하루 판(T1345): `--body-day` — 판 조건에 `VILLAGE_DAY_MS=1440000`(운영 하루 24분)과 집 켬(`--house` 와 같은 `T400_BUILD_ACT=1`)을 넣는다(사다리 ③ 계단).
//     묶음은 이 계단에서 꺾인다 — 해 끝 끔비 서버 자 1.099 · `--house` 만 1.055 · 하루 24분만 ≈ 서버 자 · `--body-day` 0.879(몸 세계 T1335 0.733 · 보고 T1345 §1).
//     다른 세계다 — `cond` 에 적히고 같은 조건으로만 견준다. 판 하루 10 ~ 25초(빠른 시계의 5 ~ 10배). 묶음 판을 빠른 시계로 만들면(`--make`) 경고 줄을 낸다.
//   운영 하루 짧은 판(T2302): `--op-day` — 정본 조건(집 끔) + 하루 24분 + 몸 4. 켬 기본 T1444(남는 시간 일)를 무는 짧은 판(정본 판틀은 못 문다 · T2300).
//     기준선 `계측/서버기준선_2026-12-18_opday.json`(1020 · 42 × 6날) · 견주기 `node scripts/server-baseline-check.js 계측/서버기준선_2026-12-18_opday.json --op-day --vclock --par 2`
//     (착지 게이트 `pm-land-gate.sh` A 단계 opday 걸음 — 정본 뒤 · `--no-opday` 로 뺀다).
//   전쟁 팔(T1041): `--war` [inf|front] — 몸 칸 하나만 바뀐다(inf = `VILLAGE_NPC_CAP=Infinity` 몸∞ · front = `T1041_WAR_BODY=1` 전쟁 마을만 몸 무제한) · `--days` 없으면 800날.
//     만들기 `--make 계측/서버기준선_전쟁_<날짜>.json --war` · 견주기 `계측/서버기준선_전쟁_<날짜>.json --war` · 판 끝 전쟁 누계(선포 · 전투 · 사상 · 포로)를 곁에 적는다.
//   env 는 아이 판에 그대로 간다 — 손잡이를 켠 트리를 재려면 env 를 얹으면 된다(그 판은 갈려야 맞다).
//   밭 세계 판(T1316): `--bodies all --farm` — 몸 전부 · 밭 켬을 판 조건(`cond`)으로 · 만들기 `--make 계측/서버기준선_밭켬_후보.json --bodies all --farm`.
//   종료 코드: 같음 0 · 다름 1 · 판 실패 2.
//   ★[T1280 · T1264 회부 3] **칸별 날 수** — 견준 날 수를 칸마다 센다: 경제(날 지문 · scanDay) · 생활층(= 마을 칸 지문 · t740-side-hook · `side`).
//     기준선에 있는 칸을 기준선보다 적은 날(0일 포함) 견줬으면 **같음이 아니라 판 실패(2)** 다 — 종전엔 생활층 훅이 안 걸린 판(관찰기가 villages 를 먼저 실음)이
//     '마을 칸 지문 0일 같음' · '없음(판)' 으로 같음을 냈다(T1259 끈 판 · T1264 OFF_GATE). 기대 날 수는 기준선 파일의 그 칸 날 줄에서 읽는다(새 수 0).
//     결과줄 · 끝 줄에 `경제 n/N · 생활층 m/M` 을 찍는다. 만들기(--make)도 칸 날 수가 판 날보다 적으면 안 쓴다(2).
'use strict';
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const H = (s, n) => crypto.createHash('sha1').update(s).digest('hex').slice(0, n);
const RH = require('./lib-run-hash');   // ★[T1315 ⑤] 판 JSON 지문 정의(`RUN_HASH_DEF` · 지문 밖 칸)

// ── 훅(아이 존 안 · `T577_OUT` 이 있을 때만) ────────────────────────────────────
if (process.env.SBC_HOOK === '1' && process.env.T577_OUT) {
  const ROOT = path.join(__dirname, '..');
  const OUT = process.env.T577_OUT + '.sbc.json';
  const R6 = (v) => (typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v);
  const stor = (st) => { const o = {}; for (const k of Object.keys(st || {}).sort()) o[k] = R6(st[k]); return o; };
  const days = [];
  let last = -1;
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
          const all = [], vh = [];
          for (const v of (world.villages || [])) {
            const parts = [
              JSON.stringify(stor(v.storage)),
              JSON.stringify([(v.npcs || []).length, (v.npcs || []).map((n) => (n && typeof n === 'object') ? [n.id != null ? n.id : n.pid, R6(n.age), n.currentJob || null, R6(n.hunger), R6(n.hp)] : n)]),
              JSON.stringify([R6(v.housing), v.expansions || 0, v._banditized ? 1 : 0]),
              JSON.stringify((v.treasury && typeof v.treasury === 'object') ? stor(v.treasury) : R6(v.treasury)),
            ];
            all.push(v.name, ...parts);
            vh.push(parts.map((p) => H(p, 4)).join(''));
          }
          days.push([d, world.day, H(all.join('\n'), 12), vh]);
          if (!globalThis.__sbcNames) globalThis.__sbcNames = (world.villages || []).map((v) => v.name);
          globalThis.__sbcLast = { d, world };
        }
      } catch (e) { /* 관찰 실패는 세계에 아무것도 안 한다 */ }
      return sd.apply(this, arguments);
    };
    return L;
  };
  process.on('exit', () => {
    try {
      // 마지막 날의 칸 원문(견줄 때 "지금 값"을 보여 주려고 — 갈린 날이 끝 날이 아닐 수도 있어 날마다 원문은 안 남긴다 · 아래 SBC_DUMP_DAY 참조)
      // ★[T1041] 전쟁 누계(war-core `world._warStats` — 마지막 장부 날 · 읽기만) — 전쟁 팔 기준선이 지문 곁에 싣는다(견줌은 날 지문 그대로)
      let war = null; try { const st = globalThis.__sbcLast && globalThis.__sbcLast.world && globalThis.__sbcLast.world._warStats;
        if (st) { war = {}; for (const k of ['decl', 'battle', 'atkWin', 'defWin', 'cas', 'captured', 'siege', 'assault', 'sortie', 'withdraw', 'surrender', 'walkover', 'tribute', 'loot']) war[k] = st[k] || 0; } } catch (e) {}
      fs.writeFileSync(OUT, JSON.stringify({ names: globalThis.__sbcNames || [], days, dump: globalThis.__sbcDump || null, war }));
    } catch (e) {}
  });
  // 견줄 때 첫 갈림 날의 칸 원문을 남긴다(`SBC_DUMP_DAY=<날>` — 그날 scanDay 직전 상태)
  const DD = parseInt(process.env.SBC_DUMP_DAY || '', 10);
  if (DD > 0) {
    const mk2 = Ev.createLedger;
    Ev.createLedger = function () {
      const L = mk2.apply(this, arguments); const sd = L.scanDay;
      L.scanDay = function (world, day) {
        try { if ((day | 0) === DD && !globalThis.__sbcDump) globalThis.__sbcDump = (world.villages || []).map((v) => ({ name: v.name, st: stor(v.storage), pop: (v.npcs || []).length,
          jobs: (v.npcs || []).reduce((a, n) => { const j = n && n.currentJob; if (j) a[j] = (a[j] || 0) + 1; return a; }, {}), hs: [R6(v.housing), v.expansions || 0, v._banditized ? 1 : 0], tr: (v.treasury && typeof v.treasury === 'object') ? stor(v.treasury) : R6(v.treasury) })); } catch (e) {}
        return sd.apply(this, arguments);
      };
      return L;
    };
  }
  return;
}
if (require.main !== module) return;

// ── 바깥 ────────────────────────────────────────────────────────────────────────
const { spawn } = require('child_process');
const os = require('os');
const ROOT = path.join(__dirname, '..');
const A = process.argv.slice(2);
const opt = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
const MAKE = opt('--make', null);
const BASE = MAKE ? null : A.find((x, i) => !x.startsWith('--') && !(A[i - 1] || '').startsWith('--') && !(A[i - 1] === '--war' && /^(inf|front)$/.test(x)));
if (!MAKE && !BASE) { console.error('쓰는 법: --make <out.json> [--days 400] [--seeds 1020,7,42] [--par 2] · 또는 <기준선.json> [--days N] [--seeds …] [--par 2]'); process.exit(2); }
const base = BASE ? JSON.parse(fs.readFileSync(BASE, 'utf8')) : null;
//   ★[T1410 ③] 상자 수 지문(`lib-box` — 초월 함수가 상자마다 1ulp 갈린다: arm64 ↔ x64) — 기준선에 `box` 가 있거나 옆 파일 `<기준선>.box.json` 이 있으면 끝맺음에 쓴다.
const BX = require('./lib-box');
const baseBox = base ? (base.box || (() => { try { return JSON.parse(fs.readFileSync(BASE + '.box.json', 'utf8')); } catch (e) { return null; } })()) : null;
const PLAN0 = opt('--plan', null);
const DAYS = parseInt(opt('--days', base ? String(base.days) : (A.includes('--war') ? '800' : '400')), 10);   // ★[T1041] 전쟁 팔은 800날 기본
const SEEDS = PLAN0 ? PLAN0.split(',').map((x) => +x.split(':')[0]) : String(opt('--seeds', base ? base.seeds.join(',') : '1020,7,42')).split(',').map(Number).filter(Boolean);
const DAYS_OF = {}; for (const s of SEEDS) DAYS_OF[s] = DAYS;
if (PLAN0) for (const x of PLAN0.split(',')) { const [a, b] = x.split(':').map(Number); DAYS_OF[a] = b || DAYS; }
if (MAKE && PLAN0) { console.error('--make 는 --plan 없이(모든 시드 같은 날)'); process.exit(2); }
const PAR = parseInt(opt('--par', String(PLAN0 ? Math.max(1, Math.min(SEEDS.length, os.cpus().length)) : SEEDS.length)), 10);   // ★[T699] 기본 — 날이 같은 판(전체)은 시드 수(한꺼번에 · 2코어 동시 3 = 690초 < 동시 2 = 912초) · 날이 섞인 짧은 판은 코어 수(긴 판이 바닥 · 동시 2 = 409초 < 동시 3 = 469초). 부하가 겹쳐도 바이트 같다(T680 · T699)
// ★판의 조건 = T650 자(T680 · T683 이 결정론을 본 그 판). 바꾸면 기준선이 다른 세계다.
//   ★[T990 2026-10-28 · T986 회부 2] `--house` = 집 행위 켬 판 자(T914 — 크루가 곳간 목재로 짓는 판 · 제품 기본과 같은 집 규칙) — 바뀌는 칸은 `T400_BUILD_ACT` 하나.
//   ★[T1345 2026-11-18] `--body-day` = 운영 하루 24분 판 자 — 집 켬이 따라온다(꺾임은 집 켬 × 하루 24분이 함께일 때만 선다 · 위 머리말).
const BODY_DAY = A.includes('--body-day');
//   ★[T2302 2026-12-18] `--op-day` = 운영 하루 짧은 판 자(착지 게이트 opday 걸음) — 정본 조건(집 끔) + `VILLAGE_DAY_MS=1440000` + 몸 상한 4(`VILLAGE_NPC_CAP=4`).
//     왜: 정본 판틀(하루 250 ms · 몸 1)은 켬 기본 T1444(남는 시간 일 · 판정 44)를 한 번도 안 겪는다(T2300 ①). 운영 하루 + 몸 4 면 가상 시계로도 날 2 ~ 5 에
//     T1444 선 마을-날 72(1020)가 선다(몸 1 은 12날에 2) — 이 판이 그 갈래를 문다(`T1422_LEISURE=idle` 이면 날 지문이 갈린다 · T2302 미끼).
//     `--body-day`(집 켬)와는 다른 세계다 — `cond` 에 적히고 같은 갈래로만 견준다. 판 하루 약 45 ~ 50초(6날 판 약 5분 · 두 시드 나란히).
const OP_DAY = A.includes('--op-day');
if (OP_DAY && A.includes('--body-day')) { console.error('--op-day 와 --body-day 는 같이 못 준다(다른 세계)'); process.exit(2); }
const HOUSE = A.includes('--house') || BODY_DAY;
//   ★[T1041 2026-11-02] `--war` = 전쟁 팔(판 자 몸 상한 1 은 군대가 몸 하나 대 하나라 전쟁 사상 · 포로 · 함락 · 승패를 못 잰다 — T1031).
//     바뀌는 칸은 몸 칸 하나다: `--war`(= `--war inf`) = `VILLAGE_NPC_CAP=Infinity`(몸∞ · 운영 기본) · `--war front` = `T1041_WAR_BODY=1`(전쟁에 든 마을만 몸 무제한 · 판 자 전용 손잡이).
//     전쟁은 365날 뒤에 서므로 `--days` 를 안 주면 800날이다. 다른 세계다 — 전쟁 팔 기준선은 같은 `--war` 갈래로만 견준다(cond 칸).
const WARI = A.indexOf('--war');
const WAR = WARI < 0 ? null : ((A[WARI + 1] && !A[WARI + 1].startsWith('--') && /^(inf|front)$/.test(A[WARI + 1])) ? A[WARI + 1] : 'inf');
const WAR_COND = { inf: { VILLAGE_NPC_CAP: 'Infinity' }, front: { T1041_WAR_BODY: '1' } };
//   ★[T1316 · T1295 회부 2] `--bodies all` = 몸 칸을 판 조건으로(`VILLAGE_NPC_CAP=Infinity` · 몸 전부 — 밭 세계는 몸만 밭 일을 해서 몸 상한 1 판은 빈다) ·
//     `--farm` = 밭 세계 손잡이를 판 조건으로(`T1243_FARM_ON=1` — 기준선 `cond` 칸에 적힌다 · 같은 조건으로만 견준다). 둘 다 없으면 종전 조건 그대로.
const BI = A.indexOf('--bodies'), BODIES = BI < 0 ? null : (A[BI + 1] && !A[BI + 1].startsWith('--') ? A[BI + 1] : 'all');
if (BODIES && BODIES !== 'all') { console.error(`--bodies 는 all 만 안다(${BODIES})`); process.exit(2); }
const FARM = A.includes('--farm') || A.includes('--farm-clock');
//   `--farm-clock` = 판 시계 몸 축 손잡이 셋(`T1316_BODY_CLOCK=1` · `T1316_SUBSTEP=1` · ★[T1326] `T1326_HUNT_CLOCK=1` · ★[T1351] `T1351_MINE_CLOCK=1`)도 판 조건으로(밭 세계 판 시계 게이트 — T1295 · T1316 · T1326 · T1351).
const FARM_CLOCK = A.includes('--farm-clock');
//   ★[T1334] 켬 기본 묶음 손잡이(`T1334_BUNDLE` · `server/t1334-bundle.js`)가 서면 `cond` 에 적힌다 — 묶음 판 기준선은 묶음 판으로만 견준다
//     (묶음이 안 서면 칸이 없다 = 종전 cond 그대로 · 켬 기본 가지에서 끔 세계 기준선과 견줄 땐 `T1334_BUNDLE=0` 을 글자로 준다).
const T1334_COND = require(path.join(ROOT, 'server', 't1334-bundle')).active(process.env) ? { T1334_BUNDLE: '1' } : {};
const COND = Object.assign({ VILLAGE_CARAVAN_MAX: '0', T400_BUILD_ACT: HOUSE ? '1' : '0' }, BODY_DAY ? { VILLAGE_DAY_MS: '1440000' } : {}, OP_DAY ? { VILLAGE_DAY_MS: '1440000', VILLAGE_NPC_CAP: '4' } : {}, WAR ? WAR_COND[WAR] : {}, BODIES ? { VILLAGE_NPC_CAP: 'Infinity' } : {}, FARM ? { T1243_FARM_ON: '1' } : {}, FARM_CLOCK ? { T1316_BODY_CLOCK: '1', T1316_SUBSTEP: '1', T1326_HUNT_CLOCK: '1', T1351_MINE_CLOCK: '1' } : {}, T1334_COND);
//   ★[T1345] 묶음 판을 빠른 시계로 만들면 경고 — 그 판의 끔비는 몸 세계를 못 옮긴다(판정엔 `--body-day` 또는 몸 세계 판 — T1308 `T577_BODY=1`).
if (MAKE && T1334_COND.T1334_BUNDLE && !BODY_DAY) console.log('⚠ [T1345] 묶음 판을 빠른 시계 판 자로 만든다 — 이 판의 끔비는 몸 세계를 못 옮긴다(해 끝 1.099 · 집 켬만 1.055 : 하루 24분 + 집 켬 0.879). 판정엔 --body-day 또는 몸 세계 판(T1308 · T577_BODY=1).');
if (base && base.cond && JSON.stringify(base.cond) !== JSON.stringify(COND)) { console.error(`판 조건이 기준선과 다르다 — 기준선 ${JSON.stringify(base.cond)} · 이 판 ${JSON.stringify(COND)}${HOUSE ? '' : ' (집 행위 켬 기준선이면 --house)'}`); process.exit(2); }
// ★[T699] 교역로 디스크 캐시 — 부팅 소굴 배치의 교역로 A*(109초)를 판마다 다시 파지 않는다(같은 지문 = 같은 길 · 결과 바이트 같음).
//   기본 = os 임시 폴더 `durango-route-cache`(레포 밖) · `--route-cache off` = 종전(판마다 판다) · `--route-cache <dir>` = 그 폴더.
const RC0 = opt('--route-cache', process.env.T699_ROUTE_CACHE || path.join(os.tmpdir(), 'durango-route-cache'));
const ROUTE_CACHE = RC0 === 'off' ? null : RC0;
// ★[T745] `--vclock` — 아이 존을 가상 시계(`scripts/t745-vclock.js`)로 띄운다(판 조건은 그대로 · 시간만 하나로). 지문 · 견줌 문법은 같다.
//   손잡이가 아니라 자 옵션이다(제품 무변). 실제 시계 기준선과 견주면 econ 이 같은지가 곧 "가상 시계가 econ 을 안 바꾼다"의 증인이다.
const VCLOCK = A.includes('--vclock');
// ★[T754] 마을 칸 지문 — 서버 마을 칸(`state.villages[i].*` · econ 밖 · Map · Set 풀어서)을 날마다(`scripts/t740-side-hook.js` · T740 · T745 문법).
//   가상 시계 판에서만 바이트 결정론이라(실제 시계 판은 2 날부터 흔들린다 — T745 §2) `--vclock` 이면 기본으로 켠다 · `--side off` 로 끈다.
//   기준선에 `side` 가 있으면 견주기도 그 칸까지 본다(첫 갈림 날 · 그날 갈린 칸).
const SIDE = VCLOCK && opt('--side', 'on') !== 'off';

function runOne(dir, seed, days, dumpDay) {
  return new Promise((resolve) => {
    const env = Object.assign({}, process.env, COND, { SBC_HOOK: '1', T577_DIR: dir, T577_TAG: 'sbc', T577_PAR: '1',
      NODE_OPTIONS: ((VCLOCK ? `--require ${path.join(__dirname, 't745-vclock.js')} ` : '') + (process.env.NODE_OPTIONS || '') + ` --require ${__filename}`
        + (SIDE ? ` --require ${path.join(__dirname, 't740-side-hook.js')}` : '')).trim() });
    //   ★[T1349] 전쟁 팔 몸∞(`--war inf`) 아이 힙 — 몸 무제한 세계의 산 힙(큰 GC 뒤)이 기본 힙(2,096 MB) 곁까지 자란다(날 391 1,705 MB · 날 758 2,004 MB 에서
    //     넘침 — 보고/T1349 §1). 부르는 쪽이 `--max-old-space-size` 를 안 줬으면 T1342 §10 판 자 힙(4,608 MB · `SBC_WAR_HEAP_MB` 로 바꾼다 · `0` = 안 붙임)을 붙인다.
    //     판 결과는 무변(힙 상한은 계산을 안 바꾼다 — 넘치면 죽을 뿐).
    if (WAR === 'inf' && !/--max-old-space-size/.test(env.NODE_OPTIONS) && process.env.SBC_WAR_HEAP_MB !== '0') env.NODE_OPTIONS = `--max-old-space-size=${process.env.SBC_WAR_HEAP_MB || '4608'} ` + env.NODE_OPTIONS;
    env.NODE_OPTIONS = require('./lib-heap').withHeap(env.NODE_OPTIONS);   // ★[T1426 ⑤ⓑ] 긴 판 힙 — 650날 넘는 판이 기본 힙에서 죽었다(T1420) · 위 전쟁 팔 힙이 있으면 그대로
    if (VCLOCK) env.T745_VCLOCK = '1';   // ★[T745] 가상 시계 갈래(아이 존만 · 프리로드 맨 앞 — 벽시계 · 타이머를 econ 날에 묶는다)
    if (ROUTE_CACHE) env.T699_ROUTE_CACHE = ROUTE_CACHE; else delete env.T699_ROUTE_CACHE;
    if (dumpDay) env.SBC_DUMP_DAY = String(dumpDay);   // 없으면 바깥 env 의 SBC_DUMP_DAY 를 그대로 넘긴다
    const t0 = Date.now();
    const ch = spawn(process.execPath, [path.join(__dirname, 't577-server-run.js'), String(days), String(seed)], { cwd: ROOT, env, stdio: 'ignore' });
    ch.on('exit', (code) => resolve({ seed, code, sec: Math.round((Date.now() - t0) / 1000) }));
  });
}
//   마을 칸 지문 줄이기: 날마다 [날 · 그날 전체 sha1 12 · 칸마다 sha1 8(칸 차례 = keys)] — 칸 하나는 마을 51 의 6자 해시를 이은 줄(t740-side-hook)
function sideCondense(S) {
  const keys = [...new Set(S.days.flatMap((r) => Object.keys(r.f)))].sort();
  const days = S.days.map((r) => { const hs = keys.map((k) => H(r.f[k] || '∅', 8)); return [r.d, H(hs.join(''), 12), hs]; });
  return { names: S.names, keys, days };
}
function sideCompare(o, b, n) {   // → null(같음) | { day, fields: [칸 이름] }
  if (!o || !b) return { skip: true };
  const bm = new Map(b.days.map((r) => [r[0], r])), ok = new Map(o.keys.map((k, i) => [k, i])), bk = new Map(b.keys.map((k, i) => [k, i]));
  let cmpd = 0;
  for (const r of o.days) {
    if (r[0] > n) break;
    const q = bm.get(r[0]); if (!q) continue; cmpd++;
    if (r[1] === q[1] && o.keys.length === b.keys.length) continue;
    //   한쪽 판에 아예 안 선 칸(그 판 날 동안 어느 마을도 그 칸을 안 가짐 — 짧은 판)은 '없음'(∅)으로 견준다 = 그날 칸이 없는 판의 값과 같다
    const E8 = H('∅', 8);
    const ks = [...new Set([...o.keys, ...b.keys])].filter((k) => (ok.has(k) ? r[2][ok.get(k)] : E8) !== (bk.has(k) ? q[2][bk.get(k)] : E8));
    if (ks.length) return { day: r[0], fields: ks, cmpd };
  }
  return { same: true, cmpd };
}
async function runSet(dir, dumpDay) {
  fs.mkdirSync(dir, { recursive: true });
  const t0 = Date.now();
  const queue = SEEDS.slice().sort((a, b) => DAYS_OF[b] - DAYS_OF[a]);   // 긴 판부터
  const per = {};
  const worker = async () => { while (queue.length) { const s = queue.shift(); const r = await runOne(dir, s, DAYS_OF[s], dumpDay); per[s] = r; console.log(`  · 시드 ${s} ${DAYS_OF[s]}일 판 ${r.sec}초(종료 ${r.code})`); } };
  await Promise.all(Array.from({ length: Math.max(1, PAR) }, worker));
  const sec = Math.round((Date.now() - t0) / 1000);
  const out = {};
  for (const s of SEEDS) {
    const f = path.join(dir, `sbc-${s}.json`);
    let run = null, fp = null; try { run = JSON.parse(fs.readFileSync(f, 'utf8')); fp = JSON.parse(fs.readFileSync(f + '.sbc.json', 'utf8')); } catch (e) {}
    if (!run || !fp) { out[s] = null; continue; }
    //   ★[T1315 ⑤] 판 JSON 지문 = `lib-run-hash`(세는 자 `bodyExit` · `warCorpse` 는 지문 밖 — 꼬리표만 고쳐도 기준선을 다시 굽지 않는다)
    out[s] = { eight: run.eight, dissolved: run.dissolved, empty: run.empty, capSeen: run.env ? run.env.VILLAGE_NPC_CAP : undefined, maxBodies: run.env ? run.env.maxBodiesPerVil : undefined, runHash: RH.runHashOf(run), names: fp.names, days: fp.days, dump: fp.dump, war: fp.war || null };
    if (SIDE) { try { out[s].side = sideCondense(JSON.parse(fs.readFileSync(f + '.t740.json', 'utf8'))); } catch (e) { out[s].side = null; } }
    //   ★[T754] 판 DB(+WAL · 400 날 판 하나 1~2 GB)는 지문을 다 읽은 뒤 지운다(가상 시계 · 마을 칸 판만 — 종전 판은 종전 그대로)
    if (SIDE) for (const x of fs.readdirSync(dir)) if (/^sbc-\d+\.db(-wal|-shm)?$/.test(x)) { try { fs.unlinkSync(path.join(dir, x)); } catch (e) {} }
  }
  return { sec, out, per };
}

(async () => {
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sbc-'));
if (process.env.SBC_TMP_OWN === '1') require('./lib-tmp').own(tmp);   // ★[T1400] 하네스가 부른 판은 끝에 판 폴더를 지운다(사람이 돌린 판은 종전대로 남긴다 — 「판 /tmp/sbc-…」)
console.log(`\n=== 서버 판 기준선 ${MAKE ? '만들기' : '견주기'} — ${SEEDS.map((x) => `${x}:${DAYS_OF[x]}일`).join(' · ')} · 집 행위 ${HOUSE ? '켬(--house)' : '끔'}${BODY_DAY ? ' · 운영 하루 24분(--body-day)' : ''}${OP_DAY ? ' · 운영 하루 짧은 판(--op-day · 24분 · 몸 4 · 집 끔)' : ''}${WAR ? ` · 전쟁 팔(--war ${WAR} · ${JSON.stringify(WAR_COND[WAR])})` : ''}${VCLOCK ? ' · 가상 시계' : ''} · 동시 ${PAR} · 교역로 캐시 ${ROUTE_CACHE || '끔'} · 판 ${tmp} ===`);
const R = await runSet(tmp);
for (const s of SEEDS) { const o = R.out[s]; if (o && o.capSeen !== undefined) console.log(`  존이 본 몸 상한: 시드 ${s} — ${o.capSeen == null ? '무제한(Infinity · 아이 env 에 없음)' : o.capSeen} · 마을 최대 몸 ${o.maxBodies != null ? o.maxBodies : '?'}`); }   // ★[T1667] 판 요약 첫 줄(값 무변 · 읽기만 — 기준선 칸에는 안 들어간다)
console.log(`  판 모두 ${R.sec}초`);
if (MAKE) {
  const seeds = {};
  for (const s of SEEDS) { const o = R.out[s]; if (!o) { console.log(`  ✗ 시드 ${s} 판 실패`); process.exit(2); } seeds[s] = { eight: o.eight, dissolved: o.dissolved, empty: o.empty, runHash: o.runHash, names: o.names, days: o.days };
    if (WAR) seeds[s].war = o.war;   // ★[T1041] 전쟁 누계(기록 · 견줌은 날 지문)
    if (SIDE) { if (!o.side) { console.log(`  ✗ 시드 ${s} 마을 칸 지문 없음`); process.exit(2); } seeds[s].side = o.side; }
    //   ★[T1280] 칸별 날 수 — 판 날보다 적게 찍힌 칸은 기준선으로 쓰지 않는다(생활층 훅이 안 걸린 판 · 짧게 죽은 판)
    const sd = SIDE ? o.side.days.filter((r) => r[0] <= DAYS).length : null;
    console.log(`  · 시드 ${s} 칸별 날 수: 경제 ${o.days.length}/${DAYS}${SIDE ? ` · 생활층(마을 칸) ${sd}/${DAYS}` : ''}`);
    if (o.days.length < DAYS || (SIDE && sd < DAYS)) { console.log(`  ✗ 시드 ${s}: 판 실패 — 칸 날 수가 판 날(${DAYS})보다 적다 · 기준선을 쓰지 않는다`); process.exit(2); } }
  let head = ''; try { head = require('child_process').execSync('git rev-parse --short=8 HEAD', { cwd: ROOT, encoding: 'utf8' }).trim(); } catch (e) {}
  const doc = { made: new Date().toISOString().slice(0, 10), head, days: DAYS, seeds: SEEDS, cond: COND, clock: (BODY_DAY ? 'VILLAGE_DAY_MS=1440000(운영 하루 24분 · --body-day)' : OP_DAY ? 'VILLAGE_DAY_MS=1440000(운영 하루 24분 · 몸 4 · --op-day)' : 'VILLAGE_DAY_MS=250(t577 기본)') + (VCLOCK ? ' · 가상 시계(T745 --vclock)' : '')
      + ` · 교전 몫 T941_BATTLE_DAY=${process.env.T941_BATTLE_DAY != null ? process.env.T941_BATTLE_DAY : '1(t577 기본 · T959)'}`
      + ` · 길의 날 · 광맥 시각 T990_ECON_DAY=${process.env.T990_ECON_DAY != null ? process.env.T990_ECON_DAY : '1(t577 기본 · T990)'}`, sec: R.sec,   // ★[T990] 판 자 기본이 바뀐 자리(기록만)   // ★[T959] 판 자 기본이 바뀐 자리 — 기준선에 적는다(기록만)
    how: `node scripts/server-baseline-check.js --make ${MAKE} --days ${DAYS} --seeds ${SEEDS.join(',')}${BODY_DAY ? ' --body-day' : (HOUSE ? ' --house' : '')}${OP_DAY ? ' --op-day' : ''}${WAR ? ' --war ' + WAR : ''}${VCLOCK ? ' --vclock' : ''}${VCLOCK && !SIDE ? ' --side off' : ''}`,
    note: '날 지문 = [scanDay 날 · econ world.day · 그날 전체 sha1 12 · 마을마다 칸 넷(st·pp·hs·tr) sha1 4자리씩]'
      + (SIDE ? ' · 마을 칸 지문(side) = [날 · 그날 전체 sha1 12 · 칸마다 sha1 8(차례 = keys)] — 칸 = 서버 마을 칸(Map · Set 풀어서 · 마을 51 의 6자 해시를 이은 줄 · t740-side-hook)' : ''),
    vclock: VCLOCK, side: SIDE, house: HOUSE, bodyDay: BODY_DAY, opDay: OP_DAY, war: WAR, runHashDef: RH.RUN_HASH_DEF, box: BX.box(), byseed: seeds };   // ★[T1410] box = 구운 상자의 수 지문   // ★[T1315 ⑤] 지문 정의 표시
  fs.writeFileSync(MAKE, JSON.stringify(doc));
  if (WAR) for (const s of SEEDS) { const w = seeds[s].war || {}; console.log(`  시드 ${s} 전쟁: 선포 ${w.decl} · 전투 ${w.battle} · 공승 ${w.atkWin} · 방승 ${w.defWin} · 사상 ${w.cas} · 포로 ${w.captured} · 철수 ${w.withdraw} · 항복 ${w.surrender}`); }
  for (const s of SEEDS) { const e = seeds[s].eight; console.log(`  시드 ${s}: 인구 ${e.pop} · 소멸 ${e.dead}/${e.ever} · 무기Q ${e.weapQ} · 확장 ${e.expand} · 게시 ${e.board} · 도구Q ${e.toolQ} · 보존 ${e.preserve} · 곡물 ${e.grain} · 해체 ${seeds[s].dissolved} · 빈 ${seeds[s].empty} · 날 ${seeds[s].days.length}`); }
  console.log(`\n→ ${MAKE} (${fs.statSync(MAKE).size.toLocaleString()} B)`);
  process.exit(0);
}

// 견주기
const PARTS = ['st(곳간)', 'pp(인구·주민)', 'hs(주거·확장·해체)', 'tr(금고)'];
let bad = 0, failed = 0, firstBad = null;
const res = {};
//   ★[T1280] 칸별 날 수 — [견준 날, 기준선 날] · 생활층은 기준선에 `side` 가 있을 때만 칸이다(없으면 null)
const covTot = { econ: [0, 0], side: [0, 0], sideAny: false };
function coverage(o, b, DS) {
  const econ = [Math.min(o.days.length, b.days.length, DS), Math.min(b.days.length, DS)];
  let side = null;
  if (b.side) {
    const exp = b.side.days.filter((r) => r[0] <= DS).length;
    let got = 0;
    if (SIDE && o.side) { const bd = new Set(b.side.days.map((r) => r[0])); for (const r of o.side.days) if (r[0] <= DS && bd.has(r[0])) got++; }
    side = [got, exp];
  }
  return { econ, side, short: econ[0] < econ[1] || (side && side[0] < side[1]) };
}
const covTxt = (c) => `칸별 날 수: 경제 ${c.econ[0]}/${c.econ[1]} · 생활층(마을 칸) ${c.side ? `${c.side[0]}/${c.side[1]}` : '기준선에 없음'}`;
for (const s of SEEDS) {
  const b = base.byseed[s], o = R.out[s];
  if (!b) { console.log(`  ? 시드 ${s}: 기준선에 없음`); continue; }
  if (!o) { console.log(`  ✗ 시드 ${s}: 판 실패`); failed++; continue; }
  const DS = DAYS_OF[s];
  const cov = coverage(o, b, DS);
  covTot.econ[0] += cov.econ[0]; covTot.econ[1] += cov.econ[1]; if (cov.side) { covTot.sideAny = true; covTot.side[0] += cov.side[0]; covTot.side[1] += cov.side[1]; }
  const n = cov.econ[0];
  let fd = null;
  for (let i = 0; i < n; i++) if (o.days[i][2] !== b.days[i][2]) { fd = i; break; }
  const full = DS >= base.days;
  //   ★[T1315 ⑤] 기준선의 지문 정의가 지금과 같을 때만 지문끼리 견준다 — 옛 정의(`runHashDef` 없음 · bodyExit 포함) 기준선은
  //   판 끝을 여덟 수 · 해체 · 빈 마을로 견준다(날 지문 · 마을 칸 지문은 그대로 매일 견준다 · 다시 굽기 0)
  const hashDef = base.runHashDef === RH.RUN_HASH_DEF;
  const tailSame = JSON.stringify(o.eight) === JSON.stringify(b.eight) && (hashDef || (JSON.stringify(o.dissolved) === JSON.stringify(b.dissolved) && JSON.stringify(o.empty) === JSON.stringify(b.empty)));
  const endSame = full ? ((hashDef ? o.runHash === b.runHash : true) && tailSame) : null;
  //   ★[T754] 마을 칸 지문(기준선에 있고 이 판이 가상 시계 · 마을 칸 판일 때)
  const sc = (b.side && SIDE) ? sideCompare(o.side, b.side, DS) : null;
  if (sc && sc.day != null) { bad++; console.log(`  ✗ 시드 ${s}: econ 날 지문 ${fd == null ? n + '일 같음' : '날 ' + o.days[fd][0] + ' 갈림'} · 마을 칸 첫 갈림 = 날 ${sc.day} · 칸 ${sc.fields.length} — ${sc.fields.slice(0, 8).join(' · ')}${sc.fields.length > 8 ? ' …' : ''} · ${covTxt(cov)}`);
    res[s] = { same: false, sideDay: sc.day, sideFields: sc.fields, econDay: fd == null ? null : o.days[fd][0], cov }; if (!firstBad || sc.day < firstBad.day) firstBad = { seed: s, day: sc.day }; continue; }
  //   ★[T1280] 견준 날 안에서 갈림이 없는데 칸 하나라도 기준선보다 적은 날을 견줬다 → 같음이 아니라 판 실패
  if (fd == null && cov.short) { failed++; console.log(`  ✗ 시드 ${s}: 판 실패 — 견준 날이 기준선보다 적다(같음 아님) · ${covTxt(cov)}${cov.side && cov.side[0] === 0 ? (SIDE ? ' — 생활층 훅이 안 걸렸다(t740 · villages 를 먼저 실은 프리로드?)' : ' — 이 판은 생활층을 안 쟀다(--vclock · --side on 이어야 한다)') : ''}`);
    res[s] = { same: false, short: true, cov }; continue; }
  if (fd == null && endSame !== false) { console.log(`  ○ 시드 ${s}: 날 지문 ${n}일 같음${full ? (hashDef ? ` · 판 JSON · 여덟 수 같음(인구 ${o.eight.pop})` : ` · 판 끝 여덟 수 · 해체 · 빈 마을 같음(인구 ${o.eight.pop} · 옛 지문 정의 기준선 — 판 JSON 지문은 안 견줌 · T1315)`) : ' (짧은 판 — 앞 날만)'}${sc ? ` · 마을 칸 지문 ${sc.cmpd}일 같음` : ''} · ${covTxt(cov)}`); res[s] = { same: true, days: n, cov }; continue; }
  bad++;
  if (fd == null) { console.log(`  ✗ 시드 ${s}: 날 지문 ${n}일은 같은데 판 끝이 다르다(판 JSON ${o.runHash} / ${b.runHash} · 인구 ${o.eight.pop} / ${b.eight.pop}) · ${covTxt(cov)}`); res[s] = { same: false, end: true, cov }; continue; }
  const od = o.days[fd], bd = b.days[fd];
  const diffs = [];
  for (let v = 0; v < Math.max(od[3].length, bd[3].length); v++) {
    const x = od[3][v] || '', y = bd[3][v] || '';
    if (x === y) continue;
    const parts = []; for (let p = 0; p < 4; p++) if (x.slice(p * 4, p * 4 + 4) !== y.slice(p * 4, p * 4 + 4)) parts.push(PARTS[p]);
    diffs.push(`${(o.names[v] || b.names[v] || '#' + v)}[${parts.join('·')}]`);
  }
  console.log(`  ✗ 시드 ${s}: 첫 갈림 = 날 ${od[0]}(econ ${od[1]} · 기준선 econ ${bd[1]}) · 마을 ${diffs.length} — ${diffs.slice(0, 6).join(' · ')}${diffs.length > 6 ? ' …' : ''}`);
  if (o.dump && o.dump.length) {   // SBC_DUMP_DAY 판 — 갈린 마을의 그날 칸 값(지금 트리)
    for (const nm of diffs.slice(0, 3).map((x) => x.split('[')[0])) { const r = o.dump.find((q) => q.name === nm); if (r) console.log(`      지금 ${nm}: 인구 ${r.pop} · 직업 ${JSON.stringify(r.jobs)} · 주거·확장·해체 ${JSON.stringify(r.hs)} · 곳간 통나무 ${r.st.wood} · 식량 ${r.st.food}`); }
  }
  res[s] = { same: false, day: od[0], diffs, cov };
  if (!firstBad || od[0] < firstBad.day) firstBad = { seed: s, day: od[0] };
}
if (WAR) for (const s of SEEDS) { const w = (R.out[s] && R.out[s].war) || {}, b = (base.byseed[s] && base.byseed[s].war) || {}; console.log(`  시드 ${s} 전쟁(지금 / 기준선): 선포 ${w.decl}/${b.decl} · 전투 ${w.battle}/${b.battle} · 사상 ${w.cas}/${b.cas} · 포로 ${w.captured}/${b.captured}`); }
if (firstBad && !process.env.SBC_DUMP_DAY) console.log(`\n  (그날 칸 값을 보려면: SBC_DUMP_DAY=${firstBad.day} 로 시드 ${firstBad.seed} 한 판 — 판 JSON 옆 .sbc.json 의 dump)`);
const covAll = `경제 ${covTot.econ[0]}/${covTot.econ[1]} · 생활층 ${covTot.sideAny ? `${covTot.side[0]}/${covTot.side[1]}` : '기준선에 없음'}`;   // ★[T1280] 끝 줄에 칸별 날 수
console.log(`\n=== ${failed ? `판 실패 ${failed}/${SEEDS.length}${bad ? ` · 다름 ${bad}` : ''}` : bad ? `다름 ${bad}/${SEEDS.length}` : `같음 ${SEEDS.length}/${SEEDS.length}`} · ${covAll} · 판 ${R.sec}초 ===`);
fs.writeFileSync(path.join(tmp, 'check.json'), JSON.stringify({ base: BASE, plan: DAYS_OF, seeds: SEEDS, sec: R.sec, per: R.per, res }, null, 1));
//   ★[T1410 ③] 다름이어도 상자 수 지문이 기준선과 다르면 유보(75 — 빨강 아님) · 끝 줄 글자는 그대로(하네스가 그 줄을 읽는다) · 판 실패 2 가 앞선다
const _bx = failed ? null : BX.verdict(BX.box(), baseBox, !bad);
if (_bx && _bx.line) console.log(_bx.line);
process.exit(failed ? 2 : _bx.rc);   // ★[T1280] 판 실패(칸 날 수 모자람 · 판 없음) 2 가 다름 1 보다 앞선다
})();
