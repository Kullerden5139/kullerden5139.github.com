import fs from 'fs';
import path from 'path';

const iconSrc = path.resolve('public/app-icon.jpg');
const resDir = path.resolve('android/app/src/main/res');

if (fs.existsSync(iconSrc) && fs.existsSync(resDir)) {
  const mipmapDirs = fs.readdirSync(resDir).filter((d) => d.startsWith('mipmap'));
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
