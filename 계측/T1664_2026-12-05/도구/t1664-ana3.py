# T1664 덧붙임 하나 · 할 일 1 — 한 자리 흐름(PM ㄱ + ㄴ)으로 하루 예상을 다시 세어 치우침 · 여유분 · 문턱 · 문 몫을 다시 낸다 (730날 원자료 위 · 새 판 0 · 제품 코드 0)
#   python3 -I t1664-ana3.py <730날 probe.json> <표 .md> [<365날 probe.json>]
#   종전 하루 예상  pN = ⓐ밭 + ⓑ(지난해 같은 날 hI 절대 양 · 첫 해는 (가) 흐름) + ⓒ길 위의 짐 − 하루치 − 썩음
#   새   하루 예상  pN = ⓐ밭 + 흐름함수(d) × 오늘 하루치 + ⓒ길 위의 짐 − 하루치 − 썩음      (ⓐ · ⓒ · 먹음 · 썩음은 그대로 — 따로 나감 줄 0 · 오차 평균 보정 0)
#     흐름함수(d) = 1인 몫(그날 실제 순 흐름 nf ÷ 그날 하루치 pC) 위에서
#        첫 해(이력 < 한 해, 지난해 같은 날이 없을 때) = 이력 전부(≤ 한 해)의 1인 몫 평균 × 철 모양   (t1619NeedFood 와 같은 식 — 바닥 P = Σ nfp ÷ Σ 철 모양)
#        둘째 해부터 = 지난해 같은 날의 1인 몫
#     순 흐름 nf = (곳간 차 − 밭 거둠 + 먹은 것 + 썩은 것) — 고리 hI 에 적히는 그 값(probe L 줄: dS − farm + eat + rot).
#   철 모양 = v2 철 배수(SEASON_MULT)에서 물 · 사냥 · 채집(비옥 · 숲 · 돌 평균) 세 일을 같은 무게로 평균한 값 — 마을별 일 수 · 땅 무게는 원자료에 없어 같은 무게로 어림(근사 · 표 머리에 적는다).
#   문턱 q 의 흐름 몫은 같은 날 앞날 걸음의 골 날(t19.k)까지 (새 흐름 − 옛 흐름) × (집 사람+1) 를 누적해 minW 를 옮긴다(골 날 고정 근사 · 밭 · 길 위 짐 앞날 값은 원자료에 없다) — 아래 한계 칸은 골 날을 못 고정할 때의 하한(가장 깊은 누적차).
import sys, os, json, re, subprocess, statistics as st
from collections import defaultdict
RAW, OUT = sys.argv[1], sys.argv[2]
RAW1 = sys.argv[3] if len(sys.argv) > 3 else None
NAMES = ['농촌9', '농촌14', '광산2', '농촌11', '농촌10', '농촌18', '농촌20']
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
SM = {'spring': {'fertility': 1.10, 'water': 1.0, 'game': 1.05, 'wood': 1.0, 'stone': 1.0},
      'summer': {'fertility': 1.0, 'water': 1.15, 'game': 1.0, 'wood': 1.05, 'stone': 1.0},
      'autumn': {'fertility': 1.15, 'water': 0.95, 'game': 1.0, 'wood': 1.0, 'stone': 1.0},
      'winter': {'fertility': 0.80, 'water': 0.85, 'game': 0.90, 'wood': 0.90, 'stone': 0.95}}
SHAPE = {s: (m['water'] + m['game'] + (m['fertility'] + m['wood'] + m['stone']) / 3) / 3 for s, m in SM.items()}
# 철 · 한 해 길이는 달력 정본에서(서버 calendar.js)
SEAS = json.loads(subprocess.check_output(['node', '-e', "const C=require('%s/server/calendar');const o=[];for(let d=0;d<1500;d++)o.push(C.seasonOf(d));console.log(JSON.stringify(o))" % ROOT]))
shp = lambda d: SHAPE[SEAS[d]]
mean = lambda a: sum(a) / len(a) if a else float('nan')
med = lambda a: st.median(a) if a else float('nan')
f = lambda x, p=2: '–' if x != x else '%.*f' % (p, x)

EV = {}
CAT = None
def cat(sig):   # ana2 와 같은 가르기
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

def run(rec, j, Dr):
    """한 마을의 날마다: 옛 · 새 하루 예상으로 Δx · x 를 다시 쌓고 buf · q 를 다시 낸다."""
    nfp, hxo, hxn = {}, {}, {}
    arp, olp = {}, {}   # 길 위 들어온 몫 · 나간 몫(거래 정산 + 거래 걸음) 1인 몫 이력 — 갈래 표용
    xo = xn = 0.0; prev = None; hL = 0
    rows, dxo, dxn = [], [], []
    EV[j] = []
    for i, day in enumerate(rec['days']):
        V = day['V']; d = V['d'][j]; x = V['x'][j]
        if d is None or (prev is not None and d < prev):
            nfp, hxo, hxn = {}, {}, {}; arp, olp = {}, {}; xo = xn = 0.0; prev = None; hL = 0
            if d is None: continue
        L = V['L'][j]
        # 이 칸 = 어제(dd = d−1) 닫힘
        if L is not None and L['d'] == d and L['pC'] > 0 and prev is not None and d - prev == 1:
            dd = d - 1; pC = L['pC']; pF, pNf, pCv, C, pRot = L['parts']
            Y = V['Y'][j] if V['Y'][j] else 365
            nf = L['dS'] - L['farm'] + L['eat'] + L['rot']
            # 흐름함수 — 이 날 예상을 세울 때의 이력(dd 앞 날들 · hL = 그 틱 머리의 hL)
            b = dd - Y
            if hL >= Y and b in nfp: fpp = nfp[b]; mode = 'ly'
            elif hL > 0:
                Lh = min(hL, Y); a = 0.0; gs = 0.0
                for k in range(1, Lh + 1):
                    if (dd - k) in nfp: a += nfp[dd - k]; gs += shp(dd - k)
                fpp = (a / gs) * shp(dd) if gs > 0 else pNf / pC; mode = 'mean'
            else: fpp = pNf / pC; mode = 'old'
            pNo = pF + pNf + pCv - C - pRot
            pNn = pF + fpp * pC + pCv - C - pRot
            lhs = L['dS'] - L['gap']
            dO = (lhs - pNo) / pC; dN = (lhs - pNn) / pC
            # 갈래 표용 — 실제 길 위 들어온 몫 · 나간 몫 (probe sg 줄 · ana2 와 같은 가르기)
            pos = neg = None
            ar = ol = 0.0
            for kk_, vv_ in L['sg'].items():
                kk_ = int(kk_); c_ = CAT[kk_ // 2]
                if c_ == 'road' and kk_ % 2 == 0: ar += vv_
                elif c_ == 'road': ol += vv_
                elif c_ == 'tstep': ol += vv_
            ar /= pC; ol /= pC
            def hist_of(series):
                if hL >= Y and b in series: return series[b]
                if hL > 0:
                    a_ = 0.0; g_ = 0.0
                    for k_ in range(1, min(hL, Y) + 1):
                        if (dd - k_) in series: a_ += series[dd - k_]; g_ += shp(dd - k_)
                    return (a_ / g_) * shp(dd) if g_ > 0 else None
                return None
            Ah, Oh = hist_of(arp), hist_of(olp)
            EV[j].append(dict(dd=dd, mode=mode, rN=dN, pcv=pCv / pC, At=ar, Ah=Ah, Ot=ol, Oh=Oh))
            arp[dd] = ar; olp[dd] = ol
            xo += dO; xn += dN; dxo.append(dO); dxn.append(dN)
            hxo[dd] = xo; hxn[dd] = xn
            nfp[dd] = nf / pC
            hL = min(366, hL + 1)
            # 문턱 칸이 이 날(d)에 서 있으면 이 날 앞 상태로 buf · q 를 다시 낸다 — 아래에서
            L_ok = True
        else:
            L_ok = False
            if prev is not None and d > prev:   # 장부가 지난 채로 넘긴 날(하루 넘게 뜸) — x 안 바뀜
                for k in range(prev, d):
                    if k not in hxo: hxo[k] = xo; hxn[k] = xn
                hL = min(366, hL + (d - prev))
            elif prev is None:
                hL = V['hL'][j] or 0
        prev = d
        q, mw, t9d, t9n, kk = V['q'][j], V['mw'][j], V['t9d'][j], V['t9n'][j], V['k'][j]
        if q is None or t9d != d or not t9n or kk is None: continue
        Y, S, H, fe = V['Y'][j], V['S'][j], V['H'][j], V['fe'][j]
        Lh = min(V['hL'][j], Y); w = Lh / Y
        bo = w * (deepest(hxo, d - Lh, d) if Lh > 0 else 0) + (1 - w) * Dr
        bn = w * (deepest(hxn, d - Lh, d) if Lh > 0 else 0) + (1 - w) * Dr
        # 앞날 걸음 흐름 차 — 새 − 옛, 골 날까지 누적(집 사람 + 1 곱 · 앞날 걸음은 (N+1) × 하루치 꼴 · 하루치 1 = DAILY)
        C1 = t9n + 1.0
        cum = 0.0; lo = 0.0; hLs = V['hL'][j]
        a_abs = a_pp = gs_a = 0.0
        if hLs < Y:
            Lh2 = min(hLs, Y)
            for k in range(1, Lh2 + 1):
                if (d - k) in nfp:
                    a_pp += nfp[d - k]; gs_a += shp(d - k)
        # 옛 = 절대 양 hI → 같은 이력의 절대 값 = nfp × 그날 pC : pCh 가 필요 → 이력의 절대 값 따로 쌓는다
        rows.append(dict(i=i, d=d, fe=fe, q=q, S=S, mw=mw, N=t9n, den=H + 1, bo=bo, bn=bn, k=kk, Y=Y, hLs=hLs, a_pp=a_pp, gs=gs_a, pC=V['pC'][j]))
    return rows, dxo, dxn, nfp

# ---- 절대 양 이력(옛 hI)도 필요 — 한 번 더 훑어 마을마다 {날: nf 절대} · {날: pC} 를 만든다
def hist_abs(rec, j):
    nfa, pcs = {}, {}
    prev = None
    for day in rec['days']:
        V = day['V']; d = V['d'][j]
        if d is None or (prev is not None and d < prev): nfa, pcs = {}, {}; prev = None
        if d is None: continue
        L = V['L'][j]
        if L is not None and L['d'] == d and L['pC'] > 0:
            nfa[d - 1] = L['dS'] - L['farm'] + L['eat'] + L['rot']; pcs[d - 1] = L['pC']
        prev = d
    return nfa, pcs

def threshold(rows, nfp, nfa, pcs, rec, j):
    """문턱 q · 문 몫 다시 — 골 날 k 까지 흐름 누적 차로 minW 를 옮긴다(근사)."""
    out = []
    for e in rows:
        d, Y, N, k, hLs = e['d'], e['Y'], e['N'], e['k'], e['hLs']
        C1 = N + 1.0
        # 옛 앞날 흐름 · 새 앞날 흐름: 날 d+kk (kk = 1..골)
        # 이력 평균 바닥(첫 해): 옛 = 절대 평균 ÷ 철 모양 합 · 새 = 1인 몫 평균 ÷ 철 모양 합
        Lh = min(hLs, Y); aA = aP = gs = 0.0
        for m in range(1, Lh + 1):
            t = d - m
            if t in nfa: aA += nfa[t]; aP += nfp[t]; gs += shp(t)
        PA = aA / gs if gs > 0 else 0.0; PP = aP / gs if gs > 0 else 0.0
        Ncur = e['N']
        cum = 0.0; lo = 0.0
        for kk in range(1, int(Y) + 1):
            t = d + kk; b = t - Y
            if b >= d - hLs and b <= d - 1 and b in nfa: oldf = nfa[b]; newf = nfp[b] * Ncur
            elif b == d and hLs >= Y and (d - 1) in nfa: oldf = nfa[d - 1]; newf = nfp[d - 1] * Ncur
            else: oldf = PA * shp(t); newf = PP * shp(t) * Ncur
            # 옛 = 절대 양 × (N+1)/N (아이 하나 더 · 흐름 몫만 한 사람 늘림) · 새 = 1인 몫 × (N+1)
            cum += (newf - oldf) * C1 / max(Ncur, 1)
            if cum < lo: lo = cum
            if kk == k: ck = cum
        if k == 0: ck = 0.0
        e['dmin'] = ck; e['dlo'] = lo
        out.append(e)
    return out

def stats(rows, kind):
    """kind: 'old' | 'new' | 'newlo' — 여유분(날치/인) · 문턱 높이(날치/인) · 문 몫."""
    bu, hh, rr = [], [], []
    for e in rows:
        bf = e['bo'] if kind == 'old' else e['bn']
        if kind == 'old': mw = e['mw']
        elif kind == 'new': mw = e['mw'] + e['dmin']
        else: mw = e['mw'] + e['dlo']
        base = max(0.0, e['S'] - mw); q = base + bf * e['N']
        bu.append(bf * e['N'] / e['den']); hh.append(q / e['den'])
        rr.append(1.0 if not (e['fe'] < q) else max(0.0, min(1.0, e['fe'] / q)))
    return bu, hh, rr

def analyse(path):
    global CAT
    rec = json.load(open(path)); Dr = rec.get('Dr') or 0.0
    CAT = [cat(x) for x in rec['sigs']]
    R = {}
    for nm in NAMES + ['*']:
        pass
    allv = {}
    for j, nm in enumerate(rec['vil']):
        rows, dxo, dxn, nfp = run(rec, j, Dr)
        if not dxo: continue
        nfa, pcs = hist_abs(rec, j)
        rows = threshold(rows, nfp, nfa, pcs, rec, j)
        allv[nm] = dict(rows=rows, dxo=dxo, dxn=dxn)
    return rec, allv

def yr(rec, nm, allv, y0, y1):
    # 해별 Δx — 일련 번호 대신 날로 가르려면 run 이 날을 같이 줘야 한다: 아래 yrsplit 이 한다
    pass

def split_year(rec, j, y0, y1):
    """해(날 범위)별 Δx 평균 — run 과 같은 걸음(달라붙은 정의)을 날 표지와 함께 다시 낸다."""
    Dr = rec.get('Dr') or 0.0
    # run 을 날 표지 포함으로 재사용: dxo/dxn 의 날은 L['d']−1 — 복제해서 같은 순서로 돌린다
    import copy
    days = []
    prev = None
    for day in rec['days']:
        V = day['V']; d = V['d'][j]
        if d is None or (prev is not None and d < prev): prev = None
        if d is None: continue
        L = V['L'][j]
        if L is not None and L['d'] == d and L['pC'] > 0 and prev is not None and d - prev == 1: days.append(d - 1)
        prev = d
    return days

def main():
    rec, A = analyse(RAW)
    Y1 = 365
    sec = []
    # 해별 평균
    def byyear(nm):
        j = rec['vil'].index(nm); days = split_year(rec, j, 0, 0); dxo, dxn = A[nm]['dxo'], A[nm]['dxn']
        assert len(days) == len(dxo), (nm, len(days), len(dxo))
        r = {}
        for y, (lo, hi) in {1: (0, Y1), 2: (Y1, 2 * Y1), 12: (0, 2 * Y1)}.items():
            o = [a for dd, a in zip(days, dxo) if lo <= dd < hi]; n = [a for dd, a in zip(days, dxn) if lo <= dd < hi]
            r[y] = (mean(o), mean(n), len(o))
        return r
    B = {nm: byyear(nm) for nm in NAMES}
    # 전 마을 가운데
    BA = {}
    for nm in A:
        if len(A[nm]['dxo']) < 60: continue
        BA[nm] = byyear(nm)
    # 재현 검사 — 옛 buf ↔ probe bf(반올림 0.1) · 옛 Δx ↔ probe x 의 날 차
    chkb = 0.0; chkq = 0.0; nchk = 0
    for nm in NAMES:
        j = rec['vil'].index(nm)
        for e in A[nm]['rows']:
            bf = rec['days'][e['i']]['V']['bf'][j]
            chkb = max(chkb, abs(e['bo'] - bf)); nchk += 1
            qo = max(0.0, e['S'] - e['mw']) + e['bo'] * e['N']
            chkq = max(chkq, abs(qo - e['q']) / max(1.0, e['q']))
    o = []
    o.append('# T1664 덧붙임 하나 · 할 일 1 — 한 자리 흐름(ㄱ + ㄴ)으로 장부 예상을 다시 센 표 (시드 1020 × 730날 원자료 · T1619 켬 · 새 판 0 · 제품 코드 0)\n')
    o.append('**식**: 하루 예상 pN = 심은 밭(ⓐ) + **흐름함수(d) × 오늘 하루치** + 길 위의 짐(ⓒ) − 하루치 − 썩음. 흐름함수는 1인 몫(그날 실제 순 흐름 nf ÷ 그날 하루치) 위에서 — 첫 해 = 이력 전부(≤ 한 해) 1인 몫 평균 × 철 모양 · 둘째 해부터 = 지난해 같은 날. nf = 곳간 차 − 밭 거둠 + 먹은 것 + 썩은 것(고리 hI 와 같은 값 — 나간 짐 · 거래 걸음 · 생계 소비를 이미 담는다). 나감 줄 따로 0 · 오차 평균 보정 0.\n')
    o.append('**어림 (원자료에 없는 것)**: (1) 철 모양 = v2 철 배수에서 물 · 사냥 · 채집 세 일 같은 무게 평균(마을별 일 수 · 땅 무게 미상). (2) 문턱 q 의 minW 는 같은 날 앞날 걸음의 골 날 k(t19.k)까지 (새 − 옛 흐름) 누적차로 옮김 — 골 날 고정 · 앞날 밭 · 길 위 짐 값은 안 바뀜 · 썩음 율 효과 무시. 여유분 buf 는 새 x 줄에서 **정확히** 다시 셈(식 그대로 · 같은 창).\n')
    o.append('재현 검사(옛 식을 같은 코드로 다시 셈 ↔ probe): 비교 %d 마을 날 · 여유분 buf 최대 차 %.3f(칸 반올림 0.1) · 문턱 q 상대 최대 차 %.5f\n' % (nchk, chkb, chkq))
    # --- 1. 치우침
    o.append('## 1. 뜻밖의 차 하루 평균(치우침 · 날치/날) — 옛 ↔ 새, 해 1 · 해 2 · 두 해\n')
    o.append('| 마을 | 해1 옛 | 해1 새 | 해2 옛 | 해2 새 | 두 해 옛 | 두 해 새 | \\|두 해\\| 옛 → 새 |'); o.append('|' + '---|' * 8)
    for nm in NAMES:
        r = B[nm]
        o.append('| %s | %s | %s | %s | %s | %s | **%s** | %s → **%s** |' % (nm, f(r[1][0]), f(r[1][1]), f(r[2][0]), f(r[2][1]), f(r[12][0]), f(r[12][1]), f(abs(r[12][0])), f(abs(r[12][1]))))
    G = {}
    for key, lab in ((1, '해 1'), (2, '해 2'), (12, '두 해')):
        so = [abs(B[nm][key][0]) for nm in NAMES]; sn = [abs(B[nm][key][1]) for nm in NAMES]
        G[key] = (med(so), med(sn))
    o.append('| **\\|치우침\\| 고비 일곱 가운데** | %s → **%s** (해1) | | %s → **%s** (해2) | | %s → **%s** (두 해) | | 새/옛 = %.2f(해1) · %.2f(해2) · %.2f(두 해) |' % (f(G[1][0]), f(G[1][1]), f(G[2][0]), f(G[2][1]), f(G[12][0]), f(G[12][1]), G[1][1] / G[1][0], G[2][1] / G[2][0], G[12][1] / G[12][0]))
    cm = {key: (med([B_[key][0] for B_ in BA.values()]), med([B_[key][1] for B_ in BA.values()])) for key in (1, 2, 12)}
    o.append('| 가운데(전 마을 %d · 부호 있는 값) | %s | %s | %s | %s | %s | **%s** | |' % (len(BA), f(cm[1][0]), f(cm[1][1]), f(cm[2][0]), f(cm[2][1]), f(cm[12][0]), f(cm[12][1])))
    gate = G[12][1] < G[12][0] / 2
    gate1 = G[1][1] < G[1][0] / 2; gate2 = G[2][1] < G[2][0] / 2
    o.append('\n**관문(고비 일곱 |치우침| 가운데가 현재 값의 절반 아래?)**: 두 해 기준 %s (%s → %s, 절반 = %s) · 해 1 기준 %s · 해 2 기준 %s\n' % ('**예**' if gate else '**아니오**', f(G[12][0]), f(G[12][1]), f(G[12][0] / 2), '예' if gate1 else '아니오', '예' if gate2 else '아니오'))
    # --- 2. 여유분 · 문턱 · 문 몫
    o.append('## 2. 여유분 · 문턱 높이 · 문 몫 — 고비 일곱 × 시드 1020 × 730날, 같은 날 · 같은 곳간에 식만 바꿔 댄 것(되먹임 0)\n')
    o.append('단위: 날치/인 = 값 ÷ (집 사람 + 1). 문 몫 = min(1, 곳간 ÷ q). 날 = 그날 문턱이 셈된 날만(t19.day = 장부 날). **옛 → 새**(새 q 는 골 날 고정 어림 · 괄호 = 골 날을 못 고정할 때 하한).\n')
    o.append('| 마을 | 날 수 | 여유분 옛 | 여유분 새 | 문턱 옛 | 문턱 새 | (새 하한) | 문 몫 옛 | 문 몫 새 | (새 하한) |'); o.append('|' + '---|' * 10)
    PB = {'old': [], 'new': [], 'lo': []}; PH = {'old': [], 'new': [], 'lo': []}; PR = {'old': [], 'new': [], 'lo': []}
    for nm in NAMES:
        R = A[nm]['rows']
        if not R: continue
        bo, ho, ro = stats(R, 'old'); bn, hn, rn = stats(R, 'new'); bl, hl, rl = stats(R, 'newlo')
        for kk, (b_, h_, r_) in {'old': (bo, ho, ro), 'new': (bn, hn, rn), 'lo': (bl, hl, rl)}.items():
            PB[kk] += b_; PH[kk] += h_; PR[kk] += r_
        o.append('| %s | %d | %s | **%s** | %s | **%s** | (%s) | %s | **%s** | (%s) |' % (nm, len(R), f(med(bo), 1), f(med(bn), 1), f(med(ho), 1), f(med(hn), 1), f(med(hl), 1), f(mean(ro), 3), f(mean(rn), 3), f(mean(rl), 3)))
    o.append('| **일곱 합침** | %d | %s | **%s** | %s | **%s** | (%s) | %s | **%s** | (%s) |' % (len(PB['old']), f(med(PB['old']), 1), f(med(PB['new']), 1), f(med(PH['old']), 1), f(med(PH['new']), 1), f(med(PH['lo']), 1), f(mean(PR['old']), 3), f(mean(PR['new']), 3), f(mean(PR['lo']), 3)))
    o.append('\n(참고 — T1645 표의 73 · 182 · 0.238 은 시드 1020 · 7 · 42 를 합친 값이고 이 표는 시드 1020 하나만 돌아가는 원자료라 비교 기준은 위 "옛" 줄 = 시드 1020 의 옛 값(T1645: 여유분 81.2 · 문턱 219.4 · 문 몫 0.207). 시드 7 · 42 는 T1664 계측기(줄 칸)로 돌린 원자료가 없다.)\n')
    r20o = med(stats(A['농촌20']['rows'], 'old')[0]); r20n = med(stats(A['농촌20']['rows'], 'new')[0])
    o.append('**농촌20 여유분 가운데: %s → %s** (T1645 시드 1020 한 마을 517.8 ↔ 같은 식 재현 %s)\n' % (f(r20o, 1), f(r20n, 1), f(r20o, 1)))

    # --- 3. 관문 아니오 → 남은 치우침을 (a) 길 위의 짐 겹침 · (b) 해마다 달라진 거래로 가른다
    o.append('## 3. 남은 치우침(새 식)의 갈래 — (a) 길 위의 짐 ↔ 이력이 담은 들어옴 겹침 · (b) 해마다 달라진 거래 · (c) 나머지 (날치/날 · 표만)\n')
    o.append('식(날마다 · 1인 몫 · 대수 항등): 새 치우침 rN = [들어옴 A − 이력 들어옴 Ah − ⓒ] + [나감 O − 이력 나감 Oh] + 나머지. 나감 O = 캐러밴 정산 · 거래 걸음에서 나간 것(음수) · 들어옴 A = 길 위에서 들어온 것. 이력 Ah · Oh = 순 흐름 nf 와 같은 함수(첫 해 이력 평균 × 철 모양 · 둘째 해부터 지난해 같은 날)로 읽은 값. ⓒ 를 (a) 겹침 = −min(ⓒ, Ah) 와 남은 몫 −max(0, ⓒ − Ah) 로 가른다.')
    o.append('**(a)** 겹침 = −min(ⓒ, Ah) · **(b)** 해마다 달라진 거래 = (A − Ah) + (O − Oh) · **(c)** = rN − (a) − (b) (ⓒ 가 Ah 를 넘는 몫 · 밭 · 먹음 · 썩음 · 그 밖). 이력이 없는 날(첫 날)은 뺀다.\n')
    o.append('| 마을 | 해 | 날 수 | 새 치우침 | (a) 겹침 | (b) 거래 달라짐 | (c) 나머지 | (a)+(b) 뺀 뒤 \\|치우침\\| 대비 | 이력 읽기 |'); o.append('|' + '---|' * 9)
    SPL = {}
    for nm in NAMES + ['*']:
        for y, (lo, hi) in {1: (0, Y1), 2: (Y1, 2 * Y1)}.items():
            ev = []
            for n2 in (NAMES if nm == '*' else [nm]):
                jj = rec['vil'].index(n2)
                ev += [e for e in EV.get(jj, []) if lo <= e['dd'] < hi and e['Ah'] is not None and e['Oh'] is not None]
            if len(ev) < 30: continue
            ra = mean([-min(e['pcv'], e['Ah']) for e in ev])
            rb = mean([(e['At'] - e['Ah']) + (e['Ot'] - e['Oh']) for e in ev])
            rn = mean([e['rN'] for e in ev]); rc = rn - ra - rb
            md = {m: sum(1 for e in ev if e['mode'] == m) for m in ('ly', 'mean')}
            SPL[(nm, y)] = (rn, ra, rb, rc, len(ev))
            o.append('| %s | %d | %d | %s | %s | %s | %s | %s → %s | 지난해 %d · 평균 %d |' % ('일곱 합침' if nm == '*' else nm, y, len(ev), f(rn), f(ra), f(rb), f(rc), f(abs(rn)), f(abs(rc)), md['ly'], md['mean']))
    o.append('')
    for y in (1, 2):
        rr = [SPL[(nm, y)] for nm in NAMES if (nm, y) in SPL]
        if rr:
            o.append('고비 가운데(해 %d · %d 마을) 새 치우침 %s · (a) 겹침 %s · (b) 거래 달라짐 %s · (c) 나머지 %s (부호 있는 값의 마을 가운데)' % (y, len(rr), f(med([r[0] for r in rr])), f(med([r[1] for r in rr])), f(med([r[2] for r in rr])), f(med([r[3] for r in rr]))))
    o.append('')
    o.append('(농촌18 은 둘째 해 날이 없다 — 첫 해 끝 무렵 사라진 마을 · 해 2 줄 없음. 고비 가운데 해 2 는 여섯 마을.)\n')
    o.append('## 4. 농촌14 — 굶는 마을인데 둘째 해 하루 1.36 날치씩 짐으로 나간다(까닭만 · 고치지 않음)\n')
    o.append('원자료 줄(농촌14 · 해 2 · 날치/날): 나감 = 거래 걸음 −1.31(`economy-sim-v2.js:2167` 제 상인 캐러밴 출발 `a.v.storage[cand.res] -= N_units`) · 나간 짐 정산 −1.31(`:2771` 남의 마을 캐러밴이 도착해 농촌14 곳간에서 귀환 화물을 사 감 `c.to.storage[returnRes] -= _buy.qty`) / 들어옴 +1.52(`:2669`) · +1.63(`:2827`). 곳간 낱개는 품목별로 안 적어 어느 먹을 것인지는 원자료에 없다(새 판 0 · 제품 코드 0).\n')
    o.append('**누가 · 무엇을 · 왜** — ① 제 상인(`lowestProducer`)이 곳간 먹을 것을 싣고 나간다: 후보 문(`_exportCandidatesV2` `:1359`)은 **곳간 양**만 본다 — 식량류는 36일치(`target×1.2`)를 두고 42일치(`target×1.4`) 위만 잉여로 판다. 농촌14 는 곳간이 크다(여유분 666 날치/인) — 하루 흐름이 음수(`surplusEMA.food < 0`)여서 "굶는 마을"이지 곳간이 빈 마을이 아니다. 흐름이 음수인 마을의 먹을 것을 36일치 위 몫만 내보내게 막는 문(`T1384_FOOD_KEEP` · `:1379`)은 **끔 기본**(`:58` — env `=1` 이어야 선다). 그래서 곳간이 42일치를 넘는 날은 흐름이 음수여도 판다(`:2087` `_crisisA` 는 식량 끌기 쪽만 바꾼다). ② 남의 캐러밴의 귀환 화물: 귀환 화물 고르기(`:2700` ~ `:2713`)는 파는 마을의 곳간이 시딩 비축을 빼고 1 넘는지만 보고 값 비(ratio) 최대 품목을 싣는다 — **파는 마을(농촌14)의 흐름 · 36일치 문이 없다**. 그래서 농촌14 곳간의 먹을 것이 값비로 뽑혀 나간다. ③ 둘 다 맞바꿈의 한 쪽이다(들어옴 +3.15 ↔ 나감 −2.62 · 순 +0.5 · 길 위 들어옴을 장부 ⓒ 가 세므로 장부 눈에는 나감만 새로 나타난다). 값표(S5 T1649) 쪽 손봄 후보 = ① 후보 문에 흐름 부호를 넣는 것(`T1384_FOOD_KEEP` 켬) · ② 귀환 화물에 파는 마을 문을 넣는 것.\n')
    open(OUT, 'w').write('\n'.join(o) + '\n')
    print('\n'.join(o))
    return B, G, A

if __name__ == '__main__':
    main()
