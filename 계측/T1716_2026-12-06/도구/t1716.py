# T1716 — T1641 "한 사람 더의 몫" 출생 문을 T1675 두 원자료(기준 BASE1675_1020 · 새 NEW1671_1020) 위에서 곁셈 (표만 · 제품 코드 0 · 판 0)
#   python3 -I t1716.py <기준 probe.json> <새 probe.json> <겨울 남은 날 json> <표 폴더>
#   제품 글자(main `sim/economy-sim.js`): t1641Day → t1652Model → t1641Birth
#     출생 몫 = clip01(min(Rf(N+1), beds) − (N+1)) · Rf(n) = F/H + Imp + a·W(n) · a = P/cntF · W(N+1) = cntF + min(1, capF − cntF)
#     → a·W(N+1) = P + (P/cntF)·min(1, 빈 식량 자리) · H = t1297NeedDays = (T1619 켬) q / ((집 사람 + 1) × 하루치)
#   원자료에 없는 칸(probe 가 안 찍음): dailyFoodProd(P 그대로) · _importEMA(Imp) · cntF(어부·사냥꾼·채집 — 농부 fa 만 있음) · capF(jobCapacity) · _mapBeds 따로(hc = min(주거, 침상))
#   대용: P + Imp ≈ max(0, nf) — 장부 줄 L 의 nf = 곳간 차 − 밭 거둠 + 먹은 것 + 썩은 것(밭 작물 밖 순 흐름 · 제품 P 도 밭 작물 밖) · 그날 생산은 다음 날 줄(L.d = d+1)에 닫힌다
#         빈 자리 몫 (P/cntF)·min(1,free) 은 띠 [0, P/fa](cntF ≥ fa · fa = 0 이면 위 2P) → 몫 lo(빈 자리 0) · hi(빈 자리 ≥ 1 · cntF = fa)
#         침상: 없음(∞ — 먹을 것만) · hc(min(주거, 침상) ≤ 제품 침상 → 몫의 아래 끝)
import sys, os, json, statistics as st
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'T1675_2026-12-06', '도구'))
from t1675_lib import med, mean, f, thr_rows, load as load75
BASE, NEWP, WINP, OUTD = sys.argv[1:5]
EMPTY = ['어촌5', '농촌6', '농촌11', '농촌14', '농촌18']
WIN = json.load(open(WINP))
c01 = lambda x: 0.0 if x <= 0 else (1.0 if x >= 1 else x)
ALPHA = 0.05

def load(path):
    rec = json.load(open(path)); V = {}
    for j, nm in enumerate(rec['vil']):
        D = {}
        for day in rec['days']:
            X = day['V']; d = X['d'][j]
            if d is None: continue
            L = X['L'][j]
            D[d] = dict(d=d, n=X['n'][j], N=X['H'][j] if X['H'][j] is not None else X['n'][j], fe=X['fe'][j], fa=X['fa'][j], b=X['b'][j] or 0, fd=X['fd'][j] or 0,
                        hc=X['hc'][j], r=X['r'][j], q=X['q'][j], t9d=X['t9d'][j], t9n=X['t9n'][j], pC=X['pC'][j],
                        nf=((L['dS'] - L['farm'] + L['eat'] + L['rot']) if (L is not None and L['d'] == d) else None),
                        farm=(L['farm'] if (L is not None and L['d'] == d) else None))
        V[nm] = D
    return rec, V

def prep(D):
    """마을 날마다: P 여럿 · H · 몫 · 실제 앞날 흐름"""
    days = sorted(D); out = {}
    ema = None; hist = []   # (nf, N) 지난 날
    for d in days:
        r = D[d]
        if not r['n']: ema = None; hist = []; continue
        nx = D.get(d + 1)
        nfT = nx['nf'] if (nx and nx['nf'] is not None and nx['n']) else None   # 오늘 생산은 내일 줄에 닫힌다
        if nfT is not None:
            p = max(0.0, nfT); ema = p if ema is None else ema + ALPHA * (p - ema)
        N = r['N'] or r['n']
        Hl = (r['q'] / (r['t9n'] + 1)) if (r['q'] is not None and r['t9n']) else None
        Hw = max(30.0, WIN[d] if d < len(WIN) and WIN[d] else 0)
        h = hist[-365:]
        Pa = max(0.0, sum(x for x, _ in h) / len(h)) if h else None   # ⓐ 옛 장부 = 이력 평균 순 흐름(사람 수 그대로)
        Pb = max(0.0, sum(x / max(1, n) for x, n in h) / len(h) * N) if h else None   # ⓑ 새 장부 = 이력 1인 순 흐름 평균 × 오늘 사람
        out[d] = dict(d=d, N=N, F=r['fe'] or 0.0, fa=r['fa'] or 0, hc=r['hc'], r=r['r'], b=r['b'], fd=r['fd'], Hl=Hl, Hw=Hw,
                      P={'오늘': None if nfT is None else max(0.0, nfT), 'EMA': ema, 'ⓐ': Pa, 'ⓑ': Pb}, t9=(r['t9d'] == d))
        if r['nf'] is not None: hist.append((r['nf'], r['n']))
    # 실제 앞날 흐름(그날부터 H 날 · 밭 밖 순 흐름 평균 · 마을이 비면 그날까지) · 밭 거둠 앞날(같은 창)
    for d, o in out.items():
        H = o['Hl']
        if H is None: o['real'] = None; o['farmH'] = None; continue
        hz = int(round(H)); s = 0.0; fm = 0.0; k = 0; ok = True
        for j in range(1, hz + 1):
            r = D.get(d + j)
            if r is None: ok = False; break
            if not r['n']: break
            if r['nf'] is None: continue
            s += r['nf']; fm += r['farm'] or 0.0; k += 1
        o['real'] = (s / k) if (ok and k >= 5) else None
        o['farmH'] = (fm / H) if ok else None
    return out

def share(o, P, mode='lo', beds=False, H=None):
    H = H if H is not None else o['Hl']
    if H is None or P is None or not (H > 0): return None
    N = o['N']; n1 = N + 1
    extra = 0.0 if mode == 'lo' else (P / o['fa'] if o['fa'] >= 1 else 2 * P)
    Rf = o['F'] / H + P + extra
    m = min(Rf, o['hc']) if (beds and o['hc'] is not None) else Rf
    return c01(m - n1)

def ten_of(VN):
    fdn = lambda nm: (VN[nm][max(VN[nm])]['fd'] or 0)
    return [nm for nm in EMPTY if nm in VN] + sorted([nm for nm in VN if nm not in EMPTY], key=lambda nm: -fdn(nm))[:5]

def main():
    _, VB = load(BASE); _, VN = load(NEWP)
    PB = {nm: prep(VB[nm]) for nm in VB}; PN = {nm: prep(VN[nm]) for nm in VN}
    ten = ten_of(VN)
    os.makedirs(OUTD, exist_ok=True)
    K = ['오늘', 'EMA', 'ⓐ', 'ⓑ']
    # ---- 할 일 1 — 재료가 선 날
    o1 = ['# T1716 할 일 1 — T1641 몫의 재료 · 두 원자료에서 선 날\n',
          '제품: `t1641Day` → `t1652Model` → `t1641Birth`(main `sim/economy-sim.js` 2831 ~ 2910). 출생 몫 = clip₀₁(min(Rf(N+1), 침상) − (N+1)) · Rf(n) = F/H + Imp + a·W(n) · a = P/cntF · a·W(N+1) = P + (P/cntF)·min(1, 빈 식량 자리) · H = `t1297NeedDays` = q ÷ ((집 사람 + 1) × 하루치)(T1619 켬 — 두 판 다).',
          '원자료에 **없는 칸**: `dailyFoodProd`(P 그대로) · `_importEMA`(Imp) · cntF(어부 · 사냥꾼 · 채집 — probe 는 농부 `fa` 만) · capF(`jobCapacity`) · `_mapBeds` 따로(probe `hc` = min(주거, 침상)). 대용 — P + Imp ≈ max(0, nf)(장부 줄의 밭 밖 순 흐름 = 곳간 차 − 밭 거둠 + 먹은 것 + 썩은 것 · 제품 P 도 밭 작물 밖) · 빈 자리 몫은 띠 [0, P/fa](lo = 빈 자리 0 · hi = 빈 자리 ≥ 1 이고 cntF = fa) · 침상은 ∞(먹을 것만) 또는 hc(몫의 아래 끝).\n',
          '| 판 | 산 마을-날 | H 선 날(q 있음) | 그 가운데 q 를 그날 셈(t9d = d) | P(오늘) 선 날 | 몫 선 날 | 농부 0 날(hi 띠 = 2P) | hc 선 날 |', '|---|---|---|---|---|---|---|---|']
    for tag, PP in (('기준 BASE1675', PB), ('새 NEW1671', PN)):
        A = [o for nm in PP for o in PP[nm].values()]
        o1.append('| %s | %d | %d | %d | %d | %d | %d | %d |' % (tag, len(A), sum(1 for o in A if o['Hl']), sum(1 for o in A if o['Hl'] and o['t9']), sum(1 for o in A if o['P']['오늘'] is not None),
                  sum(1 for o in A if share(o, o['P']['오늘']) is not None), sum(1 for o in A if o['fa'] < 1), sum(1 for o in A if o['hc'] is not None)))
    o1.append('\n몫(가운데 · 산 마을-날 · 먹을 것만 lo / hi · 침상 hc 넣은 lo) · c(N+1) = min(1, Rf/(N+1)) 가운데 · H 가운데(날치/인)\n')
    o1.append('| 판 | 범위 | 날 | H 가운데 | F/H 가운데 | P(오늘) 가운데 | N+1 가운데 | c(N+1) lo 가운데 | 몫 lo 평균 | 몫 hi 평균 | 몫 침상 평균 | 몫 lo ≤ 0.5 몫 |'); o1.append('|---|---|---|---|---|---|---|---|---|---|---|---|')
    for tag, PP in (('기준', PB), ('새', PN)):
        for sc, names in (('전 마을', list(PP)), ('열 마을', ten)):
            A = [o for nm in names if nm in PP for o in PP[nm].values() if share(o, o['P']['오늘']) is not None]
            lo = [share(o, o['P']['오늘']) for o in A]; hi = [share(o, o['P']['오늘'], 'hi') for o in A]; bd = [share(o, o['P']['오늘'], beds=True) for o in A]
            cc = [min(1.0, (o['F'] / o['Hl'] + o['P']['오늘']) / (o['N'] + 1)) for o in A]
            o1.append('| %s | %s | %d | %s | %s | %s | %s | %s | %s | %s | %s | %s |' % (tag, sc, len(A), f(med([o['Hl'] for o in A]), 1), f(med([o['F'] / o['Hl'] for o in A]), 1), f(med([o['P']['오늘'] for o in A]), 1), f(med([o['N'] + 1 for o in A]), 0),
                      f(med(cc), 3), f(mean(lo), 3), f(mean(hi), 3), f(mean(bd), 3), f(sum(1 for x in lo if x <= 0.5) / len(lo), 3) if lo else '–'))
    open(os.path.join(OUTD, '재료_몫.md'), 'w').write('\n'.join(o1) + '\n')

    # ---- 할 일 2 — 굶은 열 마을(새 판)
    o2 = ['# T1716 할 일 2 — 굶은 열 마을(새 판 NEW1671) · T1641 출생 몫\n',
          '태어난 수 = T1675 와 같은 셈(문 몫 `_t1306R` > 0.5 인 날의 새로 선 사람 `b`). 몫 = T1641 출생 몫(P = 그날 생산 대용 max(0, nf) · H = 그 판 문 날 수) · lo = 빈 식량 자리 0 · hi = 빈 자리 ≥ 1(cntF = 농부) · 침상 = hc 넣음(아래 끝). 닫힘 = 몫 ≤ 0.5. 첫 굶음 = `_fdDeadTot` 이 처음 는 날.\n',
          '| 마을 | 태어난 수(그 날 몫 선 수) | 몫 lo 가운데 | 0 이던 몫 lo | hi 가운데 | 0 이던 몫 hi | 침상 0 몫 | 첫 굶음 | 첫 굶음 앞 산 날(몫 선 날) | 닫힌 날 lo | 닫힌 날 hi | 닫힌 날 침상 | 옛 문(`_t1306R` ≤ 0.5) 닫힌 날 |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|']
    T = dict(bn=0, bs=0, lo=[], hi=[], bd=[], pre=0, cl=0, ch=0, cb=0, co=0)
    for nm in ten:
        P = PN[nm]; days = sorted(P)
        fd0 = None; prev = 0
        for d in sorted(VN[nm]):
            x = VN[nm][d]['fd'] or 0
            if x > prev and fd0 is None: fd0 = d
            prev = x
        lo = []; hi = []; bd = []; bn = 0
        for d in days:
            o = P[d]
            if o['r'] is not None and o['r'] > 0.5 and o['b']:
                bn += o['b']; s = share(o, o['P']['오늘'])
                if s is not None:
                    lo += [s] * o['b']; hi += [share(o, o['P']['오늘'], 'hi')] * o['b']; bd += [share(o, o['P']['오늘'], beds=True)] * o['b']
        pre = [P[d] for d in days if (fd0 is None or d < fd0) and share(P[d], P[d]['P']['오늘']) is not None]
        cl = sum(1 for o in pre if share(o, o['P']['오늘']) <= 0.5); ch = sum(1 for o in pre if share(o, o['P']['오늘'], 'hi') <= 0.5); cb = sum(1 for o in pre if share(o, o['P']['오늘'], beds=True) <= 0.5)
        co = sum(1 for o in pre if o['r'] is not None and o['r'] <= 0.5)
        z = lambda a: f(sum(1 for x in a if x == 0) / len(a) * 100, 0) + ' %' if a else '–'
        o2.append('| %s%s | %d (%d) | %s | %s | %s | %s | %s | %s | %d | %d | %d | %d | %d |' % (nm, ' (빈)' if nm in EMPTY else '', bn, len(lo), f(med(lo), 2), z(lo), f(med(hi), 2), z(hi), z(bd), fd0, len(pre), cl, ch, cb, co))
        T['bn'] += bn; T['bs'] += len(lo); T['lo'] += lo; T['hi'] += hi; T['bd'] += bd; T['pre'] += len(pre); T['cl'] += cl; T['ch'] += ch; T['cb'] += cb; T['co'] += co
    z = lambda a: sum(1 for x in a if x == 0) / len(a) * 100 if a else float('nan')
    o2.append('| **합** | %d (%d) | %s | %s %% | %s | %s %% | %s %% | – | %d | %d | %d | %d | %d |' % (T['bn'], T['bs'], f(med(T['lo']), 2), f(z(T['lo']), 0), f(med(T['hi']), 2), f(z(T['hi']), 0), f(z(T['bd']), 0), T['pre'], T['cl'], T['ch'], T['cb'], T['co']))
    # ㉱ — 기준 판(같은 상태) 문턱 셈 날 3,365 위
    rb, VB75 = load75(BASE)
    cs = [(nm, t['d']) for nm in ten if nm in VB75 for t in thr_rows(VB75[nm]) if 'W' in t['row']]
    rows = [PB[nm][d] for nm, d in cs if d in PB[nm]]
    ok = [o for o in rows if share(o, o['P']['오늘']) is not None]
    c_lo = sum(1 for o in ok if share(o, o['P']['오늘']) <= 0.5); c_hi = sum(1 for o in ok if share(o, o['P']['오늘'], 'hi') <= 0.5); c_bd = sum(1 for o in ok if share(o, o['P']['오늘'], beds=True) <= 0.5)
    c30 = sum(1 for o in ok if share(o, o['P']['오늘'], H=o['Hw']) <= 0.5)
    o2.append('\n## T1675 §5 표에 한 줄 — ㉱ T1641 몫(기준 판 같은 상태 · 열 마을 문턱 셈 날)\n')
    o2.append('| 고비 일곱 칸은 안 셈 | 열 마을 문 닫힌 날 / 셈 날 |'); o2.append('|---|---|')
    o2.append('| 옛 · 새 · ㉮ · ㉯ · ㉰ (T1675) | 3033 · 1577 · 1413 · 1657 · 2932 / 3365 |')
    o2.append('| ㉱ T1641 몫 lo(빈 자리 0) | %d / %d (몫 선 날 %d) |' % (c_lo, len(rows), len(ok)))
    o2.append('| ㉱ T1641 몫 hi(빈 자리 ≥ 1 · cntF = 농부) | %d / %d |' % (c_hi, len(rows)))
    o2.append('| ㉱ T1641 몫 lo + 침상 hc | %d / %d |' % (c_bd, len(rows)))
    o2.append('| ㉱ T1641 몫 lo · H = max(30, 겨울 남은 날)(T1619 끈 세계의 문 날 수) | %d / %d |' % (c30, len(rows)))
    R2 = dict(births=T['bn'], bs=T['bs'], medlo=med(T['lo']), zlo=z(T['lo']), medhi=med(T['hi']), zhi=z(T['hi']), zbd=z(T['bd']), pre=T['pre'], cl=T['cl'], ch=T['ch'], cb=T['cb'], co=T['co'], u_lo=c_lo, u_hi=c_hi, u_bd=c_bd, u30=c30, u_n=len(rows), u_ok=len(ok))
    open(os.path.join(OUTD, '굶은열마을_T1641몫.md'), 'w').write('\n'.join(o2) + '\n')

    # ---- 할 일 3 — 한 사람 더의 거둠 몫 ↔ 실제(마을 안 기울기)
    o3 = ['# T1716 할 일 3 — 한 사람 더의 거둠 몫(T1641) ↔ 실제 한 사람 더의 흐름(마을 안 기울기)\n',
          'T1641(main `t1652Model`): 한 사람 더의 거둠 = (P/cntF)·min(1, 빈 식량 자리) — 빈 자리가 있으면 ≥ P/N(cntF ≤ N) · 헤더(`t1641Model` 옛 글자)는 min(P/N, P/cntF) = P/N. 그래서 빈 자리가 있는 날 T1641 몫의 **아래 끝 = 1인 평균 P/N**(P = EMA 대용 · 밭 밖) · 위 끝 = P/농부. 빈 자리가 없으면 0(capF 가 원자료에 없어 날마다 못 가른다).',
          '실제 = 같은 마을 지난 365날(≥ 30날)의 1인 순 흐름 z = nf/N 을 사람 수 N 에 가중 최소제곱(T1675 §3 ② 꼴) → 한 사람 더 = z(N) + N·b(b = 기울기) · 15날마다 · 하루치 단위.\n',
          '| 판 | 마을 크기 | 칸 | 기울기 b 가운데(음수 몫) | 실제 z + N·b 가운데 | 실제 ≤ 0 몫 | T1641 아래 끝 P/N 가운데 | P/N ÷ 실제 가운데(실제 > 0) | T1641 위 끝 P/농부 가운데 | 위 끝 ÷ 실제 가운데 |', '|---|---|---|---|---|---|---|---|---|---|']
    R3 = {}
    for tag, VV, PP in (('기준', VB, PB), ('새', VN, PN)):
        for lab, lo_, hi_ in (('8 ~ 30', 8, 30), ('30 ~ 60', 30, 60), ('60 +', 60, 10 ** 9)):
            cells = []
            for nm in VV:
                D = VV[nm]; P = PP[nm]
                for d in sorted(P):
                    if d % 15 or d < 60: continue
                    o = P[d]; N = o['N']
                    if not (lo_ <= N < hi_) or o['P']['EMA'] is None: continue
                    pts = [(D[c]['n'], D[c]['nf'] / D[c]['n']) for c in range(d - 365, d) if c in D and D[c]['n'] and D[c]['nf'] is not None]
                    if len(pts) < 30: continue
                    Sw = sum(n for n, _ in pts); Nb = sum(n * n for n, _ in pts) / Sw; zb = sum(n * z_ for n, z_ in pts) / Sw
                    sxx = sum(n * (n - Nb) ** 2 for n, _ in pts); b = (sum(n * (n - Nb) * (z_ - zb) for n, z_ in pts) / sxx) if sxx > 1e-9 else 0.0
                    act = zb + b * (N - Nb) + N * b
                    m641 = o['P']['EMA'] / N; mhi = o['P']['EMA'] / o['fa'] if o['fa'] >= 1 else None
                    cells.append((b, act, m641, mhi))
            if not cells: continue
            pos = [c for c in cells if c[1] > 0]
            r_lo = med([c[2] / c[1] for c in pos]); r_hi = med([c[3] / c[1] for c in pos if c[3] is not None])
            R3[(tag, lab)] = (r_lo, r_hi, med([c[1] for c in cells]), med([c[2] for c in cells]))
            o3.append('| %s | %s | %d | %s (%s %%) | %s | %s %% | %s | %s | %s | %s |' % (tag, lab, len(cells), f(med([c[0] for c in cells]), 4), f(sum(1 for c in cells if c[0] < 0) / len(cells) * 100, 0), f(med([c[1] for c in cells]), 3),
                      f(sum(1 for c in cells if c[1] <= 0) / len(cells) * 100, 0), f(med([c[2] for c in cells]), 3), f(r_lo, 2), f(med([c[3] for c in cells if c[3] is not None]), 3), f(r_hi, 2)))
    open(os.path.join(OUTD, '한사람더_몫_실제.md'), 'w').write('\n'.join(o3) + '\n')

    # ---- 할 일 4 — P 를 무엇으로 대나
    o4 = ['# T1716 할 일 4 — P 자리에 무엇을(오늘 · EMA · ⓐ 옛 장부 · ⓑ 새 장부) · 할 일 2 칸이 어떻게 바뀌나\n',
          'P 대용(모두 밭 밖 순 흐름 nf · 하루치/날): **오늘** = 그날 max(0, nf)(main `t1641Day` 글자 — T1652 나 "EMA 아님") · **EMA** = max(0, nf) 의 EMA α 0.05(T1641 머리말 · 카드가 읽은 것) · **ⓐ 옛 장부** = 그 마을 지난 ≤ 365날 nf 평균(옛 장부 `hI` = 그날 순 흐름 그대로 · 사람 수 그대로 들임) · **ⓑ 새 장부** = 지난 ≤ 365날 1인 nf 평균 × 오늘 사람(T1671 1인 몫 × 사람). "+밭" = 그 창(H 날)에 실제로 든 밭 거둠 ÷ H 를 더함(장부의 `_t1452Fm` 밭 일정 자리 · 실제로 대신).',
          '장부 이력 평균은 철 모양(`_t1419FlowAt`)을 안 곱한 것이다(probe 에 고리 칸이 없다) — ⓐ ⓑ 의 "H 날 듦 ÷ H" 의 대용. 실제 = 그날부터 H 날 안 실제 nf 평균(마을이 비면 그날까지 · 원자료 끝을 넘으면 뺌).\n',
          '| 판 · 범위 | P | 몫 선 날 | P − 실제 가운데(하루치/날) | \\|P − 실제\\| ÷ 실제 가운데 | 열 마을 첫 굶음 앞 닫힌 날 lo / 산 날 | 태어난 수의 날 몫 가운데 · 0 몫 | ㉱ 3,365 닫힌 날 lo |', '|---|---|---|---|---|---|---|---|']
    R4 = {}
    for tag, VV, PP in (('새 · 열 마을', VN, PN), ('기준 · 열 마을', VB, PB), ('새 · 전 마을', VN, PN)):
        names = ten if '열' in tag else list(PP)
        for k in K + ['ⓐ+밭', 'ⓑ+밭']:
            def Pof(o, k=k):
                if k.endswith('+밭'):
                    b0 = o['P'][k[0]]; return None if (b0 is None or o['farmH'] is None) else b0 + o['farmH']
                return o['P'][k]
            allok = lambda o: all(o['P'][kk] is not None for kk in K) and o['Hl'] and (o['farmH'] is not None or not k.endswith('+밭'))   # 넷(+밭이면 밭 창도) 다 선 같은 날만 — 칸끼리 같은 날 위
            A = [o for nm in names for o in PP[nm].values() if allok(o)]
            diff = [Pof(o) - o['real'] for o in A if o['real'] is not None and not k.endswith('+밭')]
            rel = [abs(Pof(o) - o['real']) / o['real'] for o in A if o['real'] is not None and o['real'] > 0 and not k.endswith('+밭')]
            cl = '–'; bl = '–'; u = '–'
            if '열' in tag:
                pre = 0; c = 0; bs = []
                for nm in names:
                    P = PP[nm]; fd0 = None; prev = 0
                    for d in sorted(VV[nm]):
                        x = VV[nm][d]['fd'] or 0
                        if x > prev and fd0 is None: fd0 = d
                        prev = x
                    for d, o in P.items():
                        if not allok(o): continue
                        s = share(o, Pof(o))
                        if fd0 is None or d < fd0: pre += 1; c += s <= 0.5
                        if o['r'] is not None and o['r'] > 0.5 and o['b']: bs += [s] * o['b']
                cl = '%d / %d' % (c, pre); bl = '%s · %s %%' % (f(med(bs), 2), f(z(bs), 0))
                if tag.startswith('기준'):
                    okk = [o for o in rows if allok(o)]
                    u = '%d / %d (선 날 %d)' % (sum(1 for o in okk if share(o, Pof(o)) <= 0.5), len(rows), len(okk))
                    R4[('u', k)] = sum(1 for o in okk if share(o, Pof(o)) <= 0.5)
                else:
                    R4[('n', k)] = (c, pre, med(bs), z(bs), med(diff), med(rel))
            if tag == '새 · 전 마을': R4[('all', k)] = (med(diff), med(rel))
            o4.append('| %s | %s | %d | %s | %s | %s | %s | %s |' % (tag, k, len(A), f(med(diff), 2) if diff else '(밭 앞 칸과 같음)', f(med(rel), 2) if rel else '–', cl, bl, u))
    open(os.path.join(OUTD, 'P_대봄.md'), 'w').write('\n'.join(o4) + '\n')
    json.dump(dict(R2=R2, R3={'%s|%s' % k: v for k, v in R3.items()}, R4={'%s|%s' % k: v for k, v in R4.items()}, ten=ten), open(os.path.join(OUTD, '..', '도구', 'r1716.json'), 'w'), ensure_ascii=False, indent=1)
    print('\n'.join(o1)); print('\n'.join(o2)); print('\n'.join(o3)); print('\n'.join(o4))

main()
