// index.js
// Entry point: Bot WhatsApp + API Server

import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
} from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import pino from 'pino';
import express from 'express';
import qrcodeTerminal from 'qrcode-terminal';
import config from './config.js';
import {
  catatAbsensi,
  rekapHariIni,
  rekapTanggal,
  rekapSiswa,
  daftarSiswa,
  tambahSiswa,
} from './absensi.js';

const logger = pino({ level: 'silent' });
let sock = null;

// ============================================
//  BOT WHATSAPP
// ============================================
async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState('./data/auth');
  const { version } = await fetchLatestBaileysVersion();

  sock = makeWASocket({
    version,
    logger,
    printQRInTerminal: false,
    auth: state,
    browser: ['Absensi SMKN2Guguak', 'Chrome', '1.0.0'],
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      console.log('\n📱 Scan QR berikut dengan WhatsApp:\n');
      qrcodeTerminal.generate(qr, { small: true });
    }

    if (connection === 'close') {
      const code = new Boom(lastDisconnect?.error)?.output?.statusCode;
      const shouldReconnect = code !== DisconnectReason.loggedOut;
      console.log('❌ Koneksi terputus. Reconnect:', shouldReconnect);
      if (shouldReconnect) startBot();
      else console.log('🚪 Logout. Hapus folder data/auth lalu jalankan ulang.');
    } else if (connection === 'open') {
      console.log('✅ Bot WhatsApp terhubung!\n');
    }
  });

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;
    const msg = messages[0];
    if (!msg.message || msg.key.fromMe) return;

    const from = msg.key.remoteJid;
    const text =
      msg.message.conversation ||
      msg.message.extendedTextMessage?.text ||
      '';
    const cmd = text.trim().toLowerCase();
    const p = config.prefix;

    try {
      // ---- MENU ----
      if (cmd === `${p}help` || cmd === `${p}menu`) {
        await sock.sendMessage(from, {
          text:
            `*🤖 BOT ABSENSI ${config.sekolah.nama}*\n\n` +
            `*Perintah tersedia:*\n` +
            `• \`${p}absen <NIS>\` — Absen manual\n` +
            `• \`${p}rekap\` — Rekap absensi hari ini\n` +
            `• \`${p}rekap <YYYY-MM-DD>\` — Rekap tanggal tertentu\n` +
            `• \`${p}cek <NIS>\` — Riwayat absensi siswa\n` +
            `• \`${p}siswa\` — Daftar semua siswa\n` +
            `• \`${p}tambah <NIS>|<Nama>|<Kelas>|<NoOrtu>\` — Tambah siswa\n` +
            `• \`${p}help\` — Bantuan`,
        });
      }

      // ---- ABSEN ----
      else if (cmd.startsWith(`${p}absen `)) {
        const nis = cmd.split(' ')[1];
        const hasil = catatAbsensi(nis);
        await sock.sendMessage(from, { text: hasil.pesan });

        // Notif ke orang tua
        if (hasil.ok && config.notifOrtu && hasil.siswa.no_ortu) {
          const jidOrtu = `${hasil.siswa.no_ortu}@s.whatsapp.com`;
          await sock
            .sendMessage(jidOrtu, {
              text:
                `📢 *Notifikasi Kehadiran*\n\n` +
                `Ananda *${hasil.siswa.nama}* (${hasil.siswa.kelas}) ` +
                `telah hadir di sekolah pukul ${hasil.jam.slice(0, 5)} WIB.\n` +
                `Status: ${hasil.status}\n\n` +
                `— ${config.sekolah.nama}`,
            })
            .catch(() =>
              console.log('⚠️ Gagal kirim notif ke', hasil.siswa.no_ortu)
            );
        }
      }

      // ---- REKAP ----
      else if (cmd === `${p}rekap`) {
        const { tanggal, rows } = rekapHariIni();
        await kirimRekap(from, tanggal, rows);
      } else if (cmd.startsWith(`${p}rekap `)) {
        const tanggal = cmd.split(' ')[1];
        if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) {
          await sock.sendMessage(from, {
            text: `❌ Format tanggal salah. Contoh: ${p}rekap 2026-12-07`,
          });
          return;
        }
        const { rows } = rekapTanggal(tanggal);
        await kirimRekap(from, tanggal, rows);
      }

      // ---- CEK SISWA ----
      else if (cmd.startsWith(`${p}cek `)) {
        const nis = cmd.split(' ')[1];
        const data = rekapSiswa(nis);
        if (!data) {
          await sock.sendMessage(from, { text: '❌ NIS tidak ditemukan.' });
          return;
        }
        let txt =
          `👤 *${data.siswa.nama}*\n` +
          `NIS   : ${data.siswa.nis}\n` +
          `Kelas : ${data.siswa.kelas}\n\n` +
          `📊 *Statistik:*\n`;
        if (data.stat.length === 0) txt += '- Belum ada data\n';
        else data.stat.forEach((s) => (txt += `• ${s.status}: ${s.jumlah} hari\n`));

        txt += `\n📅 *Riwayat 30 terakhir:*\n`;
        if (data.rows.length === 0) txt += '- Belum ada absensi\n';
        else
          data.rows.forEach(
            (r) => (txt += `• ${r.tanggal} ${r.jam} — ${r.status}\n`)
          );

        await sock.sendMessage(from, { text: txt });
      }

      // ---- DAFTAR SISWA ----
      else if (cmd === `${p}siswa`) {
        const list = daftarSiswa();
        if (list.length === 0) {
          await sock.sendMessage(from, { text: 'Belum ada siswa terdaftar.' });
          return;
        }
        let txt = `👥 *DAFTAR SISWA (${list.length})*\n\n`;
        list.forEach((s, i) => {
          txt += `${i + 1}. ${s.nama} — ${s.kelas} (${s.nis})\n`;
        });
        await sock.sendMessage(from, { text: txt });
      }

      // ---- TAMBAH SISWA ----
      else if (cmd.startsWith(`${p}tambah `)) {
        const parts = text.slice(p.length + 7).split('|').map((x) => x.trim());
        if (parts.length < 3) {
          await sock.sendMessage(from, {
            text: `❌ Format: ${p}tambah NIS|Nama|Kelas|NoOrtu\nContoh: ${p}tambah 2024006|Andi|X RPL 1|6281234567890`,
          });
          return;
        }
        const hasil = tambahSiswa(parts[0], parts[1], parts[2], parts[3]);
        await sock.sendMessage(from, { text: hasil.pesan });
      }
    } catch (e) {
      console.error('Error handler:', e);
      await sock.sendMessage(from, { text: `❌ Error: ${e.message}` });
    }
  });
}

async function kirimRekap(from, tanggal, rows) {
  if (rows.length === 0) {
    await sock.sendMessage(from, {
      text: `📭 Belum ada absensi tanggal *${tanggal}*.`,
    });
    return;
  }
  let txt = `📊 *REKAP ABSENSI ${tanggal}*\n\n`;
  rows.forEach((r, i) => {
    txt += `${i + 1}. ${r.nama} (${r.kelas}) — ${r.jam.slice(0, 5)} [${r.status}]\n`;
  });
  txt += `\n✅ Total hadir: *${rows.length}* siswa`;
  await sock.sendMessage(from, { text: txt });
}

// ============================================
//  API SERVER (untuk scanner barcode)
// ============================================
const app = express();
app.use(express.json());

// Health check
app.get('/', (req, res) => {
  res.json({
    app: 'Absensi Barcode Bot WA',
    sekolah: config.sekolah.nama,
    status: 'running',
    botConnected: sock !== null,
  });
});

// Endpoint scan barcode
app.post('/scan', async (req, res) => {
  const { nis, status } = req.body;
  if (!nis) return res.status(400).json({ ok: false, pesan: 'NIS wajib diisi' });

  const hasil = catatAbsensi(nis, status);
  res.json(hasil);

  // Notif ortu
  if (hasil.ok && config.notifOrtu && hasil.siswa?.no_ortu && sock) {
    const jid = `${hasil.siswa.no_ortu}@s.whatsapp.com`;
    await sock
      .sendMessage(jid, {
        text:
          `📢 *Notifikasi Kehadiran*\n\n` +
          `Ananda *${hasil.siswa.nama}* (${hasil.siswa.kelas}) ` +
          `telah hadir pukul ${hasil.jam.slice(0, 5)} WIB.\n` +
          `Status: ${hasil.status}`,
      })
      .catch(() => {});
  }
});

// Endpoint rekap
app.get('/rekap', (req, res) => res.json(rekapHariIni()));
app.get('/rekap/:tanggal', (req, res) =>
  res.json(rekapTanggal(req.params.tanggal))
);

// Endpoint daftar siswa
app.get('/siswa', (req, res) => res.json(daftarSiswa()));

// Jalankan server
app.listen(config.port, () => {
  console.log(`🌐 API scan  : http://localhost:${config.port}`);
  console.log(`📌 Contoh   : POST /scan  { "nis": "2024001" }`);
  console.log(`📊 Rekap    : GET  /rekap\n`);
});

// Jalankan bot
startBot();