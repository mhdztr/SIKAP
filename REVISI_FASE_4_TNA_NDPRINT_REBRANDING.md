# REVISI FASE 4 — Modul TNA, Porting Cetak Formal Permen KP 13/2025, Rebranding Aplikasi, & Governance (SIKAP)

> **Status Dokumen:** Rencana Implementasi Detail (Fase 4 — Finalisasi & Tata Kelola)  
> **Lingkup Proyek:** `SIKAP` (`/home/pinefeast/Projects/SIKAP/`)  
> **ID Revisi Terkait:** `S-5`, `S-6`, `S-7`, `X-1`, `X-2`, `X-3`

---

## 1. Metadata Fase & Konteks Feedback Presentasi

| Atribut | Nilai |
|---|---|
| **Fase / Prioritas** | Fase 4 — **P2 (Penajaman Fungsi, Standarisasi Naskah Dinas, & Rebranding)** |
| **Target Waktu** | Minggu ke-4 pasca presentasi |
| **Stakeholder & PIC** | • Pembicara 1 (Pengarah TNA, tata naskah dinas, & penghapusan hardcode/data acak)<br>• Pembicara 3 (Pengarah rebranding nama aplikasi pengganti SIKAP)<br>• **Pak Yamin & Bu Wita** (PIC Kepegawaian & TNA / koordinasi dengan SiBangkom)<br>• **Pak Daweng** (Pengusul database ukuran baju & sepatu pegawai/awak) |
| **Keterkaitan Lintas Aplikasi** | Menyelaraskan modul TNA & rekap ukuran seragam dengan `Nakhoda`, serta menyeragamkan engine cetak `NDPrint` (Permen KP 13/2025) dengan `Radar-POA` dan `Nakhoda`. |

### Kutipan & Intensi Feedback Presentasi
1. **Kepegawaian Mengerucut ke TNA (Komplementer SiBangkom):**
   - *Pembicara 1:* *"...yang sertifikasi itu kan urusannya di bawah sebenarnya, SDM lah. Tapi kita ada namanya nanti... analisa untuk gap kompetensi... Dari luar KKP sendiri udah ada namanya SiBangkom aplikasinya... tapi kita hanya mengerucut nanti, mengerucut jadi ke training need analysis tadi. Nah, nanti koordinasikan ke Pak Yamin untuk yang KP sama Bu Wita..."*
   - **Intensi:** Jangan menduplikasi seluruh fitur kepegawaian SiBangkom; fokuskan hasil olah kompetensi di Sub-Modul C menjadi output **Training Need Analysis (TNA)** yang tajam untuk perencanaan diklat Pak Yamin & Bu Wita. Pertahankan & maksimalkan fitur **database ukuran baju & sepatu** (apresiasi Pembicara 3 & saran Pak Daweng).
2. **Keselarasan Format Tata Naskah Dinas (Permen KP 13/2025):**
   - *Pembicara 1:* *"...yang kemarin kamu bikin nota dinas-nota dinas itu... disesuaikan dengan tata naskah dinas nanti."*
   - **Intensi:** Seluruh cetakan dokumen dari SIKAP (Nota Dinas pengusulan, BAST Penempatan BMN, Laporan Mingguan, Rekap TNA) wajib mengikuti format **Permen KP No. 13 Tahun 2025** seperti engine `NDPrint` di Radar POA.
3. **Rebranding Nama Aplikasi Pengganti "SIKAP":**
   - *Pembicara 3:* *"Terus nanti nama-namanya nanti kita modif lah. Tadi SIKAP-SIKAP itu udah terlalu banyak, SIKAP-SIKAP itu."*
   - **Intensi:** Siapkan mekanisme pergantian nama aplikasi ("SIKAP") secara terpusat agar begitu pimpinan menetapkan nama baru, perubahan muncul seragam di seluruh UI, title tab browser, login, dan kop cetak tanpa merusak ID spreadsheet eksisting.
4. **Eliminasi Hardcoded Values & Anonimisasi Data Demo:**
   - *Pembicara 1:* *"Sama yang hardcoded itu kalau bisa jadiin referensi aja. Yang hardcoded-hardcoded itu, yang angka-angka itu."* & *"Kalau kamu pakai data dummy... pakai acak data aja dulu... kamu acak."*

---

## 2. Audit Kondisi Saat Ini (*As-Is*)

| Komponen | Lokasi File Aktual | Kondisi Saat Ini | Gap / Masalah |
|---|---|---|---|
| **Kepegawaian & Pelatihan** | `services/TataUsahaService.js` (`tataUsaha_getKompetensi` baris 1844, `tataUsaha_saveSertifikat` baris 2234) & `html/views/TataUsaha.html` | Menampilkan daftar pegawai & progres kelulusan pelatihan + form input ukuran baju/sepatu. | Belum ada tab/rekap khusus **TNA (Training Need Analysis)** per unit/jabatan untuk diserahkan ke Pak Yamin & Bu Wita, dan belum ada tombol ekspor **Rekap Ukuran Baju & Sepatu** siap cetak/Excel. |
| **Sistem Cetak** | `html/Index.html`, `html/Style.html`, `html/Script_Main.html` | Tidak memiliki engine cetak Naskah Dinas `NDPrint` seperti `Radar-POA/html/Script_Print.html`. | Format cetak Nota Dinas, BAST BMN, & Laporan Mingguan belum seragam mengikuti Permen KP 13/2025. |
| **Branding "SIKAP"** | `utils/Constants.js`, `html/Index.html`, `html/views/TataUsaha.html`, `services/AuthService.js` | Nama `"SIKAP"` dan subjudul tertulis langsung (hardcoded) di puluhan tempat HTML & JS. | Penggantian nama aplikasi secara manual rawan terlewat dan inkonsisten. |
| **Nilai Hardcoded & Seed** | `data/SeedAllSystem.js`, `data/SeedPegawaiPelatihan.js`, `utils/Constants.js`, `services/BMNService.js` | Parameter ambang batas hari STNK (`30`, `7`, `60`), daftar kategori, dan seed data pegawai masih tersebar di kode. | Menyulitkan penyesuaian kebijakan tanpa ubah kode, serta tidak memiliki mode data demo anonim terpisah. |

---

## 3. Prasyarat Data & Keputusan Stakeholder

| Item Prasyarat | PIC / Sumber | Strategi Fallback |
|---|---|---|
| **Nama resmi baru pengganti "SIKAP"** | Pembicara 3 / Pimpinan | Buat konfigurasi `APP_BRAND` di `Opsi` (`APP_META`), gunakan nama kerja sementara / label terpusat sehingga tinggal ganti 1 nilai di Admin Panel saat nama disahkan. |
| **Format rekap TNA yang dibutuhkan SDM / Kepegawaian** | Pak Yamin & Bu Wita | Gunakan format matriks gap standar (Nama Pelatihan/Sertifikat, Jabatan Sasaran, Jumlah Pegawai Wajib, Sudah Lulus/Berlaku, Segera Habis ≤90 Hari, Belum/Kedaluwarsa = **Kebutuhan Diklat**, Prioritas). |
| **Data Master Penandatangan Tata Naskah Dinas** | Subbag TU / Arsiparis | Simpan di sheet `Opsi` (`ND_SIGNER_CONFIG`: Nama Jabatan, Unit Pengolah `DJPSDKP.3`, Nama Pejabat, NIP) dengan dialog edit pracetak (persis pola `NDPrint` Radar POA). |

---

## 4. Desain Skema Basis Data & Migrasi Self-Healing

### 4.1 Sheet Referensi Konfigurasi (`Opsi` di `RadarPOA_Master_DB` / `RadarPOA_SIKAP_DB`)
Menghilangkan nilai hardcoded dengan menyimpan seluruh parameter ke sheet `Opsi` (format `Kode`, `Token`, `Label`, `Nilai`, `Keterangan`, `Urutan`, `IsActive`):

| Kode | Token | Nilai / Parameter Default | Kegunaan |
|---|---|---|---|
| `APP_META` | `APP_SHORT_NAME` | `SIKAP` *(siap ubah ke nama baru)* | Judul pendek aplikasi di navbar, login, title, PDF. |
| `APP_META` | `APP_LONG_NAME` | `Sistem Informasi Keuangan, Anggaran, dan Kepegawaian` | Subjudul resmi aplikasi. |
| `APP_META` | `UNIT_PENGOLAH` | `DJPSDKP.3` | Kode unit pengolah untuk kop/penomoran Permen KP 13/2025. |
| `PARAM_STNK` | `PAJAK_WARN_DAYS` | `7` | Ambang batas hari peringatan email pajak tahunan. |
| `PARAM_STNK` | `STNK_WARN_DAYS` | `30` | Ambang batas hari peringatan STNK 5 tahunan. |
| `PARAM_TNA` | `CERT_EXPIRING_DAYS` | `90` | Ambang batas hari sertifikat masuk kategori `SEGERA_HABIS` dalam TNA. |
| `PARAM_PAKET` | `KRITIS_HARI_BAST` | `14` | Ambang batas hari menuju target BAST berstatus kritis. |
| `ND_SIGNER` | `KASUBBAG_TU` | JSON `{ jabatan, nama, nip }` | Default penandatangan Nota Dinas & Laporan TU. |

### 4.2 Penambahan Helper Konfigurasi Dinamis (`utils/Constants.js` & `data/SheetAccess.js`)
- Fungsi `getAppBrandConfig()` & `getSystemParamNumber(kode, token, fallbackVal)`:
  - Membaca dari `CacheService` (TTL 30 menit) → fallback ke sheet `Opsi` → fallback ke nilai aman hanya bila sheet kosong.
  - **Penting:** Tetap pertahankan kunci `PROP_KEY.SIKAP_SS_ID` & `PROP_KEY.TU_SS_ID` serta nama file spreadsheet default (`RadarPOA_SIKAP_DB`) di internal teknis agar **koneksi federasi dengan `Radar-POA` dan `Nakhoda` tidak putus** saat nama tampilan di-rebrand!

---

## 5. Spesifikasi Backend & Kontrak API RPC

### 5.1 Modul TNA & Ekspor Ukuran Seragam (`services/TataUsahaService.js`)

1. **`tataUsaha_getTnaSummary(token, filter)`**
   - **RBAC:** `_tuRequireSession(token)` + `_tuAssertRead(session)`
   - **Filter:** `{ lingkup, rumpun, kelas, unitKerja, includeExpiring: true }`
   - **Algoritma TNA:**
     - Muat `Master_Pegawai_POA` (`StatusAktif = 'AKTIF'`), `Master_Standar_Pelatihan` (`Wajib = true`), dan `TX_TU_Pelatihan_Pegawai`.
     - Baca `expiringDays = getSystemParamNumber('PARAM_TNA', 'CERT_EXPIRING_DAYS', 90)`.
     - Untuk setiap pasangan `(Pegawai, StandarPelatihanWajib)` yang cocok berdasar `KelompokJabatan`:
       - Cek status sertifikat terkini: `BERLAKU` (> `expiringDays`), `SEGERA_HABIS` (0..`expiringDays`), `KEDALUWARSA` (< 0), atau `BELUM_ADA`.
       - Setiap status selain `BERLAKU` dihitung sebagai **Kebutuhan Pelatihan (Gap)** dengan bobot prioritas: `KEDALUWARSA` / `BELUM_ADA` = **Prioritas Tinggi**, `SEGERA_HABIS` = **Prioritas Sedang**.
     - Agregasikan menjadi:
       - `byPelatihan[]`: `{ kodePelatihan, namaPelatihan, kategori, totalSasaran, sudahMemenuhi, belumAda, kedaluwarsa, segeraHabis, totalKebutuhanDiklat, persenKesiapan, daftarPegawaiButuh[] }`
       - `byUnit[]`: ringkasan gap per `UnitKerja` / `LingkupData` (`DIT_POA` vs `AWAK_KAPAL_ARMADA`).
       - `kpi`: `{ totalPegawaiAktif, totalGapItem, pegawaiButuhDiklat, diklatPalingMendesak }`.

2. **`tataUsaha_exportUkuranSeragam(token, filter)`**
   - **RBAC:** `_tuRequireSession(token)` + `_tuAssertRead(session)` *(catatan: kolom pribadi seperti `NIP`/`NIK` hanya disertakan untuk `SUPERADMIN`/`KADIV`/`STAF` TU, disembunyikan/masked jika `DIREKTUR` hanya butuh rekap ukuran)*.
   - **Output:**
     - `rekapUkuranBaju`: distribusi jumlah per ukuran (`S`, `M`, `L`, `XL`, `XXL`, `XXXL`, `Belum Diisi`).
     - `rekapUkuranSepatu`: distribusi jumlah per nomor (`37`..`46`, `Belum Diisi`).
     - `daftarPegawai[]`: `{ pegawaiId, nama, unitKerja, jabatan, lingkupData, statusPenempatan, ukuranBaju, ukuranSepatu }` siap diekspor XLSX (SheetJS) atau dicetak lampiran pengadaan seragam.

### 5.2 Endpoint Konfigurasi Branding & Parameter (`services/AdminService.js`)
- `admin_getAppMetaAndParams(token)`: mengembalikan `APP_META` + seluruh parameter kebijakan dari `Opsi`.
- `admin_saveAppMetaAndParams(token, payload)` *(RBAC: `SUPERADMIN`)*: memperbarui nama aplikasi (rebranding) dan parameter ambang batas, otomatis membersihkan `CacheService`, dan mencatat `Audit_Log`.
- Ekspos `appBrand` melalui `auth_login` & fungsi boot awal (`doGet` template / `app_getBootContext`) agar tampilan login sebelum masuk pun langsung memakai nama baru hasil rebranding!

### 5.3 Skrip Anonimisasi Demo (`data/SeedDemoAnon.js`)
- Fungsi `setup_seedAnonDemoDatabase()` (hanya boleh dijalankan di environment/spreadsheet ber-tag `ENV_MODE = 'DEMO'`):
  - Mengganti nama personil menjadi nama acak deterministik (`PERSONIL DEMO 001..N`), NIP fiktif berpola `199001010000000001..N`, nomor polisi kendaraan acak (`B 9001 POA`..), dan nama kapal acak (`KP. ORCA 901`, `KP. HIU 902`).
  - Memastikan spreadsheet produksi (`ENV_MODE = 'PROD'`) **ditolak keras** jika seseorang tidak sengaja memanggil fungsi seed demo.

---

## 6. Spesifikasi Frontend, UI/UX & Porting `NDPrint`

### 6.1 Porting Engine Cetak Naskah Dinas Resmi (`html/Script_Print.html`)
Adaptasikan langsung arsitektur `NDPrint` dari `/home/pinefeast/Projects/Radar-POA/html/Script_Print.html`:
- Tambahkan `<?!= html_include('html/Script_Print'); ?>` dan kontainer terisolasi `<div id="nd-print-root"></div>` di `html/Index.html`, beserta aturan CSS `@media print` di `html/Style.html`.
- Sediakan **4 Adapter Cetak Formal SIKAP** sesuai Permen KP No. 13 Tahun 2025:
  1. `laporanMingguan`: Cetak Laporan Mingguan Tata Usaha (Mbak Mei) + lampiran angka realisasi.
  2. `kontrakBast`: Cetak Rekapitulasi Monitoring Kontrak & Status BAST.
  3. `serahTerimaBmn`: Cetak BAST Penempatan Barang BMN (Pihak Penyerah ↔ Penerima + tabel aset).
  4. `rekapTnaSeragam`: Cetak Lampiran Rekap TNA (untuk Pak Yamin / Bu Wita) & Daftar Kebutuhan Ukuran Seragam.
- Dialog pracetak `#modal-nd-print`: memungkinkan penyesuaian Nomor Naskah, Tanggal Naskah, Sifat, Lampiran, dan Jabatan/Nama/NIP Penandatangan (nilai default diambil dari `Opsi.ND_SIGNER`, bukan hardcode!).

### 6.2 Sub-Tab TNA & Rekap Ukuran Seragam di `html/views/TataUsaha.html`
- Di dalam Sub-Modul C (Kepegawaian):
  - Tambah sub-navigasi pill: `Direktori & Snapshot` | `Training Need Analysis (TNA)` | `Rekap Seragam (Baju & Sepatu)`.
  - **Panel TNA:** 4 KPI (Total SDM Aktif, SDM Memenuhi SKJ, Total Kebutuhan Diklat, Diklat Prioritas #1) + tabel per jenis diklat dengan bar kesiapan + tombol **"Lihat Daftar Personil"** (drawer daftar nama pegawai yang butuh diklat tersebut) + tombol **"Ekspor TNA (XLSX / PDF)"**.
  - **Panel Rekap Seragam:** Grafik batang distribusi ukuran baju (`S–XXXL`) & sepatu (`37–46`) menggunakan Chart.js linear (tanpa 3D), plus tombol **"Unduh Excel Rekap Pengadaan"** (langsung dipakai pengadaan seragam kerja/kapal).

### 6.3 Rebranding Dinamis di Seluruh UI
- Ganti seluruh teks statis `"SIKAP"` pada:
  - `Code.js` (`HtmlService.createTemplateFromFile(...).setTitle(...)`)
  - `html/Index.html` (brand title di sidebar/topbar & layar login)
  - `html/views/Admin.html` (tambah tab **"Branding & Parameter Sistem"**)
  - `html/Script_Main.html` (toast, header tabel, footer ekspor)
  menjadi pembacaan dari variabel global `window.__APP_BRAND__` yang disuntikkan saat render awal + diperbarui dari `Opsi`.

---

## 7. Kontrak Integrasi Lintas Aplikasi

- **Sinkronisasi TNA SIKAP ↔ Nakhoda:**
  - Awak kapal pengawas dicatat sertifikasinya di **Nakhoda** (`TX_Pelatihan_Awak`), sedangkan pegawai kantor pusat & SK TU di **SIKAP** (`TX_TU_Pelatihan_Pegawai`).
  - Sertakan flag `SumberData` di output TNA SIKAP agar pengelola kepegawaian (Pak Yamin / Bu Wita) tahu mana gap yang berasal dari personel kantor pusat dan mana yang dari awak kapal (agar tidak tumpang tindih dengan TNA Nakhoda).
- **Kompatibilitas Spreadsheet ID Pasca Rebranding:**
  - `PROP_KEY.SIKAP_SS_ID` dan `PROP_KEY.TU_SS_ID` tetap dipertahankan sebagai alias internal agar `Radar-POA` (`AggregatorService.js`) dan `Nakhoda` (`DirektoriService.js`) tetap terhubung tanpa konfigurasi ulang.

---

## 8. Urutan Langkah Implementasi (*Step-by-Step Engineering Checklist*)

1. **Konfigurasi Terpusat & Zero Hardcode (`utils/Constants.js`, `data/SheetAccess.js`):**
   - Tambah `getAppBrandConfig()`, `getSystemParamNumber()`, seed default parameter ke sheet `Opsi`.
   - Audit seluruh file `services/*.js` & `html/*.html` dengan grep untuk menyapu angka/string hardcoded.
2. **Backend TNA, Seragam, & Admin Meta (`services/TataUsahaService.js`, `services/AdminService.js`):**
   - Implementasikan `tataUsaha_getTnaSummary`, `tataUsaha_exportUkuranSeragam`, `admin_getAppMetaAndParams`, `admin_saveAppMetaAndParams`.
3. **Porting `NDPrint` (`html/Script_Print.html`, `html/Style.html`, `html/Index.html`):**
   - Porting modul `NDPrint` dari `Radar-POA` + sesuaikan 4 adapter cetak SIKAP + kop unit pengolah `DJPSDKP.3`.
4. **Frontend TNA, Rekap Seragam, & Tab Branding (`html/views/TataUsaha.html`, `html/views/Admin.html`, `html/Script_Main.html`):**
   - Bangun UI TNA, grafik & ekspor ukuran baju/sepatu, serta form admin ubah nama aplikasi & parameter sistem.
5. **Mode Demo Anonim (`data/SeedDemoAnon.js`):**
   - Buat generator data acak dengan pengaman `ENV_MODE === 'DEMO'`.
6. **Uji Regresi & Visual Audit.**

---

## 9. Rencana Pengujian & Kriteria Penerimaan (*QA & UAT*)

### Perintah Verifikasi
```bash
cd /home/pinefeast/Projects/SIKAP
node lint_ui.js
node --test tests/kepegawaian_rules.test.js tests/tna_print_rebrand.test.js
node tests/verify_playwright.js
```

### Kasus Uji Wajib
1. **Rebranding 1-Klik:**
   - Ubah `APP_SHORT_NAME` di Admin Panel dari `"SIKAP"` menjadi nama uji baru → refresh halaman → judul browser, halaman login, header sidebar, dan kop cetak PDF semuanya otomatis berubah ke nama baru.
2. **Akurasi TNA & Threshold Dinamis:**
   - Ubah `CERT_EXPIRING_DAYS` di `Opsi` dari `90` menjadi `60` → sertifikat dengan sisa 75 hari tidak lagi masuk daftar `SEGERA_HABIS` pada `tataUsaha_getTnaSummary`.
3. **Cetak Formal Permen KP 13/2025:**
   - Uji `NDPrint.buildHtml()` untuk 4 adapter (`laporanMingguan`, `kontrakBast`, `serahTerimaBmn`, `rekapTnaSeragam`) → lolos validasi markup tanpa token enum mentah (`RUSAK_BERAT`, `P3K_PARUH_WAKTU`, dll. terhumanisasi) dan render A4 bersih di Playwright `page.pdf()`.
4. **Guard Mode Demo Anonim:**
   - Panggil `setup_seedAnonDemoDatabase()` pada sheet ber-tag `ENV_MODE = 'PROD'` → wajib melempar error penolakan; pada `DEMO` → seluruh nama/nopol/kapal teracak bersih.

---

## 10. Risiko, Pitfall Google Apps Script, & Strategi Rollback

| Risiko / Pitfall | Mitigasi Teknis |
|---|---|
| **Terlewatnya String `"SIKAP"` saat Rebranding** | Jalankan `grep -rn "SIKAP" html/ services/ Code.js` setelah refactor; pastikan kemunculan tersisa hanya pada komentar kode, log teknis, atau alias kunci backward-compatible `SIKAP_SS_ID`. |
| **Konflik ID CSS / JS saat Porting `Script_Print.html`** | Pastikan prefix kelas CSS cetak memakai `.nd-*` dan kontainer cetak `#nd-print-root` tidak bentrok dengan kelas layout utama SIKAP; verifikasi dengan `node lint_ui.js`. |
| **Kebocoran Data Produksi saat Demo** | Pisahkan file Google Spreadsheet antara `PROD` dan `DEMO` melalui `PropertiesService` (`ENV_MODE`), dan tampilkan pita indikator tipis `"MODE DEMO (DATA ACAK)"` saat `ENV_MODE === 'DEMO'`. |
| **Strategi Rollback** | Parameter `Opsi` dan `NDPrint` bersifat aditif; jika ditemukan kendala cetak pada dokumen tertentu, `window.print()` fallback tetap aman dan parameter lama dapat dipulihkan dari `Audit_Log`. |
