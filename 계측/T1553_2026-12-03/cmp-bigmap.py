#!/usr/bin/env python3
# 큰 지도 캔버스(toDataURL) 끔 ↔ 켬 픽셀 견줌 — 엔진마다 · 맞춤(fit)/줌인(in) 두 보기
import base64, io, sys, os
from PIL import Image, ImageChops
D = sys.argv[1] if len(sys.argv) > 1 else '/tmp/t1553-shots'
def img(p):
    s = open(p).read(); return Image.open(io.BytesIO(base64.b64decode(s.split(',', 1)[1]))).convert('RGB')
for eng in ('webkit', 'chrome'):
    for view in ('fit', 'in'):
        a, b = f'{D}/{eng}-off-bigmap-{view}.canvas.dataurl', f'{D}/{eng}-on-bigmap-{view}.canvas.dataurl'
        if not (os.path.exists(a) and os.path.exists(b)): print(eng, view, '못 잼(한쪽 없음)'); continue
        A, B = img(a), img(b)
        if A.size != B.size: print(eng, view, '크기 다름', A.size, B.size); continue
        diff = ImageChops.difference(A, B).convert('L').point(lambda v: 255 if v else 0)
        n = sum(1 for v in diff.getdata() if v)
        bbox = diff.getbbox()
        print(f'{eng} {view}: 다른 픽셀 {n:,} / {A.size[0]*A.size[1]:,}' + (f' · 다른 자리 {bbox}' if n else ''))
