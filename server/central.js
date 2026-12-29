// === 중앙 서버 (central) ===
// 분산 배포의 단일 진실의 원천. 모든 zone 서버가 HTTP로 호출함.
//
// 책임:
//   - 플레이어 인증 (POST /auth)
//   - 플레이어 프로필 조회/저장 (GET/POST /player/:id)
//   - 거래소 (POST /market/order, GET /market/orders, POST /market/cancel)
//   - dispatcher 라우팅 (GET /zones — 모든 zone WS URL 반환)
//   - 헬스/메트릭 (GET /health, /metrics)
//
// DB:
//   central.db — players 테이블만. mobs/resources/buildings/claims는 zone 로컬 DB에.
//
// 환경변수:
//   PORT (기본 3010)
//   DB_PATH (기본 ./central.db)
//   PUBLIC_HOST (클라에 노출할 호스트, 기본 localhost) — dispatcher용

const http = require('http');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
// ★[T927] 몸 버전 조건부 쓰기(`POST /player/:id` 주석) — 켬 기본 · 되돌림 `T927_BODY_VER=0`
const T927_BODY_VER = process.env.T927_BODY_VER !== '0';
function _t927Sv(tj) { if (tj == null) return null; try { const o = JSON.parse(tj); return (o && Number.isFinite(o.sv)) ? o.sv : null; } catch (e) { return null; } }
const { DatabaseSync } = require('node:sqlite');
const { ZONES, publicZoneMap, HANDOFF_COMMIT, hostedZoneIds } = require('./zone-config');
const httpClient = require('http');
const Events = require('./events'), _ko = Events.koRes;   // ★[T2443] 거절 글의 물건 이름(wood → 나무)
const StaticServe = require('./static-serve');   // ★[T1123] 정적 응답(캐시 · 304 · gzip) 한 자리
const GimgMap = require('./gimg-map');   // ★[T1131] 게임 그림 매니페스트(webp 쌍둥이 · 주소 내용 해시) — 손잡이 `T1131_WEBP`
const economy = require('../sim/economy-sim');
const economyV2 = require('../sim/economy-sim-v2');  // Phase 4d-13: canadia world 전용 — 진짜 부분균형 시장 모델

// === Economy 시뮬 — 중앙 거시 경제. 현실 3초 = 게임 1일.
const ECONOMY_TICK_MS = 1000; // Phase 4d-3: 더 빠른 변동 (1초/day)
const economyWorld = economy.createWorld({
  seed: parseInt(process.env.ECONOMY_SEED || '42'),
  villageCount: parseInt(process.env.ECONOMY_VILLAGES || '20'),
  picker: 'rational', // Phase 4d-6: 위험 조정 + 한계효용 기반 직업 의사결정
});
console.log(`[economy] world 초기화: ${economyWorld.villages.length} 마을`);
// ★★[2026-08-04a 배치 15 ④] central 상시 CPU 의 정체 — **여기와 아래 canadia, 두 프로토타입 시뮬이다.**
//   재민 라이브 관측("central 이 상시 CPU ~50% · 🌈풍요/💀캐러밴 약탈 Day 900+ · 검은숲·연어강·늑대골")의
//   출처를 코드로 확인했다: 저 마을 이름들은 아래 CANADIA_NAMES 다. 존 마을이 아니라 프로토타입 시뮬 마을이다.
//   ★로컬 실측(2코어): central 프로세스 5.9% ≈ v1 1.2% + v2 4.3% — central CPU 는 사실상 이 둘이 전부다.
//     비용은 게임일에 따라 자라다 평탄해진다(v2 D0-500 2.2% → D1500-3000 4.1% → D4500-6000 4.3% / v1 1.2~1.8% 평탄).
//     라이브의 ~50%는 코어가 느려 배율이 다를 뿐 같은 원인이다.
//   ★실효 판정(전수):
//     · economyWorld(v1·20마을) — **실효 있다.** 클라 시세 패널(Q키)이 캐나디아 아닌 존에서 /economy/prices 를 부른다.
//       그래서 기본 ON 유지하고 손잡이만 단다. (다만 "한반도 플레이어가 존재하지 않는 20개 마을의 시세를 본다"는
//       설계 자체는 재민 판단 사항 — 보고서 회부 항목.)
//     · canadiaWorld(v2·7마을) — 아래 참조. 소비처 전부가 캐나디아 게이트 뒤에 있어 한반도 단독 운영에선 실효 0.
// ★★[2026-08-04c 배치 17 ③] **v1 도 지연 시작으로 바꾼다.** 배치 15 이후에도 라이브 central 이 상시 100% 였다.
//   (원인 둘: ⓐ 재민이 `--central` 없이 재배포하면 canadia 지연 시작 자체가 라이브에 안 올라간다 —
//    redeploy-hanbando.sh 는 그 플래그가 있어야 central 이미지를 다시 굽는다. ⓑ 남은 v1 이 계속 돌고 있었다.)
//   v1 은 실효가 **있다**(클라 Q키 시세 패널이 /economy/prices 를 부른다) — 그래서 끄지 않고, canadia 와 같은
//   **첫 요청에 시작**으로 바꾼다. 아무도 Q 를 안 누르면 CPU 0, 누르는 순간 살아나 1초=1일로 흐른다.
//   대가는 하나뿐이다: 처음 연 사람이 day 0 의 시세를 본다(존재하지 않는 20개 마을의 프로토타입 세계라
//   그 자체가 회부 항목이다 — 보고_50마을_처방전.md §7-마). 종전처럼 부팅 즉시 돌리려면 ENABLE_PROTO_ECON=1.
const PROTO_ECON_ENV = process.env.ENABLE_PROTO_ECON;
let _protoTimer = null;
function ensureProtoEcon(reason) {
  if (PROTO_ECON_ENV === '0') return false;
  if (_protoTimer) return true;
  _protoTimer = setInterval(() => {
    try { economy.tickWorld(economyWorld); }
    catch (e) { console.error('[economy] tick error:', e.message); }
  }, ECONOMY_TICK_MS);
  console.log(`[economy] ▶ 시뮬 시작 (${reason}) — 1초=1일`);
  return true;
}
if (PROTO_ECON_ENV === '1') ensureProtoEcon('ENABLE_PROTO_ECON=1');
else if (PROTO_ECON_ENV === '0') console.log(`[economy] ⏸ 완전 정지 (ENABLE_PROTO_ECON=0) — /economy/prices 는 day 0 정지 세계를 반환한다`);
else console.log(`[economy] ⏸ 대기 — /economy/{prices,villages} 첫 요청에 시작(아무도 안 열면 CPU 0). 즉시 켜려면 ENABLE_PROTO_ECON=1`);

// === Phase 4a: Canadia 전용 economy world — 게임 통합 prototype.
//   캐나다 zone 안에 7개 마을 좌표 분산. 좌표는 zone 크기 (10240 × 10240) 기준.
const CANADIA_VILLAGES = 7;
const CANADIA_NAMES = ['단풍', '늑대골', '얼음호수', '검은숲', '강철광산', '연어강', '대평원'];
// Phase 4d-13: canadia world는 v2 (진짜 부분균형 시장 모델 — Lewis·Heckscher-Ohlin·Solow + 무역 자본)
const canadiaWorld = economyV2.createWorldV2({
  seed: 4242,
  villageCount: CANADIA_VILLAGES,
  namePool: CANADIA_NAMES,
  infoRange: 5000,
  raidPer100: 0.005,
  picker: 'rational',
});
// 좌표 — 캐나디아 zone 11000×5000 안에 분산. 가장자리 800 margin.
//   타원형 배치 (zone이 가로로 길쭉).
function spreadCanadiaCoords() {
  const cx = 5500;  // 마을광장 위치
  const cy = 3100;  // 북쪽 극지방(빙하) 회피 — 광장보다 살짝 남쪽
  const rx = 4200; // x 반경
  const ry = 1100; // y 반경 (북쪽 빙하 영역 회피, y 2000~4200 안전권)
  for (let i = 0; i < canadiaWorld.villages.length; i++) {
    const v = canadiaWorld.villages[i];
    const angle = (i / canadiaWorld.villages.length) * Math.PI * 2;
    v.coord = {
      x: cx + Math.cos(angle) * rx,
      y: cy + Math.sin(angle) * ry,
    };
  }
}
spreadCanadiaCoords();
console.log(`[canadia-econ] ${canadiaWorld.villages.length}개 마을 좌표 부여:`);
canadiaWorld.villages.forEach(v => console.log(`  ${v.name} (${v.coord.x.toFixed(0)}, ${v.coord.y.toFixed(0)})`));
// ★★[2026-08-04a 배치 15 ④] **지연 시작** — 캐나디아 미배포 상태에서 CPU 를 0 으로.
//   실효 0 근거(추측 아님 · 소비처 전수):
//     canadiaWorld 를 읽는 곳은 HTTP 4개(/economy/canadia/{villages,prices,tradelog,caravans})가 전부이고,
//     클라에서 그 넷을 부르는 코드는 모두 `primaryZoneId === 'canadia'` 뒤에 있다(client.js 8323·8416·8442·8563·8569).
//     한반도 단독 운영(재민 확정)에선 그 조건이 성립할 수 없다 → 아무도 안 읽는 세계를 1Hz 로 돌리고 있었다.
//   ★그래서 '무조건 OFF' 가 아니라 **첫 요청에 켠다**: 캐나디아가 돌아오면 자동으로 되살아난다(죽은 세계 응답 금지).
//   ENABLE_CANADIA_ECON=1 → 종전처럼 부팅 즉시 · =0 → 완전 정지 · 미설정(채택값) → 지연 시작.
const CANADIA_ECON_ENV = process.env.ENABLE_CANADIA_ECON;
let _canadiaTimer = null;
function ensureCanadiaEcon(reason) {
  if (CANADIA_ECON_ENV === '0') return false;
  if (_canadiaTimer) return true;
  _canadiaTimer = setInterval(() => {
    try { economyV2.tickWorldV2(canadiaWorld); }  // Phase 4d-13: v2 tick
    catch (e) { console.error('[canadia-econ] tick error:', e.message); }
  }, ECONOMY_TICK_MS);
  console.log(`[canadia-econ] ▶ 시뮬 시작 (${reason}) — 1초=1일`);
  return true;
}
if (CANADIA_ECON_ENV === '1') ensureCanadiaEcon('ENABLE_CANADIA_ECON=1');
else if (CANADIA_ECON_ENV === '0') console.log(`[canadia-econ] ⏸ 완전 정지 (ENABLE_CANADIA_ECON=0)`);
else console.log(`[canadia-econ] ⏸ 대기 — /economy/canadia/* 첫 요청에 시작(캐나디아 미배포면 CPU 0). 즉시 켜려면 ENABLE_CANADIA_ECON=1`);

// === zone 인구 캐시 — 5초마다 각 zone의 /health fetch ===
const zonePopulation = {}; // zoneId -> { humans, cap, observers, ts }
function fetchZoneHealth(zoneId) {
  const z = ZONES[zoneId]; if (!z) return;
  const req = httpClient.request({
    host: z.host, port: z.port, path: '/health', method: 'GET', timeout: 2000,
  }, (res) => {
    let body = '';
    res.on('data', c => body += c);
    res.on('end', () => {
      try {
        const d = JSON.parse(body);
        zonePopulation[zoneId] = { humans: d.humans ?? d.players ?? 0, cap: d.cap ?? 150, observers: d.observers ?? 0, ts: Date.now() };
      } catch (e) {}
    });
  });
  req.on('error', () => {});
  req.on('timeout', () => req.destroy());
  req.end();
}
setInterval(() => {
  for (const zid of Object.keys(ZONES)) fetchZoneHealth(zid);
}, 5000);
// ★[T2101] 켬 기본 `T2101_FAST_POLL`(`!== '0'` · 되돌림 `=0` = 종전 5초 하나) — **들어갈 수 있는 존(`/zones` 에 싣는 존)이 하나도 살아 있지 않은 동안만**
//   그 존들의 /health 를 1초마다 더 묻는다. 하나라도 답하면 이 1초 타이머는 스스로 멈춘다(그 뒤는 위 5초 그대로 — 평소 부하 · 로그 줄 종전과 같음).
//   실패는 종전과 같이 조용하다(fetchZoneHealth 의 error · timeout 은 줄을 안 찍는다). 로비에도 `/zones` 칸 `fastPoll` 로 알린다(클라 30-n-net).
//   왜: 띄운 뒤 존이 6 ~ 8초에 준비돼도 5초 박자(central) + 15초 박자(로비)에 묶여 로비를 먼저 연 사람은 11.4초에야 들어갔다(T2089 §5).
const T2101_FAST_POLL = process.env.T2101_FAST_POLL !== '0';
function _t2101Watch() { return Object.keys(publicZoneMap(PUBLIC_HOST)).filter((zid) => ZONES[zid]); }
function _t2101AnyAlive() { return _t2101Watch().some((zid) => !!zonePopulation[zid]); }
let _t2101Timer = null;
if (T2101_FAST_POLL) {
  _t2101Timer = setInterval(() => {
    if (_t2101AnyAlive()) { clearInterval(_t2101Timer); _t2101Timer = null; return; }
    for (const zid of _t2101Watch()) fetchZoneHealth(zid);
  }, 1000);
}

const PORT = parseInt(process.env.PORT || '3010', 10);
const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'central.db');
const PUBLIC_HOST = process.env.PUBLIC_HOST || 'localhost';
// ★★[T1130 · ★재민 11-03 실기(사파리) — https 전환 뒤 콘솔 TLS 오류 수십 줄] `/zones` 존 칸 `hosted`(실제 호스트가 선 존 = true · 아니면 false).
//   서버가 없는 존(중원 · 베링 …)의 `wsUrl` 은 `PUBLIC_HOST`(서울 IP)로 떨어져 클라가 `streams.bin` · `bigmap.png` 를 `https://<IP>/…` 로 묻고
//   인증서가 안 맞았다 — 클라는 `hosted === false` 인 존에 안 묻는다. 선 존을 가르는 술어는 `zone-config` `hostedZoneIds` 하나(env 정본 곁 · 사본 0).
//   env 는 기동 때 한 번 읽는다(존 주소 표 `ZONES` 와 같은 때). 손잡이 `T1130_HOSTED`(`!== '0'` 켬 기본 · 되돌림 `=0` = 칸 0 = 종전 바이트).
const T1130_HOSTED_SET = hostedZoneIds();

// === DB 셋업 (central 전용 — players만) ===
const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA busy_timeout = 5000');
try {
  db.exec('PRAGMA journal_mode = WAL');
  db.exec('PRAGMA synchronous = NORMAL');
} catch (e) { console.warn('[central] WAL 실패:', e.message); }

db.exec(`
  CREATE TABLE IF NOT EXISTS players (
    player_id     TEXT PRIMARY KEY,
    name          TEXT NOT NULL,
    color         TEXT NOT NULL DEFAULT '#5a9ae0',
    password_hash TEXT,
    password_salt TEXT,
    wood          INTEGER NOT NULL DEFAULT 0,
    stone         INTEGER NOT NULL DEFAULT 0,
    tools_json    TEXT DEFAULT '{}',
    equipped      TEXT,
    inventory_json TEXT DEFAULT '{}',
    hunger        INTEGER NOT NULL DEFAULT 100,
    thirst        INTEGER NOT NULL DEFAULT 100,
    violation_points INTEGER NOT NULL DEFAULT 0,
    tribe_id      INTEGER,
    floor         INTEGER NOT NULL DEFAULT 0,
    last_zone     TEXT,
    last_x        REAL,
    last_y        REAL,
    last_seen     INTEGER,
    created_at    INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_players_last_zone ON players(last_zone);
  CREATE TABLE IF NOT EXISTS tribes (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT NOT NULL UNIQUE,
    leader_id  TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  -- Phase 14.9 — 길드 간 전쟁 (War 엔티티). 선포 시점 다이얼 스냅샷.
  CREATE TABLE IF NOT EXISTS wars (
    id                 INTEGER PRIMARY KEY AUTOINCREMENT,
    attacker_guild_id  INTEGER NOT NULL,
    defender_guild_id  INTEGER NOT NULL,
    started_at         INTEGER NOT NULL,
    ended_at           INTEGER,
    loot_rate          REAL NOT NULL,
    damage_rate        REAL NOT NULL,
    aggressor_vp_gain  INTEGER NOT NULL,
    tier               TEXT NOT NULL,        -- clean | normal | evil
    declared_by        TEXT NOT NULL         -- player_id
  );
  CREATE INDEX IF NOT EXISTS idx_wars_active ON wars(ended_at);
  CREATE INDEX IF NOT EXISTS idx_wars_attacker ON wars(attacker_guild_id);
  CREATE INDEX IF NOT EXISTS idx_wars_defender ON wars(defender_guild_id);
  -- ★★[T115 2026-09-05 재민 확정] 친구 — **표 하나 · 새 컬럼 0**.
  --   ⓐ **친구 = 서로 수락한 쌍**이다. 한쪽이 부른 것은 아직 친구가 아니다.
  --   ⓑ **요청과 친구가 같은 표에 산다** — 가르는 것은 since 하나다:
  --        since IS NULL  ⇒ (a 가 b 에게) **보낸 요청**. 방향이 있다.
  --        since 있음     ⇒ **친구**. 이때 (a,b) 는 **정렬**해 둔다(쌍은 하나뿐이다).
  --      새 표를 둘 두면 "요청이 남았는데 친구가 아니다" 같은 어긋난 상태가 생긴다.
  --   ⓒ 한 쌍에 행은 **하나뿐**이다(PK). 반대 방향으로 또 부르면 그건 새 행이 아니라 **수락**이다.
  CREATE TABLE IF NOT EXISTS friends (
    a     TEXT NOT NULL,
    b     TEXT NOT NULL,
    since INTEGER,
    PRIMARY KEY (a, b)
  );
  CREATE INDEX IF NOT EXISTS idx_friends_b ON friends(b);
  -- ★★[T128 2026-09-05 재민 확정] 길드 초대 — 표 하나. friends 와 같은 문법이다:
  --   행이 있으면 부름이고, 그 행을 지우는 것이 수락이자 거절이다(상태 컬럼을 안 만든다).
  --   ⓐ 한 사람이 여러 길드에서 불릴 수 있다 ⇒ PK 는 (tribe_id, player_id) 쌍이다.
  --   ⓑ 수락하면 행을 **지운다** — 가입의 정본은 players.tribe_id 하나이고, 초대 행은 그리로
  --      가는 문일 뿐이다. 문을 지난 뒤에도 문이 남아 있으면 그게 곧 어긋난 상태다.
  CREATE TABLE IF NOT EXISTS tribe_invites (
    tribe_id  INTEGER NOT NULL,
    player_id TEXT NOT NULL,
    at        INTEGER NOT NULL,
    PRIMARY KEY (tribe_id, player_id)
  );
  CREATE INDEX IF NOT EXISTS idx_tribe_invites_player ON tribe_invites(player_id);
`);

// 마이그레이션 — 기존 DB에 새 컬럼 없으면 추가
try {
  const cols = db.prepare("PRAGMA table_info(players)").all().map(c => c.name);
  if (!cols.includes('inventory_json')) {
    db.exec("ALTER TABLE players ADD COLUMN inventory_json TEXT DEFAULT '{}'");
    console.log('[central/db] inventory_json 컬럼 추가됨');
  }
  if (!cols.includes('hunger')) {
    db.exec('ALTER TABLE players ADD COLUMN hunger INTEGER NOT NULL DEFAULT 100');
    console.log('[central/db] hunger 컬럼 추가됨');
  }
  if (!cols.includes('thirst')) {
    db.exec('ALTER TABLE players ADD COLUMN thirst INTEGER NOT NULL DEFAULT 100');
    console.log('[central/db] thirst 컬럼 추가됨');
  }
  if (!cols.includes('violation_points')) {
    db.exec('ALTER TABLE players ADD COLUMN violation_points INTEGER NOT NULL DEFAULT 0');
    console.log('[central/db] violation_points 컬럼 추가됨');
  }
  if (!cols.includes('tribe_id')) {
    db.exec('ALTER TABLE players ADD COLUMN tribe_id INTEGER');
    console.log('[central/db] tribe_id 컬럼 추가됨');
  }
  if (!cols.includes('floor')) {
    db.exec('ALTER TABLE players ADD COLUMN floor INTEGER NOT NULL DEFAULT 0');
    console.log('[central/db] floor 컬럼 추가됨');
  }
  // 14.42-a: home_zone / home_x / home_y — 영구 fallback (첫 가입 시 정해짐)
  if (!cols.includes('home_zone')) {
    db.exec('ALTER TABLE players ADD COLUMN home_zone TEXT');
    console.log('[central/db] home_zone 컬럼 추가됨');
  }
  if (!cols.includes('home_x')) {
    db.exec('ALTER TABLE players ADD COLUMN home_x REAL');
    console.log('[central/db] home_x 컬럼 추가됨');
  }
  if (!cols.includes('home_y')) {
    db.exec('ALTER TABLE players ADD COLUMN home_y REAL');
    console.log('[central/db] home_y 컬럼 추가됨');
  }
  // ★★[2026-08-03f 배치 13] 게스트 영속 신원 — 소유가 접속을 넘어 살아남는다.
  //   종전: 게스트는 접속마다 `anon_<난수>` 를 새로 받았다. 그런데 이 세계의 소유 판정은
  //   **전부 playerId 대조**다(사유지 `ownerPid` · 건물 `ownerId` · 노/숯가마/회관 `data.owner` ·
  //   마을 `founder`). 그래서 게스트가 한 번 끊겼다 붙으면 **제가 지은 것의 주인이 아니게 됐다.**
  //   마을 건립이 들어온 지금 그건 불편이 아니라 **마을을 통째로 잃는 구멍**이다.
  //   ⇒ 불투명 토큰을 발급해 브라우저(localStorage)에 두고, 재접속 때 제시하면 **같은 playerId** 를 준다.
  //   ★계정 체계를 새로 만들지 않는다 — 비밀번호도 이메일도 없다. 토큰 하나가 곧 그 게스트다.
  //   ⚠그래서 **토큰 유출 = 계정 탈취**다. 로그·알림·채팅·화면 어디에도 찍지 않는다(코드 전역 규약).
  if (!cols.includes('guest_token')) {
    db.exec('ALTER TABLE players ADD COLUMN guest_token TEXT');
    console.log('[central/db] guest_token 컬럼 추가됨');
  }
  //   유니크 인덱스 = 토큰 대조가 O(log n) 이고, 같은 토큰이 두 사람이 되는 일이 구조적으로 없다.
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_players_guest_token ON players(guest_token) WHERE guest_token IS NOT NULL');
  // ★★[2026-08-03g 배치 14 ①] 게스트 승계가 열리면서 **player_id ≠ name 인 계정**이 처음 생긴다
  //   (승계는 `anon_…` 행에 이름·비밀번호만 얹는다 — playerId 가 바뀌면 소유를 통째로 잃으므로).
  //   그래서 "이름이 이미 쓰였나"를 PK 로만 볼 수 없게 됐다. **계정 행의 이름에 유니크 제약**을 건다.
  //   ⚠기존 등록 계정은 `player_id === name` 이라 이미 유일하므로 이 인덱스가 막을 것이 없다.
  //     혹시 과거 데이터에 중복이 있으면 인덱스 생성만 실패하고(로그) 부팅은 계속된다.
  try { db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_players_account_name ON players(name) WHERE password_hash IS NOT NULL'); }
  catch (e) { console.warn('[central/db] 계정 이름 유니크 인덱스 생성 실패(중복 이름 존재?) — 승계 중복 검사는 조회로만 동작:', e.message); }
  // Phase 14.2 — tribes 테이블에 vp + treasury + is_npc + behavior_tier 컬럼
  const tribeCols = db.prepare("PRAGMA table_info(tribes)").all().map(c => c.name);
  if (!tribeCols.includes('vp')) {
    db.exec('ALTER TABLE tribes ADD COLUMN vp REAL NOT NULL DEFAULT 0');
    console.log('[central/db] tribes.vp 컬럼 추가됨');
  }
  if (!tribeCols.includes('vp_updated_at')) {
    db.exec('ALTER TABLE tribes ADD COLUMN vp_updated_at INTEGER NOT NULL DEFAULT 0');
    console.log('[central/db] tribes.vp_updated_at 컬럼 추가됨');
  }
  if (!tribeCols.includes('treasury_json')) {
    db.exec("ALTER TABLE tribes ADD COLUMN treasury_json TEXT NOT NULL DEFAULT '{}'");
    console.log('[central/db] tribes.treasury_json 컬럼 추가됨');
  }
  // ★★[T128] 컬럼 **둘**.
  //   `join_mode` — 'open'(종전 그대로 아무나) | 'invite'(초대 없이는 못 든다). **기본은 open** 이라
  //     이미 있는 길드의 행동이 한 줄도 안 바뀐다(승격은 불이익 없이).
  //   `intro` — 그 길드가 세운 마을의 **한 줄 소개**. 시작 화면이 읽는다(T19 `founderName` 과 같은 자리).
  // ★★[T159 2026-09-07] `granary_open` — **그 길드가 세운 마을의 곳간 문**. T128 `join_mode` 와 같은 문법:
  //   기본이 **열림**이라 이미 있는 길드의 행동이 한 줄도 안 바뀐다(불이익 없는 승격).
  if (!tribeCols.includes('granary_open')) {
    db.exec('ALTER TABLE tribes ADD COLUMN granary_open INTEGER NOT NULL DEFAULT 1');
    console.log('[central/db] tribes.granary_open 컬럼 추가됨');
  }
  if (!tribeCols.includes('join_mode')) {
    db.exec("ALTER TABLE tribes ADD COLUMN join_mode TEXT NOT NULL DEFAULT 'open'");
    console.log('[central/db] tribes.join_mode 컬럼 추가됨');
  }
  if (!tribeCols.includes('intro')) {
    db.exec('ALTER TABLE tribes ADD COLUMN intro TEXT');
    console.log('[central/db] tribes.intro 컬럼 추가됨');
  }
  if (!tribeCols.includes('is_npc')) {
    db.exec('ALTER TABLE tribes ADD COLUMN is_npc INTEGER NOT NULL DEFAULT 0');
    console.log('[central/db] tribes.is_npc 컬럼 추가됨');
  }
  if (!tribeCols.includes('behavior_tier')) {
    db.exec("ALTER TABLE tribes ADD COLUMN behavior_tier TEXT NOT NULL DEFAULT 'player'");
    console.log('[central/db] tribes.behavior_tier 컬럼 추가됨 (player/passive/scripted/strategic)');
  }
} catch (e) { /* 새 DB면 위 CREATE에서 이미 만들어짐 */ }

// === Password hashing (scrypt) ===
const SCRYPT_KEY_LEN = 64;
const SCRYPT_OPTS = { N: 16384, r: 8, p: 1 };

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEY_LEN, SCRYPT_OPTS).toString('hex');
  return { hash: derived, salt };
}

function verifyPassword(password, hash, salt) {
  if (!hash || !salt) return false;
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEY_LEN, SCRYPT_OPTS).toString('hex');
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(derived, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

// === Prepared statements ===
const stmtGetPlayer = db.prepare('SELECT * FROM players WHERE player_id = ?');
const stmtInsertPlayer = db.prepare(`
  INSERT INTO players (player_id, name, color, password_hash, password_salt, created_at, last_seen)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);
const stmtUpdateProfile = db.prepare(`
  UPDATE players SET wood = ?, stone = ?, tools_json = ?, equipped = ?,
    inventory_json = ?, hunger = ?, thirst = ?, violation_points = ?, tribe_id = ?, floor = ?,
    last_zone = ?, last_x = ?, last_y = ?, last_seen = ?, color = ?,
    home_zone = ?, home_x = ?, home_y = ?
  WHERE player_id = ?
`);
const stmtCountPlayers = db.prepare('SELECT COUNT(*) as cnt FROM players');
// ★★[2026-08-03f 배치 13] 게스트 영속 신원 — 토큰 ↔ playerId
//   ⚠아래 두 문장은 **토큰 값을 절대 로그로 내보내지 않는다.** 호출부도 마찬가지다(전역 규약).
const stmtGetByGuestToken = db.prepare('SELECT * FROM players WHERE guest_token = ?');
const stmtInsertGuest = db.prepare(`
  INSERT INTO players (player_id, name, color, guest_token, created_at, last_seen)
  VALUES (?, ?, ?, ?, ?, ?)
`);
const stmtTouchGuest = db.prepare('UPDATE players SET last_seen = ? WHERE player_id = ?');
// ★★[2026-08-03g 배치 14 ①] **이름으로 계정 찾기.** 승계 뒤로는 `player_id ≠ name` 인 계정이 있으므로
//   PK 조회(`stmtGetPlayer`)만으로는 못 찾는다. 로그인·중복검사 둘 다 이 술어를 쓴다(사본 금지).
//   ⚠비밀번호가 있는 행만 '계정'이다 — 게스트 행의 이름('여행자')은 아무것도 예약하지 않는다.
const stmtGetAccountByName = db.prepare(
  'SELECT * FROM players WHERE password_hash IS NOT NULL AND (player_id = ? OR name = ?) LIMIT 1');
function findAccount(username) { return username ? stmtGetAccountByName.get(username, username) : null; }
// ★★[T208 2026-09-12] **이름으로 사람을 찾는다** — `findAccount` 와 **다른 물음**이다.
//   `findAccount` 가 답하는 것은 *"이 이름이 **계정으로 예약**됐나"* 이고, 그래서 `password_hash IS NOT NULL`
//   이 붙어 있다(바로 위 382줄 주석: 게스트 이름은 아무것도 예약하지 않는다 — 맞는 말이다).
//   그런데 **지목**(친구·함께 도착)은 다른 물음이다: *"그 이름의 **사람**이 누구인가"*.
//   여태 둘이 한 함수였고(863줄 주석이 "정본은 findAccount 하나"라고 못박아 두었다), 그래서
//   **게스트는 이름으로 지목될 수 없었다** — 실측: 이름이 아니라 `player_id` 를 그대로 줘도 `no_such_name`.
//   ⇒ 예약 술어는 그대로 두고(게스트 이름이 등록을 막으면 안 된다) **지목 술어를 하나 세운다.**
const stmtGetPersonByName = db.prepare('SELECT * FROM players WHERE player_id = ? OR name = ? LIMIT 1');
function findPerson(name) { return name ? stmtGetPersonByName.get(name, name) : null; }
// ★★[T1068 2026-11-02 · ★재민 11-01 "다른 플레이어의 닉네임이 안 보인다"] **게스트 별명** — 그 이름이 **다른 사람의 것**인가.
//   술어는 있는 둘 그대로(사본 0): 예약(`findAccount` — 계정 이름은 게스트가 못 단다 · 존 `checkUsernameTaken` 과 같은 물음) ·
//   지목(`findPerson` — 사람 이름 · player_id. 게스트 이름도 발급 때 이 술어로 겹침을 피한다 — T208 재시도 루프).
//   자기 행이면 비어 있는 것과 같다(다시 들어온 그 게스트가 같은 별명을 쳤다).
function _t1068NickTaken(nick, selfId) {
  const a = findAccount(nick); if (a && a.player_id !== selfId) return true;
  const p = findPerson(nick); if (p && p.player_id !== selfId) return true;
  return false;
}
const stmtSetGuestName = db.prepare('UPDATE players SET name = ? WHERE player_id = ? AND password_hash IS NULL');   // ★[T1068] 게스트 행만(계정 이름은 승계 · 가입이 짓는다)

// ── ★★[T115] 친구 — 정본 술어 넷. 여기 말고 어디서도 이 표를 해석하지 않는다 ──────
//   ★쌍의 정렬은 **한 자리에서만** 한다(`_pair`). 호출부마다 정렬하면 그게 사본이고,
//     한 곳이라도 안 정렬하면 같은 쌍이 두 행이 된다.
const _pair = (x, y) => (String(x) < String(y) ? [String(x), String(y)] : [String(y), String(x)]);
const stmtFriendRow = db.prepare('SELECT a, b, since FROM friends WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)');
const stmtFriendDel = db.prepare('DELETE FROM friends WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)');
const stmtFriendIns = db.prepare('INSERT INTO friends (a, b, since) VALUES (?, ?, NULL)');
const stmtFriendAccept = db.prepare('INSERT INTO friends (a, b, since) VALUES (?, ?, ?)');
// ★★[T139 2026-09-06] **밀린 친구 요청** — `since IS NULL` 이고 `b` 가 나인 행이 곧 "나를 부른 사람"이다.
//   ⓐ 방향이 있다(T115 표 주석 211줄): `a` 가 부른 쪽, `b` 가 불린 쪽. 그래서 `b = ?` 하나로 족하다.
//   ⓑ **새 컬럼 0** — 이 표에는 시각이 없다(`since` 는 수락 시각이라 요청 중엔 NULL 이다).
//     ⇒ 요청은 **순서를 못 준다**. 길드 부름(`tribe_invites.at`)과 달리 "가장 최근"이 없고,
//       그래서 친구 쪽은 종전대로 **이름을 받아** 고른다(`/친구 <이름>`) — 고르기 문제가 애초에 없다.
const stmtFriendPending = db.prepare(`
  SELECT p.player_id AS id, p.name AS name FROM friends f
  JOIN players p ON p.player_id = f.a
  WHERE f.b = ? AND f.since IS NULL
`);
/** 나를 부른 사람들(아직 수락 전) — `[{id, name}]`. 못 읽으면 빈 배열(막지 않는다). */
function friendPending(playerId) {
  const id = String(playerId || '');
  if (!id) return [];
  try { return stmtFriendPending.all(id) || []; } catch (e) { return []; }
}
const stmtFriendsOf = db.prepare(`
  SELECT p.player_id AS id, p.name AS name FROM friends f
  JOIN players p ON p.player_id = (CASE WHEN f.a = ? THEN f.b ELSE f.a END)
  WHERE (f.a = ? OR f.b = ?) AND f.since IS NOT NULL
`);
/** 그 사람의 친구들 — **수락된 쌍만**. 반환은 `[{id, name}]`. */
function friendsOf(playerId) {
  const id = String(playerId || '');
  if (!id) return [];
  try { return stmtFriendsOf.all(id, id, id) || []; } catch (e) { return []; }
}
/**
 * `/친구 <이름>` 한 번의 뜻은 **상대가 이미 나를 불렀나**에 달렸다:
 *   · 아무것도 없다        ⇒ 요청을 남긴다(`requested`)
 *   · 내가 이미 불렀다      ⇒ 아무 일도 안 한다(`already_requested`)
 *   · **상대가 나를 불렀다** ⇒ 그 행이 곧 수락이다(`accepted`)
 *   · 이미 친구다          ⇒ `already_friends`
 * ⚠명령이 하나인 것은 화면을 아끼려는 게 아니라 **뜻이 하나**여서다: "나는 너와 친구가 되겠다."
 */
function friendRequest(fromId, toId) {
  const A = String(fromId || ''), B = String(toId || '');
  if (!A || !B || A === B) return { ok: false, reason: 'self' };
  const row = stmtFriendRow.get(A, B, B, A);
  if (row && row.since != null) return { ok: true, state: 'already_friends' };
  if (row && row.a === A) return { ok: true, state: 'already_requested' };
  if (row) {                                   // 상대가 먼저 불렀다 ⇒ 수락
    const [x, y] = _pair(A, B);
    stmtFriendDel.run(A, B, B, A);
    stmtFriendAccept.run(x, y, Date.now());
    return { ok: true, state: 'accepted' };
  }
  stmtFriendIns.run(A, B);
  return { ok: true, state: 'requested' };
}
// ── ★★[T128] 길드 초대 — 정본 술어 다섯. 여기 말고 어디서도 이 표를 해석하지 않는다 ──────
const stmtTribeGet = db.prepare('SELECT * FROM tribes WHERE id = ?');
const stmtInvIns = db.prepare('INSERT OR REPLACE INTO tribe_invites (tribe_id, player_id, at) VALUES (?, ?, ?)');
const stmtInvDel = db.prepare('DELETE FROM tribe_invites WHERE tribe_id = ? AND player_id = ?');
const stmtInvDelAll = db.prepare('DELETE FROM tribe_invites WHERE player_id = ?');
const stmtInvOf = db.prepare(`
  SELECT i.tribe_id AS tribe_id, t.name AS name, i.at AS at FROM tribe_invites i
  JOIN tribes t ON t.id = i.tribe_id WHERE i.player_id = ? ORDER BY i.at DESC
`);
const stmtInvHas = db.prepare('SELECT 1 AS x FROM tribe_invites WHERE tribe_id = ? AND player_id = ?');
/** 그 사람에게 온 부름들 — 최근 것이 먼저. */
function invitesOf(playerId) {
  const id = String(playerId || '');
  if (!id) return [];
  try { return stmtInvOf.all(id) || []; } catch (e) { return []; }
}
/** 길드의 문이 잠겼나 — 'invite' 면 부름 없이는 못 든다. 모르는 값은 **열린 것으로 본다**(막지 않는다). */
function tribeClosed(t) { return !!(t && String(t.join_mode || 'open') === 'invite'); }

/** 끊기 — 친구든 아직 요청뿐이든 **그 쌍을 지운다**(방향 무관). */
function friendRemove(aId, bId) {
  const A = String(aId || ''), B = String(bId || '');
  if (!A || !B) return { ok: false };
  const row = stmtFriendRow.get(A, B, B, A);
  stmtFriendDel.run(A, B, B, A);
  return { ok: true, had: !!row, wasFriend: !!(row && row.since != null) };
}
// 승계 — **행을 바꾸지 않는다.** 이름·비밀번호를 얹고 게스트 토큰을 죽인다.
//   토큰 무효화가 핵심이다: 배치 13 의 "비밀번호 생긴 행은 게스트 토큰으로 못 연다" 게이트와
//   **벨트와 멜빵**이다 — 한쪽이 뚫려도 다른 쪽이 막는다.
const stmtPromoteGuest = db.prepare(`
  UPDATE players SET name = ?, password_hash = ?, password_salt = ?, color = ?,
    guest_token = NULL, last_seen = ?,
    home_zone = COALESCE(home_zone, ?), home_x = COALESCE(home_x, ?), home_y = COALESCE(home_y, ?)
  WHERE player_id = ? AND password_hash IS NULL
`);
// 토큰은 **추측 불가**해야 한다 — 게임 로직의 `Math.random` 과 달리 암호학적 난수를 쓴다
// (핸드오프 토큰 `generateToken()` 은 5초짜리 일회용이라 Math.random 로 충분했지만, 이건 영구 신원이다).
function newGuestToken() { return crypto.randomBytes(32).toString('hex'); }
// playerId 는 **`anon_` 접두사를 유지한다.** 코드 전역 28곳이 그 접두사로 "등록 계정이 아니다"를
// 판정하고 있고(길드 생성·거래소 등), 이 배치는 그 정책을 바꾸지 않는다. 바뀌는 건 **접미사가
// 접속을 넘어 같아진다**는 것 하나뿐이다.
function newGuestPlayerId() { return 'anon_' + crypto.randomBytes(9).toString('base64url'); }
// ★[T217] 회전한 **옛 열쇠의 유예** — 표가 아니라 메모리다(새 컬럼 0 · 재시작하면 비는 것이 맞다).
const GUEST_GRACE_MS = Math.max(0, parseInt(process.env.GUEST_TOKEN_GRACE_MS || '600000', 10));   // 10분
const _grace = new Map();   // 옛 토큰 → { pid, at }
function _graceSet(tok, pid) {
  if (!GUEST_GRACE_MS || !tok) return;
  _grace.set(tok, { pid, at: Date.now() });
  if (_grace.size > 5000) { for (const [k, v] of _grace) if (Date.now() - v.at >= GUEST_GRACE_MS) _grace.delete(k); }
}
function _graceGet(tok) {
  const h = _grace.get(tok);
  if (!h) return null;
  if (Date.now() - h.at >= GUEST_GRACE_MS) { _grace.delete(tok); return null; }
  return h.pid;
}

// ═══ ★★[T217 2026-09-13 · P0] 열쇠는 HTTP 로 안 나간다 ══════════════════════
//
// T216 이 실측한 것: `GET /player/<id>` 가 인증 0 으로 `SELECT *` 를 그대로 줬다 —
//   `password_hash` · `password_salt` · **`guest_token`** · `home_x/y` · `last_x/y` · 소지품.
//   그리고 네 걸음(벗 이름 → id → 토큰 → `/guest` → ws)이 **전부 200** 으로 게스트 신원 탈취가 됐다.
//   배치 13 이 *"게스트 토큰은 열쇠라 CORS 열린 곳으로 절대 보내지 않는다"* 고 못박은 그 값이다.
//
// ★규약 — **문이 둘이다.**
//   · 바깥 문(브라우저)  : `projectPublic()` 만 나간다. 열쇠·좌표·소지품은 **어떤 응답에도 안 실린다.**
//   · 안 문(존 ↔ central): 행 전체와 쓰기. `CENTRAL_SECRET` 을 아는 쪽만 지난다.
//
// ⚠**비밀이 없으면 어떻게 하나** — 쓰기를 통째로 막으면 **저장이 끊긴다**(그게 더 큰 사고다).
//   그래서 비밀이 안 잡혀 있으면 **사설/되돌이 주소에서 온 요청만** 안 문으로 본다.
//   ⚠되돌이만으로는 **안 된다**(실측 근거): 배포는 docker 두 통이고(`redeploy-hanbando.sh` — central
//     `-p 3010:3010`, 존은 `CENTRAL_HOST` 로 호스트를 친다) ⇒ 존→central 의 출발지는 **브리지 사설 IP**
//     (172.17.x)다. 되돌이만 열면 **라이브의 저장 경로가 그 자리에서 끊긴다.**
//   ⚠`x-forwarded-for` 가 붙어 있으면 판단을 **취소**한다 — 리버스 프록시 뒤에서는 바깥이 사설로 보인다.
//   ⇒ 지금 배포는 **설정 없이 그대로 돈다**(존은 사설, 브라우저는 공인 주소).
//     한 기계 안에 남이 같이 사는 판이면 `CENTRAL_SECRET` 을 양쪽에 넣어라(부팅 때 경고를 찍는다).
//   ★★[T225 2026-09-13] 판정은 **`server/internal-door.js` 하나**로 옮겼다 — 존의 관측창 여덟도
//     같은 규칙을 써야 하는데(T225), 규칙을 두 파일에 적으면 그게 사본이고 한쪽이 느슨해지는 날
//     그게 다음 구멍이다. 규칙의 본문·근거는 그 파일 머리에 있다.
const { isInternal, denyOutside, SECRET_SET } = require('./internal-door');
// ★[T245] 길드 명부의 **바깥 투영** — `projectPublic`(사람)의 길드판이다. 투영 정본은 이 파일 안에 모은다.
//   ⚠칸을 늘리려면 `public/client/50-i-panel.js` 가 실제로 그리는지 먼저 보라 — 안 그리면 안 준다.
const projectTribe = (t) => ({
  id: t.id, name: t.name, member_count: t.member_count,
  vp: t.vp, is_npc: t.is_npc, behavior_tier: t.behavior_tier,
});
//   ★CORS — 로비는 central 이 **직접 서빙한다**(아래 정적 파일 분기) ⇒ 같은 오리진이라 `*` 가 필요 없다.
//     존의 문(`/startinfo` 등)은 다른 호스트라 CORS 가 필요하지만 그건 **존이 제 응답에** 붙인다.
//     ⇒ 기본은 **헤더 없음**. 페이지를 다른 오리진에서 서빙하는 판만 `CENTRAL_CORS` 로 연다.
const CENTRAL_CORS = String(process.env.CENTRAL_CORS || '').trim();
/** 바깥 문이 볼 수 있는 칸 — **로비가 실제로 읽는 것만**(§0-ⓐ: `last_zone`·`home_zone` 둘뿐이다). */
function projectPublic(p) {
  if (!p) return null;
  return { player_id: p.player_id, name: p.name, color: p.color, last_zone: p.last_zone, home_zone: p.home_zone };
}

// === HTTP 유틸 ===
function jsonResp(res, status, obj) {
  const h = { 'Content-Type': 'application/json' };
  if (CENTRAL_CORS) {
    h['Access-Control-Allow-Origin'] = CENTRAL_CORS;
    h['Access-Control-Allow-Headers'] = 'Content-Type';
    h['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
  }
  res.writeHead(status, h);
  res.end(JSON.stringify(obj));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', () => {
      try { resolve(body ? JSON.parse(body) : {}); }
      catch (e) { reject(e); }
    });
  });
}

// === Phase 14.2 — 길드 벌점 lazy 감쇠 ===
// 멤버 합산 X. 길드 row의 독립 컬럼. 시간으로만 감쇠 — 멤버 입출입과 무관.
// 설계 §4.2: 탈퇴/추방으로 세탁 불가. 신규는 N일 미반영 (TODO).
const GUILD_VP_MAX = 200;          // 길드 명성 상한
const GUILD_VP_DECAY_PER_HR = 5;   // 시간당 -5 자동 감쇠 (40시간이면 200→0)
function computeGuildVp(stored, updatedAt, now = Date.now()) {
  const v = Number(stored) || 0;
  const t = Number(updatedAt) || now;
  const hrs = Math.max(0, (now - t) / 3_600_000);
  return Math.max(0, v - GUILD_VP_DECAY_PER_HR * hrs);
}
// 명성 → 약탈률 다이얼 (설계 §5.2)
//  vp < 30  : 청정 — loot 20%, damage 30%, 침략자 +대량 벌점
//  vp < 80  : 보통 — loot 50%, damage 60%, 침략자 +소량
//  vp ≥ 80  : 악성 — loot 80%, damage 100%, 침략자 면제 + 현상금
function warDialFromGuildVp(vp) {
  if (vp < 30) return { tier: 'clean',  lootRate: 0.20, damageRate: 0.30, aggressorVpGain: 40, occupyAllowed: false };
  if (vp < 80) return { tier: 'normal', lootRate: 0.50, damageRate: 0.60, aggressorVpGain: 10, occupyAllowed: false };
  return            { tier: 'evil',   lootRate: 0.80, damageRate: 1.00, aggressorVpGain: 0,  occupyAllowed: true };
}

// === 거래소 ===
const orders = new Map();
let nextOrderId = 1;
function validateItem(s) { return s === 'wood' || s === 'stone'; }

function matchOrUpload(newOrder) {
  const oppositeSide = newOrder.side === 'sell' ? 'buy' : 'sell';
  let remaining = newOrder.amount;
  const matches = [];
  for (const o of orders.values()) {
    if (remaining <= 0) break;
    if (o.side !== oppositeSide) continue;
    if (o.item !== newOrder.item) continue;
    if (o.price_item !== newOrder.price_item) continue;
    if (o.price_amount !== newOrder.price_amount) continue;
    if (o.player_id === newOrder.player_id) continue;
    const matchAmount = Math.min(remaining, o.amount);
    matches.push({ counter: o, amount: matchAmount });
    remaining -= matchAmount;
  }
  for (const m of matches) {
    settle(newOrder, m.counter, m.amount);
    m.counter.amount -= m.amount;
    if (m.counter.amount <= 0) orders.delete(m.counter.id);
  }
  if (remaining > 0) {
    newOrder.amount = remaining;
    orders.set(newOrder.id, newOrder);
  }
  return { matched: newOrder.amount === 0 ? 'full' : (matches.length > 0 ? 'partial' : 'none'), remaining };
}

function settle(newOrder, counter, amount) {
  const sellOrder = newOrder.side === 'sell' ? newOrder : counter;
  const buyOrder  = newOrder.side === 'buy'  ? newOrder : counter;
  const item = sellOrder.item;
  const totalPrice = buyOrder.price_amount * amount;
  const priceItem = buyOrder.price_item;
  const seller = stmtGetPlayer.get(sellOrder.player_id);
  const buyer  = stmtGetPlayer.get(buyOrder.player_id);
  if (seller) {
    const w = seller.wood, s = seller.stone;
    const inv = { wood: w, stone: s };
    inv[priceItem] = (inv[priceItem] || 0) + totalPrice;
    db.prepare('UPDATE players SET wood=?, stone=?, last_seen=? WHERE player_id=?')
      .run(inv.wood, inv.stone, Date.now(), seller.player_id);
  }
  if (buyer) {
    const inv = { wood: buyer.wood, stone: buyer.stone };
    inv[item] = (inv[item] || 0) + amount;
    db.prepare('UPDATE players SET wood=?, stone=?, last_seen=? WHERE player_id=?')
      .run(inv.wood, inv.stone, Date.now(), buyer.player_id);
  }
  console.log(`[central] 체결: ${sellOrder.player_id} → ${buyOrder.player_id} | ${item} ${amount}개 ↔ ${priceItem} ${totalPrice}`);
}

// === HTTP 핸들러 ===
const server = http.createServer(async (req, res) => {
  // CORS preflight — ★[T217] 근거는 `CENTRAL_CORS` 하나(기본 닫힘 · 위 주석)
  if (req.method === 'OPTIONS') {
    if (!CENTRAL_CORS) { res.writeHead(204); return res.end(); }
    res.writeHead(204, {
      'Access-Control-Allow-Origin': CENTRAL_CORS,
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    });
    return res.end();
  }
  try {
    // 헬스
    if (req.url === '/health' && req.method === 'GET') {
      return jsonResp(res, 200, {
        ok: true,
        orders: orders.size,
        players: stmtCountPlayers.get().cnt,
        uptime: process.uptime(),
      });
    }
    // === Economy: 전체 마을 상태 ===
    // ★[배치 17 ③] v1 프로토 시뮬 지연 시작 훅 — 소비처가 실제로 나타나는 지점이 이 셋뿐이다
    //   (/economy/villages · /economy/prices · /economy/prices/<마을>). canadia 경로는 아래 별도.
    if (req.url === '/economy/villages' || req.url === '/economy/prices' || req.url.startsWith('/economy/prices/')) ensureProtoEcon(`요청 ${req.url}`);
    if (req.url === '/economy/villages' && req.method === 'GET') {
      return jsonResp(res, 200, economy.serializeWorld(economyWorld));
    }
    // === Economy: 특정 마을의 가격표 ===
    if (req.url.startsWith('/economy/prices/') && req.method === 'GET') {
      const name = decodeURIComponent(req.url.slice('/economy/prices/'.length));
      const v = economyWorld.villages.find(x => x.name === name);
      if (!v) return jsonResp(res, 404, { error: 'village not found' });
      return jsonResp(res, 200, {
        village: name,
        coord: v.coord,
        pop: v.npcs.length,
        guild: { taxRate: v.guild.taxRate },
        prices: economy.computeVillagePrices(v),
      });
    }
    // === Phase 4a: Canadia 전용 마을 데이터 — zone canadia 서버가 fetch ===
    // ★[배치 15 ④] 지연 시작 훅 — 캐나디아 소비처가 실제로 나타나는 유일한 지점이 여기 4개다.
    //   (경로가 4개라 문자열 하나로 묶어 검사한다 — 새 캐나디아 엔드포인트가 생기면 여기 접두사에 걸린다.)
    if (req.url.startsWith('/economy/canadia/')) ensureCanadiaEcon(`요청 ${req.url}`);
    if (req.url === '/economy/canadia/villages' && req.method === 'GET') {
      return jsonResp(res, 200, economy.serializeWorld(canadiaWorld));
    }
    if (req.url === '/economy/canadia/prices' && req.method === 'GET') {
      const out = canadiaWorld.villages.map(v => ({
        name: v.name,
        coord: v.coord,
        pop: v.npcs.length,
        guild: { taxRate: v.guild.taxRate },
        prices: economyV2.computeShadowPrices(v),  // Phase 4d-13: v2 shadow price
        storage: v.storage,
        treasury: v.treasury,
      }));
      return jsonResp(res, 200, { day: canadiaWorld.day, villages: out });
    }
    // Phase 4d-3: 최근 거래 로그 (캐러밴 도착 시 기록됨)
    if (req.url === '/economy/canadia/tradelog' && req.method === 'GET') {
      const log = canadiaWorld.tradeLog || [];
      const recent = log.slice(-30).reverse(); // 최신 30개
      return jsonResp(res, 200, { day: canadiaWorld.day, trades: recent });
    }
    // Phase 4d-3: 캐러밴 위치 (이동 중인 행상) — 좌표 보간해서 반환
    if (req.url === '/economy/canadia/caravans' && req.method === 'GET') {
      const day = canadiaWorld.day;
      const out = (canadiaWorld.caravans || []).map(c => {
        let from, to, denom, num;
        if (c.state === 'outbound') {
          from = c.from.coord; to = c.to.coord;
          denom = Math.max(1, c.arriveDay - c.departDay);
          num = day - c.departDay;
        } else { // 'inbound' = 귀환
          from = c.to.coord; to = c.from.coord;
          denom = Math.max(1, c.returnArriveDay - c.arriveDay);
          num = day - c.arriveDay;
        }
        const t = Math.max(0, Math.min(1, num / denom));
        // Phase 4d-14c: 모든 caravan 같은 속도 500 px/sec. 시뮬 시간 = 거리/500.
        //   시뮬·NPC 정확 동기화 (시뮬 1초=1day = NPC 500px 이동).
        const npcSpeed = 500;
        return {
          id: c.id,
          x: from.x + (to.x - from.x) * t,
          y: from.y + (to.y - from.y) * t,
          from: c.from.name, to: c.to.name,
          escort: c.escort,
          giveRes: c.giveRes, wantRes: c.wantRes || c.returnRes || null,
          state: c.state,
          fromX: from.x, fromY: from.y,
          toX: to.x, toY: to.y,
          departDay: c.state === 'outbound' ? c.departDay : c.arriveDay,
          arriveDay: c.state === 'outbound' ? c.arriveDay : c.returnArriveDay,
          currentDay: day,
          npcSpeed,        // Phase 4d-14b: NPC가 사용할 속도 (px/sec)
          npcName: c.npcName || null,
          npcJob: c.npcJob || null,
          rerouted: c._rerouted || 0,
          abandoned: !!c._abandoned,
        };
      });
      return jsonResp(res, 200, { day, caravans: out });
    }
    // === Economy: 모든 마을 가격 (시세 비교용) ===
    if (req.url === '/economy/prices' && req.method === 'GET') {
      const out = economyWorld.villages.map(v => ({
        name: v.name,
        coord: v.coord,
        pop: v.npcs.length,
        guild: { taxRate: v.guild.taxRate },
        prices: economy.computeVillagePrices(v),
      }));
      return jsonResp(res, 200, { day: economyWorld.day, villages: out });
    }
    // === 클라용: zone 목록 ===
    // dispatcher 역할도 겸함. 클라가 시작할 때 호출.
    if (req.url === '/zones' && req.method === 'GET') {
      const zones = publicZoneMap(PUBLIC_HOST);
      // 각 zone에 인구/cap 정보 첨부 (캐시된 값)
      for (const [zid, z] of Object.entries(zones)) {
        const pop = zonePopulation[zid];
        if (pop) {
          z.population = pop.humans;
          z.cap = pop.cap;
          z.full = pop.humans >= pop.cap;
        } else {
          z.population = null; // 아직 fetch 안 됨
          z.cap = null;
          z.full = false;
        }
        if (T1130_HOSTED_SET) z.hosted = T1130_HOSTED_SET.has(zid);   // ★[T1130] 실제 호스트가 선 존(아래 `T1130_HOSTED_SET`) — 모르면(null) 칸 0 = 종전 바이트
      }
      return jsonResp(res, 200, {
        zones,
        central: `${PUBLIC_HOST}:${PORT}`,
        ...(process.env.T937_GT_PREWARM !== '0' ? { gtPrewarm: true } : {}),   // [T937 · ★T948 켬 기본 — PM 10-27] 클라가 **로비에서** 지면 굽기의 한 번짜리 준비 둘(맨땅 마스크 `_gtMask` · 풀 잎 가르기 `_grassSplit`)을 미리 한다(첫 그림에서 뺀다 · 00-const `_gtPrewarm`) · 되돌림 `T937_GT_PREWARM=0` 이면 칸이 없다(옛 /zones · 첫 타일이 한다) · ★welcome 이 아니라 /zones 인 까닭: 로비는 welcome 전이다
        ...(process.env.T962_VIL_SLICE !== '0' ? { vilSlice: true } : {}),   // [T962 · ★T982 켬 기본 — PM 10-28] 클라가 로비의 마을 그림 굽기를 판당 8ms 로 나눠 돈다(20-r2 `_bakeVilArtSliced` · 화소 같음) · 되돌림 `T962_VIL_SLICE=0` 이면 칸이 없다(한 판에 다 — 종전 꼴 · 때는 /zones 뒤) · /zones 인 까닭: T937 과 같다(로비는 welcome 전)
        ...(process.env.T991_GT_SLICE !== '0' ? { gtSlice: true } : {}),
        ...(process.env.T1123_LOBBY_LAZY !== '0' ? { lobbyLazy: true } : {}),   // [T1123 · 켬 기본 후보] 클라가 게임 그림(나무 · 산 · 자연물 · 지면 · 아이콘 · terrain.json)을 로비가 다 뜬 뒤(또는 「나루터로 간다」 뒤) 낮은 차례로 받는다(00-const `_gsrc` · `_gfetch` · `_gimgOpen`) · 되돌림 `T1123_LOBBY_LAZY=0` 이면 칸이 없다(/zones 받는 즉시 다 받는다 — 종전 꼴 · 때만 /zones 뒤)
        ...(GimgMap.on() ? GimgMap.field() : {}),   // [T1131 · 켬 기본 후보] 게임 그림 매니페스트 주소(`/gimg-map.json?v=<표 sha1 앞 10자>` · immutable) — 클라 문(00-const `_gimgCfg`)이 표를 받은 뒤에 열린다 · 표대로 png 대신 같은 화소 webp 쌍둥이 · 주소마다 `?v=<내용 sha1 앞 10자>`(둘째 방문 왕복 0) · 되돌림 `T1131_WEBP=0` 이면 칸이 없다(종전 png 주소 · 해시 없음 — T1123 그대로)
        ...(process.env.T1024_FIRST_WAIT !== '0' ? { firstWait: true } : {}),
        ...(T2101_FAST_POLL ? { fastPoll: true } : {}),   // [T2101 · 켬 기본] 들어갈 존이 하나도 없으면 로비가 `/zones` 를 1초마다 다시 묻는다(30-n-net) — 끔 = 칸 0 = 종전 15초   // [T1024 · 켬 기본 — PM 10-31] 클라 첫 재시도도 백오프 간격(확정 오류 15초 · 아니면 1초부터 지수)을 기다린다(33-m-conn `ensurePrimaryConnection`) · 되돌림 `T1024_FIRST_WAIT=0` 이면 칸이 없다(종전 — 첫 재시도는 곧바로)   // [T991 · ★T1003 켬 기본 — PM 10-30] 로비 지면 데우기 둘(`gtPrewarm`)을 판당 8ms 로 쪼갠다(00-const `_gtPrewarmSliced` · 생성기 `_gtMaskGen` · `_grassSplitGen` · 값 같음) · 되돌림 `T991_GT_SLICE=0` 이면 칸이 없다(T991 앞 /zones · 둘을 한 판씩)
        handoffCommit: HANDOFF_COMMIT,   // ★[T604 추신3] 핸드오프 겹침 띠(px) — 클라 해안 평행이동의 경계 앞 바다 지킴이 읽는다(서버 chunk.js 와 같은 수 · 박힌 수 0)
      });
    }
    // === 인증 ===
    // POST /auth { username, password, color }
    // → { ok: true, player: {...} }  또는 { ok: false, reason }
    if (req.url === '/auth' && req.method === 'POST') {
      const data = await readBody(req);
      const username = (data.username || '').trim().slice(0, 16);
      const password = data.password || '';
      const color = (typeof data.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(data.color)) ? data.color : '#5a9ae0';
      if (!username || !password) return jsonResp(res, 400, { ok: false, reason: 'missing_credentials' });

      // 14.42-a: 신규 가입 시 home_zone과 home_x/home_y 받아서 저장.
      // 기존 계정은 home_zone 무시 (이미 정해진 home 유지).
      const homeZone = (typeof data.home_zone === 'string' && data.home_zone.length <= 32) ? data.home_zone : null;
      const homeX = (typeof data.home_x === 'number') ? data.home_x : null;
      const homeY = (typeof data.home_y === 'number') ? data.home_y : null;

      // ★[2026-08-03g 배치 14 ①] 승계된 계정은 `player_id ≠ name` 이라 PK 조회로는 못 찾는다.
      //   ⇒ 정본 술어(`findAccount`)로 찾고, 못 찾으면 종전대로 PK 행(비밀번호 없는 예약 행)을 본다.
      const existing = findAccount(username) || stmtGetPlayer.get(username);
      if (existing) {
        if (!existing.password_hash) return jsonResp(res, 200, { ok: false, reason: 'username_taken' });
        if (!verifyPassword(password, existing.password_hash, existing.password_salt))
          return jsonResp(res, 200, { ok: false, reason: 'wrong_password' });
        // 14.42-a 마이그레이션: 기존 계정인데 home_zone 없으면 last_zone 기반으로 자동 할당
        if (!existing.home_zone && existing.last_zone) {
          db.prepare('UPDATE players SET home_zone=?, home_x=?, home_y=? WHERE player_id=?')
            .run(existing.last_zone, existing.last_x, existing.last_y, existing.player_id);
          existing.home_zone = existing.last_zone;
          existing.home_x = existing.last_x;
          existing.home_y = existing.last_y;
          console.log(`[central] 마이그레이션: ${existing.player_id} home = ${existing.last_zone}`);
        }
        return jsonResp(res, 200, { ok: true, player: existing, isNew: false });
      }
      // 신규 등록 — home_zone 필수
      if (!homeZone || homeX === null || homeY === null) {
        return jsonResp(res, 200, { ok: false, reason: 'missing_home_zone' });
      }
      const { hash, salt } = hashPassword(password);
      const now = Date.now();
      try {
        stmtInsertPlayer.run(username, username, color, hash, salt, now, now);
        // 신규 가입자에게 home + last_zone 동시 세팅 — 첫 입장은 home에서.
        db.prepare('UPDATE players SET home_zone=?, home_x=?, home_y=?, last_zone=?, last_x=?, last_y=? WHERE player_id=?')
          .run(homeZone, homeX, homeY, homeZone, homeX, homeY, username);
      } catch (e) {
        return jsonResp(res, 200, { ok: false, reason: 'username_taken' });
      }
      const created = stmtGetPlayer.get(username);
      console.log(`[central] 신규 가입: ${username}  home=${homeZone} (${Math.round(homeX)},${Math.round(homeY)})`);
      return jsonResp(res, 200, { ok: true, player: created, isNew: true });
    }
    // ★★[2026-08-03f 배치 13] === 게스트 영속 신원 ===
    // POST /guest { token? } → { ok, player_id, token, isNew }
    //   · 토큰을 주면 그 게스트의 **같은 playerId** 를 돌려준다(재접속 = 같은 사람).
    //   · 없거나 못 찾으면 새로 발급한다(첫 접속 · 브라우저 청소 · 토큰 위조).
    //   ⚠응답의 `token` 은 **zone → 클라로만** 흐른다. 로그에 절대 찍지 않는다.
    //   ⚠이 경로는 비밀번호를 만들지 않는다 — 계정 체계가 아니라 **신원의 영속화**다.
    if (req.url === '/guest' && req.method === 'POST') {
      const data = await readBody(req);
      const tok = (typeof data.token === 'string' && /^[0-9a-f]{64}$/.test(data.token)) ? data.token : null;
      const now = Date.now();
      // ★★[T1068] `name` — 로비 이름칸의 별명(존이 손잡이 `T1068_GUEST_NICK` 켬에서만 싣는다). 다듬기는 `/auth` 의 이름 그대로(trim · 16자).
      //   그 이름이 남의 것이면 **아무것도 안 바꾸고**(열쇠 회전 · 발급 0) `username_taken` — 존이 남의 계정 이름과 같은 거절로 돌려준다.
      //   없으면 이 문은 종전 글자 그대로다(별명 칸이 비면 아래 갈래가 하나도 안 돈다).
      const nick = (typeof data.name === 'string') ? data.name.trim().slice(0, 16) : '';
      if (tok) {
        //   ★[T217] 행에 없으면 **유예 중인 옛 열쇠**인지 본다(위 회전 주석).
        let row = stmtGetByGuestToken.get(tok);
        if (!row) { const gid = _graceGet(tok); if (gid) row = stmtGetPlayer.get(gid); }
        //   ★등록 계정으로 승격된 행(비밀번호가 생긴 행)은 이 경로로 되돌려주지 않는다 —
        //     게스트 토큰이 등록 계정의 열쇠가 되면 그게 곧 계정 탈취다.
        if (row && !row.password_hash) {
          if (nick && _t1068NickTaken(nick, row.player_id)) return jsonResp(res, 200, { ok: false, reason: 'username_taken' });   // ★[T1068] 열쇠를 갈기 전에(부작용 0)
          //   ★★[T217 2026-09-13 · #27 판정] **열쇠를 쓸 때마다 갈아 끼운다(회전).**
          //     T216 이 잰 사슬로 이미 새어 나갔을 수 있는 토큰이 지금도 유효하다 — 문을 닫는 것만으로는
          //     **이미 나간 열쇠**가 안 죽는다. 그래서 제 주인이 다음에 들어올 때 새 토큰을 주고 옛것을 버린다.
          //     ⇒ 훔친 쪽이 먼저 쓰지 않는 한, 주인의 다음 접속 한 번으로 그 열쇠가 죽는다.
          //   ⚠값: **한 신원을 두 브라우저에서 쓰던 사람은 한쪽을 잃는다**(옛 토큰이 죽으므로 새 게스트가 된다).
          //     게스트를 두 창에서 쓰는 것은 원래 규약에 없고(신원 하나 = 브라우저 하나 · localStorage),
          //     열쇠가 이미 샜을 수 있는 지금은 **죽이는 쪽이 맞다**. 되돌리려면 `GUEST_TOKEN_ROTATE=0`.
          //   ⚠새 토큰은 **응답으로만** 나간다(zone → welcome → 클라 localStorage) — 로그에 안 찍는다.
          let _tok = tok;
          if (String(process.env.GUEST_TOKEN_ROTATE || '1') !== '0') {
            for (let k = 0; k < 4; k++) {
              const nt = newGuestToken();
              try {
                db.prepare('UPDATE players SET guest_token = ? WHERE player_id = ?').run(nt, row.player_id);
                //   ★★옛 열쇠를 **바로 죽이지 않는다** — `GUEST_TOKEN_GRACE_MS` 동안만 메모리에 들고 있는다.
                //     이유(실측 근거): 존은 접속 경로 **앞쪽**에서 `/guest` 를 부르고 새 토큰은 **welcome** 으로
                //     클라에 간다. 그 사이에 접속이 깨지면(`_connFailPoint` 가 재는 그 자리들) 클라는 새 토큰을
                //     **못 받은 채** 옛것으로 다시 붙는다 ⇒ 유예가 없으면 그 사람은 **제 마을을 잃는다.**
                //     유예가 있으면 재접속이 같은 신원으로 붙고, 훔친 열쇠는 **몇 분 뒤 죽는다.**
                //   ⚠표가 아니라 **메모리**다(새 컬럼 0). central 이 재시작하면 유예는 사라진다 —
                //     그때 살아 있는 열쇠는 행에 있는 새것 하나뿐이고, 그게 안전한 쪽이다.
                //   ⚠유예는 **둘 다** 건다: 이번에 제시된 열쇠와, 행에 들어 있던 **직전 열쇠**.
                //     둘이 다를 수 있다(유예로 들어온 판) — 행의 것을 안 걸면 그걸 들고 있던
                //     **멀쩡한 클라**가 조용히 신원을 잃는다(하네스 ⑤f3 이 이 자리를 잡았다).
                _graceSet(tok, row.player_id);
                _graceSet(row.guest_token, row.player_id);
                _tok = nt; break;
              }
              catch (e) { /* 유니크 충돌 — 다시 뽑는다 */ }
            }
          }
          try { stmtTouchGuest.run(now, row.player_id); } catch (e) {}
          if (nick && nick !== row.name) { try { stmtSetGuestName.run(nick, row.player_id); row = stmtGetPlayer.get(row.player_id) || row; } catch (e) {} }   // ★[T1068] 별명이 그 게스트의 이름이 된다(다시 들어와 다른 별명을 쳐도 비어 있으면 바뀐다)
          // ★[2026-08-03g 배치 14 ②] **행 전체**를 준다 — zone 이 등록 계정과 같은 경로로 몸(인벤·좌표·
          //   도구·숙련)을 복원한다. 게스트 전용 저장 경로를 새로 만들지 않기 위한 최소 변경.
          return jsonResp(res, 200, { ok: true, player_id: row.player_id, token: _tok, isNew: false, player: { ...row, guest_token: _tok } });
        }
      }
      // 새 게스트 — playerId 와 토큰을 함께 만든다. 충돌은 사실상 없지만 유니크 제약이 있으니 재시도한다.
      if (nick && _t1068NickTaken(nick, null)) return jsonResp(res, 200, { ok: false, reason: 'username_taken' });   // ★[T1068] 발급 전에(부작용 0)
      for (let i = 0; i < 4; i++) {
        const pid = newGuestPlayerId(), t = newGuestToken();
        // ★★[T208 2026-09-12] **이름은 여기서 한 번만 지어진다.** 여태 전원이 `여행자` 였고,
        //   그래서 `/친구 <이름>` 이 게스트를 못 가리켰다(둘이 같은 이름이면 지목이 성립하지 않는다).
        //   식별자는 **있는 것**을 쓴다 — `player_id`(`anon_` + base64url 12자)의 꼬리 넷.
        //   유일성도 **있는 것**이 지킨다: 이 `for` 는 원래 pid 유니크 충돌 때문에 도는 재시도 루프다.
        //   이름이 겹치면 같은 자리에서 다시 뽑는다 ⇒ 충돌 확률은 새 규약 없이 사실상 0(보고 §0-ⓑ).
        const gname = nick || `여행자${pid.slice(-4)}`;   // ★[T1068] 별명이 있으면 그 이름(바로 위에서 비어 있음을 봤다)
        if (!nick && findPerson(gname)) continue;
        try {
          stmtInsertGuest.run(pid, gname, '#5a9ae0', t, now, now);
          console.log(`[central] 게스트 신원 발급: ${pid}`);   // ★playerId 만 — 토큰은 절대 안 찍는다
          return jsonResp(res, 200, { ok: true, player_id: pid, token: t, isNew: true, player: stmtGetPlayer.get(pid) });
        } catch (e) { /* 충돌 — 다시 뽑는다 */ }
      }
      return jsonResp(res, 200, { ok: false, reason: 'guest_mint_failed' });
    }
    // ★★[2026-08-03g 배치 14 ①] === 게스트 → 등록 계정 **승계** ===
    // POST /promote { token, username, password, color?, home_zone?, home_x?, home_y? }
    //   → { ok, player } · { ok:false, reason }
    //
    //   **행을 갈아치우지 않는다.** 기존 `anon_…` 행에 이름·비밀번호를 얹을 뿐이다.
    //   playerId 가 그대로여야 사유지·건물·노·마을 `founder` 가 **그대로 내 것**이기 때문이다
    //   (종전엔 등록하는 순간 새 playerId 로 태어나 배치 13 이 지킨 소유를 통째로 잃었다).
    //
    //   ★거절 사유를 둘로 가른다 — 이게 이 경로의 안전핀이다:
    //     · `username_taken` — 그 이름이 **남의 계정**이다(비밀번호가 안 맞는다) ⇒ zone 이 막는다
    //     · `not_promotable` — 승계할 게 아니다(토큰 무효/이미 계정/그 이름이 **내 기존 계정**)
    //                          ⇒ zone 이 **막지 않고** 평소 로그인으로 흘린다
    //     후자가 없으면, 옛 게스트 토큰이 남아 있는 브라우저에서 기존 계정으로 로그인할 때
    //     "이름 중복"으로 **제 계정에 못 들어가는** 사고가 난다.
    if (req.url === '/promote' && req.method === 'POST') {
      const data = await readBody(req);
      const tok = (typeof data.token === 'string' && /^[0-9a-f]{64}$/.test(data.token)) ? data.token : null;
      const username = (data.username || '').trim().slice(0, 16);
      const password = data.password || '';
      if (!tok || !username || !password) return jsonResp(res, 200, { ok: false, reason: 'not_promotable' });
      //   ★[T217] 회전한 **옛 열쇠도 유예 안이면 받는다** — `/guest` 와 같은 이유이고, 여기서 안 받으면
      //     회전 직후 승계하려던 사람이 `not_promotable` 을 맞는다(`e2e-friends ⑧i` 가 이 자리를 잡았다).
      let row = stmtGetByGuestToken.get(tok);
      if (!row) { const gid = _graceGet(tok); if (gid) row = stmtGetPlayer.get(gid); }
      if (!row || row.password_hash) return jsonResp(res, 200, { ok: false, reason: 'not_promotable' });
      const acct = findAccount(username);
      if (acct) {
        // 그 이름이 이미 계정이다 — 비밀번호가 맞으면 **본인의 기존 계정**이니 평소 로그인으로 보낸다.
        if (verifyPassword(password, acct.password_hash, acct.password_salt)) return jsonResp(res, 200, { ok: false, reason: 'not_promotable' });
        return jsonResp(res, 200, { ok: false, reason: 'username_taken' });
      }
      const color = (typeof data.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(data.color)) ? data.color : (row.color || '#5a9ae0');
      const homeZone = (typeof data.home_zone === 'string' && data.home_zone.length <= 32) ? data.home_zone : null;
      const homeX = (typeof data.home_x === 'number') ? data.home_x : null;
      const homeY = (typeof data.home_y === 'number') ? data.home_y : null;
      const { hash, salt } = hashPassword(password);
      try {
        const r = stmtPromoteGuest.run(username, hash, salt, color, Date.now(), homeZone, homeX, homeY, row.player_id);
        if (!r.changes) return jsonResp(res, 200, { ok: false, reason: 'not_promotable' });
      } catch (e) {
        // 유니크 인덱스 충돌 = 그 이름이 방금 다른 사람에게 넘어갔다
        return jsonResp(res, 200, { ok: false, reason: 'username_taken' });
      }
      const after = stmtGetPlayer.get(row.player_id);
      console.log(`[central] 게스트 승계: ${row.player_id} → "${username}" (playerId 불변 — 소유 유지)`);
      return jsonResp(res, 200, { ok: true, player: after });
    }
    // === 게스트 username 검증 ===
    // POST /check_username { username } → { taken: bool }
    // ★★[T363 2026-09-23 · 재민 결정 #48 ⓑ] **이름 존재를 아무에게나 알려주던 문을 닫는다.**
    //   T310 §4 가 회부한 그 문이다: 비밀 0 · 열쇠 0 으로 *"이 이름이 등록돼 있나"* 를 셀 수 있었다.
    //   ★**지우지는 못했다 — 부르는 쪽이 클라만이 아니었다.** 실측(§0-ⓐ):
    //     `zone.js:4191` 게스트 갈래가 *"게스트가 남의 등록 이름을 달고 들어오나"* 를 이 문으로 막는다.
    //     그 물음의 술어는 `findAccount`(= `player_id = ? OR name = ?` **AND 비밀번호 있음`)이고,
    //     **다른 어떤 문도 그 술어를 안 쓴다** — `GET /player/` 는 PK 조회라 **승계된 계정을 놓친다**
    //     (배치 14 ① 이 고친 바로 그 결함의 거울). 지우면 게스트가 승계 계정의 이름을 달 수 있다.
    //   ⇒ **문은 남기고 바깥만 닫는다.** 라우트 수는 62 그대로고, 갈래가 `공개` → `안문` 으로 간다.
    //     클라는 이 문을 더 부르지 않는다(로비는 제출 때 `/auth` 응답으로 안다 — `30-n-net.js`).
    //   ⚠**남은 구멍은 따로 있다**(보고 §4): `GET /player/<이름>` 이 없는 이름에 404, 있는 이름에 200 이라
    //     그 자체로 같은 답을 준다. 그건 투영 문의 **존재 여부**라 이 카드의 범위 밖이다 — 회부.
    if (req.url === '/check_username' && req.method === 'POST') {
      if (!isInternal(req)) return denyOutside(res);   // ★[T363] 안 문 — 부르는 쪽은 존뿐이다
      const { username } = await readBody(req);
      const u = (username || '').trim();
      // ★[2026-08-03g 배치 14 ①] 승계된 계정은 이름이 `name` 에만 있다 — PK 조회만 하면
      //   그 이름을 **비어 있는 것으로 오판**해 중복 등록을 허용하게 된다. 정본 술어로 본다.
      return jsonResp(res, 200, { taken: !!findAccount(u) });
    }
    // === ★[T115] 친구 — 요청·끊기·목록 ===
    //   ⚠이름으로 사람을 찾는 정본은 `findPerson` 하나다(승계된 계정도 게스트도 그 함수가 안다).
    //     여기서 `players.name` 을 직접 조회하면 그게 사본이고, 승계 계정에서 조용히 어긋난다.
    //   ★★[T208] 여기 셋(`/friend/req`·`/friend/del`·`/friends/?by=name`)은 **지목**이라 `findPerson` 이다.
    //     `findAccount`(예약 술어)를 쓰던 동안 게스트는 이름으로도 id 로도 찾히지 않았다 — 실측.
    if (req.url === '/friend/req' && req.method === 'POST') {
      //   ★★[T245] 안 문 — **부르는 쪽은 존뿐**이다(클라 0). 본문의 `player_id` 를 그대로 믿어서,
      //     바깥에서 **남의 이름으로 벗을 청할 수 있었다**(실측 200 · 보고 §0-ⓐ). 문법은 T235 의 다섯과 같다.
      if (!isInternal(req)) return denyOutside(res);
      const { player_id: pid, name } = await readBody(req);
      const me = stmtGetPlayer.get(String(pid || ''));
      if (!me) return jsonResp(res, 404, { ok: false, reason: 'no_self' });
      const other = findPerson(String(name || '').trim());
      if (!other) return jsonResp(res, 200, { ok: false, reason: 'no_such_name' });
      if (other.player_id === me.player_id) return jsonResp(res, 200, { ok: false, reason: 'self' });
      const r = friendRequest(me.player_id, other.player_id);
      return jsonResp(res, 200, { ...r, name: other.name, player_id: other.player_id });
    }
    if (req.url === '/friend/del' && req.method === 'POST') {
      //   ★[T245] 안 문 — 위와 한 짝이다. 바깥에서 **남의 벗을 끊을 수 있었다**(실측 200 `had:true`).
      if (!isInternal(req)) return denyOutside(res);
      const { player_id: pid, name } = await readBody(req);
      const other = findPerson(String(name || '').trim());   // ★[T208] 지목 — 게스트도 끊을 수 있어야 한다
      if (!other) return jsonResp(res, 200, { ok: false, reason: 'no_such_name' });
      const r = friendRemove(String(pid || ''), other.player_id);
      return jsonResp(res, 200, { ...r, name: other.name, player_id: other.player_id });
    }
    // ★[T139 2026-09-06] 부름 알림함 — **밀린 요청을 세는 문 하나**. 표도 컬럼도 안 늘렸다.
    //   ⚠`GET /friends/<key>` 가 **접두로 먼저 걸린다** — 그래서 POST 이고, 위에 둔다
    //     (T128 이 `/tribe/intros` 로 물렸던 그 자리와 같은 함정이다).
    //   ⚠`player_id` 로 묻는다(이름 갈래 아님) — 이건 **로그인 뒤** 존이 묻는 문이라
    //     "그 이름의 사람에게 요청이 있나"가 새지 않는다(T115 가 남긴 그 누수와 다른 자리다).
    if (req.url === '/friend/pending' && req.method === 'POST') {
      //   ★★[T225] 이 문은 **밀린 요청을 보낸 사람들의 이름**을 준다 — `player_id` 만 알면 누구 것이든.
      //     부르는 쪽은 존 하나다(`central-client.friendPending` · 클라에 0곳) ⇒ 안 문으로 옮긴다.
      //     본인 확인의 있는 문법이 없어서다(§0-ⓑ: HTTP 쪽엔 세션·베어러가 없고, 게스트 토큰은 **열쇠**라
      //     그걸 신분증으로 쓰면 T216 이 잡은 그 사고를 되풀이한다). 존은 ws 로 이미 본인을 안다.
      if (!isInternal(req)) return jsonResp(res, 401, { ok: false, reason: 'internal_only' });
      const { player_id: pid } = await readBody(req);
      return jsonResp(res, 200, { ok: true, requests: friendPending(pid) });
    }
    if (req.url.startsWith('/friends/') && req.method === 'GET') {
      const [path, qs] = req.url.split('?');
      const key = decodeURIComponent(path.slice('/friends/'.length));
      // ★★`?by=name` — **시작 화면**이 쓰는 갈래다. 로비는 아직 로그인 전이라 `player_id` 를 모르고,
      //   게스트 토큰은 **열쇠**라 CORS 열린 곳으로 절대 보내지 않는다(배치 13 규약).
      //   ⇒ 이름으로 묻되 **id 만** 돌려준다. 이름을 같이 주면 "누구와 친구인가"가 새어 나간다 —
      //     시작 화면이 필요한 건 "그 마을에 몇 명"이라 id 면 족하다.
      //   ⚠그래도 이 갈래는 "그 이름의 사람에게 친구가 있는가"까지는 드러낸다. 제대로 닫으려면
      //     시작 화면이 인증된 뒤에 물어야 하고 그건 로비의 순서를 바꾸는 일이라 **회부**다.
      if (qs && /(^|&)by=name(&|$)/.test(qs)) {
        const other = findPerson(key);   // ★[T208] 지목 — 시작 화면 "함께 도착"이 게스트 벗도 센다
        if (!other) return jsonResp(res, isInternal(req) ? 200 : 200, isInternal(req) ? { ok: true, friends: [] } : { ok: true, n: 0 });
        const list = friendsOf(other.player_id).map((f) => ({ id: f.id }));
        //   ★★[T217] **바깥에는 수(數)만.** 이 갈래를 쓰는 것은 존뿐이고(클라에 호출 0곳 — 로비는
        //     존의 `/startinfo?as=` 를 부른다), 존은 그 id 로 각자의 `start_vid` 를 찾아 `friendsHere` 를 센다.
        //     id 가 밖으로 나가면 그게 T216 사슬의 **첫 걸음**이다(이름 → id → 토큰). 그래서 안 문에서만 준다.
        if (!isInternal(req)) return jsonResp(res, 200, { ok: true, n: list.length });
        return jsonResp(res, 200, { ok: true, friends: list });
      }
      //   ★[T217] id 갈래도 같다 — 바깥에는 **수만**(이름·id 를 주면 T216 사슬의 재료가 된다).
      if (!isInternal(req)) return jsonResp(res, 200, { ok: true, n: friendsOf(key).length });
      return jsonResp(res, 200, { ok: true, friends: friendsOf(key) });
    }
    // === 프로필 조회 ===
    if (req.url.startsWith('/player/') && req.method === 'GET') {
      const id = decodeURIComponent(req.url.slice('/player/'.length));
      const p = stmtGetPlayer.get(id);
      if (!p) return jsonResp(res, 404, { error: 'not found' });
      //   ★★[T217] 바깥에는 **투영만**. 안 문(존)만 행 전체를 본다(`last_seen`·`tribe_id`·`tools_json` 을 읽는다).
      return jsonResp(res, 200, { player: isInternal(req) ? p : projectPublic(p) });
    }
    // === 프로필 업데이트 (zone 서버가 호출) ===
    // POST /player/:id  body: { wood, stone, tools_json, equipped, last_zone, last_x, last_y, color }
    if (req.url.startsWith('/player/') && req.method === 'POST') {
      //   ★★[T217 · P0] 이 문은 **저장 경로**다(`zone.js:493 central.updatePlayer`). 여태 인증이 0 이라
      //     아무나 남의 소지품·좌표·길드를 덮어썼다(T217 §0-ⓑ 실측: `wood 7 → 99999`, `status 200`).
      //     부르는 쪽은 존 하나뿐이다(클라에 `/player/` POST 가 0곳) ⇒ **안 문으로 옮긴다.**
      if (!isInternal(req)) return jsonResp(res, 401, { ok: false, reason: 'internal_only' });
      const id = decodeURIComponent(req.url.slice('/player/'.length));
      let p = stmtGetPlayer.get(id);
      if (!p) return jsonResp(res, 404, { error: 'not found' });
      const data = await readBody(req);
      //   ★★[T927 2026-10-25 · 손잡이 `T927_BODY_VER` — 켬 기본(결함) · 되돌림 `=0` = 아래 블록이 첫 비교에서 빠진다(종전 바이트)] **몸 버전 조건부 쓰기.**
      //     존은 몸(`tools_json`)에 저장 차례 `sv` 를 싣는다(server/zone.js `serializeBody` 위 주석 — 저장마다 하나 올림 · 넘기기 페이로드로 다음 존이 잇는다).
      //     들어온 몸 버전이 행의 몸 버전보다 **작으면** 안 쓴다(`stale`) — 넘기는 중 출발 존의 늦게 닿은 옛 저장이 도착 존의 새 저장을 덮던 자리(T927 탐침).
      //     같으면 · 어느 한쪽에 칸이 없으면(옛 행 · 끔 존) 종전대로 쓴다. 행은 몸을 받은 **뒤에** 다시 읽는다 — 위 읽기와 이 쓰기 사이에 `await` 가 있어
      //     그 사이 닿은 다른 쓰기를 못 보면 두 저장이 서로 옛 행을 견준다(같은 행을 같은 틱에 읽고 쓰는 것은 이 자리 하나 — 아래 쓰기까지 `await` 0).
      if (T927_BODY_VER) {
        p = stmtGetPlayer.get(id) || p;
        const vIn = _t927Sv(data.tools_json);
        if (vIn != null) { const vRow = _t927Sv(p.tools_json); if (vRow != null && vIn < vRow) return jsonResp(res, 200, { ok: false, reason: 'stale', sv: vRow }); }
      }
      //   ★[T916] 다시 보내는 저장(존이 central 이 내려가 있던 동안 못 보낸 줄)은 **조건부 쓰기**다 — 존이 마지막으로 닿게 한 몸 칸(`tools_json`)의 sha1 을
      //     `if_tools_sha` 로 싣는다. 그 사이 다른 쓰기(다른 존 · 같은 존의 더 새 저장)가 몸 칸을 바꿨으면 옛 줄이 새 몸을 덮지 않게 **안 쓰고** `stale` 을 돌려준다.
      //     칸이 없는 저장(평시 · 끔인 존)은 이 줄을 안 지난다 — 종전 그대로.
      if (data.if_tools_sha != null && crypto.createHash('sha1').update(String(p.tools_json == null ? '' : p.tools_json)).digest('hex') !== data.if_tools_sha) {
        return jsonResp(res, 200, { ok: false, reason: 'stale' });
      }
      stmtUpdateProfile.run(
        data.wood ?? p.wood,
        data.stone ?? p.stone,
        data.tools_json ?? p.tools_json,
        data.equipped ?? p.equipped,
        data.inventory_json ?? p.inventory_json ?? '{}',
        data.hunger ?? p.hunger ?? 100,
        data.thirst ?? p.thirst ?? 100,
        data.violation_points ?? p.violation_points ?? 0,
        data.tribe_id ?? p.tribe_id ?? null,
        data.floor ?? p.floor ?? 0,
        data.last_zone ?? p.last_zone,
        data.last_x ?? p.last_x,
        data.last_y ?? p.last_y,
        Date.now(),
        data.color ?? p.color,
        data.home_zone ?? p.home_zone,
        data.home_x ?? p.home_x,
        data.home_y ?? p.home_y,
        id
      );
      return jsonResp(res, 200, { ok: true });
    }

    // === 거래소 ===
    if (req.url === '/market/orders' && req.method === 'GET') {
      //   ★★[T245] 안 문 — 호가창은 **주문마다 `player_id` 를 싣는다**(패널이 '누구'를 그린다).
      //     남의 id 를 바깥에 뿌리지 않으려고 **존 경유**로 옮겼다(`market/cancel` 과 같은 문법 · T235).
      if (!isInternal(req)) return denyOutside(res);
      return jsonResp(res, 200, { orders: Array.from(orders.values()) });
    }
    if (req.url === '/market/order' && req.method === 'POST') {
      //   ★★[T235 2026-09-13] **이 다섯은 바깥에서 부를 수 없다.** 여태 본문의 `player_id`(또는 길드 id)를
      //     그대로 믿어서, 남의 주문을 물리고 남의 이름으로 주문을 내고 남의 길드로 전쟁을 선포하고
      //     아무 전쟁이나 끝내고 **남을 길드에서 빼낼 수 있었다**(다섯 전부 실측 · 보고 §0-ⓐ).
      //     본인 확인은 **새로 만들지 않는다** — ws 접속이 본인이다(T225 §0-ⓑ · 족보 179).
      //     ⇒ 클라는 존에게 말하고, 존이 제가 아는 `playerId` 를 붙여 이 안 문을 부른다.
      if (!isInternal(req)) return denyOutside(res);
      const data = await readBody(req);
      const playerId = data.player_id;
      if (!playerId || playerId.startsWith('anon_')) return jsonResp(res, 400, { error: '먼저 로그인하십시오.' });
      const side = data.side;
      if (side !== 'sell' && side !== 'buy') return jsonResp(res, 400, { error: '사고팔기 칸이 잘못되었습니다.' });
      const item = data.item;
      if (!validateItem(item)) return jsonResp(res, 400, { error: '물건 칸이 잘못되었습니다.' });
      const amount = Math.max(1, +data.amount | 0);
      const priceItem = data.price_item;
      if (!validateItem(priceItem) || priceItem === item) return jsonResp(res, 400, { error: '값으로 낼 물건 칸이 잘못되었습니다.' });
      const priceAmount = Math.max(1, +data.price_amount | 0);

      const p = stmtGetPlayer.get(playerId);
      if (!p) return jsonResp(res, 400, { error: '그런 사람이 없습니다.' });
      if (side === 'sell') {
        if ((p[item] | 0) < amount) return jsonResp(res, 400, { error: `${_ko(item)}${Events.josa(_ko(item), '이', '가')} 모자랍니다.` });   // ★[T1190 ①] 거래소 알림 꼬리 — 문장
        const inv = { wood: p.wood, stone: p.stone };
        inv[item] -= amount;
        db.prepare('UPDATE players SET wood=?, stone=?, last_seen=? WHERE player_id=?')
          .run(inv.wood, inv.stone, Date.now(), playerId);
      } else {
        const totalCost = priceAmount * amount;
        if ((p[priceItem] | 0) < totalCost) return jsonResp(res, 400, { error: `${_ko(priceItem)} 부족 (필요 ${totalCost})` });
        const inv = { wood: p.wood, stone: p.stone };
        inv[priceItem] -= totalCost;
        db.prepare('UPDATE players SET wood=?, stone=?, last_seen=? WHERE player_id=?')
          .run(inv.wood, inv.stone, Date.now(), playerId);
      }
      const id = nextOrderId++;
      const newOrder = {
        id, player_id: playerId, side, item, amount,
        price_item: priceItem, price_amount: priceAmount,
        created_at: Date.now(),
      };
      const result = matchOrUpload(newOrder);
      return jsonResp(res, 200, { ok: true, order_id: id, matched: result.matched, remaining: result.remaining });
    }
    if (req.url === '/market/cancel' && req.method === 'POST') {
      //   ★[T235] 안 문 — 주문을 물린다(위 첫 문의 주석이 근거 · 다섯이 한 문법이다).
      if (!isInternal(req)) return denyOutside(res);
      const data = await readBody(req);
      const playerId = data.player_id;
      const orderId = +data.order_id | 0;
      const o = orders.get(orderId);
      if (!o) return jsonResp(res, 404, { error: '그런 주문이 없습니다.' });
      if (o.player_id !== playerId) return jsonResp(res, 403, { error: '본인 주문 아님' });
      const p = stmtGetPlayer.get(playerId);
      if (p) {
        const inv = { wood: p.wood, stone: p.stone };
        if (o.side === 'sell') inv[o.item] += o.amount;
        else inv[o.price_item] += o.price_amount * o.amount;
        db.prepare('UPDATE players SET wood=?, stone=?, last_seen=? WHERE player_id=?')
          .run(inv.wood, inv.stone, Date.now(), playerId);
      }
      orders.delete(orderId);
      return jsonResp(res, 200, { ok: true });
    }

    // === 부족(Tribe) API ===
    if (req.url === '/tribes' && req.method === 'GET') {
      const rows = db.prepare(`
        SELECT t.id, t.name, t.leader_id, t.created_at, t.is_npc, t.behavior_tier, t.vp, t.vp_updated_at, t.treasury_json,
               (SELECT COUNT(*) FROM players WHERE tribe_id = t.id) AS member_count
        FROM tribes t ORDER BY t.id
      `).all();
      // lazy vp decay 적용 (조회 시점에 계산)
      const now = Date.now();
      for (const r of rows) r.vp = computeGuildVp(r.vp, r.vp_updated_at, now);
      //   ★★[T245] **투영**(T217 문법) — 길드 명부는 공개가 뜻이다(가입하려면 보여야 한다).
      //     그런데 종전엔 `leader_id`(= 남의 playerId)와 `treasury_json`(= 남의 금고)까지 딸려 나갔다.
      //     ⇒ 바깥엔 **패널이 실제로 그리는 칸만** 준다(id·이름·인원·명성·NPC 여부 · `50-i-panel.js`).
      if (!isInternal(req)) return jsonResp(res, 200, { tribes: rows.map(projectTribe) });
      return jsonResp(res, 200, { tribes: rows });
    }
    if (req.url.startsWith('/tribe/') && req.method === 'GET') {
      //   ★★[T245] 안 문 — 이 문은 **멤버 전원의 `player_id`·이름**과 금고를 준다(이름 열거 창이었다).
      //     클라는 늘 **제 길드**만 본다 ⇒ 존이 제가 아는 `player.tribeId` 로 부른다(id 를 클라가 안 고른다).
      if (!isInternal(req)) return denyOutside(res);
      const id = parseInt(req.url.slice('/tribe/'.length), 10);
      const t = db.prepare('SELECT * FROM tribes WHERE id = ?').get(id);
      if (!t) return jsonResp(res, 404, { error: 'not found' });
      const members = db.prepare('SELECT player_id, name, color FROM players WHERE tribe_id = ?').all(id);
      // lazy vp decay
      t.vp = computeGuildVp(t.vp, t.vp_updated_at, Date.now());
      let treasury = {}; try { treasury = JSON.parse(t.treasury_json || '{}'); } catch (e) {}
      return jsonResp(res, 200, { tribe: t, members, treasury });
    }
    // Phase 14.2 — 길드 vp 부과 (zone에서 호출): 멤버 악행 시 길드도 가산
    if (req.url === '/tribe/add_vp' && req.method === 'POST') {
      //   ★[T245] 안 문 — 부르는 쪽은 존뿐. 바깥에서 **아무 길드의 명성을 올릴 수 있었다**(실측 vp 0→77).
      if (!isInternal(req)) return denyOutside(res);
      const data = await readBody(req);
      const tribeId = parseInt(data.tribe_id, 10);
      const amount = parseFloat(data.amount) || 0;
      const reason = (data.reason || 'unspecified').slice(0, 50);
      if (!tribeId || amount === 0) return jsonResp(res, 400, { error: 'bad params' });
      const t = db.prepare('SELECT vp, vp_updated_at FROM tribes WHERE id = ?').get(tribeId);
      if (!t) return jsonResp(res, 404, { error: 'tribe not found' });
      const now = Date.now();
      const cur = computeGuildVp(t.vp, t.vp_updated_at, now);
      const next = Math.max(0, Math.min(GUILD_VP_MAX, cur + amount));
      db.prepare('UPDATE tribes SET vp = ?, vp_updated_at = ? WHERE id = ?').run(next, now, tribeId);
      console.log(`[central] tribe ${tribeId} vp: ${cur.toFixed(1)} → ${next.toFixed(1)} (+${amount} ${reason})`);
      return jsonResp(res, 200, { ok: true, vp: next });
    }
    // Phase 14.2 — 길드 금고 입출금 (zone에서 호출)
    if (req.url === '/tribe/treasury' && req.method === 'POST') {
      //   ★[T245] 안 문 — 부르는 쪽은 존뿐. 바깥에서 **아무 길드의 금고를 채울 수 있었다**(실측 wood 999).
      if (!isInternal(req)) return denyOutside(res);
      const data = await readBody(req);
      const tribeId = parseInt(data.tribe_id, 10);
      const delta = data.delta || {}; // { wood: 5, stone: -2 } 등
      if (!tribeId) return jsonResp(res, 400, { error: 'bad params' });
      const t = db.prepare('SELECT treasury_json FROM tribes WHERE id = ?').get(tribeId);
      if (!t) return jsonResp(res, 404, { error: 'tribe not found' });
      let tr = {}; try { tr = JSON.parse(t.treasury_json || '{}'); } catch (e) {}
      for (const [k, v] of Object.entries(delta)) {
        tr[k] = Math.max(0, (tr[k] || 0) + (parseInt(v, 10) || 0));
      }
      db.prepare('UPDATE tribes SET treasury_json = ? WHERE id = ?').run(JSON.stringify(tr), tribeId);
      return jsonResp(res, 200, { ok: true, treasury: tr });
    }
    // === Phase 14.9: War API ===
    // 활성 전쟁 목록 (ended_at IS NULL)
    if (req.url === '/wars/active' && req.method === 'GET') {
      const wars = db.prepare(`
        SELECT w.*, a.name AS attacker_name, d.name AS defender_name
        FROM wars w
        JOIN tribes a ON a.id = w.attacker_guild_id
        JOIN tribes d ON d.id = w.defender_guild_id
        WHERE w.ended_at IS NULL
        ORDER BY w.started_at DESC
      `).all();
      return jsonResp(res, 200, { wars });
    }
    // 선전포고 — 명분(상대 vp) 스냅샷 + 다이얼 적용
    if (req.url === '/war/declare' && req.method === 'POST') {
      //   ★[T235] 안 문 — 전쟁을 선포한다(위 첫 문의 주석이 근거 · 다섯이 한 문법이다).
      if (!isInternal(req)) return denyOutside(res);
      const data = await readBody(req);
      const attackerId = parseInt(data.attacker_guild_id, 10);
      const defenderId = parseInt(data.defender_guild_id, 10);
      const declaredBy = data.declared_by || 'unknown';
      if (!attackerId || !defenderId || attackerId === defenderId) {
        return jsonResp(res, 400, { error: 'bad guild ids' });
      }
      const attacker = db.prepare('SELECT * FROM tribes WHERE id = ?').get(attackerId);
      const defender = db.prepare('SELECT * FROM tribes WHERE id = ?').get(defenderId);
      if (!attacker || !defender) return jsonResp(res, 404, { error: 'guild not found' });
      // 권한 — leader만 선포 (NPC 길드는 leader가 npc_leader라 admin override 필요. 일단 통과)
      // 중복 활성 전쟁 차단
      const existing = db.prepare(`SELECT id FROM wars WHERE ended_at IS NULL AND
        ((attacker_guild_id = ? AND defender_guild_id = ?) OR (attacker_guild_id = ? AND defender_guild_id = ?))`)
        .get(attackerId, defenderId, defenderId, attackerId);
      if (existing) return jsonResp(res, 400, { error: '이미 전쟁 중' });
      // 다이얼 — 피해자 vp 기준 (스냅샷)
      const defVp = computeGuildVp(defender.vp, defender.vp_updated_at, Date.now());
      const dial = warDialFromGuildVp(defVp);
      const now = Date.now();
      const r = db.prepare(`INSERT INTO wars
        (attacker_guild_id, defender_guild_id, started_at, loot_rate, damage_rate, aggressor_vp_gain, tier, declared_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(attackerId, defenderId, now, dial.lootRate, dial.damageRate, dial.aggressorVpGain, dial.tier, declaredBy);
      const warId = Number(r.lastInsertRowid);
      console.log(`[central] ⚔️ 전쟁 선포: [${attacker.name}] → [${defender.name}] (tier=${dial.tier}, loot=${dial.lootRate}, damage=${dial.damageRate}, agg_vp=${dial.aggressorVpGain})`);
      // 청정 침략이면 침략자 길드 vp 폭증
      if (dial.aggressorVpGain > 0) {
        const aNow = Date.now();
        const cur = computeGuildVp(attacker.vp, attacker.vp_updated_at, aNow);
        const next = Math.min(GUILD_VP_MAX, cur + dial.aggressorVpGain);
        db.prepare('UPDATE tribes SET vp = ?, vp_updated_at = ? WHERE id = ?').run(next, aNow, attackerId);
        console.log(`[central] 침략자 ${attacker.name} 길드 vp ${cur.toFixed(1)} → ${next.toFixed(1)} (+${dial.aggressorVpGain})`);
      }
      return jsonResp(res, 200, { ok: true, war_id: warId, tier: dial.tier, loot_rate: dial.lootRate, damage_rate: dial.damageRate });
    }
    // 종전
    if (req.url === '/war/end' && req.method === 'POST') {
      //   ★[T235] 안 문 — 전쟁을 끝낸다(위 첫 문의 주석이 근거 · 다섯이 한 문법이다).
      if (!isInternal(req)) return denyOutside(res);
      const data = await readBody(req);
      const warId = parseInt(data.war_id, 10);
      if (!warId) return jsonResp(res, 400, { error: 'war_id required' });
      const r = db.prepare('UPDATE wars SET ended_at = ? WHERE id = ? AND ended_at IS NULL')
        .run(Date.now(), warId);
      if (r.changes === 0) return jsonResp(res, 404, { error: 'war not found or already ended' });
      console.log(`[central] ⚔️→🕊️ 전쟁 종료: war_id=${warId}`);
      return jsonResp(res, 200, { ok: true });
    }

    // Phase 14.4 — NPC 길드 upsert (zone 부팅 시 마을을 1급 길드로 등록)
    if (req.url === '/tribe/npc_upsert' && req.method === 'POST') {
      //   ★[T245] 안 문 — 부르는 쪽은 존의 NPC 길드 시딩뿐. 바깥에서 **길드를 만들 수 있었다**(실측 200).
      if (!isInternal(req)) return denyOutside(res);
      const data = await readBody(req);
      const name = (data.name || '').trim().slice(0, 30);
      const tier = ['passive', 'scripted', 'strategic'].includes(data.tier) ? data.tier : 'passive';
      if (!name) return jsonResp(res, 400, { error: 'name required' });
      let t = db.prepare('SELECT * FROM tribes WHERE name = ?').get(name);
      if (!t) {
        const r = db.prepare('INSERT INTO tribes (name, leader_id, created_at, is_npc, behavior_tier) VALUES (?, ?, ?, 1, ?)').run(name, 'npc_leader', Date.now(), tier);
        t = { id: Number(r.lastInsertRowid), name, leader_id: 'npc_leader', is_npc: 1, behavior_tier: tier };
        console.log(`[central] NPC 길드 등록: ${name} (id=${t.id}, tier=${tier})`);
      } else if (t.behavior_tier !== tier) {
        db.prepare('UPDATE tribes SET behavior_tier = ?, is_npc = 1 WHERE id = ?').run(tier, t.id);
      }
      return jsonResp(res, 200, { ok: true, tribe_id: t.id, name: t.name, behavior_tier: tier });
    }
    // === ★[T128] 길드 초대 · 승인제 · 소개문 ===
    //   ⚠이름으로 사람을 찾는 정본은 `findPerson` 하나다(T208 이 예약 술어에서 떼어낸 그 술어).
    //   ★★[T211 2026-09-12] **부름도 지목이다.** T208 이 친구 셋을 옮길 때 이 한 자리가 `findAccount`
    //     (= 예약 술어 · `password_hash IS NOT NULL`)로 남아 있었고, 그래서 **벗은 될 수 있는데
    //     길드에는 못 불리는** 사람이 생겼다 — 게스트는 영속 신원인데(T115) 문이 아니라 벽이었다.
    //     ⚠수락 쪽(`/tribe/invite_accept`·`/tribe/invites`)은 처음부터 `player_id` 로 물어서 멀쩡했다 —
    //       막혀 있던 것은 **이름으로 지목하는 그 한 줄**뿐이다(§0-ⓐ 표).
    if (req.url === '/tribe/invite' && req.method === 'POST') {
      //   ★[T245] 안 문 — 부르는 쪽은 존뿐. 바깥에서 **남의 이름으로 남을 부를 수 있었다**(실측 200).
      if (!isInternal(req)) return denyOutside(res);
      const { player_id: pid, name } = await readBody(req);
      const me = stmtGetPlayer.get(String(pid || ''));
      if (!me) return jsonResp(res, 404, { ok: false, reason: 'no_self' });
      if (!me.tribe_id) return jsonResp(res, 200, { ok: false, reason: 'not_in_tribe' });
      const other = findPerson(String(name || '').trim());   // ★[T211] 지목 — 게스트도 불린다
      if (!other) return jsonResp(res, 200, { ok: false, reason: 'no_such_name' });
      if (other.player_id === me.player_id) return jsonResp(res, 200, { ok: false, reason: 'self' });
      if (other.tribe_id === me.tribe_id) return jsonResp(res, 200, { ok: false, reason: 'already_member' });
      if (other.tribe_id) return jsonResp(res, 200, { ok: false, reason: 'in_other_tribe', name: other.name });
      const t = stmtTribeGet.get(me.tribe_id);
      if (!t) return jsonResp(res, 200, { ok: false, reason: 'no_tribe' });
      stmtInvIns.run(t.id, other.player_id, Date.now());
      return jsonResp(res, 200, { ok: true, tribe_id: t.id, tribe: t.name, name: other.name, player_id: other.player_id });
    }
    if (req.url === '/tribe/invites' && req.method === 'POST') {
      //   ★[T225] 받은 부름의 **길드 이름**을 준다 — 위와 같은 이유로 안 문(부르는 쪽은 존뿐).
      if (!isInternal(req)) return jsonResp(res, 401, { ok: false, reason: 'internal_only' });
      const { player_id: pid } = await readBody(req);
      return jsonResp(res, 200, { ok: true, invites: invitesOf(pid) });
    }
    if (req.url === '/tribe/invite_accept' && req.method === 'POST') {
      //   ★[T245] 안 문 — 부르는 쪽은 존뿐. 바깥에서 **남을 길드에 넣을 수 있었다**(실측 `member_count` 2).
      if (!isInternal(req)) return denyOutside(res);
      const { player_id: pid, tribe_id } = await readBody(req);
      const me = stmtGetPlayer.get(String(pid || ''));
      if (!me) return jsonResp(res, 404, { ok: false, reason: 'no_self' });
      if (me.tribe_id) return jsonResp(res, 200, { ok: false, reason: 'already_in_tribe' });
      const list = invitesOf(me.player_id);
      if (!list.length) return jsonResp(res, 200, { ok: false, reason: 'no_invite' });
      //   ★고르지 않으면 **가장 최근에 부른 곳**이다(목록은 `at DESC` 다). 여럿이면 그 사실을 같이 준다.
      const pick = (tribe_id != null) ? list.find((x) => x.tribe_id === (tribe_id | 0)) : list[0];
      if (!pick) return jsonResp(res, 200, { ok: false, reason: 'no_invite' });
      db.prepare('UPDATE players SET tribe_id = ? WHERE player_id = ?').run(pick.tribe_id, me.player_id);
      //   ★★들어갔으면 **문을 치운다** — 이 사람에게 온 부름 전부. 남겨 두면 "이미 들어갔는데 부름이 남은"
      //     어긋난 상태가 생기고, 다른 길드의 부름은 나가면 다시 받으면 된다.
      stmtInvDelAll.run(me.player_id);
      console.log(`[central] 길드 초대 수락: ${me.player_id} → ${pick.name}`);
      return jsonResp(res, 200, { ok: true, tribe_id: pick.tribe_id, name: pick.name, more: list.length - 1 });
    }
    // ★[T159] 곳간 문 — 읽기(존이 캐시로 쓴다) · 쓰기(길드장만). T128 `/tribe/mode` 와 같은 판정.
    if (req.url === '/tribe/granary' && req.method === 'POST') {
      //   ★[T245] 안 문 — 부르는 쪽은 존뿐. 바깥에서 **남의 길드 곳간 상태를 읽을 수 있었다**.
      if (!isInternal(req)) return denyOutside(res);
      const { tribe_id } = await readBody(req);
      const t = stmtTribeGet.get(tribe_id | 0);
      if (!t) return jsonResp(res, 200, { ok: false, reason: 'no_tribe' });
      return jsonResp(res, 200, { ok: true, tribe_id: t.id, name: t.name, open: (t.granary_open == null) ? true : !!t.granary_open });
    }
    if (req.url === '/tribe/granary_set' && req.method === 'POST') {
      //   ★[T245] 안 문 — 리더 판정이 **본문의 `player_id`** 라, 바깥에서 리더인 척하면 통과했다(실측 곳간 닫힘).
      if (!isInternal(req)) return denyOutside(res);
      const { player_id: pid, open } = await readBody(req);
      const me = stmtGetPlayer.get(String(pid || ''));
      if (!me || !me.tribe_id) return jsonResp(res, 200, { ok: false, reason: 'not_in_tribe' });
      const t = stmtTribeGet.get(me.tribe_id);
      if (!t) return jsonResp(res, 200, { ok: false, reason: 'no_tribe' });
      if (t.leader_id !== me.player_id) return jsonResp(res, 200, { ok: false, reason: 'not_leader' });
      db.prepare('UPDATE tribes SET granary_open = ? WHERE id = ?').run(open ? 1 : 0, t.id);
      return jsonResp(res, 200, { ok: true, tribe_id: t.id, name: t.name, open: !!open });
    }
    if (req.url === '/tribe/mode' && req.method === 'POST') {
      //   ★[T245] 안 문 — 위와 같은 자리(리더 판정이 본문 `player_id`). 실측: 가입 모드가 바뀌었다.
      if (!isInternal(req)) return denyOutside(res);
      const { player_id: pid, mode } = await readBody(req);
      const me = stmtGetPlayer.get(String(pid || ''));
      if (!me || !me.tribe_id) return jsonResp(res, 200, { ok: false, reason: 'not_in_tribe' });
      const t = stmtTribeGet.get(me.tribe_id);
      if (!t) return jsonResp(res, 200, { ok: false, reason: 'no_tribe' });
      if (t.leader_id !== me.player_id) return jsonResp(res, 200, { ok: false, reason: 'not_leader' });
      const m = (String(mode || '') === 'invite') ? 'invite' : 'open';
      db.prepare('UPDATE tribes SET join_mode = ? WHERE id = ?').run(m, t.id);
      return jsonResp(res, 200, { ok: true, tribe_id: t.id, name: t.name, mode: m });
    }
    if (req.url === '/tribe/intro' && req.method === 'POST') {
      //   ★[T245] 안 문 — 위와 같은 자리. 실측: 소개문이 바깥 글로 바뀌었다.
      if (!isInternal(req)) return denyOutside(res);
      const { player_id: pid, intro } = await readBody(req);
      const me = stmtGetPlayer.get(String(pid || ''));
      if (!me || !me.tribe_id) return jsonResp(res, 200, { ok: false, reason: 'not_in_tribe' });
      const t = stmtTribeGet.get(me.tribe_id);
      if (!t) return jsonResp(res, 200, { ok: false, reason: 'no_tribe' });
      if (t.leader_id !== me.player_id) return jsonResp(res, 200, { ok: false, reason: 'not_leader' });
      //   ★길이 상한 **하나**(60자). 시작 화면의 한 줄이라 그보다 길면 줄이 두 줄이 된다.
      //     ⚠자르는 자리는 여기 하나다 — 클라가 또 자르면 그게 사본이고 둘이 갈린다.
      const txt = String(intro == null ? '' : intro).replace(/\s+/g, ' ').trim().slice(0, 60);
      db.prepare('UPDATE tribes SET intro = ? WHERE id = ?').run(txt || null, t.id);
      return jsonResp(res, 200, { ok: true, tribe_id: t.id, name: t.name, intro: txt });
    }
    //   ⚠경로 이름이 `/tribe/…` 가 **아니다**: 위(988줄)의 `GET /tribe/<id>` 가 먼저 걸려 404 를 낸다
    //     (하네스 ③b 가 그걸 잡았다). 새 라우트를 옛 접두 아래로 밀어 넣지 마라.
    if (req.url === '/tribe_intros' && req.method === 'GET') {
      //   ★시작 화면이 읽는다 — **소개가 있는 길드만**. 이름은 안 준다(줄에 실리는 건 문장 하나다).
      const rows = db.prepare("SELECT id, intro FROM tribes WHERE intro IS NOT NULL AND intro <> ''").all();
      return jsonResp(res, 200, { ok: true, intros: rows });
    }
    if (req.url === '/tribe/create' && req.method === 'POST') {
      //   ★★[T245] 안 문 — 바깥에서 **남을 길드장으로 만들 수 있었다**(실측 200 · `leader_id` = 피해자).
      //     클라가 직접 부르던 둘 중 하나다 ⇒ **존 경유**(ws 접속이 본인 · T235 문법 · 새 인증 0).
      if (!isInternal(req)) return denyOutside(res);
      const data = await readBody(req);
      const playerId = data.player_id;
      const name = (data.name || '').trim().slice(0, 20);
      if (!playerId || playerId.startsWith('anon_')) return jsonResp(res, 400, { error: '먼저 로그인하십시오.' });
      if (!name) return jsonResp(res, 400, { error: '마을 이름을 적으십시오.' });
      const p = stmtGetPlayer.get(playerId);
      if (!p) return jsonResp(res, 404, { error: 'player not found' });
      if (p.tribe_id) return jsonResp(res, 400, { error: '이미 마을 사람입니다. 먼저 탈퇴하십시오.' });
      try {
        const r = db.prepare('INSERT INTO tribes (name, leader_id, created_at) VALUES (?, ?, ?)').run(name, playerId, Date.now());
        const newId = Number(r.lastInsertRowid);
        db.prepare('UPDATE players SET tribe_id = ? WHERE player_id = ?').run(newId, playerId);
        console.log(`[central] 길드 생성: ${name} (id=${newId}) leader=${playerId}`);
        return jsonResp(res, 200, { ok: true, tribe_id: newId, name });
      } catch (e) {
        return jsonResp(res, 400, { error: '같은 이름 마을 있음 (' + e.message + ')' });
      }
    }
    if (req.url === '/tribe/join' && req.method === 'POST') {
      //   ★★[T245] 안 문 — 바깥에서 **남을 길드에 넣을 수 있었다**(실측 200). 위와 한 짝이다.
      if (!isInternal(req)) return denyOutside(res);
      const data = await readBody(req);
      const playerId = data.player_id;
      const tribeId = parseInt(data.tribe_id, 10);
      if (!playerId || playerId.startsWith('anon_')) return jsonResp(res, 400, { error: '먼저 로그인하십시오.' });
      const p = stmtGetPlayer.get(playerId);
      if (!p) return jsonResp(res, 404, { error: 'player not found' });
      if (p.tribe_id) return jsonResp(res, 400, { error: '이미 마을 사람입니다.' });
      const t = db.prepare('SELECT * FROM tribes WHERE id = ?').get(tribeId);
      if (!t) return jsonResp(res, 404, { error: '그런 마을이 없습니다.' });
      // ★★[T128] 승인제 — **초대제 길드는 부름 없이는 못 든다.** 열린 길드는 종전 그대로다
      //   (기본값이 'open' 이라 이미 있는 길드의 행동이 한 줄도 안 바뀐다).
      if (tribeClosed(t) && !stmtInvHas.get(tribeId, playerId)) {
        return jsonResp(res, 200, { ok: false, reason: 'invite_only', error: '부름을 받아야 들 수 있는 마을입니다.' });
      }
      db.prepare('UPDATE players SET tribe_id = ? WHERE player_id = ?').run(tribeId, playerId);
      stmtInvDel.run(tribeId, playerId);          // 부름으로 들어왔으면 그 문은 치운다
      let promoted = false;
      // Phase 14.11 — NPC 길드의 첫 인간 멤버는 자동으로 leader가 됨 (설계 §7.3)
      if (t.is_npc && t.leader_id === 'npc_leader') {
        const humanCount = db.prepare(`SELECT COUNT(*) AS cnt FROM players WHERE tribe_id = ? AND player_id NOT LIKE 'npc_%' AND player_id NOT LIKE 'anon_%'`).get(tribeId).cnt;
        if (humanCount === 1) { // 방금 가입한 이 사람이 첫 인간
          db.prepare('UPDATE tribes SET leader_id = ? WHERE id = ?').run(playerId, tribeId);
          promoted = true;
          console.log(`[central] 👑 NPC 길드 [${t.name}] 운영권 인수: ${playerId}`);
        }
      }
      console.log(`[central] 길드 가입: ${playerId} → ${t.name}${promoted ? ' (leader 인수)' : ''}`);
      return jsonResp(res, 200, { ok: true, tribe_id: tribeId, name: t.name, promoted });
    }
    if (req.url === '/tribe/leave' && req.method === 'POST') {
      //   ★[T235] 안 문 — 길드를 나간다(위 첫 문의 주석이 근거 · 다섯이 한 문법이다).
      if (!isInternal(req)) return denyOutside(res);
      const data = await readBody(req);
      const playerId = data.player_id;
      if (!playerId || playerId.startsWith('anon_')) return jsonResp(res, 400, { error: '먼저 로그인하십시오.' });
      const p = stmtGetPlayer.get(playerId);
      if (!p || !p.tribe_id) return jsonResp(res, 400, { error: '마을 사람이 아니다' });
      const tribeId = p.tribe_id;
      db.prepare('UPDATE players SET tribe_id = NULL WHERE player_id = ?').run(playerId);
      // leader가 탈퇴하고 남은 멤버 없으면 부족 자체 삭제
      const t = db.prepare('SELECT * FROM tribes WHERE id = ?').get(tribeId);
      const remaining = db.prepare('SELECT COUNT(*) AS cnt FROM players WHERE tribe_id = ?').get(tribeId).cnt;
      if (t && t.leader_id === playerId) {
        if (remaining === 0) {
          db.prepare('DELETE FROM tribes WHERE id = ?').run(tribeId);
          console.log(`[central] 길드 해체: ${t.name} (멤버 없음)`);
        } else {
          // leader 이양 — 가장 일찍 가입한 멤버 (created_at 기준 player)
          const next = db.prepare('SELECT player_id FROM players WHERE tribe_id = ? ORDER BY created_at LIMIT 1').get(tribeId);
          if (next) db.prepare('UPDATE tribes SET leader_id = ? WHERE id = ?').run(next.player_id, tribeId);
        }
      }
      console.log(`[central] 길드 탈퇴: ${playerId} ← ${t?.name || tribeId}`);
      return jsonResp(res, 200, { ok: true });
    }

    // ★[T1131] 게임 그림 매니페스트 — 표는 기동 때 한 번 짓는다(`server/gimg-map.js` · 그림을 바꾸면 central 을 다시 띄운다 = 배포) · 끔이면 이 길이 없다(404)
    if (req.method === 'GET' && req.url.split('?')[0] === GimgMap.ROUTE && GimgMap.on()) return GimgMap.serve(req, res);

    // Phase 5-G+: hardcoded terrain 전체 제공 — 클라가 미접속 zone의 강·호수도
    // bigMap/타일에 그릴 수 있게 (welcome은 접속 zone 것만 줘서 경계에서 강이 끊겨 보임)
    if (req.method === 'GET' && req.url.split('?')[0] === '/terrain.json') {
      const tPath = path.join(__dirname, 'hanbando-terrain.json');
      if (fs.existsSync(tPath)) {
        // ★[T1123 ②] 손잡이 `T1123_STATIC_CACHE`(켬 기본) — ETag · 304 · gzip(990 KB 가 그대로 가던 자리) · 끔 = 이 줄 앞 머리 그대로
        if (StaticServe.on()) return StaticServe.serve(req, res, tPath, req.url, 'application/json');
        res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' });
        return fs.createReadStream(tPath).pipe(res);
      }
    }

    // 정적 파일 — index.html, client.js, style.css (dispatcher가 하던 일)
    if (req.method === 'GET') {
      let urlPath = req.url.split('?')[0] === '/' ? '/index.html' : req.url;   // ★[T539 ⓪] 쿼리를 뗀 길이 `/` 여도 index(`/?T522_CHAR_3D=1` 404 였다 · `/index.html?…` 무변)
      // Phase 5-G: cache busting query string (?v=xxx) 제거 — 파일 경로에 포함되면 404
      const qIdx = urlPath.indexOf('?');
      if (qIdx !== -1) urlPath = urlPath.substring(0, qIdx);
      // /zones, /auth 등은 위에서 처리됨. 여기는 정적.
      const filePath = path.join(__dirname, '..', 'public', urlPath);
      if (filePath.startsWith(path.join(__dirname, '..', 'public')) && fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        // ★★[T1123 ②] 정적 응답은 `server/static-serve.js` 한 자리 — 손잡이 `T1123_STATIC_CACHE`(켬 기본 · ETag · 304 · `?v=<내용 sha1>` 이면 immutable · gzip).
        //   끔(`=0`) = 종전 머리 그대로(캐시 끄기 — `no-cache, no-store` · 형식 표 다섯) — 같은 함수의 끔 갈래다.
        return StaticServe.serve(req, res, filePath, req.url);
      }
    }

    res.writeHead(404); res.end('not found');
  } catch (e) {
    console.error('[central] error:', e);
    jsonResp(res, 500, { error: String(e.message || e) });
  }
});

server.listen(PORT, () => {
  if (GimgMap.on()) { try { const m = GimgMap.build(); console.log(`[central] [T1131] 그림 매니페스트 ${m.n}칸(webp 쌍둥이 ${m.twin} · png ${m.png} · 그 밖 ${m.other}) ${(m.body.length / 1024).toFixed(0)}KB · ${m.ms}ms · ${m.url}`); } catch (e) { console.warn('[central] [T1131] 그림 매니페스트 실패 — 칸은 첫 /zones 때 다시 짓는다:', e.message); } }
  console.log(`[central] 🏛️ central server up on :${PORT}  publicHost=${PUBLIC_HOST}  db=${DB_PATH}`);
  {   // ★[T1130] 배포 뒤 한 줄로 본다 — 호스트가 선 존(클라가 묻는 존) · 나머지(hosted:false — 클라가 streams.bin · bigmap.png 를 안 묻는다)
    const all = Object.keys(publicZoneMap(PUBLIC_HOST));
    if (!T1130_HOSTED_SET) console.log(`[central] T1130 hosted 칸 0(${process.env.T1130_HOSTED === '0' ? '손잡이 끔' : '호스트 표시 env 없음 — 모름'}) — 존 ${all.length}곳 다 묻는다(종전)`);
    else console.log(`[central] T1130 hosted — 선 존 ${all.filter((z) => T1130_HOSTED_SET.has(z)).join(',') || '없음'} · hosted:false ${all.filter((z) => !T1130_HOSTED_SET.has(z)).length}곳`);
  }
});

// === Phase 14.12: Strategic NPC 의사결정 (utility AI) ===
// 효용 함수 기반 — 매 30분 1회. behavior_tier='strategic'인 길드만.
// 안전상 DEFAULT OFF (env STRATEGIC_AI=1 또는 마을이 strategic으로 승격되면 발동).
// 의사결정: 약한 (vp 높은) 이웃 길드에게 전쟁 선포 검토.
//   효용 = (상대 vp / 200) × 0.7 + (1 - 내 vp / 200) × 0.3
//   임계 0.6 이상이면 선포. — 청정 길드는 선포 안 함 (자기 vp 낮으면 효용 낮음).
const STRATEGIC_AI_ENABLED = process.env.STRATEGIC_AI === '1';
const STRATEGIC_TICK_MS = 30 * 60 * 1000;
function utilityForWar(attackerVp, defenderVp) {
  // 0~1 점수. 상대가 악성일수록, 내가 청정일수록 (정의구현 명분) 점수 ↑.
  return Math.min(1.0, (defenderVp / 200) * 0.7 + (1 - attackerVp / 200) * 0.3);
}
function strategicTick() {
  if (!STRATEGIC_AI_ENABLED) return;
  try {
    const strategic = db.prepare(`SELECT * FROM tribes WHERE is_npc=1 AND behavior_tier='strategic'`).all();
    if (strategic.length === 0) return;
    const all = db.prepare(`SELECT id, name, vp, vp_updated_at FROM tribes`).all();
    const now = Date.now();
    for (const a of strategic) {
      const aVp = computeGuildVp(a.vp, a.vp_updated_at, now);
      // 이미 전쟁 중이면 skip
      const inWar = db.prepare(`SELECT 1 FROM wars WHERE ended_at IS NULL AND (attacker_guild_id=? OR defender_guild_id=?)`).get(a.id, a.id);
      if (inWar) continue;
      // 가장 효용 높은 표적
      let bestTarget = null, bestU = 0;
      for (const d of all) {
        if (d.id === a.id) continue;
        const dVp = computeGuildVp(d.vp, d.vp_updated_at, now);
        const u = utilityForWar(aVp, dVp);
        if (u > bestU) { bestU = u; bestTarget = d; }
      }
      if (bestTarget && bestU > 0.6) {
        // 선포!
        const dial = warDialFromGuildVp(computeGuildVp(bestTarget.vp, bestTarget.vp_updated_at, now));
        db.prepare(`INSERT INTO wars (attacker_guild_id, defender_guild_id, started_at, loot_rate, damage_rate, aggressor_vp_gain, tier, declared_by)
          VALUES (?, ?, ?, ?, ?, ?, ?, 'strategic_ai')`)
          .run(a.id, bestTarget.id, now, dial.lootRate, dial.damageRate, dial.aggressorVpGain, dial.tier);
        console.log(`[central] 🤖⚔️ strategic AI [${a.name}] → [${bestTarget.name}] 선포 (utility=${bestU.toFixed(2)}, tier=${dial.tier})`);
      }
    }
  } catch (e) { console.error('[central] strategic tick error:', e); }
}
setInterval(strategicTick, STRATEGIC_TICK_MS);
//   ★[T217] 안 문의 상태를 부팅 때 한 줄로 말한다 — 조용히 약한 쪽으로 돌면 그게 다음 사고다.
//   ⚠비밀 값은 절대 안 찍는다(길이도 안 찍는다).
if (SECRET_SET) console.log('[central] 🔒 안 문: CENTRAL_SECRET 로 잠갔다 (열쇠·행 전체는 그 헤더를 아는 쪽만)');
else console.warn('[central] ⚠ 안 문: CENTRAL_SECRET 이 없다 — **사설/되돌이 주소만** 안 문으로 본다. '
  + '한 기계에 남이 같이 사는 판이면 존과 central 양쪽에 CENTRAL_SECRET 을 넣어라.');
if (CENTRAL_CORS) console.log(`[central] 🌐 CORS 열림: ${CENTRAL_CORS}`);
if (STRATEGIC_AI_ENABLED) console.log('[central] 🤖 strategic NPC AI ON (30분 tick)');
else console.log('[central] 🤖 strategic NPC AI OFF (STRATEGIC_AI=1로 enable)');

// Graceful shutdown
let shuttingDown = false;
function shutdown(sig) {
  if (shuttingDown) return; shuttingDown = true;
  console.log(`[central] ${sig} 받음 — 종료`);
  setTimeout(() => process.exit(0), 200);
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT',  () => shutdown('SIGINT'));
