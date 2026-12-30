// @@split:99-main — 최상위 실행문 — 뒤 참조 26개(원문 순서)
  _lobWatch();   // ★[T962] 로비 막힘 자 — 맨 앞(00-const `_lobWatch` · `__loadReport()` 맨 위 "로비" 줄)
  window.__t1686Recv = _t1686Recv; window.__snowFootAt = _t1686FootAt;   // ★[T1945] 눈 발길 창 노출(10-r1-terrain 에서 옮김 · 최상위 실행문은 99-main 에만)
// @@moved-begin:199
  window.__moveDbg = () => ({
    model: _moveParams.model, vx: myVel.vx, vy: myVel.vy,
    speed: Math.hypot(myVel.vx, myVel.vy),
    aiming: !!_aiming, aimLook: [_aimLookX, _aimLookY], aimDir: [_aimDirX, _aimDirY],
    facing: [myFacingVx, myFacingVy], camIso: _lastCamIso,
    cfg: _moveParams, pos: { x: myAbsPredicted.x, y: myAbsPredicted.y },
    corrN: window.__corrN | 0, corrLast: window.__corrLast | 0,
  });
// @@moved-end:199
// @@moved-begin:212
  window.__inWorld = () => !!(connEverReady && myPid);
// @@moved-end:212
// @@moved-begin:214
  window.__getMarkets = () => { const out = {}; for (const [zid, c] of conns) out[zid] = (c && c.markets) ? c.markets.slice() : null; return out; };
// @@moved-end:214
// @@moved-begin:216
  window.__getDitches = () => { let recv = 0; for (const [, c] of conns) recv += (c && c.ditches) ? c.ditches.size : 0; return { recv, mirror: _ditchAbs.size }; };
// @@moved-end:216
// @@moved-begin:219
  window.__getAllBuildings = () => {
    const out = [];
    for (const c of conns.values()) {
      const ox = c.meta?.worldOffsetX || 0, oy = c.meta?.worldOffsetY || 0;
      for (const b of c.buildings.values()) out.push({ id: b.id, type: b.type, wx: ox + b.x, wy: oy + b.y, stage: (b.data && b.data.stage) | 0 });
    }
    return out;
  };
// @@moved-end:219
// @@moved-begin:230
  window.__getNpcs = () => {
    const out = [];
    for (const c of conns.values()) {
      const ox = c.meta?.worldOffsetX || 0, oy = c.meta?.worldOffsetY || 0;
      for (const p of c.others.values()) if (p.simJob) out.push({ pid: p.pid, wx: ox + p.x, wy: oy + p.y, job: p.simJob, act: p.act || null });
    }
    return out;
  };
// @@moved-end:230
// @@moved-begin:238
  window.__getClaims = () => {
    const out = [];
    for (const c of conns.values()) {
      const ox = c.meta?.worldOffsetX || 0, oy = c.meta?.worldOffsetY || 0;
      for (const cl of (c.claims ? c.claims.values() : [])) out.push({ id: cl.id, kind: cl.kind, wx: ox + cl.x, wy: oy + cl.y, w: cl.w, h: cl.h, ...(cl.care != null ? { care: cl.care, state: cl.state || 'active' } : {}) });   // ★[T1305] 돌봄 단계(켬 판에만 실린다)
    }
    return out;
  };
// @@moved-end:238
// @@moved-begin:247
  window.__getAllWalls = () => {
    const walls = [];
    for (const c of conns.values()) {
      const ox = c.meta?.worldOffsetX || 0, oy = c.meta?.worldOffsetY || 0;
      for (const b of c.buildings.values()) {
        if (b.type !== 'wall') continue;
        walls.push({ wx: ox + b.x, wy: oy + b.y, side: b.data?.side || 'N' });
      }
    }
    return walls;
  };
// @@moved-end:247
// @@moved-begin:491
  window.__tickGap = () => (lastTickAt ? Math.round(performance.now() - lastTickAt) : -1);
  window.__loadReport = _loadReport;   // ★[T920] 첫 접속 표 한 줄(00-const `_loadReport` · 보고/T920 맨 위)
  window.__lagReport = _lagReport;   // ★[T913] 렉 보고 한 줄(00-const `_lagReport` · 재민 Safari 콘솔 — 보고/T913 맨 위)
  window.__memLine = _memLine;   // ★[T926] 힙 · 캐시 한 줄만 따로(00-const `_memLine` · 렉 보고 글 끝 줄과 같은 것 — 30초 캡처 없이)
  window.__hidpiDbg = _hidpiDbg;   // ★[T1193] 레티나 2배 손잡이 상태(00-const `_hidpiDbg` — 켬 · 배율 · 뒤판 · CSS 크기)
  // ★[T1446] 화면 안 색인 시험 손잡이(00-const) — `on()` · `set(켬)`(그리는 길만 바꾼다 · 색인은 그대로 고친다) · `stat()`(목록 · 상자 수) ·
  //   `cap()` 뒤 한 프레임이 지나면 `capOut()` = 그 프레임의 정렬된 목록 서명(종류 · 자리 · z · 등급 · 건물 id — 끔 ↔ 켬 같음 대조) · `check()` = 색인이 목록을 그대로 비추나
  window.__t1446 = { on: () => T1446_ON, set: (v) => { T1446_ON = !!v; needsRedraw = true; return T1446_ON; }, stat: () => _t1446Stat(),
    cap: () => { _t1446CapOut = null; _t1446CapReq = 1; needsRedraw = true; return true; }, capOut: () => _t1446CapOut, check: () => _t1446Check() };
  // ★[T1453] 자연물 막음 물음 시험 손잡이 — 켬 ↔ 끔 · 같음 대조(점마다 종전 Set 을 새로 구워 같은 점을 묻는다) · 다시 굽기 ms
  window.__t1453 = {
    nat: () => T1453_NAT_ON,
    setNat: (v) => { T1453_NAT_ON = !!v; needsRedraw = true; return T1453_NAT_ON; },
    stat: () => ({ nat: T1453_NAT_ON, asked: _t1453NatN, oldSet: _natBlockSet ? _natBlockSet.size : 0,
      cc: [...conns.values()].map(c => (c.buildings && c.buildings._cc) ? c.buildings._cc.size : null) }),
    //   pts = [[ax, ay], …](월드 px) → 종전(새로 구운 Set) · 켬 `_natBlocked` 답을 견준다
    natCheck: (pts) => {
      const was = T1453_NAT_ON; const out = { n: pts.length, diff: 0, hitOld: 0, hitNew: 0, nullN: 0, bad: [] };
      try {
        T1453_NAT_ON = false; _natBlockReset();
        const a = pts.map(p => _natBlocked(p[0], p[1]));
        T1453_NAT_ON = true;
        for (let i = 0; i < pts.length; i++) {
          if (_t1453NatCells(pts[i][0], pts[i][1]) === null) out.nullN++;
          const b = _natBlocked(pts[i][0], pts[i][1]);
          if (a[i]) out.hitOld++; if (b) out.hitNew++;
          if (a[i] !== b) { out.diff++; if (out.bad.length < 10) out.bad.push([pts[i][0], pts[i][1], a[i], b]); }
        }
      } finally { T1453_NAT_ON = was; }
      return out;
    },
    //   길 칸 · 건물 둘레 · 그 둘레 ±3칸에서 점을 뽑는다(존마다 · 시드 고정 — 하네스 같음 대조용)
    natPts: (n, seed) => {
      let r = (seed >>> 0) || 1; const rnd = () => { r = (r * 1103515245 + 12345) >>> 0; return r / 4294967296; };
      const pts = [];
      for (const c of conns.values()) {
        if (!c.meta) continue;
        const ox = c.meta.worldOffsetX, oy = c.meta.worldOffsetY || 0;
        const rk = c.roads ? [...c.roads.keys()] : [], bs = c.buildings ? [...c.buildings.values()] : [];
        for (let i = 0; i < n; i++) {
          const d = () => (Math.floor(rnd() * 7) - 3) * 32 + Math.floor(rnd() * 32);
          if (rk.length && rnd() < 0.5) { const k = rk[Math.floor(rnd() * rk.length)], ci = k.indexOf(','); pts.push([ox + (+k.slice(0, ci)) * 32 + d(), oy + (+k.slice(ci + 1)) * 32 + d()]); }
          else if (bs.length) { const b = bs[Math.floor(rnd() * bs.length)]; pts.push([ox + b.x + d(), oy + b.y + d()]); }
        }
      }
      return pts;
    },
    //   종전 Set 다시 굽기 한 판(ms) — 서명을 지우고 한 번 묻는다(켬이어도 종전 길로)
    natRebuildMs: () => { const was = T1453_NAT_ON; T1453_NAT_ON = false; _natBlockReset(); const t0 = performance.now(); _natBlocked(0, 0); const ms = performance.now() - t0; T1453_NAT_ON = was; return ms; },
    //   켬의 건물 칸 셈표 세우기(존마다 처음 한 번) ms
    ccBuildMs: () => { let ms = 0; for (const c of conns.values()) { if (!c.meta || !c.buildings || !c.buildings._ccBuild) continue; const t0 = performance.now(); c.buildings._ccBuild(c.meta.worldOffsetX, c.meta.worldOffsetY || 0); ms += performance.now() - t0; } return ms; },
  };
  _t1193LagLink();   // ★[T1193] 주소 `lag=<초>` 면 들어간 뒤 렉 보고 표 + 복사 단추(재민 Safari 링크 · 00-const) — 주소에 없으면 아무 일도 안 한다
// @@moved-end:491
// @@moved-begin:600
  (async () => {
    try {
      const r = await _gfetch('/terrain.json');   // ★[T1123] 게임 그림 문 — 지형 1 MB 는 로비가 다 뜬 뒤(00-const `_gfetch`)
      if (!r.ok) return;
      const all = await r.json();
      if (!window.Terrain || !window.Terrain.setHardcoded) return;
      const tH = performance.now();   // ★[T962] 로비 일 표
      // ★[T1163] 존 절 서명 — setHardcoded 앞(런타임 칸이 붙기 전 · 받은 글자 그대로의 객체)에 센다 · 같은 동기 덩이라 접속은 적용된 지형과 서명을 함께 본다(30-n-net `_t1163Hf`)
      const _hf = {};
      if (window.TerrainSig) { for (const [zid, data] of Object.entries(all)) { try { _hf[zid] = window.TerrainSig.terrainSig(data); } catch (e) {} } }
      for (const [zid, data] of Object.entries(all)) window.Terrain.setHardcoded(zid, data);
      Object.assign(_t1163Hf, _hf);
      // ★[배치 19 B] 물 흐름의 정본 = 이 rivers path 다(상류→하류 순서). terrain.js 는 이걸
      //   `window.Terrain` 으로 내보내지 않으므로(_getHardcoded 는 서버 전용 export) **여기서**
      //   받은 원본을 그대로 잡아 둔다 — 서버 파일을 건드리지 않고 사본도 만들지 않는다.
      _hardTerrain = all; _riverSegs = null; _flowCellCache.clear(); _flowCellOld.clear(); _segGrid.map = null;
      _wfCache.key = null; _wfCache.pending = false; _wfPrev.wet = null; _wfJob = null;   // 지형이 갈렸으니 물 판정 재사용본도 버린다
      _waterCellCache.clear();
      _natChunk.clear();      // ★[배치 21] 자연물 청크 배치도 지형 파생 — 같은 지점에서 무효화
      _shoreTiles.clear(); _prismCell.clear();   // ★[T2338]
      _rockCellCache.clear();
      _groundTiles.clear();   // ★[배치 19] 지면 베이크는 지형 파생물 — 같은 지점에서 함께 버린다
      if (typeof window.__invalidateMinimapCache === 'function') window.__invalidateMinimapCache();
      _lobStep('지형 넣기(setHardcoded · 캐시 비움)', tH);
      console.log('[terrain] 전체 hardcoded 선로딩:', Object.keys(all).join(','));
    } catch (e) { console.warn('[terrain] preload 실패:', e.message); }
  })();
// @@moved-end:600
// @@moved-begin:1028
  window.__shoreProbe = (R, cx0, cy0) => {
    R = R || 900;
    if (cx0 == null) { cx0 = _natLastC[0]; cy0 = _natLastC[1]; }
    const w = [];
    const c0 = Math.floor((cx0 - R) / 32), c1 = Math.floor((cx0 + R) / 32);
    const r0 = Math.floor((cy0 - R) / 32), r1 = Math.floor((cy0 + R) / 32);
    for (let cx = c0; cx <= c1; cx++) for (let cy = r0; cy <= r1; cy++) {
      const wx = cx * 32 + 16, wy = cy * 32 + 16;
      if (isWaterAtAbs(wx, wy) || isRockAtAbs(wx, wy)) continue;
      for (let k = 0; k < 4; k++) {
        const nx = [1, -1, 0, 0][k], ny = [0, 0, 1, -1][k];
        if (!isWaterAtAbs(wx + nx * 32, wy + ny * 32)) continue;
        w.push(_shoreMargin(cx, cy, k));
      }
    }
    return w;
  };
// @@moved-end:1028
// @@moved-begin:2207
  (async () => {
    try {
      const r = await _gfetch('/assets/mountains/mountain_anchors.json');   // ★[T1123] 게임 그림 문(산 webp 는 앵커 뒤에 건다)
      if (!r.ok) return;
      _mtAnchors = await r.json();
      const names = Object.keys(_mtAnchors); _mtWanted = names.length;
      // ★확장자는 앵커가 들고 있다(포장본은 webp). 자기 서술 — 클라가 형식을 짐작하지 않는다.
      for (const n of names) { const im = new Image(); im.onload = () => _mtLoaded++; _gsrc(im, '/assets/mountains/' + n + (_mtAnchors[n].ext || '.png')); MTX[n] = im; }   // ★[T1131] 문을 지난다(앵커 뒤 · 표가 `?v=` 를 단다)
      // ★알파 지도 정본 — 굽는 쪽이 만든 하나를 클라도 하네스도 같이 쓴다.
      //   전엔 클라는 이미지를 축소해서, node 하네스는 PNG 를 읽어서 각자 만들었다.
      //   둘이 같이 틀리면 판정이 통과한다(자명 통과). 없으면 종전대로 이미지에서 유도한다.
      try {
        const ra = await _gfetch('/assets/mountains/mountain_alpha.json');   // ★[T1131] 문을 지난다(문은 열렸다 · 표가 `?v=` 를 단다)
        if (ra.ok) {
          const j = await ra.json(); const N = j.n || 64;
          const tA = performance.now();   // ★[T962] 로비 일 표
          for (const k in j.a) {
            const bin = atob(j.a[k]), u = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
            _mtAlphaMap.set(k, { N, a: u });
          }
          _lobStep('산 알파 지도 풀기(atob)', tA);
          console.log('[mt] 알파 지도 정본', Object.keys(j.a).length, '종');
        }
      } catch (e) { }
      console.log('[mt] 산 스프라이트', names.length, '종 로드 시작');
    } catch (e) { console.warn('[mt] 앵커 로드 실패:', e.message); }
  })();
// @@moved-end:2207
// @@moved-begin:2234
  window.__isRockAt = (wx, wy) => !!_mtRockAt(primaryZoneId, wx, wy);
// @@moved-end:2234
// @@moved-begin:3420
  window.__mt3bakeRst = () => { _mt3BakeMs = 0; _mt3BakeN = 0; return 1; };
// @@moved-end:3420
// @@moved-begin:4829
  window.__natProbe = () => {
    const roads = [], claims = [], villages = [];
    for (const c of conns.values()) {
      if (!c.meta) continue;
      const ox = c.meta.worldOffsetX, oy = c.meta.worldOffsetY || 0;
      const ocx = Math.round(ox / CL_BUILDING_SIZE), ocy = Math.round(oy / CL_BUILDING_SIZE);
      if (c.roads) for (const rk of c.roads.keys()) {
        const ci = rk.indexOf(',');
        roads.push([ocx + +rk.slice(0, ci), ocy + +rk.slice(ci + 1)]);
      }
      for (const cl of (c.claims ? c.claims.values() : [])) claims.push([ox + cl.x, oy + cl.y, cl.w, cl.h]);
      if (c.simVillages) for (const v of c.simVillages)
        villages.push([ox + v.cx * CL_BUILDING_SIZE + 16, oy + v.cy * CL_BUILDING_SIZE + 16,
                       Math.max(v.r || 0, v.tr || 0) || 800]);
    }
    return { props: _natLastPr.map((p) => [p.x, p.y]), roads, claims, villages,
             farms: (window.__getAllBuildings ? window.__getAllBuildings().filter((b) => b.type === 'farmland').map((b) => [b.wx, b.wy]) : []) };
  };
// @@moved-end:4829
// @@moved-begin:4885
  window.__windProbe = () => ({ t: _windT(), w: _windAt(_windT()), off: !!_t19.windOff, force: _t19.windForce });
// @@moved-end:4885
// @@moved-begin:5153
  (function _loadVilTex() {
    try {
      const th = new Image(), ea = new Image(), wl = new Image(); let n = 0;
      const done = () => { if (++n === 3) { _lob.mk.vilTex = performance.now(); _vilTexReady(th, ea, wl); } };   // ★[T982] 셋 다 오면 /zones 칸(`vilSlice`)을 기다려 굽는다(20-r2 `_vilTexReady` · 켬 = 나눠 · 끔 = 한 판에)
      th.onload = done; ea.onload = done; wl.onload = done; th.src = TEX_THATCH_URL; ea.src = TEX_EARTH_URL; wl.src = TEX_WALL_URL;
    } catch (e) { /* 폴백: 기존 단색 렌더 */ }
  })();
// @@moved-end:5153
// @@moved-begin:5811
  // ★★[T61 ⓪] **입력칸에 들어가고 나올 때 눌린 키를 비운다.**
  //   글자를 치기 직전에 누르고 있던 키가 `keys` 에 남으면, 타이핑하는 동안 캐릭터가 계속 걷는다
  //   (keyup 이 술어에 막혀 안 지워지기 때문이다 — 잔류 0 규약이 요구하는 짝).
  // ★★[T66] `data-ico` 가 붙은 요소 앞에 **선 아이콘 한 장**을 넣는다.
  //   ⚠마크업에 SVG 를 직접 적지 않는 이유: 아이콘이 바뀌면 index.html 을 여러 줄 고쳐야 하고
  //     그게 곧 사본이다. 이름만 적고 **그림은 세트 하나**(05-u-icon.js)가 낸다.
  //   ⚠한 번만 넣는다(`_ico` 표) — `updateHud` 가 초당 열 번 도는데 매번 다시 그리면 낭비다.
  function paintIcons(root) {
    for (const el of (root || document).querySelectorAll('[data-ico]')) {
      if (el.dataset._ico === el.dataset.ico) continue;
      const px = +(el.dataset.icoPx || 0) || (el.classList.contains('sb-icon') ? 22 : 15);
      // 이름이 바뀌면 **앞 아이콘을 갈아 끼운다**(계속 앞에 덧붙이면 아이콘이 쌓인다 — 시각이 그렇다).
      if (el.dataset._ico && el.firstElementChild && el.firstElementChild.classList.contains('uic')) el.firstElementChild.remove();
      el.dataset._ico = el.dataset.ico;
      el.insertAdjacentHTML('afterbegin', uiIcon(el.dataset.ico, px));
    }
  }
  { const tI = performance.now(); paintIcons(document); _lobStep('아이콘 그리기(paintIcons)', tI); }
  // ★[T68] 대상 위 동사 메뉴 — 우클릭 배선(`46-h-verbs.js`). 최상위 실행문은 이 파일 몫이다(T0-b).
  bindVerbMenu();
  // ★★[T82 ⓪ · 재민 승인] `boot()` 은 여기서 부른다. 종전엔 `50-i-panel.js`(조각 20) 최상위 문이 불렀고,
  //   그 안에서 조각 24(`70-lobby.js`)의 `onbLobbyInit()` 을 부르는 바람에 **적재 순서 경쟁**이 있었다
  //   (T68 이 새로고침에서 `onbLobbyInit is not defined` 로 잡았다). 여기는 마지막 조각이라 경주가 없다.
  //   ⚠새 동작 0 — 부르는 자리만 옮겼다.
  boot();
  initAudio();   // ★[T261] 소리 층 — 리스너만 건다. AudioContext 는 첫 사용자 제스처에서 난다.
  // ★[T66] 개발용 좌표·속도 줄 — 기본 숨김. 값은 계속 갱신된다(`updateHud` 무변) · 새 단축키 0.
  window.__devRow = (on) => {
    const r = document.getElementById('devRow');
    if (!r) return false;
    r.classList.toggle('on', on === undefined ? !r.classList.contains('on') : !!on);
    return r.classList.contains('on');
  };
  window.__paintIcons = paintIcons;

  window.addEventListener('focusin', (e) => { if (isTypingTarget(e)) { keys.clear(); if (mySprint) { mySprint = false; updateHud(); } } });
  window.addEventListener('focusout', (e) => { if (isTypingTarget(e)) keys.clear(); });
  window.addEventListener('keydown', (e) => {
    // ★★[T61 ⓪] **머리에서 한 번 가른다** — 입력칸에 글자를 치는 중이면 게임 키는 없다.
    //   종전엔 `chatActive` 만 봤고, 그마저 **Shift 추적과 preventDefault 아래**에 있었다:
    //   그래서 로그인 칸에서 스페이스·탭이 먹히고(아래 preventDefault) Enter 를 채팅이 빼앗았다.
    //   ⇒ 이 줄이 **첫 줄**이어야 한다. `chatActive` 는 술어 안에 흡수됐다(20-r2-visibility).
    if (isTypingTarget(e)) return;
    // Phase 14.40: Shift는 modal 상관 없이 sprint 상태로만 트랙
    if (e.key === 'Shift' && !mySprint) { mySprint = true; updateHud(); }
    const k = normalizeKey(e);
    if (k === 'enter') {
      e.preventDefault();
      openChat();
      return;
    }
    if (k === ' ' || k.startsWith('arrow') || k === 'tab') e.preventDefault();
    if (keys.has(k)) return;
    keys.add(k);
    // 리컨실리에이션: 입력 전송은 루프의 고정 스텝이 전담(≤33ms). keydown 즉시-send 제거 —
    //   즉시-send가 스텝/accumulator를 불규칙하게 건드려 이동이 버벅거렸음. 시작 지연 ≤33ms로 무시 가능.
    // Phase 14.41: 다운 중엔 행동 키 차단 (R 키 구조 시도만 별도 처리 — 본인이 다운 아닐 때만)
    if (myIsDown) {
      // 다운 중엔 어떤 행동도 안 함 — 부활 패널에서만 클릭
      return;
    }
    // ★★[T55 2026-09-02] **Shift 를 체인 머리에서 한 번 가른다.**
    //   종전 구조: 글자를 `k === 'l'` 로만 검사하는 else-체인 하나 ⇒ **Shift+글자가 맨손 분기를 밟았다.**
    //     · `Shift+L` 이 울타리를 짓고(회부 0-소문 2) · `Shift+H` 가 상자를, `Shift+B` 가 건축 모드를,
    //       `Shift+K` 가 제작창을 같이 건드렸다(패널 단축키와 **이중 발화**).
    //     · 더 나쁜 것: 맨손 `g`(원거리 공격)가 체인에서 **먼저** 서 있어 `Shift+G`(게시판) 분기가
    //       **영영 안 닿았다** — 촌장 대사가 "Shift+G" 라고 안내하는데 실제로는 화살을 쐈다.
    //       (하네스는 `village_board` 메시지를 직접 보내서 여태 안 걸렸다 — e2e-events 참조.)
    //   T18 은 `j` 한 줄에만 `&& !e.shiftKey` 를 붙였다. 그 문법을 글자마다 반복하면 그게 사본이고,
    //   새 단축키가 생길 때마다 또 빠뜨린다. ⇒ **가르는 자리를 하나로 만든다.**
    //   ⚠새 단축키는 0이다. 아래 Shift 절은 종전에 `&& e.shiftKey` 로 적혀 있던 것 그대로 옮긴 것뿐이고,
    //     `Shift+G`(게시판)만 **닿지 못하던 것이 닿게** 됐다(그게 이 항목의 뜻이다).
    if (e.shiftKey) {
      if (k === 'c') sendPrimary({ type: 'claim', kind: 'guild' });          // Shift+C 마을 땅
      else if (k === 'f') sendPrimary({ type: 'fish_cast', seen: 1 });       // Shift+F 낚시 던지기/챔질(서버가 상태로 가른다)
      else if (k === 'r') sendPrimary({ type: 'repair_building' });          // Shift+R 수리
      else if (k === 'n') {                                                  // Shift+N 납품
        // ★납품 — 품목을 안 보낸다. **서버가** 낼 수 있는 첫 의뢰를 고른다(권위는 서버에 있다).
        if (evNearVid == null) showNotice('마을 한가운데에서 너무 멉니다.');
        else sendPrimary({ type: 'village_deliver', vid: evNearVid });
      }
      else if (k === 'g') {                                                  // Shift+G 게시판
        if (evNearVid == null) showNotice('마을 한가운데에서 너무 멉니다.');
        else if (vvKnobOn()) { if (villageViewOpen()) closeVillageView(); else openVillageView(evNearVid); }   // ★[T1070] 손잡이 켬 = 마을 화면(메뉴 넷) · 끔 = 종전 게시판
        else sendPrimary({ type: 'village_board', vid: evNearVid });
      }
      // ★Shift+I·K·H·T·B·J 는 **패널 쪽 리스너**(50-i-panel.js)가 잡는다 — 여기선 아무것도 안 한다.
      //   그게 이 갈래의 요점이다: 맨손 체인으로 **안 흘린다**.
      return;
    }
    if (k === 'e') {
      // ★[11차 채광 재설계] E를 **누르고 있으면 1초마다 반복** — 채굴이 60타에 덩이 하나라
      //   한 번씩 누르게 두면 손가락이 남아난다. 서버가 1초/타를 강제하므로 과송신은 무해하고,
      //   문 토글·도살은 첫 1회만(반복 타이머는 gather 전용 — 문이 깜빡이지 않는다).
      // ★[T82] 도는 자리를 `46-h-verbs.js` 하나로 모았다 — 우클릭 메뉴도 같은 타이머를 쓴다.
      //   두 벌이면 E 와 메뉴가 겹칠 때 서버로 두 배가 간다. **멈추는 조건만** 여기서 준다(키를 떼면).
      const aim = onbEStart();   // ★[T2460] 「지금 할 일」이 가리킨 자연물이 손에 닿으면 그것(문 · 사체는 그보다 가까울 때만 먼저)
      startGatherLoop(() => !keys.has('e'), onbENext);
      // 14.50: E 키 — 주변 door 토글, 없으면 사체 도살, 없으면 gather
      const nearDoor = findNearestDoor(myAbsPredicted.x, myAbsPredicted.y, myFloor, aim ? aim.d : undefined);
      if (nearDoor) sendPrimary({ type: 'door_toggle', buildingId: nearDoor.id });
      else {
        // Phase 5-7: 근처 사체 찾기
        let nearestCorpse = null, nearestDist = aim ? aim.d : 80;
        const pc = conns.get(primaryZoneId);
        if (pc) {
          const ox = pc.meta?.worldOffsetX || 0, oy = pc.meta?.worldOffsetY || 0;
          for (const co of pc.corpses.values()) {
            const d = Math.hypot(co.x + ox - myAbsPredicted.x, co.y + oy - myAbsPredicted.y);
            if (d < nearestDist) { nearestDist = d; nearestCorpse = co; }
          }
        }
        if (nearestCorpse) sendPrimary({ type: 'butcher', cid: nearestCorpse.cid });
        else { const id = onbENext(); sendPrimary(id == null ? { type: 'gather' } : { type: 'gather', resId: id }); }
      }
    }
    // 14.53: 1키 = hotkey1 슬롯 토글 (착용 ↔ 해제)
    if (k === '1') {
      sendPrimary({ type: 'toggle_hotkey' });
    }
    else if (k === 'o') sendPrimary({ type: 'sort_ore' });   // ★[11차] 선광 — 캔 원석 덩이를 광석/맥석으로 가른다
    else if (k === 'c') sendPrimary({ type: 'claim', kind: 'personal' });  // 개인 사유지 (1 grid)
    else if (k === 't') sendPrimary({ type: 'claim', kind: 'temporary' });  // 임시 사유지 (1 grid)
    // ★[재민 확정 2026-08-27] T/Y 물물교환 **제거** — 동의 없는 인벤 이동이자 경제 우회였다.
    //   플레이어 간 거래는 양방향 제안·수락으로 다시 설계한다(회부_무게_다음층.md P항).
    else if (k === 'f') { sendPrimary({ type: 'attack' }); myLastAttackAt = performance.now(); }
    else if (k === 'g') {
      // Phase 5-I: 원거리 공격 — 마우스 방향으로 화살. aim은 primary zone-local 좌표.
      const pc = conns.get(primaryZoneId);
      if (pc && pc.meta && window._lastMouseWx !== undefined) {
        const aimX = window._lastMouseWx - (pc.meta.worldOffsetX || 0);
        const aimY = window._lastMouseWy - (pc.meta.worldOffsetY || 0);
        sendPrimary({ type: 'ranged_attack', aimX, aimY });
        myLastAttackAt = performance.now();
      }
    }
    else if (k === 'b') {
      // 14.51: B 키 = 건축 모드 토글 (옛 즉시 wall build 폐기)
      buildMode = !buildMode;
      if (!buildMode) { placementMode = null; }
      showNotice(buildMode ? '짓기를 시작합니다. 짐에서 지을 것을 고르십시오.' : '짓기를 마쳤습니다.');
      if (invOpen) renderInvPanel(document.getElementById('invBody')); // 재렌더 (강조 갱신)
    }
    else if (k === 'h') sendPrimary({ type: 'build', buildType: 'chest', floor: myBuildFloor });
    // ★[T18 이 여기 붙였던 `&& !e.shiftKey` 는 T55 가 체인 머리의 갈래로 흡수했다 — 사본 문법 제거]
    else if (k === 'j') sendPrimary({ type: 'build', buildType: 'campfire', floor: myBuildFloor });
    // Q 단축키 제거 — 공성캠프는 임시 사유지로 대체 예정 (Phase 14.18)
    else if (k === 'l') sendPrimary({ type: 'build', buildType: 'fence', floor: myBuildFloor });
    // I 키는 새 인벤 패널 (좀보이드식). 바닥은 건축 패널에서 클릭으로.
    // ★[T2319] 여기 있던 `'p'` 밭 짓기(`build farmland`)를 뺐다 — P 는 `50-i-panel.js` 단축키 줄(`toggleSide('skills')`)이 받고, 화면이 가르치는 뜻도
    //   그쪽 하나다(왼쪽 줄 「스킬 (P)」 · 「농지 (P)」 단추는 `.hud-actions` 라 늘 숨음). 두 손이 받아 기술 판을 열면 밭이 지어졌다(T2312 [K] 와 같은 꼴).
    //   밭은 짐의 「농지」를 짓기(B)로 놓는 길이 정본이다. 쇠 하나 = 손 하나는 `test-t2319-key-hands` 가 소스에서 읽어 지킨다.
    // ★★[T61 2026-09-03 · PM 판정] **죽은 분기 둘을 지웠다**(여기 있던 `'o' harvest` · `'g' feed`).
    //   둘 다 같은 글자의 **앞 분기**(선광 `o` · 원거리 공격 `g`)에 가려 한 번도 닿은 적이 없다.
    //   지워도 동사는 산다: 수확·먹이기는 좌측 행동 버튼(`data-action="harvest"` · `"tame_feed"`)이 그대로 보낸다.
    //   ⇒ 단축키 표를 다시 짜지 않는다(버튼 라벨의 "(O)"·"(G)"만 걷었다 — 없는 단축키를 광고하지 않는다).
    else if (k === 'n') sideKey('tribe');   // ★[T2340] 지도가 덮고 있으면 지도를 닫고 연다(50-i-panel `panelKey`)
    else if (k === 'v') sendPrimary({ type: 'pvp_set', enabled: !myPvpEnabled });
    else if (k === 'z') { myBuildFloor = Math.min(5, myBuildFloor + 1); showNotice(`건축 층을 ${myBuildFloor}층으로 바꾸었습니다.`); updateHud(); }
    else if (k === 'x') { myBuildFloor = Math.max(0, myBuildFloor - 1); showNotice(`건축 층을 ${myBuildFloor}층으로 바꾸었습니다.`); updateHud(); }
    // 14.49-e7b: ,/. 키 제거 (자동 계단 도입 후 불필요)
    else if (k === 'u') {
      // 14.49-d: 빌드 시 player facing(myFacingVx/Vy)으로 stair dir 결정
      let bdir = 'N';
      const fx = myFacingVx || 0, fy = myFacingVy || 0;
      if (Math.abs(fx) > Math.abs(fy)) bdir = fx > 0 ? 'E' : 'W';
      else if (fy !== 0) bdir = fy > 0 ? 'S' : 'N';
      sendPrimary({ type: 'build', buildType: 'stair', floor: myBuildFloor, dir: bdir });
    }
    else if (k === 'm') { if (window.bigMap) panelKey('map', window.bigMap.isOpen, window.bigMap.toggle); }  // ★[T2341] 마을 화면이 덮고 있으면 그것을 닫고 연다 · Phase 5-2-mini: M = 지도 (시장은 사이드바 클릭)
    // ★[T2312] 여기 있던 `'k' toggleCraft()` 를 뺐다 — K 는 `50-i-panel.js` 단축키 줄(`toggleSide('craft')`)이 이미 받는다. 두 손이 한 키를 받아
    //   제작 판이 열리자마자 닫혔다(열기 → `togglePanel('craft')` 닫기 · 실클라에서 잼) — 「지금 할 일」의 "제작 창은 [K] 키로 엽니다"가 사람에겐 안 열렸다.
    else if (k === 'r') {
      // Phase 14.41: R = 우선 근처 다운 길드원 구조 시도, 없으면 요리 패널
      const target = findNearestDownedGuildmate();
      if (target) sendPrimary({ type: 'rescue_request', pid: target.pid });
      else panelKey('cook', () => cookOpen, toggleCookPanel);   // ★[T2340]
    }
    // ★[T61] 여기 있던 `'1' equip axe` 도 지웠다 — 체인 머리의 `k === '1'`(핫키 슬롯 토글)에 가린다.
    //   도끼 장착은 인벤·도구 목록 클릭이 정본 경로다(`50-i-panel` · `51-s-side`). 2·3·0 은 안 가리므로 그대로 둔다.
    else if (k === '2') sendPrimary({ type: 'equip', tool: 'pickaxe' });
    else if (k === '3') sendPrimary({ type: 'equip', tool: 'sword' });
    else if (k === '0') sendPrimary({ type: 'equip', tool: null });
  });
// @@moved-end:5811
// @@moved-begin:5930
  window.addEventListener('keyup', (e) => {
    // ★[T61 ⓪] keyup 도 같은 술어. ⚠단 **Shift 해제는 먼저** 한다 — 누른 채 입력칸으로 들어가
    //   거기서 떼면 달리기가 켜진 채 남는다(잔류 0 규약).
    if (e.key === 'Shift' && mySprint) { mySprint = false; updateHud(); }
    if (isTypingTarget(e)) { keys.clear(); return; }
    const k = normalizeKey(e);
    keys.delete(k);
    if (k === 'e' && window.__eRepeat) { clearInterval(window.__eRepeat); window.__eRepeat = null; }   // ★채굴 반복 정지
    // 정지도 루프 고정 스텝이 ≤33ms 내 전송 (즉시-send 제거 — 스텝/accumulator 불규칙 건드림이 버벅 원인이었음).
  });
// @@moved-end:5930
// @@moved-begin:5973
  document.querySelectorAll('[data-action]').forEach(btn => {
    btn.onclick = () => {
      const a = btn.dataset.action;
      if (a === 'gather') sendPrimary({ type: 'gather' });
      else if (a === 'claim') sendPrimary({ type: 'claim' });
      else if (a === 'attack') sendPrimary({ type: 'attack' });
      else if (a === 'build_wall') sendPrimary({ type: 'build', buildType: 'wall', floor: myBuildFloor });
      else if (a === 'build_chest') sendPrimary({ type: 'build', buildType: 'chest', floor: myBuildFloor });
      else if (a === 'build_campfire') sendPrimary({ type: 'build', buildType: 'campfire', floor: myBuildFloor });
      // build_siege 제거 — 임시 사유지로 대체 (14.18)
      else if (a === 'build_fence') sendPrimary({ type: 'build', buildType: 'fence', floor: myBuildFloor });
      else if (a === 'build_door') sendPrimary({ type: 'build', buildType: 'door', floor: myBuildFloor });
      else if (a === 'build_farmland') sendPrimary({ type: 'build', buildType: 'farmland', floor: myBuildFloor });
      else if (a === 'build_stair') sendPrimary({ type: 'build', buildType: 'stair', floor: myBuildFloor });
      else if (a === 'build_floor') sendPrimary({ type: 'build', buildType: 'floor', floor: myBuildFloor });
      else if (a === 'small_hut_start') { buildMode = true; placementMode = { special: 'hut_site', kind: 'small' }; showNotice('간이 움집 자리를 고르십시오. 내 집터 아홉 칸 가운데를 누르면 거기 구덩이를 팝니다. 곡괭이가 있어야 하고, B를 누르면 그만둡니다.'); }   // ★[T1392] 간이 움집 3×3(서버 `hut_start` kind 'small' · 켬만 단추가 보인다)
      else if (a === 'hut_start') { buildMode = true; placementMode = { special: 'hut_site' }; showNotice('움집 자리를 고르십시오. 누른 곳에 움집 구덩이를 팝니다. 곡괭이가 있어야 하고, B를 누르면 그만둡니다.'); }   // ★움집 고증 건축(좀보이드 커서 배치)
      else if (a === 'furnace_start') {   // ★노 건설(재민 확정 — 움집 동형). kind=도가니로/괴련로(시대가 정한다)
        const kind = btn.dataset.kind || 'crucible';
        buildMode = true; placementMode = { special: 'furnace_site', kind };
        showNotice(`${kind === 'bloomery' ? '괴련로' : '노(爐)'} 자리를 고르십시오. 내 땅이나 마을 땅 안이어야 합니다. B를 누르면 그만둡니다.`);
      }
      else if (a === 'well_start') { buildMode = true; placementMode = { special: 'well_site' }; showNotice('우물 자리를 고르십시오. 내 땅이어야 하고 곡괭이와 자갈이 있어야 합니다. B를 누르면 그만둡니다.'); }   // ★[T557] 우물(노·숯가마와 같은 계약)
      else if (a === 'kiln_start') { buildMode = true; placementMode = { special: 'kiln_site' }; showNotice('숯가마 자리를 고르십시오. 내 땅이나 마을 땅 안이어야 하고 돌과 곡괭이가 있어야 합니다. B를 누르면 그만둡니다.'); }   // ★숯가마(노와 같은 계약)
      // ★★[2026-08-03e 배치 12 ①] 마을 회관 — 노·숯가마와 **완전히 같은 배치 계약**(2×2·사유지·단계).
      //   다른 건 완공이 곧 마을 등록이라는 것뿐이다. 자리 가능 여부는 서버가 착공 전에 판정한다.
      else if (a === 'village_start') { buildMode = true; placementMode = { special: 'village_site' }; showNotice('마을 회관 자리를 고르십시오. 내 땅이나 마을 땅 안이어야 합니다. 터를 다지고 도랑을 두른 뒤 기둥을 세웁니다. B를 누르면 그만둡니다.'); }
      // ★[11차 T4] 마을 크루에게 집 의뢰 — placementMode.special 재사용(발명 0). 검증·재료·배치는 서버 권위.
      else if (a === 'psite_request') { buildMode = true; placementMode = { special: 'psite' }; showNotice('집 지을 자리를 마을 땅 안에서 고르십시오. 기둥 여섯, 서까래 여덟, 이엉 여덟을 먼저 냅니다. B를 누르면 그만둡니다.'); }
      else if (a === 'harvest') sendPrimary({ type: 'harvest' });
      // ★★[T148 2026-09-07] **선의 이름까지 갈았다: `feed` → `tame_feed`.**
      //   T140 은 버튼 낱말만 갈고 프로토콜은 뒀다 — 그래서 `feed` 가 선에서 여전히 두 뜻이었다
      //   (짐승 쪽 메시지 타입 하나 · 사람 쪽은 `verb` 봉투의 `name`). 봉투가 달라 서버는
      //   안 헷갈리지만 **읽는 사람이 헷갈린다**(T140 회부 2). 이제 짐승 쪽은 이름이 하나다.
      //   ⚠**옛 이름 폴백 0** — 두 이름을 동시에 받으면 그게 사본이다(T131 규약).
      //     한 번에 갈아 끼운다: 클라 1줄 · 서버 분기 1줄 · 하네스 문구 전수(보고 §0-ⓐ 표).
      //   ★사람 쪽 `{type:'verb', name:'feed'}` 는 **안 건드린다** — 이제 `feed` 는 그 하나뿐이라
      //     더는 두 뜻이 아니다(`rescue.feed` · `/먹이기` 정본 그대로).
      else if (a === 'tame_feed') sendPrimary({ type: 'tame_feed' });
      else if (a === 'tribe') toggleTribePanel();
      else if (a === 'pvp_toggle') sendPrimary({ type: 'pvp_set', enabled: !myPvpEnabled });
      else if (a === 'cook') toggleCookPanel();
      else if (a === 'market') toggleMarketplace();
    };
  });
// @@moved-end:5973
// @@moved-begin:6049
  window.__getActiveSide = () => activeSide;
// @@moved-end:6049
// @@moved-begin:12048
  window.__panelOpen = () => activeSide || null;
// @@moved-end:12048
// @@moved-begin:12091
  window.__ground = () => nearbyGroundItems().map(({ gi }) => ({ id: gi.id, item: gi.item, count: gi.count, kg: gi.kg, led: gi.led || null, tool: gi.tool || null }));
// @@moved-end:12091
// @@moved-begin:12454
  window.__preloadItemIcons = function preloadItemIcons() {
    if (typeof Image !== 'function') return;
    // ★[T66] 이모지 표가 없어졌다 ⇒ **구울 키 목록의 정본은 서버 이름표**다(품목이 곧 그림 대상이다).
    //   ⚠구울 키는 `ICON_RENDERED`(구운 것의 목록) 다 — 없는 것을 세면 300키에서 404 폭탄이 난다
    //     (`e2e-nature` 가 "자산 요청 404 없음"으로 그걸 지킨다).
    //   ⚠welcome 이 오기 전이면 표가 비어 있다 — 그래서 welcome 뒤에 한 번 더 부른다(아래 훅).
    const keys = [...ICON_RENDERED];   // ★[T66] 구운 것만 요청한다 — 404 0(위 주석)
    let settled = 0;
    const done = () => {
      if (++settled === keys.length) { try { updateHud(); } catch (e) {} }
    };
    for (const k of keys) {
      const im = new Image();
      im.onload = () => { ITEM_ICON_IMG[k] = im; _iconImgLoaded++; done(); };
      im.onerror = () => { done(); };
      _gsrc(im, '/assets/icons/' + k + '.png');   // ★[T1123] 게임 그림 문
    }
  };
// @@moved-end:12454
// @@moved-begin:13719
  window.__openInv = (cid) => { if (cid) activeContainerId = cid; openInv(); return true; };
// @@moved-end:13719
// @@moved-begin:14155
  setInterval(() => {
    const now = Date.now();  // [T1310 클라 시계] 패널 다시 그리기 간격
    // 인벤: 1초에 한 번 (item 변경 자주)
    if (invOpen) renderInvPanel(document.getElementById('invBody'));
    // 사이드 패널: 5초에 한 번만 (사용자 input fetch에 의존하니까)
    if (activeSide && now - lastSideRenderAt > 5000) {
      renderSide(activeSide);
      lastSideRenderAt = now;
    }
  }, 1000);
// @@moved-end:14155

// ★[T1070] 마을 화면 시험 훅 — 자료 넣기(T1072 전 임시 자료 · e2e) · 상태 읽기(최상위 실행문은 이 파일에만 — 분할 규약)
if (oseokAllOn()) oseokAllInstall();   // ★[T1124] 오석 판을 화면 전체에(손잡이 `T1124_OSEOK_ALL` · 끔 = 먹선 그대로)
window.__osaStats = () => ({ on: osaOn, floored: osaStats.floored, passes: osaStats.passes, ms: +osaStats.ms.toFixed(1) });   // ★[T1124] 시험 훅(읽기만)
window.__vvInject = (v) => villageViewOnMessage(v);
window.__vvState = () => ({ open: villageViewOpen(), tab: vvTab, vid: vvVid, far: vvFar(), knob: vvKnobOn(), seq: vvSeq, num: vvNum, data: !!vvData });   // ★[T1103] seq · 고른 기준 · 자료 유무
_mt3GlWarm();   // ★[T2350] 산 GL 데우기 — 텍스처 두 장이 이 파일보다 먼저 왔을 때(보통은 00-const 의 그림 문이 부른다)
