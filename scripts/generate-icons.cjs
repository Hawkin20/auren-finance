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

  // 512x512 PNG
  await sharp(svgBuffer)
    .resize(512, 512)
    .png()
    .toFile(path.join(publicDir, 'pwa-512x512.png'));

  // 180x180 Apple Touch Icon
  await sharp(svgBuffer)
    .resize(180, 180)
    .png()
    .toFile(path.join(publicDir, 'apple-touch-icon.png'));

  // 1024x1024 High-res icon for stores
  await sharp(svgBuffer)
    .resize(1024, 1024)
    .png()
    .toFile(path.join(publicDir, 'auren-app-icon.png'));

  // Screenshot Desktop (1280x720)
  const desktopSvg = `
  <svg width="1280" height="720" viewBox="0 0 1280 720" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="1280" height="720" fill="#0E3322"/>
    <rect x="40" y="40" width="1200" height="640" rx="24" fill="#134630" stroke="#D4AF7C" stroke-width="2"/>
    <text x="640" y="320" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="64" fill="#FFFFFF">AUREN FINANCE</text>
    <text x="640" y="380" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="28" fill="#D4AF7C">WORK. LIFE. IN BALANCE.</text>
    <text x="640" y="440" text-anchor="middle" font-family="sans-serif" font-size="20" fill="#A7F3D0">Smart Cashflow, Multi-wallet &amp; Work Attendance Platform</text>
  </svg>`;
  await sharp(Buffer.from(desktopSvg))
    .png()
    .toFile(path.join(publicDir, 'screenshot-desktop.png'));

  // Screenshot Mobile (720x1280)
  const mobileSvg = `
  <svg width="720" height="1280" viewBox="0 0 720 1280" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="720" height="1280" fill="#0E3322"/>
    <rect x="30" y="40" width="660" height="1200" rx="32" fill="#134630" stroke="#D4AF7C" stroke-width="2"/>
    <text x="360" y="580" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="52" fill="#FFFFFF">AUREN FINANCE</text>
    <text x="360" y="640" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="24" fill="#D4AF7C">WORK. LIFE. IN BALANCE.</text>
    <text x="360" y="700" text-anchor="middle" font-family="sans-serif" font-size="18" fill="#A7F3D0">Mobile Finance &amp; Work Hours Tracker</text>
  </svg>`;
  await sharp(Buffer.from(mobileSvg))
    .png()
    .toFile(path.join(publicDir, 'screenshot-mobile.png'));

  console.log('Generated all icons & screenshots!');
}

generate().catch(err => {
  console.error(err);
  process.exit(1);
});
