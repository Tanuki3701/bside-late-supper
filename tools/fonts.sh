#!/bin/sh
# 子集化字體:tools/fonts.sh <放 ttf 的資料夾> <pyftsubset 所在 bin>;改文案後要重跑
# 資料夾內需有:serif.ttf(Noto Serif TC 變體)、noto.ttf(Noto Sans TC 變體)、garamond.ttf、garamond-i.ttf(EB Garamond 變體)、
#   dmserif.ttf、dmserif-i.ttf(DM Serif Display)、courier.ttf、courier-b.ttf(Courier Prime)、tiltneon.ttf(Tilt Neon)
# 來源:https://github.com/google/fonts/tree/main/ofl
set -eu
[ "$#" -eq 2 ] || { echo 'Usage: tools/fonts.sh SOURCE_TTF_DIR FONTTOOLS_BIN_DIR' >&2; exit 2; }
SRC="$1"; BIN="$2"; cd "$(dirname "$0")/.." || exit 1
mkdir -p assets/fonts
cat ./*.html js/*.js 2>/dev/null > "$SRC/chars.txt"
printf '，。、：；？！「」『』（）《》〈〉・…％　 ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789一二三四五六七八九十零週時分秒開門營業中入席' >> "$SRC/chars.txt"
O="--flavor=woff2 --no-hinting --desubroutinize"
LAT="--layout-features=kern,liga,lnum,onum,pnum,tnum,smcp,c2sc,calt --unicodes=20-7E,A0-17F,2010-2027,2030-203A,2190-2193,20AC,2122,25CF"
"$BIN/pyftsubset" "$SRC/serif.ttf" --text-file="$SRC/chars.txt" --layout-features=* $O --output-file=assets/fonts/serif-tc.woff2
"$BIN/pyftsubset" "$SRC/noto.ttf" --text-file="$SRC/chars.txt" --layout-features=* $O --output-file=assets/fonts/sans-tc.woff2
"$BIN/pyftsubset" "$SRC/garamond.ttf" $LAT $O --output-file=assets/fonts/garamond.woff2
"$BIN/pyftsubset" "$SRC/garamond-i.ttf" $LAT $O --output-file=assets/fonts/garamond-i.woff2
"$BIN/pyftsubset" "$SRC/dmserif.ttf" $LAT $O --output-file=assets/fonts/dmserif.woff2
"$BIN/pyftsubset" "$SRC/dmserif-i.ttf" $LAT $O --output-file=assets/fonts/dmserif-i.woff2
"$BIN/pyftsubset" "$SRC/courier.ttf" $LAT $O --output-file=assets/fonts/courier.woff2
"$BIN/pyftsubset" "$SRC/courier-b.ttf" $LAT $O --output-file=assets/fonts/courier-b.woff2
"$BIN/fonttools" varLib.instancer -q "$SRC/tiltneon.ttf" XROT=0 YROT=0 -o "$SRC/tiltneon-0.ttf"
"$BIN/pyftsubset" "$SRC/tiltneon-0.ttf" --unicodes=20-7E,A0-FF,2010-2027 --layout-features=* $O --output-file=assets/fonts/tiltneon.woff2
ls -la assets/fonts
