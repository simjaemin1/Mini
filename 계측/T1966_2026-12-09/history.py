#!/usr/bin/env python3
# T1966 멈춘 문 내력 — 마을 하나 · 20날 칸: 문(none · cand · opp · b-) 날 수 · 떠남 · 들여온 먹을 것 · 곳간(칸 끝) · 사람 · 털림 · 그 마을 다리 가운데 도적 훅이 손실을 올린 몫은 세계 합만 있어 안 적음
import json, gzip, sys, collections
B = '/home/user/bg/계측/T1957_2026-12-09/data/'
def L(a):
    R = {}
    for l in gzip.open(B + a + '/t1948.jsonl.gz', 'rt'):
        if l.startswith('{"day"'): o = json.loads(l); R[o['day']] = o
    return R
for spec in sys.argv[1:]:
    arm, off, n, d0, d1 = spec.split(':'); d0, d1 = int(d0), int(d1); A, O = L(arm), L(off)
    print('==', arm, '↔', off, n)
    for b0 in range(d0, d1, 20):
        b1 = b0 + 20; row = []
        for R in (A, O):
            e = collections.Counter()
            for d in range(b0 + 1, b1 + 1):
                for k, c in (R.get(d, {}).get('end') or {}).items():
                    vn, why = k.split('|')
                    if vn == n: e[why] += c
            p, q = R[b0]['V'][n], R[b1]['V'][n]
            row.append('%s 떠남 %d 들여옴 %d 곳간 %d 사람 %d 털림 %d' % (dict(e), q[1] - p[1], round(q[3] - p[3]), q[6], q[0], q[2] - p[2]))
        print('  %d-%d | ㉱: %s | 끔: %s' % (b0, b1, row[0], row[1]))
