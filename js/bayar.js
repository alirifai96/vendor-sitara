/* SITARA Vendor — bayar.js (v1.3.0): halaman bayar langganan publik untuk satu pondok.
 * QRIS DINAMIS: QRIS statis vendor diubah di browser menjadi QRIS dengan nominal terkunci (harga × bulan) — lihat js/qris.js. */
(function () {
  'use strict';
  var CFG = window.CONFIG || {}, el = document.getElementById('by');
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); };
  var rp = function (n) { return 'Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID'); };
  var BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var tgl = function (s) { s = String(s || ''); return s.length >= 10 ? Number(s.slice(8, 10)) + ' ' + BLN[Number(s.slice(5, 7)) - 1] + ' ' + s.slice(0, 4) : '-'; };
  /** Sama dengan aturan server: masih aktif → dari tanggal akhir; sudah habis → dari hari ini. */
  var tambahBulan = function (t, n) {
    var y = Number(t.slice(0, 4)), m = Number(t.slice(5, 7)) - 1 + n, d = Number(t.slice(8, 10));
    var ty = y + Math.floor(m / 12), tm = ((m % 12) + 12) % 12, maks = new Date(ty, tm + 1, 0).getDate();
    return ty + '-' + ('0' + (tm + 1)).slice(-2) + '-' + ('0' + Math.min(d, maks)).slice(-2);
  };
  var IK = {
    qr: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><rect x="7" y="7" width="4" height="4"/><path d="M14 7h3v3M14 14h3v3h-3zM7 14h4v3"/></svg>',
    salin: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>',
    unduh: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>',
    wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21l1.7-5A8.5 8.5 0 1 1 8 19.3z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1.2-1.4-2-.9-.8.8a4 4 0 0 1-2.4-2.4l.8-.8-.9-2z"/></svg>',
    bank: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10h18L12 4zM5 10v8M9.7 10v8M14.3 10v8M19 10v8M3 20h18"/></svg>',
    cek: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>'
  };
  var q = new URLSearchParams(location.search), kode = q.get('k') || '', token = q.get('t') || '';

  function gagal(judul, pesan) {
    el.innerHTML = '<div class="by-kartu by-gagal"><div class="by-merek"><img src="./img/logo-ikon.png" alt=""><b>SITARA</b></div><h1>' + esc(judul) + '</h1><p>' + esc(pesan) + '</p></div>';
  }
  function toast(t) {
    var x = document.createElement('div'); x.className = 'by-toast'; x.setAttribute('role', 'status'); x.textContent = t; document.body.appendChild(x);
    setTimeout(function () { x.classList.add('hilang'); }, 1800); setTimeout(function () { x.remove(); }, 2300);
  }
  function salin(t, lbl) {
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { toast(lbl + ' tersalin'); }, function () { window.prompt('Salin teks ini:', t); });
  }

  function tampil(d) {
    var p = d.pondok, v = d.vendor, unik = Number(p.unik) || 0, bb = p.bayar_bulan || {}, dibayar = function (n) { return Number(bb[n]) || n; }, rc = function (n) { return (p.rincian || {})[n] || { dibayar: dibayar(n), perintis: 0, normal: dibayar(n), harga_normal: p.harga, harga_perintis: p.harga, total: p.harga * dibayar(n) }; }, bulan = d.klaim && d.klaim.status === 'menunggu' ? d.klaim.bulan : 1, wa = String(v.wa || '').replace(/\D/g, '');
    var stTeks = p.status === 'tenggang' ? ['gagal', 'Masa tenggang sampai ' + tgl(p.batas)] : p.status === 'habis' ? ['gagal', 'Sudah berakhir ' + tgl(p.sampai)] : p.status === 'peringatan' ? ['tunggu', p.sisa === 0 ? 'Berakhir hari ini' : 'Berakhir ' + p.sisa + ' hari lagi · ' + tgl(p.sampai)]
      : p.status === 'aktif' ? ['ok', 'Aktif sampai ' + tgl(p.sampai)] : p.status === 'ditangguhkan' ? ['gagal', 'Layanan ditangguhkan'] : ['abu', 'Langganan berhenti'];
    var dasar = p.status === 'aktif' || p.status === 'peringatan' ? p.sampai : d.hari;
    document.title = 'Bayar langganan SITARA · ' + p.nama;
    el.innerHTML = '<div class="by-kartu">' +
      '<div class="by-kepala"><div class="by-merek"><img src="./img/logo-ikon.png" alt=""><b>SITARA</b>' + (v.nama && v.nama !== 'SITARA' ? '<small>' + esc(v.nama) + '</small>' : '') + '</div><span class="by-pil ' + stTeks[0] + '">' + esc(stTeks[1]) + '</span></div>' +
      '<div class="by-judul"><small>Tagihan langganan</small><h1>' + esc(p.nama) + '</h1><span>Kode pelanggan <b>' + esc(p.kode) + '</b></span></div>' +
      '<div id="byKlaim" aria-live="polite"></div>' +
      '<div class="by-blok"><div class="by-lbl">Lama perpanjangan</div><div class="by-seg" role="radiogroup" aria-label="Lama perpanjangan">' + [1, 3, 6, 12].map(function (n) { var gr = n - dibayar(n); return '<button type="button" role="radio" data-b="' + n + '" aria-checked="' + (n === 1) + '">' + n + ' bulan' + (gr > 0 ? '<small class="by-hemat">gratis ' + gr + ' bln</small>' : '') + '</button>'; }).join('') + '</div>' +
        (p.perintis_sampai ? '<p class="by-perintis">Harga perintis ' + esc(rp(p.harga)) + '/bulan berlaku sampai ' + esc(tgl(p.perintis_sampai)) + (p.harga_normal ? ' (harga normal ' + esc(rp(p.harga_normal)) + ')' : '') + '.</p>' : '') +
        '<div class="by-total"><div><small>Total dibayar</small><b id="byTotal"></b><span id="byRinci"></span></div><button type="button" class="by-btn kecil" id="byNom">' + IK.salin + ' Salin nominal</button></div>' +
        '<div class="by-baru" id="byBaru"></div></div>' +
      (d.qris_statis ? '<div class="by-blok by-qris"><div class="by-lbl">' + IK.qr + ' Bayar dengan QRIS</div><button type="button" class="by-qris-img" id="byQrisBesar" aria-label="Perbesar QRIS"><span class="by-qris-muat">Menyiapkan QRIS…</span></button>' +
        '<div class="by-qris-nom"><small>Nominal sudah terisi otomatis</small><b id="byQrisNom"></b>' + (d.qris_info && d.qris_info.nama ? '<span>a.n. ' + esc(d.qris_info.nama) + '</span>' : '') + '</div>' +
        '<ol class="by-langkah"><li>Buka aplikasi bank atau dompet digital, pilih <b>Bayar / Scan QRIS</b>.</li><li>Pindai kode di atas, atau unduh gambarnya lalu pilih dari galeri.</li><li>Periksa nominal <b id="byNom2"></b> dan nama penerima, lalu selesaikan pembayaran.</li></ol>' +
        '<a class="by-btn dua" id="byUnduh" download="QRIS-SITARA-' + esc(p.kode) + '.png" href="#">' + IK.unduh + ' Unduh gambar QRIS</a></div>'
      : d.qris ? '<div class="by-blok by-qris"><div class="by-lbl">' + IK.qr + ' Bayar dengan QRIS</div><button type="button" class="by-qris-img" id="byQrisBesar" aria-label="Perbesar QRIS"><img src="' + d.qris + '" alt="Kode QRIS pembayaran ' + esc(v.nama || 'SITARA') + '"></button>' +
        '<ol class="by-langkah"><li>Buka aplikasi bank atau dompet digital, pilih <b>Bayar / Scan QRIS</b>.</li><li>Pindai kode di atas (atau unduh gambarnya lalu pilih dari galeri).</li><li>Masukkan nominal <b id="byNom2"></b>, lalu selesaikan pembayaran.</li></ol>' +
        '<a class="by-btn dua" id="byUnduh" download="QRIS-SITARA-' + esc(p.kode) + '.' + (/^data:image\/png/.test(d.qris) ? 'png' : 'jpg') + '" href="' + d.qris + '">' + IK.unduh + ' Unduh gambar QRIS</a></div>' : '') +
      (v.rekening ? '<div class="by-blok"><div class="by-lbl">' + IK.bank + (d.qris ? ' Atau transfer bank' : ' Transfer bank') + '</div><div class="by-rek"><pre>' + esc(v.rekening) + '</pre><button type="button" class="by-btn kecil dua" id="byRek">' + IK.salin + ' Salin</button></div></div>' : '') +
      (!d.qris && !d.qris_statis && !v.rekening ? '<div class="by-blok"><p class="by-info">Vendor belum mencantumkan QRIS atau rekening. Hubungi vendor untuk cara pembayaran.</p></div>' : '') +
      '<div class="by-blok by-akhir"><button type="button" class="by-btn utama" id="bySudah">' + IK.cek + ' Saya sudah bayar</button>' +
        '<p class="by-catatan">' + IK.cek + '<span>' + esc(d.catatan || 'Tidak perlu mengirim bukti. Vendor mencocokkan nominal unik di rekening, lalu masa aktif diperpanjang otomatis.') + '</span></p>' +
        '</div>' +
      '<footer class="by-kaki">' + esc(v.nama || 'SITARA') + ' · Tagihan untuk ' + esc(p.nama) + '</footer></div>';

    var isi = function () {
      var r = rc(bulan), total = r.total + unik, sampaiBaru = dasar ? tambahBulan(dasar, bulan) : '';
      document.getElementById('byTotal').textContent = rp(total);
      document.getElementById('byRinci').innerHTML = (r.perintis && r.normal ? esc(rp(r.harga_perintis)) + ' × ' + r.perintis + ' bln perintis + ' + esc(rp(r.harga_normal)) + ' × ' + r.normal + ' bln' : r.perintis ? esc(rp(r.harga_perintis)) + ' × ' + r.perintis + ' bulan' : esc(rp(r.harga_normal)) + ' × ' + r.normal + ' bulan') + (r.dibayar < bulan ? ' (dapat ' + bulan + ' bulan)' : '') + (unik ? ' + kode unik <b class="by-unik">' + unik + '</b>' : '');
      document.getElementById('byBaru').innerHTML = sampaiBaru ? 'Setelah dibayar, masa aktif menjadi sampai <b>' + tgl(sampaiBaru) + '</b>' : '';
      var n2 = document.getElementById('byNom2'); if (n2) n2.textContent = rp(total);
      var qn = document.getElementById('byQrisNom'); if (qn) qn.textContent = rp(total);
      gambarQris(total);
      Array.prototype.forEach.call(el.querySelectorAll('[data-b]'), function (b) { b.setAttribute('aria-checked', String(Number(b.dataset.b) === bulan)); });
    };
    var kanvasQris = null;
    function gambarQris(total) {
      if (!d.qris_statis) return;
      var kotak = document.getElementById('byQrisBesar'), un = document.getElementById('byUnduh');
      window.QRIS.muatPustaka().then(function () {
        var teks = window.QRIS.dinamis(d.qris_statis, total); if (!teks) throw new Error('QRIS tidak dapat dibuat.');
        kanvasQris = window.QRIS.kanvas(teks, 720); kanvasQris.setAttribute('role', 'img'); kanvasQris.setAttribute('aria-label', 'QRIS ' + rp(total));
        kotak.innerHTML = ''; kotak.appendChild(kanvasQris);
        un.href = kanvasQris.toDataURL('image/png'); un.download = 'QRIS-SITARA-' + p.kode + '-' + total + '.png';
      }).catch(function (er) { kotak.innerHTML = '<span class="by-qris-muat">' + esc(er.message) + (v.rekening ? ' Gunakan transfer bank di bawah.' : '') + '</span>'; });
    }
    isi();
    el.querySelector('.by-seg').addEventListener('click', function (e) { var b = e.target.closest('[data-b]'); if (b) { bulan = Number(b.dataset.b); isi(); } });
    document.getElementById('byNom').addEventListener('click', function () { salin(String(rc(bulan).total + unik), 'Nominal'); });
    /* v1.4.0: "Saya sudah bayar" → klaim menunggu dicek vendor (tanpa kirim bukti) */
    var klaim = d.klaim, pantau = null;
    function tampilKlaim() {
      var box = document.getElementById('byKlaim'), btn = document.getElementById('bySudah'); if (!box) return;
      if (!klaim) { box.innerHTML = ''; btn.hidden = false; return; }
      var jam = String(klaim.waktu || '').replace('T', ' ').slice(0, 16);
      if (klaim.status === 'menunggu') {
        box.innerHTML = '<div class="by-status tunggu"><i class="by-titik"></i><div><b>Pembayaran sedang dicek vendor</b><span>' + esc(rp(klaim.nominal)) + ' · ' + klaim.bulan + ' bulan · dikirim ' + esc(tgl(jam)) + ' ' + esc(jam.slice(11)) + '</span><small>Halaman ini diperbarui otomatis. Salah pilih bulan? Pilih lagi lalu tekan "Saya sudah bayar".</small></div></div>';
        btn.innerHTML = IK.cek + ' Perbarui konfirmasi';
      } else if (klaim.status === 'cocok') {
        box.innerHTML = '<div class="by-status ok">' + IK.cek + '<div><b>Pembayaran diterima</b><span>' + esc(rp(klaim.nominal)) + ' · ' + klaim.bulan + ' bulan' + (klaim.sampai ? ' · aktif sampai ' + esc(tgl(klaim.sampai)) : '') + '</span><small>Terima kasih. SITARA pondok terbuka dalam ±2 menit.</small></div></div>';
        btn.innerHTML = IK.cek + ' Saya sudah bayar';
      } else {
        box.innerHTML = '<div class="by-status gagal"><b>!</b><div><b>Pembayaran belum dapat dicocokkan</b><span>' + esc(klaim.alasan || '') + '</span><small>Periksa nominal pembayaran, lalu tekan "Saya sudah bayar" lagi.</small></div></div>';
        btn.innerHTML = IK.cek + ' Saya sudah bayar';
      }
      clearInterval(pantau);
      if (klaim.status === 'menunggu') pantau = setInterval(function () {
        if (document.hidden) return;
        tanya('bayar.info', { k: kode, t: token }).then(function (x) { if (x.klaim && x.klaim.status !== 'menunggu') { klaim = x.klaim; if (klaim.status === 'cocok') location.reload(); else tampilKlaim(); } }).catch(function () { });
      }, 30000);
    }
    tampilKlaim();
    document.getElementById('bySudah').addEventListener('click', function () {
      var b = this, total = rc(bulan).total + unik;
      if (!window.confirm('Konfirmasi: Anda sudah membayar ' + rp(total) + ' (' + bulan + ' bulan)?\n\nPastikan nominalnya tepat sampai 3 angka terakhir agar mudah dicocokkan.')) return;
      b.disabled = true; var lama = b.innerHTML; b.innerHTML = 'Mengirim…';
      tanya('bayar.klaim', { k: kode, t: token, bulan: bulan }).then(function (x) { klaim = x.klaim; toast('Konfirmasi terkirim. Vendor akan mengecek.'); tampilKlaim(); document.getElementById('byKlaim').scrollIntoView({ behavior: 'smooth', block: 'center' }); })
        .catch(function (er) { toast(er.message || 'Gagal mengirim. Coba lagi.'); b.innerHTML = lama; }).then(function () { b.disabled = false; });
    });
    var r = document.getElementById('byRek'); if (r) r.addEventListener('click', function () { salin(v.rekening, 'Rekening'); });
    var qb = document.getElementById('byQrisBesar');
    if (qb) qb.addEventListener('click', function () {
      var lay = document.createElement('div'); lay.className = 'by-lapis'; lay.setAttribute('role', 'dialog'); lay.setAttribute('aria-label', 'QRIS diperbesar');
      var src = kanvasQris ? kanvasQris.toDataURL('image/png') : d.qris; if (!src) return;
      lay.innerHTML = '<img src="' + src + '" alt="QRIS"><button type="button" class="by-btn dua">Tutup</button>';
      var tutup = function () { lay.remove(); document.removeEventListener('keydown', esc1); }, esc1 = function (e) { if (e.key === 'Escape') tutup(); };
      lay.addEventListener('click', tutup); document.addEventListener('keydown', esc1); document.body.appendChild(lay);
    });
  }

  function tanya(action, payload) {
    return fetch(CFG.GAS_API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: action, payload: payload }) })
      .then(function (r) { return r.json(); }).then(function (j) { if (!j || !j.ok) throw new Error((j && j.error && j.error.message) || 'Gagal.'); return j.data; });
  }
  if (!kode || !token) return gagal('Tautan tidak lengkap', 'Buka tautan pembayaran yang dikirim vendor apa adanya, atau minta tautan baru.');
  if (!CFG.GAS_API_URL || /GANTI|XXXX/.test(CFG.GAS_API_URL)) return gagal('Halaman belum siap', 'Alamat server vendor belum diisi.');
  fetch(CFG.GAS_API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'bayar.info', payload: { k: kode, t: token } }) })
    .then(function (r) { return r.json(); })
    .then(function (j) { if (!j || !j.ok) return gagal('Tagihan tidak ditemukan', (j && j.error && j.error.message) || 'Tautan tidak dikenal.'); tampil(j.data); })
    .catch(function () { gagal('Tidak dapat terhubung', 'Periksa koneksi internet, lalu muat ulang halaman ini.'); });
})();
