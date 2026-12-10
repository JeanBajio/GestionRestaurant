const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const uploadDir = path.join(__dirname, '..', 'uploads', 'items');

const menuImages = [
  { file: 'salade-cesar.webp', name: 'Salade César', tag: 'Entrée', primary: '#1f8a70', secondary: '#133b35' },
  { file: 'soupe-du-jour.webp', name: 'Soupe du jour', tag: 'Entrée', primary: '#d97706', secondary: '#4a2d1d' },
  { file: 'nuggets-poulet.webp', name: 'Nuggets de poulet', tag: 'Entrée', primary: '#d97706', secondary: '#3b2a19' },
  { file: 'burger-classique.webp', name: 'Burger classique', tag: 'Plat', primary: '#a94e32', secondary: '#2f1b16' },
  { file: 'poulet-roti.webp', name: 'Poulet rôti', tag: 'Plat', primary: '#7c4d22', secondary: '#2a1a15' },
  { file: 'pasta-carbonara.webp', name: 'Pasta carbonara', tag: 'Plat', primary: '#c2410c', secondary: '#2b1b1b' },
  { file: 'poisson-grille.webp', name: 'Poisson grillé', tag: 'Plat', primary: '#2563eb', secondary: '#14213d' },
  { file: 'ravitoto-sy-henakisoa.webp', name: 'Ravitoto sy henakisoa', tag: 'Plat', primary: '#15803d', secondary: '#152e24' },
  { file: 'eau-minerale.webp', name: 'Eau minérale 50cl', tag: 'Boisson', primary: '#0ea5e9', secondary: '#10314d' },
  { file: 'coca-cola.webp', name: 'Coca-Cola 33cl', tag: 'Boisson', primary: '#dc2626', secondary: '#391314' },
  { file: 'jus-d-orange.webp', name: 'Jus d’orange', tag: 'Boisson', primary: '#f59e0b', secondary: '#3b2b16' },
  { file: 'the-glace.webp', name: 'Thé glacé', tag: 'Boisson', primary: '#10b981', secondary: '#12362f' },
  { file: 'brownie-au-chocolat.webp', name: 'Brownie au chocolat', tag: 'Dessert', primary: '#6b3d1e', secondary: '#2a180f' },
  { file: 'creme-brulee.webp', name: 'Crème brûlée', tag: 'Dessert', primary: '#fbbf24', secondary: '#3b2d14' },
  { file: 'mousse-aux-fruits.webp', name: 'Mousse aux fruits', tag: 'Dessert', primary: '#ec4899', secondary: '#35182b' },
  { file: 'romazava.webp', name: 'Romazava', tag: 'Spécialité', primary: '#7c3aed', secondary: '#2e1065' },
  { file: 'zebu-grille.webp', name: 'Zebu grillé', tag: 'Spécialité', primary: '#b45309', secondary: '#3b1d0b' },
];

const escapeXml = (value) => String(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&apos;');

const buildSvg = ({ name, tag, primary, secondary }) => `
  <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900" viewBox="0 0 1200 900" role="img" aria-label="${escapeXml(name)}">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${primary}" />
        <stop offset="100%" stop-color="${secondary}" />
      </linearGradient>
    </defs>
    <rect width="1200" height="900" fill="url(#bg)" />
    <circle cx="1010" cy="160" r="180" fill="rgba(255,255,255,0.10)" />
    <circle cx="200" cy="760" r="220" fill="rgba(255,255,255,0.08)" />
    <rect x="110" y="110" width="230" height="52" rx="26" fill="rgba(255,255,255,0.16)" />
    <text x="225" y="148" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="26" font-weight="700" fill="white">${escapeXml(tag)}</text>
    <text x="110" y="470" text-anchor="start" font-family="Arial, Helvetica, sans-serif" font-size="86" font-weight="800" fill="white">${escapeXml(name)}</text>
    <text x="110" y="560" font-family="Arial, Helvetica, sans-serif" font-size="28" font-weight="600" fill="rgba(255,255,255,0.85)">CARTE RESTAURANT</text>
    <rect x="110" y="620" width="240" height="10" rx="5" fill="rgba(255,255,255,0.8)" />
  </svg>
`;

async function main() {
  fs.mkdirSync(uploadDir, { recursive: true });

  for (const file of fs.readdirSync(uploadDir)) {
    if (file.toLowerCase().endsWith('.webp') || file.toLowerCase().endsWith('.jpg') || file.toLowerCase().endsWith('.jpeg') || file.toLowerCase().endsWith('.png')) {
      fs.unlinkSync(path.join(uploadDir, file));
    }
  }

  for (const item of menuImages) {
    const svg = buildSvg(item);
    const target = path.join(uploadDir, item.file);
    await sharp(Buffer.from(svg)).resize(1200, 900, { fit: 'cover' }).webp({ quality: 82 }).toFile(target);
  }

  console.log(`Seeded ${menuImages.length} local menu images in ${uploadDir}`);
}

main().catch((error) => {
  console.error('Unable to generate local menu images:', error);
  process.exit(1);
});
