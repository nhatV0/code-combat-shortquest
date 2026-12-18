#!/usr/bin/env python3
"""Robot UI kit pipeline (Gemini / Nano Banana 3 -> runtime PNGs). Background removal is done in code.

Usage: python3 scripts/process-robot-ui.py design/source/robot public/assets/robot

  carriage_profile_src.webp -> carriage_profile.png (pure side view, faces right)
  sheet_buttons.webp        -> btn_round_{blue,green,red,purple}.png, tab_active.png, tab_idle.png
  sheet_blocks.webp         -> block_{gold,red,blue,green,purple}.png (9-slice plates)

Keying: near-white connected to the border is background. For the carriage, white pockets
fully enclosed by the outline (between wheel spokes, reins and shafts) are background too when
they are almost pure white and not part of the pony's shaded body.
"""
import importlib.util
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

spec = importlib.util.spec_from_file_location('pra', Path(__file__).with_name('process-robot-assets.py'))
pra = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pra)


def alpha_with_holes(rgb: np.ndarray, max_hole_frac: float, hole_tol: int = 10) -> np.ndarray:
    alpha = pra.key_white(rgb)
    dist = np.abs(rgb.astype(np.int16) - 255).max(axis=2)
    pure = (dist <= hole_tol) & (alpha > 0.5)
    labels, n = ndimage.label(pure)
    if n:
        sizes = ndimage.sum(pure, labels, range(1, n + 1))
        limit = rgb.shape[0] * rgb.shape[1] * max_hole_frac
        holes = np.isin(labels, [i + 1 for i, s in enumerate(sizes) if 30 < s < limit])
        hole_alpha = Image.fromarray((~holes * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
        alpha = np.minimum(alpha, np.asarray(hole_alpha).astype(np.float32) / 255.0)
    return alpha


def blobs_by_rows(alpha: np.ndarray, rows: list):
    solid = ndimage.binary_closing(alpha > 0.5, iterations=3)
    labels, n = ndimage.label(solid)
    sizes = ndimage.sum(solid, labels, range(1, n + 1))
    min_area = solid.size * 0.003
    blobs = [sl for i, sl in enumerate(ndimage.find_objects(labels)) if sizes[i] >= min_area]
    if len(blobs) != sum(rows):
        raise SystemExit(f'expected {sum(rows)} objects, found {len(blobs)}')
    blobs.sort(key=lambda sl: (sl[0].start + sl[0].stop) / 2)
    out, k = [], 0
    for r in rows:
        out += sorted(blobs[k:k + r], key=lambda sl: sl[1].start)
        k += r
    return out


def save_crop(rgb, alpha, sl, path: Path, max_w: int, pad: int = 6):
    y0, y1 = max(0, sl[0].start - pad), min(rgb.shape[0], sl[0].stop + pad)
    x0, x1 = max(0, sl[1].start - pad), min(rgb.shape[1], sl[1].stop + pad)
    rgba = np.dstack([rgb, (alpha * 255).astype(np.uint8)])[y0:y1, x0:x1]
    im = Image.fromarray(rgba, 'RGBA')
    if im.width > max_w:
        im = im.resize((max_w, round(im.height * max_w / im.width)), Image.LANCZOS)
    im.save(path, optimize=True)
    print(f'{path.name}: {im.size}')


def main(src: Path, dst: Path):
    dst.mkdir(parents=True, exist_ok=True)

    rgb = np.asarray(Image.open(src / 'carriage_profile_src.webp').convert('RGB'))
    alpha = alpha_with_holes(rgb, max_hole_frac=0.004)
    (sl,) = blobs_by_rows(alpha, [1])
    save_crop(rgb, alpha, sl, dst / 'carriage_profile.png', max_w=480)

    rgb = np.asarray(Image.open(src / 'sheet_buttons.webp').convert('RGB'))
    alpha = pra.key_white(rgb)
    names = ['btn_round_blue', 'btn_round_green', 'btn_round_red', 'btn_round_purple', 'tab_active', 'tab_idle']
    for sl, name in zip(blobs_by_rows(alpha, [4, 2]), names):
        save_crop(rgb, alpha, sl, dst / f'{name}.png', max_w=160 if name.startswith('btn') else 360)

    rgb = np.asarray(Image.open(src / 'sheet_blocks.webp').convert('RGB'))
    alpha = pra.key_white(rgb)
    names = ['block_gold', 'block_red', 'block_blue', 'block_green', 'block_purple']
    for sl, name in zip(blobs_by_rows(alpha, [1, 1, 1, 1, 1]), names):
        save_crop(rgb, alpha, sl, dst / f'{name}.png', max_w=480, pad=2)


if __name__ == '__main__':
    main(Path(sys.argv[1]), Path(sys.argv[2]))
