#!/usr/bin/env python3
"""アバターの もとの 絵（source.webp：6体を ならべた ドット絵風の 画像）から、ゲーム用の データ js/avatar_sprites.js を 作る。

    python3 tools/avatar/build.py            … js/avatar_sprites.js を 書き出す
    python3 tools/avatar/build.py --preview DIR … たしかめ用の 画像（ぬり分けの 図・色を 変えた 見本）も DIR に 出す

やること：
  1. 背景（方眼紙の ベージュ・足もとの かげ）を ふちから たどって 透明に する。見出しの 文字は、いちばん 大きい かたまり だけを 残して 落とす。
  2. にせドット（画面上の 約3.5ピクセル）を、1マスの 中で いちばん 多い 色を とって 本来の 1ドットに もどす。
  3. ドットごとに 役わり（髪・はだ・上着・アクセント・そのまま）を 決める（下の RULES）。
     役わりの ある ドットは、色では なく「明るさの 段階」で おぼえる → ゲームが えらんだ 色で ぬり直せる。
Pillow（PIL）と numpy が 必要。
"""
import sys, os, json, colorsys, collections
from collections import deque
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
S = 3.5   # にせドットの 大きさ（もとの 画像での ピクセル数）
NAMES = ["coder_boy", "creator_boy", "hacker_boy", "coder_girl", "creator_girl", "hacker_girl"]
BOXES = [(80, 78, 345, 462), (480, 78, 725, 462), (880, 70, 1160, 462), (80, 488, 345, 894), (480, 488, 725, 894), (880, 484, 1160, 894)]

def brown(h, l, s, lo=12, hi=50, smin=5): return (h <= 45 or h >= 330) and lo < l < hi and s >= smin
def skin(h, l, s, lmin=48): return 12 <= h <= 38 and l > lmin and s > 20

# 役わりの 規則：(役わり, [(x0, y0, x1, y1), ...], 色の 条件(h 0〜360, l 0〜100, s 0〜100))。上から 順に 見て、さいしょに 合った もの。
RULES = {
    "coder_boy": [
        ("s", [(12, 12, 34, 30), (16, 41, 46, 59)], skin),
        ("h", [(6, 0, 37, 17), (6, 13, 15, 27), (30, 9, 38, 18)], brown),
        ("o", [(2, 27, 36, 67)], lambda h, l, s: 200 <= h <= 245 and 8 < l < 42 and s > 12),
    ],
    "coder_girl": [
        ("s", [(12, 12, 35, 30), (18, 40, 44, 56)], lambda h, l, s: skin(h, l, s, 58)),
        ("h", [(2, 0, 37, 12), (2, 8, 13, 26), (28, 6, 37, 20), (12, 8, 30, 14)], lambda h, l, s: brown(h, l, s, 12, 46, 15)),
        ("o", [(2, 30, 30, 66), (26, 46, 36, 60)], lambda h, l, s: (h <= 22 or h >= 350) and 30 < l < 68 and s > 8),
    ],
    "creator_boy": [
        ("s", [(14, 14, 38, 32), (4, 60, 16, 70), (40, 50, 52, 62)], lambda h, l, s: skin(h, l, s, 50)),
        ("h", [(8, 12, 22, 26), (30, 12, 40, 26), (14, 13, 36, 18)], lambda h, l, s: brown(h, l, s, 14, 48, 12)),
        ("o", [(4, 24, 40, 52)], lambda h, l, s: 170 <= h <= 215 and 15 < l < 52 and s > 15),
        ("a", [(2, 40, 38, 66)], lambda h, l, s: (h >= 328 or h <= 6) and 18 < l < 62 and s > 28),
    ],
    "creator_girl": [
        ("s", [(18, 14, 38, 34), (42, 52, 52, 62), (4, 56, 14, 64), (22, 30, 32, 38)], lambda h, l, s: skin(h, l, s, 60)),
        ("h", [(4, 12, 43, 34)], lambda h, l, s: (h <= 25 or h >= 345) and 15 < l < 46 and s > 10),
        ("o", [(3, 32, 23, 62)], lambda h, l, s: l > 40 and s > 10 and not (30 <= h <= 70)),
        ("a", [(22, 36, 40, 58)], lambda h, l, s: 195 <= h <= 238 and s > 8 and 14 < l < 52),
    ],
    "hacker_boy": [
        ("s", [(18, 18, 33, 29)], lambda h, l, s: skin(h, l, s, 42)),
        ("o", [(3, 0, 40, 12), (3, 12, 13, 22), (34, 12, 40, 22), (3, 22, 38, 72)], lambda h, l, s: l > 54 and 150 <= h <= 220 and not (h < 176 and s > 30)),
    ],
    "hacker_girl": [
        ("s", [(24, 20, 38, 32), (32, 66, 42, 75)], lambda h, l, s: skin(h, l, s, 42)),
        ("h", [(22, 7, 37, 16), (0, 20, 16, 64)], lambda h, l, s: brown(h, l, s, 10, 50, 8)),
        ("o", [(9, 0, 46, 13), (9, 12, 20, 24), (38, 12, 46, 24), (9, 24, 44, 73)], lambda h, l, s: l > 54 and 150 <= h <= 220 and not (h < 176 and s > 30)),
    ],
}
# 機器の 画面の 光（ゲームが 半透明で 描く）：[中心x, 中心y, 半径, 色]
GLOW = {"coder_boy": [43, 42, 13, "#7dffa0"], "coder_girl": [39, 38, 13, "#7dffa0"]}   # スマホの 立体映像は 絵に 入って いるので 足さない
# 機器の 画面の 位置（ここから デジタルの 手が のびる）
DEVICE = {"coder_boy": [43, 43], "coder_girl": [39, 39], "creator_boy": [45, 50], "creator_girl": [45, 48], "hacker_boy": [43, 43], "hacker_girl": [50, 41]}
LEVELS = 7        # 役わりの ある ドットの、明るさの 段階の 数
FIXED_COLORS = 30 # そのままの ドットの 色数
CHARS = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ+-*/<>"

def flood(mask):
    h, w = mask.shape; seen = np.zeros((h, w), bool); dq = deque()
    for x in range(w):
        for y in (0, h - 1):
            if mask[y, x] and not seen[y, x]: seen[y, x] = True; dq.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if mask[y, x] and not seen[y, x]: seen[y, x] = True; dq.append((y, x))
    while dq:
        y, x = dq.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not seen[ny, nx]: seen[ny, nx] = True; dq.append((ny, nx))
    return seen

def largest(fg):
    h, w = fg.shape; lab = np.zeros((h, w), int); best = (0, 0); n = 0
    for y in range(h):
        for x in range(w):
            if fg[y, x] and not lab[y, x]:
                n += 1; cnt = 0; dq = deque([(y, x)]); lab[y, x] = n
                while dq:
                    cy, cx = dq.popleft(); cnt += 1
                    for dy in (-1, 0, 1):
                        for dx in (-1, 0, 1):
                            ny, nx = cy + dy, cx + dx
                            if 0 <= ny < h and 0 <= nx < w and fg[ny, nx] and not lab[ny, nx]: lab[ny, nx] = n; dq.append((ny, nx))
                if cnt > best[0]: best = (cnt, n)
    return lab == best[1]

def extract():
    a = np.asarray(Image.open(os.path.join(HERE, "source.webp")).convert("RGB")).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    beige = (r > 180) & (g > 172) & (b > 140) & ((r - b) > 14) & ((r - b) < 62) & (np.abs(r - g) < 20)
    shadow = (np.abs(r - 128) < 22) & (np.abs(g - 119) < 22) & (np.abs(b - 102) < 24) & ((r - b) > 8)
    # 機器の まわりの ぼんやり した 光（背景と まざった うすい 黄緑・水色）も 背景と して 落とす。光は ゲームが 描き直す
    mn = np.minimum(np.minimum(r, g), b)
    halo = (mn > 105) & ((g - r) > 6) & ((g - b) > 4)        # 黄緑（ノートPC）。水色（スマホの 立体映像）は 絵の 一部なので 残す
    bgm = beige | shadow | halo
    out = {}
    for name, (x0, y0, x1, y1) in zip(NAMES, BOXES):
        sub = a[y0:y1, x0:x1]; fg = largest(~flood(bgm[y0:y1, x0:x1]))
        hh, ww = fg.shape; nw, nh = int(ww / S), int(hh / S)
        spr = np.zeros((nh, nw, 4), np.uint8)
        for j in range(nh):
            for i in range(nw):
                ys, ye = int(j * S), int((j + 1) * S); xs, xe = int(i * S), int((i + 1) * S)
                cm = fg[ys:ye, xs:xe].reshape(-1)
                if cm.mean() < 0.5: continue
                px = sub[ys:ye, xs:xe].reshape(-1, 3)[cm]; keys = [tuple(v) for v in (px // 24)]
                best = collections.Counter(keys).most_common(1)[0][0]
                spr[j, i, :3] = px[[k == best for k in keys]].mean(axis=0); spr[j, i, 3] = 255
        bb = Image.fromarray(spr, "RGBA").getbbox()
        if bb[0] <= 0 or bb[1] <= 0 or bb[2] >= nw or bb[3] >= nh:      # わくの 端に ふれて いる = 絵が 切れて いる
            raise SystemExit("%s: 切り出しの わく（BOXES）から はみ出して います %s / %s" % (name, bb, (nw, nh)))
        spr = clean(spr[bb[1]:bb[3], bb[0]:bb[2]].copy())
        out[name] = Image.fromarray(spr, "RGBA")
    return out

def is_bg(c):
    """背景（ベージュ・光）が にじんだ 色か"""
    r, g, b = int(c[0]), int(c[1]), int(c[2]); mn = min(r, g, b)
    if r > 150 and g > 140 and 8 < r - b < 75 and abs(r - g) < 26: return True                     # ベージュ
    if mn > 95 and g - r > 6 and g - b > 4: return True                                            # 光（黄緑）
    return False

def clean(spr):
    """ふちに 残った 背景の にじみ（白っぽい 点）を けずり、服の 中の 孤立した 明るい 点を ならす"""
    h, w = spr.shape[:2]
    def nb4(y, x): return [(y + dy, x + dx) for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1))]
    def opaque(y, x): return 0 <= y < h and 0 <= x < w and spr[y, x, 3] > 0
    for _ in range(3):
        kill = [(y, x) for y in range(h) for x in range(w) if spr[y, x, 3] and is_bg(spr[y, x, :3]) and any(not opaque(ny, nx) for ny, nx in nb4(y, x))]
        if not kill: break
        for y, x in kill: spr[y, x] = 0
    # けずった あとに 浮いた かけらを 落とす
    keep = largest(spr[..., 3] > 0); spr[~keep] = 0
    lum = spr[..., :3].astype(int).sum(axis=2) / 3
    for y in range(int(h * 0.3), h - 1):
        for x in range(1, w - 1):
            if not spr[y, x, 3]: continue
            ns = [(y + dy, x + dx) for dy in (-1, 0, 1) for dx in (-1, 0, 1) if (dy or dx) and opaque(y + dy, x + dx)]
            if len(ns) < 6: continue
            if lum[y, x] > 150 and all(lum[y, x] - lum[ny, nx] > 55 for ny, nx in ns):
                spr[y, x, :3] = np.median(np.array([spr[ny, nx, :3] for ny, nx in ns]), axis=0)
    # ふちに ぽつんと 残った 白い 点
    for y in range(h):
        for x in range(w):
            if not spr[y, x, 3] or lum[y, x] < 165: continue
            ns = [(y + dy, x + dx) for dy in (-1, 0, 1) for dx in (-1, 0, 1) if (dy or dx) and opaque(y + dy, x + dx)]
            if len(ns) < 8 and ns and all(lum[y, x] - lum[ny, nx] > 70 for ny, nx in ns):
                spr[y, x, :3] = np.median(np.array([spr[ny, nx, :3] for ny, nx in ns]), axis=0)
    return spr

def hls(c):
    h, l, s = colorsys.rgb_to_hls(c[0] / 255, c[1] / 255, c[2] / 255)
    return h * 360, l * 100, s * 100

def classify(name, im):
    a = np.asarray(im).astype(int); h, w = a.shape[:2]
    role = np.full((h, w), ".", dtype="<U1")
    for y in range(h):
        for x in range(w):
            if a[y, x, 3] == 0: role[y, x] = " "; continue
            hh, ll, ss = hls(a[y, x, :3])
            if ll < 9: continue                                  # 輪郭線など こい 色は そのまま
            for rl, boxes, pred in RULES[name]:
                if any(bx0 <= x < bx1 and by0 <= y < by1 for bx0, by0, bx1, by1 in boxes) and pred(hh, ll, ss):
                    role[y, x] = rl; break
    # ぬり分けの もれ：上着・アクセントに かこまれた 点（こい かげ など）は、同じ 役わりに 入れる。
    # （入れないと、明るい 色に ぬり直した とき、もとの 色の 点が 残って 見える）
    for _ in range(3):
        add = []
        for y in range(1, h - 1):
            for x in range(1, w - 1):
                if role[y, x] != ".": continue
                ns = [role[y + dy, x + dx] for dy in (-1, 0, 1) for dx in (-1, 0, 1) if dy or dx]
                for rl in "oa":
                    if ns.count(rl) >= 6: add.append((y, x, rl)); break
        if not add: break
        for y, x, rl in add: role[y, x] = rl
    return a, role

def build_sprite(name, im):
    a, role = classify(name, im); h, w = role.shape
    # そのままの ドット：色数を へらす
    fixed_px = [tuple(a[y, x, :3]) for y in range(h) for x in range(w) if role[y, x] == "."]
    strip = Image.new("RGB", (len(fixed_px), 1)); strip.putdata(fixed_px)
    q = strip.quantize(FIXED_COLORS, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    pal = q.getpalette()[:FIXED_COLORS * 3]; qi = list(q.tobytes())
    used = sorted(set(qi)); remap = {v: i for i, v in enumerate(used)}
    fixed = ["#%02x%02x%02x" % tuple(pal[v * 3:v * 3 + 3]) for v in used]
    # 役わりの ある ドット：明るさを「その 役わりの 明るい ところ（70% の 位置）」との 比に して、段階に 分ける
    roles = {}; native = {}; tmap = {}
    for rl in "hsoa":
        pts = [(y, x) for y in range(h) for x in range(w) if role[y, x] == rl]
        if not pts: continue
        ls = np.array([hls(a[y, x, :3])[1] for y, x in pts]); ref = np.percentile(ls, 70)
        ts = ls / ref
        edges = np.percentile(ts, np.linspace(0, 100, LEVELS + 1))
        levels = []
        for k in range(LEVELS):
            sel = ts[(ts >= edges[k]) & (ts <= edges[k + 1])]
            levels.append(round(float(sel.mean() if len(sel) else edges[k]), 3))
        levels = sorted(set(levels))
        roles[rl] = levels
        for (y, x), t in zip(pts, ts): tmap[(y, x)] = min(range(len(levels)), key=lambda k: abs(levels[k] - t))
        # もとの 色（その 役わりの 明るい ところの 色）
        near = [tuple(a[y, x, :3]) for (y, x), t in zip(pts, ts) if abs(t - 1) < 0.08] or [tuple(a[y, x, :3]) for y, x in pts]
        native[rl] = "#%02x%02x%02x" % tuple(int(v) for v in np.median(np.array(near), axis=0))
    base = {}; n = len(fixed)
    for rl in "hsoa":
        if rl in roles: base[rl] = n; n += len(roles[rl])
    assert n <= len(CHARS), (name, n)
    rows = []; fi = 0
    for y in range(h):
        row = ""
        for x in range(w):
            rl = role[y, x]
            if rl == " ": row += " "
            elif rl == ".": row += CHARS[remap[qi[fi]]]; fi += 1
            else: row += CHARS[base[rl] + tmap[(y, x)]]
        rows.append(row.rstrip())
    return {"w": w, "h": h, "glow": GLOW.get(name), "dev": DEVICE[name], "fixed": fixed, "roles": roles, "native": native, "rows": rows}, role

def main():
    out = os.path.join(ROOT, "js", "avatar_sprites.js")
    if os.path.exists(out) and "EDITED" in open(out, encoding="utf-8").read(400) and "--force" not in sys.argv:
        raise SystemExit("js/avatar_sprites.js は 編集ページ（tools/avatar/editor.html）で 手直し されて います。\n"
                         "画像から 作り直すと 手直しが 消えます。それでも 作り直す ときは --force を つけて ください。")
    sprites = extract(); data = {}; rolemaps = {}
    for name in NAMES:
        data[name], rolemaps[name] = build_sprite(name, sprites[name])
        print(name, data[name]["w"], "x", data[name]["h"], "fixed", len(data[name]["fixed"]), {k: len(v) for k, v in data[name]["roles"].items()}, data[name]["native"])
    js = "/* =========================================================\n * STUDY QUEST アバターの 絵（js/avatar_sprites.js）\n * ⚠️ 手で 書きかえない。tools/avatar/build.py が tools/avatar/source.webp から 作る。\n * 1文字 = 1ドット。fixed は そのままの 色、roles は ぬり直せる 部分（h=髪 s=はだ o=上着 a=アクセント）の 明るさの 段階。\n * 文字の 並び：fixed の 色 → h → s → o → a の 段階（CHARS の 順）。空白は 透明。\n * ========================================================= */\nvar AVATAR_SPRITE_CHARS = %s;\nvar AVATAR_SPRITES = %s;\n" % (json.dumps(CHARS), json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace('"rows":[', '"rows":[\n').replace('","', '",\n"') )
    open(os.path.join(ROOT, "js", "avatar_sprites.js"), "w", encoding="utf-8").write(js)
    print("js/avatar_sprites.js", len(js), "bytes")
    if "--preview" in sys.argv:
        d = sys.argv[sys.argv.index("--preview") + 1]; os.makedirs(d, exist_ok=True)
        col = {"h": (255, 80, 80), "s": (255, 220, 80), "o": (80, 160, 255), "a": (200, 80, 255)}
        Z = 4; sheet = Image.new("RGB", (sum(sprites[n].width * Z + 16 for n in NAMES) + 16, 2 * (104 * Z) + 48), (42, 53, 80)); x = 16
        for n in NAMES:
            im = sprites[n]; big = im.resize((im.width * Z, im.height * Z), Image.NEAREST); sheet.paste(big, (x, 16), big)
            ov = Image.new("RGBA", im.size, (0, 0, 0, 0)); p = ov.load(); rm = rolemaps[n]
            for yy in range(im.height):
                for xx in range(im.width):
                    if rm[yy, xx] in col: p[xx, yy] = col[rm[yy, xx]] + (255,)
                    elif rm[yy, xx] == ".": p[xx, yy] = (60, 66, 90, 255)
            ob = ov.resize((im.width * Z, im.height * Z), Image.NEAREST); sheet.paste(ob, (x, 32 + 104 * Z), ob); x += im.width * Z + 16
        sheet.save(os.path.join(d, "roles.png"))

if __name__ == "__main__":
    main()
