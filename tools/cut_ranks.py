"""Cut the six rank badges out of the designer's artwork (assets/ranks/ranks-source.png, never changed) into
assets/rw_rk_{bronze,silver,gold,platinum,diamond,legend}.webp with transparent backgrounds (Dec 2026).

Each badge: GrabCut from a box around it, the largest piece kept, holes filled. The crown finial of the top badge is thin and
lit like the sky behind it, so it gets gold pixels as sure foreground plus its outline. Edge pixels take their colour from
the badge itself (no sky or castle tint at the rim) and the alpha is softened by under one pixel.
Run:  python3 tools/cut_ranks.py   (needs opencv-python and numpy)
"""
import cv2, numpy as np, os
R = lambda *p: os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', *p)
im = cv2.imread(R('assets', 'ranks', 'ranks-source.png')); H, W = im.shape[:2]
BOX = [(30, 240, 290, 410), (325, 250, 270, 400), (605, 250, 270, 400), (885, 250, 270, 400), (1160, 245, 270, 405), (1420, 150, 340, 570)]
NAMES = ['bronze', 'silver', 'gold', 'platinum', 'diamond', 'legend']

def clean(f):
    n, lb, st, _ = cv2.connectedComponentsWithStats(f, 8); f = (lb == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
    inv = 1 - f; n2, lb2 = cv2.connectedComponents(inv, 4)
    edge = set(np.unique(np.r_[lb2[0], lb2[-1], lb2[:, 0], lb2[:, -1]])); f[(inv > 0) & ~np.isin(lb2, list(edge))] = 1
    return f

masks = []
for x, y, w, h in BOX:
    m = np.zeros((H, W), np.uint8)
    cv2.grabCut(im, m, (x, y, w, h), np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_RECT)
    masks.append(clean(((m == 1) | (m == 3)).astype(np.uint8)))
# the top badge again, with room above the crown and its finial marked
prev = masks[5]; m = np.zeros((H, W), np.uint8); m[100:720, 1420:1760] = cv2.GC_PR_BGD
m[prev > 0] = cv2.GC_PR_FGD; m[cv2.erode(prev, np.ones((9, 9), np.uint8)) > 0] = cv2.GC_FGD
hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV).astype(int); reg = np.zeros((H, W), bool); reg[158:225, 1560:1622] = True
m[reg & (hsv[..., 0] >= 10) & (hsv[..., 0] <= 32) & (hsv[..., 1] > 110) & (hsv[..., 2] > 150)] = cv2.GC_FGD
cv2.grabCut(im, m, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
f = clean(((m == 1) | (m == 3)).astype(np.uint8))
cv2.fillPoly(f, [np.array([(1590, 163), (1595, 172), (1599, 184), (1596, 195), (1590, 200), (1584, 195), (1582, 184), (1586, 172)], np.int32)], 1)
masks[5] = f

for n, f in zip(NAMES, masks):
    core = cv2.erode(f, np.ones((3, 3), np.uint8), iterations=2)
    col = cv2.inpaint(im, ((1 - core) * 255).astype(np.uint8), 3, cv2.INPAINT_TELEA)
    out = np.where(core[..., None] > 0, im, col)
    a = cv2.GaussianBlur(cv2.erode(f, np.ones((2, 2), np.uint8)).astype(np.float32), (0, 0), 0.9)
    ys, xs = np.nonzero(f); x0, x1, y0, y1 = xs.min() - 4, xs.max() + 5, ys.min() - 4, ys.max() + 5
    rgba = np.dstack([out, (np.clip(a, 0, 1) * 255).astype(np.uint8)])[y0:y1, x0:x1]
    cv2.imwrite(R('assets', 'rw_rk_%s.webp' % n), rgba, [cv2.IMWRITE_WEBP_QUALITY, 92])
    print(n, rgba.shape[1], 'x', rgba.shape[0], 'w/h %.4f' % (rgba.shape[1] / rgba.shape[0]))

# ---- English copies: the same badges with the Arabic letters lifted off the name plate (the game writes the English name
# there). Only the letters and their dark outline inside the plate's inner box are replaced, by a smooth model of the plate
# itself (each row's own colour, slightly darker towards the ends); the frame, gems and art stay untouched. ----
INNER = [[12.5, 87.15, 61.88, 83.17], [12.64, 87.73, 61.07, 82.7], [12.73, 86.52, 61.32, 82.44],
         [12.64, 86.99, 61.07, 82.7], [12.64, 87.36, 62.31, 83.17], [14.63, 84.45, 60.11, 77.78]]   # plate inside, % of the picture
for n, (xa, xb, ya, yb) in zip(NAMES, INNER):
    im = cv2.imread(R('assets', 'rw_rk_%s.webp' % n), cv2.IMREAD_UNCHANGED); bgr = im[..., :3].copy(); H, W = bgr.shape[:2]
    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV).astype(int)
    X0, X1, Y0, Y1 = int(W * (xa + 3) / 100), int(W * (xb - 3) / 100), int(H * (ya + .8) / 100), int(H * (yb - .8) / 100)
    zone = np.zeros((H, W), np.uint8); cv2.rectangle(zone, (X0, Y0), (X1, Y1), 1, -1)
    goldish = ((hsv[..., 0] >= 5) & (hsv[..., 0] <= 45) & (hsv[..., 1] > 60) & (hsv[..., 2] > 90)) | ((hsv[..., 1] < 70) & (hsv[..., 2] > 170))
    text = ((goldish | (hsv[..., 2] < 70)) & (zone > 0)).astype(np.uint8)
    text = cv2.dilate(text, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11))) & zone
    clean = (zone > 0) & (text == 0); base = bgr.astype(np.float32)
    ys, xs = np.nonzero(clean); xc = (X0 + X1) / 2; hw = (X1 - X0) / 2
    rows = np.zeros((H, 3), np.float32); have = np.zeros(H, bool)
    for y in range(Y0, Y1 + 1):
        sel = clean[y] & (np.abs(np.arange(W) - xc) < hw * .7)
        if sel.sum() > 5: rows[y] = np.median(base[y][sel], axis=0); have[y] = True
    idx = np.arange(H)
    for c in range(3): rows[:, c] = np.interp(idx, idx[have], rows[have, c])
    rows = np.stack([np.convolve(np.pad(rows[:, c], 6, mode='edge'), np.ones(13) / 13, 'valid') for c in range(3)], 1)
    u = ((np.arange(W) - xc) / hw) ** 2
    k = np.clip(np.polyfit(u[xs], base[clean].mean(axis=1) / np.maximum(1, rows[ys].mean(1)), 1)[0], -.6, 0)
    sm = rows[:, None, :] * (1 + k * u)[None, :, None]
    a = cv2.GaussianBlur(text.astype(np.float32), (0, 0), 1.2)[..., None]
    out = (base * (1 - a) + sm * a).clip(0, 255).astype(np.uint8)
    cv2.imwrite(R('assets', 'rw_rk_en_%s.webp' % n), np.dstack([out, im[..., 3]]), [cv2.IMWRITE_WEBP_QUALITY, 92])
print('English copies written')
