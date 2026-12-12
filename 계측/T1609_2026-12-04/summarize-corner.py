#!/usr/bin/env python3
# T1609 (2) 코너 표 — 결과/c<N>-<엔진>-<팔>[-oth].json · c6-<팔>.json → 마크다운(줄마다 켬 ↔ 끔 한 줄 + ○/✗ 판정 근거)
import json, os, statistics
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '결과')
def L(n):
    p = os.path.join(D, n + '.json')
    try: return json.load(open(p))
    except Exception: return None
def A(d, k='a0'): return (d or {}).get(k) or {}
def errs(d): return len((d or {}).get('zoneErr') or []) + len((d or {}).get('clientErrs') or []) + (1 if (d or {}).get('err') else 0)
def fk(x): return '-' if x is None else f'{x/1024:.0f}KB'
out = []
def line(lab, off, on, ok, note=''): out.append(f"| {lab} | {off} | {on} | {'○' if ok else '✗'} | {note} |")
def head(t): out.append(f'\n#### {t}\n'); out.append('| 줄 | 끔 | 켬 | 판정 | 비고 |'); out.append('|---|---|---|---|---|')
for eng in ('webkit', 'chrome'):
    # ①
    o, n = L(f'c1-{eng}-off'), L(f'c1-{eng}-on')
    if o or n:
        head(f'① 걷다 끊겨 다시 붙음 — {eng}')
        a0, a1 = A(o, 'a1'), A(n, 'a1')
        ok = bool(o and n) and not n.get('err') and a1.get('missFrames', 9) <= a0.get('missFrames', 0) and a1.get('dups', 9) <= a0.get('dups', 0) and errs(n) == 0
        def s(d, a): return f"거리 {d.get('distPx')}px · 빠진 프레임 {a.get('missFrames')} · 다 듦 {a.get('allMs')}ms · 같은 id 두 번 {a.get('dups')} · 화면 안 {a.get('viewN')}(늦은 {a.get('late')}/못 받음 {a.get('never')}) · welcome {fk(a.get('welcomeChars'))} {a.get('welcomeBuildings')}채 · 재접속 {d.get('reconnectMs')}ms · 에러 {errs(d)}" if d else '-'
        line('다시 붙음', s(o, a0), s(n, a1), ok, (n or o or {}).get('err', '') if (n or o) else '')
    # ②
    o, n = L(f'c2-{eng}-off'), L(f'c2-{eng}-on')
    if o or n:
        head(f'② 존 경계 접속 — {eng}')
        def s2(d): a = A(d); c = d.get('cmp') or {}; return f"자리 {a.get('local')} · welcome {a.get('welcomeBuildings')}채 {fk(a.get('welcomeChars'))} · 통째 소켓 같은 청크 id 같음 {c.get('sameAsRing')}(통째 {c.get('fullBuildings')}채/둘레 {c.get('fullInRing')}채 · 존 밖 청크 {c.get('ringChunksOutsideZone')}) · 빠진 프레임 {a.get('missFrames')} · 같은 id 두 번 {a.get('dups')} · 서버 에러 {len(d.get('zoneErr') or [])} · 클라 에러 {len(d.get('clientErrs') or [])}" if d else '-'
        ok = bool(n) and (n.get('cmp') or {}).get('sameAsRing') and A(n).get('missFrames', 9) <= A(o).get('missFrames', 0) and errs(n) == 0 and A(n).get('dups', 0) <= A(o).get('dups', 0) * 1.2 + 50
        line('경계', s2(o), s2(n), ok)
    # ③
    o, n = L(f'c3-{eng}-off'), L(f'c3-{eng}-on')
    if o or n:
        head(f'③ 손님 첫 접속 — {eng}')
        def s3(d): a = A(d); ob = d.get('onb') or {}; return f"자리 {(d.get('pos0') or {}).get('local')} · 첫 그림 {(d.get('sec') or {}).get('frame1')}초 · 빠진 프레임 {a.get('missFrames')} · 안내(상태 {ob.get('state')} · 의뢰 {ob.get('quest')} · 촌장 인사 {ob.get('greet')}/{ob.get('greetLines')}줄) · dups {a.get('dups')} · 에러 {errs(d)}" if d else '-'
        ok = bool(n and o) and (n.get('pos0') or {}).get('local') == (o.get('pos0') or {}).get('local') and A(n).get('missFrames', 9) <= A(o).get('missFrames', 0) and (n.get('onb') or {}).get('greet') == (o.get('onb') or {}).get('greet') and (n.get('onb') or {}).get('state') and errs(n) == 0 and (n['sec']['frame1'] <= o['sec']['frame1']) and A(n).get('dups', 0) <= A(o).get('dups', 0) * 1.2 + 50
        line('첫 접속', s3(o), s3(n), ok)
    # ④
    for tag, lab in (('', '(가) 내 사유지·내 가구'), ('-oth', '(나) 남의 사유지·남의 가구')):
        o, n = L(f'c4-{eng}-off{tag}'), L(f'c4-{eng}-on{tag}')
        if o or n:
            head(f'④ 사유지 안 접속 {lab} — {eng}')
            def s4(d): a = A(d); bt = a.get('byType') or {}; fu = {k: v for k, v in bt.items() if k in ('chest', 'workbench', 'drying_rack', 'campfire')}; return f"가구 {fu} · 가구 빠진 프레임 {a.get('lightMissFrames')} · 가구 다 듦 {a.get('lightAllMs')}ms · 건물 빠진 프레임 {a.get('missFrames')} · 다 듦 {a.get('allMs')}ms · 같은 id 두 번 {a.get('dups')} · 자리 {(d.get('pos1') or {}).get('local')} · 에러 {errs(d)}" if d else '-'
            ok = bool(n and o) and A(n).get('lightMissFrames', 9) <= A(o).get('lightMissFrames', 0) and A(n).get('missFrames', 9) <= A(o).get('missFrames', 0) and errs(n) == 0 and A(n).get('dups', 0) <= A(o).get('dups', 0) * 1.2 + 50
            line('사유지', s4(o), s4(n), ok)
    # ⑤
    o, n = L(f'c5-{eng}-off'), L(f'c5-{eng}-on')
    if o or n:
        head(f'⑤ 밤 접속 — {eng}')
        def s5(d): a = A(d); nt = d.get('night') or {}; return f"밤 {nt.get('isNight')}(어두움 {nt.get('dk')} · 해몫 {nt.get('phase')} · {nt.get('hudTime')}) · 안개 마스크 {nt.get('shadowMask')} · 불빛 {a.get('lightN')}개 빠진 프레임 {a.get('lightMissFrames')} · 건물 빠진 프레임 {a.get('missFrames')} · 다 듦 {a.get('allMs')}ms · 같은 id 두 번 {a.get('dups')} · 에러 {errs(d)}" if d else '-'
        ok = bool(n and o) and (n.get('night') or {}).get('isNight') and (n.get('night') or {}).get('shadowMask') and A(n).get('lightMissFrames', 9) <= A(o).get('lightMissFrames', 0) and A(n).get('missFrames', 9) <= A(o).get('missFrames', 0) and errs(n) == 0 and A(n).get('dups', 0) <= A(o).get('dups', 0) * 1.2 + 50
        line('밤', s5(o), s5(n), ok)
# ⑥
o, n = L('c6-off'), L('c6-on')
if o or n:
    head('⑥ 사람 20명 같은 틱 접속 — 세 번 가운데 값(ws 클라 · 직결)')
    def med(d, f):
        v = [f(r) for r in (d or {}).get('reps', []) if not r.get('err')]; v = [x for x in v if x is not None]
        return statistics.median(v) if v else None
    def g(path):
        def f(r):
            x = r
            for p in path:
                x = (x or {}).get(p) if isinstance(x, dict) else None
            return x
        return f
    def s6(d):
        if not d: return '-'
        m = lambda f: med(d, f)
        return f"그 틱 ms(틱 본문 최대, 20명 창) {m(g(['during','tickMsMax']))} · 앞 {m(g(['before','tickMsMax']))} · 뒤 {m(g(['after','tickMsMax']))} · 루프 지연 최대 {m(g(['during','loopMaxMs']))}ms · 틱 도착 간격 최대 {m(g(['tickGapMaxDuring']))}ms(앞10 {m(g(['tickGapMaxBefore10']))} · 뒤10 {m(g(['tickGapMaxAfter10']))}) · 20개 welcome까지 {m(g(['allWelcomeMs']))}ms · welcome 총 {(m(g(['welcomeBytes'])) or 0)/1048576:.1f}MB"
    a, b = med(o, g(['during', 'tickMsMax'])), med(n, g(['during', 'tickMsMax']))
    line('20명', s6(o), s6(n), a is not None and b is not None and b <= a, ('★ 켬 틱 ms > 끔' if (a is not None and b is not None and b > a) else '') + ' 원값 = 결과/c6-*.json')
print('\n'.join(out))
