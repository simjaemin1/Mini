#!/usr/bin/env python3
# nature-postprocess.py — nature_render.py 산출물을 게임 자산으로 배치 [배치 21]
#   ① 알파 bbox 크롭(샘플 노이즈 꼬리는 알파 문턱으로 자른다)
#   ② 나무 → public/assets/trees/treeNN.png (★로더 무변 — 기존 파일명·바닥앵커 규약 그대로)
#   ③ 소품 → public/assets/nature/*.png
#   ④ public/assets/nature/nature_anchors.json — 크롭 뒤 좌표계의 {w,h,ox,oy,ppu}
#      (ox,oy = 지면 원점의 픽셀 위치. 산 스프라이트 mountain_anchors.json 과 같은 규약.
#       물가 술은 개수가 많고 자리가 정밀해야 해서 bbox 바닥 근사가 아니라 이 앵커를 쓴다.)
#
# 실행: python3 scripts/nature-postprocess.py
import json, math, os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import render_common as _RC      # ★[T132] 못박기 헬퍼 한 벌(사본 0). bpy 를 부르지만 씬은 안 짓는다.
from webp_twins import twin as _webp_twin   # ★[T1131] 배포 png 옆 같은 화소 무손실 webp 쌍둥이(클라는 central 매니페스트대로 webp 를 받는다)

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join(HERE, "nature_renders")
TREES = os.path.join(ROOT, "public", "assets", "trees")
NATURE = os.path.join(ROOT, "public", "assets", "nature")
ALPHA_MIN = 10          # 이보다 옅은 픽셀은 없는 것으로 — Cycles 샘플 꼬리가 bbox 를 부풀린다

# ★★[T129 2026-09-05] **손잡이 둘을 달았다 — 둘 다 실측이 시켰다.**
#   ⓐ `--only k1,k2` : 준 키만 배치한다. 안 그러면 이 스크립트가 **50장을 전부 다시 저장**하는데,
#     `scripts/nature_renders/` 의 옛 산출물이 지금 코드가 굽는 것과 다르면(실측: `tree09` 이
#     평균 |Δ| 0.45/255 · 다른 화소 29.3% — 눈엔 같고 가장자리 잡음이다) **안 건드릴 자산이
#     조용히 갈린다**. 새 자산을 더하는 카드는 새 키만 배치해야 한다.
#   ⓑ 앵커를 **덮어쓰지 않고 합친다** : 종전은 `out` 을 새로 만들어 통째로 썼다. 그런데
#     `ore-outcrop.py` 가 광맥 6키를 이 파일에 **합쳐 넣는다**(그 스크립트 §앵커 절).
#     ⇒ 이 스크립트를 혼자 돌리면 **광맥 6키가 소리 없이 사라졌다**(T129 §0 에서 실측 —
#     56키 → 50키 · 값이 바뀐 키는 0). 클라가 광맥 자리를 모르게 되는 길이었다.
ONLY = None
for _a in sys.argv[1:]:
    if _a.startswith("--only="):
        ONLY = set(k for k in _a[len("--only="):].split(",") if k)
    elif _a == "--only":
        pass
raw = json.load(open(os.path.join(SRC, "nature_raw_anchors.json"), encoding="utf-8"))
_ap_out = os.path.join(NATURE, "nature_anchors.json")
out = {}
if os.path.exists(_ap_out):                     # ⓑ 있던 앵커를 먼저 싣는다(광맥 6키가 여기 산다)
    try: out = json.load(open(_ap_out, encoding="utf-8"))
    except Exception: out = {}
# ★★[T175] **퇴역판은 배포 앵커에서 뺀다.** 종 표(`tree_species.json._퇴역`)가 정본이고 —
#   그 표는 `nature_render.build_species_table()` 이 적는다 — 여기선 읽기만 한다(손편집 0 · 사본 0).
#   ⓑ 의 "덮어쓰지 않고 합친다" 는 **더하기만** 하므로, 표에서 내린 키가 앵커엔 영원히 남는다.
#   그러면 `e2e-nature` 의 "나무 그림 수 = 종 표가 부르는 수" 가 어긋난다 — 자가 옳고 앵커가 낡은 것이다.
_spj = os.path.join(ROOT, "public", "assets", "trees", "tree_species.json")
if os.path.exists(_spj):
    try: _ret = json.load(open(_spj, encoding="utf-8")).get("_퇴역") or []
    except Exception: _ret = []
    _gone = [k for k in _ret if k in out]
    for k in _gone: del out[k]
    if _gone: print("  [퇴역] 배포 앵커에서 내림:", " ".join(_gone))
# ★★[T487] **철 판은 짝 성목판의 틀로 자른다** — 같은 나무이기 때문이다.
#   겨울 판(`_w`)은 잎을 숨겨 알파 상자가 **줄기만큼 작아진다**. 제 상자로 자르면 배포 크기가 달라지고,
#   클라는 나무를 **그림 높이로** 맞춰 그리므로(`h × 1.3 / naturalHeight`) 빈 가지가 수관 높이까지 **늘어난다**.
#   ⇒ 굽기는 틀을 여름 판과 같게 잡았고(`GHOST_LEAF` — 숨긴 잎도 정점이 있다), 여기선 **여름 판의 알파 상자**로 자른다.
#   짝은 종 표가 말한다(`sprites_autumn`·`sprites_winter` 의 i 번째 = `sprites` 의 i 번째 · 손으로 안 적는다).
#   ⚠틀이 다르면(굽기가 어긋났으면) 조용히 넘어가지 않고 멈춘다 — 어긋난 그림을 배포하느니 안 하는 게 낫다.
_twin = {}
if os.path.exists(_spj):
    try:
        for _e in (json.load(open(_spj, encoding="utf-8")).get("species") or {}).values():
            for _slot in ("sprites_autumn", "sprites_winter"):
                for _i, _k in enumerate(_e.get(_slot) or []):
                    if _i < len(_e.get("sprites") or []): _twin[_k] = _e["sprites"][_i]
    except Exception: _twin = {}
# ★★[T1658] **열매만 투명 판(`over` 칸 · `_r`)은 짝 성목판 상자와 중심이 같게 자른다.** 클라는 이 판을 철 판(= 성목판과 같은 상자) 위에 **같은 배율**로
#   중심을 맞춰 그린다(앵커 JSON 을 안 읽는다 — 표 칸을 안 늘린다). 그러려면 이 판의 캔버스가 (가) 성목판과 같은 화소 눈금이고 (나) 성목판 상자와 중심이 같아야 한다.
#   캔버스는 열매 알파 상자를 **감싸는 가장 작은** 그런 틀이다(투명 여백 최소 · 머루 송이가 성목판 아랫변 밑으로 늘어져도 선다).
#   짝 성목판 상자 안의 위치는 지면 원점(앵커)이 두 틀에서 같은 점이라는 것으로 구한다 — `nature_anchors.json` 의 짝 `ox · oy`(크롭 뒤)와 이 판 굽기 앵커의 차.
_over = {}
if os.path.exists(_spj):
    try:
        for _e in (json.load(open(_spj, encoding="utf-8")).get("species") or {}).values():
            for _i, _k in enumerate(_e.get("over") or []):
                if _i < len(_e.get("sprites") or []): _over[_k] = _e["sprites"][_i]
    except Exception: _over = {}
n_tree = n_prop = 0
for key, a in sorted(raw.items()):
    if ONLY and key not in ONLY:
        continue
    p = os.path.join(SRC, key + ".png")
    if not os.path.exists(p):
        print("  ! 없음:", key); continue
    im = Image.open(p).convert("RGBA")
    al = im.getchannel("A").point(lambda v: 255 if v >= ALPHA_MIN else 0)
    bb = al.getbbox()
    if bb is None:
        print("  ! 빈 이미지:", key); continue
    if key in _twin:
        _b = _twin[key]; _ra = raw.get(_b); _bp = os.path.join(SRC, _b + ".png")
        if not _ra or not os.path.exists(_bp):
            raise SystemExit(f"[nat-post] ★{key}: 짝 성목판 {_b} 의 굽기 원본이 없다 — 틀을 못 맞춘다")
        if any(_ra[_q] != a[_q] for _q in ("w", "h", "ox", "oy", "ppu")):
            raise SystemExit(f"[nat-post] ★{key}: 굽기 틀이 짝 {_b} 와 다르다 {[(q, a[q], _ra[q]) for q in ('w','h','ox','oy')]}")
        _bb = Image.open(_bp).convert("RGBA").getchannel("A").point(lambda v: 255 if v >= ALPHA_MIN else 0).getbbox()
        if not (_bb[0] <= bb[0] and _bb[1] <= bb[1] and bb[2] <= _bb[2] and bb[3] <= _bb[3]):
            raise SystemExit(f"[nat-post] ★{key}: 제 그림이 짝 {_b} 의 상자 밖으로 나간다 {bb} ⊄ {_bb}")
        bb = _bb
        print(f"  [철 판] {key} ← 틀 = {_b} {bb}")
    if key in _over:
        _b = _over[key]; _ba = out.get(_b)
        if not _ba: raise SystemExit(f"[nat-post] ★{key}: 짝 성목판 {_b} 의 배포 앵커가 없다")
        if abs(_ba["ppu"] - a["ppu"]) > 1e-6: raise SystemExit(f"[nat-post] ★{key}: 배율이 짝 {_b} 와 다르다 ({a['ppu']} ≠ {_ba['ppu']})")
        _bw, _bh = _ba["w"], _ba["h"]
        _sx = round(a["ox"] - _ba["ox"]); _sy = round(a["oy"] - _ba["oy"])       # 짝 성목판 크롭 왼쪽 위 모서리가 이 굽기 틀에서 있는 화소(지면 원점이 같은 점)
        _u0, _v0, _u1, _v1 = bb[0] - _sx, bb[1] - _sy, bb[2] - _sx, bb[3] - _sy    # 열매 알파 상자 — 짝 성목판 크롭 좌표
        _hw = max(_bw / 2.0 - _u0, _u1 - _bw / 2.0)                                  # 가운뎃줄에서 열매가 가장 먼 가로 거리
        _hh = max(_bh / 2.0 - _v0, _v1 - _bh / 2.0)                                  # 중심에서 열매가 가장 먼 세로 거리(머루 송이는 성목판 아랫변 밑으로 늘어진다)
        _W = int(math.ceil(2 * _hw)); _W += (_W - _bw) % 2                          # 짝과 홀짝이 같아야 중심이 화소 위에 선다
        _H = int(math.ceil(2 * _hh)); _H += (_H - _bh) % 2
        _x0 = (_bw - _W) // 2; _y0 = (_bh - _H) // 2                                 # 캔버스 왼쪽 위(짝 크롭 좌표) — 짝 상자와 **중심이 같다**
        bb = (_x0 + _sx, _y0 + _sy, _x0 + _sx + _W, _y0 + _sy + _H)
        print(f"  [열매 판] {key} ← 짝 {_b} {_bw}x{_bh} · 캔버스 {_W}x{_H} (짝 상자와 중심 맞춤)")
    im2 = im.crop(bb)
    ox = a["ox"] - bb[0]
    oy = a["oy"] - bb[1]
    if a.get("kind") == "tree":
        dst = os.path.join(TREES, key + ".png"); n_tree += 1
    else:
        dst = os.path.join(NATURE, key + ".png"); n_prop += 1
    # ★★[T132] **상자 못박기 — 자연물·나무는 여기가 규격이 정해지는 자리다.**
    #   굽기가 낸 틀은 크롭 전이고, 배포되는 규격은 **알파 크롭 뒤**의 (w,h,ox,oy)다.
    #   즉 못박을 자리는 굽기가 아니라 **후처리**다. 모양이 조금만 커져도 크롭 상자가 커지고,
    #   그러면 배포 PNG 크기와 앵커가 함께 움직여 **읽는 쪽이 조용히 낡는다**.
    #   ⇒ 이미 배포된 키면 규격이 정확히 같아야 한다(새 키는 잠자코 지나간다 — 못박을 게 없다).
    _RC.assert_pinned_box(_ap_out, key, im2.width, im2.height, round(ox, 2), round(oy, 2),
                          label="nat-post")
    im2.save(dst)
    _webp_twin(dst)                 # ★[T1131] 쌍둥이도 같은 자리에서 쓴다(png 만 새로 쓰면 낡은 webp 가 남는다 — asset-lock --write 가 멈춘다)
    out[key] = {"w": im2.width, "h": im2.height, "ox": round(ox, 2), "oy": round(oy, 2),
                "ppu": a["ppu"], "kind": a.get("kind", "prop")}
    # 게임 픽셀 환산(1m=32px) — 규격 검사용 부가 정보
    gpx = 45.254833995939045 / a["ppu"]
    out[key]["gh"] = round(im2.height * gpx, 1)     # 화면 높이(게임px)
    out[key]["gw"] = round(im2.width * gpx, 1)
    out[key]["m"] = round(im2.height * gpx / 32.0, 2)   # 실측 높이(m) — 1셀=1m 규약 검증용
    print(f"  {key:11s} {im.size} -> {im2.size}  anchor=({ox:.1f},{oy:.1f})  화면 {out[key]['gw']:.0f}x{out[key]['gh']:.0f}px = {out[key]['m']:.2f}m")

json.dump(out, open(os.path.join(NATURE, "nature_anchors.json"), "w", encoding="utf-8"),
          ensure_ascii=False, indent=1, sort_keys=True)
print(f"[nat-post] 나무 {n_tree} · 소품 {n_prop} → nature_anchors.json {len(out)}키"
      + (f"  (--only {len(ONLY)}키)" if ONLY else ""))
