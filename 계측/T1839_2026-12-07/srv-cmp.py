# T1839 덧붙임 대조 — python3 -I srv-cmp.py <T1839 seg-1000.t1826.json> <T1826 ARM seg-1000.t1826.json>
import json, sys
A = json.load(open(sys.argv[1])); B = json.load(open(sys.argv[2])); c = {x: i for i, x in enumerate(A['cols'])}
ra = [r for r in A['rows'] if r[0] != 'err']; last = max(r[c['d']] for r in ra)
rb = [r for r in B['rows'] if r[0] != 'err' and r[c['d']] <= last]
print('마을-날', len(ra), len(rb), '같음' if sorted(map(json.dumps, ra)) == sorted(map(json.dumps, rb)) else '다름')
pb = [r for r in B['pr'] if r[0] != 'err' and r[0] <= last]; print('탐침', len(A['pr']), len(pb), '같음' if A['pr'] == pb else '다름')
d0 = [r for r in ra if r[c['d']] == min(x[c['d']] for x in ra)]; d1 = [r for r in ra if r[c['d']] == last]
S = lambda R, k: sum(r[c[k]] for r in R)
print('사람', S(d0, 'N'), '→', S(d1, 'N'), '· 죽음', S(d1, 'dead') - S(d0, 'dead'), '· 굶어 죽음', S(d1, 'fdDead') - S(d0, 'fdDead'), '· 떠남', S(d1, 'emig') - S(d0, 'emig'), '· 굶는 마을-날', sum(1 for r in ra if r[c['starve']] > 0))
