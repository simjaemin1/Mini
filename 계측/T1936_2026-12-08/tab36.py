# T1936 ㉮ 표: python3 tab36.py <판 폴더> [팔…]  — t1924 관찰기 줄(마을마다 날 줄) + t1331 탐침(무리터 줄)
import json, sys, os
D = sys.argv[1]; ARMS = sys.argv[2:] or ['off120', 'on120']
def load(f): return {o['d']: o for o in (json.loads(l) for l in open(f)) if 'd' in o and 'rows' in o}
g = lambda r, k: (r.get(k) or 0)
S = lambda R, k: sum(g(r, k) for r in R)
print('| 팔 | 날 | 사람 | 죽음 누계 | 굶어 죽음 누계 | 빈 마을 | 사냥꾼(econ) | 사냥꾼 몸 | 그날 든 고기 | 짐승 몸 | 빈 무리터(몸 0) | 사냥 무게 0 마을 |')
print('|---|---|---|---|---|---|---|---|---|---|---|---|')
tot = {}
for a in ARMS:
    X = load(f'{D}/{a}.obs.jsonl'); P = {}
    for l in open(f'{D}/{a}.probe.jsonl'):
        o = json.loads(l); P[o['d']] = o
    for d in (1, 50, 120):
        dd = max(k for k in X if k <= d); R = X[dd]['rows']; h = (P.get(d) or {}).get('homes') or {}
        print(f"| {a} | {dd} | {S(R,'pop')} | {S(R,'dead')} | {S(R,'fd')} | {sum(1 for r in R if g(r,'pop')==0)} | {S(R,'h')} | {S(R,'hb')} | {S(R,'meatIn'):.1f} | {sum(r[0] for r in h.values())} | {sum(1 for r in h.values() if r[0]==0)} | {sum(1 for r in h.values() if r[7]==0)} |")
    N = max(X); H = sum(S(X[d]['rows'], 'h') for d in range(1, N + 1)); M = sum(S(X[d]['rows'], 'meatIn') for d in range(1, N + 1))
    hb = sum(S(X[d]['rows'], 'hb') for d in range(2, N + 1)); hg = sum(S(X[d]['rows'], 'hGot') for d in range(2, N + 1)); he = sum(S(X[d]['rows'], 'hEmpty') for d in range(2, N + 1))
    tot[a] = dict(H=H, M=round(M, 1), hb=hb, got=hg, empty=he, emptyPct=round(100 * he / max(1, hb), 1))
print()
for a, t in tot.items(): print(a, '사냥꾼-날(econ)', t['H'], '든 고기 합', t['M'], '몸 사냥꾼-날', t['hb'], '잡음', t['got'], '빈손', t['empty'], f"({t['emptyPct']} %)")
# 날 120 무리터 표(켬 팔)
a = ARMS[-1]; P = {}
for l in open(f'{D}/{a}.probe.jsonl'):
    o = json.loads(l); P[o['d']] = o
dl = max(P); h = P[dl].get('homes') or {}
print(f'\n## 무리터 표 — {a} 날 {dl}(몸 많은 차례)')
print('| 무리터 | 몸 | 암컷 | 서식 칸 | 처음 몸 | 종별 몸 | 날 1 ~ 끝 사라짐(종) | 날 1 ~ 끝 남(종) | 사냥 무게 |')
print('|---|---|---|---|---|---|---|---|---|')
died, born = {}, {}
for d in sorted(P):
    for k, r in (P[d].get('homes') or {}).items():
        for s, n in r[5].items(): died.setdefault(k, {}); died[k][s] = died[k].get(s, 0) + n
        for s, n in r[6].items(): born.setdefault(k, {}); born[k][s] = born[k].get(s, 0) + n
fm = lambda x: ' · '.join(f'{s} {n}' for s, n in sorted(x.items())) or '0'
names = {}
for k, r in sorted(h.items(), key=lambda kv: -kv[1][0]):
    print(f"| {k} | {r[0]} | {r[1]} | {r[2]} | {r[3]} | {fm(r[4])} | {fm(died.get(k, {}))} | {fm(born.get(k, {}))} | {r[7]} |")
