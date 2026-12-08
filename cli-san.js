// cli-scan.js
// Simulasi scan barcode dari terminal

import readline from 'readline';
import { catatAbsensi } from './absensi.js';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

console.log('📷 SCANNER ABSENSI (simulasi)');
console.log('Ketik NIS lalu tekan Enter. Ketik "exit" untuk keluar.\n');

rl.on('line', (input) => {
  const nis = input.trim();
  if (nis.toLowerCase() === 'exit') {
    rl.close();
    process.exit(0);
  }
  if (!nis) return;
  const hasil = catatAbsensi(nis);
  console.log(hasil.pesan, '\n');
});