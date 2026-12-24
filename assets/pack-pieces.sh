# Turns the renders of assets/pieces.py into the small pictures the app loads. usage: pack-pieces.sh RENDERS OUT_DIR
set -e
for name in knob roll blood; do magick "$1/$name.png" -strip -quality 84 "$2/$name.webp"; done
for name in iron brass obsidian marble plague lapis ember; do magick "$1/$name.png" -background black -alpha remove -alpha off -strip -quality 78 "$2/$name.webp"; done
# The small iron plates of the advanced mode: the frame of `roll` with the enamel turned to soot, or to steel.
work=$(mktemp -d)
magick -size 735x210 xc:black -fill white -draw "roundrectangle 29,31 705,179 32,32" -blur 0x1.5 "$work/panel.png"
for kind in "plate 0.2 #1a1411" "steel 1.9 #6f7f7b"; do
  set -- "$1" "$2" $kind
  magick "$1/roll.png" -alpha off -colorspace Gray -evaluate multiply "$4" -colorspace sRGB -fill "$5" -colorize 62 \( "$work/panel.png" -alpha off \) -alpha off -compose CopyOpacity -composite "$work/$3.png"
  magick "$1/roll.png" "$work/$3.png" -compose Atop -composite -resize 50% -strip -quality 84 "$2/$3.webp"
done
rm -r "$work"
