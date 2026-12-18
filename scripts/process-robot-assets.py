#!/usr/bin/env python3
"""Robot Academy asset pipeline (Gemini / Nano Banana 3 sheets -> runtime sprites).

Usage:  python3 scripts/process-robot-assets.py design/source/robot public/assets/robot

Source files (white #FFFFFF knolling sheets + 1 background):
  sheet_monsters.webp -> 6 objects, 2 rows x 3: slime, goblin, skeleton / boulder, pillar, bush
  sheet_carriage.webp -> 3 objects, 1 row: side (facing right), front, back
  sheet_props.webp    -> 8 objects, 2 rows x 4: crystal, portal, cobble tile, rune tile /
                         crystal eye, compass, reins, maze scroll
  academy_bg.webp     -> 16:9 background

Background removal = flood fill of near-white pixels connected to the image border, so white
details *inside* an outlined object (bones, pony, eye orb) are kept. Then each connected
alpha blob is cut by bounding box (+ padding), resized to max 2x display size, saved as PNG.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

SHEETS = {
    'sheet_monsters.webp': (2, ['monster_slime', 'monster_goblin', 'monster_skeleton', 'obstacle_boulder', 'obstacle_pillar', 'obstacle_bush']),
    'sheet_carriage.webp': (1, ['carriage_side', 'carriage_front', 'carriage_back']),
    'sheet_props.webp': (2, ['prop_mana_crystal', 'prop_portal_gate', 'tile_cobble', None, 'icon_crystal_eye', 'icon_compass', 'icon_reins', 'icon_maze_scroll']),
}
MAX_SIDE = 320  # px; sprites render at <= ~150 CSS px
TILE_NAMES = {'tile_cobble'}
# Objects with closed loops whose inside is background (white trapped inside the outline)
KEY_HOLES = {'icon_reins'}


def key_white(rgb: np.ndarray, tol: int = 26) -> np.ndarray:
    """Alpha mask (float 0..1): background = near-white region connected to the border."""
    dist = np.abs(rgb.astype(np.int16) - 255).max(axis=2)
    near_white = dist <= tol
    labels, _ = ndimage.label(near_white)
    border = set(np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]]))) - {0}
    bg = np.isin(labels, list(border))
    # Soft edge: 1px feather + slight erosion to kill white halo
    alpha = (~bg).astype(np.float32)
    alpha_img = Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    return np.asarray(alpha_img).astype(np.float32) / 255.0


def cut_objects(img: Image.Image, rows: int, names: list):
    rgb = np.asarray(img.convert('RGB'))
    alpha = key_white(rgb)
    solid = alpha > 0.5
    solid = ndimage.binary_closing(solid, iterations=3)
    labels, n = ndimage.label(solid)
    sizes = ndimage.sum(solid, labels, range(1, n + 1))
    min_area = solid.size * 0.002
    blobs = []
    for i, sl in enumerate(ndimage.find_objects(labels)):
        if sizes[i] < min_area:
            continue
        blobs.append((sl, i + 1))
    if len(blobs) != len(names):
        raise SystemExit(f'expected {len(names)} objects, found {len(blobs)} (sizes={sorted(int(s) for s in sizes)[-12:]})')
    # Sort into rows by vertical centre, then left -> right
    blobs.sort(key=lambda b: (b[0][0].start + b[0][0].stop) / 2)
    per_row = len(blobs) // rows
    ordered = []
    for r in range(rows):
        row = blobs[r * per_row:(r + 1) * per_row]
        ordered += sorted(row, key=lambda b: b[0][1].start)
    rgba = np.dstack([rgb, (alpha * 255).astype(np.uint8)])
    out = {}
    for (sl, lab), name in zip(ordered, names):
        if name is None:
            continue
        pad = 10
        y0 = max(0, sl[0].start - pad)
        y1 = min(rgb.shape[0], sl[0].stop + pad)
        x0 = max(0, sl[1].start - pad)
        x1 = min(rgb.shape[1], sl[1].stop + pad)
        crop = rgba[y0:y1, x0:x1].copy()
        # Remove pixels belonging to *other* blobs inside the box
        mask = ndimage.binary_dilation(labels[y0:y1, x0:x1] == lab, iterations=4)
        crop[..., 3] = (crop[..., 3] * mask).astype(np.uint8)
        if name in KEY_HOLES:
            hole = np.abs(crop[..., :3].astype(np.int16) - 255).max(axis=2) <= 14
            crop[..., 3] = np.where(hole, 0, crop[..., 3]).astype(np.uint8)
        piece = Image.fromarray(crop, 'RGBA')
        if name in TILE_NAMES:
            # Square floor tile: trim the painted outline and keep it fully opaque
            w, h = piece.size
            inset = int(min(w, h) * 0.09)
            piece = piece.crop((inset, inset, w - inset, h - inset)).convert('RGB')
        piece.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
        out[name] = piece
    return out


def main():
    src = Path(sys.argv[1] if len(sys.argv) > 1 else 'design/source/robot')
    dst = Path(sys.argv[2] if len(sys.argv) > 2 else 'public/assets/robot')
    dst.mkdir(parents=True, exist_ok=True)
    for fname, (rows, names) in SHEETS.items():
        img = Image.open(src / fname)
        for name, piece in cut_objects(img, rows, names).items():
            path = dst / f'{name}.png'
            piece.save(path, optimize=True)
            print(f'{path}  {piece.size[0]}x{piece.size[1]}')
    bg = Image.open(src / 'academy_bg.webp').convert('RGB')
    # Trim the generator sparkle mark in the bottom-right corner (keeps 16:9)
    w, h = bg.size
    bg = bg.crop((0, 0, int(w * 0.95), int(h * 0.95)))
    bg.thumbnail((1600, 900), Image.LANCZOS)
    bg.save(dst / 'robot_academy_bg.webp', quality=82, method=6)
    print(f"{dst / 'robot_academy_bg.webp'}  {bg.size[0]}x{bg.size[1]}")


if __name__ == '__main__':
    main()
