# nature_render.py — durango-mini 자연물 스프라이트(나무 12종 · 수풀 · 물가 술 · 들꽃)
#   [배치 21 · T97 에서 `render_common` 편입 + bpy 5.0.1 재굽기 · 재민 확정 2026-09-05]
#
# ★★T97 편입 — 이 파일은 씬·헬퍼를 **자기 한 벌** 갖고 있었다(718줄 중 약 150줄).
#   `icon`/`props` 가 T77 에서 겪은 그대로다: 두 벌이면 한쪽만 고쳐지는 날이 온다.
#   ⇒ 씬 값·재질 문법(`principled`·`simple_mat`)·PNG 후처리·프레임 계산은 `render_common` 것,
#     **모델 본문과 재질표 `M` 은 이 파일 것**(T77 §0-ⓒ — 팔레트는 파일마다 다르다).
#   편입 자체는 **그림을 안 바꾼다**: 같은 컨테이너·같은 bpy 로 옛 코드를 구운 대조군과
#   38장 IDAT 동일을 확인한 뒤에야 `sensor_fit` 을 채우고 다시 구웠다(보고 T97 §1).
#
# ★씬·조명 정본은 `render_common` 한 곳:
#   Cycles · film_transparent · ORTHO · 태양 52°/−35° energy 3.6 · 월드 (0.52,0.56,0.6)@0.55 ·
#   SAMPLES 64 · OIDN 부재 자동 감지 · PPU 45.255 · ZSQ 0.8165 · 좌우 FLIP.
#
# ★왜 재렌더였나(재민 확정 "전면 통일"): 기존 나무·수풀은 Kenney 로우폴리 recolor 라
#   배치 19 의 질감 사실풍 지면 위에서 **제일 튄다**. 지면·건물과 같은 씬 정본으로 다시 굽는다.
#
# ★크기 규약 = 1셀 = 1m. 모델은 미터 단위로 짓고, 화면 픽셀은 `render()` 가 PPU·ZSQ 로 환산한다.
#   (1m 높이 = 32 게임px. 성목 3~5m = 96~160 게임px.)
#   고해상 배포: 나무 ppu_mul=4, 소품 ppu_mul=3 — 앵커 JSON 에 실제 ppu 를 적어 **클라가 축소한다**
#   (산 스프라이트 mountain_anchors.json 과 같은 규약). 가구·밭과 규격이 다른 자리다.
#
# 실행:  python3 scripts/nature_render.py [키 필터]      (pip bpy 5.0.1 — 굽는 기계 정본)
#        blender -b -P scripts/nature_render.py -- [키 필터]
# 결과:  scripts/nature_renders/*.png + nature_raw_anchors.json
#        → scripts/nature-postprocess.py 가 알파 bbox 크롭 후 public/assets/ 로 배치
#
# 고증(청동기 후기 송국리): 중부 한반도 온대 낙엽활엽수림 + 소나무.
#   물가는 저습지 — 갈대(Phragmites)·부들(Typha)이 본체다. 버드나무는 물가 수종.

import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from render_common import *              # 헬퍼·씬 상수·OBJS
import render_common as rc

HERE = os.path.dirname(os.path.abspath(__file__))
OUTDIR = os.path.join(HERE, "nature_renders")
ICON_OUT = os.path.join(HERE, "icon_renders_nat")   # ★[T156] 열매 아이콘 512² 원본(배포 전 단계)
os.makedirs(OUTDIR, exist_ok=True)


ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ONLY = set(ARGS) if ARGS else None


# ═══════════════ 결정론 난수 (Math.random 금지 원칙의 파이썬 판 — 시드 고정) ═════════════
class R:
    def __init__(self, seed):
        self.s = (seed * 2654435761) & 0xFFFFFFFF

    def f(self):
        self.s = (self.s * 1664525 + 1013904223) & 0xFFFFFFFF
        return self.s / 4294967296.0

    def r(self, a, b):
        return a + (b - a) * self.f()


# ═══════════════ 재질 ═══════════════
def _mix2(nt, fac_out, c1, c2):
    """ColorRamp 기본 2요소만 쓰고(★elements.new() 금지 — 인덱스 재정렬 함정) MixRGB 로 두 색."""
    rmp = nt.nodes.new("ShaderNodeValToRGB")
    rmp.color_ramp.elements[0].position = 0.36
    rmp.color_ramp.elements[1].position = 0.64
    nt.links.new(fac_out, rmp.inputs["Fac"])
    n1 = nt.nodes.new("ShaderNodeRGB"); n1.outputs[0].default_value = (c1[0], c1[1], c1[2], 1)
    n2 = nt.nodes.new("ShaderNodeRGB"); n2.outputs[0].default_value = (c2[0], c2[1], c2[2], 1)
    mx = nt.nodes.new("ShaderNodeMixRGB")
    nt.links.new(rmp.outputs["Color"], mx.inputs["Fac"])
    nt.links.new(n1.outputs[0], mx.inputs["Color1"])
    nt.links.new(n2.outputs[0], mx.inputs["Color2"])
    return mx, rmp


def leaf_mat(name, c1, c2, scale=42.0, rough=0.72, bump=0.32, detail=4.0):
    """잎 무리 — 노이즈 2톤 + 범프. 저해상도에서 '한 덩어리 초록'을 깨는 게 목적."""
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = principled(m)
    b.inputs["Roughness"].default_value = rough
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = scale
    nz.inputs["Detail"].default_value = detail
    try: nz.inputs["Roughness"].default_value = 0.62
    except Exception: pass
    mx, _ = _mix2(nt, nz.outputs["Fac"], c1, c2)
    nt.links.new(mx.outputs[0], b.inputs["Base Color"])
    bmp = nt.nodes.new("ShaderNodeBump"); bmp.inputs["Strength"].default_value = bump
    bmp.inputs["Distance"].default_value = BUMP_DIST      # ★T101 — 5.0 기본값 0.001 되돌림
    nt.links.new(nz.outputs["Fac"], bmp.inputs["Height"])
    nt.links.new(bmp.outputs["Normal"], b.inputs["Normal"])
    return m


def bark_mat(name, base, dark, scale=26.0, rough=0.88, bump=0.55, plates=False):
    """수피 — 소나무는 판상(Voronoi), 활엽수는 세로결(Wave)."""
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = principled(m)
    b.inputs["Roughness"].default_value = rough
    if plates:
        t = nt.nodes.new("ShaderNodeTexVoronoi")
        t.inputs["Scale"].default_value = scale
        try: t.inputs["Randomness"].default_value = 0.9
        except Exception: pass
        fac = t.outputs["Distance"]
    else:
        t = nt.nodes.new("ShaderNodeTexWave")
        t.inputs["Scale"].default_value = scale
        try: t.inputs["Distortion"].default_value = 4.5
        except Exception: pass
        fac = t.outputs["Fac"]
    mx, _ = _mix2(nt, fac, base, dark)
    nt.links.new(mx.outputs[0], b.inputs["Base Color"])
    bmp = nt.nodes.new("ShaderNodeBump"); bmp.inputs["Strength"].default_value = bump
    bmp.inputs["Distance"].default_value = BUMP_DIST      # ★T101 — 5.0 기본값 0.001 되돌림
    nt.links.new(fac, bmp.inputs["Height"])
    nt.links.new(bmp.outputs["Normal"], b.inputs["Normal"])
    return m


def rock_mat(name, base=(0.22, 0.20, 0.18), moss=False, seed=0):
    """막돌 — `assets-src/legacy_mac/rock_render.py:rock_material` 본문 **그대로**(T101 편입).
    미세 범프 + 대형 굴곡 · 투톤 계단 얼룩 · (이끼) 위쪽 노멀 게이트로 상부 모자만."""
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = principled(m)
    b.inputs["Roughness"].default_value = 0.95
    noise = nt.nodes.new("ShaderNodeTexNoise"); noise.inputs["Scale"].default_value = 9 + (seed % 3) * 3
    bump = nt.nodes.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.8
    bump.inputs["Distance"].default_value = BUMP_DIST     # ★T101 — 5.0 기본값 0.001 되돌림
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    big = nt.nodes.new("ShaderNodeTexNoise"); big.inputs["Scale"].default_value = 2.2
    bump2 = nt.nodes.new("ShaderNodeBump"); bump2.inputs["Strength"].default_value = 0.5
    bump2.inputs["Distance"].default_value = BUMP_DIST    # ★T101 — 5.0 기본값 0.001 되돌림
    nt.links.new(big.outputs["Fac"], bump2.inputs["Height"])
    nt.links.new(bump2.outputs["Normal"], bump.inputs["Normal"])
    nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    c1 = nt.nodes.new("ShaderNodeRGB"); c1.outputs[0].default_value = (base[0], base[1], base[2], 1)
    c2 = nt.nodes.new("ShaderNodeRGB")
    c2.outputs[0].default_value = (base[0] * 0.45, base[1] * 0.45, base[2] * 0.5, 1)
    n2 = nt.nodes.new("ShaderNodeTexNoise"); n2.inputs["Scale"].default_value = 4.5
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.42; ramp.color_ramp.elements[1].position = 0.62
    nt.links.new(n2.outputs["Fac"], ramp.inputs["Fac"])
    mixc = nt.nodes.new("ShaderNodeMixRGB"); mixc.blend_type = 'MIX'
    nt.links.new(ramp.outputs["Color"], mixc.inputs["Fac"])
    nt.links.new(c2.outputs[0], mixc.inputs["Color1"])
    nt.links.new(c1.outputs[0], mixc.inputs["Color2"])
    out_color = mixc.outputs["Color"]
    if moss:
        geo = nt.nodes.new("ShaderNodeNewGeometry")
        sep = nt.nodes.new("ShaderNodeSeparateXYZ")
        nt.links.new(geo.outputs["Normal"], sep.inputs[0])
        up = nt.nodes.new("ShaderNodeMath"); up.operation = 'GREATER_THAN'; up.inputs[1].default_value = 0.62
        nt.links.new(sep.outputs["Z"], up.inputs[0])
        n3 = nt.nodes.new("ShaderNodeTexNoise"); n3.inputs["Scale"].default_value = 5
        mask = nt.nodes.new("ShaderNodeMath"); mask.operation = 'MULTIPLY'
        nt.links.new(up.outputs[0], mask.inputs[0]); nt.links.new(n3.outputs["Fac"], mask.inputs[1])
        gate = nt.nodes.new("ShaderNodeMath"); gate.operation = 'GREATER_THAN'; gate.inputs[1].default_value = 0.45
        nt.links.new(mask.outputs[0], gate.inputs[0])
        mg = nt.nodes.new("ShaderNodeRGB"); mg.outputs[0].default_value = (0.12, 0.24, 0.08, 1)
        mixm = nt.nodes.new("ShaderNodeMixRGB")
        nt.links.new(gate.outputs[0], mixm.inputs["Fac"])
        nt.links.new(out_color, mixm.inputs["Color1"])
        nt.links.new(mg.outputs[0], mixm.inputs["Color2"])
        out_color = mixm.outputs["Color"]
    nt.links.new(out_color, b.inputs["Base Color"])
    return m


# ═══════════════ 씬 — 정본 한 곳(`render_common.build_scene`) ═══════════════
scene, cam, cam_d, sun, tgt = rc.build_scene("nat")


# ═══════════════ 기하 헬퍼 ═══════════════
def add_mesh(name, verts, faces, mat):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.validate(verbose=False); me.update()
    ob = bpy.data.objects.new(name, me)
    ob.data.materials.append(mat)
    scene.collection.objects.link(ob)
    try:
        me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    except Exception:
        pass
    OBJS.append(ob)
    return ob


def tube(pts, radii, mat, seg=7, name="tube", cap=True):
    """폴리라인을 따라 테이퍼 원통 — 줄기·가지·대."""
    verts = []; faces = []
    n = len(pts)
    P = [V(p) for p in pts]
    for i in range(n):
        d = (P[i + 1] - P[i]) if i < n - 1 else (P[i] - P[i - 1])
        if d.length < 1e-6: d = V((0, 0, 1))
        d = d.normalized()
        ref = V((0, 0, 1)) if abs(d.z) < 0.94 else V((1, 0, 0))
        a = d.cross(ref).normalized(); b = d.cross(a).normalized()
        r = radii[i]
        for k in range(seg):
            th = 2 * math.pi * k / seg
            verts.append(P[i] + a * (r * math.cos(th)) + b * (r * math.sin(th)))
    for i in range(n - 1):
        for k in range(seg):
            k2 = (k + 1) % seg
            faces.append([i * seg + k, i * seg + k2, (i + 1) * seg + k2, (i + 1) * seg + k])
    if cap:
        verts.append(P[-1]); ti = len(verts) - 1
        base = (n - 1) * seg
        for k in range(seg):
            faces.append([base + k, base + (k + 1) % seg, ti])
    return add_mesh(name, verts, faces, mat)


def arc_pts(base, tip, bow, n=7):
    """base→tip 2차 베지어. bow = 제어점을 '수직 위'로 얼마나 띄우나(0=직선)."""
    b = V(base); t = V(tip)
    c = (b + t) * 0.5 + V((0, 0, 1)) * bow
    out = []
    for i in range(n):
        s = i / (n - 1.0)
        p = b * (1 - s) ** 2 + c * (2 * (1 - s) * s) + t * (s * s)
        out.append(p)
    return out


def blade(base, heading, height, reach, width, mat, rng, fold=0.32, seg=7, name="blade"):
    """풀·부들 잎 — 접힌(V) 리본. 아래에서 수직으로 나가 끝이 바깥으로 휜다."""
    dirh = V((math.cos(heading), math.sin(heading), 0.0))
    tip = V(base) + dirh * reach + V((0, 0, height))
    pts = arc_pts(base, tip, height * 0.55, seg)
    side = V((-dirh.y, dirh.x, 0.0))
    verts = []; faces = []
    for i, p in enumerate(pts):
        s = i / (seg - 1.0)
        w = width * max(0.06, (1.0 - s) ** 0.55) * (1.0 + 0.25 * math.sin(s * 3.1))
        verts.append(p - side * w)
        verts.append(p + side * (0.14 * w) + V((0, 0, 1)) * (w * fold))   # 접힌 등
        verts.append(p + side * w)
    for i in range(seg - 1):
        a0 = i * 3
        b0 = (i + 1) * 3
        faces.append([a0, a0 + 1, b0 + 1, b0])
        faces.append([a0 + 1, a0 + 2, b0 + 2, b0 + 1])
    return add_mesh(name, verts, faces, mat)


# ★★[T487 2026-09-28] **겨울 판 = 잎이 없는 같은 나무** — `GHOST_LEAF` 가 켜져 있으면 수관(잎 카드 껍질·속 덩어리)을
#   **짓기는 짓되 렌더에서만 숨긴다**(`hide_render`). 왜 안 짓는 게 아니라 숨기는가:
#     ⓐ 난수 — 잎을 안 지으면 그 뒤 `rng` 가 어긋나 **가지가 다른 자리로 간다**(T129: "누구의 난수를 쓰는가까지가 결정론").
#     ⓑ 틀 — `render_world_pass` 는 OBJS 의 정점으로 틀을 잡는다. 숨긴 잎도 정점은 있으니 **여름 판과 틀이 같다**
#        ⇒ 같은 앵커·같은 크기로 배포되고, 클라가 그린 자리에서 줄기가 한 화소도 안 움직인다.
#   ⇒ 모델은 한 자도 안 바뀐다(새 모델 0) — 같은 빌더·같은 씨앗·같은 인자. 켜는 것은 굽기 줄의 지시 `leafless` 하나다.
GHOST_LEAF = False


def leaf_shell(center, R, n, lw, ll, mat, rng, squash=1.0, droop=0.30, rmin=0.52,
               name="leaves", tilt=0.55):
    """★잎 카드 껍질 — 캐노피의 본체.
    변위 이코스피어만 쓰면 저해상도에서 **초록 베개**가 된다(1패스 실측 — 실루엣이 매끈한 공).
    실제 잎처럼 **작은 카드 수백 장**을 껍질에 흩뿌려야 가장자리가 잎 단위로 헤어지고
    빛이 장마다 달리 들어 질감이 산다. 카드는 전부 **한 메시**로 합쳐 렌더 비용을 낮춘다."""
    verts = []; faces = []
    C = V(center)
    for i in range(n):
        # 구면 균일 분포
        z0 = rng.r(-1, 1); ph = rng.r(0, 6.2832); s0 = math.sqrt(max(0.0, 1 - z0 * z0))
        d = V((s0 * math.cos(ph), s0 * math.sin(ph), z0))
        r = R * (rmin + (1.0 - rmin) * rng.f() ** 0.62)
        c = C + V((d.x * r, d.y * r, d.z * r * squash))
        # ★잎 '면'이 바깥(위)을 봐야 한다 — 1패스 결함: 길이축을 d 로 잡는 바람에 카드 **법선이
        #   옆을 봐서** 위에서 오는 태양을 못 받고 캐노피가 통째로 납작·어둡게 나왔다.
        #   법선 n = 바깥방향 + 처짐, 길이·폭축은 n 에 수직인 평면 안에서 임의 회전.
        n = (d + V((rng.r(-tilt, tilt) * 0.5, rng.r(-tilt, tilt) * 0.5, -droop * 0.5))).normalized()
        ref = V((0, 0, 1)) if abs(n.z) < 0.93 else V((1, 0, 0))
        t1 = n.cross(ref).normalized(); t2 = n.cross(t1).normalized()
        ang = rng.r(0, 6.2832)
        e1 = (t1 * math.cos(ang) + t2 * math.sin(ang)).normalized()   # 길이축
        e2 = n.cross(e1).normalized()                                  # 폭축
        e3 = n                                                         # 면 법선(접힘용)
        l = ll * rng.r(0.7, 1.3); w = lw * rng.r(0.7, 1.3)
        b = len(verts)
        verts.append(c - e1 * (l * 0.42))
        verts.append(c + e2 * (w * 0.5) - e1 * (l * 0.10) + e3 * (w * 0.22))
        verts.append(c + e1 * (l * 0.58))
        verts.append(c - e2 * (w * 0.5) - e1 * (l * 0.10) - e3 * (w * 0.22))
        faces.append([b, b + 1, b + 2, b + 3])
    ob = add_mesh(name, verts, faces, mat)
    if GHOST_LEAF:
        ob.hide_render = True                  # ★[T487] 겨울 판 — 틀은 지키고 그림에서만 뺀다(위 `GHOST_LEAF` 주석)
    return ob


def blob(loc, radius, mat, rng, squash=1.0, disp=0.22, sub=3, name="blob"):
    """잎 무리 덩어리 — 이코스피어 + 구름 변위. 잎 카드 껍질 **안쪽의 어두운 속**으로만 쓴다."""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=radius, location=tuple(loc))
    ob = bpy.context.object
    ob.name = name
    ob.scale = (1.0, 1.0, squash)
    ob.rotation_euler = (rng.r(0, 6.28), rng.r(0, 6.28), rng.r(0, 6.28))
    tex = bpy.data.textures.new(name + "_t", 'CLOUDS')
    tex.noise_scale = radius * rng.r(0.55, 0.85)
    tex.noise_depth = 3
    md = ob.modifiers.new("disp", 'DISPLACE')
    md.texture = tex
    md.strength = radius * disp
    md.mid_level = 0.42
    bpy.ops.object.modifier_apply(modifier=md.name)
    ob.data.materials.append(mat)
    try:
        ob.data.polygons.foreach_set("use_smooth", [True] * len(ob.data.polygons))
    except Exception:
        pass
    if GHOST_LEAF:
        ob.hide_render = True                  # ★[T487] 겨울 판 — 수관 속 덩어리도 잎이다(틀만 남긴다)
    OBJS.append(ob)
    return ob

# ═══════════════ 렌더 ═══════════════
def render(key, ss, margin=6):
    """OBJS 전체를 굽는다. 프레임은 화면 bbox 에 딱 맞추고, 지면 원점(0,0,0)의 픽셀좌표를 앵커로.

    ★`ss` 는 **출력 픽셀 밀도 배수**다(초과표본이 아니다 — T97 에서 이름이 갈렸다).
      나무 4 · 소품 3 으로 구워 그대로 배포하고, 클라가 앵커의 `ppu` 로 되돌려 줄인다."""
    rc.bake_transforms()
    # ★★[T129] **땅속 금지** — 굽기 전에 정점 z 를 본다.
    #   T129 3패스에서 머루 송이가 **알 42자리 중 40이 지면 아래**로 내려갔다(최저 −1.26m).
    #   그림만 보면 "잎 아래 매달린 송이"로 잘 보였고, 앵커의 "지면 아래 화소"도 확증이 못 된다 —
    #   등축 투영에서는 **지면 위의 먼 점도 원점보다 아래로** 찍히기 때문이다(90.8px 이 그 경우다).
    #   ⇒ 화소로 못 재는 것은 **기하로 잰다.** 여기가 그 자리다(굽는 쪽만 정점을 안다).
    _under = 0
    for _o in OBJS:
        if not getattr(_o, 'data', None) or not hasattr(_o.data, 'vertices'):
            continue
        for _v in _o.data.vertices:
            if (_o.matrix_world @ _v.co).z < -0.02:
                _under += 1
    if _under:
        raise SystemExit(f"[nat] ★{key}: 지면 아래 정점 {_under}개 — 땅에 박히는 그림은 안 굽는다")
    if FRUITONLY:                       # ★[T1658] 열매 말고는 그림에서만 뺀다(정점은 남아 틀 = `_a` 와 같다)
        _kept = 0
        for _o in OBJS:
            if _o.name in _FRUIT_OBJ: _kept += 1
            else: _o.hide_render = True
        if not _kept:
            raise SystemExit(f"[nat] ★{key}: 열매 물체가 0 — `fruitonly` 는 열매가 달리는 줄(autumn=True)에만 쓴다")
    rc.squash_z()                       # ★z 압축은 오브젝트 scale 이 아니라 **정점 좌표**로
    p = os.path.join(OUTDIR, key + ".png")
    rec = rc.render_world_pass(OBJS, p, margin=margin, ppu_mul=ss, ss=1)
    print(f"[nat] {key}: {rec['w']}x{rec['h']} anchor=({rec['ox']:.1f},{rec['oy']:.1f}) ppu={rec['ppu']:.3f}")
    return rec


# ═══════════════ 재질 팔레트 ═══════════════
# ★색 기준: 배치 19 지면 질감(초록 #5f7a45 계열)·건물 이엉(#c9a martian) 과 나란히 놓았을 때
#   튀지 않는 채도. 로우폴리 형광 초록(Kenney 원본 0.25,0.75,0.30)에서 **탈채도**가 핵심이다.
M = {}
# ★★색 보정(실측 A/B 1패스): 월드 앰비언트가 청회색(0.52,0.56,0.6)이라 **파랑이 들어와 회색빛으로 뜬다**.
#   1패스 실측 — 새 나무 평균 RGB (72,89,62) vs 지면 질감 grass_angled (64,82,47).
#   B 가 15 높아 "탈색된 초록"이 됐다. sRGB 인코딩이 낮은 채널을 크게 들어올리므로
#   **재질 알베도의 파랑을 0.6배, 초록을 1.15배**로 되민다(월드·태양 정본은 손대지 않는다).
def _fix(c):
    return (min(1.0, c[0] * 1.48), min(1.0, c[1] * 1.66), c[2] * 0.74)
M['bark_pine'] = bark_mat("bark_pine", (0.44, 0.23, 0.12), (0.25, 0.12, 0.06), 30.0, 0.9, 0.6, plates=True)
M['bark_oak'] = bark_mat("bark_oak", (0.32, 0.26, 0.16), (0.17, 0.13, 0.08), 22.0, 0.92, 0.62)
M['bark_chest'] = bark_mat("bark_chest", (0.35, 0.28, 0.17), (0.20, 0.15, 0.09), 26.0, 0.9, 0.55)
M['bark_wil'] = bark_mat("bark_wil", (0.34, 0.28, 0.15), (0.19, 0.15, 0.08), 34.0, 0.9, 0.6)
M['bark_jat'] = bark_mat("bark_jat", (0.31, 0.21, 0.11), (0.18, 0.11, 0.06), 26.0, 0.9, 0.55, plates=True)
M['nd_pine'] = leaf_mat("nd_pine", _fix((0.18, 0.31, 0.14)), _fix((0.10, 0.20, 0.09)), 55.0, 0.78, 0.45)
M['nd_jat'] = leaf_mat("nd_jat", _fix((0.23, 0.35, 0.18)), _fix((0.14, 0.24, 0.12)), 60.0, 0.8, 0.45)
M['lf_oak'] = leaf_mat("lf_oak", _fix((0.24, 0.36, 0.13)), _fix((0.13, 0.23, 0.09)), 40.0, 0.72, 0.36)
M['lf_chest'] = leaf_mat("lf_chest", _fix((0.30, 0.42, 0.15)), _fix((0.17, 0.28, 0.10)), 38.0, 0.7, 0.34)
M['lf_wil'] = leaf_mat("lf_wil", _fix((0.36, 0.45, 0.17)), _fix((0.22, 0.32, 0.11)), 44.0, 0.7, 0.3)
# 캐노피 속 — 잎 카드 사이로 비치는 그늘. ★밝으면 '매끈한 초록 공'이 그대로 보인다(1패스 결함).
M['in_dark'] = leaf_mat("in_dark", _fix((0.09, 0.14, 0.06)), _fix((0.05, 0.08, 0.04)), 30.0, 0.85, 0.2)

# ═══════════ [T129] 열매종 셋 · 가을 잎 넷 · 열매 넷 · 그루터기 ═══════════
# ★새 색을 아무렇게나 짓지 않는다 — 기존 다섯 종의 값을 **자로 삼는다**:
#   수피 밝기는 0.31~0.44 · 잎 알베도는 `_fix()` 를 통과한 (0.18~0.36, 0.31~0.45, 0.13~0.18) 띠 안.
#   그 띠를 벗어나면 새 나무만 화면에서 튄다(배치 21 이 로우폴리 형광 초록을 탈채도한 그 이유).
M['bark_haz'] = bark_mat("bark_haz", (0.38, 0.30, 0.19), (0.22, 0.17, 0.10), 30.0, 0.90, 0.50)   # 개암 — 매끈한 회갈
M['bark_mul'] = bark_mat("bark_mul", (0.36, 0.27, 0.15), (0.21, 0.15, 0.08), 24.0, 0.90, 0.58)   # 산뽕 — 세로로 갈라진 회갈
M['bark_vine'] = bark_mat("bark_vine", (0.33, 0.25, 0.14), (0.19, 0.14, 0.07), 40.0, 0.92, 0.62)  # 머루 덩굴 — 가늘고 껍질이 벗는다
M['lf_haz'] = leaf_mat("lf_haz", _fix((0.27, 0.39, 0.14)), _fix((0.15, 0.26, 0.09)), 36.0, 0.72, 0.34)   # 개암 — 둥근 잎
M['lf_mul'] = leaf_mat("lf_mul", _fix((0.29, 0.43, 0.16)), _fix((0.16, 0.29, 0.10)), 34.0, 0.66, 0.32)   # 산뽕 — 윤 나는 잎
M['lf_vine'] = leaf_mat("lf_vine", _fix((0.22, 0.34, 0.12)), _fix((0.12, 0.22, 0.08)), 30.0, 0.74, 0.36)  # 머루 — 크고 짙은 잎
# ★가을 잎 — **초록을 노랑·붉은 쪽으로 돌린 같은 잎**이다(다른 잎이 아니다).
#   `_fix()` 는 청회색 앰비언트를 되미는 보정이라 가을 색에도 그대로 통과시킨다(색계 하나).
M['lf_oak_a'] = leaf_mat("lf_oak_a", _fix((0.46, 0.30, 0.10)), _fix((0.30, 0.18, 0.06)), 40.0, 0.72, 0.36)      # 참나무 — 붉은 갈(가장 늦게 진다)
M['fr_acorn'] = bark_mat("fr_acorn", (0.52, 0.36, 0.16), (0.36, 0.24, 0.10), 30.0, 0.55, 0.26)             # 도토리 알 — 매끈한 갈
M['fr_acup'] = bark_mat("fr_acup", (0.30, 0.21, 0.11), (0.19, 0.13, 0.06), 64.0, 0.88, 0.55)               # 깍정이 — 거칠고 어둡다(알보다 짙어야 알이 산다)
M['lf_chest_a'] = leaf_mat("lf_chest_a", _fix((0.52, 0.40, 0.12)), _fix((0.34, 0.24, 0.08)), 38.0, 0.72, 0.34)  # 밤 — 노란 갈
M['lf_haz_a'] = leaf_mat("lf_haz_a", _fix((0.55, 0.42, 0.13)), _fix((0.36, 0.26, 0.09)), 36.0, 0.72, 0.34)      # 개암 — 노랑
M['lf_mul_a'] = leaf_mat("lf_mul_a", _fix((0.58, 0.45, 0.11)), _fix((0.38, 0.28, 0.08)), 34.0, 0.68, 0.32)      # 산뽕 — 밝은 노랑
# ★[T129 2패스] 머루 단풍만 `_fix()` 를 **안 통과시킨다.** `_fix` 는 초록을 ×1.66 으로 되미는
#   보정이라(청회색 앰비언트 대책) 붉은 잎에 걸면 **주황**이 된다 — 1패스가 그랬다.
#   보정의 뜻은 "초록이 회색으로 뜨는 것을 막는다"이지 "모든 색을 밀어라"가 아니다.
M['lf_vine_a'] = leaf_mat("lf_vine_a", (0.50, 0.15, 0.16), (0.31, 0.08, 0.10), 30.0, 0.74, 0.36)    # 머루 — 붉은 자주
# ★열매 — 실루엣이 작아 **명도 대비**로 읽힌다(64px 밖에서 보는 그림이 아니라 나무에 달린 점이다).
# ★[T129 2패스] 밤송이를 **어둡게** 바꿨다. 1패스의 연녹(0.44,0.44,0.16)은 가을 노란 잎과
#   명도가 겹쳐 대조표에서 **안 보였다**. 가을 밤송이는 실제로도 갈색으로 벌어진다.
M['fr_burr'] = leaf_mat("fr_burr", _fix((0.26, 0.21, 0.06)), _fix((0.15, 0.12, 0.03)), 70.0, 0.86, 0.55)   # 밤송이 — 벌어진 갈색 가시
M['fr_chest'] = bark_mat("fr_chest", (0.36, 0.18, 0.08), (0.22, 0.10, 0.04), 40.0, 0.55, 0.30)             # 밤 알 — 짙은 밤빛
M['fr_haz'] = bark_mat("fr_haz", (0.55, 0.38, 0.18), (0.36, 0.24, 0.10), 34.0, 0.60, 0.28)                 # 개암 — 밝은 견과
# ★[T129 3패스] 개암은 **초록 총포(總苞)에 싸여 달린다** — 고증이자 대비다.
#   가을 노란 잎 위의 밝은 갈색 견과는 실제 게임 크기에서 묻혔다(1배 대조표 실측).
#   총포가 초록이면 노란 잎과 갈린다 — 색을 지어낸 게 아니라 **원래 그렇게 달린다**.
M['fr_hazbract'] = leaf_mat("fr_hazbract", _fix((0.20, 0.33, 0.11)), _fix((0.11, 0.21, 0.07)), 46.0, 0.74, 0.40)
M['fr_mul'] = bark_mat("fr_mul", (0.20, 0.07, 0.16), (0.11, 0.04, 0.09), 30.0, 0.42, 0.35)                 # 오디 — 검붉은 자주
M['fr_grape'] = bark_mat("fr_grape", (0.14, 0.10, 0.22), (0.07, 0.05, 0.13), 26.0, 0.36, 0.30)             # 머루 — 청흑
M['wood_cut'] = bark_mat("wood_cut", (0.66, 0.54, 0.35), (0.50, 0.40, 0.24), 90.0, 0.72, 0.35)             # 자른 면 — 나이테
M['grass'] = leaf_mat("grass", _fix((0.30, 0.42, 0.16)), _fix((0.18, 0.30, 0.11)), 30.0, 0.72, 0.25)
M['grass_dry'] = leaf_mat("grass_dry", _fix((0.46, 0.44, 0.20)), _fix((0.30, 0.31, 0.14)), 30.0, 0.74, 0.25)
M['reed_leaf'] = leaf_mat("reed_leaf", _fix((0.30, 0.40, 0.15)), _fix((0.19, 0.29, 0.10)), 26.0, 0.74, 0.22)
M['reed_stem'] = simple_mat("reed_stem", _fix((0.34, 0.36, 0.14)), 0.85)
M['reed_plume'] = leaf_mat("reed_plume", _fix((0.50, 0.42, 0.26)), _fix((0.34, 0.27, 0.18)), 70.0, 0.85, 0.5)
M['cat_leaf'] = leaf_mat("cat_leaf", _fix((0.24, 0.36, 0.14)), _fix((0.14, 0.25, 0.09)), 24.0, 0.72, 0.22)
M['cat_spike'] = leaf_mat("cat_spike", (0.36, 0.20, 0.07), (0.24, 0.13, 0.04), 90.0, 0.9, 0.55)
M['bush_leaf'] = leaf_mat("bush_leaf", _fix((0.22, 0.34, 0.13)), _fix((0.12, 0.22, 0.08)), 46.0, 0.72, 0.36)
M['berry'] = simple_mat("berry", (0.48, 0.05, 0.05), 0.35)
M['herb_leaf'] = leaf_mat("herb_leaf", _fix((0.28, 0.40, 0.15)), _fix((0.16, 0.27, 0.10)), 40.0, 0.7, 0.3)

# ═══════ [T372] 군락 종 넷의 재질 — 덤불·풀의 띠 안에서 고른다(위 T129 규약 그대로) ═══════
# ★잎 알베도 띠는 `_fix()` 통과 전 (0.18~0.36, 0.31~0.45, 0.13~0.18) 이고 수피 밝기는 0.31~0.44 다.
#   나물 잎만 그 띠의 **밝은 끝**을 쓴다 — 봄나물은 묵은 풀보다 연하다는 것이 표식이기 때문이다.
# ★버섯 자루·벌집 밀랍은 잎이 아니라 **밝기로 읽히는 것**이라 `wood_cut`(0.66,0.54,0.35) 을 자로 삼는다.
M['greens_leaf'] = leaf_mat("greens_leaf", _fix((0.34, 0.45, 0.17)), _fix((0.20, 0.32, 0.12)), 28.0, 0.68, 0.28)
M['mush_cap'] = bark_mat("mush_cap", (0.46, 0.29, 0.13), (0.28, 0.16, 0.07), 48.0, 0.80, 0.42)   # 송이 갓 — 따뜻한 갈색 섬유무늬
M['mush_stem'] = bark_mat("mush_stem", (0.64, 0.57, 0.44), (0.50, 0.44, 0.33), 60.0, 0.72, 0.30)  # 자루 — 옅은 크림(갓과 명도로 갈린다)
M['hive_wax'] = bark_mat("hive_wax", (0.58, 0.42, 0.16), (0.40, 0.28, 0.10), 80.0, 0.62, 0.45)   # 벌집 밀랍 — 따뜻한 금갈
M['hive_dark'] = bark_mat("hive_dark", (0.22, 0.14, 0.05), (0.13, 0.08, 0.03), 44.0, 0.88, 0.52)  # 집 그늘 — 층이 층으로 읽히게(밀랍과 명도로 갈린다)
FLOWER_COLS = {
    'w': (0.92, 0.90, 0.78),   # 개망초·구절초 흰꽃
    'y': (0.92, 0.74, 0.16),   # 민들레·마타리 노랑
    'p': (0.60, 0.38, 0.62),   # 쑥부쟁이 연보라
    'r': (0.74, 0.20, 0.20),   # 패랭이 붉은꽃
}
for k, c in FLOWER_COLS.items():
    M['fl_' + k] = simple_mat("fl_" + k, c, 0.55)


# ═══════════════ 나무 ═══════════════
def trunk_curve(h, lean, bend, seed, rbase, rtop, sway=0.0):
    rng = R(seed)
    n = 7
    pts = []; rad = []
    for i in range(n):
        s = i / (n - 1.0)
        x = lean * s * s + sway * math.sin(s * 3.6) * 0.5
        y = bend * s * s * 0.8 + sway * math.cos(s * 2.9) * 0.35
        pts.append((x, y, h * s))
        rad.append(rbase + (rtop - rbase) * s ** 0.75)
    return pts, rad


def tree_pine(seed, h=3.6, spread=1.9):
    """소나무(Pinus densiflora) — 굽은 줄기 · 위로 몰린 판상 우산 수관 · 붉은 판상 수피."""
    rng = R(seed)
    lean = rng.r(-0.45, 0.45); bend = rng.r(-0.34, 0.34)
    pts, rad = trunk_curve(h, lean, bend, seed, 0.145, 0.045, sway=rng.r(0.06, 0.20))
    tube(pts, rad, M['bark_pine'], name="pine_trunk")
    top = V(pts[-1])
    nb = 5 + (1 if rng.f() > 0.4 else 0)
    plates = []
    for i in range(nb):
        th = rng.r(-0.5, 0.5) + i * 6.2832 / nb
        s0 = rng.r(0.72, 0.99)
        base = V(pts[0]) + (top - V(pts[0])) * s0
        rr = spread * rng.r(0.42, 0.80)
        tip = base + V((math.cos(th) * rr, math.sin(th) * rr, h * rng.r(0.02, 0.11)))
        tube(arc_pts(base, tip, h * 0.05, 5), [0.062, 0.052, 0.042, 0.032, 0.022],
             M['bark_pine'], seg=5, name="pine_br")
        plates.append((tip, rr))
    # 판상 솔잎 — 납작한 원반 껍질(가늘고 긴 카드 = 솔잎 다발)
    for (tip, rr) in plates:
        pr = spread * rng.r(0.52, 0.70)
        blob(tip + V((0, 0, 0.05)), pr * 0.42, M['in_dark'], rng, squash=0.34, disp=0.34, sub=2, name="pine_in")
        leaf_shell(tip + V((0, 0, 0.05)), pr, int(430 + 260 * rng.f()), 0.045, 0.30,
                   M['nd_pine'], rng, squash=0.42, droop=0.18, rmin=0.16, tilt=0.85, name="pine_nd")
    tr = spread * rng.r(0.70, 0.88)
    blob(top + V((0, 0, tr * 0.30)), tr * 0.42, M['in_dark'], rng, squash=0.42, disp=0.32, sub=2, name="pine_tin")
    leaf_shell(top + V((0, 0, tr * 0.30)), tr, 560, 0.045, 0.30, M['nd_pine'], rng,
               squash=0.52, droop=0.18, rmin=0.16, tilt=0.85, name="pine_top")


def tree_jat(seed, h=4.2, spread=1.35):
    """잣나무(Pinus koraiensis) — 곧은 줄기 · 원뿔 수관 · 짙은 청록."""
    rng = R(seed)
    pts, rad = trunk_curve(h, rng.r(-0.1, 0.1), rng.r(-0.08, 0.08), seed, 0.13, 0.035)
    tube(pts, rad, M['bark_jat'], name="jat_trunk")
    tiers = 5
    for i in range(tiers):
        s = 0.20 + 0.74 * (i / (tiers - 1.0))
        z = h * s
        r = spread * (1.0 - s) ** 0.75 * rng.r(0.92, 1.12) + 0.14
        cen = (rng.r(-0.08, 0.08), rng.r(-0.08, 0.08), z + r * 0.24)
        blob(cen, r * 0.40, M['in_dark'], rng, squash=0.56, disp=0.3, sub=2, name="jat_in")
        leaf_shell(cen, r, int(300 + 240 * (1.1 - s)), 0.042, 0.26, M['nd_jat'], rng,
                   squash=0.55, droop=0.36, rmin=0.14, tilt=0.8, name="jat_t")
    leaf_shell((0, 0, h + 0.14), spread * 0.26, 130, 0.042, 0.26, M['nd_jat'], rng,
               squash=1.0, droop=0.12, rmin=0.1, name="jat_tip")


def tree_oak(seed, h=4.0, spread=2.1, autumn=False):
    """참나무(Quercus) — 굵고 짧은 줄기 · 넓게 퍼진 둥근 수관 · 짙은 초록.

    ★[T141] `autumn=True` — 도토리 가을 판. T135 종 표가 `oak.fruit = acorn · fy 0.6 · 가을` 인데
      그림 표엔 참나무 가을판이 없었다(T129 는 열매종 넷만 했다). 기본값 `False` 라
      `tree06`·`tree07`·`tree08` 출력은 한 화소도 안 바뀐다."""
    rng = R(seed)
    LF = M['lf_oak_a'] if autumn else M['lf_oak']
    pts, rad = trunk_curve(h * 0.48, rng.r(-0.28, 0.28), rng.r(-0.22, 0.22), seed, 0.22, 0.12)
    tube(pts, rad, M['bark_oak'], name="oak_trunk")
    fork = V(pts[-1])
    tips = []
    for i in range(4):
        th = i * 1.5708 + rng.r(-0.45, 0.45)
        rr = spread * rng.r(0.40, 0.68)
        tip = fork + V((math.cos(th) * rr, math.sin(th) * rr, h * rng.r(0.22, 0.38)))
        tube(arc_pts(fork, tip, h * 0.09, 5), [0.105, 0.088, 0.07, 0.05, 0.034],
             M['bark_oak'], seg=6, name="oak_br")
        tips.append((tip, rr))
    for (tip, rr) in tips:
        cr = spread * rng.r(0.40, 0.54)
        cen = tip + V((0, 0, cr * 0.30))
        blob(cen, cr * 0.42, M['in_dark'], rng, squash=0.86, disp=0.3, sub=2, name="oak_in")
        leaf_shell(cen, cr, int(560 + 260 * rng.f()), 0.125, 0.20, LF, rng,
                   squash=0.86, droop=0.34, rmin=0.18, name="oak_cl")
        if autumn:
            _fruit_cluster(cen, cr, seed * 29 + 3, kind='acorn', n=5)
    cr = spread * rng.r(0.52, 0.64)
    cen = fork + V((0, 0, h * 0.40))
    blob(cen, cr * 0.42, M['in_dark'], rng, squash=0.76, disp=0.3, sub=2, name="oak_tin")
    leaf_shell(cen, cr, 720, 0.125, 0.20, LF, rng, squash=0.76, droop=0.30, rmin=0.18, name="oak_top")
    if autumn:
        _fruit_cluster(cen, cr, seed * 29 + 17, kind='acorn', n=6)


# ═══════════════ [T129] 열매 · 가을 판 문법 ═══════════════
# ★★**열매는 나무를 다시 짓지 않는다.** 가을 판은 같은 빌더를 같은 씨앗으로 부른 뒤
#   ⓐ 잎 재질만 갈고 ⓑ 열매를 **얹는다**. 그래서 여름 판과 가을 판의 **실루엣이 같다** —
#   같은 나무가 철이 바뀐 것이지 다른 나무가 아니다(T67 캐논: 물건 하나 = 모델 하나).
# ★★열매 자리는 **제 난수 줄기**를 쓴다(`R(fseed)`). 나무를 짓는 `rng` 를 건드리면
#   열매를 다는 순간 **수관이 흔들려** 여름 판과 실루엣이 갈린다 — 파티클이 모델을 바꾸는 셈이다.
#   ⇒ 결정론은 "씨앗을 박았다"로 끝나지 않는다. **누구의 난수를 쓰는가**까지가 결정론이다.
# ★[T129] `T129_NOFRUIT=1` — **가을 잎만** 굽는 대조군 손잡이. 배포용이 아니라 **재는 자**다:
#   "열매가 보이는가"는 가을 판을 혼자 봐서는 못 잰다(잎도 같이 노래졌으니까).
#   같은 나무의 **열매 없는 가을 판**과 견줘야 열매 몫만 남는다(T97 이후 쓰는 대조군 문법).
NOFRUIT = os.environ.get('T129_NOFRUIT') == '1'
_NOFRUIT_ENV = NOFRUIT                     # ★[T487] 굽기 줄 지시 `nofruit` 가 줄마다 켜고 끈 뒤 **이 값으로 돌아온다**


# ★★[T1658] **열매만 투명 판(`_r`)** — 열매는 그 나무의 그때 잎 위에 얹힌다(초록 잎 + 열매 · 물든 잎 + 열매).
#   `_a`(가을 잎 + 열매 한 장)는 9월에도 단풍 빛이고 낙엽 뒤에도 단풍 빛으로 남았다. 열매만 따로 구워 철 판 위에 얹는다.
#   굽는 법 = `_a` 와 **같은 줄**(같은 빌더 · 씨앗 · 인자 · `autumn=True`)에 지시 `fruitonly` 하나 — 열매가 아닌 것(줄기 · 가지 · 잎 · 속 덩어리)을
#   렌더에서만 숨긴다(`hide_render` · 정점은 남아 틀은 `_a` 와 같다). 열매 자리는 제 난수 줄기라 `_a` 의 열매와 **같은 자리**다.
FRUITONLY = False
_FRUIT_OBJ = set()                          # 열매 부름(`_fruit_cluster`)이 만든 물체 이름 — `fruitonly` 가 이것만 남긴다


def _fruit_cluster(center, R_, fseed, kind='burr', n=None):
    n0 = len(OBJS)
    _fruit_cluster_raw(center, R_, fseed, kind=kind, n=n)
    for _o in OBJS[n0:]:
        _FRUIT_OBJ.add(_o.name)


def _fruit_cluster_raw(center, R_, fseed, kind='burr', n=None):
    """수관 껍질 **바깥**에 열매를 흩뿌린다 — 매달린 것이므로 아래쪽으로 당긴다."""
    if NOFRUIT:
        return
    rng = R(fseed)
    spec = {                       # kind: (개수, 반지름, 재질, 아래로 당김)
        'burr':  (11, 0.105, M['fr_burr'],  0.30),   # 밤송이 — 가시 공
        'haz':   (12, 0.062, M['fr_haz'],   0.24),   # 개암 — 작은 견과
        'mul':   (20, 0.042, M['fr_mul'],   0.30),   # 오디 — 잘고 많다
        'acorn': (14, 0.058, M['fr_acorn'], 0.26),   # 도토리 — 알 + 깍정이
        'grape': (7,  0.000, M['fr_grape'], 0.55),   # 머루 — 송이라 따로 짓는다(잎 더미 아래로)
    }[kind]
    cnt = n if n is not None else spec[0]
    for i in range(cnt):
        # ★★[T129 2패스 · 눈이 잡았다] 1패스는 `r = R_·0.72~0.98` 이라 열매가 **잎 껍질 안**에
        #   묻혔다 — 대조표를 보니 밤이 하나도 안 보였다(카드의 실기 1줄이 바로 그것이다).
        #   `leaf_shell` 의 카드는 `rmin~1.0` 껍질에 깔리므로 열매는 그 **바깥**이어야 한다.
        #   ⇒ ⓐ 반지름을 1.02~1.16 으로 밀어내고 ⓑ 아래쪽(`z0` 하한 −0.9)에 더 두고
        #     ⓒ 수관 아래로 당긴다(열매는 매달린다 — 위로 솟지 않는다).
        z0 = rng.r(-0.90, 0.35); ph = rng.r(0, 6.2832)
        s0 = math.sqrt(max(0.0, 1 - z0 * z0))
        d = V((s0 * math.cos(ph), s0 * math.sin(ph), z0))
        r = R_ * rng.r(1.02, 1.16)
        c = V(center) + V((d.x * r, d.y * r, d.z * r * 0.8 - R_ * spec[3]))
        # ★★[T129 5패스] **열매는 땅 위에 있어야 한다.** 4패스는 매다는 길이만 잘랐는데,
        #   자리를 잡는 `c` 자체가 이미 지면 밑으로 내려가 있었다(수관 중심이 낮은 머루에서).
        #   ⇒ 자리부터 바닥을 친다. 앵커 표가 이걸 잡았다(§3 표 · 다른 나무는 11~19px 인데
        #     `tree15_a` 만 지면 아래 200px 이었다).
        FLOOR = 0.42 if kind == 'grape' else 0.22
        if c.z < FLOOR:
            c = V((c.x, c.y, FLOOR))
        if kind == 'grape':
            _grape_bunch(c, rng)
        elif kind == 'burr':
            # 밤송이 — 공 하나 + 가시 카드 몇 장(가시가 없으면 그냥 초록 알이다)
            blob(c, spec[1], spec[2], rng, squash=0.92, disp=0.30, sub=2, name="ch_burr")
            leaf_shell(c, spec[1] * 1.5, 26, 0.010, 0.075, spec[2], rng,
                       squash=0.9, droop=0.0, rmin=0.72, tilt=1.0, name="ch_spine")
        elif kind == 'acorn':
            # ★도토리는 **깍정이가 표지**다 — 알만 두면 개암과 같은 얼굴이 된다(T129 실측 계보).
            blob(c, spec[1], spec[2], rng, squash=0.86, disp=0.12, sub=2, name="ac_nut")
            blob(c + V((0, 0, spec[1] * 0.72)), spec[1] * 0.82, M['fr_acup'], rng,
                 squash=0.46, disp=0.18, sub=2, name="ac_cup")
        elif kind == 'haz':
            blob(c, spec[1], spec[2], rng, squash=0.9, disp=0.16, sub=2, name="haz_nut")
            # 초록 총포 — 견과를 감싼 잎턱. 노란 가을 잎 위에서 견과를 **띄워 준다**.
            leaf_shell(c, spec[1] * 1.7, 14, 0.055, 0.10, M['fr_hazbract'], rng,
                       squash=0.9, droop=0.15, rmin=0.65, tilt=0.9, name="haz_bract")
        else:
            blob(c, spec[1], spec[2], rng, squash=0.9, disp=0.16, sub=2, name=kind + "_fr")


def _grape_bunch(top, rng):
    """머루 송이 — 알을 원뿔로 쌓는다(위가 넓고 아래로 뾰족). 알 하나짜리는 열매로 안 읽힌다.

    ★★[T129 3패스] 1배 대조표에서 **송이가 붉은 잎에 묻혔다**(짙은 자주 ↔ 짙은 붉은 잎).
      색을 밝히는 대신 **자리를 옮겼다** — 머루 송이는 원래 잎 더미 *아래로* 늘어진다.
      배경(빈 곳)을 등지면 어두운 알이 오히려 또렷해진다. 크기도 한 단 키웠다."""
    # ★★[T129 4패스 · 앵커가 잡았다] 3패스는 송이를 **땅 밑까지** 늘어뜨렸다.
    #   눈으로는 "잎 아래 매달린 송이"로 잘 보였는데, 앵커 표를 재니 `tree15_a` 만
    #   **지면 원점 아래 200.7px**(다른 나무는 11~19px = 밑동 퍼짐의 정상 범위)이었다.
    #   게임에서 그대로 그리면 **송이가 땅에 박힌다.** ⇒ 매다는 길이를 지면까지로 자른다.
    #   ⓘ 그림만 보고 통과시켰으면 못 잡았다 — **앵커도 그림의 일부**다.
    L = rng.r(0.30, 0.42)
    top = V(top)
    L = max(0.10, min(L, top.z - 0.18))          # 송이 끝이 지면 위 0.18m 에서 멈춘다
    rows = 6
    for k in range(rows):
        t = k / (rows - 1.0)
        rr = 0.072 * (1.0 - 0.72 * t)
        m = max(1, int(round(5 * (1.0 - 0.68 * t))))
        for j in range(m):
            a = j * 6.2832 / m + rng.r(-0.3, 0.3)
            c = V(top) + V((math.cos(a) * rr, math.sin(a) * rr, -L * t))
            blob(c, 0.034, M['fr_grape'], rng, squash=1.0, disp=0.10, sub=1, name="gr_berry")


# ═══════════════ 열매 아이콘 [T156 2026-09-07] ═══════════════
# ★★**새 형상 0.** 아래 넷은 `_fruit_cluster`·`_grape_bunch` 가 쓰는 것과 **같은 부름**이다 —
#   같은 `blob`/`leaf_shell`, 같은 반지름, 같은 `squash`·`disp`·`sub`, 같은 재질(`M['fr_*']`).
#   달라지는 것은 **자리 배치 하나**뿐이다: 수관에 흩뿌리는 대신 96px 액자 안에 모아 놓는다.
#   ⓘ `render_icon_pass` 가 bbox 에 카메라를 맞추므로 **키우지 않는다**(비율까지 캐논 그대로).
# ⚠개암은 굽지 않는다 — `weights.kgOf('hazelnut')` 이 null 이라 **품목이 아니다**(카드 §① · 회부).
# ⚠아이콘은 `squash_z()` 를 **안 먹인다**(`render_icon_pass` 는 압축·FLIP 없는 프리셋이다).

def ic_acorn():
    """도토리 — `_fruit_cluster` 의 `'acorn'` 갈래 **두 부름 그대로**(알 + 깍정이).
    ★깍정이가 표지다(T141) — 알만 두면 개암과 같은 얼굴이 되고, 짐 창에서 밤과도 안 갈린다.

    ⚠**깍정이를 곧추 얹으면 아이콘에선 안 보인다.** 나무 그림은 45°/30°(비스듬)로 보지만
      아이콘은 `ISO_DIR`(1,−1,1.2)로 **더 내려다본다** — 알 위에 얹은 깍정이가 위에서 눌려
      "어두운 동전"으로 읽혔다(1패스 실측: acorn↔chestnut 화소 |Δ| 56.5 로 제일 약한 짝).
      ⇒ 도토리를 **눕힌다**(자루에 담긴 도토리가 실제로 그렇다). 부름도 반지름도 그대로고,
        옮긴 것은 깍정이가 붙는 **방향**뿐이다."""
    rng = R(9101)
    r = 0.058                                   # `_fruit_cluster` spec['acorn'][1]
    #   (자리, 깍정이 방향) — 방향은 단위 벡터. 곧추(0,0,1) 대신 옆으로 눕혔다.
    LAY = [((-0.066, 0.016, 0.004), (-0.74, 0.60, 0.31)),
           ((0.052, -0.042, 0.002), (0.62, -0.72, 0.31)),
           ((0.010, 0.068, -0.004), (-0.20, 0.90, 0.39))]
    for c0, d in LAY:
        c = V(c0)
        blob(c, r, M['fr_acorn'], rng, squash=0.86, disp=0.12, sub=2, name="ic_ac_nut")
        blob(c + V(d) * (r * 0.72), r * 0.82, M['fr_acup'], rng,
             squash=0.46, disp=0.18, sub=2, name="ic_ac_cup")


def ic_chestnut():
    """밤 — 알 둘 + 벌어진 밤송이 하나.
    ★`M['fr_chest']`(밤 알)는 T129 가 **정의만 해 두고 안 쓰던** 재질이다 — 나무에는 송이만
      보이고 알은 안 보이기 때문이다. 짐 창의 품목은 **알**이라 여기서 처음 쓴다.
    ★송이(가시 공)를 뒤에 하나 둔다 — 96px 에서 도토리와 가르는 것은 색이 아니라 **가시**다."""
    rng = R(9102)
    #   ⚠**밤 알에는 캐논 반지름이 없다** — `M['fr_chest']` 는 T129 가 정의만 해 둔 재질이고
    #     나무 그림에는 알이 안 나온다. 그래서 0.082 는 **내가 고른 수**다(정직하게 적는다).
    #     송이(0.105)보다 작고 도토리 알(0.058)보다 크게 — 셋이 짐 창에서 크기로도 갈린다.
    rb = 0.105                                  # `_fruit_cluster` spec['burr'][1] — 송이는 캐논
    #   ★**벌어진 송이 안에 알이 든 꼴**로 짠다. 나무에서는 닫힌 송이만 보이지만(알이 안 보인다)
    #     짐 창의 품목은 알이다 — 가시 껍질은 "밤"이라고 말해 주는 표지로 뒤에 남긴다.
    #   ⚠가시 수를 26 → 64 로 늘리고 길이를 0.075 → 0.052 로 줄였다. 캐논 값은 **나무 축척**
    #     (송이 여럿을 멀리서 본다)에 맞춰져 있어, 96px 한 알을 채우면 **흩어진 나뭇가지**로
    #     읽혔다(1패스 그림). 부름과 재질은 그대로고 **수와 길이**만 액자에 맞췄다.
    burr = V((-0.026, 0.026, 0.048))
    blob(burr, rb * 0.94, M['fr_burr'], rng, squash=0.86, disp=0.30, sub=2, name="ic_ch_burr")
    leaf_shell(burr, rb * 1.42, 76, 0.009, 0.056, M['fr_burr'], rng,
               squash=0.9, droop=0.0, rmin=0.80, tilt=1.0, name="ic_ch_spine")
    for (x, y, z) in [(0.052, -0.052, -0.026), (-0.036, -0.070, -0.030)]:
        blob(V((x, y, z)), 0.082, M['fr_chest'], rng,
             squash=0.66, disp=0.10, sub=2, name="ic_ch_nut")


def ic_mulberry_fruit():
    """오디 — `_fruit_cluster` 의 `'mul'` 알(`fr_mul` · r 0.042)을 **집합과로 뭉친다**.
    나무에서는 같은 알을 수관에 흩뿌린다(잘고 많다). 오디는 실제로 작은 핵과가 뭉친
    집합과이므로, **같은 알을 모으면** 그게 열매 하나다 — 새 형상이 아니라 같은 단위의 배치다.
    ★흩뿌린 채로 아이콘을 만들면 `seed_berry`(잔 씨앗 흩뿌림)와 같은 얼굴이 된다."""
    rng = R(9103)
    r = 0.042                                   # `_fruit_cluster` spec['mul'][1] — 나무의 오디 한 알
    #   ⚠**여기만 캐논에 없는 구조다.** 나무는 이 알 하나를 오디 한 개로 친다(수관 축척의 단순화).
    #     짐 창에서는 알 하나가 그냥 구슬이라 `berry` 와 같은 얼굴이 된다 ⇒ 실제 오디처럼
    #     **작은 핵과가 뭉친 집합과**로 벌린다. 재질과 알의 성질(`blob`)은 그대로다.
    #   ★송이(머루)와 갈리는 축은 **꼴**이다: 오디는 짧고 통통하고, 머루는 길게 늘어진 원뿔이다.
    #     1패스는 오디를 길쭉하게 지어 머루와 |Δ| 50.4 로 붙었다 — 짧고 굵게 고쳤다.
    def _drupe(o, L, W):
        for k in range(6):
            t = k / 5.0
            rr = W * (1.0 - 0.30 * t)
            m = max(2, int(round(6 * (1.0 - 0.35 * t))))
            for j in range(m):
                a = j * 6.2832 / m + rng.r(-0.30, 0.30)
                blob(V(o) + V((math.cos(a) * rr, math.sin(a) * rr, L * (0.5 - t))),
                     r * 0.52, M['fr_mul'], rng, squash=1.0, disp=0.16, sub=1, name="ic_mu_dr")
    _drupe((-0.050, 0.026, 0.0), 0.088, 0.062)
    _drupe((0.058, -0.030, -0.010), 0.076, 0.054)


def ic_grape():
    """머루 — `_grape_bunch` **그대로 한 송이**(rows 6 · rr 0.072 · 알 0.034 · `fr_grape`).
    ★청동기 한반도의 머루(*Vitis coignetiae*)는 재배 포도가 아니라 **산에 나는 덩굴의 작은 송이**다.
      송이 꼴(위가 넓고 아래로 뾰족)이 `berry`(굵은 알 넷)와 갈리는 자리다."""
    rng = R(9104)
    _grape_bunch(V((0.0, 0.0, 0.46)), rng)      # z 는 `_grape_bunch` 의 지면 하한(top.z − 0.18)만 넘기면 된다


ICON_BUILD = [
    ('acorn', ic_acorn), ('chestnut', ic_chestnut),
    ('mulberry_fruit', ic_mulberry_fruit), ('grape', ic_grape),
]


def tree_hazel(seed, h=2.8, spread=1.55, autumn=False):
    """개암나무(Corylus heterophylla) — **뿌리에서 여러 대가 올라오는 관목형 나무**.
    실루엣의 표식은 굵은 줄기 하나가 없다는 것이다 — 참나무 옆에 두면 그것으로 갈린다."""
    rng = R(seed)
    LF = M['lf_haz_a'] if autumn else M['lf_haz']
    ns = 4 + (1 if rng.f() > 0.45 else 0)
    for i in range(ns):
        th = i * 6.2832 / ns + rng.r(-0.35, 0.35)
        lean = rng.r(0.22, 0.46)
        hh = h * rng.r(0.78, 1.06)
        base = V((math.cos(th) * 0.07, math.sin(th) * 0.07, 0.0))
        tip = base + V((math.cos(th) * spread * rng.r(0.30, 0.46), math.sin(th) * spread * rng.r(0.30, 0.46), hh))
        pp = arc_pts(base, tip, hh * 0.10, 6)
        tube(pp, [0.058, 0.050, 0.042, 0.034, 0.026, 0.018], M['bark_haz'], seg=6, name="hz_st")
        cr = spread * rng.r(0.34, 0.46)
        cen = tip + V((0, 0, cr * 0.24))
        blob(cen, cr * 0.40, M['in_dark'], rng, squash=0.90, disp=0.30, sub=2, name="hz_in")
        leaf_shell(cen, cr, int(420 + 200 * rng.f()), 0.105, 0.17, LF, rng,
                   squash=0.90, droop=0.34, rmin=0.20, name="hz_cl")
        if autumn:
            _fruit_cluster(cen, cr, seed * 17 + i * 31 + 3, kind='haz', n=4)


def tree_mulberry(seed, h=3.4, spread=1.90, autumn=False, summer=False):
    """산뽕나무(Morus bombycis) — 짧은 줄기에서 **옆으로 벌어지는 성근 수관** · 윤 나는 잎.
    참나무보다 낮고 성글다 — 그 틈으로 하늘이 보이는 것이 표식이다.

    ★[T169] **오디는 여름에 익는다**(서버 `mulberry.fs = 1`). 그래서 이 종만 열매 갈래가 둘이다:
      `summer=True` → **여름 잎에 오디**(= `tree14_s` · 열매판) · `autumn=True` → 가을 잎에 오디(= `tree14_a`).
      잎 재질만 갈리고 **기하는 `tree14` 와 한 자도 안 다르다** — 열매는 매달리지 자라지 않는다(T129).
      열매 무리의 씨앗도 `_a` 와 **같은 식**이라 오디가 같은 자리에 달린다(가을판과 여름판이 같은 나무다)."""
    rng = R(seed)
    LF = M['lf_mul_a'] if autumn else M['lf_mul']
    fruit = autumn or summer
    pts, rad = trunk_curve(h * 0.40, rng.r(-0.30, 0.30), rng.r(-0.24, 0.24), seed, 0.155, 0.085)
    tube(pts, rad, M['bark_mul'], name="ml_trunk")
    fork = V(pts[-1])
    nb = 5
    for i in range(nb):
        th = i * 6.2832 / nb + rng.r(-0.42, 0.42)
        rr = spread * rng.r(0.46, 0.82)
        tip = fork + V((math.cos(th) * rr, math.sin(th) * rr, h * rng.r(0.14, 0.34)))
        tube(arc_pts(fork, tip, h * 0.11, 5), [0.070, 0.058, 0.046, 0.034, 0.022],
             M['bark_mul'], seg=5, name="ml_br")
        cr = spread * rng.r(0.30, 0.40)
        cen = tip + V((0, 0, cr * 0.26))
        leaf_shell(cen, cr, int(300 + 160 * rng.f()), 0.115, 0.18, LF, rng,
                   squash=0.78, droop=0.40, rmin=0.24, name="ml_cl")
        if fruit:
            _fruit_cluster(cen, cr, seed * 19 + i * 37 + 7, kind='mul', n=9)


def tree_grape(seed, h=1.9, spread=1.75, autumn=False, fruit=None):
    """머루(Vitis coignetiae) — **덩굴이다.** 카드 규약대로 관목 문법으로 짓는다:
    낮은 받침(죽은 가지·바위)을 타고 올라 **퍼지는 잎 더미**가 되고, 송이는 그 아래로 늘어진다.
    ⇒ 나무처럼 줄기 하나가 서 있으면 안 된다 — 실루엣이 **옆으로 넓고 낮은 것**이 표식이다."""
    rng = R(seed)
    LF = M['lf_vine_a'] if autumn else M['lf_vine']
    nv = 6
    tops = []
    for i in range(nv):
        th = i * 6.2832 / nv + rng.r(-0.4, 0.4)
        rr = spread * rng.r(0.40, 0.80)
        base = V((math.cos(th) * 0.06, math.sin(th) * 0.06, 0.0))
        tip = base + V((math.cos(th) * rr, math.sin(th) * rr, h * rng.r(0.60, 1.00)))
        pp = arc_pts(base, tip, h * 0.40, 6)
        tube(pp, [0.030, 0.026, 0.022, 0.018, 0.014, 0.010], M['bark_vine'], seg=5, name="gv_st")
        tops.append((tip, rr))
    for (tip, rr) in tops:
        cr = spread * rng.r(0.34, 0.48)
        cen = tip + V((0, 0, cr * 0.16))
        leaf_shell(cen, cr, int(360 + 180 * rng.f()), 0.150, 0.19, LF, rng,
                   squash=0.60, droop=0.46, rmin=0.22, name="gv_lf")
    cen = V((0, 0, h * 0.62))
    cr = spread * 0.72
    blob(cen, cr * 0.34, M['in_dark'], rng, squash=0.46, disp=0.32, sub=2, name="gv_in")
    leaf_shell(cen, cr, 520, 0.150, 0.19, LF, rng, squash=0.50, droop=0.44, rmin=0.26, name="gv_top")
    # ★[T372] `fruit` 는 **열매만 따로 켜는 손잡이**다. 안 주면 종전 그대로(단풍이 곧 결실) —
    #   나무층 `tree15`·`tree15_a` 는 한 화소도 안 바뀐다. 군락 판만 이 손잡이를 쓴다:
    #   푸른 잎에 **짙은 송이**라야 송이가 보인다(T129 2패스가 밤송이에서 잰 그 명도 대비 규칙 —
    #   붉은 단풍 위의 청흑 송이는 명도가 겹쳐 실측으로 안 보였다).
    if autumn if fruit is None else fruit:
        _fruit_cluster(cen, cr, seed * 23 + 13, kind='grape', n=6)


def tree_stump(seed=911, r=0.26, h=0.42):
    """그루터기 — **종 공통 하나면 충분하다**(카드). 벤 자리는 종을 안 묻는다.
    ★T120 밭 그루터기와 같은 결: **자른 면이 밝다**. 그것이 "벴다"를 말하는 신호다."""
    rng = R(seed)
    pts, rad = trunk_curve(h, rng.r(-0.05, 0.05), 0.0, seed, r, r * 0.94)
    tube(pts, rad, M['bark_oak'], name="st_body")
    # 자른 면 — 얇은 원반(나이테 재질)
    cyl_top = V((0, 0, h + 0.006))
    tube([cyl_top - V((0, 0, 0.012)), cyl_top], [r * 0.95, r * 0.93], M['wood_cut'], seg=12, name="st_cut")
    # 드러난 뿌리 — 밑동이 땅에 붙는 자리(안 그리면 원기둥이 떠 보인다)
    for i in range(5):
        th = i * 1.2566 + rng.r(-0.3, 0.3)
        tip = V((math.cos(th) * r * rng.r(1.5, 2.3), math.sin(th) * r * rng.r(1.5, 2.3), 0.015))
        tube(arc_pts(V((math.cos(th) * r * 0.8, math.sin(th) * r * 0.8, h * 0.22)), tip, 0.05, 4),
             [0.055, 0.042, 0.030, 0.020], M['bark_oak'], seg=5, name="st_root")


def sapling(species, seed, h=0.78):
    """묘목 — **성목 축소가 아니다**(카드). 어린 나무는 가지가 없고 잎이 크다.
    ⇒ 대 하나 + 잎 카드 한 줌. 종은 **잎 재질**로만 갈린다(어린 실루엣은 종을 잘 안 말한다).
    ★그래도 침엽(소나무·잣)은 다르다 — 어려도 바늘잎이라 폭이 좁고 촘촘하다."""
    rng = R(seed)
    LF, needle = {
        'pine':     (M['nd_pine'], True), 'jat': (M['nd_jat'], True),
        'oak':      (M['lf_oak'], False), 'chestnut': (M['lf_chest'], False),
        'willow':   (M['lf_wil'], False), 'hazel': (M['lf_haz'], False),
        'mulberry': (M['lf_mul'], False), 'grape': (M['lf_vine'], False),
    }[species]
    BK = {'pine': M['bark_pine'], 'jat': M['bark_jat'], 'oak': M['bark_oak'],
          'chestnut': M['bark_chest'], 'willow': M['bark_wil'], 'hazel': M['bark_haz'],
          'mulberry': M['bark_mul'], 'grape': M['bark_vine']}[species]
    pts, rad = trunk_curve(h, rng.r(-0.12, 0.12), rng.r(-0.10, 0.10), seed, 0.020, 0.010)
    tube(pts, rad, BK, seg=5, name="sap_st")
    top = V(pts[-1])
    if needle:
        leaf_shell(top + V((0, 0, -h * 0.16)), h * 0.34, 150, 0.030, 0.15, LF, rng,
                   squash=0.85, droop=0.24, rmin=0.20, tilt=0.85, name="sap_nd")
    else:
        leaf_shell(top + V((0, 0, -h * 0.10)), h * 0.36, 22, 0.115, 0.20, LF, rng,
                   squash=0.72, droop=0.34, rmin=0.30, name="sap_lf")


def tree_chestnut(seed, h=4.2, spread=1.85, autumn=False):
    """밤나무(Castanea crenata) — 곧은 편의 줄기 · 세로로 긴 타원 수관 · 밝은 초록 · 긴 잎.

    ★[T129] `autumn=True` 면 **같은 나무의 가을 판**이다 — 잎 재질만 갈고 밤송이를 단다.
      기본값은 `False` 라 `tree09`·`tree10` 의 출력은 **한 화소도 안 바뀐다**(그게 §1 계약이다)."""
    rng = R(seed)
    LF = M['lf_chest_a'] if autumn else M['lf_chest']
    pts, rad = trunk_curve(h * 0.56, rng.r(-0.2, 0.2), rng.r(-0.16, 0.16), seed, 0.185, 0.095)
    tube(pts, rad, M['bark_chest'], name="ch_trunk")
    fork = V(pts[-1])
    for i in range(3):
        th = i * 2.0944 + rng.r(-0.4, 0.4)
        rr = spread * rng.r(0.28, 0.48)
        tip = fork + V((math.cos(th) * rr, math.sin(th) * rr, h * rng.r(0.26, 0.40)))
        tube(arc_pts(fork, tip, h * 0.07, 5), [0.085, 0.07, 0.056, 0.042, 0.028],
             M['bark_chest'], seg=6, name="ch_br")
        cr = spread * rng.r(0.38, 0.50)
        cen = tip + V((0, 0, cr * 0.34))
        blob(cen, cr * 0.42, M['in_dark'], rng, squash=1.0, disp=0.3, sub=2, name="ch_in")
        leaf_shell(cen, cr, int(540 + 240 * rng.f()), 0.062, 0.28, LF, rng,
                   squash=1.0, droop=0.40, rmin=0.18, name="ch_cl")
        if autumn:
            _fruit_cluster(cen, cr, seed * 13 + 5, kind='burr')
    cr = spread * rng.r(0.50, 0.62)
    cen = fork + V((0, 0, h * 0.38))
    blob(cen, cr * 0.42, M['in_dark'], rng, squash=1.05, disp=0.3, sub=2, name="ch_tin")
    leaf_shell(cen, cr, 720, 0.062, 0.28, LF, rng, squash=1.05, droop=0.36, rmin=0.18, name="ch_top")
    if autumn:
        _fruit_cluster(cen, cr, seed * 13 + 11, kind='burr')


def tree_willow(seed, h=3.6, spread=1.95):
    """버드나무(Salix koreensis) — 물가 수종. 기운 줄기 · 늘어진 가지 · 밝은 황록."""
    rng = R(seed)
    lean = rng.r(0.30, 0.75) * (1 if rng.f() > 0.5 else -1)
    pts, rad = trunk_curve(h * 0.54, lean, rng.r(-0.26, 0.26), seed, 0.175, 0.085)
    tube(pts, rad, M['bark_wil'], name="wl_trunk")
    fork = V(pts[-1])
    dc = fork + V((0, 0, spread * 0.30))
    leaf_shell(dc, spread * 0.70, 680, 0.042, 0.26, M['lf_wil'], rng,
               squash=0.50, droop=0.60, rmin=0.18, name="wl_dome")
    # 늘어진 가지 — 실루엣의 본체. 가지마다 잎 카드를 매단다.
    ns = 22
    for i in range(ns):
        th = i * 6.2832 / ns + rng.r(-0.16, 0.16)
        rr = spread * rng.r(0.40, 0.90)
        top = fork + V((math.cos(th) * rr * 0.5, math.sin(th) * rr * 0.5, spread * rng.r(0.26, 0.44)))
        bot = fork + V((math.cos(th) * rr, math.sin(th) * rr, -h * rng.r(0.06, 0.26)))
        pp = arc_pts(top, bot, spread * 0.30, 6)
        tube(pp, [0.024, 0.021, 0.018, 0.015, 0.012, 0.008], M['bark_wil'], seg=4, name="wl_st")
        for k in range(2, 6):
            leaf_shell(pp[k], 0.16, 22, 0.038, 0.22, M['lf_wil'], rng,
                       squash=1.0, droop=0.85, rmin=0.2, tilt=0.35, name="wl_lf")


TREE_BUILD = [
    ("tree01", tree_pine, dict(seed=11, h=3.7, spread=1.95)),
    ("tree02", tree_pine, dict(seed=23, h=3.0, spread=1.65)),
    ("tree03", tree_pine, dict(seed=37, h=4.4, spread=2.15)),
    ("tree04", tree_jat, dict(seed=41, h=4.4, spread=1.78)),
    ("tree05", tree_jat, dict(seed=53, h=3.5, spread=1.50)),
    ("tree06", tree_oak, dict(seed=61, h=4.1, spread=2.15)),
    ("tree07", tree_oak, dict(seed=71, h=3.4, spread=1.85)),
    ("tree08", tree_oak, dict(seed=83, h=4.7, spread=2.45)),
    ("tree09", tree_chestnut, dict(seed=97, h=4.3, spread=1.90)),
    ("tree10", tree_chestnut, dict(seed=101, h=3.6, spread=1.62)),
    ("tree11", tree_willow, dict(seed=113, h=3.8, spread=2.00)),
    ("tree12", tree_willow, dict(seed=127, h=3.2, spread=1.72)),
    # ═══ [T129] 열매종 · 가을 판 · 그루터기 · 묘목 ═══
    # ★밤나무는 **이미 있다**(tree09·tree10). 그러니 밤의 "모델"을 새로 짓지 않는다 —
    #   가을 판만 더한다. `tree09` 와 **같은 씨앗·같은 인자**라 실루엣이 그대로다(§0-ⓑ).
    # ★[T141] 참나무 가을(도토리) — 성목 **셋 다** 짝을 준다. 종 표가 스프라이트 목록을 그대로
    #   `autumn` 으로 옮기므로, 셋 중 하나만 만들면 "가을엔 저 한 그루만 도토리가 달린다"가 된다.
    ("tree06_a", tree_oak, dict(seed=61, h=4.1, spread=2.15, autumn=True)),
    ("tree07_a", tree_oak, dict(seed=71, h=3.4, spread=1.85, autumn=True)),
    ("tree08_a", tree_oak, dict(seed=83, h=4.7, spread=2.45, autumn=True)),
    ("tree09_a", tree_chestnut, dict(seed=97, h=4.3, spread=1.90, autumn=True)),
    # ★[T141] `tree10_a` — **T129 가 빠뜨린 짝**이다. 밤나무 성목은 둘인데 가을판이 하나였다
    #   ⇒ 가을이면 한 그루만 밤이 달리고 옆 그루는 여름인 채로 서 있었다.
    #   T141 이 "성목 수 = 가을 판 수"를 하네스에 넣자 **그 줄이 먼저 빨개져** 드러났다.
    ("tree10_a", tree_chestnut, dict(seed=101, h=3.6, spread=1.62, autumn=True)),
    ("tree13", tree_hazel, dict(seed=137, h=2.8, spread=1.55)),
    ("tree13_a", tree_hazel, dict(seed=137, h=2.8, spread=1.55, autumn=True)),
    ("tree14", tree_mulberry, dict(seed=149, h=3.4, spread=1.90)),
    # ★★[T169] **오디는 여름에 익는다** — 서버(T135)가 `mulberry.fs = 1`(여름)인데 그림엔 `_a`(가을)뿐이라
    #   이름이 거짓이었다(T141 ③ · T156 ③ 이 표만 내고 넘긴 자리). PM 판정: **키를 안 바꾸고 여름판을 더한다.**
    #   `tree14_s` = `tree14` + 오디 — 잎은 여름 그대로, 열매 씨앗은 `_a` 와 같은 식이라 **같은 나무**다.
    ("tree14_s", tree_mulberry, dict(seed=149, h=3.4, spread=1.90, summer=True)),
    # ★★[T175] `tree14_a` 는 **퇴역판**이다 — 어느 칸에도 안 실린다(`slot=None`).
    #   T169 는 이것을 `sprites`(성목판)에 넣었는데, 클라(T148-B)는 **칸 이름으로만 고르고
    #   접미를 안 읽으므로** 여름에도 "가을 잎 + 오디" 산뽕이 성목판으로 뜰 수 있었다.
    #   접미를 클라가 읽게 하는 길은 굽기 문법의 **사본**이라 안 된다(T148-B 원칙) ⇒ 표에서 뺀다.
    #   **세계에 없는 나무는 표에 없다.** 파일·잠금표는 그대로 둔다(기존 PNG 무변 · 처분은 회부 ㉠).
    ("tree14_a", tree_mulberry, dict(seed=149, h=3.4, spread=1.90, autumn=True, slot=None)),
    ("tree15", tree_grape, dict(seed=157, h=1.9, spread=1.75)),
    ("tree15_a", tree_grape, dict(seed=157, h=1.9, spread=1.75, autumn=True)),
    # 그루터기 — 종 공통 하나(카드). 묘목 — 종별 여덟.
    ("stump01", tree_stump, dict(seed=911)),
    ("sap_pine", sapling, dict(species='pine', seed=211, h=0.72)),
    ("sap_jat", sapling, dict(species='jat', seed=223, h=0.70)),
    ("sap_oak", sapling, dict(species='oak', seed=227, h=0.80)),
    ("sap_chestnut", sapling, dict(species='chestnut', seed=229, h=0.82)),
    ("sap_willow", sapling, dict(species='willow', seed=233, h=0.78)),
    ("sap_hazel", sapling, dict(species='hazel', seed=239, h=0.66)),
    ("sap_mulberry", sapling, dict(species='mulberry', seed=241, h=0.76)),
    ("sap_grape", sapling, dict(species='grape', seed=251, h=0.54)),
    # ═══ [T487] 철 판 — 활엽 성목판 그 줄 그대로(같은 빌더·씨앗·인자) · 가을 `_f`(가을 잎 · 열매 없음) · 겨울 `_w`(잎 숨김) ═══
    # ★새 모델 0 · 새 색 0 — 아래 `_T487_EVERGREEN` 절이 **이 줄들이 활엽 성목판을 빠짐없이 덮는지** 굽기 때마다 잰다.
    # ★버드나무는 가을 인자가 없다(가을 잎 재질 없음) ⇒ 겨울 판만. 침엽(소나무·잣)은 사철 그대로라 줄이 없다.
    ("tree06_f", tree_oak, dict(seed=61, h=4.1, spread=2.15, autumn=True, nofruit=True, slot='sprites_autumn')),
    ("tree06_w", tree_oak, dict(seed=61, h=4.1, spread=2.15, leafless=True, slot='sprites_winter')),
    ("tree07_f", tree_oak, dict(seed=71, h=3.4, spread=1.85, autumn=True, nofruit=True, slot='sprites_autumn')),
    ("tree07_w", tree_oak, dict(seed=71, h=3.4, spread=1.85, leafless=True, slot='sprites_winter')),
    ("tree08_f", tree_oak, dict(seed=83, h=4.7, spread=2.45, autumn=True, nofruit=True, slot='sprites_autumn')),
    ("tree08_w", tree_oak, dict(seed=83, h=4.7, spread=2.45, leafless=True, slot='sprites_winter')),
    ("tree09_f", tree_chestnut, dict(seed=97, h=4.3, spread=1.90, autumn=True, nofruit=True, slot='sprites_autumn')),
    ("tree09_w", tree_chestnut, dict(seed=97, h=4.3, spread=1.90, leafless=True, slot='sprites_winter')),
    ("tree10_f", tree_chestnut, dict(seed=101, h=3.6, spread=1.62, autumn=True, nofruit=True, slot='sprites_autumn')),
    ("tree10_w", tree_chestnut, dict(seed=101, h=3.6, spread=1.62, leafless=True, slot='sprites_winter')),
    ("tree11_w", tree_willow, dict(seed=113, h=3.8, spread=2.00, leafless=True, slot='sprites_winter')),
    ("tree12_w", tree_willow, dict(seed=127, h=3.2, spread=1.72, leafless=True, slot='sprites_winter')),
    ("tree13_f", tree_hazel, dict(seed=137, h=2.8, spread=1.55, autumn=True, nofruit=True, slot='sprites_autumn')),
    ("tree13_w", tree_hazel, dict(seed=137, h=2.8, spread=1.55, leafless=True, slot='sprites_winter')),
    ("tree14_f", tree_mulberry, dict(seed=149, h=3.4, spread=1.90, autumn=True, nofruit=True, slot='sprites_autumn')),
    ("tree14_w", tree_mulberry, dict(seed=149, h=3.4, spread=1.90, leafless=True, slot='sprites_winter')),
    ("tree15_f", tree_grape, dict(seed=157, h=1.9, spread=1.75, autumn=True, nofruit=True, slot='sprites_autumn')),
    ("tree15_w", tree_grape, dict(seed=157, h=1.9, spread=1.75, leafless=True, slot='sprites_winter')),
    # ═══ [T1658] 열매만 투명 판 — `_a` 와 같은 줄(같은 빌더·씨앗·인자) · 열매 말고는 숨김. 클라가 그때의 잎 판(초록 · 가을 · 낙엽 전) 위에 얹는다 ═══
    # ★키는 `_r`. 칸은 `over`(종 표 · 줄 순서 = `sprites` 와 같다). 틀은 후처리가 짝 성목판의 아랫변 · 가운뎃줄에 맞춘다.
    ("tree06_r", tree_oak, dict(seed=61, h=4.1, spread=2.15, autumn=True, fruitonly=True, slot='over')),
    ("tree07_r", tree_oak, dict(seed=71, h=3.4, spread=1.85, autumn=True, fruitonly=True, slot='over')),
    ("tree08_r", tree_oak, dict(seed=83, h=4.7, spread=2.45, autumn=True, fruitonly=True, slot='over')),
    ("tree09_r", tree_chestnut, dict(seed=97, h=4.3, spread=1.9, autumn=True, fruitonly=True, slot='over')),
    ("tree10_r", tree_chestnut, dict(seed=101, h=3.6, spread=1.62, autumn=True, fruitonly=True, slot='over')),
    ("tree13_r", tree_hazel, dict(seed=137, h=2.8, spread=1.55, autumn=True, fruitonly=True, slot='over')),
    ("tree15_r", tree_grape, dict(seed=157, h=1.9, spread=1.75, autumn=True, fruitonly=True, slot='over')),
]


# ═══════════════ 수풀 · 풀숲 ═══════════════
def bush_berry(seed, w=1.5, h=1.2, berries=True):
    """딸기 덤불 — 잎 덩어리 3~5 + 붉은 열매(기존 자산 계보 유지)."""
    rng = R(seed)
    nb = 3 + int(rng.r(0, 2.99))
    for i in range(nb):
        th = i * 6.28 / nb + rng.r(-0.4, 0.4)
        rr = w * rng.r(0.10, 0.30)
        r = w * rng.r(0.26, 0.40)
        cen = (math.cos(th) * rr, math.sin(th) * rr, h * rng.r(0.40, 0.62))
        sq = rng.r(0.72, 0.95)
        blob(cen, r * 0.42, M['in_dark'], rng, squash=sq, disp=0.34, sub=2, name="bsh_in")
        leaf_shell(cen, r, int(260 + 150 * rng.f()), 0.062, 0.11, M['bush_leaf'], rng,
                   squash=sq, droop=0.38, rmin=0.18, name="bsh")
    # 밑동 잔가지
    for i in range(3):
        th = rng.r(0, 6.28)
        tube([(0, 0, 0), (math.cos(th) * w * 0.16, math.sin(th) * w * 0.16, h * 0.42)],
             [0.035, 0.02], M['bark_oak'], seg=4, name="bsh_st")
    if berries:
        for i in range(7):
            th = rng.r(0, 6.28); rr = w * rng.r(0.16, 0.36)
            bpy.ops.mesh.primitive_ico_sphere_add(
                subdivisions=1, radius=w * 0.045,
                location=(math.cos(th) * rr, math.sin(th) * rr, h * rng.r(0.42, 0.72)))
            ob = bpy.context.object; ob.data.materials.append(M['berry']); OBJS.append(ob)


def herb_clump(seed, h=0.75, n=16, mat=None, flower=None, fh=None):
    """약초·풀숲 — 잎 다발. flower 주면 꽃대(들꽃)."""
    rng = R(seed)
    mat = mat or M['herb_leaf']
    for i in range(n):
        th = rng.r(0, 6.28)
        blade((rng.r(-0.06, 0.06), rng.r(-0.06, 0.06), 0.0), th,
              h * rng.r(0.55, 1.0), h * rng.r(0.30, 0.72), h * rng.r(0.055, 0.10),
              mat, rng, fold=rng.r(0.22, 0.42), name="hb")
    if flower:
        nf = 9 + int(rng.r(0, 5.99))
        for i in range(nf):
            th = rng.r(0, 6.28)
            hh = (fh or h) * rng.r(0.85, 1.25)
            tipx, tipy = math.cos(th) * hh * 0.16, math.sin(th) * hh * 0.16
            tube(arc_pts((rng.r(-0.05, 0.05), rng.r(-0.05, 0.05), 0.0), (tipx, tipy, hh), hh * 0.18, 5),
                 [0.014, 0.012, 0.010, 0.009, 0.008], M['grass'], seg=4, name="fst")
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=hh * 0.052,
                                                  location=(tipx, tipy, hh))
            ob = bpy.context.object
            ob.scale = (1.35, 1.35, 0.30)
            ob.data.materials.append(M['fl_' + flower]); OBJS.append(ob)


# ═══════════════ 물가 술 — 풀포기 · 갈대 · 부들 ═══════════════
def grass_tuft(seed, h=0.62, n=26, dry=False):
    """풀포기 — 물가 절단선을 가리는 기본 술. ★1패스 실화면 결함: 잎이 두껍고 뻣뻣해
    **용설란(agave) 로제트**처럼 보였다. 얇게·많이·더 휘게 + 안쪽에 짧은 잎을 채워 '포기'로 만든다."""
    rng = R(seed)
    mat = M['grass_dry'] if dry else M['grass']
    for i in range(n):
        th = rng.r(0, 6.28)
        inner = i % 3 == 0                     # 3장에 1장은 짧은 속잎 — 가운데가 뚫려 보이지 않게
        hh = h * (rng.r(0.22, 0.5) if inner else rng.r(0.55, 1.0))
        blade((rng.r(-0.05, 0.05), rng.r(-0.05, 0.05), 0.0), th,
              hh, hh * rng.r(0.55, 1.15), hh * rng.r(0.05, 0.085),
              mat, rng, fold=rng.r(0.14, 0.3), name="gt")


def reed(seed, h=2.0, n=7):
    """갈대(Phragmites) — 곧은 대 + 끝의 이삭. 송국리 저습지 물가의 본체."""
    rng = R(seed)
    for i in range(n):
        th = rng.r(0, 6.28)
        rr = rng.r(0.02, 0.24)
        hh = h * rng.r(0.68, 1.0)
        bx, by = math.cos(th) * rr, math.sin(th) * rr
        tipx = bx + math.cos(th) * hh * rng.r(0.06, 0.20)
        tipy = by + math.sin(th) * hh * rng.r(0.06, 0.20)
        stem = arc_pts((bx, by, 0), (tipx, tipy, hh), hh * 0.14, 6)
        tube(stem, [0.026, 0.023, 0.020, 0.017, 0.014, 0.011], M['reed_stem'], seg=5, name="rd_st")
        # 이삭(원추화서) — ★깃털이다. 통짜 원통으로 굽면 부들 이삭처럼 보인다(1패스 실측 결함).
        #   가는 카드 수십 장을 세로로 길쭉한 껍질에 흩뿌려 성글게 헤어지게 한다.
        pl = V(stem[-1])
        ln = hh * rng.r(0.16, 0.24)
        cen = pl + V((math.cos(th) * ln * 0.28, math.sin(th) * ln * 0.28, ln * 0.55))
        leaf_shell(cen, ln * 0.30, 60, 0.010, ln * 0.55, M['reed_plume'], rng,
                   squash=2.0, droop=0.85, rmin=0.15, tilt=0.35, name="rd_pl")
        # 대 중간의 긴 잎 2장
        for k in range(2):
            s = 0.34 + 0.30 * k
            base = V(stem[int(s * 5)])
            blade(base, th + rng.r(-2.4, 2.4), hh * rng.r(0.18, 0.30), hh * rng.r(0.26, 0.42),
                  0.045, M['reed_leaf'], rng, fold=0.30, name="rd_lf")


def cattail(seed, h=1.7, n=6):
    """부들(Typha) — 칼 모양 긴 잎 + 갈색 원통 이삭."""
    rng = R(seed)
    for i in range(n):
        th = rng.r(0, 6.28)
        bx, by = rng.r(-0.12, 0.12), rng.r(-0.12, 0.12)
        for k in range(3):
            blade((bx, by, 0), th + rng.r(-1.2, 1.2), h * rng.r(0.62, 0.96),
                  h * rng.r(0.12, 0.34), 0.055, M['cat_leaf'], rng, fold=0.34, name="ct_lf")
        if i % 2 == 0:
            hh = h * rng.r(0.88, 1.06)
            stem = arc_pts((bx, by, 0), (bx + rng.r(-0.06, 0.06), by + rng.r(-0.06, 0.06), hh), hh * 0.05, 5)
            tube(stem, [0.022, 0.020, 0.018, 0.017, 0.016], M['reed_stem'], seg=5, name="ct_st")
            sp = V(stem[-1])
            spl = h * rng.r(0.14, 0.20)
            tube([sp - V((0, 0, spl)), sp - V((0, 0, spl * 0.72)), sp - V((0, 0, spl * 0.3)), sp],
                 [0.018, 0.052, 0.052, 0.020], M['cat_spike'], seg=7, name="ct_sp")


# ═══════════════ [T372] 군락 종 넷 — 버섯밭 · 나물 · 벌집 · 야생포도 ═══════════════
# ★★**새 형상은 셋이다. 넷째는 새 부름이 아니다.** 야생포도는 이미 `tree_grape`(머루
#   Vitis coignetiae · 덩굴을 관목 문법으로 짓는 빌더)가 있다 — 같은 종을 두 번 짓지 않는다.
#   `PROP_BUILD` 에서 **작게·가을로** 부를 뿐이다(T156 열매 아이콘이 쓴 그 규약: 같은 부름·자리만 다르다).
#   ⓘ 가을인 것은 멋이 아니라 **출처**다: 머루 결실철은 `server/trees.json` 이 `fs: 2`(가을)로 적는다.
# ★납작한 머리는 `blob()` 으로 짓지 않는다 — `blob` 은 **무작위로 회전**하므로(위 정의) 눌린 축이
#   제멋대로 눕는다. 들꽃 꽃머리가 쓰는 규약(이코스피어 + `ob.scale`, 회전 0)을 그대로 쓴다.
# ★모든 대는 **첫 마디를 수직**으로 둔다 — `tube` 는 첫 점의 고리를 진행 방향에 수직으로 놓으므로,
#   밑동부터 기울이면 고리가 지면 아래로 내려가 `render()` 의 땅속 검사에 걸린다(T129 규약).
def _fiddlehead(base, th, h, rng, mat):
    """고사리 새순(crozier) — 끝이 안으로 도르르 말린 대. **나물의 표식**이다."""
    bx, by = base[0], base[1]
    dx, dy = math.cos(th), math.sin(th)
    reach = h * rng.r(0.10, 0.22)
    tip = (bx + dx * reach, by + dy * reach, h)
    pts = [(bx, by, 0.0), (bx, by, h * 0.28)]
    pts += [tuple(q) for q in arc_pts((bx, by, h * 0.28), tip, h * 0.18, 4)][1:]
    c = h * rng.r(0.10, 0.15)                     # 말린 고리의 반지름
    cx, cy, cz = tip[0] - dx * c, tip[1] - dy * c, tip[2]
    for k in range(1, 6):
        a = k * (4.2 / 5.0)                       # 약 3/4 바퀴 — 안쪽으로 말린다
        pts.append((cx + dx * c * math.cos(a), cy + dy * c * math.cos(a), cz + c * math.sin(a)))
    rad = [h * 0.046, h * 0.044, h * 0.039, h * 0.034, h * 0.030,
           h * 0.027, h * 0.024, h * 0.021, h * 0.018, h * 0.015]
    tube(pts, rad[:len(pts)], mat, seg=5, name="gp_fh")


def greens_patch(seed, h=0.55, n=11, fh=5):
    """나물(산나물 — 고사리 *Pteridium* · 취나물 계열) — **넓은 잎 + 말린 새순**.

    ★`herb_clump`(약초)와 **자리가 겹치지 않게** 문법을 따로 둔다: 약초는 가늘고 곧은 잎 다발이고
      나물은 잎이 **넓고 낮게 퍼지며** 새순이 섞인다. 32px 에서 둘을 가르는 것이 그 둘이다.
    ★색은 잎 띠의 **밝은 끝**을 쓴다 — 봄나물이 묵은 풀보다 연한 것이 그 자체로 표식이다."""
    rng = R(seed)
    for i in range(n):
        th = rng.r(0, 6.28)
        hh = h * rng.r(0.45, 1.0)
        blade((rng.r(-0.07, 0.07), rng.r(-0.07, 0.07), 0.0), th,
              hh, hh * rng.r(0.62, 1.15), hh * rng.r(0.16, 0.26),
              M['greens_leaf'], rng, fold=rng.r(0.10, 0.22), name="gp_lf")
    # ★새순은 **잎보다 높이** 세운다 — 1패스는 잎 높이와 같게 뒀다가 잎 더미에 묻혔다(실측: 안 보였다).
    #   안 보이는 표식은 표식이 아니다. `_fiddlehead` 의 대 굵기도 잎 너비에 맞춰 키운다.
    for i in range(fh):
        th = rng.r(0, 6.28)
        _fiddlehead((rng.r(-0.05, 0.05), rng.r(-0.05, 0.05), 0.0), th,
                    h * rng.r(1.18, 1.52), rng, M['greens_leaf'])


def mushroom_patch(seed, n=6, h=0.30):
    """버섯밭(송이 *Tricholoma matsutake*) — 굵은 자루 + 갈색 갓이 무리진다.

    ★표식은 **자루의 밝기**다. 갓만 늘어놓으면 32px 에서 조약돌 무더기와 안 갈린다 —
      짙은 갓 아래 옅은 자루가 서 있는 것이 버섯의 얼굴이다.
    ★셋에 하나는 **안 벌어진 봉오리**로 둔다. 다 편 갓만 두면 '접시'로 읽힌다."""
    rng = R(seed)
    for i in range(n):
        th = rng.r(0, 6.28)
        rr = rng.r(0.03, 0.36)
        bx, by = math.cos(th) * rr, math.sin(th) * rr
        hh = h * rng.r(0.58, 1.18)
        bud = (i % 3 == 2)
        sr = hh * rng.r(0.17, 0.24)                              # 송이는 자루가 굵다
        lx = math.cos(th) * hh * rng.r(0.02, 0.10)
        ly = math.sin(th) * hh * rng.r(0.02, 0.10)
        tube([(bx, by, 0.0), (bx, by, hh * 0.34),
              (bx + lx * 0.6, by + ly * 0.6, hh * 0.72), (bx + lx, by + ly, hh)],
             [sr * 1.15, sr, sr * 0.92, sr * 0.86], M['mush_stem'], seg=7, name="mp_st")
        cr = hh * (rng.r(0.30, 0.40) if bud else rng.r(0.55, 0.76))
        bpy.ops.mesh.primitive_ico_sphere_add(
            subdivisions=2, radius=cr,
            location=(bx + lx, by + ly, hh + cr * (0.30 if bud else 0.06)))
        ob = bpy.context.object
        ob.name = "mp_cap"
        ob.scale = (1.0, 1.0, 0.88 if bud else 0.42)
        ob.data.materials.append(M['mush_cap'])
        try:                                                     # ★면을 부드럽게 — 1패스는 저폴리 면이 **깎은 돌**로 읽혔다
            ob.data.polygons.foreach_set("use_smooth", [True] * len(ob.data.polygons))
        except Exception:
            pass
        OBJS.append(ob)


def beehive(seed, h=0.80, plates=7):
    """야생 벌집 — 죽은 가지 아래 매달린 **물방울꼴** 밀랍 덩어리. 층이 가로로 쌓인다.

    ★★**1패스는 실패했고 실화면이 잡았다.** 층 넷을 사이를 띄워 쌓았더니 벌집이 아니라
      **돌무더기**로 읽혔다(회색 기둥 위의 접시 셋). 고친 것은 색이 아니라 **실루엣**이다:
      ⓐ 층을 **겹쳐** 한 덩어리로 만들고(사이를 띄우면 조각이 따로 논다),
      ⓑ 반지름을 물방울꼴로 준다 — 위가 넓고 아래로 뾰족하다(그게 매달린 집의 얼굴이다),
      ⓒ 받침 가지를 **집 위로** 올려 매달린 것이 보이게 한다. 1패스는 가지가 집 아래에 있어
        '기둥 위에 얹힌 것'으로 읽혔다.
    ★벌은 안 그린다 — 32px 에서 점 하나는 잡티다. 읽히는 것은 **금갈색 층 실루엣**이다.
    ★끝은 `_grape_bunch` 규약 그대로 **지면 위에서 끊는다**(T129 4패스 — 땅에 안 박힌다)."""
    rng = R(seed)
    th = rng.r(0, 6.28)
    dx, dy = math.cos(th), math.sin(th)
    topz = h * 0.98
    # 받침 — 밑동에서 올라가 집 위에서 옆으로 뻗는 죽은 가지
    tube([(0, 0, 0.0), (0, 0, h * 0.42), (dx * h * 0.10, dy * h * 0.10, h * 0.78),
          (dx * h * 0.20, dy * h * 0.20, topz), (dx * h * 0.46, dy * h * 0.46, topz + h * 0.06)],
         [h * 0.055, h * 0.046, h * 0.038, h * 0.030, h * 0.020], M['bark_oak'], seg=6, name="bh_br")
    cx, cy = dx * h * 0.20, dy * h * 0.20
    L = min(h * 0.72, topz - h * 0.14)                            # 끝이 지면 위에서 멈춘다
    for k in range(plates):
        t = k / (plates - 1.0)
        rr = h * 0.30 * math.sqrt(max(0.05, 1.0 - t * t))         # 물방울꼴 — 위가 넓고 아래가 뾰족
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=rr,
                                              location=(cx, cy, topz - L * t))
        ob = bpy.context.object
        ob.name = "bh_cb"
        ob.scale = (1.0, 1.0, 0.30)                               # 층은 납작하다 — 겹쳐서 가로 줄로 읽힌다
        ob.data.materials.append(M['hive_wax'] if k % 2 == 0 else M['hive_dark'])
        try:
            ob.data.polygons.foreach_set("use_smooth", [True] * len(ob.data.polygons))
        except Exception:
            pass
        OBJS.append(ob)


# ═══════════════ 빌드 표 ═══════════════
# ═══════════════ 막돌 · 이끼바위 [T101 편입 — legacy_mac/rock_render.py] ═══════════════
# ★★씨앗이 결정론이 아니었다: 옛 스크립트는 `random.seed(hash(kind) % 9973 + i*131 + 15500)` 인데
#   파이썬 3 의 **문자열 `hash()` 는 프로세스마다 다르다**(PYTHONHASHSEED). 같은 기계에서 두 번
#   구워도 다른 바위가 나온다 — 배포본 `rock01..06` 은 **재현이 불가능했다**(T101 §0-ⓐ 실측).
#   ⇒ `PYTHONHASHSEED=0` 실측값을 **정수로 못 박는다**. 이제 두 번 구우면 같은 바위다.
_KSEED = {'rock': 8765, 'mossrock': 4720}      # PYTHONHASHSEED=0 으로 잰 옛 씨앗값(위 설명 참조)


def _boulder(mat, size=1.0, squash=None, jitter=0.45, subdiv=2):
    """저폴리 각진 바위 — `legacy_mac/rock_render.py:make_boulder` 본문 **그대로**.
    `random` 호출 **순서까지** 같아야 대조군과 화소가 맞는다(편입 증명 · T101 §1)."""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=subdiv, radius=size)
    o = bpy.context.active_object
    sq = squash or (random.uniform(0.85, 1.25), random.uniform(0.85, 1.25), random.uniform(0.6, 0.9))
    o.scale = sq
    me = o.data
    for v in me.vertices:
        v.co += V((random.uniform(-1, 1), random.uniform(-1, 1), random.uniform(-1, 1))) * size * jitter * random.random()
        if v.co.z < -size * 0.35:
            v.co.z = -size * 0.35                       # 바닥 컷(땅에 앉음)
    bpy.ops.object.shade_flat()
    o.data.materials.append(mat)
    OBJS.append(o)
    return o


def rock(i, moss=False):
    """바위 한 덩이. `i` = 1..6(파일 번호). 옛 JOBS 분기 본문 그대로 — 곁돌 확률까지."""
    kind = 'mossrock' if moss else 'rock'
    random.seed(_KSEED[kind] + i * 131 + 15500)
    if moss:
        m = rock_mat("mossrock%d" % (100 + i), (0.21, 0.20, 0.18), moss=True, seed=100 + i)
        _boulder(m, size=1.0, jitter=0.42)
    else:
        base = (0.22 + random.uniform(-0.03, 0.04),
                0.20 + random.uniform(-0.03, 0.03),
                0.18 + random.uniform(-0.02, 0.03))
        m = rock_mat("rock%d" % i, base, moss=False, seed=i)
        _boulder(m, size=1.0, jitter=0.4 + 0.12 * random.random())
        if random.random() < 0.5:                       # 곁돌
            small = _boulder(m, size=0.38, jitter=0.4)
            small.location = V((random.uniform(0.9, 1.3), random.uniform(-0.6, 0.6), -0.25))


PROP_BUILD = [
    ("bush01", bush_berry, dict(seed=201, w=1.55, h=1.20)),
    ("bush02", bush_berry, dict(seed=211, w=1.30, h=1.00)),
    ("bush03", bush_berry, dict(seed=223, w=1.75, h=1.35)),
    ("bush04", bush_berry, dict(seed=233, w=1.45, h=1.10, berries=False)),
    ("bush05", bush_berry, dict(seed=241, w=1.20, h=0.95)),
    ("bush06", bush_berry, dict(seed=251, w=1.62, h=1.28, berries=False)),
    ("herb01", herb_clump, dict(seed=301, h=0.80, n=17)),
    ("herb02", herb_clump, dict(seed=311, h=0.62, n=14)),
    ("herb03", herb_clump, dict(seed=323, h=0.92, n=20)),
    ("herb04", herb_clump, dict(seed=331, h=0.70, n=15)),
    ("herb05", herb_clump, dict(seed=347, h=0.85, n=18)),
    ("herb06", herb_clump, dict(seed=353, h=0.58, n=13)),
    ("grass01", grass_tuft, dict(seed=401, h=0.52, n=33)),
    ("grass02", grass_tuft, dict(seed=409, h=0.40, n=27)),
    ("grass03", grass_tuft, dict(seed=419, h=0.66, n=38)),
    ("grass04", grass_tuft, dict(seed=431, h=0.46, n=30, dry=True)),
    ("reed01", reed, dict(seed=501, h=2.05, n=7)),
    ("reed02", reed, dict(seed=509, h=1.70, n=5)),
    ("reed03", reed, dict(seed=521, h=2.35, n=9)),
    ("cattail01", cattail, dict(seed=601, h=1.75, n=6)),
    ("cattail02", cattail, dict(seed=613, h=1.40, n=4)),
    ("cattail03", cattail, dict(seed=619, h=2.00, n=7)),
    ("flower01", herb_clump, dict(seed=701, h=0.42, n=11, mat=None, flower='w', fh=0.62)),
    ("flower02", herb_clump, dict(seed=709, h=0.38, n=10, flower='y', fh=0.52)),
    ("flower03", herb_clump, dict(seed=719, h=0.45, n=12, flower='p', fh=0.66)),
    ("flower04", herb_clump, dict(seed=727, h=0.36, n=9, flower='r', fh=0.48)),
    # ★[T372] 군락 종 넷 — 덤불·풀 옆에 선다. 크기는 그 둘의 띠 안(덤불 h 0.95~1.35 · 풀 h 0.58~0.92).
    #   ⓘ `vine01` 은 **새 빌더가 아니다** — 나무층의 머루 빌더를 작게·가을로 부른 것이다(위 절 머리말).
    ("mushroom01", mushroom_patch, dict(seed=801, n=7, h=0.32)),
    ("greens01", greens_patch, dict(seed=811, h=0.58, n=14, fh=4)),
    ("hive01", beehive, dict(seed=821, h=0.80)),
    ("vine01", tree_grape, dict(seed=831, h=1.05, spread=0.85, autumn=False, fruit=True)),
    # ★[T101] 막돌 6 + 이끼바위 6 — 여태 저장소 밖 스크립트가 굽던 것(회부 1). 이제 여기서 굽는다.
    #   광맥 `ore01..06` 은 모델이 아니다 — `scripts/ore-outcrop.py` 가 이 바위에서 PIL 로 파생한다.
    ("rock01", rock, dict(i=1)),
    ("rock02", rock, dict(i=2)),
    ("rock03", rock, dict(i=3)),
    ("rock04", rock, dict(i=4)),
    ("rock05", rock, dict(i=5)),
    ("rock06", rock, dict(i=6)),
    ("mossrock01", rock, dict(i=1, moss=True)),
    ("mossrock02", rock, dict(i=2, moss=True)),
    ("mossrock03", rock, dict(i=3, moss=True)),
    ("mossrock04", rock, dict(i=4, moss=True)),
    ("mossrock05", rock, dict(i=5, moss=True)),
    ("mossrock06", rock, dict(i=6, moss=True)),
]

# ═══════════════ [T129] 종 표 — **굽는 표에서 유도한다** ═══════════════
# ★★§0-ⓐ 실측: **종 배정은 이미 있었다.** `TREE_BUILD` 의 각 줄이 어느 빌더를 부르는지가
#   곧 종이고, 빌더 독스트링엔 학명까지 적혀 있다(소나무 Pinus densiflora …).
#   ⇒ 그러니 종 표를 **새로 지어 적지 않는다** — 굽는 표에서 **뽑는다**. 손으로 적으면
#   그게 두 번째 정본이고, 나무를 하나 더 굽는 날 조용히 갈린다(족보 79).
# ★키 이름: 종 id 는 여기 정하고, **수치(성장·수확)는 T123 랩/서버가 정본**이다.
#   이 파일이 말하는 것은 오직 "어느 그림이 어느 종인가"다.
SPECIES = {
    # 빌더 → (종 id, 한글, 학명)
    'tree_pine':      ('pine',     '소나무',   'Pinus densiflora'),
    'tree_jat':       ('jat',      '잣나무',   'Pinus koraiensis'),
    'tree_oak':       ('oak',      '참나무',   'Quercus'),
    'tree_chestnut':  ('chestnut', '밤나무',   'Castanea crenata'),
    'tree_willow':    ('willow',   '버드나무', 'Salix koreensis'),
    'tree_hazel':     ('hazel',    '개암나무', 'Corylus heterophylla'),
    'tree_mulberry':  ('mulberry', '산뽕나무', 'Morus bombycis'),
    'tree_grape':     ('grape',    '머루',     'Vitis coignetiae'),
}
# 열매가 달리는 종 — 가을 판이 있는 것들. 열매 품목 id 는 **서버가 아직 모른다**(회부).
# ★[T141] 참나무를 더했다 — T135 종 표가 `oak.fruit = acorn · fy 0.6 · 가을` 인데
#   그림 표엔 참나무 가을판이 없었다(T129 는 열매종 넷만 했다).
#   ⚠`hazel` 은 반대 방향으로 어긋나 있다 — 그림엔 개암 열매판이 있는데 T135 표는 `fruit: null`(fy 0) 이다.
#     어느 쪽이 정본인지는 재민+T135 판정이라 **여기서 고치지 않는다**(대조표만 · 보고 §3).
# ★★★[T188] **`fruit_ko` 를 뺐다 — 열매 이름의 정본은 품목 표(`specialty.RESOURCES.ko`) 하나다.**
#   여기 있던 `FRUITING` 은 그 이름 넷을 손으로 옮겨 적은 **사본**이었다(지금은 갈림 0 이지만,
#   두 곳에 있으면 언젠가 갈린다 — 나무 이름이 정확히 그렇게 넷이 갈렸다 · T182).
#   ⓘ 굽기가 `RESOURCES` 에서 **읽어 적는** 길도 있었지만 안 갔다: 그 표의 넷 중 둘이
#     `RESOURCES.chestnut = { ...nuts, ko: '밤' }` 꼴로 **코드가 만든다**. 파이썬 굽기가 그걸 파싱하면
#     값이 아니라 **정본의 모양**을 베끼는 사본이 하나 더 생긴다. 읽는 곳이 하나(하네스 로그 장식)뿐이라
#     **안 싣는 쪽**이 사본 0 이다. 읽는 쪽이 필요하면 `trees.json.fruit` → `RESOURCES.ko` 로 잇는다.
#   ⓘ 곁가지 하나가 같이 닫혔다: `hazel` 은 그림엔 열매판이 있는데 서버는 `fruit: null` 이라
#     이 표만 '개암'이라고 **세계에 없는 열매를 주장**하고 있었다(T129 이래의 어긋남).
#
# 열매판을 가진 종 = **표가 스스로 안다**(`summer`·`autumn` 칸에 그림이 있는 종) — 목록을 안 적는다.


# ★[T169] **표만 보는 지시 키** — 굽기 인자가 아니다. `fn(**BKW(kw))` 로 반드시 걷어내고 부른다.
#   (`slot`: 이 그림이 종 표의 어느 칸에 실리는가. 굽기 문법과 표의 뜻이 갈릴 때만 쓴다.
#    ★[T175] `slot=None` 은 **어느 칸에도 안 싣는다** = 퇴역판. 세계에 없는 나무는 표에 없다.)
TABLE_ONLY = ('slot',)
# ★[T487] **굽기 지시 키** — 빌더 인자가 아니라 굽는 동안의 전역 스위치다(`_bake_flags` 가 켜고 끈다).
#   `nofruit` : 열매를 안 단다(T129 대조군 손잡이 `T129_NOFRUIT` 의 **줄 단위** 판 · 같은 전역).
#   `leafless`: 잎을 렌더에서 숨긴다(`GHOST_LEAF` · 틀과 난수는 그대로).
BAKE_ONLY = ('nofruit', 'leafless', 'fruitonly')   # [T1658] `fruitonly`: 열매만 남긴다(`FRUITONLY`)


def BKW(kw):
    """굽기에 넘길 인자만 남긴다 — 표 전용·굽기 지시를 빌더에 흘리면 `TypeError` 다."""
    return {k: v for k, v in kw.items() if k not in TABLE_ONLY and k not in BAKE_ONLY}


def _bake_flags(kw):
    """[T487] 굽기 지시를 전역 스위치로 옮긴다 — 줄마다 부르고, 지시가 없으면 **종전 값으로 되돌린다**."""
    global NOFRUIT, GHOST_LEAF, FRUITONLY
    NOFRUIT = _NOFRUIT_ENV or bool(kw.get('nofruit'))
    GHOST_LEAF = bool(kw.get('leafless'))
    FRUITONLY = bool(kw.get('fruitonly'))
    _FRUIT_OBJ.clear()


# ═══════════════ [T487] 철 판 — 활엽의 **가을 잎**(`_f` · 열매 없음) · **겨울 빈 가지**(`_w`) ═══════════════
# ★재민 실기 09-28 *"겨울에도 전혀 티가 안 나서 겨울인지 직관적으로 안 느껴진다"* — 나무 잎 0 이 그 이유 중 하나였다.
# ★★새 모델 0 · 새 색 0 — **성목판 그 줄**(빌더·씨앗·인자)을 그대로 한 번 더 굽는다(T481 문법):
#   가을 = 이미 있는 가을 잎 재질(`lf_*_a` · T129/T141 가 지은 그 색)로 **열매만 뺀다**(`nofruit`)
#   겨울 = 잎을 **숨긴다**(`leafless` · 위 `GHOST_LEAF` — 줄기·가지는 여름 판 그 자리 그대로)
# ★종 표는 이 파일의 종 목록(`SPECIES`)에서 온다 — 침엽 둘만 **사철 그대로**다:
#   소나무·잣나무(Pinus)는 상록이라 가을 판도 겨울 판도 없다(표에 그 칸이 안 생긴다 ⇒ 클라가 안 바꾼다).
#   버드나무는 가을 잎 재질이 없다(가을 인자가 빌더에 없다) ⇒ 겨울 판만(가을엔 여름 잎 그대로 · 새 색 = 새 수라 안 짓는다).
# ★대상 줄 = 활엽 종의 **성목판 기본 줄**(표 전용·열매 지시가 없는 줄)만 — 열매판·퇴역판·묘목은 안 건드린다.
#   줄 자체는 `TREE_BUILD` 끝에 **글자로** 적혀 있다(굽는 표가 정본 · `test-props` 가 그 표를 센다) — 여기선 덮음만 잰다.
# ⚠굽기는 새 키만 돈다(`--` 뒤 키 필터) — 기존 나무 PNG·앵커는 한 바이트도 안 바뀐다(후처리도 `--only`).
_T487_EVERGREEN = ('tree_pine', 'tree_jat')
# ★굽기 때마다 잰다 — 철 판 줄이 **활엽 성목판 기본 줄**(표 전용·열매 지시가 없는 줄)을 빠짐없이, 그리고 같은 인자로 덮는가.
#   활엽 종이 늘거나 성목판 인자가 바뀌었는데 철 판을 안 따라 고치면 여기서 멈춘다(겨울에 한 그루만 잎이 남는 일 0).
_T487_ROWS = [r for r in TREE_BUILD if r[0].endswith(('_f', '_w')) and r[2].get('slot') in ('sprites_autumn', 'sprites_winter')]
_t487_want = {}
for _k, _fn, _kw in TREE_BUILD:
    _nm = getattr(_fn, '__name__', '')
    if _nm not in SPECIES or _nm in _T487_EVERGREEN or set(_kw) - {'seed', 'h', 'spread'}:
        continue                                   # 침엽 · 열매판(`autumn`·`summer`·`fruit`) · 퇴역판(`slot`) · 묘목은 성목 기본 줄이 아니다
    if 'autumn' in _fn.__code__.co_varnames[:_fn.__code__.co_argcount]:
        _t487_want[_k + '_f'] = (_fn, dict(_kw, autumn=True, nofruit=True, slot='sprites_autumn'))
    _t487_want[_k + '_w'] = (_fn, dict(_kw, leafless=True, slot='sprites_winter'))
_t487_have = {k: (fn, kw) for k, fn, kw in _T487_ROWS}
if _t487_have != _t487_want:
    raise SystemExit('[nat] ★T487 철 판 줄이 활엽 성목판과 어긋난다: '
                     + str(sorted(set(_t487_want) ^ set(_t487_have)) or [k for k in _t487_want if _t487_want[k] != _t487_have.get(k)]))


# ═══════════════ [T472] 군락 품목 아이콘 셋 — **세계 소품과 같은 부름** ═══════════════
# ★★새 형상 0 · 새 수 0 · 새 재질 0. 이 품목 셋의 그림은 그것이 **나는 자리의 소품 그 모델**이다 —
#   `PROP_BUILD` 의 그 줄(빌더 · 인자)을 **그대로** 불러 아이콘 프리셋으로 한 번 더 굽는다
#   ("물건 하나 = 모델 하나 = 렌더 둘" · 재민 확정 09-03). 인자는 여기 옮겨 적지 않는다 — 표에서 찾는다.
# ★품목 ← 소품 짝은 서버 `server/chunk.js GROVE_KINDS` 의 `item`·`sprite` 두 칸 그대로다
#   (mushroom_patch → mushroom · greens_patch → vegetable · beehive → honey).
#   머루(`wild_vine → grape`)는 넣지 않는다 — T156 `ic_grape` 가 이미 그 열매(`_grape_bunch`)를 굽는다.
# ⓘ 꿀(`honey`)의 그림은 벌집 **덩어리 그대로**다 — 서버 `HONEY_Y` 앵커가 적는 채취가 "takes the entire comb" 다.
# ⚠굽기 경로는 `NAT_ICONS=1` 갈래 하나뿐이다 — 나무·소품 굽기(`TREE_BUILD`·`PROP_BUILD`)는 한 줄도 안 지난다.
_T472_GROVE_ICONS = (('mushroom', 'mushroom01'), ('vegetable', 'greens01'), ('honey', 'hive01'))
_PROP_ROW = {k: (fn, kw) for k, fn, kw in PROP_BUILD}
for _item, _spr in _T472_GROVE_ICONS:
    _fn, _kw = _PROP_ROW[_spr]
    ICON_BUILD.append((_item, (lambda f=_fn, kw=_kw: f(**BKW(kw)))))


# ═══════════════ [T481] 특산 갈래 대표 그림 둘 — **세계 소품 그 줄**을 아이콘 프리셋으로 ═══════════════
# ★★새 형상 0 · 새 수 0 · 새 재질 0 — 위 T472 셋과 **같은 부름**이다(`TREE_BUILD`·`PROP_BUILD` 의 그 줄 그대로).
#   임산물(`forest`) = 소나무 성목 `tree01` — 임산(林産)의 자리는 숲이고, 소나무는 목재 수율의 기준 종이다
#                      (`server/trees.json` "소나무=1.00 상대 재적") · `TREE_BUILD` 첫 줄.
#   향신료(`spice`)  = 약초 풀 `herb01` — 세계의 `herb` 자원이 그리는 소품(21 중 채취 16 = '야생 식물 채집') · 그 무리 첫 줄.
# ★이 그림은 **품목이 아니다**(키 `grp_<갈래>`) — 제 그림 없는 특산 품목이 `icons.lock.json` `_갈래` 로 빌려 쓴다
#   (라벨은 제 이름 · 클라 `43-i-icon.js` 한 줄). 대표를 바꾸려면 아래 짝 하나만 고쳐 다시 굽는다.
# ⚠굽기 경로는 `NAT_ICONS=1` 갈래 하나뿐이다 — 세계 나무·소품 굽기는 한 줄도 안 지난다(배포 스프라이트 무변).
_T481_GROUP_ICONS = (('grp_forest', 'tree01'), ('grp_spice', 'herb01'))
_WORLD_ROW = {k: (fn, kw) for k, fn, kw in list(TREE_BUILD) + list(PROP_BUILD)}
for _key, _row in _T481_GROUP_ICONS:
    _fn, _kw = _WORLD_ROW[_row]
    ICON_BUILD.append((_key, (lambda f=_fn, kw=_kw: f(**BKW(kw)))))


# ★★[T1653] 잎 날짜(단풍 · 낙엽) — **사람이 적는 칸**이고 값은 `설계/고증_단풍낙엽.md` 가 정본이다(줄 번호는 `LEAF_DATES_SRC`).
#   칸 셋: 물듦 시작(첫 그루가 물드는 달-일) · 길이(그 날부터 나무마다 어긋나 물드는 일수) · 낙엽(다 진 달-일). 값이 있는 종 = 근거가 있는 종뿐(참나무).
#   없는 종은 `LEAF_DATES_DEFAULT`(종 공통 — 산 단위 평년)를 쓴다 — 미확인 종에 수를 지어 넣지 않는다.
LEAF_DATES_DEFAULT = {'start': '10-15', 'len': 13, 'fall': '11-15'}
LEAF_DATES = {'oak': {'start': '10-21', 'len': 20, 'fall': '11-15'}}
LEAF_DATES_SRC = ('종 공통: 고증 §2 "한 줄"(북한산 평년 시작 10/15 · 80 % 10/28 → 길이 13일 · 광릉 낙엽 11월 중순) · §2 근거 1. '
                  '참나무: §1 표 oak 줄(전국 50 % 10/31 → 시작 10/21 · 길이 20) · §2 근거 2(홍릉 참나무 20일 안팎) · 낙엽 광릉 11월 중순.')


def build_species_table():
    """`TREE_BUILD` 를 훑어 종 표를 만든다 — 사람이 적는 칸은 위 `SPECIES` 뿐이다."""
    out = {}
    retired = []
    for key, fn, kw in TREE_BUILD:
        nm = getattr(fn, '__name__', '')
        if nm == 'sapling':
            sid = kw.get('species')
            out.setdefault(sid, {})['sapling'] = key
            continue
        if nm == 'tree_stump':
            continue                                  # 그루터기는 종을 안 묻는다(공통 하나)
        if nm not in SPECIES:
            continue
        sid, ko, latin = SPECIES[nm]
        e = out.setdefault(sid, {})
        e['ko'] = ko; e['latin'] = latin
        # ★[T169] 칸은 셋이다: 성목(`sprites`) · 열매판 둘(`summer`·`autumn`).
        #   `slot` 지시가 있으면 그것이 먼저다 — 굽기 문법(`_a` = 가을 잎)과 표의 뜻(열매철)이
        #   갈리는 종이 있기 때문이다(산뽕: 가을 잎 판은 있으나 **가을엔 열매가 없다**).
        # ★★[T175] `slot=None` 이면 **어느 칸에도 안 싣는다**(퇴역판). `kw.get` 이 아니라
        #   `'slot' in kw` 로 가른다 — `None` 과 "지시 없음"은 다른 말이기 때문이다.
        slot = kw['slot'] if 'slot' in kw else ('summer' if kw.get('summer') else
                                                'autumn' if kw.get('autumn') else 'sprites')
        if slot:
            e.setdefault(slot, []).append(key)
        else:
            retired.append(key)                       # 퇴역판 — 칸엔 없지만 **이름은 남긴다**
    # ★[T188] 열매종 판정은 **표가 스스로** 한다: 열매판 칸에 그림이 있는 종.
    #   그 종만 두 칸을 다 적는다 — 빈 칸도 적는다. `autumn: []` 은 정보다:
    #   "이 종은 가을에 열매가 없다"를 표가 **말해야** 클라가 헤매지 않는다(T148-B · T169).
    for sid, e in out.items():
        if any(e.get(k) for k in ('summer', 'autumn')):
            for k in ('summer', 'autumn'):
                e.setdefault(k, [])
        for k in ('sprites', 'sprites_autumn', 'sprites_winter', 'summer', 'autumn', 'over'):
            if k in e: e[k] = sorted(e[k])
    # ★칸 순서를 못 박는다 — 굽는 순서가 바뀌어도 파일이 안 흔들린다(diff 가 뜻을 갖는다).
    # ★[T487] 철 판 두 칸은 `sprites` 바로 뒤 — 그 칸과 **줄 순서가 같다**(같은 자리 해시 = 같은 그루).
    _ORDER = ('ko', 'latin', 'sprites', 'sprites_autumn', 'sprites_winter', 'summer', 'autumn', 'over', 'sapling', 'leaf')   # [T1658] `over` = 열매만 투명 판
    for sid, e in list(out.items()):
        if sid in LEAF_DATES: e['leaf'] = dict(LEAF_DATES[sid])   # [T1653]
        out[sid] = {k: e[k] for k in _ORDER if k in e}
    return {
        '_뜻': '어느 그림이 어느 나무 종인가. **수치(성장·수확·벌목)는 서버/랩이 정본**이고 여기 없다.',
        '_유도': 'scripts/nature_render.py TREE_BUILD 에서 뽑는다 — 손으로 적지 마라(다시 구우면 덮인다).',
        '_그루터기': 'stump01 — 종 공통 하나. 벤 자리는 종을 안 묻는다.',
        '_단계': '성목(sprites) · 철 판(sprites_autumn·sprites_winter) · 열매판(summer·autumn) · 묘목(sapling) · 그루터기(공통).',
        '_철판': ('[T487] 성목판과 **같은 나무**의 철 모습이다 — `sprites_autumn` = 가을 잎(열매 없음 · `_f`) · '
                  '`sprites_winter` = 잎 없는 가지(`_w`). 줄 순서가 `sprites` 와 같다(i 번째가 같은 그루). '
                  '칸이 없는 종은 사철 그대로다(소나무·잣나무 = 상록 침엽 · 버드나무 가을 = 가을 잎 재질 없음). '
                  '열매가 달린 날은 열매판이 먼저다. [T1629] 클라는 손잡이 `T1629_LEAF_SEASON`(켬 기본 · welcome `uiCfg.leafSeason`)이 켜져 있으면 '
                  '달력에서 이 칸을 읽고(철 경계 앞 며칠에 걸쳐 나무 자리 차례로 넘어간다) · 끄면(`=0`) 종전대로 `T487_SNOW` 가 켜졌을 때(서버가 적설 칸을 보낼 때)만 읽는다.'),
        '_잎날': ('[T1653] 잎 날짜 — 물듦 시작(`start` 달-일) · 길이(`len` 일 · 나무마다 어긋나는 폭) · 낙엽 다 짐(`fall`). 종 칸 `leaf` 가 있으면 그것, 없으면 `_잎날_공통`. '
                '값의 출처: ' + LEAF_DATES_SRC + ' 클라는 서버 welcome `uiCfg.leafSeason.dates` 가 켜져 있을 때만 읽는다(끔 = T1629 종전 날짜).'),
        '_잎날_공통': dict(LEAF_DATES_DEFAULT),
        '_퇴역': sorted(retired),
        '_퇴역_뜻': ('구웠으나 **어느 칸에도 안 실리는** 그림이다 — 세계에 없으니 아무도 못 부른다. '
                     '파일과 잠금표에는 남는다(다시 굽지 않으려고). 배포 앵커에서도 빠진다 — '
                     '`nature-postprocess.py` 가 이 목록을 보고 지운다(손편집 0). '
                     '`tree14_a`: 가을 잎에 오디가 달린 판인데 산뽕은 가을에 열매가 없다(T175).'),
        '_철': ('열매판은 **철 이름 칸**이다 — 어느 칸을 그릴지는 서버 종 표의 `fs`(결실철: 1 여름 · 2 가을)가 정본이다. '
                '빈 칸(`[]`)은 "그 철엔 열매가 없다"는 뜻이다(산뽕 `autumn: []` — 오디는 초여름에 익는다). '
                '키의 `_a`/`_s` 접미는 **굽기 문법**(가을 잎/여름 잎)이지 철 판정이 아니다 — 판정은 이 칸 이름으로 한다.'),
        'species': dict(sorted(out.items())),
    }


# ═══════════════ 굽기 ═══════════════
# ★[T101] `__main__` 가드 — 대조 하네스가 **빌더만** 꺼내 쓸 수 있어야 한다(편입 증명).
if __name__ == '__main__':
 # ★[T156] 아이콘 갈래 — `NAT_ICONS=1` 이면 **아이콘만**(열매 넷 · [T472] 군락 품목 셋 · [T481] 갈래 대표 둘) 굽고 끝낸다.
 #   나무·소품 굽기 경로는 한 줄도 안 지난다(배포본 무변의 근거).
 if os.environ.get('NAT_ICONS') == '1':
  os.makedirs(ICON_OUT, exist_ok=True)
  for key, fn in ICON_BUILD:
      if ONLY and key not in ONLY: continue
      fn()
      rc.bake_transforms()                      # ⚠squash_z 는 안 먹인다 — 아이콘 프리셋은 압축이 없다
      size = rc.render_icon_pass(OBJS, os.path.join(ICON_OUT, key + ".png"))
      print(f"[nat-icon] {key}: {rc.RES_ICON}^2 (size={size:.3f}m)")
      cleanup()
  print("[nat-icon] DONE ->", ICON_OUT)
  sys.exit(0)

 if True:
  anchors = {}
  apath = os.path.join(OUTDIR, "nature_raw_anchors.json")
  if os.path.exists(apath):
      try: anchors = json.load(open(apath))
      except Exception: anchors = {}

  for key, fn, kw in TREE_BUILD:
      if ONLY and key not in ONLY: continue
      _bake_flags(kw)                            # ★[T487] 줄 지시(`nofruit`·`leafless`) — 없으면 종전 값
      fn(**BKW(kw))
      anchors[key] = render(key, ss=4, margin=8)
      anchors[key]["kind"] = "tree"
      cleanup()
  _bake_flags({})                                # 소품 굽기는 지시 없이(종전 그대로)

  for key, fn, kw in PROP_BUILD:
      if ONLY and key not in ONLY: continue
      fn(**BKW(kw))
      anchors[key] = render(key, ss=3, margin=5)
      anchors[key]["kind"] = "prop"
      cleanup()

  json.dump(anchors, open(apath, "w"), indent=1)
  # ★[T129] 종 표 — 굽는 표에서 유도해 배포 자리에 바로 쓴다(스테이징을 안 거친다:
  #   그림이 아니라 **표**라 크롭할 것이 없다).
  _sp = os.path.join(HERE, "..", "public", "assets", "trees", "tree_species.json")
  json.dump(build_species_table(), open(_sp, "w", encoding="utf-8"),
            ensure_ascii=False, indent=1, sort_keys=False)
  print("[nat] 종 표 ->", os.path.normpath(_sp))
  print("[nat] DONE ->", OUTDIR, len(anchors), "keys")
