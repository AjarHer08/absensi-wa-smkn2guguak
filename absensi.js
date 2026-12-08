// absensi.js
// Logika pencatatan absensi & rekap

import db from './database.js';
import config from './config.js';

/**
 * Catat absensi siswa berdasarkan NIS
 * @param {string} nis - NIS siswa
 * @param {string} status - HADIR / TERLAMBAT / IZIN / SAKIT
 * @returns {object} hasil absensi
 */
export function catatAbsensi(nis, status = null) {
  if (!nis) return { ok: false, pesan: '❌ NIS wajib diisi!' };

  const siswa = db.prepare('SELECT * FROM siswa WHERE nis = ?').get(nis);
  if (!siswa) {
    return { ok: false, pesan: `❌ NIS *${nis}* tidak terdaftar!` };
  }

  const now = new Date();
  const tanggal = now.toISOString().slice(0, 10);
  const jam = now.toTimeString().slice(0, 8);

  // Cek sudah absen hari ini?
  const sudah = db
    .prepare('SELECT * FROM absensi WHERE nis = ? AND tanggal = ?')
    .get(nis, tanggal);

  if (sudah) {
    return {
      ok: false,
      pesan: `⚠️ *${siswa.nama}* sudah absen hari ini pukul ${sudah.jam}.`,
      siswa,
    };
  }

  // Deteksi status terlambat otomatis jika tidak ditentukan
  const finalStatus = status || (jam > config.jamMasuk ? 'TERLAMBAT' : 'HADIR');

  db.prepare(
    'INSERT INTO absensi (nis, tanggal, jam, status) VALUES (?, ?, ?, ?)'
  ).run(nis, tanggal, jam, finalStatus);

  return {
    ok: true,
    pesan:
      `✅ *Absensi Berhasil*\n\n` +
      `👤 Nama  : ${siswa.nama}\n` +
      `🏫 Kelas : ${siswa.kelas}\n` +
      `🕐 Jam   : ${jam}\n` +
      `📌 Status: ${finalStatus}`,
    siswa,
    status: finalStatus,
    jam,
  };
}

/**
 * Rekap absensi hari ini
 */
export function rekapHariIni() {
  const tanggal = new Date().toISOString().slice(0, 10);
  const rows = db
    .prepare(
      `SELECT s.nis, s.nama, s.kelas, a.jam, a.status
       FROM absensi a
       JOIN siswa s ON s.nis = a.nis
       WHERE a.tanggal = ?
       ORDER BY a.jam`
    )
    .all(tanggal);
  return { tanggal, rows };
}

/**
 * Rekap absensi per tanggal
 */
export function rekapTanggal(tanggal) {
  const rows = db
    .prepare(
      `SELECT s.nis, s.nama, s.kelas, a.jam, a.status
       FROM absensi a
       JOIN siswa s ON s.nis = a.nis
       WHERE a.tanggal = ?
       ORDER BY a.jam`
    )
    .all(tanggal);
  return { tanggal, rows };
}

/**
 * Riwayat absensi seorang siswa
 */
export function rekapSiswa(nis, limit = 30) {
  const siswa = db.prepare('SELECT * FROM siswa WHERE nis = ?').get(nis);
  if (!siswa) return null;

  const rows = db
    .prepare(
      `SELECT tanggal, jam, status FROM absensi
       WHERE nis = ? ORDER BY tanggal DESC LIMIT ?`
    )
    .all(nis, limit);

  const stat = db
    .prepare(
      `SELECT status, COUNT(*) AS jumlah FROM absensi
       WHERE nis = ? GROUP BY status`
    )
    .all(nis);

  return { siswa, rows, stat };
}

/**
 * Daftar semua siswa
 */
export function daftarSiswa() {
  return db.prepare('SELECT * FROM siswa ORDER BY kelas, nama').all();
}

/**
 * Tambah siswa baru
 */
export function tambahSiswa(nis, nama, kelas, noOrtu) {
  try {
    db.prepare(
      'INSERT INTO siswa (nis, nama, kelas, no_ortu) VALUES (?, ?, ?, ?)'
    ).run(nis, nama, kelas, noOrtu || null);
    return { ok: true, pesan: `✅ Siswa ${nama} berhasil ditambahkan` };
  } catch (e) {
    return { ok: false, pesan: `❌ Gagal: ${e.message}` };
  }
}