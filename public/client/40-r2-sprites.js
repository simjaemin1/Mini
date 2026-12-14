// @@split:40-r2-sprites — R2 — 몹·자연물·다리·나무

  // ═══ ★[T1194 모델 시트] 받은 3D 모델을 구운 짐승 그림(서 있기 · 8방향) — 끔 기본 · 손잡이 `uiCfg.modelSprites` ═══
  //   산물은 `scripts/model_render.py` 하나다: 목록 `/assets/animals/index.json`(종 키 → 메타) · 종 메타(사람 `char_meta.json` 문법) · `body_idle.png`.
  //   **클라는 규격을 하나도 안 든다** — 프레임 크기 · 앵커 · 행 차례는 메타에서, 방향 행은 사람 시트와 같은 함수(`charDirRow`)에서.
  //   손잡이가 꺼져 있으면 이 함수들은 불리지 않는다(요청 0). 켜도 목록 · 메타 · 그림이 다 뜨기 전엔 null — 부르는 쪽이 점선 칸을 그린다.
  // ★★[T1210 · ★재민 11-07] 클립이 여럿이면(서기 · 걷기 · 뛰기 · 쓰러짐 — 고라니) 시트도 여럿이다 — 메타 `sheets` 의 것을 다 받는다.
  //   어느 클립인가 = 서버가 준 속도(px/s · 30-n-net 이 `mob.vx/vy` 로 둔다)를 **사람과 같은 문턱**(`charRunMin` · `charWalkMin`)에 대어 —
  //   몇째 판인가 = 걷기 · 뛰기는 **간 거리**로 돈다(메타 `strideM` = 한 고리 보폭 · 1칸 = 1m = 32px) — 몸이 간 만큼 다리가 돌아 발이 땅에 붙는다.
  //   서기는 메타 `fps`(시간). 쓰러짐(`die`)은 주검(34-m-renderloop 의 corpse 자리)이 한 번 돌고 마지막 판에 눕는다 — 방향은 그 주검에서
  //   한 몸길이(메타 `lengthM`) 안에 마지막으로 그려진 같은 종의 것(없으면 = 들어오기 전에 죽은 주검 = 처음부터 누운 판).
  // ★★[T1237 · ★재민 11-09 "새 종"] 고라니(`water_deer`)는 사슴 칸이 아니라 제 칸이다(목록 별칭 없음) — 그림이 이 시트뿐이라 `uiCfg.waterDeer`(서버
  //   `T1237_WATER_DEER`)면 `T1194` 미리보기 손잡이와 따로 그린다(`modelSpriteOn`). 그림자 = 메타 몸 크기(`lengthM` · `widthM`)를 땅 위 타원으로 그 행(여덟 방향)에
  //   눕혀 아이소 화면에 비춘 꼴(`modelShadow` — 옛 사슴 타원 대신 · 주검도 같은 크기). 몸짓 = 서버 `ps`(1 엎드림 `lie` · 2 풀 뜯기 `eat` — 뛸 때 말고).
  //   목록 · 메타 · 시트는 그림 문(T1123 `_gfetch` · `_gsrc`)을 지나 매니페스트(T1131 — webp 쌍둥이 · `?v=`)가 정한 주소로 받는다.
  const _mdl = { idx: null, tried: false, sp: new Map(), anim: new Map(), seen: new Map(), dead: new Map(), hit: new Map() };
  const T1917_HIT_FLASH = (() => { try { return new URLSearchParams(location.search).get('T1917_HIT_FLASH') === '1'; } catch (e) { return false; } })();   // ★[T1917 덧] 맞을 때 번쩍 — 끔 기본(재민이 그림 보고 정함)
  function modelSpriteIndex() {
    if (_mdl.idx || _mdl.tried) return _mdl.idx;
    _mdl.tried = true;
    _gfetch('/assets/animals/index.json').then((r) => (r.ok ? r.json() : null)).then((j) => { if (j) _mdl.idx = j; }).catch(() => {});   // [T1237] 그림 문(T1123) · 매니페스트(T1131)
    return null;
  }
  function modelSpriteOf(type) {
    const idx = modelSpriteIndex();
    if (!idx || typeof idx[type] !== 'string') return null;
    let e = _mdl.sp.get(type);
    if (!e) {
      e = { meta: null, img: null, ok: false };
      _mdl.sp.set(type, e);
      const rel = idx[type], dir = rel.slice(0, rel.lastIndexOf('/') + 1);
      _gfetch('/assets/animals/' + rel).then((r) => (r.ok ? r.json() : null)).then((m) => {
        if (!m || !m.frameW || !m.sheets || !m.sheets.body_idle) return;
        e.meta = m;
        e.imgs = {};
        for (const sk of Object.keys(m.sheets)) {   // [T1210] 시트마다(클립마다) 한 장 — 서기가 뜨면 그린다 · 다른 클립은 뜨는 대로
          const clip = m.sheets[sk].clip, im = new Image();
          im.onload = () => { im._ok = true; if (clip === 'idle') e.ok = true; };
          _gsrc(im, '/assets/animals/' + dir + sk + '.png');   // [T1237] 문을 지난다 — 열렸으면 곧바로(매니페스트 주소 · webp) · 아니면 줄에 선다
          e.imgs[clip] = im;
        }
        e.img = e.imgs.idle;
      }).catch(() => {});
    }
    return e.ok ? e : null;
  }
  /** [T1237] 이 종을 받은 모델 시트로 그리나 — `T1194` 미리보기(모든 종 · 끔 기본) 또는 고라니(`T1237` — 이 종의 그림은 시트뿐).
   *  ★[T1631] 호랑이(`tiger` · `uiCfg.tigerSheet` ← 서버 `T1631_TIGER_SHEET` · T1910 부터 켬 기본 — `'0'` 만 끔) · 여우(`red_fox` · `uiCfg.foxSheet` ← `T1631_FOX_SHEET` · T1904 부터 켬 기본 — `'0'` 만 끔)도 제 손잡이 · 끄면 칸이 없어 종전 그리기 그대로.
   *  ★[T1424 · ★재민 11-21 VARCO 사슴] 사슴(`deer`)도 제 손잡이 `uiCfg.deerSheet`(서버 `T1424_DEER_SHEET` · 켬 기본 — `'0'` 만 끔 · T1631)가 켜지면 시트로 — 끄면 칸이 없어 종전 도형 그대로. */
  function modelSpriteOn(type) { return !!(uiCfg.modelSprites || (uiCfg.waterDeer && type === 'water_deer') || (uiCfg.deerSheet && type === 'deer') || (uiCfg.tigerSheet && type === 'tiger') || (uiCfg.foxSheet && type === 'red_fox')); }
  /** [T1237] 발밑 — 그 종이 그려지는 갈래의 옛 그림자 가운데(사슴 · 늑대 y + 5 · 카탈로그 종 y + 6 · 크기 표) · 산 몸 · 주검이 같은 식. */
  function modelFootDy(type) {
    if (type === 'deer' || type === 'wolf') return 5;
    const a = window.Animals?.ANIMALS?.[type];
    return 6 * (a ? _mobSz(a) : 1);
  }
  /** [T1237] 받은 모델의 그림자 — 메타 몸 크기(코 → 꼬리 `lengthM` · 폭 `widthM`)의 땅 위 타원을 행 `row`(월드 방향 row × 45°)로 눕혀
   *  아이소 화면(w2i: sx = wx − wy · sy = (wx + wy) ÷ 2)에 비춘 타원 — 발밑 (x, y) 가운데 · 짙기 = 옛 사슴 그림자 0.4. 2×2 특잇값(닫힌 꼴)으로 반지름 · 기울기. */
  function modelShadow(x, y, m, row) {
    const a = (m.lengthM || 0) * 16, b = (m.widthM || 0) * 16, th = row * Math.PI / 4, c = Math.cos(th), s = Math.sin(th);
    const p = a * (c - s), q = a * (c + s) * 0.5, r = b * (-s - c), t = b * (c - s) * 0.5;   // 열 = 몸 축(a·u) · 옆 축(b·v)의 화면 상
    const E = (p + t) / 2, F = (p - t) / 2, G = (q + r) / 2, Hh = (q - r) / 2, Q = Math.hypot(E, Hh), R = Math.hypot(F, G);
    const rot = (Math.atan2(Hh, E) + Math.atan2(G, F)) / 2;
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath(); ctx.ellipse(x, y, Q + R, Math.abs(Q - R), rot, 0, Math.PI * 2); ctx.fill();
    return y;
  }
  /** [T1210] 이 짐승의 클립 · 판 — 속도로 클립(사람 문턱) · 걷기 · 뛰기는 간 거리로, 서기는 시간으로 돈다. 아직 안 뜬 클립은 서기로. */
  function modelClipFrame(e, mob) {
    const m = e.meta, sp = Math.hypot(mob.vx || 0, mob.vy || 0);   // px/s(서버 실측)
    let clip = sp > (uiCfg.charRunMin || 102) ? 'run' : sp > (uiCfg.charWalkMin || 4) ? 'walk' : 'idle';
    // [T1237] 몸짓(서버 `ps`) — 뛸 때 말고: 1 엎드림 · 2 풀 뜯기. 엎드린 · 뜯는 몸의 잔걸음(경계 뒷걸음 · 무리 모임 · 관성)은 걷기로 안 바꾼다.
    const ps = mob.ps | 0;
    if (ps && clip !== 'run') { const pc = ps === 1 ? 'lie' : ps === 2 ? 'eat' : null; if (pc && m.clips[pc] && e.imgs[pc] && e.imgs[pc]._ok) clip = pc; }
    if (!(m.clips[clip] && e.imgs[clip] && e.imgs[clip]._ok)) clip = 'idle';
    const c = m.clips[clip], key = mob.mid != null ? mob.mid : mob.type, now = performance.now();
    let st = _mdl.anim.get(key);
    if (!st) { st = { clip, ph: 0, t: now }; _mdl.anim.set(key, st); }
    const dt = Math.min(0.25, (now - st.t) / 1000);   // 사람 시트와 같은 막이(42-r2-char — 탭이 쉬다 오면 한 번에 튀지 않게)
    st.t = now;
    if (st.clip !== clip) { st.clip = clip; st.ph = 0; }
    st.ph += (c.strideM && sp > 0) ? (sp / 32) * dt / c.strideM : dt * c.fps / c.frames;   // 걷기 · 뛰기 = 간 m ÷ 보폭 · 서기 = 시간 × fps
    st.ph -= Math.floor(st.ph);
    return { clip, frame: Math.min(c.frames - 1, Math.floor(st.ph * c.frames)) };
  }
  /** 그 짐승의 그림을 발밑 (x, y) 에 그린다. 그렸으면 그림 위 끝의 화면 y, 못 그렸으면 null(→ 점선 칸 · 도형). */
  function drawModelSprite(x, y, mob) {
    const e = modelSpriteOf(mob.type);
    if (!e) return null;
    const m = e.meta, fw = m.frameW, fh = m.frameH;
    const row = charDirRow(mob._fvx ?? 1, mob._fvy ?? 0);
    const k = modelClipFrame(e, mob);
    const dx = Math.round(x - m.anchorX), dy = Math.round(y - m.anchorY);
    ctx.drawImage(e.imgs[k.clip], k.frame * fw, row * fh, fw, fh, dx, dy, fw, fh);
    if (T1917_HIT_FLASH && mob.mid != null) {   // ★[T1917 덧] 맞을 때 번쩍 — 주소 꼬리표 `?T1917_HIT_FLASH=1`(클라만 · 끔 기본 · 끄면 이 줄이 안 돈다)
      const h = _mdl.hit.get(mob.mid), now = performance.now();   // hp 가 줄어든 순간(틱 `hp` · `mob_damaged` 둘 다 같은 칸)부터 0.1초 — 같은 판을 '더하기'로 한 번 더(투명 화소는 0 을 더함 = 그림 밖은 그대로)
      if (h && mob.hp < h.hp) h.t = now;
      if (!h) _mdl.hit.set(mob.mid, { hp: mob.hp, t: -Infinity }); else h.hp = mob.hp;
      if (h && now - h.t < 100) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.7; ctx.drawImage(e.imgs[k.clip], k.frame * fw, row * fh, fw, fh, dx, dy, fw, fh); ctx.restore(); }
    }
    if (mob.mid != null) _mdl.seen.set(mob.mid, { type: mob.type, x: mob.x, y: mob.y, row });   // [T1210] 주검이 제 방향을 찾는 자리(세계 좌표)
    if (!window.__mdlDbg) window.__mdlDbg = {};
    window.__mdlDbg[mob.mid != null ? mob.mid : mob.type] = { type: mob.type, row, dx, dy, fw, fh, clip: k.clip, frame: k.frame };   // 진단 훅(하네스 · 화면 대조)
    return dy;
  }
  /** [T1210] 주검 — 그 종 시트에 쓰러짐(`die`)이 있으면 그 자리 (x, y)(산 몸을 그리던 점) 그림자 위에 한 번 돌고 마지막 판에 눕는다. 그렸으면 true(아니면 false → 부르는 쪽 '×').
   *  방향 = 이 주검에서 **한 몸길이**(메타 `lengthM` · 1칸 = 1m = 32px) 안에 마지막으로 그려진 같은 종 가운데 가장 가까운 것 —
   *  주검은 그 몸이 쓰러진 자리에 선다(서버 한 틱 1/30초면 질주 13 m/s 도 0.43 m). 없으면 0행 · 처음부터 누운 판. */
  function drawModelCorpse(x, y, co) {
    const e = modelSpriteOf(co.mobType);
    if (!e || !e.meta.clips.die || !e.imgs.die || !e.imgs.die._ok) return false;
    const m = e.meta, c = m.clips.die, fw = m.frameW, fh = m.frameH, now = performance.now();
    const fy = y + modelFootDy(co.mobType);   // [T1237] 산 몸과 같은 발밑(그 종의 갈래) · 그림자는 방향을 안 뒤(아래)
    let d = _mdl.dead.get(co.cid);
    if (!d) {
      let best = null, bd = (m.lengthM || 0) * 32;
      for (const [mid, s] of _mdl.seen) {
        if (s.type !== co.mobType) continue;
        const dd = Math.hypot(s.x - co.x, s.y - co.y);
        if (dd <= bd) { bd = dd; best = mid; }
      }
      const s = best != null ? _mdl.seen.get(best) : null;
      if (s) _mdl.seen.delete(best);
      d = { row: s ? s.row : 0, t0: s ? now : -Infinity };
      _mdl.dead.set(co.cid, d);
    }
    const fi = Math.min(c.frames - 1, Math.floor(((now - d.t0) / 1000) * c.fps));
    modelShadow(x, fy, m, d.row);   // [T1237] 산 몸과 같은 그림자(메타 몸 크기 · 그 행) — 주검도 같은 크기
    ctx.drawImage(e.imgs.die, fi * fw, d.row * fh, fw, fh, Math.round(x - m.anchorX), Math.round(fy - m.anchorY), fw, fh);
    return true;
  }
  // ═══ ★[T1194] 끝 ═══

  function drawMobIso(x, y, mob) {
    // Phase 5-6b: 36 mob 종류 — emoji fallback (옛 deer/wolf 외)
    if (mob.type !== 'deer' && mob.type !== 'wolf') {
      const animal = window.Animals?.ANIMALS?.[mob.type];
      if (animal) {
        const sz = _mobSz(animal);
        // ★[T1237] 받은 모델 시트가 뜬 종이면 그림자도 그 메타(몸 크기 · 이 행)에서 — 아니면(끔 · 시트 없음 · 아직 안 뜸) 종전 크기 표 그림자 그대로
        const _mE = modelSpriteOn(mob.type) ? modelSpriteOf(mob.type) : null;
        if (_mE) modelShadow(x, y + 6 * sz, _mE.meta, charDirRow(mob._fvx ?? 1, mob._fvy ?? 0));
        else {
          // 그림자
          ctx.fillStyle = 'rgba(0,0,0,0.3)';
          ctx.beginPath();
          ctx.ellipse(x, y + 6 * sz, 10 * sz, 4 * sz, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        // ★★[T66] 렌더 없음 = **점선 빈 칸**(재민 확정 4 — 이모지로 메우지 않는다).
        //   ⚠이모지만 지우면 짐승이 **화면에서 사라진다**(그림자만 남는다) — 자리는 남겨야
        //     "여기 뭔가 있는데 그림이 아직 없다"가 보이고, 굽는 날 그 자리가 채워진다.
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        // ★★[T1194] 받은 3D 모델을 구운 **서 있기 그림**이 그 자리를 채운다 — 손잡이 `uiCfg.modelSprites`(서버 env `T1194_MODEL_SPRITES=1` · 끔 기본).
        //   끄면 칸이 없어 이 줄이 아무것도 안 부른다(목록 · 메타 · 시트 요청 0 · 점선 칸 그대로). 켜도 그 종의 시트가 아직 없으면 점선 칸.
        const _mdlTop = _mE ? drawModelSprite(x, y + 6 * sz, mob) : null;   // 발밑 = 위 그림자 가운데(같은 식 · 새 수 0) · [T1237] 손잡이 둘(`modelSpriteOn`) · 뜬 시트만
        if (_mdlTop == null) {
          const half = Math.round(11 * sz);
          ctx.save();
          ctx.setLineDash([3, 3]); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(220,220,220,0.55)';
          ctx.strokeRect(Math.round(x - half) + 0.5, Math.round(y - half) + 0.5, half * 2, half * 2);
          ctx.restore();
        }
        // hp bar
        if (mob.hp != null && mob.hp < mob.maxHp) {
          const pct = mob.hp / mob.maxHp;
          const hy = _mdlTop == null ? y - 18 * sz : Math.min(y - 18 * sz, _mdlTop - 3);   // [T1194] 그림이 서면 그 머리 위(막대 높이 3 만큼)
          ctx.fillStyle = '#222'; ctx.fillRect(x - 12, hy, 24, 3);
          ctx.fillStyle = '#c83a3a'; ctx.fillRect(x - 12, hy, 24 * pct, 3);
        }
        // tame 표시
        if (mob.tameOwner) {
          ctx.font = '10px sans-serif';
          ctx.fillStyle = '#ffdd44';
          ctx.fillText('집', x, y + 14 * sz);
        }
        return;
      }
    }
    const isWolf = mob.type === 'wolf';
    // Phase 14.38: mob facing (world vx/vy → iso 방향)
    const fvx = mob._fvx ?? 1, fvy = mob._fvy ?? 0;
    const fdx = fvx - fvy, fdy = (fvx + fvy) * 0.5;
    const flen = Math.hypot(fdx, fdy) || 1;
    const facingX = fdx / flen, facingY = fdy / flen;
    // 머리 위치: 몸통 중심에서 facing 방향으로 6px 앞
    const headOX = facingX * 6, headOY = facingY * 3 - 4; // y는 살짝 위
    const _mE = modelSpriteOn(mob.type) ? modelSpriteOf(mob.type) : null;   // [T1237] 시트가 뜬 종 — 그림자는 메타(몸 크기 · 이 행) · 발밑은 옛 그림자 가운데(y + 5) 그대로
    const _foot = _mE ? modelShadow(x, y + 5, _mE.meta, charDirRow(fvx, fvy)) : mobShadow(x, y);
    // ★★[T1210] 받은 3D 모델 시트(미리보기) — 손잡이 `uiCfg.modelSprites` 이고 이 칸에 시트가 서면(목록 `index.json` — ★[T1237] 고라니는 제 칸 `water_deer` 로 옮겨 사슴 칸엔 시트가 없다)
    //   도형 몸 · 머리 · 뿔 대신 그림. 발밑 = 위 그림자 가운데(T1194 와 같은 꼴 · 새 수 0). 끄면 이 줄이 아무것도 안 부른다(요청 0 · 아래 도형 그대로).
    const _mdlTop = _mE ? drawModelSprite(x, _foot, mob) : null;
    if (_mdlTop != null) {
      // 그림이 섰다 — 도형은 안 그린다
    } else if (isWolf) {
      // 회색 늑대
      ctx.fillStyle = '#666';
      ctx.beginPath();
      ctx.ellipse(x, y - 2, 9, 5, 0, 0, Math.PI * 2); ctx.fill();
      // 머리 (facing 방향)
      ctx.beginPath(); ctx.arc(x + headOX, y + headOY, 3, 0, Math.PI * 2); ctx.fillStyle = '#555'; ctx.fill();
      // 눈 (머리 위 facing 방향)
      ctx.fillStyle = '#f00';
      ctx.fillRect(x + headOX + facingX * 1.5 - 0.5, y + headOY + facingY * 1.5 - 0.5, 1, 1);
    } else {
      // 갈색 사슴
      ctx.fillStyle = '#a07050';
      ctx.beginPath();
      ctx.ellipse(x, y - 3, 8, 5, 0, 0, Math.PI * 2); ctx.fill();
      // 머리 (facing 방향)
      const dhx = x + headOX, dhy = y + headOY - 3;
      ctx.beginPath(); ctx.arc(dhx, dhy, 3, 0, Math.PI * 2); ctx.fillStyle = '#8a5a3a'; ctx.fill();
      // 뿔 (facing 방향, 짧게 두 가닥)
      ctx.strokeStyle = '#5a3a1c'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(dhx - 1, dhy - 2); ctx.lineTo(dhx - 2, dhy - 5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(dhx + 1, dhy - 2); ctx.lineTo(dhx + 2, dhy - 5); ctx.stroke();
    }
    // HP bar — [T1210] 그림이 서면 그 머리 위(막대 높이 3 만큼 · T1194 와 같은 식) · 없으면 종전 y − 16
    const _hy = _mdlTop == null ? y - 16 : Math.min(y - 16, _mdlTop - 3);
    if (mob.hp < mob.maxHp) {
      ctx.fillStyle = '#222'; ctx.fillRect(x - 10, _hy, 20, 3);
      ctx.fillStyle = '#d85a5a'; ctx.fillRect(x - 10, _hy, 20 * (mob.hp / mob.maxHp), 3);
    }
    // 이름 — 막대 자리의 4 위(종전 y − 20 = 막대 y − 16 의 4 위 그대로)
    ctx.font = '10px sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = mob.tameOwner ? '#ffb0c0' : '#cdd6e3';
    ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.lineWidth = 2;
    const baseLabel = isWolf ? '늑대' : '사슴';
    const label = mob.tameOwner ? `${baseLabel} (${mob.tameOwnerName || ''})` : baseLabel;
    ctx.strokeText(label, x, _hy - 4); ctx.fillText(label, x, _hy - 4);
    ctx.textAlign = 'start';
  }
  /** 카탈로그 종의 크기 배(그림자 · 발밑 · 점선 칸) — 종전 `drawMobIso` 안 그 표 그대로(★[T1237] 주검 발밑이 같은 표를 읽게 꺼냈다 · 새 수 0). */
  function _mobSz(animal) { return animal.size === 'tiny' ? 0.5 : animal.size === 'small' ? 0.7 : animal.size === 'medium' ? 1.0 : animal.size === 'large' ? 1.3 : 1.6; }
  /** 옛 사슴 · 늑대 그림자(종전 그 두 줄 그대로) — 그 가운데(= 발밑) y 를 돌려준다. [T1210] 주검 그림도 이것을 불렀다 → [T1237] 받은 모델은 `modelShadow`. */
  function mobShadow(x, y) {
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath(); ctx.ellipse(x, y + 5, 11, 4, 0, 0, Math.PI * 2); ctx.fill();
    return y + 5;
  }

  // Phase 5-8: 입체 나무 — r(반경) + h(높이) 사용. 사실적 줄기+캐노피.
  // 나무 색 변주 팔레트 [어두운잎, 밝은잎] + 잎뭉치 오프셋 — 모듈 1회 생성(매 프레임 재생성 X)
  const _TREE_GREENS = [
    ['#2f6b39', '#5aa85e'],   // 기본
    ['#357a3d', '#67b566'],   // 밝은
    ['#27602f', '#4d9a50'],   // 어두운
    ['#3f6e2b', '#74ad49'],   // 누런 (가을 직전)
    ['#2c6647', '#50a878'],   // 청록
  ];
  const _CANOPY_BLOBS = [      // [dx, dy, scale] (canopyR 기준) — 유기적 실루엣
    [0.0,   0.12, 1.00],
    [-0.60, 0.20, 0.60],
    [0.60,  0.20, 0.60],
    [-0.32, -0.42, 0.64],
    [0.36,  -0.40, 0.60],
    [0.0,   -0.34, 0.74],
  ];
  function _treeHash(sx, sy) {  // 위치 기반 결정적 해시(0~1) — 나무마다 일정한 색/형태(깜빡임 없음)
    let h = (Math.floor(sx) * 73856093) ^ (Math.floor(sy) * 19349663);
    h = (h ^ (h >>> 13)) >>> 0;
    return (h % 997) / 997;
  }
  // 나무 스프라이트 — `public/assets/trees/`. 로드되면 벡터 대신 사용.
  // ★[T171 2026-09-11] 옛 주석은 여기를 "Kenney Nature Kit, 초록 recolor" 라 적어 두었는데
  //   그 판은 배치19 에서 **Blender 정본 씬으로 12종을 전부 다시 구웠다**(`scripts/nature_render.py`).
  //   배포본에 Kenney 파일은 0장이다(T168 §0-ⓐ: 배포 이미지 611/612 가 잠금표 안). 주석만 고친다 — 그림 0.
  // ★[에셋 3차 — 자연물 리스킨] RD 생성 스프라이트(assets-src/rd-nature-sheet.png에서 추출·분류) — 나무 파이프라인 동형.
  //   rock=바위6+이끼바위6 풀, ore=구리 광맥6, bush=딸기 덤불6, herb=약초6. 로드 전엔 기존 절차 렌더 폴백.
  const NATURE_SPRITES = {};
  let _natureLoaded = 0;
  (() => {
    const add = (cls, name, n) => { const a = (NATURE_SPRITES[cls] = NATURE_SPRITES[cls] || []); for (let i = 1; i <= n; i++) { const im = new Image(); im.onload = () => _natureLoaded++; _gsrc(im, '/assets/nature/' + name + String(i).padStart(2, '0') + '.png'); a.push(im); } };
    add('rock', 'rock', 6); add('rock', 'mossrock', 6); add('ore', 'ore', 6); add('bush', 'bush', 6); add('herb', 'herb', 6);
    // ★[T2210] 야생 군락 셋(T372 `nature_render.py` 소품 · 잠금표에 이미 있음) — 종전엔 싣지도 그리지도 않아 화면에서 안 보였다(그리기 갈래 0).
    add('mushroom', 'mushroom', 1); add('greens', 'greens', 1); add('hive', 'hive', 1);
  })();
  const NATURE_BASE_W = { rock: 44, mossrock: 44, ore: 42, bush: 40, herb: 30, mushroom: 26, greens: 28, hive: 20 };   // ★[T2210] 군락 셋 = ×1.5 로 버섯밭 39 × 29 · 나물밭 42 × 34 · 벌통 30 × 40 px(덤불 60 × 42 의 높이 절반 넘게)
  //   ★인게임 기준 폭(px) — 대형안[사용자 확정]: 그리기=×1.5(약초 ×1.25) → 바위 66·광맥 63·덤불 60·약초 38px(나무 ~78px과 동급). 자산 해상도 무관 화면 크기 고정
  function drawNatureSprite(cls, x, y, seedX, seedY, scale, kf) {   // 위치 해시로 변형 고정(깜빡임 없음) — 바닥 중심 앵커+그림자 · ★[T1126] kf = 남은 몸 배율(바위 — 없으면 1 = 종전 크기)
    const arr = NATURE_SPRITES[cls]; if (!arr || !_natureLoaded) return false;
    const hsh = _treeHash(seedX != null ? seedX : x, seedY != null ? seedY : y);
    const im = arr[(hsh * arr.length) | 0];
    if (!im || !im.complete || !im.naturalHeight) return false;
    const sc = (scale || 1.5) * (kf || 1), w = (NATURE_BASE_W[cls] || 26) * sc, hh = w * (im.naturalHeight / im.naturalWidth);
    ctx.fillStyle = 'rgba(0,0,0,0.20)';
    ctx.beginPath(); ctx.ellipse(x, y + 3, w * 0.42, w * 0.16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.drawImage(im, x - w / 2, y - hh + 5, w, hh);
    _snowOver(ctx, im, x - w / 2, y - hh + 5, w, hh, _snowCover(seedX != null ? seedX : x, seedY != null ? seedY : y), 'cap', cls, seedX != null ? seedX : x, seedY != null ? seedY : y);   // ★[T1630] 바위 · 덤불 · 약초 · 광맥 윗면 눈
    return true;
  }
  // ★[다리 스프라이트 — 에셋 9차] scripts/bridge_render.py 산출물(256², 알파).
  //   중간 타일 mid + 접지 캡 cap0/cap1 × 축 x/y = 6장. **자연물과 규약이 다르다**:
  //   자연물은 bbox 크롭 후 화면 폭을 상수로 잡지만, 다리는 셀에 딱 맞아야 하므로 **크롭 금지**이고
  //   이미지 중심 = 셀 중심, 그리기 크기 = 128×128 고정(셀 다이아 64px의 2배)이다.
  const BRIDGE_SPRITES = {};
  let _bridgeLoaded = 0;
  (() => {
    for (const k of ['bridge_mid_x', 'bridge_mid_y', 'bridge_cap0_x', 'bridge_cap0_y', 'bridge_cap1_x', 'bridge_cap1_y',
                     'gran_pile1', 'gran_pile2', 'gran_pile3', 'gran_prop',
                     'yard_hearth', 'yard_jar1', 'yard_jar2', 'yard_garden',      // ★10차: 마당 소품(화덕·장독2·텃밭)
                     'mkt_mat', 'mkt_basket', 'mkt_jar', 'mkt_hide',              // ★10차 T4: 장마당 좌판(멍석·바구니·항아리·가죽)
                     'ditch_x', 'ditch_y', 'ditch_c']) {                          // ★11차 T3: 환호 도랑(가로·세로·모서리)
      const im = new Image(); im.onload = () => _bridgeLoaded++; _gsrc(im, '/assets/bridge/' + k + '.png');   // ★[T1123] 게임 그림 문
      BRIDGE_SPRITES[k] = im;
    }
  })();
  const BRIDGE_DRAW_PX = 128;   // = 셀 다이아 폭(64) × 2 — 렌더 ortho_scale=2√2와 짝인 상수
  // ★[10차 T4 장마당] 좌판 배치 — 큰집(8×8, 발자국 [-4..3]²) 남벽 문 앞 마당. 문 통로(dx=0)와 그 옆(dx=±1)은
  //   비워 둔다(랩 _hallYard가 쓰는 통로 — 막으면 NPC 문턱 정체). dy≥5라 발자국 밖·마당 원(r10) 안.
  //   ★[T707 · 재민 10-12 "실험실 좌판"] 자리 여섯 = 정본 `server/village-layout.js` `MKT_SPOTS`(실험실 `MKT_SPOTS` 그대로 · 앞 넷은 종전 칸) — 뒤 둘은 소품을 돌려 쓴다.
  //     클라는 정본을 require 못 해 손으로 옮겼다 — `scripts/lab-wiring-check.js` [T707] 절이 칸을 정본과 대조한다(사본 감시).
  const MARKET_STALLS = [['mkt_mat', -3, 5], ['mkt_basket', -1, 7], ['mkt_jar', 2, 5], ['mkt_hide', 4, 6], ['mkt_mat', -4, 7], ['mkt_basket', 3, 8]];
  function drawBridgeSprite(key, wx, wy, toScreenFn) {
    const im = BRIDGE_SPRITES[key]; if (!im || !im.complete || !im.naturalHeight) return false;
    const p = w2i(wx, wy), s = toScreenFn(p.x, p.y);
    ctx.drawImage(im, s.x - BRIDGE_DRAW_PX / 2, s.y - BRIDGE_DRAW_PX / 2, BRIDGE_DRAW_PX, BRIDGE_DRAW_PX);
    return true;
  }
  // 같은 규약을 **화면 좌표로 직접** 쓰는 경로(지면 타일 draw는 이미 셀 중심 화면좌표를 받는다)
  // ★[T1630] 셀 정합 그림판(128²) 위 눈 — `drawBridgeSprite` 가 그린 바로 뒤 같은 자리 · 같은 크기(모드: 'lit' 빛 받은 윗면 · 'cap' 윗면 띠)
  function _snowCellSprite(key, wx, wy, toScreenFn, mode, layer) {
    const im = BRIDGE_SPRITES[key]; if (!im) return;
    const p = w2i(wx, wy), s = toScreenFn(p.x, p.y);
    _snowOver(ctx, im, s.x - BRIDGE_DRAW_PX / 2, s.y - BRIDGE_DRAW_PX / 2, BRIDGE_DRAW_PX, BRIDGE_DRAW_PX, _snowCover(wx, wy), mode, layer, wx, wy);
  }
  function drawCellSpriteAt(key, sx, sy) {
    const im = BRIDGE_SPRITES[key]; if (!im || !im.complete || !im.naturalHeight) return false;
    ctx.drawImage(im, sx - BRIDGE_DRAW_PX / 2, sy - BRIDGE_DRAW_PX / 2, BRIDGE_DRAW_PX, BRIDGE_DRAW_PX);
    return true;
  }
  const TREE_SPRITES = [];
  let _treeSpritesLoaded = 0;
  for (let _ti = 1; _ti <= 12; _ti++) {
    const _img = new Image();
    _img.onload = () => { _treeSpritesLoaded++;
      // ★다 로드되면 산 청크를 한 번 비운다 — 안 그러면 '나무 없는' 상태로 구워진 채 남는다
      if (_treeSpritesLoaded === 12) { try { _mt3Chunk.clear(); _mt3Sig = ''; } catch (e) {} } };
    _gsrc(_img, '/assets/trees/tree' + String(_ti).padStart(2, '0') + '.png');   // ★[T1123] 게임 그림 문(00-const `_gsrc`)
    TREE_SPRITES.push(_img);
  }

  // ═══ ★★[T148-B 2026-09-07] **스프라이트는 종이 정한다** ═══════════════════════
  //
  // ★재민 캐논: *"열매는 보이고, 가서 딴다."* 그 앞 절반이 이 카드다 — **밤나무는 밤나무로 보인다.**
  //
  // ★§0 실측이 고친 것 둘:
  //   ① 위 고리는 `tree01~12` 만 싣는다. 표는 **열다섯**을 적어 뒀다 —
  //      `tree13`(개암) `tree14`(산뽕) `tree15`(머루)는 **한 번도 화면에 온 적이 없다**.
  //   ② 아래 있던 `SAP_SPECIES` 여덟 줄은 **표의 사본**이었다(클라가 종 목록을 적고 있었다).
  //      게다가 묘목을 `sp` 가 아니라 **해시**로 골랐다 — 같은 자리의 나무가 자라도 종이 안 맞았다.
  //
  // ★규약: **종 목록을 클라에 적지 않는다**(T90 문법). `tree_species.json` 이 정본이고
  //   그 파일은 굽기(`scripts/nature_render.py`)가 적는다 — 손으로 고치면 다시 구울 때 덮인다.
  //   같은 종 안에서 몇 번째 판인지는 **지금의 자리 해시 그대로**(`_treeHash` · 주사위 0 · 사본 0).
  //   `sp` 가 없으면(옛 저장 · `T135_TREES=0`) **종전 그대로** 열두 장 해시 — 되돌림 = 비트 동일.
  const TREE_SPECIES = { ok: false, byId: null };     // 표 원본(그대로 둔다 — 클라가 다시 안 적는다)
  const _spriteCache = new Map();                     // 이름 → Image (한 번만 만든다)
  const _hiNames = new Set();                         // [T1967] 높은 차례로 청한 이름(다시 올리지 않으려고)
  function _sprite(name, hi, boost) {
    let im = _spriteCache.get(name);
    if (im && boost && hi && !_hiNames.has(name) && !(im.complete && im.naturalHeight)) im = null;   // [T1967] 낮은 차례로 이미 청했으나 아직 안 왔고 오늘 쓰게 됐다 → 같은 주소를 높은 차례로 다시 청한다(같은 요청이 올라간다 · 새 바이트 0)
    if (!im) { im = new Image(); if (hi) { _hiNames.add(name); try { im.fetchPriority = 'high'; } catch (e) {} } _gsrc(im, '/assets/trees/' + name + '.png'); _spriteCache.set(name, im); }   // [T1947] hi = 철 잎 판 먼저(켬일 때만 · 이름 · 그림 같음 — 받는 차례만)
    return im;
  }
  // ★열매가 달린 판의 키 이름은 **표가 들고 있다**. 지금 표엔 `autumn` 뿐이지만 오디는 여름에 익는다 —
  //   세션8(T169)이 `summer` 키를 더할 때 **클라는 한 줄도 안 고쳐야 한다** ⇒ 둘 다 받아들인다.
  //   (종 하나는 열매 철이 하나다 — 서버 `Trees.fruitSeasonOf` 가 그 정본이고 클라는 안 베낀다.)
  const FRUIT_KEYS = ['autumn', 'summer'];
  function _fruitList(e) { for (const k of FRUIT_KEYS) if (e && Array.isArray(e[k]) && e[k].length) return e[k]; return null; }
  // ★T0-b 규약 — **최상위 실행문을 늘리지 않는다**(`test-client-globals` 표가 그걸 센다).
  //   그래서 표 적재도 훅 달기도 **함수 선언 안**에 넣고, 첫 그리기가 한 번 부른다(게으른 초기화).
  let _spLoadStarted = false;
  function _ensureSpecies() {
    if (_spLoadStarted) return;
    _spLoadStarted = true;
    // ★하네스 훅(읽기 전용) — "그 종이 실제로 어느 파일을 썼나"를 화면에 묻는다(소스 대조 아님).
    window.__treeSpriteFor = (sp, sx, sy, fruitNow) => {
      const im = _speciesImg(sp, _treeHash(sx, sy), !!fruitNow);
      return im ? String(im.src).replace(/[?#].*$/, '').replace(/^.*\//, '').replace(/\.(png|webp)$/, '') : null;   // ★[T1131] 주소는 매니페스트가 정한다(webp 쌍둥이 · `?v=`) — 어간이 곧 그림 이름
    };
    window.__treeOverFor = (sp, sx, sy, fruitNow) => { _speciesPick(sp, _treeHash(sx, sy), !!fruitNow); return _pkOver; };   // ★[T1658] 읽기 전용 — 그 나무가 지금 열매 판을 얹나
    window.__leafHold = () => ({ held: _t1629HeldN, done: _t1629HoldDone, ms: _t1629HoldAt ? Math.round(performance.now() - _t1629HoldAt) : 0 });   // ★[T1629 첫 프레임] 읽기 전용
    window.__treeSpeciesTable = () => (TREE_SPECIES.ok ? Object.keys(TREE_SPECIES.byId) : null);
    // ★★[T1629] 하네스 훅(읽기 전용 · 아래 "잎 철" 절) — 최상위 실행문을 늘리지 않으려고 여기(첫 그리기)서 단다.
    //   `__leafPlates(cals, list?)` — 달력 한 장(서버 달력 정본 `server/events.js calendarOf` 의 꼴)마다 나무마다 **고르는** 판 이름
    //   (그리는 `_speciesPick` 그대로 · 열매 비트 0 · 그림을 받았나와 무관 · 미리 받기 0 · 지금 달력 무변).
    //   list = [[종, 절대 x, 절대 y], …] · 없으면 이 클라가 아는 나무 전부(`_t1629Trees`).
    //   낸다 { on: days(0 = 끔) · trees · dict: [판 이름…] · rows: 나무마다 글자 한 줄(달력 하나에 한 자 = dict 번호 + 48) }.
    //   [T1658] 셋째 인자 fruit = true 면 열매 비트가 선 나무로 묻는다 — 이름에 얹는 열매 판이 `판+열매판` 으로 붙는다(없으면 종전 그대로).
    window.__leafPlates = (cals, list, fruit) => {
      if (!TREE_SPECIES.ok) return null;
      const T = Array.isArray(list) ? list : _t1629Trees(), dict = [], at = new Map(), rows = [];
      for (const t of T) {
        const h = _treeHash(t[1], t[2]); let s = '';
        for (const C of (cals || [])) {
          let nm = _speciesPick(t[0], h, !!fruit, C) || '';
          if (fruit && _pkOver) nm += '+' + _pkOver;
          let j = at.get(nm); if (j === undefined) { j = dict.length; dict.push(nm); at.set(nm, j); }
          s += String.fromCharCode(48 + j);
        }
        rows.push(s);
      }
      return { on: _t1629Days(), trees: T, dict, rows };
    };
    try {
      // ★[T1669] welcome 이 종 표를 실어 왔으면(`leafSeason.sp` — 서버 손잡이 `T1653_LEAF_DATES` 안 · 같은 파일) 따로 안 받는다 — 표 기다림 0 · 철 판 받기가 첫 묶음 처리와 같은 판에 시작한다. 없으면 종전 그대로 받는다.
      const _spL = (typeof uiCfg !== 'undefined' && uiCfg) ? uiCfg.leafSeason : null, _spEmb = (_spL && _spL.sp && _spL.sp.species) ? _spL.sp : null;
      const _spGot = (j) => {
        if (!j || !j.species) return;
        TREE_SPECIES.byId = j.species; TREE_SPECIES.dflt = j['_잎날_공통'] || null; TREE_SPECIES.ok = true;   // [T1653] 잎 날짜 공통 칸
        // ★[T1947] 켬 — 그날 서는 철 판부터 청한다(아래 여름 잎 · 열매 · 묘목 줄보다 앞 · 높은 차례). 끔 = 무동작(철 판은 아래 줄 끝에서 종전처럼).
        try { if (_t1947On()) { const W0 = _t1629Days(); if (W0 > 0 && typeof myCalendar !== 'undefined' && myCalendar) _t1629Preload(myCalendar, W0); } } catch (err) {}
        // 표가 말하는 그림만 미리 만든다(열다섯 + 가을판 + 묘목 여덟) — 이름을 여기서 짓지 않는다.
        for (const e of Object.values(j.species)) {
          for (const n of (e.sprites || [])) { if (!_t1967Late.has(n)) _sprite(n); }   // [T1967] 철 판이 대신하는 여름 잎 판은 맨 뒤(켬일 때만 `_t1967Late` 가 찬다 · 끔 = 빈 집합 = 종전)
          for (const n of ((e.over && e.over.length && _t1658On()) ? e.over : (_fruitList(e) || []))) _sprite(n);   // [T1658] 켬 = 열매만 투명 판(`_a` 는 안 받는다) · 끔 = 종전 `_a`
          if (e.sapling) _sprite(e.sapling);
        }
        try { _mt3Chunk.clear(); _mt3Sig = ''; } catch (err) {}
        // ★[T1629 첫 프레임] 표가 섰고 달력이 이미 있으면 철 판 받기를 **지금** 시작한다(첫 나무 그리기를 기다리지 않는다) — 끔 = `_t1629Days() = 0` = 무동작
        try { const W = _t1629Days(); if (W > 0 && typeof myCalendar !== 'undefined' && myCalendar) _t1629Preload(myCalendar, W); } catch (err) {}
        try { _t1967Flush(); } catch (err) {}   // [T1967] 그날 안 서는 철 판 · 대신 받는 여름 잎 판은 위 모든 줄 뒤에(끔 = 비었다)
      };
      if (_spEmb) _spGot(_spEmb);   // 같은 판 안에서 선다(비동기 한 틱도 안 기다린다)
      else _gfetch('/assets/trees/tree_species.json').then((r) => r.json()).then(_spGot).catch(() => {});
    } catch (e) {}
  }
  // ★★[T487 2026-09-28] **철 판 — 활엽은 가을에 물들고 겨울에 잎을 잃는다**(재민 실기 "겨울 티가 안 난다").
  //   그림은 굽기가 이미 구웠다(`nature_render.py` · 같은 나무 같은 씨앗 · 새 모델 0) — 가을 잎(열매 없음)·겨울 빈 가지.
  //   ★종 목록·접미를 클라에 적지 않는다(T148-B) — 표의 칸 `sprites_autumn`·`sprites_winter` 가 **있는 종만** 바뀐다.
  //     침엽(소나무·잣)은 표에 그 칸이 없다 = 사철 그대로. 칸의 줄 순서는 `sprites` 와 같다(같은 자리 해시 = 같은 그루).
  //   ★철은 달력 정본(`myCalendar.season` — 밭 그림 `cropSeasonNow` 와 같은 자리)에서 읽는다(날짜→철 매핑 사본 0).
  //   ★[T1629 전] 켬 = 서버가 적설 칸을 보낼 때(`myWeather.snow` 가 **있다** · 손잡이는 `T487_SNOW` 하나) — 이제는 `T1629_LEAF_SEASON=0` 일 때의 길(아래 `_seasonList` 끔 갈래 · 종전 그대로).
  //   ★열매가 달렸으면 **열매판이 먼저**다(가을 잎 + 열매 = 종전 `_a`) — 철 판은 열매 없는 가을·겨울만 맡는다.
  // ★★[T1629 2026-12-04 · ★재민 판정 114 = 나 "단풍과 겨울 빈 가지만 먼저 켜고 눈은 손본 뒤"] **잎 철을 눈에서 가른다** — 손잡이 `T1629_LEAF_SEASON`
  //   (서버 env → welcome `uiCfg.leafSeason = { days }` · **켬 기본** · 되돌림 `=0` 이면 칸이 없다 = 옛 welcome 바이트 · 수관은 아래 끔 갈래 = 종전 T487 길 그대로).
  //   켬: 철 판은 **달력**(`myCalendar` — 서버가 이미 보내는 칸 · T492 계절 소리가 읽는 그 정본)에서만 읽는다 — 적설 칸을 안 본다(눈 · 서리 · 눈보라 · 입김 · 계절 소리는 제 손잡이 그대로).
  //   ★이어짐(연속 원칙 — 철 바뀌는 날 한 번에 바꾸지 않는다): 다음 철 첫날까지 남은 날 r(`seasonDays − dayOfSeason + 1` · 1 = 내일)이 `days` 안으로 들면
  //     나무마다 차례 k(0 … days−1)의 날(r ≤ days − 1 − k)에 다음 철 모습으로 넘어간다 ⇒ 하루에 약 1/days 씩 · 다음 철 첫날엔 다 넘어가 있다.
  //     그래서 철 안의 모습은 종전 T487 과 같고(달력 글자 "가을"과 수관이 첫날부터 맞는다) 넘어가는 날들은 앞 철의 끝 `days` 날이다 — 새 세계 0일(봄 첫날)은 그대로 다 푸르다.
  //     차례 k 는 **나무 자리**가 정한다 — 판 번호를 고르는 그 자리 해시의 판 안 몫(`hsh·n` 의 소수부 — 판 번호와 따로 논다: 같은 판끼리 한꺼번에 안 넘어간다) ·
  //     새 주사위 0 · 벽시계 0 ⇒ 같은 나무는 누구 화면에서나(가까운 판 · 먼 나무 띠 `38-r1-fartree` 도 이 함수) 같은 날 같은 판이다.
  //   ★종별 단풍 · 낙엽 철의 고증은 `설계/고증_*` 에 없다(미확인) — 그래서 모든 종이 같은 철 경계(지금 값)를 쓴다. 칸이 없는 종(침엽 · 버들 가을)은 그 철에도 성목판.
  const _T487_SEASON_SLOT = { autumn: 'sprites_autumn', winter: 'sprites_winter' };
  let _t487Preloaded = false;
  const _T1629_NEXT = { spring: 'summer', summer: 'autumn', autumn: 'winter', winter: 'spring' };   // 철의 차례(날짜→철 매핑이 아니다 — 어느 날이 무슨 철인지는 서버 달력이 말한다)
  let _t1629PreCal = null;                // 켬 — 판을 미리 받은 달력(같은 달력 한 장이면 다시 안 본다 · 나무마다 불린다)
  const _t1629PreSlot = new Set();        // 켬 — 미리 받은 철 칸
  function _t1629Days() {                 // 켬이면 넘어가는 날 수(서버 `uiCfg.leafSeason.days`) · 0 = 끔(칸 없음)
    const L = (typeof uiCfg !== 'undefined' && uiCfg) ? uiCfg.leafSeason : null;
    return (L && L.days > 0) ? Math.floor(L.days) : 0;
  }
  // 켬 — 그 나무의 그날 철(넘어갔으면 다음 철). C = 서버 달력 한 장 · hsh = 자리 해시(0~1) · n = 그 종 성목판 수 · W = days
  function _t1629Season(C, hsh, n, W, e) {
    const L = C.seasonDays | 0, r = L - (C.dayOfSeason | 0) + 1;     // r = 다음 철 첫날까지 남은 날
    const w = Math.max(1, Math.min(W, L - 1));
    if (e && _t1653On()) {                                            // ★[T1653] 날짜 길 — 봄 · 여름은 성목판 · 가을은 달력의 날 · 겨울은 아래 종전 길
      const ord = _t1653Ord(C), row = ord ? _t1653Row(e, TREE_SPECIES.dflt) : null;
      if (row) {
        if (C.season === 'autumn') return _t1653Autumn(row, TREE_SPECIES.dflt.len | 0, ((hsh * n) % 1), ord);
        if (C.season !== 'winter') return C.season;
      }
    }
    const k = Math.min(w - 1, (((hsh * n) % 1) * w) | 0);             // 이 나무의 차례(0 = 맨 먼저)
    return (r <= w - 1 - k) ? _T1629_NEXT[C.season] : C.season;
  }
  // ★★[T1653 2026-12-05 · 고증 `설계/고증_단풍낙엽.md`] **잎 날짜 — 철 경계가 아니라 달력의 날에서 읽는다.** 손잡이 = 서버 welcome `uiCfg.leafSeason.dates`(T1653_LEAF_DATES · 켬 기본 · 끔 = 위 T1629 종전 날짜 그대로 · 칸 없음).
  //   종 표(`tree_species.json`)의 칸 셋 — 물듦 시작(`start` 달-일) · 길이(`len` 일) · 낙엽 다 짐(`fall`) — 이 종 칸 `leaf`(참나무만 근거가 있다) · 없으면 `_잎날_공통`(종 공통 · 산 단위 평년).
  //   한 그루(나무 자리가 정하는 몫 u = 0 ~ 1 — 위 T1629 의 차례와 같은 해시 몫 · 새 주사위 0 · 벽시계 0):
  //     초록 → 단풍(`start + u·len` 날부터) → 빈 가지(`fall − (1 − u)·FALL_SPREAD` 날부터 — 먼저 물든 나무가 먼저 진다 · 물든 날 < 진 날이 모든 u 에서 선다).
  //     FALL_SPREAD = 공통 길이(낙엽도 물듦과 같은 산 단위 폭) · 겨울 안(12 ~ 2월)은 종전 T1629 길 그대로(빈 가지 → 봄 끝 열흘에 새잎 · 새잎 날짜는 이 카드 밖).
  //   날 읽기 = 달력 한 장의 `month` · `dom`(서버 `calendarOf` 가 이미 싣는다 · 새 환산 0 — `인계/K-달력온도.md` · `server/calendar.js`)을 평년 누적일에 얹은 순서일 — 윤일은 달 · 일이 정본이라 밀리지 않는다.
  //   ★순수 블록(`// <T1653-PURE>` ~ `// </T1653-PURE>`) — 바깥 이름 0 · `scripts/e2e-leaf-dates.js` 가 이 두 줄 사이를 꺼내 돌린다.
  // <T1653-PURE>
  const T1653_CUM = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  function _t1653Ord(C) {                                       // 달력 한 장 → 그해 순서일(1 ~ 365) · 달력이 달 · 일을 안 싣는 옛 달력은 0
    if (!C || !(C.month >= 1 && C.month <= 12) || !(C.dom >= 1)) return 0;
    return T1653_CUM[(C.month | 0) - 1] + (C.dom | 0);
  }
  function _t1653MD(md) { const a = String(md).split('-'); return T1653_CUM[(+a[0]) - 1] + (+a[1]); }   // "10-21" → 순서일
  function _t1653Row(e, dflt) {                                 // 그 종의 칸 셋(순서일) — 종 칸 `leaf` · 없으면 공통 · 둘 다 없으면 null(= 끔)
    const r = (e && e.leaf) || dflt; if (!r) return null;
    return { s: _t1653MD(r.start), L: r.len | 0, f: _t1653MD(r.fall) };
  }
  // 그 나무(몫 u)의 그날 철 이름. 가을(9 ~ 11월)만 여기서 정한다 — 봄 · 여름은 성목판 · 겨울은 종전 길(`_t1629Season`)이 부른다.
  function _t1653Autumn(row, D, u, ord) {
    const c = row.s + Math.floor(u * row.L), d = Math.max(c + 1, row.f - Math.floor((1 - u) * D));
    return ord < c ? 'summer' : (ord < d ? 'autumn' : 'winter');
  }
  // 받아 둘 철 칸 — 첫 그루가 물들기 이틀 앞부터 가을 판 · 첫 그루가 지기 이틀 앞부터 겨울 판(종 표의 가장 이른 날 · 가장 늦은 낙엽에서 유도). 겨울 안은 겨울 판.
  function _t1653Slots(C, rows, D) {
    const ord = _t1653Ord(C); if (!ord || !rows.length) return null;
    if (C.season === 'winter') return ['winter'];
    if (C.season !== 'autumn') return [];                       // 봄 · 여름 — 받을 철 판이 없다(8월에 가을 판을 받지 않는다)
    let sMin = 1e9, fMin = 1e9, fMax = 0;
    for (const r of rows) { sMin = Math.min(sMin, r.s); fMin = Math.min(fMin, r.f - D); fMax = Math.max(fMax, r.f); }
    const out = [];
    if (ord >= sMin - 2 && ord < fMax) out.push('autumn');
    if (ord >= fMin - 2) out.push('winter');
    return out;
  }
  // </T1653-PURE>
  function _t1653Flag() { const L = (typeof uiCfg !== 'undefined' && uiCfg) ? uiCfg.leafSeason : null; return !!(L && L.dates); }   // 서버 손잡이(켬 = 칸이 있다)
  function _t1653On() { return _t1653Flag() && !!TREE_SPECIES.dflt; }
  // ★★[T1658 2026-12-05 · T1653 회부 1] **열매는 그 나무의 그때 잎 위에 얹는다** — 손잡이 = 서버 welcome `uiCfg.leafSeason.fruit`(T1658_FRUIT_OVER · 켬 기본 · 끔 = 칸 없음 = 종전 `_a` 그대로 · 화소 같음).
  //   `_a`(가을 잎 + 열매 한 장)는 열매 나무를 9/1 에도 11/20 에도 단풍 빛으로 그렸다. 켬: 열매 나무도 **열매 없는 나무와 같은 식**(`_seasonList` 한 곳)으로 그날의 잎 판(초록 · 가을 잎 · 낙엽 뒤 빈 가지)을 고르고,
  //   그 위에 열매만 투명 판(종 표 `over` 칸 · 줄 순서 = `sprites`)을 얹는다 · 잎이 진 판(빈 가지) 위에는 열매를 안 얹는다. 열매 비트(`fruitNow` · 서버 `fs`)는 그대로. 잎 철 자체가 꺼져 있으면(`T1629_LEAF_SEASON=0`) 이 길도 꺼진다.
  //   표에 `over` 칸이 없는 종(산뽕 — 열매판이 이미 초록 잎 + 오디 `tree14_s`)과 아직 안 받은 열매 판은 종전 `_a` 길 · 철 판만 그린다(그림이 오면 얹힌다).
  function _t1658On() { const L = (typeof uiCfg !== 'undefined' && uiCfg) ? uiCfg.leafSeason : null; return !!(L && L.days > 0 && L.fruit); }                                                          // + 종 표에 칸 셋이 있다
  function _t1653Rows() { const o = []; for (const e of Object.values(TREE_SPECIES.byId)) { const r = _t1653Row(e, TREE_SPECIES.dflt); if (r && (e.sprites_autumn || e.sprites_winter)) o.push(r); } return o; }
  // 받을 철 칸 이름들(Preload · Hold 가 같이 읽는 한 곳) — 켬 + 달력에 달 · 일이 있으면 날짜 길 · 아니면 위 T1629 길(철 경계 앞 W+1 날)
  function _t1629Slots(C, W) {
    if (_t1653On()) { const rs = _t1653Slots(C, _t1653Rows(), TREE_SPECIES.dflt.len | 0); if (rs) return rs.map((s) => _T487_SEASON_SLOT[s]).filter(Boolean); }
    const r = (C.seasonDays | 0) - (C.dayOfSeason | 0) + 1;
    return (r <= W + 1 ? [C.season, _T1629_NEXT[C.season]] : [C.season]).map((s) => _T487_SEASON_SLOT[s]).filter(Boolean);
  }
  // 켬 — 지금 철 판 + (넘어가기 이틀 앞부터) 다음 철 판만 받는다(여름 한가운데 첫 접속엔 철 판을 안 받는다 · 넘어가는 날 성목판 번쩍임 0)
  function _t1629Preload(C, W) {
    if (C === _t1629PreCal || !TREE_SPECIES.ok) return;
    _t1629PreCal = C;
    if (_t1947On() && _t1967On()) { _t1967Preload(C, W); return; }   // [T1967] 켬 — 그날 서는 철 판만 앞 · 나머지는 맨 뒤
    const hi = _t1947On(), sps = hi ? _t1947Species() : Object.values(TREE_SPECIES.byId);
    for (const k of _t1629Slots(C, W)) {
      if (_t1629PreSlot.has(k)) continue;
      _t1629PreSlot.add(k);
      for (const x of sps) for (const nm of (x[k] || [])) _sprite(nm, hi);
    }
  }
  // ★★[T1947 2026-12-09 · T1939 회부 2] 철 잎 판을 나무 그림 줄 맨 앞에 — 손잡이 = 서버 welcome `uiCfg.leafSeason.first`(T1947_LEAF_FIRST · **켬 기본**[T1967] · 되돌림 `=0` 이면 칸이 없다 = 이 길 전부 무동작 = 종전).
  //   느린 망에서 철 잎으로 바뀌는 때가 503초였다(철 판이 줄 맨 뒤 — 그림 38 MB 와 한 몫을 나눴다). 켬: 그날 서는 철 판(`_t1629Slots` — 가을 · 겨울 칸)을 높은 차례로(`_sprite(…, true)`)
  //   · 화면 안 나무가 많은 종부터 청한다. 받는 차례만 바뀐다 — 고르기 · 이름 · 그림 · 화소는 같다(여름 잎 · 열매 · 묘목 판은 종전 차례 · 낮은 차례 그대로 = 철 판 뒤).
  function _t1947On() { const L = (typeof uiCfg !== 'undefined' && uiCfg) ? uiCfg.leafSeason : null; return !!(L && L.days > 0 && L.first); }
  function _t1947Species() {   // 종 차례: 화면 안 나무 수 ↓ · 아는 나무 수 ↓ · 표 차례(안정 정렬)
    const ents = Object.entries(TREE_SPECIES.byId), on = {}, kn = {};
    try {
      const w = window.innerWidth, h = window.innerHeight;
      for (const t of _t1629Trees()) { kn[t[0]] = (kn[t[0]] | 0) + 1; const s = window.__w2s ? window.__w2s(t[1], t[2]) : null; if (s && s.px > 0 && s.px < w && s.py > 0 && s.py < h + 60) on[t[0]] = (on[t[0]] | 0) + 1; }
    } catch (e) {}
    return ents.map((e, i) => [e, i]).sort((a, b) => ((on[b[0][0]] | 0) - (on[a[0][0]] | 0)) || ((kn[b[0][0]] | 0) - (kn[a[0][0]] | 0)) || (a[1] - b[1])).map((x) => x[0][1]);
  }
  // ★★[T1967 2026-12-09 · T1947 덧붙임] **그날 안 서는 철 판 · 철 판이 대신하는 여름 잎 판은 줄 맨 뒤로** — 손잡이 = 서버 welcome `uiCfg.leafSeason.today`(T1967_LEAF_TODAY · 끔 기본 · `first` 도 켜져 있을 때만).
  //   받는 차례만 바뀐다(청하는 그림 집합 · 이름 · 그림 · 화소는 그대로 — "안 받기"가 아니라 "맨 뒤로 미루기"). 차례: ① 그날 서는 철 판(높은 차례 · 화면 안 종부터) → ② 침엽 · 그날 쓰는 여름 잎 · 열매 · 줄기(종전 줄) → ③ 그날 안 서는 철 판 + 철 판이 대신하는 여름 잎 판.
  //   '그날 서는'은 **이 클라가 아는 나무가 그날 실제로 고르는 판**이다(`_seasonList` 한 곳 — 그리는 `_speciesPick` 과 같은 식 · 단풍 날 · 빈 가지 날 · 넘어가는 날 모두 · 새 문턱 0).
  //   아는 나무가 하나도 없으면(아직 안 왔다) 종마다 나무 자리 몫 u(0 ~ 1)를 훑어 **그 종의 어느 나무라도 고를 수 있는 판**을 서는 것으로 센다(넉넉한 쪽).
  //   ★그림이 비는 프레임을 막는 두 가지: ⓐ 그리려는 철 판이 아직 안 왔으면 그 자리에서 높은 차례로 다시 청한다(`_speciesImg` — 나중에 알려진 나무 · 날이 넘어간 날) ⓑ 날이 넘어가면(새 달력) 다시 훑어 새로 서는 판을 높은 차례로 올린다(`_sprite(…, true, true)`).
  const _t1967Late = new Set();            // 여름 잎 판 가운데 맨 뒤로 미룬 이름(`_spGot` 의 여름 잎 줄이 건너뛴다)
  const _t1967Tail = [];                   // 맨 뒤에 청할 이름 차례
  let _t1967Flushed = false, _t1967Key = null, _t1967Live = false, _t1967Used = null;
  function _t1967On() { const L = (typeof uiCfg !== 'undefined' && uiCfg) ? uiCfg.leafSeason : null; return !!(L && L.days > 0 && L.today); }
  function _t1967Scan(C, W) {              // 그날 서는 판 이름 집합 `used` · 맨 뒤로 미룰 여름 잎 판 `late`
    const used = new Set(), late = new Set(), T = _t1629Trees();
    if (T.length) {                        // 아는 나무가 그날 실제로 고르는 판
      const seen = new Map();              // 종 → 성목판을 고른 나무가 있나(true) · 철 판만 고르나(false)
      for (const t of T) {
        const e = TREE_SPECIES.byId[t[0]]; if (!e) continue;
        const grown = e.sprites || []; if (!grown.length) continue;
        const h = _treeHash(t[1], t[2]), i = Math.min(grown.length - 1, (h * grown.length) | 0), sl = _seasonList(e, h, C), nm = (sl && sl[i]) ? sl[i] : grown[i];
        used.add(nm); seen.set(t[0], !!seen.get(t[0]) || nm === grown[i]);
      }
      for (const [id, summer] of seen) { const e = TREE_SPECIES.byId[id]; if (!summer) for (const nm of (e.sprites || [])) late.add(nm); else for (const nm of (e.sprites || [])) used.add(nm); }
      return { used, late };
    }
    for (const e of Object.values(TREE_SPECIES.byId)) {   // 종 단위 — 그 종의 어느 나무라도 고를 수 있는 판
      let summer = false; const N = 256;
      for (let i = 0; i <= N; i++) { const k = _T487_SEASON_SLOT[_t1629Season(C, i === N ? 0.9999999 : i / N, 1, W, e)]; if (k && Array.isArray(e[k]) && e[k].length) { for (const nm of e[k]) used.add(nm); } else summer = true; }
      for (const nm of (e.sprites || [])) { if (summer) used.add(nm); else late.add(nm); }
    }
    return { used, late };
  }
  function _t1967Names(x, ks) {            // 첫 그림 문(`_t1629Hold`)이 기다릴 철 판 이름 — 끔 = 종전(칸 전부) · 켬 = 그날 서는 판만(맨 뒤로 미룬 판을 기다리지 않는다)
    const o = [];
    for (const k of ks) for (const nm of (x[k] || [])) if (!_t1967Live || !_t1967Used || _t1967Used.has(nm)) o.push(nm);
    return o;
  }
  function _t1967Flush() { _t1967Flushed = true; while (_t1967Tail.length) _sprite(_t1967Tail.shift()); }
  function _t1967Preload(C, W) {
    const key = C.season + '|' + (C.dayOfSeason | 0) + '|' + (C.month | 0) + '-' + (C.dom | 0);
    if (key === _t1967Key) return;
    const again = _t1967Key !== null; _t1967Key = key; _t1967Live = true;
    const sc = _t1967Scan(C, W); _t1967Used = sc.used;
    const slots = _t1629Slots(C, W), sps = _t1947Species(), front = [];
    for (const x of sps) {
      for (const k of slots) for (const nm of (x[k] || [])) { if (sc.used.has(nm)) front.push(nm); else _t1967Tail.push(nm); }   // 이미 청한 이름이면 `_sprite` 가 안 만든다(차례 안 바뀜)
      for (const nm of (x.sprites || [])) {
        if (sc.late.has(nm)) { if (!_t1967Late.has(nm)) { _t1967Late.add(nm); _t1967Tail.push(nm); } }
        else if (again && sc.used.has(nm)) _sprite(nm, true, true);   // 날이 넘어가 여름 잎 판이 다시 서면(겨울 끝 → 봄) 아직 안 왔으면 올린다
      }
    }
    for (const nm of front) _sprite(nm, true, again);
    try { window.__t1967 = { key, front: front.length, tail: _t1967Tail.length, late: _t1967Late.size, lateList: Array.from(_t1967Late), trees: _t1629Trees().length }; } catch (e) {}   // 하네스 훅(읽기 전용)
    if (_t1967Flushed) _t1967Flush();
  }
  // ★★[T1629 첫 프레임 · 맞물림 ⑥] 접속 직후 철 판이 빠진 채(성목판 = 여름 잎) 그려지는 프레임을 없앤다 — 가을 · 겨울에 냉캐시로 접속하면 크롬 9 ~ 13 프레임(1.0 ~ 1.7 초).
  //   길: 세계 첫 그림(`render()` 머리)을 **지금 철 판 그림이 다 올 때까지** 미룬다(이 게임의 "welcome 뒤 첫 그림 전에 준비를 마친다" 꼴 — 마을 그림 `_vilFinish` · 게임 그림 문과 같은 규약).
  //   ★위 끝 시한 `T1629_HOLD_MS`(3초) — 넘으면 종전처럼 그리고(성목판 대체) 콘솔 한 줄. 끔(`_t1629Days() = 0`) · 달력 없음 · 지금 철에 철 판이 없음(봄 · 여름) = 기다림 0.
  //   기다리는 것 = 종 표 + 지금 철(넘어가기 이틀 앞이면 다음 철도)의 철 판 그림 전부(`_t1629Preload` 가 받기 시작한 그 그림 — 새 요청 0).
  //   세계 첫 그림 한 번만 — 그 뒤(재접속 · 존 넘김)는 그림이 캐시에 있어 이 문이 안 선다.
  // ★★[T1669 2026-12-06 · T1657 회부 1 · 2 — 연속 원칙] **기다리면 올 때만 기다린다.** 3초 상한은 그대로(값 무변) — 그 안에 올 어림일 때만 기다린다. 어림 = 남은 철 판 몫(KB · 서버가 welcome 에 실은 `leafSeason.kb`) ÷ 지금까지 받은 빠르기.
  //   받은 빠르기 = Resource Timing 의 끝난 요청들(바이트 ÷ 받느라 쓴 시간 — 겹친 시간은 한 번만 · 오래된 표본일수록 반감기 `half` 로 옅게)이라 **판을 받는 동안 이어서 고친다**(한 번 정하고 끝이 아니다 · 빠르기가 바뀌면 따라간다).
  //   빠르기를 모르면(표본 0 — 전부 캐시) null = 종전(상한까지 기다린다). 받을 판이 없으면 종 표가 welcome 에 있어 첫 판에 "없음"이 서므로 미룸 0.
  //   ★순수 블록(`// <T1669-PURE>` ~ `// </T1669-PURE>`) — 바깥 이름 0 · `scripts/test-t1669-leaf-hold.js` 가 이 두 줄 사이를 꺼내 돌린다.
  // <T1669-PURE>
  function _t1669Rate(ent, now, half) {   // ent = [[시작 ms, 끝 ms, 바이트], …](끝난 요청) → KB/s · 0 = 모름
    const a = ent.filter((e) => e[2] > 0 && e[1] > e[0]).sort((x, y) => x[0] - y[0]);
    if (!a.length) return 0;
    const seg = []; let cs = a[0][0], ce = a[0][1], kb = 0;
    for (const e of a) { if (e[0] > ce) { seg.push([cs, ce, kb]); cs = e[0]; ce = e[1]; kb = 0; } else if (e[1] > ce) ce = e[1]; kb += e[2] / 1024; }
    seg.push([cs, ce, kb]);
    let K = 0, T = 0;
    for (const g of seg) { const w = Math.pow(0.5, Math.max(0, now - g[1]) / half); K += w * g[2]; T += w * (g[1] - g[0]) / 1000; }
    return T > 0 ? K / T : 0;
  }
  function _t1669Wait(kbLeft, rate, leftMs) {   // 남은 몫 ÷ 빠르기가 남은 기다림 안인가 · 빠르기를 모르면 null(= 종전)
    if (!(rate > 0) || !(kbLeft >= 0)) return null;
    const eta = kbLeft / rate * 1000;
    return { eta, wait: eta <= leftMs };
  }
  // </T1669-PURE>
  let _t1669At = 0, _t1669R = 0;   // 빠르기 어림은 0.25초에 한 번만 셈(요청 표를 훑는다)
  function _t1669Speed(now, half) {
    if (now - _t1669At < 250 && _t1669At) return _t1669R;
    _t1669At = now; _t1669R = 0;
    try { _t1669R = _t1669Rate(performance.getEntriesByType('resource').map((r) => [r.startTime, r.responseEnd, r.transferSize > 0 ? r.transferSize : (r.encodedBodySize | 0)]), now, half); } catch (e) {}
    return _t1669R;
  }
  const T1629_HOLD_MS = 3000;
  let _t1629HoldAt = 0, _t1629HoldDone = false, _t1629HeldN = 0;   // _t1629HeldN = 미룬 판 수(하네스 훅 `__leafHold` — 읽기 전용)
  function _t1629Hold() {
    if (_t1629HoldDone) return false;
    const W = _t1629Days(), C = (typeof myCalendar !== 'undefined' && myCalendar) ? myCalendar : null;
    if (!(W > 0) || !C || !C.season) return false;                  // 끔 · 달력 아직 없음(관측 welcome 등) — 기다림 0
    const now = performance.now(), datesOn = _t1653Flag();
    if (datesOn && (C.season === 'spring' || C.season === 'summer')) { _t1629HoldDone = true; return false; }   // [T1653] 날짜 길 — 봄 · 여름은 받을 철 판이 없다(종 표도 안 기다린다)
    let ks = datesOn ? null : _t1629Slots(C, W);
    if (ks && !ks.length) { _t1629HoldDone = true; return false; }   // 끔 — 봄 · 여름 — 받을 철 판이 없다
    _ensureSpecies();                                                // 표 적재는 첫 나무 그리기가 시작하는데 그리기를 미루니 여기서 시작한다(한 번만 · 게으른 초기화)
    if (!_t1629HoldAt) _t1629HoldAt = now;
    const waited = Math.round(now - _t1629HoldAt);
    let why = null;
    if (!TREE_SPECIES.ok) why = '종 표';
    else {
      if (!ks) { ks = _t1629Slots(C, W); if (!ks.length) { _t1629HoldDone = true; return false; } }   // [T1653] 날짜 길 — 받을 칸은 종 표(칸 셋)를 안 뒤에 정해진다 · Preload 와 같은 한 곳
      _t1629Preload(C, W);
      for (const x of Object.values(TREE_SPECIES.byId)) { for (const nm of _t1967Names(x, ks)) { const im = _sprite(nm); if (!im.src || !im.complete) { why = '철 판 그림'; break; } } if (why) break; }
    }
    if (!why) { _t1629HoldDone = true; console.log(`[T1629] 첫 그림 전 철 판 기다림 ${waited}ms`); return false; }
    if (why === '철 판 그림') {                                       // [T1669] 어림 — 남은 몫 ÷ 받은 빠르기가 남은 기다림 안일 때만 기다린다(서버가 몫을 안 실었으면 종전)
      const KB = (typeof uiCfg !== 'undefined' && uiCfg && uiCfg.leafSeason) ? uiCfg.leafSeason.kb : null;
      let left = 0, known = !!KB;
      if (KB) for (const x of Object.values(TREE_SPECIES.byId)) for (const nm of _t1967Names(x, ks)) { const im = _sprite(nm); if (!im.src || !im.complete) { if (KB[nm] > 0) left += KB[nm]; else known = false; } }
      const est = known ? _t1669Wait(left, _t1669Speed(now, T1629_HOLD_MS), T1629_HOLD_MS - waited) : null;
      if (est && !est.wait) { _t1629HoldDone = true; console.log(`[T1629] 철 판 어림 ${Math.round(est.eta)}ms 가 남은 몫 ${T1629_HOLD_MS - waited}ms 밖(남은 ${left}KB · ${_t1669R.toFixed(0)}KB/s) — 안 미루고 그린다`); return false; }
    }
    if (waited > T1629_HOLD_MS) { _t1629HoldDone = true; console.warn(`[T1629] 철 판 기다림 시한(${T1629_HOLD_MS}ms) 넘음(${why} 아직) — 종전처럼 그린다`); return false; }
    _t1629HeldN++;
    return true;
  }
  // 이 클라가 아는 나무 전부 — [종, 절대 x, 절대 y, h](그리는 자리 · 34-m-renderloop `ax = ox + r.x` 와 같은 식 · h = 그리는 높이의 재료) · 하네스 훅 `__leafPlates` 의 기본 목록
  function _t1629Trees() {
    const out = [];
    try {
      for (const c of conns.values()) {
        if (!c.meta || !c.resources) continue;
        const ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0;
        for (const r of c.resources.values()) if (r.type === 'tree' && r.sp) out.push([r.sp, ox + r.x, oy + r.y, r.h || 60]);
      }
    } catch (e) {}
    return out;
  }
  // 그날의 철 판 목록(없으면 null = 성목판). cal = 하네스 물음(달력 한 장 · 미리 받기 0) · 없으면 지금 달력.
  function _seasonList(e, hsh, cal) {
    const W = _t1629Days();
    if (W > 0) {   // ★[T1629] 켬 — 달력에서(적설 칸 무관)
      const C = cal || ((typeof myCalendar !== 'undefined' && myCalendar) ? myCalendar : null);
      if (!C || !C.season) return null;
      if (!cal) _t1629Preload(C, W);
      const k = _T487_SEASON_SLOT[_t1629Season(C, hsh, (e.sprites || []).length || 1, W, e)];
      return (k && Array.isArray(e[k]) && e[k].length) ? e[k] : null;
    }
    // 끔(`T1629_LEAF_SEASON=0`) — 종전 T487 길 그대로(적설 칸이 있을 때만 · 철 경계에서 한 번에)
    if (typeof myWeather === 'undefined' || !myWeather || myWeather.snow === undefined) return null;   // 끔 = 종전 그대로
    if (!_t487Preloaded && TREE_SPECIES.ok) {        // 켠 뒤 첫 물음에 한 번 — 철이 바뀌는 날 빈 칸이 번쩍이지 않게
      _t487Preloaded = true;
      for (const x of Object.values(TREE_SPECIES.byId)) for (const k of Object.values(_T487_SEASON_SLOT)) for (const n of (x[k] || [])) _sprite(n);
    }
    const s = cal ? cal.season : ((typeof myCalendar !== 'undefined' && myCalendar) ? myCalendar.season : null);
    const k = s ? _T487_SEASON_SLOT[s] : null;
    return (k && Array.isArray(e[k]) && e[k].length) ? e[k] : null;
  }
  // 그 종의 **지금 판 이름** — 열매가 달렸으면 열매판, 아니면 (켬이면) 철 판, 아니면 성목판. 판 번호는 자리 해시(종전 그대로).
  //   ★[T1629] 고르기(이름)와 그리기(그림을 받았나)를 가른다 — 하네스가 "그날 무엇을 고르나"를 그리는 이 함수에 묻는다(`__leafPlates`).
  let _pkE = null, _pkI = 0;   // [T1967] 마지막으로 고른 종 · 판 번호(성목판도 아직 안 왔을 때 이미 온 다른 철 판을 찾는 데만 쓴다)
  let _pkGrown = null, _pkSeason = false, _pkOver = null;   // `_speciesPick` 의 곁 값 — 프레임마다 나무 수만큼 불린다(개체를 안 만든다) · _pkOver = 그 위에 얹을 열매 판 이름([T1658])
  function _speciesPick(sp, hsh, fruitNow, cal) {
    _pkGrown = null; _pkSeason = false; _pkOver = null;
    if (!TREE_SPECIES.ok || !sp) return null;
    const e = TREE_SPECIES.byId[sp];
    if (!e) return null;                              // 표에 없는 종 = 옛 저장 ⇒ 종전 길로 떨어진다
    const grown = e.sprites || [];
    if (!grown.length) return null;
    const i = Math.min(grown.length - 1, (hsh * grown.length) | 0);
    _pkGrown = grown[i]; _pkE = e; _pkI = i;
    let ov = null;
    if (fruitNow) {
      ov = (e.over && e.over[i] && _t1658On()) ? e.over[i] : null;   // ★[T1658] 켬 — 열매 판은 철 판 위에 얹는다(아래)
      if (!ov) { const fl = _fruitList(e); if (fl && fl[i]) return fl[i]; }
    }
    const sl = _seasonList(e, hsh, cal);              // ★[T487 · T1629] 철 판(칸이 있는 종만) — 열매 나무도 같은 한 식
    if (ov && !(sl && sl === e.sprites_winter)) _pkOver = ov;   // [T1658] 잎이 진 판(빈 가지) 위에는 열매를 안 얹는다
    if (sl && sl[i]) { _pkSeason = true; return sl[i]; }
    return grown[i];
  }
  function _speciesImg(sp, hsh, fruitNow) {
    const nm = _speciesPick(sp, hsh, fruitNow);
    if (!nm) return null;
    // ★[T487] 철 판인데 아직 안 받은 그림이면 이번 프레임은 성목판(빈 칸 번쩍임 0).
    if (_pkSeason) {
      const im = _sprite(nm, _t1967Live, _t1967Live); if (im.complete && im.naturalHeight) return im;
      const g = _sprite(_pkGrown); if (!_t1967Live || (g.complete && g.naturalHeight)) return g;
      // ★[T1967] 성목판도 맨 뒤로 미뤘다가 아직 안 왔다(날이 넘어가 이 나무가 다른 철 판으로 바뀐 때) — 그림이 비느니 **이미 온 다른 철 판**(같은 번호)을 잠깐 그린다
      for (const k of ['sprites_autumn', 'sprites_winter']) { const l = _pkE && _pkE[k]; if (l && l[_pkI] && l[_pkI] !== nm) { const a = _spriteCache.get(l[_pkI]); if (a && a.complete && a.naturalHeight) return a; } }
      return g;
    }   // [T1967] 켬 = 그리려는 철 판이 아직 안 왔으면 높은 차례로 다시 청한다(이미 높거나 왔으면 무동작)   // [T1967] 켬 = 그리려는 철 판이 아직 안 왔으면 높은 차례로 다시 청한다(이미 높거나 왔으면 무동작)
    return _sprite(nm);
  }

  // ★★[T122 2026-09-05] **벤 자리의 두 단계** — 그루터기·묘목. 그림은 **T129 가 이미 구웠다**
  //   (`stump01.png` 종 공통 하나 · `sap_<종>.png` 여덟). 축소 그림을 임시로 쓰지 않는다.
  //   ⚠종은 아직 하나(`tree`)라 묘목은 **성목과 같은 해시**로 고른다 — 같은 자리의 나무가
  //     자라면 같은 종이어야 한다(자리마다 종이 바뀌면 그건 재생이 아니라 다른 나무다).
  // ★★[T148-B] 여기 있던 `SAP_SPECIES` 여덟 줄(표의 사본)을 **지웠다.** 묘목은 이제 `sp` 로 고른다 —
  //   위 주석이 스스로 적어 둔 그 자리다: *"종은 아직 하나라 묘목은 성목과 같은 해시로 고른다."*
  //   종 축이 왔으므로 해시가 아니라 **그 나무의 종**이 답이다(같은 자리가 자라면 같은 종이다).
  const STUMP_SPRITE = (() => { const im = new Image(); _gsrc(im, '/assets/trees/stump01.png'); return im; })();
  const _regrowDraw = { stump: 0, sapling: 0 };   // 하네스용 — 실제로 그린 횟수

  //   ★그리는 문법은 나무와 **같다**(줄기 밑면을 (x,y)에 앵커 · h 로 스케일 · 그림자 타원).
  function _drawStandingSprite(img, x, y, r, h, scale, wx, wy) {
    if (!img || !img.complete || !img.naturalHeight) return false;
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.5, r * 0.5, 0, 0, Math.PI * 2); ctx.fill();
    const dh = h * scale, dw = dh * (img.naturalWidth / img.naturalHeight);
    ctx.drawImage(img, x - dw / 2, y - dh, dw, dh);
    _snowOver(ctx, img, x - dw / 2, y - dh, dw, dh, _snowCover(wx, wy), 'cap', 'tree', wx, wy);   // ★[T1630] 그루터기 · 묘목 윗면 눈(나무와 같은 문법)
    return true;
  }
  function drawStumpIso(x, y, r, h, seedX, seedY) {
    if (_drawStandingSprite(STUMP_SPRITE, x, y, r || 7, h || 10, 1.3, seedX, seedY)) { _regrowDraw.stump++; return; }
    // 폴백 — 낮은 원기둥 하나(그림이 아직 안 왔을 때)
    ctx.fillStyle = 'rgba(0,0,0,0.20)';
    ctx.beginPath(); ctx.ellipse(x, y, (r || 7) * 1.4, (r || 7) * 0.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6b4a2a'; ctx.fillRect(x - (r || 7), y - (h || 10), (r || 7) * 2, (h || 10));
    ctx.fillStyle = '#8a6438';
    ctx.beginPath(); ctx.ellipse(x, y - (h || 10), (r || 7), (r || 7) * 0.4, 0, 0, Math.PI * 2); ctx.fill();
  }
  function drawSaplingIso(x, y, r, h, seedX, seedY, sp) {
    _ensureSpecies();
    // ★[T148-B] 표의 `sapling` 하나 — `sp` 가 없거나 표에 없는 종이면 그림이 없고, 아래 폴백으로 간다.
    const e = (TREE_SPECIES.ok && sp) ? TREE_SPECIES.byId[sp] : null;
    const img = (e && e.sapling) ? _sprite(e.sapling) : null;
    if (_drawStandingSprite(img, x, y, r || 4, h || 20, 1.3, seedX, seedY)) { _regrowDraw.sapling++; return; }
    drawTreeIso(x, y, r, h, seedX, seedY, sp);   // 폴백 — 작은 나무(크기는 서버가 이미 줄여 보냈다)
  }

  const TREE_SPRITE_SCALE = 1.3;   // 나무 h 대비 스프라이트 높이 배수
  const _treeDraw = { n: 0, h: 0, px: 0, aspect: 0 };   // ★[배치 21] 하네스용 — 스프라이트 경로로 **실제 그린** 횟수

  function drawTreeIso(x, y, r, h, seedX, seedY, sp, fruitNow) {
    _ensureSpecies();
    r = r || 8;
    h = h || 60;
    const hsh = _treeHash(seedX != null ? seedX : x, seedY != null ? seedY : y);
    // 스프라이트 로드됐으면 그걸로 — 해시로 종류 고정, 줄기 밑면을 (x,y)에 앵커, h로 스케일
    // ★★[T148-B] **종이 먼저다.** 표가 왔고 그 나무가 종을 들고 있으면 그 종의 판을 쓴다.
    //   표가 아직 안 왔거나 `sp` 가 없으면 아래 종전 길(열두 장 해시)로 그대로 떨어진다 — 되돌림 동형.
    if (_treeSpritesLoaded > 0 || TREE_SPECIES.ok) {
      const _img = _speciesImg(sp, hsh, fruitNow) || TREE_SPRITES[(hsh * TREE_SPRITES.length) | 0];
      if (_img && _img.complete && _img.naturalHeight) {
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        ctx.beginPath(); ctx.ellipse(x, y, r * 1.5, r * 0.5, 0, 0, Math.PI * 2); ctx.fill();
        const _dh = h * TREE_SPRITE_SCALE;
        const _dw = _dh * (_img.naturalWidth / _img.naturalHeight);
        ctx.drawImage(_img, x - _dw / 2, y - _dh, _dw, _dh);
        if (_pkOver) {   // ★[T1658] 열매만 투명 판 — 잎 판 상자와 중심이 같고 같은 배율(후처리가 그렇게 잘랐다)
          const _o = _sprite(_pkOver);
          if (_o.complete && _o.naturalHeight) { const _oh = _dh * (_o.naturalHeight / _img.naturalHeight), _ow = _oh * (_o.naturalWidth / _o.naturalHeight); ctx.drawImage(_o, x - _ow / 2, y - _dh / 2 - _oh / 2, _ow, _oh); }
        }
        _snowOver(ctx, _img, x - _dw / 2, y - _dh, _dw, _dh, _snowCover(seedX != null ? seedX : x, seedY != null ? seedY : y), 'cap', 'tree', seedX != null ? seedX : x, seedY != null ? seedY : y);   // ★[T1630] 수관 · 빈 가지 윗면 눈(먼 나무 띠도 이 함수)
        _treeDraw.n++; _treeDraw.h = h; _treeDraw.px = _dh; _treeDraw.aspect = _img.naturalWidth / _img.naturalHeight;
        return;
      }
    }
    // 1) 지면 그림자 — 부드럽게
    ctx.fillStyle = 'rgba(0,0,0,0.20)';
    ctx.beginPath();
    ctx.ellipse(x, y + r * 0.35, r * 1.5, r * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // 2) 줄기 — 아래가 넓은 테이퍼 + 나무마다 살짝 다른 기울기
    const trunkH = h * 0.55;
    const baseW = Math.max(3.5, r * 0.5);
    const topW = Math.max(2.2, r * 0.3);
    const tX = x + (hsh - 0.5) * r * 0.3, tY = y - trunkH;
    ctx.fillStyle = '#5b3d23';
    ctx.beginPath();
    ctx.moveTo(x - baseW / 2, y);
    ctx.lineTo(x + baseW / 2, y);
    ctx.lineTo(tX + topW / 2, tY);
    ctx.lineTo(tX - topW / 2, tY);
    ctx.closePath(); ctx.fill();
    // 줄기 그늘(오른쪽 절반)
    ctx.fillStyle = '#422c17';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + baseW / 2, y);
    ctx.lineTo(tX + topW / 2, tY);
    ctx.lineTo(tX, tY);
    ctx.closePath(); ctx.fill();
    // 3) 캐노피 — 여러 잎뭉치(유기적). 2톤 + 나무별 색 변주
    const pal = _TREE_GREENS[(hsh * _TREE_GREENS.length) | 0];
    const canopyR = r * 1.5;
    const ccx = tX, ccy = tY - canopyR * 0.5;
    // base(어두운 톤) — 모든 뭉치 한 번에 fill (같은 색이라 겹쳐도 매끈하게 합쳐짐)
    ctx.fillStyle = pal[0];
    ctx.beginPath();
    for (let i = 0; i < _CANOPY_BLOBS.length; i++) {
      const b = _CANOPY_BLOBS[i];
      const bx = ccx + b[0] * canopyR, by = ccy + b[1] * canopyR, br = b[2] * canopyR;
      ctx.moveTo(bx + br, by); ctx.arc(bx, by, br, 0, Math.PI * 2);
    }
    ctx.fill();
    // highlight(밝은 톤) — 위쪽 뭉치만 살짝 위/왼쪽으로 (햇빛)
    ctx.fillStyle = pal[1];
    ctx.beginPath();
    for (let i = 0; i < _CANOPY_BLOBS.length; i++) {
      const b = _CANOPY_BLOBS[i];
      if (b[1] > -0.1) continue;
      const bx = ccx + b[0] * canopyR - canopyR * 0.1, by = ccy + b[1] * canopyR - canopyR * 0.14, br = b[2] * canopyR * 0.8;
      ctx.moveTo(bx + br, by); ctx.arc(bx, by, br, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  // ★★[T1126 2026-11-04 · ★재민 11-03 판정 ⓐ] 바위가 작아지다 사라진다 — 남은 hp 비율로 그림을 줄인다(새 그림 0 · 축소 렌더).
  //   단계 셋(카드 "둘 ~ 셋") — 남은 몸 = ⅓ · ⅔ · 온전(hp 비율을 올림) · hp 한 점 = 돌 하나 = 같은 부피라서 남은 부피 비율 → 길이 = 세제곱근.
  //   켬은 welcome `uiCfg.rockYield`(서버 손잡이 `T1126_ROCK_YIELD`) 가 있을 때만 — 없으면 1(끔 = 종전 그림 그대로). hp · maxHp 는 이미 받는다(`resource_update`).
  function rockShrinkK(r) {
    if (!(typeof uiCfg !== 'undefined' && uiCfg && uiCfg.rockYield) || !r || !(r.maxHp > 0) || !(r.hp > 0) || r.hp >= r.maxHp) return 1;
    return Math.cbrt(Math.ceil(3 * r.hp / r.maxHp) / 3);
  }
  function drawRockIso(x, y, seedX, seedY, k) {   // ★[T1126] k = 남은 몸 배율(`rockShrinkK` · 없으면 1 = 종전 그림)
    if (drawNatureSprite('rock', x, y, seedX, seedY, null, k)) return;   // ★에셋 3차: 스프라이트 우선(로드 전 절차 폴백)
    const kz = (k > 0 && k < 1) ? k : 1;   // ★[T1126] 폴백 그림도 같은 배율(바닥 앵커 그대로)
    if (kz !== 1) { ctx.save(); ctx.translate(x, y); ctx.scale(kz, kz); ctx.translate(-x, -y); }
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(x, y + 3, 11, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 10, y + 2);
    ctx.lineTo(x - 6, y - 6);
    ctx.lineTo(x + 3, y - 8);
    ctx.lineTo(x + 10, y - 2);
    ctx.lineTo(x + 8, y + 5);
    ctx.lineTo(x - 4, y + 6);
    ctx.closePath();
    ctx.fillStyle = '#8a8a8a'; ctx.fill();
    ctx.strokeStyle = '#555'; ctx.lineWidth = 1; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 5); ctx.lineTo(x + 2, y - 7); ctx.lineTo(x + 0, y - 3);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fill();
    if (kz !== 1) ctx.restore();
  }

  function drawBerryBushIso(x, y, seedX, seedY) {
    if (drawNatureSprite('bush', x, y, seedX, seedY)) return;   // ★에셋 3차
    // 낮은 덤불 + 빨간 베리들
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(x, y + 4, 10, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2a4a20';
    ctx.beginPath(); ctx.ellipse(x, y - 2, 9, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1a3a10'; ctx.lineWidth = 1; ctx.stroke();
    // 베리들
    ctx.fillStyle = '#c83a3a';
    ctx.beginPath(); ctx.arc(x - 3, y - 1, 1.5, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 2, y - 3, 1.5, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 4, y + 1, 1.5, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(x - 1, y + 2, 1.5, 0, Math.PI*2); ctx.fill();
  }

  // ★★[T2210] 야생 군락 셋(버섯밭 · 나물밭 · 벌통) — 덤불과 같은 길(`drawNatureSprite` · 위치 해시 · 바닥 앵커 · 그림자).
  //   그림이 아직 안 실렸으면 작은 표지 하나(덤불 폴백과 같은 꼴) — 빈 땅으로 보이지 않게.
  const _T2210_FALL = { mushroom: ['#7a5a3a', '#d8c8a8'], greens: ['#3a6a2a', '#8ac060'], hive: ['#8a6a2a', '#e0b040'] };
  function drawGroveIso(cls, x, y, seedX, seedY) {
    if (drawNatureSprite(cls, x, y, seedX, seedY)) return;
    const c = _T2210_FALL[cls] || ['#555', '#aaa'];
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(x, y + 3, 9, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = c[0]; ctx.beginPath(); ctx.ellipse(x, y - 4, 7, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = c[1]; ctx.beginPath(); ctx.ellipse(x, y - 7, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
  }

  function drawWaterPoolIso(x, y) {
    // 푸른 다이아 (반짝이는 작은 연못)
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(x, y + 3, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, y - 6); ctx.lineTo(x + 14, y);
    ctx.lineTo(x, y + 6); ctx.lineTo(x - 14, y); ctx.closePath();
    ctx.fillStyle = '#2a6aa8'; ctx.fill();
    ctx.strokeStyle = '#1a4a78'; ctx.lineWidth = 1; ctx.stroke();
    // 반짝이
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath(); ctx.ellipse(x - 4, y - 1, 3, 1, 0, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 5, y + 2, 2, 0.8, 0, 0, Math.PI*2); ctx.fill();
  }

  // Phase 14.3 — 약초 (herb): 작은 녹색 꽃 무더기
  function drawHerbIso(x, y, seedX, seedY) {
    if (drawNatureSprite('herb', x, y, seedX, seedY, 1.25)) return;   // ★에셋 3차(약초는 작게)
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath(); ctx.ellipse(x, y + 2, 8, 3, 0, 0, Math.PI*2); ctx.fill();
    // 줄기 3개
    ctx.strokeStyle = '#3a7a3a'; ctx.lineWidth = 1.5;
    for (const [ox, oy] of [[-4, 0], [0, -2], [4, 0]]) {
      ctx.beginPath(); ctx.moveTo(x + ox, y); ctx.lineTo(x + ox, y - 10 + oy); ctx.stroke();
    }
    // 잎/꽃
    ctx.fillStyle = '#7ac86a';
    for (const [ox, oy] of [[-4, -10], [0, -12], [4, -10]]) {
      ctx.beginPath(); ctx.arc(x + ox, y + oy, 2.5, 0, Math.PI*2); ctx.fill();
    }
    // 노란 꽃 점
    ctx.fillStyle = '#e8d048';
    for (const [ox, oy] of [[-4, -10], [4, -10]]) {
      ctx.beginPath(); ctx.arc(x + ox, y + oy, 1, 0, Math.PI*2); ctx.fill();
    }
  }

  // Phase 14.3 — 광물 (ore): 회색 바위 + 빛나는 금속 결정
  function drawOreIso(x, y, seedX, seedY) {
    if (drawNatureSprite('ore', x, y, seedX, seedY)) return;   // ★에셋 3차
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(x, y + 5, 13, 5, 0, 0, Math.PI*2); ctx.fill();
    // 바위 본체
    ctx.beginPath();
    ctx.moveTo(x - 12, y); ctx.lineTo(x, y - 14);
    ctx.lineTo(x + 12, y - 2); ctx.lineTo(x + 8, y + 6);
    ctx.lineTo(x - 8, y + 6); ctx.closePath();
    ctx.fillStyle = '#5a5a6a'; ctx.fill();
    ctx.strokeStyle = '#2a2a3a'; ctx.lineWidth = 1; ctx.stroke();
    // 금속 결정 (반짝)
    ctx.fillStyle = '#c8a838';
    ctx.beginPath();
    ctx.moveTo(x - 3, y - 4); ctx.lineTo(x, y - 9);
    ctx.lineTo(x + 3, y - 4); ctx.lineTo(x, y - 1); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8a7820'; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,200,0.6)';
    ctx.beginPath(); ctx.arc(x, y - 6, 1.5, 0, Math.PI*2); ctx.fill();
  }

  // ★운철(隕鐵) 낙하지 — 광맥 노두와 헷갈리면 안 된다. 그을린 웅덩이(충돌 흔적) 위에
  //   **금속 광택이 도는 검은 덩어리**. 광맥의 노란 결정(구리·금)과 달리 은백색으로 번쩍인다.
  function drawMeteoriteIso(x, y, seedX, seedY) {
    ctx.save();
    // 충돌 그을음(둘레)
    ctx.fillStyle = 'rgba(30,24,20,0.45)';
    ctx.beginPath(); ctx.ellipse(x, y + 6, 20, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath(); ctx.ellipse(x, y + 5, 11, 5, 0, 0, Math.PI * 2); ctx.fill();
    // 덩어리 본체 — 모난 다면체
    ctx.beginPath();
    ctx.moveTo(x - 10, y + 2); ctx.lineTo(x - 7, y - 9); ctx.lineTo(x + 2, y - 12);
    ctx.lineTo(x + 10, y - 5); ctx.lineTo(x + 7, y + 4); ctx.closePath();
    ctx.fillStyle = '#3a3630'; ctx.fill();
    ctx.strokeStyle = '#17140f'; ctx.lineWidth = 1.1; ctx.stroke();
    // 파단면의 금속 광택(비트만슈테텐 무늬 암시)
    ctx.strokeStyle = 'rgba(210,215,225,0.85)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x - 5, y - 2); ctx.lineTo(x + 4, y - 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 3, y - 7); ctx.lineTo(x + 5, y - 3); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(x + 1, y - 6, 1.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // ═══ ★[T13 2026-09-02] NPC 소체 시트 — 직업 표식 ═══════════════════════════
  //   ★왜 이 파일인가: 사람을 그리는 함수(`drawCharSprite`)는 `41-h-char.js` 에 있고 그 파일은
  //     온보딩 v2 와 병행 중이라 **함수 신설 금지**다. 그래서 표(직업 → 레이어)를 여기 두고
  //     그쪽은 **한 줄로 불러 쓴다**. 조각 실행 순서가 40 → 41 이라 41 에서 이 이름이 보인다.
  //
  //   ★표식은 **옷 색이 아니라 손에 든 것**이다. 고증 캐논(`인계/R2` 3-n)이
  //     *"서민 복장 = 물들이지 않은 삼베(화려함 금지)"* 를 못 박았으므로 직업을 옷 색으로 가르면
  //     그 캐논을 어긴다. 연장 실루엣은 54px 에서도 읽힌다(3-q ④ 가 배운 것: 얼굴은 안 보여도
  //     실루엣은 보인다).
  //
  //   ★자산이 안 느는 쪽부터 썼다: `tool_axe`·`tool_rod` 는 **이미 있던 시트**다(추가 0).
  //     새로 구운 것은 `tool_hoe`(괭이)·`tool_hammer`(망치) 둘뿐이고, 둘 다 몸만 홀드아웃하는
  //     기존 도구 문법 그대로라 **시트가 곱으로 늘지 않는다**(레이어는 가산이다 — 3-q ③).
  //
  //   ⚠여기 없는 직업은 **맨손 + 삼베**다(주민 기본). 표식이 없는 것이 결함이 아니라 기본이다.
  //   ⚠촌장은 이 표에 없다 — **촌장 NPC 개체가 지금 세계에 없기 때문이다**(§0 실측: 촌장 말풍선은
  //     마을 앵커가 낸다 · `villageAnchorPx`). 온보딩 v2 가 앵커 NPC 를 지정하면 여기 한 줄이면 된다.
  //   ★표는 **실측한 직업 분포**로 골랐다(51마을 800일 · 인구 6,280 · `LAB_DUMP` 의 `counts` 합산).
  //     고르지 않은 직업이 아니라 **적게 사는 직업**이 표식이 없는 것이다:
  //       farmer 25.9% · forager 20.4% · fisher 14.5% · hunter 14.0% · lumberjack 10.9% ·
  //       mason 5.0% · cook 3.8% · warrior 2.2% · tailor 1.4% · miner 0.8% · smith 0.7% · armorsmith 0.4%
  //     ⇒ 아래 표가 덮는 인구 = **94.0%**. 나머지 6%(cook·tailor·miner)는 맨손이다.
  //     ⚠분포를 눈대중하지 않았다 — 첫 판에서 "농부가 제일 많겠지"로 짰다가 하네스가 들어간 마을에
  //       hunter·mason·forager 밖에 없어 판정이 빈손으로 돌아왔다. 그래서 세고 다시 짰다.
  const NPC_JOB_TOOL = {
    farmer: 'tool_hoe',            // 🌾 25.9% — 괭이(신규)
    forager: 'tool_basket',        // 🧺 20.4% — 채반(신규). 유일하게 가로로 넓어 다른 넷과 안 헷갈린다
    fisher: 'tool_rod',            // 🎣 14.5% — 기존 시트 재사용(추가 0)
    hunter: 'tool_spear',          // 🏹 14.0% — 창(신규). 활은 이 조형 문법으로 못 만든다(아래 .py 주석)
    lumberjack: 'tool_axe',        // 🪓 10.9% — 기존 시트 재사용(추가 0)
    mason: 'tool_hammer',          //  ⛏  5.0% — 석공의 망치(대장장이와 같은 시트를 쓴다)
    warrior: 'tool_spear',         // 💂  2.2% — 창을 나눠 쓴다
    smith: 'tool_hammer',          // 🔨  0.7%
    weaponsmith: 'tool_hammer',    // ⚔️
    armorsmith: 'tool_hammer',     // 🛡️
  };
  // ★★[T134 2026-09-06] **사람의 도구도 표로 고른다** — 종전엔 정규식 한 줄이었다:
  //     `/rod|fish|낚/i.test(t) ? 'tool_rod' : 'tool_axe'`
  //   §0-ⓒ 실측이 그 줄을 뒤집었다. 사람이 실제로 들 수 있는 `tool` 문자열은 열이고
  //   (`axe·pickaxe·sword·saw·hammer·crude_axe·crude_pick·crude_blade` + 장비 슬롯 `tool·weapon`),
  //   **그중 아무것도 `rod|fish|낚` 에 안 걸린다** — 낚싯대라는 품목이 이 게임에 없기 때문이다.
  //   ⇒ 실루엣 둘이라던 것이 실은 **하나**였다. 곡괭이도 망치도 검도 전부 도끼로 그려지고 있었다.
  //   ★시트에는 `tool_*` 이 **여섯** 구워져 있다(메타 확인 · 굽기 0). 그 여섯으로 표를 만든다.
  //   ⚠**없는 것을 지어내지 않는다**: 톱·검은 시트에 없으므로 종전 그대로 도끼 자리에 둔다.
  //     곡괭이 → 괭이는 **판단**이다(둘 다 긴 자루 + 가로 날 · 26px 에서 같은 실루엣이고,
  //     도끼로 그리는 것보다 참말이다). 되돌리려면 이 표에서 두 줄을 지우면 된다.
  const PLAYER_TOOL_LAYER = {
    axe: 'tool_axe', crude_axe: 'tool_axe',
    pickaxe: 'tool_hoe', crude_pick: 'tool_hoe',   // 곡괭이 ≈ 괭이 실루엣(판단 · 보고 §0-ⓒ)
    hammer: 'tool_hammer',                          // ★새로 산다 — 종전엔 도끼로 그려졌다
    hoe: 'tool_hoe', spear: 'tool_spear', basket: 'tool_basket', rod: 'tool_rod',   // 품목이 생기면 그날 맞는다
  };
  //   ★표에 없으면 도끼다 — 종전 기본값 그대로다(톱·검·`tool`·`weapon` 이 여기 온다).
  const PLAYER_TOOL_FALLBACK = 'tool_axe';

  // ★★[T125 2026-09-05] 여기 있던 `npcCharLayers` 는 **지웠다**(사본 −1). 그 함수가 옷을
  //   `clothes_hemp` 로 **못 박고** 있었고, 그래서 마을 곳간에 갖옷이 쌓여도 화면은 전부 삼베였다.
  //   이제 층 목록은 사람·주민 한 함수(`42-r2-char.js charLayersFor`)가 만들고, 이 표는
  //   그 함수가 **직업 소품**을 고를 때 읽는다(표는 여기 남는다 — 소품은 R2 의 것이다).
  //   ⚠표를 `window` 에 올리지 않는다 — 그건 **최상위 실행문**이고 조각 규약상 `99-main.js` 에만
  //     허용된다(`test-client-globals ③` 이 잡는다 · 실제로 잡혔다). 하네스는 이 표를 베끼지 말고
  //     ⓐ 소스에서 정규식으로 읽거나 ⓑ `window.__charDbg[pid].layers`(이미 있는 진단 훅)를 봐라.
