# Empties the iron plate: its frame alone, with a soft shadow just inside. usage: frame.py PIECES_DIR
import sys
from PIL import Image, ImageDraw, ImageFilter

plate = Image.open(f'{sys.argv[1]}/plate.webp').convert('RGBA')
w, h = plate.size
filled = plate.convert('RGB')
ImageDraw.floodfill(filled, (w // 2, h // 2), (0, 255, 0), thresh=16)
hole = Image.new('L', (w, h))
at = filled.load()
hole.putdata([255 * (at[x, y] == (0, 255, 0)) for y in range(h) for x in range(w)])
hole = hole.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3))
soft, shade, pixels = hole.filter(ImageFilter.GaussianBlur(0.8)).load(), hole.filter(ImageFilter.GaussianBlur(5)).load(), plate.load()
for y in range(h):
    for x in range(w):
        r, g, b, a = pixels[x, y]
        empty = soft[x, y] / 255
        pixels[x, y] = (r, g, b, int(a * (1 - empty + empty * min(1, (1 - shade[x, y] / 255) * 1.3))))
plate.save(f'{sys.argv[1]}/frame.webp', quality=88, method=6)
