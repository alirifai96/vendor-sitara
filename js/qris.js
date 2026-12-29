/* SITARA Vendor — qris.js (v1.3.0): QRIS statis → QRIS dinamis (EMVCo TLV + CRC16-CCITT-FALSE), render QR, baca QR dari gambar.
 * Nominal dikunci di QR: Tag 01 = 12 dan Tag 54 = nominal, lalu CRC (Tag 63) dihitung ulang. Berjalan di browser. */
window.QRIS = (function () {
  'use strict';
  function crc16(str) {
    var crc = 0xffff;
    for (var i = 0; i < str.length; i++) {
      crc ^= str.charCodeAt(i) << 8;
      for (var j = 0; j < 8; j++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
    return ('000' + crc.toString(16).toUpperCase()).slice(-4);
  }
  function urai(raw) {
    var items = [], i = 0;
    while (i + 4 <= raw.length) {
      var tag = raw.slice(i, i + 2), len = parseInt(raw.slice(i + 2, i + 4), 10);
      if (!/^\d{2}$/.test(tag) || isNaN(len) || i + 4 + len > raw.length) return null;
      items.push({ tag: tag, val: raw.slice(i + 4, i + 4 + len) }); i += 4 + len;
    }
    return i === raw.length ? items : null;
  }
  function crcSah(q) { q = String(q || '').trim(); return q.length > 8 && q.slice(-8, -4) === '6304' && crc16(q.slice(0, -4)) === q.slice(-4).toUpperCase(); }
  /** Periksa string QRIS. Mengembalikan { ok, pesan, nama, kota, statis } */
  function periksa(q) {
    q = String(q || '').trim();
    if (!/^000201/.test(q)) return { ok: false, pesan: 'Ini bukan kode QRIS (tidak diawali 000201).' };
    if (!crcSah(q)) return { ok: false, pesan: 'Kode QRIS rusak atau terpotong (checksum tidak cocok).' };
    var it = urai(q.slice(0, -8)); if (!it) return { ok: false, pesan: 'Struktur kode QRIS tidak terbaca.' };
    var cari = function (t) { var x = it.filter(function (a) { return a.tag === t; })[0]; return x ? x.val : ''; };
    if (cari('58') !== 'ID' || cari('53') !== '360') return { ok: false, pesan: 'QRIS harus dalam Rupiah (Indonesia).' };
    if (!it.some(function (a) { return Number(a.tag) >= 26 && Number(a.tag) <= 51; })) return { ok: false, pesan: 'Data merchant tidak ditemukan di QRIS.' };
    return { ok: true, nama: cari('59'), kota: cari('60'), statis: cari('01') !== '12', nominal: Number(cari('54')) || 0 };
  }
  /** QRIS (statis atau dinamis lama) → QRIS dinamis dengan nominal terkunci. */
  function dinamis(statis, nominal) {
    var raw = String(statis || '').trim(), n = Math.round(Number(nominal) || 0);
    if (!raw || n <= 0) return null;
    var i63 = raw.lastIndexOf('6304'), body = i63 > -1 ? raw.slice(0, i63) : raw, it = urai(body);
    if (!it) return null;
    var hasil = [], ada01 = false, ada54 = false;
    it.forEach(function (x) {
      if (x.tag === '01') { hasil.push({ tag: '01', val: '12' }); ada01 = true; }
      else if (x.tag === '54') return;
      else if (x.tag === '58') { if (!ada54) { hasil.push({ tag: '54', val: String(n) }); ada54 = true; } hasil.push(x); }
      else hasil.push(x);
    });
    if (!ada01) hasil.splice(1, 0, { tag: '01', val: '12' });
    if (!ada54) hasil.push({ tag: '54', val: String(n) });
    var teks = hasil.map(function (x) { return x.tag + ('0' + x.val.length).slice(-2) + x.val; }).join('') + '6304';
    return teks + crc16(teks);
  }
  var lib = null;
  function muatPustaka() {
    if (window.qrcode) return Promise.resolve();
    return lib || (lib = new Promise(function (ok, gagal) { var s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js'; s.onload = ok; s.onerror = function () { lib = null; gagal(new Error('Pustaka QR gagal dimuat. Periksa internet.')); }; document.head.appendChild(s); }));
  }
  /** Gambar QR ke <canvas> (tajam, siap diunduh sebagai PNG). */
  function kanvas(teks, ukuran) {
    var q = window.qrcode(0, 'M'); q.addData(teks); q.make();
    var n = q.getModuleCount(), tepi = 4, sel = Math.max(4, Math.floor((ukuran || 720) / (n + tepi * 2))), sisi = sel * (n + tepi * 2);
    var c = document.createElement('canvas'); c.width = c.height = sisi; var x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, sisi, sisi); x.fillStyle = '#0F172A';
    for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect((k + tepi) * sel, (r + tepi) * sel, sel, sel);
    return c;
  }
  /** Baca kode QR dari berkas gambar (BarcodeDetector bawaan, cadangan jsQR). */
  function bacaGambar(berkas) {
    return new Promise(function (ok, gagal) {
      var img = new Image(), url = URL.createObjectURL(berkas);
      img.onerror = function () { gagal(new Error('Gambar tidak dapat dibuka.')); };
      img.onload = function () {
        var sk = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * sk); c.height = Math.round(img.height * sk);
        var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        var pakaiJsqr = function () {
          var jalan = function () { var r = window.jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height); r && r.data ? ok(r.data) : gagal(new Error('Kode QR tidak ditemukan di gambar. Gunakan gambar QRIS yang jelas dan tidak terpotong.')); };
          if (window.jsQR) return jalan();
          var s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js'; s.onload = jalan; s.onerror = function () { gagal(new Error('Pembaca QR gagal dimuat. Periksa internet.')); }; document.head.appendChild(s);
        };
        if ('BarcodeDetector' in window) {
          try { new window.BarcodeDetector({ formats: ['qr_code'] }).detect(c).then(function (r) { r && r[0] && r[0].rawValue ? ok(r[0].rawValue) : pakaiJsqr(); }, pakaiJsqr); } catch (e) { pakaiJsqr(); }
        } else pakaiJsqr();
      };
      img.src = url;
    });
  }
  return { crc16: crc16, urai: urai, crcSah: crcSah, periksa: periksa, dinamis: dinamis, muatPustaka: muatPustaka, kanvas: kanvas, bacaGambar: bacaGambar };
})();
