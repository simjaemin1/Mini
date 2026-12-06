# T1670 — 앞날 장부의 남은 치우침을 줄마다 가른다 (표만 · 새 판 0 · 제품 코드 0 · t1664-ana3.py 를 늘림)
#   python3 -I t1670-ana.py <730날 probe.json> <표 .md>
# 단위: 날치/날 = (곳간 차 금액) ÷ 그날 하루치 pC. 치우침 = 실제 − 예상 의 날 평균.
#   하루 닫힘 lhs = dS − gap = farm + nf − eat − rot − gap, nf = dS − farm + eat + rot(고리 hI 와 같은 값).
#   예상 pN = ⓐ(pF) + ⓑ(흐름) + ⓒ(pCv, 길 위의 짐) − C − pRot.
#   실제 − 예상 = (farm − pF) + (nf − ⓑ − ⓒ) + (C − eat − gap) + (pRot − rot)  → 밭 · 흐름 · 먹음 · 썩음
import sys, os, json, re, subprocess, statistics as st, math
RAW, OUT = sys.argv[1], sys.argv[2]
NAMES = ['농촌9', '농촌14', '광산2', '농촌11', '농촌10', '농촌18', '농촌20']
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
SM = {'spring': {'fertility': 1.10, 'water': 1.0, 'game': 1.05, 'wood': 1.0, 'stone': 1.0},
      'summer': {'fertility': 1.0, 'water': 1.15, 'game': 1.0, 'wood': 1.05, 'stone': 1.0},
      'autumn': {'fertility': 1.15, 'water': 0.95, 'game': 1.0, 'wood': 1.0, 'stone': 1.0},
      'winter': {'fertility': 0.80, 'water': 0.85, 'game': 0.90, 'wood': 0.90, 'stone': 0.95}}
SHAPE = {s: (m['water'] + m['game'] + (m['fertility'] + m['wood'] + m['stone']) / 3) / 3 for s, m in SM.items()}
SEAS = json.loads(subprocess.check_output(['node', '-e', "const C=require('%s/server/calendar');const o=[];for(let d=0;d<1500;d++)o.push(C.seasonOf(d));console.log(JSON.stringify(o))" % ROOT]))
shp = lambda d: SHAPE[SEAS[d]]
fin = lambda a: [x for x in a if x == x]
mean = lambda a: (sum(fin(a)) / len(fin(a))) if fin(a) else float('nan')
med = lambda a: st.median(fin(a)) if fin(a) else float('nan')
sd = lambda a: st.pstdev(fin(a)) if len(fin(a)) > 1 else float('nan')
f = lambda x, p=2: '–' if x != x else '%.*f' % (p, x)
Y1 = 365

def cat(sig):
    fn = sig.split('<')[0]
    if fn.startswith('tickTradeV2Steps'): return 'tstep'
    if re.match(r'(_caravanTrade|_homeDepositV2|_caravanStepV2|tickCaravansV2|_xz|basket)', fn) or 'tickCaravansV2' in sig or 'settleMarketsV2' in sig: return 'road'
    return 'x'

def deepest(hx, lo, hi):
    pk, dd = -1e18, 0.0
    for d in range(lo, hi):
        h = hx.get(d)
        if h is None: continue
        if h > pk: pk = h
        elif pk - h > dd: dd = pk - h
    return dd

def hist(series, dd, hL, Y, shape=True, pcs=None):
    """흐름함수 읽기 — 둘째 해부터 지난해 같은 날 · 첫 해는 이력 평균 × 철 모양. 못 읽으면 None."""
    b = dd - Y
    if hL >= Y and b in series: return series[b], 'ly', (pcs.get(b) if pcs else None)
    if hL > 0:
        a = gs = 0.0; ps = []
        for k in range(1, min(hL, Y) + 1):
            if (dd - k) in series:
                a += series[dd - k]; gs += shp(dd - k)
                if pcs and (dd - k) in pcs: ps.append(pcs[dd - k])
        if gs > 0: return (a / gs) * shp(dd), 'mean', (sum(ps) / len(ps) if ps else None)
    return None, 'old', None

CANDS = ['old', 'oldCap', 'oneAbs', 'oneCap', 'm1Abs', 'm1Cap', 'm2Abs', 'm2Cap']
# old = 옛(ⓑ 그대로) · oldCap = 옛 ⓑ 를 1인 몫으로 · oneAbs = 한 자리 · 절대 양 · oneCap = 한 자리 · 1인 몫
# m1 = ㉮ 이력에서 ⓒ 가 본 도착 짐을 빼고 ⓒ 를 더함 · m2 = ㉯ ⓒ 를 안 더함 (둘 다 한 자리 흐름 · Abs/Cap 둘)

def run(rec, j, Dr):
    nfp, nfa, pcs, arp, olp, sp, nfp2, nfa2 = ({} for _ in range(8))
    S = {c: dict(x=0.0, hx={}, dx=[]) for c in CANDS}
    prev = None; hL = 0
    EV, rows = [], []
    def reset():
        nonlocal prev, hL
        for d_ in (nfp, nfa, pcs, arp, olp, sp, nfp2, nfa2): d_.clear()
        for c in CANDS: S[c]['x'] = 0.0; S[c]['hx'].clear()
        prev = None; hL = 0
    for i, day in enumerate(rec['days']):
        V = day['V']; d = V['d'][j]
        if d is None or (prev is not None and d < prev):
            reset()
            if d is None: continue
        L = V['L'][j]
        if L is not None and L['d'] == d and L['pC'] > 0 and prev is not None and d - prev == 1:
            dd = d - 1; pC = L['pC']; pF, pNf, pCv, C, pRot = L['parts']
            Y = V['Y'][j] if V['Y'][j] else 365
            nf = L['dS'] - L['farm'] + L['eat'] + L['rot']
            lhs = L['dS'] - L['gap']
            ar = at_ = ol = 0.0
            for kk_, vv_ in L['sg'].items():
                kk_ = int(kk_); c_ = CAT[kk_ // 2]
                if c_ == 'road' and kk_ % 2 == 0: ar += vv_
                elif c_ == 'road': ol += vv_
                elif c_ == 'tstep':
                    ol += vv_
                    if kk_ % 2 == 0: at_ += vv_
            ar /= pC; ol /= pC; at_ /= pC
            pcv = pCv / pC
            base_rest = pF + pCv * 0 - C - pRot
            # 흐름 후보
            fo, mode, _ = hist(nfp, dd, hL, Y)
            fa, _, _ = hist(nfa, dd, hL, Y)
            f2p, _, _ = hist(nfp2, dd, hL, Y)
            f2a, _, _ = hist(nfa2, dd, hL, Y)
            _, _, pch = hist(nfa, dd, hL, Y, pcs=pcs)
            fpp = fo if fo is not None else pNf / pC
            fab = fa if fa is not None else pNf
            f2pp = f2p if f2p is not None else (pNf / pC - 0.0)
            f2ab = f2a if f2a is not None else pNf
            scale = (pC / pch) if (pch and pch > 0) else 1.0
            pred = {
                'old': pF + pNf + pCv - C - pRot,
                'oldCap': pF + pNf * scale + pCv - C - pRot,
                'oneAbs': pF + fab + pCv - C - pRot,
                'oneCap': pF + fpp * pC + pCv - C - pRot,
                'm1Abs': pF + f2ab + pCv - C - pRot,
                'm1Cap': pF + f2pp * pC + pCv - C - pRot,
                'm2Abs': pF + fab - C - pRot,
                'm2Cap': pF + fpp * pC - C - pRot,
            }
            for c in CANDS:
                dx = (lhs - pred[c]) / pC
                S[c]['x'] += dx; S[c]['dx'].append((dd, dx)); S[c]['hx'][dd] = S[c]['x']
            # 갈래 (oneCap 기준)
            Ah, _, _ = hist(arp, dd, hL, Y); Oh, _, _ = hist(olp, dd, hL, Y)
            EV.append(dict(dd=dd, mode=mode, rN=(lhs - pred['oneCap']) / pC, pcv=pcv, At=ar, Ah=Ah, Ot=ol, Oh=Oh,
                           field=(L['farm'] - pF) / pC, eat=(C - L['eat'] - L['gap']) / pC, rot=(pRot - L['rot']) / pC,
                           Atst=at_, pC=pC))
            arp[dd] = ar; olp[dd] = ol; nfp[dd] = nf / pC; nfa[dd] = nf; pcs[dd] = pC
            seen = min(pcv, ar)
            sp[dd] = seen; nfp2[dd] = nf / pC - seen; nfa2[dd] = nfp2[dd] * pC
            hL = min(366, hL + 1)
        else:
            if prev is not None and d > prev:
                for k in range(prev, d):
                    for c in CANDS:
                        if k not in S[c]['hx']: S[c]['hx'][k] = S[c]['x']
                hL = min(366, hL + (d - prev))
            elif prev is None:
                hL = V['hL'][j] or 0
        prev = d
        q, mw, t9d, t9n, kk = V['q'][j], V['mw'][j], V['t9d'][j], V['t9n'][j], V['k'][j]
        if q is None or t9d != d or not t9n or kk is None: continue
        Yv, Sv, H = V['Y'][j], V['S'][j], V['H'][j]
        Lh = min(V['hL'][j], Yv); w = Lh / Yv
        bf = {c: w * (deepest(S[c]['hx'], d - Lh, d) if Lh > 0 else 0) + (1 - w) * Dr for c in CANDS}
        rows.append(dict(d=d, N=t9n, den=H + 1, bf=bf, probe_bf=V['bf'][j]))
    return S, EV, rows

def yrs(dxl):
    r = {}
    for y, (lo, hi) in {1: (0, Y1), 2: (Y1, 2 * Y1), 12: (0, 2 * Y1)}.items():
        v = [a for dd, a in dxl if lo <= dd < hi]
        r[y] = (mean(v), len(v))
    return r

def main():
    rec = json.load(open(RAW)); Dr = rec.get('Dr') or 0.0
    global CAT
    CAT = [cat(x) for x in rec['sigs']]
    R = {}
    for j, nm in enumerate(rec['vil']):
        S, EV, rows = run(rec, j, Dr)
        if len(EV) < 60: continue
        R[nm] = dict(S=S, EV=EV, rows=rows)
    o = []
    o.append('# T1670 — 앞날 장부의 남은 치우침을 줄마다 가른다 (시드 1020 × 730날 원자료 · T1619 켬 · 표만 · 새 판 0 · 제품 코드 0)\n')
    o.append('원자료 `/tmp/t1664raw2/Y2_1020/probe.json`(T1664 계측기). 단위 날치/날 = 곳간 차 금액 ÷ 그날 하루치. 새 식 = T1664 덧붙임의 ㄱ + ㄴ(한 자리 · 1인 몫 · `oneCap`). 해 1 = 0 ~ 364날 · 해 2 = 365 ~ 729날. 고비 일곱 = 농촌9 · 14 · 광산2 · 농촌11 · 10 · 18 · 20. "가운데" = 마을마다 평균을 낸 뒤 마을들의 가운데값(부호 있음).')
    chk = max((abs(r['bf']['old'] - r['probe_bf']) for nm in NAMES if nm in R for r in R[nm]['rows']), default=float('nan'))
    o.append('재현 검사: 옛 식 여유분 ↔ probe `bf` 최대 차 %.3f(칸 반올림 0.1) · 날 수 일곱 %d\n' % (chk, sum(len(R[n]['rows']) for n in NAMES if n in R)))
    # ---------- 1. 갈래
    o.append('## 1. 남은 치우침(새 식 `oneCap`) 줄로 가르기 — 식: 치우침 = (a) 겹침 + 넘는 몫 + (A − Ah) + (O − Oh) + 밭 + 먹음 + 썩음 + 그 밖\n')
    o.append('· ⓒ = 길 위의 짐 예상(`_t1452Cv`) · A = 그날 길 위에서 실제로 들어온 것(캐러밴 정산 · 귀환 입고) · Ah = 이력이 읽은 A(같은 함수) · O = 나간 것(정산 + 거래 걸음 순) · Oh = 이력이 읽은 O.')
    o.append('· **(a) 겹침** = −min(ⓒ, Ah) · **넘는 몫** = −max(0, ⓒ − Ah) · **두 번 센 짐 합 = (a) + 넘는 몫 = −ⓒ**(항등). 밭 = 실제 거둠 − 예상 ⓐ · 먹음 = 하루치 − (먹은 것 + 못 먹은 몫) · 썩음 = 썩음 율 × 곳간 − 실제 · **그 밖** = 나머지(사냥 · 채집 · 물고기 · 생계 소비 등 길 밖 흐름이 이력과 다른 몫 + 길 밖 들어옴).')
    o.append('· 이력 없는 날(첫 날) 뺌 · 행 = 마을 × 해.\n')
    hdr = '| 마을 | 해 | 날 수 | 치우침 | **두 번 센 짐 합(−ⓒ)** | 그 안 (a) 겹침 | 그 안 넘는 몫 | 들어옴 달라짐(A−Ah) | 나감 달라짐(O−Oh) | 밭 | 먹음 | 썩음 | 그 밖 | 합−치우침 | 절반 넘는 줄 |'
    o.append(hdr); o.append('|' + '---|' * 15)
    SPL = {}
    def split(evs):
        n = len(evs)
        rn = mean([e['rN'] for e in evs]); pcv = mean([e['pcv'] for e in evs])
        a = mean([-min(e['pcv'], e['Ah']) for e in evs]); ex = mean([-max(0, e['pcv'] - e['Ah']) for e in evs])
        dA = mean([e['At'] - e['Ah'] for e in evs]); dO = mean([e['Ot'] - e['Oh'] for e in evs])
        fl = mean([e['field'] for e in evs]); ea = mean([e['eat'] for e in evs]); ro = mean([e['rot'] for e in evs])
        ot = rn - (a + ex + dA + dO + fl + ea + ro)
        return dict(n=n, rn=rn, dbl=a + ex, a=a, ex=ex, dA=dA, dO=dO, field=fl, eat=ea, rot=ro, other=ot, pcv=pcv)
    lines = [('두 번 센 짐 합', 'dbl'), ('들어옴 달라짐', 'dA'), ('나감 달라짐', 'dO'), ('밭', 'field'), ('먹음', 'eat'), ('썩음', 'rot'), ('그 밖', 'other')]
    def half(s):
        r = s['rn']; hs = []
        for lab, k in lines:
            if r != 0 and s[k] * r > 0 and abs(s[k]) / abs(r) > 0.5: hs.append('%s(%d %%)' % (lab, round(100 * s[k] / r)))
        return ' · '.join(hs) if hs else '없음'
    for nm in NAMES + ['*']:
        for y, (lo, hi) in {1: (0, Y1), 2: (Y1, 2 * Y1)}.items():
            ev = []
            for n2 in (NAMES if nm == '*' else [nm]):
                if n2 in R: ev += [e for e in R[n2]['EV'] if lo <= e['dd'] < hi and e['Ah'] is not None and e['Oh'] is not None]
            if len(ev) < 30: continue
            s = split(ev); SPL[(nm, y)] = s
            o.append('| %s | %d | %d | %s | **%s** | %s | %s | %s | %s | %s | %s | %s | %s | %s | %s |' % ('일곱 합침' if nm == '*' else nm, y, s['n'], f(s['rn']), f(s['dbl']), f(s['a']), f(s['ex']), f(s['dA']), f(s['dO']), f(s['field']), f(s['eat']), f(s['rot']), f(s['other']), f(s['rn'] - (s['dbl'] + s['dA'] + s['dO'] + s['field'] + s['eat'] + s['rot'] + s['other']), 3), half(s)))
    o.append('')
    GM = {}
    for y in (1, 2):
        rr = [SPL[(nm, y)] for nm in NAMES if (nm, y) in SPL]
        if not rr: continue
        g = {k: med([r[k] for r in rr]) for k in ('rn', 'dbl', 'a', 'ex', 'dA', 'dO', 'field', 'eat', 'rot', 'other', 'pcv')}
        GM[y] = g
        o.append('**고비 가운데 해 %d(%d 마을, 마을들의 가운데값)**: 치우침 %s = 두 번 센 짐 합 %s (그 안 겹침 %s · 넘는 몫 %s) + 들어옴 달라짐 %s + 나감 달라짐 %s + 밭 %s + 먹음 %s + 썩음 %s + 그 밖 %s (가운데끼리라 합이 꼭 맞지는 않음 · ⓒ 평균 %s)' % (y, len(rr), f(g['rn']), f(g['dbl']), f(g['a']), f(g['ex']), f(g['dA']), f(g['dO']), f(g['field']), f(g['eat']), f(g['rot']), f(g['other']), f(g['pcv'])))
    o.append('')
    o.append('**읽는 법**: "두 번 센 짐 합" 은 ⓒ 전체다(항등) — 이력 nf 가 이미 들어온 짐을 담는데 ⓒ 를 또 얹으니 그 만큼 예상이 크다. 그러나 같은 짐이 실제로 오면 (들어옴 달라짐) 이 되돌려 준다. 두 칸을 더한 **A − Ah − ⓒ**(= 짐 예상 오차)가 실제 순 효과다:\n')
    o.append('| 마을(일곱 합침) | 해 | ⓒ 평균 | A 평균 | Ah 평균 | A − Ah − ⓒ (짐 예상 오차) | 나감 달라짐 | 길 밖 흐름(밭 · 먹음 · 썩음 · 그 밖 합) |'); o.append('|' + '---|' * 8)
    for y in (1, 2):
        ev = []
        for n2 in NAMES:
            if n2 in R: ev += [e for e in R[n2]['EV'] if (0 if y == 1 else Y1) <= e['dd'] < (Y1 if y == 1 else 2 * Y1) and e['Ah'] is not None and e['Oh'] is not None]
        s = split(ev)
        o.append('| 일곱 합침 | %d | %s | %s | %s | **%s** | %s | %s |' % (y, f(mean([e['pcv'] for e in ev])), f(mean([e['At'] for e in ev])), f(mean([e['Ah'] for e in ev])), f(s['dA'] + s['dbl']), f(s['dO']), f(s['field'] + s['eat'] + s['rot'] + s['other'])))
    o.append('')
    # ---------- 2. 2x2
    o.append('## 2. ㄱ 과 ㄴ 을 따로 — 2 × 2 (치우침 날치/날 · 같은 날 · 같은 곳간 · 식만 바꿔 댐)\n')
    o.append('· 옛 = 장부가 실제로 읽은 ⓑ(probe 그대로). 한 자리 = 흐름 하나(첫 해 이력 전부 평균 × 철 모양 · 둘째 해부터 지난해 같은 날)를 하루 예상 · 앞날 걸음 · 문이 같이 읽는 것(ㄱ).')
    o.append('· 절대 양 = 흐름 이력을 그날 크기 그대로 쌓음 · 1인 몫 = 그날 하루치로 나눠 쌓고 오늘 하루치를 곱함(ㄴ).')
    o.append('· **한 칸의 어림**: (옛 · 1인 몫)은 장부가 읽은 옛 ⓑ 에 (오늘 하루치 ÷ 이력 날 하루치)를 곱한 것 — 첫 해 ⓑ 는 (가) 흐름식이라 이력 평균 하루치로 어림(근사). 나머지 세 칸은 정확.\n')
    def vill_stats(c):
        out = {}
        for nm in R:
            out[nm] = yrs(R[nm]['S'][c]['dx'])
        return out
    VS = {c: vill_stats(c) for c in CANDS}
    def cell(c):
        v = VS[c]
        hi = {k: med([abs(v[nm][k][0]) for nm in NAMES if nm in v and v[nm][k][1] > 30]) for k in (1, 2, 12)}
        al = {k: med([v[nm][k][0] for nm in v if v[nm][k][1] > 30]) for k in (1, 2, 12)}
        return hi, al, len([nm for nm in v if v[nm][12][1] > 60])
    o.append('| | 절대 양 | 1인 몫 |'); o.append('|---|---|---|')
    names2 = {'old': '옛 예상', 'oneAbs': '한 자리'}
    cells = {c: cell(c) for c in CANDS}
    def fmt(c):
        hi, al, n = cells[c]
        return '고비 일곱 \\|치우침\\| 가운데 해1 %s · 해2 %s · **두 해 %s** / 전 마을(%d) 부호 있는 가운데 해1 %s · 해2 %s · **두 해 %s**' % (f(hi[1]), f(hi[2]), f(hi[12]), n, f(al[1]), f(al[2]), f(al[12]))
    o.append('| 옛 예상 | %s | %s |' % (fmt('old'), fmt('oldCap')))
    o.append('| 한 자리 | %s | %s |' % (fmt('oneAbs'), fmt('oneCap')))
    o.append('')
    o.append('(옛 · 절대 = 지금의 장부 = T1664 표의 해 1 · 해 2 값. 한 자리 · 1인 몫 = T1664 덧붙임의 "새". 고비 \\|치우침\\| 두 해 기준 절반 = %s.)\n' % f(cells['old'][0][12] / 2))
    ci = lambda c, k: cells[c][0][k]
    o.append('줄별 마을 값(두 해 평균 · 날치/날):\n')
    o.append('| 마을 | 옛·절대 | 옛·1인 | 한 자리·절대 | 한 자리·1인 |'); o.append('|---|---|---|---|---|')
    for nm in NAMES:
        if nm in R: o.append('| %s | %s | %s | %s | %s |' % (nm, *[f(VS[c][nm][12][0]) for c in ('old', 'oldCap', 'oneAbs', 'oneCap')]))
    o.append('')
    gA = lambda c, k: ci(c, k)
    # ---------- 3. 짐이 며칠 앞서 보이나
    o.append('## 3. 길 위의 짐이 며칠 앞서 보이는가 · ⓒ 가 아예 못 보는 들어옴\n')
    o.append('**칸이 없다**: probe 는 날마다 "그날 도착분 ⓒ"(`_t1452Cv(v, d0−1)[d0]` = 그날 아침 길 위 목록 중 그날 닿는 몫)만 적고, 이틀 · 사흘 앞의 목록(도착 날별 지도)은 안 적는다. 그래서 k = 1 · 2 · 3 · 5 · 10 · 30 날 전에 이미 목록에 있던 몫은 **이 원자료로 못 잰다**(새 판 0). 잴 수 있는 것은 도착 **당일 아침**(k = 0) 가림뿐이다. k ≥ 1 은 계측기에 "아침마다 `_t1452Cv` 도착 날별 지도 전체" 칸을 더한 한 판(시드 1020 × 730날 · 약 1시간)이 필요하다.\n')
    o.append('당일 아침에 ⓒ 가 본 몫 = Σ min(ⓒ, A길) ÷ Σ A(날치/날 · 마을 날 합). A길 = 길 위(캐러밴 정산 · 귀환 입고)에서 곳간에 들어온 먹을 것 · A걸음 = 시장 거래 걸음에서 들어온 것(`economy-sim-v2.js:2669` 쪽 · ⓒ 가 세지 않는 길). 둘 다 먹을 것 환산.\n')
    o.append('| 마을 | 날 수 | A길 평균 | A걸음 평균 | ⓒ 평균 | 당일 본 몫 = Σmin(ⓒ,A길)÷Σ(A길+A걸음) | A길 중 ⓒ 가 못 본 몫 | A걸음(ⓒ 가 아예 못 보는 길) 몫 | ⓒ 가 못 보는 들어옴 합 | A길>0 인 날 중 ⓒ=0 인 날 |'); o.append('|' + '---|' * 10)
    def vis(evs):
        aR = sum(e['At'] for e in evs); aS = sum(e['Atst'] for e in evs); cv = sum(e['pcv'] for e in evs)
        sn = sum(min(e['pcv'], e['At']) for e in evs); n = len(evs)
        tot = aR + aS
        d1 = [e for e in evs if e['At'] > 1e-9]
        z = (sum(1 for e in d1 if e['pcv'] <= 1e-9) / len(d1)) if d1 else float('nan')
        return n, aR / n, aS / n, cv / n, (sn / tot if tot > 0 else float('nan')), (1 - sn / aR if aR > 0 else float('nan')), (aS / tot if tot > 0 else float('nan')), (1 - sn / tot if tot > 0 else float('nan')), z
    VIS = {}
    for nm in NAMES + ['*', '**']:
        if nm == '*': ev = [e for n2 in NAMES if n2 in R for e in R[n2]['EV']]
        elif nm == '**': ev = [e for n2 in R for e in R[n2]['EV']]
        else:
            if nm not in R: continue
            ev = R[nm]['EV']
        n, aR, aS, cv, sn, un, ps, unall, z = vis(ev); VIS[nm] = (sn, un, ps, unall)
        o.append('| %s | %d | %s | %s | %s | %s | %s | %s | **%s** | %s |' % ({'*': '고비 일곱 합침', '**': '전 마을 합침'}.get(nm, nm), n, f(aR), f(aS), f(cv), f(sn, 3), f(un, 3), f(ps, 3), f(unall, 3), f(z, 3)))
    o.append('')
    # ---------- 4. 후보
    o.append('## 4. 후보 둘을 하루 예상에 대 본다 (한 자리 흐름 위 · 절대 양 / 1인 몫 둘 다)\n')
    o.append('· **㉮ 겹치지 않게**: 이력에 쌓는 흐름에서 그날 ⓒ 가 본 도착 짐(min(ⓒ, A길))을 빼 쌓고, 예상 = ⓐ + 그 이력 + ⓒ − 하루치 − 썩음.')
    o.append('· **㉯ ⓒ 를 얹지 않게**: 예상 = ⓐ + 흐름(짐까지 든 이력) − 하루치 − 썩음 (ⓒ 는 안 더함).')
    o.append('· 여유분 = 날마다 문턱이 셈된 날(고비 일곱 · 시드 1020 · 2245 날)의 날치/인 가운데(`bf × N ÷ (집 사람+1)`) · 새 x 줄에서 정확히 다시 셈. 흩어짐 = 날 차 x 의 표준편차(날치/날) — 짐이 오는 날(A길 > 0)과 안 오는 날을 따로.\n')
    # 흩어짐을 위해 날 표지가 필요 — dd → A길 로 맞춘다
    def scat(c, nm, arr):
        ev = {e['dd']: e for e in R[nm]['EV']}
        v = [x for dd, x in R[nm]['S'][c]['dx'] if dd in ev and ((ev[dd]['At'] > 1e-9) == arr)]
        return sd(v)
    def buf_of(c, nm):
        return [r['bf'][c] * r['N'] / r['den'] for r in R[nm]['rows']]
    o.append('| 후보 | 고비 일곱 \\|치우침\\| 가운데 (두 해 · 절반 %s) | 해 1 | 해 2 | 전 마을(%d) 부호 있는 가운데 두 해 | 해 1 | 해 2 | 여유분 일곱 가운데(옛 %s) | 농촌20 여유분(옛 %s) | x 흩어짐 일곱 가운데 · 짐 오는 날 | 짐 안 오는 날 |' % (f(cells['old'][0][12] / 2), cells['old'][2], f(med([v for nm in NAMES if nm in R for v in buf_of('old', nm)]), 1), f(med(buf_of('old', '농촌20')), 1)))
    o.append('|' + '---|' * 11)
    labels = [('old', '옛(지금 장부)'), ('oneAbs', '한 자리 · 절대'), ('oneCap', '한 자리 · 1인 몫'), ('m1Abs', '㉮ 겹치지 않게 · 절대'), ('m1Cap', '㉮ 겹치지 않게 · 1인 몫'), ('m2Abs', '㉯ ⓒ 안 얹음 · 절대'), ('m2Cap', '㉯ ⓒ 안 얹음 · 1인 몫')]
    for c, lab in labels:
        hi, al, n = cells[c] if c in cells else cell(c)
        bu = med([v for nm in NAMES if nm in R for v in buf_of(c, nm)])
        b20 = med(buf_of(c, '농촌20'))
        s1 = med([scat(c, nm, True) for nm in NAMES if nm in R]); s0 = med([scat(c, nm, False) for nm in NAMES if nm in R])
        o.append('| %s | **%s** | %s | %s | **%s** | %s | %s | %s | %s | %s | %s |' % (lab, f(hi[12]), f(hi[1]), f(hi[2]), f(al[12]), f(al[1]), f(al[2]), f(bu, 1), f(b20, 1), f(s1), f(s0)))
    o.append('')
    o.append('마을별(두 해 평균 치우침 · 날치/날):\n')
    o.append('| 마을 | 옛 | 한 자리·절대 | 한 자리·1인 | ㉮ 절대 | ㉮ 1인 | ㉯ 절대 | ㉯ 1인 |'); o.append('|---|---|---|---|---|---|---|---|')
    for nm in NAMES:
        if nm in R: o.append('| %s | %s |' % (nm, ' | '.join(f(VS[c][nm][12][0]) for c in ('old', 'oneAbs', 'oneCap', 'm1Abs', 'm1Cap', 'm2Abs', 'm2Cap'))))
    o.append('')
    open(OUT, 'w').write('\n'.join(o) + '\n')
    print('\n'.join(o))
main()
