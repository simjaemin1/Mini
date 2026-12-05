# T1645 할 일 1 — 문턱 높이 표(지금 꼴 ↔ ⓐ ↔ ⓐ+ⓑ) · 계측기 t1645-probe.js 의 probe.json 위에서 식만 대 본다(새 판 없이).
#   python3 -I t1645-ana.py <raw 폴더(NEW_1020/probe.json …)> <표 출력 .md>
#   높이(날치/인) = q ÷ ((집 사람 H+1) × 하루 1인 식량 D)  — `t1297NeedDays` 가 문 쪽에 건네는 값과 같은 단위. 문 몫 r = min(1, 곳간 fe ÷ q) (t1306Ratio).
#   식(sim/economy-sim.js t1619NeedFood): q = max(0, S − minW) + buf × C · buf = w × (한 해 안 꼭대기→바닥 가장 깊은 차 dd) + (1−w) × 가뭄 Dr · w = min(hL,Y)/Y · C = N × D.
#   · 지금 꼴(cur) = 위 식을 장부 x 줄(`hX` · 이미 날치 = 차 ÷ 그날 하루치 pC)에서 다시 셈 → probe 의 q 와 견준다(재현 검사).
#   · ⓐ = "차를 그날 하루치로 나눠 날치로 쌓고 오늘 하루치를 곱해 읽는다". 코드는 이미 그렇다(x += 차 ÷ pC · q += buf × C) → ⓐ ≡ cur (이 스크립트가 같음을 보인다).
#     견줌으로 "ⓐ0" = 차를 금액 그대로 쌓고 금액 그대로 읽는 꼴(카드 §왜 가 가정한 종전 꼴 — 코드에는 없다)도 같이 낸다.
#   · ⓐ+ⓑ = 한 해 덩이(Y 날)로 끊어 덩이마다 가장 깊은 차의 평균(온전한 덩이만) · 이력이 한 해가 안 되면 지금과 같은 w 섞음. 이력 730날이면 덩이는 많아야 둘(한 해 뒤부터 하나, 730날 끝에서야 둘).
import sys, os, json, statistics as st
RAW, OUT = sys.argv[1], sys.argv[2]
D = 1.0   # DAILY_FOOD_CONSUMPTION (probe 의 pC = N × D 에서 검증)
NAMES = ['농촌9', '농촌14', '광산2', '농촌11', '농촌10', '농촌18', '농촌20']
SEEDS = [1020, 7, 42]

def deepest(arr):
    pk, dd = -1e18, 0.0
    for x in arr:
        if x > pk: pk = x
        elif pk - x > dd: dd = pk - x
    return dd

def per_village(rec, j):
    """마을 j 의 날마다 칸 → 목록(날 i · q_probe · 세 꼴의 q · 높이 · 문 몫)."""
    Dr = rec.get('Dr') or 0.0
    hx, ha, pcs = {}, {}, {}   # 날 d → x(날치) · 금액선 · (장부 날 d 의 pC)
    prev, A, first = None, 0.0, None
    out = []
    for i, day in enumerate(rec['days']):
        V = day['V']
        d, x, pC = V['d'][j], V['x'][j], V['pC'][j]
        if d is None:
            hx, ha, pcs, prev, A, first = {}, {}, {}, None, 0.0, None
            continue
        if prev is not None and d < prev:
            hx, ha, pcs, prev, A, first = {}, {}, {}, None, 0.0, None
        if first is None: first = d
        if prev is not None and d > prev:
            if d - prev == 1 and pcs.get(prev):
                A += (x - xprev) * pcs[prev]   # 그날 차(금액) = Δx × 어제 하루치
            for k in range(prev, d): hx[k] = x; ha[k] = A
        pcs[d] = pC; prev = d; xprev = x
        # 신선한 문턱(그날 장부로 셈한 것)만
        q, mw, bf, t9d, t9n = V['q'][j], V['mw'][j], V['bf'][j], V['t9d'][j], V['t9n'][j]
        if q is None or t9d != d or not t9n: continue
        Y, S, H, fe = V['Y'][j], V['S'][j], V['H'][j], V['fe'][j]
        L = min(V['hL'][j], Y); w = L / Y; C = t9n * D
        base = max(0.0, S - mw)
        win = [hx[k] for k in range(d - L, d) if k in hx] if L > 0 else []
        buf_cur = w * deepest(win) + (1 - w) * Dr
        q_cur = base + buf_cur * C
        # ⓐ0 금액 꼴
        wa = [ha[k] for k in range(d - L, d) if k in ha] if L > 0 else []
        q_a0 = base + w * deepest(wa) + (1 - w) * Dr * C
        # ⓐ+ⓑ
        Lh = d - first
        if Lh >= Y:
            bl, j2 = [], 0
            while d - (j2 + 1) * Y >= first:
                bl.append(deepest([hx[k] for k in range(d - (j2 + 1) * Y, d - j2 * Y) if k in hx])); j2 += 1
            buf_b = sum(bl) / len(bl)
        else:
            buf_b = buf_cur
        q_b = base + buf_b * C
        den = (H + 1) * D
        out.append(dict(i=i, d=d, n=V['n'][j], fe=fe, q=q, qc=q_cur, qa0=q_a0, qb=q_b, base=base, buf=buf_cur, bufb=buf_b, bfp=bf,
                        den=den, rp=V['r'][j], w=w, C=C, Lh=Lh))
    return out

def r_of(fe, q): return 1.0 if not (fe < q) else max(0.0, min(1.0, fe / q))
def med(a): return st.median(a) if a else float('nan')
def mean(a): return sum(a) / len(a) if a else float('nan')
def f(x, p=1): return '–' if x != x else ('%.*f' % (p, x))

recs = {}
for s in SEEDS:
    p = os.path.join(RAW, 'NEW_%d' % s, 'probe.json')
    if os.path.exists(p): recs[s] = json.load(open(p))
rows, pool = [], {}
chk = dict(q_max=0.0, q_rel=0.0, buf_max=0.0, n=0, a0_diff_med=[])
for s, rec in recs.items():
    names = rec['vil']
    for nm in NAMES:
        if nm not in names: continue
        j = names.index(nm)
        L = per_village(rec, j)
        for e in L:
            chk['n'] += 1
            chk['q_max'] = max(chk['q_max'], abs(e['qc'] - e['q'])); chk['q_rel'] = max(chk['q_rel'], abs(e['qc'] - e['q']) / max(1.0, e['q']))
            chk['buf_max'] = max(chk['buf_max'], abs(e['buf'] - e['bfp']))
        pool.setdefault(s, {})[nm] = L
        rows.append((s, nm, L))

def stats(L, first80=False):
    if first80: L = [e for e in L if e['i'] < 80]
    if not L: return None
    h = lambda k: [e[k] / e['den'] for e in L]
    return dict(n=len(L), hp=med(h('q')), hc=med(h('qc')), ha0=med(h('qa0')), hb=med(h('qb')),
                mx=max(h('q')), mxc=max(h('qc')), mxb=max(h('qb')),
                rp=mean([r_of(e['fe'], e['q']) for e in L]), rc=mean([r_of(e['fe'], e['qc']) for e in L]),
                ra0=mean([r_of(e['fe'], e['qa0']) for e in L]), rb=mean([r_of(e['fe'], e['qb']) for e in L]),
                base=med([e['base'] / e['den'] for e in L]), buf=med([e['buf'] * e['C'] / e['den'] for e in L]),
                bufd=med([e['buf'] for e in L]))

o = []
o.append('# T1645 할 일 1 · 문턱표 — 지금 꼴 ↔ ⓐ ↔ ⓐ+ⓑ (T1619 켬 판 730날 × 시드 1020 · 7 · 42 · 계측기 t1645-probe 다시 돌린 판 위에서 식만 대 봄)\n')
o.append('높이 = 날치/인 = q ÷ ((집 사람+1) × 하루 1인 식량) · 문 몫 = min(1, 곳간 ÷ q) · 같은 날 · 같은 곳간에 식만 바꿔 대 본 것(되먹임 없음 — 문이 열리면 곳간이 줄어 다시 달라질 수 있다). '
         '날 = 그날 장부로 문턱이 셈된 날(`t19.day == 장부 날`)만. 7 고비 마을 = 농촌9 · 농촌14 · 광산2 · 농촌11 · 농촌10 · 농촌18 · 농촌20.\n')
o.append('## 0. 재현 검사(지금 꼴 식을 장부 x 줄에서 다시 셈 ↔ probe 의 q)\n')
o.append('- 비교한 마을·날 %d · **q 최대 차 %.3f (상대 %.5f)** · 여유분 buf 최대 차 %.4f (칸 반올림 0.1 · 1/1000 안)\n' % (chk['n'], chk['q_max'], chk['q_rel'], chk['buf_max']))
o.append('')
o.append('## 1. 마을 × 시드 (높이 가운데 / 가장 높은 날 · 날치/인)\n')
o.append('| 시드 | 마을 | 날 수 | 지금 꼴 가운데 | ⓐ 가운데 | ⓐ0(금액 꼴) 가운데 | ⓐ+ⓑ 가운데 | 지금 꼴 최고 | ⓐ+ⓑ 최고 | 문 몫 평균(실제 probe) | 문 몫 지금 꼴(재셈) | ⓐ0 | ⓐ+ⓑ | 그 가운데 (S−minW) | 그 가운데 여유분 몫 | 여유분 buf 가운데(날치 · 마을 하루치 단위) |')
o.append('|' + '---|' * 16)
for s, nm, L in rows:
    t = stats(L)
    if not t: continue
    o.append('| %d | %s | %d | %s | %s | %s | %s | %s | %s | %s | %s | %s | %s | %s | %s | %s |' % (s, nm, t['n'], f(t['hc']), f(t['hc']), f(t['ha0']), f(t['hb']), f(t['mxc']), f(t['mxb']),
             f(t['rp'], 3), f(t['rc'], 3), f(t['ra0'], 3), f(t['rb'], 3), f(t['base']), f(t['buf']), f(t['bufd'])))
o.append('\n## 2. 시드별 · 전체 (고비 일곱 마을을 날 · 마을째 묶음)\n')
o.append('| 묶음 | 날 수 | 지금 꼴 가운데 | ⓐ 가운데 | ⓐ0 가운데 | ⓐ+ⓑ 가운데 | 지금 꼴 최고 | ⓐ+ⓑ 최고 | 문 몫 평균 실제 | 지금 꼴 | ⓐ0 | ⓐ+ⓑ | (S−minW) 가운데 | 여유분 몫 가운데 |')
o.append('|' + '---|' * 14)
allL = []
verdict = {}
for s in list(recs) + ['전체']:
    L = [e for nm, Ls in pool.get(s, {}).items() for e in Ls] if s != '전체' else allL
    if s != '전체': allL += L
    t = stats(L)
    if not t: continue
    verdict[s] = t
    o.append('| %s | %d | %s | %s | %s | %s | %s | %s | %s | %s | %s | %s | %s | %s |' % (s, t['n'], f(t['hc']), f(t['hc']), f(t['ha0']), f(t['hb']), f(t['mxc']), f(t['mxb']),
             f(t['rp'], 3), f(t['rc'], 3), f(t['ra0'], 3), f(t['rb'], 3), f(t['base']), f(t['buf'])))
o.append('\n## 3. 농촌18 처음 80날 문 몫(평균)\n')
o.append('| 시드 | 날 수 | 문 몫 실제(probe) | 지금 꼴 재셈 | ⓐ0 | ⓐ+ⓑ | 높이 가운데(지금 꼴) |')
o.append('|' + '---|' * 7)
for s in recs:
    L = pool.get(s, {}).get('농촌18')
    t = stats(L, True) if L else None
    if t: o.append('| %d | %d | %s | %s | %s | %s | %s |' % (s, t['n'], f(t['rp'], 3), f(t['rc'], 3), f(t['ra0'], 3), f(t['rb'], 3), f(t['hc'])))
o.append('\n## 4. 판정\n')
for s, t in verdict.items():
    o.append('- 시드 %s: ⓐ+ⓑ 가운데 **%s 날치/인** %s 120 · ⓐ 가운데 %s (옛 문 30 ~ 90 의 두 배 = 180 이내 %s) · 지금 꼴과 ⓐ 차 0 (같은 식)' % (
        s, f(t['hb']), '>' if t['hb'] > 120 else '≤', f(t['hc']), '예' if t['hc'] <= 180 else '아니오'))
if '전체' in verdict:
    t = verdict['전체']
    o.append('\n**정지 조건(ⓐ+ⓑ 가운데 > 120 날치): %s** (전체 가운데 %s)' % ('걸림' if t['hb'] > 120 else '안 걸림', f(t['hb'])))
open(OUT, 'w').write('\n'.join(o) + '\n')
print('\n'.join(o[:12]))
