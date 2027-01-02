// @@split:70-lobby — 온보딩 v2 시작 화면 · 도착 · 30분 대본 (§9)
//
// ★설계 정본: `설계_게임성_사건레이어_TODO.md` §9 [재민 확정 2026-08-25] ·
//   실행 지시 [재민 확정 2026-09-01]. 서버 정본은 `server/onboarding.js`.
//
// ★★이 조각의 규약 세 줄
//   ① **최상위 실행문 0개.** 분할 규약(`인계/공통.md` ⓒ)이고 `test-client-globals ③` 이 검사한다.
//      초기화는 전부 `onbLobbyInit()` 안에서 — `30-n-net.js` 의 `boot()` 이 한 줄로 부른다.
//   ② **판정은 서버.** 여기 있는 건 그리기와 발신뿐이다(추천 마을·도착 지점·의뢰·권리 전부 서버).
//   ③ **화살표·마커·팝업 금지**(§9.5). 안내는 촌장 대사와 **바라보는 방향**뿐이다.
//
// ★이름은 전부 `onb` 로 시작한다 — 조각들이 같은 전역 렉시컬 스코프를 쓰므로 충돌이 곧 SyntaxError 다.

let onbStartVid = null;         // 시작 화면에서 고른 마을(vid) — `connect()` 가 ws 쿼리로 싣는다
let onbInfo = null;             // /startinfo 응답
let onbState = null;            // 서버가 준 대본 상태
let onbQuest = null;            // 첫 의뢰(서버가 고른 것)
let onbDayText = '';            // HUD 하루 정산 한 줄
let onbGreeted = null;          // 촌장 첫 조우를 청한 소켓(★[T1643] 그 소켓에 보냈나 — 새 소켓이면 다시)
let onbArrived = false;         // 도착 카메라(바라보는 방향)를 이미 맞췄나
let onbLastDay = -1;
let onbTimer = null;
let onbSelVid = null;
let onbWarmTries = 0;          // 도착 지점이 다 구워질 때까지 시작 화면이 다시 묻는 횟수
let onbArrive = null;           // ★[T1064] 도착 기록(서버 `arrivalOf` 그대로 · 존 로컬 · `onboarding_state.arrive`)
let onbArrAnswered = false;    // ★[T2408] 도착 자리를 물은 답이 왔나(서버가 먼저 민 상태에는 `arrive` 칸이 없다)
let onbGreetGot = null;         // ★[T1064] 촌장 첫 인사를 받았나 — 'greet' 한 통 그대로 { vid, quest, lines }(빈 판이면 quest null)
let onbNextLast = null;         // ★[T1064] 「지금 할 일」 칸이 마지막으로 그린 것(하네스 읽기 훅)
let onbJoin = null;             // ★[T1086] 서버가 실어 보낸 가입 형편 { member:{vid,name}|null, offer:vid|null } — 켬(`uiCfg.firstJoin`)일 때만 온다
let onbNeeds = [];              // ★[T1120] 서버가 거절하며 실어 보낸 막힘(`notice.need`) — 안 풀린 것만 · 맨 끝이 「지금 할 일」이 말하는 것(켬 `uiCfg.nextTool` 일 때만 쌓인다)
let onbBoards = {};             // ★[T2188] 받은 게시판 줄(마을 vid → { rows, at }) — 손님이 연 판 · 납품 뒤 판 · 칸이 조용히 물은 판(서버 `village_board` 그대로 · 새 짐 0)
let onbBoardAsk = null;
const onbHeard = {};              // ★[T2447] 마을 부탁을 들은 날(마을 vid → { day, no }) — 촌장 첫 인사 · 받은 게시판
let onbSelfLadder = false;     // ★[T2227] 시작한 낚시 사다리(재료 모으기 ~ 낚기)가 굽기 받기까지 이어지는가 — `onbSelfLadderNote` 가 칸을 보고 세우고 내린다         // ★[T2188] 칸이 조용히 물은 판 { vid, t } — 그 답은 판 창을 안 연다

// ── 존 HTTP 주소 — 로비는 central 오리진에서 뜨고 존은 다른 호스트다 ────────────
//   `/startinfo` 는 존이 CORS 를 열어 답한다(`/lifedbg` 와 같은 규약).
function onbHttpBase(zoneId) {
  const zm = (window.__getZonesMeta && window.__getZonesMeta()) || {};
  const meta = zm[zoneId];
  if (!meta || !meta.wsUrl) return null;
  return String(meta.wsUrl).replace(/^wss:/, 'https:').replace(/^ws:/, 'http:');
}
// ★★[T115 2026-09-05] 시작 화면이 **자기가 누구로 들어갈지**를 같이 묻는다(`?as=<이름>`).
//   ⚠게스트 토큰은 **절대** 안 싣는다 — 그건 열쇠다(배치 13 규약). 이름은 세계에서 머리 위에 떠 있는
//     공개 정보이고, 서버는 그 이름으로 **수(數)만** 답한다(누구인지는 안 준다).
//   ⚠못 물어봐도 시작 화면은 그대로다 — 친구 칸이 0 일 뿐이다.
function onbAsName() {
  try {
    const el = document.getElementById('name');
    const typed = el && el.value ? el.value.trim() : '';
    return typed || (localStorage.getItem('durango_username') || '').trim();
  } catch (e) { return ''; }
}
function onbFetchInfo(zoneId) {
  const base = onbHttpBase(zoneId);
  if (!base) return Promise.resolve(null);
  const as = onbAsName();
  return fetch(base + '/startinfo' + (as ? `?as=${encodeURIComponent(as)}` : ''), { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : null))
    .then((j) => (j && j.ok ? j : null))
    .catch(() => null);
}

// ── 시작 화면 ────────────────────────────────────────────────────────────────
//   지도 = 마을 목록(§9.1). 성격 아이콘 + 규모 + **근황 한 줄** + 혼잡도.
//   근황이 곧 선택 근거이자, 세계가 살아있다는 첫 증명이다.
// ★[T66] CSS 토큰 하나를 읽어 온다 — SVG 는 currentColor 를 못 쓰는 자리가 있어 값이 필요하다.
//   ⚠값을 여기 적지 않는다: 적는 순간 `style.css` 와 갈리고, 그게 사본이다.
// ★★[T128] **사람이 쓴 문장**이 처음으로 화면에 온다(길드 소개문) ⇒ 여기 한 자리에서 막는다.
//   ⚠이 로비는 `innerHTML` 로 줄을 짓는다. 서버가 길이는 자르지만 **꺾쇠는 안 자른다**(자르면 그건
//     문장을 바꾸는 것이다) — 그러니 **그리는 쪽**이 막는 게 맞다. 마을 이름·근황은 서버가 짓는
//     문장이라 종전대로 두고, **사람이 쓴 것만** 이 함수를 지난다.
function onbEsc(s) {
  return String(s == null ? '' : s)
    .split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;')
    .split('"').join('&quot;');
}
function onbTok(name) {
  try { return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || 'currentColor'; }
  catch (e) { return 'currentColor'; }
}
function onbEnsureDom() {
  if (document.getElementById('onbStart')) return document.getElementById('onbStart');
  const card = document.querySelector('#lobby .lobby-card');
  if (!card) return null;
  // ★★로비는 `position:fixed` + 세로 가운데 정렬이라 **스크롤이 없다**(style.css). 카드가 뷰포트보다
  //   길어지면 「나루터로 간다」(T84 개명 · 예전 「월드 입장」)가 화면 밖으로 나가 **누를 수가 없다** — 통합 러너에서 900×700 창을 쓰는
  //   하네스가 정확히 그걸로 클릭 타임아웃을 냈다. style.css 는 이 배치의 접점이 아니므로 여기서 푼다.
  const lob = document.getElementById('lobby');
  if (lob) { lob.style.overflowY = 'auto'; lob.style.alignItems = 'flex-start'; lob.style.padding = '24px 0'; }
  const box = document.createElement('div');
  box.id = 'onbStart';
  // ★★[T66 · 화면 규칙 B §5] 시작 화면이 **로그인 판의 오른쪽 열**로 옮겨졌다.
  //   ⚠id·훅은 하나도 안 바꿨다(행동 변경 0): `#onbStart`·`#onbMap`·`#onbCard`·`#onbAny`·`#onbHint`
  //     그대로다 — `e2e-onboarding` 이 그것들로 잡는다.
  //   ⚠색·모서리를 여기서 적지 않는다(토큰 규약) — class 만 얹고 값은 `style.css` 가 정한다.
  box.innerHTML = ''
    + '<div id="onbCards" class="onb-cards"></div>'
    + '<svg id="onbMap" class="onb-map" viewBox="0 0 360 130" preserveAspectRatio="none"></svg>'
    + '<div id="onbCard" class="onb-detail"></div>'
    + '<button id="onbAny" type="button" class="onb-any">아무 곳이나 (추천)</button>'
    + '<div class="sublabel" id="onbHint">지도에서 마을을 눌러 고르십시오. 급하면 아무 곳이나 고르셔도 됩니다.</div>';
  // ★자리: 오른쪽 열의 `#lobbyVillages`. 없으면(옛 마크업) 종전 자리로 떨어진다.
  const host = document.getElementById('lobbyVillages');
  if (host) { host.appendChild(box); return box; }
  const anchor = document.getElementById('zoneRow');
  if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(box, anchor.nextSibling);
  else card.appendChild(box);
  return box;
}
function onbBounds() {
  const vs = (onbInfo && onbInfo.villages) || [];
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const v of vs) { if (v.cx < x0) x0 = v.cx; if (v.cx > x1) x1 = v.cx; if (v.cy < y0) y0 = v.cy; if (v.cy > y1) y1 = v.cy; }
  if (!isFinite(x0)) return null;
  const pad = Math.max(8, (x1 - x0 + y1 - y0) * 0.04);
  return { x0: x0 - pad, y0: y0 - pad, x1: x1 + pad, y1: y1 + pad };
}
const ONB_MAP_W = 360, ONB_MAP_H = 130;   // viewBox 단위(그리기·클릭이 같은 자를 쓴다)
function onbMapXY(v, bb) {
  return { x: ((v.cx - bb.x0) / Math.max(1, bb.x1 - bb.x0)) * ONB_MAP_W,
           y: ((v.cy - bb.y0) / Math.max(1, bb.y1 - bb.y0)) * ONB_MAP_H };
}
function onbSvgEl(tag, attrs) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const k in attrs) el.setAttribute(k, attrs[k]);
  return el;
}
function onbDrawMap() {
  const sv = document.getElementById('onbMap');
  if (!sv || !onbInfo) return;
  while (sv.firstChild) sv.removeChild(sv.firstChild);
  const bb = onbBounds();
  if (!bb) return;
  for (const v of onbInfo.villages) {
    const p = onbMapXY(v, bb);
    const r = v.popBand === 'big' ? 4.5 : v.popBand === 'mid' ? 3.4 : 2.6;
    // ★[T66] 색을 여기서 적지 않는다 — `style.css` 토큰을 읽어 쓴다(값이 두 군데 있으면 그게 사본이다).
    if (onbInfo.recommend === v.vid) sv.appendChild(onbSvgEl('circle', { cx: p.x, cy: p.y, r: r + 3, fill: 'none', stroke: onbTok('--accent'), 'stroke-width': 1.2 }));
    if (onbSelVid === v.vid) sv.appendChild(onbSvgEl('circle', { cx: p.x, cy: p.y, r: r + 5.2, fill: 'none', stroke: onbTok('--fg-strong'), 'stroke-width': 1.4 }));
    sv.appendChild(onbSvgEl('circle', { cx: p.x, cy: p.y, r,
      fill: v.ch === 'fishing' ? onbTok('--thirst') : v.ch === 'mining' ? onbTok('--accent') : onbTok('--stam'),
      stroke: v.busy > 0 ? onbTok('--fg') : 'none', 'stroke-width': v.busy > 0 ? 1 : 0 }));
    // ★[T19] 사람이 세운 마을 — **점선 테**로 가른다(§9.3 "시작 지도가 곧 길드 모집 채널").
    //   지도에 올라 있다는 것 자체가 이미 서버 판정을 통과했다는 뜻이다(클라가 다시 안 푼다).
    if (v.player) sv.appendChild(onbSvgEl('circle', { cx: p.x, cy: p.y, r: r + 2, fill: 'none',
      stroke: onbTok('--accent-hi'), 'stroke-width': 1.1, 'stroke-dasharray': '2 2' }));
  }
}
function onbPickAt(px, py) {
  if (!onbInfo) return null;
  const bb = onbBounds(); if (!bb) return null;
  let best = null, bd = Infinity;
  for (const v of onbInfo.villages) {
    const p = onbMapXY(v, bb);
    const d = Math.hypot(p.x - px, p.y - py);
    if (d < bd) { bd = d; best = v; }
  }
  return (bd <= 22) ? best : null;
}
function onbRenderCard() {
  const el = document.getElementById('onbCard');
  if (!el || !onbInfo) return;
  const v = onbInfo.villages.find((x) => x.vid === onbSelVid) || null;
  if (!v) {
    // ★[T66] 이모지 0 — 성격은 서버가 준 **한글 이름**(`chKo`)으로 말한다(`chEmo` 는 안 쓴다).
    el.innerHTML = '<span class="dim">아직 고른 마을이 없습니다. <b>아무 곳이나</b>를 누르면 이방인을 반기는 마을로 모셔 갑니다.</span>'
      + '<br/><span class="dim">점 색은 마을의 성격이고, 노란 테를 두른 곳이 추천하는 마을입니다.</span>';
    return;
  }
  el.innerHTML = `<b>${v.name}</b> <span class="dim">${v.chKo || ''} · ${v.popKo} · ${v.busyKo}</span>`
    + (v.player ? `<br/><span class="accent">사람이 세운 마을입니다. 이방인을 받습니다${v.founderName ? ` (${v.founderName})` : ''}</span>` : '')
    // ★[T115] 함께 도착 — **서버가 센 수를 그대로** 쓴다(로비가 다시 세지 않는다).
    + ((v.friendsHere | 0) ? `<br/><span class="accent">벗 ${v.friendsHere}명이 여기서 시작했습니다</span>` : '')
    // ★[T128] 마을 소개문 — 길드장이 쓴 한 줄. **서버가 자른 문장을 그대로** 쓴다(길이 상한 사본 0).
    + (v.intro ? `<br/><span class="quote">“${onbEsc(v.intro)}”</span>` : '')
    + `<br/><span class="quote">“${v.news}”</span>`
    + (v.board ? `<br/><span class="dim">게시판에 걸린 일 ${v.board}건</span>` : '')
    + (v.welcome && !v.welcome.ok ? `<br/><span class="warn">이방인을 받기에는 아직 이릅니다. ${v.welcome.why.join(' · ')}</span>` : '');
}
// ★[T66 §5] 마을 카드 셋 — "어디서 시작하나". 추천 순으로 셋만(고르면 지도·상세와 같이 움직인다).
function onbRenderCards() {
  const el = document.getElementById('onbCards');
  if (!el || !onbInfo) return;
  const vs = (onbInfo.villages || []).slice();
  const rec = onbInfo.recommend;
  vs.sort((a, b) => (b.vid === rec ? 1 : 0) - (a.vid === rec ? 1 : 0)
    || (b.welcome && b.welcome.ok ? 1 : 0) - (a.welcome && a.welcome.ok ? 1 : 0)
    || (a.busy || 0) - (b.busy || 0));
  el.innerHTML = vs.slice(0, 3).map((v) => ''
    + `<div class="vil-card${v.vid === onbSelVid ? ' sel' : ''}" data-onbvid="${v.vid}">`
    + `<span class="vc-name">${v.name}</span> <span class="vc-kind">${v.chKo || ''} · ${v.zoneKo || ''}</span>`
    + `<span class="vc-busy">${v.busyKo} · ${v.popKo}</span>`
    + `<div class="vc-news">${v.news || ''}</div>`
    + (v.player ? '<span class="vc-badge">사람이 세운 마을</span>' : '')
    + ((v.friendsHere | 0) ? `<span class="vc-badge">벗 ${v.friendsHere}명</span>` : '')
    + (v.intro ? `<div class="vc-news">${onbEsc(v.intro)}</div>` : '')
    + '</div>').join('');
  el.querySelectorAll('[data-onbvid]').forEach((c) => {
    c.onclick = () => onbSelect(+c.dataset.onbvid);
  });
}
function onbSelect(vid) {
  onbSelVid = vid;
  onbStartVid = vid;
  onbDrawMap();
  onbRenderCard();
  onbRenderCards();
}
function onbEnterNow() {
  const btn = document.getElementById('enter');
  if (btn) btn.click();
}
function onbZoneId() {
  const sel = document.getElementById('startZone');
  return (window.__autoZone) || (sel && sel.value) || 'hanbando';
}
function onbRefresh() {
  const zid = onbZoneId();
  return onbFetchInfo(zid).then((j) => {
    onbInfo = j;
    const box = document.getElementById('onbStart');
    if (!j) { if (box) box.style.display = 'none'; _gimgOpen('시작 화면 정보 없음'); return null; }   // ★[T1123] 게임 그림 문 ⓒ
    if (box) box.style.display = '';
    if (onbSelVid == null && j.recommend != null) { onbSelVid = null; }
    onbDrawMap(); onbRenderCard(); onbRenderCards();
    _gimgOpen('로비 다 뜸');   // ★[T1123] 게임 그림 문 ⓑ — 오른쪽 판이 그려진 뒤에 게임 그림을 받는다(00-const `_gimgOpen` · 두 번째부터 아무 일 없음)
    const hint = document.getElementById('onbHint');
    if (hint) hint.textContent = j.warming
      ? `${j.villages.length}곳 · 길을 그리는 중 (${j.ready}/${j.total})`
      : `${j.villages.length}곳 · 이방인 환영 ${j.recommendN}곳`
        + ((j.playerN | 0) ? ` · 사람이 세운 마을 ${j.playerN}곳` : '');
    // ★서버가 도착 지점을 **배경에서 한 마을씩** 굽는다(부팅 직후 몇 초). 다 구워질 때까지만 다시 묻는다.
    if (j.warming && onbWarmTries < 20) { onbWarmTries++; setTimeout(onbRefresh, 3000); }
    // ★[T115] 벗 표지는 **한 박자 늦을 수 있다** — 서버가 요청 경로에서 central 을 기다리지 않기 때문이다
    //   (기다리면 로비가 멎는다 · T19 가 같은 자리에 적어 둔 규약). 여기서 다시 묻지는 **않는다**:
    //   1차 실장이 1.5초 뒤 `onbRefresh` 를 한 번 더 걸었더니 그 재그리기가 **하네스가 카드를 누르는
    //   순간**과 겹쳐 `e2e-onboarding` 이 흔들렸다. 로비의 DOM 을 뒤에서 갈아 끼우지 마라.
    //   ⇒ 대신 서버가 **로그인·`/친구` 때 미리 데워 둔다**(`friends.js nameVids` · `zone.js` welcome).
    return j;
  });
}
// ★`boot()` 이 한 줄로 부른다 — 이 조각의 유일한 진입점.
function onbLobbyInit() {
  try {
    onbEnsureDom();
    const cv = document.getElementById('onbMap');
    if (cv) cv.onclick = (e) => {
      const r = cv.getBoundingClientRect();
      const v = onbPickAt((e.clientX - r.left) * (ONB_MAP_W / Math.max(1, r.width)),
                          (e.clientY - r.top) * (ONB_MAP_H / Math.max(1, r.height)));
      if (v) onbSelect(v.vid);
    };
    const any = document.getElementById('onbAny');
    if (any) any.onclick = () => { onbStartVid = (onbInfo && onbInfo.recommend != null) ? onbInfo.recommend : null; onbEnterNow(); };
    const zs = document.getElementById('startZone');
    if (zs) zs.addEventListener('change', () => { onbSelVid = null; onbStartVid = null; onbRefresh(); });
    onbEnsureHud();
    onbHooks();
    onbRefresh();
    if (!onbTimer) onbTimer = setInterval(onbTick, 800);
  } catch (e) { /* 로비가 깨지면 안 된다 — 시작 화면이 없어도 「나루터로 간다」 버튼은 그대로 산다 */ }
  return true;
}

// HUD 한 줄의 자리 — **index.html 을 두 번 건드리지 않으려고** 여기서 만든다(등록 1줄이 이 조각의 유일한 접점).
function onbEnsureHud() {
  if (document.getElementById('onbHud')) return true;
  const hud = document.getElementById('hud');
  if (!hud) return false;
  const row = document.createElement('div');
  row.className = 'hud-row';
  row.id = 'onbHudRow';
  // ★좌측 사이드바(아이콘 기둥)가 이 줄 높이에서 시작한다 — 안 비키면 글자가 아이콘 뒤로 들어간다(실기 스크린샷).
  row.style.paddingLeft = '62px';
  const el = document.createElement('span');
  el.id = 'onbHud';
  el.className = 'onb-hud-line';
  el.style.display = 'none';
  row.appendChild(el);
  hud.appendChild(row);
  return true;
}

// ── 도착 · 대본 ──────────────────────────────────────────────────────────────
//   ★도착 연출은 최소다(§3): **마을 중심을 바라보며** 시작한다. 그게 곧 "마을이 보이는 각"이다
//     — 시야 부채꼴(`20-r2-visibility`)이 facing 을 보므로, 바라보는 것이 곧 보이는 것이다.
function onbTick() {
  try {
    const inGame = !document.getElementById('game') || !document.getElementById('game').classList.contains('hidden');
    if (!inGame) return;
    if (!window.__getMyAbs || !window.__getMyAbs()) return;
    //   ★[T2408] 대본 상태가 있느냐가 아니라 **내 물음의 답(도착 자리)이 왔느냐**로 — 서버가 먼저 민 상태 한 통(쉼터가 막 섰을 때 `pushState` · 도착 자리 없음)이
    //     첫 물음보다 앞서 오면 영영 안 물어, 마을을 안 바라보고(처음 값 = 동쪽) 「지금 할 일」도 도착 자리를 몰랐다.
    if (!onbState || !onbArrAnswered) { sendPrimary({ type: 'onboarding_state' }); }
    // 첫 조우 — 마을 목소리가 닿는 거리에 들어오면 촌장이 **먼저** 말을 건다(§9.4).
    const nearVid = window.__evNearVid;
    //   ★[T1643] 청한 표시는 '그 소켓에 실제로 보냈다'로 — 소켓이 안 열렸거나(sendPrimary 가 말없이 버림) 답이 오기 전에 끊겨 새 소켓이 서면 받을 때까지 한 번 더 청한다(전엔 한 번 청하고 영영 안 청했다 · 판 T1643 강제 차례 라).
    const _onbWs = conns.get(primaryZoneId) && conns.get(primaryZoneId).ws;
    if (!onbGreetGot && nearVid != null && _onbWs && _onbWs.readyState === 1 && onbGreeted !== _onbWs) { onbGreeted = _onbWs; sendPrimary({ type: 'onboarding_greet', vid: nearVid }); }
    // 하루 마감 — 게임일이 바뀌면 한 줄 정산(새 패널 금지 · HUD 한 줄).
    const day = window.__evGameDay | 0;
    if (day && day !== onbLastDay) { onbLastDay = day; sendPrimary({ type: 'onboarding_day' }); }
  } catch (e) { window.__onbTickErr = String(e && e.message || e); }
}
function onbFaceVillage(a) {
  if (!a || onbArrived) return false;
  const fx = +a.faceX, fy = +a.faceY;
  if (!isFinite(fx) || !isFinite(fy) || (fx === 0 && fy === 0)) return false;
  myFacingVx = fx; myFacingVy = fy;
  onbArrived = true;
  needsRedraw = true;
  return true;
}
// 곳간 방향 이펙트 — "내가 낸 물건이 실제로 쌓인다"(§9.4 반응 ②).
//   ★렌더 루프를 건드리지 않는다: 캔버스 위에 얹은 DOM 한 조각이 한 번 날아가고 사라진다.
function onbGranaryFx(wx, wy) {
  const host = document.getElementById('game');
  if (!host || !window.__w2s) return false;
  const me = window.__getMyAbs ? window.__getMyAbs() : null;
  const to = window.__w2s(wx, wy);
  const from = me ? window.__w2s(me.x, me.y) : { px: to.px, py: to.py + 80 };
  const el = document.createElement('div');
  // ★[T66] 곳간 연출도 이모지 0 — 선 아이콘 한 장이 날아간다(같은 세트 · currentColor).
  el.className = 'onb-fx';
  el.innerHTML = uiIcon('food', 20);
  el.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;z-index:40;'
    + `transform:translate(${Math.round(from.px)}px,${Math.round(from.py)}px);transition:transform .9s ease-out,opacity .9s ease-out;opacity:1`;
  host.appendChild(el);
  setTimeout(() => { el.style.transform = `translate(${Math.round(to.px)}px,${Math.round(to.py - 20)}px)`; el.style.opacity = '0.1'; }, 20);
  setTimeout(() => { try { el.remove(); } catch (e) {} }, 1200);
  return true;
}
// ★[T2444] 빈터가 옮겨졌다(서버가 새 자리를 실은 대본 상태를 보냄) — 앞 빈터로 가는 길 답은 버리고 바로 다시 묻는다
function onbLotMovedNote(a, b) {
  const p = a && a.lot, q = b && b.lot; if (!p || !q || (p.x === q.x && p.y === q.y)) return;
  delete onbReach[ONB_REACH_LOT]; delete onbReachAsk[ONB_REACH_LOT];
}
// `handleMessage` 가 한 줄로 넘긴다.
function onbOnMessage(msg) {
  try {
    if (msg.type === 'onboarding_state') {
      onbLotMovedNote(onbState, msg.state);
      onbState = msg.state || null;
      window.__onbState = onbState;
      if (msg.arrive !== undefined) onbArrAnswered = true;   // ★[T2408] `arrive` 칸은 물음의 답에만 실린다(고른 마을이 없으면 null — 그것도 답이다)
      if (msg.arrive) { onbArrive = msg.arrive; onbFaceVillage(msg.arrive); }   // ★[T1064] 도착 기록을 들고 있는다(「지금 할 일」의 자리 이름 · 나루터/어귀)
      if (msg.join !== undefined) onbJoin = msg.join;   // ★[T1086] 가입 형편(켬일 때만 실려 온다)
      updateHud();
    } else if (msg.type === 'onboarding_quest') {
      if (msg.quest) { onbQuest = msg.quest; window.__onbQuest = onbQuest; }
      // ★[T1064] 촌장 첫 인사 한 통을 그대로 들고 있는다 — 빈 판(quest null)이어도 "들었다"는 사실이 단계를 가른다.
      if (msg.kind === 'greet') onbHeard[msg.vid] = { day: -1, no: 0 };   // ★[T2447] 인사는 장부 마감을 안 기다린다(마감 가운데 온 빈 인사는 그날 판이 아니다) — 날을 적는 것은 게시판뿐
      if (msg.kind === 'greet') onbGreetGot = { vid: msg.vid, quest: msg.quest || null, lines: Array.isArray(msg.lines) ? msg.lines.slice(0, 3) : [] };
      onbLotMovedNote(onbState, msg.state);
      onbState = msg.state || onbState;
      window.__onbState = onbState;
      if (msg.join !== undefined) onbJoin = msg.join;   // ★[T1086] 가입 형편(켬일 때만 실려 온다)
      // ★촌장의 말 — **기존 말풍선 그대로** 그린다(세계 안 · 새 패널 0). 통로만 온보딩 전용이다.
      if (msg.lines && msg.lines.length) {
        // ★★[T529] 말하는 몸(`by` — 걸어온 촌장)이 있으면 **그 사람 입에** 건다(T126 "사람에게 물은 답" 문법 · 같은 말풍선 통로).
        //   없으면 종전 그대로 마을 중심 위다.
        //   ★[T1086] 넷째 줄까지 — 첫 의뢰 훅이 밥 · 쉼터 · 권함 · 빈터 넷을 말한다(끔이면 셋을 넘는 한 통이 없다 = 종전 그대로).
        if (msg.by != null) speechBubbles.set(msg.by, { text: msg.lines[0], lines: msg.lines.slice(0, 4), until: performance.now() + 11000 });
        else villageBubbles.set(msg.vid, { lines: msg.lines.slice(0, 4), until: performance.now() + 11000 });
        showNotice(`${msg.name || ''} 촌장 — ${msg.lines[0]}`, 6000);
        window.__onbGreet = { vid: msg.vid, kind: msg.kind || '', lines: msg.lines.slice(0, 4), ...(msg.by != null ? { by: msg.by } : {}) };
        needsRedraw = true;
      }
      updateHud();
    } else if (msg.type === 'onboarding_fx') {
      // ★★서버가 보내는 좌표는 **존 로컬**이다. 렌더는 **절대 월드**를 쓴다(`fish_state` 가 한 번 겪은 함정).
      const _c = conns.get(primaryZoneId);
      const _ox = (_c && _c.meta && _c.meta.worldOffsetX) || 0, _oy = (_c && _c.meta && _c.meta.worldOffsetY) || 0;
      showNotice('곳간에 쌓였습니다.', 2500);
      window.__onbFxN = (window.__onbFxN | 0) + 1;   // ★하네스 훅 — 알림은 40칸 링버퍼라 놓칠 수 있다(거래소 배치 교훈). **상태로 센다**
      onbGranaryFx(msg.x + _ox, msg.y + _oy);
    } else if (msg.type === 'onboarding_day') {
      const s = msg.summary || {};
      onbDayText = s.text || '';
      window.__onbDay = s;
      if (onbDayText) showNotice(onbDayText, 5000);
      updateHud();
    }
  } catch (e) { window.__onbMsgErr = String(e && e.message || e); }
  return true;
}
// HUD 한 줄 — `updateHud()` 가 한 줄로 부른다. **새 패널 0**(§9.5).
function onbHudLine() {
  try { onbNextRender(); } catch (e) { window.__onbNextErr = String(e && e.message || e); }   // ★[T1064] 「지금 할 일」 — 같은 HUD 틱(100ms)에 같이 그린다
  const el = document.getElementById('onbHud');
  if (!el) return '';
  const bits = [];
  if (onbDayText) bits.push(onbDayText);
  if (onbState && onbState.own) bits.push(`받아들임 ${onbState.contrib | 0}`);   // ★[T1341] 켬 — 계량기 하나(빈터 문턱 0)
  else if (onbState && !onbState.lotOk && onbState.need) bits.push(`의뢰 ${onbState.contrib}/${onbState.need}`);
  else if (onbState && onbState.lotOk) bits.push('빈터를 받았습니다');
  el.textContent = bits.join('  ·  ');
  el.style.display = bits.length ? '' : 'none';
  return el.textContent;
}
// ══ ★★[T1064 2026-11-02] 「지금 할 일」 — 화면 한쪽 고정 칸 하나 ═══════════════════════════════════════
//   ★왜 [재민 11-01] "막막하다 · 뭘 해야 할지 모르겠다 · 마을 앞에 스폰되면 제대로 보여 주는 게 없다."
//     서버는 대본 단계를 다 안다(`onboarding_state` · 촌장 첫 인사 · 첫 의뢰 · 빈터 권리) — 화면이 그걸 한 번도 말하지 않았다
//     (HUD 한 줄 "의뢰 0/3" 뿐 · 보고/T1064 §1 · §2).
//   ★규약 다섯:
//     ① **판정은 서버.** 단계는 서버가 보낸 것(`onbState` · 촌장 인사 한 통 · 도착 기록 · 게이트 `evNearVid`)에서만 고른다 — 새 상태 0.
//        보이는 것 = 일어난 것: 인사를 **받아야** 의뢰 단계로 넘어가고, 첫 납품은 서버의 `firstDone` 으로만 넘어간다.
//     ② 새 수 0 — "닿았나"는 이미 있는 반경 둘로만 판다: 마을 = 게이트(`EV_BRIEF_PX` → `evNearVid`) · 빈터 = 서버가 준 `lot.r`.
//        문구의 수는 서버 값뿐이다(의뢰 양 `remain` · 기여 `contrib` · 문턱 `need`).
//     ③ 손잡이 `T1064_NEXT_STEP`(서버 env → welcome `uiCfg.nextStep` · 켬 기본 후보 · `=0` 이면 칸이 없다 → 이 칸이 안 선다 = 종전 화면).
//     ④ 먹선(`설계/설계_화면규칙_B_먹선.md`) — 판 · 판 머리(`.pane-head`) · 테 1px · 강조는 화살 하나(호박색) · 단축키는 `.key` · 이모지 0 ·
//        색 · 크기는 `style.css` 의 `#onbNext` 줄들(조각에 색 리터럴 0). 자리는 지도 판 바로 밑(지도 판의 폭) — HUD 재배치 0.
//     ⑤ 말투(`지시/지시_T1069.md`): 할 일은 명사형 · 설명은 하십시오체 · 가운뎃점 · 화살표 · 괄호 기호 나열 0 · 단축키 뒤 조사는 "키로".
//   ⚠§9.5 "퀘스트 화살표 금지(디에게틱 안내)"와 부딪친다 — 세계에는 아무것도 꽂지 않고 이 칸 안의 화살 하나로 **쪽**만 가리킨다.
//     켤지는 재민 판정(보고/T1064 회부 1 · 손잡이로 끈다).
function onbNextOn() { return !!(typeof uiCfg !== 'undefined' && uiCfg && uiCfg.nextStep === true); }
// ══ ★★[T1086 2026-11-02] 첫 의뢰 뒤 바로 — 마을 가입 · 사유지 터 잡기 · 내 집 짓기(★재민 11-01 "마을 가입과 개인 사유지 건설은 강하게 유도") ══
//   켬(서버 손잡이 `T1086_FIRST_JOIN` → welcome `uiCfg.firstJoin = { cost }`)이고 서버가 가입 형편(`join` 칸)을 실어 보냈을 때만 고른다.
//   아니면 null — 아래 `onbNextPlan` 의 종전(T1064) 차례가 그대로 선다(끔 = 종전 칸).
//     ⓐ 권함이 걸려 있고 아직 마을 사람이 아니면 "마을 가입" — 단추 = 채팅 `/소속` 그 한 줄(서버 문은 하나 · 새 메시지 0)
//     ⓑ 빈터 권리가 섰고 빈터에 제 터가 없으면 "사유지 터 잡기" — 빈터 밖이면 그 쪽 화살 · 안이면 단추(= C 키 그 메시지) ·
//        재료가 모자라면 무엇이 몇 개 있어야 하고 지금 몇 개인지(터 값은 서버 정본 · 가진 것은 짐)
//     ⓒ 빈터에 제 터가 있으면 "내 집 짓기" — 터 밖이면 그 터 쪽 화살
//   ★새 수 0 — 터 값은 welcome 이 실은 서버 정본(`CLAIM_COST.personal`) · 닿음은 서버 `lot.r` 과 제 터 사각뿐이다.
//   ★순수 함수(입력 → 계획 · DOM 0) — `onbNextPlan` 이 부른다. 하네스(`test-t1086-first-join`)가 제품 글자 그대로 부른다.
function onbJoinPlan(I, s, lot, inLot, K) {
  const J = I && I.join;
  const cost = I && I.firstJoin && I.firstJoin.cost;
  if (!cost || !J) return null;
  if (!J.member && J.offer != null) {
    return { stage: 'join', item: '마을 가입', btn: 'join', target: null,
      guide: ['촌장이 마을 사람으로 받아 주겠다고 합니다. 마을 가입 단추를 누르거나 채팅에 /소속 이라고 적으십시오.'] };
  }
  if (!s.lotOk) return null;
  const mine = I.myLot || null;
  if (!mine && I.homeOwn) return null;   // ★[T2209] 집이 이미 섰으면(빈터 밖 제 땅이라도) 빈터 터 잡기 칸을 걸지 않는다 — 앞 판 농촌1: 움집이 선 손님에게 "터에 쓸 돌 모으기" 23.6분
  if (mine) {
    //   ★★[T2202 · PM 카드] 첫 집터(3×3)가 섰으면 간이 움집을 짓는 한 걸음씩(곡괭이 → 터파기 → 단계마다 모자란 재료 → 올리기 → 다 지음) — 표가 없으면 종전 칸
    const hp = I.firstLot ? onbHomePlan(I, K, mine) : null;
    if (hp) return hp;
    if (I.myHut && I.hutSaid) return null;   // ★[T2365 ㉰] 다 지은 집 — 다시 터파기를 말하지 않는다
    return { stage: 'build', item: '내 집 짓기', target: mine.inside ? null : { x: mine.x, y: mine.y },
      guide: ['내 터가 생겼습니다. 터 안에서 건축 판 ', K('Shift B'), ' 에서 움집 터파기를 고르십시오.'] };
  }
  //   ★★[T2195 · PM 결정] 터 값이 모자라면 부탁 칸과 같은 사다리(모자란 것만 · 나무 → 돌도끼 사다리 + 본 나무 쪽 + [E] · 돌 → 돌괭이 사다리 + 바위 쪽 + [E])
  //     — 빈터 안 · 밖 가리지 않는다(나무를 베러 빈터를 나서면 "빈터로 가라"가 되끌던 꼴 · T2188 판 광산4 「사유지 터 잡기」 187 · 197 · 151초). 사다리를 못 세우면(표 없음) 종전 칸.
  const cf = onbClaimFetch(I, K, cost);
  if (cf) return cf;
  //   ★[T2422] 터 자리가 물 · 바위 너머면(빈터가 강에 갈린 마을 다섯) 돌아가는 길을 한 토막씩 — 빈터 안 · 가까운 밖 같은 글
  const round = (sp) => ({ stage: 'claim', item: '사유지 터 잡기', target: null, claimStep: true,
    guide: [`여기서는 빈터의 터 자리로 곧게 갈 수 없습니다 — ${I.words(sp.x - I.me.x, sp.y - I.me.y)}으로 ${sp.steps}걸음 옮기십시오. 돌아가는 길은 모두 ${sp.far}걸음쯤입니다.`] });
  const so = (!inLot && lot && I.me && I.words && I.lotSpot) ? I.lotSpot(lot) : null;
  if (so && so.far) return round(so);
  const lw = (!inLot && lot && (!so || so.cut)) ? onbLotWay(I) : null;   // ★[T2424] 화면이 아는 땅 밖 — 서버가 답한 걷는 길
  if (lw && lw.shut) return onbLotShut(I);   // ★[T2433] 정말 길이 없는 자리
  if (lw) return { stage: 'claim', item: '사유지 터 잡기', target: lw.none ? lot : null, claimStep: true, lotWay: true, guide: lw.none ? ['지금 선 곳에서 걸어서 닿는 길을 찾지 못했습니다. 화살표 쪽으로 가면 빈터입니다.'] : [`빈터는 걸어서 모두 ${lw.steps}걸음쯤입니다 — ${lw.dir}으로 ${lw.n}걸음 옮기십시오.`] };
  if (!inLot) {
    return { stage: 'claim', item: '사유지 터 잡기', target: lot, claimStep: true,
      guide: ['촌장이 어귀 빈터를 내어 주었습니다. 화살표 쪽으로 가면 빈터입니다.'] };
  }
  const inv = I.inv || {};
  const w = inv.wood | 0, st = inv.stone | 0;
  if (w >= (cost.wood | 0) && st >= (cost.stone | 0)) {
    //   ★[T2195] 발밑 집터 미리보기가 막혔으면(서버 `lot_preview` 판정 그대로 · `I.lotBad`) 한 줄 — 한두 걸음 옮기기
    //     옮길 쪽 = 막힌 칸들의 반대쪽(서버가 준 칸 [dx, dy] 합의 반대 · 방위 낱말은 `I.words`) · 아홉 칸이 다 막혔거나 고르게 막혔으면 마을 가운데의 반대쪽 · 없으면 쪽 없이(T2195 판 임업2 — 막힌 칸 3 · 9 에서 315초)
    const lb = I.lotBad || null, hv = (I.state && I.anchor) ? I.anchor(I.state.vid) : null;
    //   ★[T2422] 옮길 쪽 = 집터가 다 드는 가장 가까운 자리(`I.lotSpot`) — 막힌 칸의 반대쪽만 말하면 빈터 밖을 가리켜 가장자리에서 맴돌았다(여름 어촌12 23분). 못 물으면(표 없음) 종전 글
    const sp = (lb && (lb.cells > 0 || lb.gate) && lot && I.words && I.lotSpot) ? I.lotSpot(lot) : null;
    if (sp) {
      const why = lb.cells > 0 ? `발밑 집터에 막힌 칸이 ${lb.cells}개 있습니다` : lb.door ? '여기에 터를 잡으면 움집 문 앞 칸이 막힙니다' : '발밑 집터가 빈터 밖으로 나갑니다';
      if (sp.none) return { stage: 'claim', item: '사유지 터 잡기', target: null, claimStep: true,
        guide: ['이 빈터에는 집터 아홉 칸이 다 비어 있는 자리가 없습니다. 마을 구성원으로 인정되면 마을 땅 안에도 터를 잡을 수 있습니다.'] };
      if (sp.far) return round(sp);
      return { stage: 'claim', item: '사유지 터 잡기', btn: 'claim', target: null, claimStep: true, spotSteps: sp.steps,
        guide: [`여기가 빈터입니다. ${why} — ${I.words(sp.x - I.me.x, sp.y - I.me.y)}으로 ${sp.steps}걸음 옮기십시오. 거기서 터 잡기 단추를 누르거나 `, K('C'), ` 키로 선 자리에 터를 잡으십시오. 나무 ${cost.wood}개와 돌 ${cost.stone}개가 듭니다.`] };
    }
    const away = !lb || !I.words ? '' : ((lb.sx || lb.sy) ? I.words(-(lb.sx || 0), -(lb.sy || 0)) : (hv && I.me ? I.words(I.me.x - hv.x, I.me.y - hv.y) : ''));
    const bad = lb ? (lb.cells > 0 ? ` 발밑 집터에 막힌 칸이 ${lb.cells}개 있습니다 — ${away ? `${away}으로 ` : ''}한두 걸음 옮기십시오.` : (lb.door ? ' 여기에 터를 잡으면 움집 문 앞 칸이 막힙니다 — 한두 걸음 옮기십시오.' : lb.gate ? ' 발밑은 마을 영토 안이라 터를 잡을 수 없습니다 — 영토 밖으로 한두 걸음 옮기십시오.' : '')) : '';
    return { stage: 'claim', item: '사유지 터 잡기', btn: 'claim', target: null, claimStep: true,
      guide: ['여기가 빈터입니다. 터 잡기 단추를 누르거나 ', K('C'), ` 키로 선 자리에 터를 잡으십시오. 나무 ${cost.wood}개와 돌 ${cost.stone}개가 듭니다.${bad}`] };
  }
  return { stage: 'claim', item: '사유지 터 잡기', target: null, claimStep: true,
    guide: [`여기가 빈터입니다. 터를 잡으려면 나무 ${cost.wood}개와 돌 ${cost.stone}개가 있어야 합니다. 지금 나무 ${w}개와 돌 ${st}개가 있습니다.`] };
}
// ★★[T2424 2026-12-28 · PM 카드] 먼 들판에서 빈터까지 걷는 길 — 서버 답(칸 물음 `lot`)의 첫 토막 { dir, n, steps } · 이어진 길이 없으면 { none } · 곧게 가도 되거나 답이 아직 없거나 묻는 둘레 밖이면 null(종전 글).
//   왜: 겨울 임업1 손님이 "빈터는 남쪽으로 242걸음"만 듣고 강 북쪽 기슭에서 60분 끝까지 섰다(보고/T2421 3절). 새 답이 오기 전에 걸은 만큼은 토막과 모두에서 뺀다.
function onbLotWay(I) { return onbLegWay(I, (I && I.reach && I.me) ? I.reach(ONB_REACH_LOT) : null); }
function onbLegWay(I, A) {   // 토막 답 하나 → { dir, n, steps } | { none } | null(종전 글)
  if (!A || A.out || A.line) return null;
  if (!A.ok) return A.shut ? { none: true, shut: true } : { none: true };
  if (!A.dir || !(A.n >= 1)) return null;
  const off = I.off || { x: 0, y: 0 }, went = Math.min(A.n - 1, Math.round(Math.hypot(I.me.x - off.x - A.x, I.me.y - off.y - A.y) / (I.wordsCell > 0 ? I.wordsCell : Infinity)));
  return { dir: A.dir, n: A.n - went, steps: Math.max(1, A.steps - went) };
}
// ★★[T2426 2026-12-28 · PM 카드] 마을로 돌아가는 길도 같은 꼴 — 칸이 마을 쪽을 말하는데 그 말대로 곧게 걸으면 물 · 바위에 막힐 때 { text, dir, steps }(where 꼴) | null(종전 글).
//   왜: 가을 어촌1 손님이 부탁받은 구리를 들고 "마을은 해 뜨는 북쪽으로 85걸음"만 듣고 마을 78걸음 앞 바위 앞에서 25분을 섰다(보고/T2423 3절).
function onbHomeSay(I, vid, noun, t) { return vid == null ? null : onbWaySay(I, ONB_REACH_HOME, String(vid), noun, t); }   // t = 그 마을 한복판(종전 목표)
function onbWaySay(I, kind, item, noun, t) {
  if (!I || !t || !I.me || !I.reach || !I.words) return null;
  const A = I.reach(kind, item), W = (A && A.item === item) ? onbLegWay(I, A) : null; if (!W) return null;
  const jo = (w, a, b) => (typeof vvJosa === 'function' ? vvJosa(w, a, b) : a);
  if (W.none) { const w0 = onbWordsWhere(I, noun, t); return w0 ? Object.assign({}, w0, { none: true, text: `지금 선 곳에서 ${noun}까지 걸어서 닿는 길을 찾지 못했습니다. ${w0.text}` }) : null; }
  if (typeof DirWord !== 'undefined') onbTurnWord(I.me, t.x - I.me.x, t.y - I.me.y, W.dir);   // ★[T2459] 이 답이 곧은 쪽 글로 넘어가도 말한 쪽에서 잇는다
  return { text: `${noun}${jo(noun, '은', '는')} 걸어서 모두 ${W.steps}걸음쯤입니다 — ${W.dir}으로 ${W.n}걸음 옮기십시오.`, dir: W.dir, steps: W.steps };
}
// ★★[T2195 2026-12-13 · PM 결정] 「사유지 터 잡기」 — 터 값(서버 정본 `cost`)에서 모자란 것 하나를 얻는 걸음(빈손에서 가까운 것 먼저 · 같으면 값 차례 = 나무 먼저).
//   걸음은 부탁 칸과 한 벌(`onbGetStep`) · 끝 줄은 "다 모이면 빈터에서 [C]". 다 있으면 · 표가 없으면 · 이을 걸음이 없으면 null(= 종전 칸).
function onbClaimFetch(I, K, cost, first) {   // ★[T2468] first = 먼저 구할 품목(없으면 종전 차례)
  if (!I || !I.toolCfg || !I.bag || !cost) return null;
  const ko = (k) => (I.itemKo ? I.itemKo(k) : String(k));
  const jo = (w, a, b) => (typeof vvJosa === 'function' ? vvJosa(w, a, b) : a);
  const ks = Object.keys(cost).filter((k) => (cost[k] | 0) > 0);
  const has = (k) => Math.floor(I.bag[k] || 0);
  const miss = ks.filter((k) => has(k) < (cost[k] | 0));
  if (!miss.length) return null;
  const tier = (k) => onbQuestTier(I, k, cost[k] | 0);
  miss.sort((a, b) => (first ? (b === first) - (a === first) : 0) || tier(a) - tier(b));
  const list = (f) => { const q = ks.map((k) => `${ko(k)} ${f(k)}개`); if (q.length < 2) return q.join(''); const last = q.pop(); return `${q.join(', ')}${jo(q[q.length - 1], '과', '와')} ${last}`; };
  const pre = `터를 잡으려면 ${list((k) => cost[k] | 0)}가 있어야 합니다. 지금 ${list(has)}가 있습니다. `;
  let nt = null;
  for (const k of miss) {
    const t = tier(k);
    const g = onbGetStep(I, K, k, t, pre, [' 다 모이면 빈터에서 ', K('C'), ' 키로 터를 잡습니다.'], { stage: 'claim', item: `터에 쓸 ${ko(k)} 모으기`, claimStep: true, cItem: k });
    if (g) {
      g.claimStep = true; g.cItem = k;
      //   ★[T2229 덧] 짐이 이미 가벼울 때 한도를 넘었으면 끝에 한 마디(주울 수 · 그 kg · 남는 자리 0) — 글만 · 규칙 0(서버 `carry` · 무게 표 읽기만)
      const C = I.carry, w = I.weights ? (+I.weights[k] || 0) : 0, m = (cost[k] | 0) - has(k);
      //   ★[T2236] 다른 터 값 재료가 이미 몫을 넘겼으면(연장 든 채 E 로 딸려 옴) 한 마디 — "돌은 5개면 됩니다(지금 41개) — 더 캐면 걸음이 느려집니다."
      const ov = ks.find((q) => q !== k && has(q) > (cost[q] | 0));
      if (ov && Array.isArray(g.guide)) { const L = ko(ov); g.guide = g.guide.concat([` ${L}${jo(L, '은', '는')} ${cost[ov] | 0}개면 됩니다(지금 ${has(ov)}개) — 더 캐면 걸음이 느려집니다.`]); }
      if (C && C.cap > 0 && C.kg > C.cap && m > 0 && Array.isArray(g.guide)) { const L = ko(k); g.guide = g.guide.concat([` 짐이 이미 ${Math.round(C.kg)} kg 로 가득합니다(가벼울 때 ${Math.round(C.cap)} kg · 남는 자리 0 kg) — ${L} ${m}개${w > 0 ? `(${Math.round(m * w)} kg)` : ''}${jo(`${m}개`, '을', '를')} 더 들면 걸음이 더 느려집니다.`]); }
      if (g.noTree) { nt = nt || g; continue; }   // ★[T2365 ㉮] 걸어서 닿는 나무가 없음 — 모자란 다른 재료 먼저
      return nt ? onbNoTreeFirst(g) : g;
    }
  }
  return nt;
}
// ★★[T2202 2026-12-13 · PM 카드 "터 잡은 손님이 화면 말만 따라 움집을 짓는가"] 「내 집 짓기」 — 터 칸 · 부탁 칸과 같은 사다리(`onbGetStep`)로 간이 움집까지 한 걸음씩.
//   ⓐ 다 지었다 → 그 집이 주는 것 한 줄(지어낸 다음 걸음 0) ⓑ 움집터를 팠다 → 그 단계에 모자란 것 하나(중간재면 도끼 → 원재료 → 제작 [K] · 원재료면 얻는 걸음) → 다 있으면 올리기(단추 · 터 누름)
//   ⓒ 아직 안 팠다 → 곡괭이(서버 간이 표 ① 의 도구 · 없으면 재료 → 제작 [K]) → 집터 아홉 칸 안에서 단추 · 건축 판 [Shift B] 의 간이 움집 터파기.
//   단계 · 재료 · 레시피 · 도구 값은 전부 서버 표(welcome `uiCfg.firstLot` · 제작 `recipes`) — 클라 수 0 · 새 문 0. 표가 모자라면 null(= 종전 칸).
//   ★순수 함수(입력 → 한 칸 · DOM 0) — 하네스(`test-t2163-body-step` ⑫)가 제품 글자 그대로 부른다.
function onbHomePlan(I, K, mine) {
  const FL = I.firstLot, ST = FL && FL.stages && FL.stages.small, RC = (FL && FL.recipes) || {};
  if (!ST || !ST.length || !I.toolCfg || !I.bag) return null;
  const ko = (k) => (I.itemKo ? I.itemKo(k) : String(k));
  const jo = (w, a, b) => (typeof vvJosa === 'function' ? vvJosa(w, a, b) : a);
  const has = (k) => Math.floor(I.bag[k] || 0);
  const R = I.recipes || {};
  const list = (o, f) => { const q = Object.keys(o).map((k) => `${ko(k)} ${f(k)}개`); if (q.length < 2) return q.join(''); const last = q.pop(); return `${q.join(', ')}${jo(q[q.length - 1], '과', '와')} ${last}`; };
  const base = { stage: 'build', item: '간이 움집 짓기', homeStep: true };
  //   모자란 원재료 하나를 얻는 걸음(빈손에서 가까운 것 먼저 — 터 칸과 같은 차례)
  const fetch = (want, pre, item) => {
    const miss = Object.keys(want).filter((k) => has(k) < want[k]).sort((a, b) => onbQuestTier(I, a, want[a]) - onbQuestTier(I, b, want[b]));
    let nt = null;   // ★[T2365 ㉮]
    for (const k of miss) { const g = onbGetStep(I, K, k, onbQuestTier(I, k, want[k]), pre, [], Object.assign({}, base, { item })); if (g) { g.homeStep = true; g.use = want; if (g.noTree) { nt = nt || g; continue; } return nt ? onbNoTreeFirst(g) : g; } }   // ★[T2229] use = 이 걸음에 쓸 몫(짐 줄이 내려놓으라 하지 않는다)
    return nt || Object.assign({}, base, { item, target: null, use: want, guide: [pre] });
  };
  //   손 도구 하나(곡괭이 · 도끼) — 가졌으면 null · 재료가 있으면 제작 [K] · 없으면 재료 걸음
  const tool = (t, why) => {
    if (onbToolHas(I, [t], false)) return null;
    const cost = (R[t] && R[t].cost) || null, L = ko(t);
    if (!cost) return null;
    const pre = `${why}${L}${jo(L, '이', '가')} 있어야 합니다. ${L}에 ${list(cost, (k) => cost[k])}가 듭니다. 지금 ${list(cost, has)}가 있습니다. `;
    if (Object.keys(cost).every((k) => has(k) >= cost[k])) return Object.assign({}, base, { item: `${L} 만들기`, target: null, use: cost, guide: [`${pre}제작 창에서 ${L}${jo(L, '을', '를')} 만드십시오. 제작 창은 `, K('K'), ' 키로 엽니다.'] });
    return fetch(cost, pre, `${L} 재료 모으기`);
  };
  if (I.myHut) {
    if (I.hutSaid) return null;   // ★[T2365 ㉰] 한 번 보였음 — 부르는 자리가 다음 할 일로
    return Object.assign({}, base, { item: '내 간이 움집', target: null, done: true,
      guide: [I.fireCfg ? '간이 움집을 다 지었습니다. 움집 안은 지붕 아래입니다.' : '간이 움집을 다 지었습니다. 움집 안 화덕은 늘 타고 있어 곁에 서면 몸이 데워지고 그 불로 요리할 수 있습니다.'] });
  }
  const site = I.mySite;
  if (site) {   //   ★6×4 움집터를 먼저 판 손님(T2202 앞 판 광산4 — 칸이 "움집 터파기"라 큰 집을 팜)도 그 터의 단계 표(`stages.big`)로 잇는다
    const SS = site.small ? ST : (FL.stages.big || null), n = site.stage | 0, st = SS && SS[n];
    if (!st) return null;
    const need = st.need || {}, keys = Object.keys(need);
    const lst = list(need, (k) => need[k]);
    //   ★★[T2488] 이 단계에 드는 것 가운데 집터 바닥에 둔 것은 가진 것으로 센다 — 두고 간 서까래를 다시 만들라고 하지 않고, 나머지를 구해 오면 거기서 주워 올린다.
    const FLR = onbHutFloor(I), tot = (k) => has(k) + Math.floor(FLR[k] || 0), laid = keys.some((k) => has(k) < need[k] && FLR[k] > 0);
    const head = `${site.small ? '간이 움집' : '움집'} ${SS.length}단계 가운데 ${n}단계를 마쳤습니다. ${st.label}에 ${lst}가 듭니다. ${laid ? '집터에 둔 것까지 ' : ''}지금 ${list(need, tot)}가 있습니다. `;
    const miss = keys.find((k) => tot(k) < need[k]);
    if (!miss && laid && site.near) {
      const off = I.off || { x: 0, y: 0 }, me = I.me || site, d = (q) => Math.hypot(q.x - me.x, q.y - me.y);
      const g = ((I.myLotFloor || {}).piles || []).filter((q) => has(q.k) < (need[q.k] || 0)).map((q) => ({ k: q.k, x: q.x + off.x, y: q.y + off.y })).sort((a, b) => d(a) - d(b))[0];
      if (g) return Object.assign({}, base, { item: '집터에 둔 재료 줍기', target: { x: g.x, y: g.y }, noun: `집터에 둔 ${ko(g.k)} 더미`, use: need, lotTake: true, guide: [`${head}집터에 둔 것을 주워 움집을 올리십시오.`] });
    }
    if (!miss) {
      return Object.assign({}, base, { item: st.label.replace(/^[①-⑳]\s*/, ''), btn: site.near ? 'hut' : undefined, target: site.near ? null : { x: site.x, y: site.y }, noun: '움집터', use: need,
        guide: [`${head}움집터 곁에서 움집 올리기 단추를 누르거나 움집터를 누르십시오.`] });
    }
    const r = RC[miss];
    if (!r) return fetch({ [miss]: need[miss] }, head, `${ko(miss)} 모으기`);
    const L = ko(miss);
    if (r.tool) { const tp = tool(r.tool, `${L}${jo(L, '을', '를')} 만들려면 `); if (tp) { tp.guide = [head].concat(tp.guide); return tp; } }
    const per = Object.values(r.to)[0] || 1, times = Math.ceil((need[miss] - tot(miss)) / per);
    const raw = {}; for (const k of Object.keys(r.from)) raw[k] = r.from[k] * times;
    if (Object.keys(raw).every((k) => has(k) >= raw[k])) {
      return Object.assign({}, base, { item: `${L} 만들기`, target: null, use: raw,
        guide: [`${head}${L}${jo(L, '을', '를')} 만들 재료가 있습니다. 제작 창에서 ${L}${jo(L, '을', '를')} 만드십시오(${times}번). 제작 창은 `, K('K'), ' 키로 엽니다.'] });
    }
    return fetch(raw, `${head}${L} ${need[miss] - tot(miss)}개를 만들려면 ${list(raw, (k) => raw[k])}가 있어야 합니다. 지금 ${list(raw, has)}가 있습니다. `, `${L} 재료 모으기`);
  }
  //   아직 안 팠다 — 곡괭이 → 집터 아홉 칸 안 → 단추 · 건축 판
  const st0 = ST[0], lot = I.myLot9 || null;
  if (st0.tool) { const tp = tool(st0.tool, `간이 움집은 ${st0.label.replace(/^[①-⑳]\s*/, '')}부터 합니다. 터를 파려면 `); if (tp) return tp; }
  if (!lot) return null;
  if (!lot.inside) return Object.assign({}, base, { item: '내 집터로 가기', target: { x: lot.x, y: lot.y }, noun: '내 집터', guide: ['곡괭이가 있습니다. 내 집터 아홉 칸 안으로 가십시오.'] });
  return Object.assign({}, base, { item: '간이 움집 터파기', btn: 'small_hut', target: null,
    guide: ['내 집터 아홉 칸 안입니다. 간이 움집 터파기 단추를 누르거나 건축 판 ', K('Shift B'), ' 에서 간이 움집 터파기를 고르고 집터 가운데를 누르십시오.'] });
}
// ══ ★★[T1341 2026-11-16 · ★재민 11-16 "스스로 집을 지을 수 있도록 유도 · 의뢰는 받아들임만 · 보상 없음"] 제 집 줄기 ═══════════════════
//   켬(서버 손잡이 `T1341_OWN_HOUSE` → 온보딩 상태의 `own` 칸)일 때만 고른다 — 아니면 null(끔 = 종전 칸 그대로).
//     ⓐ 집터 재료 모으기 — 집터 값(서버 `own.cost` = 존 정본 `CLAIM_COST.personal`)이 짐에 없으면 무엇이 몇 개 · 지금 몇 개 · 가까운 나무 · 바위(서버가 정본 술어로 고른 자리 `own.tree` · `own.rock`)
//     ⓑ 집터 잡기 — 재료가 되면 영토 밖 빈 들에서 단추 · C 키(서버 문이 영토 안 · 밖을 가른다 — 칸은 지레 판정하지 않는다)
//     ⓒ 움집 짓기 — 내 개인 사유지가 섰으면 그 터에서 건축 판(움집 터파기 · 있는 건축 흐름 그대로)
//     움집(터 · 완공)이 서면 null — 종전 차례(촌장 · 의뢰)가 선다(의뢰 칸의 글은 받아들임 · `onbNextPlan` 의 'more').
//   ★갚음 · 선물 0 — 모은 것이 곧 집이다. 새 수 0(값은 전부 서버 칸 · 짐 · 받은 사유지 · 받은 건물).
//   ★순수 함수 — `onbNextPlan` 이 부른다. 하네스(`test-t1341-own-house`)가 제품 글자 그대로 부른다.
function onbOwnPlan(I, s, K) {
  const O = s && s.own;
  if (!O || !O.cost) return null;
  const FL = I.firstLot || null;   // ★[T1392] 켬(welcome `uiCfg.firstLot`) — 첫 집터 아홉 칸 · 간이 움집 · 완공까지
  if (FL) {
    if (I.myHut) return null;                                  // ★온보딩의 끝 = 움집(간이 · 6×4) 완공 — 종전 차례(촌장 · 의뢰)가 선다
    if (I.mySite) return onbHutPlan(I, s, K, FL, O);           // 터를 팠다 — 다음 재료 · 올리기를 한 걸음씩
  } else if (I.myHome) return null;
  const off = I.off || { x: 0, y: 0 };
  const mine = (FL && I.myLot9) || I.myClaim || null;
  if (mine) {
    if (FL) return { stage: 'build', item: '간이 움집 짓기', btn: mine.inside ? 'small_hut' : undefined, target: mine.inside ? null : { x: mine.x, y: mine.y },
      guide: ['내 집터 아홉 칸이 섰습니다. 집터 가운데에서 간이 움집 터파기 단추를 누르거나 건축 판 ', K('Shift B'), ' 에서 간이 움집 터파기를 고르십시오. 곡괭이가 있어야 합니다.'] };
    return { stage: 'build', item: '움집 짓기', target: mine.inside ? null : { x: mine.x, y: mine.y },
      guide: ['내 터가 생겼습니다. 터 안에서 건축 판 ', K('Shift B'), ' 에서 움집 터파기를 고르십시오.'] };
  }
  const inv = I.inv || {};
  const w = inv.wood | 0, st = inv.stone | 0, cw = O.cost.wood | 0, cs = O.cost.stone | 0;
  if (w >= cw && st >= cs) {
    if (FL) return { stage: 'claim', item: '집터 잡기', btn: 'claim', target: null, use: { wood: cw, stone: cs },
      guide: [`재료가 다 모였습니다. 마을 영토 밖 빈 들에서 집터 잡기 단추를 누르거나 `, K('C'), ` 키로 선 자리를 가운데로 둘레 아홉 칸을 한 번에 잡으십시오. 나무 ${cw}개와 돌 ${cs}개가 듭니다. 아홉 칸 가운데 하나라도 물이나 바위나 남의 땅이면 잡히지 않습니다.`] };
    return { stage: 'claim', item: '집터 잡기', btn: 'claim', target: null, use: { wood: cw, stone: cs },
      guide: ['재료가 다 모였습니다. 마을 영토 밖 빈 들에서 집터 잡기 단추를 누르거나 ', K('C'), ' 키로 선 자리에 터를 잡으십시오. 영토 안은 그 마을이 받아들인 사람만 잡을 수 있습니다.'] };
  }
  const wood = w < cw, R = wood ? O.tree : O.rock;
  return { stage: 'gather', item: '집터 재료 모으기', noun: wood ? '나무' : '바위', use: { wood: cw, stone: cs },   // ★[T2465] 쓸 몫
    target: R ? { x: R.x + off.x, y: R.y + off.y } : null,
    guide: [`집터를 잡으려면 나무 ${cw}개와 돌 ${cs}개가 있어야 합니다. 지금 나무 ${w}개와 돌 ${st}개가 있습니다. ${wood ? '나무 곁에서 ' : '바위 곁에서 '}`, K('E'), wood ? ' 키로 나무를 베십시오.' : ' 키로 돌을 캐십시오.'] };
}
// ★[T1341] 내 개인 사유지(아무 데나 · 가장 가까운 것) · 내 움집(터 · 완공) — 클라가 이미 받은 사유지 · 건물을 읽기만 한다
function onbMyClaim(c, off, me) {
  if (!c || !c.claims || !me) return null;
  const who = (typeof myPlayerId !== 'undefined' && myPlayerId) || (typeof myUsername !== 'undefined' && myUsername) || null;
  if (!who) return null;
  let best = null, bd = Infinity;
  for (const cl of c.claims.values()) {
    if (!cl || cl.ownerPid !== who || cl.kind !== 'personal') continue;
    const x0 = cl.x + off.x, y0 = cl.y + off.y, cx = x0 + cl.w / 2, cy = y0 + cl.h / 2, d = Math.hypot(cx - me.x, cy - me.y);
    if (d < bd) { bd = d; best = { x: cx, y: cy, inside: me.x >= x0 && me.x < x0 + cl.w && me.y >= y0 && me.y < y0 + cl.h }; }
  }
  return best;
}
function onbMyHome(c) {
  if (!c || !c.buildings) return false;
  const who = (typeof myPlayerId !== 'undefined' && myPlayerId) || (typeof myUsername !== 'undefined' && myUsername) || null;
  if (!who) return false;
  for (const [bid, b] of c.buildings) if (b && (b.type === 'hut_site' || b.type === 'hut') && (((b.data && b.data.owner) || b.ownerId) === who)) { onbHomeSeen = { id: b.id != null ? b.id : bid, who }; return true; }
  //   ★[T2240 · PM] 한 번 본 제 집은 그 판 동안 기억 — 본 칸 밖으로 나가 건물이 내려져도(덩이 내림) 집 선 사람으로 남는다(어촌2 쉬어 가기 약 580초). 헐림(`building_removed`)을 받으면 `onbHomeGone` 이 내린다.
  return !!(onbHomeSeen && onbHomeSeen.who === who);
}
let onbHomeSeen = null;   // ★[T2240] 본 제 집 { id, who }
// ★[T2240] 서버가 건물을 헐었다고 알리면(덩이 내림이 아니라 `building_removed`) 그것이 기억한 제 집일 때 내린다
function onbHomeGone(id) { if (onbHomeSeen && onbHomeSeen.id != null && onbHomeSeen.id === id) onbHomeSeen = null; if (onbHutSeen && onbHutSeen.id === id) onbHutSeen = null; if (onbFireSeen && onbFireSeen.id === id) onbFireSeen = null; }
// ★[T1086] 빈터 안 제 개인 사유지(첫 칸) — 클라가 이미 받은 사유지(`claim_added` · 존 로컬)를 읽기만 한다. { x, y 절대 중심, inside } | null
function onbMyLot(c, off, me) {
  const s = onbState;
  if (!s || !s.lot || !c || !c.claims || !me) return null;
  const who = (typeof myPlayerId !== 'undefined' && myPlayerId) || (typeof myUsername !== 'undefined' && myUsername) || null;
  if (!who) return null;
  const lx = s.lot.x + off.x, ly = s.lot.y + off.y;
  for (const cl of c.claims.values()) {
    if (!cl || cl.ownerPid !== who || cl.kind !== 'personal') continue;
    const x0 = cl.x + off.x, y0 = cl.y + off.y;
    const cx = x0 + cl.w / 2, cy = y0 + cl.h / 2;
    if (Math.hypot(cx - lx, cy - ly) > s.lot.r) continue;
    return { x: cx, y: cy, inside: me.x >= x0 && me.x < x0 + cl.w && me.y >= y0 && me.y < y0 + cl.h };
  }
  return null;
}
// ★[T1086] 칸의 단추 — 이미 있는 두 길만 보낸다(채팅 `/소속` · C 키의 사유지 메시지). 누른 수는 하네스가 센다.
function onbNextPress(act, lot) {
  if (act === 'join') sendPrimary({ type: 'chat', text: '/소속' });
  else if (act === 'eat') {   // ★[T2264] 칸이 고른 성한 묶음을 먹는다(서버 `eat` + `lotDay` · `lotK` — 내려놓기와 같은 `consumeFrom` 길)
    if (!lot || !lot.item || !isFinite(+lot.lotDay)) return false;
    const m = { type: 'eat', item: lot.item, lotDay: +lot.lotDay };
    if (lot.lotK != null && isFinite(+lot.lotK)) m.lotK = +lot.lotK;
    sendPrimary(m);
  }
  else if (act === 'drop') {   // ★[T2358 ㉢] 칸이 고른 것을 바닥에 내려놓는다(가방 창의 내려놓기와 같은 쪽지)
    if (!lot || !lot.item || !(lot.n > 0)) return false;
    sendPrimary({ type: 'drop_item', item: lot.item, amount: lot.n | 0 });
    onbLotPileNote(lot, (typeof myAbsPredicted !== 'undefined' && myAbsPredicted) || null);   // ★[T2421]
    onbToolPileNote(lot, (typeof myAbsPredicted !== 'undefined' && myAbsPredicted) || null);   // ★[T2431]
    onbStashTook = null; delete onbReach[ONB_REACH_STASH];   // ★[T2411] 방금 둔 것은 다시 물어야 안다
  }
  else if (act === 'stash') {   // ★[T2411] 제가 둔 먹을 것 — 바닥도 상자도 먹을 만큼만 꺼낸다. 앞 답은 버린다(양이 바뀌었다)
    if (!lot || !lot.item) return false;
    onbLotPileTook(lot);   // ★[T2421]
    onbToolPileTook(lot);   // ★[T2431]
    if (lot.gid && lot.n > 0) sendPrimary({ type: 'pickup_item', giId: lot.gid, amount: lot.n | 0 });   // ★[T2413] 먹을 만큼만
    else if (lot.bid && lot.n > 0) sendPrimary({ type: 'chest_take', buildingId: lot.bid, item: lot.item, amount: lot.n | 0 });
    else return false;
    delete onbReach[ONB_REACH_STASH];
  }
  else if (act === 'barn') { if (!lot || lot.vid == null || !lot.item) return false; sendPrimary({ type: 'village_donate', vid: lot.vid, want: { [lot.item]: 1 } }); }   // ★[T2506] 곳간에 하나(거래소 창의 기부와 같은 쪽지)
  else if (act === 'claim') { sendPrimary({ type: 'claim', kind: 'personal' }); onbHutTry(); }   // ★[T2438]
  else if (act === 'small_hut' || act === 'hut') {   // ★[T1392] 간이 움집 터파기(선 자리 = 집터 가운데) · 올리기(내 움집터) — 있는 두 메시지 그대로
    const c = (typeof conns !== 'undefined' && typeof primaryZoneId !== 'undefined') ? conns.get(primaryZoneId) : null;
    const off = { x: (c && c.meta && c.meta.worldOffsetX) || 0, y: (c && c.meta && c.meta.worldOffsetY) || 0 };
    const me = (typeof myAbsPredicted !== 'undefined' && myAbsPredicted) ? myAbsPredicted : null;
    if (act === 'small_hut') { if (!me) return false; sendPrimaryAt({ type: 'hut_start', kind: 'small', atX: me.x, atY: me.y }); }
    else { const site = onbMySite(c, off, me); if (!site) return false; sendPrimary({ type: 'hut_advance', buildingId: site.id }); }
  }
  else return false;
  return true;
}
// ══ ★★[T1392 · ★재민 11-19 "온보딩의 끝 = 간이 움집 완공"] 터를 판 뒤 — 「지금 할 일」이 기둥 → 서까래 → 이엉 → 올리기를 한 걸음씩 잇는다 ═══════
//   단계 표 · 레시피는 서버 표(welcome `uiCfg.firstLot.stages` · `.recipes` = `hut-stages.js` 를 옮긴 꼴)에서만 읽는다(클라 상수 0 · 새 수 0).
//   한 걸음: ⓐ 그 단계 재료가 다 있으면 → 움집터에서 올리기(단추 · 터 누르기) ⓑ 모자란 것이 중간재(기둥 · 서까래 · 이엉)면 → 도구(도끼 — 다음 막힘 사다리 `onbToolPlan` 그대로)
//   → 원자재가 한 번 만들 만큼 있으면 제작 창 → 아니면 원자재 모으기(나무 = 나무 곁 · 풀 = 갈대 곁 — 자리는 서버 칸 `own.tree` · `own.reed`) ⓒ 원자재(결속 풀)면 곧바로 모으기.
//   ★순수 함수(입력 → 한 칸 · DOM 0) — 하네스가 제품 글자 그대로 부른다.
function onbHutPlan(I, s, K, FL, O) {
  const site = I.mySite, ST = (FL.stages && (site.small ? FL.stages.small : FL.stages.big)) || null;
  const st = ST && ST[site.stage | 0];
  if (!st) return null;
  const off = I.off || { x: 0, y: 0 }, bag = I.bag || {}, R = FL.recipes || {};
  const ko = (k) => (I.itemKo ? I.itemKo(k) : String(k));
  const jo = (w, a, b) => (typeof vvJosa === 'function' ? vvJosa(w, a, b) : a);
  const need = st.need || {}, keys = Object.keys(need);
  const has = (k) => Math.floor(bag[k] || 0);
  const lst = keys.map((k) => `${ko(k)} ${has(k)}/${need[k]}`).join(' · ');
  const where = site.near ? null : { x: site.x, y: site.y };
  const miss = keys.find((k) => has(k) < need[k]);
  if (!miss) {
    return { stage: 'site', item: st.label.replace(/^[①-⑳]\s*/, ''), btn: site.near ? 'hut' : undefined, target: where, use: need,   // ★[T2465]
      guide: [`${st.label}에 쓸 재료가 다 모였습니다(${lst}). 움집터 곁에서 단추를 누르거나 움집터를 누르십시오.`] };
  }
  const gather = (item, want) => {
    const tgt = item === 'wood' ? O.tree : (item === 'fiber' ? O.reed : (item === 'stone' ? O.rock : null));
    const noun = item === 'wood' ? '나무' : (item === 'fiber' ? '갈대' : (item === 'stone' ? '바위' : ''));
    const act = item === 'wood' ? ' 키로 나무를 베십시오.' : (item === 'fiber' ? ' 키로 풀을 뜯으십시오.' : ' 키로 돌을 캐십시오.');
    return { stage: 'gather', item: `${ko(item)} 모으기`, noun, want: { [item]: has(item) + want }, use: Object.assign({}, need, { [item]: has(item) + want }), target: tgt ? { x: tgt.x + off.x, y: tgt.y + off.y } : null,
      guide: [`${st.label}에 ${lst}가 듭니다. ${ko(item)} ${want}개가 더 있어야 합니다(지금 ${has(item)}개). ${noun ? `${noun} 곁에서 ` : ''}`, K('E'), act] };
  };
  const r = R[miss];
  if (!r) return gather(miss, need[miss] - has(miss));
  if (r.tool && !onbToolHas(I, [r.tool], false)) {   // 도구 막힘 — 다음 막힘 사다리 그대로(도끼 → 만들기 → 재료)
    const tp = (I.toolCfg && typeof onbToolPlan === 'function') ? onbToolPlan(Object.assign({}, I, { need: { tool: r.tool } })) : null;
    if (tp) return tp;
  }
  const per = Object.values(r.to)[0] || 1, short = need[miss] - has(miss), times = Math.ceil(short / per);
  const rawMiss = Object.keys(r.from).find((k) => has(k) < r.from[k]);
  if (!rawMiss) {
    const L = ko(miss);
    return { stage: 'craft', item: `${L} 만들기`, target: null, step: { do: 'craft', what: miss },
      guide: [`${st.label}에 ${lst}가 듭니다. ${L}${jo(L, '을', '를')} 만들 재료가 있습니다. 제작 창에서 ${L}${jo(L, '을', '를')} 만드십시오(${times}번). 제작 창은 `, K('K'), ' 키로 엽니다.'] };
  }
  return gather(rawMiss, r.from[rawMiss] * times - has(rawMiss));
}
// ★[T1392] 내 움집터(아직 안 다 지은 것) · 다 지은 움집 · 첫 집터 아홉 칸의 가운데 — 받은 건물 · 사유지를 읽기만 한다
//   ⚠클라는 켜진 청크의 건물만 든다 — 재료를 구하러 멀리 가면 내 움집터가 목록에서 빠진다(잃은 게 아니다). 그때 칸이 "집터로" 로 되돌아가지 않게
//     마지막으로 본 내 움집터를 기억한다(자리 · 단계 — 단계는 터 곁에서만 오르니 멀리서 낡지 않는다). 다 지은 움집을 보면 기억을 지운다(`onbMyHut`).
let onbSiteMem = null;
function onbMySite(c, off, me) {
  if (!c || !c.buildings) return null;
  const who = (typeof myPlayerId !== 'undefined' && myPlayerId) || (typeof myUsername !== 'undefined' && myUsername) || null;
  if (!who) return null;
  for (const b of c.buildings.values()) {
    if (!b || b.type !== 'hut_site' || ((b.data && b.data.owner) || b.ownerId) !== who) continue;
    const x = b.x + off.x, y = b.y + off.y;
    onbSiteMem = { id: b.id, stage: (b.data && b.data.stage) | 0, small: !!(b.data && b.data.small), x, y, who };
    return { id: b.id, stage: onbSiteMem.stage, small: onbSiteMem.small, x, y, near: !!me && Math.hypot(me.x - x, me.y - y) <= 100 };
  }
  const M = onbSiteMem;
  if (M && M.who === who && me && Math.hypot(me.x - M.x, me.y - M.y) > 160) return { id: M.id, stage: M.stage, small: M.small, x: M.x, y: M.y, near: false };   // 멀리 있다 — 기억(곁이면 보여야 한다 · 안 보이면 없어진 것)
  return null;
}
function onbMyHut(c) {
  if (!c || !c.buildings) return false;
  const who = (typeof myPlayerId !== 'undefined' && myPlayerId) || (typeof myUsername !== 'undefined' && myUsername) || null;
  if (!who) return false;
  for (const [bid, b] of c.buildings) if (b && b.type === 'hut' && (((b.data && b.data.owner) || b.ownerId) === who)) { onbSiteMem = null; onbHutSeen = { id: b.id != null ? b.id : bid, who }; return true; }
  return !!(onbHutSeen && onbHutSeen.who === who);
}
//   ★[T2365 ㉰] 켜진 청크의 건물만 들어와, 다음 할 일로 멀리 가면 다 지은 움집이 목록에서 빠져 칸이 "간이 움집 터파기"로 되돌아간다 — 제 집(`onbHomeSeen` T2240)과 같은 꼴로 이 판 동안 기억하고 헐리면(`building_removed`) 내린다.
let onbHutSeen = null;   // 본 제 움집(다 지은 것) { id, who }
// ★★[T2365 ㉰ 2026-12-24 · PM 카드] 「간이 움집을 다 지었습니다」는 한 번 — 처음 선 때부터 30초 뒤 다음 할 일(몸 · 부탁 차례 그대로)로. 종전엔 다음 걸음이 없어 가을 광산4 가 4.8분씩 섰다(보고/T2358 3절).
//   새로 들어와도 다시 안 서게 사람마다 이 브라우저에 적는다(저장이 막히면 이 판에서만 기억).
const ONB_HUT_SAY_MS = 30000, ONB_HUT_KEY = 'onb_hut_said';   // 30초 = PM 카드
let onbHutAt = 0;   // 그 글이 처음 선 때(이 판)
function onbHutWho() { return String((typeof myPlayerId !== 'undefined' && myPlayerId) || (typeof myUsername !== 'undefined' && myUsername) || ''); }
function onbHutSaid(myHut) {
  if (!myHut) return false;
  if (onbHutAt) {
    if (Date.now() - onbHutAt < ONB_HUT_SAY_MS) return false;   // [T1310 클라 시계] 글이 선 길이만(화면 안)
    try { if (localStorage.getItem(ONB_HUT_KEY) !== onbHutWho()) localStorage.setItem(ONB_HUT_KEY, onbHutWho()); } catch (e) {}
    return true;
  }
  try { return !!onbHutWho() && localStorage.getItem(ONB_HUT_KEY) === onbHutWho(); } catch (e) { return false; }
}
function onbHutNote(p) { if (p && p.homeStep && p.done && !onbHutAt) onbHutAt = Date.now(); }   // [T1310 클라 시계] 글이 처음 선 때(30초 간격만)
function onbMyLot9(c, off, me) {
  if (!c || !c.claims || !me) return null;
  const who = (typeof myPlayerId !== 'undefined' && myPlayerId) || (typeof myUsername !== 'undefined' && myUsername) || null;
  if (!who) return null;
  const set = new Set(), cells = [];
  for (const cl of c.claims.values()) {
    if (!cl || cl.ownerPid !== who || cl.kind !== 'personal' || (cl.state || 'active') === 'free') continue;
    const k = Math.floor(cl.x / 32) + ',' + Math.floor(cl.y / 32); set.add(k); cells.push([Math.floor(cl.x / 32), Math.floor(cl.y / 32)]);
  }
  //   가운데 = 둘레 여덟이 다 내 칸인 칸(첫 집터의 가운데) — 없으면 null
  for (const [x, y] of cells) {
    let all = true; for (let dy = -1; dy <= 1 && all; dy++) for (let dx = -1; dx <= 1; dx++) if (!set.has((x + dx) + ',' + (y + dy))) { all = false; break; }
    if (!all) continue;
    const ax = x * 32 + 16 + off.x, ay = y * 32 + 16 + off.y;
    return { x: ax, y: ay, cell: [x, y], inside: me.x - ax >= -48 && me.x - ax < 48 && me.y - ay >= -48 && me.y - ay < 48 };   // ★[T2445] 서버의 칸 셈(내림)과 같게 — 남 · 동쪽 금 위(48 px)는 옆 칸이라 서버가 터파기를 거절한다(봄 어촌1 판 269번 · 15분)
    //   집터 아홉 칸 안 어디서든(서버가 선 칸을 품는 내 3×3 을 찾는다) — 가운데 한 칸만이면 단추가 깜빡였다(봇 판 농촌1-2)
  }
  return null;
}
// ══ ★★[T1120 2026-11-03] 다음 막힘 — 서버가 도구 · 재료가 모자라 거절한 일을 「지금 할 일」이 잇는다(촌장 문 밖에서도) ═══════════
//   ★왜 [카드 T1120 · 보고/T1093] 첫 30분 실기 막힘 셋 중 둘이 돌이었다 — 곡괭이(나무 3 · 돌 5)에 드는 바위를 도구 문(T1065)이 막는데
//     급조 돌괭이 길을 몰라 6분을 걸었고, 세 막힘 자리 모두 이 칸은 "마을로 들어가기"였다(촌장 문 밖 사람에게 돌 · 곡괭이 말이 없다).
//   ★규약 넷:
//     ① 보이는 것 = 일어난 것 — 서버가 거절하며 실어 보낸 칸(`notice.need` — {verb} 도구 문 · {tool} 가질 도구 · {craft} 만들 것)만 잇는다.
//        그 사람이 무엇을 하려는지 칸이 지레짐작하지 않는다(목표를 지어내지 않는다 · 거절이 없으면 종전 칸 그대로).
//     ② 사다리는 표에서 — 도구 문 표(welcome `uiCfg.nextTool` = 서버 `T1065_NEED` 를 옮긴 꼴) · 레시피(`recipes`) · 이름(`itemKo`) · 동사(`resourceVerbs`).
//        모자란 재료가 또 도구 문에 걸리면(곡괭이 → 돌 → 채석 → 조잡한 돌괭이) 한 칸 더 내려간다. 새 수 0 — 글자의 수는 레시피 · 짐에서만.
//     ③ 풀리면 내려놓는다 — 그 일이 이제 되면(손에 맞는 도구 · 가진 도구 · 만든 것) 그 막힘을 지우고 그 앞 막힘 · 종전 단계(T1064 · T1086)로 돌아간다.
//     ④ 손잡이 `T1120_NEXT_TOOL`(서버 env → welcome `uiCfg.nextTool` · 켬 기본 후보 · `=0` 이면 칸이 없다 = 이 갈래가 안 선다 = 종전 칸).
//   ★순수 함수(입력 → 한 칸 · DOM 0) — `onbNextPlan` 이 부른다. 하네스(`test-t1120-next-tool`)가 제품 글자 그대로 부른다. 조사는 `vvJosa`(52-v · 문장 틀용 정본).
// 알림의 `need` 하나를 쌓는다 — 같은 막힘은 맨 끝으로 옮긴다(칸 꼴은 서버가 내는 것뿐이라 저절로 몇 가지로 묶인다)
// ★[T2236 · PM land1157] 아래 칸 함수 몸(`onbNeedNote` ~ 단계 고르기)에는 수 글자를 0 · 1 만 둔다(`test-t1120-next-tool` ⑦) — T2236 이 쓰는 수는 여기 이름으로(값 무변)
const ONB_HELD_REACH = 48;   // 서버 `GATHER_RANGE` 와 같은 닿는 거리(T2208 물가 칸이 쓰는 값)
const ONB_MINE_QUIET_MS = 2500, ONB_MINE_LONG_MS = 8000, ONB_MINE_MIN = 2;   // [T1310 클라 시계] 캔 것 알림 묶음 박자(조용한 틈 · 오래 누름) · 알림을 내는 가장 작은 개수
function onbNeedNote(need, kind) {
  if (!need || typeof need !== 'object' || !(typeof uiCfg !== 'undefined' && uiCfg && uiCfg.nextTool)) return false;
  const key = JSON.stringify(need), had = onbNeeds.some((n) => JSON.stringify(n) === key);
  //   ★[T2337] 줍기 갈래의 말(거절 아님)은 아직 안 풀린 막힘 위에 안 올라선다 — 맨 밑으로(이미 있으면 그 자리). 종전엔 돌도끼 자갈을 주우러 바위 곁 [E] 를 누르면
  //     "돌괭이가 있어야"가 맨 위로 올라 그 자갈을 돌괭이에 쓰고, 돌괭이를 든 채 또 자갈을 주우러 가 돌만 캤다(여름 임업1 돌괭이 넷 · 돌 188개)
  if (kind === 'gather') { if (!had) onbNeeds.unshift(need); }
  else { onbNeeds = onbNeeds.filter((n) => JSON.stringify(n) !== key); onbNeeds.push(need); }
  if (kind === 'gather') onbNeedSoft.add(key); else onbNeedSoft.delete(key);   // ★[T2138] 줍기 갈래의 "왜 안 캐지나"(거절 아님) — 불 걸음 뒤로
  return true;
}
const onbNeedSoft = new Set();
// 안 풀린 맨 끝 막힘 — 풀린 것(한 칸도 못 고르는 것)은 내려놓고 그 앞 막힘을 본다
function onbNeedPick(I) {
  while (onbNeeds.length) {
    const n = onbNeeds[onbNeeds.length - 1];
    if (onbToolStep(I, n, null, null)) return n;
    onbNeeds.pop();
  }
  return null;
}
// 그 도구를 가졌나 · 손에 들었나(깨진 것 0) — 서버 `hasTool`(가진 것) · `_t1065Gate`(손에 든 것)와 같은 뜻
function onbToolHas(I, ok, inHand) {
  return (I.tools || []).some((t) => t && t.d > 0 && ok.indexOf(t.type) >= 0 && (!inHand || t.id === I.held));
}
// 사다리 한 칸 — 목표 하나({verb} 도구 문 · {tool} 가질 도구 · {craft, by?} 만들 것 — by = 그 도구 문의 급조 도구) →
//   { do: equip | craft | fetch | gather, what, verb, make, res, from } | null(풀렸다 · 말할 길이 없다)
//   seen = 지나온 도구 문 — 같은 문이 또 나오면 멈춘다(표가 돌아도 끝난다)
function onbToolStep(I, goal, from, seen) {
  const T = (I && I.toolCfg) || null;
  if (!T || !goal) return null;
  const V = T.verbs || {}, R = I.recipes || {}, bag = I.bag || {};
  if (goal.craft) {
    if (!R[goal.craft]) return null;
    if (!goal.by && onbToolHas(I, [goal.craft], false)) return null;   // 만들었다
    const cost = R[goal.craft].cost || {};
    const miss = Object.keys(cost).filter((k) => (bag[k] || 0) < cost[k]);
    const by = goal.by || null;
    if (!miss.length) return { do: 'craft', what: goal.craft, verb: by, from };
    const m = miss[0], w = (T.via || {})[m];
    if (w && V[w.verb]) {   // 모자란 재료가 도구 문에 걸린다(돌 → 채석) — 그 문부터
      const sub = onbToolStep(I, { verb: w.verb }, { craft: goal.craft, need: m }, seen);
      if (sub) return sub;
      return { do: 'gather', what: m, verb: w.verb, res: w.res, make: goal.craft, from };
    }
    return { do: 'fetch', what: m, make: goal.craft, verb: by, from };
  }
  if (goal.verb) {
    const v = V[goal.verb];
    if (!v || (seen && seen.indexOf(goal.verb) >= 0)) return null;
    if (onbToolHas(I, v.ok, true) || (v.slot && I.slotted && I.slotted(v.slot))) return null;   // 손에 맞는 것을 들었다 — 풀렸다
    const own = (I.tools || []).find((t) => t && t.d > 0 && v.ok.indexOf(t.type) >= 0);
    if (own) return { do: 'equip', what: own.type, verb: goal.verb, from };
    return onbToolStep(I, { craft: v.make, by: goal.verb }, from, (seen || []).concat([goal.verb]));
  }
  if (goal.tool) {
    if (onbToolHas(I, [goal.tool], false)) return null;   // 가졌다(움집 터파기 · 시공은 가지면 된다)
    return onbToolStep(I, { craft: goal.tool }, from, seen);
  }
  return null;
}
// ★[T2138 → T2173 한 몸] 모자란 재료 가운데 보이는 맨손 출처가 가장 가까운 것 → { item, res, at } | { …, land } | { …, cut: true } | 첫 재료(안 보임 · at null) | null
function onbBareWhere(I, items) {
  const T = (I && I.toolCfg) || {};
  const worse = (a, b) => ((!!a.land - !!b.land) || (!!a.cut - !!b.cut) || (a.d - b.d)) > 0;   // ★[T2146] 땅 밖 · 곧게 닿음 → 땅 밖 · 물 건너 → 마을 땅 안(남의 마을 땅에서 거두면 원한 — 재민 판정 89 · 11-28) · 같으면 가까운 것
  let best = null, first = null;
  for (const it of items) {
    const src = (T.bare || {})[it] || [];
    if (!src.length) continue;
    //   ★[T2334] 산딸기 철 밖(`I.winterOff` — welcome `uiCfg.berryMo` · 오늘 달)엔 덤불이 풀을 안 준다 — 보이는 출처가 없을 때 내는 첫 출처를 덤불 대신 갈대 물가로(끔 · 철 안 = 종전)
    const reedOnly = !!(I.winterOff && it === ONB_REED_ITEM);
    if (!first) first = reedOnly ? { item: it, res: 'reed', at: null, reed: true } : { item: it, res: src[0], at: null };
    const at = I.nearRes ? I.nearRes(src, it === 'twig' ? ONB_TWIG_RES : undefined) : null;   // ★[T2316] 잔가지는 철 밖이어도 잔가지를 주는 덤불(`bsTwig` — 서버 끔 기본 손잡이 켬만 실림)도 출처
    if (at && (!best || worse(best.at, at))) best = { item: it, res: at.type || src[0], at };   // 곧게 닿는 것이 먼저 · ★[T2146] 마을 땅 안 것은 맨 뒤
    //   ★[T2212 · PM 결정] 풀(섬유)은 갈대 물가도 출처 — 서버가 맨손 E 로 갈대를 베는 자리(`onbReedNear` · `WaterE.resFirst` 거짓)를 같은 차례로 견준다(갈대는 한 번에 풀 1 · 덤불은 세 번에 1)
    if (it === ONB_REED_ITEM && I.nearReed) { const rd = I.nearReed(); if (rd && (!best || worse(best.at, rd))) best = { item: it, res: 'reed', at: rd, reed: true }; }
  }
  if (best && best.at.land) best = Object.assign({}, best, { land: best.at.land, at: null });
  else if (best && best.at.cut) best = Object.assign({}, best, { cut: (!best.reed && I.resRound && I.resRound([best.res])) || true, at: null });   // ★[T2471] 돌아가면 닿나 — { dir, steps } | true(종전 글)
  return best || first;
}
// ★★[T2334 · PM 카드] 산딸기 철 밖 풀 출처 글 조각 — 갈대 물가가 보이는 자리에 없을 때(도구 칸 · 부탁 칸 · 불 걸음 · 제 먹을 것 낚싯대 재료가 같이 부름) → 글 조각 셋 | null(철 안 · 끔 · 갈대 아님 · 보임 = 종전 글)
//   자리 = 서버 칸 물음 `reed`(T2262 · 철 밖 먼 찾기 T2317 — 낚시 사다리와 같은 물음) 답의 쪽 · 걸음 · 답의 끝 칸이면 "여기가" · 답이 없으면 종전 "둘레에 보이는 …"(지어내지 않음).
function onbReedFar(I, K, s) {
  if (!I || !I.winterOff || !s || !s.reed || s.at) return null;
  const L = I.itemKo ? I.itemKo(s.item) : String(s.item), jo = (w, a, b) => (typeof vvJosa === 'function' ? vvJosa(w, a, b) : a);
  const A = I.reach ? I.reach(ONB_REACH_REED) : null, head = `${L}${jo(L, '은', '는')} 물가 갈대에서 얻습니다. `;
  if (A && A.ok && A.here) return [`${head}여기가 갈대 물가입니다. `, K('E'), ONB_REED_ACT];
  return [`${head}${onbReachTxt(I, ONB_REACH_REED, ONB_REED_NOUN) || onbLookTxt(I, ONB_REED_NOUN, s.cut, s.land)} 물가에 서서 `, K('E'), ONB_REED_ACT];
}
// ★★[T2358 ㉡ · PM 카드] 도구 재료 잔가지도 낚싯대 재료 잔가지(`onbFishLadder`)와 같은 서버 칸 물음(`twig` — 그 칸에 서면 E 가 잔가지를 주는 가장 가까운 자리 · 땅 + 벽을 센 길)으로 말한다.
//     뿌리(보고/T2353 §5): 겨울 어촌1 은 보이는 덤불이 물 건너뿐이라 돌괭이 잔가지 칸이 「곧게 걸어 닿지 않습니다. 조금 걸어 보십시오」로 4.0분 섰다.
//     보이는 출처가 곧게 닿으면(at) · 다 마을 땅 안이면(land) · 답이 없으면 null(종전 글).
function onbTwigFar(I, K, s) {
  if (!I || !I.reach || !s || s.at || s.land || s.item !== ONB_REACH_TWIG) return null;
  const A = I.reach(ONB_REACH_TWIG); if (!A || !A.ok) return null;
  const L = I.itemKo ? I.itemKo(s.item) : String(s.item), act = ` 키로 ${L}${typeof vvJosa === 'function' ? vvJosa(L, '을', '를') : '을'} 주우십시오.`;
  if (A.here) return ['여기서 ', K('E'), act];
  const t = onbReachTxt(I, ONB_REACH_TWIG, `${L} 자리`);
  return t ? [`${t} 거기서 `, K('E'), act] : null;
}
// ★★[T2365 ㉮ · PM 카드] 나무 — 곧게 닿는 나무가 안 보이면 서버가 답한 걸어서 닿는 나무의 쪽 · 걸음(`onbLookTxt`). 서버가 "없다"고 답했으면(둘레 밖 `out` 은 모름) 그렇게 말하고 다음 할 일로:
//     부탁 = 나무가 안 드는 다음 부탁(`onbQuestNext`) · 터 값 · 집 짓기 = 모자란 다른 재료 먼저 · 불 피우기 = 그 뒤 차례. 그것도 없으면 이 말만.
//     뿌리(보고/T2358 3절): 「곡괭이를 만들려면 나무 3개 … 물이나 바위 건너 … 조금 걸어 보십시오」 가을 어촌1 3.1 · 광산4 3.0 · 겨울 어촌1 2.9분.
const ONB_NO_TREE = '이 둘레에는 걸어서 닿는 나무가 없습니다.';
//   나무가 드는 걸음인데 곧게 닿는 나무도 서버 답도 없나 — 도끼를 만들고 드는 걸음보다 먼저 가른다(뒤에 가르면 "돌도끼 들기 → 없음 → 돌괭이 들기 → 돌도끼 들기"로 맴돈다)
function onbNoTreeFor(I, res) { if (res !== ONB_REACH_TREE || !I.nearRes) return false; const a = I.nearRes([res]); return !(a && !a.cut && !a.land) && onbTreeNone(I); }
function onbTreeNone(I) { const A = (I && I.reach) ? I.reach(ONB_REACH_TREE) : null; return !!(A && !A.ok && !A.out && !A.was); }
function onbNoTreeFirst(p) { if (p && Array.isArray(p.guide)) p.guide = [`${ONB_NO_TREE} `].concat(p.guide); return p; }
//   ★[T2146] 보이는 것이 다 마을 땅 안이면 지어내지 않고 땅 밖으로(방위 = 그 마을 가운데의 반대쪽 · 방위 낱말은 T1204 표 · 없으면 방위 없이)
function onbLookTxt(I, noun, cut, land, res) {
  const jo = (w, a, b) => (typeof vvJosa === 'function' ? vvJosa(w, a, b) : a);
  if (res === ONB_REACH_TREE) {   // ★[T2365 ㉮] 나무도 — 끝 칸이면 "바로 곁" · 없다고 왔으면 없다고
    const A = I.reach ? I.reach(ONB_REACH_TREE) : null;
    if (A && A.ok && A.here) return `${noun}${jo(noun, '이', '가')} 바로 곁에 있습니다.`;
    const tt = onbReachTxt(I, ONB_REACH_TREE, noun); if (tt) return tt;
    if (onbTreeNone(I)) return ONB_NO_TREE;
    const wt = onbTreeWasTxt(I, A); if (wt) return wt;
  }
  const rt = res === ONB_REACH_ROCK ? onbReachTxt(I, 'rock', noun) : null;   // ★[T2262] 바위 — 서버가 걸어서 닿는 쪽 · 걸음을 답했으면 그 말(없으면 종전 셋)
  if (rt) return rt;
  //   ★[T2499] 걸어서 닿는 것을 하나도 모르면 걸어서 닿는 안 가 본 곳 하나를 정해 그리로(`onbScout`) — 나무 · 바위는 서버가 없다고 답한 뒤에만(답이 오는 중이면 종전 글)
  if (cut === true && res && I.resRound) cut = I.resRound([res]) || true;
  const kind = noun === '바위' ? ONB_REACH_ROCK : noun === '나무' ? ONB_REACH_TREE : res, far = kind === ONB_REACH_ROCK || kind === ONB_REACH_TREE ? I.reach && I.reach(kind) : null;
  const sc = !land && !(cut && cut.dir) && I.scout && noun !== ONB_REED_NOUN && (far ? !far.ok : !I.reach || (kind !== ONB_REACH_ROCK && kind !== ONB_REACH_TREE)) ? I.scout() : null;
  if (sc) return `${cut ? `보이는 ${noun}${jo(noun, '은', '는')} 물이나 바위 건너에 있어 걸어서 닿지 않습니다.` : `둘레에 보이는 ${noun}${jo(noun, '이', '가')} 없습니다.`} 걸어서 닿는 안 가 본 곳은 ${sc.dir}으로 돌아 ${sc.steps}걸음입니다. 그리로 가서 둘러보십시오.`;
  const awayTxt = (L) => { const d = onbAwayWord(I, L); return d ? `${d}으로 ` : ''; };
  return land ? `보이는 ${noun}${jo(noun, '은', '는')} 마을 땅 안에 있습니다. 마을 땅 밖으로 ${awayTxt(land)}조금 걸어 보십시오.`
    : (cut && cut.dir) ? `걸어서 닿는 ${noun}${jo(noun, '은', '는')} ${cut.dir}으로 돌아 ${cut.steps}걸음입니다.`   // ★[T2471] 화면이 아는 땅에서 찾은 돌아가는 길
    : cut ? `보이는 ${noun}${jo(noun, '은', '는')} 물이나 바위 건너에 있어 곧게 걸어 닿지 않습니다. 조금 걸어 보십시오.`
    : `둘레에 보이는 ${noun}${jo(noun, '이', '가')} 없습니다. 조금 걸어 보십시오.`;
}
// ★★[T2262] 서버 칸 물음 답(`reach_hint` — 땅 + 벽을 센 길 찾기 · 걸어서 닿는 가장 가까운 것)의 한 문장 — "걸어서 닿는 ○은 △으로 (돌아 )n걸음입니다."
//   쪽 = 서버가 정본 `dirWord` 로 낸 낱말(곧게 못 가면 곧게 걸을 수 있는 길 첫 마디 쪽 · 돌아감) · 걸음 = 그 길 걸음. 답이 없거나 없다고 왔으면 null(칸은 종전 글).
function onbReachTxt(I, kind, noun) {
  const A = (I && I.reach) ? (kind === ONB_REACH_COOK ? onbCookAns(I) : I.reach(kind)) : null;
  if (!A || !A.ok || !A.dir || !(A.steps >= 1)) return null;
  const jo = (w, a, b) => (typeof vvJosa === 'function' ? vvJosa(w, a, b) : a);
  return `걸어서 닿는 ${noun}${jo(noun, '은', '는')} ${A.dir}으로 ${A.around ? '돌아 ' : ''}${A.steps}걸음입니다.`;
}
// ★★[T2400 ① 2026-12-26 · PM 카드] 물 답은 받은 자리에 묶인 걸음 수다 — 열 걸음(`wordsNear` · "바로 앞" 문턱)보다 멀어졌으면 그 물(답의 `gx` · `gy`)까지 다시 센다.
//     뿌리(보고/T2392 3-2): 물가에서 들은 "50걸음"을 200걸음 떨어진 쉼터에서 그대로 말했다. 돌아가는 몫(길 걸음 − 곧은 걸음)은 그대로 두고 곧은 걸음만 바꾼다. 쪽도 지금 자리에서.
function onbWaterTxt(I) {
  const A = I.reach ? I.reach('water') : null, me = I.me, off = I.off || { x: 0, y: 0 }, cell = I.wordsCell > 0 ? I.wordsCell : 0;
  const said = (a) => onbReachTxt({ reach: () => a }, 'water', '마실 물');
  if (!A || !A.ok || !me || !I.words || !cell || !Number.isFinite(A.gx) || !Number.isFinite(A.gy) || !Number.isFinite(A.x) || !Number.isFinite(A.y)) return said(A);
  const mx = me.x - off.x, my = me.y - off.y;
  if (Math.hypot(mx - A.x, my - A.y) / cell <= (I.wordsNear | 0)) return said(A);
  const more = Math.max(0, A.steps - Math.hypot(A.gx - A.x, A.gy - A.y) / cell), steps = Math.max(1, Math.round(Math.hypot(A.gx - mx, A.gy - my) / cell + more));
  return said(Object.assign({}, A, { steps, dir: I.words(A.gx - mx, A.gy - my) }));
}
// 한 칸의 글자 — { stage: 'tool', item, guide, target: null, step } | null. 문장 틀은 서버 거절 문장(T1065 · `doCraft`)의 꼴 그대로.
function onbToolPlan(I) {
  const T = (I && I.toolCfg) || null;
  if (!T || !I.need) return null;
  const st = onbToolStep(I, I.need, null, null);
  if (!st) return null;
  const tb = onbToolBack(I, st); if (tb) return tb;   // ★[T2431] 앞서 내려놓은 재료가 새로 구하는 것보다 빠르면 그것부터
  const V = T.verbs || {}, R = I.recipes || {}, bag = I.bag || {};
  const ko = (k) => (I.itemKo ? I.itemKo(k) : String(k));
  const jo = (w, a, b) => (typeof vvJosa === 'function' ? vvJosa(w, a, b) : a);
  const K = (k) => ({ k });
  const costOf = (key) => (R[key] && R[key].cost) || {};
  const list = (key, f) => Object.keys(costOf(key)).map((k) => `${ko(k)} ${f(k)}개`).join(', ');
  const need = (key) => list(key, (k) => costOf(key)[k]);
  const have = (key) => `지금 ${list(key, (k) => Math.floor(bag[k] || 0))}가 있습니다.`;
  const verbOf = (key) => st.verb || Object.keys(V).find((k) => V[k].make === key) || null;
  // 앞 막힘 한 줄 — 이 칸이 무엇에 드는 것인가(곡괭이에 돌이 듭니다)
  const up = (st.from && st.from.craft && st.from.need) ? `${ko(st.from.craft)}에 ${ko(st.from.need)}${jo(ko(st.from.need), '이', '가')} 듭니다. ` : '';
  const step = { do: st.do, what: st.what, verb: st.verb || null, make: st.make || null, res: st.res || null };
  if (st.from && st.from.craft) step.from = st.from.craft;   // ★[T2430] 이 도구로 얻을 재료가 들어갈 것(곡괭이) — 그 재료도 남길 몫
  const out = (item, guide) => ({ stage: 'tool', item, guide, target: null, step });
  if (st.do === 'equip') {
    const L = ko(st.what), v = V[st.verb] || {};
    return out(`${L} 손에 들기`, [`${up}${L}${jo(L, '을', '를')} 손에 들어야 ${v.act} 수 있습니다. 가방에서 골라 손에 드십시오. 가방은 `, K('I'), ' 키로 엽니다.']);
  }
  if (st.do === 'craft') {
    const L = ko(st.what), vk = verbOf(st.what), v = vk ? V[vk] : null;
    return out(`${L} 만들기`, [`${up}${v ? `${L}${jo(L, '이', '가')} 있어야 ${v.act} 수 있습니다. ` : ''}재료가 다 있습니다. 제작 창에서 ${L}${jo(L, '을', '를')} 만드십시오. 제작 창은 `, K('K'), ' 키로 엽니다.']);
  }
  if (st.do === 'fetch') {
    const L = ko(st.make), vk = verbOf(st.make), v = vk ? V[vk] : null;
    const head = v ? `${L}${jo(L, '이', '가')} 있어야 ${v.act} 수 있습니다. ${need(st.make)}로 제작 창에서 만들 수 있습니다.${v.hint ? ` ${v.hint}` : ''} `
      : `${L}${jo(L, '을', '를')} 만들려면 ${need(st.make)}가 있어야 합니다. `;
    const o = out(`${L} 만들기`, [`${up}${head}${have(st.make)}`]);
    //   ★[T2173] 재료 칸에 "어디서" 한 줄(T2138 불 걸음의 그 줄 · 맨손 출처 = welcome `nextTool.bare`) — 임업2 손님이 "자갈 0개"에서 3.8분(T2167)
    //     그 도구 문에 이미 "어디서" 말(`hint` — 채석 "자갈은 바위 곁에서 맨손으로")이 있으면 글은 안 붙이고(같은 말 두 번 0) 목표(쪽 + 걸음)만 단다(T2173 판 임업2 · 돌괭이 칸 171초).
    const rc = costOf(st.make), miss = Object.keys(rc).filter((k) => Math.floor(bag[k] || 0) < rc[k]), s = onbBareWhere(I, miss);
    if (s && s.reed && s.at) { o.guide = o.guide.concat([` ${onbReedTxt(ko(s.item), jo)}`, K('E'), ONB_REED_ACT]); o.target = { x: s.at.x, y: s.at.y }; o.noun = ONB_REED_NOUN; }   // ★[T2212] 풀 = 갈대 물가
    else if (onbReedFar(I, K, s)) { const g = onbReedFar(I, K, s); o.guide = o.guide.concat([' ' + g[0]], g.slice(1)); o.noun = ONB_REED_NOUN; }   // ★[T2334] 철 밖 — 안 보이는 갈대 물가
    else if (onbTwigFar(I, K, s)) { const g = onbTwigFar(I, K, s); o.guide = o.guide.concat([' ' + g[0]], g.slice(1)); o.reach = ONB_REACH_TWIG; }   // ★[T2358 ㉡] 곧게 안 닿는 잔가지 — 서버가 답한 걸어서 닿는 자리
    else if (s) {
      const noun = s.reed ? ONB_REED_NOUN : ko(s.res);
      //   ★[T2188] hint 가 말하는 재료(자갈)일 때만 글을 뺀다 — 풀 · 잔가지가 모자라면 어디서 줄을 단다(T2188 판 광산4 · 임업2 돌괭이 칸 210 ~ 316초 · 풀 0)
      //   ★[T2337] 손에 든 연장이 그 자연물을 캐면 [E] 줄 대신 손 비우기부터 — 종전 글은 "[E] 키로 얻습니다"가 앞이고 [0] 이 맨 끝이라 앞만 따르면 돌괭이가 부러질 때까지 돌만 들어왔다
      const hh = s.at ? onbHeldHit(I, s, K) : null;   // ★[T2236] 연장을 든 채면 E 가 곁의 바위 · 나무를 캔다(서버 고르기 그대로)
      if (hh) o.guide = o.guide.concat(hh);
      else if (!(v && v.hint && v.hint.indexOf(ko(s.item)) >= 0)) o.guide = o.guide.concat([` ${ko(s.item)}${jo(ko(s.item), '은', '는')} ${noun} 곁에서 `, K('E'), ` 키로 얻습니다.${s.at ? '' : ' ' + onbLookTxt(I, noun, s.cut, s.land, s.res)}`]);
      //   ★[T2188] hint 재료라도 그 자연물이 보이면 누를 키는 단다(hint 에는 키가 없어 "바위가 바로 앞입니다"에서 멈춤 · T2188 판 광산4 돌 부탁 칸 296초)
      else if (s.at) o.guide = o.guide.concat([' ', K('E'), ' 키로 줍습니다.']);
      //   ★[T2202] hint 재료인데 그 자연물이 안 보이면 걸으라는 한 줄(hint 는 "어디서"만 말해 칸이 멈춤 · T2202 앞 판 어촌1 돌괭이 칸 1,400초 · 자갈 2/3)
      else if (I.nearRes) o.guide = o.guide.concat([' ' + onbLookTxt(I, noun, s.cut, s.land, s.res)]);   // 본 칸을 읽을 수 있을 때만(입력에 없으면 종전 글)
      if (s.at) { o.target = { x: s.at.x, y: s.at.y }; o.noun = noun; const pa = onbPickOf(I, s); if (pa) o.pickAim = pa; }   // ★[T2463]
    }
    return o;
  }
  const L = ko(st.make), v = V[st.verb] || {}, rk = ko(st.res);
  const word = (I.resVerb && I.resVerb[st.res]) || null;
  return out(word ? `${rk} ${word}` : `${ko(st.what)} 모으기`,
    [`${up}${L}${jo(L, '을', '를')} 만들려면 ${need(st.make)}가 있어야 합니다. ${have(st.make)} ${rk} 곁에서 `, K('E'), ` 키로 ${v.act} 수 있습니다.`]);
}
// ══ ★★[T2236 2026-12-14 · PM 카드] 연장을 든 채 E — 「지금 할 일」이 맨손 줍기(바위 곁 자갈 · 덤불 곁 잔가지)를 부를 때 =====
//   서버 E(`tryGather` → `_t2208Pick`)는 손에 맞는 도구가 있으면 닿는 바위 · 나무를 먼저 캔다(줍기는 자연물이 없을 때만) — 규칙 · 고르기는 그대로.
//   줍기(바위 곁 자갈)는 지목할 길이 없다(`gather` 의 `resId` 는 자연물만) → 글만(★[T2460] 덤불처럼 캐서 얻는 것은 이제 지목한다):
//   손에 든 도구가 이 출처(또는 닿는 거리 안 그 종류)를 캐면 "들고 누르면 ○○를 캐 △△가 들어옵니다 · 먼저 [0] 키로 손을 비우십시오"(★[T2337] [E] 줄 대신 이 줄만).
//   도구가 무엇을 캐나 = welcome `nextTool` 의 `via`(재료 → { 일 · 자연물 }) × `verbs[일].ok`(손에 맞는 도구) — 서버 표 그대로(클라 상수 0).
//   ★★[T2463 2026-12-30 · PM 카드] 서버가 줍기 지목을 받으면(welcome `nextTool.pick` — 품목 → 그 자연물에서 닿는 px) 자갈 칸도 그것을 지목해 보낸다(`onbAimPick` → `gather{pick}`) — 도끼를 든 채여도 줍는다.
//     그래서 "먼저 [0] 키로 손을 비우십시오"를 뺀다. 그 말이 떴다 안 떴다 한 까닭(여름 임업1 10.7분): 손님에게 가장 가까운 나무 한 그루가 그 바위에서 48 px 안인지로 정해, 나무가 베이거나 몇 걸음 옮기면 답이 바뀌었다.
//     손잡이 끔(`T2463_PICK_AIM=0`) = 칸 없음 = 종전 글 · 종전 [E].
function onbPickOf(I, s) {   // 맨손 줍기 출처 s → { item, res, r } | null — r 은 서버 거리보다 한 칸 안쪽(화면 자리와 서버 자리의 틈)
  const r = (((I && I.toolCfg) || {}).pick || {})[s && s.item];
  return (r > 0 && s.at && !s.reed) ? { item: s.item, res: s.res, r: r - (I.wordsCell || 0) } : null;
}
function onbHeldHit(I, s, K) {
  if (onbPickOf(I, s)) return null;   // ★[T2463]
  const T = (I && I.toolCfg) || null;
  if (!T || !s || s.reed || !I.held || !Array.isArray(I.tools)) return null;
  const inst = I.tools.find((t) => t && t.id === I.held);
  if (!inst) return null;
  const V = T.verbs || {}, via = T.via || {};
  if (!Object.values(via).some((r) => r && r.res === s.res)) return null;   // ★[T2460] 덤불처럼 그것을 캐서 얻는 것은 [E] 가 바로 그것을 집는다(`onbAimPick`) — 손을 비울 까닭이 없다
  const ko = (k) => (I.itemKo ? I.itemKo(k) : String(k));
  const jo = (w, a, b) => (typeof vvJosa === 'function' ? vvJosa(w, a, b) : a);
  for (const k of Object.keys(via)) {
    const r = via[k] || {}, v = V[r.verb] || {};
    if (!r.res || (v.ok || []).indexOf(inst.type) < 0) continue;
    let hit = r.res === s.res;
    if (!hit && s.at && I.nearRes) { const n = I.nearRes([r.res]); hit = !!(n && Math.hypot(n.x - s.at.x, n.y - s.at.y) <= ONB_HELD_REACH); }
    if (!hit) continue;
    const tk = ko(inst.type), rk = ko(r.res), mk = ko(k), ik = ko(s.item), w = I.weights && I.weights[k];
    return [` ${ik}${jo(ik, '은', '는')} ${ko(s.res)} 곁에서 맨손으로 줍습니다. 먼저 `, K('0'), ` 키로 손을 비우십시오. 손에 ${tk}${jo(tk, '을', '를')} 든 채 `, K('E'), `를 누르면 ${rk}${jo(rk, '을', '를')} 캐 ${mk}${jo(mk, '이', '가')} 들어옵니다${w ? `(한 개 ${w} kg)` : ''}.`];
  }
  return null;
}
// ══ ★★[T2236] 연장으로 한 번에 여러 개 캤을 때 한 줄 알림 — "돌 6개를 캤습니다(짐 +24 kg)." =====
//   인벤 스냅샷(서버 `inventory` 그대로)이 올 때마다 늘어난 몫 가운데 손에 든 도구가 캐는 재료(`nextTool.via` × `ok`)만 모은다.
//   E 를 누르고 있는 동안(채집 반복 `__eRepeat`)만 · 2.5초 조용하면(또는 8초마다) 한 줄 · 2개 이상일 때만(한 개씩은 종전 그대로 말 없음).
//   이 걸음 몫(`onbStepUse` · 도구 칸이면 그 레시피)을 넘기면 "이 걸음에는 n개면 됩니다 — 더 캐면 걸음이 느려집니다" · 걸음에 안 드는데 짐이 한도를 넘으면 "지금 걸음에는 ○○이 들지 않습니다 — 더 캐면 …".
let _onbMine = null;
function onbMinedNote(prev, next) {
  try {
    if (!prev || !next || typeof equipped === 'undefined' || !equipped || !window.__eRepeat) return;
    const T = (typeof uiCfg !== 'undefined' && uiCfg && uiCfg.nextTool) || null;
    const inst = (typeof toolItems !== 'undefined' && Array.isArray(toolItems)) ? toolItems.find((t) => t && t.id === equipped) : null;
    if (!T || !inst) return;
    const via = T.via || {}, V = T.verbs || {};
    for (const k of Object.keys(via)) {
      const v = V[(via[k] || {}).verb] || {};
      if ((v.ok || []).indexOf(inst.type) < 0) continue;
      const dn = Math.floor(next[k] || 0) - Math.floor(prev[k] || 0);
      if (dn <= 0) continue;
      const M = _onbMine || (_onbMine = { got: {}, t0: Date.now(), timer: null });   // [T1310 클라 시계] 알림 묶음 박자(화면 안 · 서버 값 아님)
      M.got[k] = (M.got[k] || 0) + dn;
    }
    if (!_onbMine) return;
    if (_onbMine.timer) clearTimeout(_onbMine.timer);
    if (Date.now() - _onbMine.t0 >= ONB_MINE_LONG_MS) onbMinedFlush();   // [T1310 클라 시계] 오래 누르면 8초마다
    else _onbMine.timer = setTimeout(onbMinedFlush, ONB_MINE_QUIET_MS);
  } catch (e) {}
}
function onbMinedLine(I, p, got) {   // 순수 — { 품목: 수 } → 한 줄 | ''(하네스가 부른다)
  const ko = (k) => (I && I.itemKo ? I.itemKo(k) : String(k));
  const jo = (w, a, b) => (typeof vvJosa === 'function' ? vvJosa(w, a, b) : a);
  const W = (I && I.weights) || {}, bag = (I && I.bag) || {}, C = I && I.carry;
  const ks = Object.keys(got || {}).filter((k) => got[k] > 0);
  if (!ks.length || ks.reduce((a, k) => a + got[k], 0) < ONB_MINE_MIN) return '';
  const kg = ks.reduce((a, k) => a + got[k] * (+W[k] || 0), 0);
  const head = ks.map((k) => `${ko(k)} ${got[k]}개`).join(' · ');
  let line = `${head}를 캤습니다${kg > 0 ? `(짐 +${Math.round(kg)} kg)` : ''}.`;
  let use = (typeof onbStepUse === 'function') ? onbStepUse(I, p) : null;
  if (!use && p && p.step && p.step.make && I.recipes && I.recipes[p.step.make]) use = I.recipes[p.step.make].cost || null;
  const k0 = ks[0], L = ko(k0);
  if (use && use[k0] > 0) { if (Math.floor(bag[k0] || 0) > use[k0]) line += ` 이 걸음에는 ${L} ${use[k0]}개면 됩니다 — 더 캐면 걸음이 느려집니다.`; }
  else if (C && C.cap > 0 && C.kg > C.cap) line += ` 지금 걸음에는 ${L}${jo(L, '이', '가')} 들지 않습니다 — 더 캐면 걸음이 느려집니다.`;
  return line;
}
function onbMinedFlush() {
  const M = _onbMine; _onbMine = null;
  if (!M) return;
  if (M.timer) clearTimeout(M.timer);
  try {
    let I = null, p = null;
    try { I = onbNextInputs(); p = onbNextPlan(I); } catch (e) {}
    const t = onbMinedLine(I || { itemKo: (k) => (typeof itemKo === 'function' ? itemKo(k) : String(k)) }, p, M.got);
    if (t && typeof showNotice === 'function') showNotice(t);
  } catch (e) {}
}
// ══ ★★[T2138 2026-12-12 · PM 결정 · T2135 "화면 말만 따르는 빈손 손님은 불을 못 피운다"] 급한 일이 없을 때(쉬어 가기) — 불 하나를 피우는 걸음 ═══════
//   가진 것에 맞춰 한 칸씩: 내 모닥불이 섰다 → (불 창 켬 `uiCfg.fire` 이면) 꺼졌으면 다시 붙이기 · 아니면 땔감 넣기 / 안 켬이면 불 곁에 머물기
//   → 모닥불 값(건축 레시피 `_buildType: 'campfire'` 정본)이 다 있다 → [J] → 모자란 재료가 도구 문에 걸렸다(통나무 → 벌목 · welcome `nextTool.via`)
//   → 도구 사다리(`onbToolPlan` 그대로 · 돌도끼 재료 · 제작 [K] · 손에 들기) — 재료 칸에는 "어디서" 한 줄(맨손 줍기 출처 = welcome `nextTool.bare` · 서버 정본에서 뽑은 표)
//   → 도구를 들었다 → 가장 가까운 보이는 나무 곁 [E]. 자리 · 방위 · 걸음은 보이는 자연물(`I.nearRes`)만 — 안 보이면 "둘레에 보이지 않습니다. 조금 걸어 보십시오."(지어낸 쪽 0).
//   ★순수 함수(입력 → 한 칸 · DOM 0) · 새 문턱 0 · 클라 표 0 — 하네스(`test-t2138-fire-steps`)가 제품 글자 그대로 부른다.
// ★★[T2487 2026-12-31 · PM 카드] 쓸 데가 정해진 몫 { 품목: 수 } — 이웃 부탁 · 제 부탁에 낼 것 · 터 값 · 지금 짓는 단계에 쓸 것. 불 칸은 이것을 뺀 나무만 센다.
//     뿌리(보고/T2484 4절 ㉰): 이웃에 낼 나무 15개를 다 모은 지 2분 만에 그 가운데 3개로 모닥불을 피우게 해, 닿고도 모자라 다시 모았다.
//   다 모은 몫만 지킨다 — 아직 모으는 중이면 불에 쓰고 마저 모으는 편이 같은 수고다. 추위가 급하거나 허기가 `ONB_HOLD_LOW` 밑이면 종전대로 쓴다({}). 서버에 새로 묻지 않는다.
function onbFireHold(I) {
  const B = (I && I.bodyNeed) || {}, bag = (I && I.bag) || {}, out = {};
  if (!I || !I.state || I.noHold || (B.cold | 0) >= ONB_BODY_STEP || (B.hunger | 0) >= ONB_BODY_DRAIN || I.hunger < ONB_HOLD_LOW) return out;
  const add = (o) => { for (const k of Object.keys(o || {})) if (o[k] > 0) out[k] = Math.max(out[k] || 0, Math.ceil(o[k])); };
  add(onbTripHold(I)); add(onbLotHold(I));
  const q = onbNextPlan0(Object.assign({}, I, { bodyNeed: null, mealGo: false, mealUp: false, noHold: true, reach: null }));
  if (q) add(onbStepUse(I, q));
  for (const k of Object.keys(out)) if (Math.floor(+bag[k] || 0) < out[k]) delete out[k];
  return out;
}
function onbFireMore(I, k) {   // 불에 쓸 k 를 더 얻을 수 있나 — 든 연장이 있고 곧게 닿는 것이 보이거나, 받아 둔 답에 걸어서 닿는 나무가 있을 때
  const T = I.toolCfg || {}, w = (T.via || {})[k], v = w && (T.verbs || {})[w.verb];
  if (!v || !I.nearRes || !onbToolHas(I, v.ok || [], false)) return false;
  const at = I.nearRes([w.res]), A = (at && !at.cut && !at.land) ? { ok: true } : (w.res === ONB_REACH_TREE && I.reach) ? I.reach(ONB_REACH_TREE) : null;
  return !!(A && A.ok);
}
function onbFirePlan(I, K) {
  const T = (I && I.toolCfg) || null;
  if (!T || !I.bag) return null;
  const bag = I.bag || {}, V = T.verbs || {};
  const ko = (k) => (I.itemKo ? I.itemKo(k) : String(k));
  const jo = (w, a, b) => (typeof vvJosa === 'function' ? vvJosa(w, a, b) : a);
  const F = I.myFire || null, hold = F ? {} : onbFireHold(I);   // ★[T2487] 낼 몫 · 쓸 몫을 뺀 것만 센다
  const own = (k) => Math.floor(bag[k] || 0), has = (k) => own(k) - (hold[k] || 0);
  if (F) {
    const tgt = { x: F.x, y: F.y };
    if (!I.fireCfg) return { stage: 'fire', item: '불 곁에서 밤 나기', noun: '내 모닥불', target: tgt, fireStay: true, guide: ['모닥불을 피웠습니다. 추운 밤에는 불 곁에 머무르십시오.'] };
    const feed = (I.fireCfg.items || []).map(ko).join(' · ');
    if (F.lit === false) return { stage: 'fire', item: '모닥불 다시 붙이기', noun: '내 모닥불', target: tgt, guide: [`모닥불이 꺼졌습니다. 모닥불을 눌러 땔감 넣기를 고르면 다시 붙습니다.${feed ? ` ${feed} 같은 타는 것을 넣습니다.` : ''}`] };
    const h = (+F.hrs || 0).toFixed(1);   // 불 창 줄(46-h-verbs)과 같은 자리 수
    return { stage: 'fire', item: '밤에 땔감 넣기', noun: '내 모닥불', target: tgt,
      guide: [`모닥불이 꺼질 때까지 약 ${h}시간 남았습니다. 꺼지기 전에 모닥불을 눌러 땔감 넣기를 고르십시오.${feed ? ` ${feed} 같은 타는 것을 넣습니다.` : ''}`] };
  }
  const BR = I.bldRecipes || {};
  const ck = Object.keys(BR).find((k) => BR[k] && BR[k]._buildType === 'campfire');
  if (!ck) return null;
  const cost = {}; for (const k of Object.keys(BR[ck])) if (k[0] !== '_' && k !== 'label' && typeof BR[ck][k] === 'number') cost[k] = BR[ck][k];
  const costTxt = Object.keys(cost).map((k) => `${ko(k)} ${cost[k]}개`).join(', ');
  for (const k of Object.keys(cost)) if (hold[k] && has(k) < cost[k] && !onbFireMore(I, k)) hold[k] = 0;   // 더 구할 데를 모르면 종전대로 쓴다(굶고 기다리지 않게)
  const nowTxt = (k) => (hold[k] ? `지금 ${ko(k)} ${own(k)}개${own(k) > hold[k] ? ` 가운데 ${hold[k]}개` : ''}는 쓸 데가 따로 있습니다. ` : `지금 ${ko(k)} ${has(k)}개가 있습니다. `), use = {}; for (const k of Object.keys(cost)) use[k] = cost[k] + (hold[k] || 0);
  const lack = Object.keys(cost).filter((k) => has(k) < cost[k]);
  const full = (!lack.length && I.fireSpot) ? I.fireSpot(I.me) : null, go = full && (full.leg || full.out || (full.x != null ? full : null)), mv = (go && I.words) ? I.words(go.x - I.me.x, go.y - I.me.y) : '';   // ★[T2445] 선 칸이 찼음
  //   ★★[T2492 2027-01-01 · PM 카드] 불에 쓸 나무를 다 갖춘 걸음도 쓸 몫(낼 몫 + 불 몫)을 싣고, 짐 덜기 앞에 선다(`fireReady` · `onbPayPack`).
  //     뿌리(겨울 광산4 51 ~ 53분 · 보고/T2491 6절): 모으는 칸은 몫을 실었는데 놓는 칸은 안 실었다. 나무가 차서 놓는 칸이 서는 순간 「무거운 짐 내려놓기」가 낼 몫만 남기고 불 몫을 버리게 해, 또 베러 갔다(일곱 번 · 1분 반).
  if (full) return { stage: 'fire', item: '모닥불 피우기', target: null, put: true, full: true, fireReady: true, use,
    guide: [`모닥불에 들 ${costTxt}가 있습니다. 지금 선 칸은 ${full.why} 모닥불을 놓을 수 없습니다 — ${mv ? `${mv}으로 ${go.steps}걸음 옮기십시오${full.leg ? `(빈 땅까지 걸어서 모두 ${full.steps}걸음)` : full.out ? '(가까이에는 빈 땅이 없어 마을 밖까지입니다)' : ''}` : '건물에서 몇 걸음 떨어진 빈 땅으로 옮기십시오'}. 거기서 `, K('J'), ' 키를 누르면 모닥불을 놓습니다.'] };
  if (!lack.length) return { stage: 'fire', item: '모닥불 피우기', target: null, put: true, fireReady: true, use,
    guide: [`모닥불에 들 ${costTxt}가 있습니다. 불을 놓을 자리에 서서 `, K('J'), ' 키를 누르면 모닥불을 놓습니다. 추운 밤에는 불 곁이 따뜻합니다.'] };
  const m = lack[0], w = (T.via || {})[m];
  const where = (items) => onbBareWhere(I, items);   // ★[T2173] 도구 칸(`onbToolPlan` 재료 칸)과 한 몸
  const lookTxt = (noun, cut, land, res) => onbLookTxt(I, noun, cut, land, res);
  if (w && V[w.verb]) {
    const none = onbNoTreeFor(I, w.res), tp = none ? null : onbToolPlan(Object.assign({}, I, { need: { verb: w.verb } }));   // ★[T2365 ㉮]
    const pre = `모닥불에 ${costTxt}가 듭니다. ${nowTxt(m)}`;
    if (tp) {
      tp.guide = [pre].concat(tp.guide);   // ★[T2173] 재료 칸의 "어디서" 한 줄은 이제 `onbToolPlan` 이 단다(같은 글자 · 같은 목표)
      if (hold[m]) { tp.holdMore = true; if (!tp.use) tp.use = use; }   // ★[T2492] 도끼를 드는 사이에도 낼 몫 · 불 몫을 지킨다
      return tp;
    }
    const v = V[w.verb], noun = ko(w.res), at0 = I.nearRes ? I.nearRes([w.res]) : null, at = (at0 && !at0.cut && !at0.land) ? at0 : null;
    return { stage: 'fire', item: `${ko(m)} 모으기`, noun, target: at ? { x: at.x, y: at.y } : null, ...(hold[m] ? { use, holdMore: true } : {}), ...(none ? { noTree: true } : {}),
      guide: [pre, `${noun} 곁에서 `, K('E'), ` 키로 ${v.act} 수 있습니다.${at ? '' : ' ' + lookTxt(noun, !!(at0 && at0.cut), at0 && at0.land, w.res)}`] };
  }
  const s = where([m]);   // 도구 문이 없는 재료(문 끔 등) — 맨손 출처로
  if (!s) return null;
  const rf = onbReedFar(I, K, s);   // ★[T2334] 철 밖 풀
  if (rf) return { stage: 'fire', item: `${ko(m)} 모으기`, noun: ONB_REED_NOUN, target: null, guide: [`모닥불에 ${costTxt}가 듭니다. ${nowTxt(m)}${rf[0]}`].concat(rf.slice(1)) };
  const noun = ko(s.res);
  return { stage: 'fire', item: `${ko(m)} 모으기`, noun, target: s.at ? { x: s.at.x, y: s.at.y } : null,
    guide: [`모닥불에 ${costTxt}가 듭니다. ${nowTxt(m)}${ko(m)}${jo(ko(m), '은', '는')} ${noun} 곁에서 `, K('E'), ` 키로 얻습니다.${s.at ? '' : ' ' + lookTxt(noun, s.cut, s.land, s.res)}`] };
}
// ══ ★★[T2163 2026-12-13 · PM 결정 · S4 T2155 "칸은 어느 갈증에도 물을 말하지 않는다"] 몸이 급하면 칸 맨 위 걸음 — 물 · 먹을 것 ══════════
//   낌새 = 서버가 매겨 보낸 몸 상태 단계(`myBody.moodles` · 서버 `body.js` `STAGE_AT` · 히스테리시스 서버 몫) 2단계 이상 — 깎임(T2118)은 3단계(`extremeAt` = `STAGE_AT[축][2]`)라
//   2단계 = 깎임 한 단계 앞의 있는 단계(새 문턱 0). 무들 칸이 셋까지라(서버 `SHOW_MAX`) 목마름이 칸에서 밀려도 깎는 축(`t2118Draining`)이면 선다.
//   목마름 · 배고픔이 함께 서면 단계가 높은 것 · 같으면 목마름. 풀리면(2단계 밑) null — 종전 차례 그대로(몸 멀쩡한 손님의 칸 글자 무변).
//   물 = 본 칸(안개 `_seenChunks`) 가운데 가장 가까운 마실 물(민물 · 개울 · 우물 — 바다 아님 · `I.water()` = `onbWaterNear`) ·
//     물 바로 옆(서버 `_waterVerb` 와 같은 네 칸)이면 E 글 · 본 물이 없으면 "물가를 찾으십시오"(나루터 도착이면 꼬리).
//   먹을 것 = 가방(서버 표 `foodEffects` 의 허기 — 하나 먹어 +1 이상) → 본 자연물 가운데 그것을 주는 것(welcome `nextTool.bare` · 남의 땅 밖 · 곧게 닿는 것부터 — T2146 · T2158 `onbNearRes`)
//     → 게시판 부탁의 갚을 것이 먹을 것(클라가 받은 판 `boardPaneData` 에 있을 때만) → "둘레에 보이지 않습니다".
//   ★순수 함수(입력 → 한 칸 · DOM 0) — `onbNextPlan` 이 맨 먼저 부른다. 하네스(`test-t2163-body-step`)가 제품 글자 그대로 부른다.
const onbDrinkHere = (K) => ({ stage: 'drink', item: '물 마시기', body: 'thirst', target: null, where: null, sip: true,
  guide: ['목이 마릅니다. 물가에서 ', K('E'), '를 누르면 마실 수 있습니다.'] });
function onbBodyPlan(I, K) {
  const B = I && I.bodyNeed;
  if (!B) return null;
  const th = B.thirst | 0, hu = B.hunger | 0, co = B.cold | 0;   // ★[T2173] 추위(서버 무들 단계 · 새 문턱 0)
  const sick = onbSickRest(I);   // ★[T2264 · PM] 배탈 + 체력 절반 밑이면 먹기 · 낚기 앞에 쉬기(목마름 · 추위 걸음은 그 앞 그대로) · 체력이 넉넉하면 걸음은 안 바뀌고 주의 한 줄(`onbSickNote`)
  const sip = !!I.sipping && th >= 1 && th < ONB_BODY_STEP && hu < ONB_BODY_STEP && co < ONB_BODY_STEP && !sick;   // ★[T2400] 물가에서 마시던 중 — 목마름 무들이 다 가실 때까지(`onbSipNote`)
  let off = null;   // ★[T2399 덧 · PM] 개울 칸 위에 선 1단계 — 서버 [E]가 네 이웃만 봐서 안 마신다. 옆 칸(`onbWaterNear` step)으로 한 걸음
  if (sip) { const W = I.water ? I.water() : null; if (W && W.adj && W.e !== false) return onbDrinkHere(K); if (W && W.adj && W.step) off = W.step; }
  if (!off && th < ONB_BODY_STEP && hu < ONB_BODY_STEP && co < ONB_BODY_STEP && !sick) return null;
  const ko = (k) => (I.itemKo ? I.itemKo(k) : String(k));
  const jo = (w, a, b) => (typeof vvJosa === 'function' ? vvJosa(w, a, b) : a);
  const at = (noun, t) => {   // 방위 · 걸음 한 문장(T1204 켬) · 끔이면 화살이 가리킨다
    let w = I.words ? onbWordsWhere(I, noun, t) : null;
    //   ★[T2167] 바로 앞(T1204 "바로 앞" 문턱 안)이어도 쪽 + 걸음을 늘 말한다 — 밤에 열 걸음 떨어진 개울이 어둠 속인데 "바로 앞"뿐이었다(T2163 그림 광산4)
    if (w && !w.dir && I.me && w.steps > 0) { const d = I.words(t.x - I.me.x, t.y - I.me.y); w = { text: `${noun}${jo(noun, '이', '가')} 바로 앞, ${d}으로 ${w.steps}걸음입니다.`, dir: d, steps: w.steps }; }
    return { where: w, txt: w ? `${w.text} ` : `${noun}${jo(noun, '은', '는')} 화살표 쪽에 있습니다. ` };
  };
  if (off) { const t = { x: off.x, y: off.y }, a = at('물가', t);
    return { stage: 'drink', item: '물 마시기', body: 'thirst', noun: '물가', target: t, where: a.where, sip: true,
      guide: [`목이 마릅니다. ${a.txt}물 바로 옆에 서서 `, K('E'), '를 누르면 마실 수 있습니다.'] }; }
  if (th >= ONB_BODY_STEP && th >= hu && th >= co) {
    const W = I.water ? I.water() : null;
    if (W && W.adj) return onbDrinkHere(K);
    const cw = (W && W.cut) ? onbWaterTxt(I) : null;   // ★[T2365 덧] 가장 가까운 본 물이 절벽 너머 — 서버가 답한 걸어서 닿는 물이 있으면 그 말(가을 광산4: 나무 길 끝 골짜기에서 절벽 너머 9걸음 물만 24분 가리켜 목마름 0)
    const RW = (W && W.x != null && W.cut && I.reach) ? I.reach('water') : null, was = (cw || !I.waterWas || (W && W.x != null && !(RW && !RW.ok))) ? null : I.waterWas();   // ★[T2400] 아까 마신 물가 — 본 물이 둘레에 없거나(또는 절벽 너머뿐이고 서버 답이 "없음") 때만
    if (W && W.x != null && !cw && !was) {
      const noun = W.kind === 'stream' ? '개울' : (W.kind === 'well' ? '우물' : '마실 물');
      const t = { x: W.x, y: W.y }, a = at(noun, t);
      return { stage: 'drink', item: '물 마시기', body: 'thirst', noun, target: t, where: a.where,
        guide: [`목이 마릅니다. ${a.txt}물 바로 옆에 서서 `, K('E'), '를 누르면 마실 수 있습니다.'] };
    }
    const rw = cw || onbWaterTxt(I);   // ★[T2262] 본 물이 없으면 서버가 답한 걸어서 닿는 민물(쪽 · 걸음) — 없으면 종전 글
    if (rw) return { stage: 'drink', item: '물 찾기', body: 'thirst', target: null, where: null, reach: 'water',
      guide: [`목이 마릅니다. ${rw} 물 바로 옆에 서서 `, K('E'), '를 누르면 마실 수 있습니다.'] };
    if (was) { const noun = was.drank ? '아까 마신 물가' : '둘러본 곳 가운데 걸어서 닿는 마실 물', t = { x: was.x, y: was.y }, a = at(noun, t);   // ★[T2400]
      return { stage: 'drink', item: was.drank ? '아까 마신 물가로 가기' : '물 찾기', body: 'thirst', noun, target: t, where: a.where, waterWas: true,
        guide: [`목이 마릅니다. ${a.txt}물 바로 옆에 서서 `, K('E'), '를 누르면 마실 수 있습니다.'] }; }
    const dock = !!(I.arrive && I.arrive.kind === 'dock' && I.state && I.arrive.vid === I.state.vid);
    return { stage: 'drink', item: '물 찾기', body: 'thirst', target: null, where: null,
      guide: [`목이 마릅니다. 둘레에 본 마실 물이 없습니다. 물가를 찾으십시오${dock ? ' — 나루터는 물가에 있습니다' : ''}.`] };
  }
  if (co >= ONB_BODY_STEP && co >= hu) return onbColdPlan(I, K, at);   // ★[T2173] 추위 — 겹치면 단계 높은 것 · 같으면 목마름 → 추위 → 배고픔
  if (sick && hu < ONB_BODY_DRAIN) return { stage: 'sick', item: '배탈 — 쉬기', body: 'sick', target: null, where: null,   // ★[T2254] 배고픔이 체력을 깎는 단계(서버 깎임 단계)면 성한 것 먹기가 앞
    guide: ['배탈이 났고 체력이 절반 아래입니다. 나을 때까지 쉬십시오. 시든 묶음은 먹으면 배탈이 납니다.'] };
  if (th < ONB_BODY_STEP && hu < ONB_BODY_STEP && co < ONB_BODY_STEP) return null;
  const FX = I.foodFx || {}, bag = I.bag || {};
  const eat = (k) => !!(FX[k] && Math.round(+FX[k].hunger || 0) >= 1);   // 하나 먹어 허기가 오르는 것(서버 먹음 알림 "허기 +n" 과 같은 반올림 — 약초는 +0 · T2163 판 농촌22)
  const inBag = Object.keys(bag).filter((k) => (bag[k] || 0) >= 1 && eat(k) && onbFresh(I, k));   // ★[T2254 · PM] 성한 것만(다음에 먹힐 로트가 시듦 · 상함이면 뺌)
  const bad = Object.keys(bag).filter((k) => (bag[k] || 0) >= 1 && eat(k) && !onbFresh(I, k)).sort();
  const warn = bad.length ? (() => { const b = ko(bad[0]); return `가방의 ${b}${jo(b, '은', '는')} 시들어 먹으면 배탈이 납니다. `; })() : '';
  const wn = (p) => { if (warn && p && p.guide) p.guide = [warn].concat(p.guide); return p; };   // 성한 것이 없을 때 — 구하는 걸음 앞에 한 줄
  if (inBag.length) {
    inBag.sort((p, q) => (((+FX[q].hpDelta || 0) >= 0) - ((+FX[p].hpDelta || 0) >= 0)) || (onbFreshF(I, q) - onbFreshF(I, p)) || ((+FX[q].hunger || 0) - (+FX[p].hunger || 0)) || (p < q ? -1 : 1));   // 해 없는 것 · ★[T2254] 더 싱싱한 것 · 배가 더 차는 것 먼저
    const n = ko(inBag[0]), L = onbFreshLot(I, inBag[0]);
    //   ★[T2264 · PM] 묶음이 있으면 칸 단추가 그 성한 묶음을 먹는다(서버 `eat` 의 `lotDay` · `lotK`) · 시든 묶음이 섞였으면 글 한 줄(버리라고는 안 시킴)
    const eatLot = L ? { item: inBag[0], lotDay: L.day, lotK: (L.k != null && isFinite(+L.k)) ? +L.k : undefined } : null;
    const badTail = onbHasBadLot(I, inBag[0]) ? ' 시든 묶음은 먹으면 배탈이 납니다.' : '';
    if (eatLot && badTail) return { stage: 'eat', item: '먹을 것 먹기', body: 'hunger', target: null, where: null, food: inBag[0], btn: 'eat', eatLot, btnLabel: `${n} 먹기`,
      guide: [`배가 고픕니다. 가방의 ${n} 가운데 싱싱한 묶음을 드십시오. 아래 「${n} 먹기」 단추를 누르거나, 가방 `, K('I'), ` 에서 그 묶음 줄을 오른쪽 눌러 「이 묶음 먹기」를 고릅니다.${badTail}`] };
    return { stage: 'eat', item: '먹을 것 먹기', body: 'hunger', target: null, where: null, food: inBag[0], ...(eatLot ? { btn: 'eat', eatLot, btnLabel: `${n} 먹기` } : {}),
      guide: [`배가 고픕니다. 가방의 ${n}${jo(n, '을', '를')} 드십시오. 가방은 `, K('I'), ` 키로 열고 ${n}${jo(n, '을', '를')} 누르면 먹습니다.`] };
  }
  //   ★[T2346 ② · PM] 하나로는 허기가 안 오르는 구운 것(구운 피라미 · 약 +0.4)도 모인 것이 위와 같은 거름(반올림 1 이상)을 넘으면 먹으라고 한다 — 종전은 굽게만 하고 먹으라는 글이 없었다
  const sm = onbSmallCooked(I);
  if (sm) {
    const n = ko(sm.k), L = onbFreshLot(I, sm.k), eatLot = L ? { item: sm.k, lotDay: L.day, lotK: (L.k != null && isFinite(+L.k)) ? +L.k : undefined } : null;
    return { stage: 'eat', item: '먹을 것 먹기', body: 'hunger', target: null, where: null, food: sm.k, foodN: sm.n, ...(eatLot ? { btn: 'eat', eatLot, btnLabel: `${n} 먹기` } : {}),
      guide: [`배가 고픕니다. 가방의 ${n} ${sm.n}개를 드십시오. 작아서 여러 개를 먹어야 합니다. 가방은 `, K('I'), ` 키로 열고 ${n}${jo(n, '을', '를')} 누르면 하나씩 먹습니다.`] };
  }
  const st = onbStashStep(I, K, (J) => onbBodyPlan(J, K), '배가 고픕니다. ', { stage: 'eat', body: 'hunger' });   // ★[T2411] 가방에 없으면 제가 둔 것부터 — 새 먹을 것을 구하는 때보다 가까울 때만
  if (st) return wn(st);
  const bare = (I.toolCfg && I.toolCfg.bare) || {};
  const foods = Object.keys(bare).filter(eat);
  let types = []; for (const k of foods) for (const t of bare[k] || []) if (types.indexOf(t) < 0) types.push(t);
  const r = (types.length && I.nearRes) ? I.nearRes(types, I.foodCut ? { view: true, skip: I.foodCut } : ONB_VIEW) : null;   // ★[T2346 ①] 낚시 길에 선 동안 건너편으로 드러난 자리는 안 본다(`onbFoodCutNote`)
  const food = (t) => { const k = foods.find((f) => (bare[f] || []).indexOf(t) >= 0); return k ? ko(k) : '먹을 것'; };
  const tw = (p) => { if (I.fishThin) p.guide = [ONB_THIN_SAY].concat(p.guide); return p; };   // ★[T2482] 물고기가 뜸해진 까닭 한 줄(다른 먹을 것 걸음 앞)
  if (r && !r.land && !r.cut) {
    if (I.seen) I.seen.res = r.type;   // ★[T2411] 부른 쪽이 그 먹을 것을 셈하게
    const noun = onbResKo(I, r.type), f = food(r.type), t = { x: r.x, y: r.y }, a = at(noun, t);
    return wn(tw({ stage: 'eat', item: '먹을 것 얻기', body: 'hunger', noun, target: t, where: a.where, foodAt: onbFoodKey(r),
      guide: [`배가 고픕니다. ${a.txt}${noun} 곁에서 `, K('E'), ` 키로 ${f}${jo(f, '을', '를')} 얻어 가방에서 드십시오.`] }));
  }
  //   ★★[T2282 · PM 결정] 보이는 먹을 것이 없거나 곧게 · 땅 밖으로 안 닿으면 — ① 걸어서 닿는 먹을 것(서버 칸 물음 `food` · 철 맞는 것 · 쪽 · 걸음)
  //     → ② 낚시 사다리(★[T2304] 다시 — 재료 자리도 서버 칸 물음: 숲 바닥 잔가지 · 갈대 물가 · 낚을 물 · 굽는 불) → ③ 마을 부탁(★[T2304] 지금 가방의 것으로 채울 수 있고 삯이 먹을 것)
  //     → 종전 "조금 걸어 보십시오". 서버 답이 아직 안 왔으면(이 칸 첫 물음) 아래 종전 글 — 다음 틱에 답이 온다.
  //     (T2282 는 ② 를 뺐다 — 철 밖 덤불이 잔가지를 안 줘 낚싯대 재료 걸음에서 33분 멈춤. T2304 는 보이는 덤불 대신 "그 칸에서 E 가 실제로 주는" 자리를 서버에 묻는다.)
  const RF = I.reach ? I.reach(ONB_REACH_FOOD) : null;
  if (RF && RF.ok && RF.res) {
    if (I.seen) I.seen.res = RF.res;
    const rn = ko(RF.res), rt = onbReachTxt(I, ONB_REACH_FOOD, rn);
    const vb = ONB_GROVE[RF.res] ? ((I.resVerb && I.resVerb[RF.res]) || null) : null, f = food(RF.res);
    if (rt) return tw({ stage: 'eat', item: '먹을 것 찾기', body: 'hunger', target: null, where: null, reach: ONB_REACH_FOOD,
      guide: vb ? [`배가 고픕니다. ${rt} ${rn} 곁에서 `, K('E'), ` 키로 ${vb}${jo(vb, '을', '를')} 하십시오. ${f}${jo(f, '을', '를')} 얻습니다.`]
        : [`배가 고픕니다. ${rt} ${rn} 곁에서 `, K('E'), ` 키로 ${f}${jo(f, '을', '를')} 얻어 가방에서 드십시오.`] });
  }
  //   ★★[T2304 · 판정 130] ② 낚시 사다리 — 걸어서 닿는 먹을 것이 없다고 답이 왔으면(① 없음) 낚아 구워 먹는 걸음 하나(`onbFishLadder`) · ③ 게시판은 그 뒤 · 지금 채울 수 있는 것만
  //   ★★[T2346 ① 2026-12-23 · PM 결정] 가름 = "보이는가"가 아니라 "걸어서 닿는가" — 곧게 닿는 것은 위에서 이미 냈고(`!r.land && !r.cut`) 서버 답이 "없음"이면, 건너편 · 마을 땅 것이
  //     보여도 사다리를 세운다. T2304 는 보이는 것이 하나라도 있으면 안 세웠다(끈 세계 겨울 덤불) → 켠 가을 어촌1 · 광산4 가 물 건너 버섯밭 때문에 17분 "조금 걸어 보십시오"(T2343).
  const fl = (RF && !RF.ok) ? onbFishLadder(I, K, at) : null, thin = !!fl && !!I.fishThin && !!ONB_LADDER_STEPS[fl.selfFood];   // ★[T2482] 뜸해졌는데 또 낚으러 가라는 걸음이면, 가방의 것으로 채울 부탁(삯이 먹을 것)을 먼저 본다
  if (fl && !thin) { if (r) fl.foodCut = onbFoodKey(r); return wn(fl); }
  const bf = I.boardFood ? I.boardFood() : null;
  if (!bf && fl) { if (r) fl.foodCut = onbFoodKey(r); return wn(fl); }
  if (bf) {   // ★[T2304 ③] bf = { item, give, n, rew, rewN, vid } — 가방의 것으로 지금 채울 수 있고 삯이 먹을 것인 부탁(`onbBoardFood`) · 마을 한복판 쪽 · 걸음
    const vil = (bf.vid != null && I.anchor) ? I.anchor(bf.vid) : null, here = vil && I.nearVid != null && I.nearVid === bf.vid;
    const hw = (vil && !here) ? onbHomeSay(I, bf.vid, '마을 한복판', vil) : null, a = hw ? { where: hw, txt: `${hw.text} ` } : (vil && !here) ? at('마을 한복판', { x: vil.x, y: vil.y }) : null, gv = ko(bf.give), rw = ko(bf.rew);
    return wn(tw({ stage: 'eat', item: '게시판 부탁 채우기', thinAlt: thin, body: 'hunger', target: (a && !(hw && !hw.none)) ? { x: vil.x, y: vil.y } : null, where: a ? a.where : null, gate: bf.vid, use: { [bf.give]: bf.n }, noun: a ? '마을 한복판' : undefined,
      guide: [`배가 고픕니다. 가방의 ${gv} ${bf.n}개로 마을 부탁을 채우면 ${rw} ${bf.rewN}개를 받습니다. ${a ? a.txt : ''}마을 한복판에서 `, K('Shift N'), ' 키로 납품하십시오.'] }));
  }
  const noun = r ? onbResKo(I, r.type) : '먹을 것';
  const away = (L) => { const d = onbAwayWord(I, L); return d ? `${d}으로 ` : ''; };
  const look = r && r.land ? `보이는 ${noun}${jo(noun, '은', '는')} 마을 땅 안에 있습니다. 마을 땅 밖으로 ${away(r.land)}조금 걸어 보십시오.`
    : r && r.cut ? `보이는 ${noun}${jo(noun, '은', '는')} 물이나 바위 건너에 있어 곧게 걸어 닿지 않습니다. 조금 걸어 보십시오.`
    : `둘레에 보이는 먹을 것이 없습니다. 조금 걸어 보십시오.`;
  return wn({ stage: 'eat', item: '먹을 것 찾기', body: 'hunger', target: null, where: null, guide: [`배가 고픕니다. ${look}`] });
}
// ══ ★★[T2316 ② 2026-12-21 · PM 카드] 켠 겨울(`T2261_BERRY_SEASON` · 산딸기 철 밖 달) — 먹을 것이 없으면 마을 부탁 말보다 낚시 사다리가 먼저 ══════════════════
//   뿌리(T2315 판3 · 세 마을 다): 새 손님은 0.3분에 촌장 첫 부탁(금 · 은 · 구리 광석 — 곡괭이 걸음)을 받고, 「지금 할 일」은 몸 걸음(`onbBodyPlan`)이 서기 전까지 그 부탁 칸이다.
//     몸 걸음은 배고픔 무들 2단계(`ONB_BODY_STEP` · 허기 약 27)에서야 서므로 부탁 말이 11.1 ~ 11.2분 섰다 — 넘어가게 한 것은 허기 2단계 하나(물 0.1분 끼어듦).
//     그동안 가방은 비었고 둘레 덤불은 철 밖이라 E 가 열매를 안 준다(그 겨울엔 한 끼가 낚시 · 굽기까지 18분 남짓 — 2단계에서 시작하면 허기 0 뒤).
//   고침: 부탁 칸(stage 'quest')이 설 자리에서, 켬 · 철 밖 달이고 배고픔이 화면에 섰으면(무들 1단계 이상 — 글 "배가 고픕니다"가 거짓이 아닌 자리) 몸 걸음을 2단계로 보고 한 번 불러
//     그 답이 낚시 사다리(`fishLadder`)일 때만 그것을 낸다 — 가방에 먹을 것 · 보이는 먹을 것 · 걸어서 닿는 먹을 것이 있으면(사다리가 아닌 답) 부탁 칸 그대로. 새 문턱 0(무들 단계 · 사다리 그대로).
//   끔(welcome `uiCfg.berryMo` 없음) · 철 안 달 = null(종전 차례 · 칸 물음도 안 묻는다).
function onbWinterFish(I, K) {
  if (!I || !I.winterOff) return null;
  const B = I.bodyNeed || {};
  if (!((B.hunger | 0) >= 1)) return null;
  const I2 = Object.assign({}, I, { bodyNeed: Object.assign({}, B, { hunger: Math.max(B.hunger | 0, ONB_BODY_STEP) }) });
  const p = onbBodyPlan(I2, K);
  if (p && (p.fishLadder || p.stash)) return p;   // ★[T2411] 둔 먹을 것 · ★[T2383] 가방에 든 것 먹기(T2317)는 여기서 뺌 — `onbBagEat` 이 철 · 부탁 칸과 상관없이 먼저 낸다
  return null;
}
// ══ ★★[T2304 2026-12-18 · PM 카드 · 판정 130 "겨울 새 손님의 첫 끼는 낚시를 안내"] 배고픔 칸 ② — 낚아 구워 먹는 걸음 하나 ══════════════════
//   차례(먼저 맞는 것 하나 · 새 문턱 0 · 걸음 말은 T2209 집 칸 글 그대로):
//     ⓐ 걸어 둔 굽기 — 다 됐으면 받기 · 굽는 중이면 기다림(`I.cookJob`)
//     ⓑ 가방의 날 물고기(요리 표 어종 줄 `forItem`) — 요리 창이 열리는 불 곁(`I.cookHere`)이면 굽기 · 내 타는 모닥불이 보이면 그 쪽 · 서버가 답한 걸어서 닿는 굽는 불(칸 물음 `cook` —
//        마을 마당 화덕 · 남의 모닥불은 안 셈) · 그것도 없으면 불 걸음(`onbFirePlan`)
//     ⓒ 막대 낚싯대 — 재료가 가방에 다 있으면 제작 [K] · 모자라면 그 재료 자리: 보이는 출처(`onbBareWhere` — 철 맞는 덤불 · 갈대 물가)가 곧게 닿으면 그 쪽 ·
//        아니면 서버가 답한 걸어서 닿는 자리(잔가지 = 숲 바닥 · 철 맞는 덤불 `twig` · 풀 = 갈대 물가 `reed`) 가운데 걸음이 적은 것 · 그것도 없으면 종전 "조금 걸어 보십시오"
//     ⓓ 손에 들기 [I] → 낚을 물 — 본 낚을 물(`I.fishWater`) · 없으면 서버 답(`fish`) → 물가에서 [Shift F]
//   ★날 열쇠 글자 0: 출처 이름은 `onbResKo` · 갈대는 `ONB_REED_NOUN`(T2282 첫 판 칸에 "reed" 가 그대로 나왔다). null = 이 사다리로 할 걸음이 없음(낚싯대 레시피 없음 등).
//   ★순수 함수(입력 → 한 칸 · DOM 0) — 하네스 `test-t2304-fish-ladder` 가 제품 글자 그대로 부른다.
// ★★[T2353 ㉢ 2026-12-23 · PM 결정] 불 곁에서 배가 고프면(무들 1단계 이상) 불을 떠나지 않고 할 수 있는 먹을 것 걸음(가방의 것 먹기 · 걸어 둔 굽기 · 가방의 날 물고기 굽기)을 불 걸음보다 먼저 —
//     몸 걸음을 2단계로 보고 한 번 부르되 둘레(보이는 먹을 것 · 서버 칸 물음 · 게시판)는 안 준다. 다른 데로 가라는 답이면 null(종전 "불 곁에 머무르십시오"). 새 문턱 0.
//     stay = 지금 선 자리에서 되는 것만(추위 칸 — 곁의 불이 내 불이 아닐 수 있다) · 아니면 내 모닥불로 가는 걸음까지(밤 불 칸의 목표와 같은 불).
function onbFireFood(I, K, stay) {
  const hu = ((I && I.bodyNeed) || {}).hunger | 0;
  if (!(hu >= 1)) return null;
  const p = onbBodyPlan(Object.assign({}, I, { bodyNeed: { thirst: 0, cold: 0, hunger: Math.max(hu, ONB_BODY_STEP) }, nearRes: null, boardFood: null, stash: null, fishPile: I.warm ? I.fishPile : null, bakeOf: I.warm ? I : null, bakeStay: !I.warm, reach: (k) => (k === ONB_REACH_FOOD ? { ok: false } : null) }), K);
  if (!p || (stay && p.target)) return null;
  if (!p.food && !p.bake && p.selfFood !== 'collect' && p.selfFood !== 'cooking' && !(p.selfFood === 'cook' && (I.cookHere || p.target))) return null;
  p.fishLadder = false;   // 낚시 길에 선 것이 아니다(건너편 기억 `onbFoodCutNote` 을 안 건드림)
  return p;
}
// ★★[T2358 ㉣ · PM 결정] 낮(해가 떠 있고 추위 무들이 없을 때)에는 배고픈 새 손님에게 불 곁 걸음보다 먹을 것 사다리(보이는 먹을 것 · 걸어서 닿는 먹을 것 · 낚시)를 먼저 낸다.
//     뿌리(보고/T2353 §5): 봄 세 마을이 게임 13시 반 ~ 15시에 불을 피우고 빈 가방으로 「추운 밤에는 불 곁에 머무르십시오」에 8.4 ~ 9.5분 — 배고픔 2단계(허기 약 27)에야 사다리가 섰다.
//     `onbWinterFish` 와 같은 꼴(배고픔 무들 1단계 이상 · 몸 걸음을 2단계로 보고 한 번) · 새 문턱 0. 밤 · 어스름(`I.day` 거짓) · 추울 때 · 갈 데를 못 대는 답(「조금 걸어 보십시오」)이면 null(종전 차례).
function onbDayFood(I, K) {
  const B = (I && I.bodyNeed) || {};
  if (!I || !I.day || (B.cold | 0) > 0 || !((B.hunger | 0) >= 1)) return null;
  const p = onbBodyPlan(Object.assign({}, I, { bodyNeed: { thirst: 0, cold: 0, hunger: Math.max(B.hunger | 0, ONB_BODY_STEP) } }), K);
  return (p && (p.fishLadder || p.food || p.foodAt || p.stash || p.thinAlt || p.reach === ONB_REACH_FOOD)) ? p : null;
}
// ★★[T2400 ② 2026-12-26 · PM 카드] 불은 섰는데 추위 무들(서버 1단계 · 0.65)이 없음 — 「추운 밤에는 불 곁에 머무르십시오」 대신 다음 할 일. 새 문턱 0.
//     뿌리(보고/T2392 §3): 봄 세 손님이 16:54 ~ 21:58 에 추위 0.2 ~ 0.6 으로 18분 섰다. 배고프면(무들 1단계) 불에서 할 것(가방의 것 먹기 · 굽기)부터, 그다음 밤에도 낮과 같은 먹을 것 걸음(T2358 의 낮 문은 추위를 재지 않던 때의 어림) ·
//     아니면 집 선 사람의 먹을 것 마련과 같은 칸(집은 안 따짐 — 이 불이 제 불이다). 둘 다 없으면 null(부르는 자리의 다음 차례).
//     ★[T2399] 추위가 없으니 불 곁에 묶이지 않는다(warm) — 물가에서 한 마리만 들었으면 모아 굽는 셈 그대로 더 낚게(안 그러면 한 마리마다 제 불로 돌아간다)
function onbWarmNext(I, K) {
  I = Object.assign({}, I, { warm: true });
  return onbFireFood(I, K) || onbDayFood(Object.assign({}, I, { day: true }), K) || onbSelfFoodPlan(Object.assign({}, I, { homeOwn: true }), K);
}
// ★★[T2383 · PM 결정] 가방에 성한 먹을 것이 있고 배고픔이 화면에 섰으면(무들 1단계) 철 · 하던 걸음과 상관없이 먹기 칸이 먼저 — 먹어서 무들이 풀리면 하던 걸음으로 돌아간다.
//     뿌리(보고/T2380 §3): 산딸기 철 안에는 `onbWinterFish` 가 안 서서, 여름 손님이 베리를 든 채 배고픔 2단계(허기 26 · 13.3분)까지 먹으라는 말을 못 들었다.
//     2단계 이상(목마름 · 추위 · 배고픔)과 배탈 쉬기는 `onbBodyPlan` 이 앞에서 이미 냈다(이 줄은 그것이 null 일 때만). 둘레는 안 준다 — 가방에 없으면 null(종전 차례).
//     성한 것 = `onbFresh`(서버 「신선」 · 0.6 위) · 먹으면 체력이 깎이는 것(날고기)은 뺀다 — 2단계의 종전 차례에서만 나온다. 새 문턱 0.
function onbBagEat(I, K) {
  const B = (I && I.bodyNeed) || {};
  if (!((B.hunger | 0) >= 1) || !I.bag) return null;
  const FX = I.foodFx || {}, safe = {};
  for (const k of Object.keys(FX)) if (FX[k] && !((+FX[k].hpDelta || 0) < 0)) safe[k] = FX[k];
  const p = onbBodyPlan(Object.assign({}, I, { bodyNeed: { thirst: 0, cold: 0, hunger: ONB_BODY_STEP }, foodFx: safe, nearRes: null, reach: null, boardFood: null, stash: null }), K);
  return (p && p.stage === 'eat' && p.food) ? p : null;
}
// ★[T2353 ㉡] 선 자리에서 그 점까지 곧은 줄이 물 · 바위에 끊기나(한 칸씩 · 걸음 예측과 같은 술어 — `onbNearRes` 의 곧게 닿음과 같은 자)
function onbLineCut(t) {
  const me = (typeof myAbsPredicted !== 'undefined' && myAbsPredicted) || null, cell = (typeof CL_BUILDING_SIZE !== 'undefined' && CL_BUILDING_SIZE > 0) ? CL_BUILDING_SIZE : 0;
  if (!me || !t || !(cell > 0) || typeof isTerrainBlockedAtAbs !== 'function') return false;
  const d = Math.hypot(t.x - me.x, t.y - me.y);
  for (let s = cell; s < d - cell; s += cell) if (isTerrainBlockedAtAbs(me.x + (t.x - me.x) * s / d, me.y + (t.y - me.y) * s / d)) return true;
  return false;
}
// ★[T2353 ㉠] 마지막으로 물고기를 낚은 자리(서버 `fish_catch` 가 온 때 선 자리 · 절대) — 배고픔 칸이 낚을 물을 못 찾을 때 가리킨다
let onbFishSpot = null;
function onbFishSpotNote() {
  const me = (typeof myAbsPredicted !== 'undefined' && myAbsPredicted) || null;
  if (me) onbFishSpot = { x: me.x, y: me.y };
}
// ★[T2346 ②] 요리 표의 어종 줄(`forItem`)을 구울 만한가 — 먹기 칸과 같은 거름(하나 먹어 허기 반올림 1 이상). 음식 표에 줄이 없으면 가르지 않는다(종전).
function onbCookWorth(I, id) {
  const e = (I.foodFx || {})[id];
  return !e || Math.round(+e.hunger || 0) >= 1;
}
// ★[T2359] 상한 재료가 들어가는 굽기는 권하지 않는다(독은 불에 안 죽는다 · 요리 창 `cookSpoiled` 그 자)
function onbCookBad(I, r) { return typeof cookSpoiled === 'function' && cookSpoiled(r.cost, I.lots); }
//   그 거름에 걸리는 작은 구운 것(성한 것만)의 허기 합이 거름을 넘으면 합이 가장 큰 것 { k, n } · 아니면 null
function onbSmallCooked(I) {
  const CR = I.cookRecipes || {}, FX = I.foodFx || {}, bag = I.bag || {};
  let sum = 0, best = null;
  for (const k of Object.keys(CR).sort()) {
    if (!CR[k] || !CR[k].forItem || !((bag[k] || 0) >= 1) || onbCookWorth(I, k) || !onbFresh(I, k)) continue;
    const n = Math.floor(onbFreshN(I, k, bag[k])), h = n * (+FX[k].hunger || 0);
    sum += h; if (n >= 1 && (!best || h > best.h)) best = { k, n, h };
  }
  return best && Math.round(sum) >= 1 ? { k: best.k, n: best.n } : null;
}
// ★[T2346 ①] 칸이 몇 초마다 뒤집히지 않게 — 낚시 길(사다리)에 선 동안 건너편으로 드러난 먹을 자리(보였는데 곧게 안 닿음 · 가다가 길이 끊김)를 적어 두고 다시 권하지 않는다.
//     걸으며 곧은 줄이 트였다 막혔다 해도 그대로 낚시 길 · 처음 보는 닿는 먹을 것이나 서버 답 "있음"이면 그쪽으로. 배고픔이 풀리면(무들 0단계) 비운다.
const onbFoodCut = new Set();
let onbFoodGo = null;   // 앞 틱에 가라고 한 먹을 자리
function onbFoodKey(r) { return Math.round(r.x) + ',' + Math.round(r.y); }
function onbFoodCutNote(p, I) {
  if (!((I && I.bodyNeed && I.bodyNeed.hunger) | 0)) { onbFoodCut.clear(); onbFoodGo = null; return; }
  if (p && p.foodAt) { onbFoodGo = p.foodAt; return; }
  if (!p || !p.fishLadder) return;
  if (onbFoodGo) { onbFoodCut.add(onbFoodGo); onbFoodGo = null; }
  if (p.foodCut) onbFoodCut.add(p.foodCut);
}
function onbFishLadder(I, K, at) {
  const bag = I.bag || {};
  const ko = (k) => (I.itemKo ? I.itemKo(k) : String(k));
  const jo = (w, a, b) => (typeof vvJosa === 'function' ? vvJosa(w, a, b) : a);
  const has = (k) => Math.floor(+bag[k] || 0);
  const H = I.fishAsk || '배가 고픕니다. ';   // ★[T2374 ㉢] 물고기 부탁이 부르면 그 부탁 머리(`onbWayStep`)
  const out = (o) => Object.assign({ stage: 'eat', body: 'hunger', target: null, where: null, fishLadder: true }, o);
  const cj = I.cookJob || null;
  const bk0 = onbBakeStep(I, K, H, at, 0);   // ★[T2418] 굽는 동안 할 일
  if (bk0) return out(bk0);
  if (cj) {
    const nm = cj.label || '구운 것';
    if (cj.near && cj.done) return out({ item: `${nm} 받기`, selfFood: 'collect', guide: [`${H}${nm}${jo(nm, '이', '가')} 다 구워졌습니다. 모닥불 창에서 받기를 누르십시오. 닫혔으면 `, K('Shift K'), ' 키로 엽니다.'] });
    //   ★[T2322 · PM] 불에서 멀면 받기 단추가 안 된다 — 「받기를 누르십시오」 대신 `onbSelfFoodPlan` T2289 글 · 불 자리 목표 그대로(새 글 0 · 앞머리 H 만 이 사다리 꼴).
    //     T2320 켠 겨울 판: 셋 다 붕어를 걸어 두고 물가로 간 뒤 이 칸이 「받기를 누르십시오」만 24 ~ 31분부터 끝까지 말함(판틀 받기 누름 661번 · 허기 0 47 ~ 51분).
    if (cj.done) return out({ item: `${nm} 받으러 가기`, target: cj.at || null, noun: '내 모닥불', selfFood: 'collect',
      guide: [`${H}${nm}${jo(nm, '이', '가')} 다 구워졌습니다. 불에서 멀어 받을 수 없습니다. 구운 것을 걸어 둔 모닥불 곁으로 가십시오. 불 곁에 서면 모닥불 창이 열립니다.`] });
    if (!onbCookMore(I, cj)) return out({ item: `${nm} 굽는 중`, selfFood: 'cooking', ...onbBakeBack(I), guide: [`${H}불에 ${nm}${jo(nm, '을', '를')} 걸어 두었습니다. ${onbBakeBack(I) ? '그 불 곁으로 돌아가 ' : ''}다 되면 받기를 누르십시오.`] });
  }
  const rv = onbRiverPick(I), CR = rv ? {} : I.cookRecipes || {};   // ★[T2457] 호수보다 강이 빠르면 그 강가(가방의 물고기는 거기서 함께 굽는다)
  const HC = I.fishThin && !I.fishAsk ? H + ONB_THIN_SAY : H;   // ★[T2482] 뜸해졌으니 더 모으지 않고(`onbFishPile`) 있는 것부터 굽는다
  let pile = null;   // ★[T2399] 더 모아 굽기(값이 있으면 아래 낚기 걸음으로)
  const g = Object.keys(CR).sort().find((id) => { const r = CR[id]; return r && r.forItem && onbCookWorth(I, id) && !onbCookBad(I, r) && has(r.forItem) >= 1 && Object.entries(r.cost || {}).every(([k, v]) => has(k) >= v); });
  if (g) {
    const r = CR[g], fish = ko(r.forItem), dish = r.label || ko(g);
    if (I.cookHere) return out({ item: `${dish} 굽기`, selfFood: 'cook', fishGo: true,
      guide: [`${HC}가방의 ${fish}${jo(fish, '을', '를')} 구워 드십시오. 불 곁입니다. 모닥불 창이 닫혔으면 `, K('Shift K'), ` 키로 엽니다. 모닥불 창에서 ${dish}${jo(dish, '의', '의')} 만들기를 누르십시오.`] });
    //   ★[T2353 ㉡ · PM] 내 모닥불까지 곧은 줄이 물 · 바위에 끊기면 곧은 방향 대신 서버가 답한 걸어서 닿는 굽는 불(아래) · 서버가 못 찾는 둘레 밖(`out`)이면 종전대로 그 불 쪽
    const cutF = !!(I.myFire && I.lineCut && I.lineCut(I.myFire)), RC = (I.reach && (cutF || !I.myFire || I.myFire.lit === false)) ? onbCookAns(I) : null;
    const mf = (I.myFire && I.myFire.lit !== false && (!cutF || (RC && RC.out))) ? I.myFire : null;
    const kn = mf ? (I.me ? Math.hypot(mf.x - I.me.x, mf.y - I.me.y) / I.wordsCell : NaN) : (RC && RC.ok) ? onbFireSteps(I, RC) : null;   // 아는 불까지 걸음
    const sh = (kn != null || (RC && !RC.ok)) ? onbShoreFire(I, kn) : null;   // ★[T2436] 물가 곁 제 불
    pile = sh ? onbShorePile(I, sh) : kn != null ? onbFishPile(I, kn) : null;
    if (sh && !pile) { const sp = onbShorePlan(I, K, sh, HC, fish, at); if (sp) return Object.assign(sp, { body: 'hunger', fishLadder: true }); }
    if (!pile) {
    if (mf) { const t = { x: mf.x, y: mf.y }, a = at('내 모닥불', t); return out({ item: `${dish} 굽기`, noun: '내 모닥불', target: t, where: a.where, selfFood: 'cook', fishGo: true,
      guide: [`${HC}가방의 ${fish}${jo(fish, '을', '를')} 구우려면 ${a.txt}불 곁에 서면 모닥불 창이 열립니다.`] }); }
    const bk = (RC && RC.ok && RC.bk) ? String(RC.bk) : '불', rt = onbReachTxt(I, ONB_REACH_COOK, bk);
    if (rt) return out({ item: `${dish} 굽기`, reach: ONB_REACH_COOK, selfFood: 'cook', fishGo: true,
      guide: [`${HC}가방의 ${fish}${jo(fish, '을', '를')} 구워 드십시오. ${rt} ${bk} 곁에 서면 모닥불 창으로 굽습니다.`] });
    if (RC && !RC.ok) {   // 서버가 "닿는 불 없음"이라 답했을 때만 손수 불
      const fr2 = onbFirePlan(cutF ? Object.assign({}, I, { myFire: null }) : I, K);   // ★[T2353 ㉡] 닿지 않는 건너편 내 불은 없는 셈 — 이쪽에 새로
      if (fr2) { fr2.guide = [`${HC}가방의 ${fish}${jo(fish, '을', '를')} 구울 불이 없습니다. `].concat(fr2.guide || []); fr2.body = 'hunger'; fr2.fishLadder = true; fr2.noFire = true; return fr2; }
    }
    return out({ item: `${dish} 굽기`, selfFood: 'cook', guide: [`${HC}가방의 ${fish}${jo(fish, '을', '를')} 구울 불을 찾고 있습니다.`] });   // 답 전 한 틱 · 불 걸음도 없음
    }
  }
  const R = I.recipes && I.recipes.crude_rod;
  if (!R) return null;
  const rodLabel = R.label || ko('crude_rod');
  const tools = Array.isArray(I.tools) ? I.tools : [];
  const rod = tools.find((t) => t && t.type === 'crude_rod' && !(t.d <= 0));
  const lead = I.fishAsk ? H : `${H}물가에서 물고기를 낚아 구워 먹을 수 있습니다. `;
  if (!rod) {
    const cost = R.cost || {}, lack = Object.keys(cost).filter((k) => has(k) < cost[k]);
    if (!lack.length) return out({ item: `${rodLabel} 만들기`, selfFood: 'rod',
      guide: [`${lead}${rodLabel}${jo(rodLabel, '이', '가')} 있어야 합니다. 재료가 다 있습니다. 제작 창에서 ${rodLabel}${jo(rodLabel, '을', '를')} 만드십시오. 제작 창은 `, K('K'), ' 키로 엽니다.'] });
    const need = Object.entries(cost).map(([k, v]) => `${ko(k)} ${v}개`).join('와 '), now = Object.keys(cost).map((k) => `${ko(k)} ${has(k)}개`).join(', ');
    const head = `${lead}${rodLabel}${jo(rodLabel, '을', '를')} 만들려면 ${need}가 있어야 합니다. 지금 ${now}가 있습니다. `;
    const KIND = { twig: ONB_REACH_TWIG }; KIND[ONB_REED_ITEM] = ONB_REACH_REED;
    const ans = {}; for (const m of lack) ans[m] = (KIND[m] && I.reach) ? I.reach(KIND[m]) : null;   // 모자란 재료마다 서버 칸 물음(답이 없으면 이 칸에서 한 번 물음)
    //   ★[T2304 끊는 규칙] 모자란 재료 가운데 하나라도 걸어서 닿는 자리가 없으면(보이는 출처 없음 · 서버 답 "없음") 낚싯대를 못 만든다 — 사다리를 안 싣는다(null → 게시판 · 종전 글 ·
    //     걷는 동안 칸마다 다시 물어 닿으면 선다). 상한 = T2262 그 155걸음(T2304 새 세계 51 마을 가운데 18 마을은 둘레에 숲 바닥 · 철 맞는 덤불이 없다 — 보고/T2304 표).
    for (const m of lack) { const v = onbBareWhere(I, [m]), A = ans[m]; if (!(v && (v.at || v.cut || v.land)) && A && A.ok === false) return null; }
    const bw = onbBareWhere(I, lack);
    if (bw && bw.at) {
      const it = ko(bw.item), noun = bw.reed ? ONB_REED_NOUN : onbResKo(I, bw.res), t = { x: bw.at.x, y: bw.at.y }, a = at(noun, t);
      return out({ item: `${it} 모으기`, noun, target: t, where: a.where, selfFood: 'rodMat',
        guide: bw.reed ? [`${head}${a.txt}${onbReedTxt(it, jo)}`, K('E'), ONB_REED_ACT] : [`${head}${a.txt}${noun} 곁에서 `, K('E'), ` 키로 ${it}${jo(it, '을', '를')} 얻으십시오.`] });
    }
    //   보이는 출처가 없거나 곧게 · 땅 밖으로 안 닿음 — 모자란 재료마다 서버 칸 물음(잔가지 → twig · 풀 → reed) · 걸음이 적은 것
    let pick = null;
    for (const m of lack) {
      const kd = KIND[m], A = ans[m]; if (!kd) continue;
      if (A && A.ok && (A.here || A.dir) && A.steps >= 1 && (!pick || A.steps < pick.A.steps)) pick = { m, kd, A };   // ★[T2366] 이미 선 칸의 답은 쪽이 없다(`dir` null · `here`) — 종전엔 버려서 갈대 물가에 서면 딴 재료로 보내고 떠나면 도로 불렀다(가을 광산4 9분)
    }
    if (pick) {
      const it = ko(pick.m), A = pick.A, reed = pick.kd === ONB_REACH_REED;
      //   물은 칸이 답의 걸음 끝 칸(서버가 실은 선 자리 · `here`)이면 "여기서" — 한 걸음 옆 칸은 E 가 다른 것을 줄 수 있다(답은 선 칸마다 새로)
      const here = !!A.here;
      if (here) return out({ item: `${it} 모으기`, reach: pick.kd, selfFood: 'rodMat',
        guide: reed ? [`${head}여기가 갈대 물가입니다. `, K('E'), ONB_REED_ACT] : [`${head}여기서 `, K('E'), ` 키로 ${it}${jo(it, '을', '를')} 주우십시오.`] });
      if (reed) return out({ item: `${it} 모으기`, reach: pick.kd, selfFood: 'rodMat',
        guide: [`${head}${onbReachTxt(I, pick.kd, ONB_REED_NOUN)} ${onbReedTxt(it, jo)}`, K('E'), ONB_REED_ACT] });
      return out({ item: `${it} 모으기`, reach: pick.kd, selfFood: 'rodMat',
        guide: [`${head}${onbReachTxt(I, pick.kd, `${it} 자리`)} 거기서 `, K('E'), ` 키로 ${it}${jo(it, '을', '를')} 주우십시오.`] });
    }
    //   서버 답 전(첫 물음 · 다음 틱에 옴)이면 "찾고 있습니다" — 그 사이 게시판 · 걷기 말로 갈렸다 돌아오지 않게
    if (!(bw && (bw.cut || bw.land)) && lack.some((m) => KIND[m] && I.reach && ans[m] == null))
      return out({ item: `${ko(lack[0])} 모으기`, selfFood: 'rodMat', guide: [`${head}재료 자리를 찾고 있습니다.`] });
    //   보이는 출처가 건너편 · 마을 땅이면 그 말(종전 글) · 아무것도 없으면 null
    if (!(bw && (bw.cut || bw.land))) return null;
    const it = ko(bw.item), noun = bw ? (bw.reed ? ONB_REED_NOUN : onbResKo(I, bw.res)) : it;
    return out({ item: `${it} 모으기`, selfFood: 'rodMat', guide: [head + onbLookTxt(I, noun, bw.cut, bw.land)] });
  }
  if (I.held !== rod.id) return out({ item: `${rodLabel} 손에 들기`, selfFood: 'hold',
    guide: [`${H}${rodLabel}${jo(rodLabel, '을', '를')} 손에 들어야 낚을 수 있습니다. 가방에서 골라 손에 드십시오. 가방은 `, K('I'), ' 키로 엽니다.'] });
  if (rv) return out(onbRiverStep(I, K, rv, H, at));
  const W = I.fishWater ? I.fishWater() : null;
  const tiny = Object.keys(CR).sort().find((id) => CR[id] && CR[id].forItem && has(CR[id].forItem) >= 1 && !onbCookWorth(I, id));   // ★[T2346 ②] 구워도 허기가 안 오르는 날것 — 굽기 대신 더 낚으라고
  const tn = tiny ? ko(CR[tiny].forItem) : '';
  if (W && W.adj) return out({ item: '물고기 낚기', selfFood: 'fish',
    guide: [pile ? H + onbPileTxt(pile) : tn ? `${H}가방의 ${tn}${jo(tn, '은', '는')} 작아서 구워도 배가 차지 않습니다. 더 큰 물고기를 낚으십시오. ` : `${H}`, K('Shift F'), ' 키로 낚싯줄을 던지십시오. 찌가 흔들리면 다시 ', K('Shift F'), I.fishAsk ? ' 키로 챕니다.' : ' 키로 챕니다. 낚은 물고기는 불에 구워 먹습니다.'] });
  if (W && W.x != null) { const t = { x: W.x, y: W.y }, a = at('물가', t); return out({ item: '물가로 가기', noun: '물가', target: t, where: a.where, selfFood: 'water',
    guide: [`${H}${pile ? onbPileTxt(pile) : ''}${a.txt}물가에 서서 낚싯줄을 던지십시오. 던지기는 `, K('Shift F'), ' 키입니다.'] }); }
  const fr = onbReachTxt(I, ONB_REACH_FISH, '낚을 물');
  if (fr) return out({ item: '물가로 가기', reach: ONB_REACH_FISH, selfFood: 'water',
    guide: [`${H}${pile ? onbPileTxt(pile) : ''}${fr} 물가에 서서 낚싯줄을 던지십시오. 던지기는 `, K('Shift F'), ' 키입니다.'] });
  //   ★[T2353 ㉠ · PM] 본 낚을 물도 없고 서버 답도 "없음"(155걸음 밖)이면 마지막으로 낚은 자리 — 그 자리에 와서도 물이 없으면(한 칸 안) 종전 글
  const RW = I.reach ? I.reach(ONB_REACH_FISH) : null, sp = I.fishSpot || null;
  if (sp && I.me && RW && !RW.ok && Math.hypot(sp.x - I.me.x, sp.y - I.me.y) > (I.wordsCell > 0 ? I.wordsCell : 0)) {
    const noun = '아까 낚던 물가', t = { x: sp.x, y: sp.y }, a = at(noun, t);
    return out({ item: '아까 낚던 물가로 가기', noun, target: t, where: a.where, selfFood: 'water', guide: [`${H}${a.txt}물가에 서서 낚싯줄을 던지십시오. 던지기는 `, K('Shift F'), ' 키입니다.'] });
  }
  return null;
}
// ══ ★★[T2173 2026-12-13 · PM 결정 · T2167 "밤 어촌1 손님이 쉼터 문 앞에서 추위 1.00"] 몸 걸음에 추위 ══════════
//   추위 무들 2단계 이상(서버 `STAGE_AT.cold` · 새 문턱 0)이면 따뜻한 곳 — ① 본 칸의 타는 모닥불(받은 건물 `campfire` · 불 창 칸 `data.fire.lit` · 칸 없으면 타는 불 = 그림 `_t1630FireTgt` 과 같은 뜻)
//   ② 쉼터 안 — 시작 마을 쉼터 · 본 칸 쉼터 집채 가운데 가까운 것(T2257)(서버 `shelterOf` 문 앞 → 집채 가운데 `ONB_SHELTER_IN` 칸 위 · 6×4 움집 = 지붕 + 실내 화덕) — 이미 지붕 아래(서버 `weather.indoor`)이고 쉼터가 바로 앞이면 머무르라
//   ③ 그 밖은 불 걸음(T2138 `onbFirePlan`) 머리에 "몸이 춥습니다." · 그것도 없으면 한 줄.
//   ⚠마을 화덕(움집 · 쉼터 실내 화덕 · T1066)이 타는지는 클라가 모른다(T2117 켬 = 마을 땔감 f · 짐에 없음) — 화덕은 가리키지 않는다(쉼터 안 = 지붕 아래로만).
function onbColdPlan(I, K, at) {
  const head = '몸이 춥습니다. ';
  const F = I.litFire ? I.litFire() : null;
  if (F) {
    if (I.me && Math.hypot(F.x - I.me.x, F.y - I.me.y) <= ONB_COOK_NEAR) { const ff = onbFireFood(I, K, true); if (ff) return ff; }   // ★[T2353 ㉢] 이미 그 불 곁이면 거기서 먹을 것부터
    const t = { x: F.x, y: F.y }, a = at('모닥불', t);
    return { stage: 'warm', item: '불 곁으로 가기', body: 'cold', noun: '모닥불', target: t, where: a.where,
      guide: [`${head}${a.txt}타는 불 바로 곁에 머무르면 몸이 데워집니다.`] };
  }
  const s = I.state || {}, sh = s.shelter, off = I.off || { x: 0, y: 0 }, cell = I.wordsCell > 0 ? I.wordsCell : 0;
  //   ★[T2257] 쉼터 = 시작 마을 쉼터(상태 칸)와 본 칸의 쉼터 집채(받은 건물 `data.shelter` 선언 · `onbSeenShelter`) 가운데 가까운 것 —
  //     상태 칸은 접속 때 한 번 받아 쉼터 백필(부팅 뒤) 앞이면 비어 있고, 깬 마을이 시작 마을과 다를 수 있다(T2252 덧: 깸 1 에 상태 쉼터 null · 발치 32 px 가 쉼터 바닥).
  const cands = [];
  if (sh && sh.vid === s.vid) cands.push({ x: sh.x + off.x, y: sh.y + off.y - ONB_SHELTER_IN * cell });
  const SS = I.seenShelter ? I.seenShelter() : null;
  if (SS) cands.push({ x: SS.x, y: SS.y });
  if (I.me && cands.length > 1) cands.sort((p, q) => Math.hypot(p.x - I.me.x, p.y - I.me.y) - Math.hypot(q.x - I.me.x, q.y - I.me.y));
  if (cands.length) {
    const t = cands[0], a = at('쉼터', t), W = (a.where && a.where.dir) ? onbSpotSay(I, '쉼터', { x: t.x, y: t.y + ONB_SHELTER_IN * cell }) : null;   // ★[T2428] 문 앞까지 걷는 길(집채 안은 벽 너머)
    if (I.indoor && a.where && a.where.steps <= (I.wordsNear | 0)) return { stage: 'warm', item: '쉼터 안에서 몸 녹이기', body: 'cold', target: null, where: null,
      guide: [`${head}쉼터 지붕 아래입니다. 몸이 데워질 때까지 여기 머무르십시오.`] };
    const near = onbColdFire(I, K, W ? W.steps : a.where ? a.where.steps : NaN, at); if (near) return near;   // ★[T2497]
    return { stage: 'warm', item: '쉼터 안으로 들어가기', body: 'cold', noun: '쉼터', target: W ? null : t, where: W || a.where,
      guide: [`${head}${W ? `${W.text} ` : a.txt}쉼터 안으로 들어가 몸을 녹이십시오.`] };
  }
  const fp = onbFirePlan(I, K);
  if (fp) {   // 몸 걸음은 `onbWordsApply` 를 안 탄다 — 불 걸음 목표의 쪽 + 걸음을 여기서
    const a = (fp.target && fp.noun) ? at(fp.noun, fp.target) : null;
    fp.body = 'cold'; fp.where = a ? a.where : null; fp.guide = [head + (a ? a.txt : '')].concat(fp.guide); return fp;
  }
  return { stage: 'warm', item: '따뜻한 곳 찾기', body: 'cold', target: null, where: null, guide: [`${head}불 곁이나 지붕 아래로 가십시오.`] };
}
// ★★[T2497 2027-01-01 · PM 카드] 쉼터가 멀면 가까이에 모닥불 — 봄 광산4 손님이 가던 길을 버리고 642걸음 밖 쉼터로 되돌아갔다(보고/T2493 5절).
//   쉼터까지 걷는 초 ↔ 불을 놓는 초(재료를 가졌으면 단추 · 없으면 그 나무까지 걷기 + 베기 · 벨 연장도 없으면 그 재료 줍기까지 · 마을 땅이면 빈 땅까지)를 견줘, 불이 `ONB_COLD_SPARE` 초 넘게 빠를 때만 불 칸. 한번 나서면(`coldGo`) 여유 없이 견준다 — 두 말이 번갈아 뜨지 않게.
//   낼 나무 · 터에 쓸 나무를 태우면 다시 베는 초도 친다. 추위가 체력을 깎는 단계면 안 친다 — 둘 다 얼어 있는 초에 비례해 깎이므로 먼저 데워지는 쪽이 낫고, 나무는 나중에 다시 벤다.
//   재료 자리를 모르면 종전대로 쉼터.
let onbColdGo = false;
function onbColdNote(p) { if (!(p && p.payPack)) onbColdGo = !!(p && p.coldFire); }
function onbColdFireSec(I) {   // 가까이에 모닥불을 놓는 초 | null(재료 자리를 모름)
  const BR = I.bldRecipes || {}, T = I.toolCfg || {}, V = T.verbs || {}, bag = I.bag || {}, me = I.me, cell = I.wordsCell, ck = Object.keys(BR).find((k) => BR[k] && BR[k]._buildType === 'campfire');
  if (!ck || !me || !(cell > 0)) return null;
  const sps = onbNearSps(I, 0), calm = ((I.bodyNeed || {}).cold | 0) < ONB_BODY_DRAIN, trip = onbTripHold(I), lot = onbLotHold(I) || {}, far = (types) => { const q = types.length && I.nearRes ? I.nearRes(types) : null; return (q && !q.cut && !q.land) ? Math.hypot(q.x - me.x, q.y - me.y) / cell : NaN; };
  let sec = ONB_TOOL_PICK_SEC, go = false;
  for (const k of Object.keys(BR[ck])) {
    const n = BR[ck][k]; if (k[0] === '_' || typeof n !== 'number') continue;
    const have = Math.floor(+bag[k] || 0), lack = have < n, hold = calm ? Math.max(trip[k] | 0, lot[k] | 0) : 0; if (!lack && have - Math.min(have, hold) >= n) continue;
    const w = (T.via || {})[k]; let d = far(w ? [w.res] : (T.bare || {})[k] || []);
    if (!(d >= 0) && w && w.res === ONB_REACH_TREE && I.reach) { const A = I.reach(ONB_REACH_TREE); if (A && A.ok && !A.out) d = A.here ? 0 : +A.steps || 0; }
    if (!(d >= 0)) return null;
    if (w && V[w.verb] && !onbToolHas(I, [V[w.verb].make].concat(V[w.verb].ok || []), false)) {   // 벨 연장부터
      const c = ((I.recipes || {})[V[w.verb].make] || {}).cost || {}; sec += ONB_TOOL_PICK_SEC;
      for (const q of Object.keys(c)) { const m = c[q] - Math.floor(+bag[q] || 0); if (!(m > 0)) continue; const e = far((T.bare || {})[q] || []); if (!(e >= 0)) return null; sec += e / sps + m * ONB_PICK_SEC; }
    }
    sec += (lack ? d : d + d) / sps + (w ? ONB_TOOL_DIG_SEC : (n - have) * ONB_PICK_SEC); if (lack) go = true;
  }
  const S = (!go && I.fireSpot) ? I.fireSpot(me, true) : null; if (!S) return sec;   // 나무까지 가면 그 자리는 마을 땅 밖이다(`nearRes` 가 땅 안 나무를 뺀다)
  const q = S.x != null ? S : S.out; return q ? sec + q.steps / sps : null;
}
function onbColdFire(I, K, steps, at) {   // 쉼터(걸음 수)보다 모닥불이 빠르면 불 칸 | null
  if (!(steps > 0) || I.indoor) return null;
  const sec = onbColdFireSec(I); if (sec == null || !(sec + (I.coldGo ? 0 : ONB_COLD_SPARE) < steps / onbNearSps(I, 0))) return null;
  const fp = onbFirePlan(Object.assign({}, I, { myFire: null, fireSpot: I.fireSpot ? (q) => I.fireSpot(q, true) : null }), K); if (!fp || fp.noTree) return null;
  const a = (fp.target && fp.noun) ? at(fp.noun, fp.target) : null;
  return Object.assign(fp, { body: 'cold', coldFire: true, coldWay: ((I.bodyNeed || {}).cold | 0) >= ONB_BODY_DRAIN ? sec * onbNearSps(I, 0) : steps, where: a ? a.where : null, guide: [`몸이 춥습니다. 쉼터는 ${Math.round(steps)}걸음이라 가까이에 모닥불을 피우는 편이 빠릅니다. ${a ? a.txt : ''}`].concat(fp.guide || []) });
}
// ★[T2173] "쉬어 가기" 아래 한 줄 — 몸이 멀쩡하고(단계 0 · 1) 가방에 먹을 것이 없으면 다음에 떨어질 것(먹을 것)을 미리: 본 덤불(남의 땅 밖 · 곧게 닿는 것 · `onbNearRes`) 쪽 + 걸음
//   가방에 먹을 것이 있거나 덤불이 안 보이면 null(종전 칸 그대로 · 바이트 같음).
function onbRestFood(I, K) {
  const B = I.bodyNeed || {};
  if (!I.bag || !I.nearRes || (B.thirst | 0) >= ONB_BODY_STEP || (B.hunger | 0) >= ONB_BODY_STEP || (B.cold | 0) >= ONB_BODY_STEP) return null;
  const FX = I.foodFx || {}, bag = I.bag;
  const eat = (k) => !!(FX[k] && Math.round(+FX[k].hunger || 0) >= 1);
  if (Object.keys(bag).some((k) => (bag[k] || 0) >= 1 && eat(k))) return null;
  const bare = (I.toolCfg && I.toolCfg.bare) || {};
  const foods = Object.keys(bare).filter(eat);
  const types = []; for (const k of foods) for (const t of bare[k] || []) if (types.indexOf(t) < 0) types.push(t);
  const r = types.length ? onbViewFood(I, types) : null, S = onbStashOf(I);
  if (S && (!r || r.land || r.cut || r.far || S.sec <= onbNewFoodSec(I, { stage: 'eat', foodAt: true, target: { x: r.x, y: r.y } }, S.h, r.type))) return { noun: '', target: null, line: ['가방에 먹을 것이 없습니다. ', onbStashTxt(I, S)] };   // ★[T2411]
  if (!r || r.land || r.cut) return null;
  const ko = (k) => (I.itemKo ? I.itemKo(k) : String(k));
  const jo = (w, a, b) => (typeof vvJosa === 'function' ? vvJosa(w, a, b) : a);
  const noun = onbResKo(I, r.type), fk = foods.find((f) => (bare[f] || []).indexOf(r.type) >= 0), f = fk ? ko(fk) : '먹을 것';
  if (r.far) return { noun, target: null, line: ['가방에 먹을 것이 없습니다. ', `${r.far} ${noun} 곁에서 `, K('E'), ` 키로 ${f}${jo(f, '을', '를')} 얻어 두십시오.`] };
  return { noun, target: { x: r.x, y: r.y }, line: ['가방에 먹을 것이 없습니다. ', `${noun} 곁에서 `, K('E'), ` 키로 ${f}${jo(f, '을', '를')} 얻어 두십시오.`] };
}
// ★[T2365 ㉱ · PM 카드] 화면에 그려지는 먹을 자리 — 없고 그 밖에 받은 자리만 있으면 곧은 방향으로 이끌지 않고 서버가 답한 걸어서 닿는 먹을 것(칸 물음 `food`)을 { type, far: 글 } 로 · 답이 없으면 null
function onbViewFood(I, types) {
  const r = I.nearRes(types, ONB_VIEW);
  if (r || !I.reach) return r || null;
  const q = I.nearRes(types); if (!q || q.land || q.cut) return null;
  const A = I.reach(ONB_REACH_FOOD), t = (A && A.ok && A.res) ? onbReachTxt(I, ONB_REACH_FOOD, onbResKo(I, A.res)) : null;
  return t ? { type: A.res, far: t } : null;
}
// 단계 고르기 — **순수 함수**(입력 한 벌 → 계획 한 벌 · DOM 0). 하네스(`test-t1064-next-step`)가 제품 글자 그대로 부른다.
//   I = { state, arrive, greet, nearVid, me:{x,y}, off:{x,y}, anchor(vid) → {x,y,name} 절대, itemKo(k) }
//   돌려주는 것 = { stage, place, item, guide:[글자 | {k:단축키}], target:{x,y} 절대 | null }
// ══ ★★[T2188 2026-12-13 · PM 결정 · T2181 덧 "부탁 칸이 가장 긴 멈춤 — 손님은 마을 한복판에서 Shift N 만 누름"] 부탁 칸이 그 물건을 얻는 걸음을 바로 건다 ══════
//   ① 부탁 고르기 — 서 있는 마을 판(받은 게시판 · 칸이 조용히 물은 판)이 먼저 · 없으면 인사한 마을 판 · 그것도 없으면 촌장이 건넨 첫 부탁 하나.
//     열린 부탁이 여럿이면 빈손에서 가까운 것부터: 가방에 다 있음 < 맨손(welcome `nextTool.bare`) < 돌 연장(`nextTool.via` — 도구 문) < 곡괭이(광석) < 사냥(가죽) · 같은 갈래면 갚는 수 큰 것.
//   ② 걸음 — 다 있음 → 마을 한복판 + [Shift N] / 맨손 → 그 자연물 쪽 + [E](`onbBareWhere`) / 도구 문 → 도구 사다리(`onbToolPlan` · 재료 "어디서" 줄) → 든 뒤엔 본 나무 · 바위 쪽 + [E]
//     / 광석 · 가죽 → 표에 있는 사실 한 줄(곡괭이 값 = 레시피 · 싸움 도구 = `nextTool.verbs.attack`) — 광맥 쪽은 서버가 안 실어 말하지 않는다.
//   ③ 내는 마을이 300걸음 넘게 멀면 "다 모으면 …" 줄은 다 모은 뒤에만(T2185 그림 — 농촌13 안에서 "농촌22 마을은 남쪽으로 1737걸음").
//   ★순수 함수(입력 → 한 칸 · DOM 0) · 새 표 0 · 새 짐 0 — 하네스(`test-t2163-body-step` ⑩)가 제품 글자 그대로 부른다. null = 종전 부탁 칸 그대로.
const ONB_QUEST_FAR = 300;   // 걸음 — 이보다 먼 마을은 "다 모으면 그 마을" 줄을 다 모은 뒤에만(PM 결정 4)
function onbQuestTier(I, k, remain) {
  const T = (I && I.toolCfg) || {}, bag = I.bag || {};
  if (Math.floor(bag[k] || 0) >= remain) return 0;
  if ((T.bare || {})[k] && (T.bare[k] || []).length) return 1;
  if ((T.via || {})[k] && (T.verbs || {})[T.via[k].verb]) return 2;
  if (/^ore(_|$)|_ore$/.test(k)) return 3;
  return 4;
}
// ★★[T2366 2026-12-24 · PM 카드] 광석 부탁끼리는 빨리 캘 수 있는 것부터(종전 = 삯 큰 것 — 어촌1 금 54분을 구리 3분보다 · 임업1 은 512분을 납 33분보다 먼저 권했다).
//     기대 분 = 걸음 분 + 하나 캐는 분 × 모자란 수 − 이미 캔 분(서버 칸 물음 `ores` — 부탁 전부를 한 번에). 걸어서 닿는 광맥이 없는 것은 닿는 것 뒤로. 답이 오기 전 · 답에 없는 품목은 종전 차례(삯).
//     60분을 넘으면 `long` — 글에 "여러 날 걸리는 부탁입니다" 한 마디. 나무 · 돌처럼 걸음이 있는 다른 부탁은 이미 광석보다 앞이고, 칸이 얻는 길을 못 말하는 부탁(가죽 · 고기 …)은 종전처럼 광석 뒤다.
const ONB_ORE_LONG = 60;   // 분
const onbIsOre = (k) => /^ore(_|$)|_ore$/.test(String(k));
function onbOreMins(I, rows, vid, st) {   // ★[T2412] st.wait = 이 물음의 답이 아직 없음(물음을 안 받는 들판 `out` 은 기다림이 아니다)
  //   vid = 부탁을 건 마을(★[T2410] 거기서 걸어서 닿으면 어디서 묻든 「있음」) → { 품목: 기대 분 | null(닿는 광맥 없음) } — 답에 없는 품목은 칸도 없음
  const ks = [...new Set(rows.map((r) => r.item).filter(onbIsOre))].sort(), need = {}, out = {};
  for (const r of rows) if (onbIsOre(r.item)) need[r.item] = Math.max(need[r.item] || 1, onbOreNeed(I, r));   // ★[T2412] 모자란 수 — 서버가 "걸음 + 그만큼 캐는 분"이 짧은 광맥을 고른다
  const A = (ks.length && I.reach) ? I.reach(ONB_REACH_ORES, ks.join(','), vid, need) : null, L = (A && A.list) || {};
  if (st) st.wait = !!(ks.length && I.reach && (!A || (!A.out && A.item !== ks.join(','))));
  if (st) st.first = st.wait && (I.oreSaid == null || I.oreSaid !== vid);   // ★[T2427] first = 이 마을의 광석 걸음을 아직 한 번도 안 말했음(촌장이 말한 하나만 답을 받고 게시판을 봐 다시 묻는 동안도 — 가을 어촌1 이 30초 섰다)
  for (const r of rows) {
    const q = L[r.item]; if (q === undefined || !onbIsOre(r.item)) continue;
    const n = onbOreNeed(I, r); if (st && q) (st.walk || (st.walk = {}))[r.item] = +q.walk || 0;   // ★[T2474] 돌아오는 걸음 몫
    out[r.item] = q ? Math.max(0, +q.walk + (q.first >= 0 ? q.first : q.one) + q.one * (n - 1) - (+q.dug || 0)) : null;   // ★[T2407] 첫 하나 = 모인 몫 · 하나 무게 밑은 0개인 내림까지 셈한 분(서버 `first`)
  }
  return out;
}
// ★★[T2461 2026-12-30 · PM 카드] 광석 부탁이 얼마나 걸리나 — 고르기는 이미 이 분으로 했는데(T2366 · T2412) 말은 60분을 넘을 때 "여러 날"뿐이라 4분짜리 구리와 53분짜리 은이 같은 글로 들렸다. 부탁 머리에 한 마디 붙인다.
//     m = `onbOreMins` 의 기대 분(걷기 + 캐기 · 이미 캔 몫을 뺌) — 곡괭이 만드는 시간은 안 들어 있어, 없으면 그렇게 말한다. 닿는 광맥이 없거나 답 전이면 빈 글.
//     10분 안은 1분 · 한 시간 안은 5분 · 그 위는 시간으로 — 한 걸음마다 수가 바뀌어 읽히지 않게.
function onbOreTime(I, m, r) {
  if (!Number.isFinite(m)) return '';
  const q = Math.max(1, m < 10 ? Math.round(m) : Math.round(m / 5) * 5), n = onbOreNeed(I, r);
  return `${onbToolHas(I, ['pickaxe'], false) ? '' : '곡괭이가 있으면 '}${n > 1 ? `${n}개` : '한 개'} 얻는 데 보통 ${q < 60 ? `${q}분` : `${Math.round(q / 60)}시간`}쯤 걸립니다. `;
}
const onbOreNeed = (I, r) => Math.max(1, (r.remain | 0) - onbAskHave(I.bag, r).have);   // ★[T2407] 가려낸 꼴(금 · 은)로 가진 것도 센다
// ★★[T2378 2026-12-25 · PM 카드] 가죽 · 고기 부탁 — 서버가 짐승에서 얻는 꼴(무두질 가죽 · 모피 · 사슴·들짐승고기)도 받는다. 줄의 `part` { 품목: 그 하나의 몫 } 으로 서버 납품(`events.js _pickGive`)과 같은 셈을 한다.
//     → { have: 부탁에 세는 수, got: { 품목: 가방 낱개 } } · `part` 가 없는 줄은 받는 품목 낱개의 합.
function onbAskHave(bag, r) {
  const got = {}; let c = 0;
  for (const x of (Array.isArray(r.give) && r.give.length) ? r.give : [r.item]) { const q = Math.floor(+((bag || {})[x]) || 0); if (q > 0) { got[x] = q; c += q * ((r.part && r.part[x]) || 1); } }
  return { have: Math.max(0, Math.ceil(c - (+r.slack || 0) - 1e-9)), got };   // ★[T2386] slack = 앞 납품의 올림에 이미 쳐 준 끝수
}
// ★★[T2402 2026-12-26 · PM 카드] 상한 것은 마을이 안 받는다 — 부탁 셈에서 뺀다(종전엔 상한 날고기도 "다 모았습니다. 납품하십시오"라 하고 문은 거절했다).
//     서버 판정(`zone.js _spoiledGuardItems`)과 같은 자: 그 품목의 가장 오래된 묶음이 상했으면 그 품목은 통째로 못 낸다. 상한 것이 없으면 받은 `I` 그대로.
function onbAskI(I) {
  const bag = (I && I.bag) || {}, lots = (I && I.lots) || {};
  const rot = Object.keys(bag).filter((k) => Math.floor(+bag[k] || 0) >= 1 && Array.isArray(lots[k]) && lots[k][0] && lots[k][0].stage === 'spoiled');
  //   ★[T2404] 앞 묶음은 성한데 뒤 묶음이 상했으면 성한 것까지만 센다(서버 `_soundHead` 와 같은 셈 — 문도 거기까지만 받고 삯을 준다)
  const part = {};
  for (const k of Object.keys(bag)) { const L = lots[k], i = Array.isArray(L) ? L.findIndex((l) => l && l.stage === 'spoiled') : -1; if (i > 0) { const s = Math.floor(L.slice(0, i).reduce((q, l) => q + (+l.n || 0), 0) + 1e-6); if (s < Math.floor(+bag[k] || 0)) part[k] = s; } }
  if (Object.keys(part).length) I = Object.assign({}, I, { bag: Object.assign({}, bag, part) });
  if (!rot.length) return I;
  const b = Object.assign({}, I.bag); for (const k of rot) delete b[k];
  return Object.assign({}, I, { bag: b, rot: (I.rot || []).concat(rot) });
}
function onbRotTxt(I, gv) {   // 그 부탁이 받는 품목 가운데 가방에서 상한 것 — 까닭 한 줄(없으면 빈 글)
  const r = ((I && I.rot) || []).filter((k) => (gv || []).indexOf(k) >= 0).map((k) => (I.itemKo ? I.itemKo(k) : String(k)));
  if (!r.length) return '';
  return `가방의 ${r.join(' · ')}에 상한 것이 있어 마을이 받지 않습니다. 상한 것은 버리십시오. `;
}
// ★★[T2407 2026-12-26 · PM 카드] 가려냈지만 아직 하나가 못 된 광석 몫 한 마디(서버 짐 줄 `orePart`) — 낱개가 돼야 낼 수 있다고 같이 말한다(모인 kg 으로 낼 수 있는 것처럼 읽히지 않게)
function onbOrePart(I, r) {
  const P = (I && I.orePart) || [], q = P.find((x) => x.k === r.item || (r.give || []).indexOf(x.k) >= 0);
  return q ? `지금까지 ${q.ko} ${q.txt}을 모았습니다. ${I.oreOne}kg이 모여 1개가 되어야 낼 수 있습니다. ` : '';
}
function onbQuestPick(I, rows, skip, vid) {   // ★[T2365 ㉮] skip = 걸어서 닿는 나무가 없어 넘긴 물건 { 품목: 1 }
  const open = (rows || []).filter((r) => r && (r.remain | 0) > 0), C = [];
  for (const r of open) {
    const gv = (Array.isArray(r.give) && r.give.length) ? r.give : [r.item];
    if (r.part) { C.push({ r, k: gv[0], t: onbAskHave(I.bag, r).have >= (r.remain | 0) ? 0 : 4, rw: +r.rewQty || 0 }); continue; }   // ★[T2378] 섞어 모은 것도 한 부탁으로 센다
    for (const k of gv) {
      if (skip && (skip[k] || (k !== r.item && skip[r.item]))) continue;
      const t = onbQuestTier(I, k, r.remain | 0);
      if (t > 3 && k !== r.item && onbIsOre(r.item)) continue;   // ★[T2366] 가려낸 꼴(금 · 은 …)은 다 가졌을 때만 — 얻는 길은 그 광석의 길
      C.push({ r, k, t, rw: +r.rewQty || 0 });
    }
  }
  const lo = C.reduce((a, c) => Math.min(a, c.t), 9), st = {}, M = lo === 3 ? onbOreMins(I, open, vid, st) : {};   // 더 가까운 부탁이 있으면 안 묻는다
  //   ★[T2407 ④] 여러 날 걸리거나 닿는 광맥이 없는 광석뿐이면 걸어서 닿는 갯벌의 소금도 그 앞
  const late = (m) => m === null || m > ONB_ORE_LONG, salt = C.some((c) => c.t === 3 && late(M[c.k])) && C.some((c) => c.k === ONB_SALT) && I.reach ? I.reach(ONB_REACH_TIDAL) : null;
  let best = null;
  for (const c of C) {
    const m = c.t === 3 ? M[c.k] : undefined;
    c.late = late(m);
    c.wait = c.t === 3 && m === undefined && !!st.wait; c.first = c.wait && !!st.first;   // ★[T2412] 답 전 — 몇 분짜리인지 모르는 광석을 삯만 보고 권하지 않는다
    c.o = m === null ? 3.5 : c.t; c.m = m == null ? Infinity : m; if (m > ONB_ORE_LONG) { c.long = true; c.o = 3.3; } else if (m > ONB_HOME_ORE_MIN) c.o = 3.21;   // ★[T2461] 15분(집 선 사람에게 권하는 그 수) 넘게 걸리는 광석은 물고기 부탁 뒤 — 곡괭이 만드는 때는 이 분에 안 들어 있다
    if (c.t > 3) c.o = onbIsFishAsk(c.k, c.r.give) ? 3.2 : c.k === ONB_SALT ? (salt && salt.ok ? 3.25 : 3.7) : c.t;   // ★[T2374 ㉢] 걸음을 말할 수 있게 된 부탁 — 물고기는 여러 날 걸리는 광석 앞 · 소금은 광석 뒤 · 길 없는 것 앞
    if (!best || c.o < best.o || (c.o === best.o && (c.m < best.m || (c.m === best.m && c.rw > best.rw)))) best = c;
  }
  return best;
}
// ★[T2195] 물건 k 를 얻는 한 걸음(부탁 칸 · 터 칸이 같이 부른다) — t 1 맨손(그 자연물 쪽 + [E]) · t 2 도구 문(사다리 → 든 뒤엔 본 자연물 쪽 + [E]) · 그 밖 null.
//   pre = 칸 머리(무엇을 몇 개 · 지금 몇 개) · tail = 끝에 붙는 글 조각(다 모으면 어디서) · base = 칸 이름 · 꼬리표(stage · item · qVid …). 순수 함수 · 새 수 0.
function onbGetStep(I, K, k, t, pre, tail, base) {
  const T = (I && I.toolCfg) || {};
  const ko = (x) => (I.itemKo ? I.itemKo(x) : String(x));
  const jo = (w, a, b) => (typeof vvJosa === 'function' ? vvJosa(w, a, b) : a);
  const L = ko(k), tl = (tail || []).filter((x) => x !== '' && x != null);
  const join = (str) => (tl.length && typeof tl[0] === 'string') ? [str + tl[0]].concat(tl.slice(1)) : [str].concat(tl);
  if (t === 1) {
    const s = onbBareWhere(I, [k]);
    if (!s) return null;
    const noun = s.reed ? ONB_REED_NOUN : ko(s.res);
    if (s.reed && s.at) return Object.assign({}, base, { noun, target: { x: s.at.x, y: s.at.y }, guide: [`${pre}${onbReedTxt(L, jo)}`, K('E')].concat(join(ONB_REED_ACT)) });   // ★[T2212]
    const rf = onbReedFar(I, K, s);   // ★[T2334] 철 밖 — 안 보이는 갈대 물가
    if (rf) return Object.assign({}, base, { noun, target: null, guide: [pre + rf[0], rf[1]].concat(join(rf[2])) });
    return Object.assign({}, base, { noun, target: s.at ? { x: s.at.x, y: s.at.y } : null, ...(onbPickOf(I, s) ? { pickAim: onbPickOf(I, s) } : {}),
      guide: [`${pre}${L}${jo(L, '은', '는')} ${noun} 곁에서 `, K('E')].concat(join(` 키로 얻습니다.${s.at ? '' : ' ' + onbLookTxt(I, noun, s.cut, s.land)}`)) });
  }
  const w = (T.via || {})[k], v = w ? (T.verbs || {})[w.verb] : null;
  if (t !== 2 || !v) return null;
  const none = onbNoTreeFor(I, w.res), tp = none ? null : onbToolPlan(Object.assign({}, I, { need: { verb: w.verb } }));
  if (tp) { tp.guide = [pre].concat(tp.guide); for (const x of Object.keys(base)) if (x !== 'stage' && x !== 'item' && !(x === 'target' && !base.target)) tp[x] = base[x]; return tp; }   // ★[T2414] 부르는 쪽의 빈 목표가 도구 재료 자리(덤불 · 바위 쪽과 걸음)를 지우지 않는다 — 여름 임업1 이 이웃 마을에서 14걸음 옆 덤불을 두고 12분 섰다
  const noun = ko(w.res), at0 = I.nearRes ? I.nearRes([w.res]) : null, at = (at0 && !at0.cut && !at0.land) ? at0 : null;
  return Object.assign({}, base, { noun, target: at ? { x: at.x, y: at.y } : null, ...(none ? { noTree: true } : {}),
    guide: [`${pre}${noun} 곁에서 `, K('E')].concat(join(` 키로 ${v.act} 수 있습니다.${at ? '' : ' ' + onbLookTxt(I, noun, !!(at0 && at0.cut), at0 && at0.land, w.res)}`)) });
}
// ★★[T2358 ㉢ · PM 카드] 곡괭이를 가진 뒤 광석 부탁의 다음 걸음 — 손에 들기 → 그 광물이 나는 걸어서 닿는 가장 가까운 광맥의 쪽 · 걸음(서버 칸 물음 `vein` · 클라는 광맥 자리를 모른다) → 광맥 위에서 [E].
//     뿌리(보고/T2353 §5): 칸이 「광맥에서 곡괭이로 캡니다」에서 가을 임업1 26.1분 · 어촌1 14.6분 · 겨울 임업1 13.1분 섰다.
//     짐이 채굴 문턱(답의 `pack` — 서버 `mineOreCell` 과 같은 식)을 넘으면 E 가 안 캐므로 내려놓을 것을 먼저 말한다(가을 임업1 이 광맥 위에서 5분 헛누름).
//     닿는 광맥이 없다고 답이 오면 다른 부탁으로 · 답 전이나 물음을 안 받는 들판(`out`)이면 null(종전 한 줄).
// 광맥에서 캐려면 내려놓을 것 | null — 부탁 품목은 빼고 연장 재료(잔가지 · 풀 · 자갈)는 셋씩 남기고 가장 무거운 더미부터 · 내려놓을 것이 없으면 k = null(캔 돌덩이만 남음)
const ONB_PACK_KEEP = { twig: 3, fiber: 3, pebble: 3 };   // 낚싯대 · 돌연장 한 벌 몫 — 다 내려놓게 했더니 배고플 때 낚싯대를 못 만들었다(T2358 가을 임업1)
//   `also` = 그 부탁이 받는 다른 꼴(가려낸 금 · 은 — 서버 게시판 줄 `give` · T2364) — 캐 온 것을 내려놓으라고 하지 않는다
//   ★[T2390 · PM 카드] 가장 무거운 더미부터 — 먹을 것도 센다. 먹을 것 · 둘레에서 다시 못 줍는 것(= 삯 · 만든 것 · 씨앗)은 제 집터 바닥에 둔다(`lot` — 거기 둔 짐은 안 사라짐 · T2224).
//     뿌리(보고/T2388): 삯 곡식 28개(20 kg)를 진 광산4 손님에게 가방에 있지도 않은 "돌을 내려놓으십시오"만 34분.
//     집터가 없으면 버려도 되는 것만 고르고, 그것도 없으면 stuck(칸이 그 부탁을 넘긴다). 둘 것은 먹을 몫 셋만 남기고 다 둔다(모자란 만큼만 덜면 한 덩이 캘 때마다 다시 오간다).
//     → { k, n, kg, max, lot, stuck, top: 가장 무거운 더미 { k, n, kg } }
const ONB_PACK_FOOD = 3;
function onbVeinPack(I, A, want, also, give) {   // ★[T2452] give = 이번에 낼 수 — 부탁받은 품목(want · also)을 합쳐 이만큼만 지키고 남는 것은 던다(안 주면 종전: 다 지킨다)
  const P = A && A.pack, bag = (I && I.bag) || {}, T = (I && I.toolCfg) || {}, home = !!(I && I.lotFloor && I.packLot);
  if (!P || !P.w || !(P.max > 0)) return null;
  const W = (k) => (P.w[k] != null ? +P.w[k] : (I.weights && I.weights[k] != null ? +I.weights[k] : 1));
  let kg = 0, best = null, top = null, left = give;
  for (const k of give > 0 ? [want].concat(Object.keys(bag).filter((x) => x !== want)) : Object.keys(bag)) {
    const n = +bag[k] || 0, m = n * W(k); if (!(m > 0)) continue;
    kg += m;
    let hold = 0;
    if (k === want || (also && also.indexOf(k) >= 0) || k === 'ore_chunk') {
      if (!(give > 0) || k === 'ore_chunk') continue;
      hold = Math.min(left, Math.floor(n)); left -= hold; if (hold >= Math.floor(n)) continue;
    }
    if (!top || m > top.kg) top = { k, n: Math.floor(n), kg: m };
    const fx = (I.foodFx || {})[k], food = !!(fx && +fx.hunger > 0), lot = food || (home && !(ONB_PACK_KEEP[k] || (T.bare || {})[k] || (T.via || {})[k]));
    const c = food ? Math.min(Math.floor(n) - Math.max(hold, ONB_PACK_FOOD), onbFoodSpare(I, k)) : Math.floor(n) - Math.max(hold, ONB_PACK_KEEP[k] || 0);   // ★[T2451] 하루치 밑으로는 안 던다
    if (c > 0 && (home || !food) && (!best || c * W(k) > best.m)) best = { k, m: c * W(k), n: c, lot };
  }
  if (I.carry && Number.isFinite(I.carry.rest)) kg = Math.max(0, kg + I.carry.rest);   // ★[T2396] 가방 밖의 몫(도구 · 입은 것)까지 = 화면 짐 줄의 그 수 = 캐는 문이 막는 수(서버 `carry.totalKg`)
  const max = (P.cap && I.carry && +I.carry.cap > 0) ? +I.carry.cap : P.max;   // ★[T2403] 문턱 = 짐 줄의 한도(지게 포함) — 광맥 답은 칸을 옮겨야 다시 오므로 지게를 막 졌으면 짐 줄이 더 새것
  if (!(kg > max + 1e-6)) return null;
  const n = !best ? 0 : best.lot ? best.n : Math.min(best.n, 99, Math.ceil((kg - max) / W(best.k) - 1e-9));
  return { k: best ? best.k : null, n, kg, max, lot: !!(best && best.lot), stuck: !best && !(+bag.ore_chunk > 0), top };
}
// ★★[T2451 2026-12-30 · PM 카드] 짐을 덜라는 칸과 도로 가져오라는 칸이 같은 자를 읽는다 — 가방의 먹을 것이 하루치인가(먹을 것 마련 `onbSelfFoodPlan` 의 문 그 셈).
//     뿌리(봄 어촌1 · 보고/T2451): 짐 덜기는 낱개 셋만 남기면 된다고 보고 구운 쏘가리 하나를 집터에 두게 했고, 그러면 하루치가 안 돼 곧바로 「둔 구운 쏘가리 가져오기」가 섰다. 집 지은 뒤 21분을 오가다 이웃 마을로 못 떠났다.
//   `onbDayBag` = { dayH: 하루치 허기(0 = 표 없음), bagH: 가방의 성한 먹을 것 허기 합 } · `onbFoodSpare` = 먹을 것 k 가운데 덜어도 하루치가 남는 수(안 세는 것 — 날 물고기 · 안 성한 것 — 은 종전대로 다).
function onbDayBag(I, but) {   // but = 이미 덜기로 한 것 { 품목: 수 }
  const FX = I.foodFx || {}, bag = I.bag || {}, dayH = (FX.food && +FX.food.hunger > 0) ? +FX.food.hunger : 0, raw = {};
  for (const r of Object.values(I.cookRecipes || {})) if (r && r.forItem) raw[r.forItem] = 1;
  const of = (k) => ((FX[k] && +FX[k].hunger > 0 && !raw[k] && onbFresh(I, k)) ? onbFreshN(I, k, +bag[k] || 0) : 0);
  return { dayH, of, bagH: Object.keys(bag).reduce((a, k) => { const n = of(k); return n > 0 ? a + Math.max(0, n - ((but && but[k]) || 0)) * +FX[k].hunger : a; }, 0) };
}
function onbFoodSpare(I, k, but) {
  const D = onbDayBag(I, but), n = D.of(k), all = Math.floor(+(I.bag || {})[k] || 0);
  if (!(D.dayH > 0) || !(n > 0)) return all;
  return Math.max(0, Math.min(all, Math.floor((D.bagH - D.dayH) / +I.foodFx[k].hunger + 1e-9)));
}
// ★[T2390] 짐을 둘 제 집터 — 가장 가까운 개인 사유지 칸(가운데 · 절대 px)과 "지금 선 자리에 내려놓으면 집터 안에 떨어지나"(서버 `_spawnGroundItems` 는 발밑 가로 ±8 · 아래 8 ~ 16 px 에 놓는다) | null
function onbPackLot(c, off, me) {
  const t = onbMyClaim(c, off, me);
  if (!t) return null;
  const who = (typeof myPlayerId !== 'undefined' && myPlayerId) || (typeof myUsername !== 'undefined' && myUsername) || null;
  const mine = []; for (const cl of c.claims.values()) if (cl && cl.ownerPid === who && cl.kind === 'personal') mine.push(cl);
  const on = (x, y) => mine.some((cl) => x >= cl.x + off.x && x < cl.x + off.x + cl.w && y >= cl.y + off.y && y < cl.y + off.y + cl.h);
  const n9 = onbMyLot9(c, off, me) || t;   // 아홉 칸이면 그 가운데로 — 가장자리 칸에 내려놓으면 밖으로 떨어질 수 있다
  return { x: n9.x, y: n9.y, on: [-8, 8].every((dx) => [8, 16].every((dy) => on(me.x + dx, me.y + dy))) };
}
// ★[T2390] 짐이 무거워 못 캐는 걸음 — 둘 것이면 집터로(닿으면 단추) · 버려도 되는 것이면 그 자리에 · 덜 것이 없으면 사실만 말하고 noWay(부르는 쪽이 다음 할 일로 넘긴다)
function onbPackStep(I, K, D, L, head, base) {
  const ko = (x) => (I.itemKo ? I.itemKo(x) : String(x)), jo = (w, a, b) => (typeof vvJosa === 'function' ? vvJosa(w, a, b) : a);
  const why = `짐이 무거워 ${L}${jo(L, '을', '를')} 캘 수 없습니다(지금 ${+D.kg.toFixed(1)} kg · ${+D.max.toFixed(1)} kg까지). `;
  if (!D.k && !D.stuck) return Object.assign({}, base, { veinStep: 'pack', guide: [`${head}${why}캔 돌덩이를 `, K('O'), ' 키로 가려내고 돌은 내려놓으십시오.'] });
  if (D.stuck) {
    const h = D.top ? `가장 무거운 것은 ${ko(D.top.k)} ${D.top.n}개(${Math.round(D.top.kg)} kg)입니다. ` : '', fx = D.top && (I.foodFx || {})[D.top.k];
    const eat = !(fx && +fx.hunger > 0) ? '' : I.packLot ? '먹으면 줄어듭니다. ' : '먹으면 줄어들고, 집터를 잡으면 거기 둘 수 있습니다. ';   // 곳간 기부는 되찾지 못하므로 권하지 않는다(PM)
    return Object.assign({}, base, { veinStep: 'pack', noWay: true, packNote: `${why}${h}${eat}`, guide: [`${head}${why}${h}${eat}`.trim()] });
  }
  const what = `${ko(D.k)} ${D.n}개`, drop = { btn: 'drop', btnLabel: `${what} 내려놓기`, dropLot: { item: D.k, n: D.n } };
  if (!D.lot) return Object.assign({}, base, { veinStep: 'pack', guide: [`${head}${why}${what}를 내려놓으십시오.`] }, drop);
  const keep = '집터에 둔 짐은 사라지지 않지만 다른 사람이 주울 수 있습니다.';
  if (I.packLot.on) return Object.assign({}, base, { veinStep: 'pack', guide: [`${head}${why}여기가 내 집터입니다. ${what}를 내려놓으십시오. ${keep}`] }, drop);
  const w = onbWordsWhere(I, '내 집터', I.packLot);
  return Object.assign({}, base, { veinStep: 'pack', packGo: true, noun: '내 집터', target: { x: I.packLot.x, y: I.packLot.y },
    guide: [`${head}${why}${what}를 집터에 두고 오십시오. ${w ? '' : '내 집터는 화살표 쪽입니다. '}${keep}`] });
}
// 광맥 칸에서 곡괭이를 든 채 E 를 누르면 서버는 광맥을 먼저 캔다(`mineOreCell` 이 줍기보다 앞) — 그 칸에 덤불이 있으면 잔가지가 끝내 안 나온다(가을 임업1 18분 · 허기 0).
//   클라는 광맥 자리를 모르므로 서버의 채굴 알림이 온 칸을 적어 두고, 그 칸에서 캐기가 아닌 [E] 걸음이 서면 손 비우기를 먼저 말한다.
let onbMineAt = null;   // 채굴 알림이 온 칸 { x, y }(절대 칸)
function onbMineNote(text) {
  if (typeof text !== 'string' || !/(?:^|\s)(캐는 중|돌덩이|짐이 가득|이 자리는 다)/.test(text) || typeof myAbsPredicted === 'undefined' || !myAbsPredicted) return;
  onbMineAt = { x: Math.floor(myAbsPredicted.x / 32), y: Math.floor(myAbsPredicted.y / 32) };
}
function onbMineHand(p, I) {
  if (!p || p.veinStep || p.body === 'thirst' || !onbMineAt || !I || !I.me || !I.held || !Array.isArray(p.guide) || !p.guide.some((x) => x && x.k === 'E')) return p;
  if (Math.floor(I.me.x / 32) !== onbMineAt.x || Math.floor(I.me.y / 32) !== onbMineAt.y) return p;
  const t = (I.tools || []).find((q) => q && q.id === I.held);
  if (!t || t.type !== 'pickaxe') return p;
  if (onbAimPick(p, I)) return p;   // ★[T2460] 지목한 자연물은 광맥보다 먼저다(서버 `tryGather` 의 지목 갈래)
  if (p.target ? Math.hypot(p.target.x - I.me.x, p.target.y - I.me.y) > ONB_HELD_REACH : /\d+걸음입니다/.test(p.guide.map((x) => (typeof x === 'string' ? x : '')).join(''))) return p;   // 아직 걸어갈 데가 있음
  const P = I.itemKo ? I.itemKo('pickaxe') : '곡괭이', jo = (typeof vvJosa === 'function') ? vvJosa(P, '을', '를') : '를';
  return Object.assign({}, p, { mineHand: true, guide: [`여기는 광맥 위라 ${P}${jo} 든 채 `, { k: 'E' }, `를 누르면 광맥을 캡니다. 먼저 `, { k: '0' }, ' 키로 손을 비우고 누르십시오.'] });
}
function onbVeinStep(I, K, k, head, base, also) {
  const ko = (x) => (I.itemKo ? I.itemKo(x) : String(x));
  const jo = (w, a, b) => (typeof vvJosa === 'function' ? vvJosa(w, a, b) : a);
  const L = ko(k), how = `${head}${L}${jo(L, '은', '는')} 광맥에서 곡괭이로 캡니다. `, noun = `${L.replace(/ (광석|원석)$/, '')} 광맥`;
  if (!onbToolHas(I, ['pickaxe'], true)) {
    const P = ko('pickaxe');
    return Object.assign({}, base, { item: `${P} 손에 들기`, veinStep: 'equip', guide: [`${how}${P}${jo(P, '을', '를')} 손에 들어야 캘 수 있습니다. 가방에서 골라 손에 드십시오. 가방은 `, K('I'), ' 키로 엽니다.'] });
  }
  const A = I.reach ? I.reach(ONB_REACH_VEIN, k, base.qVid, base.qNeed) : null;
  if (!A || A.item !== k || A.out) return null;
  if (!A.ok && A.was) {   // ★[T2390] 조금 전까지 답하던 광맥 — 짐부터 덜고, 덜었으면 그 쪽으로
    const D0 = onbVeinPack(I, A.was, k, also), t0 = D0 ? '' : onbTreeWasTxt(I, A, noun + jo(noun, '은', '는'));
    if (D0) return onbPackStep(I, K, D0, L, head, base);
    if (t0) return Object.assign({}, base, { reach: ONB_REACH_VEIN, veinStep: 'go', guide: [`${how}${t0} 광맥 위에 서서 `, K('E'), ' 키로 캐십시오.'] });
  }
  if (!A.ok) return Object.assign({}, base, { veinStep: 'none', noWay: true, guide: [`${head}이 둘레에는 ${noun}${jo(noun, '이', '가')} 없습니다. 다른 부탁을 보십시오.`] });
  const D = onbVeinPack(I, A, k, also);
  if (D) return onbPackStep(I, K, D, L, head, base);
  if (A.back != null) {   // ★[T2410] 부탁 마을에서는 걸어서 닿는데 지금 자리가 멀다 — 먼저 그 마을로
    const v = I.anchor ? I.anchor(A.back) : null, vn = v && v.name ? `${v.name} 마을` : '부탁한 마을';
    return Object.assign({}, base, { reach: ONB_REACH_VEIN, veinStep: 'back', backVid: A.back, target: onbXY(v),   // ★[T2471] backVid = 돌아갈 마을(`gate` 로 실으면 강 건너에서 그 마을 둘레 안에 든 손님의 목표가 지워진다) — 없으면 화면이 시작 마을 이름을 달아 이웃 부탁이면 엉뚱한 이름이 섰고 걷는 길도 안 물었다
      guide: [`${how}${noun}${jo(noun, '은', '는')} ${vn}에서 걸어서 닿습니다. 먼저 ${v ? '' : `${A.dir}으로 `}그 마을로 돌아가십시오.`] });
  }
  const G = A.dig, dug = G ? `전에 캐던 자리입니다(${G.w}/${G.need}). ` : '';   // ★[T2365 ㉯] 캐다 만 칸 — 서버가 그 칸을 먼저 답함
  if (A.here) return Object.assign({}, base, { reach: ONB_REACH_VEIN, veinStep: 'dig', guide: [`${head}여기가 ${noun}입니다. `, K('E'), ' 키로 캐십시오. 캔 돌덩이는 ', K('O'), ' 키로 가려냅니다.'] });
  const t = onbReachTxt(I, ONB_REACH_VEIN, noun);
  return t ? Object.assign({}, base, { reach: ONB_REACH_VEIN, veinStep: 'go', guide: [`${how}${t} ${dug}광맥 위에 서서 `, K('E'), ' 키로 캐십시오.'] }) : null;
}
// ★[T2365 ㉮] 걸어서 닿는 나무가 없는 부탁 — 할 걸음이 있는 다음 부탁으로(앞에 한 줄) · 없으면 그 부탁 글 끝에 "다른 부탁을 보십시오"(광맥 없음 `onbVeinStep` 과 같은 말)
function onbQuestNext(I, K, ctx, k, p) {
  const q = onbQuestPlan(I, K, Object.assign({}, ctx, { skip: Object.assign({}, ctx.skip, { [k]: 1 }) }, p.packNote ? { noOre: true } : {}));   // ★[T2390] 무거우면 광석은 다 못 캔다 — 다른 광석의 광맥을 번갈아 묻지 않게 한꺼번에 뺀다
  if (q && !q.noTree && !q.noWay) { if (p.packNote) { q.guide = [p.packNote].concat(q.guide); return q; } return ctx.skip ? q : onbNoTreeFirst(q); }   // ★[T2390] 무거워 못 캐는 광석 — 사실 한 줄을 앞에
  if (!ctx.skip) p.guide = p.guide.concat([' 다른 부탁을 보십시오.']);
  return p;
}
// ★[T2374] 광석 하나를 얻는 한 걸음 — 곡괭이 사다리 → 광맥(부탁 칸 · 집 선 사람의 부탁 칸이 같이 부른다 · 종전 `onbQuestPlan` 안의 글자 그대로) → 칸 | null(답 전). 걸어서 닿는 나무가 없으면 { noTree } 를 단 칸.
  //   ★[T2353 ㉣ · PM] 광석 — 곡괭이가 없으면 곡괭이 도구 사다리(`onbToolPlan` — 돌도끼 · 나무 · 돌괭이 · 돌 · 제작)를 한 걸음씩. 몸 걸음(목마름 · 추위 · 배고픔)은 이 칸 앞에서 이미 섰다.
function onbOreStep(I, K, k, head, base, also) {
  const T = I.toolCfg || {}, R = I.recipes || {};
  const ko = (x) => (I.itemKo ? I.itemKo(x) : String(x));
  const jo = (w, a, b) => (typeof vvJosa === 'function' ? vvJosa(w, a, b) : a);
  const L = ko(k), pc = R.pickaxe && R.pickaxe.cost ? Object.keys(R.pickaxe.cost).map((x) => `${ko(x)} ${R.pickaxe.cost[x]}`).join(' · ') : '';
  if (!pc) return null;
  const tp = onbToolPlan(Object.assign({}, I, { need: { tool: 'pickaxe' } }));
  const treeV = tp && (tp.step.res === ONB_REACH_TREE || (T.verbs || {})[tp.step.verb || ''] && Object.values(T.via || {}).some((q) => q.verb === tp.step.verb && q.res === ONB_REACH_TREE));   // ★[T2365 ㉮] 이 걸음이 벌목 몫인가(나무 베기 · 돌도끼 들기)
  if (tp && treeV && onbNoTreeFor(I, ONB_REACH_TREE)) {
    const P = ko('pickaxe');
    return Object.assign({}, base, { target: null, noTree: true, guide: [`${head}${L}${jo(L, '은', '는')} 광맥에서 곡괭이로 캡니다. ${P}${jo(P, '을', '를')} 만들려면 ${pc}${jo(pc, '이', '가')} 있어야 합니다. ${ONB_NO_TREE}`] });
  }
  if (tp) {
    if (tp.step.do === 'gather' && tp.step.res) {   // 연장을 든 뒤 — 그 자연물 쪽(부탁 칸의 나무 · 돌 걸음과 같은 말)
      const noun = ko(tp.step.res), a0 = I.nearRes ? I.nearRes([tp.step.res]) : null;
      if (a0 && !a0.cut && !a0.land) { tp.target = { x: a0.x, y: a0.y }; tp.noun = noun; }
      else tp.guide = tp.guide.concat([' ' + onbLookTxt(I, noun, !!(a0 && a0.cut), a0 && a0.land, tp.step.res)]);
    }
    tp.guide = [`${head}${L}${jo(L, '은', '는')} 광맥에서 곡괭이로 캡니다. `].concat(tp.guide); for (const x of Object.keys(base)) if (x !== 'stage' && x !== 'item') tp[x] = base[x]; tp.toolFor = 'ore';
    return tp;
  }
  return onbVeinStep(I, K, k, head, Object.assign({ target: null }, base), also);
}
// ★★[T2374 ㉢ 2026-12-24 · PM 카드] 종전엔 이름만 말하던 부탁 — 물고기는 낚싯대 사다리(`onbFishLadder` 그 걸음 · 굽기 없이), 소금은 걸어서 닿는 갯벌(서버 칸 물음 `tidal`).
//     생고기(`meat`) · 가죽(`hide`) 부탁은 아직 걸음이 없다(짐승 쪽을 못 가리킨다) — 얻는 길과 받는 이름만 말한다(`onbPartWhy` · ★[T2378] 납품은 짐승에서 얻는 꼴도 받는다).
const ONB_NO_WAY = '이 마을 둘레에서는 얻기 어렵습니다.';
const onbIsFishAsk = (k, give) => k === 'fish' || (Array.isArray(give) && give[0] === 'fish');   // 서버 부탁 줄 `give`(받는 품목)의 첫 칸 = econ 칸 이름의 물고기
const ONB_SALT = 'salt', ONB_BRINE = 'brine', ONB_VESSEL = 'water_bottle';   // 서버 `salt.js` SALT · BRINE · VESSEL
function onbWayStep(I, K, k, n, head, base, give, back) {
  const ko = (x) => (I.itemKo ? I.itemKo(x) : String(x)), has = (x) => Math.floor(+((I.bag || {})[x]) || 0);
  if (onbIsFishAsk(k, give)) {
    const got = (give || [k]).reduce((a, x) => a + has(x), 0), H = `${head}낚은 물고기면 어느 것이나 받습니다. 지금 ${got}마리가 있습니다. `;
    if (got >= n) return Object.assign({}, base, { gate: base.qVid, target: (I.nearVid !== base.qVid && I.anchor) ? onbXY(I.anchor(base.qVid)) : null, deliver: true, guide: [`${head}물고기 ${got}마리를 다 모았습니다. 마을 한복판에서 `, K('Shift N'), ' 키로 납품하십시오.'] });
    const p = onbFishLadder(Object.assign({}, I, { cookJob: null, cookRecipes: {}, fishAsk: H }), K, () => ({ where: null, txt: '' }));
    if (!p) return Object.assign({}, base, { noWay: true, guide: [head + ONB_NO_WAY] });
    return Object.assign({}, base, { item: p.item, target: p.target, noun: p.noun, fishAsk: true, guide: back ? p.guide.concat([back]) : p.guide }, p.reach ? { reach: p.reach } : {});
  }
  if (k !== ONB_SALT) return null;
  const A = I.reach ? I.reach(ONB_REACH_TIDAL) : null;
  if (!A || A.out) return null;   // 답 전 · 물음을 안 받는 들판
  if (!A.ok) return Object.assign({}, base, { noWay: true, guide: [head + ONB_NO_WAY] });
  const how = `${head}소금은 갯벌에서 뜬 ${ko(ONB_BRINE)}을 소금가마에 졸여 얻습니다. `, b = has(ONB_VESSEL), w = has(ONB_BRINE);
  const jar = b >= 1 ? `${ko(ONB_VESSEL)} ${b}개를 가졌습니다. ` : `${ko(ONB_VESSEL)}이 있어야 뜰 수 있습니다. `, now = w >= 1 ? `지금 ${ko(ONB_BRINE)} ${w}되가 있습니다. ` : '';
  if (A.here) return Object.assign({}, base, { reach: ONB_REACH_TIDAL, guide: b >= 1 ? [`${how}${now}여기가 갯벌입니다. `, K('E'), ` 키로 ${ko(ONB_BRINE)}을 뜨십시오.`] : [`${how}${now}여기가 갯벌입니다. ${jar}`] });
  const t = onbReachTxt(I, ONB_REACH_TIDAL, '갯벌');
  return t ? Object.assign({}, base, { reach: ONB_REACH_TIDAL, guide: [`${how}${now}${t} ${jar}`] }) : null;
}
// ★[T2378] 사냥 꼴로 다 모은 부탁 — 가진 이름 그대로 말한다("무두질 가죽 1개 · 모피 2개").
function onbPartDone(I, K, r, head) {
  const ko = (x) => (I.itemKo ? I.itemKo(x) : String(x)), got = onbAskHave(I.bag, r).got;
  return { deliver: true, use: Object.assign({}, got), guide: [`${head}${Object.keys(got).map((x) => `${ko(x)} ${got[x]}개`).join(' · ')}를 모았습니다. 마을 한복판에서 `, K('Shift N'), ' 키로 납품하십시오.'] };
}
// 아직 못 모은 가죽 · 고기 부탁 한 줄 — 얻는 길(짐승)과 받는 이름. atk = 싸움 도구 표 줄(없으면 도구 말 뺌).
function onbPartWhy(I, r, L, atk) {
  const ko = (x) => (I.itemKo ? I.itemKo(x) : String(x)), jo = (w, a, b) => (typeof vvJosa === 'function' ? vvJosa(w, a, b) : a);
  if (r.item === 'cooked_food') return '낚은 물고기나 사냥한 고기를 모닥불이나 화덕에 구워 냅니다. 큰 것은 열량만큼 여러 개로 칩니다.';   // ★[T2386]
  const also = Object.keys(r.part).map(ko);
  return `${L}${jo(L, '은', '는')} 짐승을 잡아 얻습니다${atk ? ` — ${ko(atk.make)}${jo(ko(atk.make), '이', '가')} 있어야 ${atk.act} 수 있습니다` : ''}. ${also.join(' · ')}도 받습니다.`;
}
function onbXY(a) { return a ? { x: a.x, y: a.y } : null; }
function onbQuestPlan(I, K, ctx) {
  const T = (I && I.toolCfg) || null;
  if (!T || !I.bag) return null;
  I = onbAskI(I);   // ★[T2402]
  const ko = (k) => (I.itemKo ? I.itemKo(k) : String(k));
  const jo = (w, a, b) => (typeof vvJosa === 'function' ? vvJosa(w, a, b) : a);
  const boards = I.boards || (() => null);
  //   ① 어느 마을 판 — 서 있는 마을(판이 있고 열린 부탁이 있을 때) → 인사한 마을 → 촌장 첫 부탁 하나
  const open = (b) => (b && Array.isArray(b.rows)) ? b.rows.filter((r) => r && (r.remain | 0) > 0) : [];
  let vid = null, rows = [];
  if (ctx.near != null && open(boards(ctx.near)).length) { vid = ctx.near; rows = open(boards(ctx.near)); }
  else if (ctx.greetVid != null && open(boards(ctx.greetVid)).length) { vid = ctx.greetVid; rows = open(boards(ctx.greetVid)); }
  else if (ctx.quest && (ctx.quest.remain | 0) > 0) { vid = ctx.greetVid; rows = [{ item: ctx.quest.item, remain: ctx.quest.remain, rewQty: ctx.quest.rewQty, give: null }]; }
  if (ctx.noOre) rows = rows.filter((r) => !onbIsOre(r.item));
  if (ctx.only) rows = rows.filter((r) => r.item === ctx.only);   // ★[T2474]
  if (!rows.length) return null;
  const pk = onbQuestPick(I, rows, ctx.skip, vid);
  if (!pk) return null;
  if (pk.wait) {   // ★★[T2412 · PM 카드] 광석 답이 오기 전(종전 첫 0.3분) — 삯 큰 금(여러 날)을 말했다가 구리로 바꾸던 것
    const v = (vid != null && I.anchor) ? I.anchor(vid) : null;
    return { stage: 'quest', item: '광맥 찾기', target: null, qVid: vid, oreWait: true, oreFirst: !!pk.first, guide: [`${v && v.name ? `${v.name} 마을 ` : ''}부탁은 광석입니다. 가장 빨리 캘 수 있는 광맥을 찾는 중입니다. 잠시만 기다리십시오.`] };
  }
  const r = pk.r, k = pk.k, n = r.remain | 0, L = ko(k), have = Math.floor(I.bag[k] || 0);
  const vil = (vid != null && I.anchor) ? I.anchor(vid) : null, vname = (vil && vil.name) || '';
  const cell = I.wordsCell > 0 ? I.wordsCell : 32;
  const far = !!(vil && I.me && Math.hypot(vil.x - I.me.x, vil.y - I.me.y) / cell > ONB_QUEST_FAR);
  const head = `${pk.long ? '여러 날 걸리는 부탁입니다. ' : ''}${vname ? `${vname} 마을 ` : ''}부탁입니다. ${L} ${n}개를 구해 오면 됩니다. ${pk.t === 3 ? onbOreTime(I, pk.m, r) + onbOrePart(I, r) : ''}${onbRotTxt(I, r.give || [k])}`;   // ★[T2366] 캐는 데 60분 넘게 걸리는 광석 · ★[T2407] 그 말을 맨 앞에
  const back = far ? '' : ' 다 모으면 마을 한복판에서 냅니다.';
  const item = `${L} ${n}개 구해 오기`;
  const lookTxt = (noun, cut, land) => onbLookTxt(I, noun, cut, land);
  if (pk.t === 0) {   // 다 모았다 — 내는 마을로
    const at = (ctx.near != null && ctx.near === vid) ? null : vil;
    if (r.part) return Object.assign({ stage: 'quest', item: `${L} ${n}개 내기`, gate: vid, target: at ? { x: at.x, y: at.y } : null, qVid: vid, qItem: k }, onbPartDone(I, K, r, head));   // ★[T2378]
    return { stage: 'quest', item: `${L} ${n}개 내기`, deliver: true, gate: vid, target: at ? { x: at.x, y: at.y } : null, qVid: vid, qItem: k, use: { [k]: n },
      guide: [`${head}${L} ${have}개를 다 모았습니다. 마을 한복판에서 `, K('Shift N'), ' 키로 납품하십시오.'] };
  }
  if (pk.t === 1 || pk.t === 2) {   // 맨손 — 그 자연물 쪽 + [E] / 도구 문 — 사다리 → 든 뒤엔 본 자연물 쪽 + [E](★[T2195] 터 칸과 한 벌 `onbGetStep`)
    const g = onbGetStep(I, K, k, pk.t, `${head}지금 ${have}개가 있습니다. `, [back], { stage: 'quest', item, qVid: vid, qItem: k });
    if (g) { g.use = { [k]: n }; return g.noTree ? onbQuestNext(I, K, ctx, k, g) : g; }
    if (pk.t === 1) return null;
  }
  //   광석 · 가죽 · 그 밖 — 이을 걸음이 없다: 표에 있는 사실 한 줄(지어낸 쪽 0)
  const R = I.recipes || {};
  const pc = R.pickaxe && R.pickaxe.cost ? Object.keys(R.pickaxe.cost).map((x) => `${ko(x)} ${R.pickaxe.cost[x]}`).join(' · ') : '';
  if (pk.t === 3 && pc) {
    const vp = onbOreStep(I, K, k, head, { stage: 'quest', item, qVid: vid, qItem: k, qNeed: onbOreNeed(I, r) }, r.give);
    if (vp) { if (pk.late) vp.late = true; vp.ore = true; return (vp.noTree || vp.packNote) ? onbQuestNext(I, K, ctx, k, vp) : vp; }
  }
  if (pk.t > 3) { const wp = onbWayStep(I, K, k, n, head, { stage: 'quest', item, target: null, qVid: vid, qItem: k }, r.give, back);   // ★[T2374 ㉢] 물고기 · 소금
    if (wp && wp.noWay && !(ctx.skip && ctx.skip[k])) { const q = onbQuestPlan(I, K, Object.assign({}, ctx, { skip: Object.assign({}, ctx.skip, { [k]: 1 }) })); if (q && !q.noWay && !q.noTree) return q; }   // ★[T2461] 걸음을 못 대는 물고기 부탁이 할 수 있는 광석을 가리지 않는다
    if (wp) return wp; }
  const atk = (T.verbs || {}).attack;
  const why = pk.t === 3 ? `${L}${jo(L, '은', '는')} 광맥에서 곡괭이로 캡니다${(pc && !onbToolHas(I, ['pickaxe'], false)) ? ` — 곡괭이는 ${pc}` : ''}.`
    : r.part ? onbPartWhy(I, r, L, atk)
    : (/hide|가죽/.test(k) && atk) ? `${L}${jo(L, '은', '는')} 짐승을 잡아 얻습니다 — ${ko(atk.make)}${jo(ko(atk.make), '이', '가')} 있어야 ${atk.act} 수 있습니다.`
    : `${L}${jo(L, '을', '를')} 얻는 길은 아직 칸이 말하지 못합니다.`;
  return Object.assign({ stage: 'quest', item, target: null, qVid: vid, qItem: k, noWay: true, guide: [`${head}${why}`] }, pk.late ? { late: true } : {}, pk.t === 3 ? { ore: true } : {});
}
// ══ ★★[T2209 2026-12-13 · PM 결정 · 보고/T2207] 집이 선 마을 사람 — 부탁이 없을 때 "쉬어 가기" 대신 제 먹을 것 마련 ══════════════════
//   ★왜 [T2207] 마을 사람 + 움집 손님 두 판에서 칸은 "쉬어 가기"(어촌2 48분) · 부탁 하나(농촌1 47.8분)만 냈고 제 손으로 번 먹을 것은 0.61 · 1.43날치였다.
//   ★차례(먼저 맞는 것 하나 · 새 문턱 수 0 · 클라가 이미 받은 것만 읽음):
//     ① 가방의 낚은 물고기를 구울 수 있으면 굽기(요리 표 `cookRecipes` 의 어종 줄 · 제 타는 모닥불 곁 · 멀면 불 걸음 · 없으면 불 피우기)
//        가방에 먹을 것(허기가 오르는 것)이 없음 → 본 칸에 물(바다 · 강 · 못)이 있으면 낚시 사다리(막대 낚싯대 재료 → 제작 [K] → 손에 들기 [I] → 물가 → [Shift F])
//        → 그 밖 채집(T2173 덤불 줄 그대로).
//     ② (뺌) 철 씨앗 심기 — 제 집터 아홉 칸을 움집이 다 차지해 서버가 밭을 못 놓음(뒤 판 어촌2) · 심을 자리는 PM 판정.
//     ③ 마을 창(받은 자료 `vvData` — 연 적이 있어야 옴)의 "지금 하고 있는 일" 가운데 모자란 재료를 가방에 가졌으면 → 보태기(마을 창 「재료 가져오기」 · 기부 = 갚음 없음).
//     ④ 그 밖 = null(부르는 자리가 종전 "쉬어 가기").
//   ★거래소 · 사냥 · 직업은 권하지 않는다(PM — 값 판정 뒤). 순수 함수(입력 → 한 칸 · DOM 0) — 하네스 `test-t2209-self-food` 가 부른다.
// ★★[T2399 · PM 카드] 채울 부탁이 없는 집 없는 손님에게도 쉬어 가기 앞에 먹을 것 — 봄 새 세계는 부탁이 0 이라 허기 34 ~ 39 에도 쉬라 하고 26 에서야 낚으라 했다(보고/T2392 §3).
//     배고픔이 섰으면 배고픔 칸 그대로(갈 데를 못 대면 null) · 안 섰으면 집 있는 사람의 제 먹을 것 마련 칸(마을 짓기에 보태기는 뺌).
function onbGuestFood(I, K) {
  if (!I || I.homeOwn) return null;
  const hu = ((I.bodyNeed) || {}).hunger | 0;
  if (!(hu >= 1)) return onbSelfFoodPlan(Object.assign({}, I, { selfAll: true }), K);
  const p = onbBodyPlan(Object.assign({}, I, { bodyNeed: { thirst: 0, cold: 0, hunger: Math.max(hu, ONB_BODY_STEP) } }), K);
  return (p && (p.fishLadder || p.food || p.foodAt || p.stash || p.thinAlt || p.reach === ONB_REACH_FOOD)) ? Object.assign(p, { guestFood: true }) : null;
}
// ★★[T2429 ㉰ 2026-12-28] 집 없는 손님이 시작한 끼니(낚기 · 굽기 · 받기)는 배고픔 무들이 가실 때까지 부탁 · 이웃 마을 걸음에 안 끊긴다.
//     뿌리(가을 광산3 세 판): 배고픔 1단계에 낚시 사다리는 "걸어서 닿는 먹을 것 없음"일 때만 부탁 앞에 선다(`onbWinterFish`). 그 답은 선 자리마다 갈려(없음 ↔ 58 ~ 117걸음) 몇 걸음마다
//     「물가로 가기」 · 「구운 것 받으러 가기」 ↔ 「어촌14 마을로 가기」 가 뒤집혔다 — 10분 가까이 오가고 불에 건 첫 끼도 안 받은 판이 있다. 시작한 뒤에는 먼 먹을 것 답이 와도 사다리를 잇는다.
//     배고파도 아직 시작 안 한 것은 종전 차례 그대로 · 갈 데를 못 대면 null(가던 길).
function onbMealOn(I, K) {
  if (!I || !I.mealGo || !(((I.bodyNeed || {}).hunger | 0) >= 1)) return null;
  const thinFood = (a) => { const A = I.fishThin ? I.reach(ONB_REACH_FOOD, ...a) : null; return (A && A.ok && A.res) ? A : { ok: false }; };   // ★[T2482] 물고기가 뜸해졌으면 걸어서 닿는 먹을 것 답을 도로 듣는다
  return onbGuestFood(Object.assign({}, I, { reach: I.reach ? (k, ...a) => (k === ONB_REACH_FOOD ? thinFood(a) : I.reach(k, ...a)) : null }), K);
}
// ★★[T2487 2026-12-31 · PM 카드] 시작한 끼니는 채우고 떠난다 — 배고픔 표시가 꺼져도(허기 59) 가방에 먹을 것이 있거나 곁의 불에 구울 것이 있으면 `ONB_MEAL_FULL` 까지 이어 먹는다.
//     뿌리(보고/T2484 4절 ㉮): 표시는 51 에 켜지고 59 에 꺼지는데 칸은 꺼지자마자 떠나게 해서, 날 물고기를 든 채 2분 반 만에 또 서서 불부터 새로 피웠다(끼니 사이 123번 가운데 85번이 4분 안).
//   시작한 끼니(`I.mealUp`) = 배고픔 표시가 켜진 동안 먹기 · 굽기 · 낚기 칸이 선 적이 있고 아직 안 떠남. 안 시작했으면 배가 덜 차도 이 칸은 안 선다. 불이 곁에 없으면 null(가던 길).
//   가방이 비었어도 물가와 불이 다 곁(`ONB_MEAL_NEAR`)이고 요사이 낚는 것이 느리지 않으면(`onbFishSlow`) 더 낚는다 · 위 문턱 80 = 온 마을 51곳 네 철 60분 셈에서 일한 분이 가장 많고 어느 철도 안 나빠진 값(70 · 80 · 90 · 더 낚기 있고 없고 · 보고/T2487 3절).
//   넘치게 먹이지 않는다(한 끼에 허기가 100 을 넘는 곡식 따위는 뺌) · 부탁에 낼 몫은 안 먹는다(`onbFireHold`).
const ONB_MEAL_FULL = 80, ONB_MEAL_EAT = { cook: 1, cooking: 1, collect: 1, fish: 1 };
function onbMealMore(I, K) {
  const B = I && I.bodyNeed, cj = I && I.cookJob, near = (t) => !!t && !!I.me && Math.hypot(t.x - I.me.x, t.y - I.me.y) <= ONB_MEAL_NEAR * (I.wordsCell || 32);
  if (!B || !I.mealUp || (B.hunger | 0) >= 1 || (!(I.hunger < ONB_MEAL_FULL) && !(cj && cj.done && cj.near))) return null;   // 다 찼어도 곁에 다 구워진 것은 받고 떠난다
  const FX = {}, bag = Object.assign({}, I.bag), hold = onbFireHold(I), ask = I.greet && I.greet.quest && I.greet.quest.item, CR = I.cookRecipes || {};
  const askFish = !!ask && Object.keys(CR).some((k) => CR[k] && CR[k].forItem === ask);   // 물고기 부탁 — 모으는 물고기는 안 굽고, 더 낚으라고도 안 한다
  for (const k of Object.keys(I.foodFx || {})) { const e = I.foodFx[k]; if (!e || (+e.hpDelta || 0) < 0) continue; FX[k] = e; if (bag[k] > 0 && I.hunger + (+e.hunger || 0) > 100) bag[k] = 0; }
  for (const k of Object.keys(hold)) if (bag[k] > 0) bag[k] = Math.max(0, bag[k] - hold[k]);
  if (askFish && bag[ask] > 0) bag[ask] = 0;
  const J = Object.assign({}, I, { bag, foodFx: FX, bodyNeed: { thirst: 0, cold: 0, hunger: 1 }, warm: true, mealTo: ONB_MEAL_FULL });
  let p = onbFireFood(J, K);
  if ((!p || p.selfFood === 'cooking') && !askFish && !I.fishThin && !(I.fishPile && I.fishPile.slow) && onbFoodWant(J) - ((cj || {}).h || 0) - onbRawFish(J).h > 0) {   // 더 낚기 — 물가와 불이 다 곁일 때만
    const W = I.fishWater ? I.fishWater() : null, by = I.cookHere || (I.myFire && I.myFire.lit !== false && near(I.myFire));
    const q = by && W && (W.adj || (W.x != null && near(W) && !(I.lineCut && I.lineCut(W)))) ? onbBodyPlan(Object.assign({}, J, { bodyNeed: { thirst: 0, cold: 0, hunger: ONB_BODY_STEP }, cookJob: null, nearRes: null, boardFood: null, stash: null, reach: () => ({ ok: false }) }), K) : null;
    if (q && q.fishLadder && !q.reach && (!q.target || near(q.target))) p = q;
  }
  const back = p && cj && cj.at && p.target && p.target.x === cj.at.x && p.target.y === cj.at.y && (I.lineCut ? !I.lineCut(cj.at) : true) && Math.hypot(cj.at.x - I.me.x, cj.at.y - I.me.y) <= ONB_COOK_FAR * (I.wordsCell || 32);   // 굽는 동안 나섰다가 걸어 둔 것을 받으러 되돌아가는 길은 멀어도 — 안 그러면 구운 것을 불에 두고 떠난다
  if (!p || (p.target && !p.bake && !back && !near(p.target)) || (p.selfFood === 'collect' && !p.target && !(cj && cj.near)) || (p.selfFood === 'cook' && !I.cookHere && !p.target)) return null;
  p.guide = p.guide.map((x) => (typeof x === 'string' ? x.replace('배가 고픕니다. ', '배를 더 채우고 떠나십시오. ') : x));
  return Object.assign(p, { mealMore: true });
}
function onbSelfFoodPlan(I, K) {
  if (!I || !(I.homeOwn || I.selfAll)) return null;   // ★[T2399] selfAll = 채울 부탁이 없는 집 없는 손님(`onbGuestFood`)
  const FX = I.foodFx || {}, bag = I.bag || {};
  const ko = (k) => (I.itemKo ? I.itemKo(k) : String(k));
  const jo = (w, a, b) => (typeof vvJosa === 'function' ? vvJosa(w, a, b) : a);
  const has = (k) => Math.floor(+bag[k] || 0);
  const eat = (k) => !!(FX[k] && Math.round(+FX[k].hunger || 0) >= 1);
  const hasFood = Object.keys(bag).some((k) => has(k) >= 1 && eat(k));
  //   ★[T2227 · PM] 차례 ①의 문 = 가방 먹을 것이 하루치 밑 — 가방 허기 합(먹을 것 표 `foodEffects` 의 허기 × 개수) < 하루치.
  //     하루치 = 곡식 1개의 허기(서버 `kcal.js`: 곡식 1 = DAY_KCAL = 하루에 비는 허기 · 판 셈의 "날치"와 같은 자 · 새 수 0). 표에 곡식 줄이 없으면 종전 문(먹을 것 0).
  const dayH = (FX.food && +FX.food.hunger > 0) ? +FX.food.hunger : 0;
  //   ★[T2254 · PM] 가방 허기 합 = 성한 것만(다음에 먹힐 로트가 시든 것 · 상한 것은 안 셈) · 구울 날 물고기(요리 표 어종 줄 `forItem`)는 아직 먹을 것이 아님
  const bagH = onbDayBag(I).bagH;   // ★[T2451] 짐 덜기 칸과 같은 셈   // ★[T2264] 성한 묶음 몫만
  const lowFood = dayH > 0 ? bagH < dayH : !hasFood;
  if (lowFood) { const st = onbStashStep(I, K, (J) => onbSelfFoodPlan(J, K), '가방의 먹을 것이 하루치가 안 됩니다. ', { stage: 'self', selfFood: 'stash' }); if (st) return st; }   // ★[T2411] 새로 낚고 따기 전에 제가 둔 것부터
  //   ① 걸어 둔 굽기(모닥불 창 대기열 · 서버가 실어 보낸 `facility.queue`) — 다 됐으면 받기 · 굽는 중이면 그 곁에서 기다림
  const cj = I.cookJob || null;
  if (cj) {
    const nm = cj.label || '구운 것';
    const bk1 = onbBakeStep(I, K, '', () => ({ where: null, txt: '' }), bagH);   // ★[T2418] 굽는 동안 할 일
    if (bk1) return Object.assign({ target: null }, bk1, { stage: 'self' });
    if (cj.done && cj.near) return { stage: 'self', item: `${nm} 받기`, target: null, selfFood: 'collect',
      guide: [`${nm}${jo(nm, '이', '가')} 다 구워졌습니다. 모닥불 창에서 받기를 누르십시오. 닫혔으면 `, K('Shift K'), ' 키로 엽니다.'] };
    //   ★[T2289] 불에서 멀면(창이 그 불이 아님 · 서버가 "앞으로 가야" 거절) — 받기 단추 말 대신 그 불로 걷는 걸음(까닭 한 줄 · 서버 거리 문 그대로)
    if (cj.done) return { stage: 'self', item: `${nm} 받으러 가기`, target: cj.at || null, noun: '내 모닥불', selfFood: 'collect',
      guide: [`${nm}${jo(nm, '이', '가')} 다 구워졌습니다. 불에서 멀어 받을 수 없습니다. 구운 것을 걸어 둔 모닥불 곁으로 가십시오. 불 곁에 서면 모닥불 창이 열립니다.`] };
    const by = !I.homeOwn || (I.myFire && I.me && Math.hypot(I.myFire.x - I.me.x, I.myFire.y - I.me.y) <= ONB_COOK_NEAR);   // ★[T2399] 걸어 둔 불이 곁의 제 불일 때만(아래 굽기 줄이 그 불을 말한다)
    if (!(by && onbCookMore(I, cj, bagH))) return { stage: 'self', item: `${nm} 굽는 중`, target: null, selfFood: 'cooking', ...onbBakeBack(I), guide: [`모닥불에 ${nm}${jo(nm, '을', '를')} 걸어 두었습니다. ${onbBakeBack(I) ? '그 불 곁으로 돌아가 ' : ''}다 되면 받기를 누르십시오.`] };
  }
  //   ① 굽기 — 요리 표의 어종 줄(`forItem` · T2187)의 날 물고기가 가방에 있으면 먹을 것이 있어도 먼저 굽는다(낚은 것을 그대로 두지 않게)
  const rv = lowFood ? onbRiverPick(I, bagH) : null, CR = rv ? {} : I.cookRecipes || {};   // ★[T2457] 강가로 나서면 굽기는 거기서(배고픔 칸과 같음)
  let pile = null;   // ★[T2399] 더 모아 굽기(배고픔 칸과 같은 셈)
  const g = Object.keys(CR).sort().find((id) => { const r = CR[id]; return r && r.forItem && onbCookWorth(I, id) && !onbCookBad(I, r) && has(r.forItem) >= 1 && Object.entries(r.cost || {}).every(([k, v]) => has(k) >= v); });
  if (g && (lowFood || !(dayH > 0))) {   // ★[T2254 · PM] 굽기는 먹을 만큼만 — 성한 먹을 것이 하루치에 차면 더 안 굽는다(하루치 표 없음 = 종전)
    const r = CR[g], fish = ko(r.forItem), dish = r.label || ko(g);
    //   요리는 제 불에서만(서버 `_facilityMine`) — 제 모닥불이 타고 있으면 그 곁 · 거리는 내 자리에서
    const mf = (I.myFire && I.myFire.lit !== false) ? I.myFire : null, me = I.me || null;
    const lf = mf ? { x: mf.x, y: mf.y, d: me ? Math.hypot(mf.x - me.x, mf.y - me.y) : Infinity } : null;
    //   ★[T2418] 지금 선 자리에서 요리 창이 열리면(마을 화덕 곁) 제 모닥불이 멀리 타고 있어도 여기서 굽는다 — 배고픔 칸(`onbFishLadder`)과 같은 차례.
    //     종전은 제 불이 있으면 이 가름을 건너뛰어 화덕 곁에서 「화덕 1걸음」 ↔ 「내 모닥불 94걸음」 을 오갔다(봄 어촌1 60분 판에서 25분)
    if (I.cookHere && !(lf && lf.d <= ONB_COOK_NEAR)) return { stage: 'self', item: `${dish} 굽기`, target: null, selfFood: 'cook', fishGo: true,
      guide: [`가방의 ${fish}${jo(fish, '을', '를')} 구워 드십시오. 불 곁입니다. 모닥불 창이 닫혔으면 `, K('Shift K'), ` 키로 엽니다. 모닥불 창에서 ${dish}${jo(dish, '의', '의')} 만들기를 누르십시오.`] };
    //   ★[T2436] 집 있는 손님도 묻는다 — 종전은 안 물어, 집 화덕이 스물세 걸음 곁인데 한 마리마다 「구울 불이 없습니다」 로 나무를 찾아 나섰다(가을 광산4 60분 판 7분에 여섯 번)
    const RC0 = (!lf && I.reach) ? onbCookAns(I) : null, kn = lf ? (lf.d > ONB_COOK_NEAR ? lf.d / I.wordsCell : null) : (RC0 && RC0.ok) ? onbFireSteps(I, RC0) : null;
    const sh = (kn != null || (RC0 && !RC0.ok)) ? onbShoreFire(I, kn) : null;   // 물가 곁 제 불(배고픔 칸과 같은 가름)
    if (sh) pile = onbShorePile(I, sh, bagH); else if (lf && kn != null) pile = onbFishPile(I, kn, bagH);
    if (sh && !pile) { const sp = onbShorePlan(I, K, sh, '', fish, null); if (sp) return Object.assign(sp, { selfFood: 'fire' }); }
    if (!pile) {
    if (!lf) {   // ★[T2399] 제 불이 없으면 마을 화덕부터(배고픔 칸과 같은 물음)
      const RC = RC0, bk = (RC && RC.ok && RC.bk) ? String(RC.bk) : '불', rt = onbReachTxt(I, ONB_REACH_COOK, bk);
      if (RC && RC.ok) pile = onbFishPile(I, onbFireSteps(I, RC), bagH);
      if (rt && !pile) return { stage: 'self', item: `${dish} 굽기`, target: null, reach: ONB_REACH_COOK, selfFood: 'cook', fishGo: true, guide: [`가방의 ${fish}${jo(fish, '을', '를')} 구워 드십시오. ${rt} ${bk} 곁에 서면 모닥불 창으로 굽습니다.`] };
    }
    }
    if (!pile) {
    //   ★굽는 자리 = 모닥불 창(시설 제작창 · 불 곁에 서면 저절로 열림 · 닫았으면 [Shift K]) — [R] 요리 창에는 어종 줄이 없다(T2209 진단 판 그림 `요리창`)
    if (lf && lf.d > ONB_COOK_NEAR && I.lineCut && I.lineCut(lf)) {   // ★[T2353 ㉡] 배고픔 칸(`onbFishLadder`)과 같은 가름 — 답이 없으면 종전 글
      const RC = I.reach ? onbCookAns(I) : null, bk = (RC && RC.ok && RC.bk) ? String(RC.bk) : '불', rt = onbReachTxt(I, ONB_REACH_COOK, bk);
      if (rt) return { stage: 'self', item: `${dish} 굽기`, target: null, reach: ONB_REACH_COOK, selfFood: 'cook', fishGo: true, guide: [`가방의 ${fish}${jo(fish, '을', '를')} 구워 드십시오. ${rt} ${bk} 곁에 서면 모닥불 창으로 굽습니다.`] };
    }
    if (lf && lf.d <= ONB_COOK_NEAR) return { stage: 'self', item: `${dish} 굽기`, target: null, selfFood: 'cook', fishGo: true,
      guide: [`가방의 ${fish}${jo(fish, '을', '를')} 구워 드십시오. 불 곁에 서면 모닥불 창이 열립니다. 닫혔으면 `, K('Shift K'), ` 키로 엽니다. 모닥불 창에서 ${dish}${jo(dish, '의', '의')} 만들기를 누르십시오.`] };
    if (lf) return { stage: 'self', item: `${dish} 굽기`, noun: '내 모닥불', target: { x: lf.x, y: lf.y }, selfFood: 'cook', fishGo: true,
      guide: [`가방의 ${fish}${jo(fish, '을', '를')} 구우려면 내 모닥불 곁으로 가십시오. 불 곁에 서면 모닥불 창이 열립니다.`] };
    const fp = (typeof onbFirePlan === 'function') ? onbFirePlan(I, K) : null;
    //   ★[T2240 · PM] 불 사다리의 어느 걸음이든(재료 · 도구 사다리 `onbToolPlan` 칸 포함) 낚싯대 걸음보다 먼저 — 종전은 'fire' 단계만 받아 도구 칸이면 낚싯대로 빠졌다(T2227 그림 판)
    if (fp) { fp.guide = [`가방의 ${fish}${jo(fish, '을', '를')} 구울 불이 없습니다. `].concat(fp.guide || []); fp.selfFood = 'fire'; fp.noFire = true; return fp; }
    }
  }
  if (lowFood && I.fishThin) { const sf = onbSelfForage(I, K); if (sf) { sf.guide = [ONB_THIN_SAY].concat(sf.guide); return sf; } }   // ★[T2482] 물고기가 뜸해졌으면 보이는 먹을 것이 낚시보다 먼저
  if (lowFood || (I.selfLadder && !g)) {   // ★[T2227 · PM] 시작한 사다리는 끝까지(낚싯대 재료를 모으기 시작했으면 베리가 들어와도 낚시 · 굽기까지) · ★[T2254] 하루치가 찼는데 구울 날 물고기가 가방에 있으면 더 안 낚음(굽기는 먹을 만큼만)
    //   ① 낚시 — 본 칸의 물(바다 포함) · 막대 낚싯대 사다리
    const W = I.fishWater ? I.fishWater() : null;
    const R = I.recipes && I.recipes.crude_rod;
    if (W && R) {
      const rodLabel = R.label || ko('crude_rod');
      const tools = Array.isArray(I.tools) ? I.tools : [];
      const rod = tools.find((t) => t && t.type === 'crude_rod');
      if (!rod) {
        const cost = R.cost || {}, lack = Object.keys(cost).filter((k) => has(k) < cost[k]);
        const need = Object.entries(cost).map(([k, v]) => `${ko(k)} ${v}개`).join('와 '), now = Object.keys(cost).map((k) => `${ko(k)} ${has(k)}개`).join(', ');
        if (!lack.length) return { stage: 'self', item: `${rodLabel} 만들기`, target: null, selfFood: 'rod',
          guide: [`물가에서 물고기를 낚아 먹을 수 있습니다. ${rodLabel}${jo(rodLabel, '이', '가')} 있어야 합니다. 재료가 다 있습니다. 제작 창에서 ${rodLabel}${jo(rodLabel, '을', '를')} 만드십시오. 제작 창은 `, K('K'), ' 키로 엽니다.'] };
        const bw = (typeof onbBareWhere === 'function') ? onbBareWhere(I, lack) : null;
        const it = bw ? ko(bw.item) : ko(lack[0]), noun = bw ? (bw.reed ? ONB_REED_NOUN : ko(bw.res)) : '';   // ★[T2334] 갈대는 이름으로(종전 날 열쇠 "reed")
        const head = `물가에서 물고기를 낚아 먹을 수 있습니다. ${rodLabel}${jo(rodLabel, '을', '를')} 만들려면 ${need}가 있어야 합니다. 지금 ${now}가 있습니다. `;
        const rf = onbReedFar(I, K, bw);   // ★[T2334] 철 밖 — 안 보이는 갈대 물가
        if (rf) return { stage: 'self', item: `${it} 모으기`, target: null, selfFood: 'rodMat', guide: [head + rf[0]].concat(rf.slice(1)) };
        if (bw && bw.at) return { stage: 'self', item: `${it} 모으기`, noun, target: { x: bw.at.x, y: bw.at.y }, selfFood: 'rodMat',
          guide: [head + `${noun} 곁에서 `, K('E'), ` 키로 ${it}${jo(it, '을', '를')} 얻으십시오.`] };
        return { stage: 'self', item: `${it} 모으기`, target: null, selfFood: 'rodMat', guide: [head + (typeof onbLookTxt === 'function' ? onbLookTxt(I, noun || it, bw && bw.cut, bw && bw.land) : '')] };
      }
      if (I.held !== rod.id) return { stage: 'self', item: `${rodLabel} 손에 들기`, target: null, selfFood: 'hold',
        guide: [`${rodLabel}${jo(rodLabel, '을', '를')} 손에 들어야 낚을 수 있습니다. 가방에서 골라 손에 드십시오. 가방은 `, K('I'), ' 키로 엽니다.'] };
      if (rv) return Object.assign({ stage: 'self' }, onbRiverStep(I, K, rv, '', null));
      if (!W.adj) return { stage: 'self', item: '물가로 가기', noun: '물가', target: { x: W.x, y: W.y }, selfFood: 'water',
        guide: ['물가에 서서 낚싯줄을 던지십시오. 던지기는 ', K('Shift F'), ' 키입니다.'] };
      return { stage: 'self', item: '물고기 낚기', target: null, selfFood: 'fish',
        guide: [pile ? onbPileTxt(pile) : '', K('Shift F'), ' 키로 낚싯줄을 던지십시오. 찌가 흔들리면 다시 ', K('Shift F'), ' 키로 챕니다. 낚은 물고기는 불에 구워 먹습니다.'] };
    }
    //   ① 채집 — 보이는 자연물 가운데 먹을 것을 주는 것(★[T2227] 야생 군락 버섯밭 · 나물밭 · 벌통 포함 — 허기 1 밑인 버섯도) · 하루치가 찰 때까지
    const sf = lowFood ? onbSelfForage(I, K) : null;
    if (sf) return sf;
  }
  //   ★[T2251 · PM] ② 남는 날것 갈무리 — 가방의 날것 가운데 서버 훈제 표(`onbSmokeKnown` — 서버 `preserve_menu` · 내 모닥불 창 보존 줄에서만 · 구운 것은 표에 없다)에 있는 것이 오늘 먹을 몫(하루치)을 넘으면 제 모닥불에서 훈제
  const sm = onbSmokePick(I, has, dayH, bagH);
  if (sm) {
    const raw = ko(sm.from), lab = sm.label || '훈제', outK = sm.outKo || '';
    const mf2 = (I.myFire && I.myFire.lit !== false) ? I.myFire : null, me2 = I.me || null;
    const d2 = (mf2 && me2) ? Math.hypot(mf2.x - me2.x, mf2.y - me2.y) : Infinity;
    const head = `가방의 ${raw}${jo(raw, '은', '는')} 오늘 먹을 몫을 넘습니다. 훈제하면${outK ? ` ${outK}${jo(outK, '이', '가')} 되어` : ''} 오래 둘 수 있습니다. `;
    if (mf2 && d2 <= ONB_COOK_NEAR) return { stage: 'self', item: `${lab}`, target: null, selfFood: 'smoke',
      guide: [head + '모닥불 창은 불 곁에 서면 열립니다. 닫혔으면 ', K('Shift K'), ` 키로 엽니다. 모닥불 창에서 ${lab}${jo(lab, '의', '의')} 만들기를 누르십시오.`] };
    if (mf2) return { stage: 'self', item: `${lab}`, noun: '내 모닥불', target: { x: mf2.x, y: mf2.y }, selfFood: 'smoke',
      guide: [head + '내 모닥불 곁으로 가십시오. 불 곁에 서면 모닥불 창이 열립니다.'] };
  }
  //   ★[T2264 · PM] ③ 남는 날 물고기 → 내 건조대에서 말리기 — 성한 먹을 것이 하루치에 찼고(굽기는 먹을 만큼만) 가방에 서버 말리기 표(`onbDryKnown` · `fromAny`)의 날것이 남으면.
  //     내 건조대가 본 칸에 있을 때만(짓기는 안 권함 · 서버 `_facilityMine`) · 곁재료(소금 등)가 가방에 있어야.
  if (!lowFood && I.myRack && I.dryKnown) {
    const DK = I.dryKnown instanceof Map ? I.dryKnown : new Map(Object.entries(I.dryKnown));
    const fid = Object.keys(bag).sort().find((k) => has(k) >= 1 && DK.has(k) && onbKeepN(I, k, has(k)) >= 1 && Object.entries((DK.get(k) || {}).needs || {}).every(([x, v]) => has(x) >= v));
    if (fid) {
      const dr = DK.get(fid), rawK = ko(fid), lab = dr.label || '말리기', outK = dr.outKo || '';
      const me3 = I.me || null, rk = I.myRack, d3 = me3 ? Math.hypot(rk.x - me3.x, rk.y - me3.y) : Infinity;
      const head = `가방의 ${rawK}${jo(rawK, '은', '는')} 오늘 먹을 몫을 넘습니다. 건조대에서 말리면${outK ? ` ${outK}${jo(outK, '이', '가')} 되어` : ''} 오래 둘 수 있습니다. `;
      if (d3 <= ONB_COOK_NEAR) return { stage: 'self', item: `${lab}`, target: null, selfFood: 'dry',
        guide: [head + '건조대 창은 곁에 서면 열립니다. 닫혔으면 ', K('Shift K'), ` 키로 엽니다. 건조대 창에서 ${lab}${jo(lab, '의', '의')} 만들기를 누르십시오.`] };
      return { stage: 'self', item: `${lab}`, noun: '내 건조대', target: { x: rk.x, y: rk.y }, selfFood: 'dry',
        guide: [head + '내 건조대 곁으로 가십시오. 곁에 서면 건조대 창이 열립니다.'] };
    }
  }
  //   ② 씨 뿌리기 — ★뺐다(뒤 판 어촌2: 칸이 "제 집터에서 심기"를 걸자 서버가 씨앗을 21번 돌려줌 — 제 집터 아홉 칸을 움집이 다 차지해 밭을 놓을 자리가 없다 · 심을 자리 규칙은 PM 판정)
  //   ③ 마을이 짓는 것에 보태기 — 받은 마을 창 자료의 모자란 재료 가운데 가방에 있는 것
  const nd = (I.trip || I.matOn) ? null : I.vvNeed || null;   // ★[T2394] 모으는 중이면 다 모은 뒤 한 번에 · 이웃 마을에 다녀오는 중이면 그 물건은 그 마을 것
  return (nd && I.homeOwn) ? onbGiveStep(I, K, nd) : null;
}
// ★[T2394] 보태는 한 걸음 — `onbSelfFoodPlan` ③ 의 칸 그대로(모아 온 재료를 내는 걸음 `onbMatPlan` 과 같이 쓴다)
function onbGiveUse(I, nd) {   // ★[T2465] 보탤 몫 — 가방에 있는 것 가운데 모자란 수까지(내러 가는 길에 버리게 하지 않는다)
  const N = (I.vvLack || []).find((q) => q.name === nd.name && q.item === nd.item), use = {}; if (!N) return undefined;
  let left = N.left; for (const k of N.ids) { const n = Math.min(left, Math.floor(+((I.bag || {})[k]) || 0)); if (n > 0) { use[k] = n; left -= n; } }
  return use;
}
function onbGiveStep(I, K, nd) {
  const jo = (w, a, b) => (typeof vvJosa === 'function' ? vvJosa(w, a, b) : a);
  const gv = (I.state && I.state.vid != null) ? I.state.vid : null, gat = (gv != null && I.nearVid !== gv && I.anchor) ? I.anchor(gv) : null;
  return { stage: 'self', item: `${nd.name}에 보태기`, target: gat ? { x: gat.x, y: gat.y } : null, gate: gv, selfFood: 'give', use: onbGiveUse(I, nd),
    guide: [`마을이 ${nd.name}${jo(nd.name, '을', '를')} 짓고 있습니다. ${nd.item} ${nd.have}/${nd.need}. 가방의 ${nd.item}${jo(nd.item, '을', '를')} 보탤 수 있습니다. 마을 창을 `, K('Shift G'), ' 키로 열고 위에서 프로젝트를 고른 뒤 재료 가져오기를 누르십시오.' + (onbSiteLot(I, I.state) ? '' : ' 보태도 갚는 것은 없습니다.')] };   // ★[T2385] 창은 늘 대시보드 쪽으로 열리고 단추는 프로젝트 쪽에만 있다 — 쪽 이름까지 말한다
}
// ══ ★★[T2394 2026-12-25 · ★재민 판정 137 "마을 재료 뒤 이웃 마을 부탁"] 집을 지은 손님의 「쉬어 가기」 앞 두 걸음 ══════════════════════
//   왜(보고/T2388): 여름에 집을 지은 새 손님은 그 뒤 38 ~ 45분 동안 「쉬어 가기」만 봤다. 채울 부탁 · 먹을 것 · 보태기가 다 없을 때만 선다(차례는 부르는 자리가 정한다 · 철을 안 가린다).
//   ㉠ `onbMatPlan` — 제 마을이 짓는 것의 모자란 재료(받은 마을 창 자료)를 모아서 한 번에 낸다. 얻는 길을 아는 것(맨손 · 돌연장 — 나무 · 돌 …)만.
//   ㉡ `onbTripPlan` — 게시판에 실린 이웃 마을 부탁(서버 `nbr` — 소문으로 닿은 것만) 하나: 그 마을로 걷기 → 거기 게시판을 보고 → 그 둘레에서 얻어 → 내고 → 제 마을로 돌아오기.
//     가 보니 거둬졌으면 거기 걸린 다른 부탁 · 그것도 없으면 돌아온다. 무거운 짐은 떠나기 전에 집터에 둔다(T2390 의 그 걸음).
//   ★순수 함수(입력 → 한 칸 · DOM 0). 이어지는 것 셋(`I.matOn` 모으는 중 · `I.trip` 다녀오는 중 · `I.tripNo` 헛걸음한 부탁)은 `onbIdleNote` 가 그려진 칸을 보고 적는다.
const onbHeavy = (I) => !!(I.carry && I.carry.cap > 0 && I.carry.kg > I.carry.cap);
// ★★[T2442 2026-12-29 · 재민 판정 139] 집터 재료 한 번이 빈터를 여는 손님인가(서버 `siteLot` 칸 · 끔 = 칸 없음 = 종전) — 단계를 다 채울 만큼이 아니라 한 개만 구한다
const onbSiteLot = (I, s) => !!(s && s.siteLot && onbNoLot(I, s));
//   한 개만 낼 때 구할 것 — 맨손으로 얻는 것 → 연장이 이미 있는 것 → 연장부터 만드는 것(같으면 마을 창 차례). 가방에 이미 있으면 바로 낸다.
function onbMatOne(I, K) {
  if (I.vvNeed) return onbGiveStep(I, K, I.vvNeed);
  const ko = (x) => (I.itemKo ? I.itemKo(x) : String(x)), T = I.toolCfg || {}, by = [];
  for (const n of I.vvLack || []) for (const id of n.ids) {
    const t = onbQuestTier(I, id, 1); if ((t !== 1 && t !== 2) || (t === 1 && !onbBareWhere(I, [id]))) continue;
    const v = t === 2 ? (T.verbs || {})[T.via[id].verb] : null, ok = (v && v.ok) || [];
    by.push({ n, id, t, c: t === 1 ? 0 : (I.tools || []).some((q) => q && ok.indexOf(q.type) >= 0) ? 1 : 2 });
  }
  by.sort((a, b) => a.c - b.c);
  for (const { n, id, t } of by) {
    const g = onbGetStep(I, K, id, t, `마을이 짓는 ${n.name}에 ${n.item}${typeof vvJosa === 'function' ? vvJosa(n.item, '이', '가') : '이'} 모자랍니다. `, [' 한 개만 얻어 마을 창에서 보탭니다.'], { stage: 'self', item: `마을 재료 — ${ko(id)} 1개`, target: null, matStep: true });
    if (g && !g.noTree) { g.matStep = true; g.use = { [id]: 1 }; return g; }   // ★[T2465]
  }
  return null;
}
//   이웃 마을 부탁 ↔ 재료 한 개 — 걷는 걸음으로 견준다(줍는 몫은 한 개가 늘 작거나 같다). 재료 = 선 자리 → 재료 → 마을 한복판 · 이웃 = 그 마을까지. 재료 자리가 안 보이면 재료 먼저(집터는 제 마을에 있다).
// ★★[T2506 2027-01-02 · PM 카드] 제 마을 곳간에 나무나 돌을 하나 넣어 빈터를 여는 걸음 — 서버가 `giveLot` 칸을 실을 때만(손잡이 `T2506_GIVE_LOT` · 끔 = 이 칸들이 안 선다).
//   걸린 부탁은 삯이 있으니 곳간이 60초 넘게 빠를 때만 낸다(같은 자 `onbAskFast`) — 한 번 권한 곳간은 부탁이 더 빨라져야 바꾼다. 이웃에 나선 길 · 낼 것을 다 든 부탁 · 배고픔이 서면 안 낸다.
function onbBarnSec(I, s) {   // { id, sec } | null — 가방에 있으면 마을까지 걷기 · 없으면 얻기 + 돌아오기
  const J = Object.assign({}, I, { askSrc: onbAskMemo(I) }), h = I.anchor ? I.anchor(s.vid) : null, me = I.me; let best = null;
  for (const id of ['wood', 'stone']) {
    const g = onbAskGet(J, id, 1, {}); if (g == null) continue;
    const sec = g + (g ? onbAskBack(J, onbAskSrc(J, id), s.vid) : h && me ? Math.hypot(h.x - me.x, h.y - me.y) / onbAskCell(I) : 0) / ONB_WALK_SPS;
    if (!best || sec < best.sec) best = { id, sec };
  }
  return best;
}
function onbBarnPlan(I, K, s, q, ctx) {
  if (!s || !s.giveLot || !onbNoLot(I, s) || (q && q.deliver) || I.trip || (((I.bodyNeed || {}).hunger) | 0) >= 1) return null;
  const B = onbBarnSec(I, s), F = B && q && ctx ? onbAskFast(I, s, q, ctx) : null; if (!B) return null;
  if (F && F.sec <= B.sec + (I.askHeld === 'g' ? 0 : ONB_ASK_KEEP)) return null;
  const ko = (x) => (I.itemKo ? I.itemKo(x) : String(x)), jo = (w, a, b) => (typeof vvJosa === 'function' ? vvJosa(w, a, b) : a), L = ko(B.id), tail = ' 나무나 돌을 한 번 넣으면 촌장이 빈터를 내어 줍니다.', use = { [B.id]: 1 };
  if (Math.floor(+((I.bag || {})[B.id]) || 0) >= 1) {
    const at = I.nearVid === s.vid, h = at || !I.anchor ? null : I.anchor(s.vid);
    return { stage: 'self', item: `곳간에 ${L} 넣기`, target: onbXY(h), gate: s.vid, selfFood: 'barn', use, ...(at ? { btn: 'barn', btnLabel: `${L} 1개 넣기`, barnLot: { vid: s.vid, item: B.id } } : {}),
      guide: [`가방에 ${L}${jo(L, '이', '가')} 있습니다. ${at ? '아래 단추를 누르면 마을 곳간에 하나를 넣습니다.' : '마을 한복판으로 가서 곳간에 하나를 넣으십시오.'}${tail}`] };
  }
  const g = onbGetStep(I, K, B.id, 2, '마을 곳간에 넣을 것을 구합니다. ', [` 하나만 얻어 마을 한복판에서 곳간에 넣으십시오.${tail}`], { stage: 'self', item: `곳간에 넣을 ${L} 1개`, target: null, barnStep: true });
  return g && !g.noTree ? Object.assign(g, { barnStep: true, use }) : null;
}
function onbMatOrTrip(I, K, s) {
  const m = onbMatPlan(I, K), t = onbTripPlan(I, K, s);
  if (!m || !t || !onbSiteLot(I, s) || !m.matStep || !m.target || !(t.tripSteps > 0) || !I.me) return m || t;
  const h = I.anchor ? I.anchor(s.vid) : null, d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / (I.wordsCell > 0 ? I.wordsCell : 32);
  return d(I.me, m.target) + (h ? d(m.target, h) : 0) <= t.tripSteps ? m : t;
}
function onbMatPlan(I, K) {
  if (onbSiteLot(I, I.state)) return onbMatOne(I, K);   // ★[T2442]
  const ko = (x) => (I.itemKo ? I.itemKo(x) : String(x)), has = (x) => Math.floor(+((I.bag || {})[x]) || 0);
  for (const n of I.vvLack || []) {
    const got = n.ids.reduce((a, x) => a + has(x), 0);
    if (got >= n.left) continue;
    if (I.vvNeed && onbHeavy(I) && 2 * n.ids.reduce((w, x) => w + has(x) * (+((I.weights || {})[x]) || 0), 0) >= I.carry.cap) return onbGiveStep(I, K, I.vvNeed);   // 모은 재료가 짐의 절반을 넘어 무거우면 모은 만큼 먼저 낸다
    for (const id of n.ids) {
      const t = onbQuestTier(I, id, n.left + 1);
      if ((t !== 1 && t !== 2) || (t === 1 && !onbBareWhere(I, [id]))) continue;
      const g = onbGetStep(I, K, id, t, `마을이 짓는 ${n.name}에 ${n.item} ${n.left}개가 모자랍니다. 지금 ${got}개가 있습니다. `, [' 다 모으면 마을 창에서 보탭니다.'], { stage: 'self', item: `마을 재료 — ${ko(id)} 모으기`, target: null, matStep: true });
      if (g && !g.noTree) { g.matStep = true; g.use = { [id]: has(id) + n.left - got }; return g; }   // ★[T2465] 쓸 몫
    }
  }
  return I.vvNeed ? onbGiveStep(I, K, I.vvNeed) : null;
}
const ONB_TRIP_MIN = 15;   // 분 — 가는 길 상한(집 선 손님에게 권하는 광석 부탁과 같은 수 `ONB_HOME_ORE_MIN` · PM T2374)
const onbTripKey = (vid, item) => `${vid}|${item}`;
// 이웃 마을로 · 제 마을로 걷는 글 — 서버가 답한 길(칸 물음 `trip`) · 답이 없으면 그 마을 쪽(목표)
function onbTripWay(I, from, to, name) {
  if (I.nearVid === to) return { txt: '', target: null };
  const A = I.reach ? I.reach(ONB_REACH_TRIP, `${from}_${to}`) : null, a = I.anchor ? I.anchor(to) : null;
  if (A && A.ok && A.item === `${from}_${to}` && A.dir) return { txt: `${name} 마을은 길을 따라 ${A.dir}으로 ${A.steps}걸음입니다. `, target: null, reach: ONB_REACH_TRIP, none: false, steps: +A.steps || 0 };
  const none = !!(A && !A.ok && A.item === `${from}_${to}`), W = (none && I.trip) ? onbWaySay(I, ONB_REACH_SPOT, `v${to}`, `${name} 마을`, onbXY(a)) : null;   // ★[T2428] 이미 나선 길에서 교역로가 155걸음 밖이면 그 마을까지 걷는 길
  if (W && !W.none) return { txt: `${W.text} `, target: null, reach: ONB_REACH_SPOT, none };
  return { txt: '', target: onbXY(a), none };
}
// 한 마을 판의 줄 가운데 지금 채울 길을 아는 것 하나(가방에 다 있음 → 들은 그 부탁(want) → 맨손 → 돌연장 → ★[T2474] 물고기 · 같으면 삯이 큰 것) — 삯이 0개인 부탁은 뺀다
function onbTripPick(I, rows, vid, want) {
  let best = null; const rank = (c) => (c.t === 0 ? 0 : c.r.item === want ? 0.5 : c.t);
  for (const r of rows || []) {
    const n = r.remain != null ? r.remain | 0 : r.qty | 0;
    if (!(n > 0) || !(+(r.rewN != null ? r.rewN : r.rewQty) >= 1) || (I.tripNo && I.tripNo[onbTripKey(vid, r.item)])) continue;
    const rw = +(r.rewN != null ? r.rewN : r.rewQty) || 0, fish = onbIsFishAsk(r.item, r.give) ? ((Array.isArray(r.give) && r.give.length) ? r.give : [r.item]) : null;
    for (const k of fish ? [r.item] : (Array.isArray(r.give) && r.give.length) ? r.give : [r.item]) {
      const t = fish ? (onbFishGot(I, fish) >= n ? 0 : 4) : onbQuestTier(I, k, n);
      if ((!fish && t > 2) || (t === 1 && !onbBareWhere(I, [k]))) continue;
      const c = { r, k, t, rw, n, ...(fish ? { fish } : {}) };
      if (!best || rank(c) < rank(best) || (rank(c) === rank(best) && rw > best.rw)) best = c;
    }
  }
  return best;
}
const onbFishGot = (I, ids) => ids.reduce((a, x) => a + Math.floor(+((I.bag || {})[x]) || 0), 0);
// ★★[T2474 2026-12-31 · PM 카드] 첫 부탁은 빨리 끝날 것부터 — 부탁 하나를 끝내는 초(연장 만들기 + 얻기 + 걷기 + 캐기)를 제 마을 · 이웃 마을 부탁에 같은 자로 셈한다.
//     왜(보고/T2472): 제 게시판에 소금 · 가죽만 걸리면 그것만 말하고 이웃을 안 말해 가을 · 겨울 마을 다섯이 할 일을 못 받았고, 이웃 물고기는 아예 안 권했고, 이웃 나무는 가까운 순으로만 골랐다.
//     자리를 모르는 것(보이는 자연물이 없음)은 `ONB_ASK_FAR` 걸음으로 친다. 이웃 둘레는 화면이 모르므로 제 마을 둘레만큼으로 본다(물고기만 지형의 물 칸을 본다).
//     이미 권한 것은 붙든다 — 다른 것이 `ONB_ASK_KEEP` 초보다 더 빨라야 바꾼다(`I.askHeld` · 그려진 칸을 보고 `onbIdleNote` 가 적음).
const ONB_ASK_KEEP = 60, ONB_ASK_FAR = 64, ONB_ASK_MAKE = 6;   // 초 · 걸음 · 초(만들기 4 + 들기 2 · 보고/T2472 가 손님 판에서 잰 값)
const onbAskMemo = (I) => (I.askNear ? I.askNear() : {});   // 자리 기억 — 같은 칸에 선 동안 1초(제품) · 없으면 부를 때마다 새로
const onbAskCell = (I) => (I.wordsCell > 0 ? I.wordsCell : 32);
function onbAskSrc(I, k) {   // 그 품목이 나는 가장 가까운 자리 { d: 걸음, at }(못 가면 null)
  const M = I.askSrc || (I.askSrc = {}); if (M[k] !== undefined) return M[k];
  const w = ((I.toolCfg || {}).via || {})[k], me = I.me, far = { d: ONB_ASK_FAR, at: null }; let r = far;
  const by = (a) => (a && me ? { d: Math.hypot(a.x - me.x, a.y - me.y) / onbAskCell(I), at: a } : null);
  if (w) { const a = I.nearRes ? I.nearRes([w.res]) : null; r = a && !a.cut && !a.land ? by(a) || far : onbNoTreeFor(I, w.res) ? null : far; }
  else { const b = onbBareWhere(I, [k]); r = !b ? null : b.at ? by(b.at) || far : b.cut && b.cut.steps ? { d: b.cut.steps, at: null } : far; }
  return (M[k] = r);
}
function onbAskTool(I, make, J) {   // 연장 하나를 만드는 초(없는 재료를 얻으러 걷는 몫까지) | null(못 만듦) · J = 이 부탁에서 이미 들른 자리 · 만든 연장(같은 덤불까지 두 번 걷는 것으로 세지 않는다)
  const c = ((I.recipes || {})[make] || {}).cost; if (J[make]) return J[make] === 2 ? 0 : null;
  if (!c) return null;
  let sec = ONB_ASK_MAKE; J[make] = 1;
  for (const k of Object.keys(c)) { const g = onbAskGet(I, k, c[k], J); if (g == null) return null; sec += g; }
  J[make] = 2; return sec;
}
function onbAskGet(I, k, n, J) {   // 품목 k 를 n 개 갖기까지의 초(가진 것은 뺌 · 돌아오는 걸음은 부르는 쪽) | null(얻는 길 모름)
  const T = I.toolCfg || {}, miss = n - Math.floor(+((I.bag || {})[k]) || 0), w = (T.via || {})[k], v = w && (T.verbs || {})[w.verb];
  if (!(miss > 0)) return 0;
  if (!v && !((T.bare || {})[k] || []).length) return null;
  const S = onbAskSrc(I, k); if (!S) return null;
  const at = `@${w ? w.res : k}`, own = !v || onbToolHas(I, v.ok || [], false) ? 0 : onbAskTool(I, v.make, J); if (own == null) return null;
  const go = J[at] ? 0 : S.d / ONB_WALK_SPS; J[at] = 2;
  if (!v) return go + miss * ONB_PICK_SEC;
  return own + go + Math.ceil(miss / ONB_TOOL_DIG_N) * ONB_PICK_SEC;
}
function onbAskWater(I) {   // 낚을 물까지 걸음 — 보이는 물 · 없으면 서버 칸 물음(낚시 사다리와 같은 물음) | null
  const M = I.askSrc || (I.askSrc = {}); if (M['~'] !== undefined) return M['~'];
  const w = I.fishWater ? I.fishWater() : null, A = !w && I.reach ? I.reach(ONB_REACH_FISH) : null;
  //   ★[T2500] 155걸음 안에 낚을 물이 없어도 받아 둔 갈대 답이 있으면 그 물가까지(갈대는 물 바로 옆 칸 · 먼 찾기라 더 멀리 본다 · 새로 묻지 않음)
  //     왜(보고/T2500): 겨울 임업1 은 갈대 169걸음 · 물 "없음"이라 하던 물고기 부탁의 분을 몰랐고, 1분 뒤 다시 온 납 광석 답이 8분으로 짧아지자 걷던 걸음을 「마을 창 열기」가 갈아치웠다(첫 부탁 4.8 → 8.0분).
  const Q = !w && A && !A.ok && !A.out && I.reedWas ? I.reedWas() : null, o = I.off || { x: 0, y: 0 };
  return (M['~'] = w ? (w.adj ? 0 : w.d / onbAskCell(I)) : A && A.ok ? (A.here ? 0 : +A.steps || 0) : Q && Q.ok && I.me ? (+Q.steps || 0) + Math.hypot(Q.x + o.x - I.me.x, Q.y + o.y - I.me.y) / onbAskCell(I) : null);
}
function onbAskFish(I, ids, n) {   // 물고기 n 마리 — 물까지 걷는 몫 빼고 { sec } | null
  const miss = n - onbFishGot(I, ids); if (!(miss > 0)) return 0;
  const rod = onbToolHas(I, ['crude_rod', 'fishing_rod'], false) ? 0 : onbAskTool(I, 'crude_rod', {});
  return rod == null ? null : rod + miss * ONB_FISH_SEC;
}
const onbAskSlow = (I, kg) => onbLoadMul((((I.carry || {}).kg || 0) + (kg > 0 ? kg : 0)) / ((I.carry || {}).cap > 0 ? I.carry.cap : Infinity));
const onbAskBack = (I, S, vid) => { const h = I.anchor ? I.anchor(vid) : null; return S && S.at && h ? Math.hypot(S.at.x - h.x, S.at.y - h.y) / onbAskCell(I) : S ? S.d : 0; };   // 얻은 자리 → 그 마을 한복판
//   제 마을 부탁 한 줄의 초 | null — 광석은 서버가 답한 분(M · 걷기 + 캐기)에 곡괭이 만드는 초를 더한다
function onbAskOwn(I, r, vid, M, W) {
  const n = r.remain | 0, gv = (Array.isArray(r.give) && r.give.length) ? r.give : [r.item], h = I.anchor ? I.anchor(vid) : null;
  const home = h && I.me ? Math.hypot(h.x - I.me.x, h.y - I.me.y) / onbAskCell(I) : 0;
  if (r.part || !(n > 0)) return null;
  if (onbIsOre(r.item)) {
    const m = M[r.item], p = onbToolHas(I, ['pickaxe'], false) ? 0 : onbAskTool(I, 'pickaxe', {});
    return m == null || m > ONB_ORE_LONG || p == null ? null : (m + (W[r.item] || 0)) * 60 + p;
  }
  if (onbIsFishAsk(r.item, r.give)) { const w = onbAskWater(I), g = onbAskFish(I, gv, n); return g === 0 ? home / ONB_WALK_SPS : w == null || g == null ? null : g + 2 * w / ONB_WALK_SPS; }
  let best = null;
  for (const k of gv) {
    const g = onbAskGet(I, k, n, {}); if (g == null) continue;
    const s = g + (g ? onbAskBack(I, onbAskSrc(I, k), vid) : home) / (ONB_WALK_SPS * onbAskSlow(I, n * +((I.weights || {})[k] || 0)));
    if (best == null || s < best) best = s;
  }
  return best;
}
//   이웃 부탁 하나(c = `onbTripPick`)의 초 → { sec, side } | null. side = 물고기를 낚을 쪽('home' 제 마을에서 낚아 들고 감 · 'there' 그 마을에서) — 물까지 더 가까운 쪽
function onbAskTrip(I, c, from) {
  const h = I.anchor ? I.anchor(from) : null, me = I.me, cell = onbAskCell(I), way = (+c.r.steps || 0) + (h && me ? Math.hypot(h.x - me.x, h.y - me.y) / cell : 0), walk = way / ONB_WALK_SPS;
  if (c.t === 0) return { sec: walk };
  if (c.fish) {
    const g = onbAskFish(I, c.fish, c.n); if (g == null) return null;
    const a = I.homeOwn ? null : onbAskWater(I), b = I.waterBy ? I.waterBy(c.r.vid) : null;   // 집 선 사람은 가방의 물고기를 구우라는 칸이 앞이라 제 마을에서 낚아 들고 나서지 않는다
    if (a == null && b == null) return null;
    const home = a != null && !(b != null && b < a);
    return { sec: walk + g + 2 * (home ? a : b) / ONB_WALK_SPS, side: home ? 'home' : 'there' };
  }
  const g = onbAskGet(I, c.k, c.n, {}), S = onbAskSrc(I, c.k); if (g == null || !S) return null;
  return { sec: walk + g + S.d / (ONB_WALK_SPS * onbAskSlow(I, c.n * +((I.weights || {})[c.k] || 0))) };
}
// ★★[T2494 2027-01-01 · PM 카드] 빈터 없는 손님의 이웃 부탁에는 돌아오는 걸음도 친다 — 빈터는 처음 들어간 마을에 있어 부탁을 낸 뒤 그 길을 되걸어야 집터를 잡는다(제 마을 부탁은 안 되걷는다).
//     왜(보고/T2494): 겨울 광산4 는 나무 15개를 내러 1,258걸음을 갔다 — 가는 셈만 하면 14분이라 제 마을 흑요석(마을 2걸음 곁 · 다 더해 20분)보다 빨라 보였다. 낸 손님도 56분에 992걸음 밖에 서 있었고, 나머지 판은 닿지도 못했다.
const onbTripRet = (I, r, from) => (onbNoLot(I, I.state) && from === I.state.vid ? (+r.steps || 0) / ONB_WALK_SPS : 0);   // 초
//   갈 만한 이웃 부탁들 — 빨리 끝날 것부터(같으면 가까운 마을 → 삯). bare = 맨손 것도(보이는 것만 · 떠나는 걸음에서만)
function onbTripList(I, nbr, from, bare) {
  let L = [];
  for (const r of nbr) {
    if (!r || !r.way || r.min > ONB_TRIP_MIN) continue;
    const c = onbTripPick(I, [r], r.vid); if (!c || (c.t === 1 && !(bare && (onbBareWhere(I, [c.k]) || {}).at))) continue;   // 맨손으로 얻는 것은 그 둘레에 있는지 여기서 알 수 없다 · ★[T2456] 제 마을 둘레에 보이면 모아서 떠난다
    const q = onbAskTrip(I, c, from); if (q) L.push(Object.assign(c, q, { key: `t:${onbTripKey(r.vid, r.item)}` }));
    else if (!c.fish) L.push(Object.assign(c, { sec: Infinity, key: `t:${onbTripKey(r.vid, r.item)}` }));   // 분을 못 세도 종전처럼 권할 수는 있다(맨 뒤)
  }
  if (bare) L = L.concat(onbNbrOre(I, nbr, from, L));   // ★[T2478]
  for (const c of L) c.all = c.sec + (bare ? onbTripRet(I, c.r, from) : 0);   // ★[T2494]
  return L.sort((a, b) => (a.all === b.all ? 0 : a.all - b.all) || (a.r.steps - b.r.steps) || (a.t - b.t) || (b.rw - a.rw));
}
// ★★[T2478 2026-12-31 · PM 카드] 이웃 마을의 광석 부탁 — 제 마을 둘레에서 캐서 들고 간다(이웃 둘레의 광맥은 묻지 않는다).
//     왜(보고/T2474 2절): 겨울 농촌5 · 농촌22 는 걸린 부탁을 못 채워 다음다음 마감(38분)까지 기다렸다. 이웃의 납 · 주석 하나를 제 둘레에서 캐 가면 12 ~ 13분이다.
//     광맥까지의 걸음과 캐는 분은 서버만 안다. 물음을 아끼려고 권할 것이 `ONB_HOME_ORE_MIN` 분(15)을 넘거나 없을 때만 묻고(`onbNbrOreDoor`), 받은 답은 품목이 바뀔 때까지 쓴다(`onbNbrOreGet`).
//     분 = 곡괭이 만들기 + 광맥까지 + 캐기 + (마을까지 돌아오기 + 이웃 길) ÷ 캔 것을 진 걸음 배수. 다 더해 `ONB_NBR_ORE_MIN` 분을 넘으면 권하지 않는다 — 나서면 다음 마감에 뜨는 더 빠른 부탁을 못 받는다(가을 어촌4 가 금 광석 42분에 나서 25분짜리 나무를 놓쳤다). 빈터 없는 손님만.
//     끔 = 주소에 `?T2478_NBR_ORE=0` — 묻지도 권하지도 않는다(종전).
const ONB_NBR_ORE = (() => { try { return new URLSearchParams(location.search).get('T2478_NBR_ORE') !== '0'; } catch (e) { return true; } })();
const ONB_NBR_ORE_MIN = 30;   // 분(곡괭이 만들기 · 걷기 · 캐기 다 더해)
function onbNbrOre(I, nbr, home, L) {   // → `onbTripList` 의 줄들(t 3 · ore = 그 부탁이 받는 꼴)
  const s = I.state, T = I.trip && !I.trip.back ? I.trip : null, R = [], need = {};
  if (!ONB_NBR_ORE || !I.reach || !onbNoLot(I, s) || home !== s.vid || (T && !T.ore)) return [];
  for (const r of nbr) {
    const n = !r ? 0 : r.remain != null ? r.remain | 0 : r.qty | 0, rw = r ? +(r.rewN != null ? r.rewN : r.rewQty) || 0 : 0, key = r && onbTripKey(r.vid, r.item);
    if (!(n > 0) || !r.way || !(r.min <= ONB_TRIP_MIN) || !onbIsOre(r.item) || !(rw >= 1) || (I.tripNo && I.tripNo[key]) || onbAskHave(I.bag, r).have >= n) continue;
    R.push({ r, k: r.item, t: 3, n, rw, ore: (Array.isArray(r.give) && r.give.length) ? r.give : [r.item], key: `t:${key}` });
    need[r.item] = Math.max(need[r.item] || 1, n - onbAskHave(I.bag, r).have);
  }
  if (T) return R.filter((c) => c.r.vid === T.vid && c.k === T.item).map((c) => Object.assign(c, { m: T.oreM, sec: T.oreSec }));   // 나선 것은 나설 때의 분 그대로
  const pick = !R.length ? null : onbToolHas(I, ['pickaxe'], false) ? 0 : onbAskTool(I, 'pickaxe', {}); if (pick == null) return [];
  const A = I.reach(ONB_REACH_NBR_ORES, Object.keys(need).sort().join(','), home, need, !onbNbrOreDoor(I, home, L)), Q = (A && A.list) || {};
  return R.filter((c) => {
    const q = Q[c.k]; if (!q) return false;
    c.m = Math.max(0, +q.walk + (+q.first >= 0 ? +q.first : +q.one) + q.one * (onbOreNeed(I, Object.assign({}, c.r, { remain: c.n })) - 1) - (+q.dug || 0));   // `onbOreMins` 와 같은 식
    c.sec = pick + c.m * 60 + (+q.walk * 60 + (+c.r.steps || 0) / ONB_WALK_SPS) / onbAskSlow(I, c.n * +((I.weights || {})[c.k] || 0));
    return c.sec <= ONB_NBR_ORE_MIN * 60;
  });
}
//   이웃 광석을 물을 때인가 — 지금 권할 것(제 마을 부탁 · 마을 재료 · 이웃 부탁 L)이 다 15분을 넘거나 없다. 제 마을 광석은 받아 둔 답만 읽고, 그 답을 기다리는 중이면 아직 아니다.
function onbNbrOreDoor(I, home, L) {
  const b = I.boards ? I.boards(home) : null, rows = ((b && b.rows) || []).filter((r) => r && (r.remain | 0) > 0), st = {};
  const M = onbOreMins(Object.assign({}, I, { reach: (k, i, v, n) => I.reach(k, i, v, n, true) }), rows, home, st);
  if (st.wait && !rows.some((r) => onbQuestTier(I, r.item, r.remain | 0) < 3)) return false;
  const best = Math.min(Infinity, ...L.map((c) => c.sec), ...rows.map((r) => onbAskOwn(I, r, home, M, st.walk || {})).filter((x) => x != null));
  if (best <= ONB_HOME_ORE_MIN * 60 || onbMatPlan(I, (k) => ({ k }))) return false;
  return best < Infinity || I.vvOpenFor === undefined || I.vvOpenFor === home;   // 할 일이 없으면 마을 창부터 연다(마을 재료가 있을 수 있다)
}
//   제 마을 게시판에 실린 이웃 부탁 — 다녀온 뒤에는 제 마을 판을 다시 봐야 또 떠난다
//   ★★[T2495 2027-01-01 · PM 카드] 그 이웃의 게시판을 제 마을 판보다 나중에 봤으면 그쪽이 지금 사실이다 — 다 채워 사라진 부탁은 빼고, 일부만 찬 것은 남은 몫으로.
//     왜(보고/T2495): 겨울 광산4 는 어촌10 나무 12개를 낸 순간 빈터 문이 열려 다녀온 걸음(`trip`)이 그대로 지워졌다. 집을 짓고 나서 12 ~ 30분 전에 들은 제 마을 판을 그대로 읽어 같은 나무를 다시 지고 갔다(두 판 다 · 11 ~ 17분).
//     제 마을 판을 다시 들으면 그 판이 정본이다 — 정말 다시 걸린 부탁은 서버가 그 판에 싣는다.
function onbTripNbr(I, home) {
  const hb = I.boards ? I.boards(home) : null; if (!hb || !Array.isArray(hb.nbr) || I.tripAt >= hb.at) return [];
  return hb.nbr.map((r) => {
    const b = r ? I.boards(r.vid) : null; if (!b || !(b.at > hb.at)) return r;
    const q = (b.rows || []).find((x) => x && x.item === r.item), n = q ? q.remain | 0 : 0;
    return n > 0 ? Object.assign({}, r, { remain: n }, q.rewN != null ? { rewN: q.rewN } : {}, q.rewQty != null ? { rewQty: q.rewQty } : {}) : null;
  }).filter(Boolean);
}
//   손님이 못 대는 제 마을 부탁인가 — 걸음을 못 말하는 것(가죽 · 고기 · 물이 없는 물고기) · 걸어서 닿는 나무가 없음 · 소금(항아리와 소금가마가 있어야 한다). 무거워 못 캐는 광석(`packNote`)은 따로 있다
const onbAskHard = (I, q) => !!(q && !q.ore && !q.deliver && !q.packNote && (q.noWay || q.noTree || (q.qItem === ONB_SALT && !(((I.bag || {})[ONB_VESSEL] || 0) >= 1 || ((I.bag || {})[ONB_BRINE] || 0) >= 1))));
//   빈터 없는 손님 — 제 마을 부탁 q 보다 빨리 끝날 것 → { own: 품목 } | { trip: true } | null(q 그대로)
function onbAskFast(I, s, q, ctx) {
  if (q.qVid !== s.vid) return null;
  I = Object.assign({}, onbAskI(I), { askSrc: onbAskMemo(I) });
  const b = I.boards ? I.boards(s.vid) : null, rows = ((b && b.rows) || (ctx.quest ? [Object.assign({ give: null }, ctx.quest)] : [])).filter((r) => r && (r.remain | 0) > 0), st = {}, C = [];
  const M = q.ore ? onbOreMins(I, rows, s.vid, st) : {}, mine = (r) => r.item === q.qItem || (Array.isArray(r.give) && r.give.indexOf(q.qItem) >= 0), held = I.askHeld;
  let cur = null;
  for (const r of rows) { const sec = onbAskOwn(I, r, s.vid, M, st.walk || {}), c = { key: `o:${r.item}`, own: r.item, sec: sec == null ? Infinity : sec, q: mine(r) }; if (c.q) cur = c; if (sec != null || c.q) C.push(c); }
  const T = I.trip && !I.trip.back ? I.trip : null, t = onbTripList(I, onbTripNbr(I, s.vid), s.vid, true).find((c) => (T ? c.key === `t:${onbTripKey(T.vid, T.item)}` : true));
  if (t && t.sec < Infinity) C.push({ key: t.key, trip: true, sec: t.all });
  if (!cur || (cur.sec === Infinity && !q.ore)) return null;   // 이 부탁의 분을 모르면 종전 차례
  const val = (c) => c.sec - (c.key === held ? ONB_ASK_KEEP : 0);
  let best = cur; for (const c of C) if (val(c) < val(best)) best = c;
  return best === cur ? { own: cur.own, same: true, sec: cur.sec } : best;
}
function onbTripPlan(I, K, s) {
  I = onbAskI(I);   // ★[T2402]
  const ko = (x) => (I.itemKo ? I.itemKo(x) : String(x)), boards = I.boards || (() => null), T = I.trip || null, home = s.vid, hn = ((I.anchor && I.anchor(home)) || {}).name || '우리';
  const step = (o, trip, w) => Object.assign({ stage: 'quest', tripStep: true, trip, target: w ? w.target : null }, w && w.reach ? { reach: w.reach } : {}, o);
  const goHome = (why, tr) => { const w = onbTripWay(I, tr.vid, home, hn), D = onbTripShed(I, s, tr); return step({ item: D ? D.name : `${hn} 마을로 돌아가기`, gate: home, ...(D ? D.drop : {}), guide: [`${why}${D ? D.txt : ''}${w.txt}${I.homeOwn ? '내 집이 있는 마을로 돌아가십시오.' : '처음 들어간 마을로 돌아가십시오.'}`] }, Object.assign({}, tr, { back: true, why }), w); };   // 까닭은 돌아오는 내내 — 거둬졌다는 말이 한순간 스치고 사라지지 않게
  if (T && T.back) return goHome(T.why || '', T);
  if (T) {
    const bd = boards(T.vid), here = I.nearVid === T.vid, from = T.from != null ? T.from : home;   // ★[T2427] from = 떠난 마을(이웃에서 이웃으로 이어 가면 그 이웃)
    if (bd && bd.at >= T.t) {   // 떠난 뒤 그 마을 게시판을 봤다 — 이제 그 판이 정본이다
      const no = Object.assign({}, I.tripNo), open = (bd.rows || []).filter((r) => r && (r.remain | 0) > 0);
      for (let c = onbTripPick(I, open, T.vid, T.item); c; c = onbTripPick(Object.assign({}, I, { tripNo: no }), open, T.vid, T.item)) {
        const L = ko(c.k), base = { stage: 'quest', item: `${T.name} 부탁 — ${L} ${c.n}개`, qVid: T.vid, qItem: c.k, questStep: true, target: null };
        //   ★[T2500] 길 답이 없으면 목표(그 마을 한복판)를 그대로 싣는다 — 바탕의 빈 목표가 덮어 「마을 한복판에서 납품」만 말했고, 겨울 임업2 가 145걸음 밖에서 4.5분을 눌렀다(60분 판)
        if (c.t === 0) { const w = onbTripWay(I, from, T.vid, T.name); return step(Object.assign(base, { deliver: true, gate: T.vid, target: w.target, guide: [`${T.name} 마을 부탁을 채울 수 있습니다. ${L} ${c.n}개를 다 가졌습니다. ${w.txt}마을 한복판에서 `, K('Shift N'), ' 키로 납품하십시오.'] }), T, w); }
        const g = c.fish ? onbTripFish(I, K, T, c, base, ' 다 모으면 이 마을 한복판에서 냅니다.')   // ★[T2474]
          : onbGetStep(I, K, c.k, c.t, `${T.name} 마을 부탁입니다. ${L} ${c.n}개를 구해 오면 됩니다. 지금 ${Math.floor((I.bag || {})[c.k] || 0)}개가 있습니다. `, [' 다 모으면 이 마을 한복판에서 냅니다.'], base);
        if (g && !g.noTree) { g.tripStep = true; g.trip = T; return g; }
        no[onbTripKey(T.vid, c.r.item)] = 1;   // 이 둘레에서는 못 얻는다 — 다음 줄로
      }
      const same = open.some((r) => r.item === T.item); if (same) no[onbTripKey(T.vid, T.item)] = 1;
      const nx = onbTripNext(I, s, T, bd.nbr || [], no); if (nx) return onbTripPlan(Object.assign({}, I, { trip: nx }), K, s);   // ★[T2427]
      return goHome(same ? `${T.name} 마을 부탁은 이 둘레에서 채우기 어렵습니다. ` : `${T.name} 마을에 지금 채울 수 있는 부탁이 없습니다. `, same ? Object.assign({}, T, { fail: true }) : T);
    }
    if (here) return step({ item: `${T.name} 부탁 보기`, guide: [`${T.name} 마을에 왔습니다. 게시판은 마을 한복판에서 `, K('Shift G'), ' 키로 봅니다.'] }, T, null);
    const w = onbTripWay(I, from, T.vid, T.name), G = onbTripGet(I, K, T, w, from); if (G.p) return G.p; if (G.bad) return goHome(`${T.name} 마을에 낼 ${ko(T.item)}${typeof vvJosa === 'function' ? vvJosa(ko(T.item), '을', '를') : '를'} 이 둘레에서 캐기 어렵습니다. `, Object.assign({}, T, { fail: true }));   // ★[T2456] 낼 것을 여기서 모으는 편이 빠르면 모으고 간다
    const D = onbTripShed(I, s, G.T, T.from != null ? null : onbTripItem(T)), g = step({ item: D ? D.name : `${T.name} 마을로 가기`, gate: T.vid, ...(D ? D.drop : {}), guide: [`${D ? D.txt : ''}${w.txt}${ko(T.item)} ${T.n}개를 구한다고 들었습니다. ${T.from == null ? '' : I.homeOwn ? '집으로 돌아가지 않고 바로 가면 됩니다. ' : '처음 마을로 돌아가지 않고 바로 가면 됩니다. '}${onbTripHas(I, T) ? '낼 것은 다 가졌습니다. 가서 게시판을 보고 냅니다.' : '가서 게시판을 보고 그 둘레에서 구해 냅니다.'} 그새 거둬졌을 수 있습니다.`] }, G.T, w);
    return T.from != null ? onbDoorTail(I, s, g, null) : g;
  }
  //   떠나기 — 제 마을 게시판에 실린 이웃 부탁 가운데 ★[T2474] 가장 빨리 끝날 것(걸어서 `ONB_TRIP_MIN` 분 안 · 길이 있음 · 얻는 길을 앎)
  const go = onbTripList(Object.assign({}, I, { askSrc: onbAskMemo(I) }), onbTripNbr(I, home), home, true);
  //   ★[T2495] 들은 뒤 하루가 마감됐으면 떠나기 전에 제 마을 판부터 다시 듣는다 — 걸린 것이 바뀌었을 수 있다(온 마을 셈: 일흔셋 가운데 열다섯은 더 빠른 것이 새로 걸렸고 아홉은 가려던 것이 거둬졌다). 마감을 기다리라고는 하지 않는다(기다려서 빨라진 마을 0)
  const aa = go.length ? onbAskAgain(I, s) : null; if (aa) return Object.assign(aa, { askTrip: true });
  for (const c of go) {
    const vid = c.r.vid;
    const r = c.r, L = ko(c.k), head = `${r.name} 마을이 ${L} ${c.n}개를 구한다고 ${r.ago > 0 ? `${r.ago}일 전에` : '오늘'} 들었습니다. 걸어서 ${r.min}분쯤 걸립니다. `;
    if (onbHeavy(I) && I.packLot && I.weights) {   // 무거우면 걸음이 느리다 — 떠나기 전에 집터에(먹을 것 셋은 남긴다)
      const D = onbVeinPack(I, { pack: { w: I.weights, max: I.carry.cap } }, c.k, r.give, c.n);
      if (D && D.k) {
        const what = `${ko(D.k)} ${D.n}개`, w9 = (D.lot && !I.packLot.on) ? { target: { x: I.packLot.x, y: I.packLot.y }, noun: '내 집터' } : { target: null, btn: 'drop', btnLabel: `${what} 내려놓기`, dropLot: { item: D.k, n: D.n } };
        return Object.assign({ stage: 'quest', item: '떠나기 전에 짐 덜기', guide: [`${head}짐이 무거워 걸음이 느립니다. ${what}를 ${D.lot ? (I.packLot.on ? '여기 내 집터에 내려놓으십시오. 집터에 둔 짐은 사라지지 않지만 다른 사람이 주울 수 있습니다.' : '집터에 두고 떠나십시오.') : '내려놓으십시오.'}`] }, w9);
      }
    }
    const w = onbTripWay(I, home, vid, r.name); if (w.none) continue;
    if (c.ore) return onbTripPlan(Object.assign({}, I, { trip: { vid, name: r.name, item: r.item, n: c.n, ore: c.ore, oreM: c.m, oreSec: c.sec } }), K, s);   // ★[T2478] 캐는 걸음부터
    return step({ item: `이웃 마을 부탁 — ${r.name}`, gate: vid, guide: [`${head}${w.txt}가서 게시판을 보고 그 둘레에서 구해 냅니다. 그새 거둬졌을 수 있습니다.`], ...(onbSiteLot(I, s) ? { tripSteps: r.steps } : {}) }, { vid, name: r.name, item: r.item, n: c.n, ...(c.k !== r.item ? { k: c.k } : {}), ...(c.t === 1 ? { must: true } : {}), ...(c.fish ? { fish: c.fish, side: c.side } : {}) }, w);
  }
  return null;
}
// ★★[T2456 2026-12-30 · PM 카드] 이웃이 바라는 것을 떠나기 앞 · 가는 길에서 모은다 — 낼 수만큼 한 번.
//     왜(보고/T2456): 겨울 광산4 손님이 나무 15개를 바라는 이웃으로 1,258걸음을 걸으며 길가 나무를 다 지나쳤다. 54.6분에 나무 셋으로 닿아 거기서 82걸음을 되나가 모으다 끝났다.
//   어디서 = 걷는 초로 견준다: 지금 보이는 것 하나를 들러 모아 지고 가기 ↔ 이웃까지 가서 그 둘레에서 찾아 지고 돌아오기(무거워 느려지는 몫 `onbLoadMul` · 때리는 초는 어디서나 같아 뺀다). 이웃 쪽이 짧으면 종전 그대로.
//     이웃 둘레는 이미 화면에 온 적이 있으면 그 자리 · 없으면 떠난 마을 둘레만큼으로 본다(서버에 새로 묻지 않는다). 온 마을 셈: `계측/T2456_2026-12-30/pol.js`.
//   한 번 = 고른 나무 · 바위를 붙들고(`trip.get`) 다 모으면 문을 닫는다(`trip.got` — 그 뒤 불에 써서 모자라져도 길에서 다시 안 샌다). 고른 것을 두 번 놓치면(길이 막힘) 그만두고 종전대로 간다.
//   연장을 새로 만들어야 하는 것은 안 한다(이미 가진 것만). 맨손 것(`trip.must`)은 떠난 마을 둘레에 보여서 나선 것이라 견주지 않는다.
const onbTripItem = (T) => T.k || T.item;
const onbTripGot = (I, T) => (T.fish ? onbFishGot(I, T.fish) : T.ore ? onbAskHave(I.bag, { item: T.item, give: T.ore }).have : Math.floor(+((I.bag || {})[onbTripItem(T)]) || 0));
const onbTripHas = (I, T) => onbTripGot(I, T) >= T.n;
//   ★[T2474] 이웃에 낼 물고기를 낚는 칸(제 마을 부탁 칸과 같은 낚시 사다리) | null(낚을 물을 모름)
function onbTripFish(I, K, T, c, base, back) {
  const L = I.itemKo ? I.itemKo(c.k) : String(c.k), g = onbWayStep(I, K, c.k, c.n, `${T.name} 마을 부탁입니다. ${L} ${c.n}마리를 구해 오면 됩니다. `, base, c.fish, back);
  return g && !g.noWay ? g : null;
}
const ONB_TRIP_LOST = 2;
function onbTripGet(I, K, T, w, from) {   // → { T: 이어 갈 기억, p: 모으는 칸 | 없음(걷는다) }
  const k = onbTripItem(T), have = onbTripGot(I, T), miss = T.n - have, end = () => ({ T: Object.assign({}, T, { got: true, get: null }) });
  if (T.got) return { T };
  if (!(miss > 0)) return end();
  if (T.fish) {   // ★[T2474] 제 마을 쪽 물이 더 가까우면 낚아 들고 간다 · 못 낚으면 그 마을에서
    const g = T.side === 'home' ? onbTripFish(I, K, T, { k, n: T.n, fish: T.fish }, { stage: 'quest', item: `${T.name}에 낼 물고기 낚기`, qVid: T.vid, qItem: k, questStep: true, target: null }, ' 낚으면 그 마을로 들고 갑니다.') : null;
    return g ? { T, p: Object.assign(g, { tripStep: true, tripGet: true, trip: T }) } : { T: T.side === 'home' ? Object.assign({}, T, { side: 'there' }) : T };
  }
  const ko = (x) => (I.itemKo ? I.itemKo(x) : String(x)), jo = (x, a, b) => (typeof vvJosa === 'function' ? vvJosa(x, a, b) : a), L = ko(k), t = onbQuestTier(I, k, T.n);
  if (T.ore) {   // ★[T2478] 제 마을 둘레에서 캔다 — 곡괭이 사다리 → 광맥(제 마을 광석 부탁과 같은 걸음 `onbOreStep`)
    const r = { item: k, remain: T.n, give: T.ore }, hv = I.anchor ? I.anchor(from) : null, base = { stage: 'quest', item: `${T.name}에 낼 ${L} 캐기`, qVid: from, qItem: k, qNeed: onbOreNeed(I, r), questStep: true, target: null };
    const head = `${T.name} 마을이 ${L} ${T.n}개를 구한다고 들었습니다. ${hv && hv.name ? `${hv.name} 마을 ` : '이 '}둘레에서 캐서 들고 갑니다. ${onbOreTime(I, T.oreM, r)}${onbOrePart(I, r)}`;
    const g = onbOreStep(I, K, k, head, base, T.ore) || Object.assign({}, base, { guide: [`${head}광맥을 찾는 중입니다. 잠시만 기다리십시오.`] });
    return g.noWay || g.noTree ? { T, bad: true } : { T, p: Object.assign(g, { qVid: T.vid, tripStep: true, tripGet: true, trip: T }) };
  }
  const pre = `${T.name} 마을이 ${L} ${T.n}개를 구한다고 들었습니다. 지금 ${have}개가 있습니다. `, tail = [` 여기서 모아 가면 그 마을에서 ${L}${jo(L, '을', '를')} 찾아다니지 않아도 됩니다.`];
  const base = { stage: 'quest', item: `${T.name}에 낼 ${L} 모으기`, qVid: T.vid, qItem: k, questStep: true, target: null };
  const go = (J, T1) => { const g = onbGetStep(J, K, k, t, pre, tail, base); return g && !g.noTree ? { T: T1, p: Object.assign(g, { tripStep: true, tripGet: true, trip: T1 }) } : { T: T1 }; };
  if (t === 1) return T.must && (onbBareWhere(I, [k]) || {}).at ? go(I, T) : { T };
  const T0 = I.toolCfg || {}, via = (T0.via || {})[k], v = via && (T0.verbs || {})[via.verb], V = I.anchor ? I.anchor(T.vid) : null, C = I.carry, me = I.me, cell = I.wordsCell > 0 ? I.wordsCell : 0, kg1 = +((I.weights || {})[k]) || 0;
  if (t !== 2 || !v || !I.tripRes || !V || !me || !cell || !C || !(C.cap > 0) || !(kg1 > 0) || !onbToolHas(I, v.ok || [], false)) return { T };
  const res = via.res, sees = I.resView > 0 ? I.resView / cell : 0, one = (at, T1) => go(Object.assign({}, I, { nearRes: (ty, o) => (ty.length === 1 && ty[0] === res ? at : I.nearRes(ty, o)) }), T1), tag = `${T.vid}|${res}|${miss}`;
  let N = T;
  if (T.get) {   // 고른 것까지 — 그 자리에 아직 있고 곧게 닿으면 그대로
    const g = I.tripRes(res, `${tag}|${T.get.x},${T.get.y}`, (x, y) => Math.hypot(x - T.get.x, y - T.get.y));
    if (T.get.had === have && g && Math.hypot(g.x - T.get.x, g.y - T.get.y) < cell) return one(g, T);
    N = Object.assign({}, T, { get: null, lost: (T.lost | 0) + (T.get.had === have ? 1 : 0) });
    if (N.lost >= ONB_TRIP_LOST) return { T: Object.assign(N, { got: true }) };
  }
  const by = (vid) => { const a = I.anchor(vid), d = a && I.resBy ? I.resBy(res, a) : null; return d == null ? null : d / cell; };
  if (N.far === undefined) N = Object.assign({}, N, { far: by(from) });   // 떠난 마을 둘레에서 그것까지 걸음(떠날 때 한 번)
  const near = by(T.vid), D = near != null && near <= sees ? near : N.far != null ? N.far : sees;
  const v0 = onbLoadMul(C.kg / C.cap), v1 = onbLoadMul((C.kg + miss * kg1) / C.cap), line = Math.hypot(V.x - me.x, V.y - me.y) / cell, R = w.steps > 0 ? Math.max(w.steps, line) : line;
  const cost = (x, y, d) => d / cell / v0 + (R + Math.hypot(V.x - x, V.y - y) / cell - line) / v1, at = I.tripRes(res, `${tag}|${Math.round(C.kg)}`, cost);
  if (!at || !(cost(at.x, at.y, Math.hypot(at.x - me.x, at.y - me.y)) < (R + D) / v0 + D / v1)) return { T: N };
  return one(at, Object.assign({}, N, { get: { x: at.x, y: at.y, had: have } }));
}
//   짐이 무거워 걸음이 느리면 쓸 데 없이 남은 나무 · 돌(둘레에서 다시 얻는 것)을 그 자리에 — 모자란 만큼만, 무거운 더미부터. { name, txt, drop } | null.
//     왜: 봄 어촌1 손님이 돌 1개를 내려고 바위 하나를 캐 여섯이 나왔고, 남은 다섯을 지고 700걸음을 0.6배로 돌아왔다.
//     남기는 것: 아직 안 낸 부탁 몫 · 받은 삯 · 아직 못 잡은 터의 터 값 · 제 마을 광석 부탁에 쓸 곡괭이가 없으면 그 값 · 잔가지 · 풀 · 자갈 셋씩. 먹을 것 · 만든 것은 고르지 않는다. only = 이 품목만(처음 가는 길 — 떠나기 앞 짐 덜기가 따로 있다).
function onbTripShed(I, s, T, only) {
  const C = I.carry, W = I.weights, bag = I.bag || {}, X = I.toolCfg || {}, hold = {}, add = (o) => { for (const k of Object.keys(o || {})) hold[k] = (hold[k] || 0) + (+o[k] || 0); };
  if (!onbHeavy(I) || !W) return null;
  add(ONB_PACK_KEEP);
  if (!T.back) add(T.ore ? Object.fromEntries(T.ore.map((k) => [k, T.n])) : { [onbTripItem(T)]: T.n });
  for (const q of Object.values(T.pay || {})) add({ [q[0]]: q[1] });
  if (!I.homeOwn && !I.myLot && !I.packLot && I.firstJoin) add(I.firstJoin.cost);
  const hb = I.boards ? I.boards(s.vid) : null, R = (I.recipes || {}).pickaxe;
  if (R && ((hb && hb.rows) || []).some((r) => r && (r.remain | 0) > 0 && onbIsOre(r.item)) && !onbToolHas(I, ['pickaxe'], false)) add(R.cost);
  let best = null;
  for (const k of Object.keys(bag)) {
    if ((only && k !== only) || !((X.bare || {})[k] || (X.via || {})[k]) || +((I.foodFx || {})[k] || {}).hunger > 0) continue;
    const w = +W[k] || 0, n = Math.floor(+bag[k] || 0) - Math.ceil(hold[k] || 0); if (n > 0 && w > 0 && (!best || n * w > best.n * best.w)) best = { k, n, w };
  }
  if (!best) return null;
  const n = Math.min(best.n, 99, Math.ceil((C.kg - C.cap) / best.w - 1e-9)), what = `${I.itemKo ? I.itemKo(best.k) : String(best.k)} ${n}개`;
  return { name: '남은 짐 내려놓기', txt: `짐이 무거워 걸음이 느립니다(짐 ${Math.round(C.kg)} kg · 가벼울 때 ${Math.round(C.cap)} kg). 쓸 데 없이 남은 ${what}를 여기 내려놓고 가십시오. `, drop: { btn: 'drop', btnLabel: `${what} 내려놓기`, dropLot: { item: best.k, n } } };
}
const onbTripHold = (I) => (I && I.trip && !I.trip.back && I.trip.n > 0 ? Object.fromEntries((I.trip.fish || I.trip.ore || [onbTripItem(I.trip)]).map((k) => [k, I.trip.n])) : {});   // 이웃에 내러 지고 가는 몫 — 다른 짐 칸(`onbSpare` · `onbHeavyPile`)이 버리게 하지 않는다
// ★★[T2427 2026-12-28 · PM 카드] 이웃 부탁을 채운 자리에서 다음 이웃으로 바로 — 빈터 문이 아직 안 열린 손님(`onbNoLot`)에게 지금 선 마을 게시판의 이웃 부탁(`nbr` · 걸음은 이 마을에서 잰 것) 가운데 가장 가까운 것 · 없으면 null(종전대로 돌아가기).
//     왜(보고/T2425 3-1): 부탁 하나마다 제 마을로 되돌아왔다. 여름 임업1 은 이웃 셋에 돌아오기만 18분, 문은 50.4분에야 열렸다.
//     제 마을에 채울 부탁이 섰다는 소문이 여기까지 왔으면 돌아간다(그 하나로 문이 열린다). 여기서 못 얻은 부탁(`no`)은 `onbIdleNote` 가 적어 되돌아오지 않게 한다.
function onbTripNext(I, s, T, nbr, no) {
  if (I.homeOwn) return onbTripOn(I, s, T, nbr, no);   // ★[T2509]
  if (!onbNoLot(I, s)) return null;
  const L = onbTripList(Object.assign({}, I, { tripNo: no, askSrc: onbAskMemo(I) }), nbr.filter((r) => r && r.vid !== T.vid), T.vid, false);   // ★[T2474] 빨리 끝날 것부터
  if (nbr.some((r) => r && r.vid === s.vid && ((c) => c && c.t !== 1)(onbTripPick(Object.assign({}, I, { tripNo: no }), [r], s.vid)))) return null;
  for (const c of L) return { vid: c.r.vid, name: c.r.name, item: c.r.item, n: c.n, from: T.vid, no: Object.keys(no), ...(c.fish ? { fish: c.fish, side: c.side } : {}) };
  return null;
}
// ★★[T2509 2027-01-02 · PM 카드] 집 선 손님도 이웃에서 다음 이웃으로 곧장 — 제 마을에 들르는 것과 걷는 초로 견준다.
//     왜(보고/T2502 5절 ③): 여름 광산4 가 어촌10 에 내고 428걸음 옆 농촌15 로 가려고 집을 들러 1,552걸음을 걸었다. T2427 은 빈터 문을 여는 카드라 집 선 손님을 뺐을 뿐이다.
//   곧장 = (여기 → 다음 → 집) ↔ 들름 = (여기 → 집 → 다음 → 집). 받은 삯을 곧장이면 끝까지 지고, 들르면 첫 걸음만 진다(걸음 배수 `onbLoadMul`) — 삯이 무거우면 집에 두는 쪽이 이긴다. 다음 삯은 어느 쪽이나 지고 온다.
//   금 = 그 이웃에서 그 삯까지 지고 집까지 `ONB_TRIP_MIN` 분(집에서 떠날 때와 같은 수) — 더 넓히면 여름 손님이 60분에 집까지 45분 거리에 선다(보고/T2509). 배 = 가진 것(받을 삯까지)을 다 먹어도 집에 닿기 전에 급한 단계가 될 셈이면 안 간다. 물 · 추위는 그 걸음들이 앞에 서 있다(먹고 마시고 몸 녹이는 칸). 제 마을 부탁 소문이 왔으면 돌아간다(종전). 여럿이면 빨리 끝날 것부터 — 집까지 오는 초를 더해 고르니 여름에 집에 가져온 곡식이 8 % 적었다.
function onbTripLen(I, a, b) {   // 두 마을 사이 걸음 — 본 게시판의 길(어느 쪽 판이든) · 없으면 곧은 걸음 × 1.25(교역로가 굽은 몫 · 보고/T2394)
  for (const [x, y] of [[a, b], [b, a]]) { const B = I.boards ? I.boards(x) : null, r = ((B && B.nbr) || []).find((q) => q && q.vid === y && q.way && q.steps > 0); if (r) return +r.steps; }
  const p = I.anchor ? I.anchor(a) : null, q = I.anchor ? I.anchor(b) : null; return p && q ? Math.hypot(p.x - q.x, p.y - q.y) / onbAskCell(I) * 1.25 : null;
}
function onbTripOn(I, s, T, nbr, no) {   // → 이어 갈 걸음(`trip`) | null(종전대로 돌아가기)
  const J = Object.assign({}, I, { tripNo: no, askSrc: onbAskMemo(I) }), C = I.carry, cap = C && C.cap > 0 ? C.cap : Infinity, kg = (C && C.kg) || 0, W = I.weights || {}, v = (w) => ONB_WALK_SPS * onbLoadMul(w / cap), FX = I.foodFx || {}, home = s.vid;
  if (nbr.some((r) => r && r.vid === home && ((c) => c && c.t !== 1)(onbTripPick(J, [r], home)))) return null;
  const pay = Object.values(T.pay || {}).reduce((a, q) => a + Math.min(q[1], Math.floor(+((I.bag || {})[q[0]]) || 0)) * (+W[q[0]] || 0), 0), ah = onbTripLen(I, T.vid, home), eat = (k, n) => Math.max(0, +((FX[k] || {}).hunger) || 0) * n, has = Object.keys(I.bag || {}).reduce((a, k) => a + eat(k, Math.floor(+I.bag[k] || 0)), 0);
  if (ah == null) return null;
  for (const c of onbTripList(J, nbr.filter((r) => r && r.vid !== T.vid && r.vid !== home), T.vid, false)) {
    const ab = +c.r.steps || 0, hb = onbTripLen(I, home, c.r.vid), k = c.r.take || c.r.rewItem, p2 = c.rw * (+W[k] || 0); if (hb == null || hb / v(kg + p2) / 60 > ONB_TRIP_MIN || c.sec === Infinity) continue;
    const on = ab / v(kg) + hb / v(kg + p2), via = ah / v(kg) + hb / v(kg - pay) + hb / v(kg - pay + p2); if (!(on < via)) continue;
    const sec = c.sec + hb / v(kg + p2), rH = onbNearRate('hunger', I.hunger, Date.now()), low = ONB_NEAR_FLOOR.hunger + ONB_NEAR_SPARE;   // [T1310 클라 시계] 지켜본 동안만
    if (I.hunger + has - c.sec * rH <= low || I.hunger + has + eat(k, c.rw) - sec * rH <= low) continue;
    return { vid: c.r.vid, name: c.r.name, item: c.r.item, n: c.n, from: T.vid, no: Object.keys(no), ...(c.k !== c.r.item ? { k: c.k } : {}), ...(c.fish ? { fish: c.fish, side: 'there' } : {}), ...(T.pay ? { pay: T.pay } : {}) };
  }
  return null;
}
// ★★[T2452 2026-12-30 · PM 카드] 이웃 마을에 다녀오는 길 위의 먹을 것 — 하루치 문은 떠날 때 한 번만 묻는다. 길 위에서는 배고픔 무들(1단계)이 서고 가방에 먹을 것이 없을 때(있으면 먹기 칸 `onbBagEat` 이 앞)만 마련하고, 시작한 마련은 하루치까지 끝낸다.
//     뿌리(봄 어촌1 · 보고/T2452): 하루치를 채워 떠난 손님이 길에서 한 마리 먹자마자 하루치 밑이 돼 한가운데서 약초 · 낚시로 6분을 샜고, 하루치에 막 닿았다가 또 먹어 6초 걷고 돌아섰다.
//     돌아서는 걸음도 떠나는 걸음이다 — 그 이웃에서 하루치를 채우고 돌아선다. 까닭이 붙은 `trip.back` 이 그려지면 길 위.
function onbTripFed(I, K, s) {
  const T = I.trip;
  if (I.roadFood || (((I.bodyNeed || {}).hunger) | 0) >= 1) return onbSelfFoodPlan(I, K) || onbTripPlan(I, K, s);
  const t = onbTripPlan(I, K, s);
  return (t && (T.back || !(t.trip && t.trip.back))) ? t : (onbSelfFoodPlan(I, K) || t);
}
const onbOnTrip = (I, s) => !!(I.trip && s && I.nearVid !== s.vid);   // 제 마을을 나선 뒤
// 「쉬어 가기」 바로 앞 — 다녀오는 중이면 그 걸음 → 제 마을 창 열기(T2251) → ㉠ 마을 재료 → ㉡ 이웃 마을 부탁 → null(부르는 자리가 쉬어 가기)
function onbIdlePlan(I, K, s) {
  if (!I || !(I.homeOwn || I.idleAll) || !s || s.vid == null) return onbVvOpenPlan(I, K);
  return (I.trip && onbTripPlan(I, K, s)) || onbVvOpenPlan(I, K) || onbMatOrTrip(I, K, s);
}
// ★★[T2407 ④ 2026-12-26 · PM 카드] 채울 부탁이 여러 날 걸리는 광석(이나 닿는 광맥이 없는 광석)뿐인 손님 — 그 부탁은 맨 뒤로, 먼저 먹을 것 마련 → 마을 창 → 마을 재료 → 이웃 마을 부탁(집 선 사람과 같은 걸음들).
//     왜(보고/T2405 3절 ③): 가을 광산5 가 「여러 날 걸리는 부탁입니다」라면서 60분 내내 덩이마다 0.3 % 인 금을 캤다. 이웃 마을 부탁도 · 마을 재료를 채워 준 것도 받아들임 +1 이고, 셋이면 빈터가 열린다(서버 `ONB_LOT_AFTER`).
//     다 없으면 null — 그 부탁을 종전처럼 말한다.
const onbNoLot = (I, s) => !!(I && !I.homeOwn && s && !s.lotOk && !s.own);
function onbLateFirst(I, K, s, stock) {
  const idle = () => onbIdlePlan(Object.assign({}, I, { idleAll: true }), K, s);
  if (I.homeOwn) return onbSelfFoodPlan(I, K) || idle();
  return ((((I.bodyNeed) || {}).hunger | 0) >= 1 && onbGuestFood(I, K)) || idle() || (stock === false ? null : onbGuestFood(I, K));   // ★[T2414] 배고프면 먹을 것이 먼저 · 안 고프면 하루치 모으기는 문 여는 길 뒤
}
// ★★[T2414 2026-12-27 · PM 카드] 빈터 없는 손님에게는 빈터 문을 여는 길을 먼저 말한다 — 문을 여는 것은 제 마을 부탁 하나를 다 채우는 것 · 또는 이웃 마을 부탁과 이번 단계 재료를 다 채운 것이 합쳐 셋(서버 `ONB_LOT_AFTER`). ★[T2442] 켬 — 어느 마을 부탁이든 하나 · 집터 재료 한 번.
//     왜(보고/T2409 4절): 문이 열린 손님 넷은 다 집을 지었고, 안 열린 여덟은 60분 끝에 0 ÷ 3 이었다. 걸린 부탁이 0 이면 「쉬어 가기」 · 광석뿐이면(기대 60분 안) 계속 캐기만 시켰다.
//     광석 부탁 q 앞에 설 걸음 | null — 제 마을 물고기 부탁이 같이 걸렸으면 그것(하나로 열린다) → 먹을 것 → 마을 창 → 마을 재료 → 이웃 마을 부탁. 집 선 사람은 종전대로 여러 날짜리만 뒤로.
function onbDoorFirst(I, K, s, q, ctx) {
  const no = onbNoLot(I, s), bn = onbBarnPlan(I, K, s, q, ctx); if (bn) return bn;   // ★[T2506] 곳간에 하나 넣는 것이 더 빠르면(끔 = null)
  //   ★★[T2427 ㉯] 광맥 답을 기다리는 동안(`oreWait`) — 빈터 없는 손님은 답이 와도 어차피 아래 차례가 앞이므로 지금 그대로 낸다(답이 와도 안 바뀐다). 그 밖은 첫 답 앞에서만 먹을 것 마련.
  //     왜(보고/T2425 3-2): 손님 여섯이 들어오자마자 「잠시만 기다리십시오」 앞에 5 ~ 80초 섰다. 아무 할 일도 없으면 종전 기다림.
  if (no && I.vvNeed && I.nearVid === s.vid && !(q && q.deliver) && !(I.trip && !I.trip.back) && !(((I.bodyNeed || {}).hunger | 0) >= 1) && onbSiteLot(I, s)) return onbDoorTail(I, s, onbGiveStep(I, K, I.vvNeed), q);   // ★[T2442] 마을에 섰고 가방에 집터가 받을 재료가 있다 — 내는 것이 가장 빠른 문
  if (q && q.oreWait && !no) return !q.oreFirst ? null : I.homeOwn ? onbSelfFoodPlan(I, K) : onbGuestFood(I, K);
  if (q && q.oreWait) q = Object.assign({}, q, { ore: true });
  //   ★★[T2474] 못 대는 부탁(소금 · 가죽 · 고기)뿐이면 이웃 마을 · 마을 재료 — 그것도 없으면 종전 글
  if (no && ctx && onbAskHard(I, q)) return onbDoorTail(I, s, onbLateFirst(I, K, s, false), q);
  const F = no && ctx && q && !q.deliver && !q.late && !q.oreWait && !q.packNote && !(I.trip && I.trip.back) ? onbAskFast(I, s, q, ctx) : null;
  if (F && F.own && !F.same) { const o = onbQuestPlan(I, K, Object.assign({}, ctx, { only: F.own })); if (o && !o.noWay && !o.noTree) { o.questStep = true; return o; } }
  if (F && F.trip && !q.ore) { const hu = (((I.bodyNeed || {}).hunger) | 0) >= 1 ? onbGuestFood(I, K) : null, t = hu || onbTripPlan(I, K, s); if (t) return onbDoorTail(I, s, t, q); }
  if (!q || !(q.late || (q.ore && no))) return null;
  if (no && ctx && !(F && F.own)) {
    const o = onbQuestPlan(I, K, Object.assign({}, ctx, { noOre: true }));
    if (o && o.qVid === s.vid && !o.noWay && onbIsFishAsk(o.qItem)) { o.questStep = true; return o; }
  }
  //   ★★[T2454 2026-12-30 · PM 카드] 광석 부탁을 들은 뒤 날이 바뀌었고 곡괭이가 아직 없으면, 곡괭이 재료를 찾기 전에 제 마을에 새로 걸린 부탁부터 듣는다(하루 한 번 · 배고프지 않을 때 · 이웃 길 위가 아닐 때).
  //     왜: 겨울 어촌1 의 붕어 부탁은 첫 마감(13분쯤)에 걸렸는데 손님은 앞날 들은 구리만 알고 24.7분까지 곡괭이를 만들었다 — 붕어 아홉을 들고 있었다(보고/T2454). 물고기 부탁을 알면 위에서 먼저 선다(T2414).
  if (no && !(I.trip && !I.trip.back) && !(((I.bodyNeed || {}).hunger | 0) >= 1) && !onbToolHas(I, ['pickaxe'], false)) { const aa = onbAskAgain(I, s); if (aa) return aa; }
  const lf = onbLateFirst(I, K, s, !!(q.late || q.oreFirst));
  if (F && F.same && lf && (lf.tripStep || lf.askTrip)) return null;   // ★[T2474] 이웃보다 이 광석이 빨리 끝난다
  const sy = onbOreStay(I, K, s, q, lf); if (sy) return sy;   // ★[T2504]
  return onbDoorTail(I, s, lf, q);   // 문 여는 길이 없으면 종전대로 그 광석(하루치 모으기는 여러 날짜리 앞에서만 · T2407)
}
// ★★[T2504 2027-01-02 · PM 카드] 제 마을 광석 부탁의 길 답이 아직 안 왔으면 먼 이웃(600걸음 넘음)으로 나서지 않는다 — 그동안은 어느 쪽을 골라도 드는 연장부터 만든다.
//     왜(보고/T2503 4절 · 보고/T2504): 총 분 견줌(`onbAskFast`)은 답이 와야 서고, 떠난 손님은 다시 견주지 않는다. 느린 상자에서 답이 34 ~ 50초 걸리자 겨울 광산4 가 제 마을 흑요석(다 더해 19분)을 두고 1,258걸음 밖 나무(25분)로 떠나 한 시간 안에 집을 못 지었다.
//     돌아세우는 길보다 이쪽이 짧다 — 떠난 뒤 30초면 60걸음을 되걷지만 연장은 버리는 걸음이 없다. 한 마을 · 들은 날 하나에 `ONB_STAY_MS` 까지만 기다린다(답이 끝내 안 오면 종전대로 떠난다). 답이 제때 온 손님은 이 칸을 안 본다.
const ONB_STAY_STEPS = 600, ONB_STAY_MS = 90000;   // 걸음 · 기다리는 상한(재어 본 가장 늦은 답 66초)
let onbStayAt = null;   // { vid, hd, t } — 처음 붙든 때
const onbStayKey = (heard, vid) => { const h = heard && heard.of ? heard.of[vid] : null; return h ? h.day : null; };
function onbStayLeft(heard, vid, now) { const A = onbStayAt; return A && A.vid === vid && A.hd === onbStayKey(heard, vid) ? Math.max(0, ONB_STAY_MS - (now - A.t)) : ONB_STAY_MS; }
function onbOreStay(I, K, s, q, p) {   // p = 지금 그릴 칸 → 붙드는 칸 | null(p 그대로)
  const T = p && p.trip; if (!q.oreWait || !T || T.back || T.ore || !(I.oreStay > 0)) return null;
  const r = onbTripNbr(I, s.vid).find((x) => x && x.vid === T.vid && x.item === T.item); if (!r || !(+r.steps > ONB_STAY_STEPS)) return null;
  const v = I.anchor ? I.anchor(s.vid) : null, head = `${v && v.name ? `${v.name} 마을 ` : ''}부탁은 광석입니다. 광맥까지 가는 길을 알아보는 중입니다. `, mark = { oreWait: true, oreStay: true, qVid: s.vid };
  const tp = onbNoTreeFor(I, ONB_REACH_TREE) ? null : onbToolPlan(Object.assign({}, I, { need: { tool: 'pickaxe' } }));
  if (tp) {
    if (tp.step && tp.step.do === 'gather' && tp.step.res) {
      const a = I.nearRes ? I.nearRes([tp.step.res]) : null, noun = I.itemKo ? I.itemKo(tp.step.res) : String(tp.step.res);
      if (a && !a.cut && !a.land) { tp.target = { x: a.x, y: a.y }; tp.noun = noun; } else tp.guide = tp.guide.concat([' ' + onbLookTxt(I, noun, !!(a && a.cut), a && a.land, tp.step.res)]);
    }
    tp.guide = [`${head}그동안 연장부터 만드십시오. `].concat(tp.guide); tp.toolFor = 'ore';
    return Object.assign(tp, mark);
  }
  const f = onbGuestFood(I, K); if (f) return Object.assign(f, mark);
  return Object.assign({ stage: 'quest', item: '광맥 찾기', target: null, guide: [`${head}잠시만 기다리십시오.`] }, mark);
}
//     그 걸음 끝에 붙는 까닭 한 줄(빈터까지 몇 번 · 미뤄 둔 광석 부탁) — 먹을 것 · 돌아오는 길에는 안 붙인다
function onbDoorTail(I, s, p, q) {
  if (!p || !onbNoLot(I, s) || !Array.isArray(p.guide) || !(p.matStep || p.selfFood === 'vvOpen' || p.selfFood === 'give' || (p.tripStep && !(p.trip && p.trip.back)))) return p;
  const left = Math.max(1, (s.need | 0) - (s.contrib | 0)), L = q && q.qItem ? (I.itemKo ? I.itemKo(q.qItem) : String(q.qItem)) : '';
  if (s.siteLot) {   // ★[T2442] 켬 — 이 한 걸음이 무엇을 여나
    const how = (p.matStep || p.selfFood === 'give') ? '한 번만 보태면' : p.tripStep ? (left > 1 ? `이웃 마을 부탁을 ${left}번 더 채우면` : '이 부탁 하나를 채우면') : '마을이 짓는 집에 재료를 한 번 보태거나 어느 마을 부탁이든 하나를 채우면';
    p.guide = p.guide.concat([` ${how} ${p.tripStep ? '처음 들어간 마을 ' : ''}촌장이 빈터를 내어 줍니다.${L ? ` 마을의 ${L} 부탁은 그 뒤에 해도 됩니다.` : ''}`]);
    return p;
  }
  p.guide = p.guide.concat([` 마을이 짓는 것의 이번 단계 재료를 다 채우거나 이웃 마을 부탁을 채우는 일을 ${left}번 더 하면 촌장이 빈터를 내어 줍니다.${L ? ` 마을의 ${L} 부탁은 그 뒤에 해도 됩니다.` : ''}`]);
  return p;
}
//     다 모아 든 제 마을 부탁이 빈터 문을 여는가 — 첫 끼 앞이라도 굽기 · 먹기보다 내기가 먼저(허기 문턱은 `onbDeliverNear` 그대로). 겨울 임업1 은 붕어 다섯을 들고 허기 46  · 마을까지 216걸음이라 굽기만 들었다(어촌1 은 내고 집을 지었다).
const onbDoorAsk = (I, s, p) => !!(p && p.deliver && onbNoLot(I, s) && p.gate === s.vid);
//     이웃 마을 부탁을 먼저 채워 첫 의뢰가 지난(`firstDone`) 빈터 없는 손님 — 다녀오는 걸음 → 시작 마을 부탁 → (그것이 여러 날짜리뿐이면) 위 차례. 걸린 부탁이 없으면 null(종전 「게시판 의뢰 하기」).
function onbGuestAsk(I, K, s) {
  if (!onbNoLot(I, s)) return null;
  if (I.trip && (I.trip.back || I.nearVid !== s.vid)) return onbTripPlan(I, K, s);
  const ctx = { near: I.nearVid === s.vid ? s.vid : null, greetVid: s.vid, quest: null }, q = onbQuestPlan(I, K, ctx);
  const p = q ? (onbDoorFirst(I, K, s, q, ctx) || q) : onbBarnPlan(I, K, s) || onbDoorTail(I, s, onbLateFirst(I, K, s));   // ★[T2414] 광석뿐이거나 걸린 부탁이 없으면 빈터 문을 여는 길
  if (p && p === q) p.questStep = true;
  return p;
}
let onbMatOn = false, onbTrip = null, onbTripAt = 0, onbRoadFood = false;   // ★[T2452] onbRoadFood = 길 위에서 시작한 먹을 것 마련(다시 걷는 칸이 그려지면 내림)
const onbTripNo = {};
let onbAskHeld = null;   // ★[T2474] 지금 권하고 있는 부탁(o:품목 · t:마을|품목)
let onbOreSaid = null;   // ★[T2427] 광석 걸음을 말한 마을 — 그 뒤 다시 묻는 동안은 딴 일로 안 되돌린다
function onbIdleNote(p, I) {
  const now = Date.now(), home = I && I.state ? I.state.vid : null;   // [T1310 클라 시계] 게시판을 본 때와 견줄 때만
  if (p && p.oreStay && !(onbStayAt && onbStayAt.vid === home && onbStayAt.hd === onbStayKey(I.heard, home))) onbStayAt = { vid: home, hd: onbStayKey(I.heard, home), t: now };   // ★[T2504]
  if (p && home != null && !p.oreWait && !p.trip && onbIsOre(p.qItem)) onbOreSaid = home;
  if (p && p.trip && !p.trip.back) onbAskHeld = `t:${onbTripKey(p.trip.vid, p.trip.item)}`;   // ★[T2474]
  else if (p && !p.oreWait && p.qItem && p.qVid === home) { const b = I.boards ? I.boards(home) : null, r = ((b && b.rows) || []).find((x) => x && (x.item === p.qItem || (Array.isArray(x.give) && x.give.indexOf(p.qItem) >= 0))); onbAskHeld = `o:${r ? r.item : p.qItem}`; }
  else if (p && (p.barnStep || p.selfFood === 'barn')) onbAskHeld = 'g';   // ★[T2506]
  else if (p && I && I.homeOwn && (p.askAgain || p.stage === 'rest')) onbAskHeld = null;   // ★[T2495] 딴 일로 넘어갔다 — 붙들던 광석(`onbHomeWay`)은 놓는다
  if (p && p.matStep) onbMatOn = true; else if (p && (p.selfFood === 'give' || p.stage === 'rest' || p.tripStep)) onbMatOn = false;
  if (!I || !(I.homeOwn || onbNoLot(I, I.state))) { onbTrip = null; onbRoadFood = false; return; }   // ★[T2407] 빈터 없는 손님도 다녀온다
  const hd = I.heard && I.heard.of[home] ? I.heard.of[home].day : null;
  if (p && p.trip) onbTrip = Object.assign({ t: now, hd }, p.trip);
  if (onbTrip && !onbTrip.back && onbTrip.from == null && I.nearVid === home && hd !== onbTrip.hd) { if (onbTrip.hd >= 0 && onbTrip.hd != null) onbTrip = null; else onbTrip.hd = hd; }   // ★[T2495] 아직 제 마을인데 새 날 게시판을 들었다 — 처음부터 다시 고른다(권하던 것은 `onbAskHeld` 가 붙든다)
  if (onbTrip && p && p.deliver && p.qVid === onbTrip.vid && I.boards) {   // ★[T2456] 이 이웃에서 받을 삯 — 돌아설 때 버리라고 하지 않게(`onbTripShed`)
    const b = I.boards(p.qVid), r = ((b && b.rows) || []).find((x) => x && (x.item === p.qItem || (Array.isArray(x.give) && x.give.indexOf(p.qItem) >= 0))), k = r && (r.take || r.rewItem);
    if (k) onbTrip.pay = Object.assign({}, onbTrip.pay, { [r.item]: [k, Math.floor(+(r.rewN != null ? r.rewN : r.rewQty) || 0)] });
  }
  if (onbTrip && onbTrip.no) { for (const k of onbTrip.no) onbTripNo[k] = 1; delete onbTrip.no; }   // ★[T2427] 이어 가며 두고 온 부탁
  if (onbTrip && onbTrip.back && onbTrip.fail) onbTripNo[onbTripKey(onbTrip.vid, onbTrip.item)] = 1;
  if (onbTrip && !onbTrip.back && I.nearVid === home && !(p && p.tripStep)) onbTrip = null;   // 떠나기 전에 제 마을에 다른 할 일이 생겼다
  if (onbTrip && onbTrip.back && I.nearVid === home) { onbTrip = null; onbTripAt = now; }
  if (!onbTrip || (p && p.tripStep)) onbRoadFood = false; else if (p && p.selfFood && I.nearVid !== home) onbRoadFood = true;
}
// ★[T2251 · PM] "쉬어 가기" 바로 앞 — 집이 선 사람이 이 판에서 제 마을 창을 아직 안 열었으면(받은 마을 창 자료 `vvData` 가 제 마을 것이 아님) 열기 한 걸음
//   열면 `onbSelfFoodPlan` ③ 보태기 사다리(마을 창 모자란 재료)가 받는다 · 연 뒤 보탤 것이 없으면 쉬어 가기(종전). 마을 창 손잡이 끔 = null(종전).
function onbVvOpenPlan(I, K) {
  if (!I || !(I.homeOwn || I.idleAll) || I.vvOpenFor === undefined) return null;
  const gv = (I.state && I.state.vid != null) ? I.state.vid : null;
  if (gv == null || I.vvOpenFor === gv) return null;
  const gat = (I.nearVid !== gv && I.anchor) ? I.anchor(gv) : null;
  return { stage: 'self', item: '마을 창 열기', target: gat ? { x: gat.x, y: gat.y } : null, gate: gv, selfFood: 'vvOpen',
    guide: ['마을 창을 열어 마을이 짓는 것을 보십시오. 가방의 것을 보탤 수 있는 일이 거기 적힙니다. 마을 창은 마을 한복판에서 ', K('Shift G'), ' 키로 엽니다.'] };
}
// ★[T2251 · PM] 서버 훈제 표 — 날것 id → { label, outKo, needs }(서버가 실어 보낸 것만 · 클라가 표를 안 든다)
//   ⓐ `preserve_menu`(서버 `preserveMenuPayload` — 모닥불 시설(`kind` 'cook')의 보존 줄 · 어종 · 고기 집합은 대표 하나) ⓑ 내 모닥불 창(`facility` 쪽지 · 보존 줄의 `from` = 가방에 가장 많은 그 집합의 것)
const onbSmokeKnown = new Map();
const onbDryKnown = new Map();   // ★[T2264] 말릴 수 있는 날것 → { label, outKo, needs } (서버 `preserve_menu` · 건조대 창 보존 줄의 `fromAny` — 종 집합 전부)
let onbSmokeAsked = false;
function onbSmokeNote(rows, kind) {
  for (const r of (rows || [])) {
    if (!r || !r.from || r.boil) continue;
    const k = r.kind === 'preserve' ? kind : r.kind;   // 시설 창 줄은 그 시설 갈래(쪽지의 `near.kind`) · 메뉴 줄은 제 갈래
    const needs = r.needs || Object.fromEntries(Object.entries(r.cost || {}).filter(([x]) => x !== r.from));
    if (k === 'dry') { for (const f of (Array.isArray(r.fromAny) ? r.fromAny : [r.from])) onbDryKnown.set(f, { label: r.label || '', outKo: r.outKo || '', needs }); continue; }
    if (k !== 'cook') continue;
    onbSmokeKnown.set(r.from, { label: r.label || '', outKo: r.outKo || '', needs });
  }
}
// ★[T2264] 본 칸의 내 건조대(내가 놓은 것 가운데 가장 가까운 것) → { x, y 절대 } | null — `onbMyFire` 와 같은 읽기(서버 `_facilityMine` = 제 것만 말린다)
function onbMyRack(c) {
  if (!c || !c.buildings || !c.meta) return null;
  const who = (typeof myPlayerId !== 'undefined' && myPlayerId) || (typeof myUsername !== 'undefined' && myUsername) || null;
  if (!who) return null;
  const ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0;
  const me = (typeof myAbsPredicted !== 'undefined' && myAbsPredicted) || null;
  let best = null, bd = Infinity;
  for (const b of c.buildings.values()) {
    if (!b || b.type !== 'drying_rack' || (((b.data && b.data.owner) || b.ownerId) !== who)) continue;
    const x = ox + b.x, y = oy + b.y, d = me ? Math.hypot(x - me.x, y - me.y) : 0;
    if (d < bd) { bd = d; best = { x, y }; }
  }
  return best;
}
function onbSmokeAsk(c) {
  if (onbSmokeAsked || !(c && c.ws && c.ws.readyState === 1) || typeof window === 'undefined' || typeof window.__sendPrimary !== 'function') return;   // 열린 연결에서만(닫혔으면 다음에 다시)
  onbSmokeAsked = true;
  try { window.__sendPrimary({ type: 'preserve_menu_ask' }); } catch (e) { onbSmokeAsked = false; }
}
// 남는 날것 하나 → { from, n, label, outKo } | null — 넘는 몫 = (가방 허기 − 하루치) ÷ 그 날것 한 개 허기(허기 없는 날것은 다) · 곁재료(땔감)가 가방에 있어야
function onbSmokePick(I, has, dayH, bagH) {
  const T = I.smokeKnown || null, FX = I.foodFx || {};
  if (!T || !(dayH > 0)) return null;
  for (const [id, r] of (T instanceof Map ? T : new Map(Object.entries(T)))) {
    const n = onbKeepN(I, id, has(id)); if (n < 1) continue;   // ★[T2453] 상한 묶음은 안 센다
    if (!Object.entries(r.needs || {}).every(([k, v]) => has(k) >= v)) continue;
    const h = (FX[id] && +FX[id].hunger > 0) ? +FX[id].hunger : 0;
    const over = h > 0 ? Math.min(n, Math.floor((bagH - dayH) / h)) : n;
    if (over >= 1) return Object.assign({ from: id, n: over }, r);
  }
  return null;
}
// ★[T2227] 채집 칸 — 맨손 E 로 얻는 먹을 것(welcome `nextTool.bare` · 먹을 것 표의 허기 > 0)을 주는 본 자연물 가운데 가까운 것(남의 땅 밖 · 곧게 닿는 것 · `onbNearRes`)
//   야생 군락(버섯밭 · 나물밭 · 벌통)이면 칸 이름 = 서버 동사 이름표(`resourceVerbs` — 「버섯 따기」 · 「나물 뜯기」 · 「꿀 따기」) · 그 밖(덤불)은 종전 "얻어 두십시오" 글.
const ONB_GROVE = { mushroom_patch: 1, greens_patch: 1, beehive: 1 };
// ★[T2261 덧] 군락 자리 이름 — 이름표 정본(`welcome.itemLabels`)에 군락 종 이름이 없어 글에 키(`mushroom_patch`)가 그대로 떴다 → 정본에 이름이 없을 때만 이 낱말(클라 글만 · 정본에 생기면 그쪽이 먼저).
const ONB_RES_KO = { mushroom_patch: '버섯밭', greens_patch: '나물밭', beehive: '벌통', wild_vine: '머루 덩굴' };
function onbResKo(I, t) { const n = I && I.itemKo ? I.itemKo(t) : String(t); return (n === t && ONB_RES_KO[t]) ? ONB_RES_KO[t] : n; }
function onbSelfForage(I, K) {
  if (!I.nearRes) return null;
  const FX = I.foodFx || {}, bare = (I.toolCfg && I.toolCfg.bare) || {};
  const foods = Object.keys(bare).filter((k) => FX[k] && +FX[k].hunger > 0);
  const types = []; for (const k of foods) for (const t of bare[k] || []) if (types.indexOf(t) < 0) types.push(t);
  const r = types.length ? onbViewFood(I, types) : null;
  if (!r || r.land || r.cut) return null;
  if (I.seen) I.seen.res = r.type;   // ★[T2411]
  const ko = (k) => (I.itemKo ? I.itemKo(k) : String(k));
  const jo = (w, a, b) => (typeof vvJosa === 'function' ? vvJosa(w, a, b) : a);
  const noun = onbResKo(I, r.type), fk = foods.find((f) => (bare[f] || []).indexOf(r.type) >= 0), f = fk ? ko(fk) : '먹을 것';
  const tgt = r.far ? null : { x: r.x, y: r.y };
  const vb = ONB_GROVE[r.type] ? ((I.resVerb && I.resVerb[r.type]) || null) : null;
  const head = `가방의 먹을 것이 하루치가 안 됩니다. ${r.far ? `${r.far} ` : ''}`;
  if (vb) return { stage: 'self', item: vb, noun, target: tgt, selfFood: 'forage', guide: [head, `${noun} 곁에서 `, K('E'), ` 키로 ${vb}${jo(vb, '을', '를')} 하십시오. ${f}${jo(f, '을', '를')} 얻습니다.`] };
  return { stage: 'self', item: '먹을 것 모으기', noun, target: tgt, selfFood: 'forage', guide: [head, `${noun} 곁에서 `, K('E'), ` 키로 ${f}${jo(f, '을', '를')} 얻어 두십시오.`] };
}
// ★[T2227] 사다리 기억 — 칸이 낚시 사다리 걸음(재료 · 제작 · 들기 · 물가 · 낚기)을 냈으면 세우고, 구운 것 받기 칸을 냈으면(사다리 끝) 내린다. 집이 없으면 내린다.
const ONB_LADDER_STEPS = { rodMat: 1, rod: 1, hold: 1, water: 1, fish: 1 };
function onbSelfLadderNote(p, I) {
  if (!I || !I.homeOwn) { onbSelfLadder = false; return; }
  const k = p && p.selfFood;
  if (k && ONB_LADDER_STEPS[k]) onbSelfLadder = true;
  else if (k === 'collect') onbSelfLadder = false;
}
// ★[T2227 · PM] 집 선 사람의 부탁 칸 — 마을 창 첫 쪽 부탁(받은 게시판 줄 · 받은 마을 창 자료 · 촌장 첫 부탁) 가운데 지금 채울 수 있는 것만:
//   가방에 다 있음 · 맨손 E 로 얻는 곳을 앎(`onbBareWhere`) · 도구 문 걸음을 앎(`nextTool.via`). 하나도 없으면 null(부르는 자리가 제 먹을 것 · 종전 칸으로).
//   채울 것이 있으면 그 품목과 얻는 길(★[T2195] `onbGetStep` 을 그대로 부름 — 고쳐 쓰지 않음).
function onbHomeAsk(I, K, s) {
  I = onbAskI(I);   // ★[T2402]
  const near = I.nearVid != null ? I.nearVid : null;
  const open = (b) => (b && Array.isArray(b.rows)) ? b.rows.filter((r) => r && (r.remain | 0) > 0) : [];
  const boards = I.boards || (() => null);
  let vid = null, rows = [];
  //   ★받은 게시판이 있으면 그 판이 정본이다 — 열린 줄이 0 이어도 옛 촌장 부탁 · 마을 창 자료로 내려가지 않는다(뒤 판 농촌1: 판은 나무 남은 0 인데 촌장 첫 부탁 "나무 1개"로 납품 칸이 19분)
  const bNear = near != null ? boards(near) : null, bHome = (s && s.vid != null) ? boards(s.vid) : null;
  if (open(bNear).length) { vid = near; rows = open(bNear); }
  else if (open(bHome).length) { vid = s.vid; rows = open(bHome); }
  else if (bNear || bHome) { rows = []; }
  else if (I.vvReq && I.vvReq.rows && I.vvReq.rows.length) { vid = I.vvReq.vid; rows = I.vvReq.rows; }
  else if (I.greet && I.greet.quest && (I.greet.quest.remain | 0) > 0) { vid = I.greet.vid; rows = [{ item: I.greet.quest.item, remain: I.greet.quest.remain, rewQty: I.greet.quest.rewQty, give: null }]; }
  let best = null; const more = [];
  for (const r of rows) {
    const gv = (Array.isArray(r.give) && r.give.length) ? r.give : [r.item];
    if (r.part) { if (onbAskHave(I.bag, r).have >= (r.remain | 0) && (!best || best.t > 0 || (+r.rewQty || 0) > best.rw)) best = { r, k: gv[0], t: 0, rw: +r.rewQty || 0 }; continue; }   // ★[T2378]
    for (const k of gv) {
      let t = onbQuestTier(I, k, r.remain | 0);
      if (t === 1 && !onbBareWhere(I, [k])) t = 9;
      if (t > 2) { if (k === r.item) more.push({ r, k, t, rw: +r.rewQty || 0 }); continue; }   // ★[T2374] 아래 광석 · 물고기 · 소금
      const rw = +r.rewQty || 0;
      if (!best || t < best.t || (t === best.t && rw > best.rw)) best = { r, k, t, rw };
    }
  }
  if (!best) return onbHomeWay(I, K, vid, more, rows);
  const ko = (x) => (I.itemKo ? I.itemKo(x) : String(x));
  const k = best.k, n = best.r.remain | 0, L = ko(k), have = Math.floor((I.bag || {})[k] || 0);
  const base = { stage: 'quest', item: `마을 부탁 — ${L} ${n}개`, qVid: vid, qItem: k, questStep: true, homeAsk: true };
  const vil = (vid != null && I.anchor) ? I.anchor(vid) : null;
  if (best.t === 0) {
    const at = (near != null && near === vid) ? null : vil;
    if (best.r.part) return Object.assign(base, { gate: vid, target: at ? { x: at.x, y: at.y } : null }, onbPartDone(I, K, best.r, '마을 부탁을 채울 수 있습니다. '));   // ★[T2378]
    return Object.assign(base, { deliver: true, gate: vid, target: at ? { x: at.x, y: at.y } : null,
      guide: [`마을 부탁을 채울 수 있습니다. ${L} ${n}개를 가방에 다 가졌습니다. 마을 한복판에서 `, K('Shift N'), ' 키로 납품하십시오.'] });
  }
  const g = onbGetStep(I, K, k, best.t, `마을 부탁을 채울 수 있습니다. ${L} ${n}개를 구해 오면 됩니다. 지금 ${have}개가 있습니다. `, [' 다 모으면 마을 한복판에서 냅니다.'], base);
  return (g && g.noTree && onbHomeWay(I, K, vid, more, rows)) || g;   // ★[T2374 ㉠] 걸어서 닿는 나무가 없으면 빨리 캘 광석이 먼저
}
// ★★[T2374 ㉠ · PM 카드] 집 선 사람에게도 기대 분(걸음 + 캐는 분 · 서버 칸 물음 `ores`)이 15분 안인 광석 부탁은 권한다 — 그보다 긴 것은 종전대로 뺀다(T2227 의 뜻 = 집 지은 사람을 여러 날짜리 광석에 묶지 않는다).
//     뿌리(보고/T2366): 가을 광산4 가 움집을 지은 뒤 11분짜리 흑요석 부탁을 두고 「지금 채울 수 있는 마을 부탁이 없습니다」에 12.4분 섰다.
//     그다음은 물고기(낚싯대 사다리) · 갯벌이 걸어서 닿는 소금(㉢) — 걸음을 못 대면 null(종전 "쉬어 가기").
const ONB_HOME_ORE_MIN = 15;   // 분(PM)
function onbHomeWay(I, K, vid, more, rows) {
  const ko = (x) => (I.itemKo ? I.itemKo(x) : String(x)), M = onbOreMins(I, rows, vid);
  //   ★[T2495] 권하던 광석은 15분을 조금 넘어도 붙든다 — 겨울 광산4 는 집과 마을 사이에서 15분 금을 넘나들어 「흑요석」 ↔ 「촌장에게 다시 가 보기」를 여섯 번 오갔다(6분)
  const ore = more.filter((c) => c.t === 3 && M[c.k] != null && M[c.k] <= ONB_HOME_ORE_MIN + (I.askHeld === `o:${c.r.item}` ? ONB_ASK_KEEP / 60 : 0)).sort((a, b) => (M[a.k] - M[b.k]) || (b.rw - a.rw));
  let heavy = false;
  for (const c of ore.concat(more.filter((q) => q.t > 3 && onbIsFishAsk(q.k, q.r.give)), more.filter((q) => q.t > 3 && q.k === ONB_SALT))) {
    if (heavy && c.t === 3) continue;
    const n = c.r.remain | 0, L = ko(c.k), head = `마을 부탁을 채울 수 있습니다. ${L} ${n}개를 구해 오면 됩니다. ${c.t === 3 ? onbOreTime(I, M[c.k], c.r) + onbOrePart(I, c.r) : ''}`, back = ' 다 모으면 마을 한복판에서 냅니다.';
    const base = { stage: 'quest', item: `마을 부탁 — ${L} ${n}개`, qVid: vid, qItem: c.k, questStep: true, homeAsk: true, ...(c.t === 3 ? { qNeed: onbOreNeed(I, c.r) } : {}) };
    const p = c.t === 3 ? onbOreStep(I, K, c.k, head, base, c.r.give) : onbWayStep(I, K, c.k, n, head, Object.assign({ target: null }, base), c.r.give, back);
    if (p && !p.noWay && !p.noTree) return p;
    if (p && p.packNote) heavy = true;   // ★[T2390] 무거우면 다른 광석도 못 캔다
  }
  return null;
}
// ★[T2227] 받은 마을 창 자료(`vvData` — 연 적이 있어야 옴)의 부탁 줄 → { vid, rows:[{ item, remain }] } | null(읽기만)
function onbVvReq() {
  try {
    const D = (typeof vvData !== 'undefined' && vvData) || null;
    if (!D || !Array.isArray(D.requests)) return null;
    const rows = D.requests.map((r) => ({ item: r.res, remain: Math.max(0, (+r.qty || 0) - (+r.filled || 0)), rewQty: 0, give: null })).filter((r) => r.item && r.remain > 0);
    return rows.length ? { vid: (typeof vvVid !== 'undefined') ? vvVid : null, rows } : null;
  } catch (e) { return null; }
}
const ONB_FISH_WAIT = 3;   // 배
const ONB_HOLD_LOW = 38;   // 허기가 여기 밑이면 낼 나무로도 불을 피운다 — 온 마을 셈(보고/T2487 3절): 끝까지 지키면 급한 단계로 내려간 손님이 늘었고 38 · 40 · 44 에서는 안 늘었다. 60분 판의 겨울 광산4 는 허기 40 에 이웃에 낼 나무를 썼다
const ONB_MEAL_NEAR = 12;   // ★[T2487] 시작한 끼니를 잇는 둘레(걸음) — 걸어 둔 것을 받으러 되돌아가도 되는 거리
const ONB_COOK_NEAR = 64;   // ★[T2209] 요리 창 "불 곁" — 서버 시설 반경(`facility.js` 모닥불 range 96)의 안쪽 · 칸 글만 가른다(서버 문은 그대로)
// ══ ★★[T2399 2026-12-26 · PM 카드] 물고기를 모아서 굽기 — 한 마리마다 불에 다녀오면 먹을수록 진다(보고/T2392 §3-1: 구운 붕어 +3 · 몸은 1분에 2 ~ 3 깎임 · 불까지 70걸음이면 허기 27 → 12) ══════
//   물가에 서 있고 낚싯대가 있을 때만 셈한다. 가방의 날 물고기를 지금 다 구워 먹고 물가로 돌아왔을 때 채울 만큼 차 있으면 불로 · 모자라면 더 낚으라고.
//     남은 몫 = 채울 허기 + 다녀오는 걸음 동안 깎일 허기 − 마리마다(그 구운 것의 허기 − 굽는 동안 깎일 허기)
//     채울 허기 = 지금 배고픔 무들이 풀리는 자리까지(배고픔 없는 제 먹을 것 마련은 하루치까지 · T2227 그 문).
//   깎이는 빠르기 = 곡식 1개의 허기(하루에 비는 허기) ÷ 하루 길이 · 걸음 = 서버 이동 값 × 지금 짐 · 몸 배수 · 굽는 때 = 모닥불 창이 준 값 · 낚는 빠르기 = 이 판에서 본 값.
//   바로 굽는 때(null): 이 판의 첫 끼 앞 · 배고픔 3단계 · 불에 닿기 전에 체력이 깎일 자리(허기 11)로 내려감 · 날것이 시들기 시작 · 불 쪽으로 이미 나섬 · 값을 모름 ·
//     낚는 것이 느려 한 마리가 제 몫을 못 벌면 다녀오는 값을 넘긴 때.
//   ★순수 함수 — 하네스 `test-t2399-fish-pile` 이 제품 글자 그대로 부른다.
const ONB_HUNGER_CLEAR = [59, 34.25];   // 배고픔 1 · 2단계 무들이 풀리는 허기 = 서버 `Body.STAGE_AT.hunger` − `STAGE_HYST`(하네스가 맞댐)
const ONB_HUNGER_HURT = 11;             // 허기로 체력이 깎이기 시작하는 자리 = 서버 `Body.extremeAt('hunger')`(하네스가 맞댐)
const ONB_FIRE_Q = 5;                   // 불 하나에 이어 걸 수 있는 수 = 서버 `Facility.MAX_QUEUE`(하네스가 맞댐)
// ★[T2449] 날 물고기 k 가운데 구울 수 있는 수 — 굽기가 묶음을 고르는 서버(`uiCfg.grillLot`)면 상한 묶음은 없는 셈 친다(그 때문에 덜 모으지도 더 모으지도 않게) · 아니면 종전 수
function onbRawSound(I, k, n) {
  const L = onbLotsOf(I, k);
  if (!L || !(typeof uiCfg !== 'undefined' && uiCfg && uiCfg.grillLot)) return { n, wilt: onbHasBadLot(I, k) };
  let a = 0, wilt = false;
  for (const l of L) if (l && l.stage !== 'spoiled') { a += +l.n || 0; if (l.stage && l.stage !== 'fresh') wilt = true; }
  return { n: Math.min(n, Math.floor(a + 1e-9)), wilt };
}
// ★[T2453] 날것 k 가운데 갈무리(훈제 · 말리기)할 수 있는 수 — 보존 가공이 묶음을 고르는 서버(`uiCfg.preserveLot`)면 상한 묶음은 없는 셈 친다 · 아니면 종전 수
function onbKeepN(I, k, n) {
  const L = onbLotsOf(I, k);
  if (!L || !(typeof uiCfg !== 'undefined' && uiCfg && uiCfg.preserveLot)) return n;
  return Math.min(n, Math.floor(L.reduce((a, l) => a + (l && l.stage !== 'spoiled' ? +l.n || 0 : 0), 0) + 1e-9));
}
function onbRawFish(I) {   // 가방의 구울 만한 날 물고기 { n, h(구운 뒤 허기 합), wilt }
  const CR = I.cookRecipes || {}, FX = I.foodFx || {}, bag = I.bag || {}, o = { n: 0, h: 0, wilt: false };
  for (const id of Object.keys(CR)) {
    const r = CR[id], n0 = r && r.forItem ? Math.floor(+bag[r.forItem] || 0) : 0, S = n0 >= 1 ? onbRawSound(I, r.forItem, n0) : null, n = S ? S.n : 0;
    if (!(n >= 1) || !onbCookWorth(I, id) || onbCookBad(I, r)) continue;
    o.n += n; o.h += n * (FX[id] ? +FX[id].hunger || 0 : 0); if (S.wilt) o.wilt = true;
  }
  return o;
}
// 채울 허기(먹을 것을 하나도 안 셈) · 모르면 NaN. bagH = 가방의 성한 먹을 것(배고픔이 없을 때만 셈 — 있으면 먹기 칸이 앞에서 먹인다)
function onbFoodWant(I, bagH) {
  const Q = I.fishPile, st = Q ? Q.st | 0 : 0, day = (I.foodFx && I.foodFx.food && +I.foodFx.food.hunger) || 0;
  if (!Q || !(I.hunger >= 0) || !(day > 0)) return NaN;
  return st >= 1 || I.mealTo ? (I.mealTo || ONB_HUNGER_CLEAR[Math.min(st, 2) - 1]) - I.hunger : (bagH == null ? NaN : day - bagH);
}
function onbFishPile(I, steps, bagH) {
  const Q = I.fishPile, want = onbFoodWant(I, bagH);
  if (!Q || Q.go || I.fishThin || !I.fed || (Q.st | 0) >= 3 || !(steps >= 0) || !isFinite(want) || !(Q.drain > 0) || !(Q.sps > 0) || !(Q.cookSec >= 0)) return null;
  const W = I.fishWater ? I.fishWater() : null, R = I.recipes && I.recipes.crude_rod;
  if (!W || !W.adj || !R) return null;
  const rod = (Array.isArray(I.tools) ? I.tools : []).some((t) => t && t.type === 'crude_rod' && !(t.d <= 0));
  if (!rod && !Object.entries(R.cost || {}).every(([k, v]) => Math.floor(+(I.bag || {})[k] || 0) >= v)) return null;
  const F = onbRawFish(I); if (!F.n || F.wilt) return null;
  const go = steps / Q.sps, trip = 2 * go * Q.drain, bake = Q.cookSec * Q.drain;
  if (I.hunger - (go + Q.cookSec) * Q.drain <= ONB_HUNGER_HURT) return null;
  const got = F.h - F.n * bake, one = F.h / F.n - bake - (Q.fishSec > 0 ? Q.fishSec : 0) * Q.drain;
  const left = (one > 0 ? Math.max(0, want) : 0) + trip - got;
  if (!(left > 0)) return null;
  //   ★[T2491 2026-12-31 · PM 카드] 한 마리 더 기다렸다가 불에 가서 구우면 배고픔 2단계로 내려갈 때는 지금 있는 것부터 굽는다 — 한 마리에 48초 드는 물가에서 다 모으는 동안 허기가 25 밑으로 빠졌다(보고/T2491).
  //     한 마리에 든 초 = 요사이 세 마리의 평균. 다녀오는 값도 못 버는 한두 마리면 종전대로 더 모은다. 한 마리 굽는 초보다 빨리 낚이는 물가면 곧 다 모이므로 안 나눈다(불을 두 번 오가는 몫이 더 크다 · `test-t2457-river-pick` ⑥). 이미 2단계면 채울 몫이 작아 위 셈이 곧 보낸다.
  const sec = Q.lastSec > 0 ? Q.lastSec : Q.fishSec > 0 ? Q.fishSec : ONB_FISH_SEC;
  if ((Q.st | 0) < ONB_BODY_STEP && sec > Q.cookSec && got > trip && I.hunger - (sec + go + Q.cookSec) * Math.max(Q.drain, Q.fall || 0) < ONB_NEAR_FLOOR.hunger) return null;
  return { n: F.n, more: one > 0 ? Math.ceil(left / one) : 0, steps: Math.round(steps) };
}
// 걸어서 닿는 불까지 걸음 — 서버 답은 물은 자리에서 센 것이라, 새 답이 오기 전이면 그 자리에서 지금 자리까지를 더한다(가을 광산4: 85걸음 떨어진 물가에서 앞 자리의 "1걸음"으로 셈해 두 마리만 들고 나섬)
function onbFireSteps(I, RC) {
  const Q = I.fishPile, d = (Q && Q.at && RC.x != null && RC.y != null) ? Math.hypot(Q.at.x - RC.x, Q.at.y - RC.y) / I.wordsCell : 0;
  return +RC.steps + d;
}
// ══ ★★[T2436 2026-12-29 · PM 카드] 물가 곁 제 불 — 아는 불이 없으면 한 마리만 들고 떠나지 않고 이 물가에 불을 피울 셈으로 모은다 · 아는 불이 멀고 도끼가 있으면 물가 곁에 피우는 것이 빠를 때 그쪽 ══════
//   뿌리(보고/T2436 1절): 불이 없다는 답이 오면 모아 굽기 셈을 안 불러, 한 마리를 들고 돌 · 나무를 찾아 떠났다. 불은 나무 곁에 놓아 다음 끼니에 또 걸었다.
//   피우는 초 = 나무까지 다녀오는 걷는 초 + 하나 베는 초(가방에 나무가 있으면 그 나무를 다시 벨 초만 · 터에 쓸 나무는 안 셈). 불까지 다녀오는 초보다 짧을 때만 — 이번 한 번의 왕복으로 견주니 다음 끼니부터는 덤이다.
//   안 서는 때(종전 차례): 첫 끼 앞 · 배고픔 3단계 · 허기가 체력을 깎을 자리에 가까움 · 마을 땅의 물가(먼 불 대신일 때) · 도끼도 나무도 없음(먼 불 대신일 때).
function onbShoreSec(I, make) {   // 이 물가에 제 불을 피우는 초 | null(도끼도 남는 나무도 없음) · ★[T2496] make = 도끼가 없으면 만드는 초까지 센다
  const BR = I.bldRecipes || {}, T = I.toolCfg || {}, bag = I.bag || {}, hold = Object.assign({}, onbLotHold(I), onbFireHold(I)), ck = Object.keys(BR).find((k) => BR[k] && BR[k]._buildType === 'campfire');
  if (!ck) return null;
  const lack = Object.keys(BR[ck]).filter((k) => k[0] !== '_' && typeof BR[ck][k] === 'number' && Math.floor(+bag[k] || 0) - (hold[k] | 0) < BR[ck][k]);
  if (!lack.length) return ONB_PICK_SEC;
  let steps = 0, tool = 0; const J = {};
  for (const m of lack) {
    const w = (T.via || {})[m], v = w && (T.verbs || {})[w.verb];
    if (!v || !(Array.isArray(I.tools) ? I.tools : []).some((t) => t && !(t.d <= 0) && (t.type === v.make || (v.ok || []).indexOf(t.type) >= 0))) { const a = v && make ? onbAskTool(I, v.make, J) : null; if (a == null) return null; tool += a; }
    const at = I.nearRes ? I.nearRes([w.res]) : null, A = (at && !at.cut && !at.land) ? null : (w.res === ONB_REACH_TREE && I.reach) ? I.reach(ONB_REACH_TREE) : null;
    const d = (at && !at.cut && !at.land) ? Math.hypot(at.x - I.me.x, at.y - I.me.y) / I.wordsCell : (A && A.ok) ? onbFireSteps(I, A) : NaN;
    if (!(d >= 0)) return null;
    steps += d;
  }
  return tool + 2 * steps / I.fishPile.sps + lack.length * ONB_PICK_SEC;
}
// known = 아는 불까지 걸음(없다고 답이 왔으면 null) → 불을 놓을 물가 { x, y, steps(피우는 초를 걸음으로), far } | null. 한 번 정하면 구울 물고기가 없어질 때까지 그 물가(`shoreGo`)
function onbShoreFire(I, known) {
  const Q = I.fishPile, me = I.me, cell = I.wordsCell, G = I.shoreGo;
  if (!Q || !me || !(cell > 0) || !(Q.sps > 0) || !(Q.drain > 0) || !I.fed || (Q.st | 0) >= 3) return null;
  const late = (sec) => I.hunger - (sec + (Q.cookSec >= 0 ? Q.cookSec : ONB_BAKE_SEC)) * Q.drain <= ONB_HUNGER_HURT, F = I.myFire, lit = F && F.lit !== false;
  if (G) {
    const back = Math.hypot(G.x - me.x, G.y - me.y) / cell;
    if (back > ONB_COOK_FAR || late(back / Q.sps) || (known != null && known <= back)) return null;
    if (lit && (Math.hypot(F.x - G.x, F.y - G.y) <= ONB_COOK_NEAR || Math.hypot(F.x - me.x, F.y - me.y) <= ONB_COOK_NEAR)) return null;   // 이미 피움
    return G;
  }
  let W = I.fishWater ? I.fishWater() : null, walk = 0;
  if (!W || !W.adj) {   // 물가를 떠난 길에서 아는 불이 없어짐(가을 광산3 60분 판: 이웃 마을로 가다 한 마리로 돌도끼부터 3.6분) — 본 물 · 배고픈 손님은 서버가 답한 낚을 물까지 걸어가 모은다
    if (known != null) return null;
    const A = (Q.st >= 1 && I.reach) ? I.reach(ONB_REACH_FISH) : null;
    if (W && W.x != null && !(I.lineCut && I.lineCut(W))) walk = Math.hypot(W.x - me.x, W.y - me.y) / cell;
    else if (A && A.ok) { W = { x: null, y: null }; walk = onbFireSteps(I, A); } else return null;
    if (!(walk >= 0)) return null;
  }
  const sec = onbShoreSec(I, known != null);
  if (late(walk / Q.sps + (sec || 0))) return null;
  if (known != null) {
    const A = I.reach ? onbCookAns(I) : null, near = (A && A.ok) ? Math.min(known, onbFireSteps(I, A)) : known;   // 제 불이 멀어도 화덕이 가까우면 그만
    if (sec == null || !(sec < 2 * near / Q.sps) || (I.fireLand && I.fireLand())) return null;
  }
  return { x: W.adj ? me.x : W.x, y: W.adj ? me.y : W.y, steps: (sec || 0) * Q.sps / 2, far: known != null, away: !W.adj };
}
function onbShorePile(I, sh, bagH) { const P = onbFishPile(sh.away ? Object.assign({}, I, { fishWater: () => ({ adj: true }) }) : I, sh.steps, bagH); if (P) P.own = true; return P; }
// ★★[T2445 2026-12-29 · PM 카드] 그 자리(`p` 절대 px)에 모닥불이 안 놓이나 — 서버 겹침 문(`tryBuild` 같은 층 32 px · 바닥과 움집 행은 겹쳐도 됨)을 받은 건물 목록으로 똑같이 본다.
//   왜: 봄 어촌1 손님이 제 움집 벽에 붙은 물가에서 「모닥불 피우기」를 7분 따라 [J] 를 눌렀지만 "이미 0F에 건축물이 있습니다"만 들었다(보고/T2445).
//   → null(놓임) | { x, y 빈 칸 가운데, steps, why } — 빈 칸 = 여섯 걸음 안 · 물 · 벽을 안 건너 곧게 닿음 · 남의 사유지와 마을 땅 밖.
//   ★★[T2467 ㉴ 2026-12-30 · PM 카드] 여섯 걸음 안에 없으면 걸어서 닿는 가장 가까운 빈 칸(마흔 걸음까지 · 굽은 길이면 첫 토막 `leg`) → 그것도 없으면 마을 밖 쪽(`out`) → 그래도 모르면 { why } 만.
//     왜: 가을 광산4 손님이 마을 밭 물가에서 "건물에서 몇 걸음 떨어진 빈 땅으로 옮기십시오"만 듣고 어느 쪽인지 몰라 헤맸다(보고/T2462). 밭 · 마당은 서버 겹침 문에는 걸리지만 걸어 지나가는 칸이다 — 길을 막는 것은 벽 · 문 · 울타리 · 계단 · 움집터뿐.
const ONB_FIRE_SPOT = 6, ONB_FIRE_FAR = 40, ONB_FIRE_OUT = 120, ONB_FIRE_WALL = { wall: 1, door: 1, fence: 1, stair: 1, hut_site: 1 };
const ONB_FIRE_WHY = { campfire: '이미 모닥불이 있어', farmland: '밭이라', vtile: '마을 마당이라' };
let onbFireFarMemo = null;   // { k: 선 칸 + 건물 수, t, r }
function onbFireSpot(c, p, land) {   // ★[T2497] land = 건물이 없어도 남의 마을 땅이면 빈 땅을 찾는다(추울 때)
  const S = (typeof CL_BUILDING_SIZE !== 'undefined' && CL_BUILDING_SIZE > 0) ? CL_BUILDING_SIZE : 0; if (!c || !c.buildings || !c.meta || !p || !S) return null;
  const F = Math.floor, ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0, mid = (v, o) => F((v - o) / S) * S + S / 2 + o;
  const list = (R) => { const B = [], far = (R + 2) * S; for (const b of c.buildings.values()) if (b && !(b.floor | 0) && b.type !== 'floor' && b.type !== 'hut' && Math.abs(ox + b.x - p.x) < far && Math.abs(oy + b.y - p.y) < far) B.push({ x: ox + b.x, y: oy + b.y, type: b.type, wall: !!ONB_FIRE_WALL[b.type] }); return B; };
  const B = list(ONB_FIRE_SPOT), on = (x, y) => B.find((b) => Math.abs(b.x - x) < S && Math.abs(b.y - y) < S), px = mid(p.x, ox), py = mid(p.y, oy), hit = on(px, py); if (!hit && !land) return null;
  const why = hit ? ONB_FIRE_WHY[hit.type] || '벽이나 다른 건물에 붙어 있어' : '마을 땅이라';
  const who = (typeof myPlayerId !== 'undefined' && myPlayerId) || null, vid = (typeof onbJoin !== 'undefined' && onbJoin && onbJoin.member) ? onbJoin.member.vid : null, wall = (typeof isTerrainBlockedAtAbs === 'function') ? isTerrainBlockedAtAbs : () => false;
  const held = (x, y) => { for (const q of (c.claims ? c.claims.values() : [])) if (q && q.ownerPid !== who && x - ox >= q.x && x - ox < q.x + q.w && y - oy >= q.y && y - oy < q.y + q.h) return true; return !!onbLandAt(c, x, y, vid); };
  if (!hit && !held(px, py)) return null;
  const L = []; for (let v = -ONB_FIRE_SPOT; v <= ONB_FIRE_SPOT; v++) for (let u = -ONB_FIRE_SPOT; u <= ONB_FIRE_SPOT; u++) { const x = px + u * S, y = py + v * S, d = Math.hypot(x - p.x, y - p.y); if (d <= ONB_FIRE_SPOT * S) L.push({ x, y, d }); }
  const wayIn = (W) => (q) => { const D = Math.hypot(q.x - p.x, q.y - p.y); for (let s = S / 4; s <= D; s += S / 4) { const x = p.x + (q.x - p.x) * s / D, y = p.y + (q.y - p.y) * s / D; if (wall(x, y) || W.some((b) => { const e = Math.hypot(b.x - x, b.y - y); return e < S * 3 / 4 && e < Math.hypot(b.x - p.x, b.y - p.y); })) return false; } return true; };
  const way = wayIn(B.filter((b) => b.wall));
  for (const q of L.sort((a, b) => a.d - b.d)) if (!on(q.x, q.y) && !wall(q.x, q.y) && !held(q.x, q.y) && way(q)) return { x: q.x, y: q.y, steps: Math.max(1, Math.round(q.d / S)), why };
  //   멀리 — 다시 찾는 것은 칸이 바뀌거나 건물 수가 바뀌거나 1초 뒤
  const k = `${px},${py},${c.buildings.size}`, now = Date.now(), M = onbFireFarMemo;   // [T1310 클라 시계] 다시 찾는 간격만
  if (!M || M.k !== k || now - M.t >= 1000) onbFireFarMemo = { k, t: now, r: onbFireFar(c, p, { S, px, py, B: list(ONB_FIRE_OUT), wall, held, wayIn }) };
  return Object.assign({ why }, onbFireFarMemo.r);
}
//   네 이웃 칸으로 번져 가며 가장 먼저 닿는 빈 칸 → { x, y, steps: 걸어서 모두, far, leg?: { x, y, steps } } | { out: { x, y, steps } } | {}
function onbFireFar(c, p, E) {
  const { S, px, py, B, wall, held, wayIn } = E, R = ONB_FIRE_FAR, N = 2 * R + 1, F = Math.floor, full = new Set(), shut = new Set(), W = B.filter((b) => b.wall), ck = (x, y) => F(x / S) + ',' + F(y / S);
  for (const b of B) for (const u of [-S / 2, S / 2 - 1]) for (const v of [-S / 2, S / 2 - 1]) full.add(ck(b.x + u, b.y + v));
  for (const b of W) for (let a = -1; a <= 1; a++) for (let e = -1; e <= 1; e++) for (const [ux, uy] of [[1, 0], [0, 1]]) {   // 벽에 붙은 칸 사이(가운뎃점이 벽에서 3/4칸 안)는 못 지난다
    const x = (F(b.x / S) + a) * S + S / 2, y = (F(b.y / S) + e) * S + S / 2; if (Math.hypot(x + ux * S / 2 - b.x, y + uy * S / 2 - b.y) < S * 3 / 4) shut.add(`${ck(x, y)},${ux}`);
  }
  const prev = new Int32Array(N * N).fill(-1), dist = new Int32Array(N * N), at = (i) => ({ x: px + (i % N - R) * S, y: py + (F(i / N) - R) * S }), Q = [R * N + R]; prev[Q[0]] = Q[0];
  let got = -1;
  for (let h = 0; h < Q.length; h++) {
    const i = Q[h], q = at(i), gx = i % N, gy = F(i / N);
    if (h && !full.has(ck(q.x, q.y)) && !held(q.x, q.y)) { got = i; break; }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = gx + dx, ny = gy + dy, j = ny * N + nx; if (nx < 0 || ny < 0 || nx >= N || ny >= N || prev[j] >= 0) continue;
      const n = at(j); if (wall(n.x, n.y) || shut.has(dx > 0 || dy > 0 ? `${ck(q.x, q.y)},${dx}` : `${ck(n.x, n.y)},${-dx}`)) continue;
      prev[j] = i; dist[j] = dist[i] + 1; Q.push(j);
    }
  }
  const way = wayIn(W), len = (q) => Math.max(1, Math.round(Math.hypot(q.x - p.x, q.y - p.y) / S));
  if (got >= 0) {
    const t = at(got); if (way(t)) return { x: t.x, y: t.y, steps: len(t), far: true };
    let i = got; while (prev[i] !== Q[0] && !way(at(i))) i = prev[i];   // 곧게 갈 수 있는 가장 먼 모퉁이까지가 첫 토막
    const g = at(i); return { x: t.x, y: t.y, steps: dist[got], far: true, leg: { x: g.x, y: g.y, steps: len(g) } };
  }
  //   마을 밖 — 가장 가까운(가운데가) 마을의 땅 끝을 열여섯 쪽으로 재서 곧게 나갈 수 있는 가장 짧은 쪽 · 다 막혔으면 가운데에서 멀어지는 쪽
  let V = null; const ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0;
  for (const v of (Array.isArray(c.simVillages) ? c.simVillages : [])) { if (!v || !Number.isFinite(v.cx)) continue; const x = ox + (v.cx + 1 / 2) * S, y = oy + (v.cy + 1 / 2) * S, d = Math.hypot(x - p.x, y - p.y); if (d < ONB_FIRE_OUT * S && (!V || d < V.d)) V = { v, x, y, d }; }
  if (!V) return {};
  const rows = onbLandRows(V.v), land = (x, y) => { if (!rows) return V.v.tr > 0 && Math.hypot(x - V.x, y - V.y) <= V.v.tr; const r = rows.get(F((y - oy) / S) - V.v.cy), cx = F((x - ox) / S) - V.v.cx; if (r) for (let i = 0; i < r.length; i += 2) if (cx >= r[i] && cx <= r[i + 1]) return true; return false; };
  let best = null, edge = 0; const aw = Math.atan2(p.y - V.y, p.x - V.x);
  for (let a = 0; a < 16; a++) for (let s = 1; s <= ONB_FIRE_OUT && !(best && s >= best.steps); s++) {
    const g = aw + a * Math.PI / 8, x = p.x + Math.cos(g) * s * S, y = p.y + Math.sin(g) * s * S, clear = !land(x, y) && !full.has(ck(x, y));
    if (!a && clear && !edge) edge = s;
    if (wall(x, y)) { if (!a && !edge) continue; break; }
    if (clear) { if (way({ x, y })) best = { x, y, steps: s }; break; }
  }
  const n = edge || 1; return { out: best || { x: p.x + Math.cos(aw) * n * S, y: p.y + Math.sin(aw) * n * S, steps: n } };
}
// 물가 곁에 불을 피우는 한 걸음 — 재료 걸음은 불 사다리 그대로 · 재료가 다 있으면 그 물가로 돌아와서 놓는다(곧은 줄이 끊겼으면 선 자리 · 종전)
function onbShorePlan(I, K, sh, H, fish, at) {
  if (sh.x == null) return null;   // 자리를 모르는 물(서버 답은 쪽 · 걸음뿐) — 종전 불 칸
  const jo = (w, a, b) => (typeof vvJosa === 'function' ? vvJosa(w, a, b) : a), F = I.myFire, old = F && F.lit === false && Math.hypot(F.x - sh.x, F.y - sh.y) <= ONB_COOK_NEAR;
  let fp = onbFirePlan(old ? I : Object.assign({}, I, { myFire: null }), K), head = `${H}가방의 ${fish}${jo(fish, '을', '를')} 구울 불이 ${sh.far ? '멉니다. 물가 곁에 모닥불을 새로 피우는 편이 빠릅니다' : '없습니다'}. `;
  if (!fp) return null;
  const fs = I.fireSpot ? I.fireSpot(sh) : null, t = (fs && fs.x != null) ? { x: fs.x, y: fs.y } : { x: sh.x, y: sh.y };   // ★[T2445] 그 물가 칸이 찼으면 곁의 빈 칸 · ★[T2467 ㉴] 곁에 빈 칸이 없으면 물가로 되돌리지 않고 선 자리에서 가까운 빈 칸(불 칸이 말함)
  if (fp.put && Math.hypot(t.x - I.me.x, t.y - I.me.y) > ONB_COOK_NEAR && !(I.lineCut && I.lineCut(t)) && !(fs && (fs.far || fs.x == null))) {
    const a = at ? at('물가', t) : null;
    fp = { stage: 'fire', item: '물가로 돌아가기', noun: '물가', target: t, where: a ? a.where : null, fireReady: true, use: fp.use, guide: [`모닥불에 들 재료가 다 있습니다. ${a ? a.txt : ''}낚던 물가로 돌아가 거기에 모닥불을 놓으십시오. 굽는 동안 더 낚을 수 있습니다.`] };
  }
  fp.guide = [head].concat(fp.guide || []);
  return Object.assign(fp, { fishGo: true, shore: sh });
}
function onbPileTxt(P) {
  return `가방에 구울 물고기가 ${P.n}마리 있습니다. ${P.own ? '물가 곁에 모닥불을 피울 것이니 ' : P.steps >= 1 ? `불까지 ${P.steps}걸음이니 ` : ''}${P.more ? `${P.more}마리쯤` : '조금'} 더 낚아 한꺼번에 구우십시오. `;
}
// ══ ★★[T2418 2026-12-27 · PM 카드] 굽는 동안 할 일 — 불에 건 것은 그 불의 대기열에 제 이름으로 남는다(타지 않음 · 남이 못 받아 감 · 불째 허물리면 잃는 것은 곁에 서 있어도 같음 · 보고/T2418 1절) ══════════
//   뿌리(보고/T2409 3절): 한 마리 굽는 20초마다 "다 되면 받기를 누르십시오"만 말해 네 철 열두 손님이 불 곁에 73분 섰다.
//   ① 다녀올 수 있는 물가가 있고 먹을 것이 하루치에 모자라면 더 낚기(낚시 사다리 그 걸음) ② 아니면 다녀올 수 있는 데서 맨손으로 얻는 다음 연장 재료(잔가지 · 풀 · 자갈) ③ 둘 다 없으면 null(종전 글).
//   다녀올 수 있다(PM) = 지금 자리 → 그곳 → 불의 걷는 초 + 거기서 일하는 초(한 마리 낚기 · 하나 줍기) ≤ 걸어 둔 것이 다 익을 때까지 남은 초. 걸음 빠르기 = 지금 짐으로 걷는 값(`fishPile.sps`). 나선 뒤에는 같은 일을 이어 한다(`onbBakeGo` — 돌아가는 길이 줄보다 길어도 가다 말고 되돌리지 않게).
//   불에서 떨어져 있으면 건 것이 다 익을 때까지 이어 하고, 다 익으면 null → 「받으러 가기」. 불 손 닿는 데 서 있으면 익은 것부터 받는다. 배고픔이 체력을 깎는 단계거나 추워서 불 곁에 머물 때(`bakeStay`)는 안 낸다.
// 굽는 중인데 그 불에서 떨어져 있고 더 시킬 일이 없으면 그 불을 목표로(다 익은 뒤에야 돌아서지 않게)
function onbBakeBack(I) {
  const cj = I.cookJob;
  return (cj && cj.at && !cj.near && I.me && Math.hypot(cj.at.x - I.me.x, cj.at.y - I.me.y) > ONB_COOK_NEAR) ? { target: cj.at, noun: '내 모닥불' } : null;
}
function onbBakeStep(I, K, H, at, bagH) {
  const cj = I.cookJob;
  const tail = !!cj && !(cj.left > 0) && I.bakeGo === 'fish' && !!I.lineOut;   // 다 익었는데 던져 둔 줄이 있음 — 그 줄만 채고 받으러
  if (!cj || !cj.at || I.bakeStay || !(cj.left > 0 || tail) || (cj.done && cj.near) || onbCookMore(I, cj, bagH)) return null;
  if (I.bakeOf) I = Object.assign({}, I.bakeOf, { cookJob: cj, bodyNeed: I.bodyNeed });   // 불 곁 칸(`onbFireFood`)이 걷어 낸 둘레 입력을 되돌림
  const cell = I.wordsCell > 0 ? I.wordsCell : 0, me = I.me;
  if (!me || !(cell > 0)) return null;
  if (cj.done && ((I.bodyNeed || {}).hunger | 0) >= ONB_BODY_DRAIN) return null;
  const sps = (I.fishPile && I.fishPile.sps > 0) ? I.fishPile.sps : ONB_WALK_SPS, st = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / cell;
  const FQ = I.fishPile || {}, work = (key) => (key === 'fish' ? (FQ.fishSec > 0 ? FQ.fishSec : ONB_FISH_SEC) : ONB_PICK_SEC);
  //   ★[T2496] 이어 하는 것은 나선 그 자리뿐(`pl`) — 품목만 보던 때는 선 자리의 잔가지를 주우라 해 놓고 다음 순간 마흔 걸음 밖 덤불로 보냈고, 덤불에 닿기 전에 다 익어 되돌아왔다(겨울 임업2 두 판에 열한 번 · 한 번에 45초 · 주운 것 0)
  const spot = (t) => `${Math.round(t.x / cell)}_${Math.round(t.y / cell)}`;
  const go = (key, steps, pl) => (I.bakeGo === key && (pl == null || I.bakeAt == null || I.bakeAt === pl)) || steps / sps + work(key) <= cj.sec, near = (key, t, pl) => !!t && go(key, st(me, t) + st(t, cj.at), pl);
  const ko = (k) => (I.itemKo ? I.itemKo(k) : String(k)), jo = (w, a, b) => (typeof vvJosa === 'function' ? vvJosa(w, a, b) : a);
  const bag = I.bag || {}, nm = cj.label || '구운 것', RP = I.recipes || {}, tools = (Array.isArray(I.tools) ? I.tools : []).filter((t) => t && !(t.d <= 0));
  const head = `${H}불에 ${nm}${jo(nm, '을', '를')} 걸어 두었습니다. 곁을 떠나도 타지 않고 남이 받아 갈 수 없습니다. `;
  const off = I.off || { x: 0, y: 0 }, ago = (A) => (Number.isFinite(A.x) && Number.isFinite(A.y) ? st(me, { x: A.x + off.x, y: A.y + off.y }) : 0);   // 서버 답은 물은 자리에서 센 걸음 — 새 답이 오기 전이면 그 자리까지를 더한다(`onbFireSteps` 와 같은 꼴 · 물가에서 들은 "1걸음"으로 58걸음 길을 나섬)
  const ans = (kind, key, pl) => { const A = I.reach ? I.reach(kind) : null; return (A && A.ok && (A.here || A.dir) && go(key, ((+A.steps || 0) + ago(A)) * 2 + st(me, cj.at), pl)) ? A : null; };
  if (tail) return { item: '물고기 낚기', selfFood: 'fish', bake: 'fish', guide: [`${H}${nm}${jo(nm, '이', '가')} 다 구워졌습니다. 던져 둔 줄만 채고 받으러 가십시오. 찌가 흔들리면 `, K('Shift F'), ' 키로 챕니다.'] };
  // ① 더 낚기
  const day = +((I.foodFx || {}).food || {}).hunger || 0, raw = onbRawFish(I);
  if (!(I.mealTo && FQ.slow) && (day > 0 ? day - (+bagH || 0) - (cj.h || 0) - raw.h > 0 : raw.n < ONB_FIRE_Q)) {   // ★[T2487] 끼니를 더 채우는 중인데 요사이 낚는 것이 느리면 더 안 낚는다
    const W = I.fishWater ? I.fishWater() : null, wet = !!W && (W.adj || (W.x != null && near('fish', W) && !(I.lineCut && I.lineCut(W))));
    const q = (I.bakeGo === 'rod' || wet || (!W && ans(ONB_REACH_FISH, 'fish'))) ? onbFishLadder(Object.assign({}, I, { cookJob: null, cookRecipes: {}, fishAsk: `${head}다 익을 동안 더 낚으십시오. ` }), K, at) : null;
    const key = q && (q.selfFood === 'water' || q.selfFood === 'fish') ? 'fish' : 'rod';   // 낚싯대를 마련한 뒤 물가로 나설 때 남은 초를 다시 견준다
    if (q && (q.target ? near(key, q.target) : (!q.reach || ans(q.reach, key)))) return Object.assign(q, { bake: key });
  }
  // ② 다음 연장 재료 — 낚싯대 여벌 하나 · 아직 없는 급조 연장(서버 연장 표 `verbs` 의 만들 것)
  const V = (I.toolCfg && I.toolCfg.verbs) || {}, want = tools.filter((t) => t.type === 'crude_rod').length < 2 ? ['crude_rod'] : [];
  for (const v of Object.values(V)) if (v && v.make && want.indexOf(v.make) < 0 && !tools.some((t) => t.type === v.make || (v.ok || []).indexOf(t.type) >= 0)) want.push(v.make);
  const bare = (I.toolCfg && I.toolCfg.bare) || {};
  for (const w of want) {
    const cost = (RP[w] && RP[w].cost) || {}, L = (RP[w] && RP[w].label) || ko(w), lack = Object.keys(cost).filter((k) => Math.floor(+bag[k] || 0) < cost[k] && (bare[k] || k === ONB_REED_ITEM));
    const why = (it) => `${head}다 익을 동안 ${L}에 쓸 ${it}${jo(it, '을', '를')} 모으십시오. `, base = { selfFood: 'bakeMat' };
    const s = lack.length ? onbBareWhere(I, lack) : null;
    if (s && s.at && near(s.item, s.at, spot(s.at))) {
      const it = ko(s.item), noun = s.reed ? ONB_REED_NOUN : onbResKo(I, s.res), t = { x: s.at.x, y: s.at.y }, a = at(noun, t), hh = onbHeldHit(I, s, K);
      return Object.assign(base, { bake: s.item, bakeAt: spot(s.at), item: `${it} 모으기`, noun, target: t, where: a.where, ...(onbPickOf(I, s) ? { pickAim: onbPickOf(I, s) } : {}),
        guide: hh ? [why(it) + a.txt].concat(hh) : s.reed ? [`${why(it)}${a.txt}물가에 서서 `, K('E'), ONB_REED_ACT] : [`${why(it)}${a.txt}${noun} 곁에서 `, K('E'), ` 키로 얻으십시오.`] });
    }
    for (const m of lack) {   // 보이는 것이 없으면 서버가 답한 걸어서 닿는 자리(잔가지 · 갈대)
      const kd = m === 'twig' ? ONB_REACH_TWIG : m === ONB_REED_ITEM ? ONB_REACH_REED : null, A = kd ? ans(kd, m, `@${kd}`) : null, it = ko(m), noun = m === 'twig' ? `${it} 자리` : ONB_REED_NOUN;
      if (!A) continue;
      return Object.assign(base, { bake: m, bakeAt: `@${kd}`, item: `${it} 모으기`, target: null, where: null, reach: kd,
        guide: [`${why(it)}${A.here ? '여기서 ' : `${onbReachTxt(I, kd, noun)} 거기서 `}`, K('E'), m === 'twig' ? ' 키로 주우십시오.' : ONB_REED_ACT] });
    }
  }
  return null;
}
// 굽는 중인 불에 더 걸까 — 걸어 둔 것이 다 익어도 채울 허기에 모자라고 구울 것이 가방에 있으면(불은 여럿을 이어 굽는다)
function onbCookMore(I, cj, bagH) {
  if (!cj || cj.done || !cj.near || !I.cookHere || !(cj.n >= 1 && cj.n < ONB_FIRE_Q)) return false;
  return onbFoodWant(I, bagH) - (cj.h || 0) > 0 && onbRawFish(I).n > 0;
}
// ══ ★★[T2411 2026-12-26 · PM 카드] 제가 둔 먹을 것(제 집터 바닥 · 제 상자) — 새로 낚고 따기 전에 ══════════════════
//   뿌리(보고/T2390 6절): 무거운 곡식을 집터에 두라던 칸이, 배고파지면 가방만 보고 새 먹을 것을 찾으라 했다.
//   서버 칸 물음 `stash`(성한 것만 · 걸어서 닿는 가장 가까운 자리)의 답과, 같은 입력에서 둔 것이 없을 때의 칸(종전 차례)을 견줘 둔 곳까지 걷는 초가 새 먹을 것의 기대 초 이하일 때만 앞에 선다.
//   바닥 더미가 그새 없어졌으면(클라가 받은 바닥 짐 목록) 답을 버리고 바로 종전 차례 — `onbStashGet`.
const ONB_PICK_SEC = 8, ONB_FISH_SEC = 9, ONB_BAKE_SEC = 20, ONB_WALK_SPS = 2;   // 하나 따는 초 · 한 마리 낚는 초(이 판에서 본 빠르기가 없을 때) · 한 마리 굽는 초(불 창을 아직 못 봤을 때) · 1초 걸음 — 손님 60분 판에서 잰 값(보고/T2411)
let onbStashTook = null;   // 제 집터에서 더미째 주운 먹을 것(칸 단추는 먹을 만큼만 줍는다 — T2413)
function onbPickNote(gids) {   // 손으로 더미째 줍기(누르기 · 메뉴 · 끌기) 앞에 부른다 — 제 집터의 먹을 것 더미면 적어 둔다
  const c = (typeof conns !== 'undefined' && typeof primaryZoneId !== 'undefined') ? conns.get(primaryZoneId) : null;
  const who = (typeof myPlayerId !== 'undefined' && myPlayerId) || (typeof myUsername !== 'undefined' && myUsername) || null;
  if (!c || !c.groundItems || !c.claims || !who) return;
  for (const id of gids) {
    const g = c.groundItems.get(id), fx = g && typeof foodEffects !== 'undefined' && foodEffects ? foodEffects[g.item] : null;
    if (!fx || !(+fx.hunger > 0)) continue;
    for (const cl of c.claims.values()) if (cl && cl.ownerPid === who && cl.kind === 'personal' && g.x >= cl.x && g.x < cl.x + cl.w && g.y >= cl.y && g.y < cl.y + cl.h) { onbStashTook = g.item; return; }
  }
}
// ★[T2413] 둔 것에서 주울 수 — 배고픔 무들이 풀릴 만큼 + 하루치(이보다 적으면 바로 다음 칸이 또 가져오라고 한다) · 짐 한도까지 · 적어도 하나. 허기를 모르면 먹을 몫 셋
function onbStashMeal(I, S) {
  const F = (I.foodFx || {})[S.item] || {}, day = +((I.foodFx || {}).food || {}).hunger || 0, C = I.carry, w = I.weights ? +I.weights[S.item] || 0 : 0;
  let n = (I.hunger >= 0 && day > 0 && +F.hunger > 0) ? Math.ceil(Math.max(0, ONB_HUNGER_CLEAR[0] - I.hunger) / S.h - 1e-9) + Math.ceil(day / +F.hunger - 1e-9) : ONB_PACK_FOOD;
  if (C && C.cap > 0 && C.kg >= 0 && w > 0) n = Math.min(n, Math.floor((C.cap - C.kg) / w + 1e-9));
  return Math.max(1, Math.min(n, S.n));
}
function onbStashGet(c) {   // 입력 — 제 집터나 본 칸의 제 상자가 있을 때만 묻는다
  const who = (typeof myPlayerId !== 'undefined' && myPlayerId) || (typeof myUsername !== 'undefined' && myUsername) || null;
  if (!c || !who) return null;
  let own = false;
  if (c.claims) for (const cl of c.claims.values()) if (cl && cl.ownerPid === who && cl.kind === 'personal') { own = true; break; }
  if (!own && c.buildings) for (const b of c.buildings.values()) if (b && b.type === 'chest' && b.ownerId === who) { own = true; break; }
  if (!own) return null;
  const A = onbReachGet(c, ONB_REACH_STASH);
  if (A && A.ok && A.gid && !(c.groundItems && c.groundItems.has(A.gid))) { delete onbReach[ONB_REACH_STASH]; return onbReachGet(c, ONB_REACH_STASH); }
  return A;
}
// 답 → { item, n, h(하나의 허기), near(손이 닿음), dir, steps, around, sec } | null. 답은 받은 자리에 묶인 걸음 수라, 멀어졌으면 다시 센다(`onbWaterTxt` 와 같은 셈)
function onbStashOf(I) {
  const A = (I && I.stash && I.me) ? I.stash() : null, fx = (A && A.ok) ? (I.foodFx || {})[A.res] : null;
  if (!fx || !(A.n >= 1)) return null;
  const off = I.off || { x: 0, y: 0 }, cell = I.wordsCell > 0 ? I.wordsCell : 32, mx = I.me.x - off.x, my = I.me.y - off.y, d = Math.hypot(A.gx - mx, A.gy - my);
  const near = d < A.r, h = (+fx.hunger || 0) * (+A.f || 0);
  let steps = +A.steps || 1, dir = A.dir;
  if (!near && (!dir || Math.hypot(mx - A.x, my - A.y) / cell > (I.wordsNear | 0))) {
    steps = Math.max(1, Math.round(d / cell + Math.max(0, steps - Math.hypot(A.gx - A.x, A.gy - A.y) / cell)));
    if (I.words) dir = I.words(A.gx - mx, A.gy - my);
  }
  if (!(h > 0) || (!near && !dir)) return null;
  const Q = I.fishPile;
  return { A, item: A.res, n: A.n, h, near, dir, steps, around: !!A.around, sec: near ? 0 : steps / ((Q && Q.sps > 0) ? Q.sps : ONB_WALK_SPS) };
}
function onbStashTxt(I, S) {
  const n = I.itemKo ? I.itemKo(S.item) : String(S.item), box = S.A.place === 'chest', at = box ? '내 상자' : '집터';
  const raw = S.item === 'food' ? `${n}은 익히지 않고 그대로 먹을 수 있습니다.` : '';   // 서버 `eat` — 날곡식도 배가 차고 체력이 안 깎인다
  if (S.near) return `여기 ${at}에 둔 ${n} ${S.n}개가 있습니다. 가져와 드십시오. ${raw}`.trim();
  const off = I.off || { x: 0, y: 0 }, W = S.A.far ? onbSpotSay(I, box ? '내 상자' : '내 집터', { x: S.A.gx + off.x, y: S.A.gy + off.y }) : null;   // ★[T2428] 먼 들판의 답은 곧은 쪽뿐이다
  if (W) return `${at}에 둔 ${n} ${S.n}개를 가져와 드십시오. ${W.text} ${raw}`.trim();
  return `${at}에 둔 ${n} ${S.n}개를 가져와 드십시오. 걸어서 닿는 ${box ? '내 상자는' : '내 집터는'} ${S.dir}으로 ${S.around ? '돌아 ' : ''}${S.steps}걸음입니다. ${raw}`.trim();
}
// 종전 차례의 칸 p 가 허기 G 를 채우는 데 드는 초 — 걸음 + (딸 수 × 하나 따는 초) 또는 (낚을 수 × 낚고 굽는 초). 이미 손에 든 것(다 된 것 받기 · 굽기)은 그 몫만. 갈 데를 못 대는 칸은 끝없음
function onbNewFoodSec(I, p, G, res) {
  if (!p) return Infinity;
  const Q = I.fishPile || {}, FX = I.foodFx || {}, cell = I.wordsCell > 0 ? I.wordsCell : 32, A = (p.reach && I.reach) ? I.reach(p.reach) : null;
  const walk = ((p.target && I.me) ? Math.hypot(p.target.x - I.me.x, p.target.y - I.me.y) / cell : (A && A.ok) ? +A.steps || 0 : 0) / (Q.sps > 0 ? Q.sps : ONB_WALK_SPS);
  const bake = Q.cookSec >= 0 ? +Q.cookSec : ONB_BAKE_SEC, raw = onbRawFish(I);
  if (p.selfFood === 'collect') return walk;
  if (p.selfFood === 'cooking' || p.bake) return bake;
  if (p.selfFood === 'cook') return walk + raw.n * bake;
  if (p.gate != null && p.use) return walk;   // 가방의 것으로 채우는 부탁
  if (res) {
    const bare = (I.toolCfg && I.toolCfg.bare) || {}, h = Object.keys(bare).reduce((m, k) => ((bare[k] || []).indexOf(res) >= 0 && FX[k] ? Math.max(m, +FX[k].hunger || 0) : m), 0);
    return h > 0 ? walk + Math.ceil(G / h) * ONB_PICK_SEC : Infinity;
  }
  if (!p.fishLadder && !ONB_LADDER_STEPS[p.selfFood] && p.selfFood !== 'fire') return Infinity;
  const CR = I.cookRecipes || {}, hs = Object.keys(CR).filter((k) => CR[k] && CR[k].forItem && FX[k] && +FX[k].hunger >= 1).map((k) => +FX[k].hunger).sort((a, b) => a - b);
  const one = raw.n ? raw.h / raw.n : hs[0];   // 아직 못 낚았으면 구워 먹을 만한 것 가운데 가장 작은 것(붕어) — 가장 흔히 낚인다
  return one > 0 ? walk + Math.ceil(Math.max(0, G - raw.h) / one) * ((Q.fishSec > 0 ? Q.fishSec : ONB_FISH_SEC) + bake) + raw.n * bake : Infinity;
}
// 칸 한 걸음 | null(둔 것이 없음 · 새로 구하는 것이 빠름 → 부른 쪽이 종전 차례를 그대로 잇는다)
function onbStashStep(I, K, old, head, base) {
  const S = onbStashOf(I);
  if (!S) return null;
  const seen = {}, p0 = old(Object.assign({}, I, { stash: null, seen }));
  const G = Math.min(S.h, (base.body && I.hunger >= 0) ? Math.max(1, ONB_HUNGER_CLEAR[0] - I.hunger) : S.h);
  if (S.sec > onbNewFoodSec(I, p0, G, seen.res)) return null;
  const n = I.itemKo ? I.itemKo(S.item) : String(S.item), jo = (w, a, b) => (typeof vvJosa === 'function' ? vvJosa(w, a, b) : a), box = S.A.place === 'chest';
  const p = Object.assign({ item: `둔 ${n} 가져오기`, target: null, where: null, stash: { place: S.A.place, item: S.item, n: S.n, steps: S.near ? 0 : S.steps } }, base);
  if (!S.near) return Object.assign(p, { guide: [head + onbStashTxt(I, S)] });
  const take = Math.min(99, (S.A.skip | 0) + (box ? Math.min(S.n, ONB_PACK_FOOD) : onbStashMeal(I, S))), all = !box && take >= S.n + (S.A.skip | 0);   // 앞의 안 성한 것(`skip`)이 먼저 나온다
  const lab = box ? `${n} 꺼내기` : `${n} ${take}개 줍기`;
  return Object.assign(p, { btn: 'stash', btnLabel: lab, stashLot: box ? { item: S.item, bid: S.A.bid, n: take } : { item: S.item, gid: S.A.gid, n: take },
    guide: [`${head}${onbStashTxt(I, S)} ${box ? `아래 「${lab}」 단추를 누르면 ${take}개를 꺼냅니다.` : `${all ? `${take}개를 다` : `먹을 만큼 ${take}개만`} 주우십시오. 아래 「${lab}」 단추를 누르면 됩니다.`}`] });
}
// 손으로 더미째 주웠으면(`onbPickNote`), 먹고 난 뒤에도 무거워 걸음이 느리면(`ONB_CARRY_SLOW`) 먹을 몫 셋만 남기고 도로 내려놓게 한다
function onbStashBack(I) {
  const k = I && I.stashTook, L = I && I.packLot, n = k ? Math.min(Math.floor((I.bag || {})[k] || 0) - ONB_PACK_FOOD, onbFoodSpare(I, k)) : 0;   // ★[T2451]
  if (!(n > 0) || !L || !L.on || !I.carry || !(I.carry.mv < ONB_CARRY_SLOW)) return null;
  const m = Math.min(n, 99), t = `${I.itemKo ? I.itemKo(k) : String(k)} ${m}개`;
  return { stage: 'self', item: '남은 것 내려놓기', target: null, selfFood: 'stashBack', btn: 'drop', btnLabel: `${t} 내려놓기`, dropLot: { item: k, n: m },
    guide: [`짐이 무거워 걸음이 느립니다. 여기가 내 집터입니다. 먹을 만큼만 들고 남은 ${t}를 도로 내려놓으십시오. 집터에 둔 짐은 사라지지 않지만 다른 사람이 주울 수 있습니다.`] };
}
// 기억 — 이 판에서 본 낚는 빠르기(낚기 칸이 선 때 ÷ 는 물고기) · 불 쪽으로 나섰나(걸음 답이 흔들려도 물가로 되돌리지 않게 · 다 굽거나 배고픔이 풀리면 내림)
let onbMealGo = false;   // ★[T2429] 앞 틱 칸이 시작한 끼니였나(사이에 물 · 추위가 끼는 것은 그대로 · 다른 걸음이 서면 내림)
let onbMealUp = false;   // ★[T2487] 시작한 끼니를 채우는 중인가
// ★[T2487] 요사이 낚는 빠르기로는 배가 안 차나 — 요사이 세 마리(지금 기다린 초까지)에서 1초에 버는 허기가 깎이는 허기의 두 배가 안 되면. 굽는 초보다 빨리 낚으면 굽는 초로 센다.
//     마지막으로 낚은 지가 요사이 한 마리에 든 초의 `ONB_FISH_WAIT` 배를 넘어도 느린 것(큰 물고기 하나를 낚은 뒤 3분을 서서 기다렸다 · 가을 임업1).
//     뿌리(보고/T2487 4절): 첫 60분 판의 겨울 광산4 가 한 마리에 48초씩 걸리는 물가에서 허기 70 언저리에 24분을 붙들렸다.
function onbFishSlow(R, cookSec, drain) {
  const L = R.last; if (!L.length || !(drain > 0)) return false;
  const s = L.reduce((a, q) => a + Math.max(q[0], cookSec || 0), 0), h = L.reduce((a, q) => a + q[1], 0);
  return R.w > ONB_FISH_WAIT * s / L.length || h < 2 * drain * (s + (R.w > s / L.length ? R.w : 0));
}
// ★[T2491] 요사이 세 마리에서 1초에 버는 허기가 깎이는 허기의 몇 배인가(굽는 초보다 빨리 낚으면 굽는 초로) · 낚은 적이 없으면 0
function onbFishGain(R, cookSec, drain) {
  const s = R.last.reduce((a, q) => a + Math.max(q[0], cookSec || 0), 0), h = R.last.reduce((a, q) => a + q[1], 0);
  return s > 0 && drain > 0 ? h / s / drain : 0;
}
let onbFishGo = false, onbCookMs = NaN, onbBakeGo = null, onbBakeAt = null;   // ★[T2418] onbBakeGo = 굽는 동안 나선 일(다른 칸이 서면 내림)
let onbShoreGo = null;   // ★[T2436] 제 불을 놓기로 한 물가(구울 물고기가 없어지면 비움)
const onbFishRate = { ms: 0, n: 0, t: 0, had: 0, w: 0, h: 0, last: [] };   // ★[T2487] last = 요사이 세 마리 [걸린 초, 구운 뒤 허기] · w = 마지막으로 낚은 뒤 줄을 드리운 초
function onbFishPileNote(p, I) {
  onbBakeGo = (p && p.bake) || null; onbBakeAt = (p && p.bakeAt) || null;   // ★[T2496] 나선 자리
  onbRiverNote(p);   // ★[T2457]
  onbMealGo = !!p && ((I.bodyNeed || {}).hunger | 0) >= 1 && (!!p.guestFood || !!p.fishLadder || (onbMealGo && !!p.body));
  onbMealUp = !!p && (((I.bodyNeed || {}).hunger | 0) >= 1 ? onbMealUp && !!p.body || !!p.food || !!ONB_MEAL_EAT[p.selfFood] : onbMealUp && (!!p.mealMore || !!p.body));   // ★[T2487] 물 · 추위가 끼는 것은 그대로
  onbRoadMealOn = !!p && ((I.bodyNeed || {}).hunger | 0) >= 1 && (!!p.roadMeal || (onbRoadMealOn && !!p.body));   // ★[T2491]
  const F = onbRawFish(I), n = F.n, now = Date.now(), R = onbFishRate;   // [T1310 클라 시계] 낚은 사이를 재는 데만
  if (R.t && n > R.had) { R.n += n - R.had; R.last = R.last.concat([[R.w, Math.max(0, F.h - R.h)]]).slice(-3); R.w = 0; }
  R.h = F.h;
  if (p && p.selfFood === 'fish') { if (R.t) { R.ms += now - R.t; R.w += (now - R.t) / 1000; } R.t = now; } else R.t = 0;
  R.had = n;
  if (!n) onbShoreGo = null; else if (p && p.shore) onbShoreGo = p.shore;
  if (!n || !((I.fishPile || {}).st >= 1)) onbFishGo = false; else if (p && p.fishGo) onbFishGo = true;
}
function onbFishPileIn(c) {
  const N = (typeof myFacility !== 'undefined' && myFacility && myFacility.near) || null;
  if (N && N.kind === 'cook' && +N.craftMs >= 0) onbCookMs = +N.craftMs;
  const fx = (typeof foodEffects !== 'undefined' && foodEffects && foodEffects.food) || null, dayMs = (typeof worldClock !== 'undefined' && worldClock) ? +worldClock.dayLengthMs : NaN;
  const mv = (typeof _moveParams !== 'undefined' && _moveParams) ? +_moveParams.baseSpeed : NaN, mul = (typeof myCarry !== 'undefined' && myCarry && +myCarry.combined > 0) ? +myCarry.combined : 1;
  const me = (typeof myAbsPredicted !== 'undefined' && myAbsPredicted) || null, M = (c && c.meta) || {};
  return { at: me ? { x: me.x - (M.worldOffsetX || 0), y: me.y - (M.worldOffsetY || 0) } : null, st: onbBodyNeed().hunger | 0, go: onbFishGo, drain: fx ? +fx.hunger / (dayMs / 1000) : NaN, sps: mv * mul / 32, cookSec: onbCookMs / 1000, fishSec: onbFishRate.n ? onbFishRate.ms / 1000 / onbFishRate.n : 0, slow: onbFishSlow(onbFishRate, onbCookMs / 1000, fx ? +fx.hunger / (dayMs / 1000) : NaN),
    lastSec: onbFishRate.last.length ? onbFishRate.last.reduce((a, q) => a + q[0], 0) / onbFishRate.last.length : 0, fall: (onbNearSaw.hunger && onbNearSaw.hunger.r) || 0, gain: fx ? onbFishGain(onbFishRate, onbCookMs / 1000, +fx.hunger / (dayMs / 1000)) : 0 };   // ★[T2491] 요사이 한 마리에 든 초 · 지켜본 깎임(추위면 빠르다)
}
// ★[T2209] 입력 — 제 집(움집 · 움집터) · 본 칸의 낚을 물 · 요리 표 · 걸어 둔 굽기 · 마을 창 모자란 재료(전부 이미 받은 것 · 읽기만)
function onbSelfFoodInputs(c) {
  const inv = (typeof inventory !== 'undefined' && inventory) || {};
  let vvNeed = null; const vvLack = [], lackOf = (n) => (n.fill >= 0 ? n.fill : Math.floor(n.need - n.have + 1e-9));
  const vvOther = typeof vvVid !== 'undefined' && vvVid != null && onbState && onbState.vid != null && vvVid !== onbState.vid;   // ★[T2394] 이웃 마을에서 연 마을 창 — 제 마을에 보탤 것이 아니다
  try {
    const D = (typeof vvData !== 'undefined' && vvData) || null, P = D && !vvOther && D.projects;
    // ★[T2227] 가방에서 보탤 물건 = 그 자재로 들어가는 내 물건(서버 `give` — 마을 창 「재료 가져오기」 단추와 같은 술어)
    //   ★[T2419] 몇 개를 내면 차나 = 서버가 센 수(`fill` — 끝수도 한 개로 받는다). 칸이 없는 서버(손잡이 끔)는 종전 셈 그대로:
    //   모자란 몫이 낱개 하나 밑(뒤 판 농촌1 나무 3.97/4)이면 안 낸다 — 서버 `playerSiteGive` 는 남은 몫을 넘는 낱개를 안 받는다("남은 몫을 넘지 않는 낱개까지" · 그 칸이 25분 섰음)
    for (const p of ((P && P.active) || [])) for (const n of (p.needs || [])) { const ids = (Array.isArray(n.give) && n.give.length) ? n.give : [n.res || n.id].filter(Boolean), left = lackOf(n); if (left >= 1 && ids.length) vvLack.push({ name: p.name, item: n.item, left, ids }); }   // ★[T2394] 모자란 재료 전부
    for (const p of ((P && P.active) || [])) { for (const n of (p.needs || [])) { if (!(lackOf(n) >= 1)) continue; const ids = (Array.isArray(n.give) && n.give.length) ? n.give : [n.res || n.id].filter(Boolean); const id = ids.find((x) => (inv[x] | 0) >= 1); if (id) { vvNeed = { name: p.name, item: n.item, have: typeof vvHave === 'function' ? vvHave(n) : n.have, need: n.need }; break; } } if (vvNeed) break; }
  } catch (e) { vvNeed = null; }
  return {
    homeOwn: onbMyHome(c),
    fishWater: () => onbFishWater(c), fishThin: onbFishThin(),   // ★[T2482]
    fishRiver: () => onbRiverIn(c), riverGo: onbRiverGo, season: (typeof myCalendar !== 'undefined' && myCalendar && myCalendar.season) || null,   // ★[T2457] 호수 ↔ 강
    fishSpot: onbFishSpot,   // ★[T2353 ㉠] 마지막으로 낚은 자리
    lineCut: (t) => onbLineCut(t),   // ★[T2353 ㉡] 곧은 줄이 물 · 바위에 끊기나
    cookRecipes: (typeof cookRecipes !== 'undefined' && cookRecipes) || null,
    cookJob: onbCookSeen(c), bakeGo: onbBakeGo, bakeAt: onbBakeAt, mealGo: onbMealGo, mealUp: onbMealUp, roadMeal: onbRoadMealOn, shoreGo: onbShoreGo, lineOut: typeof fishState !== 'undefined' && !!fishState,
    fireLand: () => { const m = (typeof myAbsPredicted !== 'undefined' && myAbsPredicted) || null; return !!m && !!onbLandAt(c, m.x, m.y, (typeof onbJoin !== 'undefined' && onbJoin && onbJoin.member) ? onbJoin.member.vid : null); },   // ★[T2436] 선 자리가 남의 마을 땅인가
    reedWas: () => onbReach[ONB_REACH_REED] || null,   // ★[T2467 ㉲] 받아 둔 갈대 답(묻지 않음)
    fireSpot: (p, land) => onbFireSpot(c, p, land), coldGo: onbColdGo,   // ★[T2445] 그 자리 칸이 찼으면 모닥불을 놓을 가까운 빈 칸
    fishPile: onbFishPileIn(c),   // ★[T2399] 모아 굽기 셈에 드는 값
    cookHere: (() => { try { const N = (typeof myFacility !== 'undefined' && myFacility && myFacility.near) || null; return !!(N && N.kind === 'cook' && N.mine && N.hearth !== 'in' && !(N.fire && N.fire.lit === false)); } catch (e) { return false; } })(),   // ★[T2304] 지금 선 자리에서 요리 창이 열리는 불 곁(서버 `facility` 쪽지 · 내 것 · 마을 화덕은 누구나)
    vvNeed, vvLack, matOn: onbMatOn, oreSaid: onbOreSaid, askHeld: onbAskHeld, trip: onbTrip, roadFood: onbRoadFood, tripNo: onbTripNo, tripAt: onbTripAt,   // ★[T2394]
    selfLadder: onbSelfLadder,   // ★[T2227]
    vvReq: onbVvReq(),   // ★[T2227]
    smokeKnown: (onbSmokeAsk(c), onbSmokeKnown),   // ★[T2251] 서버 훈제 표(처음 한 번 `preserve_menu_ask`)
    vvOpenFor: (typeof vvKnobOn === 'function' && vvKnobOn()) ? ((typeof vvData !== 'undefined' && vvData && typeof vvVid !== 'undefined') ? vvVid : null) : undefined,   // ★[T2251] 이 판에서 받은 마을 창 자료의 마을(안 열었으면 null · 마을 창 손잡이 끔 = 칸 없음)
  };
}
// ★[T2209] 내 모닥불에 걸어 둔 굽기 하나(서버 `facility` 쪽지의 `queue` · 요리 표 `cookRecipes` 에 있는 것만) → { label, done, near, at } | null
//   ★★[T2289] `at` = 그 불의 자리(절대 · 받은 건물 칸 `c.buildings` 의 그 bid) — 종전은 늘 null 이라 불에서 멀어진 뒤의 「X 받기」 칸이 목표 없이
//     "모닥불 창에서 받기를 누르십시오"만 되풀이했다(T2264 · T2289 어촌2 앞 판 — 물 마시기 · 덤불로 떠난 뒤 받기 시도 400 가운데 380 이 창 닫힘 · 불에서 105 ~ 1,000 px).
//     화덕(움집 · 마을 집 — 건물 칸에 없는 시설)은 ★[T2322] 서버 대기열 쪽지(`craftQueuePayload` x · y)의 자리 · 그것도 없으면 null(종전).
//   ★[T2289] near = 창의 시설이 그 불 + 서버가 "앞으로 가야 받을 수 있습니다"로 거절한 뒤 새 창 쪽지가 아직 안 옴(`onbCollectFar` — 받은 글만 읽음 · 새 수 0)
//     창 쪽지가 낡았을 때(거절 뒤에도 창은 "곁"이라 말함) 칸이 그 자리에서 받기를 되풀이하지 않고 불로 걷게 한다 · 다음 시설 쪽지(`facility` — 시설 묻기 바퀴)가 오면 그 쪽지를 믿는다.
let onbCollectFar = false;
// ★[T2418] 굽는 동안 멀리 나선 손님 — 대기열 쪽지는 1,200 px(서버 `sendFacilities`) 안의 불만 실어, 그 밖(37걸음)에 나가면 걸어 둔 것을 잊고 하던 걸음을 되돌렸다. 나선 동안에는 마지막으로 본 것을 남은 초만 줄여 이어 본다.
//   그 불이 도로 실릴 거리로 돌아왔는데(쪽지가 늦는 몫 열 걸음을 뺌) 없으면 없는 것이다(허물림) → 잊음.
const ONB_FIRE_SEEN = 1200, ONB_FIRE_LAG = 320;
let onbBakeMem = null;
function onbCookSeen(c) {
  const cj = onbCookJob(c), now = typeof srvNow === 'function' ? srvNow() : 0, M = onbBakeMem;
  if (cj) { onbBakeMem = { cj, until: now + cj.sec * 1000, go: !!onbBakeGo || !!(M && M.go && !cj.near) }; return cj; }
  const me = (typeof myAbsPredicted !== 'undefined' && myAbsPredicted) || null, at = M && M.go ? M.cj.at : null;
  if (!me || !at || !(now > 0) || Math.hypot(at.x - me.x, at.y - me.y) <= ONB_FIRE_SEEN - ONB_FIRE_LAG) { onbBakeMem = null; return null; }
  const sec = Math.max(0, M.until - now) / 1000;
  return Object.assign({}, M.cj, { sec, left: sec > 0 ? M.cj.left : 0, done: M.cj.done || !(sec > 0), near: false });
}
function onbCollectNote(text) {
  if (/앞으로 가야 받을 수 있습니다/.test(String(text || ''))) onbCollectFar = true;
}
function onbCollectFacility() { onbCollectFar = false; }
function onbCookJob(c) {
  try {
    const F = (typeof myFacility !== 'undefined' && myFacility) || null;
    if (!F || !Array.isArray(F.queue)) return null;
    const CR = (typeof cookRecipes !== 'undefined' && cookRecipes) || {};
    for (const q of F.queue) for (const j of (q.jobs || [])) {
      const id = j.recipe || j.id || j.out || null;
      if (!(id && CR[id]) && j.kind !== 'cook') continue;   // done = 쪽지가 늦게 와도 서버 시각(doneAt)으로 셈   // 요리 표에 있는 것 · 요리 갈래만(훈제 · 절임 등 다른 시설 일은 안 봄)
      const b = c && c.buildings && c.buildings.get ? c.buildings.get(q.bid) : null;
      const ox = (c && c.meta && c.meta.worldOffsetX) || 0, oy = (c && c.meta && c.meta.worldOffsetY) || 0;
      const at0 = (b && Number.isFinite(+b.x) && Number.isFinite(+b.y)) ? { x: ox + +b.x, y: oy + +b.y } : null;
      const at = at0 || ((Number.isFinite(+q.x) && Number.isFinite(+q.y)) ? { x: ox + +q.x, y: oy + +q.y } : null);   // ★[T2322] 건물 칸에 없는 화덕(마을 집 · 움집) — 서버 대기열 쪽지의 그 시설 자리
      const far = onbCollectFar, FX = (typeof foodEffects !== 'undefined' && foodEffects) || {};
      const T0 = typeof srvNow === 'function' ? srvNow() : 0, ripe = (x) => !!x.done || (+x.leftMs === 0) || (+x.doneAt > 0 && +x.doneAt <= T0);
      const wait = q.jobs.filter((x) => !ripe(x)).map((x) => (+x.doneAt > 0 && T0 > 0 ? +x.doneAt - T0 : +x.leftMs));
      return { left: wait.length, sec: Math.max(0, ...wait) / 1000,   // ★[T2418] 아직 안 익은 수 · 다 익을 때까지 남은 초(차례로 익으니 가장 늦은 것)
        n: q.jobs.length, h: q.jobs.reduce((t, x) => { const k = Object.keys(CR).find((r) => CR[r] && CR[r].forItem && CR[r].label === x.label); return t + (k && FX[k] ? +FX[k].hunger || 0 : 0); }, 0),   // ★[T2399] 이 불에 걸린 수 · 다 익으면 찰 허기
        label: j.label || (CR[id] && CR[id].label) || '', done: ripe(j), near: !far && !!(F.near && F.near.bid === q.bid), at };
    }
  } catch (e) { /* 없음 */ }
  return null;
}
// ★[T2209] 본 칸에서 가장 가까운 낚을 물(바다 · 강 · 못 — 마실 물 `onbWaterNear` 과 달리 바다도) → { x, y 절대, d } | { adj: true } | null
//   ★[T2240 · PM] 낚을 물 = 서버 낚시 자리 술어(`_castTargetFor` — `isWaterTileLocal` 이고 `Fishing.spotAt(..).water`: 바다 칸 또는 지형 물 칸 `Terrain.isWaterCellLocal`)의 거울.
//     개울(`isStreamAtAbs`) · 지형 밖 물 칸(서버 물 칸 표에만 있는 것)은 뺀다(T2227 어촌2 — 칸은 "물 바로 옆"인데 서버 "물에 닿지 않습니다" 187번).
//     그래도 서버가 거절하면(`onbFishNote`) 그 선 자리를 그 판 동안 기억해 둘레 물을 뒤로(같은 거절을 두 번 넘게 안 받게).
// ══ ★★[T2482 2026-12-31 · PM 카드] 물고기가 뜸해졌나 — 던질 때마다 서버가 말하는 찬 몫(「어부 하루치의 n할쯤」 · 「다 낚아」 · 판정 142)을 받은 글에서만 읽는다(새 물음 0) ══════
//   뿌리(보고/T2476 4절 ㉰): 겨울 광산4 손님이 9분 동안 한 번도 안 물렸는데 칸은 내내 "낚싯줄을 던지십시오"였다. 9할부터 서고 5할까지 빠지면 내린다(칸이 오락가락하지 않게 · 몫은 하루에 하나씩 빠진다 — 서버 `_t2464Fill`).
//   찬 몫은 물이 아니라 사람에게 붙어 다닌다 — 다른 물로 가라고는 하지 않는다.
const ONB_THIN_SAY = '요사이 많이 낚아 물고기가 뜸해졌습니다. ', ONB_THIN = [0.9, 0.5];
let onbThin = null;   // { s: 들은 몫, t: 들은 때, on }
function onbFishThin() {
  const T = onbThin, day = (typeof worldClock !== 'undefined' && worldClock) ? +worldClock.dayLengthMs : NaN; if (!T || !T.on) return false;
  if (day > 0 && T.s - (Date.now() - T.t) / day <= ONB_THIN[1]) T.on = false;   // [T1310 클라 시계] 들은 뒤 흐른 사이만
  return T.on;
}
function onbThinNote(text) {
  const t = String(text || ''); if (!/낚싯줄을 던졌습니다/.test(t)) return;
  const m = /어부 하루치의 (\d+)할/.exec(t), s = /어부 하루치를 다 낚아/.test(t) ? 1 : m ? +m[1] / 10 : 0;
  onbThin = { s, t: Date.now(), on: s >= ONB_THIN[0] || (onbFishThin() && s > ONB_THIN[1]) };   // [T1310 클라 시계] 들은 때(클라 간격)
}
const onbFishBad = new Map();   // 절대 칸 키(선 자리) → 거절 받은 수
function onbFishNote(text) {
  onbThinNote(text);
  if (!/물에 닿지 않습니다/.test(String(text || ''))) return;
  const me = (typeof myAbsPredicted !== 'undefined' && myAbsPredicted) || null;
  if (!me) return;
  const k = Math.floor(me.x / 32) + ',' + Math.floor(me.y / 32);
  onbFishBad.set(k, (onbFishBad.get(k) || 0) + 1);
  onbFishMemo = null;   // ★[T2330] 거절 받은 자리는 곧바로 다시 찾는다
}
// 이 물 칸(절대 칸 ax, ay)이 거절 받은 선 자리의 바로 둘레(체비셰프 1 · 서 있던 자리의 네 이웃과 대각)인가
function onbFishNearBad(ax, ay) {
  for (const k of onbFishBad.keys()) { const [bx, by] = k.split(',').map(Number); if (Math.max(Math.abs(bx - ax), Math.abs(by - ay)) <= 1) return true; }
  return false;
}
function onbFishable(x, y) {
  if (typeof isWaterAtAbs === 'function' && !isWaterAtAbs(x, y)) return false;   // ★[T2330] 칸 캐시가 물이 아니라면 끝 — 아래 셋이 참인 칸은 다 이 칸도 참(바다 존 · 해안 물 칸 표 · 지형 물 칸)이라 답은 같고, 캐시 없는 지형 술어를 마른 칸마다 부르지 않는다
  const z = (typeof clientFindZoneAt === 'function') ? clientFindZoneAt(x, y) : null;
  if (z && z.isOcean) return true;
  if (typeof sfxSeaAt === 'function' && sfxSeaAt(x, y)) return true;
  if (z && typeof window !== 'undefined' && window.Terrain && typeof window.Terrain.isWaterCellLocal === 'function') {
    const tx = Math.floor((x - (z.worldOffsetX || 0)) / 32), ty = Math.floor((y - (z.worldOffsetY || 0)) / 32);
    return !!window.Terrain.isWaterCellLocal(z.id, tx * 32 + 16, ty * 32 + 16);
  }
  return (typeof isWaterAtAbs === 'function') ? !!isWaterAtAbs(x, y) : false;   // 지형 정본이 없을 때만 종전 물 칸
}
// ★[T2330] 물이 먼 자리(둘레 64칸에 낚을 물 없음 · 30칸 넘음)에서 이 찾기가 한 번에 0.3 ~ 1.1초(지형 술어 4천 ~ 1만 6천 번)라 칸이 0.1초마다 부르면 화면이 통째로 멎었다
//   (켠 겨울 손님 어촌1 24분 · 광산4 한 걸음 1 ~ 2분). 형제 둘(`onbWaterNear` · `onbReedNear`)과 같은 꼴 — 칸 캐시 먼저(`onbFishable`) · 고리 찾기는 같은 칸에서 1초에 한 번만(바로 옆 네 칸은 늘 새로 본다).
let onbFishMemo = null;
function onbFishWater(c) {
  const me = (typeof myAbsPredicted !== 'undefined' && myAbsPredicted) || null;
  if (!me || !c || !c.meta) return null;
  const wet = (x, y) => onbFishable(x, y) && !onbFishNearBad(Math.floor(x / 32), Math.floor(y / 32));
  const here = Math.floor(me.x / 32) + ',' + Math.floor(me.y / 32);
  if (!onbFishBad.has(here) && [[32, 0], [-32, 0], [0, 32], [0, -32]].some(([dx, dy]) => wet(me.x + dx, me.y + dy))) return { adj: true };
  const now = Date.now();   // [T1310 클라 시계] 다시 찾는 간격만
  if (onbFishMemo && onbFishMemo.here === here && now - onbFishMemo.t < 1000) return onbFishMemo.r;
  const sc = (typeof window !== 'undefined' && window._seenChunks) || null;
  const seen = (ax, ay) => { if (!sc) return true; const ch = sc.get((ax >> 4) + '_' + (ay >> 4)); return !!(ch && ch.has(ax * 65536 + ay)); };
  const qx = Math.floor(me.x / 32), qy = Math.floor(me.y / 32);
  let r = null, bd = Infinity;
  for (let k = 1; k <= ONB_WATER_R && k * 32 - 32 < bd; k++) for (let dy = -k; dy <= k; dy++) for (let dx = -k; dx <= k; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== k) continue;
    const ax = qx + dx, ay = qy + dy; if (!seen(ax, ay)) continue;
    const x = ax * 32 + 16, y = ay * 32 + 16, d = Math.hypot(x - me.x, y - me.y);
    if (d < bd && wet(x, y)) { bd = d; r = { x, y, d }; }
  }
  onbFishMemo = { here, t: now, r };
  return r;
}
// ══ ★★[T2457 2026-12-30 · PM 카드] 호수 ↔ 강 — 배를 채우는 데 드는 모든 초(걷기 + 던지기 + 굽기)가 줄 때만 가까운 호수 대신 걸어서 닿는 강으로 ══════════
//   뿌리(보고/T2455 5절): 낚을 물은 가장 가까운 칸만 봤다. 가을 호수는 잉어 · 붕어만 물고 잉어는 창이 0.11초라 던짐의 절반이 헛것 — 임업1 손님이 100칸 옆 강을 두고 60분 내내 낚았다.
//   무는 종 = 서버 `freshfish.poolOf`(철 · 물) · 못 채는 종 = 채는 창 0.2초 밑 · 물 종류 = 서버 `Fishing.spotAt` 의 거울(셋 다 하네스 `test-t2457-river-pick` 이 서버와 맞댐) · 던짐 하나 초 = 보고/T2455 가 제품 함수로 한 시간 낚아 잰 값.
const ONB_FISH_POOL = {
  lake: { spring: ['carp', 'crucian'], summer: ['carp', 'crucian', 'snakehead'], autumn: ['carp', 'crucian'], winter: ['crucian'] },
  mid: { spring: ['carp', 'crucian', 'mandarin', 'barbel', 'minnow'], summer: ['carp', 'crucian', 'catfish', 'mandarin', 'barbel', 'minnow', 'sweetfish'], autumn: ['carp', 'crucian', 'mandarin', 'barbel', 'minnow'], winter: ['crucian'] },
};
const ONB_FISH_LOST = { carp: 1 }, ONB_CAST_SEC = { lake: 9.6, mid: 5.9 };
const ONB_RIVER_AT = 3;      // 칸 — 서버가 던질 자리를 고르는 둘레(`Fishing.CFG.REACH_PX`)
const ONB_RIVER_TRY = 4;     // 걷는 길을 물어볼 강가 수
// 그 물에서 던짐 하나 → { sec(굽기까지), h(찰 허기 − 그동안 비는 허기), first(첫 마리까지 던지는 초), key(배를 채우는 종) } | null
function onbCastGain(I, kind) {
  const Q = I.fishPile, P = (ONB_FISH_POOL[kind] || {})[I.season], CR = I.cookRecipes || {}, FX = I.foodFx || {};
  if (!P || !Q || !(Q.drain > 0) || !(Q.cookSec >= 0)) return null;
  let n = 0, h = 0; const ks = [];
  for (const sp of P) {
    const id = ONB_FISH_LOST[sp] ? null : Object.keys(CR).find((k) => CR[k] && CR[k].forItem === sp);
    if (!id || !FX[id] || !onbCookWorth(I, id)) continue;
    n++; h += +FX[id].hunger; ks.push(sp);
  }
  const sec = ONB_CAST_SEC[kind] + Q.cookSec * n / P.length;
  return n ? { sec, h: h / P.length - sec * Q.drain, first: ONB_CAST_SEC[kind] * P.length / n, key: ks.join() } : null;
}
// 허기 G 를 채울 때까지의 초(걷는 동안 비는 몫도 채운다) · 끝이 없으면 Infinity
function onbFillSec(g, G, walkSec, drain) { return g.h > 0 ? walkSec + (G + walkSec * drain) / g.h * g.sec : Infinity; }
// → 갈 강가 { x, y, key, steps } | null(가까운 물 그대로). 순수 함수 — 기억은 `onbFishPileNote`(가던 강 `riverGo`) · 걷는 길 답은 `onbReachTake`.
//   강 몫의 걸음은 갔다가 지금 자리로 돌아오는 두 배로 셈한다 — 불이 어디 있든 이보다 더 걷지 않으니, 고르면 늘 이득이다.
//   안 가는 때: 첫 끼 앞 · 배고픔 3단계 · 가서 첫 마리를 굽기 전에 체력이 깎일 허기 · 줄을 던져 둠 · 시들어 가는 물고기나 불 곁의 구울 것 · 낚싯대 없음 · 두 물에서 배를 채우는 종이 같음(겨울).
function onbRiverPick(I, bagH) {
  const Q = I.fishPile, me = I.me, cell = I.wordsCell, V = I.fishRiver ? I.fishRiver() : null;
  if (!V || !Q || !me || !(cell > 0) || !(Q.sps > 0) || !(Q.drain > 0) || I.fishAsk || I.seen || !I.fed || (Q.st | 0) >= 3) return null;
  if (!(Array.isArray(I.tools) ? I.tools : []).some((t) => t && t.type === 'crude_rod' && !(t.d <= 0))) return null;
  const rv = onbCastGain(I, 'mid'); if (!rv) return null;
  const st = (p) => Math.hypot(p.x - me.x, p.y - me.y) / cell, late = (n) => I.hunger - (n / Q.sps + rv.first + Q.cookSec) * Q.drain <= ONB_HUNGER_HURT;
  const go = I.riverGo;
  if (go && st(go) <= go.steps) return (st(go) <= ONB_RIVER_AT || (V.adj && V.kind === 'mid') || late(st(go))) ? null : go;   // 나선 강까지 — 도중에 다시 재지 않는다
  if (V.kind !== 'lake' || I.lineOut) return null;
  const lk = onbCastGain(I, 'lake'), F = onbRawFish(I); if (!lk || lk.key === rv.key || (F.n && (F.wilt || Q.go || I.cookHere))) return null;
  const G = ((Q.st | 0) >= 1 ? ONB_HUNGER_CLEAR[0] - I.hunger : onbFoodWant(I, bagH)) - F.h; if (!(G > 0)) return null;
  const lakeSec = onbFillSec(lk, G, (V.walk || 0) / Q.sps, Q.drain), good = (n) => !late(2 * n) && onbFillSec(rv, G, 2 * n / Q.sps, Q.drain) < lakeSec;
  for (const b of V.banks()) {
    const A = V.said.get(b.key); if (A === false) continue;
    if (!good(st(b))) continue;
    if (!A) { if (I.reach) I.reach(ONB_REACH_SPOT, b.key); return null; }   // 답이 올 때까지 가까운 물 그대로
    const n = Math.max(st(b), A.steps + Math.hypot(A.x - me.x, A.y - me.y) / cell);
    if (good(n)) return { x: b.x, y: b.y, key: b.key, steps: Math.ceil(n) };
  }
  return null;
}
function onbRiverStep(I, K, rv, H, at) {
  const t = { x: rv.x, y: rv.y }, W = at ? onbSpotSay(I, '강가', t) : null, a = at && !W ? at('강가', t) : null;   // at 이 없으면(제 먹을 것 칸) 쪽 · 걸음은 `onbWordsApply` 가 붙인다
  return { item: '강가로 가기', noun: '강가', target: W ? null : t, where: W || (a ? a.where : null), selfFood: 'water', riverGo: rv,
    guide: [`${H}호수보다 강에서 낚는 편이 배가 빨리 찹니다. ${W ? `${W.text} ` : a ? a.txt : ''}강가에 서서 낚싯줄을 던지십시오. 던지기는 `, K('Shift F'), ' 키입니다.'] };
}
let onbRiverGo = null;                // 나선 강가
const onbRiverSaid = new Map();       // 물어본 칸 "x_y"(존 칸) → { steps, x, y 물은 자리 절대 } | false(걸어서 못 닿음)
function onbRiverNote(p) {
  if (p && p.riverGo) onbRiverGo = p.riverGo;
  else if (p && (p.selfFood === 'water' || p.selfFood === 'fish' || !(p.body || p.fishLadder || p.selfFood || p.guestFood))) onbRiverGo = null;   // 닿았거나 그만둠 · 사이의 물 마시기 · 추위는 그대로
}
function onbRiverHear(msg) {
  const c = (typeof conns !== 'undefined' && typeof primaryZoneId !== 'undefined') ? conns.get(primaryZoneId) : null, M = (c && c.meta) || {};
  onbRiverSaid.set(String(msg.item), msg.ok && +msg.steps >= 0 ? { steps: +msg.steps, x: +msg.x + (M.worldOffsetX || 0), y: +msg.y + (M.worldOffsetY || 0) } : false);
}
// 물 칸 하나의 종류(서버 `Fishing.spotAt` + 존 `_t593Water` 의 거울) → { kind: 'lake' | 'mid', v: 자리 값 }. t = 그 존 지형 · x · y 존 로컬 · 물 칸인 것은 부른 쪽이 안다
function onbWaterKindAt(t, x, y) {
  let inLake = false, lakeR = Infinity, u = Infinity, n = 0;
  for (const l of t.lakes || []) {
    const dx = x - l.center[0], dy = y - l.center[1]; let r;
    if (l.shape === 'ellipse' && l.a && l.b) { const a = l.angle || 0, k = Math.cos(-a), s = Math.sin(-a), p = dx * k - dy * s, q = dx * s + dy * k; r = Math.sqrt((p * p) / (l.a * l.a) + (q * q) / (l.b * l.b)); }
    else r = Math.hypot(dx, dy) / Math.max(1, l.radius);
    if (r < lakeR) lakeR = r;
    if (r <= 1.35) inLake = true;
  }
  for (const v of t.rivers || []) { const B = onbRiverBox(v); if (x < B[0] || x > B[2] || y < B[1] || y > B[3]) continue; const r = onbRiverU(v, x, y); if (r <= 1.2) n++; if (r < u) u = r; }
  if (!(u <= 1.2)) return { kind: 'lake', v: 1 + 0.85 * Math.max(0, 1 - Math.min(1, lakeR)) };
  const seam = (n >= 2 || inLake) ? 1 : Math.max(0, 1 - Math.abs(u - 1) / 0.3);
  return { kind: inLake ? 'lake' : 'mid', v: (1 + 0.9 * seam) * (1 + 0.85 * Math.max(0, Math.min(1, 1 - u))) };
}
const onbRiverPt = (p) => (p.pos ? p.pos : p);
const onbRiverBoxes = new WeakMap();   // 강 → 반폭 1.3배까지 품는 상자 [x0, y0, x1, y1](밖은 u 1.2 넘음 = 강 아님)
function onbRiverBox(v) {
  let B = onbRiverBoxes.get(v); if (B) return B;
  B = [Infinity, Infinity, -Infinity, -Infinity];
  for (const p of v.path || []) { const q = onbRiverPt(p), m = 0.65 * Math.max(96, p.width != null ? p.width : (v.width || 200)); B = [Math.min(B[0], q[0] - m), Math.min(B[1], q[1] - m), Math.max(B[2], q[0] + m), Math.max(B[3], q[1] + m)]; }
  onbRiverBoxes.set(v, B); return B;
}
function onbRiverU(v, x, y) {   // 강 하나 — 중심선까지 거리 ÷ 반폭
  const L = v.path || []; let best = Infinity;
  for (let i = 0; i < L.length - 1; i++) {
    const a = onbRiverPt(L[i]), b = onbRiverPt(L[i + 1]), dx = b[0] - a[0], dy = b[1] - a[1], w1 = L[i].width != null ? L[i].width : (v.width || 200), w2 = L[i + 1].width != null ? L[i + 1].width : (v.width || 200);
    let k = ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1); k = k < 0 ? 0 : k > 1 ? 1 : k;
    const ex = a[0] + k * dx - x, ey = a[1] + k * dy - y, hw = Math.max(48, ((w1 + (w2 - w1) * k) || 96) * 0.5), q = (ex * ex + ey * ey) / (hw * hw);
    if (q < best) best = q;
  }
  return Math.sqrt(best);
}
// 그 자리(절대 px)에 서서 던지면 줄이 떨어질 물 — 'lake' | 'mid' | 'sea'(둘레에 바다가 섞이면 — 강어귀도) | null
const onbCastKinds = new Map();
function onbCastKind(z, t, px, py) {
  const S = 32, tx = Math.floor(px / S), ty = Math.floor(py / S), key = z.id + tx + '_' + ty; if (onbCastKinds.has(key)) return onbCastKinds.get(key);
  let best = null, bv = -1; const R = ONB_RIVER_AT;
  for (let dy = -R; dy <= R && best !== 'sea'; dy++) for (let dx = -R; dx <= R; dx++) {
    if (dx * dx + dy * dy > R * R) continue;
    const x = tx * S + 16 + dx * S, y = ty * S + 16 + dy * S; if (!onbFishable(x, y)) continue;
    if (z.isOcean || (typeof sfxSeaAt === 'function' && sfxSeaAt(x, y))) { best = 'sea'; break; }
    const k = onbWaterKindAt(t, x - (z.worldOffsetX || 0), y - (z.worldOffsetY || 0)); if (k.v > bv) { bv = k.v; best = k.kind; }
  }
  if (onbCastKinds.size > 4000) onbCastKinds.clear();
  onbCastKinds.set(key, best); return best;
}
// 가까운 강가(뭍 칸 · 네 이웃에 강물 · 던지면 강) — 강 중심선을 따라 양쪽 기슭을 곧은 거리 차례로. 자리마다 한 번(여덟 칸 묶음) · 부를 때마다 여덟 자리씩만 이어 본다(한 번에 다 보면 화면이 20 ms 멎는다)
let onbBanksMemo = null;
function onbBankList(z, t, me) {
  const S = 32;
  const ox = z.worldOffsetX || 0, oy = z.worldOffsetY || 0, mx = me.x - ox, my = me.y - oy, far = ONB_COOK_FAR * S, L = [];
  for (const v of t.rivers || []) for (let i = 0, P = v.path || []; i < P.length - 1; i++) {
    const a = onbRiverPt(P[i]), b = onbRiverPt(P[i + 1]), dx = b[0] - a[0], dy = b[1] - a[1], h = Math.hypot(dx, dy); if (!(h > 0) || Math.min(Math.abs(a[0] - mx), Math.abs(b[0] - mx)) > far + h || Math.min(Math.abs(a[1] - my), Math.abs(b[1] - my)) > far + h) continue;
    const w1 = P[i].width != null ? P[i].width : (v.width || 200), w2 = P[i + 1].width != null ? P[i + 1].width : (v.width || 200), n = Math.ceil(h / (S * 4));
    for (let j = 0; j < n; j++) { const k = j / n, x = a[0] + dx * k, y = a[1] + dy * k, hw = Math.max(48, (w1 + (w2 - w1) * k) / 2);
      for (const s of [1, -1]) { const ux = -dy / h * s, uy = dx / h * s, d = Math.hypot(x + ux * hw - mx, y + uy * hw - my); if (d <= far) L.push({ x, y, ux, uy, hw, d }); } }
  }
  return L.sort((p, q) => p.d - q.d);
}
function onbRiverBanks(z, t, me) {
  const S = 32, qx = Math.floor(me.x / S) >> 3, qy = Math.floor(me.y / S) >> 3, key = z.id + qx + '_' + qy; if (!onbBanksMemo || onbBanksMemo.key !== key) onbBanksMemo = { key, r: [], i: 0, L: onbBankList(z, t, me) };
  const ox = z.worldOffsetX || 0, oy = z.worldOffsetY || 0, M = onbBanksMemo, L = M.L, out = M.r;
  const wall = typeof isTerrainBlockedAtAbs === 'function' ? isTerrainBlockedAtAbs : () => false;
  for (let n = 0; n < 8 && M.i < L.length && M.i < 60 && out.length < ONB_RIVER_TRY; n++) {
    const q = L[M.i++], at = (r) => [(Math.floor((q.x + q.ux * r) / S) + 0.5) * S + ox, (Math.floor((q.y + q.uy * r) / S) + 0.5) * S + oy];
    let r = Math.max(0, q.hw - 2 * S), e = r + 6 * S; while (r <= e && onbFishable(...at(r))) r += S / 2;
    const [x, y] = at(r); if (r > e || out.some((p) => Math.hypot(p.x - x, p.y - y) < 12 * S) || wall(x, y) || onbFishNearBad(Math.floor(x / S), Math.floor(y / S))) continue;
    if (![[S, 0], [-S, 0], [0, S], [0, -S]].some(([u, w]) => onbFishable(x + u, y + w)) || onbCastKind(z, t, x, y) !== 'mid') continue;
    out.push({ x, y, key: `${Math.floor((x - ox) / S)}_${Math.floor((y - oy) / S)}` });
  }
  return out;
}
function onbRiverIn(c) {   // 입력 — 가까운 낚을 물의 종류 · 거기까지 걸음 · 가까운 강가들(부를 때만 찾는다)
  const me = (typeof myAbsPredicted !== 'undefined' && myAbsPredicted) || null, z = me && typeof clientFindZoneAt === 'function' ? clientFindZoneAt(me.x, me.y) : null;
  const T = typeof window !== 'undefined' && window.Terrain, t = z && T && T.ZONE_TERRAIN ? T.ZONE_TERRAIN[z.id] : null; if (!t || !c) return null;
  const W = onbFishWater(c), p = !W ? null : W.adj ? me : W;
  return { kind: p ? onbCastKind(z, t, p.x, p.y) : null, adj: !!(W && W.adj), walk: W && !W.adj ? W.d / 32 : 0, banks: () => onbRiverBanks(z, t, me), said: onbRiverSaid };
}
// ★[T2209 ⓐ] 첫 의뢰 뒤 칸 — 집이 이미 선 사람에게는 "빈터를 내어 줍니다"를 내지 않는다: 제 먹을 것 마련이 먼저(걸린 부탁이 있으면 부탁 칸 · PM "부탁이 없을 때만") · 없으면 의뢰 칸(빈터 말 없이)
//   집 없는 사람 = 종전 글 그대로(창 이름만 ⓑ). `onbNextPlan` 의 첫 의뢰 뒤 갈래와 빈터 갈래(집 선 사람)가 부른다.
function onbHomeMore(I, K, s) {
  const ga = onbGuestAsk(I, K, s); if (ga) return ga;   // ★[T2407]
  const left = Math.max(0, (s.need | 0) - (s.contrib | 0)), BK = onbBoardKeyTxt();
  const home = (s.vid != null && I.anchor) ? I.anchor(s.vid) : null;
  if (I.homeOwn && onbHasAsk(I, s)) { const da = onbHomeAsk(I, K, s); if (onbDeliverNear(I, da)) return da; }   // ★[T2374 ㉡] 다 모아 들었으면 제 먹을 것 마련보다 납품
  const tf = (I.homeOwn && !(I.greet && I.greet.quest) && onbOnTrip(I, s)) ? onbTripFed(I, K, s) : null; if (tf) return tf;   // ★[T2452]
  const p = (I.homeOwn && !(I.greet && I.greet.quest)) ? onbSelfFoodPlan(I, K) : null;
  if (p) return onbAskSoon(I, s, p) || p;
  if (I.homeOwn) {   // ★[T2227 · PM] 지금 채울 수 있는 부탁이 있을 때만 부탁 칸(품목 · 얻는 길) — 없으면 제 먹을 것(부탁이 걸렸어도) · 그것도 없으면 쉬어 가기
    const tr = (I.trip && (I.trip.back || I.nearVid !== s.vid)) ? onbTripPlan(I, K, s) : null;   // ★[T2394] 이웃 마을에 다녀오는 중 — 그 마을의 다른 부탁(광석 …)으로 새지 않는다 · 아직 제 마을 안이면 제 마을 부탁이 먼저
    if (tr) return tr;
    const ask = onbHomeAsk(I, K, s);
    if (ask) return ask;
    const sf = (I.greet && I.greet.quest) ? onbSelfFoodPlan(I, K) : null;
    if (sf) return onbAskSoon(I, s, sf) || sf;
    const vo = onbIdlePlan(I, K, s);   // ★[T2251] 마을 창 열기 · ★[T2394] 마을 재료 · 이웃 마을 부탁
    if (vo) return vo;
    const aa = onbAskAgain(I, s); if (aa) return aa;   // ★[T2447]
    return { stage: 'rest', item: '쉬어 가기', guide: [`지금 채울 수 있는 마을 부탁이 없습니다. ${BK[2]}${BK[0]}`, K('Shift G'), BK[1]], target: null, noAsk: true };
  }
  return p || { stage: 'more', item: I.homeOwn ? '마을 부탁 들어주기' : '게시판 의뢰 하기',   // ★ⓑ 집 선 사람 칸 이름도 창 이름과 맞춤(집 없는 사람 = 종전 이름)
    guide: [I.homeOwn ? `마을 부탁을 채울 수 있습니다. ${BK[0]}` : `의뢰를 ${left}번 더 하면 촌장이 빈터를 내어 줍니다. ${BK[0]}`, K('Shift G'), BK[1]],
    target: home, gate: s.vid };
}
// ★[T2209 ⓑ] [Shift G] 가 실제로 여는 창의 이름 — 마을 창 손잡이(`vvKnobOn` · T1070 켬 기본)가 켜 있으면 마을 창(부탁은 그 창 첫 쪽) · 끄면 게시판(종전 글)
function onbBoardKeyTxt() {
  const vv = (typeof vvKnobOn === 'function') ? vvKnobOn() : false;
  return vv ? ['부탁은 마을 창 첫 쪽에 있습니다. 마을 창은 마을 한복판에서 ', ' 키로 엽니다.', '부탁이 걸리면 다시 오십시오. '] : ['게시판은 마을 한복판에서 ', ' 키로 봅니다.', '게시판에 일이 걸리면 다시 오십시오. '];   // [2] = 쉬어 가기 앞 말(끔 = 종전 바이트)
}
// ★★[T2374 ㉡ · PM 카드] 부탁 물건을 다 모아 들고 있고 허기가 20 위이면 먹기 걸음보다 납품을 먼저 — 그 마을까지 200걸음 안일 때만. 허기 20 아래 · 목마름 · 추위 · 배탈이면 종전대로 몸이 먼저.
//     뿌리(보고/T2366): 가을 임업1 이 납을 들고 마을 31걸음 앞에서 배고파 돌아갔다 온 사이 날이 바뀌어 마을이 그 부탁을 거뒀다.
//     납품을 새로 고르지 않는다 — 몸이 안 급했다면 칸이 냈을 걸음이 납품일 때 그 칸 그대로(집 지을 나무를 부탁에 쓰라고 하지 않게).
const ONB_DELIVER_HUNGER = 20, ONB_DELIVER_STEPS = 200;   // PM
// 배고픔 1단계의 납품 먼저는 첫 끼를 먹은 뒤부터 — 납품이 가입 · 터 잡기를 열어 첫 먹기가 3.8 → 13.2분으로 늦었다(가을 광산4 판). 허기 수가 오르면 먹은 것(서버 계기는 먹을 때만 오른다).
let onbFedAt = NaN, onbFed = false;
function onbFedNote(h) { if (h > onbFedAt) onbFed = true; onbFedAt = h; return onbFed; }
function onbHasAsk(I, s) {   // 싼 거르기 — 다 모은 부탁이 하나라도 있나(없으면 부탁 셈을 안 한다)
  if (!I.bag) return false;
  I = onbAskI(I);   // ★[T2402]
  const all = [I.nearVid, I.greet && I.greet.vid, s.vid].filter((v) => v != null && I.boards).map((v) => I.boards(v)).concat([I.vvReq]).reduce((a, b) => a.concat((b && b.rows) || []), (I.greet && I.greet.quest) ? [I.greet.quest] : []);
  return all.some((r) => r && (r.remain | 0) > 0 && onbAskHave(I.bag, r).have >= (r.remain | 0));   // ★[T2378] 납품과 같은 셈
}
function onbDeliverNear(I, p) {   // 납품 걸음이고 · 허기가 문턱 위고 · 그 마을 안이거나 200걸음 안
  if (!p || !p.deliver || !(I.hunger > ONB_DELIVER_HUNGER)) return false;
  if (I.nearVid === p.gate) return true;
  const v = I.anchor ? I.anchor(p.gate) : null, cell = I.wordsCell > 0 ? I.wordsCell : 32;
  if (!v || !I.me) return false;
  const st = Math.hypot(v.x - I.me.x, v.y - I.me.y) / cell, P = I.fishPile || {};
  if (st <= ONB_DELIVER_STEPS) return true;
  //   ★[T2414] 빈터 문을 여는 납품이면 걸음 수 대신 닿을 때의 허기로 — 걷는 동안 깎이고도 문턱 위에 남으면 먼저 낸다(겨울 임업1 은 216걸음 밖에서 붕어를 들고 있어 200걸음 문에 막혔다)
  return onbDoorAsk(I, I.state, p) && P.sps > 0 && P.drain > 0 && I.hunger - st / P.sps * P.drain > ONB_DELIVER_HUNGER;
}
function onbDeliverFirst(I, bp, s) {
  if (bp.body !== 'hunger' || !onbHasAsk(I, s)) return null;
  const p = onbNextPlan(Object.assign({}, I, { bodyNeed: null }));
  if (!onbDeliverNear(I, p)) return null;
  p.beforeEat = true;
  return p;
}
// ★★[T2503 2027-01-02 · PM 카드] 선 자리에서 끝나는 일이 먼저 — 재료를 다 갖췄고 자리가 열 걸음 안이며 단추 몇 번(열 초 안)이면 끝나는 일은 몸이 급해도 그것부터 하고 먹으러(마시러 · 데우러) 간다.
//     왜(보고/T2500 6절): 겨울 임업1 손님이 움집터에서 이엉 셋을 들고 마지막 단추 하나를 남긴 채 허기 26 의 끼니 칸에 밀려 223걸음 밖으로 나가 9분 뒤에 돌아왔다(움집 40 → 49분).
//     일 = 움집 올리기 · 움집 터파기(집터로 들어서기까지) · 집터에 둔 재료로 그 단계를 마저 올리기 · 터 잡기 · 마을 가입 · 부탁 내기 · 만들기. 어느 것이 이미 앞이고 어느 것이 빠졌나는 보고/T2503 2절 표.
//     체력이 깎이는 단계(3)면 안 한다 · 첫 입(물)이 바로 여기면 그것부터. 낚싯대가 없는 손님의 잔가지 · 풀은 만들기에 안 쓴다(움집터 곁은 빼고 — 거기서는 곧 지붕이 된다).
//     서버가 거절해 같은 일이 `ONB_HERE_MS` 동안 그대로면 몸에 자리를 내준다.
const ONB_HERE_STEPS = 10, ONB_HERE_SEC = 10, ONB_HERE_PRESS = 3;   // 걸음 · 초(PM 카드) · 단추 하나의 초(60분 판에서 본 것)
const ONB_HERE_MS = 30000, ONB_HERE_NEW = 60000;   // 같은 일을 붙드는 상한 · 그만둔 뒤 다시 꺼낼 때까지
const ONB_HERE_MAKE = /제작 창에서 .+ 만드십시오(?:\((\d+)번\))?/;
const ONB_HERE_ASK = 1000;   // 없다고 나온 뒤 다시 물을 때까지(ms) — 칸은 0.1초마다 그린다. 배고픈 내내 그때마다 물으면 화면 시간의 1.2%, 1초에 한 번이면 0.1%(겨울 임업1 8분을 재 봄)
let onbHereNo = null;   // { k: 가방 · 단계 · 선 칸 · 몸, t } 마지막으로 없다고 나온 때
let onbHere = null;   // 지금 먼저 하는 일 { key, t: 처음 선 때, at: 마지막으로 본 때 }
function onbHereNear(I, t, r) { const cell = I.wordsCell > 0 ? I.wordsCell : 32; return !!t && (Math.hypot(t.x - I.me.x, t.y - I.me.y) - (r || 0)) / cell <= ONB_HERE_STEPS && !(I.lineCut && I.lineCut(t)); }   // 물 · 바위가 끼면 열 걸음이 아니다
function onbHereKind(I, p) {   // 칸 p 가 선 자리에서 끝나는 일이면 그 이름 | ''
  if (p.btn === 'join' || p.btn === 'small_hut' || p.btn === 'hut') return p.btn;
  if (p.claimStep && !p.cItem) { const c = onbLotHold(I), L = I.state.lot; if (!c || Object.keys(c).some((k) => Math.floor((I.bag || {})[k] || 0) < (c[k] | 0))) return ''; return p.btn === 'claim' ? ((p.spotSteps || 0) <= ONB_HERE_STEPS ? 'claim' : '') : !p.lotWay && L && onbHereNear(I, p.target, L.r) ? 'claim' : ''; }
  if (p.lotTake || (p.homeStep && !p.hutAhead && ONB_HUT_SITE[p.noun])) return onbHereNear(I, p.target || (p.lotTake ? null : I.mySite || I.myLot)) ? 'hut' : '';   // 길 답으로 말할 때는 `target` 이 비어 있다 — 움집터(아직 없으면 집터)까지로 잰다
  if (p.deliver) { const a = I.anchor ? I.anchor(p.gate) : null; return I.nearVid === p.gate || onbHereNear(I, a) ? 'deliver' : ''; }
  const m = p.selfFood || p.target ? null : ONB_HERE_MAKE.exec((p.guide || []).filter((x) => typeof x === 'string').join('')); if (!m || (+m[1] || 1) * ONB_HERE_PRESS > ONB_HERE_SEC) return '';
  const rod = ((I.recipes || {}).crude_rod || {}).cost || {};
  return onbToolHas(I, ['crude_rod', 'fishing_rod'], false) || (I.mySite && onbHereNear(I, I.mySite)) || !Object.keys(onbHereUse(I, p)).some((k) => rod[k] > 0) ? 'make' : '';
}
function onbHereUse(I, p) { return p.use || (((I.recipes || {})[p.step && p.step.what] || {}).cost) || {}; }   // 그 만들기에 드는 것
function onbHereAsk(I) {   // 몸이 안 급하면 설 칸 — 물어만 보고 칸들의 기억(고른 나무 · 덤불 · 돌기 · 묶음)은 되돌린다. 안 되돌리면 물 마시러 걷는 동안 딴 덤불을 붙들어 그 뒤 길이 바뀐다(여름 셈에서 97명이 느려졌다)
  const o = (v) => v && Object.assign({}, v), ms = [onbResAim, onbHeldA].map((m) => [m, Array.from(m, ([k, v]) => [k, o(v)])]), k = [onbTour, onbLotKeep, onbHutKeep].map(o), r = [onbTrip, onbLotPile, onbHutReed, onbNearGo];
  try { return onbNextPlan0(Object.assign({}, I, { bodyNeed: null, mealGo: false, reach: I.reach ? (k, i, v, n) => I.reach(k, i, v, n, true) : null })); }   // 받아 둔 답만 본다(서버에 새 칸 물음을 내지 않는다)
  finally { for (const [m, l] of ms) { m.clear(); for (const [x, v] of l) m.set(x, v); } [onbTour, onbLotKeep, onbHutKeep] = k; [onbTrip, onbLotPile, onbHutReed, onbNearGo] = r; }
}
function onbHereFirst(I, q) {   // 몸 칸 q 앞에 설 일 | null(종전)
  const B = I && I.bodyNeed; if (!q || !B || !I.me || !I.state) return null;
  const hu = B.hunger | 0, meal = (q.selfFood && q.selfFood !== 'give' && q.selfFood !== 'vvOpen') || q.guestFood || q.fishLadder || q.mealMore;
  if (!q.body && !(meal && hu >= 1)) return null;
  if (Math.max(hu, B.thirst | 0, B.cold | 0) >= ONB_BODY_DRAIN || onbSickRest(I) || q.body === 'sick' || q.food || q.btn || (q.body === 'thirst' && (I.water && (I.water() || {}).adj))) return null;
  const now = Date.now(), nk = [(I.mySite || {}).stage | 0, I.nearVid, JSON.stringify(I.bag || {})].join('|');   // [T1310 클라 시계] 거절당한 일을 붙들지 않게 · 묻는 간격
  const ak = [nk, Math.floor(I.me.x / (I.wordsCell || 32)), Math.floor(I.me.y / (I.wordsCell || 32)), hu, B.thirst | 0, B.cold | 0].join('|');   // 칸을 옮기거나 몸이 바뀌면 바로 다시 묻는다(막 닿은 집터를 지나치지 않게)
  if (onbHereNo && onbHereNo.k === ak && now - onbHereNo.t < ONB_HERE_ASK) return null;
  const p = onbHereAsk(I), k = p && !p.body ? onbHereKind(I, p) : ''; onbHereNo = k ? null : { k: ak, t: now }; if (!k) return null;
  const key = k + '|' + p.item + '|' + nk;
  if (!onbHere || onbHere.key !== key || now - onbHere.at > ONB_HERE_NEW) onbHere = { key, t: now, at: now };
  if (now - onbHere.t > ONB_HERE_MS) return null;
  onbHere.at = now; p.hereFirst = k;
  if (Array.isArray(p.guide)) p.guide = p.guide.concat([q.body === 'thirst' ? ' 물은 그다음에 마셔도 늦지 않습니다.' : q.body === 'cold' ? ' 몸은 그다음에 녹여도 늦지 않습니다.' : ' 배는 그다음에 채워도 늦지 않습니다.']);
  return p;
}
function onbNextPlan(I) {
  const q0 = onbNextPlan0(I), nf = onbNearFirst(I, q0), hj = nf ? null : onbHereFirst(I, q0); if (hj) return hj;   // ★[T2503]
  const q = nf || q0, lk = (q && !q.body && !q.deliver && q.btn !== 'join') ? onbLotBack(I) : null;   // ★[T2421] 다 먹고 마셨으면 내려놓은 터 재료부터
  if (lk) lk.place = q.place;
  const sip = onbRoadSip(I, lk || q); if (sip) return sip;   // ★[T2496]
  return onbRoadMeal(I, lk || q, (k) => ({ k })) || lk || q;   // ★[T2491]
}
// ★★[T2498 2027-01-01 · PM 카드] "연장이 있어야" 알림은 지금 하는 부탁에 그 연장이 쓰일 때만 앞에 선다 — 안 쓰이면 그 알림이 없을 때 설 칸(몸 · 부탁)이 먼저.
//     왜(보고/T2498): 겨울 임업1 손님이 잔가지를 줍다 곁의 나무를 눌러 「조잡한 돌도끼가 있어야」가 오자 물고기 부탁 · 배고픔보다 앞에 서서 3.5분. 그 일에 정말 드는 연장은 그 칸이 스스로 만들게 한다.
//     쓰이는 부탁(나무 부탁의 돌도끼)이면 배가 고파도 종전대로 앞 — 뒤로 미루니 온 마을 셈에서 열한 마을이 늦어졌다. 급한 몸(배고픔 · 목마름 2단계)은 언제나 이 위다.
function onbNeedLater(I) {
  const J = Object.assign({}, I, { need: null }), p = onbNextPlan0(J); if (!p) return null;
  const body = !!(p.body || p.food || p.guestFood || p.fishLadder || p.mealMore || (((I.bodyNeed || {}).hunger | 0) >= 1 && p.selfFood && p.selfFood !== 'give' && p.selfFood !== 'vvOpen'));
  const a = body ? onbNextPlan0(Object.assign({}, J, { bodyNeed: null, mealGo: false })) : p, k = a && (a.qItem || (a.trip && !a.trip.back && onbTripItem(a.trip)));
  if (!k || onbIsOre(k)) return body ? p : null;   // 광석은 곡괭이 사다리가 도구를 줄줄이 부른다 — 종전대로
  const T = I.toolCfg || {}, w = (T.via || {})[k], n = I.need || {}, v = w && (T.verbs || {})[w.verb];
  return v && (w.verb === n.verb || v.make === n.craft || v.make === n.tool || (v.ok || []).indexOf(n.tool) >= 0) ? null : p;
}
function onbNextPlan0(I) {
  const s = I && I.state;
  if (!s || s.vid == null) return null;
  const vill = (vid) => (vid != null && I.anchor ? I.anchor(vid) : null);
  const near = I.nearVid != null ? I.nearVid : null;
  const here = vill(near), home = vill(s.vid);
  const arr = (I.arrive && I.arrive.vid === s.vid) ? I.arrive : null;
  const off = I.off || { x: 0, y: 0 };
  const lot = s.lot ? { x: s.lot.x + off.x, y: s.lot.y + off.y, r: s.lot.r } : null;   // 빈터 구역 = 도착 지점 둘레(서버 `vacantZoneOf`)
  const me = I.me || null;
  const inLot = !!(lot && me && Math.hypot(me.x - lot.x, me.y - lot.y) <= lot.r);
  const inArr = !!(lot && me && arr && Math.hypot(me.x - off.x - arr.x, me.y - off.y - arr.y) <= lot.r);   // ★[T2444] 도착 둘레 — 안 옮긴 빈터에서는 `inLot` 과 같다
  const homeName = (arr && arr.name) || (home && home.name) || '';
  const K = (k) => ({ k });
  // 어디 있나 — 게이트 안이면 그 마을 · 도착 둘레(빈터 구역)면 나루터/어귀 · 그 밖은 마을 밖
  let place = '';
  if (here) place = `${here.name} 마을 안`;
  else if ((inLot || inArr) && homeName) place = `${homeName} ${inArr && arr.kind === 'dock' ? '나루터' : '어귀'}`;
  else if (homeName) place = `${homeName} 마을 밖`;
  const bp = onbBodyPlan(I, K);   // ★[T2163] 몸이 급하면(목마름 · 배고픔 2단계 이상) 그 걸음이 맨 위 — 풀리면 null(아래 종전 차례 그대로)
  if (bp) { const dv = onbDeliverFirst(I, bp, s); if (dv) return dv; bp.place = place; return onbSickNote(I, bp); }   // ★[T2374 ㉡] 부탁 물건을 다 모아 들었으면 먹기보다 납품
  const ep = onbBagEat(I, K);   // ★[T2383] 배고픔 1단계 + 가방에 성한 먹을 것 → 먹기(첫 끼 뒤에는 다 모은 부탁의 납품이 앞 — T2374 와 같은 규칙)
  if (ep) { const d0 = (I.fed || onbNoLot(I, s)) ? onbDeliverFirst(I, ep, s) : null, dv = (I.fed || onbDoorAsk(I, s, d0)) ? d0 : null; if (dv) return dv; ep.place = place; return onbSickNote(I, ep); }
  const mm = onbMealMore(I, K);   // ★[T2487] 시작한 끼니는 채우고 떠난다 — 다 모은 부탁을 코앞에서 낼 수 있으면 그것부터(위 줄과 같은 가름)
  if (mm) { const dv = (I.fed || onbNoLot(I, s)) ? onbDeliverFirst(I, mm, s) : null; if (dv && (I.fed || onbDoorAsk(I, s, dv))) return dv; mm.place = place; return onbSickNote(I, mm); }
  const sb = onbStashBack(I);   // ★[T2411] 먹고 나서도 무거우면 남은 것을 도로 집터에
  if (sb) { sb.place = place; return onbSickNote(I, sb); }
  const tp0 = onbToolPlan(I);   // ★[T2138] 줍기 갈래 알림(`kind: 'gather'` — 거절 아님 · 줍기는 됐다)에서 온 막힘(`I.needSoft`)은 불 걸음 뒤로(아래 rest 갈래 · 그 밖 갈래는 종전 차례)
  const nl = tp0 && !I.needSoft ? onbNeedLater(I) : null; if (nl) return nl;   // ★[T2498]
  let p = (I.needSoft ? null : tp0) || onbJoinPlan(I, s, lot, inLot, K) || onbOwnPlan(I, s, K);   // ★[T1341] 켬이면 제 집 줄기가 대본 앞(끔 · 움집이 섰음 = null)   // ★[T1120] 서버가 거절한 막힘이 안 풀렸으면 그것이 맨 먼저(끔 · 막힘 없음 = null) · ★[T1086] 켬이면 가입 · 터 잡기 · 집 짓기가 먼저 선다(끔 · 해당 없음 = null)
  if (p && I.hutFix) p = onbHutFix(p, I, K);   // ★[T2438] 움집 문이 거절한 터 — 터를 옮기는 길
  if (p && p.claimStep) p = onbJoinGo(p, I, s, lot, inLot, K);   // ★[T2432] 터 재료 — 빈터 둘레에서 모으는 편이 빠르면 먼저 빈터로
  if (p && p.homeStep) p = p.target && ONB_HUT_SITE[p.noun] ? onbHutGo(p, I, K) : onbHutPile(p, I);   // ★[T2435] 움집터로 돌아가는 걸음 — 다음 단계 재료를 가는 김에 모으는 편이 빠르면 그것부터
  if (p) {
    // ★[T1086] 위에서 골랐다 — 종전 차례를 안 탄다
  } else if (s.lotOk && I.homeOwn && s.firstDone && !s.own) {
    p = onbHomeMore(I, K, s);   // ★[T2209] 집이 선 사람에게는 빈터 걸음을 내지 않는다 — 첫 의뢰 뒤 갈래와 같은 칸(제 먹을 것 · 없으면 부탁)
  } else if (s.lotOk && !(I.myHut && I.hutSaid)) {   // ★[T2365 ㉰] 움집을 다 지은 사람에게 빈터 걸음을 다시 내지 않는다
    p = inLot
      ? { stage: 'build', item: '내 집 짓기', guide: ['여기가 빈터입니다. ', K('C'), ' 키로 땅을 걸고 건축 판 ', K('Shift B'), ' 에서 움집 터파기를 고르십시오.'], target: null }
      : { stage: 'lot', item: '빈터로 가기', guide: ['촌장이 어귀 빈터를 내어 주었습니다. 화살표 쪽으로 가면 빈터입니다.'], target: lot };
  } else if (s.own && (s.firstDone || s.own.recog)) {
    //   ★[T1341] 켬 — 의뢰는 받아들임만 올린다(갚음 0). 문턱 = 서버 인정 문턱(`own.need`) · 다음에 열리는 것 = 영토 안 집터(인정 구성원)
    const left = Math.max(0, (s.own.need | 0) - (s.contrib | 0));
    const BK = onbBoardKeyTxt();   // ★[T2209 ⓑ] [Shift G] 가 여는 창 이름 그대로
    p = { stage: 'more', item: '마을 부탁 들어주기',
      guide: [s.own.recog ? `받아들임 ${s.contrib | 0}. 이 마을이 구성원으로 인정했습니다. 영토 안에도 집터를 잡을 수 있습니다. ${BK[0]}`
        : `받아들임 ${s.contrib | 0}. 부탁을 ${left}건 더 채우면 구성원으로 인정되어 영토 안에도 집터를 잡을 수 있습니다. 부탁을 들어주어도 갚는 것은 없습니다. ${BK[0]}`, K('Shift G'), BK[1]],
      target: home, gate: s.vid };
  } else if (s.firstDone) {
    p = onbHomeMore(I, K, s);
  } else if (I.greet && I.trip && (I.homeOwn || I.trip.back || near !== s.vid) && (p = onbOnTrip(I, s) ? onbTripFed(I, K, s) : (onbSelfFoodPlan(I, K) || onbTripPlan(I, K, s)))) {   // ★[T2407] 빈터 없는 손님도
    // ★[T2394] 이웃 마을에 다녀오는 중 — 그 마을 촌장의 인사(첫 부탁)가 이 걸음을 바꾸지 않는다
  } else if (I.greet) {
    const q0 = I.greet.quest, no = onbNoLot(I, s);
    const qc = q0 ? { near, greetVid: I.greet.vid, quest: q0 } : no ? { near: near === s.vid ? near : null, greetVid: s.vid, quest: null } : null;   // ★[T2414] 인사 때 부탁이 0 이었어도 그 뒤 제 마을 판에 걸린 것
    const qp = qc ? onbQuestPlan(I, K, qc) : null;
    const heavy = (qp && qp.packNote && qp.noWay) ? qp.packNote : '', q = heavy ? null : (q0 || (qp ? { item: qp.qItem, remain: 1 } : null));   // ★[T2390] 무거워 못 캐고 덜 길도 없는 광석뿐이면 부탁 칸을 맨 위에서 내린다(사실 한 줄만 앞에)
    const lp = onbDoorFirst(I, K, s, qp, qc);   // ★[T2407 ④] 여러 날 걸리는 광석뿐이면 다른 할 일이 먼저
    if (lp) {
      if (lp.guestFood) { lp.place = place; return onbSickNote(I, lp); }   // 배고픔 칸은 제 쪽 · 걸음을 이미 말한다
      p = lp;
    } else if (q) {
      const said = (I.greet.lines && I.greet.lines[2]) ? String(I.greet.lines[2]) : '';
      const ko = I.itemKo ? I.itemKo(q.item) : String(q.item);
      p = { stage: 'quest', item: `${ko} ${q.remain}개 구해 오기`,
        guide: ['촌장의 부탁입니다. ', said ? `촌장이 “${said}” 하고 일렀습니다. ` : '', '다 모으면 마을 한복판에서 ', K('Shift N'), ' 키로 납품하십시오.'].filter((x) => x !== ''),
        target: vill(I.greet.vid) || home, gate: I.greet.vid };
      //   ★[T2188] 부탁 칸이 얻는 걸음을 바로 건다(서 있는 마을 판 먼저 · 빈손에서 가까운 부탁부터) — 판도 표도 없으면 위 종전 칸 그대로
      if (qp) { p = qp; p.questStep = true; }
    } else {
      // 빈 판 — 촌장이 한 말(둘째 줄)을 그대로 옮긴다: 쉼터가 있으면 "마을 쉼터에서 쉬게" · 없으면 "모닥불 곁에서 쉬게" · 쉼터 안이면 근황 한 줄.
      //   쉼터 자리는 클라가 모른다(서버 `shelterOf`) — 화살도 "쉼터"라는 말도 지어내지 않는다(보이는 것 = 일어난 것).
      const said = (!heavy && I.greet.lines && I.greet.lines[1]) ? String(I.greet.lines[1]) : '';
      //   ★[T2138] 쉼터가 있는 시작 마을(서버가 쉼터 자리를 실음 · T1204)은 종전 그대로 "쉼터는 n걸음" — 불 걸음은 쉼터가 없는 마을("모닥불 곁에서 쉬게")에서만
      const shOk = !!(s.shelter && I.greet && I.greet.vid === s.vid && s.shelter.vid === s.vid);
      //   ★[T2209] 불이 이미 섰으면(제 모닥불 · "불 곁에서 밤 나기" 꼴의 기다림 칸) 제 먹을 것 마련이 그 앞 — 불이 없으면 불 피우기가 먼저(종전 T2138 · 굽기에도 불이 든다)
      const F = onbFireKnown(I);   // ★[T2440] 보이는 제 불 · 덩이가 내려가 안 보이면 이 판에서 본 제 불
      const sf = F ? onbSelfFoodPlan(I, K) : null;
      p = shOk ? null : onbFirePlan(I, K);
      if (p) p.fireStep = true;
      if (p && F !== I.myFire) p = Object.assign(onbFirePlan(Object.assign({}, I, { myFire: F }), K), { fireStep: true });
      const nt = (p && p.noTree) ? p : null; if (nt) p = null;   // ★[T2365 ㉮] 불에 쓸 나무가 걸어서 안 닿음 — 다음 차례로(앞에 한 줄)
      if (p && p.fireStay && I.bodyNeed && !((I.bodyNeed.cold | 0) >= 1)) {   // ★[T2400 ②] 추위 무들이 없으면 불 곁에 세우지 않는다
        const wn = onbWarmNext(I, K);
        if (wn && wn.body) { wn.place = place; return onbSickNote(I, wn); }   // 배고픔 걸음은 제 쪽 · 걸음을 이미 말한다
        p = wn;
      }
      const door = () => (no ? onbDoorTail(I, s, onbIdlePlan(Object.assign({}, I, { idleAll: true }), K, s)) : null);   // ★[T2414] 빈터 없는 손님 — 안 고프면 문 여는 길이 하루치 모으기보다 먼저(`onbLateFirst` 와 같은 차례 · 불 피우기는 그 앞)
      const dr = ((((I.bodyNeed) || {}).hunger | 0) >= 1 || (p && !F)) ? null : door();
      if (dr || sf) p = dr || sf;
      p = p || onbSelfFoodPlan(I, K);   // ★[T2209] 집이 선 마을 사람 — 부탁이 없으면 "쉬어 가기" 대신 제 먹을 것 마련(집 없음 · 할 것 없음 = null → 종전)
      p = p || onbGuestFood(I, K);   // ★[T2399] 집 없는 손님도
      p = onbAskSoon(I, s, p) || p;   // ★[T2449] 안 고프면 새 부탁부터 듣고 하루치를 모은다
      if (p && p.guestFood) { p.place = place; return onbSickNote(I, p); }   // 배고픔 칸은 제 쪽 · 걸음을 이미 말한다(`onbWinterFish` 와 같은 길)
      p = p || door() || onbIdlePlan(I, K, s);   // ★[T2251] 쉬어 가기 앞 — 제 마을 창을 아직 안 열었으면 열기 · ★[T2394] 마을 재료 · 이웃 마을 부탁
      p = p || onbAskAgain(I, s);   // ★[T2447] 빈 판을 들은 뒤 날이 바뀌었으면 쉬기 전에 한 번 다시 듣기
      const BK = onbBoardKeyTxt();   // ★[T2209 ⓑ]
      p = p || { stage: 'rest', item: '쉬어 가기',   // ★[T2138] 급한 일이 없으면 불 하나를 피우는 걸음이 먼저(다 피우고 불 창이 없으면 "불 곁에서 밤 나기")
        guide: [said ? `촌장이 “${said}” 하고 일렀습니다. ` : heavy ? '지금 채울 수 있는 마을 부탁이 없습니다. ' : '지금은 마을에 급한 일이 없다고 합니다. ', `${BK[2]}${BK[0]}`, K('Shift G'), BK[1]],
        target: null };
      //   ★[T2173] 가방에 먹을 것이 없으면 그 아래 한 줄 — 다음에 떨어질 것(덤불 쪽 + 걸음 · 목표 = 덤불) · 게시판 글은 뺀다(목표가 한복판이 아니다)
      const rf = (p.stage === 'rest') ? onbRestFood(I, K) : null;
      if (rf) { p.guide = [p.guide[0]].concat(rf.line); p.target = rf.target; p.noun = rf.noun; p.restFood = true; }
      if (nt) onbNoTreeFirst(p);
      if (heavy) p.guide = [heavy].concat(p.guide);
    }
  } else if (near != null) {
    p = { stage: 'wait', item: '촌장 이야기 듣기', guide: ['마을에 들어왔습니다. 촌장이 곧 말을 걸어 옵니다.'], target: null };
  } else {
    p = { stage: 'enter', item: '마을로 들어가기',
      guide: [`${homeName} 마을이 화살표 쪽에 있습니다. `, K('WASD'), ' 키로 걸어 들어가면 촌장이 맞아 줍니다.'],
      target: home, gate: s.vid };
  }
  if ((p.stage === 'quest' || p.questStep || p.claimStep || p.stage === 'lot') && !((I.fed || onbDoorAsk(I, s, p)) && onbDeliverNear(I, p))) { const wf = onbWinterFish(I, K); if (wf) { wf.place = place; return onbSickNote(I, wf); } }   // ★[T2316 ②] 켠 철 밖 겨울 — 먹을 것이 없고 배고픔이 섰으면 부탁 말보다 낚시 사다리(끔 · 철 안 = null → 종전) · ★[T2414] 빈터로 가기 · 터 잡기 걸음도(첫 부탁을 일찍 내면 문이 바로 열려 이 줄이 빠졌다 — 겨울 첫 밥 3.1 → 13.1분)
  if (I.mealGo && (p.questStep || p.claimStep || p.stage === 'lot' || p.stage === 'quest') && !((I.fed || onbDoorAsk(I, s, p)) && onbDeliverNear(I, p))) { const mo = onbMealOn(I, K); if (mo) { mo.place = place; return onbSickNote(I, mo); } }   // ★[T2429 ㉰] 시작한 끼니 — 바로 곁에서 낼 것이 있으면 그것부터(위 줄과 같은 가름)
  if (p.fireStep && I.myFire && I.myFire.lit !== false) { const ff = onbDayFood(I, K) || onbFireFood(I, K); if (ff) { ff.place = place; return onbSickNote(I, ff); } }   // ★[T2353 ㉢] 불 곁에서 할 수 있는 먹을 것 걸음이 "불 곁에 머무르십시오"보다 먼저 · ★[T2358 ㉣] 낮에는 먹을 것 사다리 전부
  if (p.gate != null && near === p.gate) p.target = null;   // 그 마을 게이트 안이면 화살 없음(닿았다)
  if (I.needSoft && tp0 && !p.fireStep && !p.questStep && !p.tripStep && !p.claimStep && !p.homeStep && !p.bake) p = tp0;   // ★[T2188] 부탁 걸음이 섰으면 그 걸음이 먼저(바위 곁 맨손 줍기의 돌괭이 말에 끌려 자갈을 돌괭이에 써 버림 · T2188 판)   // ★[T2138] 불 걸음이 안 섰으면 줍기 갈래 막힘도 종전처럼 맨 먼저
  p.place = place;
  if (I.words) onbWordsApply(I, p, s, arr, homeName, off);   // ★[T1204] 켬 — 화살 대신 글로 방위 · 걸음(끔 · 입력에 없음 = 종전 계획 그대로)
  return onbSickNote(I, p);
}
// ★[T2264 · PM] 배탈 기운이 있고 체력이 넉넉하면 걸음은 그대로 · 안내 끝에 주의 한 줄(쉬기 걸음 = 체력 절반 밑 `onbSickRest` 일 때만)
function onbSickNote(I, p) {
  if (!p || !I || !I.sick || p.stage === 'sick' || !Array.isArray(p.guide)) return p;
  p.guide = p.guide.concat([' 배탈 기운이 있습니다. 시든 묶음은 먹으면 배탈이 납니다.']);
  return p;
}
// ══ ★★[T1204 2026-11-07 · ★재민 11-07 문 29 ⓑ "그러자 b"] 화살을 빼고 **글로** — "쉼터는 해 뜨는 북쪽으로 40걸음입니다." ══════════════
//   §9.5 "화살표 · 마커 · 팝업 금지 — 안내는 촌장 대사와 도착 방향"(`server/onboarding.js` 머리 제4 규약) 그대로 — 칸 안 화살 하나도 걷는다.
//   ★새 수 0 · 사본 0 — 방위말 = 서버 · 클라 공용 정본 `public/dir-word.js`(촌장 대사와 같은 어휘 · `I.words`) ·
//     걸음 = 셀 거리(welcome `uiCfg.nowWords.cell` = 서버 셀 px · 1셀 = 1m = 한 걸음) · "바로 앞" 문턱 = `uiCfg.nowWords.near`(카드 T1204 ② · 10걸음) ·
//     쉼터 자리 = 서버 `shelterOf` 가 실은 칸(인사 · 온보딩 상태 — 클라는 자리를 짓지 않는다).
//   대상 넷(빈터 · 내 터 · 마을 · 쉼터)마다 한 문장 — 말투 = 하십시오체(족보 766 짧은 상태 칸 · 지시 T1069 — 화살표 · 괄호 기호 나열 0).
//   ⚠순수 함수 — 계획 한 벌을 고쳐 쓴다(DOM 0). 화살 그리기는 `onbNextRender` 가 켬이면 안 한다.
function onbWordsWhere(I, noun, t) {
  const W = I.words, cell = (I.wordsCell > 0 ? I.wordsCell : 0), nearN = (I.wordsNear > 0 ? I.wordsNear : 0);
  if (!W || !t || !I.me || !(cell > 0)) return null;
  const dx = t.x - I.me.x, dy = t.y - I.me.y;
  const steps = Math.round(Math.hypot(dx, dy) / cell);
  const jo = (w, a, b) => (typeof vvJosa === 'function' ? vvJosa(w, a, b) : a);
  const held = I.resHeld ? I.resHeld(t) : null;   // ★[T2499] 물 · 바위에 가린, 가던 자연물 — 돌아가는 쪽
  if (held) return { text: `걸어서 닿는 ${noun}${jo(noun, '은', '는')} ${held.dir}으로 돌아 ${held.steps}걸음입니다.`, dir: held.dir, steps: held.steps, round: true };
  if (steps <= nearN) return { text: `${noun}${jo(noun, '이', '가')} 바로 앞입니다.`, dir: null, steps };
  const d = W(dx, dy);
  return { text: `${noun}${jo(noun, '은', '는')} ${d}으로 ${steps}걸음입니다.`, dir: d, steps };
}
function onbWordsApply(I, p, s, arr, homeName, off) {
  // 쉬어 가기 — 인사한 마을이 시작 마을이고 서버가 그 쉼터 자리(온보딩 상태 `shelter` · `shelterOf` 정본)를 실었을 때만 목표로 세운다
  //   (종전엔 클라가 몰라 목표 없음 · 다른 마을 인사면 그 마을 쉼터 자리를 모르므로 종전 그대로 — 인사 한 통의 칸 순서는 T529 하네스가 잠근다)
  const sh = s && s.shelter;
  if (p.stage === 'rest' && !p.restFood && sh && I.greet && I.greet.vid === s.vid && sh.vid === s.vid) p.target = { x: sh.x + off.x, y: sh.y + off.y };   // ★[T2173] 덤불 줄이 섰으면 목표는 덤불
  if (!p.target) { p.where = null; return p; }
  if (typeof onbResSaid === 'function') onbResSaid(p.target);   // ★[T2499] 말한 것만 붙든다
  const vname = (vid) => { const a = (vid != null && I.anchor) ? I.anchor(vid) : null; return (a && a.name) || ''; };
  let noun = '', hv = null;
  if (p.stage === 'rest') noun = p.restFood ? p.noun : '쉼터';
  else if (p.stage === 'claim' && p.cItem && p.noun) noun = p.noun;   // ★[T2195] 터 값 모으기 — 나무 · 바위 · 덤불(자연물 목표)
  else if (p.stage === 'lot' || p.stage === 'claim') noun = '빈터';
  else if (p.stage === 'build' && p.homeStep && p.noun) noun = p.noun;   // ★[T2202] 집 짓기 걸음 — 나무 · 바위 · 덤불 · 움집터 · 내 집터
  else if (p.stage === 'build') noun = '내 터';
  else if (p.stage === 'gather' && p.noun) noun = p.noun;   // ★[T1341] 집터 재료 — 나무 · 바위
  else if ((p.stage === 'fire' || p.stage === 'tool') && p.noun) noun = p.noun;   // ★[T2138] 불 걸음 — 덤불 · 바위 · 나무 · 내 모닥불(이름 없는 칸 = 종전)
  else if (p.stage === 'quest' && p.noun) noun = p.noun;   // ★[T2188] 부탁 걸음 — 약초 · 나무 · 바위(자연물 목표 · 게이트 칸 없음)   // ★[T2138] 불 걸음 — 덤불 · 바위 · 나무 · 내 모닥불(이름 없는 칸 = 종전)
  else if (p.matStep && p.noun) noun = p.noun;   // ★[T2394] 마을 재료 — 나무 · 바위(마을 이름으로 부르면 엉뚱한 곳으로 보낸다)
  else if (p.stage === 'self' && p.noun) noun = p.noun;   // ★[T2400] 먹을 것 마련 — 물가 · 내 모닥불 · 덤불(종전엔 "광산4 마을이 바로 앞입니다. 물가에 서서 …")
  else if (p.stage === 'site') noun = '움집터';   // ★[T1392] 터를 판 뒤 — 올리러 가는 곳
  else { const g = p.backVid != null ? p.backVid : p.gate, n = (g != null ? vname(g) : '') || homeName; noun = n ? `${n} 마을` : '마을'; hv = g != null ? g : (s ? s.vid : null); }
  //   ★[T2426] 목표가 그 마을 한복판이면 걷는 길로(이웃 마을 걸음은 교역로 답이 따로 있다)
  const ha = (hv != null && (!p.tripStep || p.backVid != null) && I.anchor) ? I.anchor(hv) : null, hw = (ha && Math.hypot(ha.x - p.target.x, ha.y - p.target.y) < 1) ? onbHomeSay(I, hv, noun, p.target) : ONB_SPOT_NOUN[noun] ? onbSpotSay(I, noun, p.target) : null;   // ★[T2428] 집터 · 움집터 · 쉼터도
  if (hw && ONB_SPOT_NOUN[noun]) p.spotWay = true;
  if (hw && !hw.none) p.target = null;   // 곧은 쪽 화살 · 목표를 거둔다
  const w = hw || onbWordsWhere(I, noun, p.target);
  if (w && w.round) { p.heldAt = { x: p.target.x, y: p.target.y, steps: w.steps }; p.target = null; }   // ★[T2499] 돌아가는 길 — 곧은 쪽 목표를 거둔다
  p.where = w;
  if (!w) return p;
  // 종전 글의 "화살표 쪽" 두 꼴을 그 자리에서 글로 바꾼다(문장 하나 · 나머지 글자 그대로) — 없으면 맨 앞에 한 문장을 단다
  let swapped = false;
  p.guide = p.guide.map((x) => {
    if (typeof x !== 'string') return x;
    if (x.indexOf('화살표 쪽으로 가면 빈터입니다.') >= 0) { swapped = true; return x.replace('화살표 쪽으로 가면 빈터입니다.', w.text); }
    const m = /^(.*) 마을이 화살표 쪽에 있습니다\. $/.exec(x);
    if (m) { swapped = true; return `${w.text} `; }
    return x;
  });
  if (!swapped) p.guide = [`${w.text} `].concat(p.guide);
  return p;
}
// 입력 한 벌 — 이미 있는 전역에서 **읽기만** 한다(좌표: 서버가 주는 것은 존 로컬 → 1차 존 오프셋을 더해 절대).
function onbNextInputs() {
  const c = (typeof conns !== 'undefined' && typeof primaryZoneId !== 'undefined') ? conns.get(primaryZoneId) : null;
  onbResSweep(c);   // ★[T2499]
  const I = {
    state: onbGuessState(c, onbState, onbGreetGot), arrive: onbArrive, greet: onbGreetGot,
    nearVid: (typeof evNearVid !== 'undefined') ? evNearVid : null,
    me: (typeof myAbsPredicted !== 'undefined' && myAbsPredicted) ? { x: myAbsPredicted.x, y: myAbsPredicted.y } : null,
    off: { x: (c && c.meta && c.meta.worldOffsetX) || 0, y: (c && c.meta && c.meta.worldOffsetY) || 0 },
    anchor: (vid) => {
      const a = (typeof _evVillageAnchorAbs === 'function') ? _evVillageAnchorAbs(vid) : null;
      return a ? { x: a.x, y: a.y, name: (a.v && a.v.name) || '' } : null;
    },
    itemKo: (k) => (typeof itemKo === 'function' ? itemKo(k) : String(k)),
    // ★[T1086] 가입 형편(서버) · 손잡이와 터 값(welcome) · 짐의 나무 · 돌 · 빈터 안 제 터(받은 사유지)
    join: onbJoin,
    firstJoin: (typeof uiCfg !== 'undefined' && uiCfg && uiCfg.firstJoin) ? ((uiCfg.firstLot && uiCfg.firstLot.cost) ? Object.assign({}, uiCfg.firstJoin, { cost: uiCfg.firstLot.cost }) : uiCfg.firstJoin) : null,   // ★[T1392] 켬 — 첫 터 값 = 첫 집터 값(서버 표)
    inv: (typeof inventory !== 'undefined' && inventory) ? { wood: inventory.wood | 0, stone: inventory.stone | 0 } : null,
    myLot: onbMyLot(c, { x: (c && c.meta && c.meta.worldOffsetX) || 0, y: (c && c.meta && c.meta.worldOffsetY) || 0 },
      (typeof myAbsPredicted !== 'undefined' && myAbsPredicted) ? myAbsPredicted : null),
    // ★[T1341] 켬(온보딩 상태 `own` 칸)일 때만 — 내 개인 사유지(아무 데나) · 내 움집(터 · 완공)
    ...((onbState && onbState.own) ? {
      myClaim: onbMyClaim(c, { x: (c && c.meta && c.meta.worldOffsetX) || 0, y: (c && c.meta && c.meta.worldOffsetY) || 0 },
        (typeof myAbsPredicted !== 'undefined' && myAbsPredicted) ? myAbsPredicted : null),
      myHome: onbMyHome(c),
      // ★[T1392] 켬(welcome `uiCfg.firstLot`) — 첫 집터 아홉 칸의 가운데 · 내 움집터 · 다 지은 움집 · 단계 표
      ...((typeof uiCfg !== 'undefined' && uiCfg && uiCfg.firstLot) ? (() => {
        const _off = { x: (c && c.meta && c.meta.worldOffsetX) || 0, y: (c && c.meta && c.meta.worldOffsetY) || 0 }, _me = (typeof myAbsPredicted !== 'undefined' && myAbsPredicted) ? myAbsPredicted : null;
        return { firstLot: uiCfg.firstLot, myLot9: onbMyLot9(c, _off, _me), mySite: onbMySite(c, _off, _me), myHut: onbMyHut(c), hutFix: onbHutFixAt(c, _off, _me) };
      })() : {}) } : {}),
    // ★[T2202] 켬(welcome `uiCfg.firstLot`)이고 제 집 줄기(`own`)가 없을 때 — 가입 줄기의 「내 집 짓기」도 같은 넷을 읽는다(첫 집터 가운데 · 내 움집터 · 다 지은 움집 · 단계 표)
    ...((!(onbState && onbState.own) && typeof uiCfg !== 'undefined' && uiCfg && uiCfg.firstLot) ? (() => {
      const _off = { x: (c && c.meta && c.meta.worldOffsetX) || 0, y: (c && c.meta && c.meta.worldOffsetY) || 0 }, _me = (typeof myAbsPredicted !== 'undefined' && myAbsPredicted) ? myAbsPredicted : null;
      return { firstLot: uiCfg.firstLot, myLot9: onbMyLot9(c, _off, _me), mySite: onbMySite(c, _off, _me), myHut: onbMyHut(c), hutFix: onbHutFixAt(c, _off, _me) };
    })() : {}),
    // ★[T1120] 다음 막힘 — 도구 문 표(welcome) · 레시피 · 짐 · 손 도구(가진 것 · 든 것) · 작업대 장비 칸 · 자연물 동사 이름(전부 이미 받은 것 · 읽기만)
    toolCfg: (typeof uiCfg !== 'undefined' && uiCfg && uiCfg.nextTool) || null,
    recipes: (typeof recipes !== 'undefined' && recipes) || null,
    bag: (typeof inventory !== 'undefined' && inventory) || null,
    lotBad: (typeof lotPreview !== 'undefined' && lotPreview && typeof myAbsPredicted !== 'undefined' && myAbsPredicted && lotPreview.key === Math.floor(myAbsPredicted.x / 32) + ',' + Math.floor(myAbsPredicted.y / 32)) ? { cells: (lotPreview.cells || []).length, gate: lotPreview.gate || null, ...(lotPreview.door ? { door: true } : {}), sx: (lotPreview.cells || []).reduce((t, c) => t + (+c[0] || 0), 0), sy: (lotPreview.cells || []).reduce((t, c) => t + (+c[1] || 0), 0) } : null,   // ★[T2195] 발밑 집터 미리보기 판정(서버 `lot_preview` 그대로)
    landWalk: (L) => onbLandWalk(c, L),   // ★[T2422] 그 마을 땅 칸 · 막힌 칸
    lotKeep: () => (onbLotKeep || (onbLotKeep = {})),   // ★[T2445] 빈터에 닿았나· 모으러 가는 중인가(아래 `onbLotHeld`)
    lotSeen: () => onbLotSeen,   // ★[T2432] 빈터 둘레에서 본 나무 · 바위(아래 `onbLotSeenNote`)
    lotFits: (lot) => onbLotSpot(c, lot, I.words, true),   // ★[T2468]
    lotSpot: (lot) => onbLotSpot(c, lot, I.words),   // ★[T2422] 집터가 다 드는 가장 가까운 자리(막혔을 때만 묻는다)
    tools: (typeof toolItems !== 'undefined' && Array.isArray(toolItems)) ? toolItems : null,
    held: (typeof equipped !== 'undefined') ? equipped : null,
    slotted: (slot) => !!(typeof equipSlots !== 'undefined' && equipSlots && equipSlots[slot] && typeof equipment !== 'undefined'
      && Array.isArray(equipment) && equipment.some((e) => e && e.id === equipSlots[slot])),
    resVerb: (typeof resourceVerbs !== 'undefined' && resourceVerbs) || null,
    // ★[T2138] 불 걸음 — 건축 레시피(모닥불 값) · 불 창 표(켬만) · 내 모닥불(내가 놓은 것 중 가장 가까운 것) · 보이는 자연물 가운데 가장 가까운 것(전부 이미 받은 것 · 읽기만)
    bldRecipes: (typeof buildingRecipes !== 'undefined' && buildingRecipes) || null,
    fireCfg: (typeof uiCfg !== 'undefined' && uiCfg && uiCfg.fire) || null,
    ...onbFireIn(c),
    hutKeep: () => onbHutKeep || (onbHutKeep = {}),   // ★[T2463]
    bushAll: (types, n) => onbBushAll(c, types, n),   // ★[T2463]
    scout: () => onbScout(c, I.words),   // ★[T2499]
    resRound: (types) => onbResRound(c, types, I.words),   // ★[T2471]
    nearRes: (types, o) => onbResHold(c, types, o, I.words), resHeld: onbResHeldAt,   // ★[T2316] o.twig = 잔가지 출처를 찾을 때(철 밖 잔가지 덤불 `bsTwig` 도 셈)
    tripRes: (res, key, rank) => onbTripRes(c, res, key, rank), resBy: (res, at) => onbResBy(c, res, at), resView: (typeof window !== 'undefined' && +window.__resViewR) || 0,   // ★[T2456] 이웃에 낼 것을 모을 자리(본 자연물 읽기만)
    askNear: () => onbAskNear(c), waterBy: (vid) => onbWaterBy(c, vid),   // ★[T2474]
    nearReed: () => onbReedNear(c),   // ★[T2212] 맨손 E 가 갈대를 베는 물가 자리(본 칸 · 곧게 닿는 것 먼저)
    landWarn: () => onbLandWarn(c),   // ★[T2158] 줍기 앞 한 줄
    // ★[T2163] 몸이 급한 걸음 — 몸 상태 단계(서버가 매긴 무들 · 깎는 축) · 본 칸의 마실 물 · 음식 표(서버 `foodEffects`) · 받은 게시판의 갚을 것(전부 이미 받은 것 · 읽기만)
    bodyNeed: onbBodyNeed(),
    fed: (typeof myHunger !== 'undefined') && onbFedNote(+myHunger),   // ★[T2374 ㉡] 이 자리에서 첫 끼를 먹었나
    thirst: (typeof myThirst !== 'undefined') ? +myThirst : NaN,   // ★[T2481]
    hunger: (typeof myHunger !== 'undefined') ? +myHunger : NaN,   // ★[T2374 ㉡] 허기 수(계기 — 납품 먼저의 문)
    day: (typeof worldClock !== 'undefined' && !!worldClock && typeof darknessLevel === 'function') ? !(darknessLevel() > 0) : false,   // ★[T2358 ㉣] 해가 떠 있나(화면 어둠과 같은 자 · 어스름부터 밤으로 봄)
    winterOff: onbWinterOff(),   // ★[T2316 ②] 켬(welcome `uiCfg.berryMo`)이고 오늘 달(서버 달력 `myCalendar`)이 산딸기 철 밖 — 끔 = false
    lots: (typeof myLots !== 'undefined' && myLots) || null,   // ★[T2254] 식품 로트(서버 `Lots.viewAll` — 로트마다 신선도 단계)
    sick: onbSick(),   // ★[T2254] 배탈로 체력이 깎이는 중(서버 몸 `sick.hpPerH` > 0)
    hp: (typeof myHp === 'number') ? myHp : null, hpMax: (typeof myMaxHp === 'number') ? myMaxHp : null,   // ★[T2264] 배탈 쉬기 문턱(체력 절반)
    dryKnown: (onbSmokeAsk(c), onbDryKnown),   // ★[T2264] 서버 말리기 표(`preserve_menu` 의 `fromAny` — 말릴 수 있는 날것 전부)
    myRack: onbMyRack(c),   // ★[T2264] 본 칸의 내 건조대(내가 놓은 것 · 가장 가까운 것) — 없으면 말리기 걸음이 안 선다(짓기는 안 권함)
    water: () => onbWaterNear(c), sipping: onbSip,
    waterWas: () => onbWaterWas((typeof myAbsPredicted !== 'undefined' && myAbsPredicted) || null, 32),   // ★[T2400] 아까 마신(들은) 물가
    foodFx: (typeof foodEffects !== 'undefined' && foodEffects) || null,
    boardFood: () => onbBoardFood(),
    oreStay: onbState ? onbStayLeft({ of: onbHeard }, onbState.vid, Date.now()) : 0,   // [T1310 클라 시계] 기다린 간격만 ★[T2504] 광석 답을 더 기다릴 수 있는 ms
    heard: { day: onbHeardDay(), of: onbHeard },   // ★[T2447] 마지막 하루 마감 · 마을 부탁을 들은 날
    boards: (vid) => onbBoards[vid] || null,   // ★[T2188] 받은 게시판 줄(마을마다 · 서버 판 그대로)
    // ★[T2173] 추위 걸음 — 본 칸의 타는 모닥불 · 지붕 아래(서버 `weather.indoor`)(전부 이미 받은 것 · 읽기만)
    litFire: () => onbLitFire(c),
    seenShelter: () => onbSeenShelter(c),
    foodCut: onbFoodCut.size ? onbFoodCut : null,   // ★[T2346 ①] 낚시 길에 선 동안 건너편으로 드러난 먹을 자리
    stash: () => onbStashGet(c), stashTook: onbStashTook,   // ★[T2411] 제가 둔 성한 먹을 것(집터 바닥 · 상자)
    reach: (kind, item, vid, n, held) => (kind === ONB_REACH_NBR_ORES ? onbNbrOreGet(c, item, vid, n, held) : held ? onbReach[kind] || null : onbReachGet(c, kind, item, vid, n)),   // ★[T2262] 서버 칸 물음 답(걸어서 닿는 물 · 바위) — 이 칸에 새 답이 없으면 한 번 묻는다   // ★[T2257] 본 칸의 쉼터 집채(받은 건물 `data.shelter`) 가운데
    indoor: !!(typeof myWeather !== 'undefined' && myWeather && myWeather.indoor),
    ...onbSelfFoodInputs(c),   // ★[T2209] 제 먹을 것 마련 칸의 입력(제 집 · 낚을 물 · 요리 표 · 걸어 둔 굽기 · 마을 창 모자란 재료)
    weights: (typeof itemWeights !== 'undefined' && itemWeights) || null,   // ★[T2224 덧] 품목 kg 표(서버가 준 것 · 읽기만)
    lotFloor: (typeof uiCfg !== 'undefined' && uiCfg && uiCfg.lotFloor) || null,   // ★[T2229] 켬 — 제 집터 바닥 짐이 남음 · 절반 걸음 짐 비율(서버)
    packLot: onbPackLot(c, { x: (c && c.meta && c.meta.worldOffsetX) || 0, y: (c && c.meta && c.meta.worldOffsetY) || 0 }, (typeof myAbsPredicted !== 'undefined' && myAbsPredicted) ? myAbsPredicted : null),   // ★[T2390] 짐을 둘 제 집터
    myLotFloor: (typeof uiCfg !== 'undefined' && uiCfg && uiCfg.lotFloor) ? onbMyLotFloor(c) : null,   // ★[T2229] 본 칸의 내 집터 · 그 위 바닥 짐
    orePart: (typeof myCarry !== 'undefined' && myCarry && myCarry.orePart) || null, oreOne: (typeof myCarry !== 'undefined' && myCarry && +myCarry.oreOne) || 0,   // ★[T2407] 가려냈지만 하나가 못 된 광석 몫
    carry: (typeof myCarry !== 'undefined' && myCarry) ? { kg: +myCarry.kg || 0, cap: +myCarry.cap || 0, mv: myCarry.moveMult != null ? +myCarry.moveMult : null, rest: myCarry.rest } : null,   // ★[T2202 덧] 짐 무게 · 가벼울 때 한도 · 걸음 배수(서버 `carry` 그대로 · 읽기만)
  };
  // ★[T1204] 켬(welcome `uiCfg.nowWords`)이고 방위말 정본(`public/dir-word.js`)이 실렸을 때만 — 칸이 화살 대신 글로 방위 · 걸음을 말한다
  const NW = (typeof uiCfg !== 'undefined' && uiCfg && uiCfg.nowWords) || null;
  if (NW && typeof DirWord !== 'undefined' && DirWord && typeof DirWord.dirWord === 'function') { I.words = (dx, dy) => onbTurnWord(I.me, dx, dy); I.wordsCell = +NW.cell || 0; I.wordsNear = +NW.near || 0; }
  I.hutSaid = onbHutSaid(I.myHut);   // ★[T2365 ㉰]
  onbLotSeenNote(c, I);   // ★[T2432]
  onbHutReedNote(I);   // ★[T2435]
  I.need = I.toolCfg ? onbNeedPick(I) : null;   // ★[T1120] 안 풀린 맨 끝 막힘(풀린 것은 여기서 내려놓는다)
  I.needSoft = !!(I.need && onbNeedSoft.has(JSON.stringify(I.need)));   // ★[T2138] 그 막힘이 줍기 갈래 알림(거절 아님)에서 왔나 — 불 걸음이 서면 그 뒤로
  return I;
}
// ★[T2163] 칸에 몸 걸음이 서는 단계 = 서버 몸 상태 단계(무들 점 1 ~ 3)의 2 — 깎임(T2118 · 서버 `extremeAt` = `STAGE_AT[축][2]` = 3단계) 한 단계 앞(새 문턱 0 · 서버가 매긴 단계를 읽기만)
const ONB_BODY_STEP = 2;
const ONB_COLD_SPARE = 30;   // ★[T2497] 초 — 가까이에 놓는 모닥불이 쉼터보다 이만큼 빨라야 불을 먼저 말한다(`onbColdFire`)
const ONB_BODY_DRAIN = 3;   // ★[T2254] 서버가 체력을 깎는 무들 단계(`body.js` 깎임 = 셋째 단계 · T2118 · 새 문턱 0)
// ★[T2173] 쉼터 문 앞(서버 `shelterOf` 설 자리) → 집채 가운데까지 칸 수 — 서버 `shelterOf` 의 `by` 와 `y` 의 차(3칸 · 6×4 움집 [cy−5..cy−2])
const ONB_SHELTER_IN = 3;
// ★[T2163] 몸 상태 단계 → { thirst, hunger } (서버 무들 단계 · 0 ~ 3) — 무들 칸이 셋까지라 밀린 축도 깎는 중(T2118 `draining`)이면 3
// ★[T2264 · PM 12-14] 먹을 묶음 — 플레이어가 묶음을 골라 먹을 수 있다(서버 `eat` 의 `lotDay` · `lotK`). 칸은 그 품목의 성한(신선) 묶음 가운데
//   신선도 f 가 가장 큰 것(서버 `Lots.viewAll` 의 `stage` · `fresh` — 「신선」은 배탈 독 0 · 그 아래는 묵을수록 큼 · `sick.toxShare` T2355)을 고른다. 로트가 없는 품목은 성함(묶음 없음 = null).
function onbLotsOf(I, k) { const L = I && I.lots && I.lots[k]; return (Array.isArray(L) && L.length) ? L : null; }
function onbFreshLot(I, k) {
  const L = onbLotsOf(I, k);
  if (!L) return null;
  let b = null;
  for (const l of L) if (l && l.stage === 'fresh' && +l.n > 0 && (!b || (+l.fresh || 0) > (+b.fresh || 0))) b = l;
  return b;
}
function onbFresh(I, k) { return !onbLotsOf(I, k) || !!onbFreshLot(I, k); }
//   그 묶음의 신선도 f(서버 값 · 로트 없는 품목은 1 · 성한 묶음이 없으면 0)
function onbFreshF(I, k) { if (!onbLotsOf(I, k)) return 1; const o = onbFreshLot(I, k); return (o && o.fresh != null && isFinite(+o.fresh)) ? +o.fresh : 0; }
//   성한 묶음의 개수 합(로트 없는 품목은 가방 수 그대로)
function onbFreshN(I, k, n) { const L = onbLotsOf(I, k); if (!L) return +n || 0; let a = 0; for (const l of L) if (l && l.stage === 'fresh') a += +l.n || 0; return Math.min(+n || 0, a); }
//   그 품목에 성하지 않은(시듦 · 상함) 묶음이 있나
function onbHasBadLot(I, k) { const L = onbLotsOf(I, k); return !!(L && L.some((l) => l && l.stage && l.stage !== 'fresh')); }
// ★[T2254] 배탈 — 서버 몸 칸 `sick`(T705 · 깎는 빠르기 `hpPerH` — 문턱 θ 를 넘었을 때만 0 보다 큼) · 없으면 false
function onbSick() {
  const S = (typeof myBody !== 'undefined' && myBody && myBody.sick) || null;
  return !!(S && +S.hpPerH > 0);
}
// ★[T2264 · PM] 배탈 쉬기 걸음은 체력이 위험 문턱 밑일 때만 — 문턱 = T2118 깎임 알림의 "체력이 절반 아래"(`50-i-panel.js` `t2118OnHp` 의 `myMaxHp * 0.5` · 새 수 0)
const ONB_HP_HALF = 0.5;
function onbSickRest(I) { return !!(I && I.sick && +I.hpMax > 0 && +I.hp < +I.hpMax * ONB_HP_HALF); }
function onbWinterOff() {
  const mo = (typeof uiCfg !== 'undefined' && uiCfg && Array.isArray(uiCfg.berryMo)) ? uiCfg.berryMo : null;
  const m = (typeof myCalendar !== 'undefined' && myCalendar) ? (myCalendar.month | 0) : 0;
  return !!(mo && m >= 1 && mo.indexOf(m) < 0);
}
function onbBodyNeed() {
  const out = { thirst: 0, hunger: 0, cold: 0 };   // ★[T2173] 추위 축
  const ms = (typeof myBody !== 'undefined' && myBody && Array.isArray(myBody.moodles)) ? myBody.moodles : [];
  for (const m of ms) if (m && (m.axis === 'thirst' || m.axis === 'hunger' || m.axis === 'cold')) out[m.axis] = Math.max(out[m.axis], m.stage | 0);
  const dr = (typeof window !== 'undefined' && window.__t2118 && typeof window.__t2118.draining === 'function') ? window.__t2118.draining() : [];
  for (const a of dr || []) if (a === 'thirst' || a === 'hunger' || a === 'cold') out[a] = Math.max(out[a], 3);
  return out;
}
// ★[T2163] 받은 게시판(`boardPaneData` — 손님이 판을 연 마을 · 서버 정본 그대로)에 갚을 것이 먹을 것인 부탁이 남았으면 그 품목 · 아니면 null(판을 안 열었으면 모른다)
// ★★[T2304 ③ · PM 카드] 게시판 말은 "지금 가방에 든 것으로 채울 수 있고 삯이 먹을 것인 부탁"일 때만 — T2282 뒤 판 끈 세계 겨울 어촌1 은 채울 수 없는 부탁(금 광석 → 곡식) 말에 판 끝까지 멈춰 굶었다.
//   채울 수 있다 = 받는 품목(`give` · 없으면 `item`) 가운데 가방에 낱개 1 이상 · 서버 납품 셈(`events.js` 삯 = 내림(rewQty × 낸 수 / qty + 쌓인 끝수 `due`))으로 받는 것이 1 이상.
//   → { item, give, n(낼 수), rew, rewN, vid } | null. 순수 함수(입력 = 받은 판 · 먹을 것 표 · 가방) — 칸은 `I.boardFood()` 로 부른다.
function onbBoardFoodPick(bd, FX, bag) {
  if (!bd || !Array.isArray(bd.rows)) return null;
  let best = null;
  for (const r of bd.rows) {
    if (!r || !r.rewItem || r.rewN === 0 || !((r.remain | 0) > 0) || !(FX[r.rewItem] && Math.round(+FX[r.rewItem].hunger || 0) >= 1)) continue;
    const qty = +r.qty > 0 ? +r.qty : (r.remain | 0), gv = (Array.isArray(r.give) && r.give.length) ? r.give : [r.item];
    for (const k of gv) {
      const n = Math.min(Math.floor(+(bag || {})[k] || 0), r.remain | 0);
      if (!(n >= 1) || (r.whole && Math.ceil(n * ((r.part && r.part[k]) || 1) - (+r.slack || 0) - 1e-9) < (r.remain | 0))) continue;   // ★[T2382] `whole` = 나눠 내면 삯이 0개라 서버가 안 받는 부탁
      const u = (+r.rewQty || 0) * (r.part && r.due != null ? Math.min(r.remain | 0, n * (r.part[k] || 1)) : r.part ? Math.min(r.remain | 0, Math.max(0, Math.ceil(n * (r.part[k] || 1) - (+r.slack || 0) - 1e-9))) : n) / qty;
      const rewN = r.whole ? (r.rewN | 0) : r.due != null ? Math.max(0, Math.floor(u + r.due + 1e-4)) : Math.round(u);   // ★[T2389] `due` = 쌓인 끝수(서버가 끔이면 칸 없음 = 종전 반올림) · 먹을 것 삯은 낸 열량만큼이라 몫을 올리지 않는다   // ★[T2386] 몫이 있는 줄은 서버가 세는 수로
      if (rewN >= 1 && (!best || rewN > best.rewN)) best = { item: r.item, give: k, n, rew: r.rewItem, rewN, vid: bd.vid != null ? bd.vid : r.vid };
    }
  }
  return best;
}
function onbBoardFood() {
  const bd = (typeof boardPaneData !== 'undefined') ? boardPaneData : null;
  const FX = (typeof foodEffects !== 'undefined' && foodEffects) || {};
  const bag = (typeof inventory !== 'undefined' && inventory) || {};
  return onbBoardFoodPick(bd, FX, onbAskI({ bag, lots: (typeof myLots !== 'undefined' && myLots) || null }).bag);   // ★[T2402] 상한 것은 못 낸다
}
// ★[T2163] 본 칸 가운데 가장 가까운 마실 물 → { x, y 절대(칸 가운데), kind: 'fresh'|'stream'|'well', d } · 물 바로 옆이면 { adj: true } · 없으면 null
//   마실 물 술어 = 서버 E 물가 갈래(`tryGather` · `_waterVerb`)의 클라 거울: 물 칸(`isWaterAtAbs`)이되 바다 아님(`sfxSeaAt` = 바다 존 · 해안 물 칸 — 서버 `isSeaTileLocal`) · 개울(`isStreamAtAbs`) · 우물 발자국.
//   물 바로 옆 = 서버와 같은 네 칸(선 자리 ±32px) · 개울 칸 위. 본 칸 = 안개 `_seenChunks`(없으면 = 안개 끔 = 다 본 것).
//   찾는 둘레 = 칸 64 · 같은 칸에 서 있으면 1초 동안 다시 안 찾는다(HUD 틱 100ms).
// ★★[T2212 · PM 결정] 갈대 물가 — 풀(섬유)이 모자란 걸음에서 덤불과 함께 견주는 출처. 서버 맨손 E 가 갈대를 베는 자리만 고른다:
//   선 자리 네 칸(±32 px · 서버 `tryGather` 와 같은 칸)에 바다 아닌 큰 물(`isWaterAtAbs` — 갈대가 나는 물 · `Forage.sourceAt` ①)이 있고 바다 칸은 없고,
//   닿는 거리(48 px) 안 자연물이 그 물보다 가깝지 않은 자리(`WaterE.resFirst` 거짓 = 서버가 자연물 대신 갈대를 고르는 자리 · T2208 공용 정본) · 병(물병)을 들면 서버가 물을 담으므로 없음.
//   서버가 "갈대 군락은 다 훑었습니다"라 한 칸은 한동안 뒤로(받은 알림 글만 읽음 · 서버 바닥에서 만땅까지 `FORAGE_REFILL_MIN` 3분과 같은 3분 · 새 메시지 칸 0).
//   → { x, y, d, type: 'reed', reed: true } | { …, cut: true } | { …, land } | null — 곧게 닿고 땅 밖인 것 먼저(`onbNearRes` 와 같은 차례).
const ONB_REED_ITEM = 'fiber', ONB_REED_NOUN = '갈대 물가', ONB_REED_R = 40, ONB_REED_DRY_MS = 180000, ONB_E_RANGE = 48;
const ONB_REED_ACT = ' 키로 갈대를 베십시오(한 번에 풀 1개).';
function onbReedTxt(L, jo) { return `${L}${jo(L, '은', '는')} 물가 갈대에서도 얻습니다. 물가에 서서 `; }
const onbReedDry = new Map();   // 절대 칸 키 → 바닥 글 받은 때(클라 시계)
function onbReedNote(text) {
  if (!/갈대 군락은\(는\) 다 훑었습니다/.test(String(text || ''))) return false;
  const me = (typeof myAbsPredicted !== 'undefined' && myAbsPredicted) || null;
  if (!me) return false;
  onbReedDry.set(Math.floor(me.x / 32) + ',' + Math.floor(me.y / 32), Date.now());   // [T1310 클라 시계] 바닥 글 받은 때(3분 뒤로 미는 간격만)
  onbReedMemo = null;
  if (onbReach[ONB_REACH_REED]) onbReach[ONB_REACH_REED].cell = null;   // ★[T2467 ㉲] 서버 답도 이 자리에서 다시 묻는다 — 칸마다 한 번만 물어서, 다 벤 갈대 앞에서 "여기가 갈대 물가입니다"를 한 자리에서 48초 들었다
  return true;
}
let onbReedMemo = null;
function onbReedNear(c) {
  const W = (typeof WaterE !== 'undefined' && WaterE) || null;
  const me = (typeof myAbsPredicted !== 'undefined' && myAbsPredicted) || null;
  if (!W || !me || !c || !c.meta || typeof isWaterAtAbs !== 'function') return null;
  if (typeof inventory !== 'undefined' && inventory && (inventory.water_bottle || 0) >= 1) return null;   // 병 — 서버 `Forage.sourceAt` ⓪-c 가 물을 담는다
  const now = Date.now(), qx = Math.floor(me.x / 32), qy = Math.floor(me.y / 32);   // [T1310 클라 시계] 다시 찾는 간격 · 바닥 칸 3분만
  if (onbReedMemo && onbReedMemo.qx === qx && onbReedMemo.qy === qy && now - onbReedMemo.t < 1000) return onbReedMemo.r;
  const sea = (typeof sfxSeaAt === 'function') ? sfxSeaAt : () => false;
  const fresh = (x, y) => isWaterAtAbs(x, y) && !sea(x, y);
  const blocked = (typeof isTerrainBlockedAtAbs === 'function') ? isTerrainBlockedAtAbs : () => false;
  const ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0;
  const res = [];
  if (c.resources) for (const r of c.resources.values()) if (r && r.hp > 0) res.push([ox + r.x, oy + r.y]);
  const sc = (typeof window !== 'undefined' && window._seenChunks) || null;
  const seen = (ax, ay) => { if (!sc) return true; const ch = sc.get((ax >> 4) + '_' + (ay >> 4)); return !!(ch && ch.has(ax * 65536 + ay)); };
  const myVid = (typeof onbJoin !== 'undefined' && onbJoin && onbJoin.member) ? onbJoin.member.vid : null;
  const clear = (x, y, d) => { for (let s = 32; s < d - 32; s += 32) if (blocked(me.x + (x - me.x) * s / d, me.y + (y - me.y) * s / d)) return false; return true; };
  const rank = (t) => (t.land ? 2 : t.cut ? 1 : 0);
  let best = null;
  for (let k = 0; k <= ONB_REED_R; k++) {
    if (best && !best.cut && !best.land && k * 32 - 32 > best.d) break;   // 더 먼 고리는 지금 것보다 멂
    for (let dy = -k; dy <= k; dy++) for (let dx = -k; dx <= k; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== k) continue;
      const ax = qx + dx, ay = qy + dy;
      if (!seen(ax, ay)) continue;
      const x = ax * 32 + 16, y = ay * 32 + 16;
      if (isWaterAtAbs(x, y)) continue;
      if (!W.OFFS.some(([ex, ey]) => fresh(x + ex, y + ey)) || W.OFFS.some(([ex, ey]) => sea(x + ex, y + ey))) continue;
      if (blocked(x, y)) continue;   // ★[T2331] 바위 술어(첫 조회가 비쌈)는 물가 칸에서만 — 종전은 둘레 6,561칸을 다 물어 산 곁 첫 번이 70 ~ 150 ms · 거르는 조건은 같음(차례만)
      const dry = onbReedDry.get(ax + ',' + ay);
      if (dry != null && now - dry < ONB_REED_DRY_MS) continue;
      const dW = W.waterDist(x, y, isWaterAtAbs, 32);
      let dR = null; for (const [rx, ry] of res) { const q = Math.hypot(rx - x, ry - y); if (q < ONB_E_RANGE && (dR == null || q < dR)) dR = q; }
      if (W.resFirst(dR, dW)) continue;   // 서버는 여기서 자연물을 캔다
      const d = Math.hypot(x - me.x, y - me.y);
      const t = { x, y, d, type: 'reed', reed: true };
      if (!clear(x, y, d)) t.cut = true;
      const L = onbLandAt(c, x, y, myVid); if (L) t.land = L;
      if (!best || rank(t) < rank(best) || (rank(t) === rank(best) && d < best.d)) best = t;
    }
  }
  onbReedMemo = { qx, qy, t: now, r: best };
  return best;
}
// ★★[T2400 ①] 아는 물가 — 실제로 마신 자리(서버 알림 「물을 마셨습니다(갈증 +n)」이 온 때 선 자리)와 서버가 걸어서 닿는다고 답한 물. 이름 청크(16칸 · 안개 `_seenChunks` 와 같은 칸)마다 하나.
//     둘레에 본 물도 서버 답(155걸음)도 없을 때 칸이 그 쪽 · 걸음을 말한다(광맥 `onbVeinWas` · 나무 · 낚던 물가와 같은 결). 본 적도 들은 적도 없는 물은 안 적힌다.
const onbWaters = new Map();
function onbWaterNote(x, y, drank) {
  const k = (Math.floor(x / 32) >> 4) + '_' + (Math.floor(y / 32) >> 4), o = onbWaters.get(k);
  if (!o || drank || !o.drank) onbWaters.set(k, { x, y, drank: !!drank });
}
function onbDrinkNote(text) {
  const me = (typeof myAbsPredicted !== 'undefined' && myAbsPredicted) || null;
  if (me && /물을 마셨습니다\(갈증 \+/.test(String(text || ''))) onbWaterNote(me.x, me.y, true);
}
//   가장 가까운 아는 물가(둘 다 걸어서 닿는 것을 안다). 그 자리에 와서도 물이 없으면(한 칸 안) 잊는다
function onbWaterWas(me, cell) {
  if (!me) return null;
  let b = null, bd = Infinity;
  for (const [k, w] of onbWaters) {
    const d = Math.hypot(w.x - me.x, w.y - me.y);
    if (d <= cell) { onbWaters.delete(k); continue; }
    if (d < bd) { b = w; bd = d; }
  }
  return b;
}
// ★★[T2400 ①] 마시던 중 — 물가에서 「물 마시기」 칸이 섰으면 목마름 무들(서버 1단계)이 다 가실 때까지 그 칸을 둔다. 물가를 떠나거나 더 급한 칸이 서면 내린다. 새 문턱 0.
//     뿌리(판 1): 한 번 마시면 +30 이라 2단계 바로 위에서 칸이 물러나, 200걸음 밖 개울을 5분마다 다시 다녀왔다(헤맴이 없어져도 한 번에 150초).
let onbSip = false;
function onbSipNote(p) { onbSip = !!(p && p.sip); }
let onbWaterMemo = null;
const ONB_WATER_R = 64;
function onbWaterNear(c) {
  const me = (typeof myAbsPredicted !== 'undefined' && myAbsPredicted) || null;
  if (!me || !c || !c.meta) return null;
  const now = Date.now(), qx = Math.floor(me.x / 32), qy = Math.floor(me.y / 32);   // [T1310 클라 시계] 다시 찾는 간격만
  if (onbWaterMemo && onbWaterMemo.qx === qx && onbWaterMemo.qy === qy && now - onbWaterMemo.t < 1000) return onbWaterMemo.r;
  const water = (typeof isWaterAtAbs === 'function') ? isWaterAtAbs : () => false;
  const sea = (typeof sfxSeaAt === 'function') ? sfxSeaAt : () => false;
  const stream = (typeof isStreamAtAbs === 'function') ? isStreamAtAbs : () => false;
  const ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0;
  const wells = [];
  if (c.buildings) for (const b of c.buildings.values()) if (b && b.type === 'well' && b.data && b.data.x0 != null) for (let i = 0; i < 4; i++) wells.push([Math.floor((ox + (b.data.x0 + (i & 1)) * 32) / 32), Math.floor((oy + (b.data.y0 + (i >> 1)) * 32) / 32)]);
  const isWell = (ax, ay) => wells.some((w) => w[0] === ax && w[1] === ay);
  const kindAt = (x, y) => {   // 절대 px → 마실 물 종류 | null
    const ax = Math.floor(x / 32), ay = Math.floor(y / 32);
    if (isWell(ax, ay)) return 'well';
    if (stream(x, y)) return 'stream';
    if (water(x, y) && !sea(x, y)) return 'fresh';
    return null;
  };
  let r = null;
  const NB = [[32, 0], [-32, 0], [0, 32], [0, -32]], adj = NB.some(([dx, dy]) => kindAt(me.x + dx, me.y + dy)) || stream(me.x, me.y);
  if (adj) {
    //   ★★[T2399 덧 · PM] e = 목마름 1단계에서도 [E]가 마시나 — 서버 `tryGather` 물가 갈래의 거울(네 이웃을 이 차례로 봐서 처음 만난 물이 바다가 아님). 발밑 개울은 2단계의 `_t2181NeedFirst` 만 본다.
    //     뿌리(T2399 봄 판): 개울 칸 위에서 「마실 수 있습니다」가 23분 서고 [E] 250번에 다섯 번만 마심. step = 그런 자리인 옆 칸의 한가운데(마른 칸 먼저).
    const hit = (x, y) => { for (const [dx, dy] of NB) { if (kindAt(x + dx, y + dy)) return true; if (water(x + dx, y + dy)) return false; } return false; };
    r = { adj: true, e: hit(me.x, me.y) };
    if (!r.e) {
      const open = (x, y) => !(typeof isTerrainBlockedAtAbs === 'function' && isTerrainBlockedAtAbs(x, y));
      const st = NB.map(([dx, dy]) => ({ x: qx * 32 + 16 + dx, y: qy * 32 + 16 + dy })).filter((q) => open(q.x, q.y) && hit(q.x, q.y));
      r.step = st.find((q) => !kindAt(q.x, q.y)) || st[0] || null;
    }
  }
  else {
    const sc = (typeof window !== 'undefined' && window._seenChunks) || null;
    const seen = (ax, ay) => { if (!sc) return true; const ch = sc.get((ax >> 4) + '_' + (ay >> 4)); return !!(ch && ch.has(ax * 65536 + ay)); };
    let bd = Infinity;
    for (let k = 1; k <= ONB_WATER_R && k * 32 - 32 < bd; k++) {   // 고리 k(체비셰프) — 더 먼 고리가 지금 가장 가까운 것보다 멀면 멈춘다
      for (let dy = -k; dy <= k; dy++) for (let dx = -k; dx <= k; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== k) continue;
        const ax = qx + dx, ay = qy + dy;
        if (!seen(ax, ay)) continue;
        const x = ax * 32 + 16, y = ay * 32 + 16, d = Math.hypot(x - me.x, y - me.y);
        if (d >= bd) continue;
        const kd = kindAt(x, y);
        if (kd) { bd = d; r = { x, y, kind: kd, d }; }
      }
    }
  }
  if (r && !r.adj && typeof isTerrainBlockedAtAbs === 'function') for (let s = 32; s < r.d - 32; s += 32) {   // ★[T2365 덧] 곧게 걸어 닿나(`onbReedNear` 와 같은 한 칸씩 · 물 칸은 마실 물이라 막힘이 아님)
    const x = me.x + (r.x - me.x) * s / r.d, y = me.y + (r.y - me.y) * s / r.d;
    if (isTerrainBlockedAtAbs(x, y) && !kindAt(x, y)) { r.cut = true; break; }
  }
  onbWaterMemo = { qx, qy, t: now, r };
  return r;
}
// ★[T2163 덧] 칸이 없는 손님(온보딩 뒤 · 칸 끔)의 남의 땅 줍기 앞 알림 — `onbLandWarn` 과 같은 글 · 알림 줄(`showNotice`) · 마을마다 게임 하루 한 번
//   (서버 원한 알림 "한 날 한 번" 꼴 · 내가 든 마을 · 안 본 칸은 `onbLandWarn` 이 이미 null). 고르는 것은 순수 — `memo`(vid → 날) · 경고 · 날 → 낼 글 | null.
const onbLandSaid = new Map();
function onbLandNoticePick(memo, w, day) {
  if (!w || w.vid == null) return null;
  if (memo.get(w.vid) === day) return null;
  memo.set(w.vid, day);
  return w.text;
}
function onbLandNotice() {
  const c = (typeof conns !== 'undefined' && typeof primaryZoneId !== 'undefined') ? conns.get(primaryZoneId) : null;
  const t = onbLandNoticePick(onbLandSaid, onbLandWarn(c), (typeof window !== 'undefined' && window.__evGameDay) | 0);
  if (t && typeof showNotice === 'function') { showNotice(t, 6000); window.__t2163LandN = (window.__t2163LandN | 0) + 1; }
  return t;
}
// ★[T2138] 시작 마을을 안 고르고 들어온 손님(온보딩 상태 `vid` 없음 · 스폰은 종전 그대로) — 칸이 서게 "집"을 클라에서 고른다:
//   촌장이 인사한 마을(`greet.vid`) · 아니면 선 자리에서 가장 가까운 마을(받은 마을 표 `simVillages` 의 가운데). 서버 상태는 안 바꾼다(보이는 칸만).
//   ⚠추천 마을로 보내는 길(#onbAny · `start_vid`)은 스폰 · 시작 배고픔이 바뀐다(e2e 일흔둘이 고르지 않고 들어간다) — 그래서 칸만 세운다.
function onbGuessState(c, st, greet) {
  if (!st || st.vid != null) return st;
  let vid = (greet && greet.vid != null) ? greet.vid : null;
  if (vid == null) {
    const me = (typeof myAbsPredicted !== 'undefined' && myAbsPredicted) || null;
    if (!me || !c || !Array.isArray(c.simVillages)) return st;
    const ox = (c.meta && c.meta.worldOffsetX) || 0, oy = (c.meta && c.meta.worldOffsetY) || 0;
    const cs = (typeof CL_BUILDING_SIZE !== 'undefined' && CL_BUILDING_SIZE > 0) ? CL_BUILDING_SIZE : 0;
    if (!(cs > 0)) return st;
    let bd = Infinity;
    for (const v of c.simVillages) { if (!v) continue; const d = Math.hypot(ox + v.cx * cs - me.x, oy + v.cy * cs - me.y); if (d < bd) { bd = d; vid = v.id; } }
  }
  return vid == null ? st : Object.assign({}, st, { vid, guessed: true });
}
// ★[T2138] 내 모닥불(내가 놓은 것 · 가장 가까운 것) → { x, y 절대, lit, hrs } | null — 불 창 칸(`data.fire`)은 켬 판에만 있다
function onbMyFire(c) {
  if (!c || !c.buildings || !c.meta) return null;
  const who = (typeof myPlayerId !== 'undefined' && myPlayerId) || (typeof myUsername !== 'undefined' && myUsername) || null;
  if (!who) return null;
  const ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0;
  const me = (typeof myAbsPredicted !== 'undefined' && myAbsPredicted) || null;
  let best = null, bd = Infinity, bid = null;
  for (const [id, b] of c.buildings) {
    if (!b || b.type !== 'campfire' || (((b.data && b.data.owner) || b.ownerId) !== who)) continue;
    const x = ox + b.x, y = oy + b.y, d = me ? Math.hypot(x - me.x, y - me.y) : 0;
    if (d < bd) { bd = d; bid = b.id != null ? b.id : id; const f = (b.data && b.data.fire) || null; best = { x, y, lit: f ? f.lit !== false : true, hrs: f ? (+f.hrs || 0) : null }; }
  }
  if (best) onbFireSeen = { id: bid, who, x: best.x, y: best.y };   // ★[T2440]
  return best;
}
// ★★[T2440 2026-12-29 · PM 카드] 제 모닥불도 기억한다(제 집 `onbHomeSeen` T2240 · 화덕 `onbCookWas` T2429 와 같은 꼴).
//   뿌리: 서버는 내 덩이(32칸)에서 두 덩이 안의 건물만 보내 준다. 불에서 세 덩이째 금을 넘으면 제 불이 목록에서 빠져 칸이 「모닥불에 나무 3개」를 다시 시키고,
//     그 나무가 금 안쪽이라 돌아서면 불이 다시 보여 「마을 창 열기」 · 「물가로 가기」 로 뒤집혔다(봄 광산4 새 손님 60분 판 셋 = 여든두 번 · 길면 9분 · 보고/T2440).
//   잊는 때: 서버가 헐었다고 알림(`onbHomeGone`) · 그 자리 40걸음 안인데 안 보임(위 둘과 같은 수).
let onbFireSeen = null;   // 이 판에서 본 제 모닥불 { id, who, x, y 절대 }
const ONB_FIRE_BACK = 1280;   // 40걸음(px)
function onbFireIn(c) { const F = onbMyFire(c); return { myFire: F, fireWas: F ? null : onbFireWas() }; }
function onbFireWas() {   // 안 보일 때만 부른다
  const M = onbFireSeen, me = (typeof myAbsPredicted !== 'undefined' && myAbsPredicted) || null;
  if (!M || !me) return null;
  const who = (typeof myPlayerId !== 'undefined' && myPlayerId) || (typeof myUsername !== 'undefined' && myUsername) || null;
  if (M.who !== who || Math.hypot(M.x - me.x, M.y - me.y) <= ONB_FIRE_BACK) { onbFireSeen = null; return null; }
  return { x: M.x, y: M.y, lit: true, hrs: null, was: true };
}
// 불을 새로 피울지 가르는 데만 쓴다(굽는 불 고르기는 종전 `I.myFire` · 서버 답). 추운 손님(추위 무들)은 종전대로 — 먼 불로 돌려세우지 않는다.
//   불 창을 켠 판(`fireCfg` · 불이 꺼진다)도 종전대로 — 안 보이는 불이 아직 타는지 모른다.
function onbFireKnown(I) {
  if (I.myFire) return I.myFire;
  return (I.fireWas && !I.fireCfg && !((((I.bodyNeed) || {}).cold | 0) >= 1)) ? I.fireWas : null;
}
// ★[T2173] 본 칸(안개 `_seenChunks` · 없으면 다 본 것)의 타는 모닥불(땅 층) 가운데 가장 가까운 것 → { x, y 절대, d } | null
//   타는가 = 불 창 칸 `data.fire.lit`(T1565 켬) · 칸이 없으면 타는 불(T1565 끔 = 늘 탐 — 그림 `_t1630FireTgt` 과 같은 뜻). 남의 불도 곁에 서면 따뜻하다(서버 `isNearCampfire` 는 임자를 안 본다).
function onbLitFire(c) {
  if (!c || !c.buildings || !c.meta) return null;
  const me = (typeof myAbsPredicted !== 'undefined' && myAbsPredicted) || null;
  if (!me) return null;
  const ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0;
  const sc = (typeof window !== 'undefined' && window._seenChunks) || null;
  const cs = (typeof CL_BUILDING_SIZE !== 'undefined' && CL_BUILDING_SIZE > 0) ? CL_BUILDING_SIZE : 32;
  const seen = (x, y) => { if (!sc) return true; const ax = Math.floor(x / cs), ay = Math.floor(y / cs), ch = sc.get((ax >> 4) + '_' + (ay >> 4)); return !!(ch && ch.has(ax * 65536 + ay)); };
  let best = null;
  for (const b of c.buildings.values()) {
    if (!b || b.type !== 'campfire' || (b.floor | 0) !== 0) continue;
    const f = b.data && b.data.fire;
    if (f && f.lit === false) continue;
    const x = ox + b.x, y = oy + b.y;
    if (!seen(x, y)) continue;
    const d = Math.hypot(x - me.x, y - me.y);
    if (!best || d < best.d) best = { x, y, d };
  }
  return best;
}
// ★[T2257] 본 칸(안개 `_seenChunks`)의 쉼터 집채 → { x, y 절대(집채 가운데 · 지붕 아래), d } | null — 받은 건물 가운데 쉼터 지붕 선언(`data.shelter` · T136 · T1093)이 있는 땅층 칸.
//   가장 가까운 칸 하나를 잡고 그 둘레 `ONB_SHELTER_SPAN` 칸 안의 쉼터 칸 테두리 가운데를 집채 가운데로 삼는다(6×4 움집 · 새 짐 0 · 서버 값 그대로).
const ONB_SHELTER_SPAN = 6;
function onbSeenShelter(c) {
  if (!c || !c.buildings || !c.meta) return null;
  const me = (typeof myAbsPredicted !== 'undefined' && myAbsPredicted) || null;
  if (!me) return null;
  const ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0;
  const sc = (typeof window !== 'undefined' && window._seenChunks) || null;
  const cs = (typeof CL_BUILDING_SIZE !== 'undefined' && CL_BUILDING_SIZE > 0) ? CL_BUILDING_SIZE : 32;
  const seen = (x, y) => { if (!sc) return true; const ax = Math.floor(x / cs), ay = Math.floor(y / cs), ch = sc.get((ax >> 4) + '_' + (ay >> 4)); return !!(ch && ch.has(ax * 65536 + ay)); };
  const parts = [];
  let best = null;
  for (const b of c.buildings.values()) {
    if (!b || !b.data || !b.data.shelter || (b.floor | 0) !== 0) continue;
    const x = ox + b.x, y = oy + b.y;
    if (!seen(x, y)) continue;
    parts.push({ x, y });
    const d = Math.hypot(x - me.x, y - me.y);
    if (!best || d < best.d) best = { x, y, d };
  }
  if (!best) return null;
  const span = ONB_SHELTER_SPAN * cs;
  let x0 = best.x, x1 = best.x, y0 = best.y, y1 = best.y;
  for (const p of parts) if (Math.abs(p.x - best.x) <= span && Math.abs(p.y - best.y) <= span) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
  const x = (x0 + x1) / 2, y = (y0 + y1) / 2;
  return { x, y, d: Math.hypot(x - me.x, y - me.y) };
}
// ★[T2138] 보이는 자연물(클라가 받은 개체 · 캘 것이 남은 것) 가운데 그 종류로 가장 가까운 것 → { x, y 절대, type, d, cut? } | null
//   곧게 걸어 닿는 것(선 자리 → 그 개체 곁까지 한 칸씩 — 걸음 예측과 같은 술어 `isTerrainBlockedAtAbs` · 물 · 바위 · 도랑)을 먼저 — 다 막혔으면 가장 가까운 것에 `cut`(물 건너)
//   ⚠T2138 판 2: 농촌22 에서 가장 가까운 바위가 물 건너라 손님이 10분을 물가에서 맴돌았다(칸이 못 닿는 곳을 가리킴).
// ★[T2158] 마을 땅 칸 — 서버가 보낸 땅 테두리(T1063 · welcome `simVillages[].b` · 땅이 바뀐 날 `bnd` = 지금 `_terrSet` 의 테두리 칸 [dx,dy,mask])에서
//   줄 묶음을 만든다: 한 줄(dy)에서 서쪽이 비어 있는 칸(mask 8)이 땅 줄의 시작 · 동쪽이 비어 있는 칸(mask 2)이 끝 — 차례로 짝지으면 그 줄의 땅 칸 전부(구멍 포함 · 새 짐 0).
//   테두리 배열이 바뀌면(땅이 넓어진 날 `v.b = msg.bnd[id]` 새 배열) 다시 만든다(WeakMap 열쇠 = 그 배열).
const onbLandRuns = new WeakMap();
function onbLandRows(v) {
  const b = v && v.b;
  if (!Array.isArray(b) || !b.length) return null;
  let R = onbLandRuns.get(b);
  if (R) return R;
  const S = new Map(), E = new Map();
  for (let i = 0; i + 2 < b.length; i += 3) {
    const dx = b[i], dy = b[i + 1], m = b[i + 2];
    if (m & 8) { if (!S.has(dy)) S.set(dy, []); S.get(dy).push(dx); }
    if (m & 2) { if (!E.has(dy)) E.set(dy, []); E.get(dy).push(dx); }
  }
  R = new Map();
  for (const [dy, s] of S) {
    const e = E.get(dy) || [];
    s.sort((p, q) => p - q); e.sort((p, q) => p - q);
    const r = []; for (let i = 0; i < s.length && i < e.length; i++) r.push(s[i], e[i]);
    R.set(dy, r);
  }
  onbLandRuns.set(b, R);
  return R;
}
// 절대 자리(x, y px) → 그 칸을 땅으로 가진 마을 { x, y 마을 가운데 절대, vid, name } | null — `skipVid`(내가 든 마을)는 안 본다.
//   ★안개: 안 가 본 칸은 땅을 말하지 않는다(영토 띠 그림과 같은 문 `_seenChunks` — 렌더 `_seenCell1` 과 같은 열쇠).
//   테두리가 없는 마을(구DB `approx`)은 종전 원(`tr`)으로.
function onbLandAt(c, x, y, skipVid) {
  if (!c || !c.meta || !Array.isArray(c.simVillages)) return null;
  const cell = (typeof CL_BUILDING_SIZE !== 'undefined' && CL_BUILDING_SIZE > 0) ? CL_BUILDING_SIZE : 0;
  if (!(cell > 0)) return null;
  const ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0;
  const cx = Math.floor((x - ox) / cell), cy = Math.floor((y - oy) / cell);
  const sc = (typeof window !== 'undefined' && window._seenChunks) || null;
  //   덤불 · 나무 · 바위는 제 칸의 시야를 가려(안개 부채꼴이 그 칸 앞에서 멈춘다) 제 칸이 '본 칸'이 안 될 때가 많다 — 그 칸과 둘레 여덟 칸 가운데 하나라도 봤으면 본 것으로 친다
  //   (T2158 판 어촌1: 덤불 제 칸만 보면 땅을 못 읽어 칸이 땅 안 덤불을 가리켰다 · 구조물 안개 문 "발자국 둘레"와 같은 꼴).
  if (sc) {
    const ax = Math.floor(x / cell), ay = Math.floor(y / cell);
    let seen = false;
    for (let ddy = -1; ddy <= 1 && !seen; ddy++) for (let ddx = -1; ddx <= 1 && !seen; ddx++) { const qx = ax + ddx, qy = ay + ddy, ch = sc.get((qx >> 4) + '_' + (qy >> 4)); if (ch && ch.has(qx * 65536 + qy)) seen = true; }
    if (!seen) return null;
  }
  for (const v of c.simVillages) {
    if (!v || v.id === skipVid) continue;
    const R = onbLandRows(v);
    let inside = false;
    if (R) { const r = R.get(cy - v.cy); if (r) for (let i = 0; i < r.length; i += 2) if (cx - v.cx >= r[i] && cx - v.cx <= r[i + 1]) { inside = true; break; } }
    else if (v.tr > 0) inside = Math.hypot(x - (ox + (v.cx + 1 / 2) * cell), y - (oy + (v.cy + 1 / 2) * cell)) <= v.tr;
    if (inside) return { x: ox + (v.cx + 1 / 2) * cell, y: oy + (v.cy + 1 / 2) * cell, vid: v.id, name: v.name };
  }
  return null;
}
// ★[T2158] 줍기 앞 한 줄 — 선 자리에서 [E] 가 닿는 자연물(서버 줍기 거리 48px 안 가장 가까운 것 · 서버 `gather` 가 고르는 그것)이 남의 마을 땅 안이면
//   "○○ 마을 땅입니다 — ○○ 사람이 보면 당신을 미워합니다."(낱말 = 서버 원한 알림 "○○이(가) 당신을 미워합니다") · 막지는 않는다.
const ONB_GATHER_PX = 48;   // 서버 `GATHER_RANGE`(zone.js) 와 같은 수
function onbLandWarn(c) {
  if (!c || !c.resources || !c.meta) return null;
  const me = (typeof myAbsPredicted !== 'undefined' && myAbsPredicted) || null;
  if (!me) return null;
  const ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0;
  let best = null, bd = ONB_GATHER_PX;
  const aim = onbAimNow(); if (aim && aim.pick) return null;   // ★[T2463] 땅에서 자갈을 줍는 것은 서버가 원한을 안 묻는다(`tryForage`)
  if (aim) { best = c.resources.get(aim.id); bd = 0; }   // ★[T2460] 칸이 가리킨 것이 닿으면 [E] 는 그것을 집는다
  for (const r of c.resources.values()) {
    if (!r || !(r.hp > 0) || (r.bsOff && !r.bsTwig) || (r.wsOff && r.type !== 'beehive')) continue;   // ★[T2316] 철 밖이어도 잔가지를 주는 덤불(`bsTwig` · 서버 `T2316_WINTER_TWIG` 켬만)은 E 가 닿는다   // ★[T2261] 철 밖 덤불(`bsOff`)은 서버가 땅 문 앞에서 거절한다 · ★[T2234] 안 보이는 철 밖 군락은 E 가 안 고른다(서버 `_t2208Pick` 와 같은 가름)
    const d = Math.hypot(ox + r.x - me.x, oy + r.y - me.y);
    if (d < bd) { bd = d; best = r; }
  }
  if (!best) return null;
  const myVid = (typeof onbJoin !== 'undefined' && onbJoin && onbJoin.member) ? onbJoin.member.vid : null;
  const L = onbLandAt(c, ox + best.x, oy + best.y, myVid);
  if (!L) return null;
  const n = String(L.name || '마을');
  return { vid: L.vid, name: n, type: best.type, text: `${n} 마을 땅입니다 — ${n} 사람이 보면 당신을 미워합니다.` };
}
// ★★[T2460 2026-12-30 · PM 카드] 칸이 가리키는 자연물 = [E] 가 집는 자연물 ══════════════════════════════════════════════
//   뿌리(보고/T2454 5절 · 여름 임업1): [E] 는 "이것"을 안 실어 보냈고, 그러면 서버(`_t2208Pick`)는 닿는 것 가운데 가장 가까운 것을 고른다. 도끼를 들면 나무도 그 안에 들어
//     "풀은 덤불 곁에서 [E]"를 따라 누른 손이 덤불(30 px)보다 가까운 나무를 벴다(나무 22개 · 66 kg).
//   고침: 칸의 목표가 자연물이고 손이 닿으면 그 개체를 지목해 보낸다(서버가 이미 받는 `gather{resId}` · T90 — 우클릭 메뉴와 같은 길). 칸이 자연물을 안 가리키거나 손이 안 닿으면 종전 그대로(지목 없음).
//   도구 문에 걸린 자연물은 손에 맞는 도구를 들었을 때만. ★[T2463] 맨손 줍기(바위 곁 자갈)는 그 바위가 아니라 줍기를 지목한다(`gather{pick}` · 칸의 `pickAim`).
let onbAim = null;     // 마지막으로 그린 칸이 가리킨 자연물 { id, type, x, y }(절대 px) — 닿는지는 누를 때 본다
let onbEHold = null;   // [E] 를 쥔 동안 지목해서 캐던 것 { id, type }
function onbResOpen(I, type) {   // 지금 손으로 그 자연물을 캘 수 있나(welcome `nextTool` 의 도구 문 표 — 서버 `_t1065ResGate` 와 같은 뜻)
  const T = (I && I.toolCfg) || {}, g = Object.values(T.via || {}).find((r) => r && r.res === type), v = g ? (T.verbs || {})[g.verb] : null;
  return !v || onbToolHas(I, v.ok || [], true) || !!(v.slot && I.slotted && I.slotted(v.slot));
}
function onbAimPick(p, I) {   // 칸 하나 → 그 칸이 [E] 로 캐라는 자연물 | null
  if (!p || !p.target || p.veinStep || p.body === 'thirst' || !Array.isArray(p.guide) || !p.guide.some((x) => x && x.k === 'E')) return null;
  const c = (typeof conns !== 'undefined' && typeof primaryZoneId !== 'undefined') ? conns.get(primaryZoneId) : null;
  if (!c || !c.resources || !c.meta) return null;
  const ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0;
  if (p.pickAim) return { pick: p.pickAim.item, type: p.pickAim.res, r: p.pickAim.r, x: p.target.x, y: p.target.y };   // ★[T2463] 돌괭이를 들었어도 바위를 캐지 않고 줍는다
  let best = null, bd = 1;   // 목표는 그 개체의 자리 그대로다(`onbNearRes`)
  for (const [id, r] of c.resources) {
    if (!r || !(r.hp > 0)) continue;
    const d = Math.hypot(ox + r.x - p.target.x, oy + r.y - p.target.y);
    if (d < bd) { bd = d; best = { id, type: r.type, x: ox + r.x, y: oy + r.y }; }
  }
  return best && onbResOpen(I, best.type) ? best : null;
}
function onbReachRes(ok, R) {   // R = 닿는 px(없으면 캐는 거리)
    // 손이 닿는 자연물 가운데 가장 가까운 것 { id, type, x, y, d } | null — 철 밖이라 [E] 가 안 집는 것은 뺀다(서버 `_t2208Pick` 과 같은 가름)
  const c = (typeof conns !== 'undefined' && typeof primaryZoneId !== 'undefined') ? conns.get(primaryZoneId) : null, me = (typeof myAbsPredicted !== 'undefined' && myAbsPredicted) || null;
  if (!c || !c.resources || !c.meta || !me) return null;
  const ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0;
  let best = null, bd = R || ONB_GATHER_PX;
  for (const [id, r] of c.resources) {
    if (!r || !(r.hp > 0) || (r.bsOff && !r.bsTwig) || (r.wsOff && r.type !== 'beehive')) continue;
    const d = Math.hypot(ox + r.x - me.x, oy + r.y - me.y);
    if (d < bd && ok(id, r)) { bd = d; best = { id, type: r.type, x: ox + r.x, y: oy + r.y, d }; }
  }
  return best;
}
function onbAimNow() {
  const A = onbAim; if (!A) return null;
  if (!A.pick) return onbReachRes((id) => id === A.id);
  const q = onbReachRes((id, r) => r.type === A.type && Math.hypot(((conns.get(primaryZoneId).meta || {}).worldOffsetX || 0) + r.x - A.x, ((conns.get(primaryZoneId).meta || {}).worldOffsetY || 0) + r.y - A.y) < 1, A.r);   // 칸이 가리킨 그 바위
  return q && Object.assign(q, { pick: A.pick, r: A.r });
}
//   [E] 를 새로 누름 → 지목할 것 { id, type, d } | null. 그새 없어진 덤불을 가리키던 칸이면 다음 것을 보게 한 번 새로 그린다.
function onbEStart() {
  onbEHold = null;
  try { onbNextRender(); } catch (e) { window.__onbNextErr = String(e && e.message || e); }
  return onbAimNow();
}
//   쥐고 있는 동안 1초마다 → 지목할 id | { pick } 줍기 지목(★[T2463]) | undefined(지목 없음 = 종전) | null(이번 타는 보내지 않는다).
//   지목해서 캐던 것이 없어지면 같은 종류로만 잇는다 — 안 그러면 덤불을 다 거둔 다음 타가 곁의 나무로 간다. 나무를 베러 누른 손은 다시 누르면 된다.
function onbENext() {
  const a = onbAimNow();
  if (a) { onbEHold = { id: a.id, type: a.type, pick: a.pick, r: a.r }; return a.pick ? { pick: a.pick } : a.id; }
  if (!onbEHold) return undefined;
  if (onbEHold.pick) return onbReachRes((id, r) => r.type === onbEHold.type, onbEHold.r) ? { pick: onbEHold.pick } : null;   // 다 주워 칸이 넘어가도 쥔 손은 줍던 것만
  const h = onbEHold, n = onbReachRes((id) => id === h.id) || onbReachRes((id, r) => r.type === h.type);
  return n ? n.id : null;
}
//   지목 → 보낼 쪽지. 줍기 지목을 모르는 서버는 `pick` 을 안 읽는다(종전 [E]).
function onbEMsg(id) { return id == null ? { type: 'gather' } : id.pick ? { type: 'gather', pick: id.pick } : { type: 'gather', resId: id }; }
//   "바로 앞"(열 걸음 안)이라 했지만 아직 손이 안 닿고, 지금 누르면 곁의 다른 것에 손이 가는 자리 — 그렇게 말한다(막지는 않는다)
function onbAimNote(p, I) {
  const A = onbAim, me = I && I.me;
  if (!A || !me || !p || !p.where || p.where.dir || onbAimNow()) return '';
  const n = onbReachRes((id, r) => onbResOpen(I, r.type));
  if (!n || n.type === A.type) return '';
  const jo = (w, a, b) => (typeof vvJosa === 'function' ? vvJosa(w, a, b) : a), L = p.noun || onbResKo(I, A.type);
  return `${L}${jo(L, '은', '는')} 아직 손이 닿지 않습니다. 지금 누르면 곁의 ${onbResKo(I, n.type)}에 손이 갑니다.`;
}
const ONB_TWIG_RES = { twig: true };
// ★★[T2422 2026-12-27 · PM 카드] 집터가 드는 자리 — 빈터 안에서 가운데 칸 둘레 아홉 칸이 다 비고(`bad`) 다 빈터 안(칸 한가운데가 `lot.r` 안 — 서버 `vacantLotAllows` 와 같은 자)인 가까운 칸.
//   답 = 여덟 쪽 낱말 하나로 곧게 걸어(`wall` — 물 · 바위 · 도랑) 닿는 자리 { x, y, steps } · 안 닿으면 돌아가는 길의 첫 토막 { …, far: 모두 몇 걸음 } · 빈터 밖에서 가운데로 곧게 가도 들면 { straight }(종전 글) · 드는 자리가 없으면 null.
function onbLotSpotPick(me, lot, cell, bad, wall, words, sig, shut) {   // ★[T2438] shut(x, y) = 그 칸을 가운데로 잡으면 움집 문 앞이 막힘(없으면 종전)
  const F = Math.floor, n = Math.ceil(lot.r / cell), lx = F(lot.x / cell), ly = F(lot.y / cell), mid = (t) => t * cell + cell / 2, M = new Map(), FT = new Map(), A = new Map();
  const free = (x, y) => { const k = x + ',' + y; if (!M.has(k)) M.set(k, Math.hypot(mid(x) - lot.x, mid(y) - lot.y) <= lot.r && !bad(x, y)); return M.get(k); };
  const nine = (f, x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!f(x + dx, y + dy)) return false; return true; };
  const fit = (x, y) => { const k = x + ',' + y; if (!FT.has(k)) FT.set(k, nine(free, x, y) && !(shut && shut(x, y))); return FT.get(k); };
  if (!me) { const L = []; for (let y = ly - n; y <= ly + n; y++) for (let x = lx - n; x <= lx + n; x++) if (fit(x, y)) L.push([x, y]); return L; }   // ★[T2468] 터 자리 칸 모두
  const inn = Math.hypot(me.x - lot.x, me.y - lot.y) <= lot.r, all = [];
  if (!inn && wall) {   // 빈터 밖 — 빈터 가운데로 곧게 걸어 터 자리에 들면 종전 글(null)
    const h = Math.hypot(lot.x - me.x, lot.y - me.y);
    for (let d = 0; d <= h; d += cell / 4) { const x = me.x + (lot.x - me.x) * d / h, y = me.y + (lot.y - me.y) * d / h; if (wall(x, y)) break; if (fit(F(x / cell), F(y / cell))) return { straight: true }; }
  }
  let near = null; for (let y = ly - n; y <= ly + n; y++) for (let x = lx - n; x <= lx + n; x++) if (fit(x, y)) { all.push([x, y]); const d = Math.hypot(mid(x) - me.x, mid(y) - me.y); if (!near || d < near.d) near = { x: mid(x), y: mid(y), d }; }
  if (!near) return null;
  //   칸이 말할 수 있는 것은 여덟 쪽 낱말과 걸음 수뿐 — 자리를 먼저 고르고 낱말로 바꾸면 멀 때 쪽이 틀어져 물로 간다(여름 어촌12 "해 뜨는 남쪽으로 11걸음"). 그래서 그 말대로 곧게 걸어 본 자리에서만 고른다.
  if (words && wall) for (let k = 0; k < 64; k++) { const a = k * Math.PI / 32, x = Math.cos(a), y = Math.sin(a), w = words(x, y), o = A.get(w) || { x: 0, y: 0 }; o.x += x; o.y += y; A.set(w, o); }
  const ray = (f) => { for (const o of A.values()) { const h = Math.hypot(o.x, o.y); if (!(h > 0)) continue; const ux = o.x / h * cell, uy = o.y / h * cell;
    for (let k = 1, go = true; go; k++) { const x = me.x + ux * k, y = me.y + uy * k; for (let q = 3; q >= 0 && go; q--) go = !wall(x - ux * q / 4, y - uy * q / 4); if (go) go = f({ x, y, steps: k, cx: F(x / cell), cy: F(y / cell) }); } } };
  //   한 번에 닿는 말: 이웃 여덟 칸도 다 자리인 곳이 먼저(한 걸음 빗나가도 듦) → 아무 자리
  let t = null; if (inn) ray((q) => { if (Math.hypot(q.x - lot.x, q.y - lot.y) > lot.r) return false; if (!fit(q.cx, q.cy)) return true; q.wide = nine(fit, q.cx, q.cy); if (!t || (q.wide && !t.wide) || (q.wide === t.wide && q.steps < t.steps)) t = q; return !q.wide; });
  if (t) return { x: t.x, y: t.y, steps: t.steps };
  //   안 닿으면 돌아가는 길 — 터 자리마다에서 거꾸로 퍼진 걸음 지도(물 · 바위 · 도랑을 돌아감)에서 "그 말 + 거기서 남은 걸음"이 가장 작은 말. 지도는 빈터 · 막힌 칸이 바뀔 때만 다시 만든다
  if (A.size) {
    const key = lot.x + ',' + lot.y + ',' + sig, G = (sig != null && onbLotFar && onbLotFar.key === key) ? onbLotFar : (onbLotFar = { key, at: onbLotField(all, lx, ly, n * ONB_LOT_FAR, (x, y) => wall(mid(x), mid(y))) });
    const L = []; let lo = Infinity; ray((q) => { const d = G.at(q.cx, q.cy); if (!(d < Infinity)) return false; q.sum = q.steps + d; lo = Math.min(lo, q.sum); L.push(q); return true; });
    //   한 걸음씩 잘게 꺾지 않게 — 걸음 넷에 하나까지는 더 돌아도 길게 가는 말을 고른다(끝에서 남은 길은 늘 줄어듦)
    let b = null; for (const q of L) if (q.sum <= lo + q.steps / 4 + 1e-6 && (!b || q.steps > b.steps || (q.steps === b.steps && q.sum < b.sum))) b = q;
    if (b) return { x: b.x, y: b.y, steps: b.steps, far: Math.max(b.steps, Math.round(b.sum)) };
  }
  return inn ? { x: near.x, y: near.y, steps: Math.max(1, Math.round(near.d / cell)) } : { straight: true, cut: true };   // ★[T2424] cut = 이 둘레 안에서는 이어진 길을 못 찾음
}
//   걸음 지도 — 씨 칸들에서 둘레 R 칸 안을 여덟 쪽으로(모서리는 안 가로지름) 퍼진 가장 짧은 걸음 수. 빗긴 칸 = √2
const ONB_LOT_FAR = 9;   // 빈터 반지름의 몇 배 둘레까지 돌아가는 길을 찾나
let onbLotFar = null;    // { key, at } 마지막 걸음 지도
function onbLotField(seeds, x0, y0, R, wall) {
  const N = 2 * R + 1, D = new Float64Array(N * N).fill(Infinity), W = new Int8Array(N * N), at = (x, y) => { const a = x - x0 + R, b = y - y0 + R; return a < 0 || b < 0 || a >= N || b >= N ? -1 : b * N + a; };
  const dry = (x, y) => { const i = at(x, y); if (i < 0) return false; if (!W[i]) W[i] = wall(x, y) ? 2 : 1; return W[i] === 1; }, U = 5, V = 7, B = [[]];   // 통 = 걸음 × 5(빗긴 칸 7)
  for (const [x, y] of seeds) { D[at(x, y)] = 0; B[0].push([x, y]); }
  for (let c = 0; c < B.length; c++) for (const [x, y] of B[c] || []) { if (D[at(x, y)] !== c) continue;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if ((!dx && !dy) || !dry(x + dx, y + dy) || (dx && dy && (!dry(x + dx, y) || !dry(x, y + dy)))) continue;
      const i = at(x + dx, y + dy), e = c + (dx && dy ? V : U); if (e < D[i]) { D[i] = e; (B[e] = B[e] || []).push([x + dx, y + dy]); } } }
  return (x, y) => { const i = at(x, y); return i < 0 ? Infinity : D[i] / U; };
}
//   화면이 이미 아는 것으로 `bad` 를 센다 — 서버 `_t1392Cells` 의 까닭 그대로: 땅(걸음 예측과 같은 술어) · 남의 사유지 · 남의 건물(칸 하나씩). 풀린 내 한 칸 · 내 건물은 안 막는다.
//   서버 미리보기가 화면 셈과 다르게 "막힘"이라 답한 칸 · 문에서 거절한 자리는 적어 두고 뺀다(그래야 같은 자리로 다시 안 부른다). 답 = { x, y, steps } | { none } | null(못 셈)
let onbLotNo = null;   // { c, cells: Set(화면 셈과 달리 서버가 막은 칸) }
function onbLotSpot(c, lot, words, fits) {   // ★[T2468] fits = 자리 하나 대신 터 자리 칸 모두
  const cell = (typeof CL_BUILDING_SIZE !== 'undefined' && CL_BUILDING_SIZE > 0) ? CL_BUILDING_SIZE : 0, me = (typeof myAbsPredicted !== 'undefined' && myAbsPredicted) || null;
  if (!c || !c.meta || !me || !lot || !(lot.r > 0) || !(cell > 0) || typeof isTerrainBlockedAtAbs !== 'function') return null;
  const F = Math.floor, ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0, key = (x, y) => x + ',' + y, R = lot.r + 2 * cell;
  const who = (typeof myPlayerId !== 'undefined' && myPlayerId) || (typeof myUsername !== 'undefined' && myUsername) || null;
  const land = onbCellAsk(c, 'land', isTerrainBlockedAtAbs, cell), held = new Set();
  for (const q of (c.claims ? c.claims.values() : [])) {
    if (!q || q.kind === 'guild') continue;
    const x0 = ox + q.x, y0 = oy + q.y; if (x0 > lot.x + R || y0 > lot.y + R || x0 + q.w < lot.x - R || y0 + q.h < lot.y - R) continue;
    if (q.ownerPid === who && q.state === 'free' && q.w <= cell && q.h <= cell) continue;
    for (let y = F(y0 / cell); y * cell < y0 + q.h; y++) for (let x = F(x0 / cell); x * cell < x0 + q.w; x++) held.add(key(x, y));
  }
  for (const b of (c.buildings ? c.buildings.values() : [])) if (b && !(b.floor || 0) && String(b.ownerId) !== String(who) && Math.abs(ox + b.x - lot.x) < R && Math.abs(oy + b.y - lot.y) < R) held.add(key(F((ox + b.x) / cell), F((oy + b.y) / cell)));
  if (!onbLotNo || onbLotNo.c !== c) onbLotNo = { c, cells: new Set(), doors: new Set() };
  const mine = (x, y) => held.has(key(x, y)) || land(x * cell + cell / 2, y * cell + cell / 2), LP = (typeof lotPreview !== 'undefined' && lotPreview) || null;
  if (!fits && !(Math.hypot(me.x - lot.x, me.y - lot.y) <= lot.r * ONB_LOT_FAR)) return null;
  if (LP) {
    const px = F(LP.x0 / cell), py = F(LP.y0 / cell);
    for (const q of LP.cells) if (!mine(px + q[0], py + q[1])) onbLotNo.cells.add(key(px + q[0], py + q[1]));
    const into = (x, y) => Math.hypot(x * cell + cell / 2 - lot.x, y * cell + cell / 2 - lot.y) <= lot.r;
    if (LP.door) onbLotNo.doors.add(key(px, py));   // ★[T2438] 서버가 문 앞이 막혔다고 한 가운데 칸 — 그 칸만 뺀다
    else if (LP.gate && !LP.cells.length && [-1, 0, 1].every((dy) => [-1, 0, 1].every((dx) => into(px + dx, py + dy)))) onbLotNo.cells.add(key(px, py));
  }
  const FL = (typeof uiCfg !== 'undefined' && uiCfg && uiCfg.firstLot) || null, dn = (FL && FL.door) || 0;   // ★[T2438] 문 앞 칸 = 가운데에서 세계 남쪽으로 dn 칸(서버가 켬일 때만 준다)
  const shut = dn ? (x, y) => onbLotNo.doors.has(key(x, y)) || land(x * cell + cell / 2, (y + dn) * cell + cell / 2) : null;
  return onbLotSpotPick(fits ? null : me, lot, cell, (x, y) => onbLotNo.cells.has(key(x, y)) || mine(x, y), land, words, [...held].join(' ') + '/' + onbLotNo.cells.size + (dn ? '+' + onbLotNo.doors.size : '') + '/' + (c.bridges ? c.bridges.size : 0), shut) || { none: true };
}
const ONB_VIEW = { view: true };   // ★[T2365 ㉱]
// ★★[T2422 · PM 카드] 「마을 땅 밖으로 △으로 조금 걸어 보십시오」의 쪽 — 마을 가운데의 반대쪽이 물 · 바위 · 도랑에 막히면(마을 땅 자리 넷 가운데 하나 · 보고/T2422) 막히지 않고 땅 밖에 닿는 쪽 가운데 가장 가까운 쪽.
//   쪽마다 그 낱말이 덮는 폭의 가운데로 한 칸씩 걸어 본다 — 땅 밖에 닿으면 됨. 다 막혔거나 못 재면 종전 쪽.
function onbAwayWord(I, L) {
  const W = I && I.words; if (!L || !W || !I.me) return '';
  const w0 = W(I.me.x - L.x, I.me.y - L.y), G = I.landWalk ? I.landWalk(L) : null; if (!G) return w0;
  const A = new Map(); for (let k = 0; k < 64; k++) { const a = k * Math.PI / 32, x = Math.cos(a), y = Math.sin(a), w = W(x, y), o = A.get(w) || { x: 0, y: 0 }; o.x += x; o.y += y; A.set(w, o); }
  const near = (I.wordsNear > 0 && !G.land(I.me.x, I.me.y)) ? I.wordsNear : 1;   // 이미 땅 밖이면 "바로 앞" 넘게 걸을 수 있어야
  const go = (w) => { const o = A.get(w); if (!o) return Infinity; const h = Math.hypot(o.x, o.y); for (let n = 1; n <= G.max; n++) { const x = I.me.x + o.x / h * G.cell * n, y = I.me.y + o.y / h * G.cell * n; if (G.wall(x, y)) return Infinity; if (n >= near && !G.land(x, y)) return n; } return Infinity; };
  if (go(w0) < Infinity) return w0;
  let best = w0, bn = Infinity; for (const w of A.keys()) { const n = go(w); if (n < bn) { bn = n; best = w; } }
  return best;
}
//   위가 읽는 것 — 그 마을 땅 칸(서버가 준 `simVillages` 줄) · 걸음 예측과 같은 막힘. max = 그 마을 땅을 가로지르는 칸 수
function onbLandWalk(c, L) {
  const cell = (typeof CL_BUILDING_SIZE !== 'undefined' && CL_BUILDING_SIZE > 0) ? CL_BUILDING_SIZE : 0, v = (c && Array.isArray(c.simVillages)) ? c.simVillages.find((q) => q && q.id === L.vid) : null;
  const R = v ? onbLandRows(v) : null; if (!R || !R.size || !(cell > 0) || typeof isTerrainBlockedAtAbs !== 'function') return null;
  const F = Math.floor, vx = F(L.x / cell), vy = F(L.y / cell); let m = 0; for (const [y, r] of R) for (const x of r) m = Math.max(m, Math.hypot(x, y));
  return { cell, max: Math.ceil(2 * m), wall: onbCellAsk(c, 'land', isTerrainBlockedAtAbs, cell),
    land: (x, y) => { const r = R.get(F(y / cell) - vy), q = F(x / cell) - vx; if (r) for (let i = 0; i < r.length; i += 2) if (q >= r[i] && q <= r[i + 1]) return true; return false; } };
}
// ★[T2374] 땅 · 물 칸 답을 1초 기억 — 곧게 닿는 나무가 하나도 없으면 아래 고리가 자연물 수천 그루의 곧은 줄을 끝까지 다 본다. 줄마다 같은 칸을 되물어(물음마다 글자 열쇠를 셋 만듦)
//   칸이 화면 시간의 거의 다를 먹고 손님 화면이 몇 분씩 멎었다(가을 60분 판 광산4 · main 에서도). 답은 칸마다 하나라 값은 같다.
let onbCellMemo = null;
function onbCellAsk(c, name, fn, cell) {
  const now = Date.now();   // [T1310 클라 시계] 기억을 비우는 간격만
  if (!onbCellMemo || onbCellMemo.c !== c || !(now - onbCellMemo.t < 1000)) onbCellMemo = { c, t: now, m: {}, o: null };
  const memo = onbCellMemo; if (!memo.m[name] || memo.m[name].fn !== fn) memo.m[name] = { fn, M: new Map() };
  const M = memo.m[name].M, F = Math.floor;
  return (x, y) => {
    const ax = F(x / cell), ay = F(y / cell);
    if (!memo.o) memo.o = [ax, ay];
    const k = ((ax - memo.o[0]) << 16) + (ay - memo.o[1]);   // 첫 칸에서 잰 작은 수(글자 열쇠보다 싸다)
    let v = M.get(k); if (v === undefined) M.set(k, v = !!fn(x, y));
    return v;
  };
}
// ★[T2456] 화면에 보이는 res 가운데 rank(x, y, 걸리는 px)가 가장 작고 곧게 닿는 것 | null — 같은 칸 · 같은 물음(key)에서는 앞 답 그대로
let onbTripResM = null;
function onbTripRes(c, res, key, rank) {
  const me = (typeof myAbsPredicted !== 'undefined' && myAbsPredicted) || null; if (!me || !c || !c.resources) return null;
  const k = `${key}|${c.resources.size}|${Math.floor(me.x / 32)},${Math.floor(me.y / 32)}`; if (onbTripResM && onbTripResM.k === k) return onbTripResM.r;
  const r = onbNearRes(c, [res], { view: true, rank }); onbTripResM = { k, r: r && !r.cut && !r.land ? r : null }; return onbTripResM.r;
}
// ★[T2474] 부탁 견주는 셈이 보는 자연물 자리 — 같은 칸 · 같은 자연물 수면 1초(0.1초마다 다섯 갈래를 다시 훑지 않는다)
let onbAskNearM = null;
function onbAskNear(c) {
  const me = (typeof myAbsPredicted !== 'undefined' && myAbsPredicted) || null, now = Date.now();   // [T1310 클라 시계] 다시 찾는 간격만
  const k = me ? `${Math.floor(me.x / 32)},${Math.floor(me.y / 32)}|${c && c.resources ? c.resources.size : 0}` : '';
  if (!onbAskNearM || onbAskNearM.k !== k || now - onbAskNearM.t >= 1000) onbAskNearM = { k, t: now, m: {} };
  return onbAskNearM.m;
}
//   그 마을 한복판에서 낚을 물까지 걸음(곧은 줄 · 네 칸마다 한 점) | null(둘레 64칸에 없음 · 아직 다 못 봄) — 지형은 안 바뀌어 마을마다 한 번. 마른 마을은 한 번에 다 보면 화면이 멎어(T2330) 부를 때마다 조금씩 본다.
const ONB_WATER_BY = 4, ONB_WATER_BY_N = 120, onbWaterByM = new Map();
function onbWaterBy(c, vid) {
  const a = (typeof _evVillageAnchorAbs === 'function') ? _evVillageAnchorAbs(vid) : null; if (!a) return null;
  let M = onbWaterByM.get(vid);
  if (!M) {
    const L = [], R = ONB_WATER_R; for (let dy = -R; dy <= R; dy += ONB_WATER_BY) for (let dx = -R; dx <= R; dx += ONB_WATER_BY) L.push([dx, dy, Math.hypot(dx, dy)]);
    onbWaterByM.set(vid, M = { L: L.filter((q) => q[2] <= R).sort((p, q) => p[2] - q[2]), i: 0, d: null });
  }
  for (let n = 0; n < ONB_WATER_BY_N && M.L && M.i < M.L.length; n++, M.i++) { const q = M.L[M.i]; if (onbFishable(a.x + q[0] * 32, a.y + q[1] * 32)) { M.d = q[2]; M.L = null; } }
  return M.d;
}
// ★[T2456] 자리 at(절대 px)에서 가장 가까운 res 까지 px | null — 마을 땅 안 것은 뺀다 · 받은 자연물 수가 그대로면 앞 답
const onbResByM = new Map();
function onbResBy(c, res, at) {
  if (!c || !c.resources || !c.meta || !at) return null;
  const k = `${res}|${Math.round(at.x)},${Math.round(at.y)}`, M = onbResByM.get(k), size = c.resources.size; if (M && M.size === size) return M.d;
  const ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0, L = [];
  for (const r of c.resources.values()) if (r && r.type === res && r.hp > 0) L.push({ x: ox + r.x, y: oy + r.y, d: Math.hypot(ox + r.x - at.x, oy + r.y - at.y) });
  L.sort((a, b) => a.d - b.d); const q = L.find((z) => !onbLandAt(c, z.x, z.y, null)), d = q ? q.d : null;
  onbResByM.set(k, { size, d }); return d;
}
function onbNearRes(c, types, o) {   // ★[T2456] o.rank(x, y, px) = 가까운 차례 대신 이 값이 작은 차례
  if (!c || !c.resources || !c.meta || !Array.isArray(types) || !types.length) return null;
  const me = (typeof myAbsPredicted !== 'undefined' && myAbsPredicted) || null;
  if (!me) return null;
  const ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0;
  const cand = [];
  const tw = !!(o && o.twig), skip = (o && o.skip) || null;
  //   ★★[T2365 ㉱ · PM 카드] o.view — 화면에 실제로 그려지는 거리(그리기 고리의 상자 `__resViewR` 그 값) 안의 것만. 존은 청크가 깨어날 때 자연물을 온 존 손님에게 보내
  //     1,191걸음 밖 버섯밭이 "보이는 먹을 것"이 됐다(보고/T2360). 먹을 것 칸 셋(배고픔 · 쉬어 가기 · 제 먹을 것)만 켠다.
  const vr = (o && o.view && typeof window !== 'undefined' && +window.__resViewR) || 0;
  for (const r0 of c.resources.values()) {
    const r = (tw && r0 && r0.bsTwig) ? { type: r0.type, hp: r0.hp, x: r0.x, y: r0.y, r: r0.r, bsOff: 0 } : r0;   // ★[T2316] 잔가지를 찾을 때만 — 철 밖이어도 잔가지를 주는 덤불(`bsTwig` · 서버 끔 기본 손잡이 켬만 실림)은 E 가 닿는 출처(끔 = 칸 없음 · 종전)
    if (!r || types.indexOf(r.type) < 0 || !(r.hp > 0) || r.wsOff || r.bsOff) continue;   // ★[T2261] 철 밖 덤불(`bsOff` · 서버 `T2261_BERRY_SEASON` 켬에서만 실림 — E 가 거절)도 권하지 않는다   // ★[T2234] 철 밖 군락(`wsOff` · 서버 `T2222_WILD_SEASON` 켬에서만 실림 — 안 보이거나 꿀이 안 참)은 권하지 않는다
    const x = ox + r.x, y = oy + r.y;
    if (skip && skip.has(onbFoodKey({ x, y }))) continue;
    if (vr > 0 && (Math.abs(x - me.x) > vr || Math.abs(y - me.y) > vr)) continue;   // ★[T2365 ㉱] 화면이 그리는 상자 밖
    cand.push({ id: r0.id, x, y, type: r.type, d: Math.hypot(x - me.x, y - me.y), rr: +r.r || 0 });   // ★[T2463 · T2499] id = 기억 열쇠
  }
  if (!cand.length) return null;
  const rank = (o && o.rank) || null; if (rank) { for (const t of cand) t.s = rank(t.x, t.y, t.d); cand.sort((a, b) => a.s - b.s); } else
  cand.sort((a, b) => a.d - b.d);
  const cell = (typeof CL_BUILDING_SIZE !== 'undefined' && CL_BUILDING_SIZE > 0) ? CL_BUILDING_SIZE : 0;   // 한 칸 = 걸음 예측 칸(셀 정본) · 없으면 곧게 닿는가를 안 본다
  //   ★[T2146 → T2158] 마을 땅 — 서버가 원한을 따지는 그 땅 칸(`villageOfCell` · `_terrSet`)으로 본다(`onbLandAt` · 내가 든 마을은 빼고).
  //     T2146 은 땅 반경 원(`tr`)으로 보아 원 밖 땅 칸(51마을 평균 22 %)에서 눈총을 받았다(보고 T2146 · T2158 표 ㉮).
  const myVid = (typeof onbJoin !== 'undefined' && onbJoin && onbJoin.member) ? onbJoin.member.vid : null;
  const blocked = (typeof isTerrainBlockedAtAbs === 'function') ? (cell > 0 ? onbCellAsk(c, 'land', isTerrainBlockedAtAbs, cell) : isTerrainBlockedAtAbs) : null;
  //   ★[T2374] 다 막힌 답(`cut`)만 같은 칸에 선 동안 위 기억과 함께 1초 둔다(물 찾기 `onbWaterNear` 와 같은 꼴) — 닿는 것이 있으면 앞에서 끝나 싸므로 늘 새로 본다
  const CM = (blocked && cell > 0 && !skip) ? onbCellMemo.m.land : null;
  const ck = CM ? [types.join(), tw, vr, myVid, c.resources.size, Math.floor(me.x / cell), Math.floor(me.y / cell)].join('|') : '';
  if (CM && !(o && o.any) && CM.cut && CM.cut.ck === ck) return Object.assign({}, CM.cut.r);
  const clear = (t) => {   // 선 자리에서 그 개체 둘레(제 반경 + 한 칸) 앞까지 한 칸씩
    if (!blocked || !(cell > 0)) return true;
    const L = t.d - t.rr - cell;
    for (let s = cell; s < L; s += cell) { const x = me.x + (t.x - me.x) * s / t.d, y = me.y + (t.y - me.y) * s / t.d; if (blocked(x, y)) return false; }
    return true;
  };
  //   ★[T2202] 물가 개체는 뒤로 — 서버 맨손 E 는 선 자리 네 칸에 물이 있으면 물 갈래(마시기 · 갈대)가 먼저라 곁의 나무 · 바위를 안 캔다(`tryGather` 물가 갈래 ·
  //     T2202 뒤 판 임업2: 물가 나무 "바로 앞 [E]"에서 갈대만 101번 · 1,270초). 개체 칸 둘레 여덟 칸에 물이 있으면 물가(`isWaterAtAbs` — 클라가 이미 그리는 물 칸) · 마른 것이 없으면 종전 그대로.
  //   ★[T2208 ④] 물가 판정은 서버와 같은 가름(공용 정본 `public/water-e.js`) — 그 개체 앞(손님 쪽으로 닿는 거리 안 한 점)에 섰을 때 서버 E 가 물 칸을 먼저 고르면 물가
  const W2208 = (typeof WaterE !== 'undefined' && WaterE) || null, ONB_E_REACH = 40;   // 닿는 거리(서버 GATHER_RANGE 48) 안쪽 — 판틀 · 사람이 "바로 앞"에 서는 자리
  const wetFn = (typeof isWaterAtAbs === 'function' && cell > 0) ? onbCellAsk(c, 'wet', isWaterAtAbs, cell) : null;   // 갈대가 나는 큰 물(서버 `isWaterTileLocal` 과 같은 칸) — 개울 · 우물 곁은 갈대가 없어 서버도 자연물을 캔다
  const wetAt = (W2208 && typeof isWaterAtAbs === 'function' && cell > 0) ? (t) => {
    const s = Math.min(t.d, ONB_E_REACH), k = t.d > 0 ? s / t.d : 0, sx = t.x + (me.x - t.x) * k, sy = t.y + (me.y - t.y) * k;
    return !W2208.resFirst(s, W2208.waterDist(sx, sy, wetFn, cell));
  } : null;
  // ★[T2331] 가까운 것부터 하나씩 — 종전은 보이는 자연물 전부(숲 5천 그루)의 땅 · 물가를 다 가린 뒤 맨 앞 하나만 썼다(한 번 약 20 ms 를 칸이 0.1초마다 한두 번).
  //   고르는 차례는 그대로: 땅 밖 마른 것 → 땅 밖 물가 것(둘 다 곧게 닿는 것만) → 땅 밖 가장 가까운 것(곧게 안 닿음 `cut`) → 가장 가까운 것(다 마을 땅 안 `land`). 앞에서 정해지면 뒤는 안 본다.
  if (o && o.many) {   // ★[T2454] 가까운 것부터 여럿 — 땅 밖 · 마른 자리 · 곧게 닿는 것만(한 번 훑어서 · 덤불처럼 하나에서 하나 나오는 것을 셀 때)
    const L = [];
    for (const t of cand) { if (L.length >= o.many) break; if ((cell > 0 && onbLandAt(c, t.x, t.y, myVid)) || (wetAt && wetAt(t)) || (!o.any && !clear(t))) continue; delete t.rr; L.push(t); }   // ★[T2468] o.any = 곧게 안 닿아도(돌아가는 걸음은 부르는 쪽이 셈)
    return L;
  }
  let first = null; const wet = [];
  for (const t of cand) {
    if (cell > 0) { const L = onbLandAt(c, t.x, t.y, myVid); if (L) { t.land = L; continue; } }
    if (!first) first = t;
    if (wetAt && wetAt(t)) wet.push(t);
    else if (clear(t)) { delete t.rr; return t; }
  }
  for (const t of wet) if (clear(t)) { delete t.rr; return t; }
  if (first) { delete first.rr; first.cut = true; if (CM && !rank) CM.cut = { ck, r: Object.assign({}, first) }; return first; }   // 땅 밖 것이 있으나 곧게 안 닿음
  const t = cand[0]; delete t.rr; return t;   // ★[T2146] 보이는 것이 다 마을 땅 안 — `land` 표를 단 채로(칸은 목표를 세우지 않는다)
}
// ★★[T2471 2026-12-30 · PM 카드] 곧게 닿는 것이 하나도 없는 자연물(덤불)까지 돌아가는 쪽 → { dir, steps } | null(둘레 안에 이어진 길 없음 · 못 셈 = 종전 글).
//   뿌리(움집 셈 손님 · 온 마을): 「보이는 산딸기 덤불은 물이나 바위 건너에 있어 … 조금 걸어 보십시오」에 쪽이 없어 여름 19 · 가을 23명이 그 자리에 섰다. 돌아가면 다 66걸음 안이었다.
//   서버의 잔가지 답(`twig`)은 풀을 안 주는 숲 바닥도 세므로 못 쓴다. 땅은 걸음 예측과 같은 칸(`isTerrainBlockedAtAbs`), 지도는 빈터와 같은 셈(`onbLotField`).
//   말은 여덟 쪽 낱말로 곧게 걸어 본 끝에서만 고른다(`onbLotSpotPick` 과 같은 규칙 — 걸음 넷에 하나까지는 더 돌아도 길게 가는 말).
//   ★★[T2499 2027-01-02 · PM 카드] 본 자연물을 기억하고, 지도는 길이 그 안에 있는 동안 그대로 둔다.
//     뿌리(여름 어촌1 60분 판 2.8 ~ 16.1분 · 보고/T2499): 화면에 오는 자연물은 둘레 덩이(1,024 px)만이라, 바위까지 189걸음 길을 여섯 걸음 가서 덩이 금(y = 2368칸)을 넘자 그 바위가 빠지고
//     「물이나 바위 건너 … 조금 걸어 보십시오」로 바뀌었다. 몇 걸음 걸어 금을 되넘으면 다시 189걸음 — 14분 동안 되풀이했다. 덤불 기억(`onbBushAll`)과 같은 뿌리.
const ONB_ROUND_R = 96, ONB_ROUND_EDGE = 16;   // 지도 반지름 · 지도 가장자리에서 이만큼 안으로 들면 다시 만든다(칸)
const ONB_STAND = 1.5, ONB_SEEN_MS = 600000, ONB_HOLD_GAIN = 10;   // 본 것을 잊는 때(덤불 기억과 같음) · 가던 것을 두고 새것으로 바꿀 만큼 짧은 걸음
const onbRoundM = new Map(), onbResSeen = new Map(), onbResAim = new Map();   // 갈래 → 걸음 지도 { key, c, x, y, at } · id → 본 자연물 { type, x, y, t }(절대 px) · 갈래 → 가던 것 { id, x, y, type }
const onbHeldA = new Map();   // 갈래 → 지금 돌아가라고 한 것 { x, y, dir, steps }
let onbRoundA = null;   // 같은 칸 답(1초)
function onbResSeenNote(id, type, x, y) { if (id != null) onbResSeen.set(id, { type, x, y, t: Date.now() }); }   // [T1310 클라 시계] 기억이 낡는 때만
//   아직 있나 — 화면에 온 것이면 그 몸으로, 안 온 것이면 본 지 10분 안이고 화면이 그리는 상자 밖일 때
function onbResStill(c, id, q, twig) {
  const r = c.resources.get(id); if (r) return r.hp > 0 && !r.wsOff && (!r.bsOff || !!(twig && r.bsTwig));
  const me = myAbsPredicted, vr = (typeof window !== 'undefined' && +window.__resViewR) || 0;
  const ok = Date.now() - q.t <= ONB_SEEN_MS && !(Math.abs(q.x - me.x) < vr && Math.abs(q.y - me.y) < vr);   // [T1310 클라 시계] 기억이 낡는 때만
  if (!ok) onbResSeen.delete(id);   // 그리는 상자 안인데 없다 = 베였다 — 상자를 벗어나도 다시 떠올리지 않게 지운다
  return ok;
}
//   가던 것 · 본 것이 베여 없어졌으면 그 곁에 있을 때 지운다 — 칸이 다른 일을 말하는 사이 멀어지면 아직 있는 줄 안다(칸 입력을 만들 때마다 · 작은 표만 훑음)
function onbResSweep(c) {
  if (!c || !c.resources || typeof myAbsPredicted === 'undefined' || !myAbsPredicted) return;
  for (const [k, L] of onbResAim) if (!onbResStill(c, L.id, L, true)) onbResAim.delete(k);
  for (const [id, q] of onbResSeen) onbResStill(c, id, q, true);
}
//   선 칸(가운데가 물 · 바위라 지도에 없으면 길이 있는 곁 칸)의 한가운데 | null
function onbRoundMid(at, me, cell) {
  const F = Math.floor, mx = F(me.x / cell), my = F(me.y / cell); let b = null;
  for (let y = my - 1; y <= my + 1; y++) for (let x = mx - 1; x <= mx + 1; x++) { const q = { x: (x + 0.5) * cell, y: (y + 0.5) * cell, mid: true }, d = x === mx && y === my ? 0 : Math.hypot(q.x - me.x, q.y - me.y); if (at(x, y) < Infinity && (!b || d < b.d)) b = Object.assign(q, { d }); }
  return b;
}
//   걸음 지도에서 말할 쪽 — 여덟 쪽 낱말로 곧게 걸어 본 끝에서만 고른다 → { dir, steps } | null
function onbRoundSay(at, me, cell, land, words, was) {
  const F = Math.floor, A = new Map(), L = []; let lo = Infinity;
  for (let k = 0; k < 64; k++) { const a = k * Math.PI / 32, x = Math.cos(a), y = Math.sin(a), w = words(x, y), o = A.get(w) || { x: 0, y: 0 }; o.x += x; o.y += y; A.set(w, o); }
  for (const [w, o] of A) {
    const h = Math.hypot(o.x, o.y); if (!(h > 0)) continue; const ux = o.x / h * cell, uy = o.y / h * cell;
    for (let k = 1, go = true; go && k <= 2 * ONB_ROUND_R; k++) {
      const x = me.x + ux * k, y = me.y + uy * k; for (let q = 3; q >= 0 && go; q--) go = !land(x - ux * q / 4, y - uy * q / 4);
      const d = go ? at(F(x / cell), F(y / cell)) : Infinity; if (!(d < Infinity)) break;
      lo = Math.min(lo, k + d); L.push({ dir: w, k, sum: k + d });
    }
  }
  if (!L.length) { const mid = me.mid ? null : onbRoundMid(at, me, cell); return mid ? onbRoundSay(at, mid, cell, land, words, was) : null; }   // 칸 모서리에 붙어 서서 한 걸음도 안 떼어지면 그 칸 한가운데서 본 쪽(벽은 미끄러져 지난다)
  let b = null; const more = (q, b) => !b || (q.dir === was) - (b.dir === was) || q.k - b.k || b.sum - q.sum;   // 방금 말한 쪽(was)이 아직 되면 그 쪽부터 — 걸음이 비슷한 두 길 사이를 안 오간다
  for (const q of L) if (q.sum <= lo + q.k / 4 && more(q, b) > 0) b = q;
  return b ? { dir: b.dir, steps: Math.max(1, Math.round(b.sum)) } : null;
}
//   spots = 가려는 자리들(절대 px) · slot = 지도를 둘 이름. 선 자리가 지도 안이고 길이 이어져 있으면 지도를 안 옮긴다 — 옮기면 가던 것이 지도 밖으로 빠져 말이 바뀐다
function onbRoundTo(c, slot, spots, words) {
  const me = myAbsPredicted, cell = CL_BUILDING_SIZE, F = Math.floor, mx = F(me.x / cell), my = F(me.y / cell), land = onbCellAsk(c, 'land', isTerrainBlockedAtAbs, cell), wall = (x, y) => land(x * cell + cell / 2, y * cell + cell / 2);
  const make = (gx, gy) => {
    const seeds = []; let sig = 0, n = 0;
    for (const q of spots) {
      const x = F(q.x / cell), y = F(q.y / cell); if (Math.max(Math.abs(x - gx), Math.abs(y - gy)) >= ONB_ROUND_R) continue;
      n++; sig = (sig + (x * 8191 + y) % 1000003 * 31) % 1e9;   // 차례와 상관없이 같은 수
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (Math.hypot((x + dx + 0.5) * cell - q.x, (y + dy + 0.5) * cell - q.y) <= ONB_STAND * cell) seeds.push([x + dx, y + dy]);   // 단추가 닿는 칸만(서버 `GATHER_RANGE` 48 px)
    }
    return { n, seeds, key: [n, sig, c.bridges ? c.bridges.size : 0].join('|') };
  };
  let G = onbRoundM.get(slot), S = null;
  if (G && (G.c !== c || Math.max(Math.abs(mx - G.x), Math.abs(my - G.y)) > ONB_ROUND_R - ONB_ROUND_EDGE)) G = null;
  if (G) { S = make(G.x, G.y); if (S.key !== G.key) G.at = onbLotField(S.seeds.filter(([x, y]) => !wall(x, y)), G.x, G.y, ONB_ROUND_R, wall); G.key = S.key; }
  if (!G || (!onbRoundMid(G.at, me, cell) && (G.x !== mx || G.y !== my))) { S = make(mx, my); onbRoundM.set(slot, G = { key: S.key, c, x: mx, y: my, at: onbLotField(S.seeds.filter(([x, y]) => !wall(x, y)), mx, my, ONB_ROUND_R, wall) }); if (onbRoundM.size > 8) onbRoundM.delete(onbRoundM.keys().next().value); }
  const r = S.n ? onbRoundSay(G.at, me, cell, land, words, G.dir) : null; G.dir = r && r.dir; return r;
}
function onbRoundOk(c, words) { return !!(typeof myAbsPredicted !== 'undefined' && myAbsPredicted && words && typeof CL_BUILDING_SIZE !== 'undefined' && CL_BUILDING_SIZE > 0 && c && c.resources && c.meta && typeof isTerrainBlockedAtAbs === 'function'); }
function onbResRound(c, types, words) {
  if (!onbRoundOk(c, words)) return null;
  const me = myAbsPredicted, cell = CL_BUILDING_SIZE, now = Date.now(), ak = [types.join(), Math.floor(me.x / cell), Math.floor(me.y / cell), c.resources.size, onbResSeen.size].join('|');   // [T1310 클라 시계] 다시 세는 간격만
  if (onbRoundA && onbRoundA.c === c && onbRoundA.k === ak && now - onbRoundA.t < 1000) return onbRoundA.r;
  const ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0, R = 2 * ONB_ROUND_R * cell, spots = [], myVid = (typeof onbJoin !== 'undefined' && onbJoin && onbJoin.member) ? onbJoin.member.vid : null;
  for (const [id, r] of c.resources) {
    if (!r || r.bsOff || r.wsOff || !(r.hp > 0) || types.indexOf(r.type) < 0) continue;   // `onbNearRes` 와 같은 거름(철 밖은 안 권함)
    const x = ox + r.x, y = oy + r.y; if (Math.abs(x - me.x) < R && Math.abs(y - me.y) < R) onbResSeenNote(id, r.type, x, y);
  }
  for (const [id, q] of onbResSeen) { if (types.indexOf(q.type) < 0) continue; if (!onbResStill(c, id, q)) { onbResSeen.delete(id); continue; } if (!onbLandAt(c, q.x, q.y, myVid)) spots.push(q); }
  const r = spots.length ? onbRoundTo(c, types.join(), spots, words) : null;
  onbRoundA = { c, k: [types.join(), Math.floor(me.x / cell), Math.floor(me.y / cell), c.resources.size, onbResSeen.size].join('|'), t: now, r }; return r;
}
const onbResNo = new Set();   // 곧게는 보이나 둘레에서 걸어 닿지 못한다고 셈한 것(id)
//   손이 닿을 거리에 설 마른 칸이 있나
function onbResStand(q) {
  const cell = CL_BUILDING_SIZE, F = Math.floor, x = F(q.x / cell), y = F(q.y / cell);
  for (let j = y - 1; j <= y + 1; j++) for (let i = x - 1; i <= x + 1; i++) { const px = (i + 0.5) * cell, py = (j + 0.5) * cell; if (Math.hypot(px - q.x, py - q.y) <= ONB_STAND * cell && !isTerrainBlockedAtAbs(px, py)) return true; }
  return false;
}
// ★★[T2499 2027-01-02 · PM 카드] 가던 나무 · 바위 · 덤불을 붙든다.
//   뿌리(여름 어촌1 움집 셈 · 보고/T2499): 칸은 곧게 걸어 닿는 것 가운데 가장 가까운 것을 말한다. 덤불 23걸음으로 다가가다 물이 줄을 가리면 그것을 못 본 체하고 49걸음 밖 다른 덤불을 말하고,
//     그리로 몇 걸음 가면 먼저 것이 다시 보인다 — 마흔 분까지 오갔다.
//   가린 것은 걸음 지도로 돌아가는 걸음을 센다. 새것까지 걸음이 그보다 `ONB_HOLD_GAIN` 넘게 짧을 때만 바꾼다 — 가던 것에 다가가면 그 걸음은 줄기만 하므로 되돌아오지 않는다.
//   놓는 때: 없어짐(베임 · 철 밖 · 본 지 10분) · 둘레에 이어진 길이 없음. 여럿을 묻거나(`many`) 차례가 다른 물음(`rank` · `view`)은 그대로.
function onbResSaid(t) { for (const L of onbResAim.values()) if (!L.said && Math.hypot(L.x - t.x, L.y - t.y) < CL_BUILDING_SIZE) L.said = true; }   // 칸이 마지막에 가리킨 것이 가던 것이면 표시
function onbResHold(c, types, o, words) {
  let r = onbNearRes(c, types, o);
  if ((o && (o.many || o.rank || o.view || (o.skip && o.skip.size))) || !onbRoundOk(c, words)) return r;
  onbScoutNote(c);
  for (let n = 0; r && !r.cut && !r.land && n < 4 && (onbResNo.has(r.id) || !onbResStand(r)); n++) { (o = Object.assign({}, o, { skip: new Set((o && o.skip) || []) })).skip.add(onbFoodKey(r)); r = onbNearRes(c, types, o); }   // 손이 닿을 자리에 못 서는 것(물 한가운데)은 건너뛴다
  const slot = types.join() + (o && o.twig ? '|t' : ''), cell = CL_BUILDING_SIZE, me = myAbsPredicted, go = !!(r && !r.cut && !r.land), L = onbResAim.get(slot);
  onbHeldA.delete(slot);
  const keep = () => { if (go) onbResAim.set(slot, { id: r.id, x: r.x, y: r.y, type: r.type, c, t: Date.now(), said: !!(L && L.id === r.id && L.said) }); return r; };   // [T1310 클라 시계] 기억이 낡는 때만
  if (!r) for (const [id, q] of onbResSeen) { if (types.indexOf(q.type) < 0 || !onbResStill(c, id, q, o && o.twig)) continue; const d = Math.hypot(q.x - me.x, q.y - me.y); if (!r || d < r.d) r = { id, x: q.x, y: q.y, type: q.type, d, cut: true }; }   // 화면에서 빠졌어도 아까 본 것 — 돌아가는 쪽을 말할 수 있다
  if (!L || L.c !== c || (r && Math.hypot(r.x - L.x, r.y - L.y) < 1 && go)) return keep();
  const far = Math.hypot(L.x - me.x, L.y - me.y);
  if (L.id == null || !onbResStill(c, L.id, L, o && o.twig)) { onbResAim.delete(slot); return keep(); }
  if (go && (r.d <= 2 * cell || far > r.d + ONB_HOLD_GAIN * cell)) return keep();   // 바로 곁 · 곧은 거리로도 더 멂
  const open = !onbLineCut(L), gain = L.said ? ONB_HOLD_GAIN : 0; if (open && go && (r.d < far || !L.said)) return keep();   // 둘 다 곧게 닿으면 가까운 쪽
  const w = onbRoundTo(c, '>' + slot, [L], words);
  if (!w) { onbResAim.delete(slot); onbResNo.add(L.id); return go && r.id === L.id ? onbResHold(c, types, o, words) : keep(); }
  if (open) return { id: L.id, x: L.x, y: L.y, type: L.type, d: far };   // 더 먼 것이 왔으면 가던 것이 이쪽에서만 물가라 뒤로 밀린 것이다 — 단추가 그것을 지목하므로(`gather{resId}`) 물가여도 캐진다
  if (go && r.d / cell + gain < w.steps) return keep();   // 말한 적 없는 것(다른 칸이 거리만 물은 것)은 덤 없이 가까운 쪽
  if (c.resources.has(L.id)) L.t = Date.now();   // [T1310 클라 시계] 기억이 낡는 때만
  onbHeldA.set(slot, { x: L.x, y: L.y, dir: w.dir, steps: w.steps });
  return { id: L.id, x: L.x, y: L.y, type: L.type, d: w.steps * cell, held: true };
}
// ★[T2499] 걸어서 닿는 것을 하나도 모를 때 가 볼 곳 하나 → { dir, steps } | null(둘레에 안 가 본 데가 없음 = 종전 「조금 걸어 보십시오」). 자연물과 상관없이 하나 — 바위를 찾으며 걷다 덤불 칸이 서도 말이 안 바뀐다.
//   화면에 오는 자연물은 선 덩이와 그 둘레 여덟 덩이다(서버 `chunk.js`). 그래서 본 곳 = 들른 덩이의 아홉 덩이. 걸음 ÷ 새로 보일 덩이 수가 가장 작은 곳을 골라, 거기서 새로 볼 것이 남아 있는 동안 붙든다.
//   안 본 덩이가 둘레에 없으면(강가 막다른 땅) 본 지 가장 오래된 덩이로 — 온 길을 되짚어 다른 쪽으로 나간다.
const ONB_SCOUT_CH = 1024, ONB_SCOUT_IN = 2;   // 덩이 한 변(px) · 덩이 금에서 이만큼 안쪽 칸만(금 위에서 들락거리지 않게)
let onbScoutS = null;   // { c, at: 선 덩이, seen: 본 덩이 → 차례, n: 차례, aim: { x, y, a, b, old } | null, k }
function onbScoutNote(c) {
  const me = myAbsPredicted, F = Math.floor, a = F((me.x - (c.meta.worldOffsetX || 0)) / ONB_SCOUT_CH), b = F((me.y - (c.meta.worldOffsetY || 0)) / ONB_SCOUT_CH), at = a + ',' + b;
  if (!onbScoutS || onbScoutS.c !== c) onbScoutS = { c, at: '', seen: new Map(), n: 0, aim: null, k: '' };
  if (onbScoutS.at !== at) { onbScoutS.at = at; onbScoutS.n++; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) onbScoutS.seen.set((a + i) + ',' + (b + j), onbScoutS.n); }
  return onbScoutS;
}
function onbScout(c, words) {
  if (!onbRoundOk(c, words)) return null;
  const S = onbScoutNote(c), me = myAbsPredicted, cell = CL_BUILDING_SIZE, F = Math.floor, ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0, mx = F(me.x / cell), my = F(me.y / cell);
  const gain = (a, b) => { let n = 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (!S.seen.has((a + i) + ',' + (b + j))) n++; return n; };
  if (S.aim) { const w = (S.aim.old ? S.at !== S.aim.a + ',' + S.aim.b : gain(S.aim.a, S.aim.b)) ? onbRoundTo(c, '?', [S.aim], words) : null; if (w) return w; S.aim = null; }
  const k = [S.at, mx >> 3, my >> 3].join('|'); if (S.k === k) return null;   // 없다고 셈한 자리 — 여덟 칸 옮길 때까지 다시 안 셈
  const land = onbCellAsk(c, 'land', isTerrainBlockedAtAbs, cell), at = onbLotField([[mx, my]], mx, my, ONB_ROUND_R, (x, y) => land(x * cell + cell / 2, y * cell + cell / 2)), R = ONB_ROUND_R - ONB_ROUND_EDGE, n = F(ONB_SCOUT_CH / cell), G = new Map(); let best = null, old = null;
  for (let y = my - R; y <= my + R; y += 2) for (let x = mx - R; x <= mx + R; x += 2) {
    const d = at(x, y); if (!(d > 0 && d < Infinity)) continue;
    const px = (x + 0.5) * cell, py = (y + 0.5) * cell, a = F((px - ox) / ONB_SCOUT_CH), b = F((py - oy) / ONB_SCOUT_CH), u = F((px - ox) / cell) - a * n, v = F((py - oy) / cell) - b * n;
    if (u < ONB_SCOUT_IN || v < ONB_SCOUT_IN || u >= n - ONB_SCOUT_IN || v >= n - ONB_SCOUT_IN) continue;
    const q = a + ',' + b; let g = G.get(q); if (g === undefined) G.set(q, g = gain(a, b));
    if (g) { if (!best || d / g < best.s) best = { s: d / g, x: px, y: py, a, b }; }
    else { const e = S.seen.get(q); if (e < S.n && (!old || e < old.e || (e === old.e && d < old.s))) old = { e, s: d, x: px, y: py, a, b, old: true }; }
  }
  best = best || old; S.aim = best; if (!best) { S.k = k; return null; }
  return onbRoundTo(c, '?', [best], words);
}
function onbResHeldAt(t) { for (const H of onbHeldA.values()) if (t && Math.hypot(H.x - t.x, H.y - t.y) < 1) return H; return null; }
// ★★[T2463 2026-12-30 · PM 카드] 본 덤불을 기억한다 — 풀을 모을 덤불 n개를 셀 때 화면에 지금 있는 것 + 앞서 본 것(가까운 차례). `mem` = 지금은 화면에 없는 것.
//   뿌리(여름 임업1 판 28.8 ~ 29.6분): 화면에 오는 자연물은 둘레 덩이(1,024 px)만이라 덩이 금(x = 25600)을 넘을 때마다 한쪽 덤불이 통째로 들고 난다. 움집 재료 셈(`onbHutPick`)은
//     그때 보이는 덤불만 세어, 금 동쪽에서는 "여기서 마저 모으기", 두 걸음 서쪽에서는 "집터로 가기"가 짧았다. 칸대로 걸으면 금을 되넘으므로 끝없이 오간다(온 마을 셈 = 보고/T2463).
//   잊는 때: 없어졌거나(베임 · 철 밖) · 화면이 그리는 상자 안인데 없음 · 본 지 10분.
const ONB_BUSH_MS = 600000;
const onbBushSeen = new Map();   // id → { id, x, y, type, t }(절대 px)
function onbBushAll(c, types, n) {
  const L = onbNearRes(c, types, { many: n }), me = (typeof myAbsPredicted !== 'undefined' && myAbsPredicted) || null, now = Date.now();   // [T1310 클라 시계] 기억이 낡는 때만
  if (!Array.isArray(L) && !onbBushSeen.size) return L;
  const out = Array.isArray(L) ? L.slice() : [], has = new Set(out.map((q) => q.id)), vr = (typeof window !== 'undefined' && +window.__resViewR) || 0;
  for (const q of out) if (q.id != null) onbBushSeen.set(q.id, { id: q.id, x: q.x, y: q.y, type: q.type, t: now });
  for (const [id, q] of onbBushSeen) {
    if (has.has(id)) continue;
    const r = c.resources.get(id);
    if (now - q.t > ONB_BUSH_MS || (r ? !(r.hp > 0) || r.bsOff : (Math.abs(q.x - me.x) < vr && Math.abs(q.y - me.y) < vr))) { onbBushSeen.delete(id); continue; }
    if (types.indexOf(q.type) >= 0) out.push({ id, x: q.x, y: q.y, type: q.type, d: Math.hypot(q.x - me.x, q.y - me.y), mem: true });
  }
  return out.sort((a, b) => a.d - b.d).slice(0, n);
}
function onbNextEsc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
// ★★[T2202 덧 · PM 카드] 짐 한 줄 — 걸음 배수가 0.8 아래(서버 무게 곡선 `carry.js MOVE_CURVE` 의 1.5배 칸 = 0.8 · 카드 문턱)면 "짐 n kg(가벼울 때 25 kg) — 걸음이 느립니다" +
//   터 걸음에 터 값을 다 들었으면 "터 값은 한 번에 들고 가야 합니다"(내려놓으라고 하지 않는다) · 아니면 "안 쓰는 것은 내려놓거나 곳간 · 상자에". 순수 함수 · 새 규칙 0 → 글 | ''.
//   ★[T2224 덧 · PM 카드] ① 걸음이 0.5배 밑이면 머리를 "짐이 무거워 걸음이 절반입니다 — 가장 무거운 것: ○○ n개(△ kg)"로(품목 kg = 서버가 준 무게 표 `itemWeights` × 가방 수 · 읽기만)
//   ② 끝 글 "곳간 · 상자에 두십시오"는 새 손님에게 거짓이라(상자 없음 · 곳간은 기부 — T2219 표) 실제로 되는 길만: "버리거나 쓰십시오".
// ★★[T2229 · PM 카드] 제 집터 바닥 짐이 남는 켬(서버 `T2224_LOT_FLOOR_KEEP` → welcome `uiCfg.lotFloor`)이고 내 집터가 보일 때:
//   ⓐ 절반 밑이면 "무거운 ○○ n개는 집터에 내려놓고 가십시오" — n 은 지금 걸음에 쓸 몫(`use` · 터 값 · 없으면 걸음 글에 이름이 나온 품목 전부)을 뺀 것 가운데
//      절반 문턱(가벼울 때 한도 × `lotFloor.half` — 서버가 무게 곡선에서 거꾸로 셈) 밑으로 내려가는 만큼 · 무거운 더미부터 두 품목까지.
//   ⓑ 지금 걸음에 쓸 품목이 가방에 모자라고 내 집터 바닥에 있으면 "집터에 둔 ○○ n개를 가져오십시오"(걸음이 빨라도).
//   ⓒ "가장 무거운 것"도 지금 걸음 몫을 뺀 것에서 고른다. 끔(칸 없음) · 집터 없음 = 종전 글.
const ONB_CARRY_SLOW = 0.8, ONB_CARRY_HALF = 0.5;
function onbStepUse(I, p) {   // 지금 걸음에 쓸 몫 { 품목: 수 } | null(모름)
  if (!p) return null;
  if (p.use) return p.use;
  if (p.claimStep && I.firstJoin && I.firstJoin.cost) return I.firstJoin.cost;
  if (p.want) return p.want;
  return null;
}
// ★★[T2421 2026-12-27 · PM 카드] 터 재료 — 빈터 권리가 섰는데 아직 터를 못 잡은 손님의 나무 · 돌은 터 값만큼 쓸 몫이다. 배고픔 · 목마름 걸음에서만 내려놓게 하고(68 kg 을 지면 물가까지 0.4배로 걷는다),
//     내려놓은 자리를 기억해 먹고 마신 뒤 다시 모으기보다 먼저 그 더미로 보낸다(종전: 먹고 나면 처음부터 다시 모아 손님 둘 다 60분 안에 터를 못 잡았다).
//   수 = 서버 터 값(`firstJoin.cost`) 그대로 → { 품목: 수 } | null. 터나 집이 섰으면 null. 터 값을 넘긴 몫(삯 돌 640개 따위)은 종전대로 내려놓는다.
function onbLotHold(I) {
  const s = I && I.state, cost = I && I.firstJoin && I.firstJoin.cost;
  return (cost && s && s.lotOk && !I.myLot && !I.homeOwn && !I.packLot) ? cost : null;
}
//   기억은 칸의 단추로 내려놓을 때만(`dropLot.back` — `onbNextPress`) · 다시 이어 붙어도 남고 화면을 새로 열면 잊는다. 바닥 짐은 10분이면 사라지므로(서버 `GROUND_ITEM_LIFETIME_MS`) 그 뒤에는 잊는다.
const ONB_LOT_PILE_MS = 600000, ONB_LOT_PILE_R = 160, ONB_LOT_PILE_SEE = 320, ONB_LOT_PILE_REACH = 48, ONB_LOT_PILE_MISS = 4000;
let onbLotPile = null;   // { x, y, t, n: { 품목: 수 }, miss }
function onbLotPileNote(lot, me) {
  if (!lot || !lot.back || !me) return;
  const now = Date.now();   // [T1310 클라 시계] 내려놓은 뒤 흐른 시간만
  const P = onbLotPile, same = P && now - P.t < ONB_LOT_PILE_MS && Math.hypot(P.x - me.x, P.y - me.y) < ONB_LOT_PILE_R;
  onbLotPile = { x: me.x, y: me.y, t: same ? P.t : now, n: Object.assign({}, same ? P.n : null), miss: 0 };
  onbLotPile.n[lot.item] = (onbLotPile.n[lot.item] | 0) + (lot.n | 0);
}
function onbLotPileTook(lot) {
  const P = onbLotPile;
  if (!P || !lot || !lot.back) return;
  P.n[lot.item] = (P.n[lot.item] | 0) - (lot.n | 0);
  if (!Object.keys(P.n).some((k) => P.n[k] > 0)) onbLotPile = null;
}
function onbLotBack(I) {   // 내려놓은 더미로 돌아가 줍는 칸 | null
  const cost = onbLotHold(I), P = onbLotPile, me = I && I.me;
  if (!cost || !P || !me) return null;
  const now = Date.now();   // [T1310 클라 시계] 내려놓은 뒤 흐른 시간만
  if (now - P.t > ONB_LOT_PILE_MS) { onbLotPile = null; return null; }
  const bag = I.bag || {}, lack = (k) => (cost[k] | 0) - Math.floor(bag[k] || 0), ks = Object.keys(cost).filter((k) => P.n[k] > 0 && lack(k) > 0);
  if (!ks.length) return null;
  const c = conns.get(primaryZoneId), off = I.off || { x: 0, y: 0 }, piles = [], d = (q) => Math.hypot(q.x - me.x, q.y - me.y);
  if (c && c.groundItems) for (const [gid, g] of c.groundItems) { const q = { gid, item: g.item, at: g.droppedAt, x: g.x + off.x, y: g.y + off.y, n: Math.floor(g.count || 0) }; if (ks.indexOf(q.item) >= 0 && q.n > 0 && Math.hypot(q.x - P.x, q.y - P.y) < ONB_LOT_PILE_R) piles.push(q); }
  const T = piles.sort((a, b) => d(a) - d(b))[0] || null;
  if (T) P.miss = 0;
  else if (d(P) < ONB_LOT_PILE_SEE) {   // 다 왔는데 없음(누가 가져감) — 잠깐 보고 잊는다
    if (!P.miss) P.miss = now;
    if (now - P.miss > ONB_LOT_PILE_MISS) { onbLotPile = null; return null; }
  }
  const jo = (w, x, y) => (typeof vvJosa === 'function' ? vvJosa(w, x, y) : x);
  const ko = (k) => (I.itemKo ? I.itemKo(k) : String(k)), base = { stage: 'claim', claimStep: true, use: cost, item: '내려놓은 터 재료 줍기' };
  if (T && d(T) < ONB_LOT_PILE_REACH) {
    const n = Math.min(T.n, lack(T.item)), L = ko(T.item);
    return Object.assign(base, { target: null, btn: 'stash', btnLabel: `${L} ${n}개 줍기`, stashLot: { item: T.item, gid: T.gid, n, back: true }, guide: [`아까 내려놓은 ${L}${jo(L, '이', '가')} 여기 있습니다. 주워서 빈터로 가십시오.`] });
  }
  //   ★[T2426] 더미와 손님 사이에 물 · 바위가 끼면 걷는 길로(가을 어촌1 아홉 번 가운데 넷). 155걸음 안에서 길을 못 찾으면 종전 글
  const at = T || P, W = onbWaySay(I, ONB_REACH_PILE, `${Math.floor((at.x - off.x) / 32)}_${Math.floor((at.y - off.y) / 32)}`, '내려놓은 재료', at), way = W && !W.none ? W : null, w = way || onbWordsWhere(I, '내려놓은 재료', at);
  //   ★[T2481] 거기까지 걷는 초가 짐이 사라질 때까지 남은 초보다 길면(여유 30초) 보내지 않고 새로 모으게 한다. 한번 나선 길은 여유 없이 견준다(길 답이 몇 걸음 달라져 되돌아서지 않게).
  const sec = (way ? way.steps : d(at) / 32) / onbNearSps(I, 0), left = onbPileLeft(T, P, now);
  if (sec + (P.go ? 0 : ONB_LOT_PILE_SPARE) > left) { onbLotPile = null; return null; }
  P.go = true;
  return Object.assign(base, { target: way ? null : { x: at.x, y: at.y }, noun: '내려놓은 재료', guide: [`${w ? w.text + ' ' : ''}아까 내려놓은 ${ks.map((k) => `${ko(k)} ${Math.min(P.n[k], lack(k))}개`).join(' · ')}를 도로 주우십시오. 다시 모으는 것보다 빠릅니다.`] });
}
// ★★[T2431 2026-12-28 · PM 카드] 내려놓은 도구 재료 — 캐는 문(25 kg)은 곡괭이 재료(29 kg)를 진 채로 안 열려 캐기 앞에 돌 · 나무를 내려놓게 하는데, 곡괭이가 닳으면 칸이 그것을 몰라 처음부터 다시 모으게 했다(지난 판 22번 가운데 15번).
//     내려놓기 단추를 누른 자리를 기억해 두고, 도구 칸이 재료를 말할 차례에 셈한다: 더미까지 걷는 초 + 줍는 초 < 그것을 새로 구하는 초(그 자연물까지 걷기 + 캐기 · 벨 연장이 없으면 그 재료 줍기까지)이면 「도로 주우십시오」가 먼저.
//     더미가 모자란 수를 다 못 채우면 그 자연물까지는 어차피 가야 하므로 걷는 몫을 안 셈한다(한 번 캐면 여섯이 들어온다). 어디 있는지 아직 모르는 자연물도 걷는 몫 0.
//   수 = 손님 60분 판에서 잰 값(보고/T2431): 한 번 캐기 · 베기 5초에 여섯 개 · 줍기 단추 3초. 155 = 서버 칸 물음이 찾는 둘레(걸음) — "없다"는 답이면 적어도 그만큼 멀다.
//   잊는 법은 터 재료(`onbLotBack`)와 같다: 10분(서버 바닥 짐 수명) · 가 보니 없으면 4초. 터 재료 기억(`dropLot.back`)과는 따로 둔다.
const ONB_TOOL_DIG_SEC = 5, ONB_TOOL_DIG_N = 6, ONB_TOOL_PICK_SEC = 3, ONB_TOOL_FAR = 155;
let onbToolPiles = [];   // [{ x, y, t, n: { 품목: 수 }, miss, go }]
function onbToolPileNote(lot, me) {
  const T = (typeof uiCfg !== 'undefined' && uiCfg && uiCfg.nextTool) || null;
  if (!lot || lot.back || !me || !T || !((T.via || {})[lot.item] || (T.bare || {})[lot.item])) return;
  const now = Date.now();   // [T1310 클라 시계] 내려놓은 뒤 흐른 시간만
  let P = onbToolPiles.find((q) => now - q.t < ONB_LOT_PILE_MS && Math.hypot(q.x - me.x, q.y - me.y) < ONB_LOT_PILE_R);
  if (!P) onbToolPiles.push(P = { x: me.x, y: me.y, t: now, n: {}, miss: 0, go: false });
  P.n[lot.item] = (P.n[lot.item] | 0) + (lot.n | 0);
}
function onbToolPileTook(lot) {
  const P = (lot && lot.tool) ? onbToolPiles.find((q) => q.t === lot.tool) : null;
  if (!P) return;
  P.n[lot.item] = Math.max(0, (P.n[lot.item] | 0) - (lot.n | 0));
  if (!Object.keys(P.n).some((k) => P.n[k] > 0)) onbToolPiles = onbToolPiles.filter((q) => q !== P);
}
function onbToolFresh(I, st, k, lack, sps) {   // 그 재료를 새로 구하는 { walk, dig(수) } 초
  const T = I.toolCfg || {}, V = T.verbs || {}, w = (T.via || {})[k], src = w ? [w.res] : ((T.bare || {})[k] || []), cell = I.wordsCell > 0 ? I.wordsCell : 32;
  const at = (I.nearRes && src.length) ? I.nearRes(src) : null;
  let steps = (at && !at.cut && !at.land) ? Math.hypot(at.x - I.me.x, at.y - I.me.y) / cell : NaN;
  if (!Number.isFinite(steps) && w && I.reach && ONB_REACH_KINDS[w.res]) { const A = I.reach(w.res); if (A && !A.out) steps = A.ok ? (A.here ? 0 : +A.steps || 0) : ONB_TOOL_FAR; }
  let walk = (steps || 0) / sps;
  if (w && V[w.verb] && !onbToolHas(I, V[w.verb].ok || [], false)) {   // 벨 · 캘 연장부터 만들어야 한다
    const c = ((I.recipes || {})[V[w.verb].make] || {}).cost || {}; for (const q of Object.keys(c)) walk += Math.max(0, c[q] - Math.floor((I.bag || {})[q] || 0)) * ONB_PICK_SEC;
  }
  return { walk, dig: (n) => (w ? Math.ceil(n / ONB_TOOL_DIG_N) * ONB_TOOL_DIG_SEC : n * ONB_PICK_SEC) };
}
function onbToolBack(I, st) {   // 내려놓은 도구 재료를 도로 줍는 칸 | null
  const me = I && I.me, R = (I && I.recipes) || {}, bag = (I && I.bag) || {};
  if (!me || !onbToolPiles.length) return null;
  const now = Date.now();   // [T1310 클라 시계] 내려놓은 뒤 흐른 시간만
  onbToolPiles = onbToolPiles.filter((q) => now - q.t <= ONB_LOT_PILE_MS);
  const made = (st.do === 'fetch' || st.do === 'gather') ? st.make : null, root = (st.from && st.from.craft) || made; if (!root) return null;
  const lack = {}; for (const key of new Set([root, made])) { const c = (key && R[key] && R[key].cost) || {}; for (const k of Object.keys(c)) { const n = c[k] - Math.floor(bag[k] || 0); if (n > 0) lack[k] = Math.max(lack[k] || 0, n); } }
  const c = conns.get(primaryZoneId), off = I.off || { x: 0, y: 0 }, cell = I.wordsCell > 0 ? I.wordsCell : 32, sps = (I.fishPile && I.fishPile.sps > 0) ? I.fishPile.sps : ONB_WALK_SPS, far = (q) => Math.hypot(q.x - me.x, q.y - me.y), fresh = {};
  let B = null;
  for (const P of onbToolPiles.slice()) {
    if (!Object.keys(lack).some((k) => P.n[k] > 0)) continue;
    const on = []; if (c && c.groundItems) for (const [gid, g] of c.groundItems) { const q = { gid, item: g.item, x: g.x + off.x, y: g.y + off.y, n: Math.floor(g.count || 0) }; if (P.n[q.item] > 0 && q.n > 0 && Math.hypot(q.x - P.x, q.y - P.y) < ONB_LOT_PILE_R) on.push(q); }
    if (on.length) P.miss = 0;
    else if (far(P) < ONB_LOT_PILE_SEE) {   // 다 왔는데 없음(누가 가져감) — 잠깐 보고 잊는다
      if (!P.miss) P.miss = now;
      if (now - P.miss > ONB_LOT_PILE_MISS) { onbToolPiles = onbToolPiles.filter((q) => q !== P); continue; }
    }
    let walk = 0, gain = 0; const take = {};
    for (const k of Object.keys(lack)) {
      const m = Math.min(lack[k], on.length ? on.reduce((a, q) => a + (q.item === k ? q.n : 0), 0) : P.n[k] | 0); if (!(m > 0)) continue;
      const F = fresh[k] || (fresh[k] = onbToolFresh(I, st, k, lack[k], sps)), dg = F.dig(lack[k]) - F.dig(lack[k] - m);
      if (!(dg > 0)) continue;   // 몇 개 주워도 캐는 번수가 그대로
      take[k] = m; gain += dg - ONB_TOOL_PICK_SEC; if (m >= lack[k]) walk = Math.max(walk, F.walk);
    }
    if (!Object.keys(take).length) continue;
    const win = (steps) => gain + walk + (P.go ? ONB_TOOL_DIG_SEC : 0) - steps / sps, v = win(far(P) / cell);   // 나선 뒤에는 한 번 캐는 초만큼 더 쳐 준다(걸음 수가 흔들려도 되돌아서지 않게)
    if (v > 0 && (!B || v > B.v)) B = { P, on: on.filter((q) => take[q.item]), take, v, win };
  }
  const drop = () => { if (I.reach) for (const P of onbToolPiles) P.go = false; return null; };
  if (!B) return drop();
  const P = B.P, T = B.on.sort((a, b) => far(a) - far(b))[0] || null, ko = (k) => (I.itemKo ? I.itemKo(k) : String(k)), jo = (w, x, y) => (typeof vvJosa === 'function' ? vvJosa(w, x, y) : x);
  const cost = R[root].cost, L0 = ko(root), list = (f) => Object.keys(cost).map((k) => `${ko(k)} ${f(k)}개`).join(', ');
  const pre = `${L0}${jo(L0, '을', '를')} 만들려면 ${list((k) => cost[k])}가 있어야 합니다. 지금 ${list((k) => Math.floor(bag[k] || 0))}가 있습니다. `;
  const base = { stage: 'tool', item: '내려놓은 재료 도로 줍기', target: null, toolBack: true, step: { do: 'back', what: Object.keys(B.take)[0], verb: null, make: made || root, res: null, from: root } };
  if (T && far(T) < ONB_LOT_PILE_REACH) {
    const n = Math.min(T.n, lack[T.item]), what = `${ko(T.item)} ${n}개`; if (I.reach) P.go = true;
    return Object.assign(base, { btn: 'stash', btnLabel: `${what} 줍기`, stashLot: { item: T.item, gid: T.gid, n, tool: P.t }, guide: [`${pre}아까 내려놓은 ${ko(T.item)}${jo(ko(T.item), '이', '가')} 여기 있습니다. 아래 「${what} 줍기」 단추를 누르십시오.`] });
  }
  const at = T || P, W = onbWaySay(I, ONB_REACH_PILE, `${Math.floor((at.x - off.x) / 32)}_${Math.floor((at.y - off.y) / 32)}`, '내려놓은 재료', at);   // ★[T2426] 물 · 바위가 끼면 걷는 길로
  if (W && (W.none || !(B.win(W.steps) > 0))) { if (W.none) onbToolPiles = onbToolPiles.filter((q) => q !== P); return drop(); }   // 걸어서 못 닿거나 돌아가면 새로 구하는 쪽이 빠름
  if (I.reach) for (const q of onbToolPiles) q.go = q === P;
  return Object.assign(base, { target: W ? null : { x: at.x, y: at.y }, noun: '내려놓은 재료', guide: [`${pre}${W ? W.text + ' ' : ''}아까 내려놓은 ${Object.keys(B.take).map((k) => `${ko(k)} ${B.take[k]}개`).join(' · ')}를 도로 주우십시오. 새로 구하는 것보다 빠릅니다.`] });
}
// ★★[T2430 2026-12-28 · PM 카드] 만들 재료 — 도구 칸은 재료를 `step`(만들 것의 이름)으로만 알려 `onbStepUse` 가 몰랐고, 곡괭이에 쓸 돌 다섯을 「돌 6개 내려놓기」가 버리게 했다(가을 어촌1 이 캐고 버리기를 되풀이).
//     쓸 재료 = 지금 칸이 만드는 것의 레시피 값 + 그것으로 재료를 얻어 만들 것(`step.from`)의 레시피 값. 배고픔 · 목마름 걸음이면 몸이 풀린 뒤 설 칸의 것도(수는 서버 레시피 그대로).
function onbMakeUse(I, p) {   // → { 품목: 수 }
  const R = (I && I.recipes) || {}, out = {}, seen = [];
  const add = (key) => { const c = key && R[key] && R[key].cost; if (!c || seen.indexOf(key) >= 0) return; seen.push(key); for (const k of Object.keys(c)) out[k] = (out[k] || 0) + (+c[k] || 0); };
  const of = (q) => { const st = q && q.step; if (st) { add(st.do === 'craft' ? st.what : st.make); add(st.from); } };
  of(p);
  if (p && p.body && I.state) of(onbNextPlan0(Object.assign({}, I, { bodyNeed: null, reach: null })));   // 서버에 새 칸 물음을 내지 않는다
  return out;
}
function onbSpare(I, p) {   // 가방에서 지금 걸음 몫을 뺀 것 [{ k, n, w, kg }] — 더미 kg 큰 차례
  const W = I && I.weights, bag = (I && I.bag) || {};
  if (!W) return [];
  const use = onbStepUse(I, p), make = onbMakeUse(I, p), hold = (p && p.body) ? {} : (onbLotHold(I) || {}), trip = onbTripHold(I), ko = (k) => (I.itemKo ? I.itemKo(k) : String(k));
  const txt = use ? '' : [(p && p.item) || ''].concat(((p && p.guide) || []).map((x) => (typeof x === 'string' ? x : ''))).join(' ');
  const out = [];
  for (const k of Object.keys(bag)) {
    const w = +W[k] || 0, all = Math.floor(bag[k] || 0);
    if (!(all > 0) || !(w > 0)) continue;
    const keep = Math.max(Math.min(all, (make[k] | 0) + Math.max(hold[k] | 0, trip[k] | 0, use ? Math.ceil(+use[k] || 0) : 0)), (!use && txt.indexOf(ko(k)) >= 0) ? all : 0);   // ★[T2421] 터 재료 · ★[T2430] 만들 재료
    const n = all - keep;
    if (n > 0) out.push({ k, n, w, kg: n * w });
  }
  out.sort((a, b) => (b.kg - a.kg) || (a.k < b.k ? -1 : 1));
  return out;
}
function onbCarryHeavy(I, p) {   // 지금 걸음 몫을 뺀 것 가운데 가장 무거운 더미 { k, n, kg } | null
  const S = onbSpare(I, p);
  return S.length ? { k: S[0].k, n: S[0].n, kg: S[0].kg } : null;
}
function onbLotDrop(I, p) {   // [T2229] 집터에 내려놓을 것 [{ k, n, kg }](두 품목까지) · under = 절반 문턱 밑으로 내려가나 | null
  const LF = I && I.lotFloor, C = I && I.carry, M = I && I.myLotFloor;
  if (!LF || !(LF.half > 0) || !C || !(C.cap > 0) || C.mv == null || !(C.mv < ONB_CARRY_HALF) || !M || !M.seen) return null;
  let over = C.kg - C.cap * LF.half;
  if (!(over > 0)) return null;
  const out = [], but = {};   // ★[T2451] but = 앞 품목에서 이미 덜기로 한 먹을 것(둘을 합쳐도 하루치가 남게)
  for (const r of onbSpare(I, p)) {
    if (out.length >= 2 || over <= 0) break;
    const n = Math.min(r.n, Math.ceil(over / r.w - 1e-9), (I.foodFx || {})[r.k] ? onbFoodSpare(I, r.k, but) : Infinity);
    if (!(n > 0)) continue;
    but[r.k] = n;
    out.push({ k: r.k, n, kg: n * r.w }); over -= n * r.w;
  }
  return out.length ? { list: out, under: over <= 0 } : null;
}
function onbLotFetch(I, p) {   // [T2229] 지금 걸음에 쓸 품목이 모자라고 내 집터 바닥에 있으면 { k, n } | null
  const M = I && I.myLotFloor, use = onbStepUse(I, p), bag = (I && I.bag) || {};
  if (!I || !I.lotFloor || !M || !M.items || !use) return null;
  for (const k of Object.keys(use)) {
    const lack = Math.ceil(+use[k] || 0) - Math.floor(bag[k] || 0), on = M.items[k] | 0;
    if (lack > 0 && on > 0) return { k, n: Math.min(lack, on) };
  }
  return null;
}
// ★[T2418] 지금 걸음에 쓸 것을 손 닿는 내 집터 더미에서 몇 개 줍나 { item, gid, n } | null — 모자란 수 · 그 더미 · 짐 한도까지 · 적어도 하나(먹을 것 `onbStashMeal` 과 같은 꼴)
function onbLotPick(I, p) {
  const fe = onbLotFetch(I, p), M = I && I.myLotFloor, C = I && I.carry;
  if (!fe || !I.me || !Array.isArray(M.piles)) return null;
  const off = I.off || { x: 0, y: 0 }, d = (g) => Math.hypot(g.x + off.x - I.me.x, g.y + off.y - I.me.y);
  const g = M.piles.filter((q) => q.k === fe.k && d(q) < ONB_PICK_R).sort((a, b) => d(a) - d(b))[0], w = I.weights ? +I.weights[fe.k] || 0 : 0;
  if (!g) return null;
  const room = (w > 0 && C && C.cap > 0 && C.kg >= 0 && !p.hutFix && !p.lotTake) ? Math.floor((C.cap - C.kg) / w + 1e-9) : Infinity;
  return { item: fe.k, gid: g.id, n: Math.max(1, Math.min(fe.n, g.n, room)) };   // ★[T2465] 터를 넓힐 몫은 바로 곁에서 쓰므로 한 번에
}
function onbLotBtn(I, p) {   // 그 걸음에 제 단추가 없을 때만 단다
  const G = (p && !p.btn && p.veinStep !== 'pack') ? onbLotPick(I, p) : null;
  if (G) { p.btn = 'stash'; p.stashLot = G; p.btnLabel = `${I.itemKo ? I.itemKo(G.item) : String(G.item)} ${G.n}개 줍기`; }
  return p;
}
function onbCarryLine(I, p) {
  const C = I && I.carry, ko = (k) => (I && I.itemKo ? I.itemKo(k) : String(k));
  if (p && (p.veinStep === 'pack' || p.payPack)) return '';   // ★[T2390] 그 걸음이 이미 짐을 말한다 — 밑줄의 "버리거나 쓰십시오"가 곡식을 버리라는 말이 된다
  const jo = (w, a, b) => (typeof vvJosa === 'function' ? vvJosa(w, a, b) : a);
  const py = onbPayLine(I, p); if (py) return py;   // ★[T2416]
  const fe = onbLotFetch(I, p);
  if (fe) {   // ★[T2418] 더미째 끄는 길 대신 그 수만 줍는 단추(`onbLotPick`)
    const L = ko(fe.k), G = onbLotPick(I, p), head0 = `집터에 둔 ${L} ${fe.n}개를 가져오십시오. `;
    if (G && p.btn === 'stash') return `${head0}${G.n < fe.n ? `한 번에 ${G.n}개씩 나누어 줍습니다. ` : ''}아래 「${L} ${G.n}개 줍기」 단추를 누르면 됩니다.`;
    return head0 + (G ? `가방(I 키)의 바닥 칸에서 ${L} 줄을 오른쪽 누르면 몇 개만 주울 수 있습니다.` : '집터의 그 더미 곁에 서면 줍기 단추가 나옵니다.');
  }
  if (!C || C.mv == null || !(C.mv < ONB_CARRY_SLOW) || !(C.cap > 0)) return '';
  let head = `짐 ${Math.round(C.kg)} kg(가벼울 때 ${Math.round(C.cap)} kg) — 걸음이 느립니다. `, h = null;
  if (C.mv < ONB_CARRY_HALF) {
    h = onbCarryHeavy(I, p);
    head = `짐이 무거워 걸음이 절반입니다(짐 ${Math.round(C.kg)} kg · 가벼울 때 ${Math.round(C.cap)} kg)` + (h ? ` — 가장 무거운 것: ${ko(h.k)} ${h.n}개(${Math.round(h.kg)} kg)` : '') + '. ';
  }
  const dr = onbLotDrop(I, p);
  if (dr) {
    const L0 = ko(dr.list[0].k), what = dr.list.map((r) => `${ko(r.k)} ${r.n}개`).join(' · ');
    return head + `무거운 ${what}${dr.list.length > 1 ? '는' : jo(`${dr.list[0].n}개`, '은', '는')} 집터에 내려놓고 가십시오 — 집터에 둔 짐은 사라지지 않습니다. 가방(I 키)에서 ${L0} 줄을 바닥 칸으로 끌어 놓으면 됩니다(Shift = 10개씩).`;
  }
  const cost = I.firstJoin && I.firstJoin.cost, bag = I.bag || {};
  const lotLoad = !!(p && p.claimStep && cost && Object.keys(cost).every((k) => Math.floor(bag[k] || 0) >= (cost[k] | 0)));
  const hp = lotLoad ? null : onbHeavyPile(I, p);   // ★[T2416] 한 더미가 혼자 한도를 넘음 — 집터 없는 손님의 먹을 것 · 가죽 삯
  if (hp && (!h || h.k === hp.k)) return head + `쓸 만큼만 지고 나머지 ${ko(hp.k)} ${hp.n}개는 집터나 상자에 내려놓으십시오.${I.packLot ? '' : ' 집터를 잡으면 거기 둘 수 있습니다.'}`;
  const qn = (p && p.qItem && !p.deliver && p.use) ? Math.ceil(+p.use[p.qItem] || 0) : 0;   // ★[T2465] 부탁 몫이 혼자 걸음 곡선의 바닥까지 — 나눠 내도 삯의 합이 같다(서버 T2389)
  if (qn * ((I.weights && +I.weights[p.qItem]) || 0) > ONB_LOAD_CURVE[ONB_LOAD_CURVE.length - 1][0] * C.cap && Math.floor(bag[p.qItem] || 0) > 0) return `${head}한 번에 다 지고 걷기 어려운 양입니다. 모은 만큼 먼저 내고 나머지는 나누어 나르십시오. 나누어 내도 삯은 같습니다.`;
  return head + (lotLoad ? '터 값은 한 번에 들고 가야 합니다.' : '지금 걸음에 안 쓰는 것은 버리거나 쓰십시오.');
}
// ★★[T2416 2026-12-27 · PM 카드] 무거운 삯 — 피라미 1개를 내고 돌 640개(2,560 kg)를 받은 손님이 끝까지 걸음 0.4배로 걸었다(보고/T2412 6절). 삯 값은 그대로 · 말만 더한다.
//   ① 내기 전 — 부탁 줄의 삯이 지금 짐 여유를 넘으면 한 줄(칸 밑 짐 줄 · 게시판 줄이 같이 부른다). 수 = 서버가 준 것만: 삯 `rewN` · 품목 kg 표 · 짐 줄(`carry`). 넘지 않으면 ''.
function onbPayTxt(r, W, C, ko) {
  const k = r && (r.take || r.rewItem), n = Math.floor(+(r && (r.rewN != null ? r.rewN : r.rewQty)) || 0), w = +((W || {})[k]) || 0;
  if (!k || !(n > 0) || !(w > 0) || !C || !(C.cap > 0)) return '';
  const what = `삯 ${ko(k)} ${n}개(${Math.round(n * w)} kg)`, kg = +C.kg || 0;
  if (n * w > C.cap) return `${what}는 한 번에 다 지고 다니기 어렵습니다.`;
  return (kg <= C.cap && n * w > C.cap - kg) ? `${what}까지 지면 짐이 ${Math.round(C.cap)} kg을 넘어 걸음이 느려집니다.` : '';   // 이미 넘은 짐은 짐 줄이 말한다
}
//   ② 받은 뒤 — 걸음이 느린 띠(`ONB_CARRY_SLOW`)이고 한 더미가 혼자 짐 한도를 넘으면 { k, n: 내려놓을 수, kg } | null.
//      남길 몫 = 만들 재료(`onbMakeUse` · T2430)에 더해 지금 걸음에 쓸 수(`onbStepUse`) · 아직 못 잡은 터의 터 값(`onbLotHold` · T2421) · 나머지 짐을 지고도 한도 안에 드는 수 · 걸음 글이 그 이름을 말하면 한도 하나치 가운데 가장 큰 것.
//   ★[T2465] 부탁이 받는 다른 꼴(가려낸 구리 …) · 광석 부탁에 쓸 캔 돌덩이도 그 부탁의 몫이다(캐기 앞 짐 덜기 `onbVeinPack` 과 같은 뜻)
function onbAskAlso(I, p, k) {
  if (!p || !p.qItem) return false;
  if (k === 'ore_chunk') return onbIsOre(p.qItem);
  const bd = I.boards ? I.boards(p.qVid != null ? p.qVid : p.gate) : null;
  return ((bd && bd.rows) || []).some((r) => r && Array.isArray(r.give) && r.give.indexOf(k) >= 0 && (r.item === p.qItem || r.give.indexOf(p.qItem) >= 0));
}
//   ★[T2492] 불 나무를 다 갖추고 물가로 가다 목이 말라 「물 마시기」가 끼면 그 칸은 쓸 몫을 모른다 — 마신 바로 뒤 칸이 불 놓기면 그 몫을 지킨다(가을 광산4 · 봄 농촌2 에서 내려놓고 또 벴다). 서버에 새 칸 물음을 내지 않는다
function onbSipFire(I, p) {
  if (!p || p.body !== 'thirst') return null;
  const q = onbNextPlan0(Object.assign({}, I, { bodyNeed: Object.assign({}, I.bodyNeed, { thirst: 0 }), reach: I.reach ? (k, i, v, n) => I.reach(k, i, v, n, true) : null })); return (q && q.fireReady && q.use) || null;
}
function onbHeavyPile(I, p) {
  const C = I && I.carry, W = I && I.weights, bag = (I && I.bag) || {};
  if (!C || !(C.cap > 0) || !(C.mv < ONB_CARRY_SLOW) || !W) return null;
  let top = null;
  for (const k of Object.keys(bag)) { const n = Math.floor(bag[k] || 0), w = +W[k] || 0; if (n * w > C.cap && (!top || n * w > top.kg)) top = { k, all: n, w, kg: n * w }; }
  if (!top || (p && p.qItem === top.k) || onbAskAlso(I, p, top.k)) return null;
  const use = onbStepUse(I, p) || onbSipFire(I, p), ko = I.itemKo ? I.itemKo(top.k) : String(top.k);
  const said = !use && !!p && [p.item || ''].concat((p.guide || []).filter((x) => typeof x === 'string')).join(' ').indexOf(ko) >= 0;
  const keep = Math.max(use ? Math.ceil(+use[top.k] || 0) : 0, (p && p.body) ? 0 : (onbLotHold(I) || {})[top.k] | 0, onbTripHold(I)[top.k] | 0) + (onbMakeUse(I, p)[top.k] | 0);   // ★[T2430] 만들 재료는 터 값에 더한다
  const n = Math.min((I.foodFx || {})[top.k] ? onbFoodSpare(I, top.k) : Infinity, top.all - Math.max(keep, Math.floor((C.cap - (C.kg - top.kg)) / top.w + 1e-9), said ? Math.floor(C.cap / top.w + 1e-9) : 0, ONB_PACK_KEEP[top.k] || 0, (I.foodFx || {})[top.k] ? ONB_PACK_FOOD : 0));   // ★[T2451] 하루치 밑으로는 안 던다
  return n > 0 ? { k: top.k, n, kg: n * top.w } : null;
}
//      집터에 섰으면 그 자리에 · 집터가 있으면 집터로(목마름 · 배고픔 걸음은 안 끊는다) · 집터가 없으면 둘레에서 다시 얻는 것(돌 · 나무 …)만 그 자리에. 그 밖(먹을 것 · 가죽)은 버리라 하지 않고 짐 줄(`onbCarryLine`)이 말한다.
//   ★★[T2465] 재료를 구하러 나선 길(쓸 몫 `use` 가 아직 모자람)에서 남는 것만 덜러 집터까지 갔다 다시 나오나 — 걷는 초가 짧을 때만(걸음 배수 `onbLoadMul`). 아니면 마저 모아 한 번에 돌아간다.
//     구할 자리를 아직 모르면 집터까지만큼 멀다고 본다.
function onbPackGo(I, p, H, walk) {   // ★[T2473] walk = 집터까지 걷는 걸음(서버 답 · 없으면 곧은 거리)
  const use = p.body ? null : p.use, bag = I.bag || {}, W = I.weights || {}, C = I.carry, me = I.me, L = I.packLot;
  const V = (I.homeOwn && me && !p.body && p.tripStep && p.trip && !p.trip.back && p.trip.from != null && I.anchor) ? I.anchor(p.trip.vid) : null;
  if (V) {   // ★[T2509] 다음 이웃으로 곧장 가는 길 — 집에 들러 덜고 가는 쪽이 짧을 때만(아니면 집 가까이를 지날 때 되돌아섰다)
    const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), u = (kg) => onbLoadMul(kg / C.cap), h = Math.max(d(me, L), (walk || 0) * (I.wordsCell || 0)), b = d(V, L);
    return h / u(C.kg) + 2 * b / u(C.kg - H.kg) < d(me, V) / u(C.kg) + b / u(C.kg);
  }
  if (!use || !me) return true;
  const add = Object.keys(use).reduce((a, k) => a + Math.max(0, use[k] - Math.floor(bag[k] || 0)) * (+W[k] || 0), 0); if (!(add > 0)) return true;
  const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), v = (kg) => onbLoadMul(kg / C.cap), home = Math.max(D(me, L), (walk || 0) * (I.wordsCell || 0)), t = p.heldAt || p.target, go = t ? D(me, t) : home, back = t ? Math.max(D(t, L), home - go) : home, kg = C.kg, less = kg - H.kg;
  return home / v(kg) + back / v(less) + back / v(less + add) < go / v(kg) + back / v(kg + add);
}
//   ★★[T2465 덧 2026-12-30 · PM] 집터까지 걷는 길이 없으면(막힘 · 찾는 둘레 밖) 곧은 쪽으로 보내지 않고 가린 칸을 그대로 둔다 — 여름 광산4 손님이 이웃 마을에서 돌아오다 강 건너 집터를 곧은 쪽으로만 듣고 22분을 섰다.
//     그때 가린 칸 「마을로 돌아가기」는 걷는 길 522걸음을 알고 있었다. 그 길 물음과 집터 물음은 같은 자리(`spot`)를 쓰므로, 돌아오는 길이 그 물음을 쓰는 동안은 집터를 따로 묻지 않는다(집터는 그 마을에 있다).
//     "없음"은 그 자리에서 몇 걸음 안에서는 다시 묻지 않는다 — 가린 칸이 같은 물음을 쓰면 두 글이 번갈아 뜬다.
let onbPackNo = null;   // 집터 길이 없다고 들은 자리 { key: 집터 칸, x, y }
//   ★★[T2473 2026-12-31 · PM 카드] 걷는 길을 아는 칸 = 물음표(`reach`)를 단 칸만이 아니라 「마을로 돌아가기」도(그 길은 글을 붙일 때 따로 묻는다). 먼 집터 답은 30초 넘게 걸리므로 그동안 곧은 쪽 글이 도는 길을 가렸다.
//     답이 와도 도는 길이 길면 다시 견준다 — 곧게 84걸음 · 걸어서 522걸음인 집터로 재료 걸음을 끊고 보내지 않게.
function onbStepWay(I, p) {   // 그 칸이 지금 걷는 길을 말할 수 있나
  if (p.reach) return true;
  const g = p.backVid != null ? p.backVid : p.gate, a = (g != null && (!p.tripStep || p.backVid != null) && p.target && I.anchor) ? I.anchor(g) : null;
  if (!a || !(Math.hypot(a.x - p.target.x, a.y - p.target.y) < 1)) return false;
  const A = I.reach(ONB_REACH_HOME, String(g)); return !!(A && A.item === String(g) && A.ok && !A.out);
}
function onbPackShut(I, p, H) {
  const L = I.packLot, me = I.me, off = I.off || { x: 0, y: 0 }, cell = I.wordsCell; if (!L || !me || !I.reach || !(cell > 0)) return false;
  if (p.tripStep && p.trip && p.trip.back && p.reach !== ONB_REACH_TRIP) return true;
  const key = `${Math.floor((L.x - off.x) / cell)}_${Math.floor((L.y - off.y) / cell)}`, N = onbPackNo;
  if (N && N.key === key && Math.hypot(N.x - me.x, N.y - me.y) < ONB_HUT_REED_R * cell) return !N.out || onbStepWay(I, p);
  onbPackNo = null;
  const A = I.reach(ONB_REACH_SPOT, key); if (!A || A.item !== key) return onbStepWay(I, p);   // 답 전 — 걷는 길을 아는 칸이면 그대로(두 글이 번갈아 스치지 않게)
  if (A.ok || A.line) return !!(H && A.around && +A.steps > 0 && !onbPackGo(I, p, H, +A.steps));
  onbPackNo = { key, x: me.x, y: me.y, out: !!A.out };
  return !A.out || onbStepWay(I, p);   // 둘레 밖이면 막혔는지 모른다 — 걷는 길을 아는 칸만 남긴다
}
//   ★★[T2467 ㉱ 2026-12-30 · PM 카드] 배고파서 하는 먹을 것 걸음(불 피우기 · 굽기 · 받기 · 낚기)은 끝낸 뒤에 던다 — 급한 몸(`p.body`)이 아닌 배고픔 첫 단계의 「먹을 것 마련」은 이 표지가 없어서,
//     봄 광산4 손님이 16걸음 앞에서 불을 놓으려다 모닥불 나무 때문에 212걸음 뒤 집터로 되돌아갔다(보고/T2462). 배가 안 고파도 이미 불 앞에서 하는 걸음(불 · 굽기 · 받기)은 같다. 집터에 섰으면 그 자리에서 던다(종전).
const ONB_FOOD_FIRE = { fire: 1, cook: 1, collect: 1, cooking: 1 };
function onbFoodStep(I, p) { return !!p.selfFood && (((I.bodyNeed || {}).hunger | 0) >= 1 || !!ONB_FOOD_FIRE[p.selfFood]); }
function onbPayPack(I, p) {
  if (!p || p.btn || p.deliver || p.veinStep === 'pack') return p;
  if (p.fireReady && !(I.lotFloor && I.packLot)) return p;   // ★[T2492] 불부터 놓는다 — 놓으면 그만큼 짐이 준다. 제 집터가 있으면 종전 차례(집터에 섰으면 거기 덞 · 불 몫은 `use` 가 지킴)
  if (p.step && p.step.do === 'craft') return p;   // ★[T2430] 재료가 다 있으면 만드는 것이 먼저 — 선 자리에서 만들고, 만들면 짐이 준다
  const H = onbHeavyPile(I, p); if (!H) { const waste = onbWasteOff(I, p); if (waste) return waste; return onbHaulOff(I, p) || p; }   // ★[T2488] · ★[T2497]
  const T = I.toolCfg || {}, home = !!(I.lotFloor && I.packLot), on = home && I.packLot.on, L = I.itemKo ? I.itemKo(H.k) : String(H.k), what = `${L} ${H.n}개`;
  if (home && !on && (p.body || onbFoodStep(I, p) || (p.stage === 'build' && !p.target && !p.heldAt && !p.spotWay))) return p;   // 선 자리에서 짓는 걸음은 걷지 않는다 — 짐 줄만 말한다
  if (!home && !(ONB_PACK_KEEP[H.k] || (T.bare || {})[H.k] || (T.via || {})[H.k])) return p;
  if (home && !on && (!onbPackGo(I, p, H) || onbPackShut(I, p, H))) return p;   // ★[T2465]
  const why = `짐이 무거워 걸음이 느립니다(짐 ${Math.round(I.carry.kg)} kg · 가벼울 때 ${Math.round(I.carry.cap)} kg). 쓸 만큼만 지고 나머지 ${what}는 `;
  const keep = '집터에 둔 짐은 사라지지 않지만 다른 사람이 주울 수 있습니다. 내 상자가 있으면 상자에 넣어도 됩니다.';
  const base = { stage: 'self', item: '무거운 짐 내려놓기', place: p.place, target: null, payPack: true }, drop = { btn: 'drop', btnLabel: `${what} 내려놓기`, dropLot: { item: H.k, n: H.n } };
  if (on) return Object.assign(base, drop, { guide: [`${why}여기 내 집터에 내려놓으십시오. ${keep}`] });
  if (!home && p.body && (onbLotHold(I) || {})[H.k] && onbDropIdle(I, p, H)) return p;   // ★[T2481] 바로 곁에서 먹고 마실 것이면 내려놓고 줍는 초가 더 든다
  if (!home && p.body && (onbLotHold(I) || {})[H.k]) {   // ★[T2421] 터 재료 — 자리를 기억해 두고 먹은 뒤 다시 보낸다
    drop.dropLot.back = true;
    return Object.assign(base, drop, { guide: [`${why}여기 내려놓으십시오. 먹고 마신 뒤 이 자리로 돌아와 도로 주우면 됩니다. 땅에 둔 짐은 10분이면 사라집니다.`] });
  }
  if (!home) return Object.assign(base, drop, { guide: [`${why}여기 내려놓으십시오. 땅에 둔 짐은 시간이 지나면 사라지지만 둘레에서 다시 얻을 수 있습니다.`] });
  const sw = onbSpotSay(I, '내 집터', I.packLot), w = sw || onbWordsWhere(I, '내 집터', I.packLot);   // ★[T2428]
  return Object.assign(base, { target: sw ? null : { x: I.packLot.x, y: I.packLot.y }, noun: '내 집터', guide: [`${w ? w.text + ' ' : ''}${why}집터에 내려놓으십시오. ${w ? '' : '내 집터는 화살표 쪽입니다. '}${keep}`] });
}
// ★★[T2488 2026-12-31 · PM 카드] 나뉜 무거운 짐은 집터에 두고 간다 — 위의 칸은 물건 하나의 더미가 25 kg 을 넘을 때만 선다.
//     왜(보고/T2484 ㉯): 임업1 네 판이 돌 20 · 나무 15 · 자갈 14 · 서까래 9 kg 처럼 나뉜 56 ~ 71 kg 을 말없이 지고 200걸음 밖 갈대밭과 물을 오갔다(한 판에 최대 6.7분 · 겨울 둘째 판은 집을 못 지음).
//   제 집터에 섰을 때만. 두고 갈 것 = 이 걸음에 안 드는 것 전부의 합 — 다녀오는 초(짐 배수 `onbLoadMul`)가 줄어드는 몫이 더미마다 단추 두 번(놓기 · 줍기)보다 클 때만. 몫이 단추 초보다 작은 더미는 뺀다.
//   돌아오는 몫은 집터로 돌아올 걸음(움집을 짓는 중 · 먹고 마시기)만 센다. 가는 자리를 모르면 안 선다.
//   지고 가는 것: 이 걸음에 쓸 몫(`onbSpare`) · 먹을 것 · 물그릇 · 연장(가방 수에 안 든다) · 이웃에 낼 몫 · 부탁 물건 · 잔가지 · 풀 · 자갈 셋씩. 먹고 마신 뒤 바로 할 일에 쓸 것도(나무를 두고 물로 가면 물가에서 나무를 또 벤다) — 집터에서 움집을 올리는 단계 몫만 두고 간다.
//   집터 바닥 짐은 안 사라지고(서버 `T2224` · 그 켬이 없으면 안 선다), 움집 단계는 둔 것을 가진 것으로 센다(`onbHomePlan` · `onbHutAhead`) → 다시 캐거나 만들지 않고 돌아와 줍는다.
const ONB_HAUL_BTN = 6;   // 초 — 놓기 단추 + 줍기 단추(손님 60분 판: 하나 3초)
//   갈대 칸은 물음표 없이 글로만 걸음을 말한다 — 받아 둔 답에서 읽는다. 물가에서 받은 "5걸음"은 집터에 돌아온 뒤 새 답이 올 때까지 남으므로(겨울 임업1 두 판), 걸어온 만큼 어긋나면 그 갈대까지 곧은 거리로 본다.
function onbReedAt(I) { return onbAnsAt(I, I.reedWas ? I.reedWas() : null); }
//   ★[T2492] 나무 · 바위 칸도 같다 — 걸음을 글에만 적는다(`onbLookTxt`). 겨울 어촌1 이 집터에서 자갈 39개(23 kg)를 진 채 132걸음 밖 나무로 나선 까닭(보고/T2492 2절). 새로 묻지 않고 받아 둔 답만 읽는다
function onbResAt(I, p) {
  const ko = (k) => (I.itemKo ? I.itemKo(k) : String(k)), k = (!p.target && !p.reach && I.reach) ? [ONB_REACH_TREE, ONB_REACH_ROCK].find((q) => p.noun === ko(q)) : null;
  return k ? onbAnsAt(I, I.reach(k, null, null, null, true)) : null;
}
function onbAnsAt(I, A) {   // → { x, y, steps } | null
  const me = I.me, off = I.off || { x: 0, y: 0 }, cell = I.wordsCell > 0 ? I.wordsCell : 32; if (!A || !A.ok || A.out || !me) return null;
  const x = (A.here ? A.x : A.ex) + off.x, y = (A.here ? A.y : A.ey) + off.y; if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  const gone = Number.isFinite(A.x) ? Math.hypot(A.x + off.x - me.x, A.y + off.y - me.y) / cell : 0;
  return { x, y, steps: Math.max(Math.hypot(x - me.x, y - me.y) / cell, (A.here ? 0 : +A.steps || 0) - gone) };
}
function onbHaulOff(I, p) {
  const C = I.carry, L = I.packLot, s = I.state || {}, use = onbStepUse(I, p) || {};
  if (!I.lotFloor || !L || !L.on || !C || !(C.cap > 0) || !(C.kg > C.cap) || s.own || p.hutFix) return null;
  const F = onbGoAt(I, p), f = F ? F.steps : 0; if (!(f > 0)) return null;
  const fed = p.body || p.selfFood || p.stage === 'eat', q = fed ? onbNextPlan0(Object.assign({}, I, { bodyNeed: null, reach: null })) : null, qu = (q && q.noun !== '움집터' && !q.lotTake) ? onbStepUse(I, q) || {} : {};   // 서버에 새 칸 물음을 내지 않는다
  const FX = I.foodFx || {}, raw = {}, home = {}, FL = I.firstLot || {}; for (const r of Object.values(I.cookRecipes || {})) if (r && r.forItem) raw[r.forItem] = 1;
  if (!I.myHut) for (const o of [].concat(((FL.stages || {}).small || []).map((x) => x.need), Object.values(FL.recipes || {}).map((x) => x.from))) for (const k of Object.keys(o || {})) home[k] = 1;   // 여기서 쓸 재료 — 이것부터 두고 간다
  let S = [];
  for (const r of onbSpare(I, p)) {
    if (raw[r.k] || (FX[r.k] && +FX[r.k].hunger > 0) || r.k === ONB_VESSEL || r.k === ONB_BRINE || [p, q].some((x) => x && x.qItem && !x.homeStep && (x.qItem === r.k || onbAskAlso(I, x, r.k)))) continue;
    const all = Math.floor(I.bag[r.k] || 0), n = Math.min(r.n, 99, all - Math.max(ONB_PACK_KEEP[r.k] | 0, Math.ceil(+qu[r.k] || 0))); if (n > 0) S.push({ k: r.k, n, kg: n * r.w });
  }
  const back = (p.homeStep || fed || !I.myHut) ? f : 0, W = I.weights || {}, add = Object.keys(use).reduce((a, k) => a + Math.max(0, use[k] - Math.floor(I.bag[k] || 0)) * (+W[k] || 0), 0);
  const sec = (L1) => { const kg = C.kg - L1.reduce((a, r) => a + r.kg, 0); return (f / onbLoadMul(kg / C.cap) + back / onbLoadMul((kg + add) / C.cap)) / ONB_WALK_SPS; };
  for (;;) {   // 덜어도 단추 초만큼 안 빨라지는 더미를 하나씩 뺀다(걸음 곡선의 바닥이 평평해 하나씩 더하면 셈이 멈춘다)
    if (!S.length) return null;
    const t = sec(S), g = S.map((r) => ({ r, v: sec(S.filter((x) => x !== r)) - t })).sort((a, b) => a.v - b.v || a.r.kg - b.r.kg)[0];
    if (g.v >= ONB_HAUL_BTN) break;
    S = S.filter((x) => x !== g.r);
  }
  S.sort((a, b) => ((home[b.k] | 0) - (home[a.k] | 0)) || (b.kg - a.kg));
  const ko = (k) => (I.itemKo ? I.itemKo(k) : String(k)), H = S[0], what = `${ko(H.k)} ${H.n}개`, rest = S.slice(1).map((r) => `${ko(r.k)} ${r.n}개`);
  return { stage: 'self', item: '무거운 짐 내려놓기', place: p.place, target: null, payPack: true, haul: true, btn: 'drop', btnLabel: `${what} 내려놓기`, dropLot: { item: H.k, n: H.n },
    guide: [`짐이 무거워 걸음이 느립니다(짐 ${Math.round(C.kg)} kg · 가벼울 때 ${Math.round(C.cap)} kg). 다음 걸음은 ${Math.round(f)}걸음입니다. 거기서 안 쓰는 ${what}는 여기 내 집터에 두고 가십시오. ${rest.length ? `그다음은 ${rest.join(' · ')}입니다. ` : ''}집터에 둔 짐은 사라지지 않지만 다른 사람이 주울 수 있습니다.`] };
}
function onbGoAt(I, p) { return p.heldAt || (p.noun === ONB_REED_NOUN && !p.target && onbReedAt(I)) || onbResAt(I, p) || onbNearAt(I, p); }   // 다음 걸음의 자리와 걸음 수 — 갈대 · 나무와 바위 · 목표
// ★★[T2497 2027-01-01 · PM 카드] 연장을 다 만든 뒤 남는 돌은 선 자리에 내려놓는다 — 위의 칸은 제 집터 위에서만 서서, 임업1 손님이 곡괭이 · 도끼를 만들고 남은 돌 다섯(20 kg)을 진 채 237걸음 밖 갈대밭에 다녀왔다(보고/T2493 5절 ③ · 여름 5.0분 · 가을 3.6분).
//   두고 갈 것 = 둘레에서 다시 얻는 것 가운데 움집의 어느 단계에도, 아직 없는 연장에도, 부탁(다녀오는 것 · 받은 판의 줄)에도 안 드는 것. 움집이 서기 전까지만. 다시 안 주우므로 집터까지 되돌아가지 않는다.
//   걷는 초 = 가는 길 + 거기서 집터로 돌아오는 길(짐 배수까지). 그 아낌이 `ONB_HAUL_BTN` 초보다 짧으면 말하지 않는다 — 갈대가 가까우면 그대로 간다.
function onbWasteOff(I, p) {
  const C = I.carry, L = I.packLot, s = I.state || {}, FL = I.firstLot || {}, T = I.toolCfg || {}, me = I.me, cell = I.wordsCell > 0 ? I.wordsCell : 32;
  if (!I.lotFloor || !L || L.on || !me || !C || !(C.cap > 0) || !(C.kg > C.cap) || s.own || I.myHut || p.hutFix || (I.hutFix && !I.mySite)) return null;
  const ST = (FL.stages && (I.mySite && !I.mySite.small ? FL.stages.big : FL.stages.small)) || null, RC = FL.recipes || {}, FX = I.foodFx || {}; if (!ST) return null;
  const F = onbGoAt(I, p), f = F ? F.steps : 0; if (!(f > 0)) return null;
  const want = {}, add = (o) => { for (const k of Object.keys(o || {})) want[k] = 1; };   // 집과 연장에 드는 것
  for (const x of ST) add(x && x.need); for (const r of Object.values(RC)) add(r && r.from);
  for (const t of [I.mySite ? null : (ST[0] || {}).tool].concat(Object.values(RC).map((r) => r && r.tool))) if (t && !onbToolHas(I, [t], false)) add(((I.recipes || {})[t] || {}).cost);
  const ask = (k) => p.qItem === k || onbAskAlso(I, p, k) || [s.vid, I.trip && I.trip.vid].some((v) => { const b = v != null && I.boards ? I.boards(v) : null; return ((b && b.rows) || []).some((r) => r && (r.item === k || (Array.isArray(r.give) && r.give.indexOf(k) >= 0))); });
  const back = Math.max(0, F.x != null ? Math.hypot(F.x - L.x, F.y - L.y) / cell : Math.hypot(me.x - L.x, me.y - L.y) / cell), use = onbStepUse(I, p) || {}, W = I.weights || {}, more = Object.keys(use).reduce((a, k) => a + Math.max(0, use[k] - Math.floor((I.bag || {})[k] || 0)) * (+W[k] || 0), 0);
  const sec = (off) => (f / onbLoadMul((C.kg - off) / C.cap) + back / onbLoadMul((C.kg - off + more) / C.cap)) / ONB_WALK_SPS;
  for (const r of onbSpare(I, p)) {
    if (want[r.k] || FX[r.k] || !((T.via || {})[r.k] || (T.bare || {})[r.k]) || ask(r.k)) continue;
    const n = Math.min(r.n, 99, Math.floor(I.bag[r.k] || 0) - (ONB_PACK_KEEP[r.k] | 0)); if (!(n > 0) || !(sec(0) - sec(n * r.w) >= ONB_HAUL_BTN)) continue;
    const ko = I.itemKo ? I.itemKo(r.k) : String(r.k), what = `${ko} ${n}개`;
    return { stage: 'self', item: '무거운 짐 내려놓기', place: p.place, target: null, payPack: true, waste: true, btn: 'drop', btnLabel: `${what} 내려놓기`, dropLot: { item: r.k, n },
      guide: [`짐이 무거워 걸음이 느립니다(짐 ${Math.round(C.kg)} kg · 가벼울 때 ${Math.round(C.cap)} kg). 다음 걸음은 ${Math.round(f)}걸음이고 거기서 집터까지는 ${Math.round(back)}걸음입니다. ${what}는 움집에도 연장에도 더 들지 않으니 여기 내려놓고 가십시오. 땅에 둔 짐은 시간이 지나면 사라지지만 둘레에서 다시 얻을 수 있습니다.`] };
  }
  return null;
}
function onbPayLine(I, p) {   // ① 의 칸 쪽 — 내는 걸음이면 그 부탁 줄의 삯 무게 한 줄 | ''
  if (!p || !p.deliver || !I || !I.boards) return '';
  const bd = I.boards(p.qVid != null ? p.qVid : p.gate), r = ((bd && bd.rows) || []).find((x) => x && (x.item === p.qItem || (Array.isArray(x.give) && x.give.indexOf(p.qItem) >= 0)));
  const t = onbPayTxt(r, I.weights, I.carry, (k) => (I.itemKo ? I.itemKo(k) : String(k)));
  return t ? `${t} ${/어렵습니다\.$/.test(t) ? '받으면 쓸 만큼만 지고 나머지는 내려놓으십시오.' : ''}`.trim() : '';
}
// [T2229] 내 집터(개인 사유지) 바닥 짐 — 본 칸의 내 사유지 · 그 위 바닥 짐 품목 수(서버가 보낸 `groundItems` · `claims` 읽기만) | null
function onbMyLotFloor(c) {
  if (!c || !c.claims) return null;
  const who = (typeof myPlayerId !== 'undefined' && myPlayerId) || (typeof myUsername !== 'undefined' && myUsername) || null;
  if (!who) return null;
  const mine = [];
  for (const cl of c.claims.values()) if (cl && cl.ownerPid === who && cl.kind === 'personal' && (cl.state || 'active') !== 'free') mine.push(cl);
  if (!mine.length) return null;
  const items = {}, piles = [];
  if (c.groundItems) for (const g of c.groundItems.values()) {
    if (!g || !g.item || !(g.count > 0) || g.inst || g.tool) continue;
    if (mine.some((cl) => g.x >= cl.x && g.x < cl.x + cl.w && g.y >= cl.y && g.y < cl.y + cl.h)) { items[g.item] = (items[g.item] || 0) + g.count; piles.push({ id: g.id, k: g.item, n: g.count, x: g.x, y: g.y }); }
  }
  //   ★[T2236 · T2229 고침] "보인다" = 내 집터가 둘레(`ONB_LOT_SEEN` px) 안 — 종전엔 존이 실은 터 목록에 있기만 하면 참이라
  //     임업2 손님이 4,600 px(약 145칸) 밖에서 "집터에 내려놓고 가십시오" 를 듣고 되돌아가다 막혔다(T2236 판). 가져오기 줄은 멀어도 그대로(쓸 것이 거기 있다).
  const me = (typeof myAbsPredicted !== 'undefined' && myAbsPredicted) || null, ox = (c.meta && c.meta.worldOffsetX) || 0, oy = (c.meta && c.meta.worldOffsetY) || 0;
  const near = !!me && mine.some((cl) => Math.hypot(Math.max(ox + cl.x - me.x, 0, me.x - (ox + cl.x + cl.w)), Math.max(oy + cl.y - me.y, 0, me.y - (oy + cl.y + cl.h))) <= ONB_LOT_SEEN);
  return { seen: near, items, piles };
}
const ONB_PICK_R = 80;      // [T2418] 줍기 손 닿는 거리 = 서버 `pickup_item` (하네스가 맞댐)
const ONB_LOT_SEEN = 480;   // [T2236] 집터가 "보인다"(화면 반 폭 남짓 · 15칸)
function onbEnsureNext() {
  let el = document.getElementById('onbNext');
  if (el) return el;
  const host = document.getElementById('game') || document.body;
  el = document.createElement('div');
  el.id = 'onbNext';
  el.className = 'hidden';
  el.innerHTML = '<div class="pane-head"><span>지금 할 일</span><span id="onbNextPlace" class="ph-sub ph-key"></span></div>'
    + '<div class="onb-next-body"><span id="onbNextArrow" class="onb-next-arrow"></span>'
    + '<div class="onb-next-text"><div id="onbNextItem" class="onb-next-item"></div><div id="onbNextLand" class="onb-next-land hidden"></div><div id="onbNextGuide" class="onb-next-guide"></div><div id="onbNextCarry" class="onb-next-land hidden"></div>'
    + '<button id="onbNextBtn" type="button" class="onb-next-btn hidden"></button></div></div>';   // ★[T1086] 단추 하나(마을 가입 · 터 잡기)
  host.appendChild(el);
  const bt = document.getElementById('onbNextBtn');
  if (bt && bt.addEventListener) {   // ★[T1086] 누를 때 초점을 안 가져간다(초점이 남으면 다음 Enter · Space 가 단추를 또 누른다)
    bt.addEventListener('mousedown', (e) => e.preventDefault());
    bt.addEventListener('click', () => { let lot = null; try { lot = bt.dataset.lot ? JSON.parse(bt.dataset.lot) : null; } catch (e) {} onbNextPress(bt.dataset.act, lot); if (bt.blur) bt.blur(); });
  }
  return el;
}
// ★[T2188] 게시판 줄 받기 — `30-n-net` 의 `village_board` 가 판 창보다 먼저 부른다. 칸이 조용히 물은 판이면 참(판 창을 안 연다 · 종전 판은 늘 거짓 = 창 그대로).
function onbBoardTake(bd) {
  if (!bd || bd.vid == null) return false;
  onbBoards[bd.vid] = { rows: Array.isArray(bd.rows) ? bd.rows : [], nbr: Array.isArray(bd.nbr) ? bd.nbr : [], at: Date.now() };   // [T1310 클라 시계] 판을 받은 때(다시 물을 간격만)
  onbHeardNote(bd.vid);   // ★[T2447]
  const quiet = !!(onbBoardAsk && onbBoardAsk.vid === bd.vid && Date.now() - onbBoardAsk.t < ONB_BOARD_ASK_MS);   // [T1310 클라 시계] 물은 뒤 몇 초 안의 답인가
  if (quiet) onbBoardAsk = null;
  return quiet;
}
// ★[T2188] 마을 목소리 안(서버 게시판 문 `_villageNear` 260px = 클라 `evNearVid` 같은 자)에 섰고 그 마을 판이 없거나 낡았으면 한 번 묻는다 — 종전 동사 `village_board` 그대로(새 짐 0)
const ONB_BOARD_ASK_MS = 5000, ONB_BOARD_STALE_MS = 60000;
function onbBoardPeek(I) {
  const vid = I && I.nearVid;
  if (vid == null || typeof sendPrimary !== 'function') return;
  if (!(onbGreetGot && onbGreetGot.quest) && !I.homeOwn && !(onbNoLot(I, I.state) && (onbGreetGot || I.trip || I.state.firstDone))) return;   // ★[T2414] 인사를 받은 빈터 없는 손님도(이웃 마을 부탁이 그 판에 실린다)   // ★[T2227] 집 선 사람도(채울 수 있는 부탁인지 보려고) · 부탁 칸이 설 때만(빈 판 · 인사 전 = 종전 그대로 묻지 않음)
  const now = Date.now(), b = onbBoards[vid];   // [T1310 클라 시계] 다시 물을 간격만
  const due = onbHeardOld(I, vid);   // ★[T2447] 날이 바뀐 뒤 아직 안 들었으면 1분을 안 기다린다
  if (b && now - b.at < ONB_BOARD_STALE_MS && !due) return;
  if (onbBoardAsk && now - onbBoardAsk.t < ONB_BOARD_ASK_MS * 2) return;
  if (due && ++onbHeard[vid].no > ONB_HEARD_TRY) onbHeardNote(vid);   // 답이 안 온다 — 그날은 그만
  onbBoardAsk = { vid, t: now };
  try { sendPrimary({ type: 'village_board', vid }); } catch (e) {}
}
// ★★[T2447 2026-12-29 · PM 카드] 빈 판을 들은 뒤 하루가 마감되면 쉬기 앞에 「촌장에게 다시 가 보기」 한 번.
//   왜(보고/T2445 7절): 부탁은 하루 마감에만 선다. 봄 새 세계의 첫 마감은 접속 14분쯤인데 그 앞에 촌장을 만난 손님은 「지금은 급한 일이 없네」만 듣고
//     목소리(260px) 밖 쉼터에 서서, 어촌1 의 돌 부탁을 30분까지 못 들었다. 마을 소식은 마을에 가야 듣는다 — 멀리서 알려 주지 않고 가 보라고만 한다.
//   날 = 서버가 마감 끝에 모두에게 보내는 `sim_village_day`(`__evGameDay` · 새 물음 0). 들은 날 = 게시판을 받은 날. 두 날이 다를 때만 서므로 하루에 많아야 한 번.
//   마감 언저리의 빈 판: 마감 앞에 온 판은 앞날로 적혀 다시 묻는다. 날 쪽지 뒤에 물은 판은 서버가 줄을 세워(`villageBookWait`) 부탁이 다 선 뒤에 답한다.
//   부르는 자리는 「쉬어 가기」 바로 앞 둘(빈 판 손님 · 집 선 사람) — 먹기 · 마시기 · 추위 · 굽기 · 집 짓기 · 이웃 마을 걸음은 다 그 앞에서 이미 섰다.
const ONB_HEARD_TRY = 3;   // 물어도 답이 안 오는 번
function onbHeardDay() { return ((typeof window !== 'undefined' && window.__evGameDay) || 0) | 0; }
function onbHeardNote(vid) { if (vid != null) onbHeard[vid] = { day: onbHeardDay(), no: 0 }; }
function onbHeardOld(I, vid) { const H = I && I.heard, h = H && H.of[vid]; return !!(h && H.day && h.day !== H.day); }
// ★★[T2449 2026-12-29 · PM 카드] 배고픔 알림이 없고 남은 일이 하루치 먹을 것 모으기뿐이면(p) 그 앞에서 다시 듣는다 — 봄 어촌1 은 마감 뒤 6.8분을 낚은 뒤에야 새 부탁을 들었다(보고/T2447).
//   배고픔이 섰거나 · 불에 걸어 둔 것이 있거나 · 낚싯줄이 나가 있으면 null(종전 차례 — 줄은 끝내고). 불 피우기 · 훈제 · 말리기 · 보태기는 모으기가 아니다.
const ONB_NOT_STOCK = { give: 1, smoke: 1, dry: 1, stashBack: 1, vvOpen: 1 };
function onbAskSoon(I, s, p) {
  if (!p || !p.selfFood && !p.guestFood || ONB_NOT_STOCK[p.selfFood] || (((I.bodyNeed || {}).hunger) | 0) >= 1 || I.cookJob || I.lineOut) return null;
  return onbAskAgain(I, s);
}
function onbAskAgain(I, s) {
  const vid = s && s.vid; if (vid == null || !(I.homeOwn || onbNoLot(I, s)) || !onbHeardOld(I, vid)) return null;   // `onbBoardPeek` 이 묻는 손님만
  const a = I.anchor ? I.anchor(vid) : null; if (!a) return null;
  const base = { stage: 'again', item: '촌장에게 다시 가 보기', gate: vid, askAgain: true };
  if (I.nearVid === vid) return Object.assign(base, { target: null, guide: ['날이 바뀌었습니다. 마을에 새로 걸린 부탁이 있는지 듣는 중입니다.'] });   // 곧 `onbBoardPeek` 의 답이 온다
  const w = onbHomeSay(I, vid, a.name ? `${a.name} 마을` : '마을', a);
  if (w && w.none) { onbHeardNote(vid); return null; }   // 걸어서 못 가는 자리 — 그날은 보내지 않는다
  return Object.assign(base, { target: { x: a.x, y: a.y }, guide: ['날이 바뀌었습니다. 마을에 새 부탁이 걸렸을 수 있으니 촌장에게 다시 가 보십시오.'] });
}
// ★★[T2262] 서버 칸 물음 — 칸이 바위 · 물 "없음 · 건너 · 땅 안" 자리를 말할 때만 묻는다(`reach_ask` { kind }). 답(`reach_hint`)은 물은 칸(존 로컬 x · y)에 묶인다.
//   다시 묻기: 선 칸이 답의 칸과 다르고 · 앞 물음의 답이 왔으면 서버 박자(답에 실린 `gap` = 서버 `T2262_GAP_MS`) 뒤 · 답이 안 왔으면 게시판 묻기 간격(`ONB_BOARD_ASK_MS`) 뒤(새 간격 0).
const ONB_REACH_ROCK = 'rock';   // 서버 `_T1065_ROCK_TYPE`(바위 자연물 종류) — 물음 kind 이름과 같은 글자
const ONB_REACH_TREE = 'tree';   // ★[T2365 ㉮] 걸어서 닿는 나무(서버 `_t2365TreeGoal`) — 자연물 종류와 같은 글자
const ONB_REACH_FOOD = 'food';   // ★[T2282] 서버 칸 물음 갈래(`_T2262_KINDS`) — 걸어서 닿는 먹을 것
const ONB_REACH_TWIG = 'twig', ONB_REACH_REED = 'reed', ONB_REACH_FISH = 'fish', ONB_REACH_COOK = 'cook';   // ★[T2304] 낚시 사다리 — 잔가지 · 갈대 · 낚을 물 · 굽는 불(서버 `_T2262_KINDS`)
const ONB_REACH_VEIN = 'vein';   // ★[T2358 ㉢] 부탁받은 광석이 나는 광맥 — 물음에 그 품목을 싣고 답이 되돌려 준다(품목이 다르면 다시 묻는다)
const ONB_REACH_NBR_ORES = 'ores+';   // ★[T2478] 이웃 마을이 바라는 광석 — 서버에는 `ores` 로 묻고 답만 따로 쥔다(제 마을 광석 답과 서로 밀지 않게)
const ONB_REACH_ORES = 'ores';   // ★[T2366] 광석 부탁 여럿의 걸음 · 캐는 분(품목을 쉼표로 이어 묻는다)
const ONB_REACH_TIDAL = 'tidal';   // ★[T2374 ㉢] 걸어서 닿는 갯벌(소금 부탁)
const ONB_REACH_TRIP = 'trip';   // ★[T2394] 마을 사이 길(`item` = "떠난 마을_갈 마을")
const ONB_REACH_STASH = 'stash';   // ★[T2411] 제가 둔 성한 먹을 것
const ONB_REACH_LOT = 'lot';   // ★[T2424] 시작 마을 빈터의 터 자리까지 걷는 길
const ONB_REACH_HOME = 'home';   // ★[T2426] 그 마을(`item` = 마을 번호) 한복판까지 걷는 길
const ONB_REACH_PILE = 'pile';   // ★[T2426] 내려놓은 재료(`item` = 존 칸 "x_y")까지 걷는 길
const ONB_REACH_SPOT = 'spot';   // ★[T2428] 집터 · 움집터 · 쉼터 문 앞(`item` = 존 칸 "x_y") · 교역로 답이 없는 이웃 마을(`item` = "v마을")까지 걷는 길
const ONB_REACH_KINDS = { spot: 1, pile: 1, home: 1, lot: 1, stash: 1, trip: 1, water: 1, rock: 1, food: 1, twig: 1, reed: 1, fish: 1, cook: 1, vein: 1, tree: 1, ores: 1, tidal: 1 };
// ★★[T2481 2026-12-31 · PM 카드] 다 와서 돌아서지 않기 — 배고픔 · 목마름 걸음이 코앞의 일을 끊지 않게 걷는 초를 견준다. 급한 몸이면 종전대로 먹고 마시기가 먼저다.
//     왜(보고/T2476): 터 재료를 다 갖추고 빈터 1 ~ 34걸음 앞에서도 허기 51 밑이면 그 자리에 내려놓고 먹으러 가게 했고(여덟 번 35분), 70 kg 을 진 채 집터 17걸음 앞에서 128걸음 밖 물로 돌아섰고, 촌장에게 다 와서 물로 되돌았다.
//   ① 터 재료를 다 갖췄고 빈터에 터를 잡을 일만 남음: 빈터(짐 지고) → 터 잡기 → 먹을 것(가볍게) < 내려놓기 → 먹을 것 → 돌아와 줍기 → 빈터(짐 지고)  ② 목마르고 짐이 무거우며 집터에 부릴 참: 집터 → 물 왕복(가볍게) < 짐 진 채 물 왕복
//   ③ 촌장에게 듣거나 내러 가는 길: 마을이 먹을 것 · 물보다 가까움. 셋 다 걷는 길 답이 있으면 그 걸음, 없으면 곧은 거리.
//   ④ ★[T2488] 이웃 마을에 낼 것을 다 지고 가는 길: 그 마을이 먹을 것 · 물보다 가까움(보고/T2484 ㉱ — 82 ~ 235걸음 앞에서 돌아서 한 번에 8 ~ 15분). 걸음 = 칸이 말하던 길 답
//   ⑤ ★[T2496 2027-01-01 · PM 카드] 가서 구할 이웃 길: 남은 길 < 먹을 것 · 물까지 왕복(보고/T2496 — 겨울 임업2 가 306걸음 남기고 584걸음을 되돌아 28분을 버렸다). 먹을 것 · 물이 예순 걸음 안이면 들러서 먹고 간다
//   ⑥ ★[T2496] 이웃 길 위에서 추위가 오면 되돌아갈 쉼터 · 불과 남은 길을 견준다 — 모든 마을에 쉼터가 있으므로 돌아서도 같은 추위를 견디고 나중에 그 길을 또 걷는다(60분 판: 452 · 480걸음 남기고 곧은 482 · 458걸음 뒤로 네 번 되돌았다)
//   급한 몸 = 배고픔 2단계 · 목마름은 체력이 깎이는 단계(목마름 칸은 2단계에서야 물을 말하므로 2단계를 급하다 하면 이 견줌이 설 자리가 없다). 먼저 다녀온 뒤 먹을 것 · 물에 닿을 때까지 그 단계로 내려가지 않을 때만.
const ONB_NEAR_CLAIM = 3, ONB_NEAR_DROP = 12, ONB_NEAR_UNLOAD = 6;   // 초 — 터 잡기 단추 · 내려놓고 도로 줍기 단추 넷(나무 · 돌 둘씩) · 집터에 내려놓기 단추 둘(손님 60분 판: 단추 하나 3초)
const ONB_NEAR_FLOOR = { hunger: 26.25, thirst: 12.2 };   // 급한 단계로 들어서는 값 = 서버 `body.js` 100 × (1 − 문턱 − 되돌이 폭) · 같은지 `test-t2481-near-first` 가 본다
const ONB_NEAR_SPARE = 3, ONB_NEAR_RATE = { hunger: 0.056, thirst: 0.1 };   // 그 값 위로 남길 몫 · 1초에 깎이는 몫(손님 60분 판에서 본 가장 빠른 빠르기 — 더 빨리 깎이면 본 값)
const ONB_NEAR_FAR = 155;   // 먹을 것 · 물 자리를 아직 모르면 서버 물음이 찾는 둘레만큼 멀다고 본다(걸음)
//      ★[T2497] 가까이에 놓는 불이면 `coldWay` — 체력이 깎이는 추위면 그 불을 놓는 초를 걸음으로, 그 아래면 쉼터까지 걸음 그대로(마저 가면 닿을 이웃 길을 불로 끊자 한 시간 안에 못 닿았다 · 겨울 임업2)
const ONB_WARM_WAY = 1.25;   // ★[T2496] 되돌아갈 곧은 걸음의 이 배까지는 마저 간다 — 걷는 길은 곧은 길보다 길다(판에서 482 → 506 넘게) · 체력이 깎이는 추위면 1
const ONB_WAY_EAT = 60;   // ★[T2496] 걸음 — 구하러 가는 길에서 먹을 것 · 물이 이 안이면 들러서 먹고 간다(12 · 30 · 60 가운데 늦어진 마을이 가장 적음)
const ONB_LOT_PILE_SPARE = 30;   // 초(PM)
let onbNearSaw = {}, onbNearGo = '';   // 깎이는 빠르기를 재는 첫 값 { 축: { v, t, r } } · 지금 먼저 하는 일(한번 고르면 조금 넉넉히 견줘 번갈지 않게)
function onbNearRate(k, v, now) {   // 1초에 깎이는 몫 — 스무 초 넘게 지켜본 값과 정한 값 가운데 큰 쪽(한여름 · 추위)
  let S = onbNearSaw[k];
  if (!(v >= 0)) return ONB_NEAR_RATE[k];
  if (!S || v > S.v || !(now - S.t < 120000)) S = onbNearSaw[k] = { v, t: now, r: (S && S.r) || 0 };
  else if (now - S.t > 20000) S.r = (S.v - v) / ((now - S.t) / 1000);
  return Math.max(ONB_NEAR_RATE[k], S.r);
}
function onbNearSps(I, less) {   // 1초 걸음 — 지금 짐에서 less kg 을 던 꼴
  const C = I.carry, P = I.fishPile || {}, now = C && C.cap > 0 ? onbLoadMul(C.kg / C.cap) : 1;
  return (P.sps > 0 ? P.sps / now : ONB_WALK_SPS) * (C && C.cap > 0 ? onbLoadMul(Math.max(0, C.kg - less) / C.cap) : 1);
}
function onbNearAt(I, p) {   // 그 칸이 보내는 자리 { x, y, steps } | null(모름) · 선 자리에서 되는 일이면 0걸음
  const me = I.me, off = I.off || { x: 0, y: 0 }, cell = I.wordsCell > 0 ? I.wordsCell : 32, D = (t) => Math.hypot(t.x - me.x, t.y - me.y) / cell;
  if (p.btn || p.sip && !p.target) return { x: me.x, y: me.y, steps: 0 };
  if (p.coldFire) return { x: me.x, y: me.y, steps: p.coldWay };   // ★[T2497] 가까이에 놓는 불
  const A = (p.reach && I.reach) ? I.reach(p.reach, null, null, null, true) : null;
  if (A && A.ok && !A.out) {
    const x = A.gx != null ? A.gx : A.ex, y = A.gy != null ? A.gy : A.ey, at = x != null ? { x: x + off.x, y: y + off.y } : null, st = A.here ? 0 : +A.steps > 0 ? +A.steps : at ? D(at) : NaN;
    if (st >= 0) return Object.assign({ steps: st }, at);
  }
  if (p.heldAt) return p.heldAt;
  if (p.target) return { x: p.target.x, y: p.target.y, steps: D(p.target) };
  if (p.where && p.where.steps > 0) return { steps: p.where.steps };
  return p.fishLadder || p.selfFood || p.food ? { x: me.x, y: me.y, steps: 0 } : null;   // 낚기 · 굽기 · 먹기처럼 선 자리에서 하는 칸
}
// ★★[T2498 2027-01-01 · PM 카드] ⑦ 낚싯대부터 만들어야 하는 끼니 — 첫 재료까지가 아니라 재료 모으기 · 만들기 · 물까지 걷기 · 한 마리 낚기 · 굽기까지의 초와 견준다(불 피우는 초까지 넣으니 겨울에 급한 단계가 하나 늘어 뺐다).
//     왜(보고/T2493 · 보고/T2498): 가을 임업1 이 첫 부탁(돌 5개) 273걸음 앞에서 71걸음 밖 잔가지로 돌아서 다섯 판 모두 8.5 ~ 16.8분을 썼다. 삯은 곡식이라 내자마자 먹었다.
//     받자마자 먹을 수 있는 삯(지금까지 본 돌 · 나무 부탁은 모두 곡식 26개)일 때만 — 못 먹는 삯이면 일을 마친 뒤 낚싯대부터 만들다 급한 단계가 된다(온 마을 셈).
//     닿은 뒤 구하는 일까지 하고도 급한 단계가 아닐 때만 간다. 닿아서도 그때까지는 그 일이 먼저다(닿자마자 낚싯대부터 만들면 먹는 자리만 옮긴 것이다). 한번 가기로 했으면 급한 단계가 될 셈일 때만 돌아선다 — 걸음으로 다시 견주면 덤불이 눈에 들어오는 순간 234걸음 앞에서 또 돌아섰다(첫 60분 판). 이 사이 깎이는 빠르기는 지켜본 값이 있으면 그 값.
function onbRodMeal(I, q) {   // 칸 q 가 낚싯대부터 만드는 끼니면 첫 입까지의 초 | null(아님)
  if (!q || (q.selfFood !== 'rodMat' && q.selfFood !== 'rod') || onbToolHas(I, ['crude_rod', 'fishing_rod'], false)) return null;
  const J = onbRodSrc(I), g = onbAskTool(J, 'crude_rod', {}), w = onbAskWater(J);
  return (g == null ? ONB_NEAR_FAR / ONB_WALK_SPS : g) + (w == null ? ONB_ASK_FAR : w) / ONB_WALK_SPS + ((I.fishPile || {}).fishSec || ONB_FISH_SEC) + ONB_BAKE_SEC;
}
// ★★[T2500 2027-01-01 · PM 카드] 낚싯대를 가진 손님도 같은 셈 — 끼니 칸 q 의 첫 입까지의 초(그 자리까지 f걸음 · 구울 것이 없으면 한 마리 낚기 · 굽기) | null(첫 입이 코앞 · 걸어 둔 굽기가 있음 — 그건 먹는다).
//     왜(보고/T2498 4절): 겨울 임업2 손님이 이웃 마을에서 나무 12 ÷ 13 을 들고 허기 51 로 낚시에 돌아서 8분, 앞 판은 0 ÷ 13 으로 11분. 삯은 곡식 26개라 마저 구해 내자마자 먹을 수 있었다.
//     닿은 뒤에만 견준다 — 길 위에서도 견주니 마을 186걸음 앞에서 물가와 마을 사이를 몇 초마다 오갔다(온 마을 셈 · 가을 임업3). 일이 길어져도 끼니 한 번은 할 만큼 허기를 남기고(다 낚아 둔 것은 불 하나에 걸 수만큼 굽는 초까지), 물은 마시러 걷는 초만 남긴다.
function onbOneMeal(I, q, f) {
  if (q && q.body === 'thirst') return f > ONB_MEAL_NEAR ? f / ONB_WALK_SPS : null;   // 마시는 것은 닿으면 끝 — 구하던 일이 조금 남았는데 물로 돌아서면 돌아온 뒤 허기 선에 걸려 낚시부터 했다(온 마을 셈)
  if (!q || q.food || I.cookJob || !(q.fishLadder || q.selfFood || q.noFire) || !onbToolHas(I, ['crude_rod', 'fishing_rod'], false)) return null;
  const n = onbRawFish(I).n;
  return f / ONB_WALK_SPS + (n > 0 ? 0 : (I.fishPile || {}).fishSec || ONB_FISH_SEC) + ONB_BAKE_SEC * Math.min(ONB_FIRE_Q, Math.max(1, n));
}
function onbTripSeen(I, T) { const b = I.boards ? I.boards(T.vid) : null; return !!(b && b.at >= T.t); }   // 떠난 뒤 그 마을 게시판을 봤나
function onbRodSrc(I) {   // 자리 기억(`onbAskSrc`)에 서버가 답한 갈대 · 잔가지 걸음을 더한 것 — 안 보인다고 `ONB_ASK_FAR` 로 치면 181걸음 밖 덤불을 못 본다
  const M = Object.assign({}, onbAskMemo(I)), J = Object.assign({}, I, { askSrc: M });
  for (const [k, kind] of [[ONB_REED_ITEM, ONB_REACH_REED], [ONB_REACH_TWIG, ONB_REACH_TWIG]]) { const S = onbAskSrc(J, k), A = S && !S.at && I.reach ? I.reach(kind) : null; if (A && A.ok) M[k] = { d: A.here ? 0 : +A.steps || 0, at: null }; else if (A && !A.out) M[k] = { d: ONB_NEAR_FAR, at: null }; }
  return J;
}
function onbTripJob(I, T) {   // 이웃에 닿아 낼 것을 마저 구해 내기까지의 초 | null(얻는 길을 모름) — 아직 못 본 둘레는 여기만큼으로 본다
  const J = onbRodSrc(I), c = onbTripSeen(I, T) ? onbTripPick(J, ((I.boards(T.vid) || {}).rows || []).filter((r) => r && (r.remain | 0) > 0), T.vid, T.item) : { k: onbTripItem(T), n: T.n, fish: T.fish };
  if (!c) return null;
  if (c.fish) { const g = onbAskFish(J, c.fish, c.n), w = onbAskWater(J); return g == null || w == null ? null : g + (w + w) / ONB_WALK_SPS; }
  const g = onbAskGet(J, c.k, c.n, {}), S = g == null ? null : onbAskSrc(J, c.k);
  return S ? g + S.d / (ONB_WALK_SPS * onbAskSlow(I, c.n * +((I.weights || {})[c.k] || 0))) : null;
}
function onbTripPaysFood(I, T) {   // 그 부탁의 삯을 받자마자 먹을 수 있나 — 떠날 때 들은 줄 · 닿아서 본 줄
  const r = (onbTripSeen(I, T) ? (I.boards(T.vid) || {}).rows || [] : I.boards && T.from == null ? onbTripNbr(I, I.state.vid) : []).find((x) => x && x.item === T.item && (x.vid == null || x.vid === T.vid)), k = r && (r.take || r.rewItem);
  return !!k && +(r.rewN != null ? r.rewN : r.rewQty) >= 1 && +((I.foodFx || {})[k] || {}).hunger > 0;
}
function onbNearFirst(I, q) {   // 배고픔 · 목마름이 끊은 일이 더 가까우면 그 일(칸) | null(종전)
  const B = I && I.bodyNeed, s = I && I.state, me = I && I.me; if (!q || !B || !s || !me) return null;
  const now = Date.now(); let rH = onbNearRate('hunger', I.hunger, now); const rT = onbNearRate('thirst', I.thirst, now);   // [T1310 클라 시계] 지켜본 동안만
  const need = q.body || ((q.selfFood || q.guestFood) && (B.hunger | 0) >= 1 ? 'hunger' : ''), C = I.carry, bag = I.bag || {}, cost = onbLotHold(I);
  if ((need !== 'hunger' && need !== 'thirst' && need !== 'cold') || (B.hunger | 0) >= ONB_BODY_STEP || (B.thirst | 0) >= ONB_BODY_DRAIN || (need !== 'cold' && (B.cold | 0) >= ONB_BODY_STEP) || onbSickRest(I) || q.btn === 'eat') return null;
  const full = !!cost && Object.keys(cost).every((k) => Math.floor(bag[k] || 0) >= (cost[k] | 0)), load = need === 'thirst' && !!I.packLot && !I.packLot.on && !!C && C.mv < ONB_CARRY_SLOW;
  const go0 = I.trip && !I.trip.back && !onbTripHas(I, I.trip) && I.nearVid !== s.vid ? I.trip : null;   // ★[T2496] 가서 구할 손님도
  const T = I.trip && !I.trip.back && onbTripHas(I, I.trip) ? I.trip : go0;
  if (need === 'cold' && (!T || I.nearVid === T.vid)) { onbNearGo = ''; return null; }   // ★[T2496] 추위는 이웃 길 위에서만 견준다
  if (!full && !load && !T && !onbHeardOld(I, s.vid) && !onbHasAsk(I, s)) { onbNearGo = ''; return null; }   // 싼 거르기
  const J = Object.assign({}, I, { bodyNeed: null, mealGo: false }), p = onbNextPlan0(J), F = (T && q.holdMore) ? null : onbNearAt(I, q), f = F ? (T && T === go0 && q.noFire && !q.fireReady ? Math.max(F.steps, ONB_NEAR_FAR) : F.steps) : ONB_NEAR_FAR, cell = I.wordsCell > 0 ? I.wordsCell : 32;
  //   ★[T2496] 구하러 가는 길에서 도끼 · 나무부터 모아야 하는 불도 그렇게 본다 — 첫 재료까지의 걸음으로 견주면 마을 화덕 221걸음 앞에서 도끼 돌을 찾으러 돌아섰다(첫 60분 판)
  //   ★[T2487] 낼 나무를 지키느라 불에 쓸 나무를 더 모으는 걸음(`holdMore`)이면 먹을 데를 모르는 것과 같게 본다 — 앞의 나무까지 걸음으로 견주면 나무와 이웃 마을 사이를 몇 초마다 되돌았다(온 마을 셈)
  if (!p || p.body) return null;
  const from = (t, d) => ((F && F.x != null && t) ? Math.max(Math.hypot(F.x - t.x, F.y - t.y) / cell, Math.abs(d - f)) : d + f), v = onbNearSps(I, 0);
  let kind = '', go = 0, sec = 0, was = 0, sip = 0;   // 그 일까지 걸음 · 그 일부터 하고 먹을 것/물에 닿는 초 · 견줄 초 둘 · 허기가 안 기다려도 되는 초
  if (full && p.claimStep && !p.cItem && (p.btn === 'claim' || p.target || p.lotWay)) {
    const L = s.lot ? { x: s.lot.x + (I.off || { x: 0 }).x, y: s.lot.y + (I.off || { y: 0 }).y } : null, W = p.lotWay ? onbLotWay(I) : null; if (W && W.none) return null;
    go = p.btn === 'claim' ? 0 : W ? W.steps : p.target ? Math.max(0, Math.hypot(p.target.x - me.x, p.target.y - me.y) - ((L && s.lot.r) || 0)) / cell : 0;
    const kg = Object.keys(cost).reduce((a, k) => a + (cost[k] | 0) * (+(I.weights || {})[k] || 0), 0), u = onbNearSps(I, kg);
    kind = 'lot'; sec = go / v + ONB_NEAR_CLAIM + from(L, go) / u; was = [sec, ONB_NEAR_DROP + 2 * f / u + go / v];
  } else if (load && (onbPayPack(J, p) || {}).payPack) {
    const S = onbSpotSay(I, '내 집터', I.packLot), H = onbHeavyPile(I, q), u = onbNearSps(I, H ? H.kg : 0);
    go = S ? S.steps : Math.hypot(I.packLot.x - me.x, I.packLot.y - me.y) / cell; const b = from(I.packLot, go);
    if (H && go < f) { kind = 'home'; sec = go / v + ONB_NEAR_UNLOAD + b / u; was = [sec + b / u, f / v + b / v]; }
  } else if (T && p.tripStep && p.trip && p.trip.vid === T.vid && !p.trip.back && !p.tripGet && (p.deliver || p.gate === T.vid || I.nearVid === T.vid || onbTripSeen(I, T))) {
    const there = I.nearVid === T.vid || (!p.deliver && onbTripSeen(I, T)), a = I.anchor ? I.anchor(T.vid) : null, w = onbTripWay(I, T.from != null ? T.from : s.vid, T.vid, T.name), at = I.nearVid === T.vid || (there && T === go0) ? { steps: 0 } : (w.reach || !w.none) ? onbNearAt(I, { reach: w.reach, target: w.reach ? null : w.target }) : null;
    if (!a || !at) return null;
    if (need === 'cold') { if (there || !(f > 0) || !(at.steps < f * (onbNearGo === 'warm' ? 1.5 : (B.cold | 0) >= ONB_BODY_DRAIN ? 1 : ONB_WARM_WAY))) { onbNearGo = ''; return null; } onbNearGo = p.nearFirst = 'warm'; if (Array.isArray(p.guide)) p.guide = p.guide.concat([' 몸이 춥지만 그 마을에도 몸을 녹일 쉼터가 있습니다. 되돌아가지 마십시오.']); return p; }   // ★[T2496] 모든 마을에 쉼터가 있다 — 더 가까운 따뜻한 곳으로
    go = at.steps; kind = 'nbr'; sec = (go + from(a, go)) / v; was = [at.steps, f];
    const rd = T === go0 ? onbRodMeal(I, q) : null, om = T === go0 && there && rd == null ? onbOneMeal(I, q, f) : null, rm = rd != null ? rd : om, pays = rm != null && onbTripPaysFood(I, T), jb = rm == null || (!pays && om == null) ? null : onbTripJob(I, T), back = I.nearVid === T.vid || !there ? 0 : Math.hypot(a.x - me.x, a.y - me.y) / cell / v;
    if (jb != null) {   // ★[T2498]
      const S = onbNearSaw.hunger && onbNearSaw.hunger.r; if (S > 0 && need === 'hunger') rH = S;
      kind = 'way'; sec = (there ? back : go / v) + jb + (om || 0); sip = need === 'thirst' ? om || 0 : 0; was = !pays ? [jb, om] : there || onbNearGo === 'way' ? [0, 1] : [go / v, rm + f / v];   // ★[T2500] 못 먹는 삯이면 끼니 한 번보다 짧은 일만
    } else if (T === go0 && there) { onbNearGo = ''; return null;   // 닿았다 — 먹는 것이 먼저(종전)
    } else if (T === go0) { if (I.nearVid === T.vid || f <= ONB_WAY_EAT) return null; kind = 'way'; sec = (go + Math.min(ONB_NEAR_FAR, from(a, go))) / v; was = [go, 2 * f]; }   // ★[T2496] 구하러 가는 길 — 남은 길이 먹으러(마시러) 다녀오는 길보다 짧고 급한 몸이 되기 전에 닿으면 되돌지 않고 마저 간다(마을 둘레에는 먹을 것 · 물이 있다고 본다)
  } else if (p.askAgain || p.deliver) {
    const a = I.anchor ? I.anchor(p.gate) : null, W = a && I.nearVid !== p.gate ? onbHomeSay(I, p.gate, '마을', a) : null; if (!a || (W && W.none)) return null;
    go = I.nearVid === p.gate ? 0 : W ? W.steps : Math.hypot(a.x - me.x, a.y - me.y) / cell;
    kind = 'vill'; sec = (go + from(a, go)) / v; was = [go, f];
  }
  const held = !!kind && onbNearGo === kind, sp = held ? 0 : ONB_NEAR_SPARE;
  const on = kind === 'way' && go + ONB_NEAR_FAR <= f;   // ★[T2496] 되돌아 닿는 것보다 마저 가서 마을 둘레에서 찾는 것이 늦지 않다
  const ok = on || !!kind && was[0] < was[1] * (held ? 1.2 : 1) && I.hunger - (sec - sip) * rH > ONB_NEAR_FLOOR.hunger + sp && I.thirst - sec * rT > ONB_NEAR_FLOOR.thirst + sp;
  onbNearGo = ok ? kind : ''; if (!ok) return null;
  p.nearFirst = kind;
  if (Array.isArray(p.guide)) p.guide = p.guide.concat([need === 'thirst' ? ' 물은 그다음에 마셔도 늦지 않습니다.' : ' 배는 그다음에 채워도 늦지 않습니다.']);
  return p;
}
// ★★[T2491 2026-12-31 · PM 카드] 먼 걸음을 나서기 전에 배를 본다 — 배고픔 1단계에 왕복 200걸음이 넘는 길을 나서면 도중에 급한 단계로 내려갈 때, 먹을 것이 바로 곁이면 다녀올 만큼만 먹고 떠난다.
//     왜(보고/T2487 5절): 겨울 임업1 손님이 허기 40 언저리에서 230걸음 밖 갈대밭에 다녀오느라 세 판의 가장 낮은 허기가 19 · 14 · 15 였다. 움집을 짓는 동안은 배고픔 2단계(26)에서야 먹을 것을 말한다.
//   곁 = `ONB_MEAL_NEAR`(12걸음) 안의 구운 것 · 물가와 불(가방의 먹을 것은 늘). 불이 없어도 바로 피울 수 있고(`onbShoreSec` 이 `ONB_ROAD_FIRE` 초 안) 요사이 낚시가 잘 되면(`gain` 네 배) 곁으로 친다. 느린 물가(`onbFishSlow`)에서는 안 붙든다.
//   떠나는 때 = 다녀와도 급한 단계 위로 `ONB_ROAD_SPARE` 가 남을 만큼 찼을 때. 배부를 때까지 붙드는 안은 온 마을 셈에서 일한 분이 줄어 버렸다(보고/T2491 3절). 배고픔 표시가 없는 손님은 안 붙든다. 서버에 새로 묻지 않는다.
const ONB_ROAD_FAR = 100;    // 걸음(한쪽) — 왕복 200(PM)
const ONB_ROAD_SPARE = 12, ONB_ROAD_FIRE = 20, ONB_ROAD_GAIN = 4;
let onbRoadMealOn = false;   // 먼 걸음 앞에서 시작한 끼니를 잇는 중인가
function onbRoadNear(I, q) {   // 그 끼니(칸 q)를 바로 곁에서 할 수 있나
  const F = onbNearAt(I, q), Q = I.fishPile || {}, M = I.myFire; if (!F || !(F.steps <= ONB_MEAL_NEAR)) return false;
  if (q.food || q.selfFood === 'collect' || q.selfFood === 'cooking') return true;
  if (!q.fishLadder && !q.selfFood) return false;   // 덤불을 찾아 나서는 칸 — 가는 길과 덤불 사이를 되돌았다(여름 이웃 끊김 4 → 16번)
  if (I.cookHere) return true;
  if (M && M.lit !== false && Math.hypot(M.x - I.me.x, M.y - I.me.y) <= ONB_MEAL_NEAR * (I.wordsCell || 32)) return true;
  const sec = Q.gain >= ONB_ROAD_GAIN && !(I.fireLand && I.fireLand()) ? onbShoreSec(I) : null; if (sec != null && sec <= ONB_ROAD_FIRE) return true;
  const A = I.reach ? onbCookAns(I) : null; return !!(A && A.ok && onbFireSteps(I, A) <= ONB_MEAL_NEAR);
}
function onbRoadMeal(I, p, K) {   // 먼 걸음 칸 p 앞에 세울 끼니 칸 | null(그대로 떠남)
  const B = I && I.bodyNeed;
  if (!p || !B || !I.me || (B.hunger | 0) !== 1 || (B.thirst | 0) >= ONB_BODY_STEP || (B.cold | 0) >= ONB_BODY_STEP || p.body || p.food || p.selfFood || p.guestFood || p.deliver || p.btn || (I.fishPile && I.fishPile.slow) || onbSickRest(I)) return null;
  const F = (p.noun === ONB_REED_NOUN && !p.target && onbReedAt(I)) || onbNearAt(I, p); if (!F || !(F.steps >= ONB_ROAD_FAR)) return null;   // 갈대 칸은 걸음을 글에만 싣는다(T2488)
  if (I.hunger - 2 * F.steps / onbNearSps(I, 0) * onbNearRate('hunger', I.hunger, Date.now()) >= ONB_NEAR_FLOOR.hunger + (I.roadMeal ? ONB_ROAD_SPARE : 0)) return null;   // [T1310 클라 시계] 지켜본 동안만
  const q = onbBodyPlan(Object.assign({}, I, { bodyNeed: { thirst: 0, cold: 0, hunger: ONB_BODY_STEP } }), K);
  return q && q.body === 'hunger' && onbRoadNear(I, q) ? Object.assign(q, { roadMeal: true, place: p.place }) : null;
}
// ★★[T2496 2027-01-01 · PM 카드] 먼 이웃 길을 나서기 전에 물을 본다 — 닿기 전에 목마름 칸이 서게 생겼고 물가가 바로 곁이면 마시고 떠난다.
//     왜(보고/T2496): 겨울 임업2 손님이 물가에서 목마름 42 로 나섰다가 890걸음 길의 한가운데서 마실 물까지 338걸음을 되돌았다. 목마름 칸은 2단계에서야 물을 말한다.
const ONB_THIRST_SAY = 29.46;   // 목마름 칸이 서는 값(서버 `body.js` 2단계 · 같은지 `test-t2496-far-trip` 이 본다)
const ONB_SIP_TOP = 75;   // 이보다 차 있으면 한 모금(+30)이 거의 버려진다
function onbRoadSip(I, p) {
  const B = I && I.bodyNeed; if (!p || !B || !I.me || !p.tripStep || p.tripGet || p.deliver || p.body || p.btn || !(I.thirst < ONB_SIP_TOP) || (B.hunger | 0) >= ONB_BODY_STEP || (B.cold | 0) >= ONB_BODY_STEP || onbSickRest(I)) return null;
  const F = onbNearAt(I, p); if (!F || !(F.steps >= ONB_ROAD_FAR) || I.thirst - F.steps / onbNearSps(I, 0) * onbNearRate('thirst', I.thirst, Date.now()) >= ONB_THIRST_SAY) return null;   // [T1310 클라 시계] 지켜본 동안만
  const q = onbBodyPlan(Object.assign({}, I, { bodyNeed: { thirst: ONB_BODY_STEP, hunger: 0, cold: 0 } }), (k) => ({ k })), A = q && q.body === 'thirst' ? onbNearAt(I, q) : null;
  if (!A || !(A.steps <= ONB_MEAL_NEAR)) return null;
  if (Array.isArray(q.guide) && typeof q.guide[0] === 'string') q.guide[0] = q.guide[0].replace('목이 마릅니다.', '먼 길입니다. 물을 마시고 떠나십시오.');
  return Object.assign(q, { roadSip: true, place: p.place });
}
function onbDropIdle(I, p, H) {   // 내려놓아 아끼는 초가 단추 초보다 짧나 — 먹을 것 · 물이 바로 곁
  const F = onbNearAt(I, p); if (!F) return false;
  return 2 * F.steps * (1 / onbNearSps(I, 0) - 1 / onbNearSps(I, H.kg)) < ONB_NEAR_DROP;
}
function onbPileLeft(T, P, now) {   // 바닥 짐이 사라질 때까지 남은 초 — 보이는 더미는 서버가 실은 놓은 때(`droppedAt`)로, 안 보이면 내려놓은 때의 기억으로
  const at = T && +T.at > 0 && typeof worldClock !== 'undefined' && worldClock ? now + (+worldClock.serverNowOffset || 0) - T.at : NaN;
  return (ONB_LOT_PILE_MS - (at >= 0 && at <= ONB_LOT_PILE_MS ? at : now - P.t)) / 1000;
}
// ★★[T2428 2026-12-28 · PM 카드] 제 집터 · 움집터 · 쉼터 쪽을 말하는 칸도 같은 꼴 — 그 칸(`t` 절대 px)까지 걷는 길 | null(곧게 가도 됨 · 답 없음 · 310걸음 안에 길을 못 찾음 = 종전 글).
const ONB_SPOT_NOUN = { '강가': 1, '내 집터': 1, '내 터': 1, '움집터': 1, '쉼터': 1 };
function onbSpotSay(I, noun, t) {
  if (!I || !t) return null;
  const off = I.off || { x: 0, y: 0 }, W = onbWaySay(I, ONB_REACH_SPOT, `${Math.floor((t.x - off.x) / 32)}_${Math.floor((t.y - off.y) / 32)}`, noun, t);
  return W && !W.none ? W : null;
}
// ★★[T2433 2026-12-28 · PM 카드] 빈터까지 이어진 길이 정말 없는 자리(서버 `shut`) — "화살표 쪽으로 가면 빈터입니다"는 손님을 물가에 세운다. 돌아갈 마을(제 마을 · 다녀오던 이웃 가운데 가까운 쪽)과 거기까지의 길을 말한다.
function onbLotShut(I) {
  const s = I.state || {}, me = I.me, L = [s.vid, I.trip && I.trip.vid].filter((v) => v != null).map((v) => ({ v, a: I.anchor ? I.anchor(v) : null })).filter((q) => q.a);
  L.sort((p, q) => Math.hypot(p.a.x - me.x, p.a.y - me.y) - Math.hypot(q.a.x - me.x, q.a.y - me.y));
  const b = L[0], n = b ? `${b.a.name || '처음'} 마을` : '', t = b ? { x: b.a.x, y: b.a.y } : null, W = b ? onbHomeSay(I, b.v, n, t) : null, w = W && !W.none ? W : b ? onbWordsWhere(I, n, t) : null;
  return { stage: 'claim', item: '사유지 터 잡기', target: null, claimStep: true, lotWay: true, guide: [`지금 선 곳에서 빈터까지는 물과 바위에 막혀 걸어갈 길이 없습니다. ${b ? `먼저 ${n}로 돌아가십시오.` : '왔던 쪽으로 돌아가십시오.'}${w ? ` ${w.text}` : ''}`] };
}
// ★★[T2432 2026-12-28 · PM 카드] 터 재료를 어디서 모으나 — 선 자리에서 모아 지고 가기 ↔ 먼저 빈터로 가서 그 둘레에서 모으기, 걷는 초가 짧은 쪽(때리는 초는 어디서나 같아 뺀다).
//   왜: 이웃 마을을 이어 돌다 문이 거기서 열리면(T2427) 칸이 그 자리에서 나무 12 · 돌 8(68 kg)을 모으게 해, 여름 임업1 손님이 빈터까지 596걸음을 0.4배로 13분 지고 걸었다(보고/T2432 1절 표).
//   빈터 둘레의 나무 · 바위는 손님이 처음 들어올 때 이미 화면에 왔던 것 — 가장 가까운 것 하나씩을 기억한다(서버에 새로 묻지 않음 · 화면을 새로 열면 잊고 종전 글).
const ONB_LOAD_CURVE = [[1, 1], [1.15, 0.95], [1.5, 0.8], [2, 0.6], [3, 0.4]];   // = 서버 `carry.js MOVE_CURVE`(짐 ÷ 한도 → 걸음 배수 · 같은지 `test-t2432-lot-first` 가 본다)
function onbLoadMul(r) {
  const C = ONB_LOAD_CURVE;
  for (let i = 1; i < C.length; i++) if (r <= C[i][0]) return C[i - 1][1] + (C[i][1] - C[i - 1][1]) * Math.max(0, r - C[i - 1][0]) / (C[i][0] - C[i - 1][0]);
  return C[C.length - 1][1];
}
const ONB_LOT_SEEN_MS = 2000, ONB_LOT_SEEN_TRY = 12;   // 다시 훑는 틈 · 한 번에 길을 따져 보는 수
let onbLotSeen = null;   // { key: 빈터, t, at: { tree | rock: { id, x, y, d: 빈터에서 px } } }
function onbLotSeenNote(c, I) {
  const s = I.state, me = I.me, cell = (typeof CL_BUILDING_SIZE !== 'undefined' && CL_BUILDING_SIZE > 0) ? CL_BUILDING_SIZE : 0, now = Date.now();   // [T1310 클라 시계] 다시 훑는 틈만
  if (!c || !c.resources || !me || !s || !s.lot || !cell || I.myLot || I.homeOwn) return;
  const ox = I.off.x, oy = I.off.y, lx = s.lot.x + ox, ly = s.lot.y + oy, key = lx + ',' + ly;
  if (!onbLotSeen || onbLotSeen.key !== key) onbLotSeen = { key, t: 0, at: {} };
  if (now - onbLotSeen.t < ONB_LOT_SEEN_MS) return;
  onbLotSeen.t = now;
  const at = onbLotSeen.at, vr = (typeof window !== 'undefined' && +window.__resViewR) || 0, best = {};
  for (const k of [ONB_REACH_TREE, ONB_REACH_ROCK]) {
    const o = at[k], r = o && c.resources.get(o.id);
    if (o && (r ? !(r.hp > 0) : Math.hypot(o.x - me.x, o.y - me.y) < vr)) delete at[k];   // 베였거나, 보일 자리에 왔는데 없음
    best[k] = [];
  }
  for (const r of c.resources.values()) { const L = r && best[r.type]; if (!L || !(r.hp > 0)) continue; const x = ox + r.x, y = oy + r.y, d = Math.hypot(x - lx, y - ly); if (!at[r.type] || d < at[r.type].d) L.push({ id: r.id, x, y, d }); }
  const wall = (typeof isTerrainBlockedAtAbs === 'function') ? onbCellAsk(c, 'land', isTerrainBlockedAtAbs, cell) : () => false, wet = (typeof isWaterAtAbs === 'function') ? isWaterAtAbs : () => false;
  const myVid = (I.join && I.join.member) ? I.join.member.vid : null;
  const good = (q) => {   // 남의 마을 땅 밖 · 물가 아님(E 가 갈대를 고름) · 빈터에서 곧게 걸어 닿음
    if (onbLandAt(c, q.x, q.y, myVid)) return false;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) if (wet(q.x + dx * cell, q.y + dy * cell)) return false;
    for (let d = 0; d < q.d - cell; d += cell / 2) if (wall(lx + (q.x - lx) * d / q.d, ly + (q.y - ly) * d / q.d)) return false;
    return true;
  };
  for (const k of Object.keys(best)) for (let i = 0; i < ONB_LOT_SEEN_TRY && best[k].length; i++) {
    let j = 0; for (let n = 1; n < best[k].length; n++) if (best[k][n].d < best[k][j].d) j = n;
    const q = best[k].splice(j, 1)[0]; if (good(q)) { at[k] = q; break; }
  }
}
// ★★[T2445 2026-12-29 · PM 카드] 고른 쪽을 붙든다 — 빈터에 닿았으면 "먼저 빈터로"는 다 한 것 · 여기서 모으기로 했으면 그 나무 · 바위까지.
//   왜: 봄 어촌1 손님이 빈터 원(열 걸음)을 나서면 「사유지 터 잡기」, 들어서면 「터에 쓸 나무 모으기」를 3초마다 번갈아 들어 262번 · 14.7분을 제자리에서 보냈다(보고/T2445). 가장 가까운 나무가 걸음마다 바뀌는 자리(겨울 농촌2)도 같은 꼴.
//   풀리는 때: 모으러 가던 것이 막히거나(곧게 안 닿음) 빈터 반지름만큼 더 멀어짐(끼니 따위로 딴 데 감) · 모자란 수가 바뀜(하나 모았음). 풀리면 다시 셈한다. 빈터에 닿은 손님은 반지름의 아홉 배(`ONB_LOT_FAR`) 안에서는 안 풀린다.
//   모자란 수가 그대로인데 두 번 풀렸으면 더 재지 않고 빈터로 · 거기 닿은 뒤로는 여기서 — 막힌 자리에서 두 말이 끝없이 오가지 않게.
let onbLotKeep = null;   // { key: 빈터, lack: 모자란 수, came: 닿았나, get: 모으러 가는 것까지 px | null, n: 풀린 번 }
const ONB_LOT_FREE = 2;
//   → true 여기서 모은다 · false 먼저 빈터로 · null 다시 셈
function onbLotHeld(K, lack, here, line, r) {
  const by = K.came && line <= r * ONB_LOT_FAR;
  if (K.lack !== lack) { K.lack = lack; K.n = 0; K.came = by; K.get = by ? Infinity : null; }
  if (K.get != null) {
    if (here && here.d <= K.get + r) { K.get = Math.min(K.get, here.d); return true; }
    if (by || (K.came && K.n >= ONB_LOT_FREE)) return true;
    K.get = null; K.came = false; K.n++;
  }
  return K.n >= ONB_LOT_FREE ? false : null;
}
//   cf = 종전 모으기 칸 → 먼저 갈 때 { 품목: 모자란 수 } | null(종전대로 여기서). 이미 진 몫은 그대로 쓰고 모자란 몫만 센다. 도구를 만드는 걸음은 가벼우니 종전대로 그 자리에서.
function onbLotFirst(I, cf, cost, lot, inLot) {
  const S = I.lotSeen ? I.lotSeen() : null, C = I.carry, W = I.weights, cell = I.wordsCell > 0 ? I.wordsCell : 0, via = (I.toolCfg || {}).via || {}, me = I.me;
  const H = (I.lotKeep && lot) ? I.lotKeep() : null;
  if (H && H.key !== lot.x + ',' + lot.y) Object.assign(H, { key: lot.x + ',' + lot.y, lack: '', came: false, get: null, n: 0 });
  if (H && inLot) { H.came = true; H.get = Infinity; }
  if (!S || !lot || inLot || !me || !W || !C || !(C.cap > 0) || !cell || (cf.step && cf.step.do !== 'equip') || S.key !== lot.x + ',' + lot.y) return null;
  const steps = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / cell, L = [], out = {};
  for (const k of Object.keys(cost)) {
    const n = (cost[k] | 0) - Math.floor((I.bag || {})[k] || 0), res = (via[k] || {}).res; if (!(n > 0)) continue;
    const h = (res && I.nearRes) ? I.nearRes([res]) : null, q = { k, kg: n * (+W[k] || 0), far: S.at[res] || null, here: (h && !h.cut && !h.land) ? h : null };
    out[k] = n;
    if (!q.far) { if (q.here || k === cf.cItem) return null; continue; }   // 빈터 둘레에서 본 적이 없음 — 종전대로
    if (k === cf.cItem) L.unshift(q); else L.push(q);
  }
  if (!L.length || L[0].k !== cf.cItem) return null;
  const line = steps(me, lot), w = line * cell > lot.r * ONB_LOT_FAR ? onbLotWay(I) : null;
  const held = H ? onbLotHeld(H, JSON.stringify(out), L[0].here, line * cell, lot.r) : null; if (held != null) return held ? null : out;
  const D = (w && !w.none) ? Math.max(line, w.steps) : line;   // "길 없음"은 멀어서 못 찾은 것일 때가 많다(서버 찾기 상한 안에서만 센다) — 가던 빈터를 거두지 않고 곧은 걸음으로 견준다
  const v = (kg) => onbLoadMul(kg / C.cap);
  const time = (j) => {   // 앞의 j 가지는 여기서 · 나머지는 빈터 둘레에서(가까운 것부터) 모아 빈터에 서기까지 걷는 몫
    let t = 0, kg = C.kg, p = me, on = D - line;   // on = 돌아가는 몫(빈터 쪽으로 처음 건너갈 때 한 번)
    const go = (to) => { t += (steps(p, to) + on) / v(kg); on = 0; p = to; };
    for (const q of L.slice(0, j)) { if (!q.here) return Infinity; t += steps(p, q.here) / v(kg); kg += q.kg; p = q.here; }
    if (!j) go(lot);   // ★[T2445] 여기서 하나라도 모았으면 나머지 자연물로 바로 간다 — 종전은 빈터를 한 번 더 들르는 것으로 세어, 빈터 둘레에 선 손님에게도 "먼저 빈터로"가 짧았다
    for (const q of L.slice(j).sort((a, b) => a.far.d - b.far.d)) { go(q.far); kg += q.kg; }
    go(lot); return t;
  };
  const t0 = time(0);
  for (let j = 1; j <= L.length; j++) if (!(t0 < time(j))) { if (H && L[0].here) H.get = L[0].here.d; return null; }
  return out;
}
// ★★[T2468 2026-12-30 · PM 카드] 터 재료를 도는 순서와 자리 — 칸은 늘 "나무 먼저 · 선 자리에서 가장 가까운 것"만 말해, 68 kg 을 지고 빈터까지 돌아오는 길이 가장 길어지곤 했다(온 마을 셈 · 보고/T2468).
//   화면에 온 나무 · 바위 몇씩을 골라 "여기 → 나무 · 나무 · 바위(차례는 셋 다 봄) → 빈터"를 짐 곡선까지 넣어 걷는 초로 견주고, 가장 짧은 돌기의 첫 자리를 말한다. 문턱 없음 · 터 값 · 무게 · 걸음은 그대로.
//   고른 것은 그것을 얻을 때까지 붙든다(모자란 수가 바뀜 · 사라짐 · 빈터 반지름만큼 더 멀어짐이면 다시 셈). 첫 자리가 물 · 바위 너머면 서버에 걷는 길을 묻고, 답이 없으면 종전 칸. 한 가지라도 보이는 것이 없으면 · 연장을 만들어야 하면 종전 칸.
// 갈래마다 보는 수(여기 → 그것 → 빈터가 짧은 것 · 빈터에 가까운 것 · 나에게 가까운 것 · 그 곁의 나무 둘씩을 볼 바위)
const ONB_TOUR_BY = [8, 4, 4, 5];
const ONB_TOUR_MS = 1500;     // 못 고른 뒤 다시 셀 틈(길 답이 없을 때는 네 배 — 한 번 셈에 10 ~ 60 ms 라 자주 되풀이하지 않는다)
const ONB_TOUR_BEND = 1.5;    // 빈터까지 걷는 길이 곧은 거리의 이만큼을 넘으면(크게 돎) "먼저 빈터로"를 그대로 둔다
const ONB_TOUR_SEE = 2048;    // px — 이 안이면 빈터 둘레 자연물이 화면에 와 있다(둘레 두 덩이)
const ONB_TOUR_MAP = 160;     // 칸 — 빈터 둘레 걸음 지도의 반지름(빈터가 화면 둘레 두 덩이 안이면 그 손님이 보는 자연물이 다 든다)
let onbTourLot = null;   // { key: 빈터, field: 지도를 만드는 손(막힌 칸을 기억), at: 터 자리까지 걸음 지도 }
let onbTour = null;   // { key: 빈터 + 모자란 수, k: 품목, at: { id, x, y, d } | null, near, last, bent: 곧게 안 닿음, t, d: 지금까지 가장 가까웠던 px, left: 모자란 품목 수, why: 까닭 한 줄 }
//   본 나무 · 바위의 기억 — 견준 것만. 앞서 고른 바위가 나무를 베러 간 사이 화면 밖으로 나가면 딴 데로 새던 것을 막는다. 화면에 와 있어야 할 거리인데 없으면 베인 것
const ONB_TOUR_KEEP = 400;
const onbTourSeen = new Map();   // id → { id, type, x, y }
const onbTourGone = (c, q, d) => { const r = c && c.resources ? c.resources.get(q.id) : null; return r ? !(r.hp > 0) : d < ONB_TOUR_SEE; };
//   걸음 지도를 만드는 손 — `onbLotField` 와 같은 셈(여덟 쪽 · 모서리 안 가로지름 · 걸음 × 5, 빗긴 칸 7)을 넓은 둘레에서 몇 ms 에. 막힌 칸은 한 번만 묻는다
function onbTourField(x0, y0, R, wall) {
  const N = 2 * R + 3, W = new Int8Array(N * N), ox = x0 - R - 1, oy = y0 - R - 1, at = (x, y) => (x <= ox || y <= oy || x >= ox + N - 1 || y >= oy + N - 1 ? -1 : (y - oy) * N + x - ox);
  for (let i = 0; i < N; i++) W[i] = W[(N - 1) * N + i] = W[i * N] = W[i * N + N - 1] = 2;   // 테두리는 막힘(둘레 검사를 던다)
  const shut = (i) => { if (!W[i]) W[i] = wall(ox + i % N, oy + Math.floor(i / N)) ? 2 : 1; return W[i] === 2; }, S = [1, -1, N, -N], GA = [1, 1, -1, -1], GB = [N, -N, N, -N], IT = new Int32Array(N * N * 4), NX = new Int32Array(N * N * 4), HD = new Int32Array(12000);
  const make = (seeds) => {
    const D = new Int32Array(N * N).fill(1 << 30); let n = 0, hi = 0; HD.fill(-1);   // HD = 걸음마다 통(이은 줄 IT · NX)
    const put = (i, e) => { if (e < D[i] && e < HD.length && n < IT.length) { D[i] = e; IT[n] = i; NX[n] = HD[e]; HD[e] = n++; if (e > hi) hi = e; } };
    for (const [x, y] of seeds) { const i = at(x, y); if (i >= 0) put(i, 0); }
    for (let e = 0; e <= hi; e++) for (let h = HD[e]; h >= 0; h = NX[h]) { const i = IT[h]; if (D[i] !== e) continue;
      for (let q = 0; q < 4; q++) { const s = S[q]; if (e + 5 < D[i + s] && !shut(i + s)) put(i + s, e + 5); const a = GA[q], b = GB[q]; if (e + 7 < D[i + a + b] && !shut(i + a + b) && !shut(i + a) && !shut(i + b)) put(i + a + b, e + 7); } }
    return (x, y) => { const i = at(x, y); return i < 0 || D[i] >= 1 << 30 ? Infinity : D[i] / 5; }; };
  make.wall = (x, y) => { const i = at(x, y); return i < 0 ? wall(x, y) : shut(i); };
  return make;
}
function onbLotTourPick(I, cost, lot, only) {   // → { k, at, near: 나에게 가장 가까운 그 갈래 px, last: 마지막에 얻을 품목 } | null
  const W = I.weights, C = I.carry, cell = I.wordsCell, via = (I.toolCfg || {}).via || {}, me = I.me, D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), N = {}, L = {}, near = {}, ks = [], F = Math.floor;
  //   걸음 지도 둘 — 터 자리에서 거꾸로 퍼진 것(빈터가 강에 갈렸어도 터가 드는 쪽)과 내 자리에서 퍼진 것. 물 · 바위가 낀 토막은 이 둘로 돌아가는 걸음을 친다. 앞의 것과 막힌 칸은 빈터가 같으면 그대로 쓴다
  const c = conns.get(primaryZoneId), block = (typeof isTerrainBlockedAtAbs === 'function') ? isTerrainBlockedAtAbs : null, memo = new Map(), lotP = { id: 'lot', x: lot.x, y: lot.y }, meP = { id: 'me', x: me.x, y: me.y };
  const R = ONB_TOUR_MAP, fits = I.lotFits ? I.lotFits(lot) : null, lk = [lot.x, lot.y, Array.isArray(fits) ? fits.length : 0, (c && c.bridges) ? c.bridges.size : 0].join();
  if (!onbTourLot || onbTourLot.key !== lk) { const field = onbTourField(F(lot.x / cell), F(lot.y / cell), R, (x, y) => !!block && !!block(x * cell + cell / 2, y * cell + cell / 2)); onbTourLot = { key: lk, field, at: field(Array.isArray(fits) && fits.length ? fits : [[F(lot.x / cell), F(lot.y / cell)]]) }; }
  const spread = onbTourLot.field, wall = block ? (x, y) => spread.wall(F(x / cell), F(y / cell)) : null;
  const mine = spread([[F(me.x / cell), F(me.y / cell)]]), far = (f, q) => { const x = F(q.x / cell), y = F(q.y / cell); let v = Infinity; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) v = Math.min(v, f(x + a, y + b)); return v * cell; }, toLot = (q) => far(onbTourLot.at, q), fromMe = (q) => far(mine, q), fin = (v, d) => (v < Infinity ? v : 1e6 + d);
  const ask = (k, many, rank) => I.nearRes([via[k].res], rank ? { many, rank, any: true } : { many, any: true }), add = (k, A) => { for (const q of (Array.isArray(A) ? A : [])) if (!L[k].some((r) => r.id === q.id)) L[k].push(q); };
  for (const k of Object.keys(cost)) {
    const res = (via[k] || {}).res, n = (cost[k] | 0) - Math.floor((I.bag || {})[k] || 0); if (!(n > 0)) continue;
    if (!res) return null; L[k] = [];
    const A = ask(k, ONB_TOUR_BY[2]); add(k, ask(k, ONB_TOUR_BY[0], (x, y, d) => fin(fromMe({ x, y }) + toLot({ x, y }), d + D({ x, y }, lot)))); add(k, ask(k, ONB_TOUR_BY[1], (x, y) => fin(toLot({ x, y }), D({ x, y }, lot)))); add(k, A);
    for (const q of onbTourSeen.values()) if (q.type === res && !L[k].some((r) => r.id === q.id)) { const d = D(q, me); if (onbTourGone(c, q, d)) onbTourSeen.delete(q.id); else if (!c.resources.has(q.id)) L[k].push({ id: q.id, type: q.type, x: q.x, y: q.y, d }); }   // 앞서 견준 것 가운데 지금 화면 밖인 것
    if (!L[k].length) return null;
    near[k] = Math.min(...L[k].map((q) => q.d)); N[k] = n; ks.push(k);
  }
  if (!ks.length) return null;
  for (const k of ks) if (via[k].res === ONB_REACH_TREE) for (const j of ks) if (j !== k) for (const q of L[j].slice(0, ONB_TOUR_BY[3])) add(k, ask(k, 2, (x, y) => D({ x, y }, q)));   // 고른 바위 곁의 나무도
  if (onbTourSeen.size > ONB_TOUR_KEEP) onbTourSeen.clear();
  for (const k of ks) for (const q of L[k]) onbTourSeen.set(q.id, q);
  const leg = (a, b) => {   // px
    const key = a.id + '|' + b.id; let v = memo.get(key); if (v != null) return v;
    const d = D(a, b); v = d; if (b === lotP) { v = toLot(a); if (!(v < Infinity)) v = Math.max(d, R * cell) * 2; }   // 지도 안에서 이어지지 않음 — 지도 밖으로 크게 돎
     else if (wall) for (let s = cell; s < d - cell; s += cell) if (wall(a.x + (b.x - a.x) * s / d, a.y + (b.y - a.y) * s / d)) {
      v = a === meP ? fromMe(b) : Math.min(toLot(a) + toLot(b), fromMe(a) + fromMe(b)); v = v < Infinity ? Math.max(v, d + 2) : Math.max(d, R * cell) * 2; break; }
    memo.set(key, v); return v; };
  let best = null;
  const walk = (p, left, kg, t, used, first, last) => {   // 남은 것을 다 얻을 때까지 — 한 번에 여섯 개(나무는 한 그루에 한 번 · 바위는 그 자리에서 이어 캠)
    if (best && t >= best.t) return;
    const go = ks.filter((k) => left[k] > 0);
    if (!go.length) { const e = t + leg(p, lotP) / onbLoadMul(kg / C.cap); if (!best || e < best.t) best = { t: e, k: first.k, at: first.q, last }; return; }
    for (const k of go) { if (!first && only && k !== only) continue; const tree = via[k].res === ONB_REACH_TREE, n = tree ? Math.min(left[k], ONB_TOOL_DIG_N) : left[k];
      for (const q of L[k]) { if (used.indexOf(q) < 0) walk(q, Object.assign({}, left, { [k]: left[k] - n }), kg + n * (+W[k] || 0), t + leg(p, q) / onbLoadMul(kg / C.cap), used.concat(q), first || { k, q }, k); } } };
  walk(meP, N, C.kg, 0, [], null, null);
  return best ? { k: best.k, at: best.at, near: near[best.k], last: best.last, bent: leg(meP, best.at) > best.at.d + 1 } : null;   // bent = 첫 자리가 물 · 바위 너머
}
function onbLotTour(I, K, p, cost, lot, go) {
  const me = I.me, C = I.carry; if (!me || !lot || !(lot.r > 0) || !I.lotKeep || !I.nearRes || !I.weights || !C || !(C.cap > 0) || !(I.wordsCell > 0) || (p.step && p.step.do !== 'equip')) return null;
  const now = Date.now(), key = [lot.x, lot.y].concat(Object.keys(cost).map((k) => Math.max(0, (cost[k] | 0) - Math.floor((I.bag || {})[k] || 0)))).join();   // [T1310 클라 시계] 다시 셀 틈만
  const make = (T) => {   // 고른 것을 종전 칸 글로
    const g = onbClaimFetch(Object.assign({}, I, { nearRes: (t, o) => (!o && t.length === 1 && t[0] === I.toolCfg.via[T.k].res ? T.at : I.nearRes(t, o)) }), K, cost, T.k); return g && g.cItem === T.k && !(g.step && g.step.do !== 'equip') ? g : null; };
  //   첫 자리가 물 · 바위 너머면 서버에 걷는 길을 묻는다(내려놓은 재료 길 T2426 과 같은 물음 — 내려놓은 더미가 있으면 그것이 먼저라 안 묻는다). 답이 올 때까지 · 길이 없으면 종전 칸
  const off = I.off || { x: 0, y: 0 }, wayTo = (T) => { const q = T.at, it = `${Math.floor((q.x - off.x) / 32)}_${Math.floor((q.y - off.y) / 32)}`, W = onbLotPile ? null : onbWaySay(I, ONB_REACH_PILE, it, I.itemKo ? I.itemKo(q.type) : q.type, q), A = onbLotPile || !I.reach ? null : I.reach(ONB_REACH_PILE, it);
    if (A && A.item === it && A.line) { T.bent = false; T.d = Math.hypot(q.x - me.x, q.y - me.y); }   // 이제 곧게 닿는다
    return W && !W.none ? W : null; };
  let T = onbTour && onbTour.key === key ? onbTour : null, W = null;
  if (T && T.at) {
    const c = conns.get(primaryZoneId), r = c && c.resources ? c.resources.get(T.at.id) : null, d = Math.hypot(T.at.x - me.x, T.at.y - me.y);
    if (T.bent) W = wayTo(T);
    const far = W ? W.steps * I.wordsCell : d;
    if (onbTourGone(c, T.at, d) || (r && !(r.hp > 0)) || far > T.d + lot.r || (T.bent && !W && now - T.t > ONB_TOUR_MS * 4 && d > I.wordsCell * 2)) T = null; else { T.d = Math.min(T.d, far); T.at.d = d; if (W) T.t = now; }
  } else if (T && now - T.t > ONB_TOUR_MS) T = null;
  if (!T) {
    if (go) {   // "먼저 빈터로"(T2432)를 듣던 손님 — 빈터 둘레가 아직 화면에 안 왔거나 크게 돌아가야 하면 그대로 둔다(고른 뒤에는 이 문을 안 본다 — 금을 넘나들며 뒤집히지 않게)
      const line = Math.hypot(me.x - lot.x, me.y - lot.y), w = onbLotWay(I); if (line > ONB_TOUR_SEE || (w && (w.none || w.steps * I.wordsCell > line * ONB_TOUR_BEND + lot.r))) return null;
    }
    let q = onbLotTourPick(I, cost, lot, null); if (q && !make(q)) { q = onbLotTourPick(I, cost, lot, p.cItem); if (q && !make(q)) q = null; }   // 그 연장이 아직 없으면 종전 품목부터
    T = onbTour = q ? Object.assign(q, { key, t: now, d: q.bent ? Infinity : q.at.d, left: key.split(',').slice(2).filter((n) => +n > 0).length }) : { key, t: now, at: null };
    if (T.bent) W = wayTo(T);
  }
  if (T.bent && !W) return null;
  const g = T.at ? make(T) : null; if (!g) return null;
  if (W) { g.target = null; g.guide = [W.text + ' '].concat(g.guide); }   // 쪽이 맨 앞(곧게 닿을 때의 글과 같은 자리)
  const say = T.left > 1 ? (T.k === 'stone' ? ' 나무는 돌을 캔 뒤 빈터로 돌아가는 길에 베면 덜 걷습니다.' : T.last === 'stone' ? ' 돌은 빈터로 돌아가는 길의 바위에서 마지막에 캐면 덜 무겁습니다.' : ' 돌은 나무를 베는 사이에 캐면 덜 걷습니다.')
    : T.at.d <= T.near + 1 ? '' : ' 더 가까운 것도 있지만 이것이 빈터로 돌아가는 길까지 치면 덜 걷습니다.';
  if (T.why == null) T.why = say;   // 걷는 동안 말이 안 바뀌게
  g.lotTour = true; if (T.why) g.guide = g.guide.concat([T.why]);
  return g;
}
//   종전 칸(`onbJoinPlan`) → 빈터 둘레에서 모으는 편이 빠르면 재료를 다 가졌을 때의 칸(= 빈터까지 가는 길 안내 T2422 · T2424 그대로) + 끝에 한 마디
function onbJoinGo(p, I, s, lot, inLot, K) {
  const cost = I.firstJoin && I.firstJoin.cost, go = (p.cItem && cost) ? onbLotFirst(I, p, cost, lot, inLot) : null;
  const tour = (p.cItem && cost) ? onbLotTour(I, K, p, cost, lot, go) : null; if (tour) return tour;   // ★[T2468]
  if (!go) return p;
  const full = (b) => { const o = Object.assign({}, b); for (const k of Object.keys(go)) o[k] = cost[k] | 0; return o; }, q = onbJoinPlan(Object.assign({}, I, { bag: full(I.bag), inv: full(I.inv) }), s, lot, inLot, K);
  if (!q || !q.claimStep) return p;
  const jo = (w, a, b) => (typeof vvJosa === 'function' ? vvJosa(w, a, b) : a), ko = (k) => (I.itemKo ? I.itemKo(k) : String(k)), L = Object.keys(go).map((k) => `${ko(k)} ${go[k]}개`), z = L.pop(), y = L.pop();
  q.lotFirst = true;
  q.guide = q.guide.concat([` 터를 잡을 때 모자란 ${y ? `${y}${jo(y, '과', '와')} ` : ''}${z}는 빈터 둘레에서 모으십시오. 여기서 모아 지고 가는 것보다 빠릅니다.`]);
  return q;
}
// ★★[T2438 2026-12-29 · PM 카드] 이미 잡은 터에서 움집 문이 거절됨 — 터파기를 되풀이시키지 않고 터를 옮기는 길을 말한다.
//   왜: 여름 농촌22 손님이 문 앞이 물인 터에서 「간이 움집 터파기」만 28분 듣고 단추를 535번 눌렀다(보고/T2433 6절).
//   길은 서버가 거절 글에 실어 준 그대로(`notice.hutNo.way`): 붙은 칸 몇을 더 잡으면 움집이 드는 자리가 생김 | 없으면 사유지 창에서 다 해제하고 다시 잡기. 화면은 땅을 다시 재지 않는다.
const ONB_HUT_TRY = 3;   // 같은 칸을 세 번 잡으려 해도 안 잡히면 길을 잊는다 — 다시 터파기를 누르면 서버가 새 길을 준다
const ONB_HUT_BY = 192;  // px — 이 안이면 옆 칸을 여덟 쪽 낱말로 말한다(여섯 걸음)
let onbHutNo = null;     // 서버 답 { why, at, cost, way: { add, at } | 없음, own } + { left, tries }
function onbHutDeny(m) { onbHutNo = (m && Array.isArray(m.at)) ? Object.assign({ left: -1, tries: 0 }, m) : null; }
function onbHutTry() { if (onbHutNo && onbHutNo.way) onbHutNo.tries++; }
//   지금 형편 — 내 사유지 · 건물(받은 것)에 맞대 본다. { left: 더 잡을 칸들(절대 자리), at: 옮긴 뒤 가운데, cost } | { move: 남은 칸 수 } | null(거절 없음 · 다 풀림)
function onbHutFixAt(c, off, me) {
  const N = onbHutNo; if (!N || !c || !c.claims || !me) return null;
  const who = (typeof myPlayerId !== 'undefined' && myPlayerId) || (typeof myUsername !== 'undefined' && myUsername) || null, set = new Set(), F = Math.floor, S = 32;
  for (const cl of c.claims.values()) if (cl && cl.ownerPid === who && cl.kind === 'personal' && (cl.state || 'active') !== 'free') set.add(F(cl.x / S) + ',' + F(cl.y / S));
  let old = 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) if (set.has((N.at[0] + u) + ',' + (N.at[1] + v))) old++;
  if (!old || (N.own && c.buildings && !c.buildings.has(N.own.id) && Math.hypot(me.x - off.x - (N.at[0] + 1 / 2) * S, me.y - off.y - (N.at[1] + 1 / 2) * S) < S * 5)) { onbHutNo = null; return null; }   // 그 터를 다 놓았거나 막던 제 건물을 치움
  const abs = (q) => ({ x: (q[0] + 1 / 2) * S + off.x, y: (q[1] + 1 / 2) * S + off.y, in: F((me.x - off.x) / S) === q[0] && F((me.y - off.y) / S) === q[1] });
  if (!N.way) return { move: old, own: N.own || null };
  const left = N.way.add.filter((q) => !set.has(q[0] + ',' + q[1]));
  if (left.length !== N.left) { N.left = left.length; N.tries = 0; }
  if (N.tries >= ONB_HUT_TRY) { onbHutNo = null; return null; }
  const at = abs(N.way.at); at.in = Math.abs(me.x - at.x) <= 48 && Math.abs(me.y - at.y) <= 48;
  return { left: left.map(abs), at, cost: N.cost, own: N.own || null };
}
function onbHutFix(p, I, K) {
  const X = I && I.hutFix; if (!X || !p || I.mySite || I.myHut || !I.me || !(p.btn === 'small_hut' || p.noun === '내 집터' || p.item === '내 집 짓기')) return p;   // 곡괭이까지 갖춘 뒤의 터파기 걸음만
  const jo = (w, a, b) => (typeof vvJosa === 'function' ? vvJosa(w, a, b) : a), head = '이 집터 그대로는 움집을 지을 수 없습니다. ';
  const own = X.own ? `집터 안 내 ${X.own.ko}${jo(X.own.ko, '이', '가')} 움집 자리를 막고 있습니다. 건축 모드에서 해체해도 됩니다. ` : '';
  const base = { stage: 'build', homeStep: true, hutFix: true };
  if (!X.left) return Object.assign(base, { item: '집터 옮기기', target: null,
    guide: [`${head}${own}사유지 창 `, K('Y'), ` 에서 이 집터 ${X.move}칸을 모두 해제하고, 빈터의 다른 자리에 터를 다시 잡으십시오. 들인 나무와 돌은 돌려받지 못합니다.`] });
  if (!X.left.length) return X.at.in ? p : Object.assign(base, { item: '옮긴 집터로 가기', noun: '움집 자리', target: { x: X.at.x, y: X.at.y }, guide: ['넓힌 집터에는 움집이 들어갑니다. 거기서 간이 움집 터파기 단추를 누르십시오.'] });
  //   ★★[T2465 2026-12-30 · PM 카드] 이 걸음에 쓸 몫(`use`)을 싣는다 — 안 실어 「무거운 짐 내려놓기」가 나무 아홉 가운데 여덟만 남기게 했고, 하나를 구하러 백 걸음을 일곱 번 오갔다(가을 광산4 · 보고/T2465).
  //     집터 바닥에 둔 것은 이미 가진 것으로 세고(다시 구하러 안 보냄) · 다 모이면 거기서 주워 쓴다. 다 지면 걸음 곡선의 바닥까지 느려지는 양이면 칸을 나눠 잡는다(한 칸씩 따로 잡히므로 몫도 나뉜다).
  const n = X.left.length, bag = I.bag || {}, W = I.weights || {}, C = I.carry, ks = Object.keys(X.cost), has = (k) => Math.floor(bag[k] || 0), kgOf = (q) => ks.reduce((a, k) => a + q(k) * (+W[k] || 0), 0);
  const per = kgOf((k) => X.cost[k]), m = (C && C.cap > 0 && per > 0) ? Math.max(1, Math.min(n, Math.max(Math.min(...ks.map((k) => Math.floor(has(k) / X.cost[k]))), Math.floor((ONB_LOAD_CURVE[ONB_LOAD_CURVE.length - 1][0] * C.cap - (C.kg - kgOf(has))) / per)))) : n;   // 이미 다 지고 있는 몫은 안 줄인다
  const need = {}, FL = onbHutFloor(I), all = Object.assign({}, bag), use = {}; for (const k of ks) { need[k] = X.cost[k] * m; all[k] = has(k) + (FL[k] | 0); use[k] = Math.max(0, need[k] - (FL[k] | 0)); }
  const say = `${head}${own}붙은 칸 ${n}개를 더 잡으면 지을 수 있습니다. ${m < n ? `한 번에 다 지고 걷기에는 무겁습니다. 먼저 ${m}칸 몫만 모아 잡고 나머지는 나누어 나르십시오. ` : ''}`;
  const f = onbClaimFetch(Object.assign({}, I, { bag: all }), K, need), inLot = ks.some((k) => FL[k] > 0) ? '집터에 둔 것까지 지금 ' : '지금 ';
  if (f) return Object.assign(f, { use, hutFix: true, claimStep: false, homeStep: true, stage: 'build', item: String(f.item).replace(/^터에 쓸/, '집터를 넓힐'), guide: [say].concat(f.guide.map((g) => (typeof g === 'string' ? g.replace('터를 잡으려면', '더 잡으려면').replace('지금 ', inLot).replace(' 다 모이면 빈터에서 ', ' 다 모이면 그 칸에 서서 ').replace(' 키로 터를 잡습니다.', ' 키로 잡습니다.') : g))) });
  const lack = ks.filter((k) => all[k] < need[k]);
  if (lack.length) return Object.assign(base, { item: '집터를 넓힐 재료 모으기', target: null, use, guide: [`${say}더 잡으려면 ${lack.map((k) => `${I.itemKo ? I.itemKo(k) : k} ${need[k]}개`).join(', ')}가 있어야 합니다.`] });
  if (p.noun === '내 집터' && Math.hypot(X.at.x - I.me.x, X.at.y - I.me.y) > ONB_HUT_BY) return Object.assign(p, { use: need });   // 멀리 있다 — 먼저 집터로(걷는 길 안내 그대로)
  base.use = need;
  const off = I.off || { x: 0, y: 0 }, far = (q) => Math.hypot(q.x - I.me.x, q.y - I.me.y), g = ((I.myLotFloor && I.myLotFloor.piles) || []).filter((q) => ks.indexOf(q.k) >= 0 && has(q.k) < need[q.k]).map((q) => ({ k: q.k, x: q.x + off.x, y: q.y + off.y })).sort((a, b) => far(a) - far(b))[0];
  if (g) return Object.assign(base, { item: '집터에 둔 재료 줍기', noun: `집터에 둔 ${I.itemKo ? I.itemKo(g.k) : g.k} 더미`, target: { x: g.x, y: g.y }, guide: [`${say}거기 쓸 재료를 집터에 내려놓았습니다. 새로 구하지 말고 주우십시오.`] });
  const t = X.left.find((q) => q.in) || X.left.slice().sort((u, v) => Math.hypot(u.x - I.me.x, u.y - I.me.y) - Math.hypot(v.x - I.me.x, v.y - I.me.y))[0];
  const dx = t.x - I.me.x, dy = t.y - I.me.y, w = (!t.in && I.words) ? I.words(dx, dy) : '';
  if (t.in) return Object.assign(base, { item: '집터 넓히기', btn: 'claim', target: null, guide: [`${say}지금 선 칸이 그 칸입니다. 터 잡기 단추를 누르거나 `, K('C'), ' 키를 누르십시오.'] });
  return Object.assign(base, { item: '집터 넓히기', target: w ? null : { x: t.x, y: t.y },
    guide: [w ? `${head}${own}붙은 칸 ${n}개를 더 잡으면 지을 수 있습니다 — ${w}으로 ${Math.max(1, Math.round(Math.hypot(dx, dy) / 32))}걸음 옮기십시오. 거기서 터 잡기 단추를 누르거나 ` : `${say}그 칸에 서서 터 잡기 단추를 누르거나 `, K('C'), ' 키를 누르십시오.'] });
}
// ★★[T2435 2026-12-29 · PM 카드] 움집 재료를 가는 김에 — 움집이 네 단계라 칸이 단계마다 "움집터로" 되돌려 보내고 다시 내보냈다(지난 판 열한 손님이 한 채에 두 ~ 네 번 · 250 ~ 850걸음).
//     칸이 집터 · 움집터로 돌아가라고 할 차례에 셈한다: [지금 돌아갔다가 단계마다 다시 나옴] ↔ [다음 단계들의 나무 · 돌 · 풀을 여기서 마저 모아 한 번에 돌아감] — 걷는 초(짐 배수까지)가 짧은 쪽.
//     나무만 여기서 · 풀은 집 곁 갈대에서처럼 재료마다 · 단계마다 따로 고른다(많아야 4×4×4 가지). 캐는 초는 어디서나 같아 뺀다. 떠나기 전에 도끼 · 기둥 · 이엉을 만들어 짐을 던다(나무 여섯 18 kg → 기둥 둘 12 kg).
//   안 권함: 걸음 배수가 단계마다 다닐 때보다 더 떨어져 0.6 밑이 되는 묶음 · 돌아갈 때까지의 허기가 문턱(`ONB_DELIVER_HUNGER`) 밑인 묶음.
//   움집터 곁에 무엇이 있는지는 빈터 둘레 기억(`onbLotSeen` T2432) · 갈대는 터 곁에 섰을 때 본 것. 본 적이 없으면 여기 것까지 다시 나오는 것으로 센다.
const ONB_HUT_SLOW = 0.6, ONB_HUT_SITE = { '내 집터': 1, '움집터': 1 }, ONB_HUT_REED_R = 12;   // 12 = 걸음(터 곁)
let onbHutReed = null;   // 터 곁에서 본 갈대 물가 { key: 터 자리, x, y }
function onbHutReedNote(I) {
  const T = I && (I.mySite || I.myLot9), cell = I && I.wordsCell > 0 ? I.wordsCell : 0;
  if (!T || !I.me || !I.nearReed || !cell || I.myHut || Math.hypot(I.me.x - T.x, I.me.y - T.y) > ONB_HUT_REED_R * cell) return;
  const key = Math.floor(T.x / cell) + ',' + Math.floor(T.y / cell);
  if (onbHutReed && onbHutReed.key === key) return;
  const r = I.nearReed(); if (r && !r.cut && !r.land) onbHutReed = { key, x: r.x, y: r.y };
}
//   ★★[T2467 ㉲ 2026-12-30 · PM 카드] 화면이 본 갈대가 없어도 서버가 걸어서 닿는다고 답한 갈대(칸 물음 `reed`)가 곁이면 그것도 여기 것으로 센다 → { x, y } | null
//     왜: 풀 칸(`onbReedFar`)은 그 답으로 손님을 갈대 앞에 세우는데 셈은 보인 갈대만 알아서, 겨울 임업1 손님이 풀 넷만 베고 220걸음을 돌아갔다가 이엉 풀 열둘 때문에 또 나왔다(보고/T2462).
//     새로 묻지 않는다 — 방금 풀을 모으며 받아 둔 답만 읽는다. 갈대를 찾는 둘레(`ONB_REED_R`) 안만.
function onbHutReedAns(I) {
  const A = (I.winterOff && I.reedWas) ? I.reedWas() : null, me = I.me, cell = I.wordsCell, off = I.off || { x: 0, y: 0 };
  if (!A || !A.ok || !me || !(cell > 0)) return null;
  const x = A.here ? A.x : A.ex, y = A.here ? A.y : A.ey; if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  const q = { x: x + off.x, y: y + off.y };
  return Math.hypot(q.x - me.x, q.y - me.y) <= ONB_REED_R * cell ? q : null;
}
// 집터 바닥에 둔 재료 { 품목: 수 } — 다음 단계에서 도로 줍는다(걸음이 절반 밑이면 짐 칸이 집터에 내려놓으라 한다 · T2229)
function onbHutFloor(I) { return (I && I.lotFloor && I.myLotFloor && I.myLotFloor.items) || {}; }
// 다음 단계들에 모자란 것 → { G: [{ st, need, lack: { 원재료: 수 } }], keep: 지금 단계 몫 } | null. 가방 · 집터 바닥의 것은 앞 단계부터 쓴다.
function onbHutAhead(I) {
  const FL = I.firstLot, site = I.mySite, SS = FL && FL.stages && (site && !site.small ? FL.stages.big : FL.stages.small), RC = (FL && FL.recipes) || {}, R = I.recipes || {};
  if (!SS || !I.bag) return null;
  const n = site ? site.stage | 0 : 0, keep = Object.assign({}, site && SS[n] ? SS[n].need : null), bag = {}, G = [], floor = Object.assign({}, onbHutFloor(I));
  for (const k of Object.keys(keep)) { const h = Math.min(floor[k] | 0, Math.max(0, keep[k] - Math.floor(I.bag[k] || 0))); if (h > 0) { keep[k] -= h; floor[k] -= h; } }   // ★[T2488] 지금 단계 몫 가운데 집터에 두고 온 것 — 다음 단계 몫으로 또 세지 않는다
  for (const k of Object.keys(I.bag)) bag[k] = Math.floor(I.bag[k] || 0) - (keep[k] | 0);
  const own = Object.assign({}, bag), fl = Object.assign({}, floor), off = (k, n) => { const h = Math.min(n, fl[k] | 0); if (h > 0) fl[k] -= h; return n - h; }; let axe = null;   // 도끼는 한 번만 만든다
  for (let i = n + 1; i < SS.length; i++) {
    const need = SS[i].need || {}, g = { st: SS[i], need, lack: {}, make: [] };
    const raw = (o, m) => { for (const q of Object.keys(o)) { const w = o[q] * m, h = Math.min(w, Math.max(0, bag[q] || 0)); bag[q] = (bag[q] || 0) - h; const l = off(q, w - h); if (l > 0) g.lack[q] = (g.lack[q] || 0) + l; } };
    for (const k of Object.keys(need)) {
      const r = RC[k], h = Math.min(need[k], Math.max(0, bag[k] || 0)), m = r ? off(k, need[k] - h) : need[k] - h; bag[k] = (bag[k] || 0) - h;
      if (!(m > 0)) continue;
      if (!r) { raw({ [k]: 1 }, m); continue; }
      if (r.tool && axe !== r.tool && !onbToolHas(I, [r.tool], false)) { const c = R[r.tool] && R[r.tool].cost; if (!c) return null; axe = r.tool; raw(c, 1); g.make.push({ k: r.tool, from: c, n: 1, times: 1, tool: true }); }
      const per = Object.values(r.to)[0] || 1, times = Math.ceil(m / per);
      raw(r.from, times); g.make.push({ k, from: r.from, n: per, times, by: r.tool || null });
    }
    G.push(g);
  }
  for (const g of G) g.jobs = g.make.concat(Object.keys(g.need).filter((k) => !g.make.some((m) => m.k === k)).map((k) => ({ k, from: { [k]: g.need[k] }, times: 1, raw: true })));   // 할 일 차례 — 만들 것(도끼 · 기둥 …) 다음에 그대로 드는 원재료
  return { G, keep, bag: own, floor };
}
// 고름 → { 원재료: 여기서 모을 단계 수 } | null(종전대로 돌아감). 가지마다 다 지을 때까지를 칸이 시키는 차례대로 걸어 본다(나무 한 그루에 여섯 개 · 재료가 차면 그 자리에서 만들어 가벼워짐).
function onbHutPick(I, A, T) {
  const C = I.carry, W = I.weights, me = I.me, cell = I.wordsCell > 0 ? I.wordsCell : 0, tc = I.toolCfg || {}, via = tc.via || {}, V = tc.verbs || {};
  if (!C || !(C.cap > 0) || !W || !me || !cell || !I.nearRes) return null;
  const S = I.lotSeen ? I.lotSeen() : null, st = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / cell, ks = [], here = {}, far = {}, kgOf = (k) => +W[k] || 0, TK = Math.floor(T.x / cell) + ',' + Math.floor(T.y / cell);
  const okAt = (h) => (h && !h.cut && !h.land ? h : null);
  for (const g of A.G) for (const k of Object.keys(g.lack)) if (ks.indexOf(k) < 0) ks.push(k);
  for (const k of ks) {
    const w = via[k], L = []; let s = null;
    if (k === ONB_REED_ITEM) {
      const h = okAt(I.nearReed ? I.nearReed() : null) || onbHutReedAns(I); if (h) L.push(h); if (onbHutReed && onbHutReed.key === TK) s = onbHutReed;
      //   ★[T2454] 덤불도 — 하나에 풀 하나(E 한 번에 없어진다). 종전 셈은 갈대만 알아 물가 없는 여름 임업1 이 덤불 숲을 두 번 나갔다.
      //     보이는 것만으로 모자라면 나머지는 하나마다 보이는 거리 끝(`leg`)까지 걸어야 있다고 센다 — 짐이 무거우면 그 몫이 커져 먼저 돌아가 내려놓는다(보고/T2454 `bush.js`: 땅 수십 곳 걷는 분 가운데 15 ~ 25 % 줄어듦).
      const src = ((tc.bare || {})[k] || []).filter((q) => q !== 'reed'), n = A.G.reduce((a, g) => a + (g.lack[k] || 0), 0), B = (src.length && !I.winterOff) ? (I.bushAll ? I.bushAll(src, n) : I.nearRes(src, { many: n })) : null;   // ★[T2463] 본 덤불을 기억
      if (Array.isArray(B) && B.length) { const vr = ((typeof window !== 'undefined' && +window.__resViewR) || 0) / cell, leg = Math.max(vr, ...B.filter((q) => !q.mem).map((q) => st(me, q))); for (const q of B) L.push(Object.assign({ one: true, leg }, q)); }
    }
    else if (w) {
      const skip = new Set(), one = w.res !== ONB_REACH_TREE;
      if (V[w.verb] && onbToolHas(I, V[w.verb].ok || [], false)) for (let i = 0; i < (one ? 1 : A.G.length); i++) { const h = okAt(I.nearRes([w.res], { skip })); if (!h) break; L.push(h); skip.add(onbFoodKey(h)); }   // 벨 · 캘 연장이 없으면 여기서 못 모은다
      s = S ? S.at[w.res] : null;
    }
    here[k] = L; far[k] = s ? L.concat([s]) : L;
  }
  const can = ks.filter((k) => here[k].length); if (!can.length) return null;
  const run = (c) => {   // c = 재료마다 앞의 몇 단계 몫을 여기서 → { t: 다 지을 때까지 걷는 몫, out: 이번에 돌아갈 때까지, low: 가장 느린 배수 }
    let t = 0, kg = C.kg, p = me, low = 1; const bag = Object.assign({}, A.bag), used = new Set(), done = new Set();
    const go = (q) => { const v = onbLoadMul(kg / C.cap), d = st(p, q); if (d > 0) low = Math.min(low, v); t += d / v; p = q; };
    const add = (k, n) => { bag[k] = (bag[k] || 0) + n; kg += n * kgOf(k); };
    const get = (k, n, L) => { while (L.length && (bag[k] || 0) < n) { const Q = L.filter((q) => !used.has(q)), q = (Q.length ? Q : L).reduce((a, b) => (st(p, b) < st(p, a) ? b : a)); if (q.one && used.has(q)) { t += q.leg / onbLoadMul(kg / C.cap); add(k, 1); continue; } go(q); if (via[k]) { add(k, ONB_TOOL_DIG_N); if (via[k].res === ONB_REACH_TREE) used.add(q); } else if (q.one) { add(k, 1); used.add(q); } else add(k, n - (bag[k] || 0)); } };
    const make = (m) => { done.add(m); if (m.raw) return; for (const q of Object.keys(m.from)) add(q, -m.from[q] * m.times); add(m.k, m.tool ? 1 : m.n * m.times); };
    const held = {};   // 앞 단계 몫으로 잡아 둔 것
    A.G.forEach((g, i) => { for (const m of g.jobs) { const E = Object.keys(m.from), w = (q) => m.from[q] * m.times + (held[q] || 0); for (const q of E) if (i < (c[q] | 0)) get(q, w(q) - (A.floor[q] | 0), here[q]); if (E.every((q) => (bag[q] || 0) >= w(q))) make(m); if (m.raw || !done.has(m)) for (const q of E) held[q] = w(q); } });
    go(T); const out = t; for (const k of Object.keys(A.keep)) kg -= A.keep[k] * kgOf(k); for (const k of Object.keys(A.floor)) add(k, A.floor[k]);
    for (const g of A.G) {
      for (const m of g.jobs) { if (!m.raw && done.has(m)) continue; for (const q of Object.keys(m.from)) get(q, m.from[q] * m.times, far[q] || []); if (!m.raw) make(m); }
      go(T); for (const k of Object.keys(g.need)) add(k, -g.need[k]);
    }
    return { t, out, low };
  };
  //   ★★[T2454] 걸음 배수 규칙(0.6)은 나무 · 돌 묶음에만 묻는다 — 풀 열두 개는 3.6 kg(나무 한 그루 18 kg)이라 배수가 0.06 밑으로만 떨어진다. 짐 47.7 kg(0.636)인 봄 임업1 이
  //     갈대 앞에서 풀 셋만 베고 224걸음을 돌아갔다가 다시 나온 까닭(보고/T2454). 느려지는 몫은 걷는 셈(t)에 그대로 든다.
  const lowOf = (c, r) => (c[ONB_REED_ITEM] > 0 ? run(Object.assign({}, c, { [ONB_REED_ITEM]: 0 })) : r).low;
  const zero = run({}), F = I.fishPile || {}, sps = (F.sps > 0 && C.mv > 0) ? F.sps / C.mv : ONB_WALK_SPS;
  const fed = (r, n) => ((Number.isFinite(I.hunger) && F.drain > 0) ? I.hunger - (r.out / sps + n * ONB_TOOL_DIG_SEC) * F.drain > ONB_DELIVER_HUNGER : !(((I.bodyNeed || {}).hunger | 0) >= 1));
  let best = null, bt = zero.t;
  const each = (i, c) => {
    if (i < can.length) { const k = can[i]; let had = -1; for (let j = 0; j <= A.G.length; j++) { let n = 0; A.G.forEach((g, q) => { if (q < j) n += g.lack[k] || 0; }); if (n === had) continue; had = n; each(i + 1, Object.assign({}, c, { [k]: n > 0 ? j : 0 })); } return; }
    if (!can.some((k) => c[k] > 0)) return;
    const r = run(c); if (!(r.t < bt - 1e-9) || lowOf(c, r) < Math.min(ONB_HUT_SLOW, zero.low) - 1e-9 || !fed(r, can.filter((k) => c[k] > 0).length)) return;
    best = c; bt = r.t;
  };
  //   ★[T2463] 마저 모으기로 했으면 그 재료 하나를 손에 넣을 때까지 붙든다(`onbHutHeld`)
  const H = I.hutKeep ? I.hutKeep() : null, key = TK + JSON.stringify(A.G.map((g) => g.lack)), gap = (c) => Math.min(...can.filter((k) => c[k] > 0).map((k) => Math.min(...here[k].map((q) => st(me, q)))));
  if (H && onbHutHeld(H, key, H.c && Object.keys(H.c).every((k) => !(H.c[k] > 0) || (can.indexOf(k) >= 0 && fed(run(H.c), 1))) ? gap(H.c) : null)) return H.c;
  each(0, {});
  if (H) { if (best && H.n >= ONB_LOT_FREE) best = null; H.c = best; H.d = best ? gap(best) : null; }
  return best;
}
// ★★[T2463] 고른 쪽을 붙든다 — 두 길의 초가 비슷한 자리에서는 두 걸음마다 가까운 덤불의 묶음이 바뀌어 셈이 뒤집힌다(온 마을 셈). 마저 모으기로 한 것만 붙들고(집으로 가던 손님은 더 나은 것이 보이면 한 번 바꾼다)
//   풀리는 때: 모자란 수가 바뀜(하나 모았음) · 그 재료가 안 보이거나 배고픔 · 가장 가까웠던 때보다 열 걸음 더 멀어짐. 모자란 수가 그대로인데 두 번 풀렸으면 집으로(T2445 `onbLotHeld` 와 같은 결).
const ONB_HUT_DRIFT = 10;   // 걸음
let onbHutKeep = null;   // { key: 터 + 모자란 수, c: 고른 묶음, d: 그 재료까지 가장 가까웠던 걸음, n: 풀린 번 }
function onbHutHeld(H, key, gap) {   // gap = 고른 재료까지 걸음 | null(못 감)
  if (H.key !== key) { H.key = key; H.c = null; H.d = null; H.n = 0; return false; }
  if (!H.c) return false;
  if (gap != null && gap <= H.d + ONB_HUT_DRIFT) { H.d = Math.min(H.d, gap); return true; }
  H.c = null; H.n++; return false;
}
//   종전 칸(집터 · 움집터로 돌아가기) → 마저 모으는 편이 빠르면 다음 단계 재료의 한 걸음(얻는 걸음은 다른 칸과 같은 사다리 `onbGetStep`)
function onbHutGo(p, I, K) {
  if (I.hutFix && !I.mySite) return p;   // ★[T2438] 터부터 넓혀야 한다 — 다음 단계 재료는 터파기 뒤
  const T = p.target, A = onbHutAhead(I);
  if (!A) return p;
  const c = onbHutPick(I, A, T), W = I.weights || {}, light = (m) => Object.keys(m.from).reduce((a, q) => a + m.from[q] * m.times * (+W[q] || 0), 0) > (m.tool ? 1 : m.n * m.times) * (+W[m.k] || 0);
  const ko = (k) => (I.itemKo ? I.itemKo(k) : String(k)), jo = (w, a, b) => (typeof vvJosa === 'function' ? vvJosa(w, a, b) : a), keep = Object.assign({}, A.keep), bag = {}, fl = Object.assign({}, A.floor);
  const list = (o) => { const q = Object.keys(o).map((k) => `${ko(k)} ${o[k]}개`), z = q.pop(); return q.length ? `${q.join(', ')}${jo(q[q.length - 1], '과', '와')} ${z}` : z; };
  for (const k of Object.keys(I.bag)) bag[k] = Math.floor(I.bag[k] || 0) - (keep[k] | 0);
  const base = { stage: 'build', homeStep: true, hutAhead: true };
  for (let i = 0; i < A.G.length; i++) {
    const g = A.G[i], use = Object.assign({}, keep); for (const k of Object.keys(g.need)) use[k] = (use[k] | 0) + g.need[k];
    const why = `${g.st.label}에 ${list(g.need)}가 듭니다. `, head = `움집터로 돌아가기 전에 다음 재료도 모으십시오. 다녀와서 다시 나오는 것보다 빠릅니다. ${why}`;
    for (const m of g.jobs) {
      const want = {}, L = ko(m.k); for (const q of Object.keys(m.from)) want[q] = m.from[q] * m.times;
      const miss = Object.keys(want).filter((q) => (bag[q] || 0) < want[q]), now = c ? miss.filter((q) => i < (c[q] | 0) && (bag[q] || 0) + (fl[q] | 0) < want[q]) : [];
      const all = Object.assign({}, use); for (const q of Object.keys(want)) all[q] = (all[q] | 0) + want[q];
      if (!miss.length) {
        if (!m.raw && !(m.by && !onbToolHas(I, [m.by], false)) && light(m)) return Object.assign({}, base, { item: `${L} 만들기`, target: null, use: all,
          guide: [`움집터로 돌아가기 전에 ${L}${jo(L, '을', '를')} 만들어 가면 짐이 가벼워집니다. ${why}제작 창에서 ${L}${jo(L, '을', '를')} 만드십시오(${m.times}번). 제작 창은 `, K('K'), ' 키로 엽니다.'] });
      } else for (const q of now.sort((a, b) => onbQuestTier(I, a, want[a]) - onbQuestTier(I, b, want[b]))) {
        const Q = ko(q), n = want[q] - (bag[q] || 0) - (fl[q] | 0), g1 = onbGetStep(I, K, q, onbQuestTier(I, q, Infinity), `${head}${m.raw ? '' : `${L}${jo(L, '을', '를')} 만들려면 `}${Q} ${n}개가 더 있어야 합니다. `, [], Object.assign({}, base, { item: m.raw ? `${Q} 모으기` : `${L} 재료 모으기` }));
        if (g1 && !g1.target && q === ONB_REED_ITEM && g1.noun !== ONB_REED_NOUN) {   // ★[T2463] 셈에 든 덤불이 지금은 화면 밖 — 기억한 자리로 곧게 걸을 수 있으면 거기로 · 없으면 종전대로 돌아감
          const src = (((I.toolCfg || {}).bare || {})[q] || []).filter((x) => x !== 'reed'), m = I.bushAll ? (I.bushAll(src, 8) || []).find((x) => !(I.lineCut && I.lineCut(x))) : null; if (!m) continue;
          g1.noun = onbResKo(I, m.type); g1.target = { x: m.x, y: m.y }; g1.guide = g1.guide.slice(0, 2).concat([' 키로 얻습니다.']);
        }
        if (g1 && !g1.noTree) { g1.homeStep = true; g1.hutAhead = true; g1.use = all; return g1; }
      }
      for (const q of Object.keys(want)) { const h = Math.min(want[q], Math.max(0, bag[q] || 0)); bag[q] = (bag[q] || 0) - h; if (fl[q]) fl[q] = Math.max(0, fl[q] - (want[q] - h)); }
    }
    for (const k of Object.keys(g.need)) { if (!g.jobs.some((m) => m.raw && m.k === k)) bag[k] = Math.max(0, (bag[k] || 0) - g.need[k]); keep[k] = (keep[k] | 0) + g.need[k]; }
  }
  return p;
}
//   움집 재료를 구하러 나서는 걸음인데 그 재료가 집터 바닥에 있고 새로 구하는 곳보다 가까우면 그 더미로(걸음이 절반 밑이라 내려놓은 나무 아홉 개를 두고 51걸음 밖 나무로 나갔다 — T2435 첫 판). 줍는 단추는 짐 줄의 것(`onbLotBtn`).
function onbHutPile(p, I) {
  if (I.hutFix && !I.mySite) return p;   // ★[T2438] 터부터 넓혀야 한다 — 다음 단계 재료는 터파기 뒤
  const fe = (p.hutAhead || p.btn || !p.use || !I.lotFloor) ? null : onbLotFetch(I, p), M = I.myLotFloor, me = I.me; if (!fe || !me || !Array.isArray(M.piles)) return p;
  const off = I.off || { x: 0, y: 0 }, d = (q) => Math.hypot(q.x - me.x, q.y - me.y), L = I.itemKo ? I.itemKo(fe.k) : String(fe.k);
  const g = M.piles.filter((q) => q.k === fe.k).map((q) => ({ x: q.x + off.x, y: q.y + off.y })).sort((a, b) => d(a) - d(b))[0];
  if (!g || (p.target && d(p.target) < d(g))) return p;
  return { stage: 'build', homeStep: true, item: '집터에 둔 재료 줍기', use: p.use, noun: `집터에 둔 ${L} 더미`, target: g, guide: ['움집에 쓸 재료를 집터에 내려놓았습니다. 새로 구하러 나가는 것보다 가깝습니다.'] };
}
const onbReach = {}, onbReachAsk = {};
// ★★[T2459 2026-12-30 · PM 카드] 말한 쪽 붙들기 — 여덟 쪽 경계 언저리로 난 길을 걸으면 칸마다 새로 센 쪽이 경계를 넘나들어 "해 지는 쪽 ↔ 해 지는 북쪽"이 3초마다 뒤집혔다(겨울 이웃 길 1,258걸음 내내 · 보고/T2456 5절).
//     쪽을 말하는 자리 둘을 다 여기로 지나게 한다: 서버 칸 물음 답(`onbReachTake`) · 화면이 직접 세는 쪽(`I.words`). 말한 쪽은 참 쪽이 그 낱말 한가운데에서 쪽 하나의 너비(여덟 쪽의 한 쪽 = 옆 쪽의 한가운데)만큼 벗어날 때까지 그대로.
//     길 첫 마디의 쪽(돌아가는 길 · 이웃 마을 길)은 서버가 겨눈 칸(`leg` · T2461)을 같이 준다. 그것이 없는 답(끔)은 낱말뿐이라 답이 옆 쪽으로 바뀐 자리에서 서버가 길을 겨누는 거리(`ONB_TURN_AHEAD`)만큼 걷는 동안만 붙들고, 두 쪽 넘게 바뀌었으면(길이 꺾임) 바로 새 쪽.
//     말한 쪽 바로 앞이 막혔거나 · 그새 멀리 옮겨졌으면 붙들지 않는다.
const ONB_TURN_AHEAD = 12;   // 칸 — 서버 `T2315_HOLD_SLACK`(길을 열두 칸 앞까지만 겨눔 · 하네스가 맞댐)
const ONB_TURN_FREE = 4;     // 칸 — 붙든 쪽 앞이 이만큼은 트여 있어야(서버가 앞말을 붙드는 가장 짧은 토막 `_t2424Way` 와 같은 수)
const onbTurn = { ans: {}, pts: [], W: null };
function onbTurnW() {   // 낱말 여덟(한가운데 각 = 차례 × 한 쪽 너비) — 표를 베끼지 않고 정본에 물어 만든다
  if (!onbTurn.W) onbTurn.W = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => DirWord.dirWordScreen(Math.cos(k * Math.PI / 4), Math.sin(k * Math.PI / 4)));
  return onbTurn.W;
}
function onbTurnFree(k, x, y) {   // (절대) 그 낱말 한가운데로 곧게 몇 칸이 트였나
  if (typeof isTerrainBlockedAtAbs !== 'function') return true;
  const a = k * Math.PI / 4, u = Math.sin(a) + Math.cos(a) / 2, v = Math.sin(a) - Math.cos(a) / 2, h = Math.hypot(u, v);   // 화면 쪽 → 세계 쪽(`DirWord.worldToScreen` 의 거꾸로)
  for (let d = 16; d <= ONB_TURN_FREE * 32; d += 16) if (isTerrainBlockedAtAbs(x + u / h * d, y + v / h * d)) return false;
  return true;
}
// e = 붙든 것({ w } · 고쳐 적음) · now = 방금 센 낱말 · (x, y) = 선 자리(절대) · v = 참 쪽(세계 차 · 모르면 null) · far = 모를 때 붙드는 걸음 → 말할 낱말
function onbTurnKeep(e, now, x, y, v, far) {
  const W = onbTurnW(), i = W.indexOf(e.w), j = W.indexOf(now), step = Math.PI / 4, jump = !(Math.hypot(x - e.x, y - e.y) <= ONB_TURN_AHEAD * 32);
  e.x = x; e.y = y;
  let hold = false;
  if (i >= 0 && j >= 0 && i !== j && !jump && onbTurnFree(i, x, y)) {
    if (v) { const s = DirWord.worldToScreen(v.x, v.y), d = Math.abs(Math.atan2(s.y, s.x) - i * step) % (2 * Math.PI); hold = Math.min(d, 2 * Math.PI - d) <= step; }
    else if ((i - j + 8) % 8 === 1 || (j - i + 8) % 8 === 1) { if (!e.f) e.f = { x, y }; hold = Math.hypot(x - e.f.x, y - e.f.y) < Math.min(ONB_TURN_AHEAD, far) * 32; }
  }
  if (!hold) { e.w = now; e.f = null; }
  return e.w;
}
// 서버 답 한 통의 쪽 — 토막 답(`n` · 빈터 · 마을 · 집터까지 걷는 길)은 앞서 말한 토막이 남았으면 그 토막을 마저 말한다
function onbTurnAns(m, ox, oy) {
  if (typeof DirWord === 'undefined' || !m || !m.ok || !m.dir || !Number.isFinite(m.x) || !Number.isFinite(m.y)) return m;
  const e0 = onbTurn.ans[m.kind], e = (e0 && e0.item === m.item) ? e0 : (onbTurn.ans[m.kind] = { item: m.item, w: null, x: 0, y: 0, f: null, leg: null }), end = Number.isFinite(m.ex) && Number.isFinite(m.ey);
  if (m.n >= 1) {
    const L = e.leg, v = L ? { x: L.x - m.x, y: L.y - m.y } : null, n = v ? Math.round(Math.hypot(v.x, v.y) / 32) : 0;
    if (n < 1) e.w = null;   // 그 토막을 다 걸었다 — 새 토막
    const w = onbTurnKeep(e, m.dir, m.x + ox, m.y + oy, v, 0);
    if (w !== m.dir) return Object.assign({}, m, { dir: w, n, steps: Math.max(n, +m.steps || 0), ex: L.x, ey: L.y });
    e.leg = end ? { x: m.ex, y: m.ey } : null;
    return m;
  }
  //   ★[T2461] 낱말이 겨눈 칸(`leg` — 물은 칸에서 몇 칸)이 실려 오면 그쪽이 참 쪽 — 돌아가는 길 · 이웃 마을 길도 45° 안에서 붙든다
  const G = Array.isArray(m.leg) ? { x: (Math.floor(m.x / 32) + m.leg[0]) * 32 + 16 - m.x, y: (Math.floor(m.y / 32) + m.leg[1]) * 32 + 16 - m.y } : null;
  const w = onbTurnKeep(e, m.dir, m.x + ox, m.y + oy, G || ((!m.around && end) ? { x: m.ex - m.x, y: m.ey - m.y } : null), +m.steps || 0);
  return w === m.dir ? m : Object.assign({}, m, { dir: w });
}
// 화면이 직접 세는 쪽 — 같은 자리(움직이지 않는 목표)를 두고 묻는 동안 붙든다. 한 칸 안쪽 차는 낱말의 폭을 재는 물음이라 그대로 답한다. now = 이미 말한 낱말을 그 자리에 적기만
function onbTurnWord(me, dx, dy, now) {
  const w = now || DirWord.dirWord(dx, dy); if (!me || !(Math.hypot(dx, dy) > 32)) return w;
  const x = me.x + dx, y = me.y + dy, P = onbTurn.pts; let i = P.findIndex((q) => Math.abs(q.tx - x) < 1 && Math.abs(q.ty - y) < 1), e = i >= 0 ? P.splice(i, 1)[0] : null;
  if (!e || now) e = { tx: x, ty: y, w, x: me.x, y: me.y, f: null };
  P.unshift(e); if (P.length > 16) P.pop();   // 한 칸이 한 번에 묻는 자리는 몇 안 된다 — 안 묻는 것부터 잊는다
  return onbTurnKeep(e, w, me.x, me.y, { x: dx, y: dy }, 0);
}
// ★[T2366] 나무 답이 있다가 "없음"이 되면 앞 답의 끝 칸을 달아 둔다(`was`) — 돌도끼 재료를 모으러 스무 걸음 나온 것만으로 "나무가 없습니다. 다른 부탁을 보십시오"에 3분 넘게 두 번 섰다(가을 어촌1 · 부탁이 다 곡괭이가 드는 광석).
//     그 자리 가까이(40걸음)에서도 없다면 베인 것이니 잊고 · 300걸음 넘게 떠나도 잊는다.
function onbTreeWas(P, msg) {
  if (msg.kind !== ONB_REACH_TREE || msg.ok || msg.out || !P) return null;
  const w = (P.ok && P.ex != null) ? { x: P.ex, y: P.ey } : P.was, d = w ? Math.hypot(w.x - msg.x, w.y - msg.y) / 32 : 0;
  return (d >= 40 && d <= 300) ? w : null;
}
// ★[T2390] 광맥도 같다 — 답하던 광맥이 "없음"이 되면 앞 답의 끝 칸 · 짐 문턱을 달아 둔다. 짐을 두러 집터로 가는 동안 찾는 둘레를 벗어나자 칸이 "광맥이 없습니다"로 되돌아가
//     곡식을 끝내 못 내려놓고 오갔다(여름 광산4). 잊는 때는 나무와 같은 두 수(광맥에서 40걸음 안 · 답 들은 자리에서 300걸음 밖).
function onbVeinWas(P, msg) {
  if (msg.kind !== ONB_REACH_VEIN || msg.ok || msg.out || !P || P.item !== msg.item) return null;
  const w = (P.ok && P.ex != null) ? { x: P.ex, y: P.ey, ax: +P.x, ay: +P.y, pack: P.pack } : P.was;
  return (w && Math.hypot(w.x - msg.x, w.y - msg.y) / 32 >= 40 && Math.hypot(w.ax - msg.x, w.ay - msg.y) / 32 <= 300) ? w : null;
}
// ★★[T2429 ㉮ 2026-12-28 · PM 카드] 굽던 마을 화덕도 같다 — 서버 답은 깨어 있는 둘레의 불만 본다. 손님이 화덕에서 구워 먹고 110걸음 밖 물가로 돌아오면 마을 둘레가 잠들어 같은 물음이 "닿는 불 없음"이 되고,
//     칸은 한 마리를 들고 「구울 불이 없습니다」 로 도끼 돌을 찾으러 물가를 떠나게 했다(가을 광산3 60분 = 한 마리 굽기 열아홉 번 · 보고/T2429). 답하던 화덕의 자리 · 돌아가는 몫을 달아 둔다.
//     마을 화덕만(모닥불은 꺼진다). 잊는 때 = 화덕에서 40걸음 안(깨어 있는데 없다면 꺼진 것 — 위 둘과 같은 수) · 서버가 불을 찾는 둘레 밖.
const ONB_COOK_FAR = 155;   // 걸음 — 서버 `T2190_FAR_STEPS`(하네스가 맞댐)
function onbCookWas(P, msg) {
  if (msg.kind !== ONB_REACH_COOK || msg.ok || msg.out || !P) return null;
  const w = !P.ok ? P.was : (P.bk === '화덕' && Number.isFinite(P.gx) && Number.isFinite(P.gy)) ? { x: P.gx, y: P.gy, bk: P.bk, more: Math.max(0, (+P.steps || 0) - Math.hypot(P.gx - P.x, P.gy - P.y) / 32) || 0 } : null;
  const d = w ? Math.hypot(w.x - msg.x, w.y - msg.y) / 32 : 0;
  return (d >= 40 && d + w.more <= ONB_COOK_FAR) ? w : null;
}
// 굽는 불 답 — "없음"인데 아까 답하던 화덕이 달려 있으면 물은 자리에서 그 화덕까지의 쪽 · 걸음(가까이 가면 마을이 깨어 서버가 새로 답한다)
function onbCookAns(I) {
  const A = I.reach(ONB_REACH_COOK), w = (A && !A.ok) ? A.was : null;
  if (!w || !I.words) return A;
  const dx = w.x - A.x, dy = w.y - A.y;
  return { ok: true, was: w, x: A.x, y: A.y, gx: w.x, gy: w.y, bk: w.bk, dir: I.words(dx, dy), steps: Math.max(1, Math.round(Math.hypot(dx, dy) / 32 + w.more)) };
}
//   ★[T2366] 재료를 모으다 찾는 둘레를 벗어났어도 조금 전 답한 나무 자리(`was` — `onbTreeWas`)가 있으면 그 쪽 · 걸음
function onbTreeWasTxt(I, A, noun) {
  const w = (A && !A.ok) ? A.was : null; if (!w || !I.words) return '';
  const dx = w.x - A.x, dy = w.y - A.y;
  return `둘러본 곳 가운데 걸어서 닿는 ${noun || '나무는'} ${I.words(dx, dy)}으로 ${Math.max(1, Math.round(Math.hypot(dx, dy) / 32))}걸음입니다.`;
}
function onbReachTake(msg) {
  if (!msg || !ONB_REACH_KINDS[msg.kind]) return;
  { const c = (typeof conns !== 'undefined' && typeof primaryZoneId !== 'undefined') ? conns.get(primaryZoneId) : null, M = (c && c.meta) || {}; msg = onbTurnAns(msg, M.worldOffsetX || 0, M.worldOffsetY || 0); }   // ★[T2459] 말한 쪽 붙들기
  if (onbNbrOreTake(msg)) return;   // ★[T2478]
  const P = onbReach[msg.kind], keep = msg.kind === ONB_REACH_ORES && msg.out && P && P.list;   // ★[T2366] 물음을 안 받는 들판에 나가도 고른 광석이 바뀌지 않게 앞 답을 둔다
  const was = onbTreeWas(P, msg) || onbVeinWas(P, msg) || onbCookWas(P, msg);
  if (!keep) onbReach[msg.kind] = Object.assign({}, msg, was ? { was } : {}, { cell: Math.floor((+msg.x || 0) / 32) + ',' + Math.floor((+msg.y || 0) / 32) });
  if (msg.kind === 'water' && msg.ok && Number.isFinite(msg.gx) && Number.isFinite(msg.gy)) {   // ★[T2400] 서버가 걸어서 닿는다고 답한 물(존 로컬 → 절대)
    const c = (typeof conns !== 'undefined' && typeof primaryZoneId !== 'undefined') ? conns.get(primaryZoneId) : null;
    if (c && c.meta) onbWaterNote(msg.gx + (c.meta.worldOffsetX || 0), msg.gy + (c.meta.worldOffsetY || 0), false);
  }
  if (msg.kind === ONB_REACH_ROCK && msg.ok && Number.isFinite(msg.gx) && Number.isFinite(msg.gy)) {   // ★[T2499] 서버가 걸어서 닿는다고 답한 바위 — 찾는 둘레를 벗어나도 그리로
    const c = (typeof conns !== 'undefined' && typeof primaryZoneId !== 'undefined') ? conns.get(primaryZoneId) : null;
    if (c && c.meta) onbResSeenNote('at' + msg.gx + ',' + msg.gy, ONB_REACH_ROCK, msg.gx + (c.meta.worldOffsetX || 0), msg.gy + (c.meta.worldOffsetY || 0));
  }
  if (msg.kind === ONB_REACH_SPOT) onbRiverHear(msg);   // ★[T2457]
  if (msg.kind === ONB_REACH_HOME && msg.ok) onbOreAgain(msg.item);   // ★[T2473]
  const Q = onbReachAsk[msg.kind]; if (Q) Q.wait = false;
}
// ★★[T2473] 광석 부탁의 걸릴 분이 곧은 거리 어림(`est`)이었는데 그 마을까지 걷는 길 답이 왔다 — 게시판 박자(1분)를 안 기다리고 광석을 한 번 더 묻는다(열 걸음마다 되묻지 않게 물은 지 10초는 지난 뒤)
function onbOreAgain(vid) {
  const A = onbReach[ONB_REACH_ORES], Q = onbReachAsk[ONB_REACH_ORES], L = (A && A.list) || {};
  if (!Q || Q.wait || String(A && A.vid) !== String(vid) || Date.now() - Q.t < ONB_BOARD_ASK_MS * 2 || !Object.keys(L).some((k) => L[k] && L[k].est)) return;   // [T1310 클라 시계] 다시 물을 간격만
  A.cell = null; Q.t = 0;
}
// ★★[T2478] 이웃 광석 물음 — 한 번 받은 답은 바라는 품목이 그 안에 다 있는 동안 다시 묻지 않는다. 답에 없는 품목이 새로 걸려도 같은 칸에 선 동안은 안 묻는다. held = 받아 둔 답만(묻지 않음)
function onbNbrOreGet(c, items, vid, n, held) {
  const A = onbReach[ONB_REACH_NBR_ORES] || null, Q = onbReachAsk[ONB_REACH_NBR_ORES], O = onbReachAsk[ONB_REACH_ORES], now = Date.now();   // [T1310 클라 시계] 다시 물을 간격만
  const mine = A && A.vid === vid ? A : null;
  if (held || (mine && mine.list && items.split(',').every((k) => mine.list[k] !== undefined)) || typeof myAbsPredicted === 'undefined' || !myAbsPredicted || typeof sendPrimary !== 'function') return mine;
  const cell = Math.floor((myAbsPredicted.x - ((c && c.meta && c.meta.worldOffsetX) || 0)) / 32) + ',' + Math.floor((myAbsPredicted.y - ((c && c.meta && c.meta.worldOffsetY) || 0)) / 32);
  if ((mine && mine.cell === cell) || (O && O.wait && now - O.t < ONB_BOARD_ASK_MS) || (Q && now - Q.t < (Q.wait ? ONB_BOARD_ASK_MS : ONB_BOARD_STALE_MS))) return mine;   // 제 마을 물음이 가 있으면 그 뒤에(서버는 한 손님의 같은 물음을 하나만 받는다)
  onbReachAsk[ONB_REACH_NBR_ORES] = { t: now, wait: true, item: items, vid };
  try { sendPrimary({ type: 'reach_ask', kind: ONB_REACH_ORES, item: items, vid, n }); } catch (e) {}
  return mine;
}
function onbNbrOreTake(msg) {   // 이 물음의 답이면 따로 쥔다 → true. 제 마을 물음과 글자가 같아 둘 다 기다리던 것이면 둘 다 받는다
  const Q = onbReachAsk[ONB_REACH_NBR_ORES], O = onbReachAsk[ONB_REACH_ORES];
  if (msg.kind !== ONB_REACH_ORES || !Q || !Q.wait || msg.item !== Q.item || msg.vid !== Q.vid) return false;
  onbReach[ONB_REACH_NBR_ORES] = Object.assign({}, msg, { cell: Math.floor((+msg.x || 0) / 32) + ',' + Math.floor((+msg.y || 0) / 32) });
  Q.wait = false;
  return !(O && O.wait);
}
function onbReachGet(c, kind, item, vid, n) {   // n = 모자란 수(★[T2412] 광맥은 수 · 광석은 품목마다)
  //   vid = 부탁을 건 마을(★[T2410] 광맥 · 광석 물음만) — 답이 되돌려 준다
  if (typeof myAbsPredicted === 'undefined' || !myAbsPredicted || typeof sendPrimary !== 'function') return onbReach[kind] || null;
  const ox = (c && c.meta && c.meta.worldOffsetX) || 0, oy = (c && c.meta && c.meta.worldOffsetY) || 0;
  const cell = Math.floor((myAbsPredicted.x - ox) / 32) + ',' + Math.floor((myAbsPredicted.y - oy) / 32);
  const A = onbReach[kind], Q = onbReachAsk[kind], now = Date.now();   // [T1310 클라 시계] 다시 물을 간격만
  const other = vid != null && !!A && A.vid !== vid;
  //   ★[T2504] 그 마을 게시판을 막 물었으면 광석은 판이 온 뒤에 한꺼번에 — 종전엔 촌장이 말한 하나로 먼저 물었고, 서버는 한 손님의 같은 물음을 하나만 받아 그 답이 올 때까지 진짜 물음(게시판의 넷)이 버려졌다(느린 상자에서 답이 40 ~ 70초)
  if (kind === ONB_REACH_ORES && vid != null && !onbBoards[vid] && onbBoardAsk && onbBoardAsk.vid === vid && now - onbBoardAsk.t < ONB_BOARD_ASK_MS) return A || null;
  const old = ((kind === ONB_REACH_ORES && A && A.list && A.item === item && !other) || (kind === ONB_REACH_TIDAL && A && !A.ok && !A.out)) && Q && now - Q.t < ONB_BOARD_STALE_MS;   // ★[T2374] 갯벌 "없음"도 같은 박자   // ★[T2366] 광석 차례는 칸마다가 아니라 게시판과 같은 박자로 다시 묻는다(끝까지 도는 찾기라 줄을 채운다)
  if (!old && (!A || A.cell !== cell || (item && A.item !== item) || other) && (!Q || (Q.wait ? now - Q.t >= ONB_BOARD_ASK_MS : now - Q.t >= ((A && +A.gap) || 0)))) {
    onbReachAsk[kind] = { t: now, wait: true };
    try { sendPrimary(item ? Object.assign({ type: 'reach_ask', kind, item }, vid != null ? { vid } : {}, n != null ? { n } : {}) : { type: 'reach_ask', kind }); } catch (e) {}
  }
  if (A && A.ok && !A.here && A.ex != null && Math.floor(A.ex / 32) + ',' + Math.floor(A.ey / 32) === cell) return Object.assign({}, A, { here: true });   // ★[T2365] 답의 끝 칸에 이미 섰음 — 새 답이 오기 전에 "1걸음"을 또 걷게 하지 않는다
  return A || null;
}
// 그리기 — `onbHudLine()`(HUD 틱 100ms)이 부른다. 글자는 바뀔 때만 다시 쓰고, 화살 돌림만 틱마다 맞춘다.
function onbInGame() { const g = document.getElementById('game'); return !!g && !g.classList.contains('hidden'); }
// ★[T2358 ㉠] 칸 상자(틈 포함)가 열린 창과 겹치면 옮길 윗자리 — 창 바로 밑 · 자리가 모자라면 화면 아래 끝(창의 아랫부분만 덮고 단추는 늘 보임) · 안 겹치면 null. 순수 함수
function onbNextUnder(sr, box, vh) {
  if (!sr || !(sr.right > sr.left)) return null;
  if (!(sr.left < box.right && sr.right > box.left && sr.top < box.top + box.h && sr.bottom > box.top)) return null;
  return Math.max(0, Math.min(sr.bottom, vh - box.h));
}
function onbNextRender() {
  const old = document.getElementById('onbNext');
  if (!onbNextOn()) { if (old) old.classList.add('hidden'); onbNextLast = null; onbAim = null; if (onbInGame()) onbLandNotice(); return null; }   // ★[T2163 덧] 칸이 없으면 줍기 앞 알림
  const g = document.getElementById('game');
  const inGame = !!g && !g.classList.contains('hidden');
  //   ★[T2263 덧] 끊긴 동안(소켓이 닫혀 다시 잇는 중) 칸은 마지막 말 그대로 — 다시 셈하지 않는다. 끊긴 사이 클라가 쥔 세계(본 물 칸 · 사람)가 비어
  //     "물 바로 앞" 이 "둘레에 본 마실 물이 없습니다" 로 헛말을 했다(T2258 §5). 다시 붙어 phase 가 바뀌면 종전 그대로 다시 센다.
  //     끊김 = 주 소켓이 없거나 안 열림(닫힌 그 순간 conns 에서 빠지고 세계가 비는데 phase 는 다음 시도까지 'ready' 로 남는다) 또는 다시 잇는 중(phase 'connecting').
  if (inGame && onbNextLast) {
    const c = (typeof conns !== 'undefined' && typeof primaryZoneId !== 'undefined') ? conns.get(primaryZoneId) : null;
    let ph = ''; try { ph = window.__connState ? window.__connState().phase : ''; } catch (e) { ph = ''; }
    if (!c || !c.meta || (c.ws && c.ws.readyState !== 1) || ph === 'connecting') return onbNextLast;   // welcome 전(새 소켓 · 세계 아직 빔)도 그대로
  }
  const I = onbNextInputs();
  if (inGame) onbBoardPeek(I);   // ★[T2188] 마을 목소리 안(260px · `evNearVid`)이면 그 마을 판을 조용히 한 번 묻는다(판 창은 안 연다)
  const p = inGame ? onbPayPack(I, onbMineHand(onbNextPlan(I), I)) : null;   // ★[T2416] 무거운 삯 내려놓기   // ★[T2358 ㉢] 광맥 위 덤불 — 손 비우기
  onbAim = onbAimPick(p, I);   // ★[T2460] [E] 가 집을 것
  if (inGame) onbLotBtn(I, p);   // ★[T2418] 집터에 둔 재료 줍기 단추
  if (inGame) onbSipNote(p);   // ★[T2400] 마시던 중
  if (inGame) onbColdNote(p);   // ★[T2497]
  if (inGame) onbHutNote(p);   // ★[T2365 ㉰]
  if (inGame) onbFoodCutNote(p, I);   // ★[T2346 ①]
  if (inGame) onbSelfLadderNote(p, I);   // ★[T2227] 시작한 사다리 기억
  if (inGame) onbFishPileNote(p, I);   // ★[T2399] 낚는 빠르기 · 불 쪽으로 나섬
  if (inGame) onbIdleNote(p, I);   // ★[T2394] 마을 재료 모으는 중 · 이웃 마을에 다녀오는 중
  const el = onbEnsureNext();
  if (!p) { el.classList.add('hidden'); onbNextLast = null; if (inGame) onbLandNotice(); return null; }   // ★[T2163 덧] 칸이 없는 손님(온보딩 뒤)은 줍기 앞 알림
  // 자리 — 지도 판 바로 밑(위 간격은 CSS · 폭은 지도 판의 폭). 지도 판이 없으면 CSS 자리(오른쪽 위).
  //   ⚠무들 칩 기둥(`#moodles` · 오른쪽 위에서 아래로 쌓인다)이 지도 판보다 길어지면 그 밑으로 내려선다 — 칩을 덮지도 칩에 덮이지도 않는다.
  const mm = document.getElementById('minimap');
  const r = (mm && !mm.classList.contains('hidden')) ? mm.getBoundingClientRect() : null;
  const mo = document.getElementById('moodles');
  const mr = (mo && mo.children && mo.children.length) ? mo.getBoundingClientRect() : null;
  let over = false;   // ★[T2358 ㉠] 왼쪽 창 위로 올라서나(CSS `.over`)
  if (r && r.height > 0) {
    const low = (mr && mr.height > 0 && mr.right > r.left) ? Math.max(r.bottom, mr.bottom) : r.bottom;
    el.style.top = `${Math.round(low)}px`; el.style.right = `${Math.round(innerWidth - r.right)}px`; el.style.width = `${Math.round(r.width)}px`;
    // ★[T1086] 게시판 판(`#boardPane` — 오른쪽 위에 떠 있는 판 · 납품하면 서버가 판을 다시 보내 저절로 열린다)이 이 자리를 덮으면
    //   그 판 **밑으로** 비켜 선다(오른쪽 줄 그대로) — 첫 의뢰를 낸 그 순간 「마을 가입」 단추가 판 밑에 깔리지 않는다(닫기 한 번이 더 들지 않는다).
    //   판이 길어 밑에 자리가 없으면 그 판 왼쪽으로 선다. 틈은 칸 위 틈(CSS `margin-top`) 그대로 쓴다(새 수 0).
    //   ⚠왼쪽을 먼저 쓰지 않는다 — 판 왼쪽은 화면 한가운데(마을 중심 · 촌장 말풍선 자리)라 1차 판에서 말풍선을 덮었다(사진 실측).
    //   켬(welcome `uiCfg.firstJoin`)일 때만 — 끔이면 종전(T1064) 자리 그대로다.
    const bp = (typeof uiCfg !== 'undefined' && uiCfg && uiCfg.firstJoin) ? document.getElementById('boardPane') : null;
    const br = (bp && !bp.classList.contains('hidden') && bp.getBoundingClientRect) ? bp.getBoundingClientRect() : null;
    if (br && br.width > 0 && typeof getComputedStyle === 'function') {
      const gap = parseFloat(getComputedStyle(el).marginTop) || 0;
      const h = el.getBoundingClientRect().height || 0;
      const top0 = low + gap, bot0 = top0 + h;
      if (br.left < r.right && br.right > r.left && br.top < bot0 && br.bottom > top0) {
        if (br.bottom + gap + h <= innerHeight) el.style.top = `${Math.round(br.bottom)}px`;
        else {
          el.style.right = `${Math.round(innerWidth - br.left + gap)}px`;
          //   ★★[T2358 ㉠ · PM 카드] 그 자리에 왼쪽 창(`#sidePanel` — 모닥불 · 제작)이 열려 있으면 칸이 그 밑에 깔려 「먹기」 단추를 못 눌렀다(겨울 어촌1 허기 0 · T2353 판) → 그 창도 비킨다.
          const sp = document.getElementById('sidePanel'), sr = (sp && sp.classList.contains('open') && sp.getBoundingClientRect) ? sp.getBoundingClientRect() : null;
          const y = onbNextUnder(sr, { left: br.left - gap - r.width, right: br.left - gap, top: low, h: gap + h }, innerHeight);
          if (y != null) { el.style.top = `${Math.round(y)}px`; over = true; }
        }
      }
    }
  } else { el.style.top = ''; el.style.right = ''; el.style.width = ''; }
  if (over) el.classList.add('over'); else el.classList.remove('over');
  const sig = `${p.stage}|${p.place}|${p.item}|${JSON.stringify(p.guide)}|${p.btn || ''}|${p.eatLot ? JSON.stringify(p.eatLot) : ''}${p.dropLot ? JSON.stringify(p.dropLot) : ''}${p.stashLot ? JSON.stringify(p.stashLot) : ''}`;
  if (el.dataset.sig !== sig) {
    el.dataset.sig = sig;
    el.dataset.stage = p.stage;
    document.getElementById('onbNextPlace').textContent = p.place;
    document.getElementById('onbNextItem').textContent = p.item;
    document.getElementById('onbNextGuide').innerHTML = p.guide.map((x) => (x && x.k != null) ? `<span class="key">${onbNextEsc(x.k)}</span>` : onbNextEsc(x)).join('');
    const bt = document.getElementById('onbNextBtn');   // ★[T1086] 단추 — 명사형 이름 · 이 단계에서 누를 수 있을 때만 보인다
    if (bt) {
      const lab = p.btn === 'join' ? '마을 가입' : (p.btn === 'claim' ? '터 잡기' : (p.btn === 'small_hut' ? '간이 움집 터파기' : (p.btn === 'hut' ? '움집 올리기' : (p.btn === 'eat' && p.eatLot ? (p.btnLabel || '먹기') : ((p.btn === 'drop' && p.dropLot) || (p.btn === 'stash' && p.stashLot) || (p.btn === 'barn' && p.barnLot) ? p.btnLabel : '')))));   // ★[T1392] 두 단추(켬만 · 끔 = 이 갈래가 안 선다) · ★[T2264] 성한 묶음 먹기
      bt.textContent = lab; bt.dataset.act = lab ? p.btn : '';
      bt.dataset.lot = (lab && p.btn === 'eat' && p.eatLot) ? JSON.stringify(p.eatLot) : (lab && p.btn === 'drop' ? JSON.stringify(p.dropLot) : (lab && p.btn === 'stash' ? JSON.stringify(p.stashLot) : (lab && p.btn === 'barn' ? JSON.stringify(p.barnLot) : '')));
      if (lab) bt.classList.remove('hidden'); else bt.classList.add('hidden');
    }
  }
  // ★[T2158] 줍기 앞 한 줄 — [E] 가 닿는 자연물이 남의 마을 땅 안이면 [E] 글(안내 줄) 위에 한 줄(막지는 않는다 · 내가 든 마을은 안 뜸)
  const lw = (I.landWarn && typeof I.landWarn === 'function') ? I.landWarn() : null;
  const ll = document.getElementById('onbNextLand');
  if (ll) {
    const lt = [lw ? lw.text : '', onbAimNote(p, I)].filter(Boolean).join(' ');   // ★[T2460] 손이 아직 안 닿는데 곁의 다른 것이 닿으면 한 줄
    if (ll.dataset.t !== lt) { ll.dataset.t = lt; ll.textContent = lt; if (lt) ll.classList.remove('hidden'); else ll.classList.add('hidden'); }
  }
  // ★[T2202 덧] 짐이 무거워 걸음이 느리면(서버 무게 판정 `myCarry.moveMult` < 0.8) 안내 줄 밑에 한 줄 — 무게 규칙 · 용량은 그대로(서버 값을 읽기만)
  const ct = onbCarryLine(I, p), cl = document.getElementById('onbNextCarry');
  if (cl && cl.dataset.t !== ct) { cl.dataset.t = ct; cl.textContent = ct; if (ct) cl.classList.remove('hidden'); else cl.classList.add('hidden'); }
  // 화살 — 화면에서 목표 쪽(사영된 두 점의 각) · 세계에는 아무것도 안 그린다
  const ar = document.getElementById('onbNextArrow');
  let ang = null;
  if (p.target && I.me && window.__w2s && !I.words) {   // ★[T1204] 켬(글로 말한다)이면 화살을 안 그린다
    const a = window.__w2s(p.target.x, p.target.y), b = window.__w2s(I.me.x, I.me.y);
    if (a && b && isFinite(a.px) && isFinite(b.px)) ang = Math.atan2(a.py - b.py, a.px - b.px);
  }
  if (ang != null) {
    if (!ar.firstChild) ar.innerHTML = uiIcon('arrowR', 20);
    ar.style.transform = `rotate(${ang.toFixed(3)}rad)`;
    ar.classList.remove('hidden');
  } else { ar.innerHTML = ''; ar.style.transform = ''; ar.classList.add('hidden'); }
  el.classList.remove('hidden');
  onbNextLast = { stage: p.stage, place: p.place, item: p.item, claimStep: !!p.claimStep,   // ★[T2195] 터 걸음(집터 미리보기가 읽는다 · `lotPreviewWant`)
    guide: p.guide.map((x) => (x && x.k != null) ? `[${x.k}]` : x).join(''),
    target: p.target ? { x: Math.round(p.target.x), y: Math.round(p.target.y) } : null, angle: ang, btn: p.btn || null,
    ...(I.words ? { where: p.where ? { text: p.where.text, dir: p.where.dir, steps: p.where.steps } : null } : {}),   // ★[T1204] 켬 — 칸이 말한 방위 · 걸음(하네스 읽기 · 끔 = 칸 없음)
    ...(p.want ? { want: p.want } : {}),   // ★[T1392] 켬 — 움집 재료 모으기 칸이 말한 수(하네스 · 봇 읽기 · 끔 = 칸 없음)
    ...(p.step ? { step: p.step } : {}),   // ★[T1120] 다음 막힘 칸이면 그 한 칸(무엇을 · 어느 문 — 하네스 읽기 · 끔 = 칸 없음 = 종전 꼴)
    ...(p.fireStep ? { fireStep: true } : {}),   // ★[T2138] 빈 판 갈래의 불 걸음이면 표(하네스 읽기)
    ...(p.body ? { body: p.body } : {}),   // ★[T2163] 몸이 급한 걸음이면 그 축(하네스 · 봇 읽기)
    ...(lw ? { landLine: lw.text, landVid: lw.vid } : {}) };   // ★[T2158] 줍기 앞 한 줄(하네스 읽기)
  return p;
}
// 하네스 훅 — **읽기 전용만**. 발신은 기존 `window.__sendPrimary` 를 쓴다(새 창구 안 만든다).
function onbHooks() {
  window.__onbInfo = () => (onbInfo ? JSON.parse(JSON.stringify(onbInfo)) : null);
  window.__onbGet = () => ({ startVid: onbStartVid, selVid: onbSelVid, state: onbState, quest: onbQuest,
    dayText: onbDayText, greeted: !!onbGreeted, arrived: onbArrived,
    facing: { x: myFacingVx, y: myFacingVy } });
  window.__onbPick = (vid) => { onbSelect(vid); return onbStartVid; };
  window.__onbAny = () => { const a = document.getElementById('onbAny'); if (a) a.click(); return onbStartVid; };
  window.__t1064Next = () => (onbNextLast ? JSON.parse(JSON.stringify(onbNextLast)) : null);   // ★[T1064] 「지금 할 일」이 그린 것(읽기만)
  return true;
}
