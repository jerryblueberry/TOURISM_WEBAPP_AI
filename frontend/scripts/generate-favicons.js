/**
 * Favicon Generation Script
 * 
 * This script helps generate favicon files from your logo.
 * 
 * Prerequisites:
 * - Node.js installed
 * - sharp package: npm install sharp
 * 
 * Usage:
 * node scripts/generate-favicons.js
 */

const https = require('https');
const fs = require('fs');
const path = require('path');

// Your logo URL
const LOGO_URL = 'https://res.cloudinary.com/dgsphdhns/image/upload/v1755618092/download_x4xbxz.jpg';
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

// Icon sizes to generate
const ICON_SIZES = [
  { size: 16, name: 'icon-16x16.png' },
  { size: 32, name: 'icon-32x32.png' },
  { size: 192, name: 'icon-192x192.png' },
  { size: 512, name: 'icon-512x512.png' },
  { size: 180, name: 'apple-touch-icon.png' },
];

// Ensure public directory exists
if (!fs.existsSync(PUBLIC_DIR)) {
  fs.mkdirSync(PUBLIC_DIR, { recursive: true });
}

/**
 * Download file from URL
 */
function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    https.get(url, (response) => {
      if (response.statusCode === 200) {
        response.pipe(file);
        file.on('finish', () => {
          file.close();
          resolve();
        });
      } else {
        file.close();
        fs.unlinkSync(dest);
        reject(new Error(`Failed to download: ${response.statusCode}`));
      }
    }).on('error', (err) => {
      fs.unlinkSync(dest);
      reject(err);
    });
  });
}

/**
 * Check if sharp is available
 */
function checkSharp() {
  try {
    require('sharp');
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * Generate icons using sharp
 */
async function generateIcons() {
  const sharp = require('sharp');
  const tempLogo = path.join(PUBLIC_DIR, 'temp-logo.jpg');
  
  console.log('📥 Downloading logo...');
  await downloadFile(LOGO_URL, tempLogo);
  
  console.log('🖼️  Generating icons...');
  
  for (const { size, name } of ICON_SIZES) {
    const outputPath = path.join(PUBLIC_DIR, name);
    await sharp(tempLogo)
      .resize(size, size, {
        fit: 'cover',
        position: 'center'
      })
      .png()
      .toFile(outputPath);
    console.log(`✅ Generated ${name} (${size}x${size})`);
  }
  
  // Clean up temp file
  fs.unlinkSync(tempLogo);
  
  console.log('\n✨ All icons generated successfully!');
  console.log('\n📝 Next steps:');
  console.log('1. Generate favicon.ico using: https://convertio.co/png-ico/');
  console.log('   - Upload icon-32x32.png');
  console.log('   - Download and save as /public/favicon.ico');
  console.log('2. Test your favicons:');
  console.log('   - Clear browser cache');
  console.log('   - Visit your site');
  console.log('   - Check browser tab');
}

/**
 * Main function
 */
async function main() {
  console.log('🚀 Favicon Generator\n');
  
  if (!checkSharp()) {
    console.error('❌ Error: sharp package not found');
    console.log('\n📦 Install it with: npm install sharp');
    console.log('   Then run this script again.\n');
    process.exit(1);
  }
  
  try {
    await generateIcons();
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

// Run if executed directly
if (require.main === module) {
  main();
}

module.exports = { generateIcons, downloadFile };
