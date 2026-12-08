// database.js
// Setup & inisialisasi database SQLite

import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import config from './config.js';

// Buat folder data jika belum ada
const dataDir = path.dirname(config.dbPath);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(config.dbPath);
db.pragma('journal_mode = WAL');

// ====== TABEL ======

// Tabel siswa
db.exec(`
CREATE TABLE IF NOT EXISTS siswa (
  nis TEXT PRIMARY KEY,
  nama TEXT NOT NULL,
  kelas TEXT NOT NULL,
  no_ortu TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
`);

// Tabel absensi
db.exec(`
CREATE TABLE IF NOT EXISTS absensi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nis TEXT NOT NULL,
  tanggal TEXT NOT NULL,
  jam TEXT NOT NULL,
  status TEXT DEFAULT 'HADIR',
  keterangan TEXT,
  FOREIGN KEY (nis) REFERENCES siswa(nis),
  UNIQUE(nis, tanggal)
);
`);

// Index untuk mempercepat query
db.exec(`CREATE INDEX IF NOT EXISTS idx_absensi_tanggal ON absensi(tanggal);`);
db.exec(`CREATE INDEX IF NOT EXISTS idx_absensi_nis ON absensi(nis);`);

// ====== SEED DATA CONTOH ======
const count = db.prepare('SELECT COUNT(*) AS c FROM siswa').get().c;
if (count === 0) {
  const insert = db.prepare(
    'INSERT INTO siswa (nis, nama, kelas, no_ortu) VALUES (?, ?, ?, ?)'
  );
  const seed = [
    ['2024001', 'Ahmad Fauzi', 'X RPL 1', '6281234567890'],
    ['2024002', 'Siti Aminah', 'X RPL 1', '6281234567891'],
    ['2024003', 'Budi Santoso', 'XI TKJ 2', '6281234567892'],
    ['2024004', 'Dewi Lestari', 'XI TKJ 2', '6281234567893'],
    ['2024005', 'Rizki Pratama', 'XII AKL 1', '6281234567894'],
  ];
  const tx = db.transaction((rows) => {
    for (const r of rows) insert.run(...r);
  });
  tx(seed);
  console.log('✅ Data siswa contoh berhasil dimasukkan (5 siswa)');
}

export default db;