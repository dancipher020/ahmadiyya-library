#!/usr/bin/env bash
# Downloads the two app fonts into www/fonts/ (runs on GitHub during the build).
# Each font is checked to be a real TrueType/OpenType file; if a source is down the app falls back to the phone's font.
set -u
mkdir -p www/fonts && cd www/fonts
ok() { [ -s "$1" ] && file "$1" | grep -qiE "TrueType|OpenType"; }

# Urdu: Jameel Noori Nastaleeq (from the kamilmirza/Urdu-Fonts-Nastaliq release)
if ! ok JameelNooriNastaleeq.ttf; then
  for tag in JameelNooriNastaliq_v2 JameelNooriNastaliq; do
    rm -rf /tmp/jn && mkdir -p /tmp/jn/x
    gh release download "$tag" -R kamilmirza/Urdu-Fonts-Nastaliq -D /tmp/jn || continue
    for a in /tmp/jn/*; do [ -f "$a" ] || continue
      if file "$a" | grep -qi zip; then unzip -qo "$a" -d /tmp/jn/x; else cp "$a" /tmp/jn/x/; fi; done
    f=$(find /tmp/jn/x -iname '*.ttf' | grep -i jameel | grep -viE 'bold|kasheed' | head -1)
    [ -z "$f" ] && f=$(find /tmp/jn/x -iname '*.ttf' | grep -viE 'bold|kasheed|roboto|noto' | head -1)
    echo "Jameel candidates in $tag: $(find /tmp/jn/x -iname '*.ttf' | xargs -r -n1 basename | tr '\n' ' ')"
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

for f in JameelNooriNastaleeq.ttf PDMS_Saleem_QuranFont.ttf; do
  if ok "$f"; then echo "✓ $f ($(du -h "$f" | cut -f1))"
  else rm -f "$f"; echo "::warning::Could not download $f — that text will use the phone's default font"
       [ -n "${GITHUB_STEP_SUMMARY:-}" ] && echo "- Font missing: $f" >> "$GITHUB_STEP_SUMMARY"; fi
done
exit 0
