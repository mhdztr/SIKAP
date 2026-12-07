# REVISI FASE 3 — Impor FA Detail SAKTI, Pelacakan Revisi Pagu ke-N, & Laporan Mingguan (SIKAP)

> **Status Dokumen:** Rencana Implementasi Detail (Prioritas Menengah — Fase 3)  
> **Lingkup Proyek:** `SIKAP` (`/home/pinefeast/Projects/SIKAP/`)  
> **ID Revisi Terkait:** `S-3`, `S-4` (tersinkron dengan `Radar-POA/REVISI_FASE_3_HARI_OPERASI_KAPAL_TERBAIK_PETA.md`)

---

## 1. Metadata Fase & Konteks Feedback Presentasi

| Atribut | Nilai |
|---|---|
| **Fase / Prioritas** | Fase 3 — **P1 (Otomasi Input Keuangan & Pelaporan Rutin)** |
| **Target Waktu** | Minggu ke-3 pasca presentasi |
| **Stakeholder & PIC** | • Pembicara 3 & Pembicara 1 (Pengarah proses SAKTI & Revisi DIPA)<br>• **Mbak Mei** (Operator Laporan Mingguan eksisting via Excel)<br>• Tim Penganggaran & Keuangan Subbag Tata Usaha |
| **Keterkaitan Lintas Aplikasi** | Ringkasan serapan, **Revisi Pagu ke-N**, dan catatan laporan mingguan dari `RadarPOA_SIKAP_DB` dibaca oleh `Radar-POA` (`AggregatorService.js` & `RincianService.js → _rcAnggaran()`). |

### Kutipan & Intensi Feedback Presentasi
1. **Tarik Data Langsung dari Ekspor FA Detail SAKTI (Tanpa Ketik Manual):**
   - *Pembicara 3:* *"...kan sudah ada SAKTI tuh. Terus download nih, kan ada FA Detail tuh. Bisa langsung di sini, enggak usah ngetik-ngetik gitu?... SAKTI itu ada tiga: ada penganggaran, keuangan, dan BMN."*
   - *Pembicara 2 (Zaki):* *"Mungkin saya perlu itunya sih, Pak, kalau dari itu saya perlu spreadsheet atau hasil export-nya, Pak, dari FA itu seperti apa, biar saya bisa..."*
   - **Intensi:** Selama ini impor SAKTI di SIKAP baru mencakup **BMN** (`bmn_importBatchAset` & `bmn_getSaktiWorkspace`). Kini modul **Anggaran & Keuangan (Sub-Modul A)** wajib mendukung unggah langsung file ekspor **FA Detail SAKTI** (XLSX/CSV) sehingga operator tidak perlu mengetik ulang angka realisasi dan sisa pagu.
2. **Tampilkan Status "Revisi Pagu ke-N" Berjalan:**
   - *Pembicara 1:* *"Atau memang hasil dari revisi, revisi anggaran kan ada misalnya 1, 2, 3, 4, 5, 6. Nah, yang saat ini sekarang lagi berlangsung ini udah revisi ke berapa, bisa ditampilkan."*
   - **Intensi:** Pimpinan ingin langsung melihat pada tampilan utama dan rincian anggaran bahwa DIPA saat ini berada pada **Revisi ke-N** beserta riwayat pergeseran pagunya.
3. **Sistemisasi Laporan Mingguan (Pengganti Excel Mbak Mei):**
   - *Pembicara 3:* *"Kalau laporan mingguan bisa enggak diini... maksudnya disistemkan gitu seperti ini. Kan selama ini kan Mbak Mei itu via Excel tuh... Nah, jadi tinggal orang tuh ngetik aja di sini."*
   - **Intensi:** Sediakan form Laporan Mingguan terstruktur langsung di aplikasi sehingga Mbak Mei tidak lagi mengompilasi Excel terpisah, dengan angka realisasi/kontrak/BMN/SDM ditarik otomatis sebagai draf.

---

## 2. Audit Kondisi Saat Ini (*As-Is*)

| Komponen | Lokasi File Aktual | Kondisi Saat Ini | Gap / Masalah |
|---|---|---|---|
| **Sub-Modul A Anggaran** | `services/TataUsahaService.js` (`tataUsaha_getKPI` baris 78, `tataUsaha_submitMingguan` baris 289, `tataUsaha_submitPagu` baris 436) | Menyimpan snapshot mingguan SP2D & Akrual (`TX_TataUsaha`) dengan input angka manual. Kolom revisi hanya berupa teks bebas `CatatanRevisiPagu`. | 1) Tidak ada nomor urut integer **`RevisiKe`** maupun **`NomorDIPA`** terstruktur.<br>2) Tidak ada parser/importer **FA Detail SAKTI**.<br>3) KPI tidak menampilkan badge tegas **"Revisi Pagu ke-N"** atau rincian per akun/RO/komponen. |
| **Impor SAKTI Eksisting** | `services/BMNService.js` (baris 930–1030, 1962–2100) | Sudah memiliki pola parser client-side SheetJS + batch write `TX_BMN_Rekap_Sakti` & `TX_BMN_Neraca`. | Pola serupa belum tersedia untuk modul Penganggaran & Keuangan (FA Detail). |
| **Pelaporan Mingguan** | `TX_TataUsaha` & `html/views/TataUsaha.html` | Sub-Modul A hanya menyimpan angka serapan keuangan mingguan; belum ada narasi kegiatan, isu/kendala, tindak lanjut lintas subbag, maupun ekspor laporan mingguan formal. | Mbak Mei masih mengetik laporan mingguan di Excel eksternal. |

---

## 3. Prasyarat Data & Keputusan Stakeholder

| Item Prasyarat | PIC / Sumber | Strategi Fallback Saat Development |
|---|---|---|
| **Sampel file ekspor FA Detail SAKTI (XLSX/CSV)** | Bagian Keuangan / Pembicara 3 | Rancang **Smart Column Detector** (SheetJS + tabel alias header umum SAKTI: `Kode Akun`, `Uraian`, `Pagu`, `Pagu Revisi`, `Blokir`, `Realisasi`, `SP2D`, `Sisa`) dan simpan **Profile Mapping SAKTI** di sheet `Opsi`, sehingga penyesuaian nama kolom riil tidak butuh perubahan kode besar. |
| **Riwayat Revisi DIPA/Pagu berjalan (Revisi ke-1 s.d. ke-N)** | Pembicara 1 / Keuangan | Sediakan fitur input riwayat revisi awal + tombol `+ Catat Revisi Pagu Baru` yang otomatis menginkremen `RevisiKe`. |
| **Template Excel Laporan Mingguan Mbak Mei** | Mbak Mei / Pembicara 3 | Gunakan struktur standar laporan mingguan Dit. POA (Capaian Keuangan, Progres Pengadaan/Kontrak, Kondisi BMN, Dinamika SDM, Isu/Kendala, Rencana Aksi Minggu Berikutnya) dengan bidang opsional yang fleksibel. |

---

## 4. Desain Skema Basis Data & Migrasi Self-Healing

### 4.1 Penambahan Kolom pada `TX_TataUsaha` (Self-Healing)
Kolom ditambahkan di ujung kanan (posisi 20–23) agar kompatibel penuh dengan baris lama:

| # | Nama Kolom | Tipe Data | Format Sheet | Nullable | Contoh Nilai | Aturan Bisnis & Validasi |
|---|---|---|---|:---:|---|---|
| 20 | `RevisiKeAktif` | Integer | Number `0` (`CENTER`) | Ya | `4` | Nomor revisi DIPA yang berlaku pada periode pelaporan tersebut. |
| 21 | `SumberInput` | Enum | Text (`CENTER`) | Ya | `IMPOR_FA_SAKTI` | Nilai: `MANUAL_FORM` atau `IMPOR_FA_SAKTI`. |
| 22 | `BatchSaktiID` | Text | Plain Text `@` | Ya | `SAKTI-FA-20261201-01` | Referensi ke `TX_Sakti_FA_Detail.BatchID` bila berasal dari impor SAKTI. |
| 23 | `NilaiBlokir` | Number (IDR) | `#,##0` (`RIGHT`) | Ya | `500000000` | Total pagu terblokir dari FA Detail SAKTI (agar sisa pagu efektif akurat). |

### 4.2 Sheet Baru: `TX_Revisi_Pagu` (Riwayat Resmi Revisi DIPA ke-N)

| # | Nama Kolom | Tipe Data | Format Sheet | Nullable | Contoh Nilai | Aturan Bisnis & Validasi |
|---|---|---|---|:---:|---|---|
| 1–10 | *(STD_COLS)* | — | — | — | `REV-2026-00004` | `Status = 'ACTIVE' / 'SUPERSEDED' / 'VOID'`. |
| 11 | `TahunAnggaran` | Integer | Number `0` | Tidak | `2026` | Tahun anggaran DIPA. |
| 12 | `RevisiKe` | Integer | Number `0` | Tidak | `4` | Urutan revisi (`0` = DIPA Awal, `1..N` = Revisi ke-1..N). Unik per tahun aktif. |
| 13 | `NomorDIPA` | Text | Plain Text `@` | Tidak | `SP DIPA-032.05.1.123456/2026` | Nomor surat pengesahan DIPA / POK revisi. |
| 14 | `TanggalRevisi` | Date | `yyyy-mm-dd` | Tidak | `2026-10-15` | Tanggal penetapan revisi. |
| 15 | `JenisRevisi` | Enum | Text (`CENTER`) | Tidak | `REVISI_POK` | `DIPA_AWAL`, `REVISI_DIPA`, `REVISI_POK`, `PERGESERAN_ABT`, `BLOKIR_SELF_BLOCKING`. |
| 16 | `PaguReguler` | Number (IDR) | `#,##0` | Tidak | `15000000000` | Total pagu reguler setelah revisi. |
| 17 | `PaguABT` | Number (IDR) | `#,##0` | Tidak | `2500000000` | Total pagu ABT setelah revisi. |
| 18 | `TotalPagu` | Number (IDR) | `#,##0` | Tidak | `17500000000` | `PaguReguler + PaguABT`. |
| 19 | `DeltaPagu` | Number (IDR) | `+#,##0;-#,##0;0` | Tidak | `500000000` | Selisih terhadap `RevisiKe - 1`. |
| 20 | `KeteranganRevisi` | Text | Wrap Text | Tidak | `Optimalisasi belanja pemeliharaan kapal` | Alasan & ringkasan perubahan anggaran. |
| 21 | `EvidenceUrl` | Text (URL) | Text (`LEFT`) | Ya | `https://drive.google.com/...` | File PDF DIPA Petikan / Matriks Semula-Menjadi di Google Drive. |

### 4.3 Sheet Baru: `TX_Sakti_FA_Detail` (Granular Detail FA Detail SAKTI)

| # | Nama Kolom | Tipe Data | Format Sheet | Nullable | Contoh Nilai | Aturan Bisnis & Validasi |
|---|---|---|---|:---:|---|---|
| 1–10 | *(STD_COLS)* | — | — | — | `FA-2026-00001` | `Periode` mengikuti tanggal cut-off FA Detail. |
| 11 | `BatchID` | Text | Plain Text `@` | Tidak | `SAKTI-FA-20261201-01` | ID batch sekali unggah file FA Detail. |
| 12 | `TanggalCutOff` | Date | `yyyy-mm-dd` | Tidak | `2026-12-01` | Tanggal penarikan laporan dari SAKTI. |
| 13 | `KodeProgramKegiatan` | Text | Plain Text `@` | Ya | `032.05.EC.2389` | Kode Program / Kegiatan / KRO / RO. |
| 14 | `KodeKomponenSub` | Text | Plain Text `@` | Ya | `051.A` | Kode komponen & subkomponen. |
| 15 | `KodeAkun` | Text | Plain Text `@` | Tidak | `523121` | Kode akun MAK 6 digit (format teks murni `@`). |
| 16 | `UraianItem` | Text | Wrap Text | Tidak | `Belanja Pemeliharaan Kapal` | Uraian akun/detil dari FA Detail. |
| 17 | `JenisBelanja` | Enum | Text (`CENTER`) | Tidak | `BARANG` | `PEGAWAI` (`51*`), `BARANG` (`52*`), `MODAL` (`53*`), `LAINNYA`. |
| 18 | `SumberPagu` | Enum | Text (`CENTER`) | Tidak | `REGULER` | `REGULER` atau `ABT` (klasifikasi otomatis/manual). |
| 19 | `PaguRevisi` | Number (IDR) | `#,##0` | Tidak | `1200000000` | Pagu efektif item pada FA Detail. |
| 20 | `NilaiBlokir` | Number (IDR) | `#,##0` | Tidak | `0` | Anggaran diblokir. |
| 21 | `RealisasiSP2D` | Number (IDR) | `#,##0` | Tidak | `950000000` | Realisasi kumulatif SP2D sampai tanggal cut-off. |
| 22 | `RealisasiAkrual` | Number (IDR) | `#,##0` | Ya | `980000000` | Jika tersedia di file FA Detail (SP2D + SPM/komitmen). |
| 23 | `SisaPagu` | Number (IDR) | `#,##0` | Tidak | `250000000` | `PaguRevisi - NilaiBlokir - RealisasiSP2D`. |

### 4.4 Sheet Baru: `TX_Laporan_Mingguan` (Pengganti Excel Mbak Mei)

| # | Nama Kolom | Tipe Data | Format Sheet | Nullable | Contoh Nilai | Aturan Bisnis & Validasi |
|---|---|---|---|:---:|---|---|
| 1–10 | *(STD_COLS)* | — | — | — | `LPM-2026-00049` | `Periode` format `YYYY-MM-WW`. |
| 11 | `JudulLaporan` | Text | Text (`LEFT`) | Tidak | `Laporan Mingguan Tata Usaha Minggu I Des 2026` | Judul resmi laporan mingguan. |
| 12 | `TanggalMulaiMinggu` | Date | `yyyy-mm-dd` | Tidak | `2026-11-30` | Hari Senin minggu berjalan. |
| 13 | `TanggalAkhirMinggu` | Date | `yyyy-mm-dd` | Tidak | `2026-12-06` | Hari Minggu/Jumat minggu berjalan. |
| 14 | `RingkasanAnggaran` | Text | Wrap Text | Tidak | `Serapan SP2D 82,4% (Revisi ke-4)` | Auto-draft dari Sub-Modul A, dapat diedit staf. |
| 15 | `RingkasanKontrak` | Text | Wrap Text | Tidak | `12 paket berjalan, 2 selesai BAST` | Auto-draft dari Sub-Modul B. |
| 16 | `RingkasanBMN` | Text | Wrap Text | Tidak | `3 kendaraan perlu perpanjangan STNK` | Auto-draft dari Sub-Modul D/E. |
| 17 | `RingkasanKepegawaian` | Text | Wrap Text | Tidak | `Total 142 pegawai, 2 mutasi masuk` | Auto-draft dari Sub-Modul C. |
| 18 | `KegiatanDisposisi` | Text | Wrap Text | Ya | `Rapat rekonsiliasi SAKTI triwulan IV` | Poin kegiatan & tindak lanjut disposisi pimpinan minggu ini. |
| 19 | `KendalaDanTindakLanjut` | Text | Wrap Text | Ya | `Menunggu persetujuan revisi POK` | Isu hambatan & rencana minggu depan. |
| 20 | `StatusPersetujuan` | Enum | Text (`CENTER`) | Tidak | `FINAL` | `DRAFT` | `MENUNGGU_VERIFIKASI` | `FINAL`. |
| 21 | `DiverifikasiOleh` | Text | Text (`LEFT`) | Ya | `Kasubbag Tata Usaha` | Pejabat pemeriksa laporan mingguan. |

### 4.5 Pembaruan `utils/Constants.js`
Tambah pada `SHEET_TU`:
```javascript
REVISI_PAGU:      'TX_Revisi_Pagu',
SAKTI_FA_DETAIL:  'TX_Sakti_FA_Detail',
LAPORAN_MINGGUAN: 'TX_Laporan_Mingguan'
```

---

## 5. Spesifikasi Backend & Kontrak API RPC (`services/TataUsahaService.js`)

### 5.1 Endpoint SAKTI FA Detail & Revisi Pagu ke-N
1. **`tataUsaha_importFaDetailSakti(token, payload)`**
   - **RBAC:** `assertScope(session, [ROLE.SUPERADMIN, ROLE.KADIV, ROLE.STAF], DIVISI_ID.TU)`
   - **Payload:** `{ tanggalCutOff, periode, revisiKe, nomorDipa, sourceFileName, items: [{ kodeProgramKegiatan, kodeKomponenSub, kodeAkun, uraianItem, sumberPagu, paguRevisi, nilaiBlokir, realisasiSp2d, realisasiAkrual }] }`
   - **Logika Bisnis (dalam `withLock()`):**
     - Validasi jumlah baris `> 0` dan `<= 2500` per batch.
     - Hitung konsolidasi kumulatif dari `items`:
       - `totalPaguReguler`, `totalPaguAbt`, `totalBlokir`
       - `cumSp2dReg`, `cumSp2dAbt`, `cumAkrualReg`, `cumAkrualAbt`
     - Hitung **delta mingguan** secara otomatis: bandingkan total kumulatif SP2D/Akrual FA Detail baru terhadap total kumulatif `TX_TataUsaha` sebelum `tanggalCutOff`:
       $$\Delta \text{SP2D}_{\text{minggu}} = \max(0,\; \text{CumSP2D}_{\text{FA}} - \text{CumSP2D}_{\text{sebelumnya}})$$
       *(jika ada koreksi/pengembalian belanja negatif, catat pesan konfirmasi eksplisit agar operator meninjau).*
     - Tandai baris `TX_Sakti_FA_Detail` untuk `BatchID` lama pada periode yang sama sebagai `SUPERSEDED` (jika re-upload), lalu tulis seluruh item baru dalam **1 panggilan `setValues()`**.
     - Jika `revisiKe` baru > `revisiKe` aktif di `TX_Revisi_Pagu`, atau total pagu berubah, otomatis catat/tawarkan entri baru di `TX_Revisi_Pagu`.
     - Append snapshot periode baru ke `TX_TataUsaha` dengan `SumberInput = 'IMPOR_FA_SAKTI'` dan `RevisiKeAktif = revisiKe`.
     - Panggil `bumpTxVersion('SAKTI_FA_IMPORT')` & catat `Audit_Log`.

2. **`tataUsaha_getRevisiPaguHistory(token, tahun)`**
   - Mengembalikan daftar kronologis revisi pagu dari `TX_Revisi_Pagu` untuk tahun tertentu beserta `revisiKeAktif` (nilai `RevisiKe` tertinggi berstatus `ACTIVE`), `nomorDipaAktif`, `tanggalRevisiTerakhir`, dan tabel perbandingan antar-revisi.

3. **`tataUsaha_submitRevisiPagu(token, payload)`**
   - Mencatat Revisi Pagu ke-N baru secara eksplisit (termasuk lampiran PDF DIPA Petikan), otomatis menghitung `DeltaPagu` dari revisi sebelumnya, dan memperbarui referensi pagu aktif.

4. **Pembaruan `tataUsaha_getKPI(token, filter)`**
   - Tambahkan field pada response:
     - `revisiKeAktif` (contoh: `4`)
     - `labelRevisiPagu` (contoh: `"Revisi Pagu Ke-4 (15 Okt 2026)"`)
     - `nomorDipaAktif`
     - `totalBlokir` & `paguEfektif` (`totalPagu - totalBlokir`)
     - `breakdownJenisBelanja`: `{ pegawai: {...}, barang: {...}, modal: {...} }` (dihitung dari `TX_Sakti_FA_Detail` terbaru jika tersedia).

### 5.2 Endpoint Laporan Mingguan (Pengganti Excel Mbak Mei)
1. **`tataUsaha_generateDraftMingguan(token, { periode })`**
   - **Auto-Aggregation Server-Side:** Menarik secara langsung dari sheet aktif:
     - Realisasi SP2D & Akrual + status **Revisi Pagu ke-N** (`TX_TataUsaha` + `TX_Revisi_Pagu`).
     - Rekap jumlah paket kontrak per tahap & paket kritis/BAST minggu ini (`TX_Paket_Progres`).
     - Ringkasan aset BMN baru, usulan penghapusan, & kendaraan STNK jatuh tempo (`TX_BMN_Aset`, `TX_BMN_Penghapusan`).
     - Ringkasan komposisi pegawai & status disparitas Nakhoda (`TX_TU_Pegawai`, `Master_Pegawai_POA`).
   - Mengembalikan teks draf siap-edit untuk ke-4 bagian ringkasan sehingga Mbak Mei cukup memverifikasi dan mengisi bagian `KegiatanDisposisi` & `KendalaDanTindakLanjut`.
2. **`tataUsaha_getLaporanMingguan(token, filter)`**
   - Mengembalikan daftar laporan mingguan terurut terbaru beserta filter tahun/bulan/status (`DRAFT` | `FINAL`).
3. **`tataUsaha_submitLaporanMingguan(token, payload)`**
   - Simpan baru atau revisi (`SUPERSEDED` baris lama dengan `Periode` & `RowID` sama), dukung status `DRAFT` maupun `FINAL` (hanya `KADIV`/`SUPERADMIN` atau pembuat dengan verifikasi yang menandai `FINAL`).

---

## 6. Spesifikasi Frontend, UI/UX & Alur Interaksi

### 6.1 Pembaruan Sub-Modul A (`html/views/TataUsaha.html` & `html/Script_Main.html`)
1. **Badge Status Revisi Pagu di Header & KPI Anggaran:**
   - Elemen `#tu-revisi-pagu-badge` di sebelah judul KPI Anggaran: tampilkan pill informatif mis. `Revisi Pagu Ke-4 · DIPA per 15 Okt 2026` yang dapat diklik untuk membuka modal/drawer **Riwayat Revisi Pagu (Ke-0 s.d. Ke-N)**.
2. **Tombol & Modal Impor FA Detail SAKTI (`#modal-tu-import-sakti-fa`):**
   - Tombol `#btn-tu-import-fa` (`Impor FA Detail SAKTI`) berdampingan dengan tombol input manual.
   - Modal langkah-demi-langkah (3 langkah):
     - **Langkah 1 — Pilih File & Metadata:** Upload `.xlsx`/`.xls`/`.csv` hasil unduhan SAKTI, pilih `Tanggal Cut-Off`, isi `Revisi Ke-N` dan `Nomor DIPA` (pre-filled dari revisi terakhir).
     - **Langkah 2 — Pratinjau & Deteksi Kolom Otomatis:** Tabel ringkas per Jenis Belanja (`51 Pegawai`, `52 Barang`, `53 Modal`) + ringkasan Total Pagu, Blokir, SP2D, dan Sisa Pagu + opsi penyesuaian pemetaan kolom jika format export SAKTI berubah + toggle `Reguler` / `ABT` per akun/RO.
     - **Langkah 3 — Konfirmasi Impor:** Menampilkan perbandingan **Sebelum (di SIKAP)** vs **Sesudah (dari FA Detail SAKTI)** serta selisih minggu berjalan sebelum eksekusi `tataUsaha_importFaDetailSakti`.
3. **Tabel Rincian Akun FA Detail (`#tu-fa-detail-table`):**
   - Tab sekunder di bawah grafik 2×2: menampilkan tabel pagu, blokir, realisasi SP2D, % serapan, dan sisa pagu per Kode Akun (`521xxx`, `523xxx`, `53xxxx`) dengan pencarian cepat.

### 6.2 Tab Baru: Laporan Mingguan (`#tu-pane-laporan-mingguan`)
1. **Header & Tombol Cepat:**
   - Pemilih minggu (`YYYY-MM-WW`), tombol **"Tarik Data Otomatis ke Draf"** (`tataUsaha_generateDraftMingguan`), tombol **"Simpan Draf"**, **"Finalisasi Laporan"**, dan **"Ekspor Excel / Cetak PDF"**.
2. **Form Editor Terstruktur (Pengganti Excel Mbak Mei):**
   - 4 Kartu Ringkasan Auto-Fill (Anggaran, Kontrak, BMN, Kepegawaian) yang tetap dapat di-edit catatannya.
   - Editor poin **Kegiatan & Disposisi Pimpinan Minggu Ini** dan **Kendala & Rencana Tindak Lanjut**.
3. **Arsip Laporan Mingguan:**
   - Tabel histori mingguan per periode dengan status badge (`Draf` / `Final`), nama penyusun, dan tombol buka/cetak ulang.

---

## 7. Kontrak Integrasi Lintas Aplikasi (`SIKAP` → `Radar-POA`)

| Sumber di SIKAP | Konsumsi di Radar POA (`AggregatorService.js` & `RincianService.js`) |
|---|---|
| `TX_Revisi_Pagu` (`RevisiKe` aktif, `NomorDIPA`, `TanggalRevisi`, `DeltaPagu`) | Ditampilkan pada KPI Anggaran Ikhtisar (*subtitle*: `"Revisi Pagu Ke-N"`) dan seksi baru **"Riwayat Revisi Pagu DIPA"** pada domain **Rincian Anggaran** (`_rcAnggaran`). |
| `TX_TataUsaha.NilaiBlokir` | Dihitung dalam `Pagu Efektif = Total Pagu - Blokir` pada Rincian Anggaran Radar POA. |
| `TX_Sakti_FA_Detail` | Dapat dibaca opsional oleh `_rcAnggaran` untuk menampilkan breakdown Belanja Pegawai (51) vs Barang (52) vs Modal (53) di Radar POA. |
| `TX_Laporan_Mingguan` (`StatusPersetujuan = 'FINAL'`) | Ditarik sebagai feed ringkasan mingguan Tata Usaha di Rincian & Cetak Laporan Radar POA. |

---

## 8. Urutan Langkah Implementasi (*Step-by-Step Engineering Checklist*)

1. **Skema & Konstanta (`utils/Constants.js`, `data/SheetAccess.js`, `DATA_SCHEMA.md`):**
   - Tambah konstanta `REVISI_PAGU`, `SAKTI_FA_DETAIL`, `LAPORAN_MINGGUAN`.
   - Implementasikan `_autoCreateTuSheet()` untuk 3 sheet baru & `_ensureTataUsahaV2Columns()` untuk kolom #20–#23 di `TX_TataUsaha`.
2. **Backend Service (`services/TataUsahaService.js`):**
   - Tambah `tataUsaha_importFaDetailSakti`, `tataUsaha_getRevisiPaguHistory`, `tataUsaha_submitRevisiPagu`, `tataUsaha_getFaDetailList`.
   - Perbarui `tataUsaha_getKPI` untuk mengembalikan `revisiKeAktif`, `totalBlokir`, dan breakdown jenis belanja.
   - Tambah `tataUsaha_generateDraftMingguan`, `tataUsaha_getLaporanMingguan`, `tataUsaha_submitLaporanMingguan`.
3. **Frontend (`html/views/TataUsaha.html`, `html/Script_Main.html`, `html/Script_Charts.html`):**
   - Tambah badge & modal Riwayat Revisi Pagu, modal Impor FA Detail SAKTI (SheetJS parser), tabel rincian akun FA Detail, dan sub-pane Laporan Mingguan.
4. **Pengujian & Linter (`tests/sakti_fa_laporan.test.js`, `lint_ui.js`, `verify_playwright.js`).**

---

## 9. Rencana Pengujian & Kriteria Penerimaan (*QA & UAT*)

### Perintah Verifikasi
```bash
cd /home/pinefeast/Projects/SIKAP
node lint_ui.js
node --test tests/sakti_fa_laporan.test.js
node tests/verify_playwright.js
```

### Kasus Uji Wajib
1. **Parsing & Impor FA Detail SAKTI:**
   - File XLSX dengan 300 baris akun (`51xxxx`, `52xxxx`, `53xxxx`), format angka ribuan titik/koma Indonesia maupun numerik Excel → seluruh baris tersimpan rapi dengan `KodeAkun` berformat teks `@` (tidak terkonversi scientific notation), total `RealisasiSP2D` sama persis hingga rupiah.
2. **Revisi Pagu ke-N:**
   - Input Revisi ke-1 s.d. ke-4 → `tataUsaha_getKPI` mengembalikan `revisiKeAktif = 4`, `DeltaPagu` revisi ke-4 akurat, dan revisi ganda dengan nomor sama pada tahun sama ditolak (atau diminta mode revisi baris `SUPERSEDED`).
3. **Auto-Draft Laporan Mingguan:**
   - Memanggil `tataUsaha_generateDraftMingguan` untuk periode aktif menghasilkan draf terisi angka serapan terkini, jumlah kontrak aktif, jumlah kendaraan STNK kritis, dan jumlah pegawai aktif.
4. **Re-upload FA Detail Periode Sama:**
   - Upload ulang FA Detail pada `BatchID`/periode yang sama menandai batch sebelumnya `SUPERSEDED` sehingga total tidak terhitung ganda (*double counting*).

---

## 10. Risiko, Pitfall Google Apps Script, & Strategi Rollback

| Risiko / Pitfall | Mitigasi Teknis |
|---|---|
| **Variasi Format Header Export FA Detail SAKTI** | SAKTI terkadang memiliki header multi-baris (kop satker di baris 1–6 sebelum header tabel di baris 7). Client-side SheetJS parser harus memindai 20 baris pertama untuk menemukan baris header sebenarnya (`Kode`/`Akun` + `Pagu` + `Realisasi`), bukan mengasumsikan baris 1 adalah header. |
| **Selisih Pembulatan / Pengembalian Belanja (Negatif)** | Jika SP2D kumulatif di FA Detail lebih kecil dari catatan manual sebelumnya (karena koreksi SPM), jangan paksa nilai minus pada `TX_TataUsaha`; catat entri penyesuaian atau tampilkan dialog konfirmasi untuk me-reconcile baris mingguan sebelumnya. |
| **Ukuran Payload `google.script.run`** | Batas aman sekali RPC GAS ~5–10 MB. Client-side hanya mengirim kolom esensial FA Detail yang sudah di-trim/agregasi per akun (bukan baris kosong/subtotal Excel). |
| **Strategi Rollback** | Input manual `tataUsaha_submitMingguan` & `tataUsaha_submitPagu` tetap dipertahankan berfungsi penuh. Jika impor FA Detail belum cocok dengan format lokal terbaru, operator tetap dapat melaporkan manual tanpa downtime. |
