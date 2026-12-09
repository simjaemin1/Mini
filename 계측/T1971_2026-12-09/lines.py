#!/usr/bin/env python3
# T1971 원정 줄 — 판 둘(㉱ A · 끔 + 쌀 O)의 한 마을: 날마다 제 캐러밴 떠남(nc) · 도착지 교역(tradeLog · 판 짐 / 사 온 짐) · 집에 닿은 짐 · 찾아온 캐러밴(판 짐 / 사 간 짐) · 곳간 먹을 것
import json, glob, sys
ROOT = '/tmp/t1971'
def load(a):
    T = {}; N = {}
    for l in open(glob.glob(ROOT + '/%s/sbc-*/*.t1971.jsonl' % a)[0]):
        if l.startswith('{"day"'): o = json.loads(l); T[o['day']] = o
    for l in open(glob.glob(ROOT + '/%s/sbc-*/*.t1948.jsonl' % a)[0]):
        if l.startswith('{"day"'): o = json.loads(l); N[o['day']] = o
    return T, N
def day(T, N, v, d):
    out = []
    for c in (N.get(d, {}).get('nc') or []):
        if c[0] == v: out.append('떠남→%s %s×%d 받을 %s' % (c[1], c[5], c[6], c[7]))
    for r in (T.get(d, {}).get('trade') or []):
        if r[1] == v: out.append('[제] %s 에서 %s×%.0f 팔고 %s×%.0f 삼%s' % (r[2], r[3], r[4] or 0, r[7], r[8] or 0, ' 털림' if r[9] else ''))
        if r[2] == v: out.append('[손] %s 가 %s×%.0f 놓고 %s×%.0f 사 감%s' % (r[1], r[3], r[4] or 0, r[7], r[8] or 0, ' 털림' if r[9] else ''))
    for h in (T.get(d, {}).get('homes') or []):
        if h[1] == v: out.append('집 닿음 %s×%.0f(%s)%s' % (h[3], h[4], h[2], ' 버림' if h[6] else ''))
    V = (T.get(d, {}).get('V') or {}).get(v)
    return out, V
if __name__ == '__main__':
    a, o, v, d0, d1 = sys.argv[1:6]
    TA, NA = load(a); TO, NO = load(o)
    for d in range(int(d0), int(d1) + 1):
        x, vx = day(TA, NA, v, d); y, vy = day(TO, NO, v, d)
        print('%d | ㉱ 곳간 %s : %s || 끔 곳간 %s : %s' % (d, vx and vx[1], '; '.join(x) or '-', vy and vy[1], '; '.join(y) or '-'))
