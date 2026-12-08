// config.js
// Konfigurasi utama aplikasi

export default {
  // Nama sekolah
  sekolah: {
    nama: 'SMKN 2 Kec. Guguak',
    alamat: 'Kec. Guguak, Kab. Lima Puluh Kota, Sumatera Barat',
  },

  // Jam masuk sekolah (untuk deteksi terlambat)
  jamMasuk: '07:30:00',
  jamPulang: '14:00:00',

  // Server API
  port: process.env.PORT || 3000,

  // Path database
  dbPath: './data/absensi.db',

  // Prefix perintah bot
  prefix: '!',

  // Fitur notifikasi ke orang tua
  notifOrtu: true,
};