# T1675 할 일 4 · 6 — 굶은 마을 열 줄 · 문턱이 셈된 날이 준 까닭 (두 판 원자료)
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t1675_lib import *
BASE, NEW, OUT = sys.argv[1:4]
EMPTY = ['어촌5', '농촌6', '농촌11', '농촌14', '농촌18']

def actual_min(D, d, h, dead=None):
    """d 날부터 h 날 안의 곳간 S 가장 낮은 값(원자료 끝에서 잘리면 None · 마을이 창 안에서 비면(dead = 마지막 산 날) 그날까지의 가장 낮은 값 — 빈 마을의 실제 골)"""
    m = None
    for k in range(0, h + 1):
        r = D.get(d + k)
        if dead is not None and d + k > dead: return m
        if r is None or r['S'] is None: return None
        m = r['S'] if m is None else min(m, r['S'])
    return m

def vline(D):
    days = sorted(D); alive = [d for d in days if D[d]['n']]
    openD = [d for d in alive if D[d]['r'] is not None and D[d]['r'] > 0.5]
    births = sum((D[d]['b'] or 0) for d in openD)
    fd0 = None; prev = 0
    for d in days:
        fd = D[d]['fd'] or 0
        if fd > prev and fd0 is None: fd0 = d
        prev = fd
    down = None; down1 = None; was = False   # down = 첫 굶음 앞(없으면 끝까지) 마지막으로 문 몫이 0.5 밑으로 내린 날 · down1 = 처음 내린 날
    for d in alive:
        r = D[d]['r']
        if r is None: continue
        if fd0 is not None and d > fd0: break
        if r > 0.5: was = True
        elif was: down = d; was = False; down1 = down1 if down1 is not None else d
    gaps = []
    dead = alive[-1] if (alive and not D[days[-1]]['n']) else None   # 빈 마을 = 마지막 산 날
    for d in openD:
        r = D[d]
        if r['t9d'] == d and r['mw'] is not None and r['pC'] and (d + 365 <= max(days) or dead is not None):
            a = actual_min(D, d, 365, dead)
            if a is not None: gaps.append((r['mw'] - a) / r['pC'])
    return dict(nopen=len(openD), nalive=len(alive), births=births, fd0=fd0, down=down, gap=med(gaps), ng=len(gaps), fdtot=D[days[-1]]['fd'] or 0, nend=D[days[-1]]['n'], d1open=openD[0] if openD else None, down1=down1)

def main():
    rb, VB = load(BASE); rn, VN = load(NEW)
    ln = {nm: vline(VN[nm]) for nm in VN}
    starv = sorted([nm for nm in VN if nm not in EMPTY], key=lambda nm: -ln[nm]['fdtot'])[:5]
    ten = EMPTY + starv
    o = ['# T1675 할 일 4 — 굶은 마을 열 줄 (새 판의 빈 마을 다섯 + 굶어 죽음 많은 다섯 · 기준 판의 같은 마을)\n',
         '문 열린 날 = 그날 문 몫 `_t1306R` > 0.5 · 태어난 수 = 문 열린 날 사이 새로 선 사람(출생 · 이주 합 `b`) · 첫 굶음 = `_fdDeadTot` 이 처음 늘어난 날 · 문 닫힘 = 첫 굶음 앞에서 문 몫이 마지막으로 0.5 밑으로 내린 날(괄호 = 처음 내린 날 · 문은 날마다 오르내린다) · 골 차 = 그날 문 칸의 창 안 골(minW · 사람 N+1 · 문이 읽는 값) − 그날부터 365날 안 곳간 S 의 가장 낮은 값(날치 = ÷ 그날 하루치 · 가운데 · 365날이 자료 안에 드는 날만 · n=)\n',
         '| 마을 | 끝 인구 새 / 기준 | 굶어 죽음 새 / 기준 | 문 열린 날 / 산 날 새 | 그 사이 태어난 수 새 | 첫 굶음 날 새 | 문 닫힘 날 새(첫 굶음 앞 마지막) | 골 차 가운데(날치) 새 | 문 열린 날 / 산 날 기준 | 태어난 수 기준 | 첫 굶음 기준 | 문 닫힘 기준 | 골 차 기준 |', '|' + '---|' * 13]
    for nm in ten:
        a = ln[nm]; b = vline(VB[nm]) if nm in VB else None
        o.append('| %s%s | %s / %s | %s / %s | %d / %d | %d | %s | %s | %s (n=%d) | %s | %s | %s | %s | %s |' % (nm, ' (빈)' if nm in EMPTY else '', a['nend'], b['nend'] if b else '–', a['fdtot'], b['fdtot'] if b else '–', a['nopen'], a['nalive'], a['births'], a['fd0'], '%s (처음 %s)' % (a['down'], a['down1']), f(a['gap'], 1), a['ng'],
                   ('%d / %d' % (b['nopen'], b['nalive'])) if b else '–', b['births'] if b else '–', b['fd0'] if b else '–', b['down'] if b else '–', ('%s (n=%d)' % (f(b['gap'], 1), b['ng'])) if b else '–'))
    tot = lambda L, k: sum(x[k] for x in L)
    A = [ln[nm] for nm in ten]; B = [vline(VB[nm]) for nm in ten if nm in VB]
    o.append('\n열 마을 합: 새 — 문 열린 날 %d · 그 사이 태어난 수 %d · 굶어 죽음 %d / 기준 — 문 열린 날 %d · 태어난 수 %d · 굶어 죽음 %d\n' % (tot(A, 'nopen'), tot(A, 'births'), tot(A, 'fdtot'), tot(B, 'nopen'), tot(B, 'births'), tot(B, 'fdtot')))
    # 할 일 6 — 문턱이 셈된 날 준 까닭(고비 일곱 · 전 마을)
    o.append('## 할 일 6 — 문턱이 셈된 날 2,245 → 1,397(고비 일곱)이 준 까닭\n')
    o.append('문은 출생 압력 dP > 0 이고 집이 안 찬 날에만 물린다(`t1297NeedDays` 호출 자리 `economy-sim.js:6699` · 집 찬 날은 윗줄에서 dP = 0). 그래서 "문턱이 셈된 날" = 산 날 − 집 찬 날 − 압력 0 날.\n')
    o.append('| 판 | 범위 | 산 날 | 집 찬 날(n ≥ min(주거, 침상)) | 집 안 찬 날 | 문턱 셈 날 | 셈 날 ÷ 집 안 찬 날 |'); o.append('|---|---|---|---|---|---|---|')
    for lab, rec in (('기준', rb), ('새', rn)):
        for scope, names in (('고비 일곱', NAMES), ('전 마을', None)):
            al = full = asked = nf = 0
            for j, nm in enumerate(rec['vil']):
                if names and nm not in names: continue
                for dd in rec['days']:
                    X = dd['V']; d = X['d'][j]
                    if d is None or not X['n'][j]: continue
                    al += 1; hc = X['hc'][j]; fl = hc is not None and X['n'][j] >= hc; full += fl
                    a = (X['t9d'][j] == d and X['q'][j] is not None); asked += a; nf += (not fl)
            o.append('| %s | %s | %d | %d | %d | %d | %.3f |' % (lab, scope, al, full, nf, asked, asked / nf))
    o.append('\n고비 일곱 마을별 산 날(기준 → 새): ' + ' · '.join('%s %d → %d' % (nm, vline(VB[nm])['nalive'], vline(VN[nm])['nalive']) for nm in NAMES))
    open(OUT, 'w').write('\n'.join(o) + '\n'); print('\n'.join(o))
main()
