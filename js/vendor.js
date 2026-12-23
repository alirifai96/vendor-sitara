/* SITARA Vendor — vendor.js: konsol Super Admin (pondok pelanggan, masa aktif, pembayaran manual, kunci lisensi).
 * Memakai core.js, ikon.js, dan style.css dari SITARA (komponen & tampilan yang sama). */
aksiBaca('auth.config auth.boot dash.data pondok.list pondok.detail bayar.list pengaturan.get admin.list');
var VERSI_VENDOR = '1.0.0';
var MENU_V = [
  { id: 'dashboard', label: 'Ringkasan', ikon: 'dashboard' },
  { id: 'pondok', label: 'Pondok pelanggan', ikon: 'masjid' },
  { id: 'bayar', label: 'Pembayaran', ikon: 'pembayaran' },
  { id: 'pengaturan', label: 'Pengaturan', ikon: 'pengaturan' },
  { id: 'admin', label: 'Admin vendor', ikon: 'pengguna' }
];
var ST_V = { aktif: ['ok', 'Aktif'], peringatan: ['tunggu', 'Segera habis'], habis: ['gagal', 'Habis'], ditangguhkan: ['gagal', 'Ditangguhkan'], berhenti: ['abu', 'Berhenti'] };
function pilV(s) { var x = ST_V[s] || ['abu', s]; return '<span class="pil ' + x[0] + '">' + esc(x[1]) + '</span>'; }
function sisaTeks(p) { if (p.sisa == null) return '-'; return p.sisa < 0 ? 'lewat ' + Math.abs(p.sisa) + ' hari' : p.sisa === 0 ? 'berakhir hari ini' : p.sisa + ' hari lagi'; }
function salin(t, lbl) { (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { UI.toast((lbl || 'Teks') + ' tersalin.'); }, function () { window.prompt('Salin teks ini:', t); }); }
function waPengingat(p, v) {
  var w = String(p.wa || '').replace(/\D/g, ''); if (!w) return '';
  var teks = 'Assalamu\'alaikum ' + (p.kontak_nama || 'Bapak/Ibu') + ',\n\nLangganan SITARA ' + p.nama + ' (kode ' + p.kode + ') ' + (p.sisa < 0 ? 'telah berakhir pada ' : 'akan berakhir pada ') + tgl(p.aktif_sampai) + '.' +
    (p.sisa < 0 ? ' Saat ini aplikasi tidak dapat digunakan.' : ' Setelah tanggal tersebut aplikasi tidak dapat digunakan.') + '\n\nBiaya perpanjangan ' + rp(p.harga) + ' per bulan.' + (v && v.rekening ? '\nPembayaran ke: ' + v.rekening : '') + '\n\nMohon kirim bukti transfer ke nomor ini. Terima kasih.\n— ' + ((v && v.nama) || 'SITARA');
  return 'https://wa.me/' + w + '?text=' + encodeURIComponent(teks);
}
function kpiV(x) { return '<div class="lp-kpi">' + x.map(function (k) { return '<div class="lpk ' + (k[3] || '') + '"><small>' + esc(k[0]) + '</small><b>' + esc(k[1]) + '</b>' + (k[2] ? '<span>' + esc(k[2]) + '</span>' : '') + '</div>'; }).join('') + '</div>'; }

/* ---------- Aplikasi (dipakai Router di core.js) ---------- */
var App = {
  menu: [],
  boleh: function (id) { return !!Halaman[id] && App.menu.indexOf(id) > -1; },
  awal: function () { return 'dashboard'; },
  judul: function (j) { var el = $('#judul'); if (el) el.textContent = j; document.title = j + ' · Konsol Vendor SITARA'; },
  tandaiMenu: function (id) { $$('[data-menu]').forEach(function (a) { a.classList.toggle('aktif', a.dataset.menu === id); }); App.laci(false); },
  laci: function (buka) { var s = $('#sisi'), l = $('#latarLaci'); if (!s) return; s.classList.toggle('buka', !!buka); if (l) l.classList.toggle('buka', !!buka); },
  mulai: function () {
    if (location.hash === '#darurat') return App.login(true);
    if (!Sesi.muat()) return App.login(false);
    API.panggil('auth.boot', {}).then(function (b) { Sesi.terapkanBoot(b); App.shell(); Router.tampilkan(); }).catch(function (er) { if (er.code === 'AUTH_REQUIRED') { Sesi.hapus(); App.login(false); } else { App.login(false); UI.galat(er); } });
  },
  masuk: function (d) { Sesi.simpan(d.token, d.me); Sesi.terapkanBoot(d); location.hash = '#/dashboard'; App.shell(); Router.tampilkan(); },
  login: function (darurat) {
    document.body.innerHTML = '<div id="progres"></div><div class="login v-login"><div class="login-kiri"><div class="logo-blok"><div class="logo"><img src="./img/logo-putih.png" alt=""></div><div><b>SITARA</b><div style="opacity:.75;font-size:13px">Konsol Vendor</div></div></div>' +
      '<div><span class="chip-emas">Khusus Super Admin</span><h1 style="margin-top:14px">Langganan SITARA</h1><p>Kelola pondok pelanggan, masa aktif, pembayaran bulanan, dan kunci lisensi dari satu tempat.</p></div><div style="opacity:.6;font-size:12px">SITARA Vendor v' + VERSI_VENDOR + '</div></div>' +
      '<div class="login-kanan"><div class="kartu-login">' + (darurat ?
        '<h2>Akses darurat</h2><p class="sub">Hanya bila login Google belum bisa dipakai. Setiap percobaan tercatat.</p><form id="fDar" class="grid"><div class="f"><label>Nama pengguna</label><input class="in" name="username" autocomplete="off" required></div><div class="f"><label>Kata sandi</label><input class="in" type="password" name="password" required></div><button class="btn penuh">Masuk</button></form><p style="text-align:center;margin-top:14px"><a href="#" id="kembali">← Masuk dengan Google</a></p>' :
        '<h2>Masuk ke konsol</h2><p class="sub">Gunakan akun Google yang terdaftar sebagai admin vendor.</p><div id="gbtn">' + UI.sk(44) + '</div><p style="text-align:center;margin-top:18px;font-size:13px"><a href="#darurat" id="keDarurat">Akses darurat</a></p>') +
      '</div></div></div>';
    if (darurat) {
      $('#kembali').addEventListener('click', function (e) { e.preventDefault(); location.hash = ''; App.login(false); });
      $('#fDar').addEventListener('submit', function (e) { e.preventDefault(); var f = UI.form(e.target); UI.tombolSibuk($('button', e.target), T('auth.darurat', f).then(function (d) { App.masuk(d); })).catch(UI.galat); });
      return;
    }
    $('#keDarurat').addEventListener('click', function (e) { e.preventDefault(); location.hash = '#darurat'; App.login(true); });
    GoogleMasuk.pasang($('#gbtn'), function (cred) { T('auth.google', { idToken: cred }).then(App.masuk).catch(UI.galat); });
  },
  shell: function () {
    var b = Sesi.boot; App.menu = b.menu;
    document.body.innerHTML = '<div id="progres"></div><div class="shell"><aside class="sisi" id="sisi"></aside><div class="utama"><header class="atas"><button class="btn ikon burger" id="burger" aria-label="Menu">' + ikon('menu') + '</button><div class="judul" id="judul">Konsol Vendor</div>' +
      '<div class="kanan"><span class="pil ' + (b.me.peran === 'SUPER_ADMIN' ? 'ok' : 'info') + '">' + (b.me.peran === 'SUPER_ADMIN' ? 'Super Admin' : 'Staf vendor') + '</span><div class="avatar" title="' + esc(b.me.nama) + '">' + esc(inisial(b.me.nama)) + '</div><span class="nama-user" style="font-weight:600">' + esc(b.me.nama) + '</span></div></header><main id="isi"></main></div></div><nav class="navbawah" id="navbawah"></nav>';
    var h = '<div class="merek"><img class="logo" src="./img/logo-ikon.png" alt=""><div><b>SITARA</b><small>Konsol Vendor · ' + esc(b.vendor.nama) + '</small></div><button type="button" class="tutup-laci" id="tutupLaci" aria-label="Tutup menu">' + ikon('tutup') + '</button></div><div class="grup">Langganan</div>';
    MENU_V.forEach(function (m) { if (App.boleh(m.id)) h += '<a href="#/' + m.id + '" data-menu="' + m.id + '">' + ikon(m.ikon) + '<span>' + esc(m.label) + '</span></a>'; });
    $('#sisi').innerHTML = h + '<div class="bawah"><a href="#" id="keluar">' + ikon('keluar') + '<span>Keluar</span></a></div>';
    $('#navbawah').innerHTML = MENU_V.slice(0, 3).map(function (m) { return '<a href="#/' + m.id + '" data-menu="' + m.id + '">' + ikon(m.ikon) + '<span>' + esc(m.label.split(' ')[0]) + '</span></a>'; }).join('') + '<a href="#" id="keluarHp">' + ikon('keluar') + '<span>Keluar</span></a>';
    var l = document.createElement('div'); l.id = 'latarLaci'; l.className = 'latar-laci'; document.body.appendChild(l); l.addEventListener('click', function () { App.laci(false); });
    $('#burger').addEventListener('click', function () { App.laci(true); }); $('#tutupLaci').addEventListener('click', function () { App.laci(false); });
    var keluar = function (e) { e.preventDefault(); UI.konfirmasi('Keluar dari konsol?', 'Sesi di perangkat ini diakhiri.', 'Keluar').then(function (y) { if (!y) return; T('auth.keluar', {}).catch(function () { }).then(function () { Sesi.hapus(); location.hash = ''; location.reload(); }); }); };
    $('#keluar').addEventListener('click', keluar); $('#keluarHp').addEventListener('click', keluar);
  }
};
document.addEventListener('DOMContentLoaded', App.mulai);
window.addEventListener('hashchange', function () { if (Sesi.boot && location.hash.indexOf('#/') === 0) Router.tampilkan(); });

/* ---------- Ringkasan ---------- */
Router.daftar('dashboard', {
  judul: 'Ringkasan', muat: function () { return [['dash.data', {}]]; },
  render: function (ctx) {
    return Q('dash.data', {}).then(function (d) {
      if (ctx.basi()) return;
      var aktif = d.hitung.aktif + d.hitung.peringatan, naik = d.bulan_lalu ? Math.round((d.bulan_ini - d.bulan_lalu) / d.bulan_lalu * 100) : null;
      var baris = function (p) { var wa = waPengingat(p, {}); return '<div class="v-tagih"><div class="v-t-isi"><b>' + esc(p.nama) + '</b><small>' + esc(p.kode) + ' · ' + tgl(p.aktif_sampai) + ' · ' + sisaTeks(p) + '</small></div>' + pilV(p.status) + '<div class="v-t-aksi"><a class="btn kecil dua" href="#/pondok/' + p.id + '">Buka</a>' + (wa ? '<a class="btn kecil" href="' + wa + '" target="_blank" rel="noopener">' + ikon('pesan', 'k') + ' Ingatkan</a>' : '') + '</div></div>'; };
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Ringkasan langganan</h1><p>Per ' + tgl(d.hari) + ' · peringatan ' + d.peringatan + ' hari sebelum masa aktif habis.</p></div>' + (Sesi.is('SUPER_ADMIN') ? '<div class="aksi"><a class="btn" href="#/pondok?baru=1">' + ikon('tambah', 'k') + ' Tambah pondok</a></div>' : '') + '</div>' +
        kpiV([['Pondok aktif', aktif + ' / ' + d.total, d.hitung.peringatan + ' segera habis', 'ok'], ['Perlu ditagih', String(d.tagih.length), d.hitung.habis + ' sudah habis', d.hitung.habis ? 'gagal' : d.tagih.length ? 'tunggu' : 'ok'], ['Pendapatan bulan ini', rp(d.bulan_ini), naik == null ? 'bulan lalu ' + rp(d.bulan_lalu) : (naik >= 0 ? '▲ ' : '▼ ') + Math.abs(naik) + '% dari bulan lalu', ''], ['Pendapatan bulanan berjalan', rp(d.mrr), 'dari pondok yang aktif', '']]) +
        '<div class="lp-grafik2"><div class="kartu lp-gk"><div class="kartu-kepala"><h3>Pendapatan 12 bulan</h3></div><div class="lp-gisi">' + Grafik.batang(d.seri.map(function (x) { return { l: BULAN[Number(x.bulan.slice(5, 7)) - 1], v: x.v }; })) + '</div></div>' +
        '<div class="kartu lp-gk"><div class="kartu-kepala"><h3>Status pondok</h3></div><div class="lp-gisi">' + Grafik.batangH([['aktif', '#16A34A'], ['peringatan', '#D4A017'], ['habis', '#DC2626'], ['ditangguhkan', '#F87171'], ['berhenti', '#94A3B8']].map(function (s) { return { l: ST_V[s[0]][1], v: d.hitung[s[0]], w: s[1] }; }), { persen: false }).replace(/Rp\s?/g, '') + '</div></div></div>' +
        '<div class="kartu mb"><div class="kartu-kepala"><h3>Perlu ditagih</h3><div class="kanan"><span class="pil garis">' + d.tagih.length + ' pondok</span></div></div><div class="v-daftar">' + (d.tagih.length ? d.tagih.map(baris).join('') : UI.kosong('Semua pondok aman', 'Tidak ada yang habis atau segera habis.', 'centang')) + '</div></div>' +
        (d.diam.length ? '<div class="kartu mb"><div class="kartu-kepala"><h3>Tidak melapor lebih dari 2 hari</h3></div><p class="v-cat">Server SITARA pondok ini belum menghubungi server lisensi. Mungkin belum dipasang, belum diisi kuncinya, atau sedang tidak terhubung.</p><div class="v-daftar">' + d.diam.map(function (p) { return '<div class="v-tagih"><div class="v-t-isi"><b>' + esc(p.nama) + '</b><small>' + esc(p.kode) + ' · cek terakhir ' + (p.cek_terakhir ? tgl(p.cek_terakhir, true) : 'belum pernah') + '</small></div><a class="btn kecil dua" href="#/pondok/' + p.id + '">Buka</a></div>'; }).join('') + '</div></div>' : '') +
        '<div class="kartu"><div class="kartu-kepala"><h3>Pembayaran terbaru</h3><div class="kanan"><a href="#/bayar">Semua</a></div></div>' + (d.terbaru.length ? '<table class="t"><thead><tr><th>No.</th><th>Pondok</th><th>Tanggal</th><th class="n">Bulan</th><th class="n">Nominal</th></tr></thead><tbody>' + d.terbaru.map(function (x) { return '<tr><td>' + esc(x.no) + '</td><td>' + esc(x.pondok) + '</td><td>' + tgl(x.tanggal) + '</td><td class="n">' + x.bulan + '</td><td class="n">' + rp(x.nominal) + '</td></tr>'; }).join('') + '</tbody></table>' : UI.kosong('Belum ada pembayaran', '', 'pembayaran')) + '</div>';
    });
  }
});

/* ---------- Pondok ---------- */
var Pondok = {
  form: function (p, info) {
    p = p || {}; var baru = !p.id;
    UI.modal({ judul: baru ? 'Tambah pondok pelanggan' : 'Ubah data pondok', lebar: 640, ok: baru ? 'Simpan & lanjut' : 'Simpan',
      isi: '<form class="grid g2">' +
        '<div class="f" style="grid-column:1/-1"><label>Nama pondok</label><input class="in" name="nama" value="' + esc(p.nama || '') + '" placeholder="Pondok Pesantren …" required></div>' +
        '<div class="f" style="grid-column:1/-1"><label>Alamat</label><input class="in" name="alamat" value="' + esc(p.alamat || '') + '"></div>' +
        '<div class="f"><label>Nama kontak (pengelola)</label><input class="in" name="kontak_nama" value="' + esc(p.kontak_nama || '') + '"></div>' +
        '<div class="f"><label>WhatsApp kontak</label><input class="in" name="wa" inputmode="tel" value="' + esc(p.wa || '') + '" placeholder="08…"></div>' +
        '<div class="f"><label>Email</label><input class="in" name="email" type="email" value="' + esc(p.email || '') + '"></div>' +
        '<div class="f"><label>Alamat aplikasi SITARA pondok</label><input class="in" name="url_aplikasi" value="' + esc(p.url_aplikasi || '') + '" placeholder="https://…"></div>' +
        '<div class="f"><label>Paket</label><input class="in" name="paket" value="' + esc(p.paket || 'Bulanan') + '"></div>' +
        '<div class="f"><label>Harga per bulan</label><div class="rp-in"><input class="in" name="harga" inputmode="numeric" value="' + ((p.harga || (info && info.harga)) ? Number(p.harga || info.harga).toLocaleString('id-ID') : '') + '"></div></div>' +
        (baru ? '<div class="f"><label>Aktif sampai (awal)</label><input class="in" type="date" name="aktif_sampai" value="' + (info ? (function () { var d = new Date(); d.setDate(d.getDate() + (info.masa_coba || 30)); return d.toISOString().slice(0, 10); })() : '') + '"><small class="sub">Bawaan: masa coba ' + ((info && info.masa_coba) || 30) + ' hari.</small></div>' : '') +
        '<div class="f" style="grid-column:1/-1"><label>Catatan</label><textarea class="in" name="catatan" rows="2">' + esc(p.catatan || '') + '</textarea></div></form>',
      siap: function (el) { UI.rpInput($('[name=harga]', el)); },
      saatOk: function (el) { var f = UI.form(el); f.id = p.id || ''; f.harga = angka(f.harga); return T('pondok.simpan', f).then(function (r) { UI.toast(baru ? 'Pondok ditambahkan. Kode: ' + r.kode : 'Data pondok disimpan.'); if (baru) { location.hash = '#/pondok/' + r.id; setTimeout(function () { Pondok.kunci({ id: r.id, kode: r.kode }, true); }, 400); } else Router.muatUlang(); }); } });
  },
  bayar: function (p) {
    var bulanIni = function (n) { var base = p.aktif_sampai && p.sisa >= 0 ? p.aktif_sampai : hariIni(), y = Number(base.slice(0, 4)), m = Number(base.slice(5, 7)) - 1 + n, d = Number(base.slice(8, 10)); y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; var akhir = new Date(y, m + 1, 0).getDate(); return y + '-' + ('0' + (m + 1)).slice(-2) + '-' + ('0' + Math.min(d, akhir)).slice(-2); };
    UI.modal({ judul: 'Catat pembayaran', sub: p.nama + ' · ' + p.kode, ok: 'Simpan pembayaran',
      isi: '<form class="grid g2"><div class="f"><label>Jumlah bulan</label><select class="in" name="bulan">' + [1, 2, 3, 6, 12].map(function (n) { return '<option value="' + n + '">' + n + ' bulan</option>'; }).join('') + '</select></div>' +
        '<div class="f"><label>Nominal diterima</label><div class="rp-in"><input class="in" name="nominal" inputmode="numeric" value="' + (p.harga ? p.harga.toLocaleString('id-ID') : '') + '"></div></div>' +
        '<div class="f"><label>Metode</label><select class="in" name="metode"><option value="transfer">Transfer bank</option><option value="tunai">Tunai</option><option value="lainnya">Lainnya</option></select></div>' +
        '<div class="f"><label>Tanggal diterima</label><input class="in" type="date" name="tanggal_terima" value="' + hariIni() + '" max="' + hariIni() + '"></div>' +
        '<div class="f" style="grid-column:1/-1"><label>Catatan / no. referensi</label><input class="in" name="catatan" placeholder="mis. transfer BSI a.n. Yayasan…"></div>' +
        (p.status === 'ditangguhkan' ? '<label class="cek" style="grid-column:1/-1"><input type="checkbox" name="aktifkan" checked> Aktifkan kembali layanan (saat ini ditangguhkan)</label>' : '') +
        '<div class="alert info" style="grid-column:1/-1" id="vbInfo"></div></form>',
      siap: function (el) {
        var nom = $('[name=nominal]', el); UI.rpInput(nom);
        var segar = function () { var n = Number($('[name=bulan]', el).value); $('#vbInfo', el).innerHTML = ikon('info') + '<div>Masa aktif: <b>' + (p.aktif_sampai ? tgl(p.aktif_sampai) : '-') + '</b> → <b>' + tgl(bulanIni(n)) + '</b>' + (p.sisa < 0 ? ' (dihitung dari hari ini karena sudah habis)' : '') + '.</div>'; };
        $('[name=bulan]', el).addEventListener('change', function () { var n = Number(this.value); if (p.harga) nom.value = (p.harga * n).toLocaleString('id-ID'); segar(); }); segar();
      },
      saatOk: function (el) { var f = UI.form(el); f.id_pondok = p.id; f.nominal = angka(f.nominal); return T('bayar.catat', f).then(function (r) { UI.toast('Tersimpan ' + r.no + '. Aktif s.d. ' + tgl(r.sampai_sesudah) + '. SITARA pondok terbuka dalam ±2 menit, atau minta pondok menekan "Periksa lagi".'); Router.muatUlang(); }); } });
  },
  kunci: function (p, baru) {
    var lanjut = function () {
      T('pondok.kunci', { id: p.id, ganti: !baru }).then(function (k) {
        var url = CFG.GAS_API_URL, baris = [['LISENSI_URL', url], ['LISENSI_KODE', k.kode], ['LISENSI_KUNCI', k.kunci]];
        UI.modal({ judul: 'Kunci lisensi ' + k.kode, sub: 'Hanya ditampilkan sekali. Simpan sekarang.', ok: 'Sudah saya pasang', kaki: '<button class="btn" data-tutup>Sudah saya pasang</button>',
          isi: '<div class="alert tunggu mb">' + ikon('peringatan') + '<div>Kunci ini rahasia. Jangan kirim lewat grup. Bila hilang, buat kunci baru (kunci lama otomatis tidak berlaku).</div></div>' +
            '<p style="margin:0 0 8px">Di proyek <b>Apps Script SITARA pondok ini</b>: ⚙ <b>Setelan proyek</b> → <b>Script Properties</b> → tambahkan:</p>' +
            '<div class="v-prop">' + baris.map(function (b) { return '<div><code>' + b[0] + '</code><span title="' + esc(b[1]) + '">' + esc(b[1]) + '</span><button class="btn kecil dua" data-salin="' + esc(b[1]) + '">' + ikon('salin', 'k') + '</button></div>'; }).join('') + '</div>' +
            '<p style="margin:12px 0 0">Lalu jalankan fungsi <code>cekLisensiSekarang</code> dari editor. Log harus menulis <b>✅ Lisensi terhubung</b>.</p>',
          siap: function (el) { el.addEventListener('click', function (e) { var b = e.target.closest('[data-salin]'); if (b) salin(b.dataset.salin, 'Nilai'); }); } });
        Router.muatUlang();
      }).catch(UI.galat);
    };
    if (baru) return lanjut();
    UI.konfirmasi('Buat kunci baru?', 'Kunci lama ' + p.kode + ' langsung tidak berlaku. SITARA pondok terblokir sampai kunci baru dipasang di Script Properties-nya.', 'Buat kunci baru', true).then(function (y) { if (y) lanjut(); });
  },
  status: function (p, st) {
    var judul = { ditangguhkan: 'Tangguhkan layanan', berhenti: 'Hentikan langganan', aktif: 'Aktifkan kembali' }[st];
    UI.modal({ judul: judul, sub: p.nama, ok: judul, isi: (st === 'aktif' ? '<p>Pondok bisa memakai SITARA lagi selama masa aktif masih berlaku (' + tgl(p.aktif_sampai) + ').</p>' : '<div class="alert gagal mb">' + ikon('peringatan') + '<div>Semua pengguna SITARA pondok ini langsung melihat layar <b>Gagal!</b> pada pengecekan berikutnya (±1 jam, atau segera saat mereka menekan Periksa lagi).</div></div><div class="f"><label>Alasan</label><input class="in" name="alasan" placeholder="mis. tunggakan 2 bulan" required></div>'),
      saatOk: function (el) { return T('pondok.status', { id: p.id, status: st, alasan: (($('[name=alasan]', el) || {}).value || '') }).then(function () { UI.toast('Status diperbarui.'); Router.muatUlang(); }); } });
  },
  koreksi: function (p) {
    UI.modal({ judul: 'Koreksi masa aktif', sub: p.nama, ok: 'Simpan koreksi', isi: '<div class="grid"><div class="f"><label>Aktif sampai</label><input class="in" type="date" name="sampai" value="' + esc(p.aktif_sampai) + '"></div><div class="f"><label>Alasan koreksi</label><input class="in" name="alasan" placeholder="mis. kompensasi gangguan server 3 hari" required></div></div>',
      saatOk: function (el) { return T('pondok.aturSampai', { id: p.id, sampai: $('[name=sampai]', el).value, alasan: $('[name=alasan]', el).value }).then(function () { UI.toast('Masa aktif dikoreksi.'); Router.muatUlang(); }); } });
  }
};
Router.daftar('pondok', {
  judul: 'Pondok pelanggan', judulAnak: 'Detail',
  muat: function (q, arg) { return arg && arg[0] ? [['pondok.detail', { id: arg[0] }]] : [['pondok.list', {}]]; },
  render: function (ctx) { return ctx.arg && ctx.arg[0] ? Pondok.detail(ctx) : Pondok.daftar(ctx); }
});
Pondok.daftar = function (ctx) {
  return Q('pondok.list', {}).then(function (d) {
    if (ctx.basi()) return;
    var st = ctx.st; st.f = st.f || '';
    var hit = {}; d.rows.forEach(function (r) { hit[r.status] = (hit[r.status] || 0) + 1; });
    ctx.el.innerHTML = '<div class="kepala"><div><h1>Pondok pelanggan</h1><p>' + d.rows.length + ' pondok · klik baris untuk detail, pembayaran, dan kunci lisensi.</p></div>' + (Sesi.is('SUPER_ADMIN') ? '<div class="aksi"><button class="btn" id="vTambah">' + ikon('tambah', 'k') + ' Tambah pondok</button></div>' : '') + '</div>' +
      '<div class="kartu"><div class="saring" style="flex-wrap:wrap;gap:10px"><div class="lp-preset">' + [['', 'Semua', d.rows.length]].concat(Object.keys(ST_V).map(function (k) { return [k, ST_V[k][1], hit[k] || 0]; })).map(function (x) { return '<button data-f="' + x[0] + '" class="' + (st.f === x[0] ? 'aktif' : '') + '">' + x[1] + ' <span style="opacity:.6">' + x[2] + '</span></button>'; }).join('') + '</div><div class="input-ik cari" style="flex:1 1 220px">' + ikon('cari') + '<input class="in" id="vCari" placeholder="Cari nama, kode, kontak…"></div></div><div id="vTbl"></div></div>';
    var t = new Tabel({ el: $('#vTbl', ctx.el), per: 25, cari: ['nama', 'kode', 'kontak_nama', 'wa', 'email'], urut: 'sisa', kosong: 'Belum ada pondok',
      klik: function (r) { location.hash = '#/pondok/' + r.id; },
      kartu: function (r) { return UI.itemHp({ judul: r.nama, sub: r.kode + ' · s.d. ' + tgl(r.aktif_sampai) + ' · ' + sisaTeks(r), pil: pilV(r.status), kanan: rp(r.harga), kananSub: '/bulan' }); },
      kolom: [{ judul: 'Pondok', urut: 'nama', isi: function (r) { return '<b>' + esc(r.nama) + '</b><div class="sub">' + esc(r.kode) + (r.kontak_nama ? ' · ' + esc(r.kontak_nama) : '') + '</div>'; } },
        { judul: 'Aktif sampai', urut: 'sisa', isi: function (r) { return tgl(r.aktif_sampai) + '<div class="sub">' + sisaTeks(r) + '</div>'; } },
        { judul: 'Status', isi: function (r) { return pilV(r.status); } },
        { judul: 'Harga', n: 1, urut: 'harga', isi: function (r) { return rp(r.harga); } },
        { judul: 'Lisensi', isi: function (r) { return !r.punya_kunci ? '<span class="pil tunggu">Belum ada kunci</span>' : r.cek_terakhir ? '<span class="sub">cek ' + tgl(r.cek_terakhir, true) + (r.versi ? ' · v' + esc(r.versi) : '') + '</span>' : '<span class="pil abu">Belum melapor</span>'; } }] });
    t.saring.status = st.f; t.pasangCari($('#vCari', ctx.el)); t.isi(d.rows);
    $$('[data-f]', ctx.el).forEach(function (b) { b.addEventListener('click', function () { st.f = b.dataset.f; t.saring.status = st.f; $$('[data-f]', ctx.el).forEach(function (x) { x.classList.toggle('aktif', x === b); }); t.hal = 1; t.gambar(); }); });
    var tb = $('#vTambah', ctx.el); if (tb) tb.addEventListener('click', function () { Pondok.form(null, d); });
    if (/baru=1/.test(location.hash) && tb) { history.replaceState(null, '', '#/pondok'); Pondok.form(null, d); }
  });
};
Pondok.detail = function (ctx) {
  return Q('pondok.detail', { id: ctx.arg[0] }).then(function (d) {
    if (ctx.basi()) return;
    var p = d.pondok, sa = Sesi.is('SUPER_ADMIN'), wa = waPengingat(p, d.vendor);
    App.judul(p.nama);
    var persen = p.sisa == null ? 0 : Math.max(0, Math.min(100, Math.round(p.sisa / 31 * 100)));
    ctx.el.innerHTML = '<div class="kepala"><div><a href="#/pondok" class="v-kembali">' + ikon('kiri', 'k') + ' Semua pondok</a><h1>' + esc(p.nama) + '</h1><p>' + esc(p.kode) + (p.alamat ? ' · ' + esc(p.alamat) : '') + '</p></div><div class="aksi">' +
        (p.status !== 'berhenti' ? '<button class="btn" id="vBayar">' + ikon('pembayaran', 'k') + ' Catat pembayaran</button>' : '') + (wa ? '<a class="btn dua" href="' + wa + '" target="_blank" rel="noopener">' + ikon('pesan', 'k') + ' Kirim pengingat</a>' : '') + '</div></div>' +
      '<div class="v-hero ' + (ST_V[p.status] || ['abu'])[0] + '"><div><small>Masa aktif</small><b>' + (p.aktif_sampai ? tgl(p.aktif_sampai) : '-') + '</b><span>' + sisaTeks(p) + '</span></div><div>' + pilV(p.status) + (p.alasan_status ? '<small style="display:block;margin-top:6px">' + esc(p.alasan_status) + '</small>' : '') + '</div>' +
        '<div class="v-bar"><i style="width:' + persen + '%"></i></div><div class="v-hero-k"><span>' + rp(p.harga) + ' / bulan · ' + esc(p.paket) + '</span><span>Total dibayar ' + rp(p.total_bayar) + '</span></div></div>' +
      '<div class="lb-grid">' +
        '<section class="kartu lb-bag"><div class="kartu-kepala"><h3>Kontak</h3>' + (sa ? '<div class="kanan"><button class="btn kecil dua" id="vUbah">' + ikon('ubah', 'k') + ' Ubah</button></div>' : '') + '</div><div class="lb-isi"><table class="lb-kv"><tbody>' +
          [['Pengelola', p.kontak_nama], ['WhatsApp', p.wa ? '+' + p.wa : ''], ['Email', p.email], ['Aplikasi', p.url_aplikasi ? '<a href="' + esc(p.url_aplikasi) + '" target="_blank" rel="noopener">' + esc(p.url_aplikasi.replace(/^https:\/\//, '')) + '</a>' : ''], ['Catatan', p.catatan], ['Terdaftar', tgl(p.dibuat)]].map(function (r) { return '<tr><td>' + r[0] + '</td><td class="n" style="white-space:normal">' + (r[0] === 'Aplikasi' ? r[1] || '-' : esc(r[1] || '-')) + '</td></tr>'; }).join('') + '</tbody></table></div></section>' +
        '<section class="kartu lb-bag"><div class="kartu-kepala"><h3>Lisensi & server pondok</h3></div><div class="lb-isi"><table class="lb-kv"><tbody>' +
          [['Kunci lisensi', p.punya_kunci ? 'Sudah dibuat' : 'Belum dibuat'], ['Cek terakhir', p.cek_terakhir ? tgl(p.cek_terakhir, true) : 'Belum pernah'], ['Versi SITARA', p.versi || '-'], ['Santri aktif', p.jumlah_santri ? p.jumlah_santri.toLocaleString('id-ID') : '-']].map(function (r) { return '<tr><td>' + r[0] + '</td><td class="n">' + esc(r[1]) + '</td></tr>'; }).join('') + '</tbody></table>' +
          (sa ? '<div class="aksi mt" style="display:flex;flex-wrap:wrap;gap:8px"><button class="btn kecil' + (p.punya_kunci ? ' dua' : '') + '" id="vKunci">' + ikon('gembok', 'k') + (p.punya_kunci ? ' Buat kunci baru' : ' Buat kunci lisensi') + '</button><button class="btn kecil dua" id="vKoreksi">' + ikon('jam', 'k') + ' Koreksi masa aktif</button>' +
            (p.status_atur === 'aktif' ? '<button class="btn kecil dua" data-st="ditangguhkan">' + ikon('blokir', 'k') + ' Tangguhkan</button>' : '<button class="btn kecil" data-st="aktif">' + ikon('centang', 'k') + ' Aktifkan kembali</button>') + (p.status_atur !== 'berhenti' ? '<button class="btn kecil dua" data-st="berhenti">Hentikan langganan</button>' : '') + '</div>' : '') + '</div></section>' +
        '<section class="kartu lb-bag lebar"><div class="kartu-kepala"><h3>Riwayat pembayaran</h3><div class="kanan"><span class="pil garis">' + d.bayar.length + '</span></div></div>' + (d.bayar.length ? '<div class="tabel-bungkus"><table class="t"><thead><tr><th>No.</th><th>Diterima</th><th class="n">Bulan</th><th class="n">Nominal</th><th>Masa aktif</th><th>Metode</th><th>Status</th>' + (sa ? '<th></th>' : '') + '</tr></thead><tbody>' +
          d.bayar.map(function (b, i) { return '<tr><td><b>' + esc(b.no) + '</b><div class="sub">' + esc(b.catatan || '') + '</div></td><td>' + tgl(b.tanggal) + '</td><td class="n">' + b.bulan + '</td><td class="n">' + rp(b.nominal) + '</td><td>' + (b.sebelum ? tgl(b.sebelum) : '-') + ' → ' + tgl(b.sesudah) + '</td><td>' + esc(b.metode) + '</td><td>' + (b.status === 'sah' ? '<span class="pil ok">Sah</span>' : '<span class="pil abu" title="' + esc(b.alasan_batal || '') + '">Dibatalkan</span>') + '</td>' + (sa ? '<td>' + (b.status === 'sah' && i === d.bayar.findIndex(function (x) { return x.status === 'sah'; }) ? '<button class="btn kecil dua" data-batal="' + b.id + '">Batalkan</button>' : '') + '</td>' : '') + '</tr>'; }).join('') + '</tbody></table></div>' : UI.kosong('Belum ada pembayaran', 'Catat pembayaran saat pondok mentransfer biaya langganan.', 'pembayaran')) + '</section>' +
      '</div>';
    var on = function (id, fn) { var b = $(id, ctx.el); if (b) b.addEventListener('click', fn); };
    on('#vBayar', function () { Pondok.bayar(p); }); on('#vUbah', function () { Pondok.form(p); }); on('#vKunci', function () { Pondok.kunci(p, !p.punya_kunci); }); on('#vKoreksi', function () { Pondok.koreksi(p); });
    $$('[data-st]', ctx.el).forEach(function (b) { b.addEventListener('click', function () { Pondok.status(p, b.dataset.st); }); });
    $$('[data-batal]', ctx.el).forEach(function (b) { b.addEventListener('click', function () {
      UI.modal({ judul: 'Batalkan pembayaran', sub: 'Masa aktif dikembalikan ke tanggal sebelum pembayaran ini.', ok: 'Batalkan pembayaran', isi: '<div class="f"><label>Alasan</label><input class="in" name="alasan" required placeholder="mis. salah input / dobel"></div>',
        saatOk: function (el) { return T('bayar.batal', { id: b.dataset.batal, alasan: $('[name=alasan]', el).value }).then(function (r) { UI.toast('Dibatalkan. Aktif s.d. ' + tgl(r.sampai) + '.'); Router.muatUlang(); }); } }); }); });
  });
};

/* ---------- Pembayaran ---------- */
Router.daftar('bayar', {
  judul: 'Pembayaran', muat: function () { return [['bayar.list', { bulan: hariIni().slice(0, 7) }]]; },
  render: function (ctx) {
    var st = ctx.st; if (st.bulan === undefined) st.bulan = hariIni().slice(0, 7);
    return Q('bayar.list', { bulan: st.bulan }).then(function (d) {
      if (ctx.basi()) return;
      var sah = d.rows.filter(function (r) { return r.status === 'sah'; });
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Pembayaran langganan</h1><p>Dicatat manual oleh Super Admin atau staf vendor setelah dana diterima.</p></div></div>' +
        kpiV([['Diterima', rp(sah.reduce(function (a, r) { return a + r.nominal; }, 0)), sah.length + ' pembayaran', 'ok'], ['Pondok membayar', String(Object.keys(sah.reduce(function (m, r) { m[r.id_pondok] = 1; return m; }, {})).length), st.bulan ? periodeTeks(st.bulan) : 'semua waktu', ''], ['Bulan langganan terjual', String(sah.reduce(function (a, r) { return a + r.bulan; }, 0)), '', ''], ['Dibatalkan', String(d.rows.length - sah.length), '', d.rows.length - sah.length ? 'tunggu' : '']]) +
        '<div class="kartu"><div class="saring" style="gap:10px;flex-wrap:wrap"><label class="lp-f"><span>Bulan diterima</span><input class="in" type="month" id="vBln" value="' + esc(st.bulan || '') + '"></label><button class="btn dua kecil" id="vSemua">' + (st.bulan ? 'Tampilkan semua waktu' : 'Bulan ini saja') + '</button><div class="input-ik cari" style="flex:1 1 220px">' + ikon('cari') + '<input class="in" id="vCari" placeholder="Cari pondok atau nomor…"></div></div><div id="vTbl"></div></div>';
      var t = new Tabel({ el: $('#vTbl', ctx.el), per: 25, cari: ['no', 'pondok', 'kode', 'catatan'], kosong: 'Belum ada pembayaran pada periode ini', klik: function (r) { location.hash = '#/pondok/' + r.id_pondok; },
        kartu: function (r) { return UI.itemHp({ judul: r.pondok, sub: r.no + ' · ' + tgl(r.tanggal) + ' · ' + r.bulan + ' bln', kanan: rp(r.nominal), pil: r.status === 'sah' ? '' : '<span class="pil abu">Batal</span>' }); },
        kolom: [{ judul: 'No.', isi: function (r) { return '<b>' + esc(r.no) + '</b>'; } }, { judul: 'Pondok', urut: 'pondok', isi: function (r) { return esc(r.pondok) + '<div class="sub">' + esc(r.kode) + '</div>'; } }, { judul: 'Diterima', urut: 'tanggal', isi: function (r) { return tgl(r.tanggal); } },
          { judul: 'Bulan', n: 1, isi: function (r) { return r.bulan; } }, { judul: 'Nominal', n: 1, urut: 'nominal', isi: function (r) { return rp(r.nominal); } }, { judul: 'Masa aktif baru', isi: function (r) { return tgl(r.sesudah); } }, { judul: 'Metode', isi: function (r) { return esc(r.metode); } }, { judul: 'Dicatat', isi: function (r) { return '<span class="sub">' + esc(r.oleh) + '</span>'; } },
          { judul: 'Status', isi: function (r) { return r.status === 'sah' ? '<span class="pil ok">Sah</span>' : '<span class="pil abu">Dibatalkan</span>'; } }] });
      t.pasangCari($('#vCari', ctx.el)); t.isi(d.rows);
      $('#vBln', ctx.el).addEventListener('change', function () { st.bulan = this.value; Router.tampilkan({ diam: true }); });
      $('#vSemua', ctx.el).addEventListener('click', function () { st.bulan = st.bulan ? '' : hariIni().slice(0, 7); Router.tampilkan({ diam: true }); });
    });
  }
});

/* ---------- Pengaturan ---------- */
Router.daftar('pengaturan', {
  judul: 'Pengaturan', muat: function () { return [['pengaturan.get', {}]]; },
  render: function (ctx) {
    return Q('pengaturan.get', {}).then(function (d) {
      if (ctx.basi()) return;
      var urut = ['NAMA_VENDOR', 'WA_VENDOR', 'EMAIL_VENDOR', 'REKENING', 'HARGA_BAWAAN', 'MASA_PERINGATAN', 'MASA_COBA'];
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Pengaturan vendor</h1><p>Nama dan kontak vendor tampil di layar "Gagal!" semua pondok yang masa aktifnya habis.</p></div></div>' +
        '<div class="lb-grid"><section class="kartu lb-bag"><div class="kartu-kepala"><h3>Vendor & langganan</h3></div><div class="lb-isi"><form id="vSet" class="grid">' + urut.map(function (k) { var rpk = k === 'HARGA_BAWAAN'; return '<div class="f"><label>' + esc(d.label[k]) + '</label>' + (k === 'REKENING' ? '<textarea class="in" rows="2" name="' + k + '" placeholder="mis. BSI 7123456789 a.n. CV Sitara Digital">' + esc(d.nilai[k]) + '</textarea>' : rpk ? '<div class="rp-in"><input class="in" name="' + k + '" inputmode="numeric" value="' + Number(d.nilai[k] || 0).toLocaleString('id-ID') + '"></div>' : '<input class="in" name="' + k + '" value="' + esc(d.nilai[k]) + '"' + (/MASA/.test(k) ? ' inputmode="numeric"' : '') + '>') + '</div>'; }).join('') + '<button class="btn">Simpan pengaturan</button></form></div></section>' +
        '<section class="kartu lb-bag"><div class="kartu-kepala"><h3>Keamanan</h3></div><div class="lb-isi"><div class="f"><label>Google OAuth Client ID ' + (d.google.ada ? '<span class="pil ok">Terisi</span>' : '<span class="pil tunggu">Belum diisi</span>') + '</label><div style="display:flex;gap:8px"><input class="in" id="vCid" placeholder="' + esc(d.google.samar || '…apps.googleusercontent.com') + '"><button class="btn dua" id="vCidS">Simpan</button></div></div>' +
          '<div class="f mt"><label>Ganti sandi akses darurat</label><div style="display:flex;gap:8px"><input class="in" type="password" id="vDar" autocomplete="new-password" placeholder="min. 12 karakter, huruf & angka"><button class="btn dua" id="vDarS">Ganti</button></div></div>' +
          '<h3 style="margin:18px 0 8px;font-size:var(--fs-base)">Aktivitas terakhir</h3><div class="v-log">' + d.log.map(function (l) { return '<div><small>' + tgl(l.waktu, true) + ' · ' + esc(l.oleh) + '</small><span><b>' + esc(l.aksi) + '</b> ' + esc(l.detail || '') + '</span></div>'; }).join('') + '</div></div></section></div>';
      UI.rpInput($('[name=HARGA_BAWAAN]', ctx.el));
      $('#vSet', ctx.el).addEventListener('submit', function (e) { e.preventDefault(); var f = UI.form(e.target); f.HARGA_BAWAAN = angka(f.HARGA_BAWAAN); UI.tombolSibuk($('button', e.target), T('pengaturan.simpan', { nilai: f }).then(function () { UI.toast('Pengaturan disimpan.'); Router.muatUlang(); })).catch(UI.galat); });
      $('#vCidS', ctx.el).addEventListener('click', function () { var v = $('#vCid', ctx.el).value.trim(); if (!v) return; UI.tombolSibuk(this, T('pengaturan.simpan', { nilai: {}, google_client_id: v }).then(function () { UI.toast('Client ID disimpan.'); Router.muatUlang(); })).catch(UI.galat); });
      $('#vDarS', ctx.el).addEventListener('click', function () { var v = $('#vDar', ctx.el).value; UI.tombolSibuk(this, T('admin.gantiDarurat', { sandi: v }).then(function () { $('#vDar', ctx.el).value = ''; UI.toast('Sandi darurat diganti. Simpan baik-baik.'); })).catch(UI.galat); });
    });
  }
});

/* ---------- Admin vendor ---------- */
Router.daftar('admin', {
  judul: 'Admin vendor', muat: function () { return [['admin.list', {}]]; },
  render: function (ctx) {
    return Q('admin.list', {}).then(function (rows) {
      if (ctx.basi()) return;
      var form = function (a) {
        a = a || {};
        UI.modal({ judul: a.id ? 'Ubah admin' : 'Tambah admin vendor', ok: 'Simpan', isi: '<form class="grid"><div class="f"><label>Nama</label><input class="in" name="nama" value="' + esc(a.nama || '') + '"></div><div class="f"><label>Email Google</label><input class="in" name="email" type="email" value="' + esc(a.email || '') + '"></div>' +
          '<div class="f"><label>Peran</label><select class="in" name="peran"><option value="SUPER_ADMIN"' + (a.peran === 'SUPER_ADMIN' ? ' selected' : '') + '>Super Admin: semua akses</option><option value="STAF"' + (a.peran === 'STAF' ? ' selected' : '') + '>Staf: lihat & catat pembayaran</option></select></div>' + (a.id ? '<label class="cek"><input type="checkbox" name="aktif"' + (a.aktif ? ' checked' : '') + '> Aktif</label>' : '') + '</form>',
          saatOk: function (el) { var f = UI.form(el); f.id = a.id || ''; if (!a.id) f.aktif = true; return T('admin.simpan', f).then(function () { UI.toast('Disimpan.'); Router.muatUlang(); }); } });
      };
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Admin vendor</h1><p>Akun Google yang boleh masuk ke konsol ini.</p></div><div class="aksi"><button class="btn" id="vTambah">' + ikon('tambah', 'k') + ' Tambah admin</button></div></div><div class="kartu"><div id="vTbl"></div></div>';
      var t = new Tabel({ el: $('#vTbl', ctx.el), klik: form, kartu: function (a) { return UI.itemHp({ av: inisial(a.nama), judul: a.nama, sub: a.email, pil: a.aktif ? '' : '<span class="pil abu">Nonaktif</span>', kanan: a.peran === 'SUPER_ADMIN' ? 'Super Admin' : 'Staf' }); },
        kolom: [{ judul: 'Nama', isi: function (a) { return '<b>' + esc(a.nama) + '</b>'; } }, { judul: 'Email', isi: function (a) { return esc(a.email); } }, { judul: 'Peran', isi: function (a) { return a.peran === 'SUPER_ADMIN' ? '<span class="pil ok">Super Admin</span>' : '<span class="pil info">Staf</span>'; } }, { judul: 'Status', isi: function (a) { return a.aktif ? 'Aktif' : '<span class="pil abu">Nonaktif</span>'; } }] });
      t.isi(rows); $('#vTambah', ctx.el).addEventListener('click', function () { form(null); });
    });
  }
});
