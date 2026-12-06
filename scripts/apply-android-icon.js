import fs from 'fs';
import path from 'path';

const iconSrc = path.resolve('public/app-icon.jpg');
const splashSrc = path.resolve('public/splash.png');
const resDir = path.resolve('android/app/src/main/res');

if (fs.existsSync(resDir)) {
  // 1. Delete conflicting XML files in mipmap-anydpi-v26 so PNG icons take effect without duplicate resource errors
  const anyDpiDir = path.join(resDir, 'mipmap-anydpi-v26');
  if (fs.existsSync(anyDpiDir)) {
    ['ic_launcher.xml', 'ic_launcher_round.xml'].forEach((xmlFile) => {
      const xmlPath = path.join(anyDpiDir, xmlFile);
      if (fs.existsSync(xmlPath)) {
        fs.unlinkSync(xmlPath);
        console.log(`Deleted duplicate XML: ${xmlFile}`);
      }
    });
  }

  // 2. Copy PNG icons to DPI mipmap directories (mdpi, hdpi, xhdpi, xxhdpi, xxxhdpi)
  if (fs.existsSync(iconSrc)) {
    const mipmapDirs = fs.readdirSync(resDir).filter((d) => d.startsWith('mipmap') && d !== 'mipmap-anydpi-v26');
    mipmapDirs.forEach((dir) => {
      const fullDir = path.join(resDir, dir);
      if (fs.statSync(fullDir).isDirectory()) {
        ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png'].forEach((file) => {
          fs.copyFileSync(iconSrc, path.join(fullDir, file));
        });
      }
    });
    console.log('Kullerden game icon applied to Android mipmap resources successfully.');
  }

  // 3. Replace all default Capacitor splash screens with custom fiery soaring Phoenix artwork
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

  // 4. Force dark background color in values/styles.xml and colors.xml so screen never opens white
  const valuesDir = path.join(resDir, 'values');
  if (fs.existsSync(valuesDir)) {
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
  }
} else {
  console.log('Android res directory not found, skipping icon and splash replacement.');
}
