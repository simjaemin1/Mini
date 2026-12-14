# T1924 표 짓기: python3 tab.py <판 폴더>  → 표 ① · ② · 한 줄 답의 수(stdout · md)
import json, sys, collections
D = sys.argv[1] if len(sys.argv) > 1 else '/home/user/t1924'
def load(f): return {o['d']: o for o in (json.loads(l) for l in open(f'{D}/{f}')) if 'd' in o}
import os
X = {k: load(f'{k}120.obs.jsonl') for k in 'abcdfgh' if os.path.exists(f'{D}/{k}120.obs.jsonl')}; E = load('e60.obs.jsonl')
ARMS = [k for k in 'abcdfgh' if k in X]
g = lambda r, k: (r.get(k) or 0)
S = lambda R, k: sum(g(r, k) for r in R)
print('## 합(51 마을)')
print('| 팔 | 날 | 사람 | 죽음 | 굶어 죽음(fd) | 사냥꾼(econ) | 사냥꾼 몸 | 든 마리 누계 | 그날 든 고기 | 곳간 고기 | 레거시 짐승(닿는 거리) | 블록 | 몸 판 | 닿는 거리 짐승 0 마을 |')
print('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|')
for k in ARMS:
    for d in (30, 60, 90, 120):
        if d not in X[k]: continue
        R = X[k][d]['rows']
        print(f"| {k} | {d} | {S(R,'pop')} | {S(R,'dead')} | {S(R,'fd')} | {S(R,'h')} | {S(R,'hb')} | {S(R,'got')} | {S(R,'meatIn'):.1f} | {S(R,'meat'):.0f} | {S(R,'leg')} | {S(R,'blk')} | {S(R,'body')} | {sum(1 for r in R if g(r,'leg')+g(r,'body')==0)} |")
for d in (30, 60):
    R = E[d]['rows']; print(f"| e(덧 저울) | {d} | {S(R,'pop')} | {S(R,'dead')} | {S(R,'fd')} | {S(R,'h')} | {S(R,'hb')} | {S(R,'got')} | {S(R,'meatIn'):.1f} | {S(R,'meat'):.0f} | {S(R,'leg')} | {S(R,'blk')} | {S(R,'body')} | |")
print('\n## 사냥꾼-날(날 1~120)')
for k in ARMS:
    N_ = max(X[k]); H = sum(S(X[k][d]['rows'], 'h') for d in range(1, N_ + 1)); P = sum(S(X[k][d]['rows'], 'pop') for d in range(1, N_ + 1)); M = sum(S(X[k][d]['rows'], 'meatIn') for d in range(1, N_ + 1))
    agg = {q: sum(S(X[k][d]['rows'], q) for d in range(2, N_ + 1)) for q in ('hb', 'hGot', 'hEmpty', 'hNoOpen', 'hNoBud', 'hNoReach', 'hRefuse', 'hFrac')}
    w = sorted(r['wcell'] for d in range(2, N_ + 1) for r in X[k][d]['rows'] if r.get('wcell') is not None)
    print(k, 'econ 사냥꾼-날', H, '사람-날', P, '몫', round(H / P, 3), '든 고기', round(M), '고기/사냥꾼-날', round(M / max(1, H), 3), agg, '걸은 칸 중앙', w[len(w) // 2] if w else None)
EH = sum(S(E[d]['rows'], 'h') for d in range(1, 61)); print('e 사냥꾼-날(60)', EH, '든 고기', round(sum(S(E[d]['rows'], 'meatIn') for d in range(1, 61))))
base = extra = 0
for d in range(1, 121):
    ra = {r['n']: r['h'] for r in X['a'][d]['rows']}
    for r in X['b'][d]['rows']: base += min(r['h'], ra[r['n']]); extra += max(0, r['h'] - ra[r['n']])
print('b 사냥꾼-날: ㉠ 만큼', base, '· 더 뽑힌', extra, round(extra / (base + extra), 3))
for k in [a for a in 'bcegh' if a in X or a == 'e']:
    Y = X[k] if k != 'e' else E; C = collections.Counter()
    for o in Y.values():
        for r in o['rows']:
            for kk, v in (r.get('jin') or {}).items(): C[kk] += v
    print(k, '사냥꾼이 된 길', dict(C))
# 표 ②: ㉡ 에서 가장 많이 준 다섯
ra = {r['n']: r for r in X['a'][120]['rows']}; rb = {r['n']: r for r in X['b'][120]['rows']}
top = sorted(ra, key=lambda n: ra[n]['pop'] - rb[n]['pop'], reverse=True)[:5]
print('\n## 표 ② ㉡ 가장 많이 준 다섯', top)
for n in top:
    print(f'\n### {n} (㉠ {ra[n]["pop"]} → ㉡ {rb[n]["pop"]} · land.game {rb[n]["game"]})')
    print('| 날 | 사람 | 사냥꾼 | 사냥꾼 몸 | 든 마리 | 고기 값(배치가 읽은) | 수요 D | 사냥꾼이 된 길 | 레거시 짐승 | 장부 짐승 |'); print('|---|---|---|---|---|---|---|---|---|---|')
    J = collections.Counter(); got0 = 0
    for d in range(1, 121):
        r = [x for x in X['b'][d]['rows'] if x['n'] == n][0]
        for kk, v in (r.get('jin') or {}).items(): J[kk] += v
        if d in (5, 10, 15, 20, 30, 45, 60, 90, 120):
            print(f"| {d} | {r['pop']} | {r['h']} | {r['hb']} | {r['got']} | {r['pm']} | {r['D']} | {dict(J)} | {r['leg']} | {r['led']:.0f} |"); J = collections.Counter()
# 되먹임 도는 마을: 값 줄(rat)로 사냥꾼이 된 날에 그 마을 든 고기 0 · 사냥꾼 수가 ㉠ 보다 많음
for k in [a for a in 'bcg' if a in X]:
    loop = set(); hv = set()
    for d in range(1, 121):
        ra = {r['n']: r['h'] for r in X['a'][d]['rows']}
        for r in X[k][d]['rows']:
            if r['h'] > 0: hv.add(r['n'])
            j = r.get('jin') or {}
            if (j.get('birth:rat', 0) + j.get('sw:rat', 0)) > 0 and r['meatIn'] == 0 and r['h'] > ra[r['n']]: loop.add(r['n'])
    print(k, '되먹임 도는 마을', len(loop), '/ 사냥꾼 있는 마을', len(hv))

# 표 ① 마을 × 팔 × 날 — 따로 파일
with open(f'{D}/표1_마을.md', 'w') as fo:
    fo.write('# T1924 표 ① 마을 × 팔 × 날(30 · 60 · 90 · 120)\n\n칸: 사람 · 굶어 죽음(fd 누계) · 사냥꾼(econ) · 사냥꾼 몸 · 든 마리 누계(`_t1195Got`) · 그날 든 고기 · 곳간 고기 · 닿는 거리(회관 + 영토 R + 600 px) 안 짐승 레거시 / 블록 / 몸 판 · 사냥꾼 하루 걸은 칸(32 px · 몸 평균)\n\n')
    names = [r['n'] for r in X['a'][120]['rows']]
    for n in names:
        fo.write(f'\n## {n}\n\n| 팔 | 날 | 사람 | fd | 사냥꾼 | 몸 | 든 마리 | 그날 고기 | 곳간 고기 | 레거시/블록/몸판 | 걸은 칸 |\n|---|---|---|---|---|---|---|---|---|---|---|\n')
        for k in ARMS:
            for d in (30, 60, 90, 120):
                if d not in X[k]: continue
                r = [x for x in X[k][d]['rows'] if x['n'] == n][0]
                fo.write(f"| {k} | {d} | {r['pop']} | {g(r,'fd')} | {r['h']} | {g(r,'hb')} | {g(r,'got')} | {g(r,'meatIn')} | {g(r,'meat')} | {g(r,'leg')}/{g(r,'blk')}/{g(r,'body')} | {r.get('wcell')} |\n")
