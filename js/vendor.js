/* SITARA Vendor — vendor.js: konsol Super Admin (pondok pelanggan, masa aktif, pembayaran manual, kunci lisensi).
 * Memakai core.js, ikon.js, dan style.css dari SITARA (komponen & tampilan yang sama). */
aksiBaca('daftar.list klaim.list auth.config auth.boot dash.data pondok.list pondok.detail bayar.list pengaturan.get pengaturan.qrisLihat admin.list klien.rilis');
var VERSI_VENDOR = '1.1.0';
var MENU_V = [
  { id: 'dashboard', label: 'Ringkasan', ikon: 'dashboard' },
  { id: 'daftar', label: 'Pendaftaran', ikon: 'persetujuan' },
  { id: 'pondok', label: 'Pondok pelanggan', ikon: 'masjid' },
  { id: 'bayar', label: 'Pembayaran', ikon: 'pembayaran' },
  { id: 'rilis', label: 'Rilis SITARA', ikon: 'segar' },
  { id: 'pengaturan', label: 'Pengaturan', ikon: 'pengaturan' },
  { id: 'admin', label: 'Admin vendor', ikon: 'pengguna' }
];
var ST_V = { aktif: ['ok', 'Aktif'], peringatan: ['tunggu', 'Segera habis'], tenggang: ['gagal', 'Masa tenggang'], habis: ['gagal', 'Habis'], ditangguhkan: ['gagal', 'Ditangguhkan'], berhenti: ['abu', 'Berhenti'] };
function pilV(s) { var x = ST_V[s] || ['abu', s]; return '<span class="pil ' + x[0] + '">' + esc(x[1]) + '</span>'; }
function sisaTeks(p) { if (p.sisa == null) return '-'; return p.sisa < 0 ? 'lewat ' + Math.abs(p.sisa) + ' hari' : p.sisa === 0 ? 'berakhir hari ini' : p.sisa + ' hari lagi'; }
function salin(t, lbl) { (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { UI.toast((lbl || 'Teks') + ' tersalin.'); }, function () { window.prompt('Salin teks ini:', t); }); }
/* v1.2.0: tautan halaman bayar (QRIS) per pondok. Bila alamat konsol belum tersimpan di server, pakai alamat konsol ini. */
function tautanBayar(p) { if (p.tautan_bayar) return p.tautan_bayar; if (!p.t_bayar) return ''; return location.origin + location.pathname.replace(/[^/]*$/, '') + 'bayar.html?k=' + encodeURIComponent(p.kode) + '&t=' + p.t_bayar; }
/** Pesan pengingat dari templat Pengaturan. Penanda yang kosong (mis. rekening) beserta barisnya dihapus. */
function isiPengingat(p, bahan) {
  bahan = bahan || {}; var v = bahan.vendor || {}, lewat = p.sisa != null && p.sisa < 0;
  var nilai = { kontak: p.kontak_nama || 'Bapak/Ibu', pondok: p.nama, kode: p.kode, keterangan: lewat ? 'telah berakhir pada' : 'akan berakhir pada', tanggal: tgl(p.aktif_sampai),
    akibat: lewat && p.status === 'tenggang' ? ' Aplikasi masih bisa dipakai dalam masa tenggang sampai ' + tgl(p.batas_tenggang) + ', setelah itu terkunci.' : lewat ? ' Saat ini aplikasi tidak dapat digunakan.' : ' Setelah tanggal tersebut aplikasi tidak dapat digunakan.', sisa: sisaTeks(p), harga: rp(p.harga), rekening: v.rekening ? 'Transfer: ' + v.rekening : '', tautan_bayar: tautanBayar(p), vendor: v.nama || 'SITARA' };
  var teks = String(bahan.templat || '').split('\n').map(function (baris) {
    var kosong = false, h = baris.replace(/\{(\w+)\}/g, function (m, k) { if (!(k in nilai)) return m; if (!nilai[k]) kosong = true; return nilai[k]; });
    return kosong && !h.replace(/[\s:\-–—•]/g, '') ? null : h;
  }).filter(function (x) { return x !== null; }).join('\n');
  return teks.replace(/\n{3,}/g, '\n\n').trim();
}
function waPengingat(p, bahan) {
  var w = String(p.wa || '').replace(/\D/g, ''); if (!w) return '';
  return 'https://wa.me/' + w + '?text=' + encodeURIComponent(isiPengingat(p, bahan));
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
    MENU_V.forEach(function (m) { if (App.boleh(m.id)) h += '<a href="#/' + m.id + '" data-menu="' + m.id + '">' + ikon(m.ikon) + '<span>' + esc(m.label) + '</span>' + (m.id === 'daftar' && b.daftar ? '<span class="badge">' + b.daftar + '</span>' : '') + '</a>'; });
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
      var baris = function (p) { var wa = waPengingat(p, d.pengingat); return '<div class="v-tagih"><div class="v-t-isi"><b>' + esc(p.nama) + '</b><small>' + esc(p.kode) + ' · ' + tgl(p.aktif_sampai) + ' · ' + sisaTeks(p) + '</small></div>' + pilV(p.status) + '<div class="v-t-aksi"><a class="btn kecil dua" href="#/pondok/' + p.id + '">Buka</a>' + (wa ? '<a class="btn kecil" href="' + wa + '" target="_blank" rel="noopener">' + ikon('pesan', 'k') + ' Ingatkan</a>' : '') + '</div></div>'; };
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Ringkasan langganan</h1><p>Per ' + tgl(d.hari) + ' · peringatan ' + d.peringatan + ' hari sebelum masa aktif habis.</p></div>' + (Sesi.is('SUPER_ADMIN') ? '<div class="aksi"><a class="btn" href="#/pondok?baru=1">' + ikon('tambah', 'k') + ' Tambah pondok</a></div>' : '') + '</div>' +
        Daftar.kartuRingkas(d.daftar || []) + Klaim.html(d.klaim || []) +
        kpiV([['Pondok aktif', aktif + ' / ' + d.total, d.hitung.peringatan + ' segera habis', 'ok'], ['Perlu ditagih', String(d.tagih.length), d.hitung.habis + ' sudah habis', d.hitung.habis ? 'gagal' : d.tagih.length ? 'tunggu' : 'ok'], ['Pendapatan bulan ini', rp(d.bulan_ini), naik == null ? 'bulan lalu ' + rp(d.bulan_lalu) : (naik >= 0 ? '▲ ' : '▼ ') + Math.abs(naik) + '% dari bulan lalu', ''], ['Pendapatan bulanan berjalan', rp(d.mrr), 'dari pondok yang aktif', '']]) +
        '<div class="lp-grafik2"><div class="kartu lp-gk"><div class="kartu-kepala"><h3>Pendapatan 12 bulan</h3></div><div class="lp-gisi">' + Grafik.batang(d.seri.map(function (x) { return { l: BULAN[Number(x.bulan.slice(5, 7)) - 1], v: x.v }; })) + '</div></div>' +
        '<div class="kartu lp-gk"><div class="kartu-kepala"><h3>Status pondok</h3></div><div class="lp-gisi">' + Grafik.batangH([['aktif', '#16A34A'], ['peringatan', '#D4A017'], ['tenggang', '#F97316'], ['habis', '#DC2626'], ['ditangguhkan', '#F87171'], ['berhenti', '#94A3B8']].map(function (s) { return { l: ST_V[s[0]][1], v: d.hitung[s[0]], w: s[1] }; }), { persen: false }).replace(/Rp\s?/g, '') + '</div></div></div>' +
        '<div class="kartu mb"><div class="kartu-kepala"><h3>Perlu ditagih</h3><div class="kanan"><span class="pil garis">' + d.tagih.length + ' pondok</span></div></div><div class="v-daftar">' + (d.tagih.length ? d.tagih.map(baris).join('') : UI.kosong('Semua pondok aman', 'Tidak ada yang habis atau segera habis.', 'centang')) + '</div></div>' +
        (d.diam.length ? '<div class="kartu mb"><div class="kartu-kepala"><h3>Tidak melapor lebih dari 2 hari</h3></div><p class="v-cat">Server SITARA pondok ini belum menghubungi server lisensi. Mungkin belum dipasang, belum diisi kuncinya, atau sedang tidak terhubung.</p><div class="v-daftar">' + d.diam.map(function (p) { return '<div class="v-tagih"><div class="v-t-isi"><b>' + esc(p.nama) + '</b><small>' + esc(p.kode) + ' · cek terakhir ' + (p.cek_terakhir ? tgl(p.cek_terakhir, true) : 'belum pernah') + '</small></div><a class="btn kecil dua" href="#/pondok/' + p.id + '">Buka</a></div>'; }).join('') + '</div></div>' : '') +
        '<div class="kartu"><div class="kartu-kepala"><h3>Pembayaran terbaru</h3><div class="kanan"><a href="#/bayar">Semua</a></div></div>' + (d.terbaru.length ? '<table class="t"><thead><tr><th>No.</th><th>Pondok</th><th>Tanggal</th><th class="n">Bulan</th><th class="n">Nominal</th></tr></thead><tbody>' + d.terbaru.map(function (x) { return '<tr><td>' + esc(x.no) + '</td><td>' + esc(x.pondok) + '</td><td>' + tgl(x.tanggal) + '</td><td class="n">' + x.bulan + '</td><td class="n">' + rp(x.nominal) + '</td></tr>'; }).join('') + '</tbody></table>' : UI.kosong('Belum ada pembayaran', '', 'pembayaran')) + '</div>';
      Klaim.pasang(ctx.el, d.klaim || []);
    });
  }
});

/* ---------- v1.7.0: paket harga ---------- */
function paketOpsi(pilih, t) {
  var daftar = ['Kecil', 'Sedang', 'Besar', 'Khusus'], cocok = daftar.indexOf(pilih) > -1 ? pilih : pilih ? 'Khusus' : 'Sedang';
  var ket = function (k) { return t && t[k] ? ' · Rp ' + Number(t[k]).toLocaleString('id-ID') + '/bln' : k === 'Khusus' ? ' · harga sendiri' : ''; };
  return daftar.map(function (k) { return '<option value="' + k + '"' + (k === cocok ? ' selected' : '') + '>' + (k === 'Besar' ? 'Besar/Yayasan' : k) + ket(k) + '</option>'; }).join('');
}
/* ---------- Pondok ---------- */
var Pondok = {
  form: function (p, info) {
    p = p || {}; var baru = !p.id, tarif = info && info.tarif;
    UI.modal({ judul: baru ? 'Tambah pondok pelanggan' : 'Ubah data pondok', lebar: 640, ok: baru ? 'Simpan & lanjut' : 'Simpan',
      isi: '<form class="grid g2">' +
        '<div class="f" style="grid-column:1/-1"><label>Nama pondok</label><input class="in" name="nama" value="' + esc(p.nama || '') + '" placeholder="Pondok Pesantren …" required></div>' +
        '<div class="f" style="grid-column:1/-1"><label>Alamat</label><input class="in" name="alamat" value="' + esc(p.alamat || '') + '"></div>' +
        '<div class="f"><label>Nama kontak (pengelola)</label><input class="in" name="kontak_nama" value="' + esc(p.kontak_nama || '') + '"></div>' +
        '<div class="f"><label>WhatsApp kontak</label><input class="in" name="wa" inputmode="tel" value="' + esc(p.wa || '') + '" placeholder="08…"></div>' +
        '<div class="f"><label>Email</label><input class="in" name="email" type="email" value="' + esc(p.email || '') + '"></div>' +
        '<div class="f"><label>Alamat aplikasi SITARA pondok</label><input class="in" name="url_aplikasi" value="' + esc(p.url_aplikasi || '') + '" placeholder="https://…"></div>' +
        (!p.script_id ? '<div class="f" style="grid-column:1/-1"><label>Alamat backend SITARA (URL /exec) <small class="sub">— hanya untuk pondok yang dipasang manual</small></label><input class="in" name="url_exec" value="' + esc(p.url_exec || '') + '" placeholder="https://script.google.com/macros/s/…/exec"></div>' : '') +
        '<div class="f"><label>Paket</label><select class="in" name="paket">' + paketOpsi(p.paket, tarif) + '</select></div>' +
        '<div class="f" id="vHargaF"><label>Harga khusus per bulan</label><div class="rp-in"><input class="in" name="harga" inputmode="numeric" value="' + (p.harga_atur ? Number(p.harga_atur).toLocaleString('id-ID') : '') + '" placeholder="' + (tarif ? Number(tarif.Sedang).toLocaleString('id-ID') : '') + '"></div><small class="sub">Untuk kesepakatan di luar 3 paket.</small></div>' +
        '<label class="cek" style="grid-column:1/-1"><input type="checkbox" name="perintis"' + (p.perintis_sampai ? ' checked' : '') + (!p.perintis_sampai && info && info.perintis_sisa <= 0 ? ' disabled' : '') + '> Harga perintis' + (tarif ? ' (diskon ' + tarif.diskon + '% selama ' + tarif.bulan_perintis + ' bulan)' : '') + (p.perintis_sampai ? ' · berlaku s.d. ' + tgl(p.perintis_sampai) : info ? ' · sisa kuota ' + info.perintis_sisa : '') + '</label>' +
        (baru ? '<div class="f"><label>Aktif sampai (awal)</label><input class="in" type="date" name="aktif_sampai" value="' + (info ? (function () { var d = new Date(); d.setDate(d.getDate() + (info.masa_coba || 30)); return d.toISOString().slice(0, 10); })() : '') + '"><small class="sub">Bawaan: masa coba ' + ((info && info.masa_coba) || 30) + ' hari.</small></div>' : '') +
        '<div class="f" style="grid-column:1/-1"><label>Catatan</label><textarea class="in" name="catatan" rows="2">' + esc(p.catatan || '') + '</textarea></div></form>',
      siap: function (el) { UI.rpInput($('[name=harga]', el)); var pk = $('[name=paket]', el), hf = $('#vHargaF', el), seg = function () { hf.hidden = pk.value !== 'Khusus'; }; pk.addEventListener('change', seg); seg(); },
      saatOk: function (el) { var f = UI.form(el); f.id = p.id || ''; f.harga = f.paket === 'Khusus' ? angka(f.harga) : 0; f.perintis = !!$('[name=perintis]', el).checked; return T('pondok.simpan', f).then(function (r) { UI.toast(baru ? 'Pondok ditambahkan. Kode: ' + r.kode : 'Data pondok disimpan.'); if (baru) { location.hash = '#/pondok/' + r.id; setTimeout(function () { Pondok.kunci({ id: r.id, kode: r.kode }, true); }, 400); } else Router.muatUlang(); }); } });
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
        $('[name=bulan]', el).addEventListener('change', function () { var n = Number(this.value), gr = p.gratis_tahunan || 0; if (p.harga) nom.value = (p.harga * (n === 12 ? 12 - gr : n)).toLocaleString('id-ID'); segar(); }); segar();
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
    var p = d.pondok, sa = Sesi.is('SUPER_ADMIN'), wa = waPengingat(p, d.pengingat), tb = tautanBayar(p);
    App.judul(p.nama);
    var persen = p.sisa == null ? 0 : Math.max(0, Math.min(100, Math.round(p.sisa / 31 * 100)));
    ctx.el.innerHTML = '<div class="kepala"><div><a href="#/pondok" class="v-kembali">' + ikon('kiri', 'k') + ' Semua pondok</a><h1>' + esc(p.nama) + '</h1><p>' + esc(p.kode) + (p.alamat ? ' · ' + esc(p.alamat) : '') + '</p></div><div class="aksi">' +
        (p.status !== 'berhenti' ? '<button class="btn" id="vBayar">' + ikon('pembayaran', 'k') + ' Catat pembayaran</button>' : '') + (wa ? '<a class="btn dua" href="' + wa + '" target="_blank" rel="noopener">' + ikon('pesan', 'k') + ' Kirim pengingat</a>' : '') + '</div></div>' +
      '<div class="v-hero ' + (ST_V[p.status] || ['abu'])[0] + '"><div><small>Masa aktif</small><b>' + (p.aktif_sampai ? tgl(p.aktif_sampai) : '-') + '</b><span>' + sisaTeks(p) + '</span></div><div>' + pilV(p.status) + (p.alasan_status ? '<small style="display:block;margin-top:6px">' + esc(p.alasan_status) + '</small>' : '') + '</div>' +
        '<div class="v-bar"><i style="width:' + persen + '%"></i></div><div class="v-hero-k"><span>' + rp(p.harga) + ' / bulan · ' + esc(p.paket) + '</span><span>Total dibayar ' + rp(p.total_bayar) + '</span></div></div>' +
      '<div class="lb-grid">' +
        '<section class="kartu lb-bag"><div class="kartu-kepala"><h3>Kontak</h3>' + (sa ? '<div class="kanan"><button class="btn kecil dua" id="vUbah">' + ikon('ubah', 'k') + ' Ubah</button></div>' : '') + '</div><div class="lb-isi"><table class="lb-kv"><tbody>' +
          [['Pengelola', p.kontak_nama], ['WhatsApp', p.wa ? '+' + p.wa : ''], ['Email', p.email], ['Aplikasi', p.url_aplikasi ? '<a href="' + esc(p.url_aplikasi) + '" target="_blank" rel="noopener">' + esc(p.url_aplikasi.replace(/^https:\/\//, '')) + '</a>' : ''], ['Catatan', p.catatan], ['Terdaftar', tgl(p.dibuat)]].map(function (r) { return '<tr><td>' + r[0] + '</td><td class="n" style="white-space:normal">' + (r[0] === 'Aplikasi' ? r[1] || '-' : esc(r[1] || '-')) + '</td></tr>'; }).join('') + '</tbody></table>' +
          (tb ? '<div class="v-bayar-link"><div><b>Tautan bayar</b><small>Halaman tagihan berisi QRIS & rekening untuk pondok ini' + (d.pengingat && !d.pengingat.qris ? ' · <span style="color:var(--gagal)">QRIS belum diunggah</span>' : '') + '</small></div><div class="v-bl-aksi"><button class="btn kecil dua" id="vTbSalin">' + ikon('salin', 'k') + ' Salin</button><a class="btn kecil dua" href="' + esc(tb) + '" target="_blank" rel="noopener">Buka</a>' +
            '<button class="btn kecil dua" id="vPesanLihat">' + ikon('pesan', 'k') + ' Lihat pesan</button></div></div>' : '') + '</div></section>' +
        '<section class="kartu lb-bag"><div class="kartu-kepala"><h3>Lisensi & server pondok</h3></div><div class="lb-isi"><table class="lb-kv"><tbody>' +
          [['Kunci lisensi', p.punya_kunci ? 'Sudah dibuat' : 'Belum dibuat'], ['Cek terakhir', p.cek_terakhir ? tgl(p.cek_terakhir, true) : 'Belum pernah'], ['Versi SITARA', p.versi || '-'], ['Santri aktif', p.jumlah_santri ? p.jumlah_santri.toLocaleString('id-ID') : '-']].map(function (r) { return '<tr><td>' + r[0] + '</td><td class="n">' + esc(r[1]) + '</td></tr>'; }).join('') + '</tbody></table>' +
          (sa ? '<div class="aksi mt" style="display:flex;flex-wrap:wrap;gap:8px"><button class="btn kecil' + (p.punya_kunci ? ' dua' : '') + '" id="vKunci">' + ikon('gembok', 'k') + (p.punya_kunci ? ' Buat kunci baru' : ' Buat kunci lisensi') + '</button><button class="btn kecil dua" id="vKoreksi">' + ikon('jam', 'k') + ' Koreksi masa aktif</button>' +
            (p.status_atur === 'aktif' ? '<button class="btn kecil dua" data-st="ditangguhkan">' + ikon('blokir', 'k') + ' Tangguhkan</button>' : '<button class="btn kecil" data-st="aktif">' + ikon('centang', 'k') + ' Aktifkan kembali</button>') + (p.status_atur !== 'berhenti' ? '<button class="btn kecil dua" data-st="berhenti">Hentikan langganan</button>' : '') + '</div>' : '') + '</div></section>' +
        Pondok.bagAplikasi(p, d, sa) +
        '<section class="kartu lb-bag lebar"><div class="kartu-kepala"><h3>Riwayat pembayaran</h3><div class="kanan"><span class="pil garis">' + d.bayar.length + '</span></div></div>' + (d.bayar.length ? '<div class="tabel-bungkus"><table class="t"><thead><tr><th>No.</th><th>Diterima</th><th class="n">Bulan</th><th class="n">Nominal</th><th>Masa aktif</th><th>Metode</th><th>Status</th>' + (sa ? '<th></th>' : '') + '</tr></thead><tbody>' +
          d.bayar.map(function (b, i) { return '<tr><td><b>' + esc(b.no) + '</b><div class="sub">' + esc(b.catatan || '') + '</div></td><td>' + tgl(b.tanggal) + '</td><td class="n">' + b.bulan + '</td><td class="n">' + rp(b.nominal) + '</td><td>' + (b.sebelum ? tgl(b.sebelum) : '-') + ' → ' + tgl(b.sesudah) + '</td><td>' + esc(b.metode) + '</td><td>' + (b.status === 'sah' ? '<span class="pil ok">Sah</span>' : '<span class="pil abu" title="' + esc(b.alasan_batal || '') + '">Dibatalkan</span>') + '</td>' + (sa ? '<td>' + (b.status === 'sah' && i === d.bayar.findIndex(function (x) { return x.status === 'sah'; }) ? '<button class="btn kecil dua" data-batal="' + b.id + '">Batalkan</button>' : '') + '</td>' : '') + '</tr>'; }).join('') + '</tbody></table></div>' : UI.kosong('Belum ada pembayaran', 'Catat pembayaran saat pondok mentransfer biaya langganan.', 'pembayaran')) + '</section>' +
      '</div>';
    var on = function (id, fn) { var b = $(id, ctx.el); if (b) b.addEventListener('click', fn); };
    on('#vTbSalin', function () { salin(tb, 'Tautan bayar'); });
    on('#vPesanLihat', function () {
      var teks = isiPengingat(p, d.pengingat);
      UI.modal({ judul: 'Pesan pengingat', sub: p.nama + (p.wa ? ' · +' + p.wa : ' · nomor WhatsApp belum diisi'), ok: wa ? 'Kirim lewat WhatsApp' : 'Salin pesan',
        isi: '<pre class="v-pesan">' + esc(teks) + '</pre><p class="sub" style="margin-top:8px">Ubah isi pesan di Pengaturan → Pembayaran & pengingat.</p>',
        saatOk: function () { if (wa) window.open(wa, '_blank', 'noopener'); else salin(teks, 'Pesan'); } });
    });
    on('#vSiapkan', function () { Pondok.siapkan(p, d); }); on('#vTokenUlang', function () { Pondok.tokenUlang(p); }); on('#vPerbarui', function () { var b = this; UI.konfirmasi('Perbarui SITARA ' + p.nama + '?', 'Pustaka dinaikkan ke versi ' + d.rilis.versi + '. Alamat aplikasi tetap; pengguna cukup memuat ulang halaman.', 'Perbarui').then(function (ok) { if (ok) UI.tombolSibuk(b, T('klien.perbarui', { id: p.id }).then(function (r) { UI.toast(r.kode + ' kini memakai pustaka v' + r.versi + '.'); Router.muatUlang(); })).catch(UI.galat); }); });
    $$('[data-salin]', ctx.el).forEach(function (b) { b.addEventListener('click', function () { salin(b.dataset.salin, b.dataset.lbl); }); });
    on('#vBayar', function () { Pondok.bayar(p); }); on('#vUbah', function () { Pondok.form(p, d); }); on('#vKunci', function () { Pondok.kunci(p, !p.punya_kunci); }); on('#vKoreksi', function () { Pondok.koreksi(p); });
    $$('[data-st]', ctx.el).forEach(function (b) { b.addEventListener('click', function () { Pondok.status(p, b.dataset.st); }); });
    $$('[data-batal]', ctx.el).forEach(function (b) { b.addEventListener('click', function () {
      UI.modal({ judul: 'Batalkan pembayaran', sub: 'Masa aktif dikembalikan ke tanggal sebelum pembayaran ini.', ok: 'Batalkan pembayaran', isi: '<div class="f"><label>Alasan</label><input class="in" name="alasan" required placeholder="mis. salah input / dobel"></div>',
        saatOk: function (el) { return T('bayar.batal', { id: b.dataset.batal, alasan: $('[name=alasan]', el).value }).then(function (r) { UI.toast('Dibatalkan. Aktif s.d. ' + tgl(r.sampai) + '.'); Router.muatUlang(); }); } }); }); });
  });
};

/* ---------- v1.1: aplikasi SITARA pondok (otomatis lewat pustaka) ---------- */
Pondok.bagAplikasi = function (p, d, sa) {
  var r = d.rilis, link = p.link, wali = r.url_frontend ? r.url_frontend + 'wali.html?p=' + p.kode.toLowerCase() : '', baris = function (l, v) { return '<tr><td>' + l + '</td><td class="n" style="white-space:normal">' + v + '</td></tr>'; };
  var tautan = function (u, lbl) { return u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(u.replace(/^https:\/\//, '')) + '</a> <button class="btn kecil hantu" data-salin="' + esc(u) + '" data-lbl="' + esc(lbl) + '">' + ikon('salin', 'k') + '</button>' : '-'; };
  var isi;
  if (p.script_id) {
    var lama = r.versi && p.versi_pustaka !== r.versi;
    isi = (p.menunggu_aktivasi ? '<div class="alert tunggu mb">' + ikon('peringatan') + '<div><b>Belum diaktivasi.</b> Buka proyek Apps Script pondok ini, pilih fungsi <code>setupAppEnvironment</code>, lalu Jalankan dan izinkan akses. Token aktivasi berlaku 24 jam.</div></div>' : '') +
      '<table class="lb-kv"><tbody>' + baris('Cara pasang', 'Otomatis (pustaka SitaraInti)') + baris('Versi pustaka', 'v' + esc(p.versi_pustaka) + (lama ? ' <span class="pil tunggu">Ada v' + r.versi + '</span>' : ' <span class="pil ok">Terbaru</span>')) +
        baris('Diperbarui', p.diperbarui ? tgl(p.diperbarui, true) : '-') + baris('Tautan aplikasi', tautan(link, 'Tautan aplikasi')) + baris('Portal wali', tautan(wali, 'Tautan portal wali')) + '</tbody></table>' +
      (sa ? '<div class="aksi mt" style="display:flex;flex-wrap:wrap;gap:8px"><a class="btn kecil dua" href="' + esc(d.editor) + '" target="_blank" rel="noopener">' + ikon('lihat', 'k') + ' Buka proyek Apps Script</a>' + (lama ? '<button class="btn kecil" id="vPerbarui">' + ikon('segar', 'k') + ' Perbarui ke v' + r.versi + '</button>' : '') + (p.menunggu_aktivasi ? '<button class="btn kecil dua" id="vTokenUlang">Buat token aktivasi baru</button>' : '') + '</div>' : '');
  } else {
    isi = '<table class="lb-kv"><tbody>' + baris('Cara pasang', p.url_exec ? 'Manual (kode ditempel sendiri)' : 'Belum dipasang') + baris('Alamat backend', p.url_exec ? esc(p.url_exec.replace(/^https:\/\//, '').slice(0, 48)) + '…' : '-') + baris('Tautan aplikasi', p.url_exec ? tautan(link, 'Tautan aplikasi') : '-') + '</tbody></table>' +
      (sa ? '<div class="aksi mt"><button class="btn kecil" id="vSiapkan"' + (r.siap ? '' : ' disabled title="Isi dulu menu Rilis SITARA"') + '>' + ikon('tambah', 'k') + ' Siapkan SITARA otomatis</button>' + (r.siap ? '' : '<p class="sub">Isi dulu menu <a href="#/rilis">Rilis SITARA</a> (ID & versi pustaka).</p>') + '</div>' : '');
  }
  return '<section class="kartu lb-bag lebar"><div class="kartu-kepala"><h3>Aplikasi SITARA pondok</h3></div><div class="lb-isi">' + isi + '</div></section>';
};
Pondok.langkahAktivasi = function (editor, link) {
  return '<ol class="v-langkah"><li>Buka proyek pondok: <a href="' + esc(editor) + '" target="_blank" rel="noopener"><b>Buka di Apps Script ↗</b></a></li><li>Di toolbar, pilih fungsi <code>setupAppEnvironment</code> → <b>Jalankan</b>.</li><li>Klik <b>Tinjau izin</b> → pilih akun vendor → <b>Lanjutan</b> → <b>Buka (tidak aman)</b> → <b>Izinkan</b>. Ini wajar karena proyek milik Anda sendiri.</li><li>Tunggu Log menulis <b>✅ Lisensi terhubung</b>. Selesai: database, folder, pemicu, dan lisensi sudah siap.</li>' +
    (link ? '<li>Bagikan tautan aplikasi ke admin pondok: <code>' + esc(link) + '</code>. Anda (akun vendor) otomatis menjadi Admin pertama; tambahkan admin pondok di menu Pengguna & Peran.</li>' : '') + '</ol>';
};
Pondok.siapkan = function (p, d) {
  UI.konfirmasi('Siapkan SITARA untuk ' + p.nama + '?', 'Konsol akan membuat proyek Apps Script baru di akun vendor, memasang pustaka SitaraInti v' + d.rilis.versi + ', dan menerbitkannya sebagai aplikasi web. Butuh ±30 detik.', 'Siapkan').then(function (ok) {
    if (!ok) return;
    UI.toast('Menyiapkan proyek… jangan tutup halaman ini.');
    T('klien.buat', { id: p.id }).then(function (r) {
      UI.modal({ judul: 'Proyek SITARA dibuat', sub: 'Satu langkah lagi: jalankan setup sekali dari editor (perlu izin akun Google Anda).', lebar: 620, ok: 'Selesai', isi: Pondok.langkahAktivasi(r.editor, r.link), saatOk: function () { Router.muatUlang(); return Promise.resolve(); } });
    }).catch(function (er) { UI.galat(er); Router.muatUlang(); });
  });
};
Pondok.tokenUlang = function (p) {
  T('klien.tokenUlang', { id: p.id }).then(function (r) {
    UI.modal({ judul: 'Token aktivasi baru dibuat', sub: 'Berlaku 24 jam. Klien.gs di proyek pondok sudah diperbarui otomatis.', lebar: 620, ok: 'Selesai', isi: Pondok.langkahAktivasi(r.editor, p.link), saatOk: function () { Router.muatUlang(); return Promise.resolve(); } });
  }).catch(UI.galat);
};

/* ---------- Rilis SITARA: pustaka, frontend bersama, perbarui semua pondok ---------- */
Router.daftar('rilis', {
  judul: 'Rilis SITARA', muat: function () { return [['klien.rilis', {}]]; },
  render: function (ctx) {
    return Q('klien.rilis', {}).then(function (d) {
      if (ctx.basi()) return;
      var otomatis = d.rows.filter(function (x) { return x.otomatis; }), tertinggal = otomatis.filter(function (x) { return x.tertinggal; });
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Rilis SITARA</h1><p>Satu kode inti (pustaka SitaraInti) dan satu frontend untuk semua pondok. Rilis versi baru sekali, lalu perbarui semua pondok dengan satu tombol.</p></div></div>' +
        kpiV([['Versi pustaka', d.versi ? 'v' + d.versi : '-', d.id_pustaka ? 'SitaraInti' : 'Belum diatur', ''], ['Pondok otomatis', otomatis.length, (d.rows.length - otomatis.length) + ' dipasang manual', ''], ['Perlu diperbarui', tertinggal.length, tertinggal.length ? 'Tekan Perbarui semua' : 'Semua terbaru', tertinggal.length ? 'merah' : 'hijau'], ['Frontend bersama', d.url_frontend ? 'Aktif' : '-', d.url_frontend ? d.url_frontend.replace(/^https:\/\//, '') : 'Belum diatur', '']]) +
        '<div class="lb-grid"><section class="kartu lb-bag"><div class="kartu-kepala"><h3>Pengaturan rilis</h3></div><div class="lb-isi"><form id="vRil" class="grid">' +
          '<div class="f"><label>ID skrip pustaka SitaraInti</label><input class="in" name="ID_PUSTAKA" value="' + esc(d.id_pustaka) + '" placeholder="Setelan proyek → ID Skrip"></div>' +
          '<div class="f"><label>Versi pustaka terbaru</label><input class="in" name="VERSI_PUSTAKA" inputmode="numeric" value="' + esc(d.versi || '') + '" placeholder="mis. 1"><small class="sub">Di proyek SitaraInti: Deploy → Kelola deployment / Versi baru, lalu isi nomornya di sini.</small></div>' +
          '<div class="f"><label>Alamat frontend bersama</label><input class="in" name="URL_FRONTEND" value="' + esc(d.url_frontend) + '" placeholder="https://sitara.contoh.id/"></div>' +
          '<div class="f"><label>Google Client ID untuk SITARA pondok</label><input class="in" name="CLIENT_ID_SITARA" value="' + esc(d.client_id) + '" placeholder="…apps.googleusercontent.com"><small class="sub">Satu Client ID untuk semua pondok; origin cukup alamat frontend bersama.</small></div>' +
          '<button class="btn">Simpan</button></form></div></section>' +
        '<section class="kartu lb-bag"><div class="kartu-kepala"><h3>Perbarui pondok</h3><div class="kanan"><button class="btn kecil" id="vSemua"' + (tertinggal.length ? '' : ' disabled') + '>' + ikon('segar', 'k') + ' Perbarui semua ke v' + (d.versi || '?') + '</button></div></div>' +
          '<div id="vProg"></div><div class="tabel-bungkus"><table class="t"><thead><tr><th>Pondok</th><th>Cara pasang</th><th class="n">Pustaka</th><th>Versi berjalan</th><th>Diperbarui</th></tr></thead><tbody>' +
          (d.rows.length ? d.rows.map(function (x) { return '<tr><td><a href="#/pondok/' + x.id + '"><b>' + esc(x.nama) + '</b></a><div class="sub">' + esc(x.kode) + (x.otomatis && !x.aktif ? ' · <span style="color:#B45309">belum diaktivasi</span>' : '') + '</div></td><td>' + (x.otomatis ? 'Otomatis' : 'Manual') + '</td><td class="n">' + (x.otomatis ? 'v' + x.versi + (x.tertinggal ? ' <span class="pil tunggu">lama</span>' : '') : '-') + '</td><td>' + esc(x.versi_jalan || '-') + '</td><td>' + (x.diperbarui ? tgl(x.diperbarui, true) : '-') + '</td></tr>'; }).join('') : '<tr><td colspan="5">' + UI.kosong('Belum ada pondok', '', 'masjid') + '</td></tr>') +
          '</tbody></table></div><p class="sub mt" style="padding:0 16px 16px">Pondok yang dipasang manual diperbarui dengan menempel ulang kode SITARA di proyeknya.</p></section></div>';
      $('#vRil', ctx.el).addEventListener('submit', function (e) { e.preventDefault(); UI.tombolSibuk($('button', e.target), T('pengaturan.simpan', { nilai: UI.form(e.target) }).then(function () { UI.toast('Pengaturan rilis disimpan.'); Router.muatUlang(); })).catch(UI.galat); });
      var bs = $('#vSemua', ctx.el);
      if (bs) bs.addEventListener('click', function () {
        UI.konfirmasi('Perbarui ' + tertinggal.length + ' pondok?', 'Setiap pondok dinaikkan ke pustaka v' + d.versi + '. Alamat aplikasi tidak berubah; pengguna cukup memuat ulang halaman. Pastikan versi ini sudah Anda uji.', 'Perbarui semua').then(function (ok) {
          if (!ok) return;
          var prog = $('#vProg', ctx.el), semua = [];
          var putar = function () {
            prog.innerHTML = '<div class="alert info mb">' + ikon('segar', 'k putar') + '<div>Memperbarui… ' + semua.length + ' selesai.</div></div>';
            return API.panggil('klien.perbaruiSemua', {}).then(function (h) { semua = semua.concat(h.hasil); return h.sisa > 0 ? putar() : h; });
          };
          bs.disabled = true;
          putar().then(function () {
            var gagal = semua.filter(function (x) { return !x.ok; });
            prog.innerHTML = '<div class="alert ' + (gagal.length ? 'tunggu' : 'ok') + ' mb">' + ikon(gagal.length ? 'peringatan' : 'centang') + '<div><b>' + (semua.length - gagal.length) + ' pondok diperbarui.</b>' + (gagal.length ? '<br>Gagal: ' + gagal.map(function (x) { return esc(x.nama) + ' (' + esc(x.pesan) + ')'; }).join('; ') : '') + '</div></div>';
            Data.setelahTulis(); setTimeout(function () { Router.muatUlang(); }, 2500);
          }).catch(function (er) { bs.disabled = false; prog.innerHTML = ''; UI.galat(er); });
        });
      });
    });
  }
});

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
      var urut = ['NAMA_VENDOR', 'WA_VENDOR', 'EMAIL_VENDOR', 'REKENING', 'MASA_PERINGATAN', 'MASA_TENGGANG', 'MASA_COBA'], RPK = ['HARGA_KECIL', 'HARGA_SEDANG', 'HARGA_BESAR', 'HARGA_BAWAAN', 'BIAYA_SETUP'],
        urutHarga = ['HARGA_KECIL', 'HARGA_SEDANG', 'HARGA_BESAR', 'BATAS_KECIL', 'BATAS_SEDANG', 'BULAN_GRATIS_TAHUNAN', 'DISKON_PERINTIS', 'KUOTA_PERINTIS', 'BULAN_PERINTIS', 'BIAYA_SETUP', 'HARGA_BAWAAN'];
      var fld = function (k) { var rpk = RPK.indexOf(k) > -1; return '<div class="f"><label>' + esc(d.label[k]) + '</label>' + (k === 'REKENING' ? '<textarea class="in" rows="2" name="' + k + '" placeholder="mis. BSI 7123456789 a.n. CV Sitara Digital">' + esc(d.nilai[k]) + '</textarea>' : rpk ? '<div class="rp-in"><input class="in" name="' + k + '" inputmode="numeric" value="' + Number(d.nilai[k] || 0).toLocaleString('id-ID') + '"></div>' : '<input class="in" name="' + k + '" value="' + esc(d.nilai[k]) + '"' + (/MASA|BATAS|BULAN|KUOTA|DISKON/.test(k) ? ' inputmode="numeric"' : '') + '>') + '</div>'; };
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Pengaturan vendor</h1><p>Nama dan kontak vendor tampil di layar "Gagal!" semua pondok yang masa aktifnya habis.</p></div></div>' +
        '<div class="lb-grid"><section class="kartu lb-bag"><div class="kartu-kepala"><h3>Vendor & langganan</h3></div><div class="lb-isi"><form id="vSet" class="grid">' + urut.map(fld).join('') + '<button class="btn">Simpan pengaturan</button></form></div></section>' +
        '<section class="kartu lb-bag"><div class="kartu-kepala"><h3>Paket harga</h3></div><div class="lb-isi"><p class="sub" style="margin:0 0 12px">Satu paket semua fitur, harga menurut jumlah santri. Tampil di landing page dan dipakai halaman bayar. Pondok lama berpaket "Bulanan/Khusus" tetap memakai harga masing-masing.</p><form id="vHarga" class="grid g2">' + urutHarga.map(fld).join('') + '<button class="btn" style="grid-column:1/-1">Simpan paket harga</button></form></div></section>' +
        Bayar.bagian(d) +
        '<section class="kartu lb-bag"><div class="kartu-kepala"><h3>Keamanan</h3></div><div class="lb-isi"><div class="f"><label>Google OAuth Client ID ' + (d.google.ada ? '<span class="pil ok">Terisi</span>' : '<span class="pil tunggu">Belum diisi</span>') + '</label><div style="display:flex;gap:8px"><input class="in" id="vCid" placeholder="' + esc(d.google.samar || '…apps.googleusercontent.com') + '"><button class="btn dua" id="vCidS">Simpan</button></div></div>' +
          '<div class="f mt"><label>Ganti sandi akses darurat</label><div style="display:flex;gap:8px"><input class="in" type="password" id="vDar" autocomplete="new-password" placeholder="min. 12 karakter, huruf & angka"><button class="btn dua" id="vDarS">Ganti</button></div></div>' +
          '<h3 style="margin:18px 0 8px;font-size:var(--fs-base)">Aktivitas terakhir</h3><div class="v-log">' + d.log.map(function (l) { return '<div><small>' + tgl(l.waktu, true) + ' · ' + esc(l.oleh) + '</small><span><b>' + esc(l.aksi) + '</b> ' + esc(l.detail || '') + '</span></div>'; }).join('') + '</div></div></section></div>';
      RPK.forEach(function (k) { UI.rpInput($('[name=' + k + ']', ctx.el)); });
      $('#vHarga', ctx.el).addEventListener('submit', function (e) { e.preventDefault(); var f = UI.form(e.target); RPK.forEach(function (k) { if (k in f) f[k] = angka(f[k]); }); UI.tombolSibuk($('button', e.target), T('pengaturan.simpan', { nilai: f }).then(function () { UI.toast('Paket harga disimpan.'); Router.muatUlang(); })).catch(UI.galat); });
      Bayar.pasang(ctx, d);
      $('#vSet', ctx.el).addEventListener('submit', function (e) { e.preventDefault(); var f = UI.form(e.target); UI.tombolSibuk($('button', e.target), T('pengaturan.simpan', { nilai: f }).then(function () { UI.toast('Pengaturan disimpan.'); Router.muatUlang(); })).catch(UI.galat); });
      $('#vCidS', ctx.el).addEventListener('click', function () { var v = $('#vCid', ctx.el).value.trim(); if (!v) return; UI.tombolSibuk(this, T('pengaturan.simpan', { nilai: {}, google_client_id: v }).then(function () { UI.toast('Client ID disimpan.'); Router.muatUlang(); })).catch(UI.galat); });
      $('#vDarS', ctx.el).addEventListener('click', function () { var v = $('#vDar', ctx.el).value; UI.tombolSibuk(this, T('admin.gantiDarurat', { sandi: v }).then(function () { $('#vDar', ctx.el).value = ''; UI.toast('Sandi darurat diganti. Simpan baik-baik.'); })).catch(UI.galat); });
    });
  }
});

/* ---------- v1.4.0: Konfirmasi "Saya sudah bayar" dari halaman bayar (kode unik) ---------- */
var Klaim = {
  nominal: function (k) { var s = rp(k.nominal), u = String(k.unik); return s.slice(-u.length) === u ? esc(s.slice(0, -u.length)) + '<b class="v-unik">' + esc(u) + '</b>' : esc(s); },
  html: function (rows) {
    if (!rows.length) return '';
    return '<div class="kartu mb v-klaim"><div class="kartu-kepala"><h3>' + ikon('qr', 'k') + ' Menunggu dicek <span class="pil tunggu">' + rows.length + '</span></h3></div>' +
      '<p class="v-cat">Pondok menekan "Saya sudah bayar". Cocokkan nominal (3 angka terakhir = kode unik pondok) dengan mutasi rekening atau aplikasi merchant Anda, lalu tekan <b>Cocok</b>.</p><div class="v-klaim-daftar">' +
      rows.map(function (k) {
        var jam = String(k.waktu || '').replace('T', ' ');
        return '<div class="v-klaim-b"><div class="v-k-isi"><b>' + esc(k.pondok) + '</b><small>' + esc(k.kode) + ' · ' + k.bulan + ' bulan · dikirim ' + tgl(jam) + ' ' + esc(jam.slice(11, 16)) + '</small></div>' +
          '<div class="v-k-nom">' + this.nominal(k) + '<small>kode unik ' + esc(k.unik) + '</small></div>' +
          '<div class="v-k-aksi"><button class="btn kecil dua" data-ktolak="' + esc(k.id) + '">Tolak</button><button class="btn kecil" data-kcocok="' + esc(k.id) + '">' + ikon('centang', 'k') + ' Cocok</button></div></div>';
      }, this).join('') + '</div></div>';
  },
  pasang: function (el, rows) {
    var cari = function (id) { return rows.filter(function (k) { return k.id === id; })[0]; }, kotak = el.querySelector('.v-klaim'); if (!kotak) return;
    kotak.addEventListener('click', function (e) {
      var c = e.target.closest('[data-kcocok]'), t = e.target.closest('[data-ktolak]');
      if (c) { var k = cari(c.dataset.kcocok); if (!k) return;
        UI.modal({ judul: 'Pembayaran cocok?', sub: k.pondok + ' · ' + k.bulan + ' bulan', ok: 'Cocok, catat pembayaran',
          isi: '<div class="alert info mb">' + ikon('info', 'k') + '<div>Pastikan dana <b>' + Klaim.nominal(k) + '</b> sudah masuk di rekening atau aplikasi merchant Anda.</div></div>' +
            '<div class="grid g2"><div class="f"><label>Nominal diterima</label><input class="in" name="nominal" inputmode="numeric" value="' + k.nominal + '"></div><div class="f"><label>Tanggal diterima</label><input class="in" type="date" name="tanggal_terima" value="' + String(k.waktu).slice(0, 10) + '"></div></div>' +
            '<p class="sub mt">Masa aktif diperpanjang ' + k.bulan + ' bulan dan pondok langsung bisa memakai SITARA lagi.</p>',
          saatOk: function (m) { var f = UI.form(m); return T('klaim.cocok', { id: k.id, nominal: angka(f.nominal), tanggal_terima: f.tanggal_terima }).then(function (r) { UI.toast('Tercatat ' + r.no + ' · aktif sampai ' + tgl(r.sampai) + '.'); Router.muatUlang(); }); } });
      }
      if (t) { var k2 = cari(t.dataset.ktolak); if (!k2) return;
        UI.modal({ judul: 'Tolak konfirmasi?', sub: k2.pondok + ' · ' + rp(k2.nominal), ok: 'Tolak',
          isi: '<div class="f"><label>Alasan (tampil di halaman bayar pondok)</label><input class="in" name="alasan" placeholder="mis. Dana Rp ' + k2.nominal.toLocaleString('id-ID') + ' belum masuk"></div>',
          saatOk: function (m) { var a = $('[name=alasan]', m).value.trim(); if (a.length < 3) { UI.toast('Tulis alasannya.', 'tunggu'); return false; } return T('klaim.tolak', { id: k2.id, alasan: a }).then(function () { UI.toast('Konfirmasi ditolak.'); Router.muatUlang(); }); } });
      }
    });
  }
};

/* ---------- v1.6.0: Pendaftaran mandiri pondok (landing page daftar.html) ---------- */
var Daftar = {
  tautan: function () { return location.origin + location.pathname.replace(/[^/]*$/, '') + 'daftar.html'; },
  wa: function (d) {
    var t = 'Assalamu\'alaikum ' + (d.kontak_nama || 'Bapak/Ibu') + ',\n\nTerima kasih telah mendaftarkan ' + d.nama_pondok + ' untuk memakai SITARA. Pendaftaran sudah kami terima dan aplikasi sedang kami siapkan. Tautan aplikasi akan kami kirim lewat WhatsApp ini.\n\n— ' + ((Sesi.boot && Sesi.boot.vendor.nama) || 'SITARA');
    return 'https://wa.me/' + d.wa + '?text=' + encodeURIComponent(t);
  },
  kartuRingkas: function (rows) {
    if (!rows.length) return '';
    return '<div class="kartu mb v-klaim"><div class="kartu-kepala"><h3>' + ikon('persetujuan', 'k') + ' Pendaftaran baru <span class="pil tunggu">' + rows.length + '</span></h3><div class="kanan"><a class="btn kecil" href="#/daftar">Tinjau</a></div></div>' +
      '<div class="v-klaim-daftar">' + rows.slice(0, 3).map(function (d) { return '<div class="v-klaim-b" style="grid-template-columns:minmax(0,1fr) auto"><div class="v-k-isi"><b>' + esc(d.nama_pondok) + '</b><small>' + esc(d.kota) + ' · ' + esc(d.kontak_nama) + ' · ' + tgl(String(d.waktu).replace('T', ' ')) + '</small></div><a class="btn kecil dua" href="#/daftar">Buka</a></div>'; }).join('') + '</div></div>';
  }
};
Router.daftar('daftar', {
  judul: 'Pendaftaran', muat: function () { return [['daftar.list', {}]]; },
  render: function (ctx) {
    return Q('daftar.list', {}).then(function (d) {
      if (ctx.basi()) return;
      var sa = Sesi.is('SUPER_ADMIN'), tautan = Daftar.tautan();
      var item = function (x) {
        var jam = String(x.waktu || '').replace('T', ' ');
        return '<div class="kartu mb v-daftar-b"><div class="kartu-kepala"><h3>' + esc(x.nama_pondok) + '</h3><div class="kanan"><span class="sub">' + tgl(jam) + ' ' + esc(jam.slice(11, 16)) + '</span></div></div>' +
          '<div class="v-dft-isi"><table class="t"><tbody>' +
            '<tr><td>Alamat</td><td style="white-space:normal">' + esc([x.alamat, x.kota].filter(String).join(', ')) + '</td></tr>' +
            '<tr><td>Pengelola</td><td style="white-space:normal">' + esc(x.kontak_nama) + (x.jabatan ? ' · ' + esc(x.jabatan) : '') + '</td></tr>' +
            '<tr><td>WhatsApp</td><td><a href="' + esc(Daftar.wa(x)) + '" target="_blank" rel="noopener">+' + esc(x.wa) + '</a></td></tr>' +
            '<tr><td>Email (calon Admin)</td><td style="white-space:normal">' + esc(x.email) + '</td></tr>' +
            (x.jumlah_santri ? '<tr><td>Perkiraan santri</td><td>' + x.jumlah_santri.toLocaleString('id-ID') + '</td></tr>' : '') +
            (x.catatan ? '<tr><td>Catatan</td><td style="white-space:normal">' + esc(x.catatan) + '</td></tr>' : '') +
          '</tbody></table>' +
          (x.mirip ? '<div class="alert tunggu mt">' + ikon('peringatan', 'k') + '<div>Nomor WA atau email ini sudah dipakai pondok <a href="#/pondok/' + esc(x.mirip.id) + '"><b>' + esc(x.mirip.nama) + '</b> (' + esc(x.mirip.kode) + ')</a>. Periksa dulu agar tidak dobel.</div></div>' : '') +
          '<div class="aksi mt"><a class="btn kecil dua" href="' + esc(Daftar.wa(x)) + '" target="_blank" rel="noopener">Kirim WA</a><button class="btn kecil dua" data-dtolak="' + esc(x.id) + '">Tolak</button>' + (sa ? '<button class="btn kecil" data-dsetuju="' + esc(x.id) + '">' + ikon('centang', 'k') + ' Setujui</button>' : '') + '</div></div></div>';
      };
      var stPil = { disetujui: ['ok', 'Disetujui'], ditolak: ['gagal', 'Ditolak'] };
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Pendaftaran pondok</h1><p>Pondok yang mendaftar sendiri lewat halaman daftar. Setujui untuk membuat pondok dengan masa coba ' + d.coba + ' hari, lalu tekan <b>Siapkan SITARA otomatis</b> di halaman pondoknya.</p></div>' +
        '<div class="aksi"><button class="btn dua" id="vDftSalin">' + ikon('salin', 'k') + ' Salin tautan halaman daftar</button><a class="btn dua" href="' + esc(tautan) + '" target="_blank" rel="noopener">' + ikon('lihat', 'k') + ' Buka</a></div></div>' +
        (sa && !d.rilis_siap ? '<div class="alert tunggu mb">' + ikon('info', 'k') + '<div>Menu <a href="#/rilis">Rilis SITARA</a> belum lengkap. Pondok tetap bisa disetujui, tetapi tombol <b>Siapkan SITARA otomatis</b> baru aktif setelah ID dan versi pustaka diisi.</div></div>' : '') +
        '<h3 class="v-sub">Menunggu <span class="pil ' + (d.menunggu.length ? 'tunggu' : 'garis') + '">' + d.menunggu.length + '</span></h3>' +
        (d.menunggu.length ? d.menunggu.map(item).join('') : '<div class="kartu mb">' + UI.kosong('Belum ada pendaftaran baru', 'Bagikan tautan halaman daftar ke calon pelanggan.', 'persetujuan') + '</div>') +
        '<div class="kartu"><div class="kartu-kepala"><h3>Riwayat</h3></div>' + (d.selesai.length ? '<div class="tabel-bungkus"><table class="t"><thead><tr><th>Tanggal</th><th>Pondok</th><th>Status</th><th>Keterangan</th></tr></thead><tbody>' +
          d.selesai.map(function (x) { var s = stPil[x.status] || ['abu', x.status]; return '<tr><td>' + tgl(String(x.diputus_waktu || x.waktu).slice(0, 10)) + '</td><td><b>' + esc(x.nama_pondok) + '</b><div class="sub">' + esc(x.kota) + '</div></td><td><span class="pil ' + s[0] + '">' + s[1] + '</span></td><td style="white-space:normal">' + (x.status === 'disetujui' && x.id_pondok ? '<a href="#/pondok/' + esc(x.id_pondok) + '">' + esc(x.kode_pondok) + '</a>' : esc(x.alasan)) + '</td></tr>'; }).join('') +
          '</tbody></table></div>' : UI.kosong('Belum ada riwayat', '', 'log')) + '</div>';
      $('#vDftSalin', ctx.el).addEventListener('click', function () { salin(tautan, 'Tautan halaman daftar'); });
      var cari = function (id) { return d.menunggu.filter(function (x) { return x.id === id; })[0]; };
      ctx.el.addEventListener('click', function (e) {
        var st = e.target.closest('[data-dsetuju]'), tl = e.target.closest('[data-dtolak]');
        if (st) { var x = cari(st.dataset.dsetuju); if (!x) return;
          UI.modal({ judul: 'Setujui pendaftaran?', sub: x.nama_pondok, ok: 'Setujui & buat pondok',
            isi: '<div class="grid g2"><div class="f"><label>Nama pondok</label><input class="in" name="nama" value="' + esc(x.nama_pondok) + '"></div><div class="f"><label>Paket' + (x.jumlah_santri ? ' <small class="sub">(±' + x.jumlah_santri.toLocaleString('id-ID') + ' santri)</small>' : '') + '</label><select class="in" name="paket">' + paketOpsi(x.saran_paket, d.tarif) + '</select></div>' +
              '<label class="cek" style="grid-column:1/-1"><input type="checkbox" name="perintis"' + (d.perintis_sisa > 0 ? ' checked' : ' disabled') + '> Harga perintis' + (d.tarif ? ' (diskon ' + d.tarif.diskon + '% selama ' + d.tarif.bulan_perintis + ' bulan)' : '') + ' · sisa kuota ' + d.perintis_sisa + '</label></div>' +
              '<div class="alert info mt">' + ikon('info', 'k') + '<div>Masa coba <b>' + d.coba + ' hari</b> mulai hari ini. <b>' + esc(x.email) + '</b> otomatis menjadi Admin SITARA pondok ini saat aktivasi.</div></div>',
            saatOk: function (m) { var f = UI.form(m); if (String(f.nama || '').trim().length < 3) { UI.toast('Isi nama pondok.', 'tunggu'); return false; }
              return T('daftar.setujui', { id: x.id, nama: f.nama, paket: f.paket, perintis: !!$('[name=perintis]', m).checked }).then(function (r) { UI.toast(r.kode + ' dibuat · paket ' + r.paket + (r.perintis_sampai ? ' (perintis)' : '') + ' · masa coba sampai ' + tgl(r.aktif_sampai) + '. Lanjutkan Siapkan SITARA otomatis.'); location.hash = '#/pondok/' + r.id_pondok; }); } });
        }
        if (tl) { var y = cari(tl.dataset.dtolak); if (!y) return;
          UI.modal({ judul: 'Tolak pendaftaran?', sub: y.nama_pondok, ok: 'Tolak',
            isi: '<div class="f"><label>Alasan (hanya terlihat di konsol)</label><input class="in" name="alasan" placeholder="mis. data tidak lengkap / pendaftaran uji coba"></div>',
            saatOk: function (m) { var a = $('[name=alasan]', m).value.trim(); if (a.length < 3) { UI.toast('Tulis alasannya.', 'tunggu'); return false; } return T('daftar.tolak', { id: y.id, alasan: a }).then(function () { UI.toast('Pendaftaran ditolak.'); Router.muatUlang(); }); } });
        }
      });
    });
  }
});

/* ---------- v1.2.0: Pembayaran & pengingat (QRIS, templat pesan, catatan halaman bayar) ---------- */
var Bayar = {
  PENANDA: [['kontak', 'Nama pengelola'], ['pondok', 'Nama pondok'], ['kode', 'Kode pondok'], ['keterangan', 'akan/telah berakhir pada'], ['tanggal', 'Tanggal akhir'], ['akibat', 'Kalimat akibat'], ['sisa', 'Sisa hari'], ['harga', 'Harga / bulan'], ['tautan_bayar', 'Tautan bayar (QRIS)'], ['rekening', 'Rekening'], ['vendor', 'Nama vendor']],
  CONTOH: { kode: 'ALHIKMAH-7KQ', nama: 'PP Al-Hikmah', kontak_nama: 'Ust. Ahmad', aktif_sampai: '', sisa: 3, harga: 500000, t_bayar: 'contoh' },
  dasarKonsol: function () { return location.origin + location.pathname.replace(/[^/]*$/, ''); },
  bagian: function (d) {
    var n = d.nilai;
    return '<section class="kartu lb-bag lebar"><div class="kartu-kepala"><h3>Pembayaran & pengingat</h3></div><div class="lb-isi v-byr">' +
      '<div class="v-byr-qris"><b>QRIS dinamis</b><small>Unggah QRIS <b>statis</b> resmi usaha Anda. Di halaman bayar, QRIS diubah otomatis menjadi QRIS dinamis dengan nominal terkunci sesuai tagihan pondok.</small>' +
        '<div class="v-qris-kotak" id="vQrisKotak">' + (d.qris_statis ? '<span>Memuat…</span>' : d.qris ? '<img src="' + d.qris + '" alt="QRIS pembayaran">' : '<span>' + ikon('qr') + '<br>Belum ada QRIS</span>') + '</div>' +
        (d.qris_statis ? '<div class="v-qris-info">' + ikon('centang', 'k') + '<span><b>' + esc((d.qris_info || {}).nama || 'Merchant') + '</b>' + esc((d.qris_info || {}).kota ? ' · ' + d.qris_info.kota : '') + '<br><small>QRIS dinamis aktif</small></span></div>'
          : d.qris ? '<div class="alert tunggu">' + ikon('peringatan', 'k') + '<div>Masih gambar statis (pondok mengetik nominal sendiri). Unggah ulang agar menjadi QRIS dinamis.</div></div>' : '') +
        '<div class="v-byr-aksi"><label class="btn kecil' + (d.qris_statis ? ' dua' : '') + '">' + ikon('unggah', 'k') + (d.qris_statis || d.qris ? ' Ganti QRIS' : ' Unggah gambar QRIS') + '<input type="file" id="vQrisFile" accept="image/*" hidden></label>' +
          '<button type="button" class="btn kecil dua" id="vQrisTeks">Tempel teks QRIS</button>' + (d.qris_statis || d.qris ? '<button type="button" class="btn kecil dua" id="vQrisHapus">Hapus</button>' : '') + '</div>' +
        '<small class="sub">Gunakan gambar QRIS dari aplikasi bank/merchant Anda (bukan QRIS milik orang lain). SITARA membaca kodenya dan memeriksa checksum sebelum disimpan.</small></div>' +
      '<form id="vByr" class="v-byr-form"><div class="f"><label>Pesan pengingat WhatsApp</label><textarea class="in" name="PESAN_PENGINGAT" rows="11" id="vTpl">' + esc(n.PESAN_PENGINGAT) + '</textarea>' +
        '<div class="v-chip" id="vChip">' + this.PENANDA.map(function (x) { return '<button type="button" class="pil garis" data-tanda="' + x[0] + '" title="' + esc(x[1]) + '">{' + x[0] + '}</button>'; }).join('') + '</div>' +
        '<small class="sub">Ketuk penanda untuk menyisipkan. Baris yang penandanya kosong (mis. rekening belum diisi) otomatis dihapus.</small></div>' +
        '<div class="f"><label>Contoh pesan</label><pre class="v-pesan" id="vPratinjau"></pre></div>' +
        '<div class="f"><label>' + esc(d.label.CATATAN_BAYAR) + ' <small>(opsional)</small></label><textarea class="in" name="CATATAN_BAYAR" rows="2" placeholder="mis. Masa aktif diperpanjang paling lambat 1×24 jam setelah bukti diterima.">' + esc(n.CATATAN_BAYAR || '') + '</textarea></div>' +
        '<input type="hidden" name="URL_KONSOL" value="' + esc(this.dasarKonsol()) + '">' +
        '<div class="v-byr-kaki"><button type="button" class="btn dua" id="vTplBawaan">Kembalikan pesan bawaan</button><button class="btn">Simpan</button></div></form>' +
      '</div></section>';
  },
  pasang: function (ctx, d) {
    var self = this, tpl = $('#vTpl', ctx.el), pra = $('#vPratinjau', ctx.el);
    var contoh = Object.assign({}, this.CONTOH, { aktif_sampai: (function () { var t = new Date(Date.now() + 3 * 864e5); return t.getFullYear() + '-' + ('0' + (t.getMonth() + 1)).slice(-2) + '-' + ('0' + t.getDate()).slice(-2); })() });
    var segar = function () { pra.textContent = isiPengingat(contoh, { templat: tpl.value, vendor: { nama: d.nilai.NAMA_VENDOR, rekening: d.nilai.REKENING } }); };
    segar(); tpl.addEventListener('input', segar);
    $('#vChip', ctx.el).addEventListener('click', function (e) {
      var b = e.target.closest('[data-tanda]'); if (!b) return;
      var t = '{' + b.dataset.tanda + '}', a = tpl.selectionStart || tpl.value.length, z = tpl.selectionEnd || a;
      tpl.value = tpl.value.slice(0, a) + t + tpl.value.slice(z); tpl.focus(); tpl.selectionStart = tpl.selectionEnd = a + t.length; segar();
    });
    $('#vTplBawaan', ctx.el).addEventListener('click', function () { tpl.value = d.pesan_bawaan; segar(); });
    $('#vByr', ctx.el).addEventListener('submit', function (e) { e.preventDefault(); UI.tombolSibuk($('button:not([type])', e.target), T('pengaturan.simpan', { nilai: UI.form(e.target) }).then(function () { UI.toast('Pesan & catatan pembayaran disimpan.'); Router.muatUlang(); })).catch(UI.galat); });
    if (d.nilai.URL_KONSOL !== this.dasarKonsol() && /^https:/.test(location.protocol)) T('pengaturan.simpan', { nilai: { URL_KONSOL: this.dasarKonsol() } }, { diam: true }).catch(function () { });   // alamat tautan bayar mengikuti alamat konsol
    var simpanTeks = function (teks) {
      var c = QRIS.periksa(teks);
      if (!c.ok) return UI.toast(c.pesan, 'gagal');
      if (!c.statis) return UI.toast('Ini QRIS dinamis (nominal sudah terkunci). Gunakan QRIS statis toko Anda.', 'gagal');
      return T('pengaturan.qris', { statis: String(teks).trim() }).then(function (r) { UI.toast('QRIS ' + (r.nama || '') + ' tersimpan. Halaman bayar kini memakai QRIS dinamis.'); Router.muatUlang(); }).catch(UI.galat);
    };
    $('#vQrisFile', ctx.el).addEventListener('change', function () {
      var f = this.files && this.files[0]; this.value = ''; if (!f) return;
      UI.toast('Membaca kode QRIS…', 'info');
      QRIS.bacaGambar(f).then(simpanTeks).catch(UI.galat);
    });
    $('#vQrisTeks', ctx.el).addEventListener('click', function () {
      UI.modal({ judul: 'Tempel teks QRIS statis', sub: 'Teks mentah hasil pindai QRIS, diawali 000201 dan diakhiri 6304 + 4 karakter.', ok: 'Simpan',
        isi: '<div class="f"><textarea class="in" name="q" rows="5" spellcheck="false" style="font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12px" placeholder="00020101021126…6304ABCD"></textarea></div>',
        saatOk: function (el) { var v = $('[name=q]', el).value.replace(/\s+/g, ''); if (!v) return false; simpanTeks(v); } });
    });
    if (d.qris_statis) QRIS.muatPustaka().then(function () { var k = $('#vQrisKotak', ctx.el); if (!k) return; k.innerHTML = ''; var c = QRIS.kanvas(d.qris_statis, 600); c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'QRIS statis tersimpan'); k.appendChild(c); }).catch(function (er) { var k = $('#vQrisKotak', ctx.el); if (k) k.innerHTML = '<span>' + esc(er.message) + '</span>'; });
    var h = $('#vQrisHapus', ctx.el); if (h) h.addEventListener('click', function () { UI.konfirmasi('Hapus QRIS?', 'Halaman bayar hanya akan menampilkan rekening.', 'Hapus', true).then(function (y) { if (y) return T('pengaturan.qris', { hapus: true }).then(function () { UI.toast('QRIS dihapus.'); Router.muatUlang(); }); }).catch(UI.galat); });
  },
  /** Kecilkan ke sisi terpanjang 900 px. PNG bila kecil (kode QR tetap tajam), selain itu JPG. */
  kecilkan: function (berkas) {
    return new Promise(function (ok, gagal) {
      var r = new FileReader(); r.onerror = function () { gagal(new Error('Gambar tidak dapat dibaca.')); };
      r.onload = function () {
        var img = new Image(); img.onerror = function () { gagal(new Error('Gambar tidak dapat dibuka.')); };
        img.onload = function () {
          var cobaUkuran = [900, 760, 640], i = 0, hasil = '';
          while (i < cobaUkuran.length) {
            var sk = Math.min(1, cobaUkuran[i] / Math.max(img.width, img.height)), c = document.createElement('canvas');
            c.width = Math.round(img.width * sk); c.height = Math.round(img.height * sk);
            var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
            hasil = c.toDataURL('image/png'); if (hasil.length > 150000) hasil = c.toDataURL('image/jpeg', 0.9);
            if (hasil.length <= 150000) break; i++;
          }
          if (hasil.length > 150000) return gagal(new Error('Gambar QRIS terlalu besar. Potong gambar agar hanya berisi kode QR.'));
          ok(hasil);
        };
        img.src = r.result;
      };
      r.readAsDataURL(berkas);
    });
  }
};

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
