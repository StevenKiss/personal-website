"""
Bake the 3D-scene assets for steventkiss.com from the Kilimanjaro model.

Source model (not committed; CC BY 4.0):
  "Mount Kilimanjaro, Tanzania, Africa 3D" (https://skfb.ly/6UsZJ) by Nate Loper,
  licensed under Creative Commons Attribution (http://creativecommons.org/licenses/by/4.0/).

The model is a 65x65 height grid (~26 x 15 km around the summit, true scale: 2 m per unit)
with a satellite texture. We:
  1. blend it into a procedural extension for the lower mountain (Shira Plateau, the forest
     belt, Mweka, Londorossi, the plains, and Mount Meru on the horizon);
  2. place each Lemosho camp on its real compass bearing/distance from Uhuru, snapped to terrain
     at its real elevation, with a small levelled pad so the elevation is exact;
  3. route the road and trails across the terrain with a least-cost path (gentle slopes preferred);
  4. export a 16-bit height map (RGB-packed PNG), satellite textures, a vegetation map, and route.json.

Run:  python -I tools/bake_terrain.py context/mount_kilimanjaro_tanzania_africa_3d.glb
"""
import io, json, math, struct, sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter, map_coordinates
from skimage.graph import route_through_array

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "terrain"

# ---------------------------------------------------------------- world scale
KM = 10.0        # world units per km (1 unit = 100 m)
VEX = 1.5        # vertical exaggeration
BASE_M = 700.0   # elevation at world y = 0
CX, CZ, HALF = -48.0, 32.0, 512.0   # baked domain: x in [CX-HALF, CX+HALF], z likewise (+x east, +z south)
N = 1024                             # working resolution (1 unit / px)
EXPORT_N = 512                       # exported height map resolution
M_PER_MODEL_UNIT = 2.0
MODEL_Z_OFFSET = 5895.0 - 2924.3027 * M_PER_MODEL_UNIT   # calibrated on Uhuru; Saddle checks out at ~4,340 m


def read_glb(path):
    f = Path(path).read_bytes()
    jl, = struct.unpack("<I", f[12:16]); js = json.loads(f[20:20 + jl])
    bo = 20 + jl; bl, = struct.unpack("<I", f[bo:bo + 4]); B = f[bo + 8: bo + 8 + bl]

    def acc(i):
        a = js["accessors"][i]; bv = js["bufferViews"][a["bufferView"]]
        n = {"SCALAR": 1, "VEC2": 2, "VEC3": 3}[a["type"]]
        dt = {5126: np.float32, 5125: np.uint32, 5123: np.uint16}[a["componentType"]]
        off = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
        r = np.frombuffer(B, dt, a["count"] * n, off)
        return r.reshape(-1, n) if n > 1 else r

    p = js["meshes"][0]["primitives"][0]
    P = acc(p["attributes"]["POSITION"]).astype(np.float64)
    UV = acc(p["attributes"]["TEXCOORD_0"]).astype(np.float64)
    bv = js["bufferViews"][js["images"][0]["bufferView"]]
    img = Image.open(io.BytesIO(B[bv.get("byteOffset", 0): bv.get("byteOffset", 0) + bv["byteLength"]])).convert("RGB")
    n = int(round(math.sqrt(len(P)))) - 1
    cu, cv = np.round(UV[:, 0] * n).astype(int), np.round(UV[:, 1] * n).astype(int)
    H = np.zeros((n + 1, n + 1)); X = np.zeros_like(H); Y = np.zeros_like(H)
    H[cv, cu] = P[:, 2]; X[cv, cu] = P[:, 0]; Y[cv, cu] = P[:, 1]   # rows = northward (+Y), cols = eastward (+X)
    return H, X, Y, img


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t)


def value_noise(x, z, seed=0):
    xi, zi = np.floor(x).astype(np.int64), np.floor(z).astype(np.int64)
    xf, zf = x - xi, z - zi
    def h(a, b):
        v = (a * 374761393 + b * 668265263 + seed * 1442695041) & 0xFFFFFFFF
        v = ((v ^ (v >> 13)) * 1274126177) & 0xFFFFFFFF
        return ((v ^ (v >> 16)) & 0xFFFFFFFF) / 4294967295.0
    u, v = xf * xf * (3 - 2 * xf), zf * zf * (3 - 2 * zf)
    a, b, c, d = h(xi, zi), h(xi + 1, zi), h(xi, zi + 1), h(xi + 1, zi + 1)
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v


def fbm(x, z, octaves=4, seed=0):
    s, a, f = 0.0, 0.5, 1.0
    for o in range(octaves):
        s = s + a * value_noise(x * f, z * f, seed + o); f *= 2.03; a *= 0.5
    return s


def main(glb):
    OUT.mkdir(parents=True, exist_ok=True)
    H, X, Y, sat = read_glb(glb)
    x0m, dxm = X[0, 0], X[0, 1] - X[0, 0]
    y0m, dym = Y[0, 0], Y[1, 0] - Y[0, 0]
    # summit (Uhuru) = world origin
    fine = np.linspace(-1, 1, 41)
    i, j = np.unravel_index(H.argmax(), H.shape)
    best = (-1, 0, 0)
    for a in fine:
        for b in fine:
            v = map_coordinates(H, [[i + a], [j + b]], order=3)[0]
            if v > best[0]: best = (v, i + a, j + b)
    smx, smy = x0m + best[2] * dxm, y0m + best[1] * dym
    S = M_PER_MODEL_UNIT / 1000.0 * KM   # model units -> world units

    def model_rc(xw, zw):
        mx = xw / S + smx; my = -zw / S + smy
        return (my - y0m) / dym, (mx - x0m) / dxm

    rect = {
        "x0": (X.min() - smx) * S, "x1": (X.max() - smx) * S,
        "z0": -(Y.max() - smy) * S, "z1": -(Y.min() - smy) * S,   # z0 = north edge, z1 = south edge
    }

    # ---------------------------------------------------------------- working grid
    g = np.linspace(-HALF, HALF, N)
    XW, ZW = np.meshgrid(CX + g, CZ + g)        # rows = +z (south), cols = +x (east)
    R = np.hypot(XW, ZW) / KM                   # km from Uhuru

    # Kibo massif: radial profile fitted to real elevations along the Lemosho/Southern Circuit/Mweka routes
    prof = PchipInterpolator([0, 1.2, 2.5, 4, 5.5, 7.5, 9, 11, 14, 17, 21, 28, 40, 80],
                             [5895, 5780, 5250, 4650, 4120, 3900, 3500, 2900, 2250, 1650, 1300, 1050, 920, 880])
    E = prof(R)
    # Mount Meru on the western horizon (4,566 m) with its horseshoe crater opening east
    rm = np.hypot(XW + 450, ZW + 120) / KM
    meru = PchipInterpolator([0, 1.5, 3, 6, 10, 15, 22, 60], [4250, 4550, 4100, 3000, 2000, 1300, 950, 880])(rm)
    meru -= 650 * np.exp(-(((XW + 450 - 16) / 20) ** 2 + ((ZW + 120) / 14) ** 2))

    # ---- continue the real model outward without a seam --------------------------------------
    # Along each direction from the summit, find where the ray leaves the model and the model's elevation
    # there, then shift the generic profile so it starts exactly at that value, fading back to the
    # generic profile (real lower-mountain elevations) over the next ~8 km.
    rr, cc = model_rc(XW, ZW)
    inside = (rr >= 1) & (rr <= H.shape[0] - 2) & (cc >= 1) & (cc <= H.shape[1] - 2)
    Em = np.zeros_like(E)
    Em[inside] = map_coordinates(H, [rr[inside], cc[inside]], order=3) * M_PER_MODEL_UNIT + MODEL_Z_OFFSET
    th = np.arctan2(ZW, XW); ux, uz = np.cos(th), np.sin(th)
    m = 1.5  # stay just inside the model edge
    with np.errstate(divide="ignore", invalid="ignore"):
        tx = np.where(ux > 0, (rect["x1"] - m) / ux, (rect["x0"] + m) / ux)
        tz = np.where(uz > 0, (rect["z1"] - m) / uz, (rect["z0"] + m) / uz)
    rb = np.minimum(np.abs(tx), np.abs(tz))                       # world units to the model edge along the ray
    # edge elevation as a smooth function of compass angle (avoids streaks from corners / single pixels)
    tb = np.linspace(-np.pi, np.pi, 1441)[:-1]; ub, vb = np.cos(tb), np.sin(tb)
    with np.errstate(divide="ignore", invalid="ignore"):
        rbb = np.minimum(np.abs(np.where(ub > 0, (rect["x1"] - m) / ub, (rect["x0"] + m) / ub)), np.abs(np.where(vb > 0, (rect["z1"] - m) / vb, (rect["z0"] + m) / vb)))
    bbr, bbc = model_rc(ub * rbb, vb * rbb)
    ebb = map_coordinates(H, [np.clip(bbr, 0, H.shape[0] - 1), np.clip(bbc, 0, H.shape[1] - 1)], order=3) * M_PER_MODEL_UNIT + MODEL_Z_OFFSET
    ebb = gaussian_filter(np.concatenate([ebb, ebb, ebb]), 10)[1440:2880]
    eb = np.interp(th, tb, ebb, period=2 * np.pi)
    rbb_s = gaussian_filter(np.concatenate([rbb, rbb, rbb]), 14)[1440:2880]   # soften the corner kinks too
    rb = np.interp(th, tb, rbb_s, period=2 * np.pi)
    # westward the mountain keeps a high shoulder (the Shira Plateau) before dropping through forest to Londorossi
    prof_w = PchipInterpolator([0, 12, 16.5, 19, 22, 26, 33, 45, 80], [5895, 3780, 3480, 3150, 2250, 1600, 1100, 920, 880])
    west = smoothstep(-0.35, -0.8, ux) * (1 - smoothstep(0.55, 0.85, np.abs(uz)))
    profd = lambda r_km: prof(r_km) * (1 - west) + prof_w(r_km) * west
    r_units = np.hypot(XW, ZW)
    offset = (eb - profd(rb / KM)) * smoothstep(rb + 10 * KM, rb - 0.5 * KM, r_units)
    ext = profd(R) + offset
    # radial erosion gullies on the extended lower slopes
    ang = np.arctan2(ZW, XW)
    gully = (np.abs(fbm(ang * 9 + 3, R * 0.9, 3, 9) - 0.5) * 2) ** 1.5
    ext -= gully * 160 * smoothstep(1400, 2600, ext) * smoothstep(4300, 3600, ext)
    ext += (fbm(XW * 0.05, ZW * 0.05, 4, 13) - 0.5) * 120 * smoothstep(1200, 2400, ext)
    E = np.maximum(ext, meru)
    E += (fbm(XW * 0.02, ZW * 0.02, 3, 5) - 0.5) * 140 * smoothstep(2600, 1200, E)
    edge = np.minimum.reduce([XW - rect["x0"], rect["x1"] - XW, ZW - rect["z0"], rect["z1"] - ZW])
    w = smoothstep(0, 14, edge) * inside
    E = E * (1 - w) + Em * w
    E = gaussian_filter(E, 0.7)

    # ---------------------------------------------------------------- camps
    # (bearing degrees from north, distance km from Uhuru, real elevation m) — positions approximate, elevations exact
    camps_def = [
        ("londorossi", "LONDOROSSI GATE", 7380, 2250, 284, 22.0),
        ("gate", "MORUM BARRIER GATE", 11483, 3500, 276, 16.0),
        ("shira1", "SHIRA 1 CAMP", 11844, 3610, 278, 13.5),
        ("shira2", "SHIRA 2 CAMP", 12631, 3850, 284, 9.6),
        ("lava", "LAVA TOWER", 15091, 4600, 266, 4.2),
        ("barranco", "BARRANCO CAMP", 12795, 3900, 222, 5.3),
        ("karanga", "KARANGA CAMP", 13107, 3995, 172, 5.0),
        ("barafu", "BARAFU CAMP", 15331, 4673, 125, 4.3),
        ("stella", "STELLA POINT", 18885, 5756, 80, 1.1),
        ("uhuru", "UHURU PEAK", 19341, 5895, 0, 0.0),
        ("millennium", "MILLENNIUM CAMP", 12959, 3950, 158, 7.2),
        ("mweka", "MWEKA GATE", 5381, 1640, 166, 17.0),
    ]
    gx = lambda x: (x - (CX - HALF)) / (2 * HALF) * (N - 1)
    gz = lambda z: (z - (CZ - HALF)) / (2 * HALF) * (N - 1)
    camps = []
    for cid, label, ft, m, brg, dist in camps_def:
        if dist == 0:
            ci, cj = np.unravel_index(np.where(R < 0.6, E, -1).argmax(), E.shape)
        else:
            b = np.radians(brg)
            best = None
            for dd in np.linspace(dist * 0.7, dist * 1.3, 61):
                for db in np.radians(np.linspace(-14, 14, 29)):
                    x = math.sin(b + db) * dd * KM; z = -math.cos(b + db) * dd * KM
                    cj_, ci_ = int(round(gx(x))), int(round(gz(z)))
                    if not (2 <= ci_ < N - 2 and 2 <= cj_ < N - 2): continue
                    e = E[ci_, cj_]; sl = abs(E[ci_, cj_ + 1] - E[ci_, cj_ - 1]) + abs(E[ci_ + 1, cj_] - E[ci_ - 1, cj_])
                    score = abs(e - m) + 25 * abs(dd - dist) + 6 * abs(math.degrees(db)) + 0.6 * sl
                    if best is None or score < best[0]: best = (score, ci_, cj_)
            _, ci, cj = best
        x, z = XW[ci, cj], ZW[ci, cj]
        natural = E[ci, cj]
        # level a small pad to the exact real elevation so the label, terrain and altimeter agree
        d = np.hypot(XW - x, ZW - z)
        pad = smoothstep(4.5, 1.5, d) if cid != "uhuru" else smoothstep(2.5, 0.5, d)
        E = E * (1 - pad) + m * pad
        camps.append({"id": cid, "label": f"{label} · {ft:,} FT", "ft": ft, "m": m, "x": round(float(x), 2), "z": round(float(z), 2)})
        print(f"  {cid:11s} x={x:8.1f} z={z:8.1f}  target {m} m  natural {natural:6.0f} m  (pad {natural - m:+5.0f})")

    # ---------------------------------------------------------------- trails (least-cost paths)
    slope = np.hypot(*np.gradient(E, 100.0))   # m per m (1 px = 100 m)

    def route(ids, road=False):
        cost = 1 + (slope / (0.12 if road else 0.2)) ** 2 * (5 if road else 2.5) + (slope > (0.5 if road else 0.9)) * 400
        pts = []
        for a, b in zip(ids[:-1], ids[1:]):
            A = next(c for c in camps if c["id"] == a); B = next(c for c in camps if c["id"] == b)
            s = (int(round(gz(A["z"]))), int(round(gx(A["x"])))); t = (int(round(gz(B["z"]))), int(round(gx(B["x"]))))
            path, _ = route_through_array(cost, s, t, fully_connected=True, geometric=True)
            leg = np.array([[XW[p], ZW[p]] for p in path])
            pts.extend(leg if not pts else leg[1:])
        pts = np.array(pts)
        sm = np.stack([gaussian_filter(pts[:, 0], 2.2, mode="nearest"), gaussian_filter(pts[:, 1], 2.2, mode="nearest")], 1)
        sm[0], sm[-1] = pts[0], pts[-1]
        # keep the camps exactly on the line
        for c in camps:
            if c["id"] in ids:
                k = np.argmin(np.hypot(sm[:, 0] - c["x"], sm[:, 1] - c["z"]))
                sm[k] = [c["x"], c["z"]]
        return [[round(float(a), 2), round(float(b), 2)] for a, b in sm]

    road = route(["londorossi", "gate"], road=True)
    ascent = route(["gate", "shira1", "shira2", "lava", "barranco", "karanga", "barafu", "stella", "uhuru"])
    descent = route(["uhuru", "stella", "barafu", "millennium", "mweka"])

    # ---------------------------------------------------------------- satellite textures + palette
    sat_np = np.asarray(sat).astype(np.float32) / 255.0
    for name, size in (("sat-2k.webp", (2048, 1024)), ("sat-1k.webp", (1024, 512))):
        sat.resize(size, Image.LANCZOS).save(OUT / name, "WEBP", quality=82, method=6)
    # mean satellite colour by elevation (for colouring terrain outside the model so the two blend)
    hh, ww, _ = sat_np.shape
    iy, ix = np.mgrid[0:hh:4, 0:ww:4]
    my = (1 - iy / (hh - 1)) * (H.shape[0] - 1); mx = ix / (ww - 1) * (H.shape[1] - 1)
    me = map_coordinates(H, [my.ravel(), mx.ravel()], order=1) * M_PER_MODEL_UNIT + MODEL_Z_OFFSET
    cols = sat_np[iy, ix].reshape(-1, 3)
    palette = []
    for e in range(800, 6200, 250):
        sel = (me >= e - 150) & (me < e + 150)
        palette.append([e] + ([round(float(v), 4) for v in cols[sel].mean(0)] if sel.sum() > 200 else []))

    # ---------------------------------------------------------------- vegetation map (R forest, G moorland shrubs, B rocks)
    small = lambda a: a[::4, ::4]
    Es = small(E)
    forest = smoothstep(1750, 1950, Es) * smoothstep(3000, 2750, Es)
    shrubs = smoothstep(2850, 3050, Es) * smoothstep(4100, 3800, Es)
    rocks = smoothstep(3950, 4200, Es) * smoothstep(5100, 4800, Es)
    farm = smoothstep(1700, 1100, Es) * 0.35
    # inside the model, let the satellite image decide where the forest actually is
    rs, cs = small(rr), small(cc); ins = small(inside.astype(float)) > 0.5
    u = np.clip(cs / (H.shape[1] - 1), 0, 1); v = np.clip(1 - rs / (H.shape[0] - 1), 0, 1)
    px = sat_np[(v * (hh - 1)).astype(int), (u * (ww - 1)).astype(int)]
    green = np.clip((px[..., 1] - np.maximum(px[..., 0], px[..., 2])) * 12 + 0.25, 0, 1)
    forest = np.where(ins, forest * green, forest)
    veg = np.stack([np.maximum(forest, farm), shrubs, rocks], -1)
    Image.fromarray((np.clip(veg, 0, 1) * 255).astype(np.uint8)).save(OUT / "veg.png", optimize=True)

    # ---------------------------------------------------------------- height map (16-bit metres*8, RGB-packed)
    Ee = map_coordinates(E, np.meshgrid(np.linspace(0, N - 1, EXPORT_N), np.linspace(0, N - 1, EXPORT_N))[::-1], order=1)
    q = np.clip(np.round(Ee * 8), 0, 65535).astype(np.uint16)
    rgb = np.stack([(q >> 8).astype(np.uint8), (q & 255).astype(np.uint8), np.zeros_like(q, np.uint8)], -1)
    Image.fromarray(rgb).save(OUT / "height.png", optimize=True)

    meta = {
        "credit": "Terrain & imagery: \"Mount Kilimanjaro, Tanzania, Africa 3D\" (https://skfb.ly/6UsZJ) by Nate Loper, CC BY 4.0",
        "scale": {"km": KM, "vex": VEX, "baseM": BASE_M},
        "domain": {"cx": CX, "cz": CZ, "half": HALF, "n": EXPORT_N},
        "sat": {k: round(float(v), 3) for k, v in rect.items()},
        "palette": palette,
        "mawenzi": {"x": round((5486 - smx) * S, 2), "z": round(-(-1557 - smy) * S, 2)},
        "meru": {"x": -450, "z": -120},
        "camps": camps, "road": road, "ascent": ascent, "descent": descent,
    }
    (OUT / "route.json").write_text(json.dumps(meta, separators=(",", ":")))
    for f in sorted(OUT.iterdir()): print(f"  {f.name:14s} {f.stat().st_size // 1024:6d} KB")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else ROOT / "context" / "mount_kilimanjaro_tanzania_africa_3d.glb")
