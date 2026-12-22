# Turns the renders of assets/pieces.py into the small pictures the app loads. usage: pack-pieces.sh RENDERS OUT_DIR
set -e
for name in knob roll blood; do magick "$1/$name.png" -strip -quality 84 "$2/$name.webp"; done
for name in iron brass obsidian marble plague lapis ember; do magick "$1/$name.png" -background black -alpha remove -alpha off -strip -quality 78 "$2/$name.webp"; done
