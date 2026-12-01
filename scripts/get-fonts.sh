#!/usr/bin/env bash
# Downloads the two app fonts into www/fonts/ (runs on GitHub during the build).
# Each font is checked to be a real TrueType/OpenType file; if a source is down the app falls back to the phone's font.
set -u
mkdir -p www/fonts && cd www/fonts
ok() { [ -s "$1" ] && file "$1" | grep -qiE "TrueType|OpenType"; }

UA="AhmadiyyaLibraryBuild/1.0"
# Urdu: Jameel Noori Nastaleeq — alislam.org's own copy first, then the kamilmirza/Urdu-Fonts-Nastaliq release
curl -sL -A "$UA" https://www.alislam.org/urdu/fonts/Urdu-Nastaleeq.ttf -o JameelNooriNastaleeq.ttf
ok JameelNooriNastaleeq.ttf || rm -f JameelNooriNastaleeq.ttf
if ! ok JameelNooriNastaleeq.ttf; then
  for tag in JameelNooriNastaliq_v2 JameelNooriNastaliq; do
    rm -rf /tmp/jn && mkdir -p /tmp/jn/x
    gh release download "$tag" -R kamilmirza/Urdu-Fonts-Nastaliq -D /tmp/jn || continue
    for a in /tmp/jn/*; do [ -f "$a" ] || continue
      if file "$a" | grep -qi zip; then unzip -qo "$a" -d /tmp/jn/x; else cp "$a" /tmp/jn/x/; fi; done
    # Pick by the font's internal family name (Magisk zips rename files to system-font names)
    f=""; for c in $(find /tmp/jn/x -iname '*.ttf'); do
      fam=$(fc-scan --format "%{family} %{style}\n" "$c" 2>/dev/null | head -1)
      echo "  $(basename "$c"): $fam"
      if echo "$fam" | grep -qi jameel && ! echo "$fam" | grep -qiE 'bold|kasheed'; then f="$c"; fi
    done
    [ -n "$f" ] && cp "$f" JameelNooriNastaleeq.ttf && ok JameelNooriNastaleeq.ttf && break
  done
fi

# Arabic: PDMS Saleem QuranFont (publisher: PDMS / pakdata.com)
if ! ok PDMS_Saleem_QuranFont.ttf; then
  for url in "https://raw.githubusercontent.com/ShakesVision/QuranFont/master/pdms-saleem-quranfont.ttf" "https://pakdata.com/download/PDMS_Saleem_QuranFont-signed.ttf" "http://www.pakdata.com/download/PDMS_Saleem_QuranFont-signed.ttf"; do
    curl -sL "$url" -o PDMS_Saleem_QuranFont.ttf && ok PDMS_Saleem_QuranFont.ttf && break
    rm -f PDMS_Saleem_QuranFont.ttf
  done
fi

# Arabic: Khat-e-Manzoor ("ManzoorNaskh"), the font of the Jamaat's Indo-Pak Quran text on alislam.org.
# Its file name carries a version hash, so find the current one through the reader's stylesheet.
css=$(curl -s -A "$UA" https://www.alislam.org/quran/app/ | grep -oE '/quran/app/assets/index-[^"]+\.css' | head -1)
if [ -n "$css" ]; then
  font=$(curl -s -A "$UA" "https://www.alislam.org$css" | grep -oE '/quran/app/assets/ManzoorNaskh[^)"]+\.ttf' | head -1)
  [ -n "$font" ] && curl -sL -A "$UA" "https://www.alislam.org$font" -o ManzoorNaskh.ttf
fi
ok ManzoorNaskh.ttf || rm -f ManzoorNaskh.ttf

for f in JameelNooriNastaleeq.ttf ManzoorNaskh.ttf PDMS_Saleem_QuranFont.ttf; do
  if ok "$f"; then echo "✓ $f ($(du -h "$f" | cut -f1))"
  else rm -f "$f"; echo "::warning::Could not download $f — that text will use the phone's default font"
       [ -n "${GITHUB_STEP_SUMMARY:-}" ] && echo "- Font missing: $f" >> "$GITHUB_STEP_SUMMARY"; fi
done
exit 0
