# 🎓 Sistem Absensi Barcode + Bot WhatsApp
### SMKN 2 Kec. Guguak

Sistem absensi sekolah berbasis **Barcode/QR Code** yang terintegrasi dengan **Bot WhatsApp** untuk notifikasi otomatis ke orang tua dan rekap kehadiran real-time.

---

## 📋 Fitur

- ✅ **Scan Barcode/QR Code** kartu pelajar untuk absensi
- ✅ **Bot WhatsApp** untuk absen manual & rekap via chat
- ✅ **Notifikasi otomatis** ke orang tua saat siswa hadir
- ✅ **REST API** untuk integrasi scanner hardware
- ✅ **Deteksi terlambat** otomatis berdasarkan jam masuk
- ✅ **Rekap harian, per tanggal, & statistik per siswa**
- ✅ **Database SQLite** ringan, tanpa server DB terpisah
- ✅ **Multi-perintah bot**: `!absen`, `!rekap`, `!cek`, `!siswa`, dll

---

## 🛠️ Teknologi

| Komponen | Teknologi |
|----------|-----------|
| Runtime | Node.js v18+ |
| Bahasa | JavaScript (ESM) |
| Bot WhatsApp | [@whiskeysockets/baileys](https://github.com/WhiskeySockets/Baileys) |
| Database | SQLite (better-sqlite3) |
| QR Code | qrcode |
| Web Server | Express.js |

---

## 🚀 Instalasi

### 1. Clone Repository

```bash
git clone https://github.com/username/absensi-wa-smkn2guguak.git
cd absensi-wa-smkn2guguak
```

### 2. Install Dependency

```bash
npm install
```

### 3. Jalankan Bot WhatsApp

```bash
npm start
```

QR Code akan muncul di terminal. Scan dengan **WhatsApp → Perangkat Tertaut → Tautkan Perangkat**.

### 4. Generate QR Code Kartu Siswa

```bash
npm run barcode
```

Hasil QR tersimpan di `data/qr_<NIS>.png`. Print dan bagikan ke siswa.

---

## 💬 Perintah Bot WhatsApp

Kirim pesan ke nomor bot:

| Perintah | Fungsi |
|----------|--------|
| `!help` | Menampilkan menu bantuan |
| `!absen <NIS>` | Absen manual berdasarkan NIS |
| `!rekap` | Rekap absensi hari ini |
| `!rekap 2026-12-07` | Rekap absensi tanggal tertentu |
| `!cek <NIS>` | Riwayat & statistik absensi siswa |
| `!siswa` | Daftar semua siswa terdaftar |
| `!tambah NIS\|Nama\|Kelas\|NoOrtu` | Tambah siswa baru |

**Contoh:**
```
!absen 2024001
!rekap
!cek 2024001
!tambah 2024006|Andi Wijaya|X RPL 2|6281234567890
```

---

## 🌐 REST API

### `POST /scan`
Scan barcode (kirim NIS).

```bash
curl -X POST http://localhost:3000/scan \
  -H "Content-Type: application/json" \
  -d '{"nis":"2024001"}'
```

Response:
```json
{
  "ok": true,
  "pesan": "✅ Absensi Berhasil...",
  "siswa": { "nis": "2024001", "nama": "Ahmad Fauzi", "kelas": "X RPL 1" },
  "status": "HADIR",
  "jam": "07:15:22"
}
```

### `GET /rekap`
Rekap absensi hari ini.

### `GET /rekap/:tanggal`
Rekap absensi per tanggal (`YYYY-MM-DD`).

### `GET /siswa`
Daftar semua siswa.

---

## 📁 Struktur Project

```
absensi-wa-smkn2guguak/
├── index.js          # Entry point — Bot WA + API Server
├── database.js       # Setup database SQLite
├── absensi.js        # Logika absensi & rekap
├── barcode.js        # Generator QR Code siswa
├── config.js         # Konfigurasi aplikasi
├── cli-scan.js       # Simulasi scanner via terminal
├── package.json
├── .gitignore
├── README.md
└── data/
    ├── absensi.db    # (dibuat otomatis, tidak di-commit)
    ├── auth/         # (sesi WA, tidak di-commit)
    └── qr_*.png      # (kartu QR, tidak di-commit)
```

---

## ⚙️ Konfigurasi

Edit file `config.js`:

```javascript
export default {
  sekolah: {
    nama: 'SMKN 2 Kec. Guguak',
    alamat: 'Kec. Guguak, Kab. Lima Puluh Kota, Sumatera Barat',
  },
  jamMasuk: '07:30:00',   // siswa lewat jam ini → TERLAMBAT
  port: 3000,
  prefix: '!',
  notifOrtu: true,
};
```

---

## ⚠️ Catatan Penting

- **Nomor orang tua** harus format internasional tanpa `+` (contoh: `6281234567890`).
- Folder `data/auth/` berisi sesi WhatsApp — **jangan di-commit** ke Git.
- File `data/absensi.db` juga **jangan di-commit** (sudah ada di `.gitignore`).
- Untuk produksi, gunakan **VPS** dengan IP stabil.
- WhatsApp bot berjalan sebagai nomor pribadi — sebaiknya gunakan **nomor khusus bot**.

---

## 🐛 Troubleshooting

| Masalah | Solusi |
|---------|--------|
| QR tidak muncul | Pastikan Node.js v18+, jalankan ulang `npm start` |
| Bot disconnect terus | Hapus `data/auth/`, jalankan ulang, scan ulang |
| `better-sqlite3` gagal compile | Install build tools: `apt install build-essential python3` |
| Notif ortu tidak terkirim | Cek format nomor (harus `628xxx`, tanpa `+` atau `0` di depan) |

---

## 📌 Roadmap

- [ ] Dashboard web admin (React/Vue)
- [ ] Scan langsung dari kamera HP via web
- [ ] Export rekap ke Excel/PDF
- [ ] Integrasi WhatsApp Business API (official)
- [ ] Multi-role (admin, guru, siswa)

---

## 👨‍💻 Author

**M Nouval Habibilah**
SMKN 2 Kec. Guguak

---

## 📜 Lisensi

MIT License — bebas digunakan untuk keperluan pendidikan.