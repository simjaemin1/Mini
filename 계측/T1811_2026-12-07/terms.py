# T1811 항별 표 — python3 -I terms.py <판 폴더> [<팔>]   (바탕 = base · 날 줄은 날줄.md 로)
# 실제 먹은 몫 = 1 − 그날 못 먹은 식량(Σ p._fdS) ÷ (남은 사람 × 하루치) — `eaten` 칸은 날것 무게라 1 을 넘어 안 씀
import json, sys, collections as C, statistics as ST
D = sys.argv[1] if len(sys.argv) > 1 else '/tmp/t1811r'; ARM = sys.argv[2] if len(sys.argv) > 2 else 'base'
med = lambda xs: ST.median(xs) if xs else float('nan')
def load(s):
    J = json.load(open(f'{D}/s-{ARM}-{s}.obs.json')); c = {x: i for i, x in enumerate(J['cols'])}; return J, c
def f(x, n=2): return '—' if x is None or x != x else f'{x:.{n}f}'
out_days = []
def per(J, c):
    rows = C.defaultdict(dict)
    for r in J['rows']: rows[r[c['vi']]][r[c['d']]] = r
    return rows
def real_a(rows, v, d, c):   # aEMA 날 차로 되셈 — 그날 한 사람(식량 자리) 거둠 · 하루치 단위
    r, p = rows[v].get(d), rows[v].get(d - 1)
    if not r or not p or r[c['aEMA']] is None or p[c['aEMA']] is None or r[c['mH']] is None: return None
    al = min(1, 1 / max(1, r[c['mH']])); x = (r[c['aEMA']] - (1 - al) * p[c['aEMA']]) / al
    return x / r[c['U']]
def src(r, c):
    U = r[c['U']] or 1; g = lambda k: (r[c[k]] or 0)
    return ((g('aGrain') + g('aGrainBy')) / U, (g('aFish') + g('aSea')) / U, g('aMeat') / U, (g('aForage') + g('aAcorn')) / U, g('aOther') / U)
for s in ('1020', '505'):
    J, c = load(s); rows = per(J, c); d0 = min(r[c['d']] for r in J['rows'])
    dv = C.Counter(x[1] for x in J['deaths']); fd = {}
    for x in J['deaths']: fd[x[1]] = min(fd.get(x[1], 10 ** 9), x[0])
    top = [v for v, _ in dv.most_common() if fd[v] >= d0 + 15][:5]
    skip = [J['vill'][v] for v, _ in dv.most_common(6) if fd[v] < d0 + 15]
    print(f'\n### {s} — 굶어 죽은 마을 위 다섯 · 첫 죽음 앞 30날(바탕 Ⓑ + ⓚ₂){" · 뜬 첫날부터 죽은 " + ", ".join(skip) + " 은 앞 30날이 없어 뺌" if skip else ""}\n')
    print('| 마을 | 굶어 죽음 · 첫 날 | 곳간 < 1날치 날 | Rf 가운데 몫: F÷H · Imp · a×W | a(EMA) ÷ 그날 실제 a 가운데 | Imp ÷ 지난 30날 실제 들여옴 | c(N) 가운데 ↔ 실제 먹은 몫 가운데 | 거둠 원천 30날(농 · 어 · 사냥 · 채집 · 그 밖, 하루치) | 철 배수 밭 · 물 |')
    print('|---|---|---|---|---|---|---|---|---|')
    for v in top:
        F0 = fd[v]; dd = [d for d in range(F0 - 30, F0) if d in rows[v]]
        Z = [d for d in dd if rows[v][d][c['FE']] / max(1, rows[v][d][c['N1']] * rows[v][d][c['U']]) < 1]
        sh = ([], [], []); ra = []; ir = []; cc = []; ea = []
        for d in Z:
            r = rows[v][d]
            if r[c['mRf']]: 
                for i, k in enumerate(('mFH', 'mImp', 'maW')): sh[i].append(r[c[k]] / r[c['mRf']])
            x = real_a(rows, v, d, c)
            if x and x > 1e-9 and r[c['mA']] is not None: ra.append(r[c['mA']] / x)
            elif r[c['mA']]: ra.append(float('inf'))
            imp30 = [rows[v][e][c['impFE']] / rows[v][e][c['U']] for e in range(d - 30, d) if e in rows[v]]
            if imp30 and sum(imp30) > 0 and r[c['mImp']] is not None: ir.append(r[c['mImp']] / (sum(imp30) / len(imp30)))
            cc.append(r[c['cN']]); ea.append(max(0, 1 - (r[c['fdS']] or 0) / max(1e-9, r[c['N1']] * r[c['U']])))
        S5 = [sum(src(rows[v][d], c)[i] for d in dd) for i in range(5)]
        sm = [rows[v][d][c['smF']] for d in dd]; sw = [rows[v][d][c['smW']] for d in dd]
        nm = J['vill'][v]
        print(f"| {nm} | {dv[v]} · {F0} | {len(Z)} | {f(med(sh[0]))} · {f(med(sh[1]))} · {f(med(sh[2]))} | {f(med(ra))} | {f(med(ir))} | {f(med(cc))} ↔ {f(med(ea))} | {' · '.join(f(x, 0) for x in S5)} | {f(min(sm))}–{f(max(sm))} · {f(min(sw))}–{f(max(sw))} |")
        for d in dd:
            r = rows[v][d]; U = r[c['U']]; x = real_a(rows, v, d, c)
            out_days.append([s, nm, d, r[c['N0']], r[c['mFH']], r[c['mImp']], r[c['maW']], r[c['mRf']], r[c['cN']], r[c['mH']], r[c['mA']], x, r[c['cntF']], *src(r, c)[:4], r[c['impFE']] / U, (r[c['eaten']] or 0) / U, (r[c['fdS']] or 0) / U, r[c['FE']] / max(1, r[c['N1']] * U), r[c['smF']], r[c['walkOut']], r[c['born']]])
    # 세계 줄 — 첫 겨울(뜬 날 ~ +199)
    A = [r for r in J['rows'] if r[c['d']] <= d0 + 199 and r[c['N0']] > 0]
    lo = [r for r in A if r[c['FE']] / max(1, r[c['N1']] * r[c['U']]) < 1 and r[c['cN']] is not None]
    cm = med([r[c['cN']] for r in lo]); em = med([max(0, 1 - (r[c['fdS']] or 0) / max(1e-9, r[c['N1']] * r[c['U']])) for r in lo])
    rev = sum(1 for r in A if r[c['cN']] is not None and r[c['cN']] < 1 - 1e-9 and (r[c['fdS']] or 0) <= 1e-9)
    clo = sum(1 for r in A if r[c['cN']] is not None and r[c['cN']] < 1 - 1e-9)
    print(f"\n세계 {s} 첫 겨울(날 {d0}–{d0 + 199}): 곳간 < 1날치 마을-날 {len(lo):,} 의 c(N) 가운데 {f(cm, 3)} ↔ 실제 먹은 몫 가운데 {f(em, 3)} · 거꾸로 c < 1 인데 그날 끼니를 다 먹은 마을-날 {rev:,} / c < 1 마을-날 {clo:,}")
with open(f'{D}/날줄-{ARM}.tsv', 'w') as o:
    o.write('\t'.join(['시드', '마을', '날', 'N', 'F÷H', 'Imp', 'a×W', 'Rf', 'c(N)', 'H', 'a(EMA)', '실제a', '식량일꾼', '농', '어', '사냥', '채집', '들여옴', '먹음', '모자람', '곳간날치', '철밭', '떠남', '출생']) + '\n')
    for x in out_days: o.write('\t'.join('' if y is None else (f'{y:.4g}' if isinstance(y, float) else str(y)) for y in x) + '\n')
