#!/usr/bin/env python3
# T1913 마을 띠 — table.py 의 '날 D' 줄을 읽어 띠(ⓞ B0 · ㉰ B3 · ㉰₂ F2 · ㉰₃ F3 최소 ~ 최대)와 ㉮ B1 · ㉯ B2 · ㉱ D1 · ㉲ D2 안/밖
import subprocess, re, sys, os
H = os.path.dirname(os.path.abspath(__file__)); D = int(sys.argv[1]) if len(sys.argv) > 1 else 1250
NAME = {'B0': 'ⓞ', 'B3': '㉰', 'F2': '㉰₂', 'F3': '㉰₃', 'B1': '㉮', 'B2': '㉯', 'D1': '㉱', 'D2': '㉲'}
BAND, TEST = ['B0', 'B3', 'F2', 'F3'], ['B1', 'B2', 'D1', 'D2']
COLS = [('사람', r'사람 (\d+)'), ('출생', r'출생\(ΔN\+죽음\+떠남\) (\d+)'), ('굶어 죽음 늘음', r'굶어 죽음 누계 \d+\(([+-]\d+)\)'), ('빈 마을', r'빈 마을 (\d+)'),
        ('떠남', r'떠남 ([+-]\d+)'), ('싸움 사상', r'싸움 사상 ([+-]\d+)'), ('선포', r'선포 ([+-]\d+)'), ('떠난 캐러밴', r'떠난 캐러밴 ([+-]\d+)')]
out = subprocess.run(['python3', os.path.join(H, 'table.py')] + BAND + TEST, capture_output=True, text=True).stdout
val = {}; cur = None
for line in out.splitlines():
    m = re.match(r'== (\S+)', line)
    if m: cur = m.group(1); continue
    if line.strip().startswith('날 %d:' % D): val[cur] = {k: int(re.search(p, line).group(1)) for k, p in COLS}
print('| 칸 | ' + ' | '.join(NAME[a] for a in BAND) + ' | 띠 | ' + ' | '.join(NAME[a] for a in TEST) + ' |')
print('|' + '---|' * (2 + len(BAND) + len(TEST)))
outn = 0
for k, _ in COLS:
    xs = [val[a][k] for a in BAND if a in val]; lo, hi = min(xs), max(xs)
    cells = []
    for a in TEST:
        if a not in val: cells.append('–'); continue
        x = val[a][k]; ok = lo <= x <= hi; outn += (not ok) and a in ('D1', 'D2')
        cells.append('%d %s' % (x, '안' if ok else '**밖**'))
    print('| %s | %s | %d ~ %d | %s |' % (k, ' | '.join(str(val[a][k]) if a in val else '–' for a in BAND), lo, hi, ' | '.join(cells)))
print('㉱ · ㉲ 띠 밖 칸 수:', outn)
