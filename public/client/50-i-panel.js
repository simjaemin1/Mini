// ★★[T38 2026-09-01] 아이콘이 없을 때 **키를 그대로 찍지 않는다.**
//   `itemIconHtml(k, 18, k)` 의 셋째 인자는 "아이콘이 없으면 대신 이걸 찍어라"인데
//   거기에 키를 넣어 둔 자리가 이 파일에 12곳, `51-s-side.js` 에 2곳 있었다.
//   ⇒ 자염처럼 아이콘이 아직 없는 새 품목이 들어온 날 화면에 `brine` 이 떴다(실측: e2e-salt).
//   이름표 정본은 서버다(`ITEM_LABEL_SERVER` + `itemlabel.js`). 클라에는 표가 없다(T61).
// ★★[T55 2026-09-02 · T61 2026-09-03] **정본 하나 → 키.** 사본은 없다(T61 이 지웠다).
//   `ITEM_LABEL_SRV` 는 `welcome.itemLabels` 다. 화면에 이름을 찍는 자리는 전부 이 함수를 통과한다
//   (자리마다 `|| k` 를 쓰면 새 품목이 올 때마다 자리 수만큼 빠뜨린다 — T38·자염·갯벌이 그 셋이다).
function itemKo(k) {
  return (typeof ITEM_LABEL_SRV !== 'undefined' && ITEM_LABEL_SRV && ITEM_LABEL_SRV[k]) || k;
}
// @@split:50-i-panel — I 인벤 — 주조·요리·패널
  // ══ 주조(鑄造): 금속 여러 개를 배합해 녹인다 [재민 확정] ══════════════════
  // "금속 3개까지 합금을 자유롭게. 그거에 따른 성질을 화학적으로 잘 반영. 값에 따라 연속적으로."
  // 여기(클라)는 **슬라이더와 그림만** 담당한다. 경도·인성·융점·주조성은 서버가 낸다.
  const CAST_KO = { copper: '구리', tin: '주석', lead: '납', silver: '은', gold: '금', zinc: '아연', iron: '철', nickel: '니켈' };
  function castKindsList() { return (equipmentMeta && equipmentMeta.castKinds) || []; }
  function castMaxKinds() { return (equipmentMeta && equipmentMeta.castMaxKinds) || 3; }
  function ensureCastMix(type) {
    if (!castMix[type]) castMix[type] = {};
    const m = castMix[type];
    for (const k in m) if (!(m[k] > 0)) delete m[k];
    if (!Object.keys(m).length) {   // 기본값 = 표준 청동. 구리가 없으면 가진 금속 아무거나.
      const kinds = castKindsList();
      if (kinds.includes('copper') && (inventory.copper || 0) > 0) {
        m.copper = 88; if (kinds.includes('tin') && (inventory.tin || 0) > 0) m.tin = 12;
      } else { const f = kinds.find(k => (inventory[k] || 0) > 0); if (f) m[f] = 100; }
    }
    return m;
  }
  function castPct(type) {
    const m = castMix[type] || {}; let tot = 0;
    for (const k in m) tot += m[k];
    const out = {}; for (const k in m) out[k] = tot > 0 ? m[k] / tot : 0;
    return out;
  }
  let _castTimer = {};
  function requestCastPreview(type) {
    clearTimeout(_castTimer[type]);
    _castTimer[type] = setTimeout(() => {
      const m = castMix[type]; if (!m || !Object.keys(m).length) return;
      sendPrimary({ type: 'cast_preview', itemType: type, mix: m });
    }, 90);   // 슬라이더 드래그 중 폭주 방지
  }
  // 서버 응답을 읽어 **그 줄만** 다시 그린다(패널 전체를 다시 그리면 드래그 중인 슬라이더가 튄다).
  function paintCastReadout(type) {
    const pv = castPv[type];
    const pct = castPct(type);
    for (const k in pct) {
      const el = document.getElementById('castPct-' + type + '-' + k);
      if (el) el.textContent = Math.round(pct[k] * 100) + '%';
    }
    const box = document.getElementById('castRead-' + type);
    if (!box) return;
    if (!pv) { box.innerHTML = '<span style="color:var(--dim-2)">계산 중…</span>'; return; }
    if (pv.err) { box.innerHTML = '<span style="color:var(--hp)">' + pv.err + '</span>'; return; }
    const p = pv.props || {};
    const gCol = pv.grade >= 1 ? 'var(--stam)' : (pv.grade >= 0.7 ? 'var(--accent)' : 'var(--hp)');
    const warn = [];
    if (p.brittle > 0.02) warn.push('잘 부러짐');
    if (p.split > 0.02) warn.push('층이 갈림');
    if (p.mp > 1150) warn.push('노가 못 녹임');
    const useTxt = Object.entries(pv.use || {}).map(([k, v]) => (CAST_KO[k] || k) + ' ' + v).join(' · ');
    box.innerHTML =
      '<b style="color:' + gCol + '">등급 ' + (pv.grade == null ? '?' : pv.grade.toFixed(2)) + '</b>'
      + ' · <b style="color:var(--thirst)">' + (pv.attr != null ? pv.attr : '?') + '</b>'
      + (pv.dura != null ? ' · 내구 ' + pv.dura : '')
      + '<div style="color:var(--dim);font-size:10px;margin-top:2px">경도 ' + (p.hardness != null ? p.hardness : '?')
      + ' · 인성 ' + (p.tough != null ? p.tough.toFixed(2) : '?')
      + ' · 융점 ' + (p.mp != null ? p.mp + '℃' : '?')
      + ' · 주조성 ' + (p.cast != null ? p.cast.toFixed(2) : '?') + '</div>'
      + '<div style="color:var(--stam);font-size:10px">소모 ' + useTxt + '</div>'
      + (warn.length ? '<div style="color:var(--hp);font-size:10px">' + warn.join(' · ') + '</div>' : '')
      + (pv.lack ? '<div style="color:var(--hp);font-size:10px">재료 부족: ' + (CAST_KO[pv.lack] || pv.lack) + '</div>' : '');
  }
  function castBlockHtml(type, rc) {
    if (!rc.cast || !castKindsList().length) return '';
    const on = !!castOn[type];
    const btn = '<button data-castoggle="' + type + '" style="margin-top:4px;padding:1px 6px;font-size:11px;border-radius: 0;cursor:pointer;border:1px solid '
      + (on ? 'var(--accent)' : 'var(--line)') + ';background:' + (on ? 'var(--inset)' : 'var(--head)') + ';color:var(--fg-strong)">주조 배합' + (on ? ' ' : ' ') + '</button>';
    if (!on) return btn;
    const m = ensureCastMix(type), pct = castPct(type);
    const nSel = Object.keys(m).length;
    const chips = castKindsList().map(k => {
      const have = inventory[k] || 0, sel = m[k] > 0;
      const dis = (!sel && (have <= 0 || nSel >= castMaxKinds()));
      const st = 'margin:2px 3px 0 0;padding:1px 6px;border-radius: 0;font-size:11px;cursor:pointer;border:1px solid '
        + (sel ? 'var(--accent)' : 'var(--line)') + ';background:' + (sel ? 'var(--inset)' : 'var(--head)') + ';color:' + (have > 0 ? 'var(--fg-strong)' : 'var(--line-2)');
      return '<button data-castmetal="' + k + '" data-casttype="' + type + '" ' + (dis ? 'disabled' : '')
        + ' style="' + st + '" title="' + (CAST_KO[k] || k) + ' 보유 ' + (+have).toFixed(2) + '">'
        + (CAST_KO[k] || k) + (have > 0 ? ' ' + (+have).toFixed(1) : '') + '</button>';
    }).join('');
    const sliders = Object.keys(m).map(k =>
      '<div style="display:flex;align-items:center;gap:5px;margin-top:3px">'
      + '<span style="width:28px;font-size:11px;color:var(--dim)">' + (CAST_KO[k] || k) + '</span>'
      + '<input type="range" min="0" max="100" value="' + m[k] + '" data-castslider="' + k + '" data-casttype="' + type + '" style="flex:1;height:14px">'
      + '<span id="castPct-' + type + '-' + k + '" style="width:34px;text-align:right;font-size:11px;color:var(--thirst)">' + Math.round(pct[k] * 100) + '%</span>'
      + '</div>').join('');
    return btn
      + '<div style="margin-top:4px;padding:5px 6px;border:1px solid var(--line);border-radius: 0;background:var(--pane-solid)">'
      + '<div style="font-size:10px;color:var(--dim-2);margin-bottom:2px">도가니 — 최대 ' + castMaxKinds() + '종. 이 시대의 노가 녹일 수 있는 금속만.</div>'
      + chips + sliders
      + '<div id="castRead-' + type + '" style="margin-top:5px;font-size:11px">계산 중…</div>'
      + '<button data-castcraft="' + type + '" style="margin-top:5px;width:100%">주조</button>'
      + '</div>';
  }
  // 장비 제작+보유목록 HTML(양쪽 크래프트 패널 공유). 미리보기 = 서버 공식과 동일.
  function equipmentSectionHtml() {
    if (!equipmentRecipes || !Object.keys(equipmentRecipes).length || !equipmentMeta) return '<div class="hint">장비 데이터 로딩 중…</div>';
    let html = '';
    for (const [type, rc] of Object.entries(equipmentRecipes)) {
      const lvl = equipSkillLevel(rc.skill);
      const owned = rc.accepts.filter(m => (inventory[m] || 0) > 0);
      let sel = craftEquipSel[type];
      if (!owned.includes(sel)) sel = owned[0] || rc.accepts[0];
      craftEquipSel[type] = sel;
      const pv = equipPreview(type, sel, lvl);
      // ★★[T12 지게 2026-09-01] **곁재료(`extra`)** — 늘 같이 드는 재료(지게의 밀삐).
      //   종전엔 주재료만 셌다 ⇒ 지게처럼 재료가 둘인 장비는 **버튼이 켜져 있는데 서버가 거절**한다.
      //   표는 서버가 보낸 그대로 읽는다(클라가 "무엇이 곁재료인가"를 적으면 그게 사본이다).
      const _extra = rc.extra || {};
      const canCraft = (inventory[sel] || 0) >= rc.qty + (_extra[sel] || 0)
        && Object.entries(_extra).every(([k, n]) => (inventory[k] || 0) >= n + (k === sel ? rc.qty : 0));
      const extraStr = Object.entries(_extra).map(([k, n]) => ` · ${itemIconHtml(k, 18, itemKo(k))} ${n}<span style="color:${(inventory[k] || 0) >= n ? 'var(--dim-2)' : 'var(--hp)'}"> (${Math.floor(inventory[k] || 0)})</span>`).join('');
      const matBtns = rc.accepts.map(m => {
        const has = (inventory[m] || 0), on = (m === sel);
        const st = 'margin:2px 3px 0 0;padding:1px 6px;border-radius: 0;font-size:11px;cursor:pointer;border:1px solid ' + (on ? 'var(--thirst)' : 'var(--line)') + ';background:' + (on ? 'var(--thirst)' : 'var(--head)') + ';color:' + (has > 0 ? 'var(--fg-strong)' : 'var(--line-2)');
        return `<button data-eqtype="${type}" data-eqmat="${m}" ${has > 0 ? '' : 'disabled'} style="${st}" title="${m} 보유 ${has}">${itemIconHtml(m, 18, itemKo(m))}${has ? ` ${has}` : ''}</button>`;
      }).join('');
      const pvStr = pv ? `<b style="color:var(--thirst)">${pv.attrLabel} ${pv.attr} · 내구 ${pv.dura}</b>` : '';
      html += `<div class="craft-recipe ${canCraft ? 'can-make' : 'cant-make'}">
        <div class="cr-icon">${itemPic(equipPicKey(type, sel), 22)}</div>
        <div class="cr-info">
          <div class="cr-name">${rc.label} <span style="color:var(--stam);font-weight:normal">${rc.skill} Lv${lvl}</span></div>
          <div class="cr-cost">${sel ? itemIconHtml(sel, 18, itemKo(sel)) : '?'} ×${rc.qty}${extraStr} ${pvStr}</div>
          <div style="margin-top:3px">${matBtns}</div>
          ${castBlockHtml(type, rc)}
        </div>
        <button data-eqcraft="${type}" ${canCraft ? '' : 'disabled'}>제작</button>
      </div>`;
    }
    if (equipment && equipment.length) {
      html += '<div class="hint" style="margin-top:10px;font-weight:bold">— 내 장비 —</div>';
      for (const inst of equipment) {
        const rc = equipmentRecipes[inst.type] || {};
        const slot = rc.slot || inst.type;
        const isEq = equipSlots[slot] === inst.id;
        const broken = inst.broken || inst.dura === 0;
        const durPct = (inst.durMax ? Math.round(100 * inst.dura / inst.durMax) : 100);
        const durCol = durPct > 50 ? 'var(--stam)' : (durPct > 20 ? 'var(--accent)' : 'var(--hp)');
        const attrParts = [];
        for (const a in (inst.attrs || {})) attrParts.push(`${(equipmentMeta.types[inst.type] && equipmentMeta.types[inst.type].attr) || a} ${inst.attrs[a]}`);
        const durBar = inst.durMax ? `<div style="height:4px;background:var(--inset);border-radius: 0;margin-top:3px;overflow:hidden"><div style="height:100%;width:${durPct}%;background:${durCol}"></div></div>` : '';
        const repairBtn = (inst.durMax && inst.dura < inst.durMax) ? `<button data-eqrepair="${inst.id}" style="margin-left:4px">수선</button>` : '';
        html += `<div class="craft-recipe ${isEq ? 'can-make' : ''}">
          <div class="cr-icon">${itemPic(equipPicKey(inst.type, inst.mat), 22)}</div>
          <div class="cr-info">
            <div class="cr-name">${rc.label || inst.type} ${broken ? '<span style="color:var(--hp)">파손</span>' : ''}<span style="color:var(--dim-2);font-weight:normal"> · Lv${inst.craftedSkill || 0} 제작</span></div>
            <div class="cr-cost">${attrParts.join(' · ')}${inst.dura != null ? ` · 내구 ${inst.dura}/${inst.durMax}` : ''}</div>
            ${durBar}
          </div>
          <button data-eqtoggle="${inst.id}" data-slot="${slot}" ${broken ? 'disabled' : ''}>${isEq ? '해제' : '장착'}</button>${repairBtn}
        </div>`;
      }
    }
    return html;
  }
  // 장비 섹션 버튼 핸들러(root 안에서). rerender = 재료 선택 후 다시 그릴 함수.
  function wireEquipmentHandlers(root, rerender) {
    root.querySelectorAll('[data-eqmat]').forEach(b => b.onclick = () => { craftEquipSel[b.dataset.eqtype] = b.dataset.eqmat; if (rerender) rerender(); });
    root.querySelectorAll('[data-eqcraft]').forEach(b => b.onclick = () => sendPrimary({ type: 'craft_equipment', itemType: b.dataset.eqcraft, material: craftEquipSel[b.dataset.eqcraft] }));
    // ── 주조 배합 ──
    root.querySelectorAll('[data-castoggle]').forEach(b => b.onclick = () => {
      const t = b.dataset.castoggle; castOn[t] = !castOn[t];
      if (castOn[t]) { ensureCastMix(t); requestCastPreview(t); }
      if (rerender) rerender();
    });
    root.querySelectorAll('[data-castmetal]').forEach(b => b.onclick = () => {
      const t = b.dataset.casttype, k = b.dataset.castmetal, m = ensureCastMix(t);
      if (m[k] > 0) { if (Object.keys(m).length > 1) delete m[k]; }
      else if (Object.keys(m).length < castMaxKinds()) m[k] = 10;
      requestCastPreview(t); if (rerender) rerender();
    });
    root.querySelectorAll('[data-castslider]').forEach(s => {
      s.oninput = () => {   // 패널을 다시 그리지 않는다 — 드래그 중이라 DOM 을 갈면 손이 놓친다
        const t = s.dataset.casttype, k = s.dataset.castslider, m = ensureCastMix(t);
        m[k] = Number(s.value);
        let tot = 0; for (const kk in m) tot += m[kk];
        if (!(tot > 0)) { m[k] = 1; }                      // 전부 0 은 금지(배합이 사라진다)
        const pct = castPct(t);
        for (const kk in pct) { const el = document.getElementById('castPct-' + t + '-' + kk); if (el) el.textContent = Math.round(pct[kk] * 100) + '%'; }
        requestCastPreview(t);
      };
    });
    root.querySelectorAll('[data-castcraft]').forEach(b => b.onclick = () => {
      const t = b.dataset.castcraft, m = castMix[t];
      if (m && Object.keys(m).length) sendPrimary({ type: 'craft_equipment', itemType: t, mix: m });
    });
    for (const t in castOn) if (castOn[t]) { paintCastReadout(t); requestCastPreview(t); }
    root.querySelectorAll('[data-eqtoggle]').forEach(b => b.onclick = () => {
      const id = b.dataset.eqtoggle, slot = b.dataset.slot;
      if (equipSlots[slot] === id) sendPrimary({ type: 'unequip_item', slot });
      else sendPrimary({ type: 'equip_item', id });
    });
    root.querySelectorAll('[data-eqrepair]').forEach(b => b.onclick = () => sendPrimary({ type: 'repair_equipment', id: b.dataset.eqrepair }));
  }
  // ★[T2359] 이 재료 표(cost)로 지금 요리하면 **상한 묶음**이 들어가나 — 서버(`_t705SpoiledShare`)와 같이 앞(오래된) 묶음부터 센다.
  //   단계는 서버가 준 로트 값(`Lots.viewAll` 의 `stage`)만 읽는다. 시든 재료는 익히면 독이 0 이라 여기 안 걸린다.
  function cookSpoiled(cost, lots) {
    if (!(typeof uiCfg !== 'undefined' && uiCfg && uiCfg.cookTox)) return false;
    if (uiCfg.grillLot && cookPick(cost, lots)) return false;   // ★[T2449] 성한 묶음을 골라 보낸다
    for (const [k, need] of Object.entries(cost || {})) {
      let left = +need || 0;
      for (const l of ((lots && lots[k]) || [])) {
        if (left <= 1e-9) break;
        if (l.stage === 'spoiled' && +l.n > 0) return true;
        left -= +l.n || 0;
      }
    }
    return false;
  }
  // ★[T2449] 앞 묶음이 상했고 뒤에 안 상한 묶음이 있으면 그 묶음(오래된 것부터) — 만들기 단추가 이것을 실어 보낸다(서버 `doCook` 의 `lotDay` · `lotK`). 앞이 성하거나 재료가 여럿이면 null = 종전 쪽지 그대로.
  function cookPick(cost, lots) {
    const ks = Object.keys(cost || {}), L = (ks.length === 1 && lots && lots[ks[0]]) || null;
    if (!(typeof uiCfg !== 'undefined' && uiCfg && uiCfg.grillLot) || !L || !L[0] || L[0].stage !== 'spoiled') return null;
    return L.find((l) => l && l.stage !== 'spoiled' && +l.n >= +cost[ks[0]]) || null;
  }
  function cookSend(id, cost) {
    const l = cookPick(cost, myLots), m = { type: 'cook', recipe: id };
    if (l) { m.lotDay = l.day; if (l.k != null) m.lotK = l.k; }
    sendPrimary(m);
  }
  function cookSpoiledHtml(cost) {
    if (typeof uiCfg !== 'undefined' && uiCfg && uiCfg.grillLot && cookPick(cost, myLots)) return '<div class="cook-pick" style="color:var(--dim-2);font-size:11px;margin-top:2px">상한 것은 두고 성한 것을 씁니다.</div>';
    return cookSpoiled(cost, myLots) ? '<div class="cook-stale" style="color:var(--hp);font-size:11px;margin-top:2px">상한 재료가 들어갑니다. 지은 요리를 먹으면 탈이 납니다.</div>' : '';
  }
  // 요리 인스턴스 목록(신선도·버프). 갓 지은 것 우선 — 식으면 신선도·효과↓.
  function dishesListHtml() {
    if (!dishes || !dishes.length) return '';
    let h = '<div class="hint" style="margin-top:10px;font-weight:bold">— 내 요리' + (dishes.some((d) => !d.stale) ? '(신선할 때 드십시오)' : '') + ' —</div>';
    for (const d of dishes) {
      const fresh = d.freshness;
      const fcol = fresh > 60 ? 'var(--stam)' : (fresh > 30 ? 'var(--accent)' : 'var(--hp)');
      h += `<div class="craft-recipe can-make">
        <div class="cr-icon"></div>
        <div class="cr-info">
          <div class="cr-name">${d.label} <span style="color:var(--dim-2);font-weight:normal">품질 ${Math.round((d.q || 0) * 100)}%</span></div>
          <div class="cr-cost">영양 ${d.nutrition} · 버프 ${Math.round((d.buff || 0) * 100)}% · ${d.stale ? '<span class="dish-stale" style="color:var(--hp);display:inline-block">상한 재료로 지음</span>' : `<span style="color:${fcol}">신선도 ${fresh}</span>`}</div>
        </div>
        <button data-eatdish="${d.id}">먹기</button>
      </div>`;
    }
    return h;
  }
  function wireDishHandlers(root) {
    root.querySelectorAll('[data-eatdish]').forEach(b => b.onclick = () => sendPrimary({ type: 'eat_dish', id: b.dataset.eatdish }));
  }
  // 마을 거래(구매=마을 품질 실체화·판매=용해). shopVillage = shop_info 응답.
  const TRADE_QKEY = { clothes: 'clothQ', weapon: 'weapQ', armor: 'weapQ', tool: 'toolQ' };
  function tradeSectionHtml() {
    const v = shopVillage;
    if (!v) return '<div class="hint" style="padding:12px">마을 광장 가까이에서 열면 마을 장인의 솜씨가 보입니다.<br>거래할 수 있는 거리 밖이면 비어 있으니 마을로 가까이 가십시오.</div>';
    let h = `<div class="hint" style="margin:6px 0;font-weight:bold">${v.name} <span style="color:var(--dim-2);font-weight:normal">· ${v.dist}px${v.pop != null ? ` · 인구 ${v.pop}` : ''}</span></div>`;
    if (equipmentRecipes && equipmentMeta) {
      for (const [type, rc] of Object.entries(equipmentRecipes)) {
        const vq = v[TRADE_QKEY[type]];
        const owned = rc.accepts.filter(m => (inventory[m] || 0) > 0);
        let sel = craftEquipSel[type];
        if (!owned.includes(sel)) sel = owned[0] || rc.accepts[0];
        craftEquipSel[type] = sel;
        const canBuy = (inventory[sel] || 0) >= rc.qty;
        const qStr = (vq != null) ? `마을품질 ${Math.round(vq * 100)}%` : '이 마을은 아직 안 만듦';
        const matBtns = rc.accepts.map(m => {
          const has = (inventory[m] || 0), on = (m === sel);
          const st = 'margin:2px 3px 0 0;padding:1px 6px;border-radius: 0;font-size:11px;cursor:pointer;border:1px solid ' + (on ? 'var(--thirst)' : 'var(--line)') + ';background:' + (on ? 'var(--thirst)' : 'var(--head)') + ';color:' + (has > 0 ? 'var(--fg-strong)' : 'var(--line-2)');
          return `<button data-eqtype="${type}" data-eqmat="${m}" ${has > 0 ? '' : 'disabled'} style="${st}">${itemIconHtml(m, 18, itemKo(m))}${has ? ` ${has}` : ''}</button>`;
        }).join('');
        h += `<div class="craft-recipe ${canBuy ? 'can-make' : 'cant-make'}">
          <div class="cr-icon">${itemPic(equipPicKey(type, sel), 22)}</div>
          <div class="cr-info">
            <div class="cr-name">${rc.label} <span style="color:var(--thirst);font-weight:normal">${qStr}</span></div>
            <div class="cr-cost">재료 ${sel ? itemIconHtml(sel, 18, itemKo(sel)) : '?'} ×${rc.qty} 지불</div>
            <div style="margin-top:3px">${matBtns}</div>
          </div>
          <button data-buy="${type}" ${canBuy && vq != null ? '' : 'disabled'}>구매</button>
        </div>`;
      }
    }
    if (equipment && equipment.length) {
      h += '<div class="hint" style="margin-top:10px;font-weight:bold">— 판매 —</div>';
      for (const inst of equipment) {
        const rc = equipmentRecipes[inst.type] || {};
        const refund = rc.qty ? Math.max(1, Math.floor(rc.qty / 2)) : 1;
        // ★철기는 **위세품**으로 넘길 수 있다(재민 확정 2026-08-02b) — 성능이 아니라 처음 보는
        //   물건이라 값이 선다. 청동기 마을엔 철기가 없다. 주괴·정광은 해당 없음(완성품만).
        const _fe = (() => {
          if (inst.mat === 'iron' || inst.mat === 'meteoric_iron') return true;
          if (inst.mix) { let t = 0, f = 0; for (const k in inst.mix) { t += inst.mix[k]; if (k === 'iron' || k === 'meteoric_iron') f += inst.mix[k]; } return t > 0 && f / t > 0.5; }
          return false;
        })();
        h += `<div class="craft-recipe">
          <div class="cr-icon">${itemPic(equipPicKey(inst.type, inst.mat), 22)}</div>
          <div class="cr-info"><div class="cr-name">${rc.label || inst.type} <span style="color:var(--dim-2);font-weight:normal">Lv${inst.craftedSkill || 0}</span>${_fe ? ' <span style="color:var(--accent-hi)">철기</span>' : ''}</div>
          <div class="cr-cost">용해 ${inst.mat ? itemIconHtml(inst.mat, 18, itemKo(inst.mat)) : '재료'} ×${refund} 회수${_fe ? ' &nbsp;/&nbsp; <span style="color:var(--accent-hi)">위세품으로 넘기면 마을이 값을 쳐줍니다</span>' : ''}</div></div>
          <div style="display:flex;flex-direction:column;gap:3px">
            <button data-sell="${inst.id}">용해</button>
            ${_fe ? `<button data-relic="${inst.id}" style="background:var(--accent);border-color:var(--accent)">위세품 판매</button>` : ''}
          </div>
        </div>`;
      }
    }
    return h;
  }
  function wireTradeHandlers(root, rerender) {
    root.querySelectorAll('[data-eqmat]').forEach(b => b.onclick = () => { craftEquipSel[b.dataset.eqtype] = b.dataset.eqmat; if (rerender) rerender(); });
    root.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => sendPrimary({ type: 'craft_buy', itemType: b.dataset.buy, material: craftEquipSel[b.dataset.buy] }));
    root.querySelectorAll('[data-sell]').forEach(b => b.onclick = () => sendPrimary({ type: 'craft_sell', id: b.dataset.sell }));
    root.querySelectorAll('[data-relic]').forEach(b => b.onclick = () => sendPrimary({ type: 'sell_relic', id: b.dataset.relic }));   // 철제 위세품
  }
  function renderCraftPanel() {
    const list = document.getElementById('craftList');
    if (!list) return;
    list.innerHTML = '';
    // ★★[T66 2차] 도구도 **아이템**이다 ⇒ 어디서나 같은 그림(`itemPic`)이고, 없으면 점선 칸이다
    //   (재민 확정 4·5). 1차 판은 여기에 아이콘 **이름**을 글자로 찍고 있었다 — `axe 도끼`.
    const eqEl = document.getElementById('equippedNow');
    if (eqEl) {
      eqEl.innerHTML = equipped
        ? itemPic(equipped, 14) + ' ' + (TOOL_LABELS[equipped] || equipped)
        : '없음';
    }
    for (const [name, r] of Object.entries(recipes)) {
      const have = hasToolAlive(name) ? 1 : 0;
      const canCraft = !hasToolAlive(name) && (inventory.wood || 0) >= r.wood && (inventory.stone || 0) >= r.stone;
      const isEq = equipped === name;
      const row = document.createElement('div');
      row.className = 'craft-row' + (isEq ? ' eq' : '');
      row.innerHTML = `
        <div class="craft-icon">${itemPic(name, 26)}</div>
        <div class="craft-info">
          <div class="craft-name">${r.label} <span class="craft-have">×${have}</span></div>
          <div class="craft-cost">${r.wood} · ${r.stone}</div>
        </div>
        <button class="craft-btn" data-craft="${name}" ${canCraft ? '' : 'disabled'}>제작</button>
        <button class="equip-btn" data-equip="${name}" ${have > 0 ? '' : 'disabled'}>${isEq ? '해제' : '장착'}</button>
      `;
      list.appendChild(row);
    }
    list.querySelectorAll('[data-craft]').forEach(b => b.onclick = () => sendPrimary({ type: 'craft', recipe: b.dataset.craft }));
    list.querySelectorAll('[data-equip]').forEach(b => b.onclick = () => {
      const t = b.dataset.equip;
      sendPrimary({ type: 'equip', tool: equipped === t ? null : t });
    });
    // 14.50: 아이템 가공 (plank — 통나무→판자, 톱 필요)
    if (itemRecipes && Object.keys(itemRecipes).length) {
      const hdr = document.createElement('div');
      hdr.className = 'hint';
      hdr.style.cssText = 'margin-top:12px;padding-top:8px;border-top:1px solid var(--inset);font-weight:bold';
      hdr.textContent = '— 아이템 가공 (목공) —';
      list.appendChild(hdr);
      for (const [name, ir] of Object.entries(itemRecipes)) {
        const hasTool = !ir.requiresTool || hasToolAlive(ir.requiresTool);
        const canCraft = hasTool && Object.entries(ir.from).every(([k, v]) => (inventory[k] || 0) >= v);
        const fromStr = Object.entries(ir.from).map(([k, v]) => `${itemIconHtml(k, 18, itemKo(k))} ${v}`).join(' · ');
        const toStr = Object.entries(ir.to).map(([k, v]) => `${itemIconHtml(k, 18, itemKo(k))} ×${v}`).join(' ');
        const toolStr = ir.requiresTool ? ` (${ir.requiresTool} 있어야 함)` : '';
        const row = document.createElement('div');
        row.className = 'craft-row';
        row.innerHTML = `
          <div class="craft-icon"></div>
          <div class="craft-info">
            <div class="craft-name">${ir.label}${toolStr}</div>
            <div class="craft-cost">${fromStr} ${toStr}</div>
          </div>
          <button class="craft-btn" data-craftitem="${name}" ${canCraft ? '' : 'disabled'}>가공</button>
        `;
        list.appendChild(row);
      }
      list.querySelectorAll('[data-craftitem]').forEach(b => b.onclick = () => sendPrimary({ type: 'craft_item', recipe: b.dataset.craftitem }));
    }
    // 14.51: 건축물 제작 (제작 → 인벤 → 건축 모드에서 배치)
    if (buildingRecipes && Object.keys(buildingRecipes).length) {
      const hdr = document.createElement('div');
      hdr.className = 'hint';
      hdr.style.cssText = 'margin-top:12px;padding-top:8px;border-top:1px solid var(--inset);font-weight:bold';
      hdr.textContent = '— 건축물 제작 (만들면 인벤 건축 모드에서 배치) —';
      list.appendChild(hdr);
      for (const [name, br] of Object.entries(buildingRecipes)) {
        const hasHammer = !br._needHammer && !br._useHammer || hasToolAlive('hammer');
        const cost = {};
        for (const [k, v] of Object.entries(br)) {
          if (k.startsWith('_') || k === 'label') continue;
          cost[k] = v;
        }
        const canCraft = hasHammer && Object.entries(cost).every(([k, v]) => (inventory[k] || 0) >= v);
        const costStr = Object.entries(cost).map(([k, v]) => `${itemIconHtml(k, 18, itemKo(k))} ${v}`).join(' · ');
        const hammerStr = br._needHammer ? ' ' : '';
        const have = inventory[name] || 0;
        const row = document.createElement('div');
        row.className = 'craft-row';
        row.innerHTML = `
          <div class="craft-icon">${itemIconHtml(name, 34, '')}</div>
          <div class="craft-info">
            <div class="craft-name">${br.label} <span class="craft-have">×${have}</span>${hammerStr}</div>
            <div class="craft-cost">${costStr || '-'}</div>
          </div>
          <button class="craft-btn" data-craftbuild="${name}" ${canCraft ? '' : 'disabled'}>제작</button>
        `;
        list.appendChild(row);
      }
      list.querySelectorAll('[data-craftbuild]').forEach(b => b.onclick = () => sendPrimary({ type: 'craft_building', recipe: b.dataset.craftbuild }));
    }
    // ── 플레이어 장비 제작 (숙련·재료로 품질↑ — "방한 62·내구 85" 미리보기) ──
    if (equipmentRecipes && Object.keys(equipmentRecipes).length && equipmentMeta) {
      const hdr = document.createElement('div');
      hdr.className = 'hint';
      hdr.style.cssText = 'margin-top:12px;padding-top:8px;border-top:1px solid var(--inset);font-weight:bold';
      hdr.textContent = '— 장비 제작 (숙련·재료로 품질) —';
      list.appendChild(hdr);
      const wrap = document.createElement('div');
      wrap.innerHTML = equipmentSectionHtml();
      list.appendChild(wrap);
      wireEquipmentHandlers(list, renderCraftPanel);
    }
  }
  function renderChestUi(id, data) {
    if (id !== openChestId) return;
    const wood = data?.wood || 0, stone = data?.stone || 0;
    document.getElementById('chestWood').textContent = wood;
    document.getElementById('chestStone').textContent = stone;
  }

  // === Cook 패널 ===
  let cookOpen = false;
  function toggleCookPanel() {
    cookOpen = !cookOpen;
    const panel = document.getElementById('cookPanel');
    if (!panel) return;
    panel.classList.toggle('hidden', !cookOpen);
    if (cookOpen) { escOpened('cook', () => cookOpen, toggleCookPanel); renderCookPanel(); }
  }
  function renderCookPanel() {
    const list = document.getElementById('cookList');
    if (!list) return;
    list.innerHTML = '';
    const entries = Object.entries(cookRecipes || {});
    if (entries.length === 0) {
      list.innerHTML = '<div class="hint">만들 수 있는 요리가 없습니다.</div>';
      return;
    }
    for (const [name, r] of entries) {
      if (r.forItem && !((inventory[r.forItem] || 0) > 0)) continue;   // ★[T2187] 구운 어종 줄은 그 물고기가 가방에 있을 때만
      //   ★[T2227] 요리 표에는 `produces` 를 안 적는 줄이 있다(갯벌 요리 `tidal.js` — `doCook` 이 안 읽음). 종전엔 그 줄에서 `Object.entries(undefined)` 가 던져
      //     다섯째 줄부터 창이 비었다(갯벌 · 짐승 고기 · 구운 어종 줄이 [R] 창에 안 뜸 — 모닥불 창은 뜸 · T2209 그림). 없는 칸은 빈 것으로 읽는다(서버 표 무변).
      const cost = r.cost || {}, prod = r.produces || {};
      const canCook = Object.entries(cost).every(([k, v]) => (inventory[k] || 0) >= v);
      const costStr = Object.entries(cost).map(([k, v]) => `${itemIconHtml(k, 18, itemKo(k))} ${v}`).join(' · ');
      const prodStr = Object.entries(prod).map(([k, v]) => `${itemIconHtml(k, 18, itemKo(k))} ×${v}`).join(' ');
      const row = document.createElement('div');
      row.className = 'craft-row';
      row.innerHTML = `
        <div class="craft-icon">${itemIconHtml(name, 34, '')}</div>
        <div class="craft-info">
          <div class="craft-name">${r.label} ${prodStr}</div>
          <div class="craft-cost">${costStr}</div>${cookSpoiledHtml(cost)}
        </div>
        <button class="craft-btn" data-cook="${name}" ${canCook ? '' : 'disabled'}>요리</button>
      `;
      list.appendChild(row);
    }
    list.querySelectorAll('[data-cook]').forEach(b => b.onclick = () => cookSend(b.dataset.cook, ((cookRecipes || {})[b.dataset.cook] || {}).cost));
    // 요리 인스턴스(신선도·버프) 목록
    if (dishes && dishes.length) {
      const dwrap = document.createElement('div');
      dwrap.innerHTML = dishesListHtml();
      list.appendChild(dwrap);
      wireDishHandlers(list);
    }
  }
  // 인벤토리 바뀌면 패널 열려있을 때 갱신
  function rerenderPanelsIfOpen() {
    if (craftOpen) renderCraftPanel();
    if (cookOpen) renderCookPanel();
  }

  // === Phase 14.41: 다운 / 부활 패널 ===
  function showDownPanel() {
    const panel = document.getElementById('downPanel');
    if (!panel) return;
    panel.classList.remove('hidden');
    renderDownPanel();
  }
  function hideDownPanel() {
    const panel = document.getElementById('downPanel');
    if (panel) panel.classList.add('hidden');
    myDownWakeAt = 0; myDownWakeName = null; myDownChosen = false;   // ★[T563] 다음 쓰러짐은 처음부터
  }
  // ★★[T563 2026-09-30 · 재민 실기] **누른 뒤 패널이 기다림을 말한다.**
  //   종전엔 누른 뒤에도 버튼이 그대로 살아 "자동 부활 없음 — 직접 선택해야 합니다" 를 띄웠다 —
  //   깨어남은 서버가 정한 초(T88: 기본 + 거리 ÷ 이속) 뒤인데 화면은 **아직 안 골랐다**고 말한 셈이라 사람은 또 눌렀다.
  //   ⇒ 누르면 버튼을 닫고, 서버의 `down_wake`(남은 ms · 자리 이름)가 오면 초를 센다. 규칙은 안 바꾼다(말만).
  //   ★[T759 2026-10-15] 머리의 그림 글자(모래시계 · U+23F3)를 걷었다 — 먹선 캐논(이모지 0). 같은 칸의 이웃 줄(쓰러졌다 … · 구조를 기다리는 중 …)이
  //     글자뿐이라 글자뿐으로 맞춘다. 말은 그대로(기다림은 글이 이미 말한다).
  function _downWaitText() {
    if (!myDownWakeAt) return myDownChosen ? '골랐습니다. 서버의 답을 기다립니다.' : '';
    const s = Math.max(0, Math.ceil((myDownWakeAt - performance.now()) / 1000));
    return `약 ${s}초 뒤 ${myDownWakeName || '고른 자리'}에서 깨어납니다. 기다리시면 됩니다. 다시 누를 필요는 없습니다.`;
  }
  function _renderDownWait() {
    const optBox = document.getElementById('downOptions');
    if (optBox) for (const b of optBox.querySelectorAll('button')) b.disabled = true;
    const st = document.getElementById('downStatusText');
    if (st) st.textContent = _downWaitText();
    const hint = document.getElementById('downRescueHint');
    if (hint) hint.style.display = 'none';            // 골랐으면 구조 창 초읽기는 더 뜻이 없다(기다리지 않기로 했다)
  }
  function downWake(msg) {
    myDownWakeAt = performance.now() + Math.max(0, Number(msg.wakeInMs) || 0);
    myDownWakeName = msg.name || (Number.isFinite(msg.x) ? `(${Math.round(msg.x)}, ${Math.round(msg.y)})` : null);
    myDownChosen = true;
    _renderDownWait();
  }
  function renderDownPanel() {
    const optBox = document.getElementById('downOptions');
    if (!optBox) return;
    optBox.innerHTML = '';
    const st0 = document.getElementById('downStatusText');
    if (st0) st0.textContent = '쓰러졌습니다. 구조를 기다리거나, 기다리지 않고 깨어날 자리를 고르십시오.';
    const _dc = document.getElementById('downCause');   // ★[T2118 ④] 까닭 한 줄 — 서버가 이미 보내는 `player_downed.source`
    if (_dc) { const _t = t2118DownCause(myDownSource); _dc.textContent = _t; _dc.style.display = _t ? '' : 'none'; }
    // ★[T563] 순서는 서버 사다리(T83 캐논) 그대로 — 길드 → 개인·임시 → 처음 고른 마을 → 귀향점 → 마을 쉼터.
    //   종전 표는 개인을 길드 앞에 세웠고 `start`·`shelter` 가 없어 날말("shelter")이 떴다.
    const KIND_ORDER = { guild: 0, personal: 1, temporary: 2, start: 3, home: 4, shelter: 5 };
    const KIND_LABEL = { guild: '마을 땅', personal: '개인', temporary: '임시', start: '처음 마을', home: '마을광장', shelter: '마을 쉼터' };
    const sorted = [...myRespawnOptions].sort((a, b) => (KIND_ORDER[a.kind] ?? 9) - (KIND_ORDER[b.kind] ?? 9));
    if (sorted.length === 0) {
      const none = document.createElement('div');
      none.className = 'down-opt-none';
      none.innerHTML = '깨어날 수 있는 자리가 없습니다.<br/>내 땅을 정하거나 마을에 드십시오.<br/><span style="font-size:10px;opacity:0.7">다른 사람이 R 키로 구해 줄 수 있습니다.</span>';
      optBox.appendChild(none);
    } else {
      for (const o of sorted) {
        const btn = document.createElement('button');
        btn.className = `down-opt ${o.kind}`;
        const kindLabel = KIND_LABEL[o.kind] || o.kind;
        btn.innerHTML = `<span class="kind-badge">${kindLabel}</span> ${o.vname ? o.vname + ' ' : ''}(${Math.round(o.x)}, ${Math.round(o.y)})에서 부활`;
        btn.onclick = () => {
          if (myDownChosen) return;                     // ★[T563] 한 번만 — 두 번째 누름은 서버도 무효지만 화면이 먼저 막는다
          myDownChosen = true;
          sendPrimary({ type: 'respawn_choice', kind: o.claimId });
          _renderDownWait();
        };
        optBox.appendChild(btn);
      }
    }
    // 첫 렌더 시 hint 초기화
    const hint = document.getElementById('downRescueHint');
    //   ★[T563] 글을 매번 새로 쓴다 — 만료 문구가 `innerHTML` 로 초읽기 칸(`downTimer`)을 지워, 두 번째 쓰러짐부터는 초읽기가 없었다.
    //     구조는 길드원만이 아니다(T43 — "다른 플레이어" 누구나).
    if (hint) { hint.classList.remove('expired'); hint.style.display = ''; hint.innerHTML = '구조를 기다리는 중입니다. 누구든 R 키로 업어 일으킬 수 있습니다. (남은 시간: <b id="downTimer"></b>초)'; }
    if (myDownChosen) _renderDownWait();
  }
  // 1초마다 타이머 업데이트 + 윈도우 만료 시 hint 회색
  setInterval(() => {
    if (!myIsDown) return;
    if (myDownChosen) _renderDownWait();               // ★[T563] 정해졌으면 남은 초를 센다
    const elapsedMs = performance.now() - myDownedAt;
    const remainMs = Math.max(0, myDownRescueWindowMs - elapsedMs);
    const sec = Math.ceil(remainMs / 1000);
    const tEl = document.getElementById('downTimer');
    const hint = document.getElementById('downRescueHint');
    if (remainMs > 0) {
      if (tEl) tEl.textContent = sec;
      if (hint) hint.classList.remove('expired');
    } else {
      if (hint) {
        hint.classList.add('expired');
        hint.innerHTML = '구할 수 있는 때가 지났습니다. 마을 안이면 쉼터로 옮겨지고, 들판이면 정신을 잃습니다.';
      }
    }
  }, 500);

  // === 길드 패널 ===
  let tribeOpen = false;
  function toggleTribePanel() {
    if (typeof togglePanel === 'function') return togglePanel('tribe'); // 14.16
    tribeOpen = !tribeOpen;
    const panel = document.getElementById('tribePanel');
    if (!panel) return;
    panel.classList.toggle('hidden', !tribeOpen);
    if (tribeOpen) renderTribePanel();
  }
  // ★★[T1494 · T1447 회부 11] 내 창 — 나를 미워하는 마을. 서버 `grudge_me`(손잡이 `T1447_PERSON_GRUDGE` 켬에서만 온다 · 끔 = 이 칸 없음 = 종전 판 그대로).
  //   서버가 **내가 알 수 있는 것**만 싣는다(그 마을 사람이 내 앞에서 본 일 · 가입 · 거래 거절 · 촌장 말 · 그 마을에 가 봄 · 소문이 닿음) — 클라 셈 0.
  //   한 줄: 마을 · 단계 말(강조색 하나) · 어떻게 알았나 · 언제 · 까닭 · 푸는 길.
  let myGrudge = null;
  function grudgeMeOnMessage(m) {
    myGrudge = (m && Array.isArray(m.rows)) ? m.rows : [];
    window.__grudgeMe = myGrudge;
    if (activeSide === 'tribe') renderSide('tribe');
  }
  function grudgeMeHtml() {
    if (!myGrudge) return '';
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    let h = '<div class="bd-sec" id="grudgeMe">나를 미워하는 마을</div>';
    if (!myGrudge.length) return h + '<div class="bd-none" id="grudgeMeNone">아는 것이 없습니다. 마을 사람이 보았거나 소문이 닿으면 여기에 적힙니다.</div>';
    for (const r of myGrudge) {
      const when = (r.ago | 0) <= 0 ? '오늘' : `${r.ago | 0}일 전`;
      h += `<div class="craft-row grudge-me" data-vid="${esc(r.vid)}"><div class="craft-info">`
        + `<div class="craft-name">${esc(r.name)} <b style="color:var(--accent)">${esc(r.stageKo)}</b></div>`
        + `<div class="craft-cost">${esc([r.how, when].filter(Boolean).join(' · '))}${r.why ? ` · ${esc(r.why)}` : ''}</div>`
        + (r.fix ? `<div class="craft-cost">푸는 길 — ${esc(r.fix)}</div>` : '')
        + '</div></div>';
    }
    return h;
  }
  async function renderTribePanel() {
    const body = document.getElementById('tribeBody');
    if (!body) return;
    body.innerHTML = '<div class="hint">로딩 중...</div>';
    if (!myUsername || myUsername.startsWith('anon_')) {
      body.innerHTML = grudgeMeHtml() + '<div class="hint">손님은 마을 일을 할 수 없습니다. 로그인하십시오.</div>';   // ★[T1494] 손님도 미움은 산다(켬이면 맨 위 · 끔 = 빈 글자)
      return;
    }
    // ★★[T787 2026-10-18 · 길드 = 마을] 서버가 켬(`uiCfg.villageOnly`)이면 이 패널은 **마을 패널**이다 —
    //   central 길드 문(`tribe/info` · `create` · `join` · `leave`) · `/tribes` · `/wars/active` 를 안 부른다.
    //   마을 일은 채팅 문이 정본이다(`server/village-kin.js` — 답은 서버가 알림으로 낸다 · 새 메시지 0). 단추는 그 줄을 보낼 뿐이다.
    if (uiCfg && uiCfg.villageOnly) {
      const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
      const ROWS = [
        ['/마을', '내 마을 보기 — 촌장 · 곳간 문 · 가입 문 · 소개'],
        ['/소속', '마을 곳간에 보탠 뒤 그 마을에 들기'],
        ['/초대 이름', '마을 사람이 사람 부르기'], ['/수락', '부름을 받아 들기'],
        ['/촌장', '촌장 보기 · 촌장은 `/촌장 이름`으로 자리 넘기기'],
        ['/곳간 열기 · /곳간 잠금', '촌장 — 곳간 문'], ['/소개 한 줄', '촌장 — 마을 소개'],
        ['/마을 초대제 · /마을 공개', '촌장 — 가입 문'], ['/전쟁 마을 · /종전 마을', '촌장 — 마을 사이 전쟁'],
        ['/t 메시지', '마을 채팅'], ['/탈퇴', '마을에서 나오기'],
      ];
      body.innerHTML = grudgeMeHtml() + `<div class="hint">소속 마을: <b>${myTribeName ? `[${esc(myTribeName)}]` : '(아직 없음)'}</b></div>`   // ★[T1494] 켬이면 맨 위에 "나를 미워하는 마을"(끔 = 빈 글자)
        + `<button class="craft-btn" id="villageLookBtn" style="margin:6px 0 8px">내 마을 보기</button>`
        + ROWS.map(([c, d]) => `<div class="craft-row"><div class="craft-info"><div class="craft-name">${esc(c)}</div><div class="craft-cost">${esc(d)}</div></div></div>`).join('');
      const lb = document.getElementById('villageLookBtn');
      if (lb) lb.onclick = () => sendPrimary({ type: 'chat', text: '/마을' });
      return;
    }
    if (myTribeId) {
      // 내 길드 정보
      try {
        //   ★[T245] 존 경유 — 이 문은 멤버 전원의 id 를 준다. **내 길드**는 존이 안다(id 를 안 보낸다).
        const data = await window.__centralCall('tribe/info', {});
        const members = (data.members || []).map(m =>
          `<div class="craft-row"><span style="background:${m.color};display:inline-block;width:10px;height:10px;border-radius: 0;margin-right:6px"></span>${m.name}${m.player_id === data.tribe.leader_id ? ' ' : ''}</div>`
        ).join('');
        // Phase 14.2 — 길드 vp + treasury + behavior_tier
        const vp = data.tribe.vp || 0;
        let tierLabel, tierColor;
        if (vp < 30) { tierLabel = '청정 (clean)'; tierColor = 'var(--stam)'; }
        else if (vp < 80) { tierLabel = '보통 (normal)'; tierColor = 'var(--accent)'; }
        else { tierLabel = '악성 (evil)'; tierColor = 'var(--hp)'; }
        const treasury = data.treasury || {};
        const trItems = Object.entries(treasury).filter(([k,v]) => v > 0)
          .map(([k,v]) => `${itemIconHtml(k, 18, itemKo(k))} ${v}`).join(' · ') || '(비어있음)';
        const isNpc = data.tribe.is_npc;
        const tierBadge = isNpc ? `<span class="badge" style="background:var(--thirst)">NPC 마을 (${data.tribe.behavior_tier})</span>` : '';
        // Phase 14.9 — 전쟁 선포 대상 목록 (내 길드 X, 이미 전쟁중 X)
        let warsHtml = '';
        let declareHtml = '';
        try {
          const wr = await fetch('/wars/active');
          const wd = await wr.json();
          const myWars = (wd.wars || []).filter(w => w.attacker_guild_id === myTribeId || w.defender_guild_id === myTribeId);
          if (myWars.length > 0) {
            warsHtml = '<div class="hint" style="margin-top:8px">진행 중 전쟁:</div>' + myWars.map(w => {
              const other = w.attacker_guild_id === myTribeId ? `[${w.defender_name}] (공격)` : `[${w.attacker_name}] (방어)`;
              return `<div class="craft-row"><div class="craft-info"><div class="craft-name">${other}</div><div class="craft-cost">tier=${w.tier} · loot=${(w.loot_rate*100).toFixed(0)}% · damage=${(w.damage_rate*100).toFixed(0)}%</div></div><button class="craft-btn" data-end-war="${w.id}">종전</button></div>`;
            }).join('');
          }
          // 선포 대상 — NPC 길드 우선 (플레이어 길드끼리도 가능)
          //   ★[T245] `/tribes` 는 **투영**이라 그대로 둔다(공개가 뜻 — 가입하려면 명부가 보여야 한다).
          //     바깥으로 나가던 `leader_id`·`treasury_json` 만 central 이 걷어냈다(칸은 아래가 쓰는 그것뿐).
          const allR = await fetch('/tribes');
          const allD = await allR.json();
          const candidates = (allD.tribes || []).filter(t => t.id !== myTribeId &&
            !(wd.wars || []).some(w => (w.attacker_guild_id === myTribeId && w.defender_guild_id === t.id) || (w.defender_guild_id === myTribeId && w.attacker_guild_id === t.id))
          );
          if (candidates.length > 0) {
            declareHtml = '<div class="hint" style="margin-top:8px">선전포고 대상:</div>' + candidates.slice(0, 10).map(t => {
              const v = t.vp || 0;
              const tag = v < 30 ? '청정 (침략시 적대감)' : v < 80 ? '보통' : '악성 (토벌!)';
              return `<div class="craft-row"><div class="craft-info"><div class="craft-name">[${t.name}]${t.is_npc?' ':''}</div><div class="craft-cost">${tag} vp=${v.toFixed(0)}</div></div><button class="craft-btn" data-declare="${t.id}">선포</button></div>`;
            }).join('');
          }
        } catch (e) {}
        body.innerHTML = `
          <div class="hint">소속 마을: <b>[${myTribeName}]</b> (사람 ${data.members.length}명) ${tierBadge}</div>
          <div class="hint" style="margin-top:6px">마을 명성: <b style="color:${tierColor}">${vp.toFixed(0)}/200 · ${tierLabel}</b></div>
          <div class="hint" style="font-size:11px;opacity:0.7">청정=침략 시 약함·침략자 +대량적대감 / 악성=토벌 대상</div>
          <div class="hint" style="margin-top:6px">마을 금고: <b>${trItems}</b></div>
          <div class="hint" style="margin-top:6px">사유지 슬롯 (Phase 14.18): <b>${countMyClaimsClient()}</b><br/><span style="font-size:10px;opacity:0.7">C=개인 (마을 땅 안만) · T=임시 (어디든) · Shift+C=마을 땅 (마을 사람만)</span></div>
          <button class="craft-btn" id="tribeGranaryBtn" style="margin-top:8px;background:var(--accent)">마을 곳간 건설 (판자12·돌8 — 마을 땅 안, 촌장)</button>
          <div class="hint" style="font-size:10px;opacity:0.7">내 위치 ${(typeof DirWord !== 'undefined' && DirWord && DirWord.dirWord) ? DirWord.dirWord(0, -1) : '해 뜨는 북쪽'} 3칸에 5×3 밀폐 곳간 — 마을 사람 공유 창고, 전쟁 시 약탈 목표</div>
          ${warsHtml}
          ${declareHtml}
          <div class="hint" style="margin-top:8px">마을 사람:</div>
          ${members}
          <div class="hint" style="margin-top:8px">마을 채팅: <b>Enter /t 메시지</b></div>
          <button class="craft-btn" id="tribeLeaveBtn" style="margin-top:12px;background:var(--hp)">마을에서 나오기</button>
        `;
        // 선포 버튼 핸들러
        body.querySelectorAll('[data-declare]').forEach(b => b.onclick = async () => {
          const did = parseInt(b.dataset.declare, 10);
          if (!confirm('전쟁을 걸면 침략자로 적대감이 붙을 수 있습니다. 그래도 하시겠습니까?')) return;
          //   ★[T235] 존 경유 — 공격자 길드도 클라가 안 고른다(존이 내 `tribeId` 를 쓴다).
          const d = await window.__centralCall('war/declare', { defender_guild_id: did });
          if (d.ok) { showNotice(`전쟁을 선포했습니다(tier ${d.tier} · 약탈 ${(d.loot_rate*100).toFixed(0)}%).`); renderTribePanel(); }
          else alert(d.error || '전쟁을 걸지 못했습니다.');
        });
        body.querySelectorAll('[data-end-war]').forEach(b => b.onclick = async () => {
          const wid = parseInt(b.dataset.endWar, 10);
          const d = await window.__centralCall('war/end', { war_id: wid });   // ★[T235] 존 경유
          if (d.ok) { showNotice('전쟁이 끝났습니다.'); renderTribePanel(); }
          else alert(d.error || '전쟁을 끝내지 못했습니다.');
        });
        const grBtn = document.getElementById('tribeGranaryBtn');
        if (grBtn) grBtn.onclick = () => { buildMode = true; placementMode = { special: 'guild_granary' }; toggleTribePanel(); showNotice('마을 곳간을 놓을 자리를 마을 땅 안에서 누르십시오(5×3 밀폐 · 밖에서 지으십시오 · B = 취소).'); };
        document.getElementById('tribeLeaveBtn').onclick = async () => {
          if (!confirm('정말 탈퇴하시겠습니까?')) return;
          const d = await window.__centralCall('tribe/leave', {});   // ★[T235] 존 경유 — 남을 못 뺀다
          if (d.ok) { myTribeId = null; myTribeName = null; sendPrimary({ type: 'tribe_set', tribeId: null, tribeName: null }); renderTribePanel(); }
          else alert(d.error || '마을에서 나오지 못했습니다.');
        };
      } catch (e) {
        body.innerHTML = `<div class="hint">불러오지 못했습니다(${e.message}).</div>`;
      }
    } else {
      // 길드 없음 — 만들기 또는 가입
      try {
        const r = await fetch('/tribes');
        const data = await r.json();
        const list = (data.tribes || []).map(t => {
          const vp = t.vp || 0;
          let tag, col;
          if (vp < 30) { tag = '청정'; col = 'var(--stam)'; }
          else if (vp < 80) { tag = '보통'; col = 'var(--accent)'; }
          else { tag = '악성'; col = 'var(--hp)'; }
          const npcBadge = t.is_npc ? ' ' : '';
          return `<div class="craft-row"><div class="craft-info"><div class="craft-name">[${t.name}]${npcBadge}</div><div class="craft-cost">멤버 ${t.member_count} · <span style="color:${col}">${tag} ${vp.toFixed(0)}</span></div></div><button class="craft-btn" data-join="${t.id}">가입</button></div>`;
        }).join('');
        // Phase 14.9 — 전쟁 활성 목록 표시
        let warsHtml = '';
        try {
          const wr = await fetch('/wars/active');
          const wd = await wr.json();
          if ((wd.wars || []).length > 0) {
            warsHtml = '<div class="hint" style="margin-top:12px">활성 전쟁:</div>' +
              wd.wars.map(w => `<div class="craft-row" style="font-size:12px"><div class="craft-info">[${w.attacker_name}] [${w.defender_name}] (${w.tier})</div></div>`).join('');
          }
        } catch (e) {}
        body.innerHTML = `
          <div class="hint">새 마을 만들기:</div>
          <div style="display:flex;gap:6px;margin:4px 0 12px">
            <input id="tribeNameInput" maxlength="20" placeholder="마을 이름" style="flex:1;padding:4px 6px"/>
            <button class="craft-btn" id="tribeCreateBtn">만들기</button>
          </div>
          <div class="hint">또는 있는 마을에 들기:</div>
          ${list || '<div class="hint">(마을 없음)</div>'}
          ${warsHtml}
        `;
        document.getElementById('tribeCreateBtn').onclick = async () => {
          const name = document.getElementById('tribeNameInput').value.trim();
          if (!name) return;
          //   ★[T245] 존 경유 — `player_id` 를 클라가 안 고른다(바깥에서 남을 길드장으로 만들 수 있었다).
          const d = await window.__centralCall('tribe/create', { name });
          if (d.ok) { myTribeId = d.tribe_id; myTribeName = d.name; sendPrimary({ type: 'tribe_set', tribeId: d.tribe_id, tribeName: d.name }); renderTribePanel(); }
          else alert(d.error || '마을을 만들지 못했습니다.');
        };
        body.querySelectorAll('[data-join]').forEach(b => b.onclick = async () => {
          const tid = parseInt(b.dataset.join, 10);
          //   ★[T245] 존 경유 — 고르는 것은 **가입할 길드 id** 뿐이다(누가 드는지는 ws 가 안다).
          const d = await window.__centralCall('tribe/join', { tribe_id: tid });
          if (d.ok) {
            myTribeId = d.tribe_id; myTribeName = d.name;
            sendPrimary({ type: 'tribe_set', tribeId: d.tribe_id, tribeName: d.name });
            if (d.promoted) showNotice(`${d.name} 마을을 넘겨받았습니다. 이제 촌장입니다.`);
            renderTribePanel();
          }
          else alert(d.error || '마을에 들지 못했습니다.');
        });
      } catch (e) {
        body.innerHTML = `<div class="hint">불러오지 못했습니다(${e.message}).</div>`;
      }
    }
  }

  let noticeTimer;
  // ★[2026-08-25 사건 레이어] `ms` 인자 추가 — 게시판 목록은 한 줄보다 오래 떠야 읽힌다.
  //   새 패널을 만들지 않는다(설계 §3.2 "대시보드 UI 금지" · 배치 지시 "기존 HUD 문법 재사용").
  //   여러 줄은 `\n` 그대로 — `#notice` 에 `white-space: pre-line` 을 줬다.
  // ★★[T90 · T78 회부 ⑤] 알림의 **종류가 그림이 된다.** T78 이 경계 하나에서 접두 이모지를 걷고
  //   `kind` 로 옮겨 뒀는데(서버 `notice.js`), 클라가 그 칸을 **읽지 않아** 종류가 화면에서 사라져 있었다.
  //   ⇒ 아홉 종류를 선 아이콘 이름에 잇는다. **새 `d` 는 하나도 안 만들었다** — 세트에 이미 있는
  //     아홉 이름을 쓴다(이름 하나 = 그림 하나이므로 아홉이 서로 다른 그림이다 · `test-itemlabel ⑬`).
  const NOTICE_ICO = {
    village: 'home', gather: 'axe', fishing: 'fish', craft: 'hammer', board: 'scroll',
    // ★[T141] 싸움은 **제 그림**을 갖는다 — 종전엔 `guild`(방패)를 빌려 쓰고 있었다(T78).
    //   ⚠`guild` 그림은 **안 지웠다**: T128 이 부름을 `people` 로 옮겨 지금은 아무도 안 쓰지만,
    //     다음 길드 카드가 쓸 그림이다. 안 쓰는 것과 없는 것은 다르다.
    rescue: 'heart', combat: 'bow', dev: 'warn', info: 'eye',
    // ★[T110] 남이 쓰러졌다는 외침 — 이미 있던 `shout`(확성기) 그림을 쓴다(새 그림 0 · 이름 하나 = 그림 하나)
    downed: 'shout',
    // ★[T128] 길드의 부름과 문 — 이미 있던 `people`(사람들) 그림을 쓴다(새 그림 0).
    //   ⚠`guild` 그림을 쓰려다 물렸다: **`combat` 이 이미 그걸 쓰고 있다**(T78 이 그렇게 뒀다)
    //     — `test-itemlabel ⑮` 가 "종류마다 다른 그림"을 못 박고 있어 그 자리에서 빨개졌다.
    //     싸움 쪽 그림을 새로 정하는 건 이 카드가 아니다(회부) ⇒ **부름은 사람 사이의 일**이니 `people` 이 맞다.
    guild: 'people',
  };
  // ★★[T113 2026-09-05 재민 확정] **알림이 겹치면 줄이 선다.**
  //   종전엔 `#notice` 가 **한 칸**이라 새 알림이 앞 것을 지웠다. T78 이 종류를 아홉으로 늘리고
  //   T90 이 그림을 붙인 뒤로, 의뢰 성공과 쓰러진 사람의 외침이 같은 초에 오면 **하나가 사라졌다**.
  //   ⇒ 같은 노드 안에 **줄**을 쌓는다(새 패널 0 · 새 노드 0 — `\n` 텍스트 마디가 줄을 가른다.
  //     `#notice` 는 이미 `white-space: pre-line` 이라 그 한 글자가 곧 줄바꿈이다).
  //
  //   ★N = 3 — **캔버스에서 유도했다**(보고 §0-ⓑ 표 · 새 수는 이 하나뿐이다).
  //     `산그림/디자인B/디자인B_HUD.jpg` 의 알림 자리를 화소로 재면 **높이 50px · 글줄 피치 17px ·
  //     패딩 11px** 이고, 그 안에 글줄이 **둘** 들어간다(11 + 17 + 11 + 11 = 50).
  //     설계 §3 의 간격 눈금은 4·8·12·16 이다 — 슬롯을 눈금 한 칸(16) 키우면 66~67px 이고
  //     그건 정확히 **세 줄**이다(17×3 + 16). 캔버스가 스택을 안 그렸으므로 갱신 제안은 회부에 적었다.
  //
  //   ⚠**규약 무변**(§0-ⓐ 실측): `window.__notices` 는 **글자만·40건** 그대로다(28개 하네스가 읽는다).
  //     `#notice` 의 DOM 을 읽는 하네스는 **하나뿐**이고(`e2e-verbs ⑫` · 이 카드가 같이 고쳤다),
  //     `textContent` 는 이제 **보이는 줄들을 `\n` 로 이은 것**이다 — 한 줄만 떠 있으면 종전과 같다.
  //   ★[T139 2026-09-06] 이 수의 **정본은 `server/notice.js NOTICE_MAX`** 다 — 서버가 로그인 때
  //     여러 줄을 한꺼번에 보내면서 "몇 건부터 접나"를 이 수로 정한다. 클라가 실제로 자르는 자리는
  //     여기 그대로이고, 둘이 갈리면 `test-notice ⑲` 가 빨개진다(그 검사가 둘을 묶어 둔다).
  const NOTICE_MAX = 3;
  let _ntLines = [];   // [{ text, kind, n, until }] — 뒤가 최근. 넘치면 **앞(오래된 것)** 이 밀려 사라진다.
  function _ntRender() {
    const el = document.getElementById('notice');
    if (!el) return;
    el.textContent = '';
    _ntLines.forEach((L, i) => {
      if (i > 0) el.appendChild(document.createTextNode('\n'));
      const ico = NOTICE_ICO[L.kind] || null;
      if (ico) el.insertAdjacentHTML('beforeend', uiIcon(ico, 13, 'nt-ico'));
      el.appendChild(document.createTextNode(L.n > 1 ? `${L.text} ×${L.n}` : L.text));
    });
  }
  function _ntArm() {
    clearTimeout(noticeTimer);
    if (!_ntLines.length) return;
    // ★타이머는 **하나**다(새 상태 0). 제일 먼저 죽을 줄에 맞춰 깨고, 죽은 줄을 걷고, 다시 잰다.
    //   줄마다 `setTimeout` 을 달면 타이머가 N 개로 늘고 지우기가 어려워진다.
    const next = Math.min(..._ntLines.map((L) => L.until));
    noticeTimer = setTimeout(() => {
      const now = Date.now();  // [T1310 클라 시계] 토스트 간격(클라가 찍은 until)
      _ntLines = _ntLines.filter((L) => L.until > now);
      _ntRender(); _ntArm();
    }, Math.max(16, next - Date.now()));  // [T1310 클라 시계] 토스트 간격
  }
  function showNotice(text, ms, kind) {
    // ★진단 훅(읽기 전용): 최근 알림 40건 — 하네스가 '재료 부족/의뢰 성공' 같은 서버 응답을 실측하는 통로.
    //   ⚠**글자만** 담는다(아이콘도 ×n 도 화면의 일이다). 하네스 28개가 이 배열을 문자열로 읽는다.
    (window.__notices = window.__notices || []).push(text); if (window.__notices.length > 40) window.__notices.shift();
    if (!text) { _ntLines = []; clearTimeout(noticeTimer); _ntRender(); return; }   // 빈 글자 = 지우기(종전 뜻)
    const life = ms || 2500, until = Date.now() + life;  // [T1310 클라 시계] 토스트 수명(클라)
    // ★같은 말이 연달아 오면 **겹치지 말고 ×n**(스팸 억제). 마지막 줄 하나만 본다 — 새 상태 0.
    //   ⚠맨 앞 줄까지 뒤지면 "A B A" 가 `A ×2 · B` 로 뭉쳐 **온 차례가 거짓말**이 된다.
    const last = _ntLines[_ntLines.length - 1];
    if (last && last.text === text && last.kind === kind) { last.n += 1; last.until = until; }
    else _ntLines.push({ text, kind, n: 1, until });
    while (_ntLines.length > NOTICE_MAX) _ntLines.shift();
    _ntRender();
    _ntArm();
  }

  // ★[T82 ⓪] `boot()` 호출은 **`99-main.js`** 로 옮겼다 — T0-b: 최상위 실행문은 그 파일 하나다.
  //   여기 있던 동안 `boot()` 이 조각 20 에서 돌아 조각 24 의 `onbLobbyInit` 보다 먼저 닿는 경주가 있었다.

  // === Phase 14.17: 좀보이드 정통 — 좌측 사이드바 + 상단 인벤 드롭다운 ===
  // 사이드 아이콘 4개(제작/건축/길드/거래소) + 인벤은 상단 드롭다운(별개)
  let activeSide = null; // 좌측 패널 (한 번에 1개)
  let invOpen = false;

  function openSide(name) {
    if (activeSide !== name) escOpened('side', () => !!activeSide, closeSide);   // ★[T2339] 다른 판으로 갈아 열어도 "방금 연 판"이다
    activeSide = name;
    document.getElementById('sidePanel').classList.add('open');
    document.querySelectorAll('.sb-icon').forEach(t => t.classList.toggle('active', t.dataset.side === name));
    document.getElementById('spTitle').textContent = ({
      craft: '제작', build: '건축', tribe: '마을', market: '시세',
      skills: '스킬', claims: '사유지', body: '상태', trade: '거래소',
      facility: (myFacility && myFacility.near) ? `${myFacility.near.ko}` : '제작창',
      chronicle: '연대기',   // [T18] §8.2 3단계 중 — 이 표에 없으면 영문 키가 제목에 뜬다
    })[name] || name;
    // ★[§8.2 패널 프레임 규약] 이 표에 없는 이름은 **영문 키가 그대로 제목에 뜬다**(실제로 `body` 가 그랬다).
    //   다음 패널을 붙이는 사람에게: ①`#sidebar` 에 `.sb-icon[data-side]` 한 줄(단축키 병기)
    //   ②이 표에 한글 제목 ③`renderSide` 에 분기 — 셋을 다 해야 탭이 완성된다.
    // ★거래소는 **열 때 서버에 물어본다** — 시세를 클라가 캐시해 두면 그게 곧 낡은 시세다.
    if (name === 'trade') {
      const vid = window.__evNearVid;
      if (vid == null) { myTrade = null; }
      else window.__sendPrimary({ type: 'village_trade', vid, numeraire: trGive || undefined });   // ★[T69] 고른 낼 물건이 곧 기준
    }
    // ★[T18] 연대기도 **열 때 서버에 묻는다** — 역사는 클라가 캐시할 것이 아니다(캐시는 정본 쪽 하나).
    if (name === 'chronicle') chronAsk(null);
    renderSide(name);
  }
  function closeSide() {
    activeSide = null;
    document.getElementById('sidePanel').classList.remove('open');
    // ★[T2312] 닫힌 판은 비운다 — 닫힌 판은 화면 밖(left -480px)으로 밀릴 뿐 단추가 DOM 에 남아, 다시 안 그려지는 낡은 「만들기」가
    //   Tab 으로 잡히고 눌렸다(보이는지 묻는 쪽도 `offsetParent` 가 있어 "열렸다"고 읽음 — T2304 손님 판 둘째 굽기 14분 멈춤이 그것).
    //   여는 쪽은 늘 `renderSide` 로 새로 그린다(`openSide`) — 비워도 잃는 것 0.
    const _spb = document.getElementById('spBody'); if (_spb) _spb.innerHTML = '';
    document.querySelectorAll('.sb-icon').forEach(t => t.classList.remove('active'));
  }
  function toggleSide(name) {
    if (activeSide === name) closeSide();
    else openSide(name);
  }
  // 호환: 옛 togglePanel(name)이 inv면 인벤 토글, 나머지는 좌측 패널
  function togglePanel(name) {
    if (name === 'inv') return toggleInv();
    return toggleSide(name);
  }

  function openInv() {
    if (invOpen) return;
    invOpen = true;
    escOpened('inv', () => invOpen, closeInv);
    document.getElementById('invDropdown').classList.add('open');
    renderInvPanel(document.getElementById('invBody'));
  }
  function closeInv() {
    if (!invOpen) return;
    invOpen = false;
    document.getElementById('invDropdown').classList.remove('open');
  }
  function toggleInv() { invOpen ? closeInv() : openInv(); }
  // ★[정비 배치] 하네스가 인벤을 열고 닫는 창구 — 새 능력 0(키 이벤트와 같은 함수를 부른다).
// @@moved:13719
  window.__closeInv = () => { closeInv(); return true; };
  window.__invOpen = () => invOpen;
  // ★[정비 배치] 유령 클라 하네스용 — primary 소켓 자체를 내준다(읽기 전용 진단 훅).
  //   왜 소켓이 필요한가: "소켓은 살아 있는데 **틱만** 안 오는" 상태를 재현해야 이 감시가 검증된다.
  //   소켓을 닫아 버리면 옛 감시(onclose→재연결)가 먼저 잡아 새 감시를 안 거친다.
  window.__primaryWs = () => { const c = conns.get(primaryZoneId); return c ? c.ws : null; };

  document.querySelectorAll('.sb-icon').forEach(t => {
    t.addEventListener('click', () => toggleSide(t.dataset.side));
  });

  // Phase 14.21: 인벤 hover-open (mouseleave 자동닫힘 폐기 — outside click만 닫음)
  const invToggleEl = document.getElementById('invToggle');
  const invDropEl = document.getElementById('invDropdown');
  invToggleEl.addEventListener('mouseenter', openInv);
  invToggleEl.addEventListener('click', toggleInv);
  // 빈 화면 클릭에서만 닫음 (아래 mousedown handler)

  // 빈 화면 클릭 → 인벤·사이드 패널 둘 다 닫음
  document.addEventListener('mousedown', (e) => {
    const inInv = invDropEl.contains(e.target) || invToggleEl.contains(e.target);
    const inSide = document.getElementById('sidePanel').contains(e.target) || document.getElementById('sidebar').contains(e.target);
    const inChat = document.getElementById('chatPanel')?.contains(e.target);
    if (!inInv && !inSide && !inChat) {
      if (invOpen) closeInv();
      if (activeSide) closeSide();
    }
  });

  document.getElementById('spClose').addEventListener('click', closeSide);

  // ★★[T2339 · 판정 133] **Esc 를 듣는 손은 여기 하나** — Esc 한 번 = 가장 나중에 연 판 하나만 닫는다.
  //   종전엔 판마다 제 손이 따로 들어(짐 · 왼쪽 판 · 지도 · 게시판 · 시세 · 마을 화면) 한 번에 열린 판이 다 닫혔다.
  //   판을 여는 함수는 `escOpened(이름, 열렸나, 닫기)` 를 부른다 — 닫힌 채였다가 열릴 때만(다시 그리기 · 갱신은 차례를 안 바꾼다).
  //   닫는 쪽은 아무것도 안 부른다: 줄은 `열렸나` 로 거르므로 단추 · 같은 글자쇠 · 시설 곁을 떠남 · 빈 곳 누름 — 어느 길로 닫혀도 빠진다.
  //   ⚠글을 치는 칸은 제가 Esc 를 먹는다(`isTypingTarget`). 판이 아닌 것(끌어 고르기 · 배치)이 걸려 있으면 판보다 먼저 한 번을 먹는다.
  //   ⚠누르고 있으면 오는 되풀이(`e.repeat`)는 세지 않는다 — 세면 길게 누른 한 번이 여럿을 닫는다.
  let _escStack = [];   // 연 차례 [{ id, isOpen, close }] — 끝이 가장 나중
  // ★[T2340] 화면에 보이는 맨 위 = 줄의 맨 위. 온 화면을 덮는 판(지도 · 마을 화면)이 떠 있는데 그보다 낮은 층에 열린 판은 **안 보이므로 줄에서도 그 밑**에 선다
  //   (지도를 편 채 시설 곁을 지나면 시설 창이 지도 밑에 저절로 열린다 — 종전엔 Esc 첫 번이 그 안 보이는 창을 닫아 헛돌았다).
  //   층 = 그려지는 차례(style.css · 판 CSS 의 z): `#game` 안 짐 28 · 왼쪽 판 29 < 요리 · 마을 시세(`.modal` 100 · 뒤에 적힌 것이 위) < 지도(`#game` 밖 100) < 게시판 · 회관 판 900 < 마을 화면 9000. 표에 없는 판(소리 칸)은 늘 맨 위다.
  //   ★[T2341] 요리 · 마을 시세도 덮는 판이다 — 화면 전체에 반투명 막을 깔아 밑의 판이 어둡고 눌리지 않는다. 게시판 · 회관 판은 화면 일부만 덮는다.
  const ESC_LAYER = { side: 0, inv: 0, cook: 1, villageMarket: 2, map: 3, board: 4, villageInv: 4, villageView: 5 };
  const ESC_COVER = { cook: 1, villageMarket: 1, map: 1, villageView: 1 };
  function escOpened(id, isOpen, close) {
    _escStack = _escStack.filter((p) => p.id !== id && p.isOpen());
    const at = _escStack.findIndex((p) => ESC_COVER[p.id] && ESC_LAYER[p.id] > ESC_LAYER[id]);
    _escStack.splice(at < 0 ? _escStack.length : at, 0, { id, isOpen, close });
  }
  // ★[T2340 · T2341] 덮는 판(지도 · 마을 화면 · 요리 · 마을 시세) 밑에 그려지는 판의 글자쇠 — **그 판을 가리는 것을 닫고 그 판을 보인다**(밑에 이미 열려 있던 판이면 닫지 않고 그대로 드러낸다). 가리는 것이 없으면 종전 여닫기.
  function panelKey(id, isOpen, toggle) {
    const over = _escStack.filter((p) => ESC_COVER[p.id] && ESC_LAYER[p.id] > ESC_LAYER[id] && p.isOpen());
    if (over.length) {
      for (const p of over) p.close();
      const me = _escStack.find((p) => p.id === id);
      if (me && isOpen()) { escOpened(me.id, me.isOpen, me.close); return; }   // 방금 부른 판이니 줄의 맨 위로
    }
    toggle();
  }
  function sideKey(name) { panelKey('side', () => activeSide === name, () => toggleSide(name)); }
  function escCloseTop() {
    _escStack = _escStack.filter((p) => p.isOpen());
    const top = _escStack.pop();
    if (top) top.close();
    return !!top;
  }
  window.addEventListener('keydown', (e) => {   // 캡처 — 종전 지도 · 끌어 고르기 손의 자리(앞에서 먼저 받는다)
    if (isTypingTarget(e)) return;   // [T61 ⓪] 규약 하나 — 글자를 치는 중이면 게임 키는 없다
    if (!(e.key === 'Escape' || e.code === 'Escape') || e.repeat) return;   // e.code — 한글 입력 상태에서 key 가 'Process' 로 와도 듣는다
    let took = true;
    if (t1238DragLive()) { t1238DragEnd(); showNotice('끌어 고르기를 그만두었습니다.'); }
    else if (placementMode) { placementMode = null; showNotice('배치를 그만두었습니다.'); }
    else took = escCloseTop();
    if (took) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  // 단축키 (I=인벤 / K=제작 / Shift+B=건축) — 채팅 input focused 아닐 때만
  document.addEventListener('keydown', (e) => {
    // ★[T61 ⓪] 종전엔 **채팅칸 하나만** 봤다(`activeElement === chatInput`) — 로그인 칸에서
    //   `i`·`k` 가 패널을 열던 자리다. 술어 하나로 바꾼다(채팅칸도 그 안에 있다).
    if (isTypingTarget(e)) return;
    // ★[T2319] 글자는 `normalizeKey`(e.code 먼저)로 읽는다 — `99-main` 과 같은 자. `e.key` 로 읽으면 한글 입력 상태에서 K 가 'ㅏ' · P 가 'ㅔ' 로 와
    //   제작 창 · 기술 판이 안 열렸다(T2312 가 K 의 둘째 손 — e.code 로 읽던 `99-main` 쪽 — 을 뺀 뒤로는 한글 상태에서 [K] 가 아무것도 안 했다).
    const k = normalizeKey(e);
    // ★★[T55 2026-09-02] 여기도 **머리에서 한 번** 가른다(99-main.js 와 같은 구조 — 규약을 둘로 두지 않는다).
    //   종전엔 `Shift+I`·`Shift+Y`·`Shift+P`·`Shift+Q` 가 맨손 분기를 그대로 밟았다
    //   (그리고 그 순간 99-main 의 맨손 체인도 같이 밟혀 **패널이 열리면서 밭이 갈렸다**).
    if (e.shiftKey) {
      if (k === 'k') { sideKey('facility'); e.preventDefault(); }   // [시설 제작창] 시설의 창(자동으로도 열린다)
      else if (k === 'h') { sideKey('body'); e.preventDefault(); }  // [신체 상태] 상태 패널
      else if (k === 't') { sideKey('trade'); e.preventDefault(); } // [거래소] 마을 시세표
      else if (k === 'b') { sideKey('build'); e.preventDefault(); }
      else if (k === 'j') { sideKey('chronicle'); e.preventDefault(); }   // [T18] 연대기()
      return;
    }
    if (k === 'i') { panelKey('inv', () => invOpen, toggleInv); e.preventDefault(); }
    else if (k === 'k') { sideKey('craft'); e.preventDefault(); }
    else if (k === 'y') { sideKey('claims'); e.preventDefault(); }
    else if (k === 'p') { sideKey('skills'); e.preventDefault(); }
    else if (k === 'q') { sideKey('market'); e.preventDefault(); }
  });

  // ★★[신체 상태 §8.3] 무들 — **서버가 매긴 단계만** 그린다. 3단계에서만 가장자리 한 겹.
  // ★★[T66] 무들 아이콘 — **축 이름**으로 고른다. 서버가 실어 보내는 `emo` 는 이모지라 안 쓴다
  //   (지우려면 서버 접점이 필요하고 이 카드의 예산은 한 줄이다 — 그 한 줄은 ⓪ 이 썼다. 회부).
  // ★★[T2118 · PM 결정 · 손잡이 없음 · 화면 글만 · 값 무변] 몸이 체력을 깎을 때 화면이 까닭을 말한다(추위 · 배고픔 · 목마름 같은 틀).
  //   서버가 이미 보내는 값만 읽는다(새 칸 0): 깎임 = `hp_changed` why `extreme`(Body 극단 합산기 → `damagePlayer('extreme:…')`) ·
  //   깎는 축 = 그 순간 몸 무드(`body.moodles`)의 깎는 축(배고픔 · 목마름 · 추위 — 서버 `DRAIN_AXES`) 가운데 3단계(없으면 가장 센 것) ·
  //   쓰러짐 까닭 = `player_downed.source` · 지붕 아래 = `weather.indoor`(T526).
  //   알림은 그 축이 깎기 시작한 첫 순간 한 번 · 체력 절반 밑에서 한 번 더 — 그 뒤 12 게임시간(실제 12분) 동안 안 깎여야 다시 셈(그 밤 되풀이 0) ·
  //   쓰러졌거나 체력이 다 찼으면 바로 다시 셈(`t2118Reset` — 깨어난 아침부터 다시 깎이는데 말이 없던 것 · 덧 한 주 봇이 찾음).
  const T2118_KO = { cold: '추위', hunger: '배고픔', thirst: '목마름', sick: '배탈' };
  const T2118_SAY = {
    cold: '추워서 몸이 상하고 있습니다. 불 곁으로 가거나 옷을 입으십시오.',
    hunger: '배가 고파 몸이 상하고 있습니다. 무엇이든 먹으십시오.',
    thirst: '목이 말라 몸이 상하고 있습니다. 물을 마시십시오.',
    sick: '배탈로 몸이 상하고 있습니다. 나을 때까지 쉬고, 신선한 것만 드십시오.',
  };
  const T2118_HOLD_MS = 15000, T2118_RESET_MS = 12 * 60000;
  const _t2118 = { at: 0, axes: [], last: {}, said: {}, half: {} };
  function _t2118Ro(w) { const c = w.charCodeAt(w.length - 1) - 0xAC00; return (c >= 0 && c <= 11171 && c % 28 !== 0 && c % 28 !== 8) ? '으로' : '로'; }   // 받침 있으면 '으로'(ㄹ 받침은 '로')
  function t2118Join(axes) { const ks = axes.map((a) => T2118_KO[a] || a); return ks.length ? ks.join(' · ') + _t2118Ro(ks[ks.length - 1]) : ''; }
  function t2118DrainAxes() {
    const ms = ((myBody && myBody.moodles) || []).filter((m) => T2118_KO[m.axis]);
    const s3 = ms.filter((m) => (m.stage | 0) >= 3);
    //   ★[T2337] 배탈은 무들에 없다(서버 몸 칸 `sick.hpPerH` > 0 = 배탈이 지금 체력을 깎음) — 종전엔 3단계 축이 없으면 가장 센 무들(배고픔 1단계 따위)을 깎는 축으로 읽어
    //     「지금 할 일」이 허기 46 · 목마름 57 에서도 "배가 고픕니다 · 목이 마릅니다"로 묵은 베리를 거듭 먹이고 배탈 쉬기를 막았다(여름 임업1 두 번 쓰러짐)
    if (myBody && myBody.sick && +myBody.sick.hpPerH > 0) return s3.sort((a, b) => (b.sev || 0) - (a.sev || 0)).map((m) => m.axis).concat(['sick']);
    const pick = (s3.length ? s3 : ms.slice(0, 1)).slice().sort((a, b) => (b.sev || 0) - (a.sev || 0));
    return pick.map((m) => m.axis);
  }
  function t2118Reset() { _t2118.last = {}; _t2118.said = {}; _t2118.half = {}; }
  function t2118Draining() { return performance.now() - _t2118.at < T2118_HOLD_MS ? _t2118.axes : []; }
  function t2118OnHp(hp, why) {
    if (why !== 'extreme') return;
    const now = performance.now(), axes = t2118DrainAxes();
    _t2118.at = now; _t2118.axes = axes;
    const half = typeof myMaxHp === 'number' && hp < myMaxHp * 0.5;
    for (const a of axes) {
      if (!(a in _t2118.last) || now - _t2118.last[a] > T2118_RESET_MS) { _t2118.said[a] = 0; _t2118.half[a] = 0; }
      _t2118.last[a] = now;
      const say = T2118_SAY[a]; if (!say) continue;
      if (!_t2118.said[a]) { _t2118.said[a] = 1; if (half) _t2118.half[a] = 1; showNotice(say, 6000, 'warn'); }
      else if (half && !_t2118.half[a]) { _t2118.half[a] = 1; showNotice('체력이 절반 아래입니다. ' + say, 6000, 'warn'); }
    }
    renderMoodles();
  }
  function t2118DownCause(src) {
    const s = String(src || ''), [k, rest] = [s.split(':')[0], s.slice(s.indexOf(':') + 1)];
    if (k === 'extreme') { const ax = rest.split('+').filter((a) => T2118_KO[a]); return ax.length ? t2118Join(ax) + ' 쓰러졌습니다.' : '몸이 버티지 못해 쓰러졌습니다.'; }
    if (k === 'mob' || k === 'wild') return '짐승에게 당해 쓰러졌습니다.';
    if (k === 'player') return (rest && rest !== s ? rest + '에게' : '사람에게') + ' 맞아 쓰러졌습니다.';
    if (k === 'arrow') return '화살에 맞아 쓰러졌습니다.';
    if (k === 'fall') return '높은 데서 떨어져 쓰러졌습니다.';
    if (k === 'food') return '먹은 것이 탈이 나 쓰러졌습니다.';
    return '';
  }
  window.__t2118 = { state: _t2118, onHp: t2118OnHp, reset: t2118Reset, downCause: t2118DownCause, drainAxes: t2118DrainAxes, draining: t2118Draining, join: t2118Join };
  const MOODLE_ICO = { hunger: 'food', thirst: 'drop', cold: 'snow', fatigue: 'bolt',
    injury: 'heart', morale: 'star', carry: 'weight', aftermath: 'heart' };
  function renderMoodles() {
    const box = document.getElementById('moodles');
    if (!box) return;
    // ★[무게 배치] **무거움**은 신체 무들과 같은 프레임에 얹는다(§8.3 — 겉은 계단).
    //   단계는 서버가 매겨 보낸다(클라가 다시 양자화하면 히스테리시스가 두 벌이 되어 깜빡인다).
    const ms = ((myBody && myBody.moodles) || []).slice();
    if (myCarry && myCarry.stage > 0) ms.push({ axis: 'carry', ko: '무거움', stage: myCarry.stage });
    // ★★[T61 2026-09-03] **후유증 한 칸** — 쓰러졌다 깨어난 뒤 스태미나 **상한**이 눌린 동안(T43).
    //   계약은 T56 이 정한다: `aftermath { days, cap }`(남은 게임일 · 지금의 상한 0..1).
    //   ⚠**계약이 안 왔으면 안 그린다.** 서버가 그 칸을 아직 안 실어 보내는 동안 화면은 종전 그대로다
    //     — 없는 값을 클라가 유도하면 그게 사본이고, T56 이 착지하는 날 두 수가 갈린다.
    //   ⚠**단계를 클라가 매기지 않는다**(§8.3 — 단계는 서버 몫). 그래서 늘 1단계로 두고,
    //     정도는 **글자**로 말한다(남은 날 · 상한 %). 3단계가 아니므로 비네트도 안 켜진다 — 후유증은
    //     위급이 아니라 회복 중이라는 표시다.
    const _am = (myBody && myBody.aftermath) || null;
    if (_am && (_am.days | 0) > 0) {
      const _capTx = (typeof _am.cap === 'number' && _am.cap < 0.999) ? ` · 힘 ${Math.round(_am.cap * 100)}%` : '';
      ms.push({ axis: 'aftermath', ko: `후유증 ${_am.days | 0}일${_capTx}`, stage: 1 });
    }
    const _dr = t2118Draining();   // ★[T2118 ⑤] 지금 체력을 깎는 축 = 붉은 테
    box.innerHTML = ms.map((m) =>
      `<div class="moodle s${m.stage}" data-axis="${m.axis}" data-stage="${m.stage}"${_dr.includes(m.axis) ? ' data-drain="1" style="outline:2px solid var(--hp);outline-offset:-2px"' : ''}>`
      + `<span class="mo-emo">${uiIcon(MOODLE_ICO[m.axis] || 'star', 13)}</span><span>${m.ko}</span>`
      + `<span class="mo-dots">${[1,2,3].map((i) => `<span class="mo-dot${i <= (m.stage|0) ? ' on' : ''}"></span>`).join('')}</span></div>`).join('');
    // ★★[정비 배치 2026-08-30 재민 확정 §3] **비네트가 원인 축을 말한다.**
    //   실기 실측: 화면이 붉은데 재민이 원인을 **무게로 오독**했다. 방금 판자를 버린 사람이
    //   붉은 화면을 보면 당연히 무게를 의심한다 — 그런데 무게는 1단계였고 3단계는 다른 축이었다.
    //   아날로그 채널이 "심각함"만 외치고 **"무엇이"** 를 안 말한 것이 결함이다.
    //   수리 둘: ⓐ 3단계 축 아이콘을 화면 가장자리에 **크게** ⓑ 비네트 **색조를 축 계열로**.
    //   ★새 아트 금지 — 기존 무들 이모지를 키워 쓴다. §7 동시 표시 상한(`moodleShowMax`)을 그대로 지킨다.
    const sev3 = ms.filter((m) => m.stage >= 3)
      .sort((a, b) => (b.sev || 0) - (a.sev || 0))
      .slice(0, Math.max(1, uiCfg.moodleShowMax | 0));
    const vg = document.getElementById('bodyVignette');
    if (vg) {
      vg.classList.toggle('on', sev3.length > 0);
      const tint = (uiCfg.vignetteTint && sev3.length) ? (VIGNETTE_RGB[sev3[0].axis] || VIGNETTE_RGB._) : VIGNETTE_RGB._;
      vg.style.setProperty('--vg-rgb', tint);
      vg.dataset.axis = sev3.length ? sev3[0].axis : '';
    }
    const bigBox = document.getElementById('vgAxes');
    if (bigBox) {
      bigBox.innerHTML = sev3.map((m) =>
        `<div class="vg-axis" data-axis="${m.axis}" data-stage="${m.stage}" style="--vg-rgb:${VIGNETTE_RGB[m.axis] || VIGNETTE_RGB._}">`
        + `<span class="vg-emo">${uiIcon(MOODLE_ICO[m.axis] || 'warn', 34)}</span><span class="vg-ko">${m.ko || m.axis}</span></div>`).join('');
      bigBox.classList.toggle('on', sev3.length > 0);
    }
  }
  // ★§8.6 이 창의 존재 이유: **"왜 내가 지금 이렇지"에 답하는 것.**
  //   그래서 수치를 나열하지 않고 **효과를 원인과 함께** 적는다 — "이속 −8% (피로 0.62)".
  //   그 문장의 재료(parts)는 서버가 계산해 보낸다(하네스도 클라도 곡선을 다시 안 푼다).
  function renderBodyPanel(body) {
    const b = myBody;
    if (!b) { body.innerHTML = '<div class="bd-none">몸 상태를 아직 받지 못했습니다. 잠시 뒤 다시 열어 보십시오.</div>'; return; }
    const pct = (v) => Math.max(0, Math.min(100, v));
    const need = (emo, name, v) => {
      const cls = v < 25 ? 'bad' : (v < 50 ? 'warn' : '');
      return `<div class="bd-row"><span class="bd-emo">${uiIcon(emo, 14)}</span><span class="bd-name">${name}</span>`
        + `<span class="bd-bar"><span class="bd-fill ${cls}" style="width:${pct(v)}%"></span></span>`
        + `<span class="bd-num">${Math.round(v)}%</span></div>`;
    };
    const sev = (emo, name, v) => {
      const p2 = pct(v * 100), cls = v > 0.7 ? 'bad' : (v > 0.4 ? 'warn' : '');
      return `<div class="bd-row"><span class="bd-emo">${uiIcon(emo, 14)}</span><span class="bd-name">${name}</span>`
        + `<span class="bd-bar"><span class="bd-fill ${cls}" style="width:${p2}%"></span></span>`
        + `<span class="bd-num">${Math.round(p2)}%</span></div>`;
    };
    let h = '<div class="bd-sec">욕구</div>';
    h += need('food', '배고픔', b.hunger) + need('drop', '목마름', b.thirst);
    // ★★[신체 3층 재배선 2026-08-30] 스태미나는 **욕구가 아니라 힘**이다 — 따로 세운다.
    //   그리고 "왜 안 차는가"를 여기서 답한다: 허기·갈증이 하는 일은 **이것 하나**다.
    h += '<div class="bd-sec">힘</div>';
    if (typeof b.stam === 'number') {
      const sp = pct(b.stam * 100), scls = b.stamLock ? 'bad' : (b.stam < 0.35 ? 'warn' : '');
      h += `<div class="bd-row"><span class="bd-emo">${uiIcon('bolt', 14)}</span><span class="bd-name">스태미나</span>`
        + `<span class="bd-bar"><span class="bd-fill ${scls}" style="width:${sp}%"></span></span>`
        + `<span class="bd-num">${Math.round(sp)}%</span></div>`;
      h += `<div class="bd-why">달리면 이것이 줄어듭니다. <b>짐이 무거우면 더 빨리</b> 줄어듭니다. `
        + (b.stamLock ? '<b>지금은 바닥나 숨을 고르는 중</b>입니다. 어느 정도 차야 다시 달릴 수 있습니다.'
                      : (b.canSprint === false ? '지금은 달릴 수 없습니다.' : '지금은 달릴 수 있습니다.')) + '</div>';
      const rp = (b.recoverParts || []).filter((x) => x.recover < 0.999);
      if (typeof b.recover === 'number' && b.recover < 0.999) {
        // ★[T66 2차] 서버 `emo` 안 쓴다 — 축 표에서 그림을 고른다(위 "지금 걸린 효과"와 같은 규약).
        const why = rp.map((x) => `${uiIcon(MOODLE_ICO[x.axis] || 'warn', 12)}${x.ko} ×${x.recover.toFixed(2)}`).join(' · ');
        h += `<div class="bd-why">회복 속도 <b>×${b.recover.toFixed(2)}</b>${why ? ` — ${why}` : ''}`
          + `<br>배고픔과 목마름은 <b>걸음을 늦추지 않습니다</b>. 대신 <b>숨 고르기와 상처 아물기</b>가 느려집니다.`
          + (b.recover <= 0 ? ' <b>지금은 아예 멈춰 있습니다</b>. 그래도 체력이 깎이지는 않습니다.' : '') + '</div>';
      }
    }
    h += '<div class="bd-sec">몸</div>';
    h += sev('snow', '추위', b.cold) + sev('bolt', '피로', b.fatigue) + sev('heart', '부상', b.injury);
    if (b.injury > 0.01) {
      h += `<div class="bd-why">부상은 시간이 지나면 낫습니다.${b.herb ? ' <b>약초가 듣는 중</b>이라 빨리 낫습니다.' : ' <b>약초</b>를 먹으면 더 빨리 낫습니다.'}</div>`;
    }
    h += '<div class="bd-sec">지금 걸린 효과</div>';
    const parts = (b.parts || []).filter((x) => x.move < 0.999 || x.work < 0.999 || x.axis === 'morale');
    if (!parts.length) h += '<div class="bd-none">없습니다. 몸이 성합니다.</div>';
    else {
      for (const x of parts) {
        const bits = [];
        if (x.move < 0.999) bits.push(`이속 ${Math.round((x.move - 1) * 100)}%`);
        if (x.work < 0.999) bits.push(`작업 ${Math.round((x.work - 1) * 100)}%`);
        if (x.work > 1.001) bits.push(`작업 +${Math.round((x.work - 1) * 100)}%`);
        // ★★[T66 2차] 서버가 같이 보내는 `emo`(😩🥶🩹 …)는 **안 쓴다** — 화면 규칙 B(UI 이모지 0).
        //   그림은 무들과 **같은 축 표**(`MOODLE_ICO`)에서 고른다. 문장은 서버가 준 `ko` 하나 그대로다.
        //   ⚠1차 판이 여기를 놓쳤다: `e2e-ui ⑪ⓒ` 가 `#hud`·레일·무들만 봤고 **상태창은 안 봤다**.
        //     그래서 ⓒ 에 상태창을 더했다 — 실기 화면이 검사보다 먼저 알려 준 자리다.
        h += `<div class="bd-why">${uiIcon(MOODLE_ICO[x.axis] || 'warn', 13)} ${bits.join(' · ')} <b>(${x.ko} ${x.sev.toFixed(2)})</b></div>`;
      }
    }
    // ★★[무게 배치 2026-08-27 · §8.6 확정 항목] **총 무게 → 이동 배율**.
    //   "왜 내가 지금 이렇지"의 답이 몸만이 아니라 **짐**일 수 있다 — 그 자리를 여기 만든다.
    if (myCarry) {
      const c = myCarry;
      h += '<div class="bd-sec">짐</div>';
      h += `<div class="bd-why"><b>${(c.kg || 0).toFixed(1)}kg</b> / 용량 ${c.cap}kg`
        + `${c.over ? ` — <b>${Math.round((c.ratio - 1) * 100)}% 초과</b>` : ''}</div>`;
      if (c.moveMult < 0.999) h += `<div class="bd-why">이속 ${Math.round((c.moveMult - 1) * 100)}% · 피로 ×${(c.fatigueMult || 1).toFixed(2)} <b>(짐 ${(c.ratio).toFixed(2)}배)</b></div>`;
      if (c.floored) h += '<div class="bd-floor">느려지는 것이 바닥에 닿았습니다. 더 실어도 이보다 느려지지는 않지만 피로는 계속 쌓입니다.</div>';
    }
    h += `<div class="bd-sec">합계</div><div class="bd-why">이속 <b>×${(myCarry && typeof myCarry.combined === 'number' ? myCarry.combined : b.moveMult).toFixed(2)}</b>`
      + `${myCarry && myCarry.moveMult < 0.999 ? ` <span class="bd-dim">(몸 ×${b.moveMult.toFixed(2)} × 짐 ×${myCarry.moveMult.toFixed(2)})</span>` : ''}`
      + ` · 작업속도 <b>×${b.workMult.toFixed(2)}</b></div>`;
    if (b.floored) h += '<div class="bd-floor">느려지는 것이 바닥에 닿았습니다. 아무리 나빠져도 이보다 느려지지는 않습니다.</div>';
    body.innerHTML = h;
  }

  // ★★[거래소 §8.5 문법] 세 클릭 안에 끝난다: **낼 것 고르기 → 받을 것 고르기 → 확정**.
  //   수치는 전부 서버가 준 것을 그대로 그린다 — 클라가 비율을 다시 풀면 그게 사본이고,
  //   화면과 실제가 갈리는 순간 그게 "보이지 않는 손"이 된다(일관성 원칙).
  function renderTradePanel(body) {
    if (!myTrade) {
      body.innerHTML = '<div class="bd-none">거래소는 <b>마을 한가운데 가까이</b>에서만 열립니다. 이웃 마을 시세는 그 마을에 가서 보십시오.</div>';
      return;
    }
    const t = myTrade;
    const kg = (r) => r.ko || r.res;
    let h = `<div class="tr-head"><span><b>${t.name}</b> 거래소</span>`
      + `<span>시세는 <b>${t.numeraireKo}</b> 환산 · 마을 몫 ${Math.round(t.spread * 100)}%</span></div>`;
    // ★★[T11 2026-09-02] **소속 한 줄** — 새 패널이 아니라 이 창의 머리 한 줄이다.
    //   값은 전부 서버가 준 `t.member` 그대로다(클라 재계산 0 — 한도 곡선을 여기서 다시 풀면 그게 사본이다).
    const mb = t.member || null;
    // ★★[T769 · T779] 꺼내기 = 촌장만 · 기부 = 누구나 · 받는 것 없음. 거래(맞바꿈)와 말을 섞지 않는다.
    //   ★[T779] 옛 "곳간 몫 n/m"(기여 한도)은 걷었다 — 촌장 줄은 늘 선다 · 기부 줄은 서버가 `mb.donate` 를 실어 줄 때만(`T769_DONATE` · 끄면 그 칸이 없다).
    const _dn = (mb && Array.isArray(mb.donate)) ? mb.donate : null;
    if (mb) {
      if (mb.vid != null) {
        h += `<div class="tr-head" style="border-top:1px solid var(--inset)"><span><b>${mb.name || '마을'}</b> 사람`
          + ` <span style="opacity:.7">· 기여 ${mb.contrib}</span></span><span></span></div>`;
      } else if (mb.offer != null) {
        h += `<div class="tr-head" style="border-top:1px solid var(--inset)"><span>촌장이 마을 사람으로 받아 주겠다고 합니다</span>`
          + `<span>채팅에 <b>/소속</b></span></div>`;
      } else {
        h += `<div class="tr-head" style="border-top:1px solid var(--inset)"><span>아직 이 마을 사람이 아닙니다</span>`
          + `<span>누적 기여 <b>${mb.contrib}</b>/${mb.need}</span></div>`;
      }
      h += `<div class="tr-head" style="border-top:1px solid var(--inset)"><span>곳간 꺼내기 — 촌장만</span>`
        + `<span>${mb.chief === true ? '<button class="tr-btn" id="mbWd" style="padding:2px 8px">꺼내기</button>'
          : (mb.chief === null ? '촌장 확인 중' : '촌장 아님')}</span></div>`;   // null = 길드 촌장을 central 에 묻는 중(서버 캐시가 비었다 — 다음 창에서 선다)
      if (_dn) {
        const _mine = _dn.filter((k) => (inventory[k] || 0) >= 1);
        h += `<div class="tr-head" style="border-top:1px solid var(--inset)"><span>곳간에 기부 — 받는 것 없음</span>`
          + `<span class="bd-dim">기여는 게시판에 바친 것만 셉니다</span></div>`;
        h += `<div class="tr-line" style="display:flex;flex-wrap:wrap;gap:6px">`
          + (_mine.length ? _mine.map((k) => `<button class="tr-btn" data-dn="${k}" style="padding:2px 8px">${itemKo(k)} ${inventory[k]} 기부</button>`).join('')
            : '<span class="bd-dim">곳간이 받는 물건을 들고 있지 않습니다</span>')
          + `</div>`;
      }
    }
    // ★[T69] 시세 열 머리는 **지금 기준 품목**을 말한다 — 나무를 낼 물건으로 고르면 "나무 기준".
    //   문자열도 서버가 준 `numeraireKo` 그대로다(클라가 한글 이름표를 따로 갖지 않는다).
    h += `<div class="tr-hdr"><span></span><span>품목</span><span class="tr-num">${t.numeraireKo} 기준</span>`
      + '<span class="tr-num">마을</span><span class="tr-num">내것</span></div>';
    for (const r of t.rows) {
      const cls = (trGive === r.res) ? ' give' : (trTake === r.res ? ' take' : '');
      const off = (!r.canGive && !r.canTake) ? ' off' : '';
      // ★★[재민 확정 2026-08-27] **넘침 딱지** — 가격 바닥에 붙어 "아무리 팔아도 값이 안 내려가는" 품목.
      //   판정은 서버가 정본 가격 함수에 직접 물어본 결과다(클라가 다시 풀지 않는다).
      h += `<div class="tr-row${cls}${off}${r.glut ? ' glut' : ''}" data-res="${r.res}">`
        + `<span>${trGive === r.res ? '' : (trTake === r.res ? '' : '')}</span>`
        + `<span>${kg(r)}${r.glut ? ' <i class="tr-glut" title="이 마을에는 이미 남아돕니다. 더 갖다 주어도 값이 더 내려가지 않습니다.">넘침</i>' : ''}</span>`
        + `<span class="tr-num">${r.num == null ? '—' : r.num}</span>`
        + `<span class="tr-num">${r.sell}</span>`
        + `<span class="tr-num">${r.mine}</span></div>`;
    }
    h += '<div class="tr-deal">';
    if (!trGive) h += '<div class="tr-line">낼 물건을 고르십시오.</div>';
    else if (!trTake) h += `<div class="tr-line"><b>${kg(t.rows.find((r) => r.res === trGive) || {})}</b> — 이제 <b>받을</b> 물건을 고르십시오.</div>`;
    else if (trQuote && trQuote.err) h += `<div class="tr-line">${trQuote.err}</div>`;
    else if (trQuote && trQuote.ok) {
      const gk = kg(t.rows.find((r) => r.res === trGive) || {}), tk = kg(t.rows.find((r) => r.res === trTake) || {});
      // ★★[T69] **한 화면에 거래는 하나다.** 축이 '받을 양'인데 낼 양 기준 줄까지 같이 띄우면
      //   화면이 서로 다른 두 거래(생선 2.18→고기 1 · 생선 24→고기 2)를 동시에 말한다 —
      //   그게 곧 "화면과 실제가 갈리는" 자리다. 그래서 **축이 말하는 거래만** 그린다.
      const wantAxis = (trAxis === 'want' && trQuote.want > 0);
      if (wantAxis) {
        // 이 수는 전부 **서버가 낸 것**이다(여기서 비율로 다시 나누면 그게 사본이다).
        //   ★[T988] 서버가 그 판의 말(`why` · `wantShort`)을 실어 보내면 그 말을 그린다 — 칸이 없으면(서버 `T988_TRADE_WORDS=0`) 종전 글자 그대로.
        if (trQuote.wantCapped) h += `<div class="tr-warn">${trQuote.why || `마을이 지금 내줄 수 있는 ${tk}은(는) ${trQuote.cap}개까지입니다`}</div>`;
        else if (trQuote.giveNeeded > 0 && trQuote.wantShort && !trQuote.haveShort) {   // ★[T2060] 가진 것이 모자란 판은 "n개만 받는다" 를 안 그린다(실행은 거절)   // ★[T988] 절삭돼 받을 양에 못 닿는다 — 낼 양 축의 그 두 줄(실제로 낼 · 받을 것)
          h += `<div class="tr-line">${gk} <b>${trQuote.giveNeeded}</b> ${tk} <b>${trQuote.takeAtNeeded}</b></div>`;
          h += `<div class="tr-warn">마을이 내줄 수 있는 것은 ${trQuote.cap}개까지라 ${trQuote.giveNeeded}개만 받습니다.</div>`;
        } else if (trQuote.giveNeeded > 0) {
          h += `<div class="tr-line">${tk} <b>${trQuote.want}</b> 받으려면 — 내야 할 ${gk} <b>${trQuote.giveNeeded}</b>`
            + `<span class="bd-dim"> (낱개라 올림 · 그러면 ${tk} ${trQuote.takeAtNeeded})</span></div>`;
        }
      } else if (trQuote.giveItems != null) {
        // ★★[T2185 · PM 결정] 화면의 수 = 가방에서 내고 받는 **낱개 수** — 단위(소수)는 안 보인다. 한 개도 못 받으면 "1 개를 받으려면 약 n 개"(서버 `need1` · 같은 견적 함수).
        h += `<div class="tr-line">${gk} <b>${trQuote.giveItems}개</b> → ${tk} <b>${trQuote.take}개</b></div>`;
        if (!(trQuote.take > 0) && trQuote.need1Capped) h += `<div class="tr-line">마을이 지금 내줄 수 있는 ${tk}이(가) 모자라 아무리 내도 ${tk}을(를) 받을 수 없습니다.</div>`;
        else if (!(trQuote.take > 0) && trQuote.need1 > 0) h += `<div class="tr-line">${tk} 1개를 받으려면 ${gk} 약 <b>${trQuote.need1}개</b>가 있어야 합니다.</div>`;
      } else {
        h += `<div class="tr-line">${gk} <b>${trQuote.give}</b> ${tk} <b>${trQuote.take}</b></div>`;
      }
      if (trQuote.giveItems != null && !wantAxis) {   // ★[T2185] 한 개당도 낱개로(반올림 · 많이 낼수록 나빠짐은 그대로 말함)
        const _gi = trQuote.giveItems, _tk = trQuote.take;
        if (_gi > 0 && _tk > 0) h += `<div class="tr-line">${_tk >= _gi ? `${gk} 한 개당 ${tk} 약 ${Math.round(_tk / _gi)}개` : `${tk} 한 개당 ${gk} 약 ${Math.round(_gi / _tk)}개`}${trQuote.avgRatio && Math.abs(trQuote.avgRatio - trQuote.ratio) > 1e-4 ? ' · 많이 낼수록 값이 나빠집니다' : ''}</div>`;
      } else
      h += `<div class="tr-line">한 개당 ${trQuote.ratio}${trQuote.avgRatio && Math.abs(trQuote.avgRatio - trQuote.ratio) > 1e-4
        ? ` · 이 물량 평균 <b>${trQuote.avgRatio}</b>(많이 낼수록 값이 나빠집니다)` : ''}</div>`;
      // ★[T1137] 수수료 — 서버가 낸 낱개 그대로(물건 · 그 마을 곳간 몫). 칸이 없으면(율 0 · 끔) 줄도 없다. ★[T1151] 올림이 아니라 끝수를 쌓는다(아래 줄).
      if (trQuote.fee > 0) h += `<div class="tr-line">수수료 ${gk} <b>${trQuote.fee}</b> — 마을 곳간에 들어갑니다<span class="bd-dim"> (${Math.round(trQuote.feeRate * 1000) / 10}% · 모두 ${trQuote.giveTotal}개를 냅니다)</span></div>`;
      if (trQuote.feeRate > 0 && trQuote.feeOwe > 0) h += `<div class="tr-line bd-dim">쌓인 수수료 ${trQuote.feeOwe} — 1이 되면 받습니다</div>`;   // ★[T1151] 끝수 장부(이 거래 뒤 · 서버 값 그대로)
      if (trQuote.feeShort) h += `<div class="tr-warn">${trQuote.feeShort}</div>`;
      if (trQuote.haveShort) h += `<div class="tr-warn">${trQuote.haveShort}</div>`;   // ★[T2060] 받을 양 축 — 가진 것이 모자라면(실행과 같은 말)
      // ★상한 경고는 **낼 양 축의 말**이다 — 받을 양 축에선 위 `wantCapped` 가 그 자리를 맡는다.
      if (!wantAxis && trQuote.why) h += `<div class="tr-warn">${trQuote.why}</div>`;   // ★[T988] 실행이 거절할 판 — 실행과 같은 말(칸이 없으면 아래 종전 줄)
      else if (!wantAxis && trQuote.capped) h += `<div class="tr-warn">마을이 내줄 수 있는 것은 ${trQuote.cap}개까지라 ${trQuote.giveUsed != null ? trQuote.giveUsed : trQuote.maxGive}개만 받습니다.</div>`;   // ★[T807] 켬 = 실행이 실제로 받을 낱개(`giveUsed`) · 끔 = 칸 없음 = 종전
      // ★★[무게 배치] **용량 초과 경고** — 막지는 않는다(과적은 플레이어 선택이다).
      //   넘치게 사서 뒤뚱거리며 나르는 것도 플레이라, 화면은 사실만 말하고 결정은 사람이 한다.
      //   ★[T69] 재는 수량도 **축이 말하는 그 거래**의 것이라야 한다.
      if (myCarry && itemWeights) {
        const _in = wantAxis ? (trQuote.takeAtNeeded || trQuote.want || 0) : (trQuote.take || 0);
        const _out = wantAxis ? (trQuote.giveNeeded || 0) : (trQuote.give || 0);
        const wIn = (itemWeights[trQuote.takeRes] || 0) * _in;
        const wOut = (itemWeights[trGive] || 0) * _out;
        const after = Math.max(0, (myCarry.kg || 0) + wIn - wOut);
        if (after > (myCarry.cap || 0)) {
          h += `<div class="tr-warn">받으면 <b>${after.toFixed(1)}kg</b> — 용량 ${myCarry.cap}kg 를 넘습니다. 느려지고 피로가 빨리 쌓이지만 그래도 살 수 있습니다.</div>`;
        }
      }
    } else h += '<div class="tr-line">…</div>';
    // ★[T69 · 캐논 §3 순서] 낼 것 → 받을 것 → **받을 개수** → 내야 할 양. 그래서 받을 개수가 앞이다.
    //   종전 "낼 개수"도 남긴다 — kg 물건(로트)은 낼 양으로 묻는 게 맞다.
    const _canGo = trGive && trTake && trQuote && trQuote.ok && !trQuote.feeShort && !trQuote.haveShort   // ★[T2060] 가진 것이 모자란 받을 양 주문도 안 연다
        // ★[T1137] 수수료까지 못 내면 단추를 안 연다(실행도 같은 말로 막는다)
      && (trAxis === 'want' ? (trQuote.giveNeeded > 0) : (trQuote.take > 0));
    h += `<div class="tr-qty"><span class="bd-dim">받을 개수</span>`
      + `<input id="trWant" type="number" min="0" value="${trWant}"></div>`;
    h += `<div class="tr-qty"><span class="bd-dim">낼 개수</span>`
      + `<input id="trQty" type="number" min="1" value="${trQty}">`
      + `<button class="tr-btn" id="trGo"${_canGo ? '' : ' disabled'}>바꾸기</button></div>`;
    h += '<div class="tr-hint">시세는 이 마을이 지금 매기는 값입니다. 내가 팔면 흔해져 떨어지고, 사면 귀해져 오릅니다.<br>'
      + '마을이 원하는 물건은 게시판(Shift+G)에 걸리고, 그쪽 값이 늘 더 낫습니다.</div>';
    h += '</div>';
    body.innerHTML = h;
    const vid = window.__evNearVid;
    const ask = () => {
      if (trGive && trTake) window.__sendPrimary({ type: 'village_trade_quote', vid, give: trGive, take: trTake,
        qty: trQty, want: (trAxis === 'want' ? trWant : 0) });
    };
    // ★[T69] 낼 물건이 바뀌면 **시세표를 그 기준으로 다시 받는다** — 클라가 비율을 다시 풀지 않는다.
    const askBoard = () => window.__sendPrimary({ type: 'village_trade', vid, numeraire: trGive || undefined });
    body.querySelectorAll('.tr-row').forEach((el) => {
      el.onclick = () => {
        const res = el.dataset.res;
        const row = t.rows.find((r) => r.res === res);
        if (!row) return;
        const gv0 = trGive;
        if (trGive === res) { trGive = null; }
        else if (trTake === res) { trTake = null; }
        else if (!trGive && row.canGive) trGive = res;
        else if (!trTake && row.canTake && res !== trGive) trTake = res;
        else if (row.canGive) { trGive = res; if (trTake === res) trTake = null; }
        trQuote = null; renderSide('trade');
        if (trGive !== gv0) askBoard();          // 기준 품목이 바뀌었다 — 표를 새 기준으로
        ask();
      };
    });
    const qi = document.getElementById('trQty');
    if (qi) qi.onchange = () => { trQty = Math.max(1, parseInt(qi.value, 10) || 1); trAxis = 'give'; ask(); };
    const wi = document.getElementById('trWant');
    if (wi) wi.onchange = () => { trWant = Math.max(0, parseInt(wi.value, 10) || 0); trAxis = trWant > 0 ? 'want' : 'give'; ask(); };
    const go = document.getElementById('trGo');
    if (go) go.onclick = () => {
      // ★[T69] 축이 곧 주문의 문법이다 — 받을 개수로 물었으면 **받을 개수로** 실행한다(내는 양은 서버가 올린다).
      window.__sendPrimary(trAxis === 'want' && trWant > 0
        ? { type: 'village_trade_exec', vid, give: trGive, take: trTake, want: trWant, numeraire: trGive }
        : { type: 'village_trade_exec', vid, give: trGive, take: trTake, qty: trQty, numeraire: trGive });
      trQuote = null;
    };
    // ★[T11] 곳간에서 꺼내기 — 클라는 요청만 한다(★[T769 · T779] 촌장만 · 한 단위 · 서버가 최종 판정).
    const wd = document.getElementById('mbWd');
    if (wd) wd.onclick = () => { window.__sendPrimary({ type: 'village_withdraw', vid, res: 'food' }); };
    // ★[T769] 기부 — 든 것 전부(회관 패널의 넣기 단추와 같은 문법 · 서버가 최종 판정 · 받는 것 없음)
    body.querySelectorAll('[data-dn]').forEach((b) => {
      b.onclick = () => { const k = b.dataset.dn; const q = inventory[k] || 0; if (q >= 1) window.__sendPrimary({ type: 'village_donate', vid, want: { [k]: q } }); };
    });
  }

  function renderSide(name) {
    const body = document.getElementById('spBody');
    if (name === 'trade') renderTradePanel(body);
    else if (name === 'body') renderBodyPanel(body);
    else if (name === 'craft') renderCraftPanel2(body);
    else if (name === 'build') renderBuildPanel(body);
    else if (name === 'claims') renderClaimsPanel(body);
    else if (name === 'tribe') { body.innerHTML = '<div id="tribeBody"></div>'; renderTribePanel(); }
    else if (name === 'market') renderMarketPanel(body);
    else if (name === 'skills') renderSkillsPanel(body);
    else if (name === 'facility') renderFacilityPanel(body);
    else if (name === 'chronicle') renderChroniclePanel(body);   // [T18] 연대기 — 본체는 65-s-chronicle.js
  }

  // ★★[시설 제작창 · 재민 확정 2026-08-29 · §8.5] **제작창 = 시설의 창.**
  //   전 레시피 대목록을 만들지 않는다 — 지금 내 앞에 선 시설이 **자기 레시피만** 편다.
  //   정렬은 서버(정본)가 이미 해서 준다: 가능 → **하나 모자람** → 나머지.
  //   "하나 모자람"이 오늘의 할 일이고, 그게 시장에 갈 이유다.
  function renderFacilityPanel(el) {
    const F = myFacility;
    if (!F || !F.near) { el.innerHTML = '<div class="hint">시설 앞에 서면 그 시설의 제작창이 열립니다. 모닥불(요리·훈제) · 작업대(도구·절임) · 노(제련) · 건조대(말리기)</div>'; return; }
    if (!F.near.mine) { el.innerHTML = `<div class="hint">${F.near.ko}은(는) 내 것이 아닙니다. 남의 시설은 아직 쓸 수 없습니다.</div>`; return; }
    const secs = Math.round((F.near.craftMs || 0) / 1000);
    let h = `<div class="hint" style="margin-bottom:8px"><b>${F.near.ko}</b> — 여기서 만들 수 있는 것만 보입니다 · 한 개 ${secs}초</div>`;
    //   ★[T1454] 낡은 시설 — 걸리는 시간 배수(서버가 셈) · 고장이면 왜 못 쓰는지
    if (F.near.slow && F.near.slow.broken) h += `<div class="hint" style="margin-bottom:8px">${F.near.ko}이(가) 고장 났습니다 — 우클릭 "손질…"로 고쳐야 씁니다.</div>`;
    else if (F.near.slow && F.near.slow.mult > 1.0005) h += F.near.slow.roof   // ★[T1536] 움집 화덕 — 그 움집 지붕 몫(서버 셈 · 클라 셈 0)
      ? `<div class="hint" style="margin-bottom:8px">지붕 ${Math.round(F.near.slow.x * 100)}% — 불이 비를 맞아 걸리는 시간 ${F.near.slow.mult.toFixed(2)}배(나오는 양은 같습니다)</div>`
      : `<div class="hint" style="margin-bottom:8px">낡음 ${Math.round((1 - F.near.slow.x) * 100)}% — 걸리는 시간 ${F.near.slow.mult.toFixed(2)}배(나오는 양은 같습니다)</div>`;
    //   ★[T1565] 불 창 줄 — 타는 덩이(품목 이름별) · 꺼질 때까지 약 ○시간 · 세기 · 땔감 넣기 ▸ 품목(개수)(서버가 `near.fire` 를 준 불만 · 넣을 수 있는 품목 표는 서버 것 `uiCfg.fire.items`)
    if (F.near.fire) {
      const fr = F.near.fire, feedable = (typeof uiCfg !== 'undefined' && uiCfg && uiCfg.fire && uiCfg.fire.items) || ['wood'];
      const burning = (fr.items || []).map((x) => `${itemKo(x.k)} ${x.n}`).join(' · ');
      h += `<div class="hint" style="margin-bottom:8px">${fr.lit ? `타는 것: ${burning} · 꺼질 때까지 약 ${Math.round((+fr.hrs || 0) * 10) / 10}시간 · 세기 ${(+fr.s || 0).toFixed(2)}` : '불이 꺼져 있습니다 — 땔감을 넣으면 다시 붙습니다'}</div>`;
      const btns = feedable.filter((k) => ((inventory && inventory[k]) | 0) > 0).map((k) => `<button data-ffeed="${k}">땔감 넣기 ▸ ${itemKo(k)} (${inventory[k] | 0})</button>`);
      h += `<div class="hint" style="margin-bottom:8px">${btns.length ? btns.join(' ') : '넣을 수 있는 타는 것(통나무 · 잔가지 · 판자 · 숯 · 풀 …)이 없습니다'}</div>`;
    }
    // ── 대기열 ──
    const q = (F.queue || []).find((x) => x.bid === F.near.bid);
    if (q && q.jobs.length) {
      h += '<div class="hint" style="font-weight:bold;margin:6px 0 4px">— 걸어 둔 것 —</div>';
      for (const j of q.jobs) {
        const left = Math.ceil(j.leftMs / 1000);
        h += `<div class="craft-recipe ${j.done ? 'can-make' : ''}">
          <div class="cr-icon">${j.done ? '' : ''}</div>
          <div class="cr-info"><div class="cr-name">${j.label}</div>
          <div class="cr-cost">${j.done ? '다 됨 · 받아 가기' : `${left}초 남음`}</div></div>
          ${j.done ? '<button data-fcollect="1">받기</button>' : ''}</div>`;
      }
    }
    // ── 레시피 ──
    h += '<div class="hint" style="font-weight:bold;margin:10px 0 4px">— 만들 수 있는 것 —</div>';
    for (const r of (F.recipes || [])) {
      const pick = facilityPick[r.id] || (r.options && (r.options.find((o) => o.can) || r.options[0]) || {}).material;
      // ★★[T38 2026-09-01] 아이콘이 없는 품목의 **폴백이 영문 키였다.**
      //   `itemIconHtml(k, 18, itemKo(k))` 의 셋째 인자는 아이콘이 없을 때 대신 찍는 것인데 거기에 키를 넣어 뒀다
      //   ⇒ 자염처럼 아이콘이 아직 없는 품목이 화면에 `brine` 으로 떴다(실측: e2e-salt).
      //   이름표는 **서버가 준다**(`r.costKo` · `m.ko` — zone.js `_facilityRecipes`). 클라 표는 폴백일 뿐이다.
      // ★★[T160 2026-09-07] **이름을 실제로 찍는다.** T38·T55 가 `costKo` 를 서버에서 받아 오고
      //   `koOf` 까지 세워 뒀는데, 그 값을 `itemIconHtml(k, 18, koOf(k))` 의 **셋째 인자**로 넘겼다.
      //   그런데 그 인자는 `43-i-icon.js:105` 에서 **무시된다**(T66 이 이모지 폴백을 없애며 남긴 자리):
      //     `function itemIconHtml(k, px, _fbIgnored) { return itemPic(k, px); }`
      //   ⇒ 화면에 남는 건 **그림 + 숫자**뿐이고 이름은 어디에도 안 찍혔다.
      //   ⚠회부 D-1 은 "영문 키 `brine` 이 뜬다"고 적었는데 **그것도 아니었다** — 키는 `title`
      //     속성에만 있어 `textContent` 엔 없다. 실측: 패널 글자에 `brine` 도 `짠물` 도 **둘 다 없다**
      //     (`e2e-salt ③` 31/1 · 그 하네스의 안내 문구가 스스로를 오독하고 있었다 — 같이 고쳤다).
      //   ⇒ 짐 창 줄(`44-h-hud.js:252`)이 이미 쓰는 문법 그대로 **그림 다음에 이름**을 놓는다.
      //     `itemIconHtml` 의 시그니처는 안 건드린다(부르는 자리가 열 곳이다 — 여기 셋만 고친다).
      const koOf = (k) => (r.costKo && r.costKo[k]) || itemKo(k);
      let costStr, q2 = null;
      if (r.options) {
        const o = r.options.find((x) => x.material === pick) || r.options[0] || {};
        costStr = `${itemIconHtml(o.material, 18)} ${koOf(o.material)} ${o.need} <span style="color:var(--dim-2)">(보유 ${o.have})</span>`
          // ★[T12 지게] 곁재료도 같이 적는다 — `r.can`·버튼은 이미 `r.cost`(곁재료 포함)로 갈리는데
          //   글자만 주재료를 보여 주면 "왜 못 만들지"가 화면에 안 적힌다.
          //   이름표는 T38 규약대로 **서버가 준 `costKo`** 를 통해 찾는다(클라 표는 폴백이다).
          + Object.entries(r.extra || {}).map(([k, n]) => ` · ${itemIconHtml(k, 18)} ${koOf(k)} ${n}`).join('');
        q2 = o.q;
      } else {
        costStr = Object.entries(r.cost).map(([k, n]) => `${itemIconHtml(k, 18)} ${koOf(k)} ${n}`).join(' · ');
      }
      // 모자란 재료 칸은 이름표를 **아예 안 찾고 있었다**(`m.item` 을 그대로 찍었다).
      const lack = r.missing.length ? `<span style="color:var(--hp)">— ${r.missing.map((m) => `${m.ko || m.item} ${m.have}/${m.need}`).join(' · ')}</span>` : '';
      h += `<div class="craft-recipe ${r.can ? 'can-make' : ''}">
        <div class="cr-icon">${r.preserve ? '' : r.kind === 'cook' ? '' : ''}</div>
        <div class="cr-info">
          <div class="cr-name">${r.label}${q2 != null ? ` <span style="color:var(--dim-2);font-weight:normal">· 예상 품질 ${Math.round(q2 * 100)}%${r.lvl != null ? ` (${r.skill} Lv${r.lvl})` : ''}</span>` : ''}${
            /* ★[보존 배치 2026-08-31] 재료 선택이 판단이 되게 — 지금 재료의 신선도와 수율·보관일을 미리 보여 준다.
               도구의 "예상 품질 %"와 같은 자리다(새 컴포넌트 없음). 수치는 전부 서버 정본이 계산해 보낸 것. */
            r.preserve ? ` <span style="color:var(--dim-2);font-weight:normal">· ${r.outKo} · ${r.days}일`
              + (r.stageKo ? ` · 재료 ${r.stageKo}` : '')
              + (r.yieldPct != null ? ` 수율 ${r.yieldPct}%` : '')
              // ★[T767] 켬이면 서버가 수율을 비우고 **나올 것의 신선도**(넣은 것의 그 순간 신선도를 이어받은 값)를 준다 — 펼친 로트 줄과 같은 꼴(단계 색 · 단계 · %)
              + (r.outFresh != null ? ` · 나오면 <span style="color:${PRESERVE_STAGE_COLOR[r.outStage] || 'var(--dim-2)'}">${PRESERVE_STAGE_KO[r.outStage] || ''}${r.outStage === 'spoiled' ? '' : ` ${Math.round((r.outFresh || 0) * 100)}%`}</span>` : '')
              // ★[T38 2026-09-01] 보존 행이 `보관 ${shelfDays}일` 을 **무조건** 찍고 있었다.
              //   소금은 안 썩어서 서버가 '∞' 를 넣는데, 그러면 화면에 "보관 ∞일" 이 뜬다(회부 D-2).
              //   ⇒ 값에 따라 갈래를 나눈다. 서버는 그대로 두고 **표기만** 고친다.
              + (r.shelfDays == null ? ''
                 : r.shelfDays === '∞' ? ' · 안 상함'
                 : ` · 보관 ${r.shelfDays}일`) + '</span>' : ''}</div>
          <div class="cr-cost">${costStr} ${lack}</div>${r.kind === 'cook' && !r.preserve ? cookSpoiledHtml(r.cost) : ''}${r.preserve && r.pick ? '<div class="cook-pick" style="color:var(--dim-2);font-size:11px;margin-top:2px">상한 것은 두고 성한 것을 씁니다.</div>' : ''}
          ${r.options ? `<div class="cr-cost" style="margin-top:3px">${r.options.map((o) => `<button data-fpick="${r.id}" data-fmat="${o.material}" style="margin:1px 2px 1px 0;${o.material === pick ? 'outline:1px solid var(--stam)' : ''}" ${o.can ? '' : 'disabled'}>${koOf(o.material)} ${o.q != null ? Math.round(o.q * 100) + '%' : ''}</button>`).join('')}</div>` : ''}
        </div>
        <button data-fmake="${r.id}" ${r.can ? '' : 'disabled'}>만들기</button>
      </div>`;
    }
    el.innerHTML = h;
    el.querySelectorAll('[data-ffeed]').forEach((b) => b.onclick = () => { sendPrimary({ type: 'fire_feed', id: F.near.bid, item: b.getAttribute('data-ffeed') }); });   // ★[T1565]
    el.querySelectorAll('[data-fpick]').forEach((b) => b.onclick = () => { facilityPick[b.dataset.fpick] = b.dataset.fmat; renderSide('facility'); });
    el.querySelectorAll('[data-fcollect]').forEach((b) => b.onclick = () => sendPrimary({ type: 'craft_collect', buildingId: F.near.bid }));
    el.querySelectorAll('[data-fmake]').forEach((b) => b.onclick = () => {
      const id = b.dataset.fmake;
      const r = (F.recipes || []).find((x) => x.id === id);
      if (!r) return;
      if (r.options) sendPrimary({ type: 'craft_equipment', itemType: id, material: facilityPick[id] || (r.options.find((o) => o.can) || {}).material });
      // ★[보존 배치 2026-08-31] 한 번에 한 단위 — 요리와 같은 규약이다(수량 선택은 다음 층 · 회부 F).
      else if (r.preserve) sendPrimary(Object.assign({ type: 'preserve', recipe: id, amount: 1 }, r.pick));   // ★[T2453] 앞 묶음이 상했으면 서버가 고른 성한 묶음(`pick`) · 없으면 종전 글자
      else cookSend(id, r.cost);
      setTimeout(() => sendPrimary({ type: 'facility_ask' }), 400);
    });
  }
