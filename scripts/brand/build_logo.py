#!/usr/bin/env python3
"""Sinh bộ logo TuanDepTrai.io.vn vào public/brand từ file gốc trong scripts/brand/source.

File gốc do AI thiết kế (huy hiệu "TD" + chữ thư pháp). Script này:
  - bỏ chữ D trong huy hiệu, phóng to và canh giữa chữ T;
  - thêm lửa: ngọn lửa liếm sau huy hiệu, lửa bốc lên từ đầu chữ, tàn lửa bay;
  - sinh 4 bản ngang (động/tĩnh × nền tối/sáng) + logo-mark.svg và PNG favicon.

Chạy lại sau mỗi lần chỉnh:  python3 scripts/brand/build_logo.py
Cần rsvg-convert (brew install librsvg) để xuất PNG.
"""

import random
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "scripts/brand/source"
OUT = ROOT / "public/brand"

# Khung bản ngang: nới thêm phía trên cho ngọn lửa (gốc là 0 0 556 100).
# Đổi ở đây thì đổi cả W/H trong components/brand-logo.tsx.
TOP = 30
VIEW_W, VIEW_H = 556, 100 + TOP

# ---------------------------------------------------------------- huy hiệu T

# Khung bao chữ T trong toạ độ huy hiệu 128×128 (lấy từ điểm điều khiển path)
T_BOX = (14.35, 45.36, 86.68, 88.94)
T_CENTER = (63, 60)  # tâm mới trong huy hiệu (vừa tránh sao xanh và vạch xanh)
T_SCALE = 1.18


def crest_only_t(svg: str) -> str:
    """Xoá path chữ D, gói 2 path chữ T (viền tối + thân) vào nhóm phóng to giữa huy hiệu."""
    svg, n = re.subn(r'\s*<path d="[^"]*" fill="url\(#td-d-grad[^"]*\)"[^>]*/>', "", svg)
    assert n == 1, "không tìm thấy path chữ D"
    m = re.search(
        r'(\s*)(<path d="[^"]*" fill="none" stroke="#0A0E27" stroke-width="7.5"[^>]*/>'
        r'\s*<path d="[^"]*" fill="url\(#td-t-grad[^"]*\)"[^>]*/>)',
        svg,
    )
    assert m, "không tìm thấy path chữ T"
    x0, y0, x1, y1 = T_BOX
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    tf = f"translate({T_CENTER[0]} {T_CENTER[1]}) scale({T_SCALE}) translate({-cx:.2f} {-cy:.2f})"
    ind = m.group(1)
    return svg[: m.start()] + f'{ind}<g transform="{tf}">{ind}  {m.group(2)}{ind}</g>' + svg[m.end() :]


# ---------------------------------------------------------------- lửa

# Huy hiệu trong bản ngang: translate(8,8) scale(0.65625) → x 12..88, đỉnh y ≈ 15
CREST_X0, CREST_X1, CREST_TOP = 12, 88, 15

FIRE_DEFS = """
    <!-- Lửa: đỉnh đỏ thẫm mờ dần, giữa cam, gốc vàng nhạt -->
    <linearGradient id="fire-grad" x1="0" y1="{top}" x2="0" y2="82" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#7F1D1D" stop-opacity="0"/>
      <stop offset="14%" stop-color="#B91C1C" stop-opacity="0.75"/>
      <stop offset="34%" stop-color="#EA580C"/>
      <stop offset="56%" stop-color="#F59E0B"/>
      <stop offset="78%" stop-color="#FCD34D"/>
      <stop offset="100%" stop-color="#FFF7D6"/>
    </linearGradient>
    <linearGradient id="fire-core" x1="0" y1="{top}" x2="0" y2="60" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#FDBA74" stop-opacity="0"/>
      <stop offset="40%" stop-color="#FDE68A" stop-opacity="0.85"/>
      <stop offset="100%" stop-color="#FFFBEB"/>
    </linearGradient>
    <radialGradient id="ember-grad">
      <stop offset="0%" stop-color="#FFF7D6"/>
      <stop offset="45%" stop-color="#FDBA74"/>
      <stop offset="100%" stop-color="#EA580C" stop-opacity="0"/>
    </radialGradient>
    <!-- Mép lửa uốn lượn: nhiễu fractal đẩy lệch điểm ảnh -->
    <filter id="fx-crest" x="-30%" y="-40%" width="160%" height="160%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.045 0.09" numOctaves="3" seed="11" result="n">{anim_crest}
      </feTurbulence>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="9" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="0.5"/>
    </filter>
    <filter id="fx-wflame" x="-10%" y="-40%" width="120%" height="160%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.06 0.12" numOctaves="2" seed="4" result="n">{anim_word}
      </feTurbulence>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="6" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="0.35"/>
    </filter>
    <!-- Quầng lửa ôm sát chữ -->
    <filter id="fx-glow" x="-5%" y="-30%" width="110%" height="160%">
      <feMorphology in="SourceGraphic" operator="dilate" radius="1.2" result="d"/>
      <feGaussianBlur in="d" stdDeviation="2.6"/>
    </filter>"""

ANIM_CREST = """
        <animate attributeName="baseFrequency" dur="2.6s" values="0.045 0.09;0.05 0.13;0.042 0.1;0.045 0.09" repeatCount="indefinite"/>"""
ANIM_WORD = """
        <animate attributeName="baseFrequency" dur="2.2s" values="0.06 0.12;0.07 0.17;0.055 0.13;0.06 0.12" repeatCount="indefinite"/>"""

FIRE_CSS = """
    /* ---- Lửa ---- */
    @keyframes td-flame-a {
      0%, 100% { transform: scale(1, 1) skewX(0deg); }
      22% { transform: scale(0.9, 1.14) skewX(-5deg); }
      48% { transform: scale(1.06, 0.88) skewX(4deg); }
      74% { transform: scale(0.95, 1.07) skewX(-2deg); }
    }
    @keyframes td-flame-b {
      0%, 100% { transform: scale(1, 1) skewX(0deg); }
      30% { transform: scale(1.05, 0.9) skewX(5deg); }
      60% { transform: scale(0.9, 1.16) skewX(-4deg); }
    }
    @keyframes td-ember {
      0% { transform: translate(0, 0) scale(1); opacity: 0; }
      12% { opacity: 1; }
      100% { transform: translate(var(--dx, 4px), -34px) scale(0.3); opacity: 0; }
    }
    @keyframes td-fire-glow {
      0%, 100% { opacity: 0.85; }
      35% { opacity: 1; }
      55% { opacity: 0.7; }
      80% { opacity: 0.95; }
    }
    .flame {
      transform-box: fill-box;
      transform-origin: 50% 100%;
      animation: td-flame-a 1.15s ease-in-out infinite;
    }
    .flame.b { animation-name: td-flame-b; }
    .ember {
      transform-box: fill-box;
      transform-origin: center;
      animation: td-ember 2.4s ease-out infinite;
      opacity: 0;
    }
    .word-fire { animation: td-fire-glow 1.7s ease-in-out infinite; }
    @media (prefers-reduced-motion: reduce) {
      .flame, .word-fire { animation: none !important; }
      .ember { animation: none !important; opacity: 0.8; }
    }"""


def flame_path(x: float, base: float, w: float, h: float, lean: float) -> str:
    """Một lưỡi lửa: gốc tròn rộng w tại (x, base), đỉnh nhọn cong lệch theo lean."""
    tip_x, tip_y = x + lean * w, base - h
    l, r = x - w / 2, x + w / 2
    return (
        f"M{l:.1f} {base:.1f}"
        f" C{l - w * 0.08:.1f} {base - h * 0.42:.1f} {x - w * 0.25 + lean * w * 0.4:.1f} {base - h * 0.62:.1f}"
        f" {tip_x - w * 0.06:.1f} {tip_y + h * 0.1:.1f}"
        f" Q{tip_x:.1f} {tip_y:.1f} {tip_x + w * 0.02:.1f} {tip_y - h * 0.02:.1f}"
        f" C{x + w * 0.3 + lean * w * 0.5:.1f} {base - h * 0.55:.1f} {r + w * 0.12:.1f} {base - h * 0.4:.1f}"
        f" {r:.1f} {base:.1f}"
        f" Q{x:.1f} {base + w * 0.35:.1f} {l:.1f} {base:.1f}Z"
    )


def crest_fire(animated: bool) -> str:
    """Ngọn lửa phía sau huy hiệu: lớp ngoài cam-đỏ, lớp lõi vàng sáng."""
    rnd = random.Random(7)
    # (x, gốc y, rộng, cao, nghiêng) — cao nhất ở giữa, hai mép nghiêng ra ngoài
    outer = [
        (12, 46, 15, 34, -0.35),
        (21, 34, 17, 40, -0.2),
        (32, 30, 18, 46, -0.1),
        (43, 28, 18, 52, 0.05),
        (54, 28, 19, 50, -0.05),
        (65, 30, 18, 46, 0.12),
        (76, 34, 16, 41, 0.2),
        (87, 46, 14, 33, 0.35),
    ]
    # Lớp sau cùng: lưỡi lửa đỏ cao, mờ — tạo chiều sâu
    back = [
        (17, 40, 14, 44, -0.45),
        (37, 30, 16, 60, -0.25),
        (50, 28, 15, 66, 0.15),
        (63, 30, 16, 58, 0.3),
        (83, 40, 13, 42, 0.45),
    ]
    core = [
        (27, 30, 10, 28, -0.1),
        (40, 28, 11, 34, 0.05),
        (52, 28, 11, 33, -0.05),
        (64, 30, 10, 29, 0.1),
        (75, 33, 9, 23, 0.18),
    ]

    def tongues(spec, fill, cls_extra=""):
        out = []
        for i, (x, b, w, h, lean) in enumerate(spec):
            cls = "flame" + (" b" if i % 2 else "") + cls_extra
            style = ""
            if animated:
                style = f' style="animation-duration:{rnd.uniform(0.9, 1.5):.2f}s;animation-delay:-{rnd.uniform(0, 1.2):.2f}s"'
            out.append(
                f'      <path class="{cls}" d="{flame_path(x, b, w, h, lean)}" fill="{fill}"{style}/>'
            )
        return "\n".join(out)

    return f"""
  <!-- Lửa sau huy hiệu -->
  <g filter="url(#fx-crest)">
    <g opacity="0.6">
{tongues(back, "url(#fire-grad)")}
    </g>
{tongues(outer, "url(#fire-grad)")}
{tongues(core, "url(#fire-core)")}
  </g>"""


def top_profile(letters: list[str], step: float = 3.0) -> dict[int, float]:
    """Đỉnh chữ theo từng cột x (bước step): y nhỏ nhất của các điểm trên đường viền."""
    prof: dict[int, float] = {}
    for d in letters:
        nums = list(map(float, re.findall(r"-?\d+\.?\d*", d)))
        for x, y in zip(nums[0::2], nums[1::2]):
            k = int(x // step)
            prof[k] = min(prof.get(k, 999.0), y)
    return prof


def word_fire(letters: list[str], animated: bool) -> str:
    """Lưỡi lửa mọc từ đầu chữ (gốc giấu sau nét chữ) + quầng lửa ôm chữ."""
    rnd = random.Random(5)
    step = 3.0
    prof = top_profile(letters, step)

    def top_at(x: float) -> float:
        k = int(x // step)
        ys = [prof[j] for j in (k - 1, k, k + 1) if j in prof]
        return min(ys) if ys else 999.0

    outer, core = [], []
    x = 116.0
    while x < 462:
        t = top_at(x)
        if t < 80 and rnd.random() > 0.18:
            capital = t < 36
            h = rnd.uniform(13, 21) + (9 if capital else 0)
            w = rnd.uniform(7, 11) + (2 if capital else 0)
            lean = rnd.uniform(-0.35, 0.35)
            outer.append((x, t + 6, w, h, lean))
            if rnd.random() < 0.6:
                core.append((x + rnd.uniform(-1.5, 1.5), t + 6, w * 0.55, h * 0.6, lean * 0.6))
        x += rnd.uniform(7, 11)

    def tongues(spec, fill):
        out = []
        for i, (fx, b, w, h, lean) in enumerate(spec):
            cls = "flame" + (" b" if i % 2 else "")
            style = ""
            if animated:
                style = f' style="animation-duration:{rnd.uniform(0.8, 1.4):.2f}s;animation-delay:-{rnd.uniform(0, 1.2):.2f}s"'
            out.append(f'      <path class="{cls}" d="{flame_path(fx, b, w, h, lean)}" fill="{fill}"{style}/>')
        return "\n".join(out)

    if animated:
        glow_letters = "\n".join(
            f'      <g class="letter-anim l-{i}"><path d="{d}"/></g>' for i, d in enumerate(letters)
        )
    else:
        glow_letters = "\n".join(f'      <path d="{d}"/>' for d in letters)

    return f"""
  <!-- Lửa bốc từ chữ -->
  <g filter="url(#fx-wflame)">
{tongues(outer, "url(#fire-grad)")}
{tongues(core, "url(#fire-core)")}
  </g>
  <g class="word-fire" filter="url(#fx-glow)" fill="#F97316" stroke="#F97316" stroke-width="1" opacity="0.75">
{glow_letters}
  </g>"""


def embers(animated: bool) -> str:
    rnd = random.Random(21)
    spots = [(20, 6), (38, -2), (58, 0), (78, 8)]  # trên huy hiệu
    spots += [(rnd.uniform(130, 460), rnd.uniform(14, 40)) for _ in range(9)]  # trên chữ
    out = []
    for i, (x, y) in enumerate(spots):
        r = rnd.uniform(0.9, 1.8)
        if animated:
            dx = rnd.uniform(-7, 7)
            style = (
                f' style="--dx:{dx:.1f}px;animation-duration:{rnd.uniform(1.8, 3.2):.2f}s;'
                f'animation-delay:-{rnd.uniform(0, 3):.2f}s"'
            )
        else:
            if i % 3:  # bản tĩnh chỉ giữ vài đốm
                continue
            style = ' opacity="0.8"'
        out.append(f'    <circle class="ember" cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="url(#ember-grad)"{style}/>')
    return "\n  <!-- Tàn lửa -->\n  <g>\n" + "\n".join(out) + "\n  </g>"


# ---------------------------------------------------------------- ghép file

def letter_paths(animated_src: str) -> list[str]:
    """d của 11 chữ (lấy path thân chữ, không lấy bóng) từ file gốc bản động."""
    groups = re.findall(r'<g class="letter-anim[^"]*">(.*?)</g>', animated_src, re.S)
    return [re.findall(r'\bd="([^"]*)"', g)[1] for g in groups]


def group_end(svg: str, start: int) -> int:
    """Vị trí ngay sau thẻ </g> đóng nhóm <g> mở tại start (tính cả nhóm lồng nhau)."""
    depth = 0
    for m in re.finditer(r"<g\b[^>]*?(/?)>|</g>", svg[start:]):
        if m.group(0) == "</g>":
            depth -= 1
            if depth == 0:
                return start + m.end()
        elif not m.group(1):
            depth += 1
    raise ValueError("nhóm <g> không đóng")


def add_fire(svg: str, letters: list[str], animated: bool) -> str:
    svg = svg.replace(
        'viewBox="0 0 556 100" width="556" height="100"',
        f'viewBox="0 {-TOP} {VIEW_W} {VIEW_H}" width="{VIEW_W}" height="{VIEW_H}"',
    )
    assert f'height="{VIEW_H}"' in svg

    defs = FIRE_DEFS.format(
        top=-TOP,
        anim_crest=ANIM_CREST if animated else "",
        anim_word=ANIM_WORD if animated else "",
    )
    i = svg.index("</defs>")
    svg = svg[:i] + defs.lstrip("\n") + "\n  " + svg[i:]

    # Lửa huy hiệu ngay trước nhóm huy hiệu, lửa chữ ngay sau nhóm huy hiệu (trước chữ)
    crest_start = svg.index('<g class="crest-group"' if animated else '<g transform="translate(8, 8)')
    svg = svg[:crest_start] + crest_fire(animated).strip() + "\n  " + svg[crest_start:]
    crest_start = svg.index('<g class="crest-group"' if animated else '<g transform="translate(8, 8)')
    crest_end = group_end(svg, crest_start)
    svg = svg[:crest_end] + word_fire(letters, animated) + svg[crest_end:]

    i = svg.rindex("</svg>")
    svg = svg[:i] + embers(animated).lstrip("\n") + "\n" + svg[i:]

    if animated:
        svg = svg.replace("  </style>", FIRE_CSS.lstrip("\n") + "\n  </style>", 1)
        # Huy hiệu toả sáng màu lửa thay vì xanh
        svg = svg.replace("rgba(0,128,255,0)", "rgba(255,120,20,0)").replace(
            "rgba(0,128,255,0.55)", "rgba(255,120,20,0.6)"
        )
    return svg


def to_light(svg: str) -> str:
    """Bản động nền sáng: chữ xanh đen như logo-horizontal-light.svg gốc."""
    svg = svg.replace("-dark", "-light")
    svg = svg.replace(
        """<stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="65%" stop-color="#F5F7FF"/>
      <stop offset="100%" stop-color="#C8E0FF"/>""",
        """<stop offset="0%" stop-color="#0F1635"/>
      <stop offset="100%" stop-color="#0A0E27"/>""",
    )
    svg = svg.replace(
        'transform="translate(2.2, 2.6)" fill="#0080FF" stroke="#0080FF"',
        'transform="translate(2.2, 2.6)" fill="#0066CC" stroke="#0066CC"',
    )
    svg = svg.replace('stroke="#F5F7FF" stroke-width="1.15"', 'stroke="#0A0E27" stroke-width="1.15"')
    svg = svg.replace(
        'fill="#0F1635" stroke="#1E2650" stroke-width="1.5"', 'fill="#0A0E27" stroke="#0080FF" stroke-width="1.5"'
    )
    svg = svg.replace('stop-color="#FFFFFF" stop-opacity', 'stop-color="#38BDF8" stop-opacity')
    # Quầng lửa quanh chữ tối trên nền sáng dễ bị bẩn — làm nhạt bớt
    svg = svg.replace('stroke-width="1" opacity="0.75"', 'stroke-width="1" opacity="0.4"')
    return svg


def main() -> None:
    read = lambda name: (SRC / name).read_text()
    animated_src = read("logo-animated.svg")
    letters = letter_paths(animated_src)
    assert len(letters) == 11

    animated = add_fire(crest_only_t(animated_src), letters, animated=True)
    files = {
        "logo-animated.svg": animated,
        "logo-animated-light.svg": to_light(animated),
        "logo-horizontal-dark.svg": add_fire(crest_only_t(read("logo-horizontal-dark.svg")), letters, False),
        "logo-horizontal-light.svg": add_fire(crest_only_t(read("logo-horizontal-light.svg")), letters, False).replace(
            'stroke-width="1" opacity="0.75"', 'stroke-width="1" opacity="0.4"'
        ),
        "logo-mark.svg": crest_only_t(read("logo-mark.svg")),
    }
    for name, text in files.items():
        (OUT / name).write_text(text)
        print("ghi", name)

    for size in (512, 192, 180, 32, 16):
        png = OUT / f"logo-mark-{size}.png"
        subprocess.run(
            ["rsvg-convert", "-w", str(size), "-h", str(size), str(OUT / "logo-mark.svg"), "-o", str(png)], check=True
        )
        print("ghi", png.name)


if __name__ == "__main__":
    main()
