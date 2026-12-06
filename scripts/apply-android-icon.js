import fs from 'fs';
import path from 'path';

const iconSrc = path.resolve('public/app-icon.jpg');
const resDir = path.resolve('android/app/src/main/res');

if (fs.existsSync(iconSrc) && fs.existsSync(resDir)) {
  // Delete conflicting XML files in mipmap-anydpi-v26 so PNG icons take effect without duplicate resource errors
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

  // Copy PNG icons to DPI mipmap directories (mdpi, hdpi, xhdpi, xxhdpi, xxxhdpi)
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
} else {
  console.log('Android res directory or iconSrc not found, skipping icon replacement.');
}
