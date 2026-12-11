"""Make assets/kingdom-map-island.webp from the untouched assets/kingdom-map.webp (Dec 2026).

The island (with its castles, cliffs, waterfalls and the small floating islets) keeps full opacity; the painted sky around it
fades out within a short distance of the island, so the island sits cleanly in the sky scene behind it with no rectangular
fade over castles and no clouds on top of it. The five painted castle flags are lifted out of the picture (filled with what is
behind them) because the game now draws them as real waving flags in the same place, with the same crown.

Run:  python3 tools/make_island.py   (needs opencv-python and numpy; the source picture is never changed)
"""
import cv2, numpy as np, os, sys
R = lambda *p: os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', *p)
SRC, OUT = R('assets', 'kingdom-map.webp'), R('assets', 'kingdom-map-island.webp')
im = cv2.imread(SRC); H, W = im.shape[:2]

# 1) sky: light blue or near-white pixels, flooded in from the top/left/right edges only through smooth areas,
#    so dark outlines of roofs and towers stop it (the bottom is water, handled by the fade below)
hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV); h, s, v = [hsv[..., i].astype(int) for i in range(3)]
b, r = im[..., 0].astype(int), im[..., 2].astype(int)
sky = ((h >= 95) & (h <= 118) & (v > 150) & (s > 40)) | ((s < 45) & (v > 215) & (b >= r))
lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32)
G = sum(np.abs(cv2.Sobel(lab[..., i], cv2.CV_32F, 1, 0, ksize=3)) + np.abs(cv2.Sobel(lab[..., i], cv2.CV_32F, 0, 1, ksize=3)) for i in range(3))
G = cv2.GaussianBlur(G, (3, 3), 0)
pas = cv2.morphologyEx((sky & (G < 90)).astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
n, lb = cv2.connectedComponents(pas, connectivity=4)
outer = np.isin(lb, list(set(np.unique(np.r_[lb[0, :], lb[:, 0], lb[:, -1]])) - {0}))
for _ in range(3):
    outer = ((cv2.dilate(outer.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0) & sky & (G < 144)) | outer

# 2) GrabCut settles the edge between island and sky
o8 = outer.astype(np.uint8); dist_out = cv2.distanceTransform(1 - o8, cv2.DIST_L2, 3)
m = np.full((H, W), cv2.GC_PR_FGD, np.uint8)
m[sky & ~outer] = cv2.GC_PR_BGD
m[(~sky) & (dist_out > 10)] = cv2.GC_FGD
m[cv2.erode(o8, np.ones((5, 5), np.uint8)) > 0] = cv2.GC_BGD
cv2.grabCut(im, m, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK)
isl = ((m == cv2.GC_FGD) | (m == cv2.GC_PR_FGD)).astype(np.uint8)

# 3) waterfalls belong to the island; holes inside the island are filled; specks of sky noise are dropped
for x, y0, y1, w in [[195, 740, 885, 34], [448, 805, 905, 28], [965, 820, 900, 22], [1252, 810, 905, 28], [1490, 760, 865, 24]]:
    isl[y0:y1 + 12, int(x - w / 2 - 3):int(x + w / 2 + 3)] = 1
n, lb, st, _ = cv2.connectedComponentsWithStats(isl, connectivity=8)
keep = np.zeros(n, bool); keep[1:] = st[1:, cv2.CC_STAT_AREA] >= 150
isl = keep[lb].astype(np.uint8)
inv = 1 - isl; n, lb = cv2.connectedComponents(inv, connectivity=4)
edge = set(np.unique(np.r_[lb[0, :], lb[-1, :], lb[:, 0], lb[:, -1]])) - {0}
isl[(inv > 0) & ~np.isin(lb, list(edge))] = 1

# 4) alpha: 1 on the island, the painted sky fades out within D pixels of it, and every edge of the picture is clear
D = 34.0
d = cv2.distanceTransform(1 - isl, cv2.DIST_L2, 5)
t = np.clip(d / D, 0, 1); a = 1 - t * t * (3 - 2 * t)
yy, xx = np.mgrid[0:H, 0:W]
ramp = lambda q, L: np.clip(q / L, 0, 1)
a *= ramp(yy, 8.0) * ramp(xx, 24.0) * ramp(W - 1 - xx, 24.0) * ramp(H - 1 - yy, 36.0)
# the water under the cliffs fades to the sky like mist (rows below the lowest rock of each column)
rock = isl & ~sky
low = np.zeros(W, int)
for x in range(W):
    ys = np.nonzero(rock[:, x])[0]; low[x] = ys.max() if len(ys) and ys.max() > H * 0.6 else 0
low = np.maximum.reduce([np.roll(low, k) for k in range(-30, 31)])  # bridge the waterfalls
below = yy > low[None, :]
mist = np.clip(1 - (yy - low[None, :]) / 40.0, 0, 1)
a = np.where(below & (low[None, :] > 0), np.minimum(a, mist), a)

# 5) the painted castle flags are lifted out (the game draws them waving): fill what is behind them
FLAGS = {  # cloth outline (map pixels), pole excluded
    'T01': [(401, 18), (412, 16), (424, 18), (431, 22), (445, 22), (455, 24), (446, 32), (456, 44), (440, 46), (430, 47), (415, 45), (401, 44)],
    'T05': [(1269, 17), (1282, 15), (1294, 18), (1300, 22), (1311, 22), (1326, 24), (1314, 34), (1326, 46), (1306, 49), (1296, 49), (1283, 47), (1269, 45)],
    'T14': [(842, 257), (858, 256), (868, 260), (880, 261), (894, 262), (882, 272), (894, 285), (880, 289), (870, 289), (858, 287), (842, 285)],
    'T23': [(310, 459), (322, 458), (337, 460), (343, 464), (357, 464), (373, 466), (362, 476), (374, 488), (357, 490), (345, 491), (330, 489), (310, 487)],
    'T27': [(1331, 459), (1347, 458), (1360, 462), (1366, 465), (1384, 466), (1398, 468), (1386, 478), (1398, 491), (1374, 494), (1360, 494), (1345, 491), (1331, 489)],
}
fm = np.zeros((H, W), np.uint8)
for k, p in FLAGS.items():
    cv2.fillPoly(fm, [np.array(p, np.int32)], 1)
fm = cv2.dilate(fm, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
out = cv2.inpaint(im, fm, 6, cv2.INPAINT_TELEA)

rgba = np.dstack([out, np.clip(a * 255 + .5, 0, 255).astype(np.uint8)])
cv2.imwrite(OUT, rgba, [cv2.IMWRITE_WEBP_QUALITY, 90])
if '--debug' in sys.argv:
    np.save('/tmp/island_alpha.npy', a); cv2.imwrite('/tmp/flags_mask.png', fm * 255)
print('wrote', OUT, os.path.getsize(OUT) // 1024, 'KB')
