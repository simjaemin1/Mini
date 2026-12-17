#!/usr/bin/env python3
# T1981 표 — 끊은 판 K · 안 끊은 쌍둥이 U · 다시 뜬 판 R (봇이 지은 것이 있는 세계)
import json, sys
K, U, R = sys.argv[1:4]
B = '/home/user/t1981/'
def rows(a, k):
    return [json.loads(l) for l in open(B + a + '.t1981.jsonl') if ('"k":"%s"' % k) in l]
def probes(a): return [json.loads(l) for l in open(B + a + '.bind.jsonl') if '"k":"p"' in l]
V = json.load(open(B + K + '.obs.jsonl.last.json'))['V']
ks = {(s['tag'], round(s['V'])): s for s in rows(K, 'snap')}
us = {s['tag']: s for s in rows(U, 'snap')}
rs = {s['tag']: s for s in rows(R, 'snap')}
kcpn = [s for s in rows(K, 'snap') if s['tag'] == 'cpn' and abs(s['V'] - V) < 1][-1]
r1 = rs['tick1']
F = ['blds', 'claims', 'mobs', 'mobN', 'near', 'passed']
def cmpf(a, b, f):
    x, y = a.get(f), b.get(f)
    if x == y: return '같음'
    if isinstance(x, list) and isinstance(y, list):
        sx, sy = set(map(json.dumps, x)), set(map(json.dumps, y))
        return '다름(%d ↔ %d · 한쪽만 %d · %d)' % (len(x), len(y), len(sx - sy), len(sy - sx))
    return '다름(%s ↔ %s)' % (json.dumps(x, ensure_ascii=False)[:120], json.dumps(y, ensure_ascii=False)[:120])
print('== 다시 뜬 첫 틱 R.tick1 ↔ 끊은 판 마지막 원자 저장 틱 끝 K.cpn (V %d)' % V)
for f in F: print('  %-8s %s' % (f, cmpf(kcpn, r1, f)))
dk, dr = kcpn.get('deedClock') or {}, r1.get('deedClock') or {}
print('  사유지 시계 off %s ↔ %s · up−V %s ↔ %s' % (dk.get('off'), dr.get('off'), (dk.get('up') or 0) - kcpn['V'], (dr.get('up') or 0) - r1['V']))
kp = [p for p in probes(K) if p['tag'] == 'cpn' and abs(p['V'] - V) < 1][-1]; rp = [p for p in probes(R) if p['tag'] == 'tick1'][0]
for n in sorted(rp['b']):
    a, b = kp['b'][n], rp['b'][n]
    print('  %-20s %s%s' % (n, '같음' if a[1] == b[1] else '다름(%d ↔ %d B)' % (a[0], b[0]), ('  값 %s ↔ %s' % (a[3], b[3])) if len(a) > 3 and len(b) > 3 else ''))
print('== 분 자리(같은 V): R ↔ U')
for t in sorted([t for t in rs if t.startswith('v')], key=lambda t: int(t[1:])):
    if t not in us: continue
    r, u = rs[t], us[t]
    if abs(r['V'] - u['V']) > 100: print('  %s V 어긋남 %d' % (t, r['V'] - u['V'])); continue
    d = [f for f in F if r.get(f) != u.get(f)]
    du, dr2 = u.get('deedClock') or {}, r.get('deedClock') or {}
    print('  %-5s 다른 칸 %s · 사유지 시계 off %s ↔ %s' % (t, ', '.join('%s %s' % (f, cmpf(u, r, f)) for f in d) or '없음', du.get('off'), dr2.get('off')))
if 'd73' in rs and 'd73' in us:
    r, u = rs['d73'], us['d73']
    print('== 날 73 머리 R ↔ U: ' + (', '.join('%s %s' % (f, cmpf(u, r, f)) for f in F if r.get(f) != u.get(f)) or '같음'))
    print('  사유지 시계 off %s ↔ %s' % ((u.get('deedClock') or {}).get('off'), (r.get('deedClock') or {}).get('off')))
def t650(a): return {x['d']: x for x in json.load(open(B + a + '/long-1020.json.t650.json'))['days']}
try:
    A, Bb = t650(U)[73], t650(R)[73]
    print('== 날 73 세계(t650 · 부름 셈 뺌) 다른 칸:', [k for k in A if k not in ('cnt', 'sites') and A[k] != Bb.get(k)])
except Exception as e: print('t650', e)
def obs(a):
    r = {}
    for l in open(B + a + '.obs.jsonl'):
        o = json.loads(l)
        if 'pop' in o and o.get('d') is not None: r[o['d']] = (o['pop'], o['nc'], o['car'])
    return r
print('== 사람 · 캐러밴 날 73', obs(U).get(73), obs(R).get(73))
