# Adds the Android permissions the app needs and the Azan sound (run on GitHub after `npx cap add android`).
import re, pathlib, sys
man = pathlib.Path("android/app/src/main/AndroidManifest.xml"); s = man.read_text()
PERMS = [
  ("android.permission.INTERNET", ""), ("android.permission.ACCESS_NETWORK_STATE", ""),
  ("android.permission.ACCESS_COARSE_LOCATION", ""), ("android.permission.ACCESS_FINE_LOCATION", ""),
  ("android.permission.POST_NOTIFICATIONS", ""), ("android.permission.SCHEDULE_EXACT_ALARM", ""),
  ("android.permission.RECEIVE_BOOT_COMPLETED", ""), ("android.permission.VIBRATE", ""), ("android.permission.WAKE_LOCK", ""),
  # storage: only needed (and only granted) on older Android versions
  ("android.permission.READ_EXTERNAL_STORAGE", ' android:maxSdkVersion="32"'),
  ("android.permission.WRITE_EXTERNAL_STORAGE", ' android:maxSdkVersion="29"'),
]
s = re.sub(r'\s*<uses-permission android:name="android\.permission\.[A-Z_]+"[^>]*/>', "", s)   # drop earlier copies
lines = "".join(f'\n    <uses-permission android:name="{p}"{extra} />' for p, extra in PERMS)
s = s.replace("<application", lines.strip() + "\n\n    <application", 1)
# older Android: allow writing to app storage without scoped-storage surprises
s = s.replace("<application", '<application android:requestLegacyExternalStorage="true"', 1) if "requestLegacyExternalStorage" not in s else s
man.write_text(s)
print("\n".join(l for l in s.splitlines() if "uses-permission" in l))
