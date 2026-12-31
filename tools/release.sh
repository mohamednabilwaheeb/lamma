#!/bin/sh
# يزوّد رقم النسخة في كل الملفات مع بعض. شغّله قبل كل رفع، وكل الأجهزة هتتحدّث لوحدها.
set -e; cd "$(dirname "$0")/.."
n=$(($(sed -n 's/^const VER=\([0-9]*\);.*/\1/p' app.js)+1))
sed -i "s/^const VER=[0-9]*;/const VER=$n;/" app.js
sed -i "s/^const C='lamma-[0-9]*'/const C='lamma-$n'/" sw.js
echo "{\"v\":$n}" > version.json
echo "النسخة $n"
