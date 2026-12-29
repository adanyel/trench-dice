"""The scratches over the bars of the chart: app/pieces/scratch.webp, taken from the enamel of Roll (app/pieces/roll.webp).

Soot of one colour, thicker where the enamel is dark, so that it can lie over a bar of any colour. Mirrored both ways, it repeats without a seam.
Run it from the root of the project: python3 assets/scratch.py
"""
import numpy as np
from PIL import Image, ImageFilter

face = Image.open('app/pieces/roll.webp').convert('L').crop((60, 46, 420, 166))
tone = np.asarray(face, float)
worn = tone - np.asarray(face.filter(ImageFilter.GaussianBlur(45)), float)
worn /= worn.std()
tile = np.zeros((*worn.shape, 4), np.uint8)
tile[..., :3] = 16, 8, 4
tile[..., 3] = np.clip(0.24 - worn * 0.17, 0, 0.72) * 255
tile = np.concatenate([tile, tile[:, ::-1]], 1)
tile = np.concatenate([tile, tile[::-1]], 0)
Image.fromarray(tile).save('app/pieces/scratch.webp', quality=60, alpha_quality=45, method=6)
