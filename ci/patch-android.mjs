// Runs in CI after `cap sync android`. The android/ project is generated fresh
// each build, so we patch its AndroidManifest here to add:
//   1. the lifeos:// deep link (so Google sign-in returns to the app), and
//   2. notification + exact-alarm permissions (so reminders fire when closed).
import fs from 'node:fs';

const path = 'android/app/src/main/AndroidManifest.xml';
let m = fs.readFileSync(path, 'utf8');
let changed = false;

// 1) Permissions, inserted before <application ...>.
const perms = [
  'android.permission.ACCESS_COARSE_LOCATION',
  'android.permission.ACCESS_FINE_LOCATION',
  'android.permission.POST_NOTIFICATIONS',
  'android.permission.SCHEDULE_EXACT_ALARM',
  'android.permission.USE_EXACT_ALARM',
  'android.permission.RECEIVE_BOOT_COMPLETED',
  'android.permission.VIBRATE',
  'android.permission.WAKE_LOCK',
];
const toAdd = perms.filter((p) => !m.includes(`"${p}"`));
if (toAdd.length) {
  const xml = toAdd.map((p) => `    <uses-permission android:name="${p}" />`).join('\n');
  m = m.replace('<application', `${xml}\n\n    <application`);
  changed = true;
}

// 2) lifeos:// deep link on the launcher activity (right after the LAUNCHER filter).
if (!m.includes('android:scheme="lifeos"')) {
  const filter = `
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="lifeos" />
            </intent-filter>`;
  const re = /(<category\s+android:name="android.intent.category.LAUNCHER"\s*\/>\s*<\/intent-filter>)/;
  if (re.test(m)) {
    m = m.replace(re, `$1${filter}`);
    changed = true;
  } else {
    console.error('WARNING: could not find LAUNCHER intent-filter to attach deep link.');
  }
}

if (changed) {
  fs.writeFileSync(path, m);
  console.log('Patched AndroidManifest.xml (deep link + notification permissions).');
} else {
  console.log('AndroidManifest.xml already patched; nothing to do.');
}

// Pin SDK levels for Google Play (new apps must target Android 16 / API 36).
const varsPath = 'android/variables.gradle';
if (fs.existsSync(varsPath)) {
  let v = fs.readFileSync(varsPath, 'utf8');
  v = v.replace(/compileSdkVersion\s*=\s*\d+/, 'compileSdkVersion = 36');
  v = v.replace(/targetSdkVersion\s*=\s*\d+/, 'targetSdkVersion = 36');
  fs.writeFileSync(varsPath, v);
  console.log('Pinned compileSdk/targetSdk to 36 in variables.gradle.');
} else {
  console.error('WARNING: variables.gradle not found; SDK levels not pinned.');
}
