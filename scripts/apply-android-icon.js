import fs from 'fs';
import path from 'path';

const fullBleedSrc = path.resolve('resources/icon-fullbleed.png');
const splashSrc = path.resolve('public/splash.png');
const resDir = path.resolve('android/app/src/main/res');

const ADAPTIVE_ICON_XML = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>
`;

const IC_BG_XML = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#080A0D</color>
</resources>
`;

if (fs.existsSync(resDir)) {
  // 1. Ensure adaptive icon XMLs exist in mipmap-anydpi-v26 so Android 8+ fills the full icon mask edge-to-edge
  const anyDpiDir = path.join(resDir, 'mipmap-anydpi-v26');
  fs.mkdirSync(anyDpiDir, { recursive: true });
  ['ic_launcher.xml', 'ic_launcher_round.xml'].forEach((xmlFile) => {
    fs.writeFileSync(path.join(anyDpiDir, xmlFile), ADAPTIVE_ICON_XML, 'utf8');
  });

  // 2. Ensure dark adaptive icon background color (never white/gray padding)
  const valuesDir = path.join(resDir, 'values');
  fs.mkdirSync(valuesDir, { recursive: true });
  fs.writeFileSync(path.join(valuesDir, 'ic_launcher_background.xml'), IC_BG_XML, 'utf8');

  // 3. Only replace legacy PNGs if missing (prefer pre-generated sized PNGs from generate_icons.py)
  if (fs.existsSync(fullBleedSrc)) {
    const mipmapDirs = fs.readdirSync(resDir).filter((d) => d.startsWith('mipmap-') && d !== 'mipmap-anydpi-v26');
    mipmapDirs.forEach((dir) => {
      const fullDir = path.join(resDir, dir);
      if (fs.statSync(fullDir).isDirectory()) {
        ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png'].forEach((file) => {
          const dest = path.join(fullDir, file);
          if (!fs.existsSync(dest)) {
            fs.copyFileSync(fullBleedSrc, dest);
          }
        });
      }
    });
    console.log('Kullerden adaptive launcher icon config verified.');
  }

  // 4. Replace all default Capacitor splash screens with custom fiery soaring Phoenix artwork
  if (fs.existsSync(splashSrc)) {
    const drawableDirs = fs.readdirSync(resDir).filter((d) => d.startsWith('drawable'));
    drawableDirs.forEach((dir) => {
      const fullDir = path.join(resDir, dir);
      if (fs.statSync(fullDir).isDirectory()) {
        const target = path.join(fullDir, 'splash.png');
        fs.copyFileSync(splashSrc, target);
      }
    });
    console.log('Kullerden soaring phoenix splash applied to Android drawable resources successfully.');
  }

  // 5. Force dark background color in values/styles.xml and colors.xml so screen never opens white
  const stylesPath = path.join(valuesDir, 'styles.xml');
  if (fs.existsSync(stylesPath)) {
    let stylesContent = fs.readFileSync(stylesPath, 'utf8');
    stylesContent = stylesContent.replace(/#ffffff/gi, '#040708');
    fs.writeFileSync(stylesPath, stylesContent, 'utf8');
  }
  const colorsPath = path.join(valuesDir, 'colors.xml');
  if (fs.existsSync(colorsPath)) {
    let colorsContent = fs.readFileSync(colorsPath, 'utf8');
    colorsContent = colorsContent.replace(/#ffffff/gi, '#040708');
    fs.writeFileSync(colorsPath, colorsContent, 'utf8');
  }
} else {
  console.log('Android res directory not found, skipping icon and splash replacement.');
}
