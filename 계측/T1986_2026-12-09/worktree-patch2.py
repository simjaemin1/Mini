import sys
root = sys.argv[1]; p = root + '/sim/economy-sim.js'; s = open(p, encoding='utf8').read()
def rep(a, b):
    global s; assert s.count(a) == 1, a[:70]; s = s.replace(a, b)
rep("(process.env.T1973_HUNT_EMPTY === 'window' || process.env.T1973_HUNT_EMPTY === 'real')) ? process.env.T1973_HUNT_EMPTY : '';",
    "(process.env.T1973_HUNT_EMPTY === 'window' || process.env.T1973_HUNT_EMPTY === 'real' || process.env.T1973_HUNT_EMPTY === 'food')) ? process.env.T1973_HUNT_EMPTY : '';\n"
    "//   ★[T1986 · PM 족보 1377] `food` = `real` 과 같은 문 · 같은 칸 · 곱하는 값만 고기 값 `w('meat')`(재고 0 이면 상한에 붙음) 대신 고기의 먹을 것 몫 × 먹을 것 값\n"
    "//     `storageFoodPer(v, 'meat') × w('food')` — `_t1602ItemVal` 의 먹는 값(`eat`)과 같은 식 · 농부 떠날 값(`opportunityCost` farmer 줄)이 읽는 `w('food')` 그 자. 가죽 · 뼈 등은 안 넣음. 새 수 0.")
rep("  if (T1973_HUNT_EMPTY === 'real' && typeof v._t1973HDays === 'number' && v._t1973HDays >= _t1973Win(v)) {",
    "  if ((T1973_HUNT_EMPTY === 'real' || T1973_HUNT_EMPTY === 'food') && typeof v._t1973HDays === 'number' && v._t1973HDays >= _t1973Win(v)) {")
rep("    if (h >= 1) return Math.min(r, e.meat / h * (typeof w === 'function' ? w('meat') : 1));",
    "    if (h >= 1) return Math.min(r, e.meat / h * (T1973_HUNT_EMPTY === 'food' ? storageFoodPer(v, 'meat') * (typeof w === 'function' ? w('food') : 1) : (typeof w === 'function' ? w('meat') : 1)));   // ★[T1986 food] 먹을 것 자")
open(p, 'w', encoding='utf8').write(s); print('ok', root)
