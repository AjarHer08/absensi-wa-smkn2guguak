// barcode.js
// Generate QR Code kartu siswa

import QRCode from 'qrcode';
import db from './database.js';
import fs from 'fs';

if (!fs.existsSync('./data')) fs.mkdirSync('./data');

const siswaList = db.prepare('SELECT * FROM siswa').all();

if (siswaList.length === 0) {
  console.log('⚠️ Tidak ada data siswa. Tambahkan dulu di database.');
  process.exit(0);
}

console.log(`🔄 Generating ${siswaList.length} QR Code...\n`);

for (const s of siswaList) {
  const filePath = `./data/qr_${s.nis}.png`;
  await QRCode.toFile(filePath, s.nis, {
    width: 400,
    margin: 2,
    color: { dark: '#000000', light: '#FFFFFF' },
  });
  console.log(`✅ ${s.nama} (${s.nis}) → ${filePath}`);
}

console.log('\n🎉 Semua QR Code berhasil dibuat di folder ./data/');