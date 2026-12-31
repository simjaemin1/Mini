// === 청크 시스템 ===
// zone을 N×N 청크 그리드로 분할. 자원/mob/건물을 청크별 분류 보관.
// 12.2.a: 분류만 (활성/비활성 X). 12.2.b에서 활성 청크만 tick 처리.
//
// API:
//   const cm = new ChunkManager(zoneWidth, zoneHeight, chunkSize);
//   cm.insertResource(r);  // r._chunkKey 자동 셋
//   cm.removeResource(r);
//   cm.updateMobChunk(m);  // mob 이동 후 호출 — 청크 바뀌었으면 재배치
//   cm.getChunksInRadius(x, y, radius); // 활성 청크 계산용
//   cm.allChunks();

// Phase 5-3: 청크 size 256 → 1024 (zone 100배 확장 시 청크 수 폭증 방지).
// 1024 px = 32 cells. zone 110K × 50K → 5,243 청크 (이전 256px면 84K, 무리).
const CHUNK_SIZE = 1024;

// ★★[T1584 2026-12-03 · S4] 건물 쓰기 판 — 깬 몸 줄 값 4(`T1498_AWAKE=4` · ★[T2483] 켬 기본)면 청크의 건물 지도가 쓰기(`set` · `delete` · `clear`)마다 판 하나를 올린다.
//   공간 색인(zone `_rebuildSpatialInc`)의 건물 나무는 틱마다 활성 청크 건물 **전부**를 훑어 "그대로인가"를 본다(봇 20 판 1.5 ms/틱 — 보고 T1584 §1).
//   건물은 움직이지 않는다(아래 "이동 안 함" — 자리는 넣을 때 정해지고 옮기려면 빼고 다시 넣는다) ⇒ 활성 집합이 같고 이 판이 같으면 훑은 답 = 지난 답.
//   쓰는 곳이 어디든(이 파일 `insertBuilding` · `removeBuilding` · villages.js 직접 지움) 지도의 쓰기 문 하나가 센다 — 부르는 자리를 세지 않는다.
//   끔 = 맨 Map(종전 바이트). verify(`4v`)는 존이 틱마다 종전 훑기로 다시 셈해 견준다(어긋남 = zvbad 'bld').
const _BV_ON = /^[4-9]v?$/.test(require('./awake-raw'));
let _bver = 1;
class BMap extends Map {
  // ★[T2483] `bv` = 이 청크 지도만의 쓰기 판 — 색인이 바뀐 청크만 갈아 끼운다(zone `_t2483Bld`)
  constructor() { super(); this.bv = 1; }
  set(k, v) { _bver++; this.bv++; return super.set(k, v); }
  delete(k) { _bver++; this.bv++; return super.delete(k); }
  clear() { _bver++; this.bv++; return super.clear(); }
}
function bver() { return _bver; }

class Chunk {
  constructor(cx, cy) {
    this.cx = cx; this.cy = cy;
    this.resources = new Map();
    this.mobs = new Map();
    this.buildings = _BV_ON ? new BMap() : new Map();
  }
  isEmpty() {
    return this.resources.size === 0 && this.mobs.size === 0 && this.buildings.size === 0;
  }
}

class ChunkManager {
  constructor(zoneWidth, zoneHeight, chunkSize = CHUNK_SIZE) {
    this.chunkSize = chunkSize;
    this.colsX = Math.ceil(zoneWidth / chunkSize);
    this.colsY = Math.ceil(zoneHeight / chunkSize);
    this.chunks = new Map(); // key → Chunk
  }

  keyOf(cx, cy) { return `${cx}_${cy}`; }
  chunkXY(x, y) {
    return { cx: Math.floor(x / this.chunkSize), cy: Math.floor(y / this.chunkSize) };
  }
  getOrCreate(cx, cy) {
    const k = this.keyOf(cx, cy);
    let c = this.chunks.get(k);
    if (!c) { c = new Chunk(cx, cy); this.chunks.set(k, c); }
    return c;
  }
  getChunkAt(x, y) {
    const { cx, cy } = this.chunkXY(x, y);
    return this.getOrCreate(cx, cy);
  }

  // === resources (이동 안 함) ===
  insertResource(r) {
    const c = this.getChunkAt(r.x, r.y);
    c.resources.set(r.id, r);
    r._chunkKey = this.keyOf(c.cx, c.cy);
  }
  removeResource(r) {
    if (!r._chunkKey) return;
    const c = this.chunks.get(r._chunkKey);
    if (c) c.resources.delete(r.id);
    r._chunkKey = null;
  }

  // === mobs (이동함 — 위치 바뀌면 청크 갱신) ===
  insertMob(m) {
    const c = this.getChunkAt(m.x, m.y);
    c.mobs.set(m.mid, m);
    m._chunkKey = this.keyOf(c.cx, c.cy);
  }
  removeMob(m) {
    if (!m._chunkKey) return;
    const c = this.chunks.get(m._chunkKey);
    if (c) c.mobs.delete(m.mid);
    m._chunkKey = null;
  }
  updateMobChunk(m) {
    const { cx, cy } = this.chunkXY(m.x, m.y);
    const newKey = this.keyOf(cx, cy);
    if (m._chunkKey === newKey) return;
    if (m._chunkKey) {
      const old = this.chunks.get(m._chunkKey);
      if (old) old.mobs.delete(m.mid);
    }
    const c = this.getOrCreate(cx, cy);
    c.mobs.set(m.mid, m);
    m._chunkKey = newKey;
  }

  // === buildings (이동 안 함) ===
  insertBuilding(b) {
    const c = this.getChunkAt(b.x, b.y);
    c.buildings.set(b.id, b);
    b._chunkKey = this.keyOf(c.cx, c.cy);
  }
  removeBuilding(b) {
    if (!b._chunkKey) return;
    const c = this.chunks.get(b._chunkKey);
    if (c) c.buildings.delete(b.id);
    b._chunkKey = null;
  }

  // === 활성 청크 계산 (12.2.b에서 사용) ===
  // 위치 (x,y) 주변 radius 안 청크들 반환
  getChunksInRadius(x, y, radius) {
    const rc = Math.ceil(radius / this.chunkSize);
    const center = this.chunkXY(x, y);
    const result = [];
    for (let dx = -rc; dx <= rc; dx++) {
      for (let dy = -rc; dy <= rc; dy++) {
        const cx = center.cx + dx;
        const cy = center.cy + dy;
        if (cx < 0 || cy < 0 || cx >= this.colsX || cy >= this.colsY) continue;
        const c = this.chunks.get(this.keyOf(cx, cy));
        if (c) result.push(c);
      }
    }
    return result;
  }

  // 여러 viewer 위치 → 활성 청크 set
  getActiveChunks(viewers, radius) {
    const set = new Set();
    for (const v of viewers) {
      for (const c of this.getChunksInRadius(v.x, v.y, radius)) {
        set.add(c);
      }
    }
    return set;
  }

  allChunks() { return this.chunks.values(); }
  size() { return this.chunks.size; }
}

// === Procedural generation (12.2.e) ===
// 청크별 시드로 자원 위치/타입 결정. 같은 청크는 매번 같은 자원 spawn.
// 채집된 자원만 harvested_seeds DB에 기록.
function hashStr(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h; }
function seedRand(zoneId, cx, cy, n) {
  let h = hashStr(zoneId);
  h = (h ^ (cx * 73856093)) >>> 0;
  h = (h ^ (cy * 19349663)) >>> 0;
  h = (h ^ (n * 83492791)) >>> 0;
  h = ((h * 9301) + 49297) >>> 0;
  return (h % 2147483647) / 2147483647;
}

const RESOURCE_HP_TABLE = { tree: 3, rock: 4, berry_bush: 2, water_pool: 999, herb: 1, ore: 5, meteorite: 6, sapling: 1 };

// ══ ★★[T122 2026-09-05 재민 확정] **나무는 다시 난다** ═══════════════════════
//
// 재민: *"당연히 나무도 리젠되어야 한다."* 종전엔 캔 시드 자원이 `harvested_seeds` 에 박혀
// **그 세계에서 영원히** 없었다(주석 "Phase 12.2.e 자원 respawn 제거"). 그런데 NPC 벌목꾼이
// 매일 실물을 벤다(`_lifeJobSites` → zone.js) ⇒ 마을 근처 숲은 줄기만 하고 안 돌아온다. 결함이다.
//
// ★문법은 **이미 있는 것**을 그대로 쓴다 — 광맥(`Specialty.oreRegen`)·어장·밭(`qd` 정산)이 하는 것:
//   **수확 시각을 적고, 볼 때 경과일로 정산한다.** 타이머 0 · 틱 0 · 주사위 0 · 멱등.
//   여기선 그보다 더 단순하다: 재생이 **연속량이 아니라 단계**라 닫힌 해도 필요 없다.
//
// ★★출처(앵커 하나) — Lee, C.S. et al., *"Establishment, Regeneration, and Succession of
//   Korean Red Pine (Pinus densiflora S. et Z.) Forest in Korea,"* in *Conifers*,
//   ed. A.C. Gonçalves, IntechOpen, 2018. doi:**10.5772/intechopen.80236**
//     · *"To arrive at 60 cm/year … **22 years are required and height of saplings at that
//        time reaches about 2 m**."*                         ⇒ 그루터기 → 묘목 = **22 게임년**
//     · *"it is calculated that **52 years are required until saplings grow to mature trees,
//        which form overstory canopy** by height growth."*   ⇒ 묘목 → 성목 = **52 게임년**
//   소나무를 고른 이유: 송국리기 한반도의 대표 수종이고(T129 가 `tree01~03` 을 *Pinus densiflora*
//   로 적어 뒀다), 한 논문이 **두 수를 다 준다**(앵커 하나 규약).
//   ⚠종은 **아직 하나(`tree`)** 다 — 종별 표는 T123 카탈로그가 온 뒤다(회부).
//   ⚠참나무는 그루터기에서 **맹아**로 다시 난다(coppice) — 소나무는 안 그런다. 종이 갈리는 날
//     그루터기 기간이 종별로 갈릴 자리가 바로 여기다(회부).
//
// ★★그리고 **실시간 환산을 숨기지 않는다**(§0-ⓑ · 재민 판정 자리):
//   게임일 = 24 실분 ⇒ 게임 1년 = 365 게임일 ≈ **6.08 실일**.
//     그루터기 → 묘목  22 게임년 ≈ **134 실일**(4.4개월)
//     묘목 → 성목      52 게임년 ≈ **316 실일**(10.4개월)
//   ⇒ **플레이어는 사실상 성목이 되는 걸 못 본다.** 그게 임학이 말하는 크기이고, 첫 판은
//     카드 지시대로 **출처값 그대로** 세운다. 짧게 할 근거가 생기면 `T122_STUMP_Y`·`T122_TREE_Y`
//     두 손잡이만 갈면 된다(값을 지어내지 않는다 · 재민 판정 뒤).
//
// ★덤불·약초 — 같은 문법, 훨씬 짧다. 이건 **베는 것이 아니라 따는 것**이라 개체가 안 죽는다:
//   덤불은 이듬해 다시 열매를 달고 여러해살이 풀은 한 철이면 돌아온다 ⇒ **1 게임년 / 반 해**.
//   (연 단위 결실·한 철 재생은 이 세계가 `Crops` 에서 이미 쓰는 시간 눈금과 같은 층이다.)
// ★바위·광맥·운철·둠벙은 **종전 그대로** — 바위는 안 나고(그게 맞다) 광맥은 이미 제 재생이 있다.
const _rgNum = (k, d) => { const v = parseFloat(process.env[k]); return Number.isFinite(v) ? v : d; };
const REGROW = {
  ON: () => _rgNum('T122_REGROW', 1),            // ★되돌림 — 0 이면 종전(= 영구 소실). 부를 때 읽는다
  TREE_STUMP_Y: () => _rgNum('T122_STUMP_Y', 22),  // 그루터기 기간(게임년) — 출처 위
  TREE_FULL_Y: () => _rgNum('T122_TREE_Y', 52),    // 성목까지(게임년) — 출처 위
  BUSH_Y: () => _rgNum('T122_BUSH_Y', 1),          // 덤불 — 이듬해 다시 열린다
  HERB_Y: () => _rgNum('T122_HERB_Y', 0.5),        // 여러해살이 풀 — 한 철
  // ★★[T372] 군락 종 넷의 주기 — **값은 출처**이고, 그 출처가 가리키는 자리는 **위 둘 중 하나**다.
  //   그래서 여기 숫자를 한 자도 안 적는다(새 수 0): 출처가 "해마다 한 번"이면 덤불 자리(1년),
  //   "한 철"이면 풀 자리(반 해)다. 출처 전문은 아래 `GROVE_KINDS` 머리말에 있다.
  MUSHROOM_Y: () => _rgNum('T372_MUSHROOM_Y', REGROW.BUSH_Y()),   // 버섯밭 — 해마다 가을
  GREENS_Y: () => _rgNum('T372_GREENS_Y', REGROW.HERB_Y()),       // 나물 — 여러해살이 풀 그 자체
  HONEY_Y: () => _rgNum('T372_HONEY_Y', REGROW.BUSH_Y()),         // 벌집 — 연 1회 가을
  GRAPE_Y: () => _rgNum('T372_GRAPE_Y', REGROW.BUSH_Y()),         // 야생포도 — 연 1회 가을
  // ★★[T1107 2026-11-03 · ★재민 11-02 문 7-a] 나무 재생 **속도 배수** — 손잡이 `T1107_REGROW_K`(끔 = 0 · 미설정 = 종전 바이트).
  //   캐논(재민 09-23): 추상 없애기가 규약이고 **배수는 물리 파라미터로 써도 된다** — 나무 하나하나가 그루터기 → 어린나무 → 큰 나무로
  //   실제로 자라되(종 시계 `stageYearsOf` · 칸마다 몸 · 보인다) 그 시계를 k 배 빨리 돌린다. 판 자 값 k ∈ {1, 2, 4, 8}(카드가 준 수).
  //   켜면(k > 0) 생활층 헤드리스 하루의 T341 로지스틱 되살림(벤 자리를 수식 몫에 맞춰 통째로 되돌림)은 안 돈다 — 재생은 종 시계 하나다(villages.js 같은 손잡이).
  //   ★★[T1135 ⑤ 2026-11-04] 같은 자리 하나(사본 0) — 손잡이 `T1135_REGROW_K`(> 0 이면 그 값) · 없으면 `T1135_FUEL_EQ=1` 켬 판은 k = 1(종 시계 그대로 · 로지스틱 끔)
  //     · 둘 다 없으면 종전 `T1107_REGROW_K`(끔 = 0 · 종전 바이트). k 는 표(보고 T1135 N* 표)를 보고 재민이 고른다.
  REGROW_K: () => {
    const k2 = _rgNum('T1135_REGROW_K', 0); if (k2 > 0) return k2;
    if (process.env.T1135_FUEL_EQ === '1') return 1;
    const k = _rgNum('T1107_REGROW_K', 0); return k > 0 ? k : 0;
  },
};

// ══ ★★★[T372 2026-09-23] 군락 종 넷 — **정의만**. 세계에 심는 갈래는 한 줄도 안 지난다 ═══════
//   ★왜 넷인가: `foragerYieldsFor` 믹스가 이미 이 품목들을 내는데 **세계에 실체가 없다**
//     (T347 §7-가 · T357 §2 — 실체 없는 몫이 45~50%). 수식이 부르는 것을 세계가 못 준다.
//   ★여기는 **표일 뿐이다.** `terrain.ZONE_TERRAIN[z].groves` 에 이 `kind` 가 적히는 날에야
//     개체가 난다(그 자료는 `scripts/plan-village-forage.js` 가 쓴다 · 손편집 금지). 켜는 것은
//     T359 청크 생성 갈래(세션1 회부)다. ⇒ **이 표만으로는 청크 해시가 한 비트도 안 달라진다.**
//
//   ★★새 수 0 — 세 칸이 다 **빌린 값**이거나 **출처 값**이다:
//     ⓐ HP 는 `RESOURCE_HP_TABLE` 의 덤불(2)·풀(1) 중 하나를 **읽어서** 쓴다(바로 아래 파생 줄).
//        고르는 근거는 "한 번에 끝나나"다 — 벌집은 **통째로 떼고**(출처의 그 문장) 나물은 한 줌이라
//        **풀 자리**, 버섯밭·머루는 여러 번 따는 것이라 **덤불 자리**.
//     ⓑ 전리품 양은 `zone.js lootOfResource` 가 덤불 `berry` 의 **그 양**을 읽어 쓴다(`BUSH_BERRY_N`).
//     ⓒ 재생 주기는 **출처**다(아래) — 자리는 위 `REGROW` 의 덤불/풀 둘 중 하나다.
//
//   ★★재생 주기의 출처 — 넷 다 찼고, 지어낸 칸은 없다. ⚠벌집만 출처의 결이 다르다(아래 ⚠):
//     · 버섯밭 `MUSHROOM_Y` = 덤불 자리(연 1회 · 가을)
//         한국민족문화대백과사전 「송이버섯」 — *"해마다 가을이면(19℃ 정도) 균사의 군데군데가
//         팽대하여 싹이 생기고"* · Wikipedia *Matsutake* — *"the once-yearly harvest of mushrooms"*
//     · 나물 `GREENS_Y` = 풀 자리(한 철)
//         나물은 **여러해살이 풀 그 자체**라 T122 가 이미 적어 둔 그 자리다(*"여러해살이 풀은 한
//         철이면 돌아온다"*). 한국임업진흥원 「고사리」 재배·관리 매뉴얼은 그보다 **빠르다**고 적는다
//         (*"3~4회/년 정도 수확"* · *"고사리는 2년째 봄부터 수확하며 … 10년 정도 수확이 가능함"*)
//         ⇒ 반 해는 **느린 쪽**이라 출처와 어긋나지 않는다.
//     · 벌집 `HONEY_Y` = 덤불 자리(연 1회 · 가을)
//         지리산한봉 「꿀이야기」 — *"토종꿀은 서리가 지난 뒤 10월 하순경 1년에 딱 한 번만 채취하기
//         때문에 수확량이 매우 적습니다"* · Raw Honey Guide(South Korean Honey Guide) —
//         *"Harvest happens only once per year, in autumn, and takes the entire comb"*
//         ⚠**둘 다 한봉(재래 양봉) 기록이다.** 야생 벌집 채취 주기를 바로 적은 문헌은 못 찾았고
//           (한국민속대백과사전 「양봉」은 robots 로 막혀 이 자리에서 못 읽었다), 벌의 한 해가
//           같으니 **가장 가까운 자리**로 쓴다. 더 나은 앵커가 나오면 갈 칸이다 — 회부.
//     · 야생포도 `GRAPE_Y` = 덤불 자리(연 1회 · 가을)
//         **집 안 정본이 이미 말한다** — `server/trees.json` 의 `grape` 가 `fy`(연간 열매 수율) 0.9 ·
//         `fs` 2(가을)다. 같은 종을 두 자로 재지 않는다.
//
//   ★지형은 `decideVillageType` 이 쓰는 **그 술어 이름 그대로**다(새 술어 0):
//     `forest`(`terrain.getForestMultiplier > 2.0`) · `riverside`(`terrain.isWaterCellLocal` 220px) ·
//     `plain`(어느 술어에도 안 걸리는 자리 = 초지 · 숲 가장자리).
//   ★스프라이트는 `scripts/nature_render.py` 의 `PROP_BUILD` 가 굽는 키다(`.py` 가 정본 · 손편집 0).
const GROVE_KINDS = {
  mushroom_patch: { item: 'mushroom',  hpFrom: 'berry_bush', regrow: 'MUSHROOM_Y', terrain: 'forest',    sprite: 'mushroom01' },
  greens_patch:   { item: 'vegetable', hpFrom: 'herb',       regrow: 'GREENS_Y',   terrain: 'plain',     sprite: 'greens01' },
  beehive:        { item: 'honey',     hpFrom: 'herb',       regrow: 'HONEY_Y',    terrain: 'forest',    sprite: 'hive01' },
  wild_vine:      { item: 'grape',     hpFrom: 'berry_bush', regrow: 'GRAPE_Y',    terrain: 'riverside', sprite: 'vine01' },
};
// ★HP 는 **읽어서** 넣는다 — 이 줄 자체가 "표에 2·1 을 옮겨 적지 않았다"는 증명이다.
for (const _k of Object.keys(GROVE_KINDS)) RESOURCE_HP_TABLE[_k] = RESOURCE_HP_TABLE[GROVE_KINDS[_k].hpFrom];
// 한 해의 길이는 **econ 계절 정본에서 유도**한다(365 를 여기 적지 않는다 — `events.yearDaysOf` 규약).
let _EV = undefined;
function _yearDays() {
  if (_EV === undefined) { try { _EV = require('./events'); } catch (e) { _EV = null; } }
  try { return (_EV && _EV.yearDaysOf && _EV.yearDaysOf()) || 365; } catch (e) { return 365; }
}
/**
 * ★★재생 정산 — **함수 하나**. 벤 뒤 경과 게임일을 단계로 바꾼다(사본 0 · 주사위 0 · 멱등).
 * @returns {null|'gone'|'stump'|'sapling'|'mature'}
 *   `null`  = 이 종류는 재생하지 않는다(바위·광맥·운철·둠벙 — 호출부가 종전대로 뺀다)
 *   `gone`  = 아직 아무것도 없다(덤불·약초의 재생 전)
 *   `mature`= 종전 그대로 난다(= 안 벤 것과 같다)
 */
// ★★[T135] 종이 갈렸다 — T122 가 여기 적어 둔 회부가 닫힌다:
//   *"종은 아직 하나(`tree`)다 — 종별 표는 T123 카탈로그가 온 뒤다."* 그 표가 `server/trees.json` 이다.
//   `regrowStageOf` 에 **종을 하나 더 받는다**(안 주면 종전 그대로 — 옛 호출부·구 하네스 무변).
//   그루터기/성목 햇수는 `Trees.stageYearsOf` 가 정한다: 표의 `mature` 와 **T122 의 비율**뿐 — 새 수 0.
let _TR = undefined;
function _trees() { if (_TR === undefined) { try { _TR = require('./trees'); } catch (e) { _TR = null; } } return _TR; }
function regrowStageOf(type, elapsedDays, species, today) {
  if (!(REGROW.ON() !== 0)) return null;              // ★되돌림 — 종전(영구 소실)
  const d = Number.isFinite(elapsedDays) ? elapsedDays : -1;
  if (d < 0) return null;                             // 벤 날을 모른다 — 종전대로 뺀다
  const Y = _yearDays();
  if (type === 'tree') {
    const _k = REGROW.REGROW_K();
    const dt = _k > 0 ? d * _k : d;                 // ★[T1107] 켬 = 종 시계를 k 배로(경과 날 × k) · 끔 = 종전
    let sY = REGROW.TREE_STUMP_Y(), fY = REGROW.TREE_FULL_Y();
    const T = _trees();
    if (species && T && T.ON()) { const g = T.stageYearsOf(species, sY, fY); sY = g[0]; fY = g[1]; }
    if (dt < sY * Y) return 'stump';
    if (dt < fY * Y) return 'sapling';
    return 'mature';
  }
  if (type === 'berry_bush') return d < REGROW.BUSH_Y() * Y ? 'gone' : 'mature';
  if (type === 'herb') return d < REGROW.HERB_Y() * Y ? 'gone' : 'mature';
  // ★[T372] 군락 종 넷 — 덤불·풀과 **같은 문법**이다(베는 게 아니라 따는 것이라 개체가 안 죽는다).
  const _gk = GROVE_KINDS[type];
  // ★[T2222] 켬 — 철 있는 종은 철 규칙으로 다시 난다(`today` 를 아는 부르는 쪽만 · 모르면 종전 식).
  //   버섯 · 꿀 = 딴 해(봄 기점 해)가 지나야 · 나물 = 봄 길이 ÷ 3 날.
  if (_gk && WILD.SEASON() && WILD_SEASON_OF[type] && Number.isFinite(today)) {
    if (!WILD_SEASON_OF[type].yearly) return d < _t2222GreensRegrowD() ? 'gone' : 'mature';
    const T = _trees();
    if (T && T.yearOfDay) return T.yearOfDay(Math.floor(today - d)) < T.yearOfDay(Math.floor(today)) ? 'mature' : 'gone';
  }
  if (_gk) return d < REGROW[_gk.regrow]() * Y ? 'gone' : 'mature';
  return null;                                        // 바위·광맥·운철·둠벙 — 무변
}

// ★★[재민 확정 · 2026-08-02] 운철(隕鐵) — "거의 불가능"의 **'거의'**.
//   era.js §METEORIC: 실제 운철은 Fe-Ni 자연합금이라 **제련이 필요 없다**. 이미 금속이다.
//   투탕카멘 단검이 운철이고 청동기 이전 유물도 있다. 어려운 이유는 니켈이 아니라
//   **하늘에서 떨어진 것이라 광맥이 없다** — 탐사로 찾는 경로 자체가 없다는 것.
//   ⇒ 광맥 층(t.ores)에 넣지 않는다. 지표에 흩어진 **발견물**이라 청크 자원으로 깐다.
//     자잘 광맥과 같은 성격(플레이어 전용 발견 요소 — NPC 는 자원 청크를 안 본다).
//   밀도: 한반도 8,763 청크 × 0.006 ≈ 53회 시도, 물·바위에서 기각되고 남는 게 수십 개.
//   ("대륙에 수십 개" — 지도를 뒤져야 하나 나오는 급. 광맥처럼 캐고 또 캐는 물건이 아니다.)
const METEORITE_PER_CHUNK = 0.006;

// Phase 14.1+14.3+14.46-a: biome별 자원 강한 편재.
// biome 종류: plains, mountain, forest, taiga, tundra, desert, jungle, savanna, archipelago, ocean
function pickResourceType(biome, r) {
  if (biome === 'plains') {
    if (r < 0.50) return 'berry_bush';
    if (r < 0.75) return 'herb';
    if (r < 0.95) return 'tree';
    if (r < 0.99) return 'rock';
    return 'water_pool';
  }
  if (biome === 'mountain' || biome === 'mountains') {
    if (r < 0.55) return 'rock';
    if (r < 0.75) return 'ore';
    if (r < 0.85) return 'tree';
    if (r < 0.93) return 'herb';
    if (r < 0.98) return 'berry_bush';
    return 'water_pool';
  }
  if (biome === 'forest') {
    if (r < 0.70) return 'tree';
    if (r < 0.85) return 'berry_bush';
    if (r < 0.93) return 'herb';
    if (r < 0.98) return 'rock';
    return 'water_pool';
  }
  if (biome === 'taiga') {
    // 침엽수림: tree 압도, 약간 ore + rock
    if (r < 0.78) return 'tree';
    if (r < 0.90) return 'rock';
    if (r < 0.96) return 'ore';
    return 'water_pool';
  }
  if (biome === 'tundra') {
    // 동토: 자원 희박
    if (r < 0.40) return 'rock';
    if (r < 0.55) return 'ore';
    if (r < 0.70) return 'tree';
    if (r < 0.85) return 'herb';
    return 'water_pool';
  }
  if (biome === 'desert') {
    // 사막: rock·ore 중심, 식물 희박
    if (r < 0.55) return 'rock';
    if (r < 0.78) return 'ore';
    if (r < 0.88) return 'herb';
    if (r < 0.94) return 'berry_bush';
    return 'water_pool';
  }
  if (biome === 'jungle') {
    // 정글: tree 매우 많고 herb·berry 풍부
    if (r < 0.55) return 'tree';
    if (r < 0.75) return 'herb';
    if (r < 0.90) return 'berry_bush';
    if (r < 0.96) return 'rock';
    return 'water_pool';
  }
  if (biome === 'savanna') {
    // 초원/사바나: 풀+드문 나무
    if (r < 0.45) return 'berry_bush';
    if (r < 0.70) return 'herb';
    if (r < 0.88) return 'tree';
    if (r < 0.96) return 'rock';
    return 'water_pool';
  }
  if (biome === 'archipelago') {
    // 군도: 식물 중심, 약간 광물, 물 많음
    if (r < 0.40) return 'tree';
    if (r < 0.65) return 'berry_bush';
    if (r < 0.80) return 'herb';
    if (r < 0.92) return 'rock';
    return 'water_pool';
  }
  if (biome === 'ocean') {
    // 해양 — 자원 거의 없음. 14.46-b에서 물고기 추가 예정.
    return 'water_pool';
  }
  // fallback (모를 때): forest 기본
  if (r < 0.70) return 'tree';
  if (r < 0.85) return 'berry_bush';
  if (r < 0.93) return 'herb';
  if (r < 0.98) return 'rock';
  return 'water_pool';
}

// ★★[T135] 숲 그리드의 **밀도 정본** — 아래 그리드가 쓰던 세 수를 함수 하나로 올렸다(행동 무변).
//   ⚠올린 이유: 마을의 **연간 열매 예산**(`server/trees.js` ← `villages.js` 주입)이 "그 숲에 나무가
//     몇 그루인가"를 알아야 하는데, 그걸 저쪽에서 다시 적으면 그게 사본이다. 숫자는 여기 하나뿐이다.
const FOREST_SPACING_BASE = 120;   // 나무 간격(px) 기준 — 작게=빽빽(부하↑) · 크게=듬성. 밀도 손잡이
const FOREST_SP_MIN = 60, FOREST_SP_MAX = 96;
const FOREST_MIN_COV = 1.5;        // 이 아래 커버리지엔 숲 그리드를 안 깐다
const FOREST_GAP = 0.9;            // 10% 빈자리(자연스러움) — 그리드의 `j2 > 0.9` 그대로
function forestSpacing(fCov) { return Math.max(FOREST_SP_MIN, Math.min(FOREST_SP_MAX, Math.round(FOREST_SPACING_BASE / Math.sqrt(fCov)))); }

// ══ ★★★[T359 2026-09-23 · 재민 결정 #58 ⓐ′] **군락도 지형이 낳는다** ═══════════════════
//
// ★왜 — T347: 채집 문법은 섰는데 세계가 비어 있다(군락 마을당 약 5개 · 걷는 몫의 2%만 댄다).
//   T357: 필요 개체 **10,059**(지금 221의 45.5배)이고 도보 15초 링의 기하 상한은 2,037 ⇒ 링으로는 못 놓는다.
//   ⇒ 재민 #58 **ⓐ′**: 링 군락(`plan-village-forage.js` · 플레이어 첫 15초용)은 **그대로 두고**,
//     NPC 경제의 밑변은 **나무처럼 지형에서** 온다. 그래서 이 갈래는 숲 그리드와 **같은 꼴**이다.
//
// ★간격은 **유도값**이다(지어낸 수 0 · 유도는 `scripts/t359-grove-density.js` · 보고 §1):
//     간격 = 셀변 ÷ √(셀당 밀도) · 셀당 밀도 = (T357 필요 K) ÷ (생활권의 쓸 수 있는 셀 수)
//     생활권 = 채집 반경 30셀(960px = 걸음 64px/s × `forage.CFG.WALK_SEC` 15초 — T347 이 쓰는 그 자)
//   방법은 카드 ①의 그것 — 마을마다 `K ÷ 셀` 을 내고 **셀당 밀도의 중앙값 하나**를 간격으로 바꾼다.
//   실측(51마을 중 T357 이 잰 45곳 · `scripts/t359-grove-density.js`):
//     · 숲 마을 10곳, 숲 셀 분모   ⇒ 밀도 중앙 **0.309525** ⇒ 32/√0.309525 = 57.5 ⇒ **덤불 58px**
//       (나무 하한 60px 바로 아래 = 숲 바닥이 나무만큼 촘촘해진다)
//     · 초지·물가 35곳, 그 셀 분모 ⇒ 밀도 중앙 **0.088724** ⇒ 32/√0.088724 = 107.4 ⇒ **풀 107px**
//       (나무 상한 96px 보다 듬성)
//   ⚠이 둘이 이 카드가 세운 **유일한 수**이고, 둘 다 위 식의 출력이다(`FOREST_SPACING_BASE` 와 같은 지위).
//     하네스 ⓐ 가 T357 앵커로 그 유도를 다시 계산해 이 상수와 맞대 본다(사본 0).
//
// ★어느 지형이 어느 군락을 내나 — **이미 있는 술어 하나로 가른다**(새 문턱 0):
//     `getForestMultiplier > FOREST_MIN_COV` (= 숲 그리드가 깔리는 그 문턱) → **덤불**(`berry_bush`)
//     그 아래(초지·물가)                                                  → **풀**(`herb`)
//   ⚠"숲 **가장자리**" 를 따로 가르려면 둘째 문턱이 필요하고 그건 새 수라 **안 지었다**(회부).
//
// ★새 종 0 · 새 스프라이트 0 · 새 전리품 표 0 — `berry_bush`·`herb` 는 링 군락이 이미 쓰는 종이고
//   `RESOURCE_HP_TABLE`·`lootOfResource`·`REGROW`(덤불 1년 · 풀 반년)가 다 갖고 있다.
//
// ★되돌림 — 기본 끔. 끄면 이 블록이 **한 번도 안 돌아** 청크 산출이 비트 동일이다(청크 해시 자).
const GROVE = {
  ON: () => (process.env.T359_GROVE_TERRAIN === '1'),   // ★기본 끔 · 부를 때 읽는다(`REGROW.ON` 규약)
  SP_BUSH: 58,    // ★유도값 — 위 머리말 · 숲 셀 분모 중앙
  SP_HERB: 107,   // ★유도값 — 위 머리말 · 초지·물가 셀 분모 중앙
  GAP: FOREST_GAP,          // 빈자리 비율 — 숲 그리드의 그 수 그대로(사본 0)
  SEED_POS: 95000,          // 씨 오프셋 — 숲(90000)·크기(91000000)와 겹치지 않는 자리
};

// ══ ★★★[T450 2026-09-27 · ★PM 결정(위임)] **야생 군락 — 서식이 낳는다** ═══════════════════════
//
// ★왜 — T441: 원정군이 길에서 채집하려니 군락이 **마을 어귀 링(수동 53)에만** 있다(첫날 15포기 · 같은 길 둘째 0 ·
//   "시간이 아니라 군락 수가 막는다"). 캐논(추상 없애기 · 실물이 세계에) — 군락도 나무처럼 **지형**에서 난다.
// ★종과 서식 = **T415 `설계/고증_군락.md` ② 표 그대로**(판정 0 · 표에 없는 종은 안 깐다):
//     · 벌집(`beehive`)       — "산림 유형 혼합(침엽·활엽·혼효림) · 밀원수종"      → **숲**(`forest`)
//     · 버섯밭(`mushroom_patch`) — 송이(침엽) · 표고(활엽) — 짝은 흔들려도 **둘 다 숲 밑** → **숲**(T372 `forest` 그대로)
//     · 나물(`greens_patch`)  — "반음지(참취) ~ 그늘·다습(곰취)"                    → **숲 가장자리**(`edge` — 나무는 서되 깊은 숲은 아니다)
//     · 머루(`wild_vine`)     — "물가(`isWaterCellLocal` — 기존 그대로)"          → **물가**(`riverside`)
//   표에 없는 것: 덤불·풀·돌·둠벙(링 군락 종) · 습지 술어(세계에 없다) · 양지 종(표에 없다) ⇒ **안 깐다**.
//   ★[T462] 채집꾼·원정군이 따는 종은 아래 `forageKinds` 하나다 — 켬이면 이 넷 중 **세계에 서고 품목을 kcal.js 가 아는 종**이 든다.
// ★서식 술어는 **이미 있는 셋**이다(새 문턱 0 · `_wildClass`):
//     물가 = `decideVillageType` 의 그 판정(220px 네 방향 물) · 숲 = 그 판정의 `getForestMultiplier > 2.0` ·
//     가장자리 = 숲 그리드가 서는 문턱(`FOREST_MIN_COV`)은 넘고 숲 판정은 못 넘는 자리 · 그 밖 = 들(`plain` — 종 없음).
// ★밀도 = **한반도 수동 군락 53 의 지형별 셀당 밀도**(유도 · 새 수 0 — `scripts/t450-wild-groves.js --derive` 가 다시 잰다):
//     그 53 의 중심을 `_wildClass` 로 가르고, 51마을 채집 반경(30셀 = 걸음 64 × `forage.CFG.WALK_SEC` 15 ÷ 32 ·
//     T347 이 쓰는 그 원판) 안 그 지형 셀 수로 나눈다 ⇒ 숲 15/19,261 · 가장자리 4/5,642 · 물가 **0**/14,809.
//     ⚠물가 0 = 계획기(`plan-village-forage.js`)가 물가 마을엔 군락을 안 심었다(물·자갈이 이미 있다) — 유도 그대로 둔다(회부).
//   군락 하나의 모양 = 수동 군락(돌·덤불)의 그것 — 점 **3** · 반경 **110px**(계획기 `GROVE_N`·`GROVE_R` · 극좌표 `r·√u`).
// ★씨 = **셀 해시**(`seedRand` · T301 결정론 그대로) — 중심 셀마다 한 번 굴려 그 지형의 밀도보다 작으면 선다.
//   중심 셀은 **세계 좌표**라 이웃 청크도 같은 답을 낸다 · 점은 **그 점이 든 청크**만 낳는다(넘침 0 · 겹침 0).
// ★되돌림 — 기본 끔. 끄면 아래 갈래가 **한 번도 안 돌아** 청크 산출이 비트 동일이다(존 전체 청크 해시).
const WILD = {
  ON: () => (process.env.T450_WILD_GROVES !== '0'),   // ★★[T2206 켬 기본 · 승인 대기 · PM 결정] '0' 만 끔(되돌림 `T450_WILD_GROVES=0`) · 부를 때 읽는다(`GROVE.ON` 규약) · 종전 = 기본 끔(`=== '1'`)
  D: { forest: [12, 17149], edge: [4, 5642], riverside: [0, 12169] },   // ★유도값 [수동 군락 수, 채집 원판 셀 수] — 위 머리말 · ★[T631 추신] 물가 14,809 → 14,475 = T631 남해안 지형으로 다시 셈 · ★[T800] 14,475 → 13,886 = 어촌6 C2 자리로 다시 셈(test-forage-act ⓐ · 수동 군락 0 이라 밀도 0 그대로) · ★[T808] 초기화 판 31곳 자리로 다시 셈 — 숲 19,261 → 17,149 · 물가 13,886 → 12,169(가장자리 그대로 · 이 줄은 `T450_WILD_GROVES` 켬에서만 읽힌다) · ★[T848] 초기화 판 샘 처방 B(군락 57 처방 순서) — 숲 군락 15 → 12(다시 센 값)
  N: 3, R: 110,             // ★수동 군락의 모양 그대로(점 3 · 반경 110px)
  SEED: 450000,             // 씨 오프셋 — 숲(90000~)·T359(95000~)·링(700000+)과 겹치지 않는 자리
  // ★★[T2206 2026-12-13 · PM 결정 · 이 줄은 `T450_WILD_GROVES` 켬에서만 읽힌다] **벌통은 고증 밀도로** — 벌통이 버섯밭과 같은 숲 주머니(`WILD_HAB.forest`)에서 뽑혀
  //   숲 1 km² 에 1,113 통(1 칸 = 1 m · 51 마을 둘레 훑은 숲 0.70 km² 에 776 통 · `계측/T2206_2026-12-13/dens06.js`) 서 있었다.
  //   고증 = 야생 꿀벌 군락 **2.5 통/km²** — Visick & Ratnieks 2023(Ecology and Evolution 13:e10609 · 41 곳 0.1 ~ 24.2/km² · 기하평균 2.5)의 띠 가운데.
  //     같은 띠의 낮은 끝 = 중부 유럽 숲 여름 0.23/km²(Kohl · Rutschmann · Steffan-Dewenter 2022 · R. Soc. Open Sci. 9:220565 · 겨울 뒤 0.02) · 유럽 가운데 0.26(Visick).
  //     재래꿀벌(Apis cerana) 밀도는 본문으로 선 출처가 없다(FAO 2009 Bees and their role in forest livelihoods 5장: "아시아 꿀벌 개체군 크기 자료 없음") → 온대 숲 야생 Apis 로 갈음.
  //   ⇒ 벌통으로 뽑힌 점마다 셀 해시 한 번 더(씨 `SEED + 50 + i`)로 2.5 ÷ 1,113 만 남긴다. 빠진 점은 **비운다**(버섯밭으로 안 채움 · 버섯밭 · 나물밭 자리 · 수 그대로).
  HIVE_KEEP: 2.5 / 1113,
  // ★★[T2222 2026-12-13 · 끔 기본 · '1' 만 켬 · PM 결정 "나무 열매와 같은 규칙"] **야생 군락에 철** — 부를 때 읽는다.
  //   버섯밭 = 가을에만 선다 · 나물밭 = 봄에만 선다(딴 자리는 그 봄 안에 다시 남) · 벌통 = 늘 서 있고 꿀은 가을에만.
  //   버섯 · 꿀은 딴 해에는 다시 안 난다(다음 해 그 철 — 열매 `fruitSettle` 의 연 1회 규약 · 해 열쇠 = `Trees.yearOfDay`).
  //   고증: 송이 9월 12 ~ 15일 시작 · 10월 7 ~ 9일 끝(Ha T-M 외 2004 《한국버섯학회지》 2(4):175–183) ·
  //     참취 4월 중순 ~ 5월 하순 수확 · 한 해 3 번쯤(산림청 임산물 재배기술 「참취」 5-1 수확 p.609–610) ·
  //     꿀은 군락이 겨울 앞에 쌓는다(Seeley 1982 Scientific American 247(4):158–169).
  //   ⚠끄면 이 손잡이를 읽는 줄은 모두 종전 그대로다(개체에 철 칸을 안 싣는다 · 재생 식 무변).
  SEASON: () => process.env.T2222_WILD_SEASON !== '0',   // ★[승인 대기 · T2234] 켬 기본 — '0' 만 끔
  RIV_D: 220,               // ★`decideVillageType` 물가 거리 그대로(사본 — 하네스가 그 줄과 맞대 본다)
  FOREST: 2.0,              // ★`decideVillageType` 깊은 숲 문턱 그대로(사본 — 하네스가 그 줄과 맞대 본다)
};
const WILD_HAB = { forest: ['mushroom_patch', 'beehive'], edge: ['greens_patch'], riverside: ['wild_vine'] };
// ★[T2222] 철 표 — 종 → 딸 수 있는 철(events 정본 철 이름) · `stand` = 철 밖에도 서 있나(벌통만).
//   머루(`wild_vine`)는 이 표에 없다 — 종전 그대로(카드 밖).
const WILD_SEASON_OF = {
  mushroom_patch: { se: 'autumn', stand: false, yearly: true, mo: [7, 8, 9, 10] },   // ★[T2242] 버섯은 달로 — 7 ~ 10월(장마철 여름 버섯 + 가을 · 박용우 외 2010 한국환경생태학회지 24(6):657 · 660쪽 · PM 족보 1668) · `mo` 가 있으면 철 낱말(`se`) 대신 달력 정본의 달을 읽는다
  greens_patch:   { se: 'spring', stand: false, yearly: false },
  beehive:        { se: 'autumn', stand: true,  yearly: true },
};
//   나물 다시 남 = 봄 길이 ÷ 3(참취 한 해 3 번쯤 거둠 — 산림청 「참취」 5-1) · 봄 길이는 달력 정본에서 센다(수를 안 적는다).
let _t2222SpringD = 0;
function _t2222GreensRegrowD() {
  if (_t2222SpringD) return _t2222SpringD;
  let n = 0; const T = _trees(); const Y = _yearDays();
  try { for (let d = 0; d < Y; d++) if (T.seasonOfDay(d) === 'spring') n++; } catch (e) { n = 0; }
  _t2222SpringD = Math.max(1, Math.round((n || Math.round(Y / 4)) / 3));
  return _t2222SpringD;
}
// ★★[T574 2026-10-03] 야생 군락 종 — 존 특산 프로필 + 경계 혼용 띠(정본 `server/region-profiles.js` · 사본 0).
//   끔(`T574_REGION` 없음)이거나 그 자리 분포가 옛 서식 목록의 고르게와 같으면 null — 옛 줄(같은 씨 `WILD.SEED + 1`)이 낸다.
let _RGP = undefined;
function _wildKindOf(zoneId, x, y, u, kinds) {
  if (_RGP === undefined) { try { _RGP = require('./region-profiles'); } catch (e) { _RGP = null; } }
  if (!_RGP || !_RGP.on()) return null;
  return _RGP.chooseSpecies('forage', zoneId, x, y, u, null, kinds);
}
const WILD_P = {}; let WILD_PMAX = 0;
for (const _c of Object.keys(WILD.D)) { const [_n, _cells] = WILD.D[_c]; WILD_P[_c] = _cells > 0 ? _n / _cells : 0; if (WILD_P[_c] > WILD_PMAX) WILD_PMAX = WILD_P[_c]; }

// ══ ★★★[T462 2026-09-27 · ★PM 결정(위임) · 재민 거부권] **채집 종 집합 — 정본 하나** ═══════════════════════
//
// ★왜 — T450 이 야생 군락을 세웠는데 채집꾼·원정군이 안 땄다. 종 집합이 **두 벌의 글자**였다
//   (`zone.js _T347_TYPES = { berry_bush, herb }` · 생활층 `villages.js JOB_RES.forager = ['berry_bush', 'herb']` —
//   하네스가 두 글자가 같은지 맞대 볼 뿐이었다). 야생 종은 그 어느 쪽에도 없었다.
// ★이제 **이 함수 하나**를 읽는다(사본 0):
//     존 `_T347_TYPES`(색인 `_t347GrovesAtCell` → T347 스캔·따기 · T441 원정 길) ·
//     생활층 `JOB_RES.forager`(걷는 목록 `_t347ActItems` · 현장 버킷 · 옛 채집) ·
//     자(`scripts/t450-wild-groves.js` · `scripts/t462-wild-forage.js` · `test-forage-act`).
//   ⓐ 링·지형 군락 종 = 덤불·풀 — T347 이 세운 그 둘(링 `groves` · T359 지형 군락). 생활층이 쓰던 글자를 **옮겨 온** 자리다.
//   ⓑ 야생 군락 종 = `WILD_HAB` 의 값(T415 표 · T450) — **켬일 때만** 든다. 끄면 세계에 없는 종이라 집합 = ⓐ = 비트 동일(손잡이 0).
//      켬 안에서 둘을 거른다(새 수 0 · 표 = `보고/T462` §1):
//        · 세계에 설 수 없는 종 — 그 서식의 유도 밀도(`WILD_P`)가 0 이면 한 포기도 안 난다(물가 0 → 머루).
//          품목만 있고 개체가 없는 종을 넣으면 걷는 목록이 그 품목을 수식에서 걷어내고 **아무도 못 채운다**(T347 교집합 규약).
//        · 품목을 `kcal.js` 가 모르는 종 — T458 등가 문법: *"kcal.js 가 같은 물건이라 하는 것만 econ 품목"*.
//          손 품목과 econ 재화의 이름이 같으니 같은 물건인지는 **kg당 열량이 서는가**(`kcalPerKg > 0` — 양쪽이 같은 줄)로만 답한다.
//          나머지(벌집 → 꿀 · 머루 → 포도)는 **서버 품목뿐**이라 채집꾼의 일이 아니다 — 플레이어는 딴다(`lootOfResource` 그대로).
//   ⇒ 켬 = 덤불·풀·버섯밭·나물 · 끔 = 덤불·풀. 걷는 품목은 생활층이 이 집합의 전리품에서 센다(T458 문법 · 사본 0).
//   ⚠배열 둘(끔·켬) 중 하나를 **같은 객체로** 돌려준다 — 받는 쪽은 배열이 바뀔 때만 조회 표를 다시 짓는다(부를 때 드는 것은 손잡이 한 번 읽기).
const FORAGE_RING = Object.freeze(['berry_bush', 'herb']);
let _FK_ON = null, _KC = undefined;
function _kcalMod() { if (_KC === undefined) { try { _KC = require('./kcal'); } catch (e) { _KC = null; } } return _KC; }
function forageKinds() {
  if (!WILD.ON()) return FORAGE_RING;
  if (_FK_ON) return _FK_ON;
  const K = _kcalMod(), out = FORAGE_RING.slice();
  for (const c of Object.keys(WILD_HAB)) {
    if (!(WILD_P[c] > 0)) continue;                                  // 세계에 설 수 없는 종(유도 밀도 0)
    for (const k of WILD_HAB[c]) {
      const g = GROVE_KINDS[k];
      if (!g || out.indexOf(k) >= 0) continue;
      if (!(K && typeof K.kcalPerKg === 'function' && K.kcalPerKg(g.item) > 0)) continue;   // kcal.js 가 모르는 품목 — 서버 품목뿐
      out.push(k);
    }
  }
  return (_FK_ON = Object.freeze(out));
}
/**
 * 야생 군락의 **서식** — 한 점이 어느 지형인가(`null` = 물·바위 · 군락이 못 선다).
 * 물가 → 숲 → 가장자리 → 들 차례(`decideVillageType` 이 물가를 먼저 보는 그 차례).
 */
function _wildClass(zoneId, x, y) {
  if (terrain.isWaterCellLocal(zoneId, x, y)) return null;
  if (typeof terrain.isRockCellLocal === 'function' && terrain.isRockCellLocal(zoneId, x, y)) return null;
  const D = WILD.RIV_D;
  if (terrain.isWaterCellLocal(zoneId, x - D, y) || terrain.isWaterCellLocal(zoneId, x + D, y) ||
      terrain.isWaterCellLocal(zoneId, x, y - D) || terrain.isWaterCellLocal(zoneId, x, y + D)) return 'riverside';
  const fm = terrain.getForestMultiplier(zoneId, x, y);
  if (fm > WILD.FOREST) return 'forest';
  if (fm > FOREST_MIN_COV) return 'edge';
  return 'plain';
}
/**
 * 32px 셀 하나에 서는 나무 수. 인자가 없으면 **가장 성긴 숲**(SP 상한)으로 — 아래로 잡는다.
 * 새 수 0: 간격·빈자리 둘 다 위 그리드가 이미 쓰던 값이다.
 */
function forestTreesPerCell(fCov, cellPx) {
  const SP = forestSpacing(Number.isFinite(fCov) ? fCov : FOREST_MIN_COV + 1e-9);
  const c = Number.isFinite(cellPx) ? cellPx : 32;
  return FOREST_GAP * (c * c) / (SP * SP);
}

/**
 * ★★[T135 3판] 숲 셀 하나의 **평균** 나무 수 — 간격 상한만 쓰지 않는다.
 *   `forestSpacing` 은 커버리지에 따라 SP 를 [60, 96] 사이에서 고른다. 1·2판은 그중 **상한**(가장 성긴 숲)
 *   하나만 썼고, 그래서 숲 마을 유도가 실물의 64% 였다(보고 3판 §0ⓐ).
 *   ⇒ SP 가 그 구간 안에서 고르다고 보면 밀도의 평균은 **정확히 1/(하한×상한)** 이다:
 *        ⟨GAP·c²/SP²⟩ = GAP·c² · (1/(SP_MAX−SP_MIN))∫ SP⁻² dSP = GAP·c² / (SP_MIN·SP_MAX)
 *   새 수 0 — 하한·상한·빈자리 셋 다 위 그리드가 이미 쓰던 값이다. 실측 대조는 보고 §0ⓐ(102.9%).
 *   ⚠**커버리지를 마을에서 유도하지는 못한다** — `forShare`(면적 몫)와 실제 `fCov`(배율)의 상관은 0.44 다
 *     (forShare 1.000 인 마을의 meanFcov 가 2.6~3.2 로 갈리고, forShare 0.331 인 마을이 3.20 이다).
 *     지형을 다시 훑지 않고 마을별로 맞히는 길은 없다 — 그건 `trees.js` 가 안 하는 일이다(econ 무접촉).
 */
function forestTreesPerCellMean(cellPx) {
  const c = Number.isFinite(cellPx) ? cellPx : 32;
  return FOREST_GAP * (c * c) / (FOREST_SP_MIN * FOREST_SP_MAX);
}

// ★★[T135 2판] **나무는 두 곳에서 난다.** 위 숲 그리드 말고, 아래 **일반 자원 루프**도 나무를 세운다 —
//   그리고 그건 **숲 밖에도** 선다(`pickResourceType` 이 biome 마다 `tree` 몫을 갖는다).
//   `FLOOR.wood`("숲이 없어도 땔감은 좀 난다")의 실체가 바로 이 흩어진 나무들이다.
//   ⚠1판의 예산 유도가 이걸 0 으로 적었다 — 실측: 마을 스캔 원 안 나무의 **58.8%** 가 이쪽이다.
/**
 * 이 biome 에서 일반 루프가 `tree` 를 고를 확률. **표를 옮겨 적지 않는다** —
 * `pickResourceType` 을 촘촘히 불러 그 표 자신에게 물어본다(정본이 하나여야 한다).
 */
function treeShareOf(biome, samples) {
  const N = Number.isFinite(samples) ? samples : 10000;
  let n = 0;
  for (let i = 0; i < N; i++) if (pickResourceType(biome, (i + 0.5) / N) === 'tree') n++;
  return n / N;
}
/** 일반 루프가 32px 셀 하나에 세우는 나무 수 — 청크당 자원 수 × `tree` 몫 ÷ 청크 셀 수. 새 수 0. */
function scatterTreesPerCell(biome, cellPx, chunkPx) {
  const c = Number.isFinite(cellPx) ? cellPx : 32;
  const cp = Number.isFinite(chunkPx) ? chunkPx : CHUNK_SIZE;
  const cellsPerChunk = (cp / c) * (cp / c);
  return RESOURCES_PER_CHUNK * treeShareOf(biome) / cellsPerChunk;
}

// ★★[T163 2026-09-10] **바위도 같은 자리에서 난다** — 나무와 완전히 같은 문법(사본 0 · 새 수 0).
//   ⚠그런데 부호가 반대다. 나무는 숲 그리드가 따로 있어 바닥 마을에도 흩어진 나무가 **183그루** 섰는데,
//     바위는 그리드가 없고 **산 그 자체가 그리드**다. 그리고 산(바위 셀)은 아래 생성 루프가
//     `isRockCellLocal` 로 **spawn 을 막는 자리**라, 산이 많을수록 흩어진 바위는 되레 준다.
//   ⇒ T163 §0-ⓑ 실측: 스캔 원(61,575셀) 안 실물 바위가 바닥 36곳 중앙 **16** · 그 밖 15곳 중앙 **14**.
//     `land.stone` 은 0.25~2.50 로 10배 갈리는데 실물 바위 수는 안 갈린다.
//   이 둘은 **랩(`lab/전쟁실험실.html` `L_STONEREAL`)이 관 굵기를 유도할 때** 읽는다 — 서버는 안 부른다.
/** 이 biome 에서 일반 루프가 `rock` 을 고를 확률. 표를 옮겨 적지 않는다 — `pickResourceType` 이 답한다. */
function rockShareOf(biome, samples) {
  const N = Number.isFinite(samples) ? samples : 10000;
  let n = 0;
  for (let i = 0; i < N; i++) if (pickResourceType(biome, (i + 0.5) / N) === 'rock') n++;
  return n / N;
}
/** 일반 루프가 32px 셀 하나에 놓는 바위 수 — 청크당 자원 수 × `rock` 몫 ÷ 청크 셀 수. 새 수 0. */
function scatterRocksPerCell(biome, cellPx, chunkPx) {
  const c = Number.isFinite(cellPx) ? cellPx : 32;
  const cp = Number.isFinite(chunkPx) ? chunkPx : CHUNK_SIZE;
  const cellsPerChunk = (cp / c) * (cp / c);
  return RESOURCES_PER_CHUNK * rockShareOf(biome) / cellsPerChunk;
}

// ★[T598] 광맥 무리 청크의 **광물 노드** — 아래 생성 루프가 쓰던 두 수(더하는 노드 3 · 광물 몫 70%)를 이름으로 올렸다(행동 무변).
//   교역로 비용(`villages.js` `_t598CellMul`)이 "광맥 칸에 몸을 막는 광물이 몇 개인가"를 같은 수로 묻는다(사본 0).
const ORE_CLUSTER_EXTRA = 3, ORE_CLUSTER_SHARE = 0.7;
/** 광맥 무리 청크의 32px 셀 하나에 서는 광물 노드 수(기댓값) — 청크당 (기본 수 × 산 배율 + 더함) × 광물 몫 ÷ 청크 셀 수. 새 수 0. */
function oreNodesPerCell(stoneMult, cellPx, chunkPx) {
  const c = Number.isFinite(cellPx) ? cellPx : 32;
  const cp = Number.isFinite(chunkPx) ? chunkPx : CHUNK_SIZE;
  const base = Math.round(RESOURCES_PER_CHUNK * Math.max(Number.isFinite(stoneMult) ? stoneMult : 1, 1.0));
  return (base + ORE_CLUSTER_EXTRA) * ORE_CLUSTER_SHARE / ((cp / c) * (cp / c));
}

// 청크 안 자원 시드 생성. harvestedSet에 있는 건 제외.
// 청크당 자원 N개 (기본 5개) — 청크 면적 256² = 65536. zone 4096이면 16×16=256 청크. 총 자원 1280.
// Phase 5-1: terrain (forest·mountain·ore·water) 반영.
const RESOURCES_PER_CHUNK = 5;
const terrain = require('./terrain');
/**
 * @param harvestedSet  `Set<key>`(옛 계약) 또는 `Map<key, 벤 게임일>`(T122). Map 이면 재생이 산다.
 * @param gameDay       지금 게임일. 없으면 재생 판정을 안 한다(= 종전 그대로 빠진다).
 */
// ★★[T301 2026-09-19] **관측자 무관 자원 색인의 뿌리.**
//   이 함수가 자원을 놓는 **유일한 자리**다. 그래서 "청크 없이 셀을 물으면 무엇이 있나"도
//   여기서 답해야 한다 — 다른 데 한 벌을 더 적으면 그게 사본이고, 두 세계가 갈린다(T251 의 교훈).
//   ⇒ 인자 하나(`onlyCell`)만 받는다. `null`(기본)이면 **종전과 한 바이트도 다르지 않다**:
//     거르개는 `result.push` 앞에서만 걸리고, 값을 만드는 줄은 하나도 안 바뀐다.
//     `{ cx, cy }`(셀 좌표 · 32px)면 **그 셀에 떨어지는 개체만** 낸다 — 같은 시드·같은 셀 = 같은 답.
//   ⚠`onlyCell` 은 **빠른 길**도 연다(숲 그리드의 `gi` 를 산술로 건너뛴다 — 아래 T301 주석).
//     그 산술이 틀리면 색인이 청크와 갈리므로, `scripts/test-resource-index.js` ⓐ 가
//     **활성 청크 100개를 전수로** 맞대 본다(바이트 대조).
// ★★[T1107] 마을 둘레 흩어진 나무 — 굽은 파일을 읽어 청크별로 나눈다(한 번 · 존마다 · 손잡이 값마다). 끔이면 파일도 안 읽는다.
const T1107_VT = () => { const v = process.env.T1107_VILLAGE_TREES; return (v === 'low' || v === 'mid' || v === 'high') ? v : null; };
const _vtCache = new Map();
function _villageTreesOf(zoneId) {
  const lv = T1107_VT(); if (!lv) return null;
  const ck = zoneId + ':' + lv;
  if (_vtCache.has(ck)) return _vtCache.get(ck);
  let doc = null;
  try { doc = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, `village-trees-${zoneId}.json`), 'utf8')); } catch (e) { doc = null; }
  let out = null;
  if (doc && Array.isArray(doc.villages)) {
    const byChunk = new Map();
    doc.villages.forEach((v, vi) => {
      const n = (v.n && v.n[lv]) | 0;
      for (let i = 0; i < n && i < v.t.length; i++) {
        const x = v.t[i][0], y = v.t[i][1];
        const k = Math.floor(x / CHUNK_SIZE) + ',' + Math.floor(y / CHUNK_SIZE);
        if (!byChunk.has(k)) byChunk.set(k, []);
        byChunk.get(k).push([x, y, `vt${vi}_${i}`, vi, i]);
      }
    });
    out = { level: lv, byChunk };
  }
  _vtCache.set(ck, out);
  return out;
}
// ★[T2249 덧 · 값 무변] 한 번 깸 안에서만 나무 · 지역 프로필 손잡이를 한 번 읽어 쥔다(`trees.knobScope` · `region-profiles.knobScope` — 깸 밖은 종전 그대로).
function generateChunkResources(zoneId, biome, cx, cy, chunkSize, harvestedSet, gameDay, onlyCell) {
  const T = _trees(); if (_RGP === undefined) { try { _RGP = require('./region-profiles'); } catch (e) { _RGP = null; } }
  const go = () => _generateChunkResources(zoneId, biome, cx, cy, chunkSize, harvestedSet, gameDay, onlyCell);
  const inner = (T && T.knobScope) ? () => T.knobScope(go) : go;
  return (_RGP && _RGP.knobScope) ? _RGP.knobScope(inner) : inner();
}
function _generateChunkResources(zoneId, biome, cx, cy, chunkSize, harvestedSet, gameDay, onlyCell) {
  // ★[T301] 거르개 — 개체 하나가 그 **구간** 안에 떨어지나.
  // ★[T317] 구간은 두 꼴을 받는다: `{cx,cy}`(셀 · 32px · T301 문법 그대로) · `{x0,y0,x1,y1}`(픽셀 상자).
  //   상자 꼴은 `overflowInto` 가 **청크 하나**를 통째로 묻는 데 쓴다 — 셀로 1,024번 묻는 것보다 싸고,
  //   같은 코드라 답이 갈릴 수 없다(사본 0).
  //   ⚠**반열린 구간 `[x0, x1)` 이다.** 좌표는 소수라(격자 지터) 닫힌 구간으로 두면 `x = 1023.5` 처럼
  //     `floor(x/cs)` 로는 이 청크인데 상자에서 빠지는 개체가 생긴다 — 하네스 ⓕ 가 21 중 1 을 그렇게 놓쳤다.
  const _OC = onlyCell
    ? (onlyCell.x0 !== undefined
        ? onlyCell
        : { x0: onlyCell.cx * 32, y0: onlyCell.cy * 32, x1: onlyCell.cx * 32 + 32, y1: onlyCell.cy * 32 + 32 })
    : null;
  const _inCell = _OC ? ((x, y) => x >= _OC.x0 && x < _OC.x1 && y >= _OC.y0 && y < _OC.y1) : null;
  // ★[T122] 벤 날 조회 — `Set` 이 오면 `get` 이 없다(옛 호출부·구 하네스 계약을 그대로 살린다).
  const _cutDay = (k) => (harvestedSet && typeof harvestedSet.get === 'function') ? harvestedSet.get(k) : undefined;
  const _stage = (k, type, sp) => {
    if (!Number.isFinite(gameDay)) return null;
    const cd = _cutDay(k);
    if (!Number.isFinite(cd)) return null;
    return regrowStageOf(type, gameDay - cd, sp, gameDay);   // ★[T2222] 오늘(철 규칙 켬에서만 읽는다)
  };
  // ★★[T566 2026-09-30] **나무 벤 자리의 재생 술어** — 장부가 들고 오는 `regrowGate(cx, cy)`(존 `regrowBlockedAt` — 영토 ∪ 다져진 길 둘레)가
  //   참이면 그 셀의 벤 자리는 **`'gone'`**(위 `regrowStageOf` 가 내는 그 값 · 새 상태 0)이다 — 그루터기도 안 선다.
  //   ⚠장부 씨에만 묻는다(안 벤 나무는 술어와 무관하게 선다 — 서 있는 나무는 그대로) · 나무 두 갈래(흩뿌림 · 숲 격자)만 —
  //     덤불·풀·군락(채집 실물)은 무접촉(카드 ④) · 장부에 술어가 없으면(`Set`·하네스의 `new Map()`·끔) 종전과 **한 바이트도** 다르지 않다.
  const _gate = (harvestedSet && typeof harvestedSet.regrowGate === 'function') ? harvestedSet.regrowGate : null;
  const _treeStage = (k, sp, x, y) => {
    const st = _stage(k, 'tree', sp);
    if (st !== null && st !== 'gone' && _gate && _gate(Math.floor(x / 32), Math.floor(y / 32))) return 'gone';
    return st;
  };
  // ★[T135] 그 자리의 **종** — 자리 × 존의 함수(주사위 0 · 멱등).
  //   ⚠`seedKey` 가 아니라 **좌표**로 묻는다: 키는 그리드 인덱스라 간격이 바뀌면 같은 나무의 종이
  //     바뀐다. 자리로 물으면 지도가 그대로인 한 종도 그대로다(작물 야생채종과 같은 계약).
  const _spAt = (x, y) => { const T = _trees(); return (T && T.ON()) ? T.speciesAt(zoneId, Math.floor(x / 32), Math.floor(y / 32)) : null; };
  const result = [];
  // 청크당 자원 수 — forest/mountain 영역이면 ↑ (대표 점 sample)
  const sampleX = cx * chunkSize + chunkSize / 2;
  const sampleY = cy * chunkSize + chunkSize / 2;
  const forestMult = terrain.getForestMultiplier(zoneId, sampleX, sampleY);
  const stoneMult = terrain.getStoneMultiplier(zoneId, sampleX, sampleY);
  const oreCluster = terrain.isOreClusterAt(zoneId, sampleX, sampleY);
  // 일반 자원 수 = base × max(mountain, 1). 숲 밀도는 아래 전용 나무 그리드가 담당.
  const baseCount = Math.round(RESOURCES_PER_CHUNK * Math.max(stoneMult, 1.0));
  const count = oreCluster ? baseCount + ORE_CLUSTER_EXTRA : baseCount;  // ore cluster: 광물 노드 추가
  for (let n = 0; n < count; n++) {
    const seedKey = `${cx}_${cy}_${n}`;
    const _cut = !!(harvestedSet && harvestedSet.has(seedKey));
    const r1 = seedRand(zoneId, cx, cy, n * 3);
    const r2 = seedRand(zoneId, cx, cy, n * 3 + 1);
    const r3 = seedRand(zoneId, cx, cy, n * 3 + 2);
    const x = cx * chunkSize + 16 + r1 * (chunkSize - 32);
    const y = cy * chunkSize + 16 + r2 * (chunkSize - 32);
    if (_inCell && !_inCell(x, y)) continue;   // ★[T301 빠른 길] 셀 밖이면 지형 질의도 안 한다(결과 동일)
    // water/rock cell에는 spawn 차단 (Phase 5-H: 산맥 바위)
    if (terrain.isWaterCellLocal(zoneId, x, y)) continue;
    if (typeof terrain.isRockCellLocal === 'function' && terrain.isRockCellLocal(zoneId, x, y)) continue;
    // 자원 type — terrain 영향:
    //   ore cluster 안 → stone/iron 우세
    //   mountain 영역 → stone 우세
    //   (숲 나무는 아래 전용 그리드에서 빽빽하게 깔림 — 여기선 일반 biome 배경만)
    let type;
    if (oreCluster && r3 < ORE_CLUSTER_SHARE) {
      type = 'ore';   // ore cluster: 70% 광물 (이전 'stone'은 loot 핸들러가 없어 산출 0이던 버그)
    } else if (stoneMult > 1.5 && r3 < 0.5) {
      type = 'rock';  // mountain: 50% 바위(돌 산출) (이전 'stone' 깡통 버그 수정)
    } else {
      type = pickResourceType(biome, r3);
    }
    // ★★[T122] 벤 자리는 **빠지는** 대신 **단계**로 난다. 종류는 이미 정해졌으므로(위 결정론)
    //   "무엇이 다시 나는가"가 흔들리지 않는다 — 벤 나무 자리엔 나무가 난다.
    let stage = null;
    if (_cut) {
      stage = type === 'tree' ? _treeStage(seedKey, _spAt(x, y), x, y) : _stage(seedKey, type, null);   // ★[T566] 나무만 술어를 묻는다
      if (stage === null || stage === 'gone') continue;     // 종전 그대로 빠진다
    }
    let outType = type, maxHp = RESOURCE_HP_TABLE[type] || 3;
    if (stage === 'stump') { outType = 'stump'; maxHp = 0; }        // 그림만 — 캘 수 없다
    else if (stage === 'sapling') { outType = 'sapling'; maxHp = RESOURCE_HP_TABLE.sapling; }
    const entity = {
      id: `s_${cx}_${cy}_${n}`,
      seedKey, isSeed: true,
      x, y, type: outType, hp: maxHp, maxHp,
    };
    if (stage) entity.regrown = stage;                             // 화면·하네스가 단계를 물을 수 있게
    // Phase 5-8: tree는 입체 — radius + height (콜라이더 + 시야 차단 + 시각)
    if (type === 'tree') {
      // sub-pixel 지름 8~30px (반경 4~15px, 단 1 cell=32px 미만)
      entity.r = 4 + (r3 * 16);  // 반경 4~20 (forest 그리드와 동일 범위)
      // 높이 — 크기에 비례
      entity.h = 46 + (r3 * 120);  // 46~166
      // ★[T122] 어린 것은 **작다** — 같은 자리·같은 씨앗의 나무가 그대로 줄어든 것이다(새 수 0).
      if (outType === 'stump') { entity.r *= 0.9; entity.h = 10; }
      else if (outType === 'sapling') { entity.r *= 0.45; entity.h *= 0.30; }
      // ★[T135] 종을 **개체에 찍는다** — 그림(T129 sap_<종>)·동사(열매 따기)·부등식이 같은 값을 본다.
      //   그루터기는 종을 안 묻는다(T129: "벤 자리는 종을 안 묻는다" — 그림이 하나뿐이다).
      const _s1 = _spAt(x, y);
      if (_s1 && outType !== 'stump') entity.sp = _s1;
      if (_s1 && outType === 'tree') entity.szf = +r3.toFixed(3);   // 크기 0..1 — 숲 그리드와 같은 이름
    }
    if (_inCell && !_inCell(entity.x, entity.y)) continue;   // ★[T301] 셀 질의 — 그 셀 밖은 안 낸다
    result.push(entity);
  }

  // === ★운철 낙하지 — 청크당 결정론 해시 1회(자잘 광맥 생성과 같은 규약) ===
  //   좌표가 시드로 정해지므로 재부팅해도 같은 자리다. 채집하면 harvestedSeeds 에 박혀 사라진다.
  {
    const rm = seedRand(zoneId, cx, cy, 90001);
    if (rm < METEORITE_PER_CHUNK) {
      const mx = cx * chunkSize + 16 + seedRand(zoneId, cx, cy, 90002) * (chunkSize - 32);
      const my = cy * chunkSize + 16 + seedRand(zoneId, cx, cy, 90003) * (chunkSize - 32);
      const seedKey = `${cx}_${cy}_met`;
      const wet = terrain.isWaterCellLocal(zoneId, mx, my);
      const rock = typeof terrain.isRockCellLocal === 'function' && terrain.isRockCellLocal(zoneId, mx, my);
      // ★[T122] 운철은 **재생하지 않는다**(`regrowStageOf` 가 null 을 낸다) — 종전 그대로 빠진다.
      if (!wet && !rock && !(harvestedSet && harvestedSet.has(seedKey))
          && !(_inCell && !_inCell(mx, my))) {                 // ★[T301] 셀 질의
        result.push({ id: `s_${cx}_${cy}_met`, seedKey, isSeed: true, x: mx, y: my,
                      type: 'meteorite', hp: RESOURCE_HP_TABLE.meteorite, maxHp: RESOURCE_HP_TABLE.meteorite });
      }
    }
  }

  // === ★★채집 군락(groves) — 마을 어귀에 심은 덤불·바위·둠벙 [재민 확정 2026-08-29] ===
  //   ★왜: 51마을 전수 감사(`scripts/audit-village-forage.js`)가 **도보 15초 안에 시작 재료가 없는
  //     마을 25곳**을 잡았다. 재민 판정 — 이건 의도된 마찰이 아니라 **배산임수 캐논 위반**이다
  //     (마을은 원래 물가와 숲 옆에 선다 · `설계_마을_배산임수_레이아웃.md`).
  //   ★처방은 **낙하물 스캐터가 아니다**(그건 기각됐다). 이미 있는 개체 종류 셋 — 덤불·바위·웅덩이 —
  //     을 **마을 어귀 바깥 링**에 군락으로 심는다. 새 개체도, 새 스프라이트도, 새 지형장도 없다.
  //   ★자리는 손으로 안 찍는다 — `scripts/plan-village-forage.js` 가 계산해 `groves` 에 적는다
  //     (plan-* 계보 · 데이터 손편집 금지). 여기는 **그 데이터를 개체로 실체화**할 뿐이다.
  //   ★결정론: 좌표는 군락 번호와 점 번호로만 정해진다(재부팅해도 같은 자리) ·
  //     `seedKey` 를 주므로 캐면 사라지고 다시 안 난다(자잘 광맥·운철과 같은 규약).
  //   ★군락 모양: 극좌표 `r·√u` — 중심이 촘촘하고 가장자리가 성기다(**균일 간격 금지** 캐논).
  {
    const t = terrain.ZONE_TERRAIN ? terrain.ZONE_TERRAIN[zoneId] : null;
    const groves = (t && t.groves) || [];
    const cs = chunkSize;
    const x0 = cx * cs, y0 = cy * cs;
    for (let gi = 0; gi < groves.length; gi++) {
      const g = groves[gi];
      if (!g || !g.center) continue;
      const gr = g.r || 140;
      if (g.center[0] + gr < x0 || g.center[0] - gr > x0 + cs) continue;
      if (g.center[1] + gr < y0 || g.center[1] - gr > y0 + cs) continue;
      const gn = Math.max(1, Math.round(g.n || 3));
      for (let i = 0; i < gn; i++) {
        const u = seedRand(zoneId, 700000 + gi, i, 1);
        const a = seedRand(zoneId, 700000 + gi, i, 2) * Math.PI * 2;
        const rr = gr * Math.sqrt(u);
        const x = g.center[0] + Math.cos(a) * rr;
        const y = g.center[1] + Math.sin(a) * rr;
        if (Math.floor(x / cs) !== cx || Math.floor(y / cs) !== cy) continue;   // 제 청크에서만 낳는다(중복 금지)
        if (_inCell && !_inCell(x, y)) continue;   // ★[T301 빠른 길]
        if (terrain.isWaterCellLocal(zoneId, x, y)) continue;
        if (typeof terrain.isRockCellLocal === 'function' && terrain.isRockCellLocal(zoneId, x, y)) continue;
        const seedKey = `gv${gi}_${i}`;
        const type = g.kind || 'berry_bush';
        // ★[T122] 군락도 같은 문법 — 덤불은 이듬해 다시 열리고, 바위는 종전대로 안 난다.
        if (harvestedSet && harvestedSet.has(seedKey)) {
          const st = _stage(seedKey, type, null);
          if (st !== 'mature') continue;
        }
        if (_inCell && !_inCell(x, y)) continue;              // ★[T301] 셀 질의
        const maxHp = RESOURCE_HP_TABLE[type] || 3;
        result.push({ id: `s_${seedKey}`, seedKey, isSeed: true, x, y, type, hp: maxHp, maxHp });
      }
    }
  }

  // === 숲 나무 — 빽빽한 지터드 그리드 (그린 타원 안에만 쫙 깔림) ===
  // 청크가 숲에 걸치는지 + 밀도 — 중심/4모서리 중 max (경계 청크도 빽빽하게)
  const qd = chunkSize * 0.3;
  const fCov = Math.max(
    forestMult,
    terrain.getForestMultiplier(zoneId, sampleX - qd, sampleY - qd),
    terrain.getForestMultiplier(zoneId, sampleX + qd, sampleY - qd),
    terrain.getForestMultiplier(zoneId, sampleX - qd, sampleY + qd),
    terrain.getForestMultiplier(zoneId, sampleX + qd, sampleY + qd)
  );
  if (fCov > FOREST_MIN_COV) {
    // 나무 간격(px)은 `forestSpacing` 이 정한다(정본 하나 — 아래 참조).
    //   작게=더 빽빽(부하↑), 크게=듬성. 92 → 큰숲 ~51px·청크당 ~340그루.
    const SP = forestSpacing(fCov);
    const cs = chunkSize;
    // ★★[T301 빠른 길] 셀 질의면 **닿을 수 있는 격자점만** 본다.
    //   격자점 `gx` 가 내는 x 는 `cx*cs + gx + j1*SP`(j1 ∈ [0,1)) 이므로 구간 `[gx, gx+SP)` 다.
    //   목표 셀의 지역 구간 `[_oxLo, _oxHi]` 과 안 겹치면 그 격자점은 **절대** 그 셀에 못 떨어진다.
    //   `gi` 는 전 격자의 순번이므로 건너뛸 때 **행 폭(_cols)만큼 더해** 순번을 정확히 맞춘다
    //   (틀리면 씨가 어긋나 색인이 청크와 갈린다 — `test-resource-index ⓐ` 가 전수로 잡는다).
    const _cols = Math.ceil(cs / SP);
    const _oxLo = _OC ? (_OC.x0 - cx * cs) : 0, _oxHi = _OC ? (_OC.x1 - 1 - cx * cs) : 0;
    const _oyLo = _OC ? (_OC.y0 - cy * cs) : 0, _oyHi = _OC ? (_OC.y1 - 1 - cy * cs) : 0;
    let gi = 0;
    for (let gy = 0; gy < cs; gy += SP) {
      if (_OC && (gy > _oyHi || gy + SP <= _oyLo)) { gi += _cols; continue; }
      for (let gx = 0; gx < cs; gx += SP, gi++) {
        if (_OC && (gx > _oxHi || gx + SP <= _oxLo)) continue;
        const j1 = seedRand(zoneId, cx, cy, 90000 + gi * 2);
        const j2 = seedRand(zoneId, cx, cy, 90000 + gi * 2 + 1);
        if (j2 > 0.9) continue;                 // 10% 빈자리 — 자연스러움
        const x = cx * cs + gx + j1 * SP;
        const y = cy * cs + gy + j2 * SP;
        // 그린 타원 안에서만 (존 경계·청크 무관, 모양 그대로)
        if (terrain.getForestMultiplier(zoneId, x, y) <= 1.5) continue;
        if (terrain.isWaterCellLocal(zoneId, x, y)) continue;
        if (typeof terrain.isRockCellLocal === 'function' && terrain.isRockCellLocal(zoneId, x, y)) continue;
        const seedKey = `${cx}_${cy}_ft${gx}_${gy}`;
        const fsp = _spAt(x, y);                        // ★[T135] 이 자리의 종(주사위 0)
        // ★★[T122] **여기가 숲의 본체다**(청크당 ~340그루 · NPC 벌목꾼이 실제로 베는 자리).
        //   위 일반 자원 갈래와 **같은 판정 함수**를 쓴다(사본 0).
        let fstage = null;
        if (harvestedSet && harvestedSet.has(seedKey)) {
          fstage = _treeStage(seedKey, fsp, x, y);                // ★[T566] 막힌 셀이면 'gone'
          if (fstage === null || fstage === 'gone') continue;
        }
        const sz = seedRand(zoneId, cx, cy, 91000000 + gi);  // 크기(0~1) — 위치와 독립
        let ftype = 'tree', fhp = 3, fr = 4 + sz * 16, fh = 46 + sz * 120;
        if (fstage === 'stump') { ftype = 'stump'; fhp = 0; fr *= 0.9; fh = 10; }
        else if (fstage === 'sapling') { ftype = 'sapling'; fhp = RESOURCE_HP_TABLE.sapling; fr *= 0.45; fh *= 0.30; }
        const fe = {
          id: `s_${seedKey}`, seedKey, isSeed: true,
          x, y, type: ftype, hp: fhp, maxHp: fhp,
          r: fr,            // 반경 4~20 (제각각)
          h: fh,            // 키도 크기에 비례 (46~166)
        };
        if (fstage) fe.regrown = fstage;
        if (fsp && ftype !== 'stump') fe.sp = fsp;      // ★[T135] 종 — 위 갈래와 같은 자리에 같은 이름
        if (fsp && ftype === 'tree') fe.szf = +sz.toFixed(3);   // 크기 0..1 — 열매 재고가 이걸 읽는다(사본 0)
        if (_inCell && !_inCell(fe.x, fe.y)) continue;          // ★[T301] 셀 질의
        result.push(fe);
      }
    }
  }

  // ══ ★★[T1107 2026-11-03 · ★재민 11-02 문 7-b] 마을 둘레 **흩어진 나무** — 손잡이 `T1107_VILLAGE_TREES`(`low` · `mid` · `high` · 그 밖 · 미설정 = 끔 = 종전 바이트) ══
  //   자리는 굽기(`scripts/plan-village-trees.js` → `server/village-trees-<존>.json` · 손편집 금지)가 정한다 — 외딴 나무 · 작은 나무 무리 · 밭둑 나무줄.
  //   여기는 그 자리를 **나무로 실체화**할 뿐이다 — 흩뿌림 · 숲 격자 나무와 같은 몸(종 `_spAt` · 크기 · 키 · 그루터기 → 어린나무 → 큰 나무 `_treeStage` · T566 막힌 셀 'gone').
  //   씨 키 `vt<마을>_<차례>` — 베면 장부에 서고 종 시계로 돌아온다(다른 나무와 같은 문).
  {
    const _vt = _villageTreesOf(zoneId);
    const _lst = _vt ? _vt.byChunk.get(cx + ',' + cy) : null;
    if (_lst) {
      for (const q of _lst) {
        const x = q[0], y = q[1];
        if (_inCell && !_inCell(x, y)) continue;
        if (terrain.isWaterCellLocal(zoneId, x, y)) continue;
        if (typeof terrain.isRockCellLocal === 'function' && terrain.isRockCellLocal(zoneId, x, y)) continue;
        const seedKey = q[2];
        const vsp = _spAt(x, y);
        let vstage = null;
        if (harvestedSet && harvestedSet.has(seedKey)) {
          vstage = _treeStage(seedKey, vsp, x, y);
          if (vstage === null || vstage === 'gone') continue;
        }
        const sz = seedRand(zoneId, 820000 + q[3], q[4], 5);   // 크기(0~1) — 자리 씨와 독립(숲 격자 문법)
        let vtype = 'tree', vhp = 3, vr = 4 + sz * 16, vh = 46 + sz * 120;
        if (vstage === 'stump') { vtype = 'stump'; vhp = 0; vr *= 0.9; vh = 10; }
        else if (vstage === 'sapling') { vtype = 'sapling'; vhp = RESOURCE_HP_TABLE.sapling; vr *= 0.45; vh *= 0.30; }
        const ve = { id: `s_${seedKey}`, seedKey, isSeed: true, x, y, type: vtype, hp: vhp, maxHp: vhp, r: vr, h: vh };
        if (vstage) ve.regrown = vstage;
        if (vsp && vtype !== 'stump') ve.sp = vsp;
        if (vsp && vtype === 'tree') ve.szf = +sz.toFixed(3);
        result.push(ve);
      }
    }
  }

  // ══ ★★★[T359] 군락 그리드 — 숲 그리드와 **같은 꼴**(위 `GROVE` 머리말이 왜와 유도) ═══════
  //   ⚠끄면 이 블록이 한 번도 안 돈다 ⇒ 청크 산출 **비트 동일**(청크 해시 자가 전수로 잰다).
  //   ⚠링 군락(`groves`)은 **무접촉**이다 — 겹치면 여기서 **피한다**(링이 먼저 심은 자리가 정본).
  if (GROVE.ON()) {
    const cs = chunkSize;
    //   링 군락 중심들 — 이 청크에 걸치는 것만 미리 모은다(정본 데이터를 읽기만 한다).
    const _ringC = [];
    {
      const t0 = terrain.ZONE_TERRAIN ? terrain.ZONE_TERRAIN[zoneId] : null;
      for (const g of ((t0 && t0.groves) || [])) {
        if (!g || !g.center) continue;
        const gr = (g.r || 140) + 32;
        if (g.center[0] + gr < cx * cs || g.center[0] - gr > cx * cs + cs) continue;
        if (g.center[1] + gr < cy * cs || g.center[1] - gr > cy * cs + cs) continue;
        _ringC.push([g.center[0], g.center[1], gr]);
      }
    }
    const _inRing = (x, y) => { for (const r of _ringC) if ((x - r[0]) * (x - r[0]) + (y - r[1]) * (y - r[1]) < r[2] * r[2]) return true; return false; };
    //   두 그리드 — 종마다 간격이 다르므로(유도값) 격자를 따로 깐다. 씨는 종마다 다른 오프셋.
    const _grids = [
      { type: 'berry_bush', SP: GROVE.SP_BUSH, tag: 'gb', off: GROVE.SEED_POS, forest: true },
      { type: 'herb', SP: GROVE.SP_HERB, tag: 'gh', off: GROVE.SEED_POS + 500000, forest: false },
    ];
    for (const G of _grids) {
      const SP = G.SP;
      const _cols = Math.ceil(cs / SP);
      const _oxLo = _OC ? (_OC.x0 - cx * cs) : 0, _oxHi = _OC ? (_OC.x1 - 1 - cx * cs) : 0;
      const _oyLo = _OC ? (_OC.y0 - cy * cs) : 0, _oyHi = _OC ? (_OC.y1 - 1 - cy * cs) : 0;
      let gi = 0;
      for (let gy = 0; gy < cs; gy += SP) {
        if (_OC && (gy > _oyHi || gy + SP <= _oyLo)) { gi += _cols; continue; }
        for (let gx = 0; gx < cs; gx += SP, gi++) {
          if (_OC && (gx > _oxHi || gx + SP <= _oxLo)) continue;
          const j1 = seedRand(zoneId, cx, cy, G.off + gi * 2);
          const j2 = seedRand(zoneId, cx, cy, G.off + gi * 2 + 1);
          if (j2 > GROVE.GAP) continue;                          // 빈자리 — 숲 그리드의 그 비율
          const x = cx * cs + gx + j1 * SP;
          const y = cy * cs + gy + j2 * SP;
          //   ★지형이 종을 가른다 — 문턱은 숲 그리드의 그 문턱 하나다(새 수 0)
          const fm = terrain.getForestMultiplier(zoneId, x, y);
          if (G.forest ? !(fm > FOREST_MIN_COV) : (fm > FOREST_MIN_COV)) continue;
          if (terrain.isWaterCellLocal(zoneId, x, y)) continue;
          if (typeof terrain.isRockCellLocal === 'function' && terrain.isRockCellLocal(zoneId, x, y)) continue;
          if (_inRing(x, y)) continue;                            // ★링 군락 자리는 비켜 준다
          const seedKey = `${cx}_${cy}_${G.tag}${gx}_${gy}`;
          //   ★[T122] 같은 재생 회계 — 딴 자리는 주기가 지나야 다시 난다(사본 0 · `_stage` 그 함수)
          if (harvestedSet && harvestedSet.has(seedKey)) {
            const st2 = _stage(seedKey, G.type, null);
            if (st2 !== 'mature') continue;
          }
          const mh = RESOURCE_HP_TABLE[G.type] || 1;
          const ge = { id: `s_${seedKey}`, seedKey, isSeed: true, x, y, type: G.type, hp: mh, maxHp: mh };
          if (_inCell && !_inCell(ge.x, ge.y)) continue;           // ★[T301] 셀 질의
          result.push(ge);
        }
      }
    }
  }

  // ══ ★★★[T450] 야생 군락 — 서식이 낳는다(위 `WILD` 머리말이 왜·서식·밀도) ═══════════════════
  //   ⚠끄면 이 블록이 한 번도 안 돈다 ⇒ 청크 산출 **비트 동일**(존 전체 청크 해시가 잰다).
  //   ⚠링 군락(`groves`)은 **무접촉** — 원판이 겹치는 중심은 여기서 **비켜 준다**(T359 문법 · 링이 먼저 심은 자리가 정본).
  if (WILD.ON() && WILD_PMAX > 0) {
    const cs = chunkSize, R = WILD.R;
    //   이 청크(셀 질의면 그 셀)에 점을 떨굴 수 있는 중심 셀 — 상자 ± 군락 반경
    const bx0 = _OC ? _OC.x0 : cx * cs, by0 = _OC ? _OC.y0 : cy * cs;
    const bx1 = _OC ? _OC.x1 : cx * cs + cs, by1 = _OC ? _OC.y1 : cy * cs + cs;
    const gx0 = Math.max(0, Math.floor((bx0 - R) / 32)), gx1 = Math.floor((bx1 - 1 + R) / 32);
    const gy0 = Math.max(0, Math.floor((by0 - R) / 32)), gy1 = Math.floor((by1 - 1 + R) / 32);
    //   링 군락 — 이 상자에 걸칠 수 있는 것만(정본 데이터를 읽기만 한다)
    const _ringW = [];
    {
      const t0 = terrain.ZONE_TERRAIN ? terrain.ZONE_TERRAIN[zoneId] : null;
      for (const g of ((t0 && t0.groves) || [])) {
        if (!g || !g.center) continue;
        const gr = (g.r || 140) + R;                       // 두 원판이 겹치면 비킨다(두 반경의 합 · 새 수 0)
        if (g.center[0] + gr < bx0 - R || g.center[0] - gr > bx1 + R) continue;
        if (g.center[1] + gr < by0 - R || g.center[1] - gr > by1 + R) continue;
        _ringW.push([g.center[0], g.center[1], gr]);
      }
    }
    for (let gy = gy0; gy <= gy1; gy++) {
      for (let gx = gx0; gx <= gx1; gx++) {
        const u = seedRand(zoneId, gx, gy, WILD.SEED);
        if (u >= WILD_PMAX) continue;                      // 가장 짙은 서식보다도 크면 어디서도 안 선다(술어를 안 묻는다)
        const px = gx * 32 + 16, py = gy * 32 + 16;        // 중심 = 그 셀 한가운데
        const hab = _wildClass(zoneId, px, py);
        if (!hab || !(u < (WILD_P[hab] || 0))) continue;   // ★서식의 밀도 — 표에 종이 없는 지형(들)은 밀도가 없다
        let clash = false;
        for (const r of _ringW) if ((px - r[0]) * (px - r[0]) + (py - r[1]) * (py - r[1]) < r[2] * r[2]) { clash = true; break; }
        if (clash) continue;
        const kinds = WILD_HAB[hab];
        //   ★[T574] 존 특산 프로필 + 경계 혼용(정본 `region-profiles`) — 켬이고 그 자리 분포가 고르게가 아닐 때만 같은 씨로 가중 뽑기
        const _ku = seedRand(zoneId, gx, gy, WILD.SEED + 1);
        const kind = _wildKindOf(zoneId, px, py, _ku, kinds) || kinds[Math.min(kinds.length - 1, Math.floor(_ku * kinds.length))];
        for (let i = 0; i < WILD.N; i++) {
          if (kind === 'beehive' && !(seedRand(zoneId, gx, gy, WILD.SEED + 50 + i) < WILD.HIVE_KEEP)) continue;   // ★[T2206] 벌통 = 고증 밀도(위 `WILD.HIVE_KEEP`)
          const uu = seedRand(zoneId, gx, gy, WILD.SEED + 2 + i * 2);
          const a = seedRand(zoneId, gx, gy, WILD.SEED + 3 + i * 2) * Math.PI * 2;
          const rr = R * Math.sqrt(uu);
          const x = px + Math.cos(a) * rr, y = py + Math.sin(a) * rr;
          if (Math.floor(x / cs) !== cx || Math.floor(y / cs) !== cy) continue;   // 그 점이 든 청크만 낳는다(넘침 0 · 겹침 0)
          if (_inCell && !_inCell(x, y)) continue;                               // ★[T301] 셀 질의
          if (terrain.isWaterCellLocal(zoneId, x, y)) continue;
          if (typeof terrain.isRockCellLocal === 'function' && terrain.isRockCellLocal(zoneId, x, y)) continue;
          const seedKey = `${cx}_${cy}_wg${gx}_${gy}_${i}`;
          //   ★[T122] 같은 재생 회계 — 딴 자리는 그 종의 주기(`GROVE_KINDS[kind].regrow`)가 지나야 다시 난다(사본 0)
          if (harvestedSet && harvestedSet.has(seedKey)) {
            const st3 = _stage(seedKey, kind, null);
            if (st3 !== 'mature') continue;
          }
          const mh = RESOURCE_HP_TABLE[kind] || 1;
          result.push({ id: `s_${seedKey}`, seedKey, isSeed: true, x, y, type: kind, hp: mh, maxHp: mh });
        }
      }
    }
  }
  // ★★[T408 2026-09-26] **개체는 제 땅에만.** 존의 마지막 청크는 존 밖으로 삐져나간다
  //   (한반도 동쪽 마지막 청크 69,632~70,656 · 존 폭 70,016) — 그리고 숲 격자는 그 너머 **남의 땅에**
  //   나무를 낳았다(실측: 한반도 → 닛폰 1,610그루 · 최대 +720px · 중원북 → 한반도 한 자리 148그루).
  //   그 칸은 이웃 존이 **두 목록 모두로**(T408 경계 접합) 스스로 답한다 — 여기서 또 낳으면 두 존이
  //   같은 칸에 나무를 둘 세우고, 이웃 서버가 없으면 숲이 **청크 선**에서 반듯하게 끊긴다.
  //   ⇒ 값을 만드는 줄은 하나도 안 바꾸고 **내보내기만** 거른다(id 순번이 그대로라 안쪽 청크는 비트 동일).
  //   (경계 접합과 한 규칙의 두 쪽이다 — 땅은 합으로 보고, 개체는 그 칸을 가진 존만 낳는다.)
  {
    const Z = _zoneMeta(zoneId);
    if (Z && Z.zoneWidth) {
      const W = Z.zoneWidth, H = Z.zoneHeight;
      let k = 0;
      for (let i = 0; i < result.length; i++) { const e = result[i]; if (e.x >= 0 && e.y >= 0 && e.x < W && e.y < H) result[k++] = e; }
      result.length = k;
    }
  }
  return result;
}

// ══ ★★[T301 2026-09-19] 관측자 무관 자원 색인 — `resourceAt` ═════════════════
//
// ★왜 [지시 T301 · `설계/설계_생산_실체.md` §2-ⓗ · T284 회부 ①]
//   존의 나무·바위·광맥은 **청크가 켜질 때** 생긴다. 그래서 관측자에 따라 있다 없다 하고,
//   전투가 그걸 읽으면 결정성이 깨진다(T284 ①). 관측자 없는 마을의 나무꾼·광부도
//   **실제 나무·광맥**에 가야 한다(새 캐논 "생산은 행위다"). 둘 다 같은 것을 요구한다 —
//   **청크 없이 셀을 물으면 그 자리에 무엇이 있는지 답하는 함수.**
//
// ★사본 0. 이 함수는 자원을 **하나도 안 놓는다** — 위 `generateChunkResources` 를
//   `onlyCell` 로 부를 뿐이다. 그래서 색인과 청크는 **같은 코드**이고, 갈릴 수가 없다.
//   (T251 이 가르쳐 준 것: 같은 것을 두 벌 적으면 언젠가 두 세계가 된다.)
//
// ★변경분은 **안 본다.** 베인 나무·캔 광맥 같은 변경분의 정본은 따로 있다:
//     · 살아 있는 개체 : `zone.js` 의 `qtResources`(활성 청크)
//     · 벤 자리·그루터기 : `harvestedSeeds`(그 존의 수확 장부) — 넘겨 주면 재생 단계까지 반영한다
//     · 플레이어가 심은 것 : DB 행
//   이 함수는 **"원래 무엇이었나"** 를 답한다. 부르는 쪽이 변경분을 덮어쓴다(보고 §0ⓐ 규칙 표).
//
// @param zoneId  존 id
// @param cellX   셀 x (32px 격자 — `isTerrainBlockedLocal` 등과 같은 좌표계)
// @param cellY   셀 y
// @param opts    { biome, chunkSize, harvestedSet, gameDay } — 전부 선택.
//                `harvestedSet` 을 주면 벤 자리·재생 단계가 청크와 **같은 답**으로 난다.
// @returns       그 셀의 개체 배열(생성 순서 그대로 · 없으면 빈 배열)
function resourcesAtCell(zoneId, cellX, cellY, opts) {
  const o = opts || {};
  const cs = o.chunkSize || CHUNK_SIZE;
  const biome = o.biome || _zoneBiome(zoneId);
  const q = cellChunksOf(cellX, cellY, cs);
  const out = [];
  for (let i = 0; i < q.length; i += 2) {
    const got = generateChunkResources(zoneId, biome, q[i], q[i + 1], cs, o.harvestedSet, o.gameDay,
      { cx: cellX | 0, cy: cellY | 0 });
    for (const e of got) out.push(e);
  }
  return out;
}
// ★★[T301 · 하네스가 잡은 것] 청크는 **자기 밖에도 낳는다.** 숲 그리드의 마지막 격자점이
//   지터(`j1 * SP`)로 청크 경계를 넘는다 — 실측: 청크 (0,0) 이 `ft1020_0` 을 x=1032.5 에 낳는다
//   (그 자리는 청크 (1,0) 의 셀 32 다). 그래서 목표 셀의 청크만 물으면 **그 나무를 놓친다**
//   (`test-resource-index ⓐ` 가 숲 청크 100개에서 1,328셀을 잡았다 — 논증이 아니라 전수가 잡았다).
//   ⇒ 넘어올 수 있는 이웃 청크까지 묻는다. 넘침의 상한은 격자 간격의 최댓값 `FOREST_SP_MAX` 다
//     (값은 이 파일의 정본 상수 — 자가 새로 적는 수 0).
// ★★[T440 2026-09-27] 그 목록(**차례까지**)을 함수 하나로 뺐다 — `resourcesAtCell` 과 존의 청크 판 캐시
//   (`zone.js _ringCache` · 셀마다 색인을 다시 낳지 않고 청크를 한 판 낳아 셀로 나눈다)가 **같은 목록·같은 차례**로
//   청크를 모은다 ⇒ 두 길의 답이 개체 차례까지 같다(판정을 두 벌 적지 않는다 · 사본 0).
// @returns [qx0, qy0, qx1, qy1, …] — `dy` 바깥 · `dx` 안쪽 차례(종전 두 겹 루프 그대로)
function cellChunksOf(cellX, cellY, chunkSize) {
  const cs = chunkSize || CHUNK_SIZE;
  const px = (cellX | 0) * 32, py = (cellY | 0) * 32;
  const ccx = Math.floor(px / cs), ccy = Math.floor(py / cs);
  const OV = FOREST_SP_MAX;
  const out = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const qx = ccx + dx, qy = ccy + dy;
      if (qx < 0 || qy < 0) continue;
      // 그 청크가 이 셀에 닿을 수 있나 — 청크 상자를 넘침만큼 부풀려 셀과 겹치는지 본다
      const bx0 = qx * cs, by0 = qy * cs;
      if (px + 31 < bx0 - OV || px > bx0 + cs - 1 + OV) continue;
      if (py + 31 < by0 - OV || py > by0 + cs - 1 + OV) continue;
      out.push(qx, qy);
    }
  }
  return out;
}

// 한 칸에 여럿이 설 수 있다(숲 그리드는 간격이 셀보다 작을 수 있다). 하나만 묻는 쪽을 위한 얇은 껍데기 —
// **생성 순서의 첫 개체**를 돌려준다(결정적). 여럿이 필요하면 `resourcesAtCell` 을 써라.
function resourceAt(zoneId, cellX, cellY, opts) {
  const a = resourcesAtCell(zoneId, cellX, cellY, opts);
  return a.length ? a[0] : null;
}

// ══ ★★[T317 2026-09-19] 넘친 개체를 **세계의 것**으로 ═════════════════════════
//
// ★왜 [지시 T317 · T309 §0ⓐ]
//   청크는 자기 밖에도 낳는다 — 숲 그리드의 마지막 격자점이 지터(`j1 × SP`)로 경계를 넘는다.
//   실측(T309): 청크 400개 · 개체 12,461 중 **933개(7.49%)가 제 청크 밖**이고 **전부 나무**다.
//   그런데 이웃 청크는 그 나무를 **스스로 안 낳는다(162/162)** — 그래서 낳은 청크가 꺼지면 사라지고,
//   이웃만 켜져 있으면 처음부터 없다. **세계가 관측자에 따라 달라진다**(캐논 위반 · T284 ①).
//
// ★넘침은 **동·남·동남쪽으로만** 간다. 격자점 x 는 `cx*cs + gx + j1*SP`(gx ≥ 0 · j1 ≥ 0)라
//   **절대 `cx*cs` 보다 작아질 수 없다** — 서·북으로는 못 넘는다(T309 실측도 서 0 · 북 0).
//   ⇒ 청크 C 로 넘쳐 들어올 수 있는 이웃은 **서·북·서북 셋뿐**이다.
//
// ★사본 0 — 자원은 여전히 `generateChunkResources` 만 낳는다. 이 함수는 **거르기만** 한다.
function overflowInto(zoneId, biome, cx, cy, chunkSize, harvestedSet, gameDay) {
  const out = [];
  for (const [dx, dy] of [[-1, 0], [0, -1], [-1, -1]]) {
    const qx = cx + dx, qy = cy + dy;
    if (qx < 0 || qy < 0) continue;
    // ★[T317] 이웃을 통째로 낳지 않는다 — **이 청크 상자**만 묻는다(`onlyCell` 의 상자 꼴).
    //   숲 그리드의 격자점 창이 그만큼 좁아져 숲 청크에서 특히 싸다(보고 §부하).
    const box = { x0: cx * chunkSize, y0: cy * chunkSize, x1: (cx + 1) * chunkSize, y1: (cy + 1) * chunkSize };
    const list = generateChunkResources(zoneId, biome, qx, qy, chunkSize, harvestedSet, gameDay, box);
    for (let i = 0; i < list.length; i++) out.push(list[i]);
  }
  return out;
}

// ★[T317 ②] 그 개체를 **낳은 청크** — 제거 기준이다(`zone.js deactivateChunk`).
//   씨앗 키의 꼴은 이 파일이 정한다(`${cx}_${cy}_${n}` · `_met` · `_ft<gx>_<gy>` · 군락 `gv<gi>_<i>`).
//   그래서 **푸는 것도 이 파일이 한다** — 부르는 쪽이 문자열을 쪼개면 그게 사본이고, 꼴이 바뀌면 조용히 어긋난다.
//   ⚠군락(`gv…`)은 `chunk.js:554` 가드가 **제 청크에서만** 낳게 하므로 낳은 청크 = 든 청크다.
function seedGenChunkOf(seedKey, x, y, chunkSize) {
  const cs = chunkSize || CHUNK_SIZE;
  const fallback = { cx: Math.floor(x / cs), cy: Math.floor(y / cs) };
  if (typeof seedKey !== 'string' || seedKey.charCodeAt(0) === 103 /* 'g' — 군락 */) return fallback;
  const i = seedKey.indexOf('_'); if (i <= 0) return fallback;
  const j = seedKey.indexOf('_', i + 1); if (j <= i) return fallback;
  const a = +seedKey.slice(0, i), b = +seedKey.slice(i + 1, j);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return fallback;
  return { cx: a, cy: b };
}

// ★★[T301 ②] 전쟁이 쓸 **나무 차단 술어** — `_warWorld.blocked/losBlocked/coverAt` 의 나무 몫.
//   전쟁은 셀로 묻는다(`villages.js` 어댑터 좌표 = 존 셀). 그래서 셀 하나에 "서 있는 나무"가 있나만 답한다.
//   ⚠**그루터기·묘목은 안 막는다** — 벤 자리는 지나갈 수 있다(`RESOURCE_HP_TABLE` 이 그렇게 갈라 둔다).
//   ⚠변경분 규칙(§0ⓐ)은 부르는 쪽 몫이다: 활성 청크가 있으면 `qtResources` 가 정본이고,
//     `harvestedSet` 을 넘기면 벤 자리·재생 단계까지 이 함수가 청크와 같은 답을 낸다.
//   ★값은 하나도 안 짓는다 — `resourcesAtCell` 이 낸 개체의 `type` 을 볼 뿐이다.
function treeBlockerAt(zoneId, cellX, cellY, opts) {
  const a = resourcesAtCell(zoneId, cellX, cellY, opts);
  for (let i = 0; i < a.length; i++) if (a[i].type === 'tree') return a[i];
  return null;
}

// 존의 biome — `zone-config` 정본에서 읽는다(값을 이 파일에 안 적는다).
let _ZC = null;
function _zoneMeta(zoneId) {   // ★[T408] 존 크기 — `_zoneBiome` 과 같은 문(zone-config 한 번)
  if (!_ZC) { try { _ZC = require('./zone-config'); } catch (e) { _ZC = { ZONES: {} }; } }
  return (_ZC.ZONES || {})[zoneId] || null;
}
function _zoneBiome(zoneId) {
  if (!_ZC) { try { _ZC = require('./zone-config'); } catch (e) { _ZC = { ZONES: {} }; } }
  const z = (_ZC.ZONES || {})[zoneId];
  return (z && z.biome) || 'forest';
}

// === Phase 14.46-a: 마을 자동 생성 ===
// biome별 음절 표를 조합해서 마을 이름 + 위치를 zone당 N개 결정.
// 시드 기반이라 zone마다 같은 입력 → 같은 출력 (재시작해도 동일).

const VILLAGE_NAME_TABLES = {
  // 각 biome마다 "어울리는" 음절을 골라 마을 이름 생성 (2~3 음절)
  forest:      { syl1: ['그린','우드','릴','파인','오크','애쉬','글렌','벨','로지','케른'],     syl2: ['데일','우드','글로','홀로','부르크','보로','베일','셰어','크로프트',''] },
  taiga:       { syl1: ['스나','코트','이르','콜드','노보','한스','우슈','피요르','오스','코페'], syl2: ['스크','후스','뷔크','달','네스','보르그','쇠르','베르겐','블린','홀름'] },
  tundra:      { syl1: ['이글','얀','베르호','노렐','이르쿠','마가단','워르쿠','노릴','수르구','얌부'], syl2: ['스크','곤','버그','드','단','이','네츠','얀',''] },
  plains:      { syl1: ['그래스','월드','선','크라이','롤링','오크','휘트','메도우','매든','애머'],   syl2: ['랜드','필드','데일','뷰','크릭','로지','튼','보로','버그',''] },
  desert:      { syl1: ['오아','사르','두니','카이','타브','메르사','파르','오르','시르','자그'],   syl2: ['시스','로','만','라','즈','쿠','와','루','벤','시'] },
  jungle:      { syl1: ['마노','이파','우루','카주','시바','일라','쿠르','벤투','파라','만나'],     syl2: ['스','쿠','마','로','이','우스','우','네','라','시'] },
  savanna:     { syl1: ['크루','나로','음바','잘란','오트','다카','케리','루카','드라','사부'],     syl2: ['거','베','네','로','자','시','와','우','크',''] },
  archipelago: { syl1: ['발리','자카','부키','마닐','수마','셀레','보르네','루손','쿠팡','데보'],   syl2: ['타라','스타','노','반','뜨라','베스','우','이','파',''] },
  mountain:    { syl1: ['카토','노라','히마','마트','타카','지옹','이즈','후지','쿠라','네코'],     syl2: ['야마','사키','다','노','자','이','쿠','네','마','로'] },
  ocean:       { syl1: [], syl2: [] }, // 해양은 마을 없음
};

function makeVillageName(biome, rand) {
  const t = VILLAGE_NAME_TABLES[biome] || VILLAGE_NAME_TABLES.forest;
  if (!t.syl1.length) return null;
  const s1 = t.syl1[Math.floor(rand * t.syl1.length) % t.syl1.length];
  const r2 = (rand * 7919) % 1;
  const s2 = t.syl2[Math.floor(r2 * t.syl2.length) % t.syl2.length];
  return (s1 + s2).trim();
}

// 마을 좌표 — zone 안 골고루. 빙하 띠는 피함 (y < 800 또는 y > zoneHeight-800).
// margin 안 쪽으로 마을 spawn.
function generateVillagesForZone(zone) {
  const villages = [];
  if (zone.isOcean) return villages;
  if (!zone.villageCount || zone.villageCount <= 0) return villages;
  // Phase 5-C: terrain 활용 — 마을 type 결정 (riverside/mountain/plain)
  let terrain = null;
  try { terrain = require('./terrain'); } catch {}
  const seed = zone.villageSeed || 1;
  const margin = 600;
  const safeTop = 900;
  const safeBot = zone.zoneHeight - 900;
  const usedNames = new Set();
  // 마을 type 결정 helper — 좌표 주변 검사
  function decideVillageType(x, y) {
    if (!terrain) return 'plain';
    // 강·호수 200px 내 — riverside (어업·교역 핵심)
    const D = 220;
    if (terrain.isWaterCellLocal(zone.id, x - D, y) ||
        terrain.isWaterCellLocal(zone.id, x + D, y) ||
        terrain.isWaterCellLocal(zone.id, x, y - D) ||
        terrain.isWaterCellLocal(zone.id, x, y + D)) return 'riverside';
    // 산 — stoneMultiplier > 2.0 (광맥·채석)
    if (terrain.getStoneMultiplier(zone.id, x, y) > 2.0) return 'mountain';
    // 광맥 cluster 위 — mining 마을
    if (terrain.isMajorOreAt ? terrain.isMajorOreAt(zone.id, x, y) : terrain.isOreClusterAt(zone.id, x, y)) return 'mining';   // ★자잘 광맥으로는 광산 마을이 생기지 않는다(플레이어 전용)
    // 깊은 숲 — forest 마을 (사냥·임업)
    if (terrain.getForestMultiplier(zone.id, x, y) > 2.0) return 'forest';
    return 'plain';
  }
  // 마을 위치 시도 — 강 옆 선호 (50% 이상이 riverside 되도록 시도)
  for (let i = 0; i < zone.villageCount; i++) {
    let name = null;
    for (let attempt = 0; attempt < 10; attempt++) {
      const rn = seedRand(zone.displayName || 'z', seed + i, attempt, 0);
      const candidate = makeVillageName(zone.biome, rn);
      if (candidate && !usedNames.has(candidate)) { name = candidate; break; }
    }
    if (!name) name = `${zone.biome[0]}-${i}`;
    usedNames.add(name);
    // 후보 좌표 5번 시도 — 강 옆이거나 산 옆이면 즉시 채택. 아니면 마지막 후보.
    let bestX = 0, bestY = 0, bestType = 'plain';
    for (let attempt = 0; attempt < 5; attempt++) {
      const rx = seedRand(zone.displayName || 'z', seed + i, 1, attempt);
      const ry = seedRand(zone.displayName || 'z', seed + i, 2, attempt);
      const x = margin + rx * (zone.zoneWidth - margin * 2);
      let y = safeTop + ry * (safeBot - safeTop);
      if (y < safeTop) y = safeTop;
      if (y > safeBot) y = safeBot;
      const type = decideVillageType(x, y);
      // riverside·mining 발견 시 즉시 채택 (가장 가치 있음)
      if (type === 'riverside' || type === 'mining') {
        bestX = x; bestY = y; bestType = type; break;
      }
      // mountain·forest는 후보로 저장, plain은 마지막 옵션
      if (attempt === 0 || (bestType === 'plain' && type !== 'plain')) {
        bestX = x; bestY = y; bestType = type;
      }
    }
    villages.push({ name, x: bestX, y: bestY, type: bestType });
  }
  return villages;
}

// === Phase 14.46-b-mini: 해안선 (Coastline water tiles) ===
// 육지 zone의 가장자리 중 ocean 인접 부분에 물 타일 strip을 organic noise로 생성.
// ocean zone은 전체가 물 (별도 처리, 이 함수에선 빈 set 반환).
// Korea↔Japan 같은 직접 land 인접은 자동으로 land (그 변엔 ocean이 없으니 water tile 0).
// Phase 5-3: zone 100배 확장에 비례. ×10.
const COASTLINE_BASE = 6000;   // 기본 해안선 폭 (px) — 평균 깊이
const COASTLINE_NOISE = 5000;  // 굴곡 변동량 (px, ±) — 중심정렬: 깊이 1000~11000

// === 2D 월드좌표 value noise ===
//   변별(W/E/N/S) 1D 노이즈는 해안이 방향을 바꾸거나 바다배치가 달라지는 지점에서 시드가 달라져
//   존 경계/꼭짓점에 솔기가 생김. 대신 "가장 가까운 바다점"의 월드좌표로 2D 연속노이즈를 샘플하면
//   어느 방향의 해안이든, 존을 넘어가든 깊이가 매끈하게 이어진다.
function _coastHash2(ix, iy, oct) {
  let h = 5381;
  h = ((h * 33) ^ ix) >>> 0;
  h = ((h * 33) ^ iy) >>> 0;
  h = ((h * 33) ^ oct) >>> 0;
  return (((h * 9301 + 49297) >>> 0) % 1000) / 1000;
}
function _vnoise2(x, y, step, oct) {
  const gx = x / step, gy = y / step;
  const ix = Math.floor(gx), iy = Math.floor(gy);
  const fx = gx - ix, fy = gy - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); // smoothstep
  const n00 = _coastHash2(ix, iy, oct),     n10 = _coastHash2(ix + 1, iy, oct);
  const n01 = _coastHash2(ix, iy + 1, oct), n11 = _coastHash2(ix + 1, iy + 1, oct);
  const a = n00 * (1 - ux) + n10 * ux, b = n01 * (1 - ux) + n11 * ux;
  return a * (1 - uy) + b * uy;
}
// fBm: 큰 만(灣) + 중간 굴곡 + 잔 들쭉날쭉. step는 월드 px. 반환 0~1.
function _coastFbm2D(x, y) {
  return _vnoise2(x, y, 3200, 1) * 0.50
       + _vnoise2(x, y, 960,  2) * 0.32
       + _vnoise2(x, y, 320,  3) * 0.18;
}
// 중심정렬 -1~1 (육지 곶 ↔ 바다 만)
function _coastSmoothNoise2D(x, y) { return (_coastFbm2D(x, y) - 0.5) * 2; }

// ★[T591 2026-10-03 · 식] 존별 띠 깊이 배수 `zone.coastBandK` — 아래 `generateCoastlineWaterTiles` 의 T591 주석이 정본 설명.
//   ★[T588 추신2 2026-10-03] 식을 함수 한 자리로 뺐다(연산·차례 그대로 — 존 안 칸은 종전과 비트 동일) — 손잡이 `T588_COAST` 켬 길
//   (`public/coast-shape.js`)도 이 함수를 받아 **같은 배수 위에** 구간 성격을 얹는다(사본 0 · 클라 `00-const.js` 는 T591 미러 그대로).
function _coastBandKOf(zone) { return (typeof zone.coastBandK === 'number' && zone.coastBandK > 0 && zone.coastBandK !== 1) ? zone.coastBandK : 1; }
function _coastInOcean(oceanRects, x, y) { for (let oi = 0; oi < oceanRects.length; oi++) { const O = oceanRects[oi]; if (x >= O.x0 && x < O.x1 && y >= O.y0 && y < O.y1) return true; } return false; }
// 뭍 이웃 변 비탈 r ∈ [0, 1] — 그 존의 뭍 이웃 변(바로 바깥 점이 바다 사각에 안 드는 변)에서 0 · 거리 maxDist 이상이면 1(선형) ·
//   뭍 이웃 변이 없으면 1. 배수(T591)와 평행이동(T604 추신2)이 **같은 비탈**을 쓴다 — 이웃 뭍 존과의 경계에서 둘 다 0 몫이라 솔기 계단 0.
function _coastLandRamp(zone, ax, ay, oceanRects, maxDist) {
  const zx0 = zone.worldOffsetX, zy0 = zone.worldOffsetY, zx1 = zx0 + zone.zoneWidth, zy1 = zy0 + zone.zoneHeight;
  let d = Infinity;
  if (!_coastInOcean(oceanRects, zx0 - 1, ay)) d = Math.min(d, ax - zx0);
  if (!_coastInOcean(oceanRects, zx1 + 1, ay)) d = Math.min(d, zx1 - ax);
  if (!_coastInOcean(oceanRects, ax, zy0 - 1)) d = Math.min(d, ay - zy0);
  if (!_coastInOcean(oceanRects, ax, zy1 + 1)) d = Math.min(d, zy1 - ay);
  return Math.min(1, d / maxDist);
}
// 셀 자리 (ax, ay) 의 배수 — 비탈 0 에서 1 · 비탈 1 에서 bandK
function _coastBandKAt(zone, bandK, ax, ay, oceanRects, maxDist) {
  if (bandK === 1) return 1;
  return 1 + (bandK - 1) * _coastLandRamp(zone, ax, ay, oceanRects, maxDist);
}
// ★[T604 추신2 2026-10-03] 존별 **해안 평행이동** `zone.coastShift`(셀 · 기본 0 = 종전 바이트) — 띠 깊이에서 그만큼(px = 셀 × 칸 크기)
//   빼고 0 아래는 0(재민 10-03 "해안선을 조금 남쪽으로"). 뭍 이웃 변에서는 같은 비탈 함수로 0 까지 — ★[T637] 비탈 길이 = 띠 평균 깊이
//   `COASTLINE_BASE`(종전 = 이동 그 값 · 45° 꺾임이 계단처럼 보였다): 경계에서 0 · 187.5셀 들어가면 다 이동(이웃 존 띠와 계단 0 · 존 몸통은 꼭 그만큼).
//   켬(`T588_COAST` a·b) 길이 이 함수 하나로 뺀다(생성기 `opts.bandShift` · 사본 0 · 클라 `00-const.js` 미러 · ★추신3 — 끔은 안 먹는다).
//   ★[T604 추신3 2026-10-03] **경계 앞 바다 지킴** — 이동은 바다 존 경계 앞 바다를 핸드오프 겹침 띠 폭(`HANDOFF_COMMIT` — 정본 zone-config · 8셀)보다
//   얇게 만들지 않는다(그 열은 8셀에서 멈춘다 · 재민 10-03) — 식은 `public/coast-shape.js shiftDepth` 한 자리 · 폭은 zone-config 값을 넘긴다(박힌 수 0).
//   ★끔(`T588_COAST=0`)은 이동을 안 먹는다 — 끔 = 지금 바이트(되돌림 한 손잡이 · 추신3 카드) ⇒ 이동은 켬 길(생성기)에서만 · 아래 지금 식 줄은 main 그대로.
function _coastShiftOf(zone) { return (typeof zone.coastShift === 'number' && zone.coastShift > 0) ? zone.coastShift : 0; }
function _coastShiftAt(zone, shiftCells, ax, ay, oceanRects, maxDist, tileSize) {
  if (shiftCells === 0) return 0;
  const S = shiftCells * tileSize;
  // ★[T637 2026-10-04 · 재민 "한반도-닛폰 해안선은 불연속"] **잇는 폭 = `COASTLINE_BASE`**(띠의 평균 깊이 6,000px = 187.5셀 · 새 수 0) —
  //   종전 잇는 폭 = 이동 그 값(90셀 → 45° 비탈)이라 경계 앞 90셀 안에서 해안이 80셀 가까이 꺾여 계단처럼 보였다. 띠 깊이 자 안에서 풀면
  //   기울기 90/187.5 ≈ 0.48 — 경계 열에서 0(이웃 존 띠와 그대로 이음) · 187.5셀 들어가면 다 이동. 8셀(HANDOFF_COMMIT)은 더 가파르고, 이동 값은 지금 그 꺾임이다.
  return S * _coastLandRamp(zone, ax, ay, oceanRects, COASTLINE_BASE);   // = S × min(1, 뭍 이웃 변까지 거리 ÷ 띠 평균 깊이) · maxDist 는 안 쓴다
}

// zone: { id, isOcean, worldOffsetX, worldOffsetY, zoneWidth, zoneHeight }
// tileSize: pixels per tile (보통 32)
// findZoneAtFn: (absX, absY) => zone-like object with .isOcean
// returns Set of "tx_ty" keys (local tile coords)
function generateCoastlineWaterTiles(zone, tileSize, findZoneAtFn, oceanRects) {
  const waterTiles = new Set();
  if (zone.isOcean) return waterTiles; // ocean zone은 전체 물 — 별도 처리
  if (!oceanRects || !oceanRects.length) return waterTiles;
  // ★★[T588 2026-10-03] 해안 **구간 성격** — 손잡이 `T588_COAST`(★T604 추신3 기본 b · `0` = 아래 지금 식 바이트 그대로).
  //   켬이면 구간 표(굴곡 차원 D · 굴곡 진폭 · 깊이 · 섬 — T589 고증 수)를 읽는 2차원 등고선 생성기가 깎는다:
  //   `public/coast-shape.js`(서버·클라 공용 1부 — 클라 `00-const.js` 도 같은 파일을 부른다 · 사본 0).
  //   지금 식은 그 생성기에 **함수로 넘긴다**(구간 밖 · 구간 끝 섞임 몫) — 아래 깊이 한 줄과 같은 식 · 같은 연산 차례.
  //   존 사각·띠 배수는 zone-config 에서(박힌 수 0) · 구간 표가 비면 켬도 지금 바이트(하네스 `test-coast-shape`).
  //   값: `a` 진폭 = 지금 식 진폭 · `b`(= `1` = 없음 — ★T604 추신3 재민 10-03 기본 b) 구간 D(고증)를 게임 자로 맞춘 진폭 · `0` = 지금 식(되돌림).
  //   ★[T588 추신2] T591 띠 배수 **위에** 얹는다 — 배수 함수(`_coastBandKAt` · 아래 지금 식과 같은 함수)를 넘기면 생성기가
  //     셀을 품은 존의 배수를 깊이 전체(지금 식 몫 · 구간 몫)에 곱한다(지금 식이 깊이 전체에 곱하듯) ⇒ 켬 + 빈 표 = 끔(배수 존 포함).
  const _t588 = process.env.T588_COAST;
  if (_t588 !== '0') {   // ★T604 추신3 — 기본 켬(b) · `0` 만 지금 식
    if (!_ZC) { try { _ZC = require('./zone-config'); } catch (e) { _ZC = { ZONES: {} }; } }
    const _mx = COASTLINE_BASE + COASTLINE_NOISE;
    return require('../public/coast-shape.js').generate(zone, tileSize, oceanRects, _ZC.ZONES || {}, COASTLINE_BASE, COASTLINE_NOISE,
      (bnx, bny) => COASTLINE_BASE + _coastSmoothNoise2D(bnx, bny) * COASTLINE_NOISE,
      { variant: _t588 === 'a' ? 'a' : 'b', bandK: (z, ax, ay) => _coastBandKAt(z, _coastBandKOf(z), ax, ay, oceanRects, _mx),
        bandShift: (z, ax, ay) => _coastShiftAt(z, _coastShiftOf(z), ax, ay, oceanRects, _mx, tileSize),   // ★T604 추신2 평행이동(같은 함수)
        keepPx: _ZC.HANDOFF_COMMIT });   // ★T604 추신3 경계 앞 바다 지킴 폭 = 핸드오프 겹침 띠(zone-config 정본 · 박힌 수 0)
  }
  // Phase 5-1 fix: inland water (강·호수)는 zone start 시 pre-compute 안 함.
  //   PZ급 zone에서 수백만 cell × 검사 = 수십 초 → healthcheck timeout.
  //   대신 isWaterTileLocal 동적 호출 시 terrain.isWaterCellLocal로 검사 (콜라이더용).
  //   클라 시각도 isWaterAtAbs에서 동적으로.

  const cols = Math.ceil(zone.zoneWidth / tileSize);
  const rows = Math.ceil(zone.zoneHeight / tileSize);
  const maxDist = COASTLINE_BASE + COASTLINE_NOISE;
  const maxDist2 = maxDist * maxDist;
  // ★[T591 2026-10-03] **존별 띠 깊이 배수** `zone.coastBandK`(기본 1 = 종전 식 그대로 · 다른 존 바이트 동일).
  //   띠는 전 존 공통 상수(6000 ± 5000 px)라 좁은 존일수록 칸의 큰 몫을 먹는다(닛폰 16% · 한반도 4.4%). 배수는 그 몫을
  //   한반도와 같게 맞춘 유도값이다(zone-config 주석). ⚠뭍 이웃 존과 맞닿은 변(닛폰 서 = 한반도 · 북 = 베링)에서는 배수가 1 로
  //   돌아간다 — 거리 0 에서 1, 띠 최대 깊이(maxDist) 이상이면 배수 그대로(선형). 이웃 존의 띠(배수 1)와 경계에서 깊이가 같아야 솔기가 안 생긴다.
  //   뭍 이웃 판정은 `oceanRects` 로만 한다(변 바로 바깥 점이 바다 사각에 안 들면 뭍) — `findZoneAtFn` 을 안 넘기는 호출부(villages)와 같은 답.
  //   ★[T588 추신2] 식은 위 `_coastBandKAt` 한 자리(같은 연산 · 같은 차례 — 비트 동일).
  const _bandK = _coastBandKOf(zone);   // ★[T604 추신3] 이 줄(끔)은 평행이동을 안 먹는다 — 끔 = 지금 바이트

  for (let ty = 0; ty < rows; ty++) {
    const absY = zone.worldOffsetY + ty * tileSize;
    const wty = Math.floor(absY / tileSize);   // 월드 타일좌표(세로)
    const distN = ty * tileSize;
    const distS = (rows - 1 - ty) * tileSize;
    for (let tx = 0; tx < cols; tx++) {
      const absX = zone.worldOffsetX + tx * tileSize;
      const wtx = Math.floor(absX / tileSize);   // 월드 타일좌표(가로)
      const distW = tx * tileSize;
      const distE = (cols - 1 - tx) * tileSize;

      // 변 근처가 아니면 skip (해안선은 가장자리 근처에만)
      if (Math.min(distW, distE, distN, distS) > maxDist) continue;

      // === 가장 가까운 바다점 (변 + 꼭짓점 모두) ===
      const ax = absX + tileSize / 2, ay = absY + tileSize / 2;
      let bd2 = maxDist2, bnx = 0, bny = 0, hit = false;
      for (let oi = 0; oi < oceanRects.length; oi++) {
        const O = oceanRects[oi];
        const nx = ax < O.x0 ? O.x0 : (ax > O.x1 ? O.x1 : ax);
        const ny = ay < O.y0 ? O.y0 : (ay > O.y1 ? O.y1 : ay);
        const dx = ax - nx, dy = ay - ny, d2 = dx * dx + dy * dy;
        if (d2 < bd2) { bd2 = d2; bnx = nx; bny = ny; hit = true; }
      }
      if (!hit) continue;
      const dist = Math.sqrt(bd2);
      // 깊이 노이즈를 "가장 가까운 바다 경계점(bnx,bny)" 월드좌표에서 샘플 → 변·꼭짓점·존경계 솔기 없음.
      const depth = COASTLINE_BASE + _coastSmoothNoise2D(bnx, bny) * COASTLINE_NOISE;
      const _k = _coastBandKAt(zone, _bandK, ax, ay, oceanRects, maxDist);
      if (dist < depth * _k) waterTiles.add(`${tx}_${ty}`);
    }
  }
  return waterTiles;
}

// ★[T108 2026-09-05] `RESOURCE_HP_TABLE` 을 **내준다** — `zone.js` 가 같은 표를 한 벌 더
//   들고 있었고(운석이 빠져 3대에 깨졌다 · T90 회부), 그걸 지우려면 정본이 나가야 한다.
module.exports = { Chunk, ChunkManager, CHUNK_SIZE, bver, BV_ON: _BV_ON, generateChunkResources, resourceAt, resourcesAtCell, cellChunksOf, treeBlockerAt, overflowInto, seedGenChunkOf, regrowStageOf, REGROW, GROVE, WILD, WILD_HAB, _wildClass, FORAGE_RING, forageKinds, seedRand, forestSpacing, forestTreesPerCell, forestTreesPerCellMean, oreNodesPerCell, scatterTreesPerCell, treeShareOf, scatterRocksPerCell, rockShareOf, FOREST_MIN_COV, RESOURCES_PER_CHUNK, generateVillagesForZone, makeVillageName, generateCoastlineWaterTiles, RESOURCE_HP_TABLE, GROVE_KINDS, WILD_SEASON_OF, t2222GreensRegrowD: _t2222GreensRegrowD };
