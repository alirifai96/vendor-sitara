/* SITARA Vendor — daftar.js (v1.7.0): landing page & pendaftaran mandiri pondok. Memanggil daftar.info & daftar.kirim (publik). */
(function () {
  'use strict';
  var CFG = window.CONFIG || {}, t0 = Date.now();
  var rp = function (n) { return 'Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID'); };
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); };
  var siap = function () { return CFG.GAS_API_URL && !/GANTI|XXXX/.test(CFG.GAS_API_URL); };
  function api(action, payload) {
    return fetch(CFG.GAS_API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: action, payload: payload || {} }) })
      .then(function (r) { return r.json(); });
  }
  function semua(sel, fn) { Array.prototype.forEach.call(document.querySelectorAll(sel), fn); }

  /* v1.7.0: paket harga (Kecil/Sedang/Besar), tahunan hemat, harga perintis, dari Pengaturan konsol */
  var INFO = { paket: null, gratis: 2, perintis: null, batas_kecil: 150, batas_sedang: 1000 }, periode = 'bulan';
  function gambarHarga() {
    var pr = INFO.perintis && INFO.perintis.sisa > 0 ? INFO.perintis : null, bayar = 12 - INFO.gratis;
    semua('[data-paket]', function (kartu) {
      var b = kartu.querySelector('[data-harga-bulan]'), bulan = Number(b.getAttribute('data-harga-bulan')), tahun = Number(b.getAttribute('data-harga-tahun'));
      var info = INFO.paket && INFO.paket.filter(function (x) { return x.kode === kartu.getAttribute('data-paket'); })[0];
      if (info) { bulan = info.bulan; tahun = info.tahun; kartu.querySelector('[data-santri]').textContent = info.santri; }
      var promo = pr && info ? info.perintis : 0, coret = kartu.querySelector('[data-coret]'), ket = kartu.querySelector('[data-ket]');
      var nP = pr ? Math.min(pr.bulan, bayar) : 0;   // v1.7.1: tahunan → harga perintis hanya untuk bulan dalam masa perintis
      var normal = periode === 'bulan' ? bulan : tahun, jadi = promo ? (periode === 'bulan' ? promo : promo * nP + bulan * (bayar - nP)) : normal;
      b.textContent = rp(jadi);
      kartu.querySelector('[data-per]').textContent = periode === 'bulan' ? '/ bulan' : '/ tahun';
      coret.hidden = !promo; coret.textContent = promo ? rp(normal) : '';
      ket.textContent = promo && periode === 'tahun' ? (nP >= bayar ? 'Harga perintis, bayar ' + bayar + ' bulan dapat 12 bulan' : nP + ' bulan harga perintis + ' + (bayar - nP) + ' bulan harga normal, dapat 12 bulan')
        : promo ? 'Harga perintis ' + pr.bulan + ' bulan pertama, lalu ' + rp(bulan) + ' / bulan'
        : periode === 'bulan' ? 'atau ' + rp(tahun) + ' / tahun (hemat ' + INFO.gratis + ' bulan)' : 'setara ' + rp(Math.round(tahun / 12)) + ' / bulan';
    });
    semua('[data-periode]', function (el) { el.setAttribute('aria-checked', String(el.getAttribute('data-periode') === periode)); });
  }
  semua('[data-periode]', function (el) { el.addEventListener('click', function () { periode = el.getAttribute('data-periode'); gambarHarga(); }); });
  function isiInfo(d) {
    if (d.paket) { INFO.paket = d.paket; INFO.batas_kecil = d.batas_kecil; INFO.batas_sedang = d.batas_sedang; }
    if (d.gratis_tahunan != null) { INFO.gratis = d.gratis_tahunan; semua('[data-hemat]', function (el) { el.textContent = 'hemat ' + d.gratis_tahunan + ' bulan'; el.hidden = !d.gratis_tahunan; }); }
    if (d.perintis) {
      INFO.perintis = d.perintis; var pr = d.perintis, box = document.getElementById('perintis');
      if (box) box.hidden = !(pr.sisa > 0 && pr.diskon > 0);
      semua('[data-perintis-diskon]', function (el) { el.textContent = pr.diskon; });
      semua('[data-perintis-bulan]', function (el) { el.textContent = pr.bulan; });
      semua('[data-perintis-kuota]', function (el) { el.textContent = pr.kuota; });
      semua('[data-perintis-sisa]', function (el) { el.textContent = 'Tersisa ' + pr.sisa + ' dari ' + pr.kuota + ' tempat.'; });
    }
    if (d.setup != null) semua('[data-setup]', function (el) { el.textContent = rp(d.setup); });
    if (d.coba) {
      semua('[data-coba-teks]', function (el) { el.textContent = 'Coba gratis ' + d.coba + ' hari, tanpa kartu kredit'; });
      semua('[data-coba-btn]', function (el) { el.textContent = 'Daftar & coba gratis ' + d.coba + ' hari'; });
    }
    if (d.tenggang) semua('[data-tenggang-baris]', function (el) { el.hidden = false; el.querySelector('[data-tenggang-teks]').textContent = 'Masa tenggang ' + d.tenggang + ' hari setelah langganan habis'; });
    if (d.vendor) semua('[data-vendor]', function (el) { el.textContent = d.vendor; });
    gambarHarga(); saranPaket();
  }
  /* Saran paket di formulir dari jumlah santri */
  function saranPaket() {
    var inp = document.getElementById('fSantri'), out = document.getElementById('saranPaket'); if (!inp || !out) return;
    var n = Number(String(inp.value).replace(/\D/g, '')); if (!n) { out.textContent = ''; return; }
    var k = n <= INFO.batas_kecil ? 'Kecil' : n <= INFO.batas_sedang ? 'Sedang' : 'Besar';
    var info = INFO.paket && INFO.paket.filter(function (x) { return x.kode === k; })[0], pr = INFO.perintis && INFO.perintis.sisa > 0;
    var h = info ? (pr ? info.perintis : info.bulan) : Number(document.querySelector('[data-paket="' + k + '"] [data-harga-bulan]').getAttribute('data-harga-bulan'));
    out.textContent = 'Paket ' + (k === 'Besar' ? 'Besar / Yayasan' : k) + ' · ' + rp(h) + ' / bulan' + (pr ? ' (harga perintis)' : '') + ' setelah masa coba.';
  }
  var fS = document.getElementById('fSantri'); if (fS) fS.addEventListener('input', saranPaket);
  gambarHarga();
  if (siap()) api('daftar.info').then(function (j) { if (j && j.ok) isiInfo(j.data); }).catch(function () { });

  /* Formulir */
  var form = document.getElementById('formDaftar'), tombol = document.getElementById('kirim'), umum = document.getElementById('galatUmum');
  function bersihkan() {
    semua('#formDaftar .salah', function (el) { el.classList.remove('salah'); });
    semua('#formDaftar .pesan', function (el) { el.remove(); });
    umum.hidden = true; umum.textContent = '';
  }
  function tandai(nama, pesan) {
    var inp = form.querySelector('[name="' + nama + '"]'); if (!inp) return;
    var wadah = inp.closest('.f') || inp.closest('.f-setuju'); if (!wadah) return;
    wadah.classList.add('salah');
    if (wadah.classList.contains('f')) { var p = document.createElement('span'); p.className = 'pesan'; p.textContent = pesan; wadah.appendChild(p); }
    inp.setAttribute('aria-invalid', 'true');
  }
  function periksa(d) {
    var f = {};
    if (d.nama_pondok.length < 5) f.nama_pondok = 'Tulis nama lengkap pondok.';
    if (d.kota.length < 3) f.kota = 'Tulis kabupaten/kota.';
    if (d.kontak_nama.length < 3) f.kontak_nama = 'Tulis nama pengelola.';
    if (!/^(\+?62|0)8\d{7,12}$/.test(d.wa.replace(/[\s-]/g, ''))) f.wa = 'Contoh: 081234567890';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) f.email = 'Email tidak valid.';
    if (!d.setuju) f.setuju = 'Centang persetujuan.';
    return f;
  }
  form.addEventListener('input', function (e) { var w = e.target.closest('.salah'); if (w) { w.classList.remove('salah'); var p = w.querySelector('.pesan'); if (p) p.remove(); e.target.removeAttribute('aria-invalid'); } });
  form.addEventListener('submit', function (e) {
    e.preventDefault(); bersihkan();
    var v = function (n) { var el = form.querySelector('[name="' + n + '"]'); return el ? String(el.value || '').trim() : ''; };
    var d = { nama_pondok: v('nama_pondok'), alamat: v('alamat'), kota: v('kota'), jumlah_santri: v('jumlah_santri').replace(/\D/g, ''), kontak_nama: v('kontak_nama'), jabatan: v('jabatan'),
      wa: v('wa'), email: v('email').toLowerCase(), catatan: v('catatan'), situs: v('situs'), setuju: form.querySelector('[name=setuju]').checked, lama: Date.now() - t0 };
    var salah = periksa(d);
    if (Object.keys(salah).length) { Object.keys(salah).forEach(function (k) { tandai(k, salah[k]); }); var pertama = form.querySelector('.salah input, .salah textarea'); if (pertama) pertama.focus(); return; }
    if (!siap()) { umum.hidden = false; umum.textContent = 'Halaman pendaftaran belum terhubung ke server. Silakan coba lagi nanti.'; return; }
    tombol.disabled = true; tombol.textContent = 'Mengirim…';
    api('daftar.kirim', d).then(function (j) {
      if (j && j.ok) return selesai(d, j.data || {});
      var er = (j && j.error) || {};
      if (er.fields) Object.keys(er.fields).forEach(function (k) { tandai(k, er.fields[k]); });
      umum.hidden = false; umum.textContent = er.message || 'Pendaftaran gagal dikirim. Coba lagi.';
    }).catch(function () {
      umum.hidden = false; umum.textContent = 'Tidak dapat terhubung ke server. Periksa internet lalu coba lagi.';
    }).then(function () { tombol.disabled = false; tombol.textContent = 'Kirim pendaftaran'; });
  });
  function selesai(d, r) {
    form.innerHTML = '<div class="sukses" role="status"><div class="bulat"><svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg></div>' +
      '<h3>' + (r.diperbarui ? 'Pendaftaran diperbarui' : 'Pendaftaran terkirim') + '</h3>' +
      '<p>Terima kasih, <b>' + esc(d.kontak_nama) + '</b>. Pendaftaran <b>' + esc(d.nama_pondok) + '</b> sudah kami terima.</p>' +
      '<p>Setelah diperiksa, tautan aplikasi dikirim ke WhatsApp <b>' + esc(d.wa) + '</b>. Masuklah dengan email <b>' + esc(d.email) + '</b> sebagai Admin' + (r.coba ? ', dan masa coba ' + r.coba + ' hari dimulai.' : '.') + '</p></div>';
    form.scrollIntoView({ block: 'center' });
  }
})();
