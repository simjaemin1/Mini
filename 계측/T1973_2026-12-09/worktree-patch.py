import sys
root = sys.argv[1]
def rep(f, a, b):
    p = root + '/' + f; s = open(p, encoding='utf8').read()
    assert s.count(a) == 1, (f, a[:60], s.count(a)); s = s.replace(a, b); open(p, 'w', encoding='utf8').write(s)
E = 'sim/economy-sim.js'
rep(E, """function _t1936Opp(n, v, w) {
  const c = opportunityCost(n, v, w);
  if (!(n && n.currentJob === 'hunter' && t1936On(v))) return c;
  const e = v._allocEma; if (!(e && e.meat > 0)) return 0;
  const g = (v.land && v.land.game) || 0;
  return g > 0 ? c * v._t1936Game / g : 0;   // 사냥꾼 줄은 `L.game` 에 곧게 비례(그 줄 하나뿐) — 같은 식에 땅 무게만 갈아 끼움
}""", """// ★★[T1973 · 끔 기본 · S8 T1969 · PM 결정 족보 1359] `T1973_HUNT_EMPTY` — 위 떠날 값의 "빈손" 판정을 고기 기억(EMA) 대신 실제 잡은 것으로(`T1936_HUNT_SEEN` 켬 길 안에서만).
//   왜: 고기 기억은 접힘마다 (1 − a) 를 곱해 한 번 고기를 잡은 마을은 0 에 안 닿는다 — 밭 세계 임업1 은 200날 잡은 고기 0 인데 기억 0.013 이 남아
//     빈손 가지를 못 타고 떠날 값 1.74 ~ 1.83 → 전환 문이 늘 글럿 장인 0.005 · 농부 0.013 을 먼저 옮겨 사냥꾼 9 명이 그대로였다(보고 T1969).
//   `window` = 서버가 날마다 싣는 "마지막으로 짐승이 든 뒤 지난 날" `v._t1973Empty` 가 고기 기억 창(전환 간격 × `L_ALLOC_WIN` · 서버 세계 21날) 이상이면 빈손(0).
//   `real`   = 사냥꾼 ≥ 1 명이 창 넘게 이어진 마을(`v._t1973HDays`)은 떠날 값 = min(비율 길 값, 고기 기억 ÷ 사냥꾼 수 × 고기 값) — 문턱 없이 0 으로 이어진다.
//   그 칸이 없는 세계(몸 판 밖 · 랩 · 손잡이 끔이면 서버가 안 실음)는 두 팔 다 종전 글자. 미설정 · 그 밖 = 종전 바이트. 새 수 0.
const T1973_HUNT_EMPTY = (typeof process !== 'undefined' && process.env && (process.env.T1973_HUNT_EMPTY === 'window' || process.env.T1973_HUNT_EMPTY === 'real')) ? process.env.T1973_HUNT_EMPTY : '';
function _t1973Win(v) { const W = v && v._world; return ((W && W.autoSwitchInterval) || 7) * allocRealWin(); }   // 고기 기억 창(`allocRealCandidates` 의 win 과 같은 식)
function _t1936Opp(n, v, w) {
  const c = opportunityCost(n, v, w);
  if (!(n && n.currentJob === 'hunter' && t1936On(v))) return c;
  if (T1973_HUNT_EMPTY === 'window' && typeof v._t1973Empty === 'number' && v._t1973Empty >= _t1973Win(v)) return 0;   // ★[T1973 window] 창 안에 든 짐승 0 = 빈손
  const e = v._allocEma; if (!(e && e.meat > 0)) return 0;
  const g = (v.land && v.land.game) || 0;
  const r = g > 0 ? c * v._t1936Game / g : 0;   // 사냥꾼 줄은 `L.game` 에 곧게 비례(그 줄 하나뿐) — 같은 식에 땅 무게만 갈아 끼움
  if (T1973_HUNT_EMPTY === 'real' && typeof v._t1973HDays === 'number' && v._t1973HDays >= _t1973Win(v)) {   // ★[T1973 real] 한 사람 몫(든 고기 기억 ÷ 사냥꾼) × 고기 값
    const h = (v.counts && v.counts.hunter) || 0;
    if (h >= 1) return Math.min(r, e.meat / h * (typeof w === 'function' ? w('meat') : 1));
  }
  return r;
}""")
rep(E, "T1929_FAMINE_MF, T1936_HUNT_SEEN, t1936On,", "T1929_FAMINE_MF, T1936_HUNT_SEEN, t1936On, T1973_HUNT_EMPTY,")
V = 'server/villages.js'
rep(V, """    vil.econ._t1936Game = !h ? 0 : (h.N0 > 0 ? base * Math.min(1, n / h.N0) : (n > 0 ? base : 0));
  }""", """    vil.econ._t1936Game = !h ? 0 : (h.N0 > 0 ? base * Math.min(1, n / h.N0) : (n > 0 ? base : 0));
    if (_lifeEcon().T1973_HUNT_EMPTY) {   // ★[T1973] 켬 = 마지막으로 짐승이 든 뒤 지난 날 · 사냥꾼이 이어 있은 날(econ 떠날 값이 읽는다 · 끔 = 이 칸이 안 선다)
      const e = vil.econ, got = vil._t1195Got || 0;   // 든 마리 누계(`_t1195Put`)
      if (typeof e._t1973Empty !== 'number' || e._t1973G0 === undefined) { e._t1973Empty = 0; e._t1973HDays = 0; }   // 첫날(되읽은 세계 포함) = 든 날로 본다(창만큼 유예)
      else if (got > e._t1973G0) e._t1973Empty = 0; else e._t1973Empty++;
      e._t1973G0 = got;
      e._t1973HDays = ((e.counts && e.counts.hunter) || 0) > 0 ? (e._t1973HDays || 0) + 1 : 0;
    }
  }""")
print('ok', root)
