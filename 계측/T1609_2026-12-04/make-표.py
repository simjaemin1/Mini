#!/usr/bin/env python3
# T1609 표.md 만들기 — summarize-first.py + summarize-corner.py 출력 + 팔 증거 + 돌린 명령
import subprocess, json, glob, os, sys
H = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(H, '결과')
def run(f): return subprocess.run([sys.executable, os.path.join(H, f)], capture_output=True, text=True).stdout
ev = ['| 판 | 팔 | welcome hfHit | welcome에 지형 통째 | welcome 건물 수 | welcome KB |', '|---|---|---|---|---|---|']
for p in sorted(glob.glob(os.path.join(D, 'c[1-5]-*.json'))):
    try: d = json.load(open(p))
    except Exception: continue
    a = d.get('a0') or {}; a1 = d.get('a1')
    if d.get('corner') == 1 and a1: a = a1
    ev.append(f"| {os.path.basename(p)[:-5]} | {'끔' if d.get('arm')=='off' else '켬'} | {a.get('hfHit')} | {a.get('terrainInWelcome')} | {a.get('welcomeBuildings')} | {round((a.get('welcomeChars') or 0)/1024)} |")
txt = f"""# T1609 — 켬 기본 공정한 첫 그림 · 코너 여섯 (2026-12-04)

가지 `batch/welcome-box-on-1203` · 머리 `d88b0d7a9`(계측 파일만 더함 · 제품 무변) · 세계 = 11-23 라이브 사본(`w1123.db` · 판마다 사본) · 엔진 WebKitGTK(MiniBrowser) · 크롬(Playwright 헤드리스) · 창 1580×790 · 느린 중계 42.5 KB/s(⑥ 만 직결) · `http://localhost:3010/?lag=30`.
**팔: 끔 = `T1529_WELCOME_BOX=0` · 켬 = env 없음(기본).** (옛 T1553/T1582 스크립트의 끔 `{{}}` 는 이제 켬이다 — 이 폴더 스크립트는 끔에 `'0'` 을 준다.)

## (1) 공정한 첫 그림 — 홀더 없는 새 세계 · 새 손님 · 엔진 × 팔 × 3

{run('summarize-first.py')}
정의: 첫 그림 초 = `__loadReport().at` 의 click → frame1(T1553/T1582 그대로) · 선 위 바이트 = 중계(`slowProxy`)가 실제로 내보낸 바이트(NET.sent)의 click 시각 ~ frame1 시각 차 · welcome 글자 = `__loadReport().welcome.chars` · 통 = 존 소켓 메시지 수(click 이후 frame1 까지).
팔 증거: 켬 = welcome `hfHit` 참 · 지형 통째 거짓 / 끔 = `hfHit` 거짓 · 지형 통째 참(위 표 맨 아래 칸). 건물 수는 두 팔이 같다 — 홀더가 없어 켜진 청크가 둘레뿐이라서다(둘레 밖 청크가 없으니 `lack` 도 없다). 줄어든 것은 지형 몫.

## (2) 코너 여섯 — 줄마다 켬 ↔ 끔

팔 증거(코너 판마다 welcome 이 탄 길):

{chr(10).join(ev)}

{run('summarize-corner.py')}

## 돌린 명령

- Xvfb `:99` · `WebKitWebDriver --port=4455`(`WD_PORT=4455`) · 모든 node 판 env `LIB_PORT_HOLD_MS=7200000`.
- 첫 그림: `계측/T1609_2026-12-04/돌린-첫그림.sh` (판마다 `node t1609-first.js --engine webkit|chrome --arm off|on --out 결과/first-<엔진>-<팔>-<n>.json`).
- 코너: `계측/T1609_2026-12-04/돌린-코너.sh` (판마다 `node t1609-corner.js --corner N --engine E --arm A --out 결과/cN-E-A.json` · ④(나) `--owner other` · ⑥ `node t1609-c6.js --arm A --reps 3`).
- 표: `python3 make-표.py > 표.md`.
"""
open(os.path.join(H, '표.md'), 'w').write(txt)
print('ok', len(txt))
