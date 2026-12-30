// @@split:30-n-net — N 네트워크 — boot·연결·헬스

  function sendPrimary(obj) {
    const c = conns.get(primaryZoneId);
    if (c && c.ws.readyState === 1) c.ws.send(JSON.stringify(obj));
  }
  // ★★[11차 T4에서 드러난 좌표계 결함] 커서 배치 좌표(atX/atY)는 **존 로컬**로 보내야 한다.
  //   서버의 player.x는 존 로컬인데(클라가 welcome에서 worldOffsetX를 더해 절대로 만든다),
  //   지금까지 클라는 화면 역투영한 **절대** 좌표를 그대로 실어 보냈다. worldOffset이 0인 존(canadia)에선
  //   두 값이 같아 아무 문제가 없었지만, 한반도(offset 409,984px)에선 거리 검사가 **항상** 실패한다
  //   ("너무 멀어서 …") — 움집터·길드 곳간·아이템 배치가 전부 같은 결함을 공유했다.
  //   여기서 한 번에 로컬로 접어 보낸다(서버 계약은 그대로, 클라가 프레임을 맞춘다).
  function absToLocalAt(obj) {
    const c = conns.get(primaryZoneId);
    const ox = (c && c.meta && c.meta.worldOffsetX) || 0, oy = (c && c.meta && c.meta.worldOffsetY) || 0;
    if (typeof obj.atX === 'number') obj.atX -= ox;
    if (typeof obj.atY === 'number') obj.atY -= oy;
    return obj;
  }
  function sendPrimaryAt(obj) { return sendPrimary(absToLocalAt(obj)); }
  // ★★[T235 2026-09-13] **central 을 직접 안 부른다 — 존에게 말한다.**
  //   여태 다섯 문(`/market/order`·`/market/cancel`·`/war/declare`·`/war/end`·`/tribe/leave`)을
  //   클라가 `fetch` 로 직접 불렀고, 본문의 `player_id`·길드 id 를 central 이 **그대로 믿었다**.
  //   ⇒ 바깥에서 남의 이름으로 부를 수 있었다(다섯 전부 실측 · 보고 T235 §0-ⓐ).
  //   ★새 인증을 만들지 않는다 — **ws 접속이 본인이다.** 존이 제가 아는 신원을 붙여 안 문을 부른다.
  //   ★다섯이 **한 문법**이다: `central_call` 한 종류로 보내고 `central_result` 한 종류로 받는다.
  //     (새 화면 0 · 새 표 0 — 부르는 자리만 바뀐다.)
  //   ★[T245 2026-09-13] 같은 길로 **넷이 더 왔다**(`market/orders`·`tribe/info`·`tribe/create`·`tribe/join`).
  //     문만 늘고 문법은 그대로다 — 새 전역 0 · 새 규약 0(T235 §1 이 정한 그것).
  const _centralWait = new Map();   // door → resolve
  function centralCall(door, extra, timeoutMs) {
    return new Promise((resolve) => {
      const prev = _centralWait.get(door);
      if (prev) { try { prev({ error: '앞의 요청이 취소되었습니다.' }); } catch (e) {} }
      _centralWait.set(door, resolve);
      const t = setTimeout(() => { if (_centralWait.get(door) === resolve) { _centralWait.delete(door); resolve({ error: '응답이 없습니다. 잠시 뒤 다시 해 보십시오.' }); } }, timeoutMs || 8000);
      _centralWait.set(door, (d) => { clearTimeout(t); resolve(d); });
      sendPrimary(Object.assign({ type: 'central_call', door }, extra || {}));
    });
  }
  window.__centralCall = centralCall;
  // 미니맵 등 외부에서 호출 가능하게 노출
  window.__sendPrimary = sendPrimary;
  window.__sendPrimaryAt = sendPrimaryAt;
  window.__getInv = () => ({ ...inventory });   // ★진단 훅(읽기 전용) — 재료 선납 차감 실측용
  // ★[빈손 시작 2026-08-28] 도구·장비 진단 훅(읽기 전용) — `e2e-emptystart` 가 두 단 사다리를 밟는 데 쓴다.
  window.__getTools = () => (toolItems || []).map((t) => ({ ...t }));
  window.__getEquipped = () => equipped || null;
  // ★[빈손 시작 2026-08-28] 내구도 함께 노출 — 하네스가 "자작 vs 정품"의 **층**을 화면 값으로 잰다(읽기 전용).
  window.__getEquipment = () => (equipment || []).map((e) => ({ type: e.type, id: e.id, dura: e.dura, durMax: e.durMax }));
  window.__getPrimaryZoneId = () => primaryZoneId;
  // ★[2026-08-03f 배치 13] 진단 훅 — **내 영속 신원**(등록 계정이면 username, 게스트면 anon_<고정>).
  //   토큰은 **노출하지 않는다** — 하네스도 localStorage 에서 직접 읽는다(코드가 값을 흘리지 않게).
  window.__getPlayerId = () => myPlayerId;
  // ★[배산임수 감사 2026-08-29] 게이지 진단 훅 — 하네스가 "둠벙에서 실제로 마셔지는가"를 화면 값으로 잰다(읽기 전용).
  window.__calendar = () => (myCalendar ? JSON.parse(JSON.stringify(myCalendar)) : null);
  // ★[T728 ④] 날짜도 **같은 공식**으로 넘긴다 — 서버 시각(`worldNow()` = 클라 시각 + 다시 잰 차)이 다음 날 경계에 닿으면 그 자리에서.
  //   (종전: 마감 끝 방송을 기다려 HUD 06:00 보다 1~3초 늦게 넘어갔다.) 서버가 다음 날짜를 안 실으면(끔) 아무것도 안 한다.
  function _t728CalTick() {
    if (!myCalNext || !myCalAt || typeof worldNow !== 'function') return;
    if (worldNow() < myCalAt) return;
    myCalendar = myCalNext; myCalNext = null; myCalAt = 0;
    try { updateHud(); } catch (e) {}
  }
  window.__t728Clock = () => ({ offset: worldClock ? worldClock.serverNowOffset : null, iv: worldClock && worldClock._t728Iv ? worldClock._t728Iv.slice() : null, cal: myCalendar ? myCalendar.day : null, next: myCalNext ? myCalNext.day : null, at: myCalAt });
  window.__wx = () => (myWeather ? JSON.parse(JSON.stringify(myWeather)) : null);   // ★[온도] 하네스 훅(읽기 전용)
  // ★[옷 티어 2026-08-31] 장비 진단 훅(읽기 전용) — 하네스가 '무엇을 입었나'를 화면 상태로 잰다.
  window.__equipState = () => JSON.parse(JSON.stringify({ equipment: equipment || [], slots: equipSlots || {} }));
  window.__getGauges = () => ({ hunger: myHunger, thirst: myThirst, vp: myVp,
    stam: myStam, stamLock: myStamLock, canSprint: myCanSprint, recover: myRecover });
  // ★[시설 제작창 2026-08-29] 진단 훅 — 하네스가 "창이 실제로 열렸는가 · 대기열이 도는가"를 화면 상태로 잰다(읽기 전용).
  window.__getFacility = () => myFacility;
// @@moved:6049

  // === 부트 ===
  async function boot() {
    const res = await fetch('/zones');
    const data = await res.json();
    _lob.mk.zones = performance.now();   // ★[T962] 때 표시
    _gimgCfg(data.lobbyLazy === true, data.gimgMap);   // ★[T1123] 손잡이 `T1123_LOBBY_LAZY`(central /zones 칸 · 켬 기본) — 칸이 없으면 게임 그림 문을 곧바로 연다(00-const `_gimgCfg`) · ★[T1131] `gimgMap`(손잡이 `T1131_WEBP`) — 그림 매니페스트 주소 · 칸이 있으면 문이 표를 받은 뒤 열린다
    zonesMeta = data.zones;
    marketplaceUrl = data.marketplaceUrl || '';
    handoffCommit = (typeof data.handoffCommit === 'number' && data.handoffCommit > 0) ? data.handoffCommit : 0;
    _firstWait = data.firstWait === true;   // ★[T1024] 손잡이 `T1024_FIRST_WAIT`(central /zones 칸 · 켬 기본) — 첫 재시도도 백오프 간격을 기다린다(33-m-conn `ensurePrimaryConnection`)
    _vilCfg(data.vilSlice === true);   // ★[T982] 손잡이 `T962_VIL_SLICE`(central /zones 칸 · 켬 기본) — 기다리던 마을 그림 굽기를 그 칸대로 시작한다(20-r2 `_vilCfg`)
    if (data.gtPrewarm === true) _gtPrewarm(data.gtSlice === true);   // ★[T991] `gtSlice` 칸(손잡이 `T991_GT_SLICE` · 끔 기본)이면 데우기 둘을 판당 예산으로 쪼갠다   // ★[T937] 손잡이 `T937_GT_PREWARM`(central /zones 칸) — 로비에서 지면 굽기 준비 둘을 미리(끔이면 안 탄다)   // ★[T604 추신3] 해안 경계 앞 바다 지킴 폭(서버 정본 · 아래 굽기 전에)
    // Phase 14.46-b-mini: 모든 zone water tiles 사전 계산 (~수만 tiles, ~100ms)
    { const tW = performance.now(); try { precomputeAllWaterTiles(); } catch (e) { console.warn('water tile compute fail:', e); } _lobStep('물 타일 미리 셈(precomputeAllWaterTiles)', tW); }   // ★[T962] 로비 일 표

    // 2D 그리드 월드 크기 계산
    worldWidth = 0;
    worldHeight = 0;
    for (const z of Object.values(zonesMeta)) {
      worldWidth = Math.max(worldWidth, z.worldOffsetX + (z.zoneWidth || 100000));
      worldHeight = Math.max(worldHeight, (z.worldOffsetY || 0) + (z.zoneHeight || 100000));
    }

    // localStorage에서 이전 프로필 복원 (패스워드는 저장 안 함 — 매번 입력)
    const savedName = localStorage.getItem('durango_username');
    if (savedName) document.getElementById('name').value = savedName;
    const savedColor = localStorage.getItem('durango_color');
    myColor = savedColor && COLORS.includes(savedColor) ? savedColor : COLORS[0];
    // ★[배치 13] 게스트 영속 신원 토큰 복원 — 이게 있으면 서버가 **같은 사람**으로 맞아 준다.
    //   화면에 표시하지 않는다(입력칸도 없다). 브라우저를 청소하면 새 사람이 되는 것이 정상이다.
    try { myGuestToken = localStorage.getItem(GUEST_TOKEN_KEY) || ''; } catch (e) { myGuestToken = ''; }

    // ★★[T66 · 재민 확정 3] **색 선택은 없앴다.** 팔레트 UI(`#colorPicker`)와 그 코드가 여기 있었다.
    //   ⚠서버 접점 0: `?color=` 는 `#rrggbb` 일 때만 서버가 쓰고 아니면 자기 기본값을 쓴다(zone.js 실측).
    //     클라는 종전 기본값 `COLORS[0]` 을 그대로 보낸다 — 위 `myColor` 초기화가 이미 그 값이다.
    const sel = document.getElementById('startZone');
    // ★[로비 죽은 존 UX] central의 /zones는 각 존 /health 폴링 결과를 population/cap으로 실어 준다 —
    //   응답 못 받은 존은 population=null·cap=null. 이게 곧 생존 신호다(브라우저에서 존 /health를 직접
    //   부를 수는 없다 — 존 HTTP는 /lifedbg 외 CORS 미개방).
    //   종전엔 이 신호를 안 써서 죽은 존이 그대로 목록에 남았고, data.defaultZone이 응답에 아예 없어
    //   selected가 하나도 안 붙어 **첫 옵션(canadia=죽은 존)이 기본 선택**됐다.
    //   → 첫 입장이 조용히 실패(primary ws가 CLOSED, welcome 0건)하고 "서버가 죽었다"고 오진하게 된다.
    const zoneAlive = (z) => z && z.population !== null && z.population !== undefined && !!z.cap;
    function refreshZoneOptions() {
      const prev = sel.value;
      sel.innerHTML = '';
      let liveN = 0, firstLive = null;
      for (const [id, z] of Object.entries(zonesMeta)) {
        const opt = document.createElement('option');
        opt.value = id;
        const alive = zoneAlive(z);
        const popPart = alive ? ` · ${z.population}/${z.cap}명${z.full ? ' (가득참)' : ''}` : '';
        opt.textContent = `${z.displayName} (RTT ≈ ${(z.simulatedLatencyMs || 0) * 2}ms)${popPart}${alive ? '' : ' — 점검 중'}`;
        if (!alive) { opt.disabled = true; opt.style.color = 'var(--dim-2)'; }   // 죽은 존 = 흐리게 + 선택 불가
        else { liveN++; if (!firstLive) firstLive = id; }
        if (z.full) opt.disabled = true;
        sel.appendChild(opt);
      }
      // 기본 선택 = ①직전 선택(살아있으면) ②central 기본존(살아있으면) ③hanbando ④첫 생존 존
      const want = [prev, data.defaultZone, 'hanbando', firstLive]
        .find(id => id && zonesMeta[id] && zoneAlive(zonesMeta[id]) && !zonesMeta[id].full);
      if (want) sel.value = want;
      // 전멸 시 안내(빈 화면 금지)
      let warn = document.getElementById('zoneDeadWarn');
      if (!liveN) {
        if (!warn) {
          warn = document.createElement('div');
          warn.id = 'zoneDeadWarn';
          warn.style.cssText = 'margin-top:8px;padding:8px 10px;border-radius: 0;background:var(--inset);border:1px solid var(--accent);color:var(--accent);font-size:13px;line-height:1.5';
          warn.textContent = '지금 들어갈 수 있는 지역이 없습니다. 서버를 점검하는 중일 수 있습니다. 잠시 뒤 저절로 다시 확인합니다.';
          (document.getElementById('zoneRow') || sel.parentNode).appendChild(warn);
        }
        warn.style.display = 'block';
        if (enterBtn) { enterBtn.disabled = true; }
      } else {
        if (warn) warn.style.display = 'none';
        if (enterBtn) enterBtn.disabled = false;
      }
      return liveN;
    }
    const enterBtn = document.getElementById('enter');
    { const tZ = performance.now(); refreshZoneOptions(); _lobStep('존 목록(refreshZoneOptions)', tZ); }
    // 짧은 폴링(15초) — 존이 살아나면 자동으로 선택 가능해진다. 실패는 조용히 무시(로비가 깨지면 안 됨).
    //   ★[T2101] 같은 물음을 함수 하나로(돌려주는 것 = 산 존 수 · 못 물으면 null) — 아래 1초 폴링이 같이 쓴다(글자 · 동작 종전 그대로).
    async function _zonesPoll() {
      try {
        const r = await fetch('/zones', { cache: 'no-store' });
        if (!r.ok) return null;
        const j = await r.json();
        if (!j || !j.zones) return null;
        for (const [id, z] of Object.entries(j.zones)) {
          if (zonesMeta[id]) { zonesMeta[id].population = z.population; zonesMeta[id].cap = z.cap; zonesMeta[id].full = z.full; }
          else zonesMeta[id] = z;
        }
        if (!document.getElementById('lobby').classList.contains('hidden')) return refreshZoneOptions();
      } catch (e) { /* 조용히 무시 */ }
      return null;
    }
    setInterval(_zonesPoll, 15000);
    // ★[T2101] central 칸 `fastPoll`(손잡이 `T2101_FAST_POLL` · 켬 기본) — 첫 목록에 들어갈 존이 하나도 없으면 1초마다 다시 묻고,
    //   하나라도 살아나거나 로비를 떠나면 멈춘다(그 뒤는 위 15초 그대로). 칸이 없으면(central 끔 · 옛 central) 종전 15초 하나.
    if (data.fastPoll === true && !Object.values(zonesMeta).some(zoneAlive)) {
      let _t2101Busy = false;
      const _t2101 = setInterval(async () => {
        if (_t2101Busy) return;
        if (document.getElementById('lobby').classList.contains('hidden')) { clearInterval(_t2101); return; }
        _t2101Busy = true;
        try { const n = await _zonesPoll(); if (n) clearInterval(_t2101); } finally { _t2101Busy = false; }
      }, 1000);
    }

    // ★★[T363 2026-09-23 · 재민 결정 #48 ⓑ] **입력 중 이름을 확인하던 줄을 지웠다.**
    //   종전: 이름·비번을 칠 때마다(250ms) `POST /check_username` 으로 *"이 이름 있나"* 를 묻고,
    //         있으면 지역 고르개를 감추고 `GET /player/<이름>` 으로 `last_zone` 까지 받아 자동 라우팅했다.
    //   그 문은 **비밀 0 으로 남의 이름 존재를 세는 문**이었다(T310 §4 회부 · #48).
    //   ⇒ 같은 답을 **제출 뒤**에 받는다: `POST /auth` 는 이미 `{ ok, player, isNew }` 를 내고,
    //     실패하면 `username_taken`·`wrong_password` 를 낸다 — **새 문 0 · 새 화면 0**.
    //     (오류 자리는 종전 그대로 `#authError` 다. 그 두 사유는 이미 표에 있다.)
    //   ⚠지역 고르개는 이제 **늘 보인다**. 기존 계정은 입장하는 순간 제 자리로 간다(아래 `enter` 핸들러).
    const nameInput = document.getElementById('name');
    const pwInput = document.getElementById('password');
    const zoneRow = document.getElementById('zoneRow');
    const existingHint = document.getElementById('existingLoginHint');
    // 기존 계정의 자동 라우팅용 — 제출 때 `/auth` 응답에서 채운다(종전엔 입력 중 채웠다)
    window.__autoZone = null;
    if (zoneRow) zoneRow.classList.remove('hidden');
    if (existingHint) existingHint.classList.add('hidden');

    // 로비에서 10초마다 zone 인구 갱신
    const zoneRefreshTimer = setInterval(async () => {
      if (document.getElementById('lobby').classList.contains('hidden')) {
        clearInterval(zoneRefreshTimer);
        return;
      }
      try {
        const r = await fetch('/zones');
        const d = await r.json();
        zonesMeta = d.zones;
        refreshZoneOptions();
      } catch (e) {}
    }, 10000);

    // ★★[게스트 안내 2026-08-30] 저장된 게스트 몸이 있을 때만 안내를 띄운다(없으면 할 말이 없다).
    //   ★토큰은 **절대 화면에 안 찍는다**(배치 13 규약) — 있다/없다만 말한다.
    (function _guestNoteInit() {
      const box = document.getElementById('guestNote');
      if (!box) return;
      const paint = () => {
        const has = !!(myGuestToken || localStorage.getItem(GUEST_TOKEN_KEY));
        const named = (document.getElementById('name').value || '').trim();
        box.classList.toggle('hidden', !has || !!named);   // 계정명을 적었으면 게스트가 아니다
      };
      paint();
      const nameEl = document.getElementById('name');
      if (nameEl) nameEl.addEventListener('input', paint);
      const rst = document.getElementById('guestReset');
      if (rst) rst.onclick = () => {
        // 새 몸 = **토큰 폐기**. 옛 몸은 서버에 그대로 남는다(지우지 않는다 — 되돌릴 수 없는 일은 안 한다).
        try { localStorage.removeItem(GUEST_TOKEN_KEY); } catch (e) {}
        myGuestToken = null;
        box.innerHTML = '<b>새 몸으로 시작합니다.</b> 옛 게스트 캐릭터는 서버에 남아 있지만'
          + ' 이 브라우저에서는 다시 열 수 없습니다(열쇠를 버렸습니다).';
      };
    })();

    // ★[온보딩 v2] 시작 화면 — 마을 선택 지도(§9.1). 판정·목록은 전부 서버(`server/onboarding.js`).
    // ★★[T82 ⓪ · 재민 승인] T68 이 여기 둔 **임시 지연 두 줄을 지웠다.** 근본 수리가 왔기 때문이다:
    //   `boot()` 을 부르는 자리가 `50-i-panel.js`(조각 20) 최상위 문 → **`99-main.js`**(조각 25) 로 옮겼다.
    //   ⇒ 이 함수가 사는 `70-lobby.js`(조각 24)가 **반드시 먼저 실려 있다**. 경주 자체가 없어졌다.
    { const tO = performance.now(); onbLobbyInit(); _lobStep('시작 화면(onbLobbyInit)', tO); }
    document.getElementById('enter').onclick = async () => {
      _ldOpen();   // ★[T920] 첫 접속 표 — 눌림(첫 번만)
      _gimgOpen('나루터로 가기');   // ★[T1123] 게임 그림 문 ⓓ(이미 열렸으면 아무 일 없음)
      const inputName = document.getElementById('name').value.trim();
      const inputPw = document.getElementById('password').value;
      // ★★[T363] **제출 때 한 번** — 이름이 이미 있나 · 있다면 어디로 가야 하나.
      //   부르는 문은 **이미 있는 그 문**(`POST /auth`)이고, 비밀번호를 같이 내야 답한다
      //   ⇒ 이름만으로 존재를 세는 길이 사라진다(#48 의 목적 그 자체).
      //   ⚠못 물어보면 **막지 않는다** — central 이 잠깐 안 뜬 것을 사람의 죄로 삼지 않는다(T19 규약).
      //     그때는 종전대로 고른 지역으로 들어가고, 판정은 ws 인증이 다시 한다.
      window.__autoZone = null;
      if (inputName && inputPw) {
        try {
          _ldMark('auth0');   // ★[T920]
          const r = await fetch('/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: inputName, password: inputPw, color: myColor,
              home_zone: sel.value, home_x: null, home_y: null }) });
          const d = await r.json();
          _ldMark('auth1');   // ★[T920]
          //   ★★[T451 ⓪ 2026-09-27] `missing_home_zone` 은 실패가 아니라 **"새 이름"** 이다 — `/auth` 는 집 좌표 없이는 가입을 못 해
          //     그렇게 답하고(central.js `/auth` 신규 갈래), 가입·**승계**는 ws 인증이 한다(존이 마을광장을 집으로 준다 · zone.js
          //     `promoteGuest`/`authenticate`). T363 뒤 이 답을 로비에 막아 두어 **새 계정·게스트 승계가 로비에서 못 나갔다**
          //     (`e2e-guest-reconnect` 32/8 · 야간 09-24·09-27 빨강). ⇒ 종전(T363 전)처럼 ws 로 간다. 되돌림 = 이 조건 하나.
          if (d && d.ok === false && d.reason !== 'missing_home_zone') {
            const err = document.getElementById('authError');
            err.textContent = ({ username_taken: '이미 사용 중인 이름입니다.',
                                 wrong_password: '패스워드가 틀렸습니다.' })[d.reason] || `들어가지 못했습니다(${d.reason}).`;
            err.classList.remove('hidden');
            return;                                   // 로비에 남는다(종전 auth_error 자리와 같은 칸)
          }
          if (d && d.ok && d.isNew === false && d.player) {
            const dest = d.player.last_zone || d.player.home_zone;
            if (dest && zonesMeta[dest]) window.__autoZone = dest;
          }
        } catch (e) { /* central 불가 — 고른 지역으로 간다(위 주석) */ }
      }
      myName = inputName || '여행자';
      myUsername = inputName; // 빈 문자열이면 게스트
      myPassword = inputPw;
      if (inputName) localStorage.setItem('durango_username', inputName);
      localStorage.setItem('durango_color', myColor);
      document.getElementById('authError').classList.add('hidden');
      // 재진입 시 모든 클라 상태 초기화
      kicked = false;
      initialWelcomeReceived = false;
      chatActive = false;
      keys.clear();
      // 채팅 입력창 비활성화 상태로
      const chatInput = document.getElementById('chatInput');
      if (chatInput) { chatInput.classList.remove('active'); chatInput.blur(); chatInput.value = ''; }
      // 14.42-a: 기존 계정이면 last_zone/home_zone으로 자동 라우팅 (zone picker 무시)
      const startZone = window.__autoZone || sel.value;
      document.getElementById('lobby').classList.add('hidden');
      document.getElementById('game').classList.remove('hidden');
      connect(startZone, 'primary', null);
      // setupChat과 loop는 한 번만
      if (!chatSetup) { setupChat(); chatSetup = true; }
      if (!loopStarted) { loopStarted = true; loop(); }
    };

    // ★★[T838 2026-10-21] 손잡이 `T838_WD_AWAKE`(서버 env → welcome `uiCfg.wdAwake` · ★[T849 2026-10-22 · PM] 기본 **켬** · 되돌림 `=0` = 종전 그대로).
    //   아래 두 감시(pong · 서버 틱)는 "마지막으로 받은 뒤 몇 초"를 잰다 — 그 몇 초에 **클라 자신이 멈춰 있던 시간**이 섞인다.
    //   멈춘 동안엔 ping 이 안 나가고 와 있는 pong · 틱을 못 집는다 ⇒ 풀리자마자 감시가 서버를 좀비로 보고 멀쩡한 소켓을 끊는다
    //   (보고/T838 §1: 끊음 판정 43건 모두 그 창 7.0~37.1초 가운데 클라가 깨어 있던 시간 ≤1.3초 · 서버는 ping 을 집은 뒤 ≤8ms 에
    //   pong · 그 창의 서버 루프 막힘 ≤2.8초). 끊으면 다시 붙어 welcome 을 또 받고, 그걸 푸느라 또 멈추고 또 끊는 고리가 된다.
    //   켬 = 감시가 제 주기보다 **늦게 돈 몫**(= 클라가 멈춘 시간)을 쌓아 두고 판정의 경과에서 뺀다 · 기준(마지막 pong · 첫 ping ·
    //   마지막 틱)이 새로 서면 그 기준 **뒤**의 늦은 몫만 남긴다. 창(7초 · 15초 · `ghostStallMs` · `ghostReconnectMs`) · 알림 글자 ·
    //   서버 쪽 그대로 · 새 수 0.
    function t838On() { return !!(typeof uiCfg !== 'undefined' && uiCfg && uiCfg.wdAwake === true); }
    const _WD_MS = 1000;   // 두 감시의 주기(종전 그 글자) — 늦은 몫을 이 주기로 잰다
    function _t838Late(st, now) { const l = st.at ? Math.max(0, now - st.at - _WD_MS) : 0; st.at = now; return l; }
    const _t838P = { at: 0 }, _t838T = { at: 0, ref: 0, frz: 0 };

    // RTT 측정 — 1초마다 primary에 ping
    // 14.43: pong watchdog — 5초 이상 pong 못 받으면 ws 좀비로 간주, 강제 close → 자동 재연결
    setInterval(() => {
      const _late = _t838Late(_t838P, performance.now());   // ★[T838] 늘 잰다(끔이면 안 쓴다)
      const c = conns.get(primaryZoneId);
      if (!c || c.ws.readyState !== 1) return;
      const now = performance.now();
      // ★[T838] 켬 — 기준(마지막 pong · 아직 없으면 첫 ping)이 그대로면 멈춘 몫을 쌓는다. 바뀌었으면 이번 늦은 몫 가운데 **기준 뒤** 몫만 —
      //   늦은 창 = [지난 돎 + 주기, 지금] · 그 앞에 기준이 섰으면(pong 받고 멈춤 = 흔한 경우) 통째 · 창 안에 섰으면 그 뒤만.
      let _frz = 0;
      if (t838On()) {
        const ref = c.lastPongAt || c.firstPingAt || 0;
        if (c._t838Ref !== ref) { c._t838Ref = ref; c._t838Frz = ref ? Math.min(_late, Math.max(0, now - ref)) : 0; } else c._t838Frz = (c._t838Frz || 0) + _late;
        _frz = c._t838Frz;
      }
      // ★[T1125 ③] 받는 중(서버 `welcome_head` 뒤 welcome 전) — 기준을 머리 받은 때로 당기고 창을 서버가 실어 준 몫만큼 늘린다(pong 은 welcome 뒤에 줄 서 있다).
      //   머리가 없으면(서버 끔 · 작은 welcome) `_h` = null — 아래 두 문은 종전 글자 그대로다.
      const _h = _t1125Hold(c), _hRef = (t) => (_h ? Math.max(t, _h.at) : t), _hMs = _h ? _h.ms : 0;
      // 초기엔 lastPongAt 없으니까 첫 ping부터 기록 시작
      if (!c.lastPongAt && c.firstPingAt && now - _hRef(c.firstPingAt) - _frz > 15000 + _hMs) {
        console.warn('[recover] ping 후 15초간 pong 한 번도 못 받음 — ws 좀비, 강제 close');
        try { c.ws.close(); } catch (e) {}
        return;
      }
      if (c.lastPongAt && now - _hRef(c.lastPongAt) - _frz > 7000 + _hMs) {
        console.warn(`[recover] pong 마지막 ${((now - c.lastPongAt)/1000).toFixed(1)}초 전 — ws 좀비, 강제 close`);
        try { c.ws.close(); } catch (e) {}
        return;
      }
      if (!c.firstPingAt) c.firstPingAt = now;
      c.ws.send(JSON.stringify({ type: 'ping', t: now }));
    }, _WD_MS);

    // ★★[정비 배치 2026-08-30 재민 확정 §4] **유령 클라 감시 — 서버 틱 미수신.**
    //
    //   실기 실측(2026-08-29): 서버 틱이 **초당 0**인데 화면은 멀쩡히 "돌아가고" 있었다.
    //   클라 예측이 계속 걸었고, 이미 받아 둔 청크가 계속 그려졌기 때문이다.
    //   그 상태에서 매긴 실기 판정은 **전부 오염**된다(실제로 1차의 ①·⑤가 그랬다).
    //
    //   왜 종전 감시가 못 잡았나: 좀비 판정이 ⓐ pong 미수신 ⓑ `visibilitychange` 두 곳에만 있었다.
    //   ⓐ는 소켓이 살아 있으면 통과하고(서버는 ping 에 답만 하고 틱을 못 보낼 수 있다),
    //   ⓑ는 **탭이 계속 보이는 동안엔 아예 안 돈다**. 이 경우가 정확히 그 사각지대였다.
    //
    //   수리: 틱 도착 시각(`lastTickAt`)을 **상시** 감시한다 → 넘으면
    //     ① 화면에 **명시적 "연결 끊김"** ② 입력 예측 정지(유령이 걸어다니지 않게)
    //     ③ 기존 재연결 경로 재사용(`ensurePrimaryConnection` — 같은 토큰이면 같은 몸 · B-6 규약).
    //   틱이 다시 오면 자동 해제된다(`welcome`/`tick` 이 `lastTickAt` 을 갱신한다).
    setInterval(() => {
      const _late = _t838Late(_t838T, performance.now());   // ★[T838] 늘 잰다 — 아래 일찍 나가는 갈래보다 앞(끔이면 안 쓴다)
      if (kicked || !primaryZoneId) return;
      if (document.visibilityState !== 'visible') return;   // 백그라운드는 ⓑ 경로가 맡는다(rAF 가 멈춘다)
      const c = conns.get(primaryZoneId);
      const now = performance.now();
      let gap = lastTickAt ? (now - lastTickAt) : 0;
      // ★[T838] 켬 — 마지막 틱이 그대로면 멈춘 몫을 쌓아 경과에서 뺀다 · 새 틱이면 이번 늦은 몫 가운데 그 틱 뒤 몫만(위 pong 감시와 같은 셈)
      //   · 표시 · 끊기 둘 다 이 경과를 쓴다.
      if (t838On()) {
        if (_t838T.ref !== lastTickAt) { _t838T.ref = lastTickAt; _t838T.frz = lastTickAt ? Math.min(_late, Math.max(0, now - lastTickAt)) : 0; } else _t838T.frz += _late;
        gap = Math.max(0, gap - _t838T.frz);
      }
      // ★★문턱을 **둘로 가른다**(표시 ≠ 재연결). 하나로 두면 서버가 잠깐 느린 것만으로
      //   멀쩡한 소켓을 끊게 되고, 부하가 걸린 판에서는 그게 **재연결 폭풍**이 된다
      //   (실측: 2코어에 브라우저 둘 띄운 회귀에서 옆 하네스의 요청이 그 창에 삼켜졌다).
      //     · `ghostStallMs`(기본 5초)  = **말한다** — 딱지 + 예측 정지. 싸고 되돌릴 수 있다.
      //     · `ghostReconnectMs`(10초)  = **끊는다** — 진짜 유령일 때만. 비싸고 되돌릴 수 없다.
      const showAt = Math.max(1000, uiCfg.ghostStallMs | 0);
      const cutAt = Math.max(showAt, uiCfg.ghostReconnectMs | 0);
      // ★[T1125 ③] 받는 중(서버 `welcome_head` 뒤 welcome 전)이면 끊는 문만 — 기준 = max(마지막 틱, 머리 받은 때) · 창 = 종전 + 서버가 실어 준 몫.
      //   그 시한까지 welcome 이 안 오면 종전대로 끊는다. 머리가 없으면(서버 끔 · 작은 welcome) 종전 글자 그대로. 말하는 문(딱지 · 예측 정지)은 그대로 서고 글만 바꾼다.
      const _h = _t1125Hold(c);
      const gapCut = _h ? Math.max(0, Math.min(gap, now - _h.at)) : gap, cutWin = _h ? cutAt + _h.ms : cutAt;
      const stalled = !!lastTickAt && gap > showAt;
      if (stalled && !netStalled) {
        console.warn(`[recover] ★서버 틱 ${(gap / 1000).toFixed(1)}초간 없음 — 유령 클라. 예측 정지${_h ? ' (welcome 받는 중)' : ''}`);
        setNetStalled(true, _h ? '지역 자료를 받는 중입니다' : `서버가 ${(gap / 1000).toFixed(0)}초째 대답이 없습니다`);
      } else if (!stalled && netStalled) {
        setNetStalled(false);
      }
      // 끊기는 **한 번만**(재연결이 또 틱을 못 받으면 `lastTickAt` 이 그대로라 계속 참이다).
      if (!!lastTickAt && gapCut > cutWin && !_ghostCutAt) {
        _ghostCutAt = now;
        console.warn(`[recover] ★서버 틱 ${(gap / 1000).toFixed(1)}초 — 소켓 강제 close · 재연결`);
        if (c) { try { c.ws.close(); } catch (e) {} }        // ensurePrimaryConnection 이 다음 프레임에 재연결
      }
      if (!stalled) _ghostCutAt = 0;
    }, _WD_MS);

    // 14.43: 탭이 다시 보이면 — 백그라운드 동안 RAF 멈춰서 watchdog/checkOrphan 안 돌았을 수 있음.
    // 마지막 tick 5초 넘으면 primary 좀비로 간주, 강제 끊고 즉시 재연결 트리거.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      const now = performance.now();
      const stale = !lastTickAt || (now - lastTickAt > 5000);
      console.log(`[recover] visibilitychange visible — lastTick ${lastTickAt ? Math.round(now - lastTickAt) + 'ms 전' : '없음'} stale=${stale}`);
      const _h = primaryZoneId ? _t1125Hold(conns.get(primaryZoneId)) : null;   // ★[T1125 ③] 받는 중이면 그 몫 + 같은 5초 창 안에선 안 끊는다
      if (stale && primaryZoneId && !(_h && now - _h.at <= 5000 + _h.ms)) {
        const c = conns.get(primaryZoneId);
        if (c) { try { c.ws.close(); } catch (e) {} }
        // observer ws들도 같이 정리 (얘들도 보통 같이 죽어있음)
        for (const [zid, conn] of conns) {
          if (zid !== primaryZoneId) { try { conn.ws.close(); } catch (e) {} }
        }
        // 재트리거 방지 — 다음 welcome이 lastTickAt 갱신할 때까지 stale 판정 안 나게
        lastTickAt = now;
      }
    });

    // observer viewport 업데이트 — 1초마다 자기 abs position을 각 observer zone-local로 변환
    setInterval(() => {
      for (const [zid, c] of conns) {
        if (c.role !== 'observer' || c.ws.readyState !== 1) continue;
        const zm = zonesMeta[zid];
        if (!zm) continue;
        const zW = zm.zoneWidth || 100000, zH = zm.zoneHeight || 100000;
        const localX = Math.max(0, Math.min(zW, myAbsPredicted.x - zm.worldOffsetX));
        const localY = Math.max(0, Math.min(zH, myAbsPredicted.y - (zm.worldOffsetY||0)));
        c.ws.send(JSON.stringify({ type: 'viewport_update', x: localX, y: localY }));
      }
    }, 1000);

    refreshHealth();
    healthInterval = setInterval(refreshHealth, 3000);

    // Phase 14.30 + 14.51: 캔버스 mousemove → placement cursor + hover building
    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      const px = (e.clientX - rect.left) * (cvW() / rect.width);    // ★[T1193] 켬이면 CSS 크기(뒤판은 D 배) · 끔 = 종전 canvas.width
      const py = (e.clientY - rect.top) * (cvH() / rect.height);
      lastMouseSx = px; lastMouseSy = py;
      const _m = screenToWorldAbs(px, py);
      const wx = _m.wx, wy = _m.wy;
      window._lastMouseWx = wx; window._lastMouseWy = wy; // Phase 5-I: 원거리 조준용 (절대 월드)
      if (placementMode) {
        placementCursor.wx = wx;
        placementCursor.wy = wy;
      }
      // 14.51 + 14.53-e + 14.53-g/i: hover list. wall/door는 양쪽 cell 모두에서 후보 (edge 공유).
      if (buildMode && !placementMode) {
        const candidates = [];
        const mouseCx = Math.floor(wx / 32);
        const mouseCy = Math.floor(wy / 32);
        for (const c of conns.values()) {
          const ox = c.meta?.worldOffsetX || 0, oy = c.meta?.worldOffsetY || 0;
          for (const b of c.buildings.values()) {
            if ((b.floor || 0) !== myFloor) continue;
            const isEdge = (b.type === 'wall' || b.type === 'door');
            const bAbsX = ox + b.x, bAbsY = oy + b.y;
            const bCx = Math.floor(bAbsX / 32);
            const bCy = Math.floor(bAbsY / 32);
            let match = false;
            if (isEdge) {
              // wall 저장: N → cell (bCx, bCy)의 윗 edge = cell (bCx, bCy-1)의 아래 edge
              // E → cell (bCx, bCy)의 우측 edge = cell (bCx+1, bCy)의 좌측 edge
              const side = b.data?.side || 'N';
              if (side === 'N') {
                match = (mouseCx === bCx) && (mouseCy === bCy || mouseCy === bCy - 1);
              } else if (side === 'E') {
                match = (mouseCy === bCy) && (mouseCx === bCx || mouseCx === bCx + 1);
              }
            } else {
              match = (bCx === mouseCx && bCy === mouseCy);
            }
            if (!match) continue;
            const ax = bAbsX + (isEdge ? 16 : 0);
            const ay = bAbsY + (isEdge ? 16 : 0);
            const d = Math.hypot(ax - wx, ay - wy);
            candidates.push({ id: b.id, d });
          }
        }
        candidates.sort((a, b) => a.d - b.d);
        // 14.54-b: auto floor hover → 부모 stair로 redirect (둘이 같은 그룹)
        const redirectMap = new Map();
        for (const c of candidates) {
          const bb = (function(){ for (const cc of conns.values()) { const x = cc.buildings.get(c.id); if (x) return x; } return null; })();
          if (bb && bb.type === 'floor' && bb.data?._parentStairId) {
            redirectMap.set(c.id, bb.data._parentStairId);
          }
        }
        let newList = candidates.map(c => redirectMap.get(c.id) || c.id);
        // 중복 제거 (같은 stair에 여러 cell이 같이 잡힐 수 있음)
        newList = newList.filter((id, i) => newList.indexOf(id) === i);
        // 옛 hoverBuildingId가 새 list 안에 있으면 index 유지, 아니면 0
        const oldId = hoverBuildingId;
        if (newList.length === 0) {
          hoverList = []; hoverIndex = 0; hoverBuildingId = null;
        } else if (newList.join() !== hoverList.join()) {
          hoverList = newList;
          const keep = oldId ? hoverList.indexOf(oldId) : -1;
          hoverIndex = (keep >= 0) ? keep : 0;
          hoverBuildingId = hoverList[hoverIndex];
        }
      } else {
        hoverList = []; hoverIndex = 0; hoverBuildingId = null;
      }
    });

    // 14.53-g/i: 건축 모드 마우스 휠 — placement 중이면 회전, hover 중이면 cycle
    // ★[줌 2026-08-31] 건축 모드의 회전·사이클이 **먼저**다(종전 동작 보존). 거기 해당이 없으면 줌.
    canvas.addEventListener('wheel', (e) => {
      const _bmBusy = buildMode && ((placementMode && placementMode.itemType) || hoverList.length > 1);
      if (!_bmBusy) {
        e.preventDefault();
        if (stepZoom(e.deltaY > 0 ? -1 : +1)) {        // 위로 굴리면 확대
          showNotice(`${ZOOM}배로 확대했습니다.`, 700);
        }
        return;
      }
      const delta = (e.deltaY > 0) ? 1 : -1;
      // placement 중 → 회전 (wall/door = N→E→S→W, fence = NS↔EW, stair = N→E→S→W)
      if (placementMode && placementMode.itemType) {
        e.preventDefault();
        const it = placementMode.itemType;
        if (it === 'item_wall' || it === 'item_door') {
          const seq = ['N', 'E', 'S', 'W'];
          const i = seq.indexOf(placementMode.dir || 'N');
          placementMode.dir = seq[(i + delta + 4) % 4];
        } else if (it === 'item_stair') {
          // 14.54-c2: 계단은 N(남→북) 또는 W(동→서) 2방향만
          placementMode.dir = (placementMode.dir === 'N') ? 'W' : 'N';
        } else if (it === 'item_fence') {
          placementMode.dir = (placementMode.dir === 'EW') ? 'NS' : 'EW';
        }
        return;
      }
      // hover cycle
      if (hoverList.length > 1) {
        e.preventDefault();
        hoverIndex = ((hoverIndex + delta) % hoverList.length + hoverList.length) % hoverList.length;
        hoverBuildingId = hoverList[hoverIndex];
      }
    }, { passive: false });
    // ★[PM 11-01 · 재민 실기 "땅바닥 우클릭에 브라우저 목록이 뜬다"] 캔버스 위에 겹친 층(이름표 · 3D 몸 · 안개 · 알림 등)이 우클릭을 받으면
    //   캔버스 막기를 안 지나 브라우저 메뉴가 떴다. 게임 화면 전체에서 막는다 — 글 칸(input · textarea · 편집 칸)만 브라우저 메뉴를 둔다(복사 · 붙여넣기).
    //   preventDefault 만 한다(전파는 그대로) — 캔버스 회전 · 메뉴 · 단축키 손은 종전대로 돈다.
    { const _g = document.getElementById('game'); if (_g) _g.addEventListener('contextmenu', (e) => { const t = e.target; if (t && t.closest && t.closest('input, textarea, [contenteditable="true"]')) return; e.preventDefault(); }); }
    // 14.51: 우클릭 = placement 회전 (wall/door = N/E, fence = NS/EW, stair = N/E/S/W). 기본 우클릭 메뉴 차단.
    canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      if (!placementMode || !placementMode.itemType) return;
      const it = placementMode.itemType;
      if (it === 'item_wall' || it === 'item_door') {
        placementMode.dir = (placementMode.dir === 'N') ? 'E' : 'N';
      } else if (it === 'item_fence') {
        placementMode.dir = (placementMode.dir === 'EW') ? 'NS' : 'EW';
      } else if (it === 'item_stair') {
        const seq = ['N', 'E', 'S', 'W'];
        const i = seq.indexOf(placementMode.dir || 'N');
        placementMode.dir = seq[(i + 1) % 4];
      }
      showNotice(`방향을 ${placementMode.dir}(으)로 돌렸습니다.`);
    });
    // === [조준 모드 2026-08-30] 우클릭 홀드 = 조준 · 조준 중 좌클릭 = 공격 =========
    //   ★기존 상호작용을 잡아먹지 않는다: 우클릭은 preventDefault 만(위 contextmenu 가 이미 한다),
    //     좌클릭 공격은 **조준 중이고 배치/건축 모드가 아닐 때만**. click 핸들러(배치·상자)는 그대로 산다.
    // ★★★[T379 2026-09-23] **포인터를 캔버스가 잡는다.** 재민 실기 09-23:
    //   "우클릭을 드래그하다가 다른 UI 위로 올라가거나 브라우저 밖으로 이동하면 취소되어 화면이 제자리로".
    //   재현(`e2e-aim`)이 사건 순서로 범인을 그대로 보여 줬다 — 미니맵 위로 끌면
    //     `pointerdown(2) mousedown(2) contextmenu(2) **mouseleave(0)**` 에서 조준이 꺼지고,
    //     그 뒤 `pointerup` 은 **캔버스에 아예 안 온다**(패널이 가져간다).
    //   ⇒ 누른 순간 `setPointerCapture` 로 포인터를 잡으면 밖으로 나가도 사건이 캔버스로 온다.
    //     `mouseleave` 리스너는 **없앤다**(그게 끄던 유일한 이유였다). `blur` 는 남긴다 —
    //     탭이 바뀌면 풀리는 게 맞고, 캡처는 창을 넘어가지는 못한다.
    //   ⚠`pointerdown` 이 `mousedown` 보다 **먼저** 온다(위 사건 순서). 그래서 조준은 여기서 켜고,
    //     좌클릭 공격 판정은 종전 자리(`mousedown`)에 그대로 둔다 — 순서가 안 바뀐다.
    //   ⚠캡처 중 좌클릭도 캔버스로 온다 = **조준 중 공격**이 의도대로 산다(조준 중엔 패널을 안 누른다).
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 2) return;
      _aiming = true;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* 캡처가 안 되면 종전처럼 군다 */ }
      // ⚠**여기서 `preventDefault` 를 부르면 안 된다** [T379 실측]. `pointerdown` 을 막으면 브라우저가
      //   호환 마우스 사건(`mousedown`·`mouseup`)을 **아예 안 만든다**. 그런데 동사 메뉴
      //   (`46-h-verbs`)는 누른 시각을 `mousedown(2)` 에서 적고 `auxclick(2)` 에서 홀드를 가른다 —
      //   `mousedown` 이 사라지면 `_rmbAt` 이 안 갱신돼 **모든 우클릭이 홀드로 읽히고 메뉴가 영영 안 뜬다.**
      //   (첫 판이 실제로 그랬다. 사건 로그에서 `mousedown(2)`·`mouseup(2)` 이 통째로 사라진 것을 보고 잡았다.)
      //   막는 것은 종전대로 `mousedown`·`contextmenu` 가 한다.
    });
    canvas.addEventListener('mousedown', (e) => {
      if (e.button === 2) { e.preventDefault(); return; }   // ★[T379] 켜는 것은 위 `pointerdown` 이 한다
      if (e.button === 0 && _aiming && !placementMode && !buildMode) {
        // ★배선까지만 — 타격 판정 아크·타이밍·애니는 **전투 층 배치의 몫**이다(회부).
        //   서버 tryAttack 의 "범위 안 가장 가까운 mob" 판정은 무수정. 조준 방향은 싣기만 한다.
        sendPrimary({ type: 'attack', aimX: _aimDirX, aimY: _aimDirY });
        myLastAttackAt = performance.now();
      }
    });
    const _aimOff = () => { _aiming = false; };
    // ★[T379] 뗄 때·포인터를 빼앗길 때 푼다. 캡처는 반드시 돌려준다(안 돌려주면 다음 클릭이 캔버스에 묶인다).
    const _aimRelease = (e) => {
      if (e && e.pointerId != null) { try { if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId); } catch (err) {} }
      _aimOff();
    };
    canvas.addEventListener('pointerup', (e) => { if (e.button === 2) _aimRelease(e); });
    canvas.addEventListener('pointercancel', _aimRelease);
    canvas.addEventListener('mouseup', (e) => { if (e.button === 2) _aimOff(); });   // 캡처가 없는 판(구형)의 뒷길
    // ⚠`mouseleave` 로는 **안 끈다** [T379] — 패널 위로 끌기만 해도 꺼지던 그 줄이다.
    window.addEventListener('blur', _aimOff);

    // Phase 14.22: 캔버스 클릭 → screen → world 좌표 변환 → chest bbox hit-test
    canvas.addEventListener('click', (e) => {
      const rect = canvas.getBoundingClientRect();
      // 캔버스 안 픽셀 좌표 (canvas.width/height와 css width/height 다를 수 있으니 스케일)
      const px = (e.clientX - rect.left) * (cvW() / rect.width);    // ★[T1193] 켬이면 CSS 크기(뒤판은 D 배) · 끔 = 종전 canvas.width
      const py = (e.clientY - rect.top) * (cvH() / rect.height);
      // ★[줌 2026-08-31] 투영을 **`screenToWorldAbs` 한 군데로** 모았다.
      //   종전엔 여기서 같은 식을 손으로 다시 썼는데, 원점이 `myAbsPredicted` 라
      //   조준 시야 밀기(최대 180px)가 켜지면 **커서와 클릭 지점이 갈렸다** — 조준 배치가
      //   `screenToWorldAbs` 를 만들면서 조준선만 고치고 이 줄은 옛 식으로 남겨 둔 자리다.
      //   줌까지 얹히면 두 번째로 갈릴 뻔했다. 식이 두 벌이면 언젠가 갈린다.
      const _cw = screenToWorldAbs(px, py);
      const clickWx = _cw.wx, clickWy = _cw.wy;
      // Phase 14.30 / 14.51: placement mode 우선 — 그 위치에 3초 progress → 빌드
      if (placementMode) {
        // 사용자 위치에서 거리 체크 (160px)
        const distMe = Math.hypot(clickWx - myAbsPredicted.x, clickWy - myAbsPredicted.y);
        if (distMe > 160) { showNotice('너무 멀어서 거기에는 지을 수 없습니다.'); return; }
        if (placementMode.special) {
          // ★움집터·길드 곳간 — 커서 셀 기준 다중 셀 배치(검증·재료·배치는 서버 권위)
          const _sp = placementMode.special;
          const _mt = _sp === 'hut_site' ? 'hut_start' : (_sp === 'furnace_site' ? 'furnace_start'
                    : (_sp === 'kiln_site' ? 'kiln_start' : (_sp === 'well_site' ? 'well_start' : (_sp === 'village_site' ? 'village_start'   // ★[배치 12] 마을 회관 착공 · ★[T557] 우물
                    : (_sp === 'shelter_site' ? 'shelter_start'                                        // ★[T62] 공용 쉼터 착공
                    : (_sp === 'psite' ? 'request_village_house' : 'build_guild_granary'))))));
          sendPrimaryAt({ type: _mt, atX: clickWx, atY: clickWy, kind: placementMode.kind || undefined });
          if (!e.shiftKey) {
            placementMode = null; showNotice('그 자리에 짓겠다고 알렸습니다.');
            // ★[T839 · ★T850 켬 기본 — 손잡이 `T839_SITE_EXIT`(되돌림 `=0`) · 서버 env 가 정본 · welcome `uiCfg.siteExit`] **터를 놓았으면 건축 모드를 끈다.**
            //   다섯 터(움집 · 노 · 숯가마 · 우물 · 회관)는 `*_start` 가 `buildMode = true` 로 들어오고 여기서 `placementMode` 만 걷혔다 —
            //   건축 모드가 남아 커서가 터를 잡으면 아래 14.51 갈래가 좌클릭을 **3초 분해**로 먼저 가져갔다(안내 "다음: ② … (터 클릭)"대로 누른 사람이 제 터를 부순다 · T824 회부 1).
            //   끄는 문은 **B 키 그 문**(`99-main.js` — 끄고 · 알림 '건축 모드 꺼짐' · 인벤이 열려 있으면 다시 그림)이다. 새 갈래 0.
            //   ⚠Shift 배치(이어 놓기)는 종전 그대로 모드를 지킨다. 집 의뢰(`psite`) · 마을 곳간은 다섯 터가 아니다(손대지 않는다).
            if (uiCfg && uiCfg.siteExit && (_sp === 'hut_site' || _sp === 'furnace_site' || _sp === 'kiln_site' || _sp === 'well_site' || _sp === 'village_site')) {
              buildMode = false;
              showNotice('짓기를 마쳤습니다.');
              if (invOpen) renderInvPanel(document.getElementById('invBody'));
            }
          }
          return;
        }
        if (placementMode.itemType) {
          // 14.54-d: blocked면 클릭 무시 + 알림
          const _cx = Math.floor(clickWx / 32), _cy = Math.floor(clickWy / 32);
          if (isPlacementBlocked(placementMode.itemType, _cx, _cy, placementMode.dir || 'N')) {
            showNotice('여기에는 지을 수 없습니다. 다른 것과 겹치거나 남의 땅입니다.'); return;
          }
          // 14.51: 3초 progress 시작 → 완료 시 server 송신 + 인벤 차감 (server 측에서)
          startBuildAction('place', {
            itemType: placementMode.itemType,
            floor: placementMode.floor || 0,
            dir: placementMode.dir || 'N',
            atX: clickWx, atY: clickWy,
          });
        } else {
          // 옛 호환 (즉시)
          sendPrimaryAt({ type: 'build', buildType: placementMode.type, floor: placementMode.floor, atX: clickWx, atY: clickWy });
          if (!e.shiftKey) { placementMode = null; showNotice('자리 고르기를 마쳤습니다.'); }
        }
        return;
      }
      // 14.51 + 14.53-e: 건축 모드 + hover building → 3초 progress 분해
      if (buildMode && hoverBuildingId && !buildAction) {
        let target = null, ox = 0, oy = 0;
        for (const c of conns.values()) {
          const b = c.buildings.get(hoverBuildingId);
          if (b) { target = b; ox = c.meta?.worldOffsetX||0; oy = c.meta?.worldOffsetY||0; break; }
        }
        if (target) {
          const isEdge = (target.type === 'wall' || target.type === 'door');
          const tx = ox + target.x + (isEdge ? 16 : 0);
          const ty = oy + target.y + (isEdge ? 16 : 0);
          const d = Math.hypot(tx - myAbsPredicted.x, ty - myAbsPredicted.y);
          if (d > 160) { showNotice('너무 멀어서 허물 수 없습니다.'); return; }
          startBuildAction('dismantle', { buildingId: hoverBuildingId });
          return;
        }
      }
      // ★★[T68] 커서 밑을 고르는 일은 **`pickAt` 하나**가 한다(`46-h-verbs.js`).
      //   종전엔 여기 세 사슬(바닥 물건 ±14 → 터·시설 → 상자 ±20)이 늘어서 있었고,
      //   우클릭 메뉴도 같은 판정이 필요해지자 **두 벌이 될 참**이었다(사본 금지).
      //   ⚠순서·반경·존 순회·첫 히트에서 멈춤 — 전부 그대로 옮겼다. **행동 변경 0**.
      //   ⚠거리 게이트("너무 멀다")는 **여기 남는다**: 종전에도 대상을 고른 **뒤** 검사해
      //     다음 갈래로 안 넘어가고 알림만 냈다. `pickAt` 으로 옮기면 멀리 있는 상자가
      //     "안 골라진 것"이 되어 사슬이 뒤로 흐른다 — 그게 행동 변경이다.
      const hit = pickAt(clickWx, clickWy);
      if (hit && hit.kind === 'item') {
        const distToMe = Math.hypot(hit.absX - myAbsPredicted.x, hit.absY - myAbsPredicted.y);
        if (distToMe > 100) { showNotice('너무 멀리 있어 손이 안 닿습니다'); return; }
        onbPickNote([hit.id]);   // ★[T2413] 더미째
        sendPrimary({ type: 'pickup_item', giId: hit.id });
        return;
      }
      if (hit && hit.kind === 'site') {
        const b = hit.obj;
        if (b.type === 'furnace') sendPrimary({ type: 'furnace_smelt', buildingId: b.id });   // ★완공 노 클릭 = 조업
        else if (b.type === 'furnace_site') sendPrimary({ type: 'furnace_advance', buildingId: b.id });
        else if (b.type === 'charcoal_kiln') sendPrimary({ type: 'kiln_burn', buildingId: b.id });   // ★숯가마 클릭 = 조업
        else if (b.type === 'kiln_site') sendPrimary({ type: 'kiln_advance', buildingId: b.id });
        else if (b.type === 'well_site') sendPrimary({ type: 'well_advance', buildingId: b.id });   // ★[T557] 우물 터 시공
        else if (b.type === 'village_site') sendPrimary({ type: 'village_advance', buildingId: b.id });   // ★[배치 12] 회관 시공
        else if (b.type === 'shelter_site') sendPrimary({ type: 'shelter_advance', buildingId: b.id });   // ★[T62] 쉼터 시공
        else if (b.type === 'village_hall') { _pviHallId = b.id; sendPrimary({ type: 'village_inventory', buildingId: b.id }); } // ★[배치 12 ③] 완공 회관 클릭 = 마을 재고(권한은 서버가 본다)
        else sendPrimary({ type: 'hut_advance', buildingId: b.id });
        return;
      }
      if (hit && hit.kind === 'chest') {
        const b = hit.obj;
        const distToMe = Math.hypot(hit.absX - myAbsPredicted.x, hit.absY - myAbsPredicted.y);
        if (distToMe > 160) { showNotice('너무 멀리 있어 손이 안 닿습니다'); return; }
        // Phase 4d-1: 거래소 chest는 마을 거래소 modal로
        if (b.data?.isExchange && b.data?.village && typeof window.openVillageMarket === 'function') {
          window.openVillageMarket(b.data.village);
        } else if (typeof openInvWithContainer === 'function') {
          openInvWithContainer(b.id);
        }
      }
    });

    // 거래소·상자 패널 이벤트
    document.getElementById('marketBuyBtn')?.addEventListener('click', () => placeOrder('buy'));
    document.getElementById('marketSellBtn')?.addEventListener('click', () => placeOrder('sell'));
    document.getElementById('marketCloseBtn')?.addEventListener('click', toggleMarketplace);
    document.getElementById('craftCloseBtn')?.addEventListener('click', toggleCraft);
    document.getElementById('cookCloseBtn')?.addEventListener('click', toggleCookPanel);
    document.getElementById('tribeCloseBtn')?.addEventListener('click', toggleTribePanel);
    document.getElementById('chestCloseBtn')?.addEventListener('click', closeChest);
    document.getElementById('chestPutWood')?.addEventListener('click', () => { if (openChestId) sendPrimary({type:'chest_put', buildingId: openChestId, item: 'wood', amount: 1}); });
    document.getElementById('chestPutStone')?.addEventListener('click', () => { if (openChestId) sendPrimary({type:'chest_put', buildingId: openChestId, item: 'stone', amount: 1}); });
    document.getElementById('chestTakeWood')?.addEventListener('click', () => { if (openChestId) sendPrimary({type:'chest_take', buildingId: openChestId, item: 'wood', amount: 1}); });
    document.getElementById('chestTakeStone')?.addEventListener('click', () => { if (openChestId) sendPrimary({type:'chest_take', buildingId: openChestId, item: 'stone', amount: 1}); });
  }

  // 14.46-b-smooth-fix: health 폴링 실패 시 자동 중단 (TLS/HTTPS 강제 환경에서 콘솔 도배 방지)
  let healthFailCount = 0;
  let healthInterval = null;
  async function refreshHealth() {
    try {
      const r = await fetch('/health');
      const h = await r.json();
      healthFailCount = 0;
      const lines = Object.entries(h).map(([id, s]) =>
        `${id}: ${s.up ? (s.players ?? 0) + '명' : '꺼짐'}`);
      document.getElementById('health').innerText = lines.join('  ');
    } catch (e) {
      healthFailCount++;
      if (healthFailCount >= 3 && healthInterval) {
        clearInterval(healthInterval);
        healthInterval = null;
        console.warn('[health] fetch 3회 실패 → 폴링 중단 (HTTPS 강제 환경)');
        const el = document.getElementById('health');
        if (el) el.innerText = '(health 폴링 비활성)';
      }
    }
  }

  // === 연결 관리 ===
  function connect(zoneId, role, transfer) {
    if (role === 'primary') _vilFinish();   // ★[T982] 주 존에 붙을 때 마을 그림이 아직 나눠 굽는 중이면 남은 것을 다(세계 첫 그림 전에 아홉 장 · 20-r2)
    const existing = conns.get(zoneId);
    if (existing) {
      // ★유령 클라 fix: 살아있는(CONNECTING/OPEN) 엔트리만 재사용. CLOSING/CLOSED 엔트리를 재사용하면
      //   새 ws가 영영 안 생겨 클라가 옛 예측 좌표에 고착된다(= 유령). 죽은 엔트리는 버리고 새로 연결.
      if (existing.ws.readyState <= 1) {
        if (existing.role !== role) existing.role = role;
        if (role === 'primary') primaryZoneId = zoneId;
        return;
      }
      try { existing.ws.close(); } catch (e) {}
      conns.delete(zoneId);
    }
    const meta = zonesMeta[zoneId];
    if (!meta) return;
    const params = new URLSearchParams();
    if (role === 'observer') {
      params.set('observer', '1');
      // observer는 자기 viewport(예측 좌표를 해당 zone-local로 변환) 전송
      const meta2 = zonesMeta[zoneId];
      if (meta2) {
        const zW2 = meta2.zoneWidth || 100000, zH2 = meta2.zoneHeight || 100000;
        params.set('vx', Math.max(0, Math.min(zW2, myAbsPredicted.x - meta2.worldOffsetX)));
        params.set('vy', Math.max(0, Math.min(zH2, myAbsPredicted.y - (meta2.worldOffsetY||0))));
      }
    } else if (transfer && transfer.token) {
      // 핸드오프는 인증 우회 — 토큰이 source 서버에서 발급한 신원 증명
      params.set('handoff_token', transfer.token);
    } else {
      // 신규 접속 — 인증 정보 전송
      if (myUsername) params.set('username', myUsername);
      if (myPassword) params.set('password', myPassword);
      // ★[배치 13→14] 게스트 영속 신원 토큰. **이름·비밀번호와 함께 보내도 된다** — 그게 곧
      //   **승계**(게스트로 지은 것을 그대로 들고 계정이 되기) 요청이기 때문이다(배치 14 ①).
      //   ⚠서버는 이 토큰만으로 남의 계정을 열지 않는다: 승계는 **비밀번호가 아직 없는 행**에만
      //     허용되고, 그 이름이 이미 남의 계정이면 거절된다. 옛 토큰이 남아 있는 채로 기존 계정에
      //     로그인하면 서버가 `not_promotable` 로 흘려보내 평소 로그인이 된다.
      if (myGuestToken) params.set('guest_token', myGuestToken);
      params.set('name', myName);
      params.set('color', myColor);
      if (onbStartVid != null) params.set('start_vid', String(onbStartVid));   // ★[온보딩 v2] 시작 화면에서 고른 마을 — 서버가 그 마을 도착 지점으로 앉힌다
    }
    if (_t1163Hf[zoneId]) params.set('hf', _t1163Hf[zoneId]);   // ★[T1163] 가진 지형 절 서명(서버가 같으면 welcome 에서 지형을 뺀다)
    const url = `${meta.wsUrl}/?${params.toString()}`;
    const ws = new WebSocket(url);
    if (role === 'primary' && _ld.rx && _ld.at.ws == null) { _ldMark('ws'); ws.addEventListener('open', () => _ldMark('open'), { once: true }); }   // ★[T920] 첫 접속 창에만
    const c = {
      ws, role, zoneId,
      meta: null,
      resources: new Map(),
      claims: new Map(),
      buildings: _t1446NewBlds(),   // ★[T1446] 켬 = 화면 상자 색인을 같이 고치는 Map(끔 = 종전 `new Map()`)
      mobs: new Map(),
      groundItems: new Map(), // Phase 14.23 — 바닥 떨어진 아이템
      others: new Map(),
      corpses: new Map(),     // Phase 5-7 — 동물 사체
    };
    conns.set(zoneId, c);
    if (role === 'primary') {
      primaryZoneId = zoneId;
      // ★[접속 진단] 이 시도의 시작을 적는다 — 배너가 "몇 초째 · 몇 번째"를 말할 재료다.
      // ★여기 도달했다는 건 **새 소켓을 실제로 연다**는 뜻이다(살아 있는 연결은 위에서 일찍 나간다).
      //   그러니 이전 상태가 ready 였든 아니든 지금은 connecting 이다 —
      //   1차 실장이 `!== 'ready'` 로 막았더니, 잘 놀다가 끊긴 경우엔 **상태가 ready 로 굳어**
      //   시도 횟수도 안 세고 배너도 안 떴다(재민이 본 침묵의 한 갈래가 정확히 이것이다).
      connAttempts++; connStartedAt = performance.now(); connHelloAt = 0;
      if (!connOutageAt) connOutageAt = connStartedAt;   // ★끊김의 **시작**은 한 번만 찍는다
      connMark('connecting', { stage: '', ref: '' });
    }
    // ★유령 클라 fix: 자기 conn 객체(c)를 같이 넘김. 교체된 옛 소켓이 close 직전 흘리는 잔여 메시지가
    //   zoneId 재조회로 "새 연결"의 상태에 섞여 들어가던 경로 차단(myPid/좌표/엔티티 오염).
    //   ★[T486 ③] 프레임 캡처가 켜져 있을 때만 메시지 처리 시간을 쌓는다(`__frameCapture` · 끔이면 종전 한 줄 그대로).
    //   ★[T920] 첫 접속 창(눌림 → 첫 입력 가능) 동안 주 소켓 메시지는 `_ldRx` 가 한 번 풀어 갈래 · 글자 수를 적고 그 값을 그대로 넘긴다(두 번 안 푼다).
    ws.onmessage = (ev) => {
      const _m = (_ld.rx && c.role === 'primary') ? _ldRx(ev.data) : null;
      if (!window.__fcOn) return handleMessage(zoneId, _m || JSON.parse(ev.data), c);
      const _t0 = performance.now();
      try { return handleMessage(zoneId, _m || JSON.parse(ev.data), c); } finally { window.__fcMsgMs += performance.now() - _t0; window.__fcMsgN++; }
    };
    ws.onclose = (ev) => {
      if (conns.get(zoneId) === c) conns.delete(zoneId);
      _lastCloseAt.set(zoneId, performance.now()); // cooldown 기록
      // ★[T1077] 넘김 실패를 본다 — ⓐ 넘겨받을 존 소켓이 welcome(`c.meta`) 전에 닫혔다(그 주소에 못 붙음 · 재시도도 같은 문) ·
      //   ⓑ 보낸 존이 먼저 닫았는데(ACK 3초 시한 — 몸을 지웠다) 받을 존은 아직 welcome 전이다(주소가 막혀 열리지도 닫히지도 않는 판).
      if (_hoTo && ((zoneId === _hoTo && !c.meta) || (zoneId === _hoFrom && !(conns.get(_hoTo) && conns.get(_hoTo).meta)))) _t1077HoFail(_hoTo);
      // Phase 5-G trace: close 이유 진단
      console.warn('[ws] close', zoneId, 'role=' + role, 'code=' + ev.code, 'reason=' + (ev.reason || '(empty)'), 'wasClean=' + ev.wasClean);
    };
    ws.onerror = (ev) => {
      console.warn('[ws] error', zoneId, 'role=' + role);
    };
  }

  // ★★[T1125 ③] welcome 을 받는 중인 소켓 — 서버 머리(`welcome_head` · 서버 손잡이 `T1125_WEL_HEAD`)가 선 뒤 그 welcome 이 올 때까지.
  //   돌려주는 것: null(받는 중 아님 — 감시 셋 종전 그대로) · { at: 머리 받은 때, ms: 서버가 실어 준 기다릴 몫(바이트 ÷ 서버의 바닥 속도), bytes }.
  //   감시 셋(pong · 서버 틱 · 탭 복귀)은 받는 동안 기준을 max(종전 기준, at) 으로 당기고 창을 ms 만큼 늘린다 — welcome 이 오면 걷힌다(그 소켓이 닫히면 conn 째 사라진다).
  //   왜: 넘긴 뒤 welcome(라이브 약 1.7 MB)이 느린 길에서 10초를 넘기면 감시견이 **받는 중인 소켓**을 좀비로 끊고, 다시 붙은 소켓에 같은 바이트가 처음부터 다시 왔다(★재민 11-03 · 약 40초).
  function _t1125Hold(c) { return (c && c._t1125W) || null; }
  // ★★[T1125 ⑥ ⑧] 판 서명(서버 `T1125_LEAN_PROMOTE`) — 존마다 가진 지형 서명 · 가진 표 일곱 서명. 승격 때 `have` 로 알린다(같으면 서버가 그 칸을 뺀다).
  //   예측 유지(서버 `T1125_KEEP_PRED` → `uiCfg.keepPred`) — 넘기 동안 예측을 멈추지 않고 승격 welcome 은 자리를 적기만 한다(첫 틱이 한 번 보정).
  const _t1125Ht = {};
  let _t1125Tb = null;
  // ★[T1163] 로비 `/terrain.json` 으로 가진 존 절의 서명(`public/terrain-sig.js` — 99-main 선로딩이 setHardcoded 앞에 센다) — 존 접속 주소 `hf` 로 실는다.
  //   서버 손잡이 `T1163_WELCOME_SIG` 켬 · 같으면 그 welcome 은 지형을 빼고 `hfHit` 를 싣는다(끔 · 다르면 종전대로 지형이 온다). 선로딩 전에 붙으면 칸이 없다(종전).
  const _t1163Hf = {};
  function _t1125Keep() { return !!(typeof uiCfg !== 'undefined' && uiCfg && uiCfg.keepPred === true); }

  // ★[T1077] 넘겨받을 존에 못 붙었다 — 화면에 까닭 한 줄(하십시오체 · 존 이름은 표시 이름 — 서버 T564 알림과 같은 자리)
  function _t1077HoFail(zid) {
    const nm = (zonesMeta[zid] && zonesMeta[zid].displayName) || zid;
    const t = `${nm} 서버에 연결하지 못했습니다`;
    if (_hoFail === t) return;
    _hoFail = t;
    console.warn('[handoff] 받을 존 접속 실패', zid);
    paintConnBanner();
  }

  // Phase 5-G: observer 연결 fail 시 cooldown — 매 frame retry storm 방지
  const _lastCloseAt = new Map(); // zoneId -> performance.now() at close
  const RECONNECT_COOLDOWN_MS = 5000;

  function closeConnection(zoneId) {
    const c = conns.get(zoneId);
    if (!c) return;
    try { c.ws.close(); } catch (e) {}
    conns.delete(zoneId);
    _lastCloseAt.set(zoneId, performance.now());
  }

  function handleMessage(zoneId, msg, srcConn) {
    const c = conns.get(zoneId);
    if (!c) return;
    // ★유령 클라 fix: 이미 교체된(superseded) 소켓의 메시지는 전부 폐기.
    //   재연결 레이스에서 옛 ws의 버퍼된 tick/kicked/welcome이 새 conn 상태를 덮어쓰던 것을 막는다.
    if (srcConn && srcConn !== c) return;
    window.__sfx && window.__sfx.recv(msg, c);   // ★[T283] 소리 훅 한 줄 — **수신**(자원을 지우기 전이어야 한다 · 로직 0)

    if (msg.type === 'welcome') {
      // 끊김 측정: promote 보낸 뒤 welcome 도착까지 걸린 시간 + welcome 처리 시간
      const _wStart = performance.now();
      if (msg.weather && typeof msg.weather.snow === 'number') { c.snowV = msg.weather.snow; if (typeof msg.weather.snowCm === 'number') c.snowCm = msg.weather.snowCm; }   /* ★[T1648 ②] 깊이 cm 도(켬만 · 끔 = 칸 없음) */   // ★[T1630 ④] 그 존 적설(관측 소켓도 — 이음매 섞기 · 끔 = 칸 없음)
      if (!msg.observer) { fishState = null; window.__fishState = null; }   // ★[T2415] 새 몸 — 옛 소켓에서 받은 찌는 지운다(이어진 줄이 있으면 서버가 이 welcome 바로 뒤에 `fish_state` 를 준다)
      if (!msg.observer) { myPvpEnabled = false; window.__followTarget = null; }   // ★[T2417] PvP 글 · 따라가기 화살도 — 몸이 이어졌으면 서버가 이 welcome 바로 뒤에 다시 세운다(`pvp_state` · `gauges.follow`)
      if (!msg.observer) npcAskReset();   // ★[T2368] 옛 소켓에 물은 말은 답이 안 온다 — "…" 를 걷고 다시 물을 수 있게
      if (!msg.observer) evBriefedDay.clear();   // ★[T1503 · T1489 회부 3 · T1495 회부 3] 새 몸(다시 접속 · 존 넘김)이면 "오늘 brief 한 마을" 표를 비운다 — 마을 번호는 존마다 1 부터라(닛폰 1 ~ 36 ⊂ 한반도) 옛 존 번호가 새 존 마을 brief 를 막았다
      if (c._t1125W) {   // ★[T1125 ③] 받는 중이 끝났다 — 걸린 때 · 바이트 한 줄(실기 콘솔) · 주 소켓이면 감시 기준을 지금으로(틱 · pong 은 이 welcome 바로 뒤에 줄 서 있다 — T439 승격 규칙과 같은 꼴)
        const w = c._t1125W; c._t1125W = null;
        console.log(`[welcome] ${(w.bytes / 1024).toFixed(0)} KB 받음 — 머리 뒤 ${((_wStart - w.at) / 1000).toFixed(1)}초 · ${c.role}`);
        if (c.role === 'primary') { if (lastTickAt) lastTickAt = _wStart; c.firstPingAt = 0; c.lastPongAt = 0; }   // 틱 기준은 이미 선 때만(첫 접속 — 첫 틱 전엔 틱 감시가 안 도는 종전 그대로)
      }
      if (msg.sig) {   // ★[T1125 ⑥] 실려 온 것의 서명을 적는다(빠진 칸 = 서버가 같은 서명을 안다 — 가진 것 그대로)
        const _sz = c.zoneId || (msg.zone && msg.zone.id);
        if (msg.hardcodedTerrain && _sz) _t1125Ht[_sz] = msg.sig.ht;
        if (msg.recipes) _t1125Tb = msg.sig.tb;
      }
      if (msg.hfHit) {   // ★[T1163] 서버가 지형을 뺐다 — 로비에서 받은 절(이미 setHardcoded)이 이 존 절과 같다. 이미 적용한 존으로 적고(다음 welcome 이 지형을 실어도 다시 안 갈아 끼운다) · 승격 때 알릴 서명도 적는다.
        const _hz = c.zoneId || (msg.zone && msg.zone.id);
        if (_hz) { _terrainAppliedZones.add(_hz); if (msg.sig && msg.sig.ht) _t1125Ht[_hz] = msg.sig.ht; }
      }
      if (!msg.observer && msg.pid) c._t1125Pid = msg.pid;   // ★[T1125 ⑧] 이 소켓에서 내 몸의 pid(틱에서 내 몸을 찾는 열쇠)
      if (c.zoneId && zonesMeta[c.zoneId] && zonesMeta[c.zoneId].hosted === false && uiCfg && uiCfg.streams) { try { loadStreams(); } catch (e) {} }   // ★[T1130] 호스트 없다고 적힌 존에 붙었다(표시가 틀렸다) — 붙은 존은 표시와 상관없이 개울을 받는다(00-const `_t1130Skip`)
      // ★[T1160 · 결함] `promoted` 는 **이 소켓에 승격(`promote_to_primary`)을 보냈을 때만** 승격 welcome 이다(관측 → 주 · 넘기).
      //   그 밖의 welcome 에 실린 `promoted` 는 끔 서버(`T1160_GUEST_MERGED=0`)의 게스트 → 계정 승계 표다 — `guestMerged` 로 옮겨 읽는다.
      //   종전엔 한 칸 두 뜻이라 존을 넘는 승격마다 게스트 열쇠를 지웠고(재접속 = 새 게스트), 승계 첫 welcome 은 승격 갈래를 타 자원 · 땅 · 건물을 안 받았다.
      if (msg.promoted && !c._promoteSentAt) { msg.guestMerged = true; msg.promoted = false; }
      if (c._promoteSentAt) {
        console.log('[handoff] promote→welcome gap =', (_wStart - c._promoteSentAt).toFixed(0), 'ms',
          '| entities res=' + (msg.resources?.length||0), 'bld=' + (msg.buildings?.length||0), 'mob=' + (msg.mobs?.length||0));
        c._promoteSentAt = 0;
      }
      c.meta = msg.zone;
      // ★★[2026-08-03f 배치 13] 영속 신원 수신.
      //   `playerId` — 소유 표시(사유지 목록 등)가 대조할 **정본**이다. 등록 계정이면 username 과
      //   같고, 게스트면 `anon_<고정 접미사>` 다. 종전엔 이 값이 없어서 게스트의 제 사유지가
      //   화면에서 남의 것으로 보였다.
      if (typeof msg.playerId === 'string' && msg.playerId) myPlayerId = msg.playerId;
      //   `guestToken` — 다음 접속에 제시할 열쇠. **저장만 하고 절대 표시하지 않는다.**
      //   (알림·채팅·콘솔 어디에도 찍지 않는다 — 토큰 유출 = 계정 탈취)
      if (typeof msg.guestToken === 'string' && msg.guestToken && msg.guestToken !== myGuestToken) {
        myGuestToken = msg.guestToken;
        try { localStorage.setItem(GUEST_TOKEN_KEY, myGuestToken); } catch (e) {}
      }
      //   ★[배치 14 ①] 승계됐다 — 그 토큰은 서버에서 **이미 죽었다**(guest_token = NULL).
      //   여기서도 지운다: 죽은 열쇠를 브라우저에 남겨 둘 이유가 없다(벨트와 멜빵).
      if (msg.guestMerged) {   // ★[T1160] 승계 표는 `guestMerged` 하나 — 승격(`promoted` · 넘기)은 열쇠를 안 건드린다
        myGuestToken = '';
        try { localStorage.removeItem(GUEST_TOKEN_KEY); } catch (e) {}
      }
      // ★시대 게이트 — 건축 메뉴는 **이 세상에 알려진 노**만 보여준다(era.js 가 유일한 진실, 클라 표 없음).
      //   청동기엔 괴련로 버튼이 아예 없다: era.js 의 "지식 축은 순수 플레이어 지식" 원칙 — 있다는 것조차
      //   알려주지 않는다. 시대가 열리면 다음 접속 때 버튼이 생긴다.
      try {
        const _known = new Set(((msg.zone && msg.zone.era && msg.zone.era.furnaces) || []).map(f => f.k));
        document.querySelectorAll('[data-era-tech]').forEach(b => { b.style.display = _known.has(b.dataset.eraTech) ? '' : 'none'; });
      } catch (e) {}
      // Phase 5-G: 서버에서 받은 hardcoded terrain (한반도 새 강·호수) — 미니맵 표시용
      const _zid = c.zoneId || (msg.zone && (msg.zone.id || msg.zone.zoneId)) || c.id;
      if (msg.hardcodedTerrain && window.Terrain && window.Terrain.setHardcoded && _zid) {
        // Phase 5-K: terrain은 zone별 정적이고 시작 시 전체 선로딩됨.
        // 매 welcome(=매 핸드오프)마다 캐시를 비우면 경계 크로싱 때 fps가 뚝 떨어진다(강 거리 셀마다 재계산).
        // 이미 적용한 zone이면 재적용·캐시 클리어를 스킵 — 경계 크로싱 렉 제거.
        if (!_terrainAppliedZones.has(_zid)) {
          window.Terrain.setHardcoded(_zid, msg.hardcodedTerrain);
          _waterCellCache.clear(); // 최초 1회만 — 셀 단위 캐시 무효화
          _natChunk.clear();       // ★[배치 21] 자연물 청크 배치
          _shoreTiles.clear();
    _shoreTiles.clear(); _prismCell.clear();   // ★[T2338]
          _groundTiles.clear();   // ★[배치 19] 지면 베이크도 함께
          _rockCellCache.clear();
          if (typeof window.__invalidateMinimapCache === 'function') window.__invalidateMinimapCache();
          _terrainAppliedZones.add(_zid);
          console.log('[terrain] hardcoded applied:', _zid, 'rivers=' + msg.hardcodedTerrain.rivers.length, 'lakes=' + msg.hardcodedTerrain.lakes.length);
        }
      } else if (msg.hardcodedTerrain) {
        console.warn('[terrain] hardcoded received but skipped — zid=' + _zid + ' Terrain=' + !!window.Terrain + ' setHardcoded=' + !!(window.Terrain && window.Terrain.setHardcoded));
      }
      if (msg.promoted || msg.back) {   // ★[T1092] `back` = 넘기 실패 되돌림 welcome(넘긴 존 소켓 그대로 — 승격과 같은 꼴 · 게스트 열쇠는 안 건드린다)
        // Phase 5-K4: observer ws 재사용 promote — resources/claims/buildings/mobs 전부
        // observer로 이미 받아 실시간 갱신(tick) 중이므로 그대로 유지. clear/rebuild 안 함 → 끊김 0.
      } else {
        c.resources.clear(); c.claims.clear(); c.buildings.clear(); c.mobs.clear();
        if (c.groundItems) c.groundItems.clear();
        for (const r of (msg.resources || [])) c.resources.set(r.id, r);
        for (const cl of (msg.claims || [])) c.claims.set(cl.id, cl);
        for (const b of (msg.buildings || [])) c.buildings.set(b.id, b);
        if (msg.rooms) ingestRooms(msg.rooms, null, c.meta || msg.meta || zonesMeta[primaryZoneId]);   // ★[배치 18 ①] welcome 시 서버 방 스냅샷
        for (const m of (msg.mobs || [])) c.mobs.set(m.mid, m);
        for (const gi of (msg.groundItems || [])) c.groundItems.set(gi.id, gi);
        // §4-4 Stage 4A: 마을 시뮬 영토(경계 셀 or 반경 근사) — welcome 1회, 이후 sim_village_day가 pop만 갱신
        c.simVillages = (msg.simVillages && msg.simVillages.length) ? msg.simVillages : null;
        // §11 도적: 소굴·야영 마커(welcome 1회, 이후 bandit_camps가 변경분 방송)
        c.banditCamps = (msg.banditCamps && msg.banditCamps.length) ? msg.banditCamps : null;
        // §16 답압 길: 등급 셀 flat [cx,cy,lv,...](welcome 1회, 이후 road_cells가 변경분 방송)
        c.roads = _t1446NewRoads();   // ★[T1446] 켬 = 화면 상자 색인을 같이 세우는 Map(끔 = 종전 `new Map()`)
        if (msg.roads && c.roads._load) c.roads._load(msg.roads);   // ★[T1446] 켬 — 같은 키 · 같은 차례 · 색인은 수로 바로(끔이면 아래 종전 한 줄)
        else if (msg.roads) for (let i = 0; i < msg.roads.length; i += 3) c.roads.set(msg.roads[i] + ',' + msg.roads[i + 1], msg.roads[i + 2]);
        // ★[배치 20 B] 타일 상태: 기준선에서 **벗어난 셀만** flat [cx,cy,qv,geo,ore,...](welcome 1회,
        //   이후 tile_state 가 변경분 방송). 손 안 댄 셀은 여기 없고 `SoilBase.baseAt` 로 계산한다.
        c.soil = new Map();
        if (msg.soil) for (let i = 0; i + 4 < msg.soil.length; i += 5) {
          c.soil.set(msg.soil[i] + ',' + msg.soil[i + 1], { v: msg.soil[i + 2] * 16, geo: msg.soil[i + 3] | 0, ore: msg.soil[i + 4] | 0 });
        }
        _groundTiles.clear();   // 상태가 들어왔으니 기준선으로 구운 타일은 버린다
        // ★[다리 층] 통나무 널다리 셀(정적 맵 사물 — welcome 1회). 렌더 + 클라 콜라이더 미러 둘 다에 쓴다.
        //   서버 isTerrainBlockedLocal이 이 셀에서 물 차단을 푸는데 클라가 안 풀면 예측이 물에 막혀
        //   러버밴딩·다리 위 스턱이 난다(좌표 단일 작성자 원칙상 클라 예측은 서버와 같은 판정이어야 함).
        c.bridges = new Set();
        if (msg.bridges) for (let i = 0; i + 1 < msg.bridges.length; i += 2) {
          const k = msg.bridges[i] + ',' + msg.bridges[i + 1];
          c.bridges.add(k);
          _bridgeAbs.add(((msg.zone.worldOffsetX / CL_BUILDING_SIZE) + msg.bridges[i]) + ',' + (((msg.zone.worldOffsetY || 0) / CL_BUILDING_SIZE) + msg.bridges[i + 1]));
        }
        if (msg.t1441) _t1441P.on = true;   // ★[T1441 ①] 짓기 미리보기가 서버에 남의 마을 땅을 묻는다(켬인 존만)
        if (msg.t1440) _t1440P.on = true;   // ★[T1440] 짓기 미리보기가 서버에 길을 묻는다(켬인 존만)
        if (msg.t1423NoBuild) {   // ★[T1423 ⓐ] 못 놓는 다리 칸 · 다리 머리(서버 ㉮ 칸 줄 — 다리 미러와 같은 셈으로 절대 칸에) · 켬인 존만 보낸다
          _t1423NoAbs.on = true;
          for (let i = 0; i + 1 < msg.t1423NoBuild.length; i += 2) _t1423NoAbs.add(((msg.zone.worldOffsetX / CL_BUILDING_SIZE) + msg.t1423NoBuild[i]) + ',' + (((msg.zone.worldOffsetY || 0) / CL_BUILDING_SIZE) + msg.t1423NoBuild[i + 1]));
        }
        if (msg.t1455) t1455Recv(c, msg.t1455);   // ★[T1455] 마을 다리 낡음(끊긴 칸 · 걸음 배수)
        // ★[11차 T3 환호] 도랑 셀 flat [cx,cy,…] — 서버 콜라이더 미러 + 타일 렌더 원천(마을 소유 사물, welcome 1회)
        c.ditches = new Set();
        if (msg.ditches) for (let i = 0; i + 1 < msg.ditches.length; i += 2) {
          c.ditches.add(msg.ditches[i] + ',' + msg.ditches[i + 1]);
          _ditchAbs.add(((msg.zone.worldOffsetX / CL_BUILDING_SIZE) + msg.ditches[i]) + ',' + (((msg.zone.worldOffsetY || 0) / CL_BUILDING_SIZE) + msg.ditches[i + 1]));
        }
        // ★[곳간② 재고 표시] 곳간 물리 재고 flat [cx,cy,수량,…] — welcome 스냅샷, 이후 gran_stock 델타.
        //   회계(econ)가 아니라 NPC가 실제로 지고 와 쌓은 물리량이다. 사다리 앞 칸에 짐더미로 그린다.
        c.granStock = new Map();
        if (msg.granStocks) for (let i = 0; i + 2 < msg.granStocks.length; i += 3) {
          c.granStock.set(msg.granStocks[i] + ',' + msg.granStocks[i + 1], msg.granStocks[i + 2]);
        }
        // ★[10차 T4 장마당] 캐러밴 체류 중인 마을 중심 flat [ccx,ccy,…] — welcome 스냅샷, 이후 markets 방송.
        c.markets = (msg.markets || []).slice();
      }
      // 월드 시계 동기화 — 서버 now와 클라 now 차이를 보정해서 동일 phase 계산
      if (msg.worldClock) {
        worldClock = {
          epoch: msg.worldClock.epoch,
          dayLengthMs: msg.worldClock.dayLengthMs,
          dayPhaseRatio: msg.worldClock.dayPhaseRatio,
          serverNowOffset: msg.worldClock.serverNow - Date.now(), // serverNow = clientNow + offset · [T1310 클라 시계] 차 재기(축을 세우는 자리)
        };
        // ★[T2110] 경도 하루(T720 · 재민 10-13 판정) — 서버가 싣는 세 칸을 옮긴다(종전엔 빠져 하늘만 옛 식 = 존 안 x × 0.045 + 06:00 으로 그렸다 ·
        //   서버 현지 시각과 자리에 따라 14 ~ 109분 갈림 · 보고/T2110). 읽는 쪽은 이미 있다(20-r2-visibility `worldPhase` · `gameTimeString` · 34-m-renderloop `_lonView`).
        //   서버가 안 주면(`T720_LON_DAY=0`) 칸이 없어 종전 식 그대로.
        if (msg.worldClock.lonDay) { worldClock.lonDay = msg.worldClock.lonDay; worldClock.worldWidth = msg.worldClock.worldWidth; worldClock.sunrise = msg.worldClock.sunrise; }
      }

      if (!msg.observer) {
        myPid = msg.pid;
        if (typeof msg.name === 'string' && msg.name) myName = msg.name;   // ★[T1068] 머리 위 내 이름 = 서버 · 남이 보는 이름(서버 손잡이 `T1068_GUEST_NICK` 켬에서만 실린다 · 없으면 로비 이름칸 그대로 — 종전)
        inventory = msg.inventory;
        myLedger = msg.ledger || {}; myLots = msg.lots || {};      // ★[원장 승격] 인벤과 같은 스냅샷
        if (msg.uiCfg) uiCfg = Object.assign(uiCfg, msg.uiCfg);    // ★클라 손잡이는 서버 env 가 정본
        if (msg.uiCfg && msg.uiCfg.t1238 && typeof t1238AskInfo === 'function') setTimeout(() => { try { t1238AskInfo(); } catch (e) {} }, 1200);   // ★[T1238] 맞닿은 칸 · 고른 칸 목록(우클릭 메뉴가 읽는다)
        if (msg.uiCfg && (msg.uiCfg.hidpi === true || HIDPI > 1)) _t1193Apply();   // ★[T1193] 서버 env `T1193_HIDPI` — 뒤판을 다시 잡는다(칸 없음 · 끔이면 안 부른다)
        if (((uiCfg && uiCfg.coast588) || '') !== _coast588At) { try { precomputeAllWaterTiles(); } catch (e) { console.warn('water tile recompute fail:', e); } }   // ★[T588] 해안 손잡이가 부트 때와 다르면 같은 파일로 다시 굽는다(★T604 추신3 — 클라 기본 'b' = 서버 기본이라 보통 무동작 · 서버 '0' 이면 지금 식으로)
        if (msg.uiCfg && msg.uiCfg.streams) { try { loadStreams(); } catch (e) {} }   // ★[T585] 개울 래스터(존마다 한 번)
        for (const _sb of document.querySelectorAll('[data-action="small_hut_start"]')) _sb.style.display = (uiCfg && uiCfg.firstLot) ? '' : 'none';   // ★[T1392] 간이 움집 단추 — 서버 손잡이(`T1392_FIRST_LOT`)가 켰을 때만
        for (const _wb of document.querySelectorAll('[data-action="well_start"]')) _wb.style.display = (uiCfg && uiCfg.wellAct) ? '' : 'none';   // ★[T557] 우물 버튼 — 서버 손잡이(`T509_WELL`)가 정한다
        if (msg.tools) tools = msg.tools;
        if (Array.isArray(msg.toolItems)) toolItems = msg.toolItems;
        if (msg.equipped !== undefined) equipped = msg.equipped;
        if (msg.hotkey1 !== undefined) hotkey1 = msg.hotkey1;
        setTimeout(() => { try { updateHotkeyBar(); } catch(e){} }, 100);
        if (msg.recipes) recipes = msg.recipes;
        if (msg.itemRecipes) itemRecipes = msg.itemRecipes;
        if (msg.buildingRecipes) buildingRecipes = msg.buildingRecipes;
        if (msg.cookRecipes) cookRecipes = msg.cookRecipes;
        // ★[무게 배치] kg 카탈로그·용량 규격을 **서버에서 받는다**(사본 금지 — 클라가 표를 들면 갈린다)
        if (msg.itemWeights) { itemWeights = msg.itemWeights; window.__itemWeights = msg.itemWeights; }
        if (msg.carryCfg) { carryCfg = msg.carryCfg; window.__carryCfg = msg.carryCfg; }
        // ★★[이동 모델 2026-08-30] 손잡이 표는 **서버가 준다**(클라가 표를 갖지 않는다).
        //   여기서 못 받으면 모듈 기본값(legacy) — 옛 서버와도 그대로 돈다.
        if (msg.moveCfg) { _moveParams = window.MoveModel.paramsFrom(msg.moveCfg); window.__moveCfg = _moveParams; }
        if (msg.foodEffects) foodEffects = msg.foodEffects;
        if (msg.crops) applyCropPayload(msg.crops);          // ★[작물 층] 이름·아이콘·파종철
        // ★★[T55] 이름표 정본 — 한 번 받아 들고 다닌다(품목 카탈로그는 존 독립).
        //   ⚠덮어쓰지 않는다: 핸드오프 promote welcome 엔 안 실린다(관측) — 있으면 갱신, 없으면 유지.
        if (msg.itemLabels) { ITEM_LABEL_SRV = msg.itemLabels; window.__itemLabels = msg.itemLabels; }
        // ★[T66] 이름표가 오면 그때 **아이템 렌더를 굽는다**(구울 키 목록의 정본이 그 표다).
        if (msg.itemLabels && window.__preloadItemIcons) { try { window.__preloadItemIcons(); } catch (e) {} }
        // ★[T61] econ 자원 종류 이름 — 같은 경로·같은 규약(있으면 갱신 · 없으면 유지). 클라 사본은 지웠다.
        if (msg.categoryLabels) { CATEGORY_KO_SRV = msg.categoryLabels; window.__categoryLabels = msg.categoryLabels; }
        if (msg.resourceVerbs) resourceVerbs = msg.resourceVerbs;   // ★[T90] 자연물 동사 이름표(사본 0)
        if (msg.plantSeeds) plantSeeds = msg.plantSeeds;             // ★[T124] 심을 수 있는 씨앗(서버 정본 · 사본 0)
        if (msg.resourceVerbsAlt) resourceVerbsAlt = msg.resourceVerbsAlt;   // ★[T135] 두 번째 동사(열매 따기)
        if (msg.treeFruitKo) treeFruitKo = msg.treeFruitKo;   // ★[T135] 종 → 열매 이름(서버 표 하나 · 클라 목록 0)
        if (msg.npcVerbs) npcVerbs = msg.npcVerbs;                   // ★[T126] 사람 동사 이름표(같은 규약)
        // ★[T66 ⓪] 직업·계절 이름 — 같은 규약(있으면 갱신 · 없으면 유지). 클라 사본 둘을 지웠다.
        if (msg.uiLabels) { UI_LABELS_SRV = msg.uiLabels; window.__uiLabels = msg.uiLabels; }
        // 플레이어 장비
        if (msg.equipmentRecipes) equipmentRecipes = msg.equipmentRecipes;
        if (msg.equipmentMeta) equipmentMeta = msg.equipmentMeta;
        if (Array.isArray(msg.equipment)) equipment = msg.equipment;
        if (msg.equipSlots) equipSlots = msg.equipSlots;
        if (msg.craftSkill) craftSkill = msg.craftSkill;
        if (msg.self.hp !== undefined) { myHp = msg.self.hp; myMaxHp = msg.self.maxHp; }
        if (msg.calendar) myCalendar = msg.calendar;   // ★[달력] 입장 즉시 — 첫 날짜 경계를 기다리지 않는다
        if (msg.calendarNext) { myCalNext = msg.calendarNext; myCalAt = +msg.calendarAt || 0; }   // ★[T728 ④] 켬일 때만 오는 칸
        if (msg.weather) myWeather = msg.weather;     // ★[온도] 입장 즉시 — 첫 gauges 를 기다리지 않는다
        if (typeof msg.self.hunger === 'number') myHunger = msg.self.hunger;
        if (typeof msg.self.thirst === 'number') myThirst = msg.self.thirst;
        if (typeof msg.self.vp === 'number') myVp = msg.self.vp;
        if (msg.self.tribeId !== undefined) myTribeId = msg.self.tribeId;
        if (msg.self.tribeName !== undefined) myTribeName = msg.self.tribeName;
        if (typeof msg.self.floor === 'number') myFloor = msg.self.floor;
        // 14.42-a — home 위치 (없으면 null)
        myHomeZone = msg.self.homeZone || null;
        myHomeX = (typeof msg.self.homeX === 'number') ? msg.self.homeX : null;
        myHomeY = (typeof msg.self.homeY === 'number') ? msg.self.homeY : null;
        const absX = msg.zone.worldOffsetX + msg.self.x;
        const absY = (msg.zone.worldOffsetY || 0) + msg.self.y;
        myAbsPos = { x: absX, y: absY }; myAbsPosAt = performance.now();
        // ★★[T1125 ⑧] 켬(`uiCfg.keepPred`) · 관측 소켓 승격 welcome · 예측이 서 있고 자리가 가까우면(보정 문 2,000px 안 — `applyServerCorrection` 의 그 수)
        //   **예측을 멈추지 않는다** — 권위 자리만 적고(위) 첫 틱(새 pid · ackSeq)이 `applyServerCorrection` 으로 한 번 보정한다(앵커 + 미ack 입력 다시 걷기).
        //   그 틱이 2초 안에 안 오면 고아 파수꾼(`lastTickWithMyPidAt` — 아래)이 다시 붙는다. 그 밖(끔 · 첫 접속 · 재접속 · 되돌림 · 먼 자리)은 종전 앵커 그대로.
        const _keep = !!(msg.promoted && _t1125Keep() && _renderReady && myAbsPredicted && Math.hypot(absX - myAbsPredicted.x, absY - myAbsPredicted.y) <= 2000);
        if (_keep) console.log(`[handoff] 예측 유지 — welcome 자리와 ${Math.round(Math.hypot(absX - myAbsPredicted.x, absY - myAbsPredicted.y))}px · 첫 틱이 보정`);
        // welcome = 풀 권위 리싱크(재연결/존이동) → 텔포처럼 취급: 미ack 입력 비우고 앵커.
        // ★유령 클라 fix: 앵커는 어떤 조건으로도 우회되지 않는다(primary welcome = 무조건 재앵커).
        if (!_keep) {
        pendingInputs.length = 0;
        myVel.vx = 0; myVel.vy = 0;   // ★관성도 끊는다(존 전환/재연결)
        _predAccum = 0;
        myAbsPredicted = { x: absX, y: absY };
        _renderPrev = { x: absX, y: absY };
        _renderCurr = { x: absX, y: absY };
        myAbsRender = { x: absX, y: absY };
        }
        _renderReady = true;
        // 옛 보정 lerp 잔재도 함께 리셋(respawn 경로와 동형) — 앵커 직후 옛 속도로 끌려가지 않게.
        correctionVel = { x: 0, y: 0 };
        correctionUntil = 0;
        correctionIgnoreWall = false;
        _selfGone = false;              // 서버에 내 실체가 다시 생김 → 예측 재개
        if (!initialWelcomeReceived) {
          initialWelcomeReceived = true;
        }
        lastTickWithMyPidAt = performance.now();
        updateHud();
      }
      // ★[접속 진단] 여기까지 왔으면 **들어간 것**이다. 배너를 걷고 시도 횟수를 0으로.
      if (c.role === 'primary') { connEverReady = true; connAttempts = 0; connHelloAt = 0; connOutageAt = 0;
        _hoTo = null; _hoFrom = null; _hoFail = '';   // ★[T1077] 주 존에 들어갔다 — 넘김 끝(실패 까닭도 걷는다)
        _reconnAt = 0;   // ★백오프 시계도 푼다 — 다음 끊김은 곧바로 한 번 시도한다(★[T1024] 켬이면 끊김을 본 순간부터 첫 간격 1초 뒤 · 33-m-conn)
        connMark('ready', { reason: '', stage: '', ref: '' }); }
      if (c.role === 'primary' && _ld.rx) _ldMark('welcomeDone');   // ★[T920] 첫 welcome 처리 끝
      if (typeof _wStart === 'number') {
        const _proc = performance.now() - _wStart;
        if (_proc > 5) console.log('[handoff] welcome 처리 =', _proc.toFixed(0), 'ms');
      }
    } else if (msg.type === 'welcome_head') {
      // ★★[T1125 ③] 큰 welcome 이 곧 온다(서버 손잡이 `T1125_WEL_HEAD` — 바이트 · 기다릴 몫) — 이 소켓은 welcome 까지 "받는 중"(`_t1125Hold`)
      c._t1125W = { at: performance.now(), ms: Math.max(0, +msg.waitMs || 0), bytes: Math.max(0, +msg.bytes || 0) };
      console.log(`[welcome] ${(c._t1125W.bytes / 1024).toFixed(0)} KB 받는 중 · ${c.role}`);
    } else if (msg.type === 'tick') {
      const now = performance.now();
      if (c.role === 'primary') {
        if (lastTickAt) lastServerPingMs = now - lastTickAt;
        lastTickAt = now;
        if (window.__fcOn && window.__fcTick) window.__fcTick.push([now, typeof msg.t === 'number' ? msg.t : null]);   // ★[T913] 프레임 캡처 중에만 — 받아 처리한 때 · 서버가 보낸 때(서버 Date.now)
        if (netStalled) setNetStalled(false);   // ★[정비 배치] 틱이 돌아왔다 = 유령 상태 해제·예측 재개
        // 14.49-c: 계단 z (0~32) — 서버 권위 값을 클라가 부드럽게 따라감
        if (typeof msg.selfZ === 'number') myStairZ = msg.selfZ;
      }
      const _mine = (pid) => pid === myPid && c.role === 'primary' && (!_t1125Keep() || c._t1125Pid === myPid);   // ★[T1125 ⑧] 켬 — 내 몸은 **그 소켓 welcome 이 준 pid** 로만 찾는다(넘긴 뒤 welcome 전 받는 존 틱에 옛 존 pid 와 같은 남의 pid 가 있어도 안 붙는다)
      for (const pp of msg.players) {
        if (_mine(pp.pid)) {
          const absX = c.meta.worldOffsetX + pp.x;
          const absY = (c.meta.worldOffsetY || 0) + pp.y;
          myAbsPos = { x: absX, y: absY }; myAbsPosAt = performance.now();
          // 리컨실리에이션: 권위 위치 + ackSeq(tick top-level)로 미ack 입력 replay
          applyServerCorrection(absX, absY, msg.ackSeq, msg.selfVx, msg.selfVy, msg.selfSide, Array.isArray(msg.selfHit) ? [c.meta.worldOffsetX + msg.selfHit[0], (c.meta.worldOffsetY || 0) + msg.selfHit[1]] : null);   // ★[T2201] 덩이 기억 · 처음 막힌 자리(존 → 절대 좌표 — 위 absX 와 같은 셈)
          lastTickWithMyPidAt = now;
        } else {
          // 서버가 메타 필드(name/color/maxHp/tribeName)를 첫 visible 때만 보냄. 나머진 prev 캐시 유지.
          const prev = c.others.get(pp.pid);
          const buf = prev?.buf || [];
          pushSample(buf, now, pp.x, pp.y);
          const vxNow = pp.vx || 0, vyNow = pp.vy || 0;
          const fvxKeep = (vxNow !== 0 || vyNow !== 0) ? vxNow : (prev?._fvx || 1);
          const fvyKeep = (vxNow !== 0 || vyNow !== 0) ? vyNow : (prev?._fvy || 0);
          // §4-4 P4: 전쟁 병사 전투 메타 — 서버는 muster 병사에만 br(궤주 비트) 매틱 송신 → 전투유닛 신호.
          //   bt(병종)·bs(진영)·bc(지휘관)은 최초가시분만 → prev 승계(0=champion/공격이라 !==undefined 판별).
          const _isWar = pp.br !== undefined;
          c.others.set(pp.pid, {
            pid: pp.pid,
            x: pp.x, y: pp.y,
            z: pp.z || 0, // 14.49-d: 계단 위 z
            floor: pp.floor || 0,
            vx: vxNow, vy: vyNow,
            _fvx: fvxKeep, _fvy: fvyKeep, // Phase 14.37: 마지막 facing
            _war: _isWar,
            bt: (pp.bt !== undefined) ? pp.bt : prev?.bt,
            bs: (pp.bs !== undefined) ? pp.bs : prev?.bs,
            bc: (pp.bc !== undefined) ? pp.bc : prev?.bc,
            br: _isWar ? (pp.br | 0) : 0,
            name: pp.name ?? prev?.name ?? '?',
            color: pp.color ?? prev?.color ?? '#5a9ae0',
            hp: pp.hp,
            maxHp: pp.maxHp ?? prev?.maxHp ?? 100,
            tribeName: pp.tribeName !== undefined ? pp.tribeName : prev?.tribeName,
            simJob: pp.simJob !== undefined ? pp.simJob : prev?.simJob, // §4-4 Stage 4A: 마을 NPC 직업(첫 visible 메타 + sim_village_day 갱신)
            npc: pp.npc !== undefined ? pp.npc : prev?.npc,             // ★[캐릭 시트] NPC 신원 1비트(첫 가시 메타)
            fr: pp.fr !== undefined ? pp.fr : prev?.fr,                 // ★[T115] 벗 1비트 — 보는 사람 기준(첫 가시 메타 · 끊기면 서버가 0 으로 다시 보낸다)
            mb: pp.mb !== undefined ? pp.mb : prev?.mb,                 // ★[T159] 마을 사람 1비트 — 벗 비트와 같은 승계 규약(미수신 = 유지)
            act: pp.act !== undefined ? pp.act : prev?.act, // ★[액션 라벨] 생활 층 행동(모내기·잠행·개간…) — 변경 시에만 수신, 미수신=유지
            clothes: pp.clothes !== undefined ? pp.clothes : prev?.clothes, // ★[T81] 남의 옷 재질 — act 와 같은 델타 문법(미수신=유지)
            tool: pp.tool !== undefined ? pp.tool : prev?.tool,             // ★[T87] 남이 손에 든 것(도구 type)
            carrier: pp.carrier !== undefined ? pp.carrier : prev?.carrier, // ★[T87] 남이 등에 진 것(지게 1비트)
            cap: pp.cap | 0, // §18 3파: 포로 표식(동적 1비트 — 회색 테두리 렌더)
            buf,
            lastX: prev?.x ?? pp.x, lastY: prev?.y ?? pp.y,
            lastT: now,
            lastAttackAt: prev?.lastAttackAt || 0,
          });
          // Phase 14.41: tick에 isDown=1 있으면 다운 상태 갱신 (보강 — broadcast 누락 대비)
          if (pp.isDown) downStates.set(pp.pid, true);
          else if (pp.isDown === undefined && downStates.has(pp.pid)) {
            // tick은 absent 키를 못 보냄. player_down_state로만 해제됨.
          }
        }
      }
      const alive = new Set(msg.players.map(p => p.pid));
      for (const pid of c.others.keys()) if (!alive.has(pid)) { c.others.delete(pid); downStates.delete(pid); }
      // mob 갱신 (tick에 포함된 것)
      if (Array.isArray(msg.mobs)) {
        const aliveMobs = new Set(msg.mobs.map(m => m.mid));
        for (const m of msg.mobs) {
          // mob도 메타(type/maxHp/tameOwner)는 첫 visible 때만. 나머지엔 prev 유지.
          const prev = c.mobs.get(m.mid);
          const buf = prev?.buf || [];
          pushSample(buf, now, m.x, m.y);
          const mvx = m.vx || 0, mvy = m.vy || 0;
          c.mobs.set(m.mid, {
            mid: m.mid,
            x: m.x, y: m.y,
            z: m.z || 0, floor: m.floor || 0, // 14.49-d
            vx: mvx, vy: mvy,
            _fvx: (mvx !== 0 || mvy !== 0) ? mvx : (prev?._fvx || 1),
            _fvy: (mvx !== 0 || mvy !== 0) ? mvy : (prev?._fvy || 0),
            hp: m.hp,
            type: m.type ?? prev?.type ?? 'deer',
            maxHp: m.maxHp ?? prev?.maxHp ?? 10,
            tameOwner: m.tameOwner !== undefined ? m.tameOwner : prev?.tameOwner,
            tameOwnerName: m.tameOwnerName !== undefined ? m.tameOwnerName : prev?.tameOwnerName,
            buf,
            lastX: prev?.x ?? m.x, lastY: prev?.y ?? m.y,
            lastT: now,
          });
          if (m.ps) c.mobs.get(m.mid).ps = m.ps;   // ★[T1237] 고라니 몸짓(1 엎드림 · 2 풀 뜯기) — 서버가 0 이면 안 싣는다(매틱 새 객체라 미수신 = 0) · 끔이면 이 칸이 서는 몹이 없다
        }
        // AOI 시야 밖으로 나간 mob 정리 (tick에 없으면 제거)
        for (const mid of c.mobs.keys()) if (!aliveMobs.has(mid)) c.mobs.delete(mid);
      }
    } else if (msg.type === 'inventory') {
      // ★[원장 승격] 스칼라·원장·로트는 **한 메시지 = 한 스냅샷**이다. 따로 받으면 반드시 어긋난다.
      const _invPrev = inventory;
      inventory = msg.inventory;
      if (typeof onbMinedNote === 'function') onbMinedNote(_invPrev, inventory);   // ★[T2236] 연장으로 여러 개 캤으면 한 줄 알림(읽기만)
      if (msg.ledger) myLedger = msg.ledger;
      if (msg.lots) myLots = msg.lots;
      updateHud(); renderCraftPanel(); if (cookOpen) renderCookPanel();
      // 종전엔 여기서 인벤 패널을 안 그려서 1초짜리 gauges 가 올 때까지 화면이 옛것이었다.
      if (invOpen) renderInvPanel(document.getElementById('invBody'));
    } else if (msg.type === 'cast_preview') {
      castPv[msg.itemType] = msg;   // 서버가 계산한 합금 물성 — 읽어서 그리기만 한다
      paintCastReadout(msg.itemType);
    } else if (msg.type === 'equipment') {
      // 플레이어 장비 인스턴스·장착 슬롯·제작 숙련 갱신
      if (Array.isArray(msg.equipment)) equipment = msg.equipment;
      if (msg.equipSlots) equipSlots = msg.equipSlots;
      if (msg.craftSkill) craftSkill = msg.craftSkill;
      renderCraftPanel();
      const sp2 = document.getElementById('sidePanel');
      if (sp2 && sp2.classList.contains('open')) {
        const spBody2 = document.getElementById('spBody');
        if (spBody2 && typeof renderCraftPanel2 === 'function') renderCraftPanel2(spBody2);
      }
      if (invOpen) renderInvPanel(document.getElementById('invBody'));
    } else if (msg.type === 'shop_info') {
      shopVillage = msg.village || null;
      const spS = document.getElementById('sidePanel');
      if (spS && spS.classList.contains('open')) {
        const spB = document.getElementById('spBody');
        if (spB && craftCat === 'trade' && typeof renderCraftPanel2 === 'function') renderCraftPanel2(spB);
      }
    } else if (msg.type === 'preserve_menu') {
      if (typeof onbSmokeNote === 'function') onbSmokeNote(msg.recipes);   // ★[T2251] 서버 보존 표(모닥불 갈래 = 훈제) → 「지금 할 일」 훈제 표
    } else if (msg.type === 'facility') {
      // ★★[시설 제작창 §8.5] 시설의 창 — **들어서면 열리고**(§8.2 의 유일한 예외: 맥락 창), 나가면 닫힌다.
      const was = myFacility && myFacility.near ? myFacility.near.bid : null;
      myFacility = msg;
      if (typeof onbCollectFacility === 'function') onbCollectFacility();   // ★[T2289] 새 시설 쪽지 = 받기 거리 거절 뒤의 낡은 "곁"을 거둠
      if (msg.near && msg.near.mine && typeof onbSmokeNote === 'function') onbSmokeNote(msg.recipes, msg.near.kind);   // ★[T2251] 내 모닥불 창의 훈제 줄 → 「지금 할 일」 훈제 표
      const now = msg.near ? msg.near.bid : null;
      if (now && now !== was && now !== _facAutoOpened && msg.near.mine && !msg.near.hearth) {   // ★[T1066] 움집 화덕은 저절로 안 연다(마을을 지날 때마다 창이 뜨지 않게 · 창은 K 로 연다)
        _facAutoOpened = now;
        openSide('facility');
      }
      // ★[T2324] "나가면 닫힌다"는 **곁에 있다가 떠났을 때만**(`was` 가 있을 때) — 1.2초 `facility_ask` 답은 곁이 아니면 늘 near:null 이라,
      //   종전엔 곁이 아닌 데서 [Shift K] · 아이콘으로 연 창이 0 ~ 1.3초 안에 늘 저절로 닫혔다(안내 글을 못 읽음 · e2e-ui ① 가끔 빨강의 뿌리 · T2323).
      //   곁이 아닌 데서 손으로 연 창은 플레이어가 닫을 때까지 둔다 · 그 창을 든 채 곁에 들어섰다 떠나면 닫힌다(was 가 선다).
      if (!now) { _facAutoOpened = null; if (was && activeSide === 'facility') closeSide(); }
      if (activeSide === 'facility') renderSide('facility');
    } else if (msg.type === 'craft_queue') {
      if (myFacility) myFacility.queue = msg.queue || [];
      if (activeSide === 'facility') renderSide('facility');
    } else if (msg.type === 'dishes') {
      dishes = Array.isArray(msg.dishes) ? msg.dishes : [];
      if (cookOpen) renderCookPanel();
      const sp3 = document.getElementById('sidePanel');
      if (sp3 && sp3.classList.contains('open')) {
        const spBody3 = document.getElementById('spBody');
        if (spBody3 && craftCat === 'food' && typeof renderCraftPanel2 === 'function') renderCraftPanel2(spBody3);
      }
    } else if (msg.type === 'tools_update' || msg.type === 'tools') {
      // 14.53: toolItems 리스트 + equipped (instance id) + hotkey1
      if (Array.isArray(msg.toolItems)) toolItems = msg.toolItems;
      if (msg.tools) tools = msg.tools; // 옛 호환
      if (msg.equipped !== undefined) equipped = msg.equipped;
      if (msg.hotkey1 !== undefined) hotkey1 = msg.hotkey1;
      updateHotkeyBar();
      updateHud(); renderCraftPanel();
      // 좌측 sidePanel craft 열려있으면 갱신
      const sp = document.getElementById('sidePanel');
      if (sp && sp.classList.contains('open')) {
        const spBody = document.getElementById('spBody');
        if (spBody && typeof renderCraftPanel2 === 'function') renderCraftPanel2(spBody);
      }
      if (invOpen) renderInvPanel(document.getElementById('invBody'));
    } else if (msg.type === 'resource_removed') {
      c.resources.delete(msg.id);
    } else if (msg.type === 'resource_update') {
      const r = c.resources.get(msg.id); if (r) r.hp = msg.hp;
    } else if (msg.type === 'resource_spawn') {
      c.resources.set(msg.resource.id, msg.resource);
    } else if (msg.type === 'resources_spawn') {        // 배치 — 숲 청크 활성화 시 수백 그루 한 번에
      const arr = msg.resources || [];
      for (let i = 0; i < arr.length; i++) c.resources.set(arr[i].id, arr[i]);
    } else if (msg.type === 'resources_removed') {      // 배치 제거 — 청크 비활성화
      const ids = msg.ids || [];
      for (let i = 0; i < ids.length; i++) c.resources.delete(ids[i]);
    } else if (msg.type === 'buildings_spawn') {        // 배치 — 청크 활성화 시 NPC 집 등 한 번에 (welcome 폭주 방지)
      const arr = msg.buildings || [];
      for (let i = 0; i < arr.length; i++) c.buildings.set(arr[i].id, arr[i]);
      clWallMapBuiltAt = 0; clStairCacheBuildAt = 0;   // wall/stair 캐시 재빌드 강제 (다음 프레임)
    } else if (msg.type === 'bridges_add') {            // ★[T527] 마을 크루가 지은 다리 — welcome 과 같은 두 집합(렌더 `c.bridges` · 콜라이더 미러 `_bridgeAbs`)에 더한다
      const z = c.meta || {}, cells = msg.cells || [];
      if (!c.bridges) c.bridges = new Set();
      for (let i = 0; i + 1 < cells.length; i += 2) {
        c.bridges.add(cells[i] + ',' + cells[i + 1]);
        _bridgeAbs.add(((z.worldOffsetX || 0) / CL_BUILDING_SIZE + cells[i]) + ',' + ((z.worldOffsetY || 0) / CL_BUILDING_SIZE + cells[i + 1]));
      }
    } else if (msg.type === 't1455_bridges') {          // ★[T1455] 마을 다리 — 그날 값 · 끊김 · 되살림(welcome 과 같은 문)
      t1455Recv(c, msg.list || []);
    } else if (msg.type === 'buildings_removed') {      // 배치 제거 — 청크 비활성화 (서버는 메모리 유지)
      const ids = msg.ids || [];
      for (let i = 0; i < ids.length; i++) c.buildings.delete(ids[i]);
      clWallMapBuiltAt = 0; clStairCacheBuildAt = 0;
    } else if (msg.type === 'rooms_update') {
      // ★[배치 18 ①] 서버 방 판정 수신 — 클라는 계산하지 않는다(사본 방지).
      ingestRooms(msg.rooms, msg.removed, c.meta || zonesMeta[primaryZoneId]);
    } else if (msg.type === 'claim_added') {
      c.claims.set(msg.claim.id, msg.claim);
    } else if (msg.type === 'claim_updated') {
      // Phase 4d-16-a: 영토 cell sub-type 변경 (예: NPC personal 분배)
      c.claims.set(msg.claim.id, msg.claim);
    } else if (msg.type === 't1441_peek') {
      // ★[T1441 ①] 남의 마을 땅인가(서버 `_t1441Foreign` 그 술어의 답 — 마을 이름 · 아니면 '')
      _t1441P.vil = msg.vil || ''; _t1441P.vKey = msg.key;
    } else if (msg.type === 't1440_peek') {
      // ★[T1440] 짓기 미리보기의 서버 답(그 조각 열쇠 그대로 — 고스트가 지금 열쇠와 같을 때만 그린다)
      _t1440P.st = msg.st; _t1440P.stKey = msg.key;
    } else if (msg.type === 't1440_confirm') {
      // ★[T1440] 길을 닫는 조각 — 서버가 준 한 줄로 묻고(종전 `unclaim_confirm` 꼴 · 새 창 0) 예면 같은 메시지에 다짐(조각 서명)을 붙여 다시 보낸다
      if (confirm(String(msg.text || '길이 막힙니다. 그래도 놓으시겠습니까?'))) sendPrimary(Object.assign({}, msg.msg || {}, { t1440ok: msg.sig }));
    } else if (msg.type === 't1440_choose') {
      // ★[T1440 판정 51] 길 위 칸 선포 — 그 순간 한 번만 고른다(기본 = 비켜 가게 · 나중에 못 바꾼다). 서버가 준 두 줄로 묻는다(새 창 0):
      //   첫 물음 확인 = 비켜 가게 · 취소면 둘째 물음 — 확인 = 길을 그대로 둠 · 취소 = 선포하지 않음. 고름은 같은 메시지에 붙여(조각 서명) 다시 보낸다
      if (confirm(String(msg.text || ''))) sendPrimary(Object.assign({}, msg.msg || {}, { t1440road: 'avoid:' + msg.sig }));
      else if (confirm(String(msg.text2 || ''))) sendPrimary(Object.assign({}, msg.msg || {}, { t1440road: 'keep:' + msg.sig }));
    } else if (msg.type === 'unclaim_confirm') {
      // ★[T1402 판정 21] 켬 — 내놓으면 땅이 갈라지는 칸 · 서버가 준 한 줄로 묻고(새 창 0 · 종전 내놓기 확인과 같은 `confirm`) 예면 갈라짐 확인을 붙여 다시 보낸다
      if (confirm(String(msg.text || '내놓으시겠습니까?'))) sendPrimary({ type: 'unclaim', claimId: msg.claimId, split: 1 });
    } else if (msg.type === 'deeds_meter') {
      // ★[T1343] 사유지 계량기(내 청크마다 관리도 · 줄어드는 속도 · 버티는 날) — 서버가 준 그대로 · 패널이 지금으로 줄여 그린다(닫힌 식)
      window.__deedsMeter = Object.assign({ recvAt: Date.now() }, msg);   // [T1310 클라 시계] 받은 순간 — 서버가 준 `now` 에 더할 클라 간격의 시작(서버 시각과 견주지 않는다 · PM land1082)
    } else if (msg.type === 'sim_village_add') {
      // ★[T19 2026-09-02] **마을이 하나 늘었다.** `simVillages` 는 여태 welcome 1회뿐이라
      //   방금 선 마을은 재접속 전엔 세계에 없었다 — 그래서 **자기가 세운 마을의 촌장과도 말을 못 했다**
      //   (근접 브리핑이 이 목록을 훑는다). 한 항목만 붙인다(전체를 다시 받지 않는다).
      if (msg.village && msg.village.id != null) {
        if (!c.simVillages) c.simVillages = [];
        if (!c.simVillages.some((v) => v.id === msg.village.id)) c.simVillages.push(msg.village);
        // ★하네스 훅(읽기 전용) — "이 세션에서 실제로 통지를 받았다"를 셈한다.
        //   welcome 의 목록과 섞이지 않게 **받은 횟수**로 센다(길이는 시딩 수에 묻힌다).
        window.__simVillageAdds = (window.__simVillageAdds | 0) + 1;
        needsRedraw = true;
      }
    } else if (msg.type === 'lot_preview') {
      lotPreviewOnMsg(msg, c);   // ★[T1392] 첫 집터 아홉 칸 미리보기(서버 판정 그대로)
    } else if (msg.type === 'claim_state') {
      // ★[T45] 부재 상태 전이 — **한 칸만 갈아 끼운다**(레코드를 다시 보내지 않는다).
      //   판정은 서버가 다 했다. 클라는 색만 바꾼다(`34-m-renderloop.js`).
      const _c = c.claims.get(msg.id);
      if (_c) { _c.state = msg.state; _c.heldBy = msg.heldBy || null; needsRedraw = true; }
    } else if (msg.type === 'claim_removed') {
      c.claims.delete(msg.id);
    } else if (msg.type === 'sim_village_day') {
      window.__evGameDay = msg.day | 0;   // ★[사건 레이어] 촌장 브리핑 "하루 한 번" 의 시계
      if (msg.calendarNext) { myCalNext = msg.calendarNext; myCalAt = +msg.calendarAt || 0; }   // ★[T728 ④] 다음 경계(켬일 때만)
      if (msg.calendar) { myCalendar = msg.calendar; updateHud(); }   // ★[달력] 날짜가 바뀌었다
      // §4-4 Stage 4A: 게임일 1회 — 마을 인구 라벨 + NPC 직업(simJob) 변경분 + §19 영토 크립 반경(tr) 갱신
      if (c.simVillages && msg.pops) for (const v of c.simVillages) { if (msg.pops[v.id] != null) v.pop = msg.pops[v.id]; if (msg.terr && msg.terr[v.id] != null) v.tr = msg.terr[v.id]; }
      // ★[T1063] 서버가 영토가 바뀐 마을의 **지금 외곽선**을 보낸 날(`T1063_TERR_BUILD` 켬 · 없으면 종전 그대로) — 그리는 초록 외곽선 = 서버 영토(짓기 술어의 그 집합)
      if (c.simVillages && msg.bnd) for (const v of c.simVillages) { const nb = msg.bnd[v.id]; if (Array.isArray(nb) && nb.length) { v.b = nb; delete v.approx; } }
      if (msg.jobs) for (const [pid, job] of Object.entries(msg.jobs)) { const o = c.others.get(pid); if (o) o.simJob = job; }
      if (_wxIngest(c, msg.wx)) needsRedraw = true;   // ★[날씨 축] — 방송과 하네스가 같은 입구
    } else if (msg.type === 'village_jobs') {
      // ★[T1085] 촌장이 맡긴 일 — 바뀐 몸의 직업(하루 방송 `jobs` 와 같은 꼴 · 같은 칸)
      if (msg.jobs) for (const [pid, job] of Object.entries(msg.jobs)) { const o = c.others.get(pid); if (o) o.simJob = job; }
    } else if (msg.type === 'bandit_camps') {
      // §11 도적: 소굴·야영 마커 갱신(서버가 변경 시에만 방송)
      c.banditCamps = (msg.camps && msg.camps.length) ? msg.camps : null;
    } else if (msg.type === 'road_cells') {
      // §16 답압 길: 게임일 1회 변경분(등급 전이 셀만) — lv 0=풀 복귀(삭제)
      if (!c.roads) c.roads = _t1446NewRoads();   // ★[T1446]
      const rc = msg.cells || [];
      for (let i = 0; i < rc.length; i += 3) { const k = rc[i] + ',' + rc[i + 1]; if (rc[i + 2]) c.roads.set(k, rc[i + 2]); else c.roads.delete(k); }
      _gtInvalidateCells(c, rc, 3);
      needsRedraw = true;
    } else if (msg.type === 'road_drop') {
      // ★[T1529] 서버가 정한 둘레(접속 때 싣는 5 × 5 청크) 밖으로 나간 청크 길을 버린다 — ch = [청크 cx, cy, …] · n = 청크 한 변 칸 수.
      //   서버가 그 청크를 적바림에서 뺐으니 다시 둘레에 들면 그때 값으로 통째 다시 온다(`road_cells`). 버린 칸이 걸친 지면 타일은 버린다(다시 들 때 그때 길로 굽는다).
      if (c.roads && Array.isArray(msg.ch)) {
        const ch = msg.ch, n = msg.n || 32, gone = [];
        for (let i = 0; i + 1 < ch.length; i += 2) {
          const cx0 = ch[i] * n, cy0 = ch[i + 1] * n;
          if (c.roads._dropBox) c.roads._dropBox(cx0, cy0, n, gone);
          else for (let cy = cy0; cy < cy0 + n; cy++) for (let cx = cx0; cx < cx0 + n; cx++) { const k = cx + ',' + cy; if (c.roads.has(k)) { c.roads.delete(k); gone.push(cx, cy, 0); } }
        }
        if (gone.length) _gtInvalidateCells(c, gone, 3);
      }
    } else if (msg.type === 'tile_state') {
      _tsIngest(c, msg.cells || []);
      needsRedraw = true;
    } else if (msg.type === 'gran_stock') {
      // ★[곳간② 재고 표시] 물리 재고 델타(변한 곳간만 · 1초 스로틀) — flat [cx,cy,수량,…], 0이면 삭제.
      if (!c.granStock) c.granStock = new Map();
      const gs = msg.g || [];
      for (let i = 0; i + 2 < gs.length; i += 3) { const k = gs[i] + ',' + gs[i + 1]; if (gs[i + 2] > 0) c.granStock.set(k, gs[i + 2]); else c.granStock.delete(k); }
      needsRedraw = true;
    } else if (msg.type === 'markets') {
      // ★[10차 T4 장마당] 전체 치환(집합이 바뀔 때만 오는 방송 — 델타가 아니다). 빈 배열 = 전 마을 파장.
      c.markets = (msg.m || []).slice();
      needsRedraw = true;
    } else if (msg.type === 'war_battle') {
      // §4-4 P4: 진행 전투 집계(2Hz+전이) — 스펙테이터 HUD·화면밖 지시자·관전 카메라 레지스트리.
      //   origin은 해당 존 로컬 px(o.cx*32) → 존 worldOffset 더해 절대 px(병사 pp.x 국지화와 동일).
      const conn = conns.get(zoneId);
      const ox = (conn && conn.meta && conn.meta.worldOffsetX) || 0;
      const oy = (conn && conn.meta && conn.meta.worldOffsetY) || 0;
      const b = warBattles.get(msg.id) || { id: msg.id };
      b.ox = ox + ((msg.origin && msg.origin.x) || 0);
      b.oy = oy + ((msg.origin && msg.origin.y) || 0);
      b.atk = msg.atk; b.def = msg.def; b.casus = msg.casus;
      b.aliveA = msg.aliveA | 0; b.aliveB = msg.aliveB | 0;
      b.phase = msg.phase || 'battle';
      b.pj = !!msg.pj;   // ★[T2287] 켬 — 「지휘」 대신 「함께 싸우기」(끔 = 칸이 안 와서 false)
      b.seenAt = performance.now();
      if (b.phase === 'resolved') b.resolvedAt = b.seenAt;
      warBattles.set(msg.id, b);
      if (_warSpec.active && _warSpec.id === msg.id) _warSpec.to = { x: b.ox, y: b.oy };   // 관전 중이면 목표 추종(전투 origin 미세 이동)
      updateWarHud();
    } else if (msg.type === 'war_command_ack') {
      // §4-4 P4: 지휘 참가 응답(서버 진영·근접 검증). 거절 시 관전만 유지.
      if (!msg.ok && _warCmdId === msg.warId) _warCmdId = null;
      if (msg.joined) _warCmdMsg = (msg.side === 'A' ? '우리 마을 편으로 함께 싸웁니다' : '마을을 지키러 함께 싸웁니다') + ' — 공격 키로 치십시오. 적도 나를 칩니다.';   // ★[T2287] 켬 — 서버가 joined 를 실을 때만(끔 = 아래 종전 줄)
      else if (msg.left) _warCmdMsg = msg.reason || '싸움에서 빠졌습니다.';   // ★[T2287] 서버가 뺐다(쓰러짐 · 벗어남 · 끝)
      else _warCmdMsg = msg.ok ? '지휘를 맡았습니다. WASD로 부대를 움직이십시오.' : ('지휘를 맡지 못했습니다. ' + (msg.reason || '조건이 맞지 않습니다.'));
      updateWarHud();
    } else if (msg.type === 'building_added') {
      c.buildings.set(msg.building.id, msg.building);
      if (msg.building.type === 'stair') clStairCacheBuildAt = 0;
      if (msg.building.type === 'wall') {
        // 14.49-e6-b: wall 위치 cache에 즉시 추가 (콜라이더 미러). ★배치 18: 방 재계산은 서버 몫 — rooms_update 가 온다.
        const b = msg.building;
        const side = b.data?.side;
        if (side) {
          const zm = c.meta || zonesMeta[primaryZoneId];
          const ox = Math.floor((zm?.worldOffsetX || 0) / CL_BUILDING_SIZE);
          const oy = Math.floor((zm?.worldOffsetY || 0) / CL_BUILDING_SIZE);
          const absCx = ox + Math.floor(b.x / CL_BUILDING_SIZE);
          const absCy = oy + Math.floor(b.y / CL_BUILDING_SIZE);
          const f = b.floor || 0;
          clWallCellMap.set(`${absCx}_${absCy}_${side}_${f}`, true);
        }
      }
    } else if (msg.type === 'building_removed') {
      const b = c.buildings.get(msg.id);
      if (b?.type === 'stair') clStairCacheBuildAt = 0;
      if (b?.type === 'wall') {
        // 14.49-e6-b: wall 위치 cache에서 즉시 제거 (콜라이더 미러). ★배치 18: 방 재계산은 서버 몫.
        const side = b.data?.side;
        if (side) {
          const zm = c.meta || zonesMeta[primaryZoneId];
          const ox = Math.floor((zm?.worldOffsetX || 0) / CL_BUILDING_SIZE);
          const oy = Math.floor((zm?.worldOffsetY || 0) / CL_BUILDING_SIZE);
          const absCx = ox + Math.floor(b.x / CL_BUILDING_SIZE);
          const absCy = oy + Math.floor(b.y / CL_BUILDING_SIZE);
          const f = b.floor || 0;
          clWallCellMap.delete(`${absCx}_${absCy}_${side}_${f}`);
        }
      }
      c.buildings.delete(msg.id);
      if (typeof onbHomeGone === 'function') onbHomeGone(msg.id);   // ★[T2240] 기억한 제 집이 헐렸으면 내림
    } else if (msg.type === 'building_updated') {
      // 14.50: door open/close 등 building data 변경. wall cache 무효화 (door state 영향).
      const b = c.buildings.get(msg.building.id);
      if (b) {
        b.data = msg.building.data;
        if (b.type === 'door') clWallMapBuiltAt = 0; // door state 변경 → cache 재빌드
        if (b.type === 'campfire') _t1630FireRecv(b);   // ★[T1630 ③] 불 세기 — 받은 두 값 사이를 받은 사이 시간에 걸쳐 잇는다
      }
    } else if (msg.type === 'ground_item_added') {
      if (c.groundItems) c.groundItems.set(msg.gi.id, msg.gi);
    } else if (msg.type === 'ground_item_removed') {
      if (c.groundItems) c.groundItems.delete(msg.id);
    } else if (msg.type === 'player_attacked') {
      // Phase 14.35: 다른 player 공격 모션 — others에서 그 pid 찾아 lastAttackAt 저장
      for (const con of conns.values()) {
        const o = con.others?.get(msg.pid);
        if (o) o.lastAttackAt = performance.now();
      }
    } else if (msg.type === 'building_damaged') {
      const b = c.buildings.get(msg.id);
      if (b) {
        b.data = b.data || {};
        b.data.hp = msg.hp;
        b.data.damaged = msg.damaged;
      }
    } else if (msg.type === 't1438_wear') {   // ★[T1438] 움집 부위 값(서버가 5% 걸음마다 알린다 · 그림 · 이름표가 읽는다 · 클라 셈 0)
      const b = c.buildings.get(msg.id);
      if (b) b.wear = msg.wear;
    } else if (msg.type === 't1536_walk') {   // ★[T1536] 낡은 바닥 · 계단의 걸음 배율(서버 걸음 배율 한 자리가 곱하는 그 수 — 걸음 예측 `t1536WalkMultAt` 이 읽는다 · 클라 셈 0)
      const b = c.buildings.get(msg.id);
      if (b) b.walk = msg.walk;
    } else if (msg.type === 't1455_info') {   // ★[T1455] 마을 다리 손질 줄의 답(고르는 줄은 46-h-verbs)
      if (typeof t1455OnInfo === 'function') t1455OnInfo(msg);
    } else if (msg.type === 't1438_info') {   // ★[T1438] 손질 — 부위별 내구 · 넣을 재료(우클릭 "손질…" 의 답 · 고르는 줄은 46-h-verbs)
      if (typeof t1438OnInfo === 'function') t1438OnInfo(msg);
    } else if (msg.type === 'arrow_spawn') {
      // Phase 5-I: 화살 발사체 — 절대좌표로 저장, 클라가 등속 외삽 (서버는 spawn/remove만 보냄)
      if (!window._arrows) window._arrows = new Map();
      const ox = c.meta?.worldOffsetX || 0, oy = c.meta?.worldOffsetY || 0;
      window._arrows.set(msg.aid, { ax: ox + msg.x, ay: oy + msg.y, vx: msg.vx, vy: msg.vy, t0: performance.now() });
    } else if (msg.type === 'arrow_removed') {
      if (window._arrows) window._arrows.delete(msg.aid);
    } else if (msg.type === 'mob_damaged') {
      const m = c.mobs.get(msg.mid); if (m) m.hp = msg.hp;
    } else if (msg.type === 'mob_removed') {
      c.mobs.delete(msg.mid);
    } else if (msg.type === 'corpses_init') {
      // Phase 5-7
      for (const co of msg.corpses) c.corpses.set(co.cid, co);
    } else if (msg.type === 'corpse_added') {
      c.corpses.set(msg.corpse.cid, msg.corpse);
    } else if (msg.type === 'corpse_removed') {
      c.corpses.delete(msg.cid);
    } else if (msg.type === 'mob_spawn') {
      c.mobs.set(msg.mob.mid, msg.mob);
    } else if (msg.type === 'mob_tamed') {
      const m = c.mobs.get(msg.mid);
      if (m) { m.tameOwner = msg.owner; m.tameOwnerName = msg.ownerName; }
    } else if (msg.type === 'hp_changed') {
      // ★[T131] 옛 이름은 `player_damaged` 였다. T109 뒤로 이 창구는 다침만이 아니라
      //   회복·구조·먹기까지 나른다 — 이름이 사실과 어긋나 있었다(T109 회부). 폴백은 안 둔다.
      if (msg.pid === myPid && c.role === 'primary') { myHp = msg.hp; if (msg.why === 'extreme') t2118OnHp(msg.hp, msg.why); updateHud(); }   // ★[T2118] 몸이 깎은 체력 — 까닭 알림 · 풀이 · 무드 테   // ★[T397] pid 는 존마다 p1 부터 — 관전 연결의 같은 번호는 남이다(e2e-pid-collide)
      else {
        const o = c.others.get(msg.pid); if (o) o.hp = msg.hp;
      }
    } else if (msg.type === 'player_respawn') {
      if (msg.pid === myPid && c.role === 'primary') {   // ★[T397] 관전 연결의 p1 부활이 나를 텔레포트시켰다(e2e-pid-collide ②)
        myHp = msg.hp;
        // Phase 14.41: 부활 → 다운 상태 해제
        myIsDown = false;
        myDownedAt = 0;
        myRespawnOptions = [];
        hideDownPanel();
        // 서버가 자기 사유지 좌표로 텔레포트했으니 클라 좌표도 즉시 동기화
        if (msg.x !== undefined && c.meta) {
          const absX = c.meta.worldOffsetX + msg.x;
          const absY = (c.meta.worldOffsetY || 0) + msg.y;
          myAbsPos = { x: absX, y: absY }; myAbsPosAt = performance.now();
          myAbsPredicted = { x: absX, y: absY };
          correctionVel = { x: 0, y: 0 };
          correctionUntil = 0;
          // 부활 = 텔포 → 미ack 입력 비우고 렌더 앵커 리싱크 (카메라가 텔포 구간 lerp 방지)
          pendingInputs.length = 0;
          myVel.vx = 0; myVel.vy = 0;   // ★관성도 끊는다(부활=텔포)
          _predAccum = 0;
          _renderPrev = { x: absX, y: absY };
          _renderCurr = { x: absX, y: absY };
          myAbsRender = { x: absX, y: absY };
          _renderReady = true;
        }
        updateHud();
      } else {
        downStates.delete(msg.pid); // 다른 사람도 부활하면 down 해제
      }
    } else if (msg.type === 'player_downed') {
      // Phase 14.41: 본인 사망 — 부활 패널 표시
      if (msg.pid === myPid) {
        myIsDown = true;
        myDownedAt = performance.now();
        myDownSource = msg.source || '';   // ★[T2118 ④]
        t2118Reset();   // ★[T2118] 깨어난 뒤 다시 깎이면 다시 말한다
        myDownRescueWindowMs = msg.rescueWindowMs || 10000;
        myRespawnOptions = msg.options || [];
        myDownWakeAt = 0; myDownWakeName = null; myDownChosen = false;   // ★[T563] 새 쓰러짐 — 정해진 것 없음(재접속이면 뒤따르는 `down_wake` 가 다시 채운다)
        showDownPanel();
      }
    } else if (msg.type === 'down_wake') {
      // ★[T563] 깨어남이 정해졌다 — 남은 ms · 자리. 패널이 초를 센다(규칙 0 · 말만).
      if (msg.pid === myPid && c.role === 'primary') downWake(msg);
    } else if (msg.type === 'player_down_state') {
      // 다른 사람 다운/일어남 상태 (시각용)
      if (msg.pid === myPid && c.role === 'primary') {   // ★[T397] 관전 연결의 p1 쓰러짐이 '나'로 읽혀 버려졌다(③)
        // 본인은 player_downed/respawn 로직으로 처리. 여기선 안 변경
      } else {
        if (msg.isDown) downStates.set(msg.pid, true);
        else downStates.delete(msg.pid);
        // ★[T110] 일어났으면 화살도 그친다 — **이미 오던 메시지**가 지우는 자리다(새 메시지 0).
        if (!msg.isDown && window.__downedCries) window.__downedCries.delete(msg.pid);
        // ★[T68] 누가 업고 있나 — 이 메시지가 **이미 싣고 있던** 칸이다(서버 무변). 종전엔 버렸다.
        //   메뉴가 "업기"와 "내려놓기"를 가르는 데 쓴다(`46-h-verbs`). 없으면 거짓말하는 메뉴가 된다.
        if (typeof onCarryState === 'function') onCarryState(msg.pid, msg.isDown ? (msg.carriedBy || null) : null);
      }
    } else if (msg.type === 'chest_state') {
      // 상자 UI에 반영
      window.__lastChestState = msg;
      renderChestUi(msg.buildingId, msg.data);
    } else if (msg.type === 'arrow_fx') {
      // ★사냥꾼 사격 시각화 — 서버 wildlife 실행층이 발사 순간 1회 방송(존 로컬 px).
      //   절대 월드로 변환해 보관하고, ms 동안 진행률 보간으로 화살을 그린다(서버 비행시간과 동일 속도).
      const ox = (c.meta && c.meta.worldOffsetX) || 0, oy = (c.meta && c.meta.worldOffsetY) || 0;
      _arrowFx.push({
        x0: ox + msg.x0, y0: oy + msg.y0, x1: ox + msg.x1, y1: oy + msg.y1,
        at: performance.now(), ms: Math.max(80, Math.min(1500, msg.ms || 250)),
      });
      if (_arrowFx.length > 96) _arrowFx.shift();   // 폭주 방어
    } else if (msg.type === 'player_left') {
      // ★유령 클라 fix: 본인 제거(사망·서버측 삭제) 수신 → 예측 즉시 정지 + 재연결 트리거.
      //   옛 코드는 자기 pid를 others에서 지우기만 해서, 서버에 실체가 없는데 클라만 계속 걸어다녔다(유령).
      if (msg.pid && msg.pid === myPid) {
        console.warn('[recover] 서버가 내 플레이어를 제거함(player_left) — 예측 정지 후 재연결');
        _selfGone = true;
        myPid = null;                 // 이후 어떤 tick도 "나"로 오인되지 않게
        lastTickWithMyPidAt = 0;      // orphan 워치독 비활성(재연결 welcome이 다시 켬)
        pendingInputs.length = 0;
        myVel.vx = 0; myVel.vy = 0;   // ★관성도 끊는다(존 전환/재연결)
        _predAccum = 0;
        if (conns.has(zoneId)) closeConnection(zoneId); // 다음 프레임 ensurePrimaryConnection이 재연결
        return;
      }
      c.others.delete(msg.pid);
    } else if (msg.type === 'snow') {
      if (typeof msg.snow === 'number') c.snowV = msg.snow; if (typeof msg.snowCm === 'number') c.snowCm = msg.snowCm;   // ★[T1630 ④] 이웃 존 적설이 바뀐 날(관측 소켓 · 서버 켬만)
    } else if (msg.type === 'gauges') {
      // ★[T61] HP — 자연 회복은 다른 메시지를 안 낸다(§0-ⓐ). 이 한 줄이 없으면 화면 숫자가 낡는다.
      if (typeof msg.hp === 'number') { myHp = msg.hp; if (typeof msg.maxHp === 'number') myMaxHp = msg.maxHp; if (myHp >= myMaxHp) t2118Reset(); }   // ★[T2118] 다 찼으면 깎임 말 다시 셈
      if (typeof msg.hunger === 'number') myHunger = msg.hunger;
      if (typeof msg.thirst === 'number') myThirst = msg.thirst;
      if (typeof msg.vp === 'number') myVp = msg.vp;
      if (typeof msg.cold === 'boolean') myCold = msg.cold;
      // ★★[신체 상태 §8.3] 서버가 정본이다. 클라는 **그린다**(단계도 서버가 매겨 보낸다 —
      //   여기서 다시 양자화하면 히스테리시스가 두 벌이 되어 깜빡임이 되살아난다).
      if (msg.weather) { myWeather = msg.weather; window.__weather = msg.weather; if (typeof msg.weather.snow === 'number') c.snowV = msg.weather.snow; if (typeof msg.weather.snowCm === 'number') c.snowCm = msg.weather.snowCm; }
      if ('snowFoot' in msg && window.__t1686Recv) window.__t1686Recv(msg.snowFoot);   // ★[T1686] 눈 발길 상자(서버 켬 · 실을 것이 있을 때만 온다 · null = 거둠)   // ★[온도] 바깥 날씨 + 마을 완충 · ★[T1630 ④] 소켓마다 적설
      // ★★[T147 2026-09-07] 따라가는 벗의 자리 — 새 창구 0(초당 하나 나가는 이 메시지에 얹혀 온다).
      //   ⚠`'follow' in msg` 로 본다: `null` 이 **화살을 거두라는 말**이라 `if (msg.follow)` 로는 못 읽는다.
      //   ⚠자리는 T110 외침 화살(`__downedCries`)과 **따로** 둔다 — 둘이 같이 떠야 한다(뜻이 다르다).
      if ('follow' in msg) window.__followTarget = msg.follow || null;
      if (msg.body) {
        myBody = msg.body; window.__bodyState = msg.body;
        // ★[3층 재배선] 스태미나·회복 배율은 몸 페이로드에 실려 온다(별도 창구 안 만든다).
        if (typeof msg.body.stam === 'number') myStam = msg.body.stam;
        if (typeof msg.body.stamLock === 'boolean') myStamLock = msg.body.stamLock;
        if (typeof msg.body.canSprint === 'boolean') myCanSprint = msg.body.canSprint;
        if (typeof msg.body.recover === 'number') myRecover = msg.body.recover;
        updateHud(); renderMoodles(); if (activeSide === 'body') renderSide('body');
      }
      // ★★[무게 배치 2026-08-27] 소지 무게·과적. **서버가 정본**이고 클라는 그린다.
      //   `combined`(신체×과적, 바닥 적용)는 예측 속도에도 그대로 쓴다 — 안 그러면 러버밴딩이다.
      const orePart0 = orePartTxt();   // ★[T2407] 모아 둔 광석 줄이 바뀌면 열린 가방도 다시 그린다(아래)
      if (msg.carry) { myCarry = msg.carry; if (itemWeights) myCarry.rest = carryRestKg(+myCarry.kg || 0, inventory); window.__carryState = msg.carry; renderMoodles(); if (activeSide === 'body') renderSide('body'); }
      if (invOpen && orePartTxt() !== orePart0) renderInvPanel(document.getElementById('invBody'));
      updateHud();
    } else if (msg.type === 'village_inventory') {
      // ★★[2026-08-03e 배치 12 ③] 마을 재고 — **서버가 준 값을 그대로 그린다**(클라 재계산 0).
      //   식량 환산·자립일수·다음 주민 문턱은 전부 엔진 정본 함수의 결과다(사본 금지).
      //   `_cash`(미상환 세곡 채권 장부)는 서버가 아예 안 보낸다 — 재화와 나란히 놓으면 "부"로 오독된다.
      showVillageInventory(msg.inv);
    } else if (msg.type === 'village_brief') {
      // ★촌장 브리핑 — 말풍선(세계 안) + 알림 한 줄(놓치지 않게). 수치는 안 보여 준다.
      const b = msg.brief || {};
      window.__evLastBrief = b;
      // ★★[T126] **사람에게 물어본 답이면 그 사람 입에서 나온다.**
      //   §0-ⓐ 실측: 이 세계엔 촌장이라는 **개체가 없다** — 촌장은 마을이 내는 **목소리**이고
      //   그 목소리의 정본이 이 메시지다. 그래서 새 메시지도 새 문장도 안 만들었다:
      //   메뉴에서 물으면 같은 메시지를 보내고, **답을 그 NPC 의 말풍선**(채팅이 쓰는 그 통로)에 건다.
      //   ★[T2368] 짝짓기는 답에 실린 `pid`(물은 그 사람)다 — 얼마나 늦게 왔든 그 사람 말로 뜬다.
      //     근접 브리핑의 답에는 `pid` 가 없어 종전 길(촌장)로 간다.
      const _ask = msg.pid != null ? npcAskTake(msg.pid) : null;
      const _who = msg.pid != null ? npcAnswerName(msg.pid, _ask) : null;
      if (_who != null && b.lines && b.lines.length) {
        speechBubbles.set(msg.pid, { text: b.lines[0], until: performance.now() + 6000 });
        showNotice(npcOnScreen(msg.pid) ? `${_who} — ${b.lines[0]}` : `${_who}: ${b.lines[0]}`, 5000, 'village');   // 화면 밖이면 알림 줄이 그 사람 말이다
        needsRedraw = true;
      } else if (b.lines && b.lines.length) {
        villageBubbles.set(b.vid, { lines: b.lines.slice(0, 3), until: performance.now() + 9000 });
        showNotice(`${b.name} 촌장 — ${b.lines[0]}` + (b.board ? `  (게시판 ${b.board}건 · Shift+G)` : ''), 5000);
        needsRedraw = true;
      }
    } else if (msg.type === 'village_trade') {
      myTrade = msg.trade; window.__tradeBoard = msg.trade;
      // ★교환 직후엔 서버가 시세표를 다시 보낸다 — 방금 내 거래가 값을 움직였을 수 있고, 그걸 보는 게 요점이다.
      if (msg.after) { trQuote = null; }
      if (activeSide === 'trade') renderSide('trade');
    } else if (msg.type === 'village_trade_quote') {
      trQuote = msg.quote; window.__tradeQuote = msg.quote;
      if (activeSide === 'trade') renderSide('trade');
    } else if (msg.type === 'fish_state') {
      // ★손맛의 정본 상태. 'bite' 로 바뀌는 그 순간이 이 동사의 전부다.
      // ★★서버가 보내는 좌표는 **존 로컬**이다. 렌더러는 **절대 월드** 좌표를 쓴다(`item.wx` 규약).
      //   변환을 빼먹으면 찌가 40만 픽셀 밖에 그려져 **화면에 아무것도 안 뜬다** —
      //   상태·알림은 멀쩡한데 손맛만 사라지는, 눈으로만 잡히는 종류의 결함이다(실제로 1차에 그랬다).
      if (msg.state === 'idle') fishState = null;
      else {
        const _c = conns.get(primaryZoneId);
        const _ox = (_c && _c.meta && _c.meta.worldOffsetX) || 0, _oy = (_c && _c.meta && _c.meta.worldOffsetY) || 0;
        fishState = { state: msg.state, x: msg.x + _ox, y: msg.y + _oy, lx: msg.x, ly: msg.y,
                      since: performance.now(), windowMs: msg.windowMs || 0, biteAt: msg.biteAt || 0,
                      landMs: msg.state === 'fight' ? Math.max(1, (msg.landAt || 0) - (msg.srvNow || 0)) : 0 };   // ★[T2475] 끌어올릴 남은 시간(서버가 이미 보내던 두 때의 차) — 찌가 끌려오는 빠르기
      }
      window.__fishState = fishState ? { ...fishState } : null;
      needsRedraw = true;
    } else if (msg.type === 'fish_catch') {
      fishFx = { kg: msg.kg, n: msg.n, item: msg.item, big: !!msg.big, record: !!msg.record, until: performance.now() + 2200 };
      window.__fishLast = { kg: msg.kg, n: msg.n, item: msg.item, big: !!msg.big, record: !!msg.record };
      if (typeof onbFishSpotNote === 'function') onbFishSpotNote();   // ★[T2353 ㉠] 낚은 자리 — 「지금 할 일」이 다시 배고플 때 가리킨다
      needsRedraw = true;
    } else if (msg.type === 'village_chronicle') {
      chronOnMessage(msg.chron);   // ★[T18] 연대기 — 본체는 65-s-chronicle.js(여기선 넘기기만)
    } else if (msg.type === 'village_board') {
      const bd = msg.board || {};
      evBoardCache = bd;
      window.__evLastBoard = bd;
      // ★★[T80 2026-09-03 재민 확정] **토스트가 아니라 판이다.**
      //   종전엔 여기서 `showNotice(…, 9000)` 로 한 문자열을 만들었다 —
      //   겨울 머리줄(T20) · 의뢰 줄 · 들은 소식(T55) · "Shift+N 으로 납품"이 전부 `\n` 으로 이어져
      //   9초 뒤에 사라졌고, **어느 의뢰에 낼지 고를 길이 없었다**.
      //   ⇒ 그 문자열 조립은 통째로 지웠다(토스트 경로 0 — 판이 정본이다).
      //     그리기는 `47-s-board.js` 하나다. 여기서는 넘기기만 한다(연대기와 같은 접점 문법).
      if (typeof onbBoardTake === 'function' && onbBoardTake(bd)) { /* ★[T2188] 「지금 할 일」 칸이 조용히 물은 판 — 줄만 받고 판 창은 안 연다 */ } else
      boardOnMessage(bd);
    } else if (msg.type === 'grudge_me') {
      grudgeMeOnMessage(msg);   // ★[T1494] 나를 미워하는 마을(켬에서만 온다 · 그리기는 50-i-panel.js 마을 판)
    } else if (msg.type === 'village_view') {
      villageViewOnMessage(msg);   // ★[T1070 · T1103] 마을 화면 자료(T1072 `villageView` — 통째 `view` · 바뀐 칸만 `slots` 둘 다 메시지째 넘긴다 · 그리기는 52-v-village-view.js)
    } else if (msg.type === 'onboarding_state' || msg.type === 'onboarding_quest' || msg.type === 'onboarding_fx' || msg.type === 'onboarding_day') {
      onbOnMessage(msg);   // ★[온보딩 v2] 대본 상태·첫 의뢰·곳간 이펙트·하루 정산 — 그리기는 `70-lobby.js`
    } else if (msg.type === 'reach_hint') {
      if (typeof onbReachTake === 'function') onbReachTake(msg);   // ★[T2262] 칸 물음 답(걸어서 닿는 물 · 바위) — 「지금 할 일」 칸이 읽는다
    } else if (msg.type === 'pvp_state') {
      myPvpEnabled = !!msg.enabled;
      updateHud();
    } else if (msg.type === 'floor_changed') {
      myFloor = msg.floor;
      updateHud();
    } else if (msg.type === 'handoff') {
      // 서버가 발급한 토큰으로 새 zone에 접속.
      const target = msg.targetZone;
      const token = msg.token;
      if (target === primaryZoneId) return;
      if (!zonesMeta[target]) return;
      console.log('[handoff]', primaryZoneId, '→', target, 'token=', token.slice(0,8));
      const oldPrimary = primaryZoneId;
      primaryZoneId = target;
      _hoTo = target; _hoFrom = oldPrimary; _hoFail = '';   // ★[T1077] 넘김의 두 끝 — welcome 이 걷는다 · 그 전에 받을 존 소켓이 닫히면 까닭 한 줄

      // ★ observer로 미리 연결된 ws가 있으면 promote만 — 새 ws 안 만듦 → 끊김 ~0
      const existingTarget = conns.get(target);
      if (existingTarget && existingTarget.role === 'observer' && existingTarget.ws.readyState === 1) {
        console.log('[handoff] promote existing observer ws');
        existingTarget._promoteSentAt = performance.now(); // 끊김 측정용
        // ★[T439 2026-09-27] 승격 = **첫 넘기와 같은 상태**로 — 이 소켓이 예전에 주 소켓이었으면 pong 기록(`lastPongAt`·`firstPingAt`)이
        //   떠날 때 값으로 낡아 있어 위 pong 파수꾼이 0.6초 만에 좀비로 끊었다(되돌아오면 새 손님 · T428 회부 ①).
        //   ⚠둘 다 비운다 — `lastPongAt` 만 비우면 "ping 후 15초간 pong 0" 문(낡은 `firstPingAt`)이 대신 끊는다(T439 표 ⓐ′).
        existingTarget.lastPongAt = 0; existingTarget.firstPingAt = 0;
        // ★[T453 ⓪] 둘째 파수꾼(고아 — `33-m-conn checkOrphan` · 주 존 틱에 내 pid 가 2초 없음)도 같은 병이다: 승격 뒤 welcome 전까지
        //   새 존 틱(관측자 틱 — 내가 아직 없다)이 먼저 오는데 창은 **옛 존의 마지막 내 틱**부터 센다 → 부하 아래 welcome 이 2초를 넘으면 끊었다.
        //   ⇒ 끄고 welcome 이 다시 켠다(`player_left` 가지와 같은 문법 · 새 수 0).
        lastTickWithMyPidAt = 0;
        existingTarget.ws.send(JSON.stringify(Object.assign({ type: 'promote_to_primary', token }, (_t1125Ht[target] || _t1125Tb) ? { have: { ht: _t1125Ht[target] || null, tb: _t1125Tb } } : null)));   // ★[T1125 ⑥] 가진 서명(같으면 서버가 지형 · 표를 뺀다)
        existingTarget.role = 'primary';
        // server가 welcome 보낼 거 — 기존 handleMessage('welcome')에서 처리
      } else {
        // observer 미리 연결 안 됐으면 새 ws 만들기 (기존 흐름)
        if (existingTarget) closeConnection(target);
        connect(target, 'primary', { token });
      }
      // 옛 primary observer로 demote — broadcast 갭 줄임
      const oldConn = conns.get(oldPrimary);
      if (oldConn) { oldConn.role = 'observer'; oldConn._t1092Until = (+msg.back > 0) ? performance.now() + (+msg.back) : 0; }   // ★[T1092] 넘긴 존의 약속(못 붙으면 돌려놓는다) — 그 시한까지 받는 존에 따로 안 붙는다(33-m-conn `_t1092Wait`)
      showNotice(zonesMeta[target].displayName);
    } else if (msg.type === 'handoff_back') {
      // ★★[T1092] 넘기 실패 — 넘긴 존(이 소켓)이 몸을 넘기 전 자리로 돌려놓았다(서버 손잡이 `T1092_HANDOFF_BACK`). 이 소켓을 다시 주 소켓으로 쓰고
      //   받을 존 시도(못 열린 · 열리는 중인 소켓)는 접는다. 뒤따르는 welcome(`back`)이 내 pid · 자리 · 접속 상태를 다시 세운다 · 까닭 한 줄은 서버 알림.
      const was = primaryZoneId;
      if (was && was !== zoneId && conns.has(was)) closeConnection(was);
      primaryZoneId = zoneId;
      c.role = 'primary';
      c._t1092Until = 0;
      c.lastPongAt = 0; c.firstPingAt = 0;   // 승격과 같은 상태로(T439 — 넘기 전 pong 기록이 좀비 판정을 하지 않게)
      console.warn('[handoff] 넘기 실패 — 넘긴 존으로 돌아간다', was, '→', zoneId);
    } else if (msg.type === 'kicked') {
      // 다른 곳에서 로그인되어 강제 종료
      kicked = true;
      const reasonMap = { duplicate_login: '다른 곳에서 로그인되어 종료되었습니다.' };
      const text = reasonMap[msg.reason] || `종료 사유: ${msg.reason}`;
      console.warn('[kicked]', text);
      // 모든 연결 정리 후 로비로
      for (const [zid, cc] of conns) try { cc.ws.close(); } catch (e) {}
      conns.clear();
      primaryZoneId = null;
      myPid = null;
      initialWelcomeReceived = false;
      document.getElementById('game').classList.add('hidden');
      document.getElementById('lobby').classList.remove('hidden');
      const err = document.getElementById('authError');
      err.textContent = text;
      err.classList.remove('hidden');
      return;
    } else if (msg.type === 'zone_full') {
      // zone 가득 참 — 로비로 복귀 + 알림
      const text = `${zonesMeta[msg.zone]?.displayName || msg.zone}에 사람이 가득 찼습니다(${msg.current}/${msg.cap}명). 다른 지역을 고르십시오.`;
      console.warn('[zone_full]', text);
      for (const [zid, cc] of conns) try { cc.ws.close(); } catch (e) {}
      conns.clear();
      primaryZoneId = null;
      myPid = null;
      initialWelcomeReceived = false;
      document.getElementById('game').classList.add('hidden');
      document.getElementById('lobby').classList.remove('hidden');
      const err = document.getElementById('authError');
      err.textContent = text;
      err.classList.remove('hidden');
      // zone 인구 강제 새로고침
      fetch('/zones').then(r => r.json()).then(d => { zonesMeta = d.zones; }).catch(() => {});
      return;
    } else if (msg.type === 'auth_error') {
      // 로비로 복귀, 에러 표시
      const reasonMap = {
        wrong_password: '패스워드가 틀렸습니다.',
        username_taken: '이미 사용 중인 이름입니다.',
      };
      const text = reasonMap[msg.reason] || `들어가지 못했습니다(${msg.reason}).`;
      console.warn('[auth]', text);
      // 연결 종료, 게임 화면 → 로비
      for (const [zid, cc] of conns) try { cc.ws.close(); } catch (e) {}
      conns.clear();
      primaryZoneId = null;
      myPid = null;
      initialWelcomeReceived = false;
      document.getElementById('game').classList.add('hidden');
      document.getElementById('lobby').classList.remove('hidden');
      const err = document.getElementById('authError');
      err.textContent = text;
      err.classList.remove('hidden');
      return;
    } else if (msg.type === 'conn_hello') {
      // ★[접속 진단] 서버가 **받았다**. 인증·로드보다 먼저 오는 신호라,
      //   이게 오면 "서버/망이 죽었다"는 갈래가 지워진다.
      if (c.role === 'primary' && connPhase !== 'ready') {
        connHelloAt = performance.now();
        connMark('entering', { ref: msg.ref || '', stage: 'accepted' });
      }
    } else if (msg.type === 'conn_error') {
      // ★[접속 진단] 서버가 **던졌다**. 기다려도 안 되는 종류다 — 그 사실을 그대로 말한다.
      console.error('[conn] 서버가 접속 처리에 실패했다:', msg.stage, msg.msg, msg.ref);
      if (c.role === 'primary') connMark('error', { reason: msg.msg || '서버 오류', stage: msg.stage || '', ref: msg.ref || '' });
    } else if (msg.type === 'pong') {
      // 14.43: watchdog용 — 최근 pong 시각 기록
      c.lastPongAt = performance.now();
      if (c.role === 'primary') lastRttMs = c.lastPongAt - msg.t;
      //   ★★[T728 ④] 서버 벽시계(`sn`)가 실려 오면(켬) **pong 마다 차를 다시 잰다.** 서버가 pong 을 만든 순간은 클라가 ping 을 보낸 때와
      //     pong 을 받은 때 사이에 있다 ⇒ 참 차는 [sn − 받은 때, sn − 보낸 때] 안이다(새 수 0 — 왕복이 곧 불확실의 폭).
      //     pong 마다 그 구간을 겹쳐 좁히고(가운데를 쓴다), 겹침이 비면(시계가 뛰었다 — OS 시계 변경 · 절전 복귀) 새 구간에서 다시 시작한다.
      //     welcome 한 번(1.69 MB · 직렬 앞 도장)으로 잡은 차는 첫 pong(1초 안)에서 고쳐진다. 칸이 없으면(끔) 아무것도 안 한다.
      if (c.role === 'primary' && typeof msg.sn === 'number' && worldClock) {
        const t3 = Date.now(), rtt = Math.max(0, c.lastPongAt - msg.t);  // [T1310 클라 시계] pong 차 재기(축을 세우는 자리)
        const a = msg.sn - t3, b = a + rtt, I = worldClock._t728Iv;
        if (I && Math.max(I[0], a) <= Math.min(I[1], b)) { I[0] = Math.max(I[0], a); I[1] = Math.min(I[1], b); }
        else worldClock._t728Iv = [a, b];
        worldClock.serverNowOffset = (worldClock._t728Iv[0] + worldClock._t728Iv[1]) / 2;
        _t728CalTick();
      }
      //   ★[T486] pong 셋 — 서버가 실었을 때만(끔이면 칸이 없다 · 이 줄은 아무것도 안 한다). 망 = 왕복 − 서버 체류.
      if (c.role === 'primary' && typeof msg.srvIn === 'number' && typeof msg.srvOut === 'number') {
        const _srv = msg.srvOut - msg.srvIn, _rtt = c.lastPongAt - msg.t;
        lastPongSplit = { rtt: _rtt, net: _rtt - _srv, srv: _srv, loopP95: msg.loopP95, at: c.lastPongAt, sentAt: msg.t };
        if (window.__fcOn && window.__fcPong) window.__fcPong.push(lastPongSplit);
      } else if (c.role === 'primary' && window.__fcOn && window.__fcPong) window.__fcPong.push({ rtt: c.lastPongAt - msg.t, at: c.lastPongAt, sentAt: msg.t });
      // ★[접속 진단] 입장 처리 중의 pong 은 **단계**를 싣고 온다 — 어디서 막혔는지 화면이 안다.
      if (c.role === 'primary' && msg.stage && connPhase !== 'ready') {
        if (!connHelloAt) connHelloAt = performance.now();
        connMark('entering', { stage: msg.stage, ref: msg.ref || connRef });
      }
    } else if (msg.type === 'chat') {
      // 같은 zone(또는 observer zone)에서 온 채팅. 길드 채팅이면 prefix 표시.
      const prefix = msg.tribe ? `[마을:${msg.tribe}] ` : '';
      chatLog.push({ name: prefix + msg.name, color: msg.color || 'var(--thirst)', text: msg.text, t: msg.t, isTribe: !!msg.tribe });
      if (chatLog.length > 20) chatLog.shift();
      speechBubbles.set(msg.pid, { text: (msg.tribe ? '[마을] ' : '') + msg.text, until: performance.now() + 4000 });
      renderChatLog();
    } else if (msg.type === 'central_result') {
      //   ★[T235] 다섯 문의 답 — 한 종류다. 기다리던 자리에 그대로 건네고 끝(새 화면 0).
      const r = _centralWait.get(msg.door);
      if (r) { _centralWait.delete(msg.door); r(msg.data || (msg.ok ? { ok: true } : { error: '실패' })); }
    } else if (msg.type === 'terr_quote' || msg.type === 'terr_progress' || msg.type === 'terr_done' || msg.type === 'terr_stop'
      || msg.type === 'terr_info' || msg.type === 'terr_pick' || msg.type === 'terr_pull_progress' || msg.type === 'harvest_confirm') {
      if (typeof verbsOnTerr === 'function') verbsOnTerr(msg);   // ★[T1207] 영토 넓히기 — 값 · 진척 · 끝 · 멈춤(`46-h-verbs`) · ★[T1238] 칸 목록 · 끌어 고르기 · 뽑기 · 남의 작물 확인
    } else if (msg.type === 'village_bnd') {
      // ★[T1207] 플레이어가 넓힌 영토의 지금 외곽선(하루 방송 `bnd` 와 같은 칸 · 같은 꼴)
      if (c.simVillages && msg.bnd) { for (const v of c.simVillages) { const nb = msg.bnd[v.id]; if (Array.isArray(nb) && nb.length) { v.b = nb; delete v.approx; } } needsRedraw = true; }
    } else if (msg.type === 'look') {
      if (typeof verbsOnLook === 'function') verbsOnLook(msg);   // ★[T507] 살피기의 답 — 물 메뉴도 이 답으로 짓는다(`46-h-verbs`)
    } else if (msg.type === 'notice') {
      if (msg.pid != null) npcAskTake(msg.pid);   // ★[T2368] 말 걸기 거절(너무 멀다 …) — 그 사람은 더 기다리지 않는다
      if (typeof onbDrinkNote === 'function') onbDrinkNote(msg.text);   // ★[T2400] 마신 물가
      if (typeof onbMineNote === 'function') onbMineNote(msg.text);   // ★[T2358 ㉢] 채굴 알림이 온 칸 — 「지금 할 일」이 광맥 위에서 손 비우기를 말하게(읽기만)
      // ★★[T110 2026-09-05] 외침 하나만 **자리**를 나른다 — 그 자리가 안개 위 방향 화살이 된다.
      //   새 메시지도 새 패널도 없다: `notice` 의 `kind` 와 `downed` 칸이 전부다(`server/rescue.js`).
      //   화살의 수명은 **구조창 자체**라 여기서 타이머를 걸지 않는다 — 렌더 루프가 `at + windowMs` 를 본다.
      if (msg.kind === 'downed' && msg.downed && Number.isFinite(msg.downed.x)) {
        const M = (window.__downedCries = window.__downedCries || new Map());
        const d = msg.downed;
        M.set(d.pid, { pid: d.pid, x: d.x, y: d.y, at: d.at || srvNow(), windowMs: d.windowMs || 180000,
          name: ((c.others && c.others.get(d.pid)) || {}).name || null });
      }
      showNotice(msg.text, undefined, msg.kind);   // ★[T90] 종류가 그림이 된다(T78 이 실어 둔 칸을 이제 읽는다)
      if (typeof onbReedNote === 'function') onbReedNote(msg.text);
      if (typeof onbFishNote === 'function') onbFishNote(msg.text);   // ★[T2240] 낚을 물 거절 — 그 선 자리를 「지금 할 일」이 물가에서 뺀다(받은 글만 읽음)   // ★[T2212] 갈대 바닥 글 — 「지금 할 일」이 그 물가를 한동안 뒤로(받은 글만 읽음)
      if (typeof onbCollectNote === 'function') onbCollectNote(msg.text);   // ★[T2289] 받기 거리 거절 — 「지금 할 일」이 그 불로 걷는 걸음으로(받은 글만 읽음)
      // ★[T1065] 서버가 "이건 될 수 없다"고 하면 채집 반복을 멈춘다(맨손 벌목 · 채석 거절 — 99-main 의 E 떼기와 같은 두 줄 · 새 상태 0)
      if (msg.stop === 'gather' && window.__eRepeat) { clearInterval(window.__eRepeat); window.__eRepeat = null; }
      // ★[T1120] 무엇이 모자라 거절됐나(서버가 켬일 때만 싣는 칸) — 「지금 할 일」이 다음 막힘으로 잇는다(70-lobby · 새 상태 0 · 쌓기만)
      if (msg.hutNo && typeof onbHutDeny === 'function') onbHutDeny(msg.hutNo);   // ★[T2438] 움집 문 거절 — 터를 옮기는 길
      if (msg.need && typeof onbNeedNote === 'function') onbNeedNote(msg.need, msg.kind);   // ★[T2138] kind 'gather' = 줍기 갈래 알림(거절 아님)
    }
  }
