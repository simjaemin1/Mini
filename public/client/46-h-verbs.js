// @@split-added:46-h-verbs — H — 커서 밑을 고르는 함수 하나(`pickAt`) + 대상 위 동사 메뉴 (T68)
//
// ★★왜 이 파일이 생겼나 [재민 확정 2026-09-03 · 캐논 §2]
//   *"먹이기도 지금 무슨 명령어인 것처럼 되어 있는데 — 누군가 와서 죽은 사람한테 우클릭 누르면
//     메뉴가 나타나면서 먹이기 또는 업기가 있어야지."*
//   동사는 **명령어가 아니라 대상 위에 뜬다**. 그러자면 먼저 "커서 밑에 무엇이 있나"를
//   아는 함수가 하나 있어야 한다 — 그게 `pickAt` 이고, 종전엔 좌클릭 핸들러 안에
//   **줄줄이 늘어선 사슬**로만 있었다(30-n-net 의 click 리스너 안).
//
// ★이 파일이 안 하는 것: 새 게임 동사 0. 메뉴가 보내는 것은 **종전 그대로의 메시지**다
//   (`pickup_item` · `rescue_request` · `hut_advance` … 그리고 새 타입 하나 `verb`).

  // ── pickAt — 커서 밑에 무엇이 있나 ─────────────────────────────────────────
  //   ★★**좌클릭 사슬을 그대로 옮긴 것이다.** 순서도 반경도 한 비트도 안 바꿨다:
  //     ① 바닥 물건 ±14px  ② 터·시설(움집터 ±48/±40 · 그 밖 ±34)  ③ 상자·곳간 ±20px
  //     셋 다 **AABB**(반경이 아니라 네모)다 — 종전 코드가 `Math.abs(dx) <= r` 였다.
  //     존 순회 순서(`conns.values()`)와 "첫 히트에서 멈춤"도 그대로다.
  //   ⚠**거리 게이트는 여기 없다.** 종전 코드에서 "너무 멀다" 는 대상을 고른 **뒤** 검사해
  //     **다음 갈래로 안 넘어가고 알림만 내고 끝났다**. 그 판단은 부르는 쪽에 남긴다 —
  //     여기로 옮기면 멀리 있는 상자가 "안 골라진 것"이 되어 사슬이 뒤로 흐른다(행동 변경).
  //   ⓪ 사람은 **좌클릭 사슬에 없다**(종전 R 키가 `findNearestDownedGuildmate` 로 골랐다).
  //     그래서 기본은 끈 채로 두고 `{ players: true }` 일 때만 본다 — 우클릭만 켠다.
  // 누가 누구를 업고 있나 — 서버 `player_down_state` 가 이미 `carriedBy` 를 실어 보낸다(종전).
  //   클라가 그걸 버리고 있어서 메뉴가 "업기"와 "내려놓기"를 못 갈랐다. 새 서버 칸 0 · 새 메시지 0.
  const _carriedBy = new Map();
  function onCarryState(pid, by) { if (by) _carriedBy.set(pid, by); else _carriedBy.delete(pid); }

  const PICK_PLAYER_HALF = 18;   // 사람 판정 네모의 반변(px). 바닥 물건 14 와 상자 20 사이 — 발밑 그림자~어깨.
  // 자연물 네모는 **그 자연물의 크기를 따라간다**(`r.r` = 나무 4~20 · 렌더가 쓰는 그 값).
  //   작은 덤불이 안 눌리고 큰 나무가 좁게 눌리는 걸 막는다. 바닥 16 · 천장 28(상자 20 언저리).
  const _PICK_TALL = { beehive: 40 };   // ★[T2217 덧] 그림 높이(화면 px) — 40-r2-sprites `NATURE_BASE_W.hive` 20 × 1.5 × (86 ÷ 65)
  const natureHalf = (r) => Math.max(16, Math.min(28, (r && r.r ? r.r : 12) + 8));
  // ★★[T1059 2026-11-01 · PM 판정 = 제품 결함] 손잡이 `T1059_PICK_TOP`(서버 env → welcome `uiCfg.pickTop` · 켬 기본 후보 · 되돌림 `=0` = 칸 없음 = 종전 그대로).
  //   종전 사람 층은 `others` 차례로 ±18 상자 안 **첫** 사람을 냈다 — 가장 가까운 사람도, 그림에서 위에 그려진 사람도 아니다.
  //   사람이 겹친 자리(마을 한복판 · 장 · 몰려 걷는 어부)에서 누른 사람과 다른 사람에게 말이 갔다(보고/T1035 §1 · 야간 10-31 "⑬ 말풍선 null").
  //   켬 = 상자(±`PICK_PLAYER_HALF` · 명부 자리 — **종전 그 상자 그대로**) 안의 사람(남 · 나) 가운데
  //     **그리는 차례가 가장 뒤**(그 프레임 렌더 목록 `_lastPeopleDrawn` 의 정렬 키 `z` 가 가장 큰 = 화면 아래쪽 = 위에 그려진) 사람 →
  //     `z` 가 같으면 **누른 점에서 가장 가까운** 사람. 그 프레임에 안 그린 사람(시야 뒤 · 안개 · 지붕 밑 · 위층)은 그린 사람 **밑**이다
  //     (겹치면 그린 사람 · 혼자면 종전처럼 잡힌다 — 안 보이는 사람을 아예 빼는 것은 이 카드 밖 · 보고/T1059 회부).
  //     상자 · 반경 · 동사 · 다른 층(자연물 · 물건 · 터 · 상자) 0 변 · 새 수 0. 키는 렌더가 정렬에 쓴 `z` 를 **읽기만** 한다(식 사본 0).
  //   그린 목록은 우클릭이 **누른 순간**의 것을 쓴다(T813 이 원점을 붙잡는 그 자리 — 원점과 그리는 차례가 같은 프레임) · 없으면 직전 프레임.
  function t1059On() { return !!(typeof uiCfg !== 'undefined' && uiCfg && uiCfg.pickTop === true); }
  // ★★[T2391 2026-12-25] 우클릭 탭은 **누른 순간에 그려져 있던 자리**로 상자를 잰다(`held` = 누를 때 붙잡은 그린 목록 `_rmbPeople`).
  //   종전엔 원점은 누를 때 것(T813)인데 사람 자리는 **뗄 때의 명부 자리**였다 — 걷는 사람(64px/s)은 누르고 떼는 사이에 상자(±18)를 걸어 나가
  //   그 사람 위를 눌렀는데 땅 메뉴가 뜨거나 아무것도 안 떴다(표 = 보고/T2391).
  //   그 프레임에 안 그린 사람 · 커서 이름표(붙잡은 목록 없음)는 종전 명부 자리 그대로. 손잡이 `uiCfg.pickPress`(칸 없음 = 켬 · `false` = 종전).
  function t2391On() { return !(typeof uiCfg !== 'undefined' && uiCfg && uiCfg.pickPress === false); }
  // ★★[T2393 2026-12-25] 붙잡는 그림은 **손이 누른 때**(사건의 `timeStamp`)까지 다 그려져 있던 그림이다.
  //   종전엔 누름이 **처리된 때**의 직전 그림이었다 — 그림과 그림 사이가 긴 화면(웹킷 러너 250 ms · 멎은 화면)에서는 누름이 줄을 서는 사이
  //   한 장이 더 그려지고, 사람은 그 장에서 상자(±18) 밖으로 나가 있다(누른 이는 못 본 그림 · 표 = 보고/T2393).
  //   최근 몇 장만 든다(`loop` 가 한 장을 다 그린 뒤 적는다). 때가 없거나 앞서 가거나 맞는 장이 없으면 종전(직전 그림).
  //   손잡이 `uiCfg.pickSeen`(칸 없음 = 켬 · `false` = 종전). 원점과 사람은 늘 같은 장의 것이다.
  const SEEN_FRAMES = 4;   // 줄 선 누름이 건너는 장은 하나 · 둘이다(잰 것 480번 가운데 셋 이상 0)
  let _seenFrames = [];
  function pickFrameNote() { _seenFrames.push({ t: performance.now(), cam: _lastCamIso, people: _lastPeopleDrawn }); if (_seenFrames.length > SEEN_FRAMES) _seenFrames.shift(); }
  function pickFrameAt(ts) {
    if (!(typeof uiCfg !== 'undefined' && uiCfg && uiCfg.pickSeen === false) && ts > 0 && ts <= performance.now()) {
      for (let i = _seenFrames.length - 1; i >= 0; i--) if (_seenFrames[i].t <= ts) return _seenFrames[i];
    }
    return { cam: _lastCamIso, people: _lastPeopleDrawn };
  }
  function _t1059PickPerson(wx, wy, drawn, held) {
    const zOf = new Map(), at = new Map();
    for (const r of drawn) { zOf.set(r.pid, r.z); if (held) at.set(r.pid, r); }   // 그 프레임의 그리는 차례 키(남 = pid · 나 = myPid) · 그린 자리
    const inBox = (pid, x, y) => { const r = at.get(pid); return Math.abs((r ? r.wx : x) - wx) <= PICK_PLAYER_HALF && Math.abs((r ? r.wy : y) - wy) <= PICK_PLAYER_HALF; };
    let best = null;
    const take = (t) => {
      const z = zOf.has(t.id) ? zOf.get(t.id) : -Infinity;   // 안 그린 사람은 그린 사람 밑
      const r = at.get(t.id), d = r ? Math.hypot(r.wx - wx, r.wy - wy) : Math.hypot(t.absX - wx, t.absY - wy);
      if (!best || z > best.z || (z === best.z && d < best.d)) best = { t, z, d };
    };
    for (const c of conns.values()) {
      if (!c.meta || !c.others) continue;
      const ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0;
      for (const o of c.others.values()) {
        const absX = ox + o.x, absY = oy + o.y;
        if (inBox(o.pid, absX, absY)) {
          take({ kind: 'player', id: o.pid, obj: o, absX, absY, down: !!downStates.get(o.pid), npc: !!o.npc });
        }
      }
    }
    if (inBox(myPid, myAbsPredicted.x, myAbsPredicted.y)) {
      take({ kind: 'me', id: myPid, obj: null, absX: myAbsPredicted.x, absY: myAbsPredicted.y });
    }
    return best ? best.t : null;
  }
  function pickAt(wx, wy, opts) {
    // ⓪ **우클릭 층** — 사람 · 나 · 자연물. 좌클릭 사슬엔 셋 다 **없다**(종전 무변).
    //   ★[T82] T68 의 `{players:true}` 를 `{live:true}` 로 넓혔다 — 같은 뜻(우클릭이 보는 층까지)이고,
    //     이름이 "사람"이면 자연물이 들어온 지금 거짓말이 된다.
    if (opts && opts.live) {
      // ★[T1059] 켬 — 사람 · 나는 **한 줄 세움**으로 가린다(아래 종전 두 고리 — `others` 첫 사람 · 상자에 남이 없을 때만 나 — 를 대신한다).
      //   목록이 없으면(첫 프레임 전) 종전 그대로. 상자 안에 사람이 없으면 종전처럼 자연물 층으로 흐른다.
      const _drawn = t1059On() ? (opts.drawn || _lastPeopleDrawn) : null;
      if (_drawn) {
        const p = _t1059PickPerson(wx, wy, _drawn, !!opts.drawn && t2391On());
        if (p) return p;
      }
      if (!_drawn) for (const c of conns.values()) {
        if (!c.meta || !c.others) continue;
        const ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0;
        for (const o of c.others.values()) {
          const absX = ox + o.x, absY = oy + o.y;
          if (Math.abs(absX - wx) <= PICK_PLAYER_HALF && Math.abs(absY - wy) <= PICK_PLAYER_HALF) {
            return { kind: 'player', id: o.pid, obj: o, absX, absY,
                     down: !!downStates.get(o.pid), npc: !!o.npc };
          }
        }
      }
      // 나 자신 — `others` 에 내가 없다(서버가 남만 보낸다). 화면의 나는 예측 위치에 서 있다.
      //   ★[T1059] 켬이면 나도 위 한 줄 세움에 남과 같이 섰다(나도 렌더 목록에 그려진다) — 같은 규칙으로 가렸다.
      if (!_drawn && Math.abs(myAbsPredicted.x - wx) <= PICK_PLAYER_HALF
          && Math.abs(myAbsPredicted.y - wy) <= PICK_PLAYER_HALF) {
        return { kind: 'me', id: myPid, obj: null, absX: myAbsPredicted.x, absY: myAbsPredicted.y };
      }
      // 자연물 — 나무·바위·광맥·약초·덤불·물웅덩이. 좌클릭은 이 층을 안 본다(E 키가 종전 통로).
      for (const c of conns.values()) {
        if (!c.meta || !c.resources) continue;
        const ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0;
        for (const r of c.resources.values()) {
          if (r.wsOff && r.type !== 'beehive') continue;   // ★[T2222] 철 밖이라 안 그린 군락은 안 집힌다(벌통은 서 있다 — 누르면 서버가 철 글을 낸다)
          const absX = ox + r.x, absY = oy + r.y, h = natureHalf(r);
          if (Math.abs(absX - wx) <= h && Math.abs(absY - wy) <= h) {
            return { kind: 'nature', id: r.id, obj: r, absX, absY };
          }
          // ★[T2217 덧] 높이 선 그림(벌통 30 × 40 px)은 바닥 네모만으로는 그림 위쪽을 눌러도 안 잡힌다 —
          //   화면 위 = 세계 (−1, −1) 쪽이라 그 대각을 그림 높이만큼 훑는다(`w2i` 의 y = (x + y) / 2 → 화면 1 px = 세계 1 씩).
          //   덤불 · 나무 · 그 밖 자연물은 이 표에 없어 종전 네모 그대로.
          const tall = _PICK_TALL[r.type];
          if (tall) for (let t = 4; t <= tall; t += 4) {
            if (Math.abs(absX - (wx + t)) <= h && Math.abs(absY - (wy + t)) <= h) return { kind: 'nature', id: r.id, obj: r, absX, absY };
          }
        }
      }
    }
    // ① 바닥 물건 (±14) — 종전 "1) ground item hit-test 우선 (작은 거 위에 클릭)"
    for (const c of conns.values()) {
      if (!c.meta || !c.groundItems) continue;
      const ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0;
      for (const gi of c.groundItems.values()) {
        const absX = ox + gi.x, absY = oy + gi.y;
        if (Math.abs(absX - wx) <= 14 && Math.abs(absY - wy) <= 14) {
          return { kind: 'item', id: gi.id, obj: gi, absX, absY };
        }
      }
    }
    // ② 터·시설 — 종전 "1.5) 움집터 클릭 → 다음 단계 시공 시도"
    for (const c of conns.values()) {
      if (!c.meta) continue;
      const ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0;
      for (const b of c.buildings.values()) {
        if (b.type !== 'hut_site' && b.type !== 'furnace_site' && b.type !== 'furnace'
            && b.type !== 'kiln_site' && b.type !== 'charcoal_kiln'
            && b.type !== 'village_site' && b.type !== 'village_hall'
            && b.type !== 'shelter_site' && b.type !== 'well_site') continue;   // ★[T62 리베이스] 쉼터 터도 사슬에 있다 · ★[T557] 우물 터
        const absX = ox + b.x, absY = oy + b.y;
        const rx = b.type === 'hut_site' ? 48 : 34, ry = b.type === 'hut_site' ? 40 : 34;
        if (Math.abs(absX - wx) <= rx && Math.abs(absY - wy) <= ry) {
          return { kind: 'site', id: b.id, obj: b, absX, absY };
        }
      }
    }
    // ③ 상자·곳간 (±20) — 종전 "2) chest bbox hit-test"
    for (const c of conns.values()) {
      if (!c.meta) continue;
      const ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0;
      for (const b of c.buildings.values()) {
        if (b.type !== 'chest' && b.type !== 'guild_granary') continue;
        const absX = ox + b.x, absY = oy + b.y;
        if (Math.abs(absX - wx) <= 20 && Math.abs(absY - wy) <= 20) {
          return { kind: 'chest', id: b.id, obj: b, absX, absY };
        }
      }
    }
    // ③'' ★[T1565] 켬(`uiCfg.fire`) — 모닥불(마을 화덕 · 은거지 불 아님 = 서버가 `data.fire` 를 단 것)을 누르면 "땔감 넣기" · 남은 땔감 줄
    if (typeof uiCfg !== 'undefined' && uiCfg && uiCfg.fire) {
      for (const c of conns.values()) {
        if (!c.meta) continue;
        const ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0;
        for (const b of c.buildings.values()) {
          if (b.type !== 'campfire' || !b.data || !b.data.fire) continue;
          const absX = ox + b.x, absY = oy + b.y;
          if (Math.abs(absX - wx) <= 22 && Math.abs(absY - wy) <= 22) return { kind: 'fire', id: b.id, obj: b, absX, absY };
        }
      }
    }
    // ③' ★[T1402 판정 22] 켬(`uiCfg.deeds.split`) — 내 움집(다 지은 집)을 누르면 "본거지로 삼기" 한 줄(새 창 0 · 상자 · 터가 먼저 맞는다)
    if (typeof uiCfg !== 'undefined' && uiCfg && uiCfg.deeds && uiCfg.deeds.split) {
      const who = (typeof myPlayerId !== 'undefined' && myPlayerId) || null;
      for (const c of conns.values()) {
        if (!c.meta || !who) continue;
        const ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0;
        for (const b of c.buildings.values()) {
          if (b.type !== 'hut' || (((b.data && b.data.owner) || b.ownerId) !== who)) continue;
          const absX = ox + b.x, absY = oy + b.y, rx = 24, ry = 24;   // 집 가운데 한 칸 둘레만(집 안 다른 대상 · 빈 땅 메뉴를 안 가린다)
          if (Math.abs(absX - wx) <= rx && Math.abs(absY - wy) <= ry) return { kind: 'home', id: b.id, obj: b, absX, absY };
        }
      }
    }
    // ④ ★★[T124 2026-09-06] **빈 땅** — 아무것도 안 맞으면 그 자리 자체가 대상이다.
    //   ⚠메뉴가 아무 데서나 뜨지는 않는다: `verbsFor` 가 빈 배열이면 부르는 쪽이 안 연다
    //     (`if (!verbs.length) return;` — 종전 그대로다). 그래서 여기서 대상을 내도 안전하다.
    const _g = { kind: 'ground', id: null, obj: null, absX: wx, absY: wy };
    if (t1438On()) t1438Attach(_g, wx, wy);   // ★[T1438] 빈 땅 대상에 그 자리의 무너진 자리 · 구조물을 곁들인다(빈 땅 동사는 그대로)
    if (typeof t1455At === 'function') { const _vb = t1455At(wx, wy); if (_vb) _g.vbridge = _vb; }   // ★[T1455] 마을이 놓은 다리 칸(끊긴 칸 포함)
    return _g;
  }
  // ══ ★★[T1438 2026-11-22 · 재민 판정 38 · 39] 구조물은 낡는다 — 우클릭 한 줄(새 창 0) ══════════════════════════════
  //   손잡이 = welcome `uiCfg.t1438`(서버 `T1438_DECAY` — 끔이면 칸이 없어 아래가 하나도 안 선다 = 종전 화면).
  //   ① 무너진 자리(`ruin` — 발자국 안) → "치우기" · ② 구조물(낡는 종류 = 서버 표 `uiCfg.t1438.types` · 집 · 곳간 발자국 칸 `hut` · `gran`) → "손질…"
  //   "손질…" 은 서버에 묻고(`t1438_peek`) 답(`t1438_info` — 부위별 내구 · 내 짐에서 넣을 수 있는 것 · 낱개 하나의 몫)으로 같은 자리에 줄을 한 번 더 연다.
  //   넣을 재료를 고르면 `repair_building { buildingId, part, item }` — 몇 개를 쓸지는 서버가 정한다(모자란 몫까지 · 클라 셈 0).
  function t1438On() { return !!(typeof uiCfg !== 'undefined' && uiCfg && uiCfg.t1438); }
  function t1438Decays(b) {
    const T = (uiCfg.t1438 && uiCfg.t1438.types) || [];
    return T.indexOf(b.type) >= 0 || !!(b.data && (Array.isArray(b.data.hut) || Array.isArray(b.data.gran)));
  }
  function t1438Attach(g, wx, wy) {
    const S = (typeof CL_BUILDING_SIZE !== 'undefined') ? CL_BUILDING_SIZE : 32;
    let bd = Infinity;
    for (const c of conns.values()) {
      if (!c.meta) continue;
      const ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0;
      for (const b of c.buildings.values()) {
        if (b.type === 'ruin') {
          const R = b.data && b.data.ruin;
          if (Array.isArray(R) && wx >= ox + R[0] * S && wx < ox + (R[2] + 1) * S && wy >= oy + R[1] * S && wy < oy + (R[3] + 1) * S) g.ruin = b;
          continue;
        }
        if (!t1438Decays(b)) continue;
        const d = Math.hypot(ox + b.x - wx, oy + b.y - wy);
        if (d < bd && d <= S * 0.75) { bd = d; g.struct = b; }
      }
    }
    return g;
  }
  let _t1438Want = null;
  function t1438Peek(b) {
    _t1438Want = { id: b.id, x: _lastMenuX, y: _lastMenuY };
    sendPrimary({ type: 't1438_peek', buildingId: b.id });
  }
  function t1438OnInfo(msg) {   // 서버 답(`t1438_info`) — 30-n-net 이 부른다(최상위 실행문 0 · 선언만)
    const W = _t1438Want; if (!W || W.id !== msg.id) return;
    _t1438Want = null;
    const name = msg.name || '이것';
    if (!msg.parts || !msg.parts.length) { showNotice(`${name}은(는) 낡지 않습니다.`); return; }
    const lines = [];
    //   ★[T1454] 시설 — 걸리는 시간 배수(서버가 셈 · 클라 셈 0) · 0 이면 고장 한 줄(왜 못 쓰는지)
    if (msg.slow) lines.push(msg.slow.broken
      ? { label: `고장 — 고쳐야 씁니다`, onClick: () => showNotice(`${name}이(가) 고장 났습니다. 아래 재료를 넣어 고치면 바로 다시 씁니다(가장 느린 데서부터).`) }
      : { label: `낡음 ${Math.round((1 - msg.slow.x) * 100)}% — 걸리는 시간 ${msg.slow.mult.toFixed(2)}배`, onClick: () => showNotice(`${name} — 남은 몫 ${Math.round(msg.slow.x * 100)}% · 여기서 하는 일에 ${msg.slow.mult.toFixed(2)}배 걸립니다(나오는 양은 같습니다).`) });
    for (const p of msg.parts) {
      const pct = Math.round((p.v || 0) * 100);
      lines.push({ label: `${p.ko} ${pct}%`, onClick: () => showNotice(`${name} ${p.ko} ${pct}% — 지을 때 든 것: ${(p.items || []).join(' · ')}`) });
      if (pct >= 100) continue;
      for (const h of (p.have || [])) {
        lines.push({ label: `　└ ${h.ko} 넣기 (가진 것 ${h.n} · 하나 ${Math.max(1, Math.round(h.one * 100))}%)`,
          onClick: () => sendPrimary({ type: 'repair_building', buildingId: msg.id, part: p.k, item: h.it }) });
      }
      if (!(p.have && p.have.length)) lines.push({ label: `　└ 넣을 것 없음 — ${(p.items || []).join(' · ')}`, onClick: () => showNotice(`${p.ko}에 넣을 것이 없습니다(${(p.items || []).join(' · ')}).`) });
    }
    showContextMenu(W.x, W.y, lines);
  }

  // ══ ★★[T1455 2026-11-23 · 재민 판정 71] 마을이 놓은 다리 — 우클릭 줄(새 창 0) ══════════════════════════════════════════════════
  //   한 줄: "낡음 ○% — 건너는 시간 ○배 · 놓은 마을 ○"(끊기면 "끊긴 다리 — 낡아 끊겼습니다 · 놓은 마을 ○ · 나무를 넣으면 다시 섭니다") · "손질…" 은 서버에 묻는다(`t1455_peek` → `t1455_info`).
  //   값 · 배수 · 넣을 것은 서버가 낸다(클라 셈 0 — 배수 줄은 서버 `t1454Slow` 가 낸 수 · 그날 값).
  function t1455Line(r) {
    const own = r.owner ? `놓은 마을 ${r.owner}` : '놓은 마을 없음(주인 없는 다리)';
    if (r.cut) return { label: `끊긴 다리 — ${own}`, send: () => showNotice(`낡아서 끊긴 다리입니다(${own}). 건널 수 없습니다 — 나무를 넣으면 다시 섭니다.`) };
    const pct = Math.round((1 - (r.x || 0)) * 100), mul = r.walk > 0 ? (1 / r.walk) : 0;
    return { label: `낡음 ${pct}% — 건너는 시간 ${mul.toFixed(1)}배 · ${own}`, send: () => showNotice(`이 다리는 ${pct}% 낡았습니다. 건너는 데 ${mul.toFixed(1)}배 걸립니다(${own}).`) };
  }
  let _t1455Want = null;
  function t1455Peek(r) { _t1455Want = { i: r.i, x: _lastMenuX, y: _lastMenuY }; sendPrimary({ type: 't1455_peek', i: r.i }); }
  function t1455OnInfo(msg) {   // 서버 답(`t1455_info`) — 30-n-net 이 부른다(선언만)
    const W = _t1455Want; if (!W || W.i !== msg.i) return;
    _t1455Want = null;
    const pct = Math.round((msg.x || 0) * 100), lines = [{ label: `${msg.ko || '다리'} ${pct}%${msg.cut ? ' — 끊김' : (msg.mul ? ` — 건너는 시간 ${(+msg.mul).toFixed(1)}배` : '')}`, onClick: () => showNotice(`다리 ${pct}% — 지을 때 든 것: ${(msg.items || []).join(' · ')}`) }];
    if (pct < 100) {
      for (const h of (msg.have || [])) lines.push({ label: `　└ ${h.ko} 넣기 (가진 것 ${h.n} · 하나 ${(h.one * 100).toFixed(1)}%)`, onClick: () => sendPrimary({ type: 't1455_repair', i: msg.i, item: h.it }) });
      if (!(msg.have && msg.have.length)) lines.push({ label: `　└ 넣을 것 없음 — ${(msg.items || []).join(' · ')}`, onClick: () => showNotice(`다리에 넣을 것이 없습니다(${(msg.items || []).join(' · ')}).`) });
    }
    showContextMenu(W.x, W.y, lines);
  }

  // ── verbsFor — 이 대상 위에 뜰 동사들 ─────────────────────────────────────
  //   ★★**새 동사 0.** 여기 있는 것은 전부 종전에 이미 있던 길이다:
  //     쓰러진 사람 → `/먹이기`·`/물`(채팅) · R 키(업기/내려놓기)
  //     바닥 물건   → 좌클릭 줍기            건물·터 → 좌클릭이 보내던 그 메시지
  //   달라진 것은 **어디서 부르는가** 하나다 — 명령어·단축키에서 → 대상 위에서.
  //   ⚠단축키는 안 지운다(회부 §4: "키보드 R 은 남긴다 — 단축키는 메뉴의 별칭").
  //   반환: [{ label, send }] · `send` 는 인자 없는 함수다(메뉴가 그대로 부른다).
  function verbsFor(t, me) {
    if (!t) return [];
    const out = [];
    if (t.kind === 'player') {
      // ★★[T126 2026-09-05] **NPC 에게 동사 둘.** T82·T90 이 회부해 둔 `if (t.npc) return []` 자리다.
      //   §0 실측이 지시서 ①의 전제 하나를 고쳤다: **이 세계엔 촌장이라는 개체가 없다.**
      //   `makeEntry` 가 싣는 것은 `npc` 1비트·`simJob`·`tribeName` 뿐이고 마을엔 촌장 NPC 가 없다 —
      //   촌장은 마을이 내는 **목소리**(`village_brief`)다. ⇒ 촌장/주민을 가르지 않고,
      //   **누구에게 물어도 그 마을이 아는 소식**이 그 사람 입에서 나온다(디에게틱하게도 그게 맞다).
      //   새 메시지 0 · 새 문장 0 · 새 패널 0 — 둘 다 이미 있는 문을 부른다.
      if (t.npc) {
        const V = (k) => (npcVerbs && npcVerbs[k]) || k;   // 폴백 없음(T90 규약) — 모르면 키가 뜬다
        const out2 = [{ label: V('talk'), send: () => talkToNpc(t) }];
        // 거래는 **게이트 안에서만** 보인다. 게이트 술어는 클라가 새로 안 만든다 —
        //   `41-h-bubble.js` 가 260px(`EV_BRIEF_PX`)로 이미 잡아 둔 `__evNearVid` 하나다.
        if (window.__evNearVid != null) out2.push({ label: V('trade'), send: () => openSide('trade') });
        return out2;
      }
      if (!t.down) return [];                     // 성한 사람도 회부(자기 자신·거래는 T69 뒤)
      // 먹이기 — 하위 목록은 **내 짐의 먹을 것**이다. 무엇이 먹을 것인가는 서버 표
      //   (`foodEffects` = `FOOD_EFFECTS`)가 정한다. 클라가 목록을 다시 적지 않는다.
      const edible = Object.keys(inventory || {})
        .filter((k) => (inventory[k] || 0) > 0 && !!(foodEffects && foodEffects[k]));
      out.push({
        label: edible.length ? '먹이기…' : '먹이기 — 먹일 것 없음',
        send: () => {
          if (!edible.length) { showNotice('먹일 것이 없습니다.'); return; }
          // 하위 목록 = 같은 자리에 메뉴를 한 번 더 연다(새 UI 0 · `showContextMenu` 그대로).
          showContextMenu(_lastMenuX, _lastMenuY, edible.map((k) => ({
            label: `${itemKo(k)} ×${inventory[k]}`,
            onClick: () => sendPrimary({ type: 'verb', name: 'feed', pid: t.id, item: k }),
          })));
        },
      });
      out.push({ label: '물 먹이기', send: () => sendPrimary({ type: 'verb', name: 'water', pid: t.id }) });
      // 업기/내려놓기 — 서버 `tryRescue` 가 **이미 토글**이다(`_carrying` 이 있으면 내려놓기).
      //   그래서 보내는 메시지는 하나이고, 글자만 지금 상태를 말한다.
      //   ⚠남이 업고 있으면 아예 안 띄운다 — 서버가 "다른 사람이 이미 업고 있다"로 거절하는 자리다.
      //     띄워 놓고 거절하는 메뉴는 거짓말이다.
      const by = _carriedBy.get(t.id) || null;
      if (!by) out.push({ label: '업기', send: () => sendPrimary({ type: 'rescue_request', pid: t.id }) });
      else if (by === myPid) out.push({ label: '내려놓기', send: () => sendPrimary({ type: 'rescue_request', pid: t.id }) });
      return out;
    }
    // ★★[T124] 빈 땅 — 씨앗을 들고 있으면 **심기**. 어떤 씨앗이 심기는지는 **서버가 정한다**
    //   (`welcome.plantSeeds`). 클라에 씨앗 목록을 두면 그게 사본이고, 되돌림(`T124_PLANT=0`)이
    //   서버에서만 걸려 화면과 서버가 갈린다. 목록이 비면 동사가 아예 안 뜬다 = 되돌림이 공짜다.
    if (t.kind === 'ground') {
      for (const k of (plantSeeds || [])) {
        if ((inventory[k] || 0) <= 0) continue;
        out.push({ label: `심기 — ${itemKo(k)}`,
          send: () => sendPrimary({ type: 'plant_tree', x: t.absX, y: t.absY, item: k }) });
      }
      // ★★[T507] **빈 땅도 무언가를 말한다** — 걷기 · 살피기. 종전엔 씨앗이 없으면 메뉴 0(재민 실기 "아무것도 안 뜨고").
      //   살피기의 답(지형·주울 것·임자)은 **서버 정본 술어**가 한 줄로 낸다(`look` · 클라는 받아 띄울 뿐).
      if (t507On()) {
        out.push({ label: '걷기', send: () => verbWalkTo(t.absX, t.absY) });
        out.push({ label: '살피기', send: () => verbLook(t.absX, t.absY, null) });
      }
      // ★[T1207] 영토와 맞닿은 칸이면 넓히기 — 맞닿았는지 · 값 · 자격은 서버가 답한다(`terr_quote` · 클라는 묻고 띄울 뿐)
      //   ★[T1238] 켬 = 메뉴는 **제 영토와 맞닿은 칸 · 고른 칸 · 말뚝 박힌 칸에서만** 뜬다(칸 목록은 서버 `terr_info` — 클라는 들고 보일 뿐)
      if (t1238On()) { for (const it of t1238Verbs(t.absX, t.absY)) out.push(it); }
      else if (t1207On()) out.push({ label: '영토 넓히기', send: () => verbTerrQuote(t.absX, t.absY) });
      if (t.ruin) out.push({ label: `치우기 — 무너진 ${t.ruin.data && t.ruin.data.was === 'house' ? '집' : '움집'}`, send: () => sendPrimary({ type: 't1438_clear', id: t.ruin.id }) });   // ★[T1438]
      if (t.struct) out.push({ label: '손질…', send: () => t1438Peek(t.struct) });   // ★[T1438]
      if (t.vbridge) { out.push(t1455Line(t.vbridge)); out.push({ label: '손질…', send: () => t1455Peek(t.vbridge) }); }   // ★[T1455] 마을 다리(아무나 보탠다)
      return out;
    }
    if (t.kind === 'nature') {
      // ★★[T90] 동사 이름은 **서버 정본**에서 온다(`welcome.resourceVerbs` = `itemlabel.RESOURCE_VERBS`).
      //   T82 가 여기 뒀던 한 단어 표는 **지웠다** — 그게 사본이었고, 스스로 회부에 적어 둔 것이다.
      //   ⚠폴백을 두지 않는다. 서버가 모르는 종류면 이름이 안 나오고, 그건 표를 고치라는 신호다
      //     (조용히 '채집'으로 접으면 새 자연물이 영영 이름 없이 산다 — `itemKo` 와 같은 규약).
      // ★★[T122] **그루터기엔 동사가 없다** — 이름 표를 보고 거르는 게 아니라 **물리를 본다**:
      //   `maxHp <= 0` 이면 칠 것이 없다(서버가 hp 0 으로 낳는다). 종류 이름 목록을 클라에 두면
      //   그게 또 사본이고, 새 단계가 생길 때마다 여기가 낡는다(T90 이 지운 그 표의 재발).
      if (!(t.obj.maxHp > 0)) return out;
      const word = (resourceVerbs && resourceVerbs[t.obj.type]) || t.obj.type;
      // ★★[T90] 그리고 이제 **지목이 간다**(`gather{resId}`). T82 의 "누른 것이 최근접일 때만"은
      //   정책이 아니라 서버에 인자가 없어서 생긴 임시였다 — 그 조건도, 빈 메뉴 갈래도 지웠다.
      //   멀면 **서버가** 거절한다(거리 게이트는 종전 `GATHER_RANGE` 그대로 · 새 예외 0).
      //   ★[§0-ⓑ 판정 유지] 한 번 = 반복 시작(채굴 60타). E 키와 **같은 타이머**를 쓴다.
      const on = !!window.__eRepeat;
      // ★★[T1020] 손잡이 `T1020_STOP_MENU`(서버 env → welcome `uiCfg.stopMenu` · 켬 기본 후보 · 되돌림 `=0` = 칸 없음 = 아래 토글 그대로).
      //   글자는 메뉴를 **연 순간** 정해지는데 누른 뒤 하는 일(`toggleGatherLoop`)은 **누른 순간** 정해진다. 연 뒤 반복이 다 캐서 저절로 멎으면
      //   "벌목 멈추기"를 누른 사람에게 반복이 **새로 선다**(e2e-verbs ⑧ 묶은 상자 20판 중 2 · 보고/T949 회부 1 · 보고/T1020 §2).
      //   켬 = "멈추기" 줄은 멈추기만 한다(이미 멎었으면 할 일 없음 · 같은 알림). 시작 줄(`word`)은 종전 그대로 토글.
      const stopOnly = on && !!(typeof uiCfg !== 'undefined' && uiCfg && uiCfg.stopMenu === true);
      out.push({ label: on ? `${word} 멈추기` : word, send: stopOnly ? () => { stopGatherLoop(); showNotice('멈췄습니다.'); } : () => toggleGatherLoop(t.id) });
      // ★★[T135] **베는 것과 따는 것은 다른 일이다.** 열매가 실제로 달린 나무에만 두 번째 동사가 뜬다.
      //   ⚠클라는 "무엇이 열매나무인가"를 모른다 — 서버가 개체에 `fruitKo`(달린 열매 이름)를 실어 줄 때만
      //     뜬다. 종 목록을 여기 적으면 그게 또 사본이다(T90 이 지운 그 표의 재발).
      const altWord = resourceVerbsAlt && resourceVerbsAlt[t.obj.type];
      const fko = (altWord && treeFruitKo && t.obj.sp) ? treeFruitKo[t.obj.sp] : null;
      // ★열매가 **지금** 달렸는지는 클라가 모른다(계절·그 해 재고는 서버의 일이다) —
      //   메뉴는 "이 종은 열매를 단다"까지만 알고, 안 열렸으면 **서버가 거절한다**(거리 게이트와 같은 규약).
      if (fko) out.push({ label: `${altWord}(${fko})`, send: () => sendPrimary({ type: 'pick_fruit', resId: t.id }) });
      return out;
    }
    if (t.kind === 'me') {
      // ★★[§0-ⓒ 실측] 새 서버 메시지 **0**. 먹기·마시기는 종전 `eat{item}` 하나이고,
      //   무엇이 먹을 것이고 무엇이 마실 것인가는 **서버 표**(`foodEffects` = `FOOD_EFFECTS`)가 가른다
      //   — 허기를 올리면 먹을 것, 갈증을 올리면 마실 것. 클라가 목록을 다시 적지 않는다.
      const inv = Object.keys(inventory || {}).filter((k) => (inventory[k] || 0) > 0 && !!(foodEffects && foodEffects[k]));
      const eats = inv.filter((k) => (foodEffects[k].hunger || 0) > 0);
      const drinks = inv.filter((k) => (foodEffects[k].thirst || 0) > 0);
      const sub = (list) => list.map((k) => ({
        label: `${itemKo(k)} ×${inventory[k]}`,
        onClick: () => sendPrimary({ type: 'eat', item: k }),
      }));
      out.push({
        label: eats.length ? '먹기…' : '먹기 — 먹을 것 없음',
        send: () => { if (!eats.length) { showNotice('먹을 것이 없습니다.'); return; } showContextMenu(_lastMenuX, _lastMenuY, sub(eats)); },
      });
      out.push({
        label: drinks.length ? '마시기…' : '마시기 — 마실 것 없음',
        send: () => { if (!drinks.length) { showNotice('마실 것이 없습니다. 물가에서 E를 누르면 마실 수 있습니다.'); return; } showContextMenu(_lastMenuX, _lastMenuY, sub(drinks)); },
      });
      // 짐·장비 — 인벤 패널이 정본 경로다(새 창구 0 · `I` 키의 별칭).
      out.push({ label: '짐과 장비', send: () => { if (typeof toggleInv === 'function') toggleInv(); } });
      return out;
    }
    if (t.kind === 'item') {
      out.push({ label: `줍기 — ${itemKo(t.obj.item || t.obj.type || '')}`,
                 send: () => { onbPickNote([t.id]); sendPrimary({ type: 'pickup_item', giId: t.id }); } });
      for (const n of groundPickNs(t.obj.count)) out.push({ label: `${n}개 줍기`, send: () => sendPrimary({ type: 'pickup_item', giId: t.id, amount: n }) });   // ★[T2413]
      return out;
    }
    if (t.kind === 'site') {
      // ★좌클릭이 보내던 그 메시지를 **이름을 붙여** 그대로 낸다(`30-n-net` 의 갈래와 1:1).
      const b = t.obj;
      const M = {
        furnace:       { label: '조업 — 제련', type: 'furnace_smelt' },
        furnace_site:  { label: '시공',        type: 'furnace_advance' },
        charcoal_kiln: { label: '조업 — 숯 굽기', type: 'kiln_burn' },
        kiln_site:     { label: '시공',        type: 'kiln_advance' },
        village_site:  { label: '시공',        type: 'village_advance' },
        village_hall:  { label: '열기 — 마을 재고', type: 'village_inventory' },
        shelter_site:  { label: '시공',        type: 'shelter_advance' },   // ★[T62 리베이스] 공용 쉼터
        hut_site:      { label: '시공',        type: 'hut_advance' },
        well_site:     { label: '시공',        type: 'well_advance' },   // ★[T557] 우물 터(완공 우물은 물 칸처럼 — 아래 물 메뉴)
      };
      const m = M[b.type] || M.hut_site;
      out.push({ label: m.label, send: () => {
        if (m.type === 'village_inventory') _pviHallId = b.id;
        sendPrimary({ type: m.type, buildingId: b.id });
      } });
    } else if (t.kind === 'chest') {
      const b = t.obj;
      if (b.data && b.data.isExchange && b.data.village && typeof window.openVillageMarket === 'function') {
        out.push({ label: '열기 — 마을 거래소', send: () => window.openVillageMarket(b.data.village) });
      } else if (typeof openInvWithContainer === 'function') {
        out.push({ label: b.type === 'guild_granary' ? '열기 — 마을 곳간' : '열기 — 상자',
                   send: () => openInvWithContainer(b.id) });
      }
      if (t1438On() && t1438Decays(b)) out.push({ label: '손질…', send: () => t1438Peek(b) });   // ★[T1438]
    }
    if (t.kind === 'fire') {   // ★[T1565] 불 — 타는 덩이 줄(꺼졌으면 그 말) + "땔감 넣기 ▸ 품목(개수)"(가진 타는 품목마다 한 줄 · 한 번에 한 개) — 넣을 수 있는 품목 표는 서버 것(`uiCfg.fire.items`)
      const f = (t.obj && t.obj.data && t.obj.data.fire) || {};
      const lumps = {}; for (const l of (f.lumps || [])) lumps[l[0]] = (lumps[l[0]] || 0) + 1;
      const burning = Object.keys(lumps).map((k) => `${itemKo(k)} ${lumps[k]}`).join(' · ');
      out.push(f.lit === false
        ? { label: '꺼진 모닥불 — 땔감을 넣으면 붙습니다', send: () => showNotice('불이 꺼져 있습니다. 땔감을 넣으면 다시 붙습니다.') }
        : { label: `타는 것 ${burning || '—'} · 꺼질 때까지 약 ${Math.round((+f.hrs || 0) * 10) / 10}시간 · 세기 ${(+f.s || 0).toFixed(2)}`, send: () => showNotice('넣을 때 · 켤 때 센 값입니다 — 불 창(불 곁에 서면 뜸)에 지금 값이 있습니다.') });
      const feedable = (typeof uiCfg !== 'undefined' && uiCfg && uiCfg.fire && uiCfg.fire.items) || ['wood'];
      let any = false;
      for (const k of feedable) {
        const have = (typeof inventory !== 'undefined' && inventory && inventory[k]) | 0;
        if (have > 0) { any = true; out.push({ label: `땔감 넣기 ▸ ${itemKo(k)} (${have})`, send: () => sendPrimary({ type: 'fire_feed', id: t.id, item: k }) }); }
      }
      if (!any) out.push({ label: '땔감 넣기 — 넣을 수 있는 것이 없습니다', send: () => showNotice('통나무 · 잔가지 · 판자 · 숯 · 풀 같은 타는 것을 가지고 와서 넣으십시오.') });
      return out;
    }
    if (t.kind === 'home') {   // ★[T1402 판정 22 · 23] 본거지 — 지금 본거지면 표지 한 줄 · 아니면 삼기(뜸 · 땅 문은 서버가 본다)
      const M = window.__deedsMeter || null;
      if (M && M.home === t.id) out.push({ label: '본거지(지금 이 집)', send: () => showNotice('이 집이 본거지입니다. 이 집이 선 땅덩이에만 새 칸을 붙일 수 있습니다.') });
      else out.push({ label: '본거지로 삼기', send: () => sendPrimary({ type: 'deeds_home', buildingId: t.id }) });
      if (t1438On()) out.push({ label: '손질…', send: () => t1438Peek(t.obj) });   // ★[T1438] 내 움집
      return out;
    }
    // 해체 — 건축 모드에서 좌클릭이 하던 그 일. 모드 밖에서는 안 뜬다(종전엔 길이 없었다).
    if ((t.kind === 'site' || t.kind === 'chest') && buildMode && !buildAction) {
      out.push({ label: '해체', send: () => startBuildAction('dismantle', { buildingId: t.id }) });
    }
    return out;
  }

  // ── 채집 반복 — **타이머는 하나다** ───────────────────────────────────────
  //   ★E 키(`99-main`)와 메뉴가 각자 `setInterval` 을 만들면 서버로 **두 배**가 간다.
  //     그래서 도는 자리를 여기 하나로 두고, 멈추는 조건만 부르는 쪽이 준다:
  //       E    — 키를 떼면 멈춘다(종전 그대로)
  //       메뉴 — 그 자연물이 없어지면 멈춘다(다 캤다) · 다시 우클릭하면 멈춘다
  //   ⚠보내는 메시지는 종전과 같은 `gather` 하나다(서버 무접촉 · 새 동작 0).
  function startGatherLoop(stopWhen, resId) {
    if (window.__eRepeat) return;
    window.__eRepeat = setInterval(() => {
      if ((stopWhen && stopWhen()) || chatActive || myIsDown) { stopGatherLoop(); return; }
      // ★[T90] `resId` 가 있으면 매 타가 **그 자연물**로 간다.
      //   ★[T2460] E 는 함수를 준다 — 타마다 「지금 할 일」이 가리킨 것(id) · 없으면 종전 최근접(undefined) · 이번 타는 쉼(null).
      const id = typeof resId === 'function' ? resId() : resId;
      if (id === null) return;
      sendPrimary(id === undefined ? { type: 'gather' } : { type: 'gather', resId: id });
    }, 1000);
  }
  function stopGatherLoop() {
    if (window.__eRepeat) { clearInterval(window.__eRepeat); window.__eRepeat = null; }
  }
  //   ⚠"없어졌나"는 **두 번 연속으로** 물어야 한다. 존을 옮기거나 시야 묶음이 갱신되는 찰나에
  //     자원 맵이 잠깐 비는 판이 있어서, 한 번만 보면 **다 캐지도 않았는데 멎는다**
  //     (하네스가 실제로 그걸 잡았다: 도는 중인데 메뉴가 "멈추기"가 아니라 "벌목"이었다).
  let _goneStreak = 0;
  function _resourceGone(id) {
    let here = false;
    for (const c of conns.values()) { if (c.resources && c.resources.has(id)) { here = true; break; } }
    _goneStreak = here ? 0 : _goneStreak + 1;
    return _goneStreak >= 2;
  }
  //   ★★[T90 · §0-ⓐ] 메뉴에서 시작한 반복은 **누른 그 자연물을 끝까지 든다**(`resId` 고정).
  //     지목이 없던 때는 매 타가 최근접으로 흘렀다 — 걷다 보면 다른 나무를 베고 있었다.
  function toggleGatherLoop(resId) {
    if (window.__eRepeat) { stopGatherLoop(); showNotice('멈췄습니다.'); return; }
    sendPrimary({ type: 'gather', resId });                // 첫 타는 즉시(E 와 같다) · 지목해서
    _goneStreak = 0;
    startGatherLoop(() => _resourceGone(resId), resId);    // 다 캐면 저절로 멎는다
  }

  // ★★[T126] **말 걸기** — 보내는 것은 종전 `village_brief` 그대로다(새 메시지 0).
  //   ⚠어느 마을을 묻나: 서 있는 자리의 마을(`__evNearVid`)이 먼저다. 게이트 밖이면 그 사람이
  //     속한 마을(`tribeName` → `simVillages` 이름)을 보내고, **거절 문장은 서버가 낸다**
  //     ('마을 중심에서 너무 멀다'). 클라가 "너무 멀다"를 지어 쓰면 그게 곧 사본이다.
  //   ⚠답을 이 사람 것으로 알아보려면 물어본 사실을 기억해야 한다. **창에 안 건다** —
  //     `window.X` 를 두 파일이 대입하면 `test-client-globals ⑤c` 가 (옳게) 빨개진다.
  //     여기 `let` 하나를 두고, 받는 쪽은 `npcAskTake(pid)` 로 **가져가며 지운다**(대입은 이 파일 하나).
  //   ★★[T2368] **누구의 답인가는 답에 실린 `pid` 가 말한다**(물을 때 실어 보낸 것을 서버가 그대로 돌려준다).
  //     종전엔 `vid` + 6초 창으로 짝지어서, 하루 마감(장부 닫는 중)에 걸려 6초 넘게 늦은 답이 촌장 말로 떴다.
  //     시간(`NPC_WAIT_MS`)은 "…" 표시와 되묻기 막음에만 쓴다 — 물은 기록은 답 · 거절 · 새 접속까지 남는다(이름을 말하려고).
  const NPC_WAIT_MS = 60000;    // 답이 끝내 안 오는 판(그 사이 쓰러짐 등)에 "…" 가 영영 남지 않게 하는 안전망
  const _npcAsks = new Map();   // pid → { pid, name, vid, at, dots } — 묻고 아직 답을 못 받은 사람들
  let _npcAsk = null;           // 그 가운데 마지막에 누른 사람
  function npcAskTake(pid) {
    const a = _npcAsks.get(pid);
    if (!a) return null;
    _npcAsks.delete(pid);
    if (_npcAsk === a) _npcAsk = null;
    if (speechBubbles.get(pid) === a.dots) { speechBubbles.delete(pid); needsRedraw = true; }   // 그 사이 다른 말을 했으면 그 말은 둔다
    return a;
  }
  function npcAskReset() { for (const pid of [..._npcAsks.keys()]) npcAskTake(pid); }   // 새 접속 — 옛 소켓에 물은 답은 안 온다
  // 답의 임자 이름 — 물은 기록이 먼저, 없으면 지금 보이는 명부. 둘 다 없으면 null(촌장 말로 뜬다).
  function npcAnswerName(pid, ask) {
    if (ask) return ask.name;
    for (const c of conns.values()) { const o = c.others && c.others.get(pid); if (o) return o.name || ''; }
    return null;
  }
  // 그 사람이 지금 화면에 그려져 있나(안개 · 지붕 뒤 · 화면 밖이면 아니다) — 말풍선이 보일 자리인지 가른다.
  function npcOnScreen(pid) {
    const e = (_lastPeopleDrawn || []).find((p) => p.pid === pid);
    if (!e) return false;
    const s = worldAbsToScreen(e.wx, e.wy);
    return s.px >= 0 && s.py >= 0 && s.px <= cvW() && s.py <= cvH();
  }
  function talkToNpc(t) {
    let vid = window.__evNearVid;
    if (vid == null) {
      const tn = t.obj && t.obj.tribeName;
      for (const c of conns.values()) {
        if (!c.simVillages) continue;
        for (const v of c.simVillages) if (v.name === tn) { vid = v.id; break; }
        if (vid != null) break;
      }
    }
    if (vid == null) return;                       // 마을을 모르는 사람 — 물을 데가 없다(메뉴는 떴다)
    const was = _npcAsks.get(t.id);
    if (was && Date.now() - was.at < NPC_WAIT_MS) { _npcAsk = was; return; }   // ★[T2368] 답을 기다리는 사람 — 다시 묻지 않는다 · [T1310 클라 시계] 클라가 찍은 되묻기 시각과 견줌
    _npcAsk = { pid: t.id, name: (t.obj && t.obj.name) || '', vid, at: Date.now(),  // [T1310 클라 시계] 클라가 찍는 되묻기 시각
      dots: { text: '…', until: performance.now() + NPC_WAIT_MS } };
    _npcAsks.set(t.id, _npcAsk);
    speechBubbles.set(t.id, _npcAsk.dots);
    needsRedraw = true;
    sendPrimary({ type: 'village_brief', vid, pid: t.id });
  }

  // ── 우클릭 배선 ───────────────────────────────────────────────────────────
  //   ★★[§0-ⓑ 실측] 우클릭 하나를 **셋이 나눠 쓴다**. 순서를 정하려고 진짜 Chromium 에 물었다:
  //     `mousedown(2)` → `contextmenu` → (뗄 때) `mouseup(2)` → `auxclick(2)`
  //     ⇒ `contextmenu` 는 **누르는 순간** 온다. 600ms 를 눌러도 거기서 먼저 온다.
  //     그래서 "짧게 누름 vs 홀드" 를 `contextmenu` 에서는 **가를 수 없다**. 뗄 때 오는
  //     `auxclick` 이 그 자리다 — 거기서 누른 시간과 움직인 거리를 재면 타이머가 필요 없다.
  //   ⇒ 표(보고 §ⓑ):
  //     배치 모드     → 회전 (종전 · `contextmenu` 에서 · 메뉴 없음)
  //     홀드(>400ms 또는 ≥6px 이동) → 조준 (종전 · 메뉴 없음 — 조준 사수는 몸 위에서도 조준한다)
  //     짧게 누름 + 대상 있음        → **메뉴**
  //     짧게 누름 + 빈 땅            → 아무 일 없음 (종전 · 조준이 잠깐 켜졌다 꺼진다)
  //   ⚠조준(`_aiming`)은 **한 비트도 안 건드린다** — `mousedown` 이 켜고 `mouseup` 이 끈다(종전).
  //   ★★[T68 2차] 문턱을 250 → **400ms** 로 올렸다. 사람의 짧은 누름은 ~80ms 라 넉넉하고,
  //     조준 홀드와는 여전히 확실히 갈린다. 250 에서 올린 이유는 실측이다: 실클라 셋이 붙은
  //     2코어 상자에서 `mousedown` → `auxclick` 사이가 렌더 루프에 밀려 250 을 넘겼고,
  //     **옳은 탭이 홀드로 읽혀 메뉴가 안 떴다**(하네스가 한 판에서 그걸 잡았다).
  //     느린 기계의 사람도 같은 일을 겪는다 — 문턱이 낮으면 메뉴가 가끔 안 열린다.
  const RMB_TAP_MS = 400, RMB_TAP_PX = 6;
  let _rmbAt = 0, _rmbX = 0, _rmbY = 0;
  // ★★[T2370] 누른 시간은 **손이 누르고 뗀 때**(사건의 `timeStamp`)의 차다 — 종전엔 처리된 때(`performance.now()`)의 차라, 누름과 뗌 사이에
  //   긴 프레임이 끼면 30ms 탭도 홀드로 읽혀 메뉴가 안 떴다(거꾸로 누름이 늦게 처리되면 긴 홀드가 탭으로 읽혔다).
  //   뗀 때는 `mouseup(2)` 에서 적는다 — `auxclick` 은 브라우저가 뗌 뒤에 지어내는 사건이라 제 때를 따로 찍는 엔진이 있을 수 있다. 사건 순서 · 캡처는 안 만진다.
  //   지킴: 때가 없거나 거꾸로면(0 · NaN · 뗌이 누름보다 앞) 종전처럼 처리된 때로 잰다.
  let _rmbTs = 0, _rmbUpTs = 0;
  function rmbHeldMs(downTs, upTs, handledMs) { return (downTs > 0 && upTs >= downTs) ? upTs - downTs : handledMs; }
  // ★★[T813 2026-10-19] 손잡이 `T813_RMB_PRESS`(서버 env → welcome `uiCfg.rmbPress` · ★[T819 2026-10-20 · PM] 기본 **켬** · 되돌림 `=0` = 종전 그대로).
  //   우클릭을 **누르는 순간** 조준이 켜지고(`_aiming` — 30-n-net · 위 ⚠ 그대로) 렌더 루프가 화면 원점을 커서 쪽으로 민다
  //   (34-m 조준 시야 밀기 · 커서 거리의 절반 · 최대 `AIM_LOOK_PX` · τ `AIM_LOOK_TAU`). 종전 탭은 **뗄 때**의 원점(`_lastCamIso` = 직전
  //   프레임 — 누른 동안 이미 밀린 원점)으로 커서 밑을 짚는다 ⇒ 누른 동안 밀린 만큼 누른 자리의 그것이 아니라 옆의 땅 · 바위 ·
  //   다른 사람이 잡힌다(`e2e-verbs` ⑬ `["채굴"]` · ⑧-c — 실측 보고/T813 §2: 65ms 탭에 원점이 44px 밀려 짚은 점이 그 사람에서 23px ·
  //   누른 순간의 원점으로 셈하면 3px).
  //   켬 = 누를 때의 원점을 붙잡아 두고(프레임마다 새 객체라 붙잡은 값은 그대로다) 탭이면 그 원점으로 짚는다.
  //   조준 · 밀기 · 홀드 문턱 · 메뉴 글자 · 다른 짚기 자리(커서 이름표 · 조준선) 0 변 — 탭 메뉴가 짚는 원점 하나만 바뀐다.
  function t813On() { return !!(typeof uiCfg !== 'undefined' && uiCfg && uiCfg.rmbPress === true); }
  let _rmbCam = null;                    // 끔 = 늘 null(종전 그대로)
  let _rmbPeople = null;                 // ★[T1059] 누른 순간에 그려져 있던 사람들(T813 켬일 때 원점과 같이 붙잡는다 · 끔 = null → 뗄 때의 직전 프레임)
  let _lastMenuX = 0, _lastMenuY = 0;
  function bindVerbMenu() {
    const cv = canvas;
    if (!cv) return;
    cv.addEventListener('mousedown', (e) => {
      if (e.button !== 2) return;
      _rmbAt = performance.now(); _rmbX = e.clientX; _rmbY = e.clientY;
      _rmbTs = e.timeStamp; _rmbUpTs = 0;
      const seen = t813On() ? pickFrameAt(e.timeStamp) : null;   // ★[T2393] 누른 때 보이던 그 한 장
      _rmbCam = seen ? seen.cam : null;   // ★[T813] 누른 순간의 원점(같은 입력 차례 — 아직 이 누름의 밀기가 안 그려졌다)
      _rmbPeople = seen ? seen.people : null;   // ★[T1059] 그 원점으로 그린 그 프레임의 사람들(원점과 사람이 같은 화면)
    });
    cv.addEventListener('mouseup', (e) => { if (e.button === 2) _rmbUpTs = e.timeStamp; });   // ★[T2370] 뗀 때
    // ★★[T507] 커서 이름표 — 커서 밑(`pickAt` · 우클릭과 같은 층)의 이름 한 낱말. 새 패널 0 · 화면 규칙 B(먹선).
    cv.addEventListener('mousemove', (e) => verbTagMove(e));
    cv.addEventListener('mouseleave', () => verbTagHide());
    cv.addEventListener('auxclick', (e) => {
      if (e.button !== 2) return;
      if (placementMode) return;                       // 배치 회전은 `contextmenu` 몫(종전)
      const held = rmbHeldMs(_rmbTs, _rmbUpTs || e.timeStamp, performance.now() - _rmbAt);   // ★[T2370]
      const moved = Math.hypot(e.clientX - _rmbX, e.clientY - _rmbY);
      // ★[T82 ⓪ · 재민 판정] T68 이 여기 둔 진단 훅 `window.__rmbDbg` 는 **지웠다** —
      //   `__` 접두라도 진단 훅은 제품 코드에 안 남긴다(T57 규약). 그 훅이 제 값을 한 자리는
      //   `e2e-verbs` 의 "왜 안 떴나" 한 줄이었고, 그 답(고정 대기 → 기다림)은 이미 하네스에 박혔다.
      if (held > RMB_TAP_MS || moved > RMB_TAP_PX) return;   // 홀드였다 = 조준(종전)
      const rect = cv.getBoundingClientRect();
      const px = (e.clientX - rect.left) * ((cv === canvas ? cvW() : cv.width) / rect.width);    // ★[T1193] 본 캔버스면 CSS 크기(끔 = 종전 cv.width)
      const py = (e.clientY - rect.top) * ((cv === canvas ? cvH() : cv.height) / rect.height);
      const w = screenToWorldAbs(px, py, _rmbCam);   // ★[T813] 끔 = `_rmbCam` null → 종전 그대로(직전 프레임 원점)
      const t = pickAt(w.wx, w.wy, { live: true, drawn: _rmbPeople });   // ★[T1059] 끔(`pickTop` 없음)이면 `drawn` 은 안 읽힌다
      // ★★[T507] **물 칸**이면 메뉴를 서버의 답으로 짓는다 — 민물이냐 짠물이냐는 서버 술어(`isSeaTileLocal`)가 가른다.
      //   클라의 `isWaterAtAbs` 는 "물이냐"(그리기용 거울)까지만 묻는다 — 짠물 판정을 여기 옮겨 적지 않는다.
      if (t && t.kind === 'ground' && t507On() && ((typeof isWaterAtAbs === 'function' && isWaterAtAbs(t.absX, t.absY)) || (typeof isWellAtAbs === 'function' && isWellAtAbs(t.absX, t.absY)) || (typeof isStreamAtAbs === 'function' && isStreamAtAbs(t.absX, t.absY)))) {   // ★[T585] 개울 칸도 물 메뉴   // ★[T557] 우물 칸도 물 메뉴(서버 `look` 이 민물이라 답한다)
        verbLook(t.absX, t.absY, { cx: e.clientX, cy: e.clientY });
        return;
      }
      const verbs = verbsFor(t, null);
      if (!verbs.length) return;                       // 빈 땅·동사 없는 대상 = 메뉴 0(종전)
      _lastMenuX = e.clientX; _lastMenuY = e.clientY;
      showContextMenu(e.clientX, e.clientY, verbs.map((v) => ({ label: v.label, onClick: v.send })));
    });
  }

  // ══ ★★[T507 2026-09-29] 첫 30분의 문법 — 우클릭이 언제나 무언가를 말한다 ══════════════
  //   재민 실기: *"바닥에 우클릭을 해봐도 아무것도 안 뜨고, 채집을 어떻게 해야 하는지도 모르겠고."*
  //   캐논 §9.5: 팝업 벽·퀘스트 화살표·무료 보상 **없이** 세계와 손이 말한다 —
  //     빈 땅 = 걷기·살피기 · 물 = 마시기·담기(짠물이면 "짠물이다") · 커서 = 이름 한 낱말 · 제작 창 = 모자란 것이 회색.
  //   ★손잡이 `T507_VERBS`(서버 env → welcome `uiCfg.t507Verbs` · 기본 **켬**). 끄면 칸이 없어 옛 화면이다.
  //   ★판정은 한 줄도 여기서 안 짓는다: 살피기·물 종류는 서버 답(`look`), 이름은 서버 이름표(`itemKo`)·종 표.
  function t507On() { return !!(typeof uiCfg !== 'undefined' && uiCfg && uiCfg.t507Verbs); }

  // ── 걷기 — 키를 안 쥔 손이 그 자리로 걷는다(`31-m-move worldKeysDir` 가 묻는다) ──
  //   ★서버에 새 것 0 — 보내는 것은 종전 `input` 그대로(방향만 이 함수가 준다 · 예측·권위 동일 적분).
  //   ★멈추는 셋: 닿음(반경) · 키를 누름(`verbWalkCancel`) · 막힘(한동안 제자리 — 물가·바위·벽).
  //   막혔는데 `then` 이 있으면(물가로 걸어가서 마시기) 거기서 부른다 — 물 칸은 밟을 수 없어 늘 막혀서 선다.
  const WALK_ARRIVE_PX = 8;              // 걷기 — 셀 가운데에 거의 닿으면 선다
  const WALK_ADJ_PX = 40;                // 물가 — 물 칸 가운데에서 한 칸(32) 남짓이면 E 의 네 칸 안이다
  const WALK_STALL_MS = 700, WALK_STALL_PX = 4;   // 막힘 — 0.7초에 4px 도 못 가면(걸음 1초 ≈ 100px)
  let _walk = null;
  function verbWalkTo(x, y, r, then) {
    _walk = { x, y, r: r || WALK_ARRIVE_PX, then: then || null, px: myAbsPredicted.x, py: myAbsPredicted.y, at: performance.now() };
  }
  function verbWalkCancel() { _walk = null; }
  function verbWalkDir() {
    if (!_walk) return null;
    if (myIsDown || chatActive) { _walk = null; return null; }
    const done = () => { const f = _walk.then; _walk = null; if (f) f(); return null; };
    const dx = _walk.x - myAbsPredicted.x, dy = _walk.y - myAbsPredicted.y, d = Math.hypot(dx, dy);
    if (d <= _walk.r) return done();
    const now = performance.now();
    if (now - _walk.at > WALK_STALL_MS) {
      if (Math.hypot(myAbsPredicted.x - _walk.px, myAbsPredicted.y - _walk.py) < WALK_STALL_PX) {
        if (_walk.then) return done();
        _walk = null; showNotice('더는 갈 수 없습니다.'); return null;
      }
      _walk.px = myAbsPredicted.x; _walk.py = myAbsPredicted.y; _walk.at = now;
    }
    return { wx: dx / d, wy: dy / d };
  }

  // ── 살피기 — 서버에 한 번 묻고(`look`), 답을 띄운다. 물 칸이면 그 답으로 메뉴를 짓는다 ──
  //   좌표는 **주 존의 로컬**로 보낸다(서버 술어가 로컬을 받는다). 주 존 밖이면 묻지 않는다(그 존에 서 있지 않다).
  const LOOK_WAIT_MS = 1500;
  let _lookWait = null;   // { x, y, cx, cy, timer }
  function verbLook(absX, absY, menuAt) {
    const zm = (typeof zonesMeta !== 'undefined' && primaryZoneId) ? zonesMeta[primaryZoneId] : null;   // 오프셋은 존 설정 거울(연결 `meta` 는 재접속 찰나에 빈다)
    if (!zm) { if (menuAt) verbOpenWaterMenu({ absX, absY, cx: menuAt.cx, cy: menuAt.cy }, null); return; }
    const lx = absX - (zm.worldOffsetX || 0), ly = absY - (zm.worldOffsetY || 0);
    if (lx < 0 || ly < 0 || lx >= (zm.zoneWidth || 0) || ly >= (zm.zoneHeight || 0)) { showNotice('경계 너머입니다. 가까이 가서 살펴보십시오.'); return; }
    if (_lookWait && _lookWait.timer) clearTimeout(_lookWait.timer);
    _lookWait = { x: lx, y: ly, absX, absY, cx: menuAt ? menuAt.cx : null, cy: menuAt ? menuAt.cy : null, timer: null };
    if (menuAt) {
      // 답이 안 오면(끊김·옛 서버) 물 동사 없이 연다 — 메뉴가 **안 뜨는** 일은 없다.
      const w = _lookWait;
      w.timer = setTimeout(() => { if (_lookWait === w) { _lookWait = null; verbOpenWaterMenu(w, null); } }, LOOK_WAIT_MS);
    }
    sendPrimary({ type: 'look', x: lx, y: ly });
  }
  function verbsOnLook(msg) {
    const w = _lookWait;
    if (w && Math.abs(w.x - msg.x) < 0.5 && Math.abs(w.y - msg.y) < 0.5) {
      _lookWait = null;
      if (w.timer) clearTimeout(w.timer);
      if (w.cx !== null) { verbOpenWaterMenu(w, msg); return; }
    }
    if (msg.line) showNotice(msg.line);
  }
  // 물 메뉴 — 마시기 / 담기(병이 있을 때만) · 짠물이면 "짠물이다". 누르면 **걸어가서** 한다(물가 네 칸 안에서 서버가 판정).
  function verbOpenWaterMenu(w, msg) {
    const z = (typeof clientFindZoneAt === 'function') ? clientFindZoneAt(w.absX, w.absY) : null;
    const ox = z ? (z.worldOffsetX || 0) : 0, oy = z ? (z.worldOffsetY || 0) : 0;
    const tx = ox + Math.floor((w.absX - ox) / 32) * 32 + 16, ty = oy + Math.floor((w.absY - oy) / 32) * 32 + 16;
    const act = (name) => () => {
      const go = () => sendPrimary({ type: 'gather', water: name });
      if (Math.hypot(tx - myAbsPredicted.x, ty - myAbsPredicted.y) <= WALK_ADJ_PX) go();
      else verbWalkTo(tx, ty, WALK_ADJ_PX, go);
    };
    const bottles = (msg && msg.bottles) || 0, vk = msg && msg.vessel;   // 그릇은 서버 답이 준다(품목 키 · 가진 수)
    const items = [];
    if (msg && msg.water === 'fresh') {
      items.push({ label: '마시기', onClick: act('drink') });
      if (bottles > 0 && vk) items.push({ label: `병에 담기 — ${itemKo(vk)} ${bottles}`, onClick: act('fill') });
    } else if (msg && msg.water === 'sea') {
      items.push({ label: '짠물 살피기', onClick: () => showNotice(msg.say || msg.line) });
      if (bottles > 0 && vk) items.push({ label: `짠물 뜨기 — ${itemKo(vk)} ${bottles}`, onClick: act('fill') });
    }
    items.push({ label: '걷기', onClick: () => verbWalkTo(tx, ty, WALK_ADJ_PX) });
    items.push({ label: '살피기', onClick: () => (msg && msg.line) ? showNotice(msg.line) : verbLook(w.absX, w.absY, null) });
    _lastMenuX = w.cx; _lastMenuY = w.cy;
    showContextMenu(w.cx, w.cy, items);
  }

  // ══ ★★[T1207 2026-11-07] 영토 넓히기 — 우클릭 → 값 미리 보기 → 걸어가서 그 셀 곁에서 일한다(서버 시계) → 말뚝 통나무 → 영토 ══
  //   판정은 한 줄도 여기서 안 짓는다: 맞닿음 · 값(개간 분 · 통나무) · 자격 · 나무 · 짐은 서버(`terr_quote` · `terr_work`)가 답한다.
  //   일은 0.5초마다 한 손짓(`terr_work`) — 서버가 그 셀 곁에서 보낸 시간만 센다(곁을 두 칸 넘게 떠나면 여기서 멈춘다).
  function t1207On() { return !!(typeof uiCfg !== 'undefined' && uiCfg && uiCfg.t1207); }
  const TERR_STROKE_MS = 500, TERR_LEAVE_PX = 80, TERR_SAY_MS = 3000;
  let _terrAsk = null, _terrLoop = null, _terrSaidAt = 0;
  function _terrLocal(absX, absY) {
    const zm = (typeof zonesMeta !== 'undefined' && primaryZoneId) ? zonesMeta[primaryZoneId] : null;
    if (!zm) return null;
    const lx = absX - (zm.worldOffsetX || 0), ly = absY - (zm.worldOffsetY || 0);
    if (lx < 0 || ly < 0 || lx >= (zm.zoneWidth || 0) || ly >= (zm.zoneHeight || 0)) return null;
    const ox = zm.worldOffsetX || 0, oy = zm.worldOffsetY || 0;
    return { lx, ly, tx: ox + Math.floor(lx / 32) * 32 + 16, ty: oy + Math.floor(ly / 32) * 32 + 16 };
  }
  function verbTerrQuote(absX, absY) {
    const L = _terrLocal(absX, absY);
    if (!L) { showNotice('경계 너머입니다. 가까이 가서 넓히십시오.'); return; }
    _terrAsk = { lx: L.lx, ly: L.ly, tx: L.tx, ty: L.ty, cx: _lastMenuX, cy: _lastMenuY };
    sendPrimary({ type: 'terr_quote', x: L.lx, y: L.ly });
  }
  function terrStop(say) {
    if (_terrLoop) { clearInterval(_terrLoop); _terrLoop = null; }
    if (say) showNotice(say);
  }
  function terrStart(a) {
    terrStop();
    const go = () => {
      sendPrimary({ type: 'terr_work', x: a.lx, y: a.ly });
      _terrLoop = setInterval(() => {
        if (myIsDown || chatActive) { terrStop('영토 넓히기를 멈췄습니다.'); return; }
        if (Math.hypot(a.tx - myAbsPredicted.x, a.ty - myAbsPredicted.y) > TERR_LEAVE_PX) { terrStop('넓히던 칸을 떠나 영토 넓히기를 멈췄습니다.'); return; }
        sendPrimary({ type: 'terr_work', x: a.lx, y: a.ly });
      }, TERR_STROKE_MS);
    };
    if (Math.hypot(a.tx - myAbsPredicted.x, a.ty - myAbsPredicted.y) <= WALK_ADJ_PX) go();
    else verbWalkTo(a.tx, a.ty, WALK_ADJ_PX, go);
  }
  function verbsOnTerr(msg) {
    if (msg.type === 'terr_quote') {
      const a = _terrAsk; _terrAsk = null;
      if (!msg.ok) { showNotice(msg.err || '영토를 넓힐 수 없는 칸입니다.'); return; }
      if (!a) return;
      const lab = `넓히기 — 개간 ${(+msg.laborMin).toFixed(1)}분 · 통나무 ${msg.wood}개(가진 것 ${msg.have}개) · 값 ×${(+msg.m).toFixed(2)}`;
      const why = `크기 ×${(+msg.size).toFixed(2)} · 모양 ×${(+msg.shape).toFixed(2)} — ${msg.name} ${msg.S}칸`;
      _lastMenuX = a.cx; _lastMenuY = a.cy;
      showContextMenu(a.cx, a.cy, [
        { label: lab, onClick: () => terrStart(a) },
        { label: why, onClick: () => showNotice(`멀고(중심에서 ${msg.r}칸 · 둥근 반지름 ${msg.R}칸) 클수록 비쌉니다. ${why}.`) },
        { label: '그만두기', onClick: () => {} },
      ]);
      return;
    }
    if (msg.type === 'terr_progress') {
      const now = performance.now();
      if (msg.short > 0) { terrStop(); return; }   // 개간은 끝났고 통나무가 모자란다(서버 알림이 말한다) — 손짓을 멈춘다
      if (now - _terrSaidAt >= TERR_SAY_MS || !(msg.done > 0)) { _terrSaidAt = now; showNotice(`개간 ${msg.done}/${msg.need}분 · 말뚝 통나무 ${msg.wood}개`); }
      return;
    }
    if (msg.type === 'terr_done') { terrStop(); return; }   // 알림은 서버가 낸다
    if (msg.type === 'terr_stop') { terrStop(msg.err || '영토 넓히기를 멈췄습니다.'); return; }
    if (msg.type === 'terr_info' || msg.type === 'terr_pick' || msg.type === 'terr_pull_progress' || msg.type === 'harvest_confirm') t1238OnMsg(msg);
  }

  // ══ ★★[T1238 2026-11-09 · ★재민 11-09 영토 v2] 끌어 고르기 · 칸 진척 · 값 묶음 합 · 취소 · 말뚝 뽑기 · 빠지는 칸 · 남의 작물 확인 ══
  //   판정은 한 줄도 여기서 안 짓는다 — 맞닿은 칸 · 고를 수 있는 칸 · 값 · 진척 · 빠지는 날 · 벌점은 서버(`terr_info` · `terr_pick` · `harvest_confirm`)가 답한다.
  //   손잡이 = welcome `uiCfg.t1238`(서버 `T1238_TERR_V2` — 끔이면 칸이 없어 아래가 하나도 안 선다).
  function t1238On() { return !!(typeof uiCfg !== 'undefined' && uiCfg && uiCfg.t1238); }
  let _t1238Info = null, _t1238Front = null, _t1238Jobs = null, _t1238Posts = null, _t1238Decay = null;
  let _t1238Drag = null, _t1238Rect = null, _t1238PullLoop = null, _t1238InfoAt = 0;
  function t1238AskInfo() { if (t1238On()) { _t1238InfoAt = performance.now(); sendPrimary({ type: 'terr_info' }); } }
  function _t1238Key(cx, cy) { return cx + ',' + cy; }
  function _t1238CellAt(absX, absY) { const L = _terrLocal(absX, absY); return L ? { cx: Math.floor(L.lx / 32), cy: Math.floor(L.ly / 32), L } : null; }
  function _t1238Index(info) {
    _t1238Info = info && !info.none ? info : null;
    _t1238Front = new Set(); _t1238Jobs = new Map(); _t1238Posts = new Map(); _t1238Decay = new Map();
    if (!_t1238Info) return;
    const f = info.frontier || []; for (let i = 0; i < f.length; i += 2) _t1238Front.add(_t1238Key(f[i], f[i + 1]));
    const j = info.jobs || []; for (let i = 0; i < j.length; i += 5) _t1238Jobs.set(_t1238Key(j[i], j[i + 1]), { pct: j[i + 2], w: j[i + 3], wood: j[i + 4] });
    const p = info.posts || []; for (let i = 0; i < p.length; i += 3) _t1238Posts.set(_t1238Key(p[i], p[i + 1]), p[i + 2]);
    const d = info.decay || []; for (let i = 0; i < d.length; i += 3) _t1238Decay.set(_t1238Key(d[i], d[i + 1]), d[i + 2]);
  }
  //   우클릭 칸 — 맞닿은 칸이면 끌어 고르기 · 고른 칸이면 일 · 말뚝 박힌 칸이면 뽑기 · 고른 칸이 있으면 내려놓기
  function t1238Verbs(absX, absY) {
    const out = [];
    if (!_t1238Info && performance.now() - _t1238InfoAt > 2000) t1238AskInfo();
    const c = _t1238CellAt(absX, absY); if (!c || !_t1238Info) return out;
    const k = _t1238Key(c.cx, c.cy);
    const job = _t1238Jobs.get(k);
    if (job) out.push({ label: `개간 · 말뚝 — 진척 ${job.pct}% · 박은 통나무 ${job.w}/${job.wood}`, send: () => terrStart({ lx: c.L.lx, ly: c.L.ly, tx: c.L.tx, ty: c.L.ty }) });
    if (_t1238Posts.has(k)) out.push({ label: `말뚝 뽑기 — 박힌 통나무 ${_t1238Posts.get(k)}개(썩은 몫은 부러집니다)`, send: () => t1238PullStart(c.L) });
    if (_t1238Front.has(k)) out.push({ label: '영토 넓히기 — 끌어서 고르기', send: () => t1238DragBegin() });
    if (_t1238Jobs.size) out.push({ label: `고른 칸 내려놓기(${_t1238Jobs.size}칸 · 한 일은 땅에 남습니다)`, send: () => sendPrimary({ type: 'terr_cancel', all: false }) });
    if (_t1238Decay.has(k)) out.push({ label: `묵히는 칸 — ${_t1238Decay.get(k)}날 뒤 영토에서 빠집니다(쓰면 그날부터 다시 셉니다)`, send: () => {} });
    return out;
  }
  //   끌어 고르기 — 왼쪽 단추를 누른 채 끈다(창 단계 잡이 — 그 사이 걷기 클릭은 먹힌다) · Esc = 그만두기
  function _t1238Px(e) {
    const cv = canvas, rect = cv.getBoundingClientRect();
    return { px: (e.clientX - rect.left) * (cvW() / rect.width), py: (e.clientY - rect.top) * (cvH() / rect.height) };
  }
  function _t1238CellOfEvent(e) { const q = _t1238Px(e), w = screenToWorldAbs(q.px, q.py); return _t1238CellAt(w.wx, w.wy); }
  function t1238DragBegin() {
    t1238DragEnd();
    showNotice('넓힐 땅을 끌어서 고르십시오 — 왼쪽 단추를 누른 채 끄십시오(Esc 그만두기).');
    const st = { a: null, b: null };
    const down = (e) => { if (e.button !== 0) return; e.stopImmediatePropagation(); e.preventDefault(); st.a = _t1238CellOfEvent(e); st.b = st.a; _t1238Rect = st.a ? [st.a.cx, st.a.cy, st.a.cx, st.a.cy] : null; };
    const move = (e) => { if (!st.a) return; const c = _t1238CellOfEvent(e); if (c) { st.b = c; _t1238Rect = [st.a.cx, st.a.cy, c.cx, c.cy]; needsRedraw = true; } };
    const up = (e) => {
      if (e.button !== 0 || !st.a) return;
      e.stopImmediatePropagation(); e.preventDefault();
      const r = _t1238Rect; t1238DragEnd(true);
      if (!r) return;
      _t1238Drag = { rect: r, mx: e.clientX, my: e.clientY };
      sendPrimary({ type: 'terr_pick', x0: r[0], y0: r[1], x1: r[2], y1: r[3] });
    };
    const click = (e) => { if (e.button === 0) { e.stopImmediatePropagation(); e.preventDefault(); } };
    _t1238Drag = { st, down, move, up, click, live: true };   // Esc = 그만두기는 `50-i-panel` 의 Esc 한 손이 부른다(★[T2339])
    window.addEventListener('mousedown', down, true); window.addEventListener('mousemove', move, true);
    window.addEventListener('mouseup', up, true); window.addEventListener('click', click, true);
  }
  function t1238DragLive() { return !!(_t1238Drag && _t1238Drag.live); }
  function t1238DragEnd(keepRect) {
    const d = _t1238Drag;
    if (d && d.live) {
      window.removeEventListener('mousedown', d.down, true); window.removeEventListener('mousemove', d.move, true);
      window.removeEventListener('mouseup', d.up, true);
      setTimeout(() => window.removeEventListener('click', d.click, true), 0);   // 뗀 뒤 오는 클릭 하나까지 먹는다(걷기로 새지 않게)
    }
    _t1238Drag = null;
    if (!keepRect) _t1238Rect = null;
    needsRedraw = true;
  }
  //   말뚝 뽑기 — 영토 넓히기와 같은 손짓(0.5초마다 · 곁을 떠나면 멈춘다)
  function t1238PullStop(say) { if (_t1238PullLoop) { clearInterval(_t1238PullLoop); _t1238PullLoop = null; } if (say) showNotice(say); }
  function t1238PullStart(L) {
    t1238PullStop(); terrStop();
    const go = () => {
      sendPrimary({ type: 'terr_pull', x: L.lx, y: L.ly });
      _t1238PullLoop = setInterval(() => {
        if (myIsDown || chatActive) { t1238PullStop('말뚝 뽑기를 멈췄습니다.'); return; }
        if (Math.hypot(L.tx - myAbsPredicted.x, L.ty - myAbsPredicted.y) > TERR_LEAVE_PX) { t1238PullStop('말뚝 곁을 떠나 뽑기를 멈췄습니다.'); return; }
        sendPrimary({ type: 'terr_pull', x: L.lx, y: L.ly });
      }, TERR_STROKE_MS);
    };
    if (Math.hypot(L.tx - myAbsPredicted.x, L.ty - myAbsPredicted.y) <= WALK_ADJ_PX) go();
    else verbWalkTo(L.tx, L.ty, WALK_ADJ_PX, go);
  }
  function t1238OnMsg(msg) {
    if (msg.type === 'terr_info') { _t1238Index(msg); t1238PullStop(); needsRedraw = true; return; }
    if (msg.type === 'terr_pull_progress') {
      const now = performance.now();
      if (now - _terrSaidAt >= TERR_SAY_MS || !(msg.done > 0)) { _terrSaidAt = now; showNotice(`말뚝 뽑기 ${msg.done}/${msg.need}분 · 박힌 통나무 ${msg.logs}개 중 ${msg.back}개를 거둡니다`); }
      return;
    }
    if (msg.type === 'terr_pick') {
      if (msg.commit) { _t1238Rect = null; needsRedraw = true; if (!msg.ok) showNotice(msg.err || '고르지 못했습니다.'); return; }
      const d = _t1238Drag; _t1238Drag = null;
      if (!msg.ok) { _t1238Rect = null; needsRedraw = true; showNotice(msg.err || '고를 칸이 없습니다.'); return; }
      const r = d && d.rect ? d.rect : msg.rect;
      _t1238Rect = msg.rect || r; needsRedraw = true;
      const lab = `고르기 — ${msg.cells.length}칸 · 개간 ${Math.round(msg.laborMin)}분(1분 = 실제 1초) · 말뚝 통나무 ${msg.wood}개(가진 것 ${msg.have}개)`;
      const mx = d ? d.mx : _lastMenuX, my = d ? d.my : _lastMenuY;
      showContextMenu(mx, my, [
        { label: lab, onClick: () => sendPrimary({ type: 'terr_go', x0: r[0], y0: r[1], x1: r[2], y1: r[3] }) },
        { label: '그만두기', onClick: () => { _t1238Rect = null; needsRedraw = true; } },
      ]);
      return;
    }
    if (msg.type === 'harvest_confirm') {
      const lab = `거두기 — ${msg.owner}의 ${msg.kind === 'claim' ? '사유지' : '영토'} · ${msg.cropKo} ${msg.units}단위 · 벌점 ${msg.vp}`;
      showContextMenu(_lastMenuX || Math.round(innerWidth / 2), _lastMenuY || Math.round(innerHeight / 2), [
        { label: lab, onClick: () => sendPrimary({ type: 'harvest', confirm: 1 }) },
        { label: '그만두기', onClick: () => {} },
      ]);
    }
  }
  //   화면 — 고른 칸(진척) · 끄는 네모 · 맞닿은 칸(끄는 동안만) · 빠지는 칸(한 해 안) · 박힌 말뚝 — 렌더 루프의 마을 영토 갈래가 그 마을에서 부른다
  function t1238DrawOverlay(ctx, v, sc, S, seen) {
    if (!t1238On() || !_t1238Info) return;
    if ((v.id | 0) !== (_t1238Info.vid | 0)) return;
    const quad = (cx, cy) => { const a = sc(cx * S, cy * S), b = sc((cx + 1) * S, cy * S), c = sc((cx + 1) * S, (cy + 1) * S), d = sc(cx * S, (cy + 1) * S); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); };
    const each = (m, fn) => { for (const [k, val] of m) { const i = k.indexOf(','), cx = +k.slice(0, i), cy = +k.slice(i + 1); if (seen(cx, cy)) fn(cx, cy, val); } };
    if (_t1238Rect || (_t1238Drag && _t1238Drag.live)) {   // 끄는 동안 — 고를 수 있는 맞닿은 칸
      ctx.fillStyle = 'rgba(240,230,160,0.10)'; ctx.beginPath(); each(new Map([..._t1238Front].map((k) => [k, 1])), (cx, cy) => quad(cx, cy)); ctx.fill();
    }
    if (_t1238Decay.size) { ctx.fillStyle = 'rgba(200,120,60,0.18)'; ctx.beginPath(); each(_t1238Decay, (cx, cy) => quad(cx, cy)); ctx.fill(); }
    if (_t1238Jobs.size) {
      ctx.fillStyle = 'rgba(120,170,230,0.22)'; ctx.beginPath(); each(_t1238Jobs, (cx, cy) => quad(cx, cy)); ctx.fill();
      ctx.fillStyle = 'rgba(230,240,255,0.95)'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center';
      each(_t1238Jobs, (cx, cy, j) => { const p = sc(cx * S + S / 2, cy * S + S / 2); ctx.fillText(`${j.pct}%`, p.x, p.y + 3); });
      ctx.textAlign = 'start';
    }
    if (_t1238Posts.size) { ctx.fillStyle = 'rgba(120,80,40,0.9)'; each(_t1238Posts, (cx, cy) => { const p = sc(cx * S + S / 2, cy * S + S / 2); ctx.fillRect(p.x - 2, p.y - 8, 4, 10); }); }
    if (_t1238Rect) {
      const r = _t1238Rect, x0 = Math.min(r[0], r[2]), x1 = Math.max(r[0], r[2]) + 1, y0 = Math.min(r[1], r[3]), y1 = Math.max(r[1], r[3]) + 1;
      const a = sc(x0 * S, y0 * S), b = sc(x1 * S, y0 * S), c = sc(x1 * S, y1 * S), d = sc(x0 * S, y1 * S);
      ctx.strokeStyle = 'rgba(250,235,150,0.95)'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
    }
  }
  // ★[T1238] 시험 손잡이 `window.__t1238()`(e2e-village 켬 절이 읽는다) — 대입이 아니라 함수 선언이다: 최상위 실행문 0(클라 감사 ③ · 새 실행문은 99-main 에만)
  //   classic 스크립트의 최상위 함수 선언은 그대로 window 이름이 된다(① 중복 · ② 브라우저 전역 감사가 그 이름을 본다)
  function __t1238() { return { on: t1238On(), info: _t1238Info ? { vid: _t1238Info.vid, size: _t1238Info.size, front: _t1238Front.size, jobs: _t1238Jobs.size, posts: _t1238Posts.size, decay: _t1238Decay.size } : null, rect: _t1238Rect, drag: !!(_t1238Drag && _t1238Drag.live) }; }

  // ── 커서 이름표 — `pickAt`(우클릭과 같은 층)의 이름 한 낱말 ──
  //   이름은 **서버 이름표**(`itemKo` · 없으면 안 띄운다 — 영문 키가 뜨느니 없는 게 낫다) · 나무는 종 표(`tree_species.json`)가 먼저.
  const TAG_EVERY_MS = 80;
  let _tagEl = null, _tagAt = 0;
  function verbTagName(t) {
    if (!t) return null;
    const lab = (k) => { if (!k) return null; const v = itemKo(k); return (v && v !== k) ? v : null; };
    if (t.kind === 'player') return (t.obj && t.obj.name) || null;
    if (t.kind === 'nature') {
      const r = t.obj || {};
      if (r.type === 'tree' && r.sp && typeof TREE_SPECIES !== 'undefined' && TREE_SPECIES.ok
          && TREE_SPECIES.byId[r.sp] && TREE_SPECIES.byId[r.sp].ko) return TREE_SPECIES.byId[r.sp].ko;
      return lab(r.type);
    }
    if (t.kind === 'item') return lab(t.obj && (t.obj.item || t.obj.type));
    if (t.kind === 'site' || t.kind === 'chest') return lab(t.obj && t.obj.type) || lab(t.obj && ('item_' + t.obj.type));
    if (t.kind === 'fire') return (t.obj && t.obj.data && t.obj.data.fire && t.obj.data.fire.lit === false) ? '꺼진 모닥불' : '모닥불';   // ★[T1565]
    return null;
  }
  function verbTagHide() { if (_tagEl) _tagEl.hidden = true; }
  function verbTagMove(e) {
    if (!t507On()) { verbTagHide(); return; }
    const now = performance.now();
    if (now - _tagAt < TAG_EVERY_MS) return;
    _tagAt = now;
    const cv = canvas, rect = cv.getBoundingClientRect();
    const w = screenToWorldAbs((e.clientX - rect.left) * (cvW() / rect.width), (e.clientY - rect.top) * (cvH() / rect.height));   // ★[T1193] cv = canvas — 켬이면 CSS 크기
    const name = verbTagName(pickAt(w.wx, w.wy, { live: true }));
    if (!name) { verbTagHide(); return; }
    if (!_tagEl) {
      _tagEl = document.createElement('div');
      _tagEl.id = 'cursorTag';
      _tagEl.style.cssText = 'position:fixed;pointer-events:none;z-index:99990;background:rgba(var(--pane-rgb), 0.92);'
        + 'border:1px solid var(--line);color:var(--fg-strong);font:12px sans-serif;padding:2px 6px;white-space:nowrap';
      document.body.appendChild(_tagEl);
    }
    _tagEl.textContent = name;
    _tagEl.style.left = (e.clientX + 14) + 'px';
    _tagEl.style.top = (e.clientY + 12) + 'px';
    _tagEl.hidden = false;
  }

