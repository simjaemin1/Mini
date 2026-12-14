// === Zone 로컬 DB ===
// 각 zone 서버는 자기 만의 world-<zone>.db 파일을 가짐.
// 분산 배포에서 다른 VPS와 DB를 공유하지 않음.
//
// 저장 대상 (zone 로컬):
//   - resources: 자원 (나무/돌)
//   - buildings: 벽/상자
//   - mobs:      사슴/늑대
//   - claims:    토지 점유 (이 zone에 속한 것만)
//
// 저장 안 함 (central에 위임):
//   - players: 계정·인벤토리·도구·last_zone — central.db
//
// 환경변수:
//   ZONE_ID — 어느 zone인지 결정 (file name에 들어감)
//   DB_PATH — override 가능

const { DatabaseSync } = require('node:sqlite');
const path = require('path');

const ZONE_ID = process.env.ZONE_ID || 'hanbando';
const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', `world-${ZONE_ID}.db`);
const T1704_CLEAR_ONCE = process.env.T1704_CLEAR_ONCE === '1';
const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA busy_timeout = 5000');
try {
  db.exec('PRAGMA journal_mode = WAL');
  db.exec('PRAGMA synchronous = NORMAL');
} catch (e) {
  console.warn(`[${ZONE_ID}/db] WAL 실패:`, e.message);
}

// ★★[T696 2026-10-11 · T688 회부 ②] **WAL 체크포인트를 COMMIT 밖으로** — 손잡이 `T696_ROAD_TAIL`(기본 끔 · `1` 켬 · 끔 = 종전 글자 그대로).
//   종전: 이 연결의 자동 체크포인트(`wal_autocheckpoint` · SQLite 기본 1,000쪽)가 **그 문턱을 넘긴 COMMIT 안에서** 돈다(프레임 옮기기 + fsync 둘).
//   그래서 길 하루 플러시 묶음 · 장부 · 저장 큐 같은 쓰기가 아무 틱에서나 15~44 ms 를 문다(T688 탐침 — 묶음 크기와 무관).
//   켬: ① 이 연결의 자동 체크포인트를 끈다(`wal_autocheckpoint = 0`) ② 같은 파일을 연 **일꾼 스레드**(worker_threads · 제 연결)가
//      `PRAGMA wal_checkpoint(PASSIVE)` 를 돈다 — 쓰는 쪽을 막지 않는 그 모드 ③ 언제 = 틱마다 WAL 머리(`-shm` 의 wal-index 머리 ·
//      SQLite 문서의 형식 — mxFrame · nBackfill)를 읽어 **옮기지 않은 프레임 ≥ 종전 문턱(이 연결이 읽은 `wal_autocheckpoint` 값)** 이고 일꾼이 쉬고 있으면 부른다.
//   ⇒ 값(행)은 같다 — 체크포인트는 같은 프레임을 DB 파일로 옮길 뿐이다. 내구성 표는 보고 §2.
//   ⚠머리 형식이 기대와 다르거나(판 · 쪽 크기) 일꾼이 서지 못하면 자동 체크포인트를 그대로 둔다(= 종전).
const T696_WAL = process.env.T696_ROAD_TAIL !== '0' && process.env.T696_WAL !== '0'   /* ★10-12 PM 착지 켬 기본 */;
const _wal = { on: false, n: 0, page: 0, shmFd: null, buf: null, worker: null, busy: false, req: 0, done: 0, ms: 0, maxMs: 0, frames: 0, maxPend: 0, err: 0, last: null };
function _walHead() {   // wal-index 머리 → { mxFrame, nBackfill } · 못 읽으면 null
  try {
    if (_wal.shmFd === null) _wal.shmFd = require('fs').openSync(DB_PATH + '-shm', 'r');
    const b = _wal.buf || (_wal.buf = Buffer.alloc(136));
    if (require('fs').readSync(_wal.shmFd, b, 0, 136, 0) < 136) return null;
    if (b.readUInt32LE(0) !== 3007000) return null;   // iVersion
    return { mxFrame: b.readUInt32LE(16), nBackfill: b.readUInt32LE(96) };
  } catch (e) { return null; }
}
function _walStart() {
  if (!T696_WAL || DB_PATH === ':memory:') return;
  try {
    const n = db.prepare('PRAGMA wal_autocheckpoint').get().wal_autocheckpoint;
    const page = db.prepare('PRAGMA page_size').get().page_size;
    const jm = db.prepare('PRAGMA journal_mode').get().journal_mode;
    if (!(n > 0) || !(page > 0) || String(jm).toLowerCase() !== 'wal') return;
    db.exec('BEGIN IMMEDIATE'); db.exec('COMMIT');   // -shm 을 세운다(머리를 읽을 수 있게)
    if (!_walHead()) { console.warn(`[${ZONE_ID}/db] ★[T696] WAL 머리를 못 읽는다 — 자동 체크포인트 그대로(종전)`); return; }
    const { Worker } = require('worker_threads');
    const w = new Worker(`
      const { parentPort, workerData } = require('worker_threads');
      const { DatabaseSync } = require('node:sqlite');
      const d = new DatabaseSync(workerData.path);
      d.exec('PRAGMA busy_timeout = 5000'); d.exec('PRAGMA synchronous = NORMAL');   // 본 연결과 같은 동기 수준(체크포인트 앞 WAL fsync · 뒤 DB fsync = 종전 자동 체크포인트와 같다)
      const st = d.prepare('PRAGMA wal_checkpoint(PASSIVE)');
      const { performance } = require('perf_hooks');
      parentPort.on('message', (m) => {
        if (m === 'close') { try { d.close(); } catch (e) {} process.exit(0); }
        const t0 = performance.now(); let r = null, err = null;
        try { r = st.get(); } catch (e) { err = e.message; }
        parentPort.postMessage({ r, err, ms: performance.now() - t0 });
      });`, { eval: true, workerData: { path: DB_PATH } });
    w.on('message', (m) => { _wal.busy = false; _wal.done++; _wal.ms += m.ms; if (m.ms > _wal.maxMs) _wal.maxMs = m.ms; _wal.last = m.r; if (m.err) _wal.err++; });
    w.on('error', (e) => { console.error(`[${ZONE_ID}/db] ★[T696] 체크포인트 일꾼 실패 — 자동 체크포인트로 되돌린다:`, e.message); _walStop(); });
    w.on('exit', () => { if (_wal.on) _walStop(); });
    w.unref();
    _wal.worker = w; _wal.n = n; _wal.page = page;
    db.exec('PRAGMA wal_autocheckpoint = 0');
    _wal.on = true;
    console.log(`[${ZONE_ID}/db] ★[T696] WAL 체크포인트 일꾼 켬 — 자동 체크포인트(${n}쪽) 끔 · 옮기지 않은 프레임 ≥ ${n} 이면 일꾼이 PASSIVE`);
  } catch (e) { console.warn(`[${ZONE_ID}/db] ★[T696] 일꾼을 못 세웠다 — 자동 체크포인트 그대로:`, e.message); _walStop(); }
}
function _walStop() {
  if (_wal.on) { try { db.exec(`PRAGMA wal_autocheckpoint = ${_wal.n}`); } catch (e) {} }
  _wal.on = false; _wal.busy = false;
  if (_wal.worker) { try { _wal.worker.postMessage('close'); } catch (e) {} _wal.worker = null; }
}
// 틱마다(존이 부른다) — 옮기지 않은 프레임이 문턱 이상이고 일꾼이 쉬면 체크포인트를 맡긴다
function walTick() {
  if (!_wal.on || _wal.busy) return;
  const h = _walHead(); if (!h) return;
  const pend = h.mxFrame - h.nBackfill;
  if (pend > _wal.maxPend) _wal.maxPend = pend;
  if (pend < _wal.n) return;
  _wal.busy = true; _wal.req++; _wal.frames += pend;
  try { _wal.worker.postMessage('ckpt'); } catch (e) { _wal.busy = false; }
}
function walPerf() { return T696_WAL ? { on: _wal.on, n: _wal.n, req: _wal.req, done: _wal.done, busy: _wal.busy, ms: +_wal.ms.toFixed(1), maxMs: +_wal.maxMs.toFixed(2), frames: _wal.frames, maxPend: _wal.maxPend, err: _wal.err, last: _wal.last } : null; }

db.exec(`
  CREATE TABLE IF NOT EXISTS resources (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    type       TEXT NOT NULL,
    x          REAL NOT NULL,
    y          REAL NOT NULL,
    hp         INTEGER NOT NULL,
    max_hp     INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS buildings (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    type       TEXT NOT NULL,
    owner_id   TEXT NOT NULL,
    owner_name TEXT NOT NULL,
    x          REAL NOT NULL,
    y          REAL NOT NULL,
    data       TEXT,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS mobs (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    type            TEXT NOT NULL,
    x               REAL NOT NULL,
    y               REAL NOT NULL,
    hp              INTEGER NOT NULL,
    max_hp          INTEGER NOT NULL,
    tame_owner      TEXT,
    tame_owner_name TEXT,
    created_at      INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS claims (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    owner_id   TEXT NOT NULL,
    owner_name TEXT NOT NULL,
    x          REAL NOT NULL,
    y          REAL NOT NULL,
    w          REAL NOT NULL,
    h          REAL NOT NULL,
    created_at INTEGER NOT NULL
  );
  -- Phase 12.2.e: 시드 자원 중 채집된 것만 기록 (그 외엔 매번 시드로 재생성)
  CREATE TABLE IF NOT EXISTS harvested_seeds (
    seed_key      TEXT PRIMARY KEY,
    harvested_at  INTEGER NOT NULL
  );
  -- 광맥 셀 번영도 (lazy: prosperity + last_t timestamp). 만땅 회복 시 레코드 삭제 → 테이블 작게 유지.
  CREATE TABLE IF NOT EXISTS mined_cells (
    cell_key    TEXT PRIMARY KEY,
    prosperity  REAL NOT NULL,
    last_t      INTEGER NOT NULL
  );
  -- 건물 lazy-load: 청크(좌표 범위)별 조회용 인덱스. activateChunk가 (x,y) 범위로 SELECT.
  CREATE INDEX IF NOT EXISTS idx_buildings_xy ON buildings(x, y);
`);

// === resources ===
// ★★[T124 2026-09-06] **심은 날**을 같이 적는다 — 자란 단계가 그 수의 함수다(T122 와 같은 시계).
//   마이그레이션 문법은 `mined_cells`·`harvested_seeds` 와 같다(PRAGMA 로 보고 없으면 ALTER).
//   ⚠`created_at` 은 **벽시계 ms** 라 게임일로 못 쓴다(T108·T122 가 배운 그 자리).
{ const _rs = db.prepare('PRAGMA table_info(resources)').all().map(c => c.name);
  if (!_rs.includes('planted_day')) db.exec('ALTER TABLE resources ADD COLUMN planted_day INTEGER NOT NULL DEFAULT -1');
  if (!_rs.includes('species')) db.exec("ALTER TABLE resources ADD COLUMN species TEXT NOT NULL DEFAULT ''"); }
const stmtGetResources = db.prepare('SELECT * FROM resources');
const stmtInsertResource = db.prepare(
  'INSERT INTO resources (type, x, y, hp, max_hp, created_at, planted_day, species) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
);
const stmtUpdateResourceHp = db.prepare('UPDATE resources SET hp = ? WHERE id = ?');
const stmtDeleteResource = db.prepare('DELETE FROM resources WHERE id = ?');

function getResources() { return stmtGetResources.all(); }
function insertResource(r) {
  const result = stmtInsertResource.run(r.type, r.x, r.y, r.hp, r.max_hp, Date.now(),
    Number.isFinite(r.planted_day) ? Math.floor(r.planted_day) : -1, r.species || '');
  return result.lastInsertRowid;
}
function updateResourceHp(id, hp) { stmtUpdateResourceHp.run(hp, id); }
function deleteResource(id) { stmtDeleteResource.run(id); }

// === buildings ===
// §4-4 Stage 4A 마이그레이션 — village_id 컬럼(nullable, 추가 전용). 시뮬 마을(villages.js)이
//   실물화한 회관·집 행에만 채워짐(레거시·플레이어 건물은 전부 NULL — 기존 행 불변).
try {
  const bcols = db.prepare('PRAGMA table_info(buildings)').all().map(c => c.name);
  if (!bcols.includes('village_id')) {
    db.exec('ALTER TABLE buildings ADD COLUMN village_id INTEGER');
    console.log(`[${ZONE_ID}/db] buildings.village_id 컬럼 추가됨 (§4-4 Stage 4A)`);
  }
} catch (e) {}
const stmtGetBuildings = db.prepare('SELECT * FROM buildings');
// 건물 lazy-load: 청크 좌표 범위 [x0,x1) × [y0,y1) 안 건물만. half-open이라 청크 경계 건물이
//   정확히 한 청크에만 속함(중복/누락 없음). idx_buildings_xy 인덱스로 빠름.
const stmtGetBuildingsInRect = db.prepare(
  'SELECT * FROM buildings WHERE x >= ? AND x < ? AND y >= ? AND y < ?'
);
const stmtInsertBuilding = db.prepare(
  'INSERT INTO buildings (type, owner_id, owner_name, x, y, data, created_at, village_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
);
const stmtInsertBuildingId = db.prepare('INSERT INTO buildings (id, type, owner_id, owner_name, x, y, data, created_at, village_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
const stmtUpdateBuildingData = db.prepare('UPDATE buildings SET data = ? WHERE id = ?');
const stmtDeleteBuilding = db.prepare('DELETE FROM buildings WHERE id = ?');

function getBuildings() { return stmtGetBuildings.all(); }
function getBuildingsInRect(x0, y0, x1, y1) { return stmtGetBuildingsInRect.all(x0, x1, y0, y1); }
function insertBuilding(b, id) {
  if (id != null && !Number.isSafeInteger(id)) throw new Error('building id must be a safe integer');
  const args = [b.type, b.owner_id, b.owner_name, b.x, b.y, b.data || null, Date.now(), b.village_id != null ? b.village_id : null];
  const result = id == null ? stmtInsertBuilding.run(...args) : stmtInsertBuildingId.run(id, ...args);
  return result.lastInsertRowid;
}
function updateBuildingData(id, dataJson) { stmtUpdateBuildingData.run(dataJson, id); }
function deleteBuilding(id) { stmtDeleteBuilding.run(id); }

// === mobs ===
// 마이그레이션 — tame_owner 컬럼 없으면 추가
try {
  const cols = db.prepare("PRAGMA table_info(mobs)").all().map(c => c.name);
  if (!cols.includes('tame_owner')) {
    db.exec('ALTER TABLE mobs ADD COLUMN tame_owner TEXT');
    console.log(`[${ZONE_ID}/db] mobs.tame_owner 컬럼 추가됨`);
  }
  if (!cols.includes('tame_owner_name')) {
    db.exec('ALTER TABLE mobs ADD COLUMN tame_owner_name TEXT');
    console.log(`[${ZONE_ID}/db] mobs.tame_owner_name 컬럼 추가됨`);
  }
} catch (e) {}

const stmtGetMobs = db.prepare('SELECT * FROM mobs');
const stmtInsertMob = db.prepare(
  'INSERT INTO mobs (type, x, y, hp, max_hp, created_at) VALUES (?, ?, ?, ?, ?, ?)'
);
const stmtUpdateMobState = db.prepare('UPDATE mobs SET x = ?, y = ?, hp = ?, tame_owner = ?, tame_owner_name = ? WHERE id = ?');
const stmtDeleteMob = db.prepare('DELETE FROM mobs WHERE id = ?');

function getMobs() { return stmtGetMobs.all(); }
function insertMob(m) {
  const result = stmtInsertMob.run(m.type, m.x, m.y, m.hp, m.max_hp, Date.now());
  return result.lastInsertRowid;
}
function updateMobState(id, x, y, hp, tameOwner, tameOwnerName) {
  stmtUpdateMobState.run(x, y, hp, tameOwner || null, tameOwnerName || null, id);
}
function deleteMob(id) { stmtDeleteMob.run(id); }

// === claims ===
// ★★[T45 2026-09-02 재민 확정] **잃어버린 필드의 복구 + 상태기 세 열.**
//   §0 실측: 스키마가 `(id, owner_id, owner_name, x, y, w, h, created_at)` 뿐이라
//   **재시작하면 사람 클레임의 종류가 전부 `undefined` 가 됐다**(NPC 마을 영토는 부팅마다
//   메모리에 다시 만들어져 무사했다 — **사람 것만 잃었다**). 파생 셋:
//     ⓐ `countMyClaims` 의 `else p++` 로 임시·길드가 개인 슬롯을 먹는다
//     ⓑ `findGuildClaimContaining` 이 늘 null ⇒ 개인 사유지를 새로 못 짓는다
//     ⓒ `listRespawnOptions` 가 종류로 거르므로 **자기 사유지가 부활 지점에서 사라진다**
//   ⇒ 다섯 열을 더한다. 옛 행은 `'personal'` 로 이행한다 — **현행 부팅이 사실상 그렇게 취급해 왔다**
//     (`countMyClaims` 의 `else p++`). 값을 지어내는 게 아니라 **이미 하던 해석을 적어 두는 것**이다.
//   ⚠`ALTER TABLE ADD COLUMN` 은 IF NOT EXISTS 가 없다 — `mined_cells` 선례대로 PRAGMA 로 본다.
{
  const _cc = db.prepare('PRAGMA table_info(claims)').all().map((c) => c.name);
  if (!_cc.includes('kind')) {
    db.exec("ALTER TABLE claims ADD COLUMN kind TEXT");
    db.exec("UPDATE claims SET kind = 'personal' WHERE kind IS NULL");   // ★옛 행 이행(위 주석)
  }
  if (!_cc.includes('guild_tribe_id')) db.exec('ALTER TABLE claims ADD COLUMN guild_tribe_id INTEGER');
  if (!_cc.includes('state'))    db.exec("ALTER TABLE claims ADD COLUMN state TEXT NOT NULL DEFAULT 'active'");
  if (!_cc.includes('held_by'))  db.exec('ALTER TABLE claims ADD COLUMN held_by TEXT');
  if (!_cc.includes('state_at')) db.exec('ALTER TABLE claims ADD COLUMN state_at INTEGER NOT NULL DEFAULT 0');
  // ★[T1305 → T1332 → ★T1343] 돌봄 = **청크 계량기 줄**(주인 · 청크 좌표 → 관리도 `m` · 마지막 셈 시각 `t` ms) · 다른 존 칸 기억(`deed_owners`).
  //   **켬 판에서만** 만든다(끔 = 스키마 그대로 · 바이트 같음). T1305 의 칸마다 두 열(`care_n` · `care_w`)은 안 쓴다(켬 판 DB 없음 — 라이브 끔).
  //   줄이 없는 내 칸(켜기 앞의 옛 칸)은 첫 셈이 가득으로 잡는다(`deeds.init` · 켜는 순간 줄지 않는다).
  if (process.env.T1305_DEEDS !== '0') {   // ★[T1428 -on 후보] 켬 기본
    db.exec('CREATE TABLE IF NOT EXISTS deed_chunks (owner_id TEXT NOT NULL, cx INTEGER NOT NULL, cy INTEGER NOT NULL, m REAL, t INTEGER, PRIMARY KEY (owner_id, cx, cy))');
    // ★[T1343] 계량기 꼴(관리도 `m` · 마지막 셈 시각 `t` ms) — T1332 꼴(`w` · `n0`)로 선 표는 두 열을 붙인다(옛 줄은 NULL → 첫 셈이 가득으로 잡는다)
    const _dc = db.prepare('PRAGMA table_info(deed_chunks)').all().map((c) => c.name);
    if (!_dc.includes('m')) db.exec('ALTER TABLE deed_chunks ADD COLUMN m REAL');
    if (!_dc.includes('t')) db.exec('ALTER TABLE deed_chunks ADD COLUMN t INTEGER');
    db.exec('CREATE TABLE IF NOT EXISTS deed_owners (owner_id TEXT PRIMARY KEY, others INTEGER NOT NULL DEFAULT 0)');   // ★[T1343] 다른 존의 내 칸(마지막으로 본 몸 칸)
    // ★[T1386] 빚(`debt` 점수 · `dt` 빚 셈 시각 ms · `lost` 나가 있는 동안 풀린 칸) — 사람 하나의 것(존 안 · 몸 칸 `deeds.d` 곁)
    const _do = db.prepare('PRAGMA table_info(deed_owners)').all().map((c) => c.name);
    if (!_do.includes('debt')) db.exec('ALTER TABLE deed_owners ADD COLUMN debt REAL');
    if (!_do.includes('dt')) db.exec('ALTER TABLE deed_owners ADD COLUMN dt INTEGER');
    if (!_do.includes('lost')) db.exec('ALTER TABLE deed_owners ADD COLUMN lost INTEGER');
    if (!_do.includes('home')) db.exec('ALTER TABLE deed_owners ADD COLUMN home TEXT');   // ★[T1428] 본거지 집(존이 오프라인 주인의 빚 풀림 · 깨어날 자리에 쓴다 · 몸 칸 `deeds.h` 의 존 쪽 사본 — 몸이 정본)
  }
}
const stmtGetClaims = db.prepare('SELECT * FROM claims');
const stmtInsertClaim = db.prepare(
  'INSERT INTO claims (owner_id, owner_name, x, y, w, h, created_at, kind, guild_tribe_id, state, held_by, state_at)'
  + ' VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
);
const stmtUpdateClaimState = db.prepare('UPDATE claims SET state = ?, held_by = ?, state_at = ? WHERE id = ?');
const stmtUpdateClaimOwner = db.prepare(
  'UPDATE claims SET owner_id = ?, owner_name = ?, kind = ?, state = ?, held_by = ?, state_at = ? WHERE id = ?'
);
const stmtDeleteClaim = db.prepare('DELETE FROM claims WHERE id = ?');
function getClaims() { return stmtGetClaims.all(); }
function insertClaim(c) {
  const now = Date.now();
  const result = stmtInsertClaim.run(c.owner_id, c.owner_name, c.x, c.y, c.w, c.h, now,
    c.kind || 'personal', c.guild_tribe_id == null ? null : c.guild_tribe_id,
    c.state || 'active', c.held_by == null ? null : c.held_by, c.state_at == null ? now : c.state_at);
  return result.lastInsertRowid;
}
// ★[T45] 상태 전이 · 셀 승계 — 메모리 클레임을 고친 **바로 그 자리**에서 같이 부른다.
//   (부재 상태기는 재기동을 넘어 살아야 한다 — 안 그러면 재시작이 곧 사면이다.)
function updateClaimState(dbId, state, heldBy, stateAt) {
  if (!dbId) return false;
  try { stmtUpdateClaimState.run(String(state || 'active'), heldBy == null ? null : String(heldBy), (stateAt | 0) || Date.now(), dbId); return true; }
  catch (e) { return false; }
}
function updateClaimOwner(dbId, ownerId, ownerName, kind, state, heldBy, stateAt) {
  if (!dbId) return false;
  try {
    stmtUpdateClaimOwner.run(String(ownerId), String(ownerName || ''), String(kind || 'personal'),
      String(state || 'active'), heldBy == null ? null : String(heldBy), (stateAt | 0) || Date.now(), dbId);
    return true;
  } catch (e) { return false; }
}
// ★[T1332] 돌봄 청크 줄(켬 판에서만 불린다 — 표가 있을 때만 준비한다)
let _stmtDcAll = null, _stmtDcPut = null, _stmtDcDel = null;
function getDeedChunks() { try { if (!_stmtDcAll) _stmtDcAll = db.prepare('SELECT * FROM deed_chunks'); return _stmtDcAll.all(); } catch (e) { return []; } }
function saveDeedChunk(ownerId, cx, cy, m, t) {
  try { if (!_stmtDcPut) _stmtDcPut = db.prepare('INSERT INTO deed_chunks (owner_id, cx, cy, m, t) VALUES (?, ?, ?, ?, ?) ON CONFLICT(owner_id, cx, cy) DO UPDATE SET m = excluded.m, t = excluded.t');
    _stmtDcPut.run(String(ownerId), cx | 0, cy | 0, Number.isFinite(+m) ? +m : null, Number.isFinite(+t) ? Math.round(+t) : null); return true; } catch (e) { return false; }
}
let _stmtDoAll = null, _stmtDoPut = null;
function getDeedOwners() { try { if (!_stmtDoAll) _stmtDoAll = db.prepare('SELECT * FROM deed_owners'); return _stmtDoAll.all(); } catch (e) { return []; } }
function saveDeedOwner(ownerId, others) { try { if (!_stmtDoPut) _stmtDoPut = db.prepare('INSERT INTO deed_owners (owner_id, others) VALUES (?, ?) ON CONFLICT(owner_id) DO UPDATE SET others = excluded.others'); _stmtDoPut.run(String(ownerId), others | 0); return true; } catch (e) { return false; } }
let _stmtDdPut = null;
function saveDeedDebt(ownerId, debt, dt, lost) { try { if (!_stmtDdPut) _stmtDdPut = db.prepare('INSERT INTO deed_owners (owner_id, others, debt, dt, lost) VALUES (?, 0, ?, ?, ?) ON CONFLICT(owner_id) DO UPDATE SET debt = excluded.debt, dt = excluded.dt, lost = excluded.lost'); _stmtDdPut.run(String(ownerId), +debt || 0, dt == null ? null : Math.round(dt), lost | 0); return true; } catch (e) { return false; } }   // ★[T1386] 빚 줄
let _stmtDhPut = null;
function saveDeedHome(ownerId, home) { try { if (!_stmtDhPut) _stmtDhPut = db.prepare('INSERT INTO deed_owners (owner_id, others, home) VALUES (?, 0, ?) ON CONFLICT(owner_id) DO UPDATE SET home = excluded.home'); _stmtDhPut.run(String(ownerId), home == null ? null : JSON.stringify(home)); return true; } catch (e) { return false; } }
function deleteDeedChunk(ownerId, cx, cy) { try { if (!_stmtDcDel) _stmtDcDel = db.prepare('DELETE FROM deed_chunks WHERE owner_id = ? AND cx = ? AND cy = ?'); _stmtDcDel.run(String(ownerId), cx | 0, cy | 0); return true; } catch (e) { return false; } }
function deleteClaim(dbId) { if (!dbId) return false; try { stmtDeleteClaim.run(dbId); return true; } catch (e) { return false; } }

// === harvested_seeds (procedural 자원 채집 기록) ===
// ★★[T122 2026-09-05 재민 확정] **벤 게임일**을 같이 적는다 — 재생이 그 수의 함수다.
//   ⚠종전 `harvested_at` 은 **벽시계 ms** 다. 그것으로 게임일을 유도하면 안 된다:
//     벽시계 파생(`zoneGameDay`)과 econ 틱 카운터(`world.day`)는 따라잡기가 없어 **영구히 어긋난다**
//     (T108 이 밭에서 배운 그 교훈 — "밭 시계는 게임일 하나다"). ⇒ 게임일을 **그대로** 적는다.
//   마이그레이션은 `mined_cells` 와 같은 문법(PRAGMA 로 보고 없으면 ALTER) · 옛 행은 −1 로 들어오고
//   부팅 때 zone.js 가 **승격일**을 채운다(= 지금부터 자라기 시작한다 · 즉시 성목이 되지 않는다).
{ const _hs = db.prepare('PRAGMA table_info(harvested_seeds)').all().map(c => c.name);
  if (!_hs.includes('harvested_day')) db.exec('ALTER TABLE harvested_seeds ADD COLUMN harvested_day INTEGER NOT NULL DEFAULT -1'); }
// ★★[T426 2026-09-26] **마지막으로 벤 날이 정본이다** — `INSERT OR IGNORE` → `ON CONFLICT … DO UPDATE`(이 파일의 갱신 문법).
//   종전엔 이미 있는 씨를 다시 베면 메모리(`harvestedSeeds`)는 새 날, DB 는 **옛 날**이었다 ⇒ 재부팅이 옛 날을 읽어
//   다시 벤 그루가 옛 단계(다 자란 나무)로 **바로 돌아왔다**(T378 §1-4 · T398 §1-2). 이제 DB = 메모리.
const stmtInsertHarvested = db.prepare('INSERT INTO harvested_seeds (seed_key, harvested_at, harvested_day) VALUES (?, ?, ?) ON CONFLICT(seed_key) DO UPDATE SET harvested_at = excluded.harvested_at, harvested_day = excluded.harvested_day');
const stmtGetAllHarvested = db.prepare('SELECT seed_key, harvested_day FROM harvested_seeds');
const stmtSetHarvestedDay = db.prepare('UPDATE harvested_seeds SET harvested_day = ? WHERE harvested_day < 0');
function insertHarvestedSeed(key, gameDay) {
  stmtInsertHarvested.run(key, Date.now(), Number.isFinite(gameDay) ? Math.floor(gameDay) : -1);
}
/** `[{ seed_key, harvested_day }]` — 옛 행은 `harvested_day = -1`(부팅 때 승격한다). */
function getAllHarvestedSeeds() { return stmtGetAllHarvested.all(); }
// ★★[T341 2026-09-21] **벤 기록을 지우는 문** — 그 그루가 다시 자랐다는 뜻이다(마을 숲 로지스틱 재생).
//   ⚠T122 의 그루터기 시계(22 게임년)와 **다른 법**이다: 마을 반경 안의 숲은 그 마을이 관리하는 숲이라
//     로지스틱으로 돌아오고, 그 바깥은 T122 그대로다. 어느 법이 어디까지인지는 회부(보고/T341 §회부).
const stmtDelHarvested = db.prepare('DELETE FROM harvested_seeds WHERE seed_key = ?');
function deleteHarvestedSeed(key) {
  if (!key) return 0;
  try { return stmtDelHarvested.run(key).changes || 0; } catch (e) { return 0; }
}
/** 옛 행 승격 — 벤 날을 **승격일**로 적는다. 바뀐 행 수를 돌려준다(로그 한 줄용). */
function promoteHarvestedDays(gameDay) {
  if (!Number.isFinite(gameDay)) return 0;
  try { return stmtSetHarvestedDay.run(Math.floor(gameDay)).changes || 0; } catch (e) { return 0; }
}

// === mined_cells (광맥 셀 번영도 — lazy refill) ===
// ★[11차 채광 재설계] prosperity 컬럼은 이제 **잔여 재고**(0..ORE_K=1000)를 담는다.
//   swings       = 그 셀에 쌓인 타수(0..59). **셀에 쌓이므로** 두 사람이 같이 파면 60타를 나눠 채운다(2인 1조).
//   migrated_v11 = 구 스키마(번영도 0..100) 이행 완료 표시 — 부팅 때 한 번만 비율 변환(zone.js).
{ const _mc = db.prepare('PRAGMA table_info(mined_cells)').all().map(c => c.name);
  if (!_mc.includes('swings')) db.exec('ALTER TABLE mined_cells ADD COLUMN swings REAL NOT NULL DEFAULT 0');
  if (!_mc.includes('migrated_v11')) db.exec('ALTER TABLE mined_cells ADD COLUMN migrated_v11 INTEGER NOT NULL DEFAULT 0');
  // ★kgsum = 그 셀에 쌓인 **무게 기여 합**. 덩이 무게를 막타가 아니라 타격별 가중평균으로 내기 위함(재민 지적).
  if (!_mc.includes('kgsum')) db.exec('ALTER TABLE mined_cells ADD COLUMN kgsum REAL NOT NULL DEFAULT 0'); }
const stmtUpsertMined = db.prepare('INSERT INTO mined_cells (cell_key, prosperity, last_t, swings, kgsum, migrated_v11) VALUES (?, ?, ?, ?, ?, 1) ON CONFLICT(cell_key) DO UPDATE SET prosperity=excluded.prosperity, last_t=excluded.last_t, swings=excluded.swings, kgsum=excluded.kgsum, migrated_v11=1');
const stmtGetAllMined = db.prepare('SELECT cell_key, prosperity, last_t, swings, kgsum, migrated_v11 FROM mined_cells');
const stmtDeleteMined = db.prepare('DELETE FROM mined_cells WHERE cell_key = ?');
function upsertMinedCell(key, stock, lastT, swings, kgsum) { stmtUpsertMined.run(key, stock, lastT, swings || 0, kgsum || 0); }
function getAllMinedCells() { return stmtGetAllMined.all(); }
function deleteMinedCell(key) { stmtDeleteMined.run(key); }

// === 낚시 v2 [재민 확정 2026-08-26] — 어장 셀 재고 ===========================
//   `mined_cells` 와 **같은 문법**: 만땅인 셀은 저장하지 않는다(암묵적 만땅) → 테이블이 작다.
//   stock = 그 셀에 남은 어군(0..FISH_CELL_K) · last_t = 마지막 갱신(로지스틱 lazy 적분의 기준)
db.exec(`
  CREATE TABLE IF NOT EXISTS fish_cells (
    cell_key  TEXT PRIMARY KEY,
    stock     REAL NOT NULL,
    last_t    INTEGER NOT NULL
  );
`);
const stmtUpsertFish = db.prepare('INSERT INTO fish_cells (cell_key, stock, last_t) VALUES (?, ?, ?) ON CONFLICT(cell_key) DO UPDATE SET stock=excluded.stock, last_t=excluded.last_t');
const stmtGetAllFish = db.prepare('SELECT cell_key, stock, last_t FROM fish_cells');
const stmtDeleteFish = db.prepare('DELETE FROM fish_cells WHERE cell_key = ?');
function upsertFishCell(key, stock, lastT) { stmtUpsertFish.run(key, stock, lastT); }
function getAllFishCells() { return stmtGetAllFish.all(); }
function deleteFishCell(key) { stmtDeleteFish.run(key); }

// === ★★[T495 2026-09-28] 부분 수확 — 개체에 **남은 단위** ================================
//   `fish_cells`·`mined_cells` 와 **같은 문법**: 온전한 개체는 적지 않는다(암묵적 온전) → 표가 작다.
//   taken = 그 개체에서 이미 딴 단위(손 이름 → 수 · JSON). 다 따이면 행을 지우고 벤 장부(`harvested_seeds`)로 간다.
//   ★표는 **처음 부를 때** 짓는다 — 손잡이(`T495_PARTIAL_PICK` · ★[T510] 기본 켬 → 켠 존은 부팅에 장부를 읽으며 짓는다)를
//     끄면(`=0`) 존이 이 문을 한 번도 안 부르므로 DB 가 한 바이트도 안 바뀐다(끔 비트 동일 · 이 표는 켠 팔만의 것이다).
let _pickedStmts = null;
function _picked() {
  if (_pickedStmts) return _pickedStmts;
  db.exec(`
    CREATE TABLE IF NOT EXISTS picked_seeds (
      seed_key  TEXT PRIMARY KEY,
      taken     TEXT NOT NULL
    );
  `);
  _pickedStmts = {
    up: db.prepare('INSERT INTO picked_seeds (seed_key, taken) VALUES (?, ?) ON CONFLICT(seed_key) DO UPDATE SET taken=excluded.taken'),
    all: db.prepare('SELECT seed_key, taken FROM picked_seeds'),
    del: db.prepare('DELETE FROM picked_seeds WHERE seed_key = ?'),
  };
  return _pickedStmts;
}
function upsertPickedSeed(key, taken) { _picked().up.run(key, taken); }
function getAllPickedSeeds() { return _picked().all.all(); }
function deletePickedSeed(key) { if (!key) return 0; try { return _picked().del.run(key).changes || 0; } catch (e) { return 0; } }

// === ★★[T978 2026-10-28] 덜 벤 시드 자연물의 남은 hp ================================
//   `picked_seeds`(T495) · `fish_cells` · `mined_cells` 와 **같은 문법**: 온전한 개체는 적지 않는다(암묵적 온전) → 표가 작다.
//   type = 그 hp 를 받은 개체의 종(나무 · 바위 · 광맥 …) — 같은 시드 키가 다른 단계(그루터기 · 묘목)로 다시 서면 그 줄은 안 맞는다.
//   ★표는 **처음 부를 때** 짓는다 — 손잡이(`T978_SEED_HP` 켬 기본)를 끄면(`=0`) 존이 이 문을 한 번도 안 부르므로 DB 가 한 바이트도 안 바뀐다.
let _seedHpStmts = null;
function _seedHp() {
  if (_seedHpStmts) return _seedHpStmts;
  db.exec(`
    CREATE TABLE IF NOT EXISTS seed_hp (
      seed_key  TEXT PRIMARY KEY,
      type      TEXT NOT NULL,
      hp        REAL NOT NULL
    );
  `);
  _seedHpStmts = {
    up: db.prepare('INSERT INTO seed_hp (seed_key, type, hp) VALUES (?, ?, ?) ON CONFLICT(seed_key) DO UPDATE SET type=excluded.type, hp=excluded.hp'),
    all: db.prepare('SELECT seed_key, type, hp FROM seed_hp'),
    del: db.prepare('DELETE FROM seed_hp WHERE seed_key = ?'),
  };
  return _seedHpStmts;
}
function upsertSeedHp(key, type, hp) { _seedHp().up.run(key, type, hp); }
function getAllSeedHp() { return _seedHp().all.all(); }
function deleteSeedHp(key) { if (!key) return 0; try { return _seedHp().del.run(key).changes || 0; } catch (e) { return 0; } }
// ★★[T1616] 깎인 나무의 깎은 몫(cm²) — 켠 팔만(`T1616_FELL_WORK=1`). 표는 **처음 부를 때** 짓는다 — 끄면 존이 이 문을 한 번도 안 부르므로 DB 가 한 바이트도 안 바뀐다.
//   나무 행의 `hp` 는 안 건드린다(끔이 이 DB 를 다시 열면 온전한 나무 · 이 표는 끔이 안 보는 칸). res_key = 시드 키 또는 'd'+DB 행 id.
let _fellCutStmts = null;
function _fellCut() {
  if (_fellCutStmts) return _fellCutStmts;
  db.exec(`
    CREATE TABLE IF NOT EXISTS fell_cut (
      res_key TEXT PRIMARY KEY,
      cut     REAL NOT NULL
    );
  `);
  _fellCutStmts = {
    up: db.prepare('INSERT INTO fell_cut (res_key, cut) VALUES (?, ?) ON CONFLICT(res_key) DO UPDATE SET cut=excluded.cut'),
    all: db.prepare('SELECT res_key, cut FROM fell_cut'),
    del: db.prepare('DELETE FROM fell_cut WHERE res_key = ?'),
  };
  return _fellCutStmts;
}
function upsertFellCut(key, cut) { _fellCut().up.run(key, cut); }
function getAllFellCut() { return _fellCut().all.all(); }
function deleteFellCut(key) { if (!key) return 0; try { return _fellCut().del.run(key).changes || 0; } catch (e) { return 0; } }

// === §4-4 Stage 1: NPC 마을 시뮬 (server/villages.js) — 추가 전용 스키마 ===
// 기존 테이블 불변. CREATE TABLE IF NOT EXISTS라 구DB에도 마이그레이션 안전.
//   villages: 마을 1행 = econ 인스턴스 1개. econ_state = tickVillage 재개에 필요한 전체
//             직렬화(JSON: npcs·storage·counts·housing·land·guild·treasury 등, villages.js serializeEcon).
//   village_buildings: village-layout.js generate() 산출(집·논·밭·회관)의 셀 단위 기록.
//                      cx/cy = 셀 좌표(×32px = 월드). floors: house만 의미(그 외 0).
// econ 일일 로그 테이블은 이번엔 생략(과설계 방지) — econ_state.history(최근 50 스냅샷)로 충분.
db.exec(`
  CREATE TABLE IF NOT EXISTS villages (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    zone        TEXT    NOT NULL,
    name        TEXT    NOT NULL,
    cx          INTEGER NOT NULL,
    cy          INTEGER NOT NULL,
    population  INTEGER NOT NULL DEFAULT 0,
    econ_state  TEXT,
    day         INTEGER NOT NULL DEFAULT 0,
    created_at  INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS village_buildings (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    village_id  INTEGER NOT NULL,
    type        TEXT    NOT NULL,
    cx          INTEGER NOT NULL,
    cy          INTEGER NOT NULL,
    floors      INTEGER NOT NULL DEFAULT 1,
    data        TEXT,
    created_at  INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_villages_zone ON villages(zone);
  CREATE INDEX IF NOT EXISTS idx_village_buildings_vid ON village_buildings(village_id);
  -- §4-4 Stage 4A: 청크 materialize가 셀 범위로 농지 타일을 직접 조회(비영속 실물화 — buildings 행 폭발 방지)
  CREATE INDEX IF NOT EXISTS idx_village_buildings_cell ON village_buildings(cx, cy);
  -- ★[T284] 전쟁 콜라이더 색인이 마을별 발자국 행(집·곳간)만 읽는다 — (마을, 종류) 색인이 없으면 마을당 전 행을 훑는다
  CREATE INDEX IF NOT EXISTS idx_village_buildings_vtype ON village_buildings(village_id, type);
`);
const stmtGetVillagesByZone = db.prepare('SELECT * FROM villages WHERE zone = ? ORDER BY id');
const stmtInsertVillage = db.prepare(
  'INSERT INTO villages (zone, name, cx, cy, population, econ_state, day, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
);
const stmtUpdateVillageState = db.prepare('UPDATE villages SET econ_state = ?, population = ?, day = ? WHERE id = ?');
const stmtInsertVillageBuilding = db.prepare(
  'INSERT INTO village_buildings (village_id, type, cx, cy, floors, data, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
);
const stmtGetVillageBuildings = db.prepare('SELECT * FROM village_buildings WHERE village_id = ?');
// ★★[T538 2026-09-30] **부팅 로드를 경계 있게** — 서울 한반도 존이 부팅 중 힙 978MB 에서 죽었다(restart 272).
//   8주 산 DB 의 `village_buildings` 154만 행 중 `terr` 120만(78%)을 마을마다 `SELECT *` 로 JS 객체로 올려
//   50마을치를 실물화 끝까지 쥐고 있었다(`_bRows` · 사본 부팅 heapUsed 최고 1,1xx MB).
//   ⇒ 읽는 자리만 나눈다(새 표 0 · 새 수 0 · 쓰기 0): 좌표 셋(`terr` · `nongzone` · 논밭)은 **배열 행으로 한 줄씩 흘려**
//     Set 에 넣고(객체 0 · 쥐지 않는다) · 구조물 행(집·곳간·집터·의뢰집·도랑·쉼터·회관)만 종전 `SELECT *` 꼴로 쥔다 ·
//     마당·광장·텃밭(부팅이 반지름 말고는 안 쓴다)은 SQL 이 반지름만 잰다.
//   ★순서 — 종전 `SELECT * … WHERE village_id = ?` 는 존 안에서 `idx_village_buildings_vid` 를 타 **id 순**으로 나왔다
//     (사본 부팅 실측: 논·밭이 섞인 `_farmSet` 의 삽입 순서가 id 순일 때만 종전과 같다 — type 순으로 뽑은 첫 판은 31마을이 순서만 달랐다).
//     Set 의 삽입 순서가 뒤 계산(영토 후보의 동점 · 실물화 행 순서)에 닿으므로 새 조회는 `ORDER BY id` 로 그 순서를 **글자로** 박는다(계획기에 안 맡긴다).
const T538_STRUCT_TYPES = "('granary','hall','house','housesite','phouse','psitework','ditch','shelter')";
const stmtVbCells = {
  terr: db.prepare("SELECT cx, cy FROM village_buildings WHERE village_id = ? AND type = 'terr' ORDER BY id"),
  nongzone: db.prepare("SELECT cx, cy FROM village_buildings WHERE village_id = ? AND type = 'nongzone' ORDER BY id"),
  farm: db.prepare("SELECT cx, cy, type FROM village_buildings WHERE village_id = ? AND type IN ('farmland','dryfield') ORDER BY id"),
  //   도랑 계획(`_ditchPlan` · 부팅 자가치유 때만)이 막는 나머지 행 — 종전엔 `_bRows` 안에 있었다
  //   ★[T1433] 영토 묶음 행(`terrseq`)도 영토다 — 막는 행이 아니다(옛 DB 엔 그 행이 없어 같은 행 · 같은 차례)
  other: db.prepare(`SELECT type, cx, cy FROM village_buildings WHERE village_id = ? AND type NOT IN ('terr','nongzone','terrseq') AND type NOT IN ${T538_STRUCT_TYPES} ORDER BY id`),
};
for (const k in stmtVbCells) { try { stmtVbCells[k].setReturnArrays(true); } catch (e) { /* 옛 node — 객체 행(느리지만 같은 값) */ } }
const stmtVbStruct = db.prepare(`SELECT * FROM village_buildings WHERE village_id = ? AND type IN ${T538_STRUCT_TYPES} ORDER BY id`);
//   반지름 — 종전 부팅은 **모든 행**의 hypot 최대를 쟀다. 제곱 거리 최대(정수 · SQLite 가 C 에서)인 행만 돌려준다 → JS 가 같은 `Math.hypot` 을 잰다.
const stmtVbFar = db.prepare(
  //   [T1176] 같은 번호(?1·?2·?3)를 되쓰면 맥 node v22.15 의 node:sqlite 가 "column index out of range" — 순번 `?` 만 쓰고 값은 호출에서 되푼다(결과 같음).
  'SELECT cx, cy FROM village_buildings WHERE village_id = ? AND ((cx - ?) * (cx - ?) + (cy - ?) * (cy - ?)) = ' +
  '(SELECT MAX((cx - ?) * (cx - ?) + (cy - ?) * (cy - ?)) FROM village_buildings WHERE village_id = ?)');
// ★[T284] 발자국이 있는 행만(집·의뢰집·쉼터·곳간) — 전쟁 콜라이더 색인용. 마을 한 곳 전체 행(농지 포함 ~5천)을 읽으면
//   51마을에 ~300ms 라 교전마다 틱이 멎는다(실측 · 보고/T284 §0-ⓓ). village_id 색인을 탄다.
const stmtGetVillageStructRows = db.prepare("SELECT type, cx, cy FROM village_buildings WHERE village_id = ? AND type IN ('house','phouse','shelter','granary')");
// §4-4 Stage 4A: 농지 셀 범위 조회 — 청크 활성화 시 lazy 실물화용. half-open(cx0≤cx<cx1)이라
//   buildings 렉트 조회와 같은 규약(청크 경계 중복/누락 없음). idx_village_buildings_cell 사용.
const stmtGetVillageFarmInCellRect = db.prepare(
  "SELECT * FROM village_buildings WHERE type IN ('farmland','dryfield','yard','plaza','garden') AND cx >= ? AND cx < ? AND cy >= ? AND cy < ?"   // ★실체화 동기: 부지(yard)·광장(plaza)·텃밭(garden) 지면 타일 추가(랩 정본 — 비영속 시각 타일, farmland 패턴)
);

// === §11 도적(server/bandits.js) — 소굴·도적단 상태(존당 1행 JSON — 규모 미니: 소굴≤3·단 소수) ===
// villages 패턴(추가 전용·CREATE TABLE IF NOT EXISTS — 구DB 마이그레이션 안전). ENABLE_BANDITS=0이어도
// 테이블 생성 자체는 무해(villages 테이블 관례와 동일 — 행은 도적 모듈만 쓴다).
db.exec(`
  CREATE TABLE IF NOT EXISTS bandit_state (
    zone       TEXT PRIMARY KEY,
    data       TEXT NOT NULL,
    day        INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL
  );
`);
// === [T728] world 메타 행 — 재기동이 잃던 world 수준 상태(econ 난수 · 번호 계수기 · 길 위 캐러밴 · 앵커). bandit_state 관례(존 하나 = 행 하나 · 추가 전용).
//   행은 `T728_RESTART_KEEP` 켬에서만 쓰인다(끔이면 테이블만 있고 행 0 — 무해).
db.exec(`
  CREATE TABLE IF NOT EXISTS world_meta (
    zone       TEXT PRIMARY KEY,
    data       TEXT NOT NULL,
    day        INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL
  );
`);
// === [T916] 못 닿은 사람 저장 줄 — central 이 내려가 있는 동안의 저장(로그아웃 · 주기 · 종료)을 사람마다 **가장 새 것 하나** 쥔다.
//   world_meta 관례(행 하나 = 열쇠 하나 · 추가 전용 · CREATE TABLE IF NOT EXISTS — 구DB 안전). 손잡이 `T916_SAVE_RETRY` 끔이면 행 0(아무도 안 쓴다).
//   seq = 존이 저장을 낸 차례(더 새 저장이 옛것을 덮는다 · 재기동해도 이어진다) · base = 이 존이 마지막으로 central 에 닿게 한 몸 칸의 sha1(다시 보낼 때 central 이 대조).
db.exec(`
  CREATE TABLE IF NOT EXISTS save_queue (
    player_id  TEXT PRIMARY KEY,
    seq        INTEGER NOT NULL,
    patch      TEXT NOT NULL,
    base       TEXT,
    queued_at  INTEGER NOT NULL
  );
`);
let _stmtSqPut = null, _stmtSqDel = null, _stmtSqAll = null, _stmtSqGet = null;
// 더 새 차례만 쓴다(옛 차례가 늦게 와도 새 줄을 안 덮는다) — 쓴 행 수(0 = 이미 더 새 줄이 있다)
function saveQueuePut(playerId, seq, patchJson, base, at) {
  if (!_stmtSqPut) _stmtSqPut = db.prepare(`INSERT INTO save_queue (player_id, seq, patch, base, queued_at) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(player_id) DO UPDATE SET seq = excluded.seq, patch = excluded.patch, base = excluded.base, queued_at = excluded.queued_at WHERE excluded.seq > save_queue.seq`);
  return _stmtSqPut.run(playerId, seq, patchJson, base == null ? null : base, at).changes;
}
// 그 차례 이하의 줄만 지운다(더 새 줄은 남는다) — 지운 행 수
function saveQueueDel(playerId, seq) {
  if (!_stmtSqDel) _stmtSqDel = db.prepare('DELETE FROM save_queue WHERE player_id = ? AND seq <= ?');
  return _stmtSqDel.run(playerId, seq).changes;
}
function saveQueueAll() {
  if (!_stmtSqAll) _stmtSqAll = db.prepare('SELECT player_id, seq, patch, base, queued_at FROM save_queue ORDER BY seq');
  return _stmtSqAll.all();
}
function saveQueueGet(playerId) {
  if (!_stmtSqGet) _stmtSqGet = db.prepare('SELECT player_id, seq, patch, base, queued_at FROM save_queue WHERE player_id = ?');
  return _stmtSqGet.get(playerId) || null;
}
// === §16 답압 길(server/roads.js) — 밟힌 셀만(희소·게으른 감쇠), 게임일 1회 dirty 배치 플러시 ===
// villages/bandit 관례(추가 전용·CREATE TABLE IF NOT EXISTS — 구DB 마이그레이션 안전). ENABLE_ROADS=0이면 행 0.
db.exec(`
  CREATE TABLE IF NOT EXISTS roads (
    zone       TEXT    NOT NULL,
    cell_key   INTEGER NOT NULL,
    v          REAL    NOT NULL,
    d          INTEGER NOT NULL,
    PRIMARY KEY (zone, cell_key)
  );
`);
const stmtGetRoadCells = db.prepare('SELECT cell_key, v, d FROM roads WHERE zone = ?');
const stmtUpsertRoadCell = db.prepare('INSERT INTO roads (zone, cell_key, v, d) VALUES (?, ?, ?, ?) ON CONFLICT(zone, cell_key) DO UPDATE SET v = excluded.v, d = excluded.d');
const stmtDeleteRoadCell = db.prepare('DELETE FROM roads WHERE zone = ? AND cell_key = ?');
function getRoadCells(zone) { return stmtGetRoadCells.all(zone); }
function upsertRoadCell(zone, key, v, d) { stmtUpsertRoadCell.run(zone, key | 0, v, d | 0); }
function deleteRoadCell(zone, key) { stmtDeleteRoadCell.run(zone, key | 0); }
// ★★[T1448 2026-11-23] 길 구역 묶음 행 — 구역(32칸)마다 한 줄(칸 자리 · 값 · 날 덩이 — `server/road-grid.js` encodeChunk) ·
//   손잡이 `T1448_ROAD_GRID` 켬일 때만 부른다 — 표는 처음 부를 때 선다(끔 = 표도 행도 0 · 종전 DB 꼴 그대로).
let _rcStmt = null;
function _rc() {
  if (_rcStmt) return _rcStmt;
  db.exec(`CREATE TABLE IF NOT EXISTS road_chunks (
    zone  TEXT    NOT NULL,
    ck    INTEGER NOT NULL,
    n     INTEGER NOT NULL,
    data  BLOB    NOT NULL,
    PRIMARY KEY (zone, ck)
  );`);
  _rcStmt = {
    get: db.prepare('SELECT ck, n, data FROM road_chunks WHERE zone = ? ORDER BY ck'),
    up: db.prepare('INSERT INTO road_chunks (zone, ck, n, data) VALUES (?, ?, ?, ?) ON CONFLICT(zone, ck) DO UPDATE SET n = excluded.n, data = excluded.data'),
    del: db.prepare('DELETE FROM road_chunks WHERE zone = ? AND ck = ?'),
    cnt: db.prepare('SELECT COUNT(*) AS n FROM road_chunks WHERE zone = ?'),
    cellCnt: db.prepare('SELECT COUNT(*) AS n FROM roads WHERE zone = ?'),
    cellDelAll: db.prepare('DELETE FROM roads WHERE zone = ?'),
    delAll: db.prepare('DELETE FROM road_chunks WHERE zone = ?'),
  };
  return _rcStmt;
}
function getRoadChunks(zone) { return _rc().get.all(zone); }
function upsertRoadChunk(zone, ck, n, data) { _rc().up.run(zone, ck | 0, n | 0, data); }
function deleteRoadChunk(zone, ck) { _rc().del.run(zone, ck | 0); }
function countRoadChunks(zone) { return _rc().cnt.get(zone).n; }
function countRoadCells(zone) { return _rc().cellCnt.get(zone).n; }
function deleteRoadCellsAll(zone) { return _rc().cellDelAll.run(zone).changes; }
function deleteRoadChunksAll(zone) { return _rc().delAll.run(zone).changes; }
//   끔 부팅이 부른다 — 표가 없으면 만들지 않고 0(켠 적 없는 DB = 종전 DB 꼴 그대로)
function hasRoadChunks(zone) {
  if (!_rcStmt && !db.prepare("SELECT 1 AS x FROM sqlite_master WHERE type = 'table' AND name = 'road_chunks'").get()) return 0;
  return countRoadChunks(zone);
}

// === [T42 2026-09-01] 교역로 캐시 영속 — 마을 쌍 A* 결과 =========================
//   왜: 콜드 A* 한 번이 **1.3~1.7초**다(실측). 캐시는 프로세스 메모리라 **재기동마다 다시 덥힌다**,
//   그리고 덥히는 일이 하필 **게임일 경계**에 몰린다(캐러밴이 그때 출발하므로).
//   ⇒ 계산을 싸게 만드는 게 아니라 **일어나지 않게** 한다. 같은 세계면 같은 답이라는 보증이
//     `sim/path-core.js` 머리 주석에 이미 적혀 있다: *"같은 두 점·같은 세계면 재계산이
//     같은 복도를 결정론으로 재현"*(왕복 대칭·직선 편향). 그래서 저장해도 답이 안 달라진다.
//
//   ★`sig` = **세계 서명**. 지형 데이터나 존 설정이 바뀌면 옛 경로를 못 믿는다 ⇒ 통째로 버린다.
//     런타임의 벽·다리 변화는 `invalidateTradeDistances` 가 이 표까지 비운다(같은 훅 · 한 자리).
//   ★`pts` 가 NULL = **불능쌍**(경로 없음). 그것도 캐시한다 — 메모리 캐시가 `null` 을 캐시하는 규약 그대로다.
db.exec(`
  CREATE TABLE IF NOT EXISTS trade_routes (
    zone TEXT NOT NULL,
    pair TEXT NOT NULL,
    sig  TEXT NOT NULL,
    pts  TEXT,
    PRIMARY KEY (zone, pair)
  );
`);
const stmtGetRoutes = db.prepare('SELECT pair, pts FROM trade_routes WHERE zone = ? AND sig = ?');
const stmtUpsertRoute = db.prepare('INSERT INTO trade_routes (zone, pair, sig, pts) VALUES (?, ?, ?, ?) ON CONFLICT(zone, pair) DO UPDATE SET sig = excluded.sig, pts = excluded.pts');
const stmtClearRoutes = db.prepare('DELETE FROM trade_routes WHERE zone = ?');
const stmtDelRoute = db.prepare('DELETE FROM trade_routes WHERE zone = ? AND pair = ?');   // ★[T1455] 다리 몫만 — 끊긴 다리를 지나던 쌍 하나
const stmtCountRoutes = db.prepare('SELECT COUNT(*) AS n FROM trade_routes WHERE zone = ?');
function getTradeRoutes(zone, sig) { return stmtGetRoutes.all(zone, String(sig)); }
function upsertTradeRoute(zone, pair, sig, ptsJson) { stmtUpsertRoute.run(zone, String(pair), String(sig), ptsJson === null ? null : String(ptsJson)); }
function clearTradeRoutes(zone) { return stmtClearRoutes.run(zone).changes | 0; }
// [land1093 · PM] deleteTradeRoute 는 T1440 쪽(아래)이 같은 SQL 로 이미 정의 — T1455 쪽 같은 이름 함수는 뺐다(stmtDelRoute 는 남김) · ★[T1495] 그 함수가 이 문(stmtDelRoute)을 부른다(T1440 표 열기 0 · 같은 SQL 두 벌 0)
function countTradeRoutes(zone) { return (stmtCountRoutes.get(zone) || {}).n | 0; }
// ★★[T1440] 처음 길(쌍마다 길이 · 줄 — 3배의 기준) · 쌍 하나 지우기 · 사유지 칸 "길이 지나는 칸" — 손잡이 `T1440_ROAD_RULE` 켬에서만 부른다
//   (표 · 열은 처음 부를 때 — CREATE TABLE IF NOT EXISTS · 열은 T45 규약대로 PRAGMA 로 보고 붙인다 · 구DB 안전 · 끔 = 표 0 · 열 0 · 행 0)
//   길을 닫는 조각의 표시는 건물 `data` 한 칸(`t1440c` — 행 0 · 표 0).
let _t1440Q = null;
function _t1440Db() {
  if (_t1440Q) return _t1440Q;
  db.exec('CREATE TABLE IF NOT EXISTS t1440_first (zone TEXT NOT NULL, pair TEXT NOT NULL, len REAL NOT NULL, pts TEXT, PRIMARY KEY (zone, pair))');
  _t1440Q = {
    fAll: db.prepare('SELECT pair, len, pts FROM t1440_first WHERE zone = ?'),
    fPut: db.prepare('INSERT INTO t1440_first (zone, pair, len, pts) VALUES (?, ?, ?, ?) ON CONFLICT(zone, pair) DO NOTHING'),
  };
  return _t1440Q;
}
function t1440FirstAll(zone) { return _t1440Db().fAll.all(zone).map((r) => { let pts = null; try { pts = r.pts ? JSON.parse(r.pts) : null; } catch (e) {} return [r.pair, r.len, pts]; }); }
function t1440FirstPut(zone, pair, len, ptsJson) { _t1440Db().fPut.run(zone, String(pair), +len, ptsJson == null ? null : String(ptsJson)); }
function deleteTradeRoute(zone, pair) { return stmtDelRoute.run(zone, String(pair)).changes | 0; }   // ★[T1495 · 족보 937] 쌍 하나 지우기 = 늘 있는 표(`trade_routes`)의 문 — T1440 표 열기(`_t1440Db` — `t1440_first` CREATE)를 안 거친다(T1455 만 켠 세계에 빈 T1440 표가 서던 것 · 같은 SQL · T1440 켬 = 부팅 `t1440FirstAll` 이 표를 연다)
//   사유지 칸 "길이 지나는 칸" — claims 열 하나(`t1440_pass` · 1 | NULL) · 부팅 로드는 `SELECT *` 가 읽는다(zone.js 사유지 로드)
let _t1440CP = null;
function t1440ClaimPass(dbId, v) {
  if (!dbId) return false;
  try {
    if (!_t1440CP) {
      const cc = db.prepare('PRAGMA table_info(claims)').all().map((c) => c.name);
      if (!cc.includes('t1440_pass')) db.exec('ALTER TABLE claims ADD COLUMN t1440_pass INTEGER');
      _t1440CP = db.prepare('UPDATE claims SET t1440_pass = ? WHERE id = ?');
    }
    _t1440CP.run(v ? 1 : null, dbId); return true;
  } catch (e) { return false; }
}

// === [배치 20 B] 동적 토양치 + 지질 플래그(server/soil.js) ===
// mined_cells 의 lazy 패턴을 그대로 베낀 것: **기준선에서 벗어난 셀만** 행을 갖는다.
//   v   = 절대 토양치 0..1000 (public/soil-base.js SOIL_MAX 눈금)
//   d   = 마지막 접근 게임일(게으른 리젠 — 일괄 패스 없음)
//   geo = 지질 플래그 비트: 1 = wasMountain(부서진 산터. 파괴가 없어도 값은 영속이라 남는다)
// ★geo 가 붙은 셀은 v 가 기준선에 도달해도 **행을 지우지 않는다**(지질은 회복되지 않는다).
db.exec(`
  CREATE TABLE IF NOT EXISTS soil_cells (
    zone       TEXT    NOT NULL,
    cell_key   INTEGER NOT NULL,
    v          REAL    NOT NULL,
    d          INTEGER NOT NULL,
    geo        INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (zone, cell_key)
  );
`);
const stmtGetSoilCells = db.prepare('SELECT cell_key, v, d, geo FROM soil_cells WHERE zone = ?');
const stmtUpsertSoilCell = db.prepare('INSERT INTO soil_cells (zone, cell_key, v, d, geo) VALUES (?, ?, ?, ?, ?) ON CONFLICT(zone, cell_key) DO UPDATE SET v = excluded.v, d = excluded.d, geo = excluded.geo');
const stmtDeleteSoilCell = db.prepare('DELETE FROM soil_cells WHERE zone = ? AND cell_key = ?');
function getSoilCells(zone) { return stmtGetSoilCells.all(zone); }
function upsertSoilCell(zone, key, v, d, geo) { stmtUpsertSoilCell.run(zone, key | 0, v, d | 0, geo | 0); }
function deleteSoilCell(zone, key) { stmtDeleteSoilCell.run(zone, key | 0); }

// === ★[T537 2026-09-30] 마을이 짓는 다리(T527) — 착공 후보 한 줄당 한 행(진척 · 크루 누적 · 완공 셀) ===
//   추가 전용 · CREATE TABLE IF NOT EXISTS(구DB 안전). 손잡이 `T527_BRIDGE_ACT` 끔이면 행 0(아무도 안 쓴다).
//   state = JSON { v, span, cells, stage, mat, adv, sum, added } · sig = 후보 셀 서명(후보 줄이 바뀌면 진척을 안 이어 붙인다) ·
//   done = 완공(존 부팅이 이 행의 `added` 셀을 다리 집합에 다시 올린다 — 재기동 뒤 같은 셀).
db.exec(`
  CREATE TABLE IF NOT EXISTS village_bridges (
    zone   TEXT    NOT NULL,
    site   INTEGER NOT NULL,
    sig    TEXT    NOT NULL,
    state  TEXT    NOT NULL,
    done   INTEGER NOT NULL DEFAULT 0,
    day    INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (zone, site)
  );
`);
const stmtGetVillageBridges = db.prepare('SELECT site, sig, state, done, day FROM village_bridges WHERE zone = ? ORDER BY site');
const stmtUpsertVillageBridge = db.prepare('INSERT INTO village_bridges (zone, site, sig, state, done, day) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(zone, site) DO UPDATE SET sig = excluded.sig, state = excluded.state, done = excluded.done, day = excluded.day');
function getVillageBridges(zone) { return stmtGetVillageBridges.all(zone); }
function upsertVillageBridge(zone, site, sig, stateJson, done, day) { stmtUpsertVillageBridge.run(zone, site | 0, String(sig), String(stateJson), done ? 1 : 0, day | 0); }

// === [2026-08-25 사건 레이어] 사건 장부 · 게시판 의뢰 — 추가 전용 스키마 ===
//   village_events   : 하루 경계 판정이 낸 사건. 마을당 EV_KEEP_DAYS 일치만 남기고 오래된 것부터 버린다.
//   village_requests : 게시판에 걸려 있는 납품 의뢰. (zone,vid,item) 유일 — 동일 품목 중복 금지가 스키마 계약이다.
//   ⚠ vid 는 `villages.id`(dbId). 마을이 지워지면 남는 행은 다음 부팅의 prune 이 걷는다.
db.exec(`
  CREATE TABLE IF NOT EXISTS village_events (
    id     INTEGER PRIMARY KEY AUTOINCREMENT,
    zone   TEXT    NOT NULL,
    vid    INTEGER NOT NULL,
    day    INTEGER NOT NULL,
    type   TEXT    NOT NULL,
    item   TEXT,
    mag    REAL    NOT NULL,
    meta   TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_village_events_vid ON village_events (zone, vid, day);
  CREATE TABLE IF NOT EXISTS village_requests (
    zone     TEXT    NOT NULL,
    vid      INTEGER NOT NULL,
    item     TEXT    NOT NULL,
    qty      REAL    NOT NULL,
    filled   REAL    NOT NULL DEFAULT 0,
    rew_item TEXT    NOT NULL,
    rew_qty  REAL    NOT NULL,
    day      INTEGER NOT NULL,
    PRIMARY KEY (zone, vid, item)
  );
`);
// === ★★[T18 2026-09-01] 연대기 — 잘리지 않는 큰 사건 표 (추가 전용 스키마) ===
//   왜 별도 표인가: `village_events` 는 `EV_KEEP_DAYS`(90일)마다 잘린다. 연표는 **해를 넘겨** 읽는
//   것이라 잘리는 표를 볼 수 없다. ⇒ 큰 사건(`events.isChronicle`)만 여기 남기고 **prune 하지 않는다.**
//   ⚠**사건 하나당 한 행**이다(마을×사건이 아니라). 어느 마을이 언제 들었는지는 도달표가
//     결정론적으로 되돌려 주므로 저장할 이유가 없다(파생값 미저장 — `spoil.js` 신선도와 같은 규약).
//   ⚠`meta` 를 안 담는다 — 연표 문장은 타입·품목·mag 만 쓴다. 담으면 영구 보관 부피가 몇 배가 된다.
db.exec(`
  CREATE TABLE IF NOT EXISTS village_chronicle (
    id   INTEGER PRIMARY KEY AUTOINCREMENT,
    zone TEXT    NOT NULL,
    vid  INTEGER NOT NULL,
    day  INTEGER NOT NULL,
    type TEXT    NOT NULL,
    item TEXT,
    mag  REAL    NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_village_chronicle ON village_chronicle (zone, day);
`);
// === ★[T779 2026-10-18] 겨울나기(T20) 표 `village_winter`(그 해 겨울 프로젝트의 양 · 기여자 이름)는 걷었다 ===============
//   겨울나기 공동 프로젝트가 없어졌다(재민 10-15) — 이 표를 쓰고 읽던 `server/winter.js` 도 걷었다.
//   ⚠옛 DB 에 이미 있는 표는 **지우지 않는다**(DROP 0 — 아무도 안 읽을 뿐이다 · 판정은 연표의 `WINTER_*` 사건이 영구히 든다).

const stmtInsertVillageChronicle = db.prepare('INSERT INTO village_chronicle (zone, vid, day, type, item, mag) VALUES (?, ?, ?, ?, ?, ?)');
const stmtGetVillageChronicle = db.prepare('SELECT vid, day, type, item, mag FROM village_chronicle WHERE zone = ? ORDER BY day');
const stmtCountVillageChronicle = db.prepare('SELECT COUNT(*) AS n FROM village_chronicle WHERE zone = ?');
function insertVillageChronicle(zone, e) {
  stmtInsertVillageChronicle.run(zone, e.vid | 0, e.day | 0, String(e.type), e.item == null ? null : String(e.item), +e.mag || 0);
}
function getVillageChronicle(zone) { return stmtGetVillageChronicle.all(zone); }
function countVillageChronicle(zone) { const r = stmtCountVillageChronicle.get(zone); return (r && r.n) | 0; }

const stmtInsertVillageEvent = db.prepare('INSERT INTO village_events (zone, vid, day, type, item, mag, meta) VALUES (?, ?, ?, ?, ?, ?, ?)');
const stmtGetVillageEvents = db.prepare('SELECT vid, day, type, item, mag, meta FROM village_events WHERE zone = ? AND day >= ? ORDER BY day');
const stmtPruneVillageEvents = db.prepare('DELETE FROM village_events WHERE zone = ? AND day < ?');
function insertVillageEvent(zone, e) {
  stmtInsertVillageEvent.run(zone, e.vid | 0, e.day | 0, String(e.type), e.item == null ? null : String(e.item),
    +e.mag || 0, e.meta ? JSON.stringify(e.meta) : null);
}
function getVillageEventsSince(zone, day) { return stmtGetVillageEvents.all(zone, day | 0); }
function pruneVillageEvents(zone, beforeDay) { stmtPruneVillageEvents.run(zone, beforeDay | 0); }

const stmtUpsertVillageRequest = db.prepare('INSERT INTO village_requests (zone, vid, item, qty, filled, rew_item, rew_qty, day) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(zone, vid, item) DO UPDATE SET qty = excluded.qty, filled = excluded.filled, rew_item = excluded.rew_item, rew_qty = excluded.rew_qty, day = excluded.day');
const stmtDeleteVillageRequest = db.prepare('DELETE FROM village_requests WHERE zone = ? AND vid = ? AND item = ?');
const stmtGetVillageRequests = db.prepare('SELECT vid, item, qty, filled, rew_item, rew_qty, day FROM village_requests WHERE zone = ?');
function upsertVillageRequest(zone, r) { stmtUpsertVillageRequest.run(zone, r.vid | 0, String(r.item), +r.qty || 0, +r.filled || 0, String(r.rewItem == null ? '' : r.rewItem), +r.rewQty || 0, r.day | 0); }   // ★[T1353] 켬(T1341)의 의뢰는 약속 칸이 비었다(null → '' — 'null' 글자로 안 남긴다 · 끔은 늘 품목이라 바이트 같음)
function deleteVillageRequest(zone, vid, item) { stmtDeleteVillageRequest.run(zone, vid | 0, String(item)); }
function getVillageRequests(zone) { return stmtGetVillageRequests.all(zone); }

const stmtGetBanditState = db.prepare('SELECT * FROM bandit_state WHERE zone = ?');
const stmtUpsertBanditState = db.prepare(
  'INSERT INTO bandit_state (zone, data, day, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(zone) DO UPDATE SET data = excluded.data, day = excluded.day, updated_at = excluded.updated_at'
);
const stmtGetWorldMeta = db.prepare('SELECT * FROM world_meta WHERE zone = ?');
const stmtUpsertWorldMeta = db.prepare('INSERT INTO world_meta (zone, data, day, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(zone) DO UPDATE SET data = excluded.data, day = excluded.day, updated_at = excluded.updated_at');
function getWorldMeta(zone) { return stmtGetWorldMeta.get(zone) || null; }
function upsertWorldMeta(zone, dataJson, day) { stmtUpsertWorldMeta.run(zone, dataJson, day | 0, Date.now()); }
// ★[T728] 마을 행 여럿 + 메타 행을 **한 트랜잭션**으로(종료 저장 · 하루 저장 끝) — 반쯤 쓰인 판이 남지 않게
// ★★[T1996 · 곳간 거래 일지 · 손잡이 `T1984_DOOR_JOURNAL`(villages.js) — 표는 처음 쓸 때 만든다 · 표가 없으면 아래 두 함수는 종전 문장 그대로]
//   플레이어 곳간 문이 원자 모드에서 온 세계 저장 대신 쓰는 "문 하나의 넣고 빼기" 줄(`granary-lots.journalEnd` 값). 마을 행이 쓰이면
//   **같은 트랜잭션에서** 그 마을 일지를 지운다(행에 든 문과 일지에 든 문이 겹치거나 비는 순간 0).
let _djOn = !!db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'village_door_journal'").get();
let _djIns = null, _djDel = null, _djAll = null, _djMax = null;
function _djPrep() {
  if (!_djOn) { db.exec('CREATE TABLE IF NOT EXISTS village_door_journal (zone TEXT NOT NULL, vid INTEGER NOT NULL, seq INTEGER NOT NULL, day INTEGER, at INTEGER, door TEXT, data TEXT NOT NULL, PRIMARY KEY (zone, vid, seq))'); _djOn = true; }
  if (!_djIns) {
    _djIns = db.prepare('INSERT INTO village_door_journal (zone, vid, seq, day, at, door, data) VALUES (?, ?, ?, ?, ?, ?, ?)');
    _djDel = db.prepare('DELETE FROM village_door_journal WHERE vid = ?');
    _djAll = db.prepare('SELECT zone, vid, seq, day, at, door, data FROM village_door_journal WHERE zone = ? ORDER BY vid, seq');
    _djMax = db.prepare('SELECT MAX(seq) AS m FROM village_door_journal');
  }
}
function appendDoorJournal(zone, vid, seq, day, door, data) {
  _djPrep();
  if (_pdStage.size && _pdStage.has(vid | 0)) {   // ★[T2042] 그 마을에 걸린 사람 몫이 있으면 일지 줄과 한 트랜잭션(없으면 종전 한 문장)
    _pdPrep(); db.exec('BEGIN IMMEDIATE');
    try { _djIns.run(String(zone), vid | 0, seq | 0, day | 0, Date.now(), door == null ? null : String(door), String(data)); _pdFlush(vid | 0); db.exec('COMMIT'); }
    catch (e) { try { db.exec('ROLLBACK'); } catch (x) {} throw e; }
    _pdDone(vid | 0); return true;
  }
  _djIns.run(String(zone), vid | 0, seq | 0, day | 0, Date.now(), door == null ? null : String(door), String(data)); return true;
}
function getDoorJournal(zone) { if (!_djOn) return []; _djPrep(); return _djAll.all(String(zone)); }
function clearDoorJournal(zone, vid) { if (!_djOn) return 0; _djPrep(); return _djDel.run(vid | 0).changes; }
function doorJournalMaxSeq() { if (!_djOn) return 0; _djPrep(); const r = _djMax.get(); return (r && r.m) | 0; }
function doorJournalOn() { return _djOn; }
// ★★[T2042 2026-12-11 · S5 · T2031 덧 설계 ⓐ · 손잡이 `T2042_DOOR_DEBT`(zone.js) — 이 아래는 손잡이를 모른다: 걸린 몫(`debtStage`)이 없으면 아무 문장도 안 돈다 · 표는 처음 쓸 때]
//   사람 빚 = 곳간 문 하나가 사람 가방에 한 일(가방 차 · 그 문 뒤 사람 저장이 실을 몸 버전 `sv`). 문은 몫을 그 마을에 **걸어** 두고(메모리),
//   그 마을 곳간이 디스크에 들어가는 쓰기(일지 줄 · 마을 행 · 원자 저장 · 마감 저장)가 **같은 트랜잭션에서** 빚 줄로 적는다 — 곳간 쪽이 디스크에 들고
//   사람 쪽이 central 에 아직 없는 틈(T2031 P2 · P3)에서 죽으면, 다시 뜬 존이 그 사람이 들어올 때 central 행 `sv` 와 견줘 얹거나(행 `sv` < 줄 `sv`) 지운다(≥).
//   central 이 그 저장을 썼다고 답하면(ok) `sv` 까지의 빚을 지운다(평시에 표가 거의 빈 채로 남는다).
let _pdOn = !!db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'player_door_debt'").get();
let _pdIns = null, _pdAck = null, _pdGet = null, _pdDelId = null, _pdCnt = null;
const _pdStage = new Map();   // vid → [{ zone, pid, sv, door, data }] — 곳간이 아직 디스크에 안 든 문의 사람 몫
const _pdPids = new Map();    // pid → 표에 든 빚 줄 수(부팅 때 표에서 · 그 뒤 적고 지울 때) — 없는 사람은 DB 를 안 묻는다
function _pdPrep() {
  if (!_pdOn) { db.exec('CREATE TABLE IF NOT EXISTS player_door_debt (id INTEGER PRIMARY KEY, zone TEXT NOT NULL, pid TEXT NOT NULL, sv INTEGER NOT NULL, vid INTEGER, at INTEGER, door TEXT, data TEXT NOT NULL)'); db.exec('CREATE INDEX IF NOT EXISTS idx_player_door_debt ON player_door_debt (zone, pid, sv)'); _pdOn = true; }
  if (!_pdIns) {
    _pdIns = db.prepare('INSERT INTO player_door_debt (zone, pid, sv, vid, at, door, data) VALUES (?, ?, ?, ?, ?, ?, ?)');
    _pdAck = db.prepare('DELETE FROM player_door_debt WHERE zone = ? AND pid = ? AND sv <= ?');
    _pdGet = db.prepare('SELECT id, zone, pid, sv, vid, at, door, data FROM player_door_debt WHERE zone = ? AND pid = ? ORDER BY sv, id');
    _pdDelId = db.prepare('DELETE FROM player_door_debt WHERE id = ?');
    _pdCnt = db.prepare('SELECT COUNT(*) AS n FROM player_door_debt WHERE pid = ?');
  }
}
if (_pdOn) { try { for (const r of db.prepare('SELECT pid, COUNT(*) AS n FROM player_door_debt GROUP BY pid').all()) _pdPids.set(String(r.pid), r.n | 0); } catch (e) {} }
function _pdFlush(vid) { const L = _pdStage.get(vid); if (!L) return 0; for (const x of L) _pdIns.run(x.zone, x.pid, x.sv | 0, vid | 0, Date.now(), x.door, x.data); return L.length; }   // 트랜잭션 안에서만 부른다
function _pdDone(vid) { const L = _pdStage.get(vid); if (!L) return; _pdStage.delete(vid); for (const x of L) _pdPids.set(x.pid, (_pdPids.get(x.pid) || 0) + 1); }   // COMMIT 뒤
function debtStage(zone, vid, pid, sv, door, data) { const k = vid | 0; if (!_pdStage.has(k)) _pdStage.set(k, []); _pdStage.get(k).push({ zone: String(zone), pid: String(pid), sv: sv | 0, door: door == null ? null : String(door), data: String(data) }); return true; }
function debtHas(pid) { return (_pdPids.get(String(pid)) || 0) > 0; }
function debtGet(zone, pid) { if (!_pdOn || !debtHas(pid)) return []; _pdPrep(); return _pdGet.all(String(zone), String(pid)).map((r) => Object.assign({}, r)); }
function _pdRecount(pid) { const n = (_pdCnt.get(String(pid)) || {}).n | 0; if (n) _pdPids.set(String(pid), n); else _pdPids.delete(String(pid)); }
// central 이 이 사람의 몸 버전 sv 저장을 썼다 — 걸린 몫(메모리)과 빚 줄(표) 가운데 sv 이하를 지운다. 돌려줌 = 지운 줄 수
function debtAck(zone, pid, sv) {
  pid = String(pid); let n = 0;
  if (_pdStage.size) for (const [k, L] of _pdStage) { const K = L.filter((x) => !(x.pid === pid && x.sv <= sv)); n += L.length - K.length; if (!K.length) _pdStage.delete(k); else if (K.length !== L.length) _pdStage.set(k, K); }
  if (_pdOn && debtHas(pid)) { _pdPrep(); n += _pdAck.run(String(zone), pid, sv | 0).changes; _pdRecount(pid); }
  return n;
}
function debtDel(ids, pid) { if (!_pdOn || !ids || !ids.length) return 0; _pdPrep(); let n = 0; db.exec('BEGIN IMMEDIATE'); try { for (const id of ids) n += _pdDelId.run(id).changes; db.exec('COMMIT'); } catch (e) { try { db.exec('ROLLBACK'); } catch (x) {} throw e; } if (pid != null) _pdRecount(pid); return n; }
function debtPids() { return [..._pdPids.keys()]; }
function debtStat() { let st = 0; for (const L of _pdStage.values()) st += L.length; let rows = 0, bytes = 0; if (_pdOn) { try { const r = db.prepare('SELECT COUNT(*) AS n, COALESCE(SUM(LENGTH(data) + LENGTH(pid) + LENGTH(zone) + COALESCE(LENGTH(door), 0)), 0) AS b FROM player_door_debt').get(); rows = r.n | 0; bytes = r.b | 0; } catch (e) {} } return { on: _pdOn, staged: st, rows, bytes, pids: _pdPids.size }; }
function saveVillagesAndMeta(rows, zone, metaJson, day) {
  if (_djOn) _djPrep();   // ★[T1996] 표가 있을 때만(문장 준비는 트랜잭션 밖)
  const _pd = _pdStage.size > 0; if (_pd) _pdPrep();   // ★[T2042] 걸린 사람 몫이 있을 때만(없으면 종전 문장 그대로)
  db.exec('BEGIN IMMEDIATE');
  try {
    for (const r of rows) { stmtUpdateVillageState.run(r.econ, r.pop | 0, r.day | 0, r.id); if (_djOn) _djDel.run(r.id | 0); }   // ★[T1996] 그 행의 일지도 같은 트랜잭션에서
    if (_pd) for (const r of rows) _pdFlush(r.id | 0);   // ★[T2042] 그 마을 곳간에 든 사람 몫도 같은 트랜잭션에서
    if (metaJson != null) stmtUpsertWorldMeta.run(zone, metaJson, day | 0, Date.now());
    db.exec('COMMIT');
  } catch (e) { try { db.exec('ROLLBACK'); } catch (x) {} throw e; }
  if (_pd) for (const r of rows) _pdDone(r.id | 0);
}
function getBanditState(zone) { return stmtGetBanditState.get(zone) || null; }
function upsertBanditState(zone, dataJson, day) { stmtUpsertBanditState.run(zone, dataJson, day | 0, Date.now()); }

function getVillagesByZone(zone) { return stmtGetVillagesByZone.all(zone); }
function insertVillage(v) {
  const r = stmtInsertVillage.run(v.zone, v.name, v.cx | 0, v.cy | 0, v.population | 0, v.econ_state || null, v.day | 0, Date.now());
  return r.lastInsertRowid;
}
function updateVillageState(id, econState, population, day) {
  if (_pdStage.size && _pdStage.has(id | 0)) return _pdRowTx(id, econState, population, day);   // ★[T2042] 그 마을에 걸린 사람 몫이 있으면 아래 갈래(없으면 종전 두 갈래 그대로)
  if (!_djOn) { stmtUpdateVillageState.run(econState, population | 0, day | 0, id); return; }   // 표 없음 = 종전 한 문장
  _djPrep();   // ★[T1996] 표가 있으면 행 쓰기 + 그 마을 일지 지우기를 한 트랜잭션으로
  db.exec('BEGIN IMMEDIATE');
  try { stmtUpdateVillageState.run(econState, population | 0, day | 0, id); _djDel.run(id | 0); db.exec('COMMIT'); }
  catch (e) { try { db.exec('ROLLBACK'); } catch (x) {} throw e; }
}
// ★[T2042] 행 쓰기 + (표가 있으면) 그 마을 일지 지우기 + 그 마을에 걸린 사람 몫 → 빚 줄 — 한 트랜잭션
function _pdRowTx(id, econState, population, day) {
  if (_djOn) _djPrep(); _pdPrep();
  db.exec('BEGIN IMMEDIATE');
  try { stmtUpdateVillageState.run(econState, population | 0, day | 0, id); if (_djOn) _djDel.run(id | 0); _pdFlush(id | 0); db.exec('COMMIT'); }
  catch (e) { try { db.exec('ROLLBACK'); } catch (x) {} throw e; }
  _pdDone(id | 0);
}
// No migration: old rows remain intact. Read the earliest farm row for each cell.
let _t1704FarmCell;
function getVillageFarmCell(villageId, cx, cy) {
  if (!_t1704FarmCell) _t1704FarmCell = db.prepare("SELECT * FROM village_buildings WHERE village_id = ? AND cx = ? AND cy = ? AND type IN ('farmland','dryfield') ORDER BY id LIMIT 1");
  return _t1704FarmCell.get(villageId, cx | 0, cy | 0);
}
function _t1704FarmRows(rows) {
  const first = new Map();
  for (const r of rows) if (r.type === 'farmland' || r.type === 'dryfield') {
    const k = r.village_id + ':' + r.cx + ',' + r.cy, old = first.get(k);
    if (!old || r.id < old.id) first.set(k, r);
  }
  return rows.filter(r => (r.type !== 'farmland' && r.type !== 'dryfield') || first.get(r.village_id + ':' + r.cx + ',' + r.cy) === r);
}
function insertVillageBuilding(b) {
  if (T1704_CLEAR_ONCE && (b.type === 'farmland' || b.type === 'dryfield')) {
    const old = getVillageFarmCell(b.village_id, b.cx, b.cy);
    if (old) return old.id;
  }
  const r = stmtInsertVillageBuilding.run(b.village_id, b.type, b.cx | 0, b.cy | 0, b.floors | 0, b.data || null, Date.now());
  return r.lastInsertRowid;
}
function getVillageBuildings(villageId) { const rows = stmtGetVillageBuildings.all(villageId); return T1704_CLEAR_ONCE ? _t1704FarmRows(rows) : rows; }
// ★[T785] 회관 행 `data` 갈아 끼우기 — 마을 칸(촌장 · 곳간 문 · 가입 문 · 소개 · 전쟁)이 사는 자리(새 표 0 · 새 열 0).
//   문장은 처음 부를 때 만든다(끔 = 아무도 안 부른다 = 준비 0 · main 바이트).
let stmtUpdVbData = null;
function updateVillageBuildingData(id, data) {
  if (!stmtUpdVbData) stmtUpdVbData = db.prepare('UPDATE village_buildings SET data = ? WHERE id = ?');
  return stmtUpdVbData.run(data == null ? null : String(data), id | 0).changes;
}
function getVillageStructRows(villageId) { return stmtGetVillageStructRows.all(villageId); }
// ★[T538] 부팅 로드 — 좌표만 한 줄씩(`fn(cx, cy[, type])` · 배열 행 · 쥐지 않는다) · 구조물 행 · 가장 먼 행
function eachVillageCell(villageId, kind, fn) {
  const st = stmtVbCells[kind]; if (!st) throw new Error('eachVillageCell: 모르는 종류 ' + kind);
  //   ★[T1433] 영토 묶음 행이 있는 마을 — 두 꼴(`terr` 칸 행 · `terrseq` 묶음 행)을 id 차례로 되읽어 같은 Set 차례로 낸다(없는 마을 = 아래 종전 글자 그대로)
  if (kind === 'terr' && terrHasSeq(villageId)) {
    const S = new Set();
    for (const r of _t1433S().rows.iterate(villageId)) TerrRows.replay([r], S);
    for (const k of S) { const ci = k.indexOf(','); fn(+k.slice(0, ci), +k.slice(ci + 1)); }
    return;
  }
  if (T1704_CLEAR_ONCE && (kind === 'farm' || kind === 'other')) {
    const seen = new Set();
    for (const r of st.iterate(villageId)) {
      const arr = Array.isArray(r), other = kind === 'other';
      const type = arr ? r[other ? 0 : 2] : r.type, cx = arr ? r[other ? 1 : 0] : r.cx, cy = arr ? r[other ? 2 : 1] : r.cy;
      if (type === 'farmland' || type === 'dryfield') { const k = cx + ',' + cy; if (seen.has(k)) continue; seen.add(k); }
      if (arr) fn(r[0], r[1], r[2]); else fn(r.cx, r.cy, r.type);
    }
    return;
  }
  for (const r of st.iterate(villageId)) { if (Array.isArray(r)) fn(r[0], r[1], r[2]); else fn(r.cx, r.cy, r.type); }
}
function getVillageStructAll(villageId) { return stmtVbStruct.all(villageId); }
// ★[T569 ① 부팅] 두 마을 이상이 가진 영토 셀 — 셀마다 **먼저 가진**(그 셀 `terr` 행 id 가 가장 작은) 마을 하나
let _stmtTerrContest = null;
function getTerrContestOwners() {
  if (!_stmtTerrContest) _stmtTerrContest = db.prepare(
    "SELECT cx, cy, village_id FROM village_buildings WHERE id IN (SELECT MIN(id) FROM village_buildings WHERE type = 'terr' GROUP BY cx, cy HAVING COUNT(DISTINCT village_id) > 1)");
  return _stmtTerrContest.all();
}
// ★★[T1433 2026-11-22] 영토 묶음 행(`terrseq` — 글 꼴은 `server/terr-rows.js`) ===============================================
//   **읽기는 늘 두 꼴 다**(손잡이와 무관 — 켰다 끈 세계 · 이관한 DB 를 끈 코드로 띄워도 영토를 잃지 않는다).
//   쓰기(`insertTerrSeq` · `terrCompact`)는 villages.js 손잡이 `T1433_TERR_SEQ` 켬에서만 불린다(끔 = 쓰는 문장 준비 0 · 행 바이트 종전 그대로).
//   문장은 처음 부를 때 세운다 — 끔 세계도 부팅이 마을마다 `terrHasSeq` 한 번은 묻는다((village_id, type) 색인 한 번 찾기 · 옛 DB = 늘 없음 → 종전 글자).
const TerrRows = require('./terr-rows');
let _t1433 = null;
function _t1433S() {
  if (_t1433) return _t1433;
  _t1433 = {
    has: db.prepare("SELECT 1 AS y FROM village_buildings WHERE village_id = ? AND type = 'terrseq' LIMIT 1"),
    rows: db.prepare("SELECT id, type, cx, cy, floors, data FROM village_buildings WHERE village_id = ? AND type IN ('terr','terrseq') ORDER BY id"),
    del: db.prepare("DELETE FROM village_buildings WHERE village_id = ? AND type IN ('terr','terrseq')"),
    ins: db.prepare("INSERT INTO village_buildings (village_id, type, cx, cy, floors, data, created_at) VALUES (?, 'terrseq', ?, ?, ?, ?, ?)"),
  };
  return _t1433;
}
function terrHasSeq(villageId) { return !!_t1433S().has.get(villageId); }
//   마을 하나의 영토 행(두 꼴)을 id 차례로 — fn({id, type, cx, cy, floors, data})
function eachTerrRow(villageId, fn) { for (const r of _t1433S().rows.iterate(villageId)) fn(r); }
//   묶음 행 하나 — ops = [[op, x, y], …](차례 그대로 · op 1 더함 · −1 뺌 · 0 증거) · 행 cx,cy = 마을 가운데에서 가장 먼 점(증거 포함 · 뺌 제외)
function insertTerrSeq(villageId, ccx, ccy, ops) {
  if (!ops || !ops.length) return null;
  const pts = []; let n = 0;
  for (const o of ops) { if (o[0] === TerrRows.ADD) n++; if (o[0] !== TerrRows.DEL) pts.push([o[1], o[2]]); }
  const w = TerrRows.farthest(pts, ccx, ccy) || [ccx | 0, ccy | 0];   // 뺌만 있는 행 = 가운데(반지름에 안 닿는다 — 부팅 반지름은 4 셀부터)
  return _t1433S().ins.run(villageId | 0, w[0] | 0, w[1] | 0, n, TerrRows.encode(ops, ccx, ccy), Date.now()).lastInsertRowid;
}
//   마을 하나의 영토 행을 **지금 칸 차례 그대로** 묶음 행 하나로 갈아 끼운다(부르는 쪽 거래 안에서) — keys = 그 마을 `_terrSet`(차례)
//   지우는 행의 가장 먼 점(죽은 행 포함 — 종전 부팅 반지름이 보던 점)이 살아 있는 칸보다 멀면 그 점을 증거(`@`)로 싣는다.
//   반환 { before: 지운 행 · cells: 실은 칸 · wit: 증거를 실었나 }
//   ★행을 JS 객체로 올리지 않는다(옛 DB 첫 이관 = 마을마다 칸 행 수만) — 셈 · 가장 먼 행(제곱 거리 큰 것 · 같으면 id 작은 것 = 종전 순회의 첫 최대)은 SQLite 가 C 에서.
let _t1433Far = null, _t1433Cnt = null, _t1433One = null;
//   마을 영토 행의 수 · 행이 하나면 그 행(이관이 "이미 한 행"인지 볼 때 — 칸 행 수만을 JS 로 안 올린다)
function terrHead(villageId) {
  if (!_t1433Cnt) _t1433Cnt = db.prepare("SELECT COUNT(*) AS n FROM village_buildings WHERE village_id = ? AND type IN ('terr','terrseq')");
  if (!_t1433One) _t1433One = db.prepare("SELECT id, type, cx, cy, floors, data FROM village_buildings WHERE village_id = ? AND type IN ('terr','terrseq') ORDER BY id LIMIT 1");
  const n = _t1433Cnt.get(villageId | 0).n;
  return { n, first: n === 1 ? _t1433One.get(villageId | 0) : null };
}
function terrCompact(villageId, ccx, ccy, keys) {
  const S = _t1433S();
  if (!_t1433Far) _t1433Far = db.prepare("SELECT cx, cy, ((cx - ?) * (cx - ?) + (cy - ?) * (cy - ?)) AS d FROM village_buildings WHERE village_id = ? AND type IN ('terr','terrseq') ORDER BY d DESC, id ASC LIMIT 1");
  const vid = villageId | 0, cx = ccx | 0, cy = ccy | 0;
  const before = terrHead(vid).n;
  const w = before ? _t1433Far.get(cx, cx, cy, cy, vid) : null;   // [T1176] 같은 번호 되쓰기 0 — 순번 `?` 에 값을 되푼다
  let ld = -1; for (const k of keys) { const ci = k.indexOf(','), dx = +k.slice(0, ci) - cx, dy = +k.slice(ci + 1) - cy, d = dx * dx + dy * dy; if (d > ld) ld = d; }
  const wit = (w && w.d > ld) ? [w.cx, w.cy] : null;
  S.del.run(vid);
  const E = TerrRows.encodeKeys(keys, cx, cy, wit, cx, cy);
  if (E.n || wit) S.ins.run(vid, E.far[0] | 0, E.far[1] | 0, E.n, E.data, Date.now());
  return { before, cells: E.n, wit: !!wit };
}
//   거래 하나(SAVEPOINT — 바깥 거래가 열려 있어도 안전) — fn 이 던지면 통째로 되돌린다
function terrTx(fn) {
  db.exec('SAVEPOINT t1433_terr');
  try { const r = fn(); db.exec('RELEASE t1433_terr'); return r; }
  catch (e) { try { db.exec('ROLLBACK TO t1433_terr'); db.exec('RELEASE t1433_terr'); } catch (x) {} throw e; }
}
// ★★[T1238 2026-11-09 · 영토 v2] 표 둘 · 문장 넷 — **처음 부를 때** 세운다(손잡이 `T1238_TERR_V2` 켬에서만 불린다 · 끔 = 표 0 · 문장 0 · main 바이트).
//   `t1238_use`  — 칸마다 마지막으로 쓴 날(달 단위로만 다시 쓴다 · 묵힘 판정) · cx = cy = −2³¹ 행 = 그 마을이 켬을 처음 본 날
//   `t1238_land` — 영토 밖 칸에 남은 일(개간 몫 c · 그 날 · 박은 말뚝 통나무 w · 박은 날) — 마을 무관(땅에 남는다)
//   `deleteVillageCell` — 마을 칸 행 하나 지우기(묵혀 빠진 영토 칸 · 그 칸의 미개간 논 존닝) · 종전엔 영토 행을 지우는 문이 없었다(영토는 늘기만 했다)
let _t1238Ready = false, _t1238Up = null, _t1238Gone = null, _t1238LandUp = null, _t1238LandDel = null, _t1238DelCell = null;
function _t1238Tables() {
  if (_t1238Ready) return;
  db.exec('CREATE TABLE IF NOT EXISTS t1238_use (zone TEXT NOT NULL, vid INTEGER NOT NULL, cx INTEGER NOT NULL, cy INTEGER NOT NULL, day INTEGER NOT NULL, PRIMARY KEY (zone, vid, cx, cy))');
  db.exec('CREATE TABLE IF NOT EXISTS t1238_land (zone TEXT NOT NULL, cx INTEGER NOT NULL, cy INTEGER NOT NULL, c REAL NOT NULL, c_day INTEGER NOT NULL, w REAL NOT NULL, w_day INTEGER NOT NULL, by_vid INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (zone, cx, cy))');
  _t1238Up = db.prepare('INSERT INTO t1238_use (zone, vid, cx, cy, day) VALUES (?, ?, ?, ?, ?) ON CONFLICT(zone, vid, cx, cy) DO UPDATE SET day = excluded.day');
  _t1238Gone = db.prepare('DELETE FROM t1238_use WHERE zone = ? AND vid = ? AND cx = ? AND cy = ?');
  _t1238LandUp = db.prepare('INSERT INTO t1238_land (zone, cx, cy, c, c_day, w, w_day, by_vid) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(zone, cx, cy) DO UPDATE SET c = excluded.c, c_day = excluded.c_day, w = excluded.w, w_day = excluded.w_day, by_vid = excluded.by_vid');
  _t1238LandDel = db.prepare('DELETE FROM t1238_land WHERE zone = ? AND cx = ? AND cy = ?');
  _t1238Ready = true;
}
//   하루 몫을 한 거래로(바깥 거래가 열려 있어도 안전 — SAVEPOINT) · use = [[vid, cx, cy, day]] · gone = [[vid, cx, cy]] · land = [[cx, cy, c, cDay, w, wDay, byVid]] · landDel = [[cx, cy]]
function t1238SaveDay(zone, use, gone, land, landDel) {
  _t1238Tables();
  db.exec('SAVEPOINT t1238_day');
  try {
    for (const r of (use || [])) _t1238Up.run(zone, r[0] | 0, r[1] | 0, r[2] | 0, r[3] | 0);
    for (const r of (gone || [])) _t1238Gone.run(zone, r[0] | 0, r[1] | 0, r[2] | 0);
    for (const r of (land || [])) _t1238LandUp.run(zone, r[0] | 0, r[1] | 0, +r[2] || 0, r[3] | 0, +r[4] || 0, r[5] | 0, r[6] | 0);
    for (const r of (landDel || [])) _t1238LandDel.run(zone, r[0] | 0, r[1] | 0);
    db.exec('RELEASE t1238_day');
  } catch (e) { try { db.exec('ROLLBACK TO t1238_day'); db.exec('RELEASE t1238_day'); } catch (x) {} throw e; }
}
function t1238Load(zone) {
  _t1238Tables();
  return { use: db.prepare('SELECT vid, cx, cy, day FROM t1238_use WHERE zone = ?').all(zone), land: db.prepare('SELECT cx, cy, c, c_day, w, w_day, by_vid FROM t1238_land WHERE zone = ?').all(zone) };
}
function deleteVillageCell(villageId, type, cx, cy) {
  if (!_t1238DelCell) _t1238DelCell = db.prepare('DELETE FROM village_buildings WHERE village_id = ? AND type = ? AND cx = ? AND cy = ?');
  return _t1238DelCell.run(villageId | 0, String(type), cx | 0, cy | 0).changes;
}
// ★★[T1321 2026-11-14] 짐승 넘김 표 둘 — **처음 부를 때** 세운다(손잡이 `T1321_XZ_BEAST` 켬에서만 불린다 — T1324 켬 기본 · 팔 안 · 끔 = 표 0 · 문장 0 · main 바이트 · T1238 꼴).
//   `t1321_pend` — 보내는 존: 숨긴 채 답을 기다리는 짐승(열쇠 · DB 몹 행 id · 받는 존 · 실은 글) — 다시 떠도 숨김이 이어진다
//   `t1321_seen` — 받는 존: 받은 열쇠(같은 열쇠를 두 번 받으면 `dup` — 세우지 않는다) · 다시 떠도 남는다 · 오래된 것부터 5,000 넘게는 버린다(캐러밴 `X.seenQ` 상한)
//   `t1321Tx` — 몹 행 넣기 · 지우기와 위 두 표를 한 거래로(SAVEPOINT — 바깥 거래가 열려 있어도 안전)
let _t1321Ready = false, _t1321PendUp = null, _t1321PendDel = null, _t1321SeenGet = null, _t1321SeenUp = null, _t1321SeenCut = null;
function _t1321Tables() {
  if (_t1321Ready) return;
  db.exec('CREATE TABLE IF NOT EXISTS t1321_pend (key TEXT PRIMARY KEY, mob INTEGER, peer TEXT NOT NULL, data TEXT NOT NULL, at INTEGER NOT NULL)');
  db.exec('CREATE TABLE IF NOT EXISTS t1321_seen (n INTEGER PRIMARY KEY AUTOINCREMENT, key TEXT NOT NULL UNIQUE, at INTEGER NOT NULL)');
  _t1321PendUp = db.prepare('INSERT INTO t1321_pend (key, mob, peer, data, at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(key) DO UPDATE SET mob = excluded.mob, peer = excluded.peer, data = excluded.data, at = excluded.at');
  _t1321PendDel = db.prepare('DELETE FROM t1321_pend WHERE key = ?');
  _t1321SeenGet = db.prepare('SELECT 1 AS y FROM t1321_seen WHERE key = ?');
  _t1321SeenUp = db.prepare('INSERT OR IGNORE INTO t1321_seen (key, at) VALUES (?, ?)');
  _t1321SeenCut = db.prepare('DELETE FROM t1321_seen WHERE n <= (SELECT MAX(n) FROM t1321_seen) - 5000');
  _t1321Ready = true;
}
function t1321PendPut(key, mob, peer, dataJson) { _t1321Tables(); _t1321PendUp.run(String(key), mob == null ? null : (mob | 0), String(peer), String(dataJson), Date.now()); }
function t1321PendDel(key) { _t1321Tables(); return _t1321PendDel.run(String(key)).changes; }
function t1321PendAll() { _t1321Tables(); return db.prepare('SELECT key, mob, peer AS "to", data FROM t1321_pend ORDER BY at').all(); }
function t1321SeenHas(key) { _t1321Tables(); return !!_t1321SeenGet.get(String(key)); }
function t1321SeenPut(key) { _t1321Tables(); _t1321SeenUp.run(String(key), Date.now()); _t1321SeenCut.run(); }
function t1321Tx(fn) {
  _t1321Tables();
  db.exec('SAVEPOINT t1321');
  try { const r = fn(); db.exec('RELEASE t1321'); return r; }
  catch (e) { try { db.exec('ROLLBACK TO t1321'); db.exec('RELEASE t1321'); } catch (x) {} throw e; }
}
// ★★[T1331 2026-11-16] 짐승 몸 표 셋 — **처음 부를 때** 세운다(손잡이 `T1331_BEAST_BODY` 켬에서만 불린다 · 끔 = 표 0 · 문장 0 · main 바이트 · T1238 · T1321 꼴).
//   `t1331_body` — 몸 한 행(종 · 암수 · 난 날 · 어미 · 무리터 · 칸 · 옮겨 가는 곳 · hp) · 날마다 통째로 다시 적는다(몸 수천 행 · 한 거래)
//   `t1331_hab`  — 무리터(마을)마다 서식 칸 열쇠 · 처음 K · 부존 기준 — 바뀐 날만(이행 · 벌채)
//   `t1331_meta` — 다음 몸 id · 보존 셈 칸 · 날 줄 끝 60
let _t1331Ready = false, _t1331Ins = null;
function _t1331Tables() {
  if (_t1331Ready) return;
  db.exec('CREATE TABLE IF NOT EXISTS t1331_body (zone TEXT NOT NULL, id INTEGER NOT NULL, sp TEXT NOT NULL, sex INTEGER NOT NULL, born INTEGER NOT NULL, mom INTEGER NOT NULL, home TEXT NOT NULL, cx INTEGER NOT NULL, cy INTEGER NOT NULL, wto TEXT, wat INTEGER, hp INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (zone, id))');
  db.exec('CREATE TABLE IF NOT EXISTS t1331_hab (zone TEXT NOT NULL, vid TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY (zone, vid))');
  db.exec('CREATE TABLE IF NOT EXISTS t1331_meta (zone TEXT PRIMARY KEY, data TEXT NOT NULL)');
  _t1331Ins = db.prepare('INSERT INTO t1331_body (zone, id, sp, sex, born, mom, home, cx, cy, wto, wat, hp) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  _t1331Ready = true;
}
//   rows = [[id, 종, 암수, 난 날, 어미, 무리터, cx, cy, 옮길 무리터|null, 옮길 칸|null, hp]] · hab = [[무리터, JSON]] | null(안 바뀜) · meta = JSON
function t1331Save(zone, rows, hab, meta) {
  _t1331Tables();
  db.exec('SAVEPOINT t1331');
  try {
    db.prepare('DELETE FROM t1331_body WHERE zone = ?').run(zone);
    for (const r of rows) _t1331Ins.run(zone, r[0] | 0, String(r[1]), r[2] | 0, r[3] | 0, r[4] | 0, String(r[5]), r[6] | 0, r[7] | 0, r[8] == null ? null : String(r[8]), r[9] == null ? null : (r[9] | 0), r[10] | 0);
    if (hab) { db.prepare('DELETE FROM t1331_hab WHERE zone = ?').run(zone); const ins = db.prepare('INSERT INTO t1331_hab (zone, vid, data) VALUES (?, ?, ?)'); for (const h of hab) ins.run(zone, String(h[0]), String(h[1])); }
    db.prepare('INSERT INTO t1331_meta (zone, data) VALUES (?, ?) ON CONFLICT(zone) DO UPDATE SET data = excluded.data').run(zone, String(meta));
    db.exec('RELEASE t1331');
  } catch (e) { try { db.exec('ROLLBACK TO t1331'); db.exec('RELEASE t1331'); } catch (x) {} throw e; }
  return rows.length;
}
function t1331Load(zone) {
  _t1331Tables();
  const num = (v) => (v != null && /^-?\d+$/.test(String(v)) ? +v : v);   // 무리터 = 마을 dbId(수) · 하네스 마을은 이름(글자)
  const bodies = db.prepare('SELECT id, sp, sex, born, mom, home, cx, cy, wto, wat, hp FROM t1331_body WHERE zone = ? ORDER BY id').all(zone)
    .map((r) => [r.id, r.sp, r.sex, r.born, r.mom, num(r.home), r.cx, r.cy, r.wto == null ? null : num(r.wto), r.wat, r.hp]);
  const hab = db.prepare('SELECT vid, data FROM t1331_hab WHERE zone = ? ORDER BY rowid').all(zone).map((r) => [num(r.vid), r.data]);
  const m = db.prepare('SELECT data FROM t1331_meta WHERE zone = ?').get(zone);
  return { bodies, hab, meta: m ? m.data : null };
}
function getVillageFarthest(villageId, ccx, ccy) { return stmtVbFar.all(villageId, ccx, ccx, ccy, ccy, ccx, ccx, ccy, ccy, villageId); }   // [T1176] 순번 인자 — 질의 속 `?` 순서대로
function getVillageFarmInCellRect(cx0, cx1, cy0, cy1) { const rows = stmtGetVillageFarmInCellRect.all(cx0, cx1, cy0, cy1); return T1704_CLEAR_ONCE ? _t1704FarmRows(rows) : rows; }

console.log(`[${ZONE_ID}/db] 로컬 zone DB 준비됨: ${DB_PATH}`);

_walStart();   // ★[T696] 표를 다 세운 뒤가 아니어도 된다(체크포인트는 표와 무관)
module.exports = {
  getVillageFarmCell,
  db, walTick, walPerf,   // ★[T696]
  dbPath: DB_PATH,   // ★[T2030] 세계 DB 자리 — 부팅 거리 표 디스크 캐시 기본 폴더(`villages.js` `_t2019Dir` · 곁 `.dist-cache/`)
  getResources, insertResource, updateResourceHp, deleteResource,
  getBuildings, getBuildingsInRect, insertBuilding, updateBuildingData, deleteBuilding,
  getMobs, insertMob, updateMobState, deleteMob,
  getClaims, insertClaim, updateClaimState, updateClaimOwner, deleteClaim, getDeedChunks, saveDeedChunk, deleteDeedChunk, getDeedOwners, saveDeedOwner, saveDeedDebt, saveDeedHome,   // ★[T45] 사유지 v2 — 종류·상태기 영속
  insertHarvestedSeed, getAllHarvestedSeeds, promoteHarvestedDays, deleteHarvestedSeed,   // ★[T341] 재생 — 벤 기록을 지우는 문
  upsertMinedCell, getAllMinedCells, deleteMinedCell,
  upsertFishCell, getAllFishCells, deleteFishCell,
  upsertSeedHp, getAllSeedHp, deleteSeedHp,   // ★[T978] 덜 벤 시드 자연물의 남은 hp(켠 팔만 · 표는 처음 쓸 때)
  upsertFellCut, getAllFellCut, deleteFellCut,   // ★[T1616] 깎인 나무의 깎은 몫(켠 팔만 · 표는 처음 쓸 때)
  upsertPickedSeed, getAllPickedSeeds, deletePickedSeed,   // ★[T495] 부분 수확 — 개체에 남은 단위(켠 팔만 · 표는 처음 쓸 때)
  // §4-4 마을 시뮬 (villages.js)
  getWorldMeta, upsertWorldMeta, saveVillagesAndMeta,   // ★[T728]
  appendDoorJournal, getDoorJournal, clearDoorJournal, doorJournalMaxSeq, doorJournalOn,   // ★[T1996] 곳간 거래 일지(켬에서만 쓴다 · 표는 처음 쓸 때)
  debtStage, debtHas, debtGet, debtAck, debtDel, debtPids, debtStat,   // ★[T2042] 사람 빚(걸린 몫이 없으면 무동작 · 표는 처음 쓸 때)
  t1331Save, t1331Load,   // ★[T1331] 짐승 몸 표(켬만 부른다 · 표는 처음 부를 때)
  getVillagesByZone, insertVillage, updateVillageState, insertVillageBuilding, getVillageBuildings, updateVillageBuildingData,
  getVillageFarmInCellRect, getVillageStructRows,
  eachVillageCell, getVillageStructAll, getVillageFarthest, getTerrContestOwners,   // ★[T538] 경계 있는 부팅 로드
  terrHasSeq, eachTerrRow, insertTerrSeq, terrCompact, terrTx, terrHead,   // ★[T1433] 영토 묶음 행(읽기는 늘 · 쓰기는 켬에서만)
  t1238SaveDay, t1238Load, deleteVillageCell,   // ★[T1238] 영토 v2 — 쓰는 날 · 땅에 남은 일 · 묵혀 빠진 칸(켬에서만 불린다 · 표는 처음 부를 때)
  t1321PendPut, t1321PendDel, t1321PendAll, t1321SeenHas, t1321SeenPut, t1321Tx,   // ★[T1321] 짐승 넘김 — 숨김 줄 · 받은 열쇠 · 한 거래(켬에서만 불린다 · 표는 처음 부를 때)
  // [2026-08-25 사건 레이어] 사건 장부·게시판 (events.js / villages.js)
  insertVillageEvent, getVillageEventsSince, pruneVillageEvents,
  insertVillageChronicle, getVillageChronicle, countVillageChronicle,   // ★[T18] 연대기(prune 없음)
  upsertVillageRequest, deleteVillageRequest, getVillageRequests,
  // §11 도적 (bandits.js)
  getBanditState, upsertBanditState,
  // §16 답압 길 (roads.js)
  getRoadCells, upsertRoadCell, deleteRoadCell,
  getRoadChunks, upsertRoadChunk, deleteRoadChunk, countRoadChunks, countRoadCells, deleteRoadCellsAll, deleteRoadChunksAll, hasRoadChunks,   // ★[T1448] 길 구역 묶음 행
  // [배치 20 B] 동적 토양치 · 지질 (soil.js)
  getSoilCells, upsertSoilCell, deleteSoilCell,
  // [T42] 교역로 캐시 영속 (villages.js getRoute)
  getTradeRoutes, upsertTradeRoute, clearTradeRoutes, countTradeRoutes,
  t1440FirstAll, t1440FirstPut, deleteTradeRoute, t1440ClaimPass,   // ★[T1440] 처음 길 · 쌍 하나 지우기 · 길이 지나는 칸(켬에서만)
  // [T537] 마을이 짓는 다리 — 진척·완공 영속(villages `_t527*` · 존 부팅 복원)
  getVillageBridges, upsertVillageBridge,
  // [T916] 못 닿은 사람 저장 줄(zone.js `_saveSend` · 손잡이 `T916_SAVE_RETRY`)
  saveQueuePut, saveQueueDel, saveQueueAll, saveQueueGet,
};
