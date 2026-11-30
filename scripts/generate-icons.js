const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const svgPath = path.join(__dirname, '..', 'public', 'auren-app-icon.svg');
const svgBuffer = fs.readFileSync(svgPath);

async function generate() {
  const publicDir = path.join(__dirname, '..', 'public');

  // 192x192 PNG
  await sharp(svgBuffer)
    .resize(192, 192)
    .png()
    .toFile(path.join(publicDir, 'pwa-192x192.png'));
  console.log('Generated pwa-192x192.png');

  // 512x512 PNG
  await sharp(svgBuffer)
    .resize(512, 512)
    .png()
    .toFile(path.join(publicDir, 'pwa-512x512.png'));
  console.log('Generated pwa-512x512.png');

  // 180x180 Apple Touch Icon
  await sharp(svgBuffer)
    .resize(180, 180)
    .png()
    .toFile(path.join(publicDir, 'apple-touch-icon.png'));
  console.log('Generated apple-touch-icon.png');

  // 1024x1024 High-res icon for stores
  await sharp(svgBuffer)
    .resize(1024, 1024)
    .png()
    .toFile(path.join(publicDir, 'auren-app-icon.png'));
  console.log('Generated auren-app-icon.png');
}

generate().catch(err => {
  console.error(err);
  process.exit(1);
});
