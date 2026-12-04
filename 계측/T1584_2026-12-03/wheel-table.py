# T1584 바퀴 훅 줄 → 틱당 µs 표(첫 SKIP 줄은 데움으로 뺀다 · 마지막 줄과의 차)
import json, sys
SKIP = 3
for f in sys.argv[1:]:
    L = [json.loads(x) for x in open(f) if x.strip()]
    if len(L) <= SKIP: print(f, '줄 모자람', len(L)); continue
    a, b = L[SKIP - 1], L[-1]; t = b['t'] - a['t']
    d = lambda k: (b[k] - a[k]) / t / 1000.0
    n4 = b['s4n'] - a['s4n']; d4 = lambda k: (b[k] - a[k]) / max(n4, 1) / 1000.0
    print(f"{f.split('/')[-1]}: 틱 {t} · 색인 {d('idxNs'):.1f} µs/틱 [주민 고리 {d('plLoopNs'):.1f} · 주민 나무 {d('plBuildNs'):.1f}(통째 {(b['plRe']-a['plRe'])/t*100:.0f} %) · 몹 {d('mobNs'):.1f}(통째 {(b['mobRe']-a['mobRe'])/t*100:.0f} %) · 건물 {d('bldNs'):.1f}(통째 {(b['bldRe']-a['bldRe'])/t*100:.1f} %)]"
          f" · 밀기 {d('sepNs'):.1f} [버킷 {d('sepPutNs'):.1f} · 고리 {d('sepLoopNs'):.1f} — 잰 틱(4틱에 하나) 고리 {d4('s4loopNs'):.1f} = 9칸 합 {d4('s4sumNs'):.1f} + 쓰기 {d4('s4wNs'):.1f}]"
          f" · 나무 항목 {(b['plN']-a['plN'])/t:.0f}/틱 · 밀기 줄 {(b['mov']-a['mov'])/t:.0f}/틱 · 사람 {b['hum']} · 몹 {b['mobs']} · 국면 {a['ph']:.2f}~{b['ph']:.2f}")
