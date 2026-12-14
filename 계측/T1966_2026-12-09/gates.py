#!/usr/bin/env python3
# T1966 멈춘 문 표 — T1957 판 줄(data/<판>/t1948.jsonl.gz): 굶은 마을마다 첫 굶음 앞 100날 발주 멈춘 문 날 수 · 떠남 · 들여온 먹을 것 ↔ 끔 + 쌀 판 같은 마을 같은 날
import json, gzip, sys, collections
B = '/home/user/bg/계측/T1957_2026-12-09/data/'
def L(a):
    R = {}
    for l in gzip.open(B + a + '/t1948.jsonl.gz', 'rt'):
        if l.startswith('{"day"'): o = json.loads(l); R[o['day']] = o
    return R
def win(R, n, d0, d1):
    e = collections.Counter(); lg = None
    for d in range(d0 + 1, d1 + 1):
        if d not in R: continue
        for k, c in R[d]['end'].items():
            vn, why = k.split('|')
            if vn == n: e[why] += c
    p, q = R[d0]['V'][n], R[d1]['V'][n]
    return dict(end=dict(e), days=d1 - d0, sent=q[1] - p[1], imp=round(q[3] - p[3]), pop=(p[0], q[0]), stock=(p[6], q[6]), raided=q[2] - p[2])
for arm, off in [('R7', 'B7'), ('R42', 'B42'), ('D42', 'B42'), ('D7', 'B7'), ('R1020', 'B1020'), ('D1020', 'B1020')]:
    A, O = L(arm), L(off); last = A[max(A)]['V']
    st = sorted(((v[4], n) for n, v in last.items() if v[4] > 0), reverse=True)
    for s, n in st:
        d0 = min(d for d in sorted(A) if A[d]['V'][n][4] > 0); a = max(1, d0 - 100)
        print(json.dumps(dict(arm=arm, v=n, starve=s, first=d0, on=win(A, n, a, d0), off=win(O, n, a, d0)), ensure_ascii=False))
