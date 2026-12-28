/**
 * docs/manual/content/sections.js
 * Naskah lengkap Panduan Pengguna PATRA (v1.0, 2026), Subbagian Tata Usaha Dit. POA.
 * Penomoran bab menggunakan angka Romawi (I, II, III...) dan subbab numerik (2.1, 2.2...).
 */

module.exports = {
  meta: {
    appShort: 'PATRA',
    appFull: 'Pengelolaan Anggaran dan Persuratan Tata Usaha',
    unitFooter: 'Subbagian Tata Usaha, Direktorat POA',
    unitMinistry: 'Ditjen PSDKP, Kementerian Kelautan dan Perikanan',
    versionLabel: 'Panduan Pengguna PATRA',
    year: '2026',
    coverTagline:
      'Panduan praktis pengelolaan anggaran DIPA, pemantauan paket pengadaan, kepegawaian, inventaris BMN, dan persuratan dinas Subbagian Tata Usaha.'
  },

  sections: [
    // =========================================================================
    // I. PENDAHULUAN
    // =========================================================================
    {
      id: 'bab-1',
      roman: 'I.',
      tocLevel: 1,
      tocTitle: 'Pendahuluan',
      pageBreakBefore: true,
      heading: 'Pendahuluan',
      body: `
        <p><strong>PATRA</strong> (<em>Pengelolaan Anggaran dan Persuratan Tata Usaha</em>) adalah aplikasi kerja internal Subbagian Tata Usaha, Direktorat Pemantauan dan Operasi Armada (Dit. POA), Ditjen PSDKP. Aplikasi ini berjalan di atas Google Apps Script dengan basis data Google Spreadsheet terpisah (<code>RadarPOA_PATRA_DB</code>) dan penyimpanan berkas bukti di Google Drive (<code>POA_Evidence_PATRA</code>).</p>

        <p>Seluruh pekerjaan harian Tata Usaha dipisah ke dalam lima menu utama yang berdiri sendiri: <strong>Realisasi Anggaran</strong>, <strong>Paket Pengadaan</strong>, <strong>Kepegawaian</strong>, <strong>SIMANPOA</strong>, dan <strong>Persuratan &amp; Naskah</strong>. Pemisahan ini menjaga agar pencatatan dari satu bidang kerja tidak bercampur atau saling menimpa dengan bidang lainnya.</p>

        <p>Di lingkungan Direktorat POA, PATRA terhubung langsung dengan dua aplikasi lain:</p>
        <ul class="manual-list">
          <li><strong>NAKHODA:</strong> setiap kali tim pengawakan menambah awak kapal baru atau mencatat mutasi kapal di NAKHODA, datanya otomatis masuk ke menu Kepegawaian PATRA. Jika nomenklatur jabatan resminya belum lengkap, PATRA menampilkan peringatan agar staf TU segera melengkapinya.</li>
          <li><strong>Radar-POA:</strong> ringkasan serapan anggaran, progres kontrak, kondisi BMN, dan komposisi pegawai dari PATRA dibaca secara otomatis oleh Radar-POA sebagai bahan pemantauan pimpinan.</li>
        </ul>

        <p>Setiap akun memiliki batas akses sesuai peran yang disetujui saat pendaftaran. Rincian kewenangan masing-masing peran dirangkum pada tabel berikut.</p>

        <div class="table-block" data-table-title="Daftar Peran Pengguna dan Batas Hak Akses">
          <table class="doc-table">
            <thead>
              <tr>
                <th style="width:22%;">Peran Akun</th>
                <th style="width:32%;">Cakupan Akses Utama</th>
                <th style="width:46%;">Aksi Khusus yang Diizinkan</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>STAF TU</strong></td>
                <td>Baca dan input pada kelima modul operasional PATRA.</td>
                <td>Input dan revisi laporan anggaran, update progres paket, kelola master pegawai dan sertifikat, catat aset BMN, buat draf usulan penghapusan, serta buat naskah dinas.</td>
              </tr>
              <tr>
                <td><strong>KADIV TU</strong></td>
                <td>Seluruh akses Staf TU ditambah kewenangan verifikasi.</td>
                <td>Menyetujui atau menolak akun staf TU, menganulir data anggaran atau aset, menaikkan tahap usulan penghapusan BMN, mengatur kop surat, serta mengelola daftar email PIC STNK.</td>
              </tr>
              <tr>
                <td><strong>DIREKTUR</strong></td>
                <td>Pemantauan menyeluruh lintas modul dalam mode baca.</td>
                <td>Memantau seluruh dasbor dan riwayat, serta memiliki kewenangan anulir pada laporan anggaran, aset BMN, atau usulan penghapusan bila diperlukan.</td>
              </tr>
              <tr>
                <td><strong>SUPERADMIN</strong></td>
                <td>Akses penuh seluruh fitur dan administrasi sistem.</td>
                <td>Manajemen seluruh pengguna, reset kata sandi, membuka Audit Log transaksi, dan pengaturan sistem.</td>
              </tr>
            </tbody>
          </table>
          <div class="caption table-caption"><span class="cap-label">Tabel 1.</span> Daftar Peran Pengguna dan Batas Hak Akses</div>
        </div>
      `
    },

    // =========================================================================
    // II. AKSES DAN NAVIGASI DASAR
    // =========================================================================
    {
      id: 'bab-2',
      roman: 'II.',
      tocLevel: 1,
      tocTitle: 'Akses dan Navigasi Dasar',
      pageBreakBefore: true,
      heading: 'Akses dan Navigasi Dasar',
      body: `
        <p>Sebelum mulai bekerja di PATRA, pengguna harus masuk menggunakan akun yang sudah disetujui oleh Kepala Subbagian Tata Usaha atau Superadmin. Akun lama dengan domain <code>@sikap.go.id</code> maupun domain baru <code>@patra.go.id</code> atau email kedinasan KKP tetap dapat dipakai.</p>

        <h3 id="sec-2-1" data-toc-code="2.1" data-toc-title="Masuk ke Aplikasi">2.1 Masuk ke Aplikasi</h3>
        <ol class="step-list">
          <li>Buka tautan web aplikasi PATRA melalui peramban (disarankan Chrome atau Edge versi terbaru).</li>
          <li>Pada kolom <strong>Email / NIP</strong>, ketik alamat email kedinasan yang terdaftar atau <strong>NIP 18 digit</strong> tanpa spasi.</li>
          <li>Isi kolom <strong>Password</strong>, lalu klik tombol <strong>Masuk ke Sistem</strong>.</li>
        </ol>

        <div class="figure-block" data-figure-title="Halaman Masuk Aplikasi PATRA">
          <div class="screenshot-frame frame-narrow">
            <img src="screenshots/01_login.png" alt="Halaman Masuk PATRA">
          </div>
          <div class="caption figure-caption"><span class="cap-label">Gambar 1.</span> Halaman Masuk Aplikasi PATRA</div>
        </div>

        <div class="note-box">
          <strong>Lupa kata sandi?</strong> PATRA tidak mengirim tautan reset mandiri ke email pribadi demi menjaga keamanan data. Hubungi Kasubbag TU atau Superadmin untuk melakukan reset kata sandi melalui Panel Administrasi.
        </div>

        <h3 id="sec-2-2" data-toc-code="2.2" data-toc-title="Pendaftaran Akun Baru">2.2 Pendaftaran Akun Baru</h3>
        <p>Jika belum memiliki akun, ajukan pendaftaran langsung dari halaman masuk:</p>
        <ol class="step-list">
          <li>Di bagian bawah kartu masuk, klik tautan <strong>Daftar Akun Baru</strong>.</li>
          <li>Isi nama lengkap sesuai identitas dinas, email kedinasan, NIP bila berstatus ASN, pilih unit <strong>Subbagian Tata Usaha</strong>, lalu buat kata sandi.</li>
          <li>Klik tombol kirim pendaftaran. Status akun otomatis tercatat sebagai <strong>Menunggu Persetujuan</strong> sampai disetujui oleh Kasubbag TU atau Superadmin.</li>
        </ol>

        <div class="figure-block" data-figure-title="Halaman Pendaftaran Akun Baru PATRA">
          <div class="screenshot-frame frame-narrow">
            <img src="screenshots/02_register.png" alt="Halaman Pendaftaran Akun PATRA">
          </div>
          <div class="caption figure-caption"><span class="cap-label">Gambar 2.</span> Halaman Pendaftaran Akun Baru PATRA</div>
        </div>

        <h3 id="sec-2-3" data-toc-code="2.3" data-toc-title="Bilah Navigasi dan Filter Periode">2.3 Bilah Navigasi dan Filter Periode</h3>
        <p>Setelah berhasil masuk, bagian atas layar selalu menampilkan tiga kendali utama:</p>
        <ol class="step-list">
          <li><strong>Bilah Atas:</strong> menampilkan identitas PATRA, ikon notifikasi (pengingat STNK dan disparitas NAKHODA), serta menu profil di kanan atas untuk membuka <strong>Panel Administrasi</strong> atau tombol <strong>Keluar</strong>.</li>
          <li><strong>Bilah Lima Modul Utama:</strong> baris tombol untuk berpindah antar-modul (<strong>Realisasi Anggaran</strong>, <strong>Paket Pengadaan</strong>, <strong>Kepegawaian</strong>, <strong>SIMANPOA</strong>, dan <strong>Persuratan &amp; Naskah</strong>).</li>
          <li><strong>Bilah Filter Periode:</strong> dipakai untuk menyaring data bulanan, triwulanan, atau rentang tanggal sesuai modul yang aktif.</li>
        </ol>

        <div class="figure-block" data-figure-title="Bilah Navigasi Utama dan Filter Periode PATRA">
          <div class="screenshot-frame frame-strip">
            <img src="screenshots/03_topbar_nav.png" alt="Bilah Navigasi Utama PATRA">
          </div>
          <div class="caption figure-caption"><span class="cap-label">Gambar 3.</span> Bilah Navigasi Utama dan Filter Periode PATRA</div>
        </div>
      `
    },

    // =========================================================================
    // III. REALISASI ANGGARAN
    // =========================================================================
    {
      id: 'bab-3',
      roman: 'III.',
      tocLevel: 1,
      tocTitle: 'Realisasi Anggaran',
      pageBreakBefore: true,
      heading: 'Realisasi Anggaran',
      body: `
        <p>Menu <strong>Realisasi Anggaran</strong> dipakai untuk mencatat dan memantau penyerapan DIPA Direktorat POA setiap minggu maupun per bulan. PATRA memisahkan empat angka utama agar tidak tertukar saat pelaporan pimpinan: <strong>Pagu Reguler</strong> vs <strong>Pagu ABT</strong> (Anggaran Belanja Tambahan), serta <strong>Realisasi SP2D</strong> (kas yang sudah cair dari KPPN) vs <strong>Realisasi Akrual</strong> (nilai pekerjaan fisik atau komitmen yang sudah berjalan meskipun SP2D-nya belum seluruhnya cair).</p>

        <h3 id="sec-3-1" data-toc-code="3.1" data-toc-title="Dasbor Penyerapan dan Kurva-S">3.1 Dasbor Penyerapan dan Kurva-S</h3>
        <p>Bagian paling atas menampilkan kartu ringkasan pagu total, persentase serapan SP2D dan Akrual, serta sisa pagu efektif. Seluruh persentase dan sisa anggaran dihitung otomatis di server berdasarkan data transaksi berstatus aktif, sehingga pengguna tidak perlu menghitung manual.</p>

        <div class="figure-block" data-figure-title="Dasbor Penyerapan Anggaran dan Kas Negara">
          <div class="screenshot-frame">
            <img src="screenshots/04_anggaran_dashboard.png" alt="Dasbor Realisasi Anggaran PATRA">
          </div>
          <div class="caption figure-caption"><span class="cap-label">Gambar 4.</span> Dasbor Penyerapan Anggaran dan Kas Negara</div>
        </div>

        <p>Tepat di bawah kartu ringkasan terdapat dua grafik untuk membaca laju serapan sepanjang tahun: <strong>Akumulasi Penyerapan YTD</strong> di sisi kiri dan <strong>Komposisi Realisasi per Bulan</strong> di sisi kanan. Di bawah grafik tersedia rincian per Rincian Output (RO) yang bisa disaring per kode kegiatan (misalnya <code>2350</code>, <code>2351</code>, atau <code>2352</code>) beserta tabel riwayat transaksi mingguan.</p>

        <div class="figure-block" data-figure-title="Grafik Kurva-S, Rincian Output, dan Tabel Riwayat Laporan Anggaran">
          <div class="screenshot-frame">
            <img src="screenshots/04b_anggaran_kurva.png" alt="Kurva-S dan Riwayat Realisasi Anggaran">
          </div>
          <div class="caption figure-caption"><span class="cap-label">Gambar 5.</span> Grafik Kurva-S, Rincian Output, dan Tabel Riwayat Laporan Anggaran</div>
        </div>

        <h3 id="sec-3-2" data-toc-code="3.2" data-toc-title="Penetapan dan Revisi Pagu DIPA">3.2 Penetapan dan Revisi Pagu DIPA</h3>
        <p>Pengaturan pagu dipisahkan dari input realisasi mingguan supaya angka pagu DIPA tidak berubah secara tidak sengaja saat staf melaporkan realisasi rutin.</p>
        <ol class="step-list">
          <li>Pada bagian kanan atas Dasbor Anggaran, klik tombol <strong>Revisi Pagu DIPA</strong>.</li>
          <li>Nilai <strong>Pagu Reguler</strong> dan <strong>Pagu ABT</strong> secara bawaan mengikuti nilai terakhir yang berlaku (<em>carry-forward</em>).</li>
          <li>Jika ada revisi DIPA atau revisi POK dari Kemenkeu, ubah nominal pagu yang terdampak, lalu <strong>wajib</strong> isi kolom <strong>Catatan Revisi Pagu</strong>. Sistem menolak penyimpanan bila angka pagu berubah tanpa catatan revisi.</li>
          <li>Klik <strong>Simpan Pagu</strong>.</li>
        </ol>

        <div class="figure-block" data-figure-title="Jendela Penetapan dan Revisi Pagu DIPA">
          <div class="screenshot-frame frame-modal">
            <img src="screenshots/05_modal_pagu.png" alt="Modal Kelola Pagu DIPA">
          </div>
          <div class="caption figure-caption"><span class="cap-label">Gambar 6.</span> Jendela Penetapan dan Revisi Pagu DIPA</div>
        </div>

        <h3 id="sec-3-3" data-toc-code="3.3" data-toc-title="Pencatatan dan Impor Realisasi Mingguan">3.3 Pencatatan dan Impor Realisasi Mingguan</h3>
        <p>Untuk memasukkan realisasi baru, tersedia dua jalur sesuai sumber data yang dimiliki operator:</p>
        <ol class="step-list">
          <li><strong>Input Langsung via Formulir:</strong> klik <strong>Input Realisasi</strong>, pilih periode minggu pelaporan, lalu masukkan nominal realisasi SP2D dan Akrual untuk porsi Reguler maupun ABT. Jika ingin merinci per kode RO atau komponen, klik <strong>Tambah Baris RO</strong>, lalu klik <strong>Simpan</strong>.</li>
          <li><strong>Impor dari Berkas Excel atau SAKTI:</strong> jika data sudah tersedia dalam rekap Excel atau ekspor FA Detail SAKTI, klik <strong>Impor Excel Realisasi</strong>, unggah berkas <code>.xlsx</code>, periksa ringkasan pratinjau angka yang terbaca, lalu konfirmasi impor.</li>
        </ol>

        <div class="figure-block" data-figure-title="Formulir Input Realisasi Anggaran Mingguan">
          <div class="screenshot-frame frame-modal">
            <img src="screenshots/06_modal_realisasi.png" alt="Modal Input Realisasi Mingguan">
          </div>
          <div class="caption figure-caption"><span class="cap-label">Gambar 7.</span> Formulir Input Realisasi Anggaran Mingguan</div>
        </div>

        <div class="figure-block" data-figure-title="Jendela Impor Data Realisasi Anggaran dari Excel">
          <div class="screenshot-frame frame-modal">
            <img src="screenshots/07_modal_import_realisasi.png" alt="Modal Impor Realisasi">
          </div>
          <div class="caption figure-caption"><span class="cap-label">Gambar 8.</span> Jendela Impor Data Realisasi Anggaran dari Excel</div>
        </div>

        <div class="note-box">
          <strong>Aturan Satu Laporan per Periode:</strong> Satu periode minggu hanya boleh memiliki satu baris berstatus <code>ACTIVE</code>. Jika pada minggu yang sama ada pembaruan angka atau koreksi salah ketik, jangan membuat laporan baru. Gunakan tombol <strong>Revisi</strong> di tabel riwayat.
        </div>

        <h3 id="sec-3-4" data-toc-code="3.4" data-toc-title="Revisi dan Anulir Laporan">3.4 Revisi dan Anulir Laporan</h3>
        <p>PATRA tidak pernah menghapus baris data keuangan secara permanen demi kepentingan jejak audit. Bila terjadi kekeliruan input, pilih tindakan yang tepat pada kolom <strong>Aksi</strong> di tabel riwayat:</p>
        <ul class="manual-list">
          <li><strong>Revisi (Staf TU dan Kasubbag TU):</strong> dipakai jika angka SP2D, Akrual, atau catatan perlu diperbaiki. Baris lama otomatis diberi status <code>SUPERSEDED</code> dan tidak ikut dihitung lagi, sementara baris perbaikan tercatat sebagai baris <code>ACTIVE</code> baru.</li>
          <li><strong>Anulir / VOID (Kasubbag TU, Direktur, atau Superadmin):</strong> dipakai jika sebuah periode salah input total dan ingin dibatalkan seluruhnya. Operator wajib menuliskan alasan pembatalan; setelah berstatus <code>VOID</code>, periode terkait terbuka kembali untuk diinput ulang.</li>
        </ul>

        <div class="table-block" data-table-title="Arti Status Baris Transaksi Realisasi Anggaran">
          <table class="doc-table">
            <thead>
              <tr>
                <th style="width:20%;">Status Baris</th>
                <th style="width:22%;">Masuk Hitungan KPI?</th>
                <th style="width:58%;">Penjelasan</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><span class="st st-green">ACTIVE</span></td>
                <td><strong>Ya</strong></td>
                <td>Data resmi yang sedang berlaku untuk periode tersebut dan masuk ke total serapan YTD.</td>
              </tr>
              <tr>
                <td><span class="st st-amber">SUPERSEDED</span></td>
                <td>Tidak</td>
                <td>Data versi lama yang sudah digantikan oleh baris revisi lebih baru. Disimpan permanen sebagai riwayat audit.</td>
              </tr>
              <tr>
                <td><span class="st st-red">VOID</span></td>
                <td>Tidak</td>
                <td>Laporan dibatalkan oleh pimpinan atau admin beserta alasan tertulis. Periode terkait dapat diinput ulang.</td>
              </tr>
            </tbody>
          </table>
          <div class="caption table-caption"><span class="cap-label">Tabel 2.</span> Arti Status Baris Transaksi Realisasi Anggaran</div>
        </div>

        <div class="figure-block" data-figure-title="Jendela Revisi Laporan Realisasi Anggaran">
          <div class="screenshot-frame frame-modal">
            <img src="screenshots/08_modal_revisi.png" alt="Modal Revisi Anggaran">
          </div>
          <div class="caption figure-caption"><span class="cap-label">Gambar 9.</span> Jendela Revisi Laporan Realisasi Anggaran</div>
        </div>
      `
    },

    // =========================================================================
    // IV. PAKET PENGADAAN
    // =========================================================================
    {
      id: 'bab-4',
      roman: 'IV.',
      tocLevel: 1,
      tocTitle: 'Paket Pengadaan',
      pageBreakBefore: true,
      heading: 'Paket Pengadaan',
      body: `
        <p>Menu <strong>Paket Pengadaan</strong> menggantikan pencatatan manual Excel untuk mengawal seluruh paket pekerjaan di Direktorat POA, mulai dari penyusunan dokumen persiapan sampai serah terima pekerjaan (BAST) dan pembayaran tuntas.</p>

        <h3 id="sec-4-1" data-toc-code="4.1" data-toc-title="Pemantauan Enam Tahap Pengadaan">4.1 Pemantauan Enam Tahap Pengadaan</h3>
        <p>Di bagian atas halaman tampil ringkasan nilai total kontrak, rata-rata progres fisik, jumlah paket selesai BAST, serta paket yang mendekati atau melewati tenggat waktu. Klik salah satu kotak tahap pada bilah pipeline (<strong>Persiapan</strong> sampai <strong>Selesai</strong>) untuk menyaring tabel hanya pada tahap tersebut, atau saring berdasarkan nama PIC Kontrak dan status tenggat.</p>

        <div class="figure-block" data-figure-title="Dasbor Pipeline Enam Tahap Paket Pengadaan">
          <div class="screenshot-frame">
            <img src="screenshots/09_paket_dashboard.png" alt="Dasbor Paket Pengadaan">
          </div>
          <div class="caption figure-caption"><span class="cap-label">Gambar 10.</span> Dasbor Pipeline Enam Tahap Paket Pengadaan</div>
        </div>

        <p>Setiap paket bergerak maju melalui enam tahap baku. Sistem memeriksa kelengkapan data wajib sesuai tahap yang dipilih:</p>

        <div class="table-block" data-table-title="Siklus Enam Tahap Pengadaan dan Kelengkapan Wajib">
          <table class="doc-table">
            <thead>
              <tr>
                <th style="width:18%;">Tahap</th>
                <th style="width:38%;">Makna Operasional</th>
                <th style="width:44%;">Kolom Wajib Diisi di PATRA</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>1. PERSIAPAN</strong></td>
                <td>Penyusunan KAK, HPS, spesifikasi teknis, dan identifikasi RUP.</td>
                <td>Nama Paket, Divisi, Estimasi atau Nilai Pagu, dan Progres Fisik (%).</td>
              </tr>
              <tr>
                <td><strong>2. PEMILIHAN</strong></td>
                <td>Proses tender, seleksi, atau pemesanan e-Katalog LKPP.</td>
                <td>Sama seperti Persiapan; kolom kontrak boleh dikosongkan dulu.</td>
              </tr>
              <tr>
                <td><strong>3. KONTRAK</strong></td>
                <td>SPK atau Surat Perjanjian Kontrak sudah ditandatangani PPK dan penyedia.</td>
                <td><strong>Wajib:</strong> Nomor Kontrak, Nama Rekanan Penyedia, dan Nilai Kontrak.</td>
              </tr>
              <tr>
                <td><strong>4. PELAKSANAAN</strong></td>
                <td>Barang sedang dikirim atau pekerjaan teknis berjalan di lapangan.</td>
                <td>Sama seperti Kontrak, ditambah pembaruan Progres Fisik (0 s.d. 100%), Realisasi Keuangan, dan Target BAST.</td>
              </tr>
              <tr>
                <td><strong>5. BAST</strong></td>
                <td>Hasil pekerjaan diserahterimakan melalui Berita Acara Serah Terima.</td>
                <td><strong>Wajib:</strong> Nomor BAST, Tanggal BAST, dan disarankan melampirkan PDF BAST.</td>
              </tr>
              <tr>
                <td><strong>6. SELESAI</strong></td>
                <td>Pembayaran 100% tuntas dan administrasi kontrak selesai.</td>
                <td>Seluruh data kontrak dan BAST lengkap; realisasi keuangan tidak melebihi nilai kontrak.</td>
              </tr>
            </tbody>
          </table>
          <div class="caption table-caption"><span class="cap-label">Tabel 3.</span> Siklus Enam Tahap Pengadaan dan Kelengkapan Wajib</div>
        </div>

        <h3 id="sec-4-2" data-toc-code="4.2" data-toc-title="Pencatatan dan Pembaruan Paket">4.2 Pencatatan dan Pembaruan Paket</h3>
        <ol class="step-list">
          <li>Untuk paket baru, klik tombol <strong>Catat Paket</strong>. Untuk memperbarui paket yang sudah ada, klik tombol <strong>Update</strong> di baris paket pada tabel.</li>
          <li>Pilih <strong>Tahap Pekerjaan</strong> saat ini, lalu lengkapi PPK, PIC Kontrak, Sumber Dana (RM, PNBP, atau ABT), Nomor Kontrak, dan Rekanan Penyedia.</li>
          <li>Isi <strong>Tanggal Target BAST</strong> agar sistem menghitung sisa hari otomatis dan memberi penanda <strong>Kritis</strong> bila mendekati tenggat (H-14).</li>
          <li>Masukkan <strong>Progres Fisik (%)</strong> pada rentang <code>0</code> sampai <code>100</code> serta nilai <strong>Realisasi Keuangan</strong>. Jika nilai realisasi melampaui nilai kontrak, sistem memunculkan peringatan kelebihan bayar.</li>
          <li>Lampirkan berkas kontrak atau BAST (format PDF atau gambar, maksimal <strong>15 MB</strong>), lalu klik <strong>Simpan</strong>.</li>
        </ol>

        <div class="figure-block" data-figure-title="Formulir Pencatatan dan Pembaruan Paket Pengadaan">
          <div class="screenshot-frame frame-modal">
            <img src="screenshots/10_modal_paket_form.png" alt="Modal Formulir Paket Pengadaan">
          </div>
          <div class="caption figure-caption"><span class="cap-label">Gambar 11.</span> Formulir Pencatatan dan Pembaruan Paket Pengadaan</div>
        </div>

        <h3 id="sec-4-3" data-toc-code="4.3" data-toc-title="Impor Daftar Paket dari Excel">4.3 Impor Daftar Paket dari Excel</h3>
        <p>Bila daftar kontrak berjalan masih dikelola dalam berkas Excel, gunakan fitur <strong>Impor Excel</strong> agar seluruh paket masuk sekaligus:</p>
        <ol class="step-list">
          <li>Klik tombol <strong>Impor Excel</strong> di sudut kanan atas tabel paket.</li>
          <li>Unduh template bawaan bila perlu, atau langsung unggah berkas Excel kontrak yang memuat kolom nama paket, rekanan, nomor kontrak, nilai, dan tahap.</li>
          <li>Periksa tabel pratinjau hasil pembacaan. Pastikan tidak ada baris merah atau galat, kemudian klik tombol konfirmasi impor.</li>
        </ol>

        <div class="figure-block" data-figure-title="Jendela Impor Massal Daftar Paket Pengadaan dari Excel">
          <div class="screenshot-frame frame-modal">
            <img src="screenshots/11_modal_paket_import.png" alt="Modal Impor Excel Paket">
          </div>
          <div class="caption figure-caption"><span class="cap-label">Gambar 12.</span> Jendela Impor Massal Daftar Paket Pengadaan dari Excel</div>
        </div>
      `
    },

    // =========================================================================
    // V. KEPEGAWAIAN
    // =========================================================================
    {
      id: 'bab-5',
      roman: 'V.',
      tocLevel: 1,
      tocTitle: 'Kepegawaian',
      pageBreakBefore: true,
      heading: 'Kepegawaian',
      body: `
        <p>Menu <strong>Kepegawaian</strong> mengelola direktori induk seluruh personel Direktorat POA (baik staf kantor pusat maupun awak kapal pengawas di pangkalan dan stasiun UPT), komposisi lima kategori kepegawaian, ukuran seragam dan sepatu, catatan sertifikat kompetensi, serta sinkronisasi otomatis dari aplikasi <strong>NAKHODA</strong>.</p>

        <h3 id="sec-5-1" data-toc-code="5.1" data-toc-title="Komposisi SDM dan Filter Periode">5.1 Komposisi SDM dan Filter Periode</h3>
        <p>Bagian atas menampilkan sebaran jumlah personel dalam 5 kategori baku: <strong>PNS</strong>, <strong>P3K</strong>, <strong>P3K Paruh Waktu</strong>, <strong>PJLP</strong>, dan <strong>Magang</strong>. Untuk menyaring data berdasarkan kurun waktu tertentu, gunakan pilihan preset <strong>Semua Periode</strong>, <strong>TW I s.d. IV</strong>, <strong>Semester I dan II</strong>, atau <strong>Rentang Kalender</strong>.</p>

        <div class="note-box">
          <strong>Pemilihan Tanggal Menggunakan Kalender:</strong> Kolom tanggal pada filter maupun formulir kepegawaian sengaja dikunci dari ketikan keyboard manual. Klik langsung kolom tanggalnya, lalu pilih tanggal dari kalender pop-up agar format tanggal di basis data selalu seragam.
        </div>

        <div class="figure-block" data-figure-title="Halaman Kepegawaian, Ringkasan Komposisi SDM, dan Filter Periode">
          <div class="screenshot-frame">
            <img src="screenshots/12_pegawai_dashboard.png" alt="Halaman Kepegawaian PATRA">
          </div>
          <div class="caption figure-caption"><span class="cap-label">Gambar 13.</span> Halaman Kepegawaian, Ringkasan Komposisi SDM, dan Filter Periode</div>
        </div>

        <h3 id="sec-5-2" data-toc-code="5.2" data-toc-title="Pengelolaan Data Personel">5.2 Pengelolaan Data Personel</h3>
        <p>Klik <strong>Tambah Pegawai</strong> untuk mendaftarkan personel baru, atau klik <strong>Edit</strong> maupun <strong>Lengkapi</strong> pada baris personel untuk memperbarui profil. Perhatikan empat aturan isian berikut agar data tidak ditolak sistem:</p>
        <ol class="step-list">
          <li><strong>Nama Lengkap wajib HURUF KAPITAL tanpa gelar dan tanpa tanda baca.</strong> Jangan memasukkan titik, koma, angka, atau tanda petik (<code>'</code>). Contoh: <code>MA'RUF, S.Pi.</code> ditulis <code>MARUF</code>.</li>
          <li><strong>Aturan NIP menyesuaikan status kepegawaian:</strong> jika memilih <strong>PNS</strong>, <strong>P3K</strong>, atau <strong>P3K Paruh Waktu</strong>, kolom NIP <strong>wajib diisi 18 digit angka</strong>. Jika memilih <strong>PJLP</strong> atau <strong>Magang</strong>, kolom NIP otomatis disembunyikan.</li>
          <li><strong>Tanpa input Pangkat atau Golongan:</strong> pangkat dan golongan tidak dicatat di PATRA karena sifatnya dinamis mengikuti sistem E-Pegawai pusat.</li>
          <li><strong>NIK, Ukuran Seragam, dan Unggah SK:</strong> kolom NIK dan unggah berkas SK Penempatan atau Surat Tugas bersifat <strong>opsional</strong> (diisi bila berkasnya sudah ada). Lengkapi <strong>Ukuran Baju (S s.d. XXXL)</strong> dan <strong>Ukuran Sepatu (37 s.d. 46)</strong> untuk memudahkan rekap pengadaan seragam. Untuk awak kapal PJLP atau P3K Paruh Waktu, tersedia pilihan jabatan termasuk <em>Juru Masak (Koki)</em> dan <em>Juru Minyak (Oiler)</em>.</li>
        </ol>

        <div class="figure-block" data-figure-title="Formulir Tambah dan Ubah Data Master Pegawai">
          <div class="screenshot-frame frame-modal">
            <img src="screenshots/13_modal_pegawai_master.png" alt="Modal Master Pegawai">
          </div>
          <div class="caption figure-caption"><span class="cap-label">Gambar 14.</span> Formulir Tambah dan Ubah Data Master Pegawai</div>
        </div>

        <h3 id="sec-5-3" data-toc-code="5.3" data-toc-title="Disparitas Data Kiriman NAKHODA">5.3 Disparitas Data Kiriman NAKHODA</h3>
        <p>Di lapangan, pergerakan awak kapal (awak baru, pindah kapal, atau perubahan jabatan dek dan mesin) dicatat lebih dulu oleh tim pengawakan di aplikasi <strong>NAKHODA</strong>. Begitu mereka menyimpan perubahan, data tersebut langsung masuk ke PATRA dengan penanda <code>DISPARITAS_NAKHODA</code> karena operator NAKHODA tidak mengisi nomenklatur jabatan formal Tata Usaha.</p>
        <ol class="step-list">
          <li>Saat ada data kiriman baru, PATRA otomatis memunculkan <strong>banner peringatan berwarna amber</strong> di atas tabel daftar pegawai.</li>
          <li>Klik tombol filter cepat di banner tersebut (atau pilih <strong>Disparitas Nakhoda</strong> pada filter penempatan) untuk menampilkan hanya personel yang perlu dilengkapi.</li>
          <li>Klik tombol <strong>Lengkapi</strong> di baris personel terkait. Periksa catatan perubahan dari NAKHODA, lengkapi <strong>Jabatan Lengkap TU</strong> serta NIP atau status bila perlu, lalu klik <strong>Simpan</strong>.</li>
          <li>Begitu disimpan, status kelengkapan berubah menjadi <strong>LENGKAP</strong> dan baris tersebut keluar dari antrean disparitas.</li>
        </ol>

        <div class="figure-block" data-figure-title="Banner Notifikasi Disparitas Kiriman NAKHODA dan Daftar Antrean">
          <div class="screenshot-frame">
            <img src="screenshots/14_pegawai_disparitas.png" alt="Banner Disparitas NAKHODA">
          </div>
          <div class="caption figure-caption"><span class="cap-label">Gambar 15.</span> Banner Notifikasi Disparitas Kiriman NAKHODA dan Daftar Antrean</div>
        </div>

        <h3 id="sec-5-4" data-toc-code="5.4" data-toc-title="Detail Personel dan Sertifikat Kompetensi">5.4 Detail Personel dan Sertifikat Kompetensi</h3>
        <p>Klik nama personel atau tombol <strong>Detail</strong> pada tabel untuk membuka profil lengkap beserta daftar standar pelatihan atau sertifikat wajib sesuai kelompok jabatannya (misalnya <em>BST-F</em>, <em>ANKAPIN</em>, atau <em>Diklat Fungsional</em>). Dari jendela ini staf TU dapat menambahkan nomor sertifikat, tahun lulus, serta mengunggah bukti pemindaian sertifikat untuk memantau kebutuhan pelatihan (TNA).</p>

        <div class="figure-block" data-figure-title="Jendela Detail Pegawai dan Progres Sertifikat Kompetensi">
          <div class="screenshot-frame frame-modal">
            <img src="screenshots/15_modal_pegawai_detail.png" alt="Modal Detail Pegawai dan Sertifikat">
          </div>
          <div class="caption figure-caption"><span class="cap-label">Gambar 16.</span> Jendela Detail Pegawai dan Progres Sertifikat Kompetensi</div>
        </div>
      `
    },

    // =========================================================================
    // VI. INVENTARIS ASET BMN
    // =========================================================================
    {
      id: 'bab-6',
      roman: 'VI.',
      tocLevel: 1,
      tocTitle: 'Inventaris Aset BMN',
      pageBreakBefore: true,
      heading: 'Inventaris Aset BMN',
      body: `
        <p>Menu <strong>SIMANPOA</strong> dibuka dalam ruang kerja penuh tersendiri yang terbagi menjadi dua pilar kerja di bilah hijau bagian atas: <strong>Penatausahaan BMN</strong> (terdiri atas sub-tab <em>Neraca BMN</em>, <em>SAKTI 11</em>, <em>Register Aset</em>, dan <em>Kendaraan Dinas</em>) serta <strong>Pengelolaan &amp; Penghapusan</strong> (terdiri atas <em>Arsip Penghapusan</em> dan <em>Usulan Penghapusan Kemenkeu</em>). Di kanan atas selalu tersedia empat tombol cepat: <strong>Peringatan STNK</strong>, <strong>Sinkronisasi SAKTI</strong>, <strong>Ekspor (.xlsx)</strong>, dan <strong>Catat Aset</strong>. Untuk kembali ke modul PATRA lainnya, klik tombol panah kembali di sudut kiri atas bilah SIMANPOA.</p>

        <h3 id="sec-6-1" data-toc-code="6.1" data-toc-title="Neraca BMN dan Sinkronisasi SAKTI">6.1 Neraca BMN dan Sinkronisasi SAKTI</h3>
        <p>Sub-tab <strong>Neraca BMN</strong> dan <strong>SAKTI 11</strong> menyajikan ringkasan nilai aset satker (Persediaan, Aset Tetap Bruto, Akumulasi Penyusutan, Aset Tak Berwujud, hingga Neraca Bersih) yang disinkronkan dari laporan aplikasi SAKTI Kemenkeu.</p>
        <ol class="step-list">
          <li>Untuk memperbarui angka neraca atau rekap mutasi 11 kolom, klik tombol <strong>Sinkronisasi SAKTI</strong> di bilah atas SIMANPOA.</li>
          <li>Pilih jenis dokumen sumber dari SAKTI (PDF atau Excel Neraca maupun Rekap Intra dan Ekstra), unggah berkasnya, lalu tunggu pratinjau hasil pembacaan otomatis.</li>
          <li>Pastikan total nilai cocok dengan cetakan SAKTI, lalu klik <strong>Simpan Sinkronisasi</strong>.</li>
        </ol>

        <div class="figure-block" data-figure-title="Pilar Penatausahaan BMN: Sub-Tab Neraca BMN">
          <div class="screenshot-frame">
            <img src="screenshots/16_simanpoa_neraca.png" alt="Sub-Tab Neraca BMN SIMANPOA">
          </div>
          <div class="caption figure-caption"><span class="cap-label">Gambar 17.</span> Pilar Penatausahaan BMN: Sub-Tab Neraca BMN</div>
        </div>

        <div class="figure-block" data-figure-title="Jendela Sinkronisasi Dokumen Laporan SAKTI">
          <div class="screenshot-frame frame-modal">
            <img src="screenshots/17_modal_sakti_sync.png" alt="Modal Sinkronisasi SAKTI">
          </div>
          <div class="caption figure-caption"><span class="cap-label">Gambar 18.</span> Jendela Sinkronisasi Dokumen Laporan SAKTI</div>
        </div>

        <h3 id="sec-6-2" data-toc-code="6.2" data-toc-title="Register Aset Fisik dan Geotagging">6.2 Register Aset Fisik dan Geotagging</h3>
        <p>Berbeda dari rekap agregat SAKTI, sub-tab <strong>Register Aset</strong> menerapkan prinsip pencatatan satuan (<strong>1 barang fisik = 1 baris</strong>). Jangan pernah menggabungkan banyak barang dalam satu entri (misalnya menulis <em>"20 Unit Laptop Rp 200.000.000"</em>), karena setiap unit fisik punya NUP, lokasi ruangan, kondisi, dan proses penghapusan yang berbeda.</p>

        <div class="table-block" data-table-title="Klasifikasi Pencatatan dan Kondisi Fisik Aset BMN">
          <table class="doc-table">
            <thead>
              <tr>
                <th style="width:24%;">Pengelompokan</th>
                <th style="width:20%;">Label Sistem</th>
                <th style="width:56%;">Penjelasan Praktis</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td rowspan="2"><strong>Jenis Pencatatan</strong></td>
                <td><strong>BUKU</strong></td>
                <td>Aset intrakomptabel (Belanja Modal Akun 53), tercatat di Neraca Keuangan Satker dan memiliki nilai penyusutan.</td>
              </tr>
              <tr>
                <td><strong>REGULER</strong></td>
                <td>Aset ekstrakomptabel (di bawah batas kapitalisasi atau Akun 52), tetap dicatat per-unit untuk pengawasan inventaris ruangan.</td>
              </tr>
              <tr>
                <td rowspan="3"><strong>Kondisi Fisik</strong></td>
                <td><span class="st st-green">BAIK</span></td>
                <td>Berfungsi normal dan layak pakai untuk operasional harian.</td>
              </tr>
              <tr>
                <td><span class="st st-amber">RUSAK RINGAN</span></td>
                <td>Masih bisa dipakai atau masih ekonomis untuk diperbaiki dan diservis.</td>
              </tr>
              <tr>
                <td><span class="st st-red">RUSAK BERAT</span></td>
                <td>Tidak layak pakai atau tidak ekonomis diperbaiki. Otomatis masuk daftar kandidat <strong>Usulan Penghapusan BMN</strong>.</td>
              </tr>
            </tbody>
          </table>
          <div class="caption table-caption"><span class="cap-label">Tabel 4.</span> Klasifikasi Pencatatan dan Kondisi Fisik Aset BMN</div>
        </div>

        <div class="figure-block" data-figure-title="Sub-Tab Register Aset Granular dan Peta Sebaran UPT">
          <div class="screenshot-frame">
            <img src="screenshots/18_simanpoa_register.png" alt="Sub-Tab Register Aset SIMANPOA">
          </div>
          <div class="caption figure-caption"><span class="cap-label">Gambar 19.</span> Sub-Tab Register Aset Granular dan Peta Sebaran UPT</div>
        </div>

        <p>Cara mendaftarkan satu unit aset baru:</p>
        <ol class="step-list">
          <li>Klik tombol <strong>Catat Aset</strong> di bilah atas SIMANPOA.</li>
          <li>Masukkan <strong>Kode Barang 10 digit</strong> Kemenkeu, <strong>NUP</strong>, Nama Barang, Merek atau Tipe, Kategori, Tanggal dan Nilai Perolehan, serta Kondisi Fisik.</li>
          <li>Unggah <strong>Foto Fisik Barang</strong>. Begitu foto dipilih, PATRA membaca metadata GPS (EXIF) dari file foto asli sebelum dikompresi. Jika foto tidak memiliki koordinat EXIF (misalnya foto kiriman WhatsApp yang metadatanya terhapus), klik tombol ambil lokasi GPS perangkat. Jika izin GPS tidak tersedia, sistem memakai koordinat pangkalan profil pengunggah.</li>
          <li>Di server, koordinat tersebut otomatis dicocokkan menggunakan perhitungan jarak ke daftar pangkalan UPT PSDKP terdekat. Klik <strong>Simpan Aset</strong>.</li>
        </ol>

        <div class="figure-block" data-figure-title="Formulir Pencatatan Aset Fisik BMN dan Pengambilan Geotagging">
          <div class="screenshot-frame frame-modal">
            <img src="screenshots/19_modal_bmn_form.png" alt="Modal Catat Aset BMN">
          </div>
          <div class="caption figure-caption"><span class="cap-label">Gambar 20.</span> Formulir Pencatatan Aset Fisik BMN dan Pengambilan Geotagging</div>
        </div>

        <h3 id="sec-6-3" data-toc-code="6.3" data-toc-title="Kendaraan Dinas dan Pemindaian STNK">6.3 Kendaraan Dinas dan Pemindaian STNK</h3>
        <p>Sub-tab <strong>Kendaraan Dinas</strong> memantau kendaraan dinas roda 4 dan roda 2 beserta nama pemegang, nomor polisi, jatuh tempo pajak tahunan, dan jatuh tempo STNK 5 tahunan. Jika ada kendaraan yang mendekati jatuh tempo (H-7 untuk pajak tahunan atau H-30 untuk STNK 5 tahunan) maupun sudah lewat tenggat, angka peringatan muncul di tombol <strong>Peringatan STNK</strong> dan email pengingat otomatis dikirim ke PIC BMN yang terdaftar di Panel Administrasi.</p>

        <div class="figure-block" data-figure-title="Sub-Tab Kendaraan Dinas dan Pemantauan Jatuh Tempo STNK">
          <div class="screenshot-frame">
            <img src="screenshots/20_simanpoa_kendaraan.png" alt="Sub-Tab Kendaraan Dinas">
          </div>
          <div class="caption figure-caption"><span class="cap-label">Gambar 21.</span> Sub-Tab Kendaraan Dinas dan Pemantauan Jatuh Tempo STNK</div>
        </div>

        <p>Saat menambah kendaraan baru atau memperbarui STNK yang baru diperpanjang:</p>
        <ol class="step-list">
          <li>Klik tombol tambah kendaraan (atau klik aksi <strong>Perbarui STNK</strong> pada baris kendaraan yang sudah ada).</li>
          <li>Unggah foto STNK yang jelas dan tidak silau, lalu jalankan fitur <strong>Pindai STNK (OCR)</strong>. Sistem membaca nomor polisi, nomor rangka, nomor mesin, dan tanggal berlaku STNK atau pajak secara otomatis ke dalam kolom form.</li>
          <li>Periksa kembali hasil bacaan OCR (terutama angka <code>0</code> dan huruf <code>O</code> pada nomor polisi dan nomor rangka), lengkapi data pemegang kendaraan, lalu klik <strong>Simpan</strong>.</li>
        </ol>

        <div class="figure-block" data-figure-title="Formulir Data Kendaraan Dinas dengan Fitur Pindai OCR STNK">
          <div class="screenshot-frame frame-modal">
            <img src="screenshots/21_modal_kendaraan_ocr.png" alt="Modal Kendaraan Dinas OCR STNK">
          </div>
          <div class="caption figure-caption"><span class="cap-label">Gambar 22.</span> Formulir Data Kendaraan Dinas dengan Fitur Pindai OCR STNK</div>
        </div>

        <h3 id="sec-6-4" data-toc-code="6.4" data-toc-title="Usulan Penghapusan BMN ke Kemenkeu">6.4 Usulan Penghapusan BMN ke Kemenkeu</h3>
        <p>Untuk mengusulkan pemusnahan atau lelang aset rusak berat ke DJKN atau KPKNL Kemenkeu, pindah ke pilar <strong>Pengelolaan &amp; Penghapusan</strong> lalu buka sub-tab <strong>Usulan Penghapusan</strong>. Hanya aset berstatus <code>AKTIF</code> dengan kondisi <code>RUSAK_BERAT</code> yang bisa dipilih masuk ke berkas usulan.</p>

        <div class="table-block" data-table-title="Alur Lima Tahap Usulan Penghapusan BMN dan Status Aset">
          <table class="doc-table">
            <thead>
              <tr>
                <th style="width:24%;">Tahap Berkas</th>
                <th style="width:24%;">Dokumen Wajib Diunggah</th>
                <th style="width:22%;">Status Aset Terkait</th>
                <th style="width:30%;">Keterangan Proses</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>1. DRAFT USULAN</strong></td>
                <td>Daftar aset terpilih</td>
                <td><span class="st st-purple">DALAM PENGHAPUSAN</span></td>
                <td>Aset otomatis dikarantina agar tidak bisa diedit atau masuk berkas ganda.</td>
              </tr>
              <tr>
                <td><strong>2. SURAT USULAN</strong></td>
                <td>Scan Surat Usulan Satker</td>
                <td><span class="st st-purple">DALAM PENGHAPUSAN</span></td>
                <td>Usulan resmi dikirim ke Setditjen atau Pengelola Barang.</td>
              </tr>
              <tr>
                <td><strong>3. PERSETUJUAN KEMENKEU</strong></td>
                <td>Surat Izin DJKN / KPKNL</td>
                <td><span class="st st-purple">DALAM PENGHAPUSAN</span></td>
                <td>Mencatat nomor izin, tanggal, dan nama instansi KPKNL atau DJKN.</td>
              </tr>
              <tr>
                <td><strong>4. SK PENGHAPUSAN</strong></td>
                <td>PDF SK Penghapusan KKP</td>
                <td><span class="st st-purple">DALAM PENGHAPUSAN</span></td>
                <td>Penetapan penghapusan oleh Pengguna Barang KKP.</td>
              </tr>
              <tr>
                <td><strong>5. BAST SELESAI</strong></td>
                <td>Scan BAST / Risalah Lelang</td>
                <td><span class="st st-slate">DIHAPUS</span></td>
                <td>Proses tuntas; aset keluar permanen dari daftar aset aktif.</td>
              </tr>
              <tr>
                <td><strong>DITOLAK / VOID</strong></td>
                <td>Alasan penolakan atau anulir</td>
                <td><span class="st st-green">AKTIF (Pulih)</span></td>
                <td>Sistem otomatis membuka karantina dan mengembalikan aset menjadi <code>AKTIF</code>.</td>
              </tr>
            </tbody>
          </table>
          <div class="caption table-caption"><span class="cap-label">Tabel 5.</span> Alur Lima Tahap Usulan Penghapusan BMN dan Status Aset</div>
        </div>

        <div class="figure-block" data-figure-title="Sub-Tab Usulan Penghapusan BMN pada Pilar Pengelolaan">
          <div class="screenshot-frame">
            <img src="screenshots/22_simanpoa_usulan_hapus.png" alt="Sub-Tab Usulan Penghapusan BMN">
          </div>
          <div class="caption figure-caption"><span class="cap-label">Gambar 23.</span> Sub-Tab Usulan Penghapusan BMN pada Pilar Pengelolaan</div>
        </div>

        <p>Langkah mengawal berkas hingga tuntas:</p>
        <ol class="step-list">
          <li>Klik <strong>Buat Usulan Baru</strong>, centang satu atau lebih aset <code>RUSAK_BERAT</code> dari daftar, isi alasan penghapusan, lalu klik <strong>Simpan Draft</strong>. Status aset terkait langsung berubah menjadi <code>DALAM_PENGHAPUSAN</code>.</li>
          <li>Saat surat tahap berikutnya terbit, klik <strong>Detail</strong> pada kartu berkas untuk membuka pelacak 5 tahap (<em>stepper</em>).</li>
          <li>Khusus <strong>Kasubbag TU</strong> atau <strong>Superadmin</strong>: isi nomor dan tanggal surat, unggah berkas PDF-nya, lalu klik tombol naik tahap. Ulangi hingga tahap <strong>BAST Selesai</strong>.</li>
        </ol>

        <div class="figure-block" data-figure-title="Jendela Detail Berkas Usulan Penghapusan dengan Pelacak Lima Tahap">
          <div class="screenshot-frame frame-modal">
            <img src="screenshots/23_modal_detail_hapus.png" alt="Modal Detail Usulan Penghapusan">
          </div>
          <div class="caption figure-caption"><span class="cap-label">Gambar 24.</span> Jendela Detail Berkas Usulan Penghapusan dengan Pelacak Lima Tahap</div>
        </div>
      `
    },

    // =========================================================================
    // VII. PERSURATAN DAN NASKAH DINAS
    // =========================================================================
    {
      id: 'bab-7',
      roman: 'VII.',
      tocLevel: 1,
      tocTitle: 'Persuratan dan Naskah Dinas',
      pageBreakBefore: true,
      heading: 'Persuratan dan Naskah Dinas',
      body: `
        <p>Menu <strong>Persuratan &amp; Naskah</strong> dipakai untuk menyusun surat dinas, nota dinas, surat tugas, BAST, hingga bundel SPJ sesuai format <strong>Permen KP Nomor 13 Tahun 2025</strong> dan kode klasifikasi arsip <strong>Permen KP Nomor 9 Tahun 2021</strong>. Penomoran surat otomatis berurutan per tahun menggunakan kode unit pengolah (bawaan <code>DJPSDKP.3</code>) sehingga tidak terjadi nomor ganda.</p>

        <h3 id="sec-7-1" data-toc-code="7.1" data-toc-title="Pengaturan Kop dan Penandatangan">7.1 Pengaturan Kop dan Penandatangan</h3>
        <p>Sebelum mencetak naskah pertama kali atau bila ada pergantian pejabat (Direktur, Kasubbag TU, atau PPK), perbarui master kop dan penandatangan:</p>
        <ol class="step-list">
          <li>Klik tombol <strong>Kop &amp; Penandatangan</strong> di kanan atas halaman Persuratan (khusus Kasubbag TU atau Superadmin).</li>
          <li>Periksa kode unit pengolah, alamat kop, dan daftar nama beserta NIP pejabat penandatangan, lalu klik <strong>Simpan Konfigurasi</strong>. Perubahan langsung berlaku pada seluruh draf baru.</li>
        </ol>

        <div class="figure-block" data-figure-title="Jendela Pengaturan Kop Surat dan Pejabat Penandatangan">
          <div class="screenshot-frame frame-modal">
            <img src="screenshots/24_modal_nd_config.png" alt="Modal Pengaturan Kop Naskah Dinas">
          </div>
          <div class="caption figure-caption"><span class="cap-label">Gambar 25.</span> Jendela Pengaturan Kop Surat dan Pejabat Penandatangan</div>
        </div>

        <h3 id="sec-7-2" data-toc-code="7.2" data-toc-title="Penyusunan Naskah dan Pratinjau Cetak">7.2 Penyusunan Naskah dan Pratinjau Cetak</h3>
        <p>Tersedia delapan template siap pakai yang sebagian kolomnya menarik data langsung dari modul lain di PATRA (seperti daftar pegawai untuk Surat Tugas, nomor kontrak untuk BAST Paket, atau nomor polisi kendaraan untuk Nodin Pajak dan STNK).</p>

        <div class="table-block" data-table-title="Daftar Delapan Template Naskah Dinas dan Kode Klasifikasi">
          <table class="doc-table">
            <thead>
              <tr>
                <th style="width:28%;">Template Naskah</th>
                <th style="width:16%;">Kode Klasifikasi</th>
                <th style="width:56%;">Peruntukan Utama</th>
              </tr>
            </thead>
            <tbody>
              <tr><td><strong>Nota Dinas</strong></td><td><code>TU.210</code></td><td>Komunikasi internal antar pejabat, laporan mingguan, atau usulan kegiatan.</td></tr>
              <tr><td><strong>Surat Dinas Keluar</strong></td><td><code>TU.210</code></td><td>Korespondensi resmi eksternal ke UPT PSDKP, Biro, KPKNL, atau instansi mitra.</td></tr>
              <tr><td><strong>Surat Undangan Rapat</strong></td><td><code>TU.330</code></td><td>Undangan rapat atau rakor lengkap waktu, tempat, agenda, dan daftar hadir.</td></tr>
              <tr><td><strong>Surat Tugas</strong></td><td><code>KP.210</code></td><td>Penugasan personel atau awak kapal dengan multi-pilih nama dan NIP dari master pegawai.</td></tr>
              <tr><td><strong>BAST Paket Pengadaan</strong></td><td><code>PL.110</code></td><td>Berita Acara Serah Terima pekerjaan lengkap nomor kontrak, nilai, dan terbilang rupiah.</td></tr>
              <tr><td><strong>BAST Penempatan BMN</strong></td><td><code>PL.310</code></td><td>Serah terima atau pinjam pakai aset fisik individual (Kode Barang, NUP, lokasi).</td></tr>
              <tr><td><strong>Nodin Pajak / STNK</strong></td><td><code>PL.210</code></td><td>Pengajuan biaya perpanjangan pajak tahunan atau STNK 5 tahunan kendaraan dinas.</td></tr>
              <tr><td><strong>Bundel SPJ &amp; Kuitansi</strong></td><td><code>KU.210</code></td><td>Nodin bayar, kuitansi terbilang, dan pengecekan otomatis urutan tanggal dokumen SPJ.</td></tr>
            </tbody>
          </table>
          <div class="caption table-caption"><span class="cap-label">Tabel 6.</span> Daftar Delapan Template Naskah Dinas dan Kode Klasifikasi</div>
        </div>

        <div class="figure-block" data-figure-title="Halaman Persuratan, Delapan Template Cepat, dan Buku Agenda">
          <div class="screenshot-frame">
            <img src="screenshots/25_naskah_dashboard.png" alt="Halaman Persuratan dan Naskah Dinas">
          </div>
          <div class="caption figure-caption"><span class="cap-label">Gambar 26.</span> Halaman Persuratan, Delapan Template Cepat, dan Buku Agenda</div>
        </div>

        <ol class="step-list">
          <li>Klik salah satu kartu template (misalnya <strong>Nota Dinas</strong>) atau tombol <strong>Buat Naskah Baru</strong>.</li>
          <li>Isi tujuan, perihal, tanggal naskah, dan uraian isi pada panel kiri. Sisi kanan layar langsung menampilkan <strong>Pratinjau Cetak</strong> lengkap dengan kop resmi KKP dan nomor surat otomatis.</li>
          <li>Khusus <strong>Bundel SPJ</strong>, sistem otomatis memeriksa kronologi tanggal (misalnya mencegah tanggal BAST lebih awal dari tanggal kontrak atau tanggal kuitansi mendahului Surat Tugas).</li>
          <li>Klik <strong>Simpan Naskah</strong> untuk mencatatnya ke Buku Agenda.</li>
        </ol>

        <div class="figure-block" data-figure-title="Penyusun Naskah Dinas dengan Pratinjau Langsung Permen KP 13/2025">
          <div class="screenshot-frame frame-modal">
            <img src="screenshots/26_modal_nd_composer.png" alt="Modal Penyusun Naskah Dinas">
          </div>
          <div class="caption figure-caption"><span class="cap-label">Gambar 27.</span> Penyusun Naskah Dinas dengan Pratinjau Langsung Permen KP 13/2025</div>
        </div>

        <h3 id="sec-7-3" data-toc-code="7.3" data-toc-title="Buku Agenda, Ekspor, dan Status TTE">7.3 Buku Agenda, Ekspor, dan Status TTE</h3>
        <p>Dari tabel <strong>Buku Agenda Naskah Dinas Keluar</strong>, klik naskah yang sudah disimpan untuk:</p>
        <ul class="manual-list">
          <li><strong>Cetak Langsung atau PDF:</strong> mencetak dokumen siap tanda tangan basah atau pratinjau rapat.</li>
          <li><strong>Ekspor ke Google Docs atau .docx:</strong> menghasilkan berkas draf yang siap diunggah ke aplikasi <strong>SRIKANDI</strong> untuk tanda tangan elektronik (status otomatis bergeser menjadi <strong>Menunggu TTE SRIKANDI</strong>).</li>
          <li><strong>Tautkan Berkas Final TTE:</strong> setelah dokumen bertanda tangan elektronik terbit dari SRIKANDI, tautkan berkas PDF finalnya di jendela detail agar status berubah menjadi <strong>Final Bertanda TTE</strong> dan arsip digitalnya tersimpan rapi.</li>
        </ul>
      `
    },

    // =========================================================================
    // VIII. PANEL ADMINISTRASI
    // =========================================================================
    {
      id: 'bab-8',
      roman: 'VIII.',
      tocLevel: 1,
      tocTitle: 'Panel Administrasi',
      pageBreakBefore: true,
      heading: 'Panel Administrasi',
      body: `
        <p>Panel Administrasi dibuka melalui menu profil di pojok kanan atas layar dan hanya tampil bagi akun berperan <strong>Kasubbag TU (KADIV)</strong> dan <strong>Superadmin</strong>. Di dalamnya tersedia empat tab pengelolaan utama untuk menjaga keamanan akses dan otomatisasi pengingat.</p>

        <h3 id="sec-8-1" data-toc-code="8.1" data-toc-title="Persetujuan Akun dan Manajemen Pengguna">8.1 Persetujuan Akun dan Manajemen Pengguna</h3>
        <ul class="manual-list">
          <li><strong>Persetujuan:</strong> menampilkan daftar pendaftar akun baru berstatus <code>PENDING</code>. Klik <strong>Setujui</strong> untuk mengaktifkan akses, atau <strong>Tolak</strong> disertai catatan alasan.</li>
          <li><strong>Pengguna:</strong> daftar seluruh akun aktif untuk mengubah peran, menonaktifkan akun staf yang sudah pindah tugas, atau melakukan <strong>Reset Password</strong>.</li>
          <li><strong>Audit Log:</strong> khusus Superadmin, berisi catatan kronologis seluruh aksi penting (input, revisi, anulir, dan perubahan konfigurasi) lengkap dengan nama pelaku dan waktu transaksi.</li>
        </ul>

        <div class="figure-block" data-figure-title="Panel Administrasi: Tab Persetujuan Pendaftaran Akun Baru">
          <div class="screenshot-frame frame-compact">
            <img src="screenshots/27_admin_panel.png" alt="Panel Administrasi PATRA">
          </div>
          <div class="caption figure-caption"><span class="cap-label">Gambar 28.</span> Panel Administrasi: Tab Persetujuan Pendaftaran Akun Baru</div>
        </div>

        <h3 id="sec-8-2" data-toc-code="8.2" data-toc-title="Pengingat Mingguan dan Email PIC STNK">8.2 Pengingat Mingguan dan Email PIC STNK</h3>
        <p>Pada tab <strong>Pengingat</strong>, atur pengingat mingguan laporan TU serta daftar alamat email <strong>PIC BMN penerima pengingat jatuh tempo pajak dan STNK</strong>. Pisahkan alamat email dengan koma (misalnya <code>pic1@kkp.go.id, pic2@kkp.go.id</code>), atur batas hari peringatan, klik <strong>Simpan Pengaturan</strong>, lalu tekan <strong>Kirim Email Uji Coba</strong> untuk memastikan pesan masuk ke kotak masuk PIC yang dituju.</p>

        <div class="figure-block" data-figure-title="Pengaturan Pengingat Mingguan dan Daftar Email PIC STNK">
          <div class="screenshot-frame frame-compact">
            <img src="screenshots/27b_admin_stnk_config.png" alt="Pengaturan Notifikasi STNK Admin">
          </div>
          <div class="caption figure-caption"><span class="cap-label">Gambar 29.</span> Pengaturan Pengingat Mingguan dan Daftar Email PIC STNK</div>
        </div>
      `
    },

    // =========================================================================
    // IX. PENANGANAN KENDALA UMUM
    // =========================================================================
    {
      id: 'bab-9',
      roman: 'IX.',
      tocLevel: 1,
      tocTitle: 'Penanganan Kendala Umum',
      pageBreakBefore: true,
      heading: 'Penanganan Kendala Umum',
      body: `
        <p>Jika menemui pesan peringatan atau kendala saat mengoperasikan PATRA, periksa daftar penanganan cepat berikut sebelum menghubungi administrator.</p>

        <div class="table-block" data-table-title="Daftar Kendala Umum dan Langkah Penyelesaian Cepat">
          <table class="doc-table">
            <thead>
              <tr>
                <th style="width:32%;">Kendala / Pesan di Layar</th>
                <th style="width:26%;">Penyebab Umum</th>
                <th style="width:42%;">Langkah Penyelesaian</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Tidak bisa mengetik tanggal secara manual</strong> di kolom Kepegawaian atau Surat Tugas.</td>
                <td>Kolom diproteksi agar format tanggal tidak keliru.</td>
                <td>Klik ikon kalender kecil di ujung kanan kolom tanggal, lalu pilih tanggal langsung dari kalender pop-up.</td>
              </tr>
              <tr>
                <td><strong>Simpan data pegawai ditolak</strong> pada kolom Nama atau NIP.</td>
                <td>Nama masih mengandung gelar atau tanda baca, atau NIP bukan 18 digit angka.</td>
                <td>Hapus gelar dan tanda petik atau titik pada nama (contoh: <code>MARUF</code>). Pastikan status <code>PJLP</code> atau <code>MAGANG</code> dipilih bila personel tidak memiliki NIP.</td>
              </tr>
              <tr>
                <td><strong>Gagal simpan perubahan Pagu DIPA.</strong></td>
                <td>Nominal pagu diubah tetapi kolom Catatan Revisi masih kosong.</td>
                <td>Isi kolom <strong>Catatan Revisi Pagu</strong> dengan keterangan dasar revisi DIPA atau POK, lalu simpan ulang.</td>
              </tr>
              <tr>
                <td><strong>Periode minggu anggaran tidak bisa diinput lagi.</strong></td>
                <td>Sudah ada laporan berstatus <code>ACTIVE</code> pada minggu tersebut.</td>
                <td>Gunakan tombol <strong>Revisi</strong> di tabel riwayat untuk memperbarui angka, atau minta Kasubbag TU melakukan <strong>Anulir</strong> bila ingin input ulang dari awal.</td>
              </tr>
              <tr>
                <td><strong>Aset BMN tidak muncul</strong> saat membuat Usulan Penghapusan.</td>
                <td>Kondisi aset belum <code>RUSAK_BERAT</code>, atau sudah masuk berkas usulan lain (<code>DALAM_PENGHAPUSAN</code>).</td>
                <td>Periksa kondisi aset di Register Aset dan pastikan belum masuk berkas penghapusan aktif lainnya.</td>
              </tr>
              <tr>
                <td><strong>Gagal mengunggah lampiran PDF atau foto.</strong></td>
                <td>Ukuran file melewati batas maksimal penyimpanan (<strong>15 MB</strong> untuk dokumen atau foto).</td>
                <td>Kompres ukuran PDF atau foto terlebih dahulu hingga di bawah 15 MB, lalu unggah kembali.</td>
              </tr>
              <tr>
                <td><strong>Koordinat foto BMN tidak terbaca otomatis.</strong></td>
                <td>Foto dikirim lewat aplikasi pesan sehingga metadata EXIF terhapus.</td>
                <td>Gunakan file foto asli dari kamera ponsel, atau klik tombol ambil <strong>GPS Browser</strong> saat berada di lokasi barang.</td>
              </tr>
              <tr>
                <td><strong>Tombol Panel Administrasi atau Anulir tidak terlihat.</strong></td>
                <td>Peran akun masih berstatus <code>STAF</code>.</td>
                <td>Aksi tersebut dibatasi untuk <code>KADIV</code>, <code>DIREKTUR</code>, atau <code>SUPERADMIN</code>. Koordinasikan dengan Kasubbag TU.</td>
              </tr>
            </tbody>
          </table>
          <div class="caption table-caption"><span class="cap-label">Tabel 7.</span> Daftar Kendala Umum dan Langkah Penyelesaian Cepat</div>
        </div>
      `
    },

    // =========================================================================
    // X. PENUTUP
    // =========================================================================
    {
      id: 'bab-10',
      roman: 'X.',
      tocLevel: 1,
      tocTitle: 'Penutup',
      pageBreakBefore: true,
      heading: 'Penutup',
      body: `
        <p>Panduan ini disusun sebagai acuan kerja harian bagi seluruh pegawai di Subbagian Tata Usaha dan unit terkait di lingkungan Direktorat Pemantauan dan Operasi Armada dalam mengoperasikan PATRA. Dengan mengikuti urutan pencatatan pada masing-masing modul, data anggaran, progres kontrak, kepegawaian, inventaris BMN, dan persuratan dapat tersaji rapi serta siap diaudit kapan saja.</p>

        <p>Aplikasi PATRA akan terus diperbarui mengikuti perubahan kebijakan pengelolaan keuangan negara, penatausahaan BMN, kepegawaian, maupun tata naskah dinas di lingkungan Kementerian Kelautan dan Perikanan. Bila terdapat penambahan fitur atau penyesuaian alur kerja di kemudian hari, panduan ini akan ikut dimutakhirkan pada edisi berikutnya.</p>

        <h3 id="sec-10-1" data-toc-code="10.1" data-toc-title="Dukungan Teknis dan Kontak Pengelola">10.1 Dukungan Teknis dan Kontak Pengelola</h3>
        <p>Apabila pengguna menemui kendala di luar daftar penanganan cepat pada Bab IX, membutuhkan reset kata sandi, persetujuan akun baru, pembatalan transaksi, atau ingin menyampaikan usulan penyempurnaan fitur, silakan menghubungi pengelola sistem melalui saluran berikut:</p>

        <div class="contact-card">
          <div class="contact-row">
            <span class="contact-k">Unit Pengelola</span>
            <span class="contact-v">Subbagian Tata Usaha, Direktorat Pemantauan dan Operasi Armada</span>
          </div>
          <div class="contact-row">
            <span class="contact-k">Instansi</span>
            <span class="contact-v">Direktorat Jenderal PSDKP, Kementerian Kelautan dan Perikanan RI</span>
          </div>
          <div class="contact-row">
            <span class="contact-k">Alamat Kantor</span>
            <span class="contact-v">Gedung Mina Bahari IV Lantai 14, Jl. Medan Merdeka Timur No. 16, Jakarta Pusat 10110</span>
          </div>
          <div class="contact-row">
            <span class="contact-k">Telepon / Surel</span>
            <span class="contact-v">(021) 3519070 (Lacak) | ditjenpsdkp@kkp.go.id</span>
          </div>
          <div class="contact-row">
            <span class="contact-k">Laman Resmi</span>
            <span class="contact-v">www.kkp.go.id</span>
          </div>
        </div>

        <h3 id="sec-10-2" data-toc-code="10.2" data-toc-title="Catatan Versi Dokumen">10.2 Catatan Versi Dokumen</h3>
        <div class="table-block" data-table-title="Riwayat Pembaruan Buku Panduan Pengguna PATRA">
          <table class="doc-table">
            <thead>
              <tr>
                <th style="width:16%;">Versi</th>
                <th style="width:22%;">Tanggal Terbit</th>
                <th style="width:62%;">Ringkasan Pembaruan</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>v1.0</strong></td>
                <td>Desember 2026</td>
                <td>Terbitan awal panduan lengkap seluruh modul operasional PATRA (Realisasi Anggaran, Paket Pengadaan, Kepegawaian dan Sinkronisasi NAKHODA, SIMANPOA, Persuratan Naskah Dinas, serta Panel Administrasi).</td>
              </tr>
            </tbody>
          </table>
          <div class="caption table-caption"><span class="cap-label">Tabel 8.</span> Riwayat Pembaruan Buku Panduan Pengguna PATRA</div>
        </div>
      `
    }
  ]
};
