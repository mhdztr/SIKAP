# REVISI FASE 1 — Go-Live Modul Kontrak (BAST), Email Peringatan STNK PIC BMN, & BAST Penempatan BMN (SIKAP)

> **Status Dokumen:** Siap Eksekusi (Prioritas #1 — Target Go-Live: **Minggu Depan**)  
> **Lingkup Proyek:** `SIKAP` (`/home/pinefeast/Projects/SIKAP/`)  
> **ID Revisi Terkait:** `S-1`, `S-1b`, `S-2` (tersinkron dengan `Radar-POA/REVISI_FASE_1_INTEGRASI_KONTRAK.md`)

---

## 1. Metadata Fase & Konteks Feedback Presentasi

| Atribut | Nilai |
|---|---|
| **Fase / Prioritas** | Fase 1 — **P0 (Go-Live Minggu Depan)** |
| **Target Waktu** | Minggu ke-1 pasca presentasi |
| **Stakeholder & PIC** | • Pembicara 3 (Pimpinan — pemberi arahan go-live kontrak)<br>• Pembicara 1 (Pengarah proses & PIC kontrak)<br>• **Pak Hamzah, Pak Nanang, Pak Oji** (Pemilik data & operator kunci Kontrak/Pengadaan)<br>• **Pak Marwan & Pak Pancar** (PIC BMN penerima email peringatan STNK) |
| **Keterkaitan Lintas Aplikasi** | Perubahan skema `TX_Paket_Progres` di `RadarPOA_SIKAP_DB` langsung dikonsumsi oleh `Radar-POA` (`AggregatorService.js` & `RincianService.js → _rcPengadaan()`). |

### Kutipan & Intensi Feedback Presentasi
1. **Modul Kontrak sampai BAST (Prioritas Utama):**
   - *Pembicara 3:* *"Kemudian untuk tadi, eh, kontrak ya... ini sekarang itu fase-fase akhir dari kita itu memantau, eh, kontrak... kalau ini kan sampai dengan BAST, ya? Nah, ini datanya itu Pak Hamzah itu masih manual. Excel... tidak terlihat dashboard-nya itu kan, sampai dengan, eh, selesai dan seterusnya. Nah, ini saya minta ini minggu depan langsung aplikasi."*
   - *Pembicara 1:* *"Nanti jadi dari kontrak ini hubungannya Pak Hamzah, Pak Nanang, Pak Oji. Nah, ini orang-orang kunci kontrak nih."*
   - **Intensi:** Minggu depan, Excel manual Pak Hamzah harus bisa langsung diimpor ke SIKAP dan dimonitor perjalanannya dari kontrak hingga BAST & selesai melalui dashboard yang jelas (status tenggat, nilai kontrak, realisasi, keterlambatan, bukti BAST).
2. **Peringatan Email STNK Khusus PIC BMN:**
   - *Pembicara 2 (Zaki):* *"...untuk peringatan STNK ini, dia tuh akan membuat peringatan di email, Pak... sekitar 1 minggu, itu akan diingatkan di email... email yang login di sini, Pak... misalnya memang nanti dari BMN itu hanya Pak Marwan dan Pak Pancar, mungkin bisa saya adjust agar mereka yang mendapat email saja, Pak."*
   - *Pembicara 1:* *"Jadi kalau untuk STNK ini Pak Marwan nanti."*
   - **Intensi:** Pengiriman email pengingat jatuh tempo pajak/STNK (H-7 / H-1 / Hari-H / Lewat Tenggat) **tidak boleh** dikirim ke email user yang kebetulan login atau akun dummy, melainkan diarahkan otomatis ke daftar email **PIC BMN terkonfigurasi** (**Pak Marwan & Pak Pancar**).
3. **Serah Terima Penempatan Barang BMN:**
   - *Pembicara 1 & 2:* Membahas serah terima penempatan barang BMN di unit kerja (melengkapi fitur usulan penghapusan yang sudah ada).

---

## 2. Audit Kondisi Saat Ini (*As-Is*)

| Komponen | Lokasi File Aktual | Kondisi Saat Ini | Gap / Masalah |
|---|---|---|---|
| **Skema Paket Pengadaan** | `data/SheetAccess.js` (`_autoCreateTuSheet`, baris 303–310) & `DATA_SCHEMA.md` (`TX_Paket_Progres`, `Master_Paket`) | Kolom `TX_Paket_Progres`: `STD_COLS` (10 kolom) + `PaketID`, `TahapPekerjaan`, `NilaiKontrak`, `RekananPenyedia`, `NomorKontrak`, `ProgresFisikPct`, `RealisasiKeuangan`, `KendalaKeterangan`, `EvidenceUrl`. | Belum ada kolom: `NamaPaket` (di `TX_Paket_Progres`), `PPK`, `PIC_Kontrak`, `TglKontrak`, `TglMulai`, `TglSelesaiKontrak`, `TglTargetBAST`, `NomorBAST`, `TglBAST`, `EvidenceBAST`, `SumberDana`, `AdendumKe`. |
| **Service Kontrak/Paket** | `services/TataUsahaService.js` (`_TU_TAHAP_PAKET` baris 1221, `tataUsaha_getPaket` baris 1228–1293, `tataUsaha_submitPaket` baris 1302–1450) | Mendukung 6 tahap (`PERSIAPAN`, `PEMILIHAN`, `KONTRAK`, `PELAKSANAAN`, `BAST`, `SELESAI`) untuk input satuan. | 1) Belum ada fungsi **Import Batch Excel** untuk memigrasi Excel Pak Hamzah.<br>2) Belum ada kalkulasi `SisaHariKontrak` & `StatusTenggat`.<br>3) Tahap `BAST`/`SELESAI` belum memvalidasi wajib `NomorBAST` & `TglBAST`. |
| **UI Sub-Modul B (Paket)** | `html/views/TataUsaha.html` (baris 800–1150) & `html/Script_Main.html` | Memiliki pipeline klik-filter 6 tahap + modal input satuan. | Belum ada KPI Strip kontrak (Total Nilai, Selesai BAST, Kritis/Terlambat), filter `PIC_Kontrak` / `StatusTenggat`, dan modal **Impor Excel Kontrak** (SheetJS) + unduh template. |
| **Engine Status STNK** | `services/BMNService.js` (`_bmnComputeStnkStatus` baris 1783–1917, `bmn_getSaktiWorkspace` baris 1962) | Sudah menghitung `daysToPajak`, `daysToStnk`, `minDays`, `milestoneStage` (`H_30`, `H_7`, `H_1`, `HARI_H`, `LEWAT_TENGGAT_HARIAN`), dan `alertMessage` untuk UI popup. | **Tidak ada pemanggilan `MailApp.sendEmail()` / `GmailApp`** di seluruh codebase SIKAP! Notifikasi belum terkirim ke email PIC BMN (Pak Marwan / Pak Pancar). |
| **Config Notifikasi Admin** | `services/AdminService.js` (`notifikasi_generateReminderMingguan` baris 490–502) & `html/views/Admin.html` | `notifikasi_generateReminderMingguan()` hanya mengembalikan stub `{ sentCount: 1 }` tanpa email riil & tanpa daftar penerima PIC BMN. | Belum ada `PROP_KEY.STNK_PIC_EMAILS`, UI pengelolaan email PIC BMN, maupun tombol uji coba pengiriman email. |
| **Serah Terima BMN** | `services/BMNService.js` (baris 1130–1650) | Fokus pada siklus penghapusan (`TX_BMN_Penghapusan`). | Belum ada pencatatan ringan **BAST Penempatan / Serah Terima Barang BMN** antar pemegang/unit. |

---

## 3. Prasyarat Data & Keputusan Stakeholder

| Item Prasyarat | PIC / Sumber | Strategi Jika Belum Tersedia Saat Mulai Coding |
|---|---|---|
| **File Excel Monitoring Kontrak berjalan** (kolom aktual yang dipakai Pak Hamzah) | Pak Hamzah, Pak Nanang, Pak Oji | Sediakan mapper kolom fleksibel (*alias header matching*) di SheetJS client-side + file **Template Excel Kontrak Standar** siap unduh agar tim Pak Hamzah bisa copy-paste atau langsung cocokkan header. |
| **Alamat email aktif PIC BMN** | Pak Marwan & Pak Pancar | Simpan daftar email di `PropertiesService` (`STNK_PIC_EMAILS`) yang dapat diubah kapan saja lewat panel **Admin → Pengaturan Notifikasi STNK** tanpa menyentuh kode. |
| **Konfirmasi format BAST Penempatan Barang BMN** | Pembicara 1 & Tim BMN | Gunakan struktur minimal BAST BMN standar (Nomor BAST, Tanggal, Pihak Pertama, Pihak Kedua/Pemegang, Lokasi Penempatan, Daftar Aset + Cetak Ringkas). |

---

## 4. Desain Skema Basis Data & Migrasi Self-Healing

### 4.1 Perluasan `TX_Paket_Progres` (Database: `RadarPOA_SIKAP_DB`)
Kolom eksisting (1–19) **dipertahankan posisinya** agar tidak merusak data yang sudah ada. Kolom baru ditambahkan pada posisi **20–31** melalui self-healing `_ensurePaketProgresColumns(sheet)`:

| # | Nama Kolom | Tipe Data | Format Sheet | Nullable | Contoh Nilai | Aturan Bisnis & Validasi |
|---|---|---|---|:---:|---|---|
| 1–10 | *(STD_COLS)* | — | — | — | `PKT-2026-00001` | Tetap sesuai `DATA_SCHEMA.md §1`. |
| 11–19 | *(Kolom Eksisting)* | — | — | — | — | `PaketID`, `TahapPekerjaan`, `NilaiKontrak`, `RekananPenyedia`, `NomorKontrak`, `ProgresFisikPct`, `RealisasiKeuangan`, `KendalaKeterangan`, `EvidenceUrl`. |
| 20 | `NamaPaket` | Text | Wrap Text (`LEFT`) | Ya | `Pengadaan Suku Cadang KP. Orca 02` | Diisi otomatis dari `Master_Paket` atau hasil impor Excel agar `TX_Paket_Progres` self-contained. |
| 21 | `PPK` | Text | Text (`LEFT`) | Ya | `Pak Nanang` | Nama Pejabat Pembuat Komitmen. |
| 22 | `PIC_Kontrak` | Text | Text (`LEFT`) | Ya | `Pak Hamzah` | Nama/User pengelola paket (Pak Hamzah, Pak Oji, dll.). |
| 23 | `TglKontrak` | Date | `yyyy-mm-dd` (`CENTER`) | Ya | `2026-04-10` | Tanggal penandatanganan SPK/Kontrak. |
| 24 | `TglMulai` | Date | `yyyy-mm-dd` (`CENTER`) | Ya | `2026-04-15` | Tanggal SPMK / mulai pelaksanaan. |
| 25 | `TglSelesaiKontrak` | Date | `yyyy-mm-dd` (`CENTER`) | Ya | `2026-11-30` | Batas akhir masa pelaksanaan kontrak. |
| 26 | `TglTargetBAST` | Date | `yyyy-mm-dd` (`CENTER`) | Ya | `2026-12-07` | Target tanggal serah terima (acuan hitung `SisaHariKontrak`). |
| 27 | `NomorBAST` | Text | Plain Text `@` (`LEFT`) | Kondisional | `BAST/112/POA/XII/2026` | **Wajib** saat `TahapPekerjaan` = `BAST` atau `SELESAI`. |
| 28 | `TglBAST` | Date | `yyyy-mm-dd` (`CENTER`) | Kondisional | `2026-12-05` | **Wajib** saat `TahapPekerjaan` = `BAST` atau `SELESAI`. |
| 29 | `EvidenceBAST` | Text (URL/ID) | Text (`LEFT`) | Ya | `https://drive.google.com/...` | File ID atau URL PDF dokumen BAST yang ditandatangani. |
| 30 | `SumberDana` | Text | Text (`CENTER`) | Ya | `RM` / `PNBP` / `ABT` | Sumber pembiayaan paket (opsi dari sheet `Opsi`). |
| 31 | `AdendumKe` | Integer | Number `0` (`CENTER`) | Ya | `0` | Jumlah adendum kontrak (`0` = kontrak awal). |

### 4.2 Sheet Baru: `TX_BMN_SerahTerima` (BAST Penempatan BMN — `S-1b`)

| # | Nama Kolom | Tipe Data | Format Sheet | Nullable | Contoh Nilai | Aturan Bisnis & Validasi |
|---|---|---|---|:---:|---|---|
| 1–10 | *(STD_COLS)* | — | — | — | `ST-2026-00001` | `DivisiID = 'DIV-TU'`. |
| 11 | `SerahTerimaID` | Text (PK) | Plain Text `@` | Tidak | `BAST-PEN-2026-001` | Kode dokumen serah terima unik. |
| 12 | `NomorDokumen` | Text | Plain Text `@` | Tidak | `ND-120/DJPSDKP.3/BMN/XII/2026` | Nomor BAST penempatan. |
| 13 | `TanggalSerahTerima` | Date | `yyyy-mm-dd` | Tidak | `2026-12-08` | Tanggal penandatanganan. |
| 14 | `PihakPenyerah` | Text | Text (`LEFT`) | Tidak | `Marwan (Pengelola BMN)` | Pejabat/staf yang menyerahkan. |
| 15 | `PihakPenerima` | Text | Text (`LEFT`) | Tidak | `Kepala Stasiun PSDKP Cilacap` | Penerima penempatan barang. |
| 16 | `LokasiTujuanID` | Text (FK) | Plain Text `@` | Tidak | `UPT-CLP` | Mengacu `Master_Lokasi_UPT.LokasiID` atau `PUSAT`. |
| 17 | `DaftarAsetID_JSON` | Text (JSON) | Wrap Text | Tidak | `["BMN-001","BMN-002"]` | Array `AsetID` yang diserahterimakan. |
| 18 | `Keterangan` | Text | Wrap Text | Ya | `Penempatan perangkat monitoring` | Catatan kondisi & tujuan penempatan. |
| 19 | `EvidenceID` | Text | Plain Text `@` | Ya | `EV-...` | Tautan scan BAST bertanda tangan di Google Drive. |

### 4.3 Penambahan pada `utils/Constants.js` & `Opsi`
1. Tambah di `SHEET_TU`:
   - `BMN_SERAH_TERIMA: 'TX_BMN_SerahTerima'`
2. Tambah di `PROP_KEY`:
   - `STNK_PIC_EMAILS: 'STNK_PIC_EMAILS'`
   - `STNK_ALERT_LEAD_DAYS: 'STNK_ALERT_LEAD_DAYS'` *(fallback baca dari `Opsi`)*
   - `STNK_EMAIL_ENABLED: 'STNK_EMAIL_ENABLED'`
3. Entri baru pada sheet `Opsi` (menghindari hardcode):
   - `STNK_LEAD_DAYS`: `7` *(H-7 pengingat email)*, `30` *(H-30 STNK 5 tahunan)*, `1` *(H-1)*
   - `KONTRAK_KRITIS_HARI`: `14` *(batas hari menuju `TglTargetBAST` dianggap kritis)*
   - `PAKET_SUMBER_DANA`: `RM`, `PNBP`, `ABT`, `HIBAH`
4. Fungsi Self-Healing di `data/SheetAccess.js`:
   ```javascript
   function _ensurePaketProgresColumns(sheet) {
     // Cek header eksisting pada baris 1; jika belum memuat kolom #20..#31
     // ('NamaPaket', 'PPK', 'PIC_Kontrak', 'TglKontrak', 'TglMulai', 'TglSelesaiKontrak',
     //  'TglTargetBAST', 'NomorBAST', 'TglBAST', 'EvidenceBAST', 'SumberDana', 'AdendumKe'),
     // append di kolom terakhir + panggil applyFormalSheetFormatting(sheet, SHEET_TU.PAKET_PROGRES).
     // Guard via CacheService key 'sikap_paket_cols_v2' (TTL 21600s) agar zero overhead saat read.
   }
   ```

---

## 5. Spesifikasi Backend & Kontrak API RPC

### 5.1 Modul Kontrak (`services/TataUsahaService.js`)

#### A. Perhitungan Status Tenggat (`_tuComputeKontrakDeadline`)
```javascript
function _tuComputeKontrakDeadline(row, criticalDays, todayDate) {
  var tahap = String(row['TahapPekerjaan'] || '').toUpperCase();
  if (tahap === 'SELESAI' || (tahap === 'BAST' && row['NomorBAST'] && row['TglBAST'])) {
    return { sisaHari: null, statusTenggat: 'SELESAI_BAST', label: 'Selesai BAST' };
  }
  var targetStr = String(row['TglTargetBAST'] || row['TglSelesaiKontrak'] || '').trim();
  if (!targetStr) {
    return { sisaHari: null, statusTenggat: 'TANPA_TARGET', label: 'Jadwal Belum Diisi' };
  }
  var tMidnight = new Date(targetStr + 'T00:00:00').getTime();
  var nowMidnight = new Date(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate()).getTime();
  var sisa = Math.round((tMidnight - nowMidnight) / 86400000);
  if (sisa < 0) return { sisaHari: sisa, statusTenggat: 'TERLAMBAT', label: 'Terlambat ' + Math.abs(sisa) + ' hari' };
  if (sisa <= criticalDays) return { sisaHari: sisa, statusTenggat: 'KRITIS', label: 'Kritis (H-' + sisa + ')' };
  return { sisaHari: sisa, statusTenggat: 'ON_TRACK', label: 'Sesuai Jadwal (H-' + sisa + ')' };
}
```

#### B. `tataUsaha_getPaket(token, filter)` *(Diperbarui)*
- **RBAC:** `_tuRequireSession(token)` + `_tuAssertRead(session)` (semua role `APPROVED` sesuai lingkup divisi / `SUPERADMIN` & `DIREKTUR` lintas divisi).
- **Parameter `filter`:** `{ tahap, pic, ppk, statusTenggat, tahun, search, includeHistory }`.
- **Output Tambahan pada `data`:**
  - `summary`: `{ totalPaket, totalNilaiKontrak, totalRealisasiKeu, avgProgresFisik, selesaiBastCount, prosesCount, terlambatCount, kritisCount }`
  - Tiap item: tambah `ppk`, `picKontrak`, `tglKontrak`, `tglMulai`, `tglSelesaiKontrak`, `tglTargetBAST`, `nomorBAST`, `tglBAST`, `evidenceBAST`, `sumberDana`, `adendumKe`, `sisaHariKontrak`, `statusTenggat`, `statusTenggatLabel`.

#### C. `tataUsaha_submitPaket(token, payload)` *(Diperbarui)*
- **Validasi Baru:**
  - Jika `tahap === 'BAST'` atau `tahap === 'SELESAI'`, wajib mengisi `nomorBAST` dan `tglBAST` (melempar error deskriptif bila kosong).
  - Validasi kronologi tanggal: jika `tglMulai` dan `tglSelesaiKontrak` terisi, `tglSelesaiKontrak >= tglMulai`.
  - Pastikan `LockService` via `withLock()` membungkus operasi supersede baris lama (`RowID` aktif sebelumnya) dan append baris baru (`Range.setValues()`).
  - Panggil `bumpTxVersion('PAKET_PROGRES')` agar Radar POA mendeteksi perubahan saat sinkronisasi.

#### D. `tataUsaha_importPaketBatch(token, payload)` *(Fungsi Baru)*
- **Signature:** `tataUsaha_importPaketBatch(token, { rows: Array<Object>, mode: 'UPSERT' | 'APPEND_NEW_ONLY', sourceFileName: string })`
- **RBAC:** `SUPERADMIN`, `KADIV`, `STAF` dengan `assertScope(session, [ROLE.SUPERADMIN, ROLE.KADIV, ROLE.STAF], DIVISI_ID.TU)`.
- **Logika Eksekusi (dalam `LockService.waitLock(25000)`):**
  1. Validasi maksimum `500` baris per batch agar aman terhadap batas waktu GAS 6 menit.
  2. Muat seluruh baris `ACTIVE` dari `TX_Paket_Progres` dan `Master_Paket` ke Map di memori (berdasarkan `PaketID` dan `NomorKontrak` ternormalisasi).
  3. Untuk setiap baris impor:
     - Normalisasi `TahapPekerjaan` (terima variasi kata Excel Pak Hamzah: `"Selesai"` → `SELESAI`, `"Serah Terima"` / `"BAST"` → `BAST`, `"Pelaksanaan"` / `"Berjalan"` → `PELAKSANAAN`, `"Kontrak"` / `"SPK"` → `KONTRAK`, `"Pemilihan"` / `"Tender"` / `"E-Katalog"` → `PEMILIHAN`, default `PERSIAPAN`).
     - Jika paket belum ada di `Master_Paket`, otomatis tambahkan ke array batch `Master_Paket`.
     - Jika mode `UPSERT` dan `PaketID` (atau `NomorKontrak`) sudah ada yang `ACTIVE`, tandai baris lama `SUPERSEDED` (batched update) dan buat baris baru `ACTIVE` dengan `SupersedesRowID` menunjuk baris lama.
  4. Tulis seluruh baris baru sekaligus menggunakan **single `sheet.getRange(...).setValues(newRows)`** (dilarang `appendRow` di dalam loop!).
  5. Catat `Audit_Log` dengan aksi `IMPORT_PAKET_BATCH` (jumlah ditambah, jumlah diperbarui, nama file sumber).
  6. Kembalikan ringkasan `{ success: true, data: { inserted, updated, skipped, errors: [...] } }`.

---

### 5.2 Email Peringatan STNK Khusus PIC BMN (`services/BMNService.js` & `services/AdminService.js`)

#### A. Konfigurasi Penerima di `AdminService.js`
- `admin_getStnkNotifConfig(token)` *(RBAC: `SUPERADMIN`, `KADIV`)*:
  - Membaca `STNK_PIC_EMAILS` (default array objek `[{ nama: 'Pak Marwan', email: '...' }, { nama: 'Pak Pancar', email: '...' }]` atau CSV string dari `PropertiesService`), `STNK_EMAIL_ENABLED` (`true`/`false`), serta `leadDaysPajak` (default dari `Opsi` = `7`) dan `leadDaysStnk` (`30`).
- `admin_saveStnkNotifConfig(token, payload)` *(RBAC: `SUPERADMIN`)*:
  - Validasi format setiap email dengan regex `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`.
  - Simpan ke `PropertiesService.getScriptProperties()` + catat `Audit_Log` (`UPDATE_STNK_NOTIF_CONFIG`).
- `admin_testStnkEmailAlert(token)` *(RBAC: `SUPERADMIN`)*:
  - Memicu `bmn_sendStnkEmailAlerts({ dryRun: false, forceSend: true, triggeredBy: session.userId })` dan mengembalikan jumlah kendaraan terjaring & daftar alamat email penerima riil.

#### B. Cron Engine `bmn_sendStnkEmailAlerts(opts)` di `BMNService.js`
- **Pemicu Terjadwal:** Time-driven trigger harian pukul `07:00–08:00 WIB` (`ScriptApp.newTrigger('bmn_sendStnkEmailAlerts').timeBased().everyDays(1).atHour(7).inTimezone('Asia/Jakarta').create()`).
- **Aturan Ketat (Menjawab Feedback Presentasi):**
  1. **TIDAK PERNAH** membaca `Session.getActiveUser().getEmail()` sebagai penerima alert STNK.
  2. Penerima diambil **eksklusif** dari `PropertiesService.getScriptProperties().getProperty(PROP_KEY.STNK_PIC_EMAILS)`. Jika kosong, hentikan eksekusi dengan log `WARNING: STNK_PIC_EMAILS belum dikonfigurasi` — jangan fallback ke akun random/dummy!
  3. Baca seluruh baris `ACTIVE` kategori kendaraan dinas dari `TX_BMN_Aset`, jalankan `_bmnComputeStnkStatus()`.
  4. Saring kendaraan yang memenuhi syarat email:
     - `daysToPajak !== null && daysToPajak <= leadDaysPajak` (H-7 s.d. lewat tenggat), **atau**
     - `daysToStnk !== null && daysToStnk <= leadDaysStnk` (H-30 untuk STNK 5 tahunan).
  5. **Deduplikasi Anti-Spam Harian:** Simpan kunci `STNK_EMAIL_LAST_SENT_DATE` = `yyyy-MM-dd` di `PropertiesService`. Bila sudah terkirim hari ini (dan `!opts.forceSend`), skip.
  6. Susun email HTML rapi (tabel: No. Polisi, Nama Kendaraan, Lokasi/Pemegang, Jatuh Tempo Pajak Tahunan, Jatuh Tempo STNK 5 Tahunan, Sisa Hari / Status Urgensi, Tautan langsung ke SIKAP).
  7. Kirim lewat `MailApp.sendEmail({ to: picEmailsCsv, subject: '[SIKAP BMN] Peringatan Jatuh Tempo Pajak/STNK Kendaraan Dinas (' + items.length + ' Unit)', htmlBody: htmlBody })`.
  8. Catat ke `Audit_Log` & sheet `Notifications` in-app untuk akun user yang emailnya cocok dengan PIC BMN.

### 5.3 Serah Terima Penempatan BMN (`services/BMNService.js`)
- `bmn_getSerahTerimaList(token, filter)`: daftar BAST penempatan beserta filter lokasi UPT/tahun.
- `bmn_createSerahTerima(token, payload)`: mencatat BAST penempatan, otomatis memperbarui kolom `LokasiID` & `LokasiDetailRuangan` pada `TX_BMN_Aset` untuk seluruh `AsetID` yang diserahterimakan dalam satu `LockService`, plus upload bukti Drive bila ada.

---

## 6. Spesifikasi Frontend, UI/UX & Alur Interaksi

### 6.1 Pembaruan Sub-Modul B Kontrak (`html/views/TataUsaha.html` & `html/Script_Main.html`)
Mengikuti `DESIGN.md` SIKAP (Apple HIG, 3-tier control height `40/32/26px`, tanpa emoji, tabular numbers `tnum`):
1. **KPI Strip Kontrak (4 Kolom):**
   - `tu-pkt-kpi-total`: Total Paket Aktif
   - `tu-pkt-kpi-nilai`: Total Nilai Kontrak (IDR)
   - `tu-pkt-kpi-bast`: Selesai BAST / Selesai (count + %)
   - `tu-pkt-kpi-kritis`: Kritis (≤14 Hari) & Terlambat *(tone merah/kuning bila > 0)*
2. **Filter Bar Kontrak (`ctl-md`):**
   - Pipeline tahap (`PERSIAPAN`, `PEMILIHAN`, `KONTRAK`, `PELAKSANAAN`, `BAST`, `SELESAI`) — tetap dipertahankan dan disinkronkan dengan filter PIC/PPK (`tu-pkt-filter-pic`), filter Status Tenggat (`tu-pkt-filter-tenggat`), dan pencarian teks (`tu-pkt-search`).
   - Tombol Aksi Utama:
     - `btn-tu-pkt-import`: **"Impor Excel Kontrak"** (membuka `#modal-tu-import-paket`)
     - `btn-tu-pkt-template`: **"Unduh Template XLSX"** (men-generate `.xlsx` via SheetJS langsung di browser)
     - `btn-tu-pkt-tambah`: **"+ Catat Progres Paket"**
3. **Tabel Monitoring Kontrak (`#tu-pkt-tbody`):**
   - Kolom: Nama Paket & Kode | PPK / PIC | Tahap & Progres Fisik (%) | Nilai Kontrak & Realisasi Keuangan | Target BAST & Status Tenggat (badge `Terlambat` / `Kritis` / `Sesuai Jadwal` / `Selesai BAST`) | Nomor & Tgl BAST | Aksi (`Update Tahap` / `Detail` / `Anulir`).
4. **Modal Impor Excel Pak Hamzah (`#modal-tu-import-paket`):**
   - Dropzone / file input `.xlsx`, `.xls`, `.csv` (menggunakan `XLSX.read` dari SheetJS yang sudah tersedia di `Index.html`).
   - Auto-mapping header fleksibel (contoh: `"Nama Pekerjaan"` / `"Paket"` → `namaPaket`; `"No. Kontrak"` / `"SPK"` → `noKontrak`; `"Target BAST"` / `"Tgl Selesai"` → `tglTargetBAST`).
   - Tabel **Pratinjau 10 Baris Pertama + Validasi Status** (hijau = valid, kuning = update paket eksisting, merah = error format tanggal/nilai) sebelum user klik **"Proses & Simpan ke Database"**.
   - State handling: loading progress spinner saat RPC `tataUsaha_importPaketBatch` berjalan, toast ringkasan sukses/gagal.

### 6.2 Pembaruan Modal Form Paket (`#modal-tu-paket`)
- Tambahkan input terstruktur (anti ketik manual tanggal → `<input type="date">` atau calendar picker):
  - `tu-pkt-input-ppk`, `tu-pkt-input-pic`, `tu-pkt-input-sumber-dana`
  - `tu-pkt-input-tgl-kontrak`, `tu-pkt-input-tgl-mulai`, `tu-pkt-input-tgl-selesai`, `tu-pkt-input-tgl-target-bast`
  - Seksi kondisional **Data BAST** (`#tu-pkt-bast-group`, tampil/wajib ketika tahap = `BAST` atau `SELESAI`): `tu-pkt-input-no-bast`, `tu-pkt-input-tgl-bast`, `tu-pkt-input-file-bast` (upload ke Drive folder `Kontrak_Paket/[PaketID]/`).

### 6.3 Panel Admin Email STNK (`html/views/Admin.html`)
- Kartu baru **"Notifikasi Email STNK & Pajak Kendaraan Dinas (PIC BMN)"**:
  - Toggle aktif/nonaktif pengingat harian (`admin-stnk-email-enabled`).
  - Input daftar email penerima PIC BMN (`admin-stnk-pic-emails`, chip/tag input atau comma-separated dengan label contoh `marwan@kkp.go.id, pancar@kkp.go.id`).
  - Input ambang batas H-sekian (`admin-stnk-lead-pajak`, `admin-stnk-lead-stnk`) yang terhubung ke sheet `Opsi`.
  - Tombol **"Simpan Pengaturan"** dan **"Kirim Email Uji Coba Sekarang"** (memicu `admin_testStnkEmailAlert`).

---

## 7. Kontrak Integrasi Lintas Aplikasi

| Field Baru di `TX_Paket_Progres` (SIKAP) | Konsumsi di `Radar-POA` (`AggregatorService.js` & `RincianService.js → _rcPengadaan`) | PII / Sensitivitas |
|---|---|---|
| `PPK`, `PIC_Kontrak` | Ditampilkan sebagai penanggung jawab paket di tabel `Rincian Pengadaan` | Aman (nama jabatan/PIC dinas) |
| `TglTargetBAST`, `TglSelesaiKontrak` | Dipakai menggantikan heuristik bulan sederhana untuk menghitung `kontrakTerlambatCount` & `kontrakKritisCount` secara presisi | Aman |
| `NomorBAST`, `TglBAST`, `EvidenceBAST` | Ditampilkan di tabel `Rincian Pengadaan` sebagai bukti penyelesaian serah terima | Aman |
| `STNK_PIC_EMAILS` | **Internal SIKAP saja** — **tidak diekspos** ke Radar POA | Hanya dapat dibaca/ubah `SUPERADMIN` & `KADIV` |

---

## 8. Urutan Langkah Implementasi (*Step-by-Step Engineering Checklist*)

1. **Konstanta & Skema (`utils/Constants.js`, `data/SheetAccess.js`):**
   - Tambah `SHEET_TU.BMN_SERAH_TERIMA` dan `PROP_KEY.STNK_*`.
   - Perbarui `_autoCreateTuSheet()` untuk `PAKET_PROGRES` dan `BMN_SERAH_TERIMA`.
   - Tambah `_ensurePaketProgresColumns()` untuk migrasi non-destruktif sheet produksi.
2. **Backend Kontrak (`services/TataUsahaService.js`):**
   - Tambah `_tuComputeKontrakDeadline()`, perbarui `tataUsaha_getPaket()` & `tataUsaha_submitPaket()`, lalu implementasikan `tataUsaha_importPaketBatch()`.
3. **Backend Email STNK & Serah Terima BMN (`services/BMNService.js`, `services/AdminService.js`):**
   - Implementasikan `bmn_sendStnkEmailAlerts()`, `admin_getStnkNotifConfig()`, `admin_saveStnkNotifConfig()`, `admin_testStnkEmailAlert()`, serta `bmn_getSerahTerimaList()` & `bmn_createSerahTerima()`.
4. **Frontend Kontrak & Admin (`html/views/TataUsaha.html`, `html/views/Admin.html`, `html/Script_Main.html`):**
   - Perbarui tampilan KPI Strip, filter PIC/Tenggat, modal input BAST, dan modal Impor Excel SheetJS.
   - Tambah kartu konfigurasi email PIC BMN di `Admin.html`.
5. **Sinkronisasi Dokumentasi & Uji Lokal (`DATA_SCHEMA.md`, `tests/`):**
   - Perbarui `DATA_SCHEMA.md` dan tambah unit test `tests/kontrak_stnk.test.js`.
6. **Setup Trigger di Google Apps Script Editor / Clasp:**
   - Jalankan fungsi setup sekali jalan untuk mendaftarkan trigger harian `bmn_sendStnkEmailAlerts` pukul 07:00 WIB dan isi `STNK_PIC_EMAILS` di Admin Panel.

---

## 9. Rencana Pengujian & Kriteria Penerimaan (*QA & UAT*)

### Perintah Verifikasi Otomatis
```bash
cd /home/pinefeast/Projects/SIKAP
node lint_ui.js
node --test tests/kepegawaian_rules.test.js tests/kontrak_stnk.test.js
node tests/verify_playwright.js
```

### Kasus Uji Wajib
1. **Impor Excel Pak Hamzah (Batch):**
   - Impor 25 baris paket dari `.xlsx` campuran tahap (`PERSIAPAN`, `KONTRAK`, `PELAKSANAAN`, `BAST`, `SELESAI`) → seluruh 25 baris tersimpan dalam < 5 detik via single `setValues()`, tidak ada duplikasi saat diimpor ulang dalam mode `UPSERT`.
2. **Validasi Wajib BAST:**
   - Mencoba simpan tahap `BAST` atau `SELESAI` tanpa `NomorBAST` atau `TglBAST` → server menolak dengan pesan error eksplisit.
3. **Deteksi Tenggat Kritis & Terlambat:**
   - Paket dengan `TglTargetBAST` = kemarin dan tahap `PELAKSANAAN` → berstatus `TERLAMBAT`; H+7 → `KRITIS`; tahap `SELESAI` → `SELESAI_BAST` (tidak dihitung terlambat meski tanggal lewat).
4. **Email STNK Eksklusif PIC BMN:**
   - Login sebagai user dummy `staff@test.local`, jalankan `bmn_sendStnkEmailAlerts()` dengan 1 kendaraan H-5 pajak → email hanya dikirim ke alamat di `STNK_PIC_EMAILS` (Pak Marwan & Pak Pancar), **tidak** ke `staff@test.local`.
   - Jalankan kedua kali di hari yang sama tanpa `forceSend` → tidak mengirim email duplikat.
5. **Audit UI (`lint_ui.js` & Playwright):**
   - Lolos semua gerbang `lint_ui.js` (kontrol `40/32/26px`, tanpa emoji, tanpa style terlarang) dan bebas horizontal overflow di desktop (`1440px`) & mobile (`390px`).

### Definition of Done (DoD)
- Pak Hamzah / Pak Nanang / Pak Oji dapat mengimpor data kontrak berjalan, memperbarui progres hingga BAST + unggah bukti BAST, dan memantau keterlambatan langsung di aplikasi.
- Pak Marwan & Pak Pancar menerima email peringatan STNK (dan bukan user login/dummy).
- `Radar POA` menampilkan progres kontrak terbaru saat sinkronisasi.

---

## 10. Risiko, Pitfall Google Apps Script, & Strategi Rollback

| Risiko / Pitfall | Mitigasi Teknis |
|---|---|
| **Urutan Load Abjad GAS (`data/` → `services/` → `utils/`)** | **Dilarang keras** membaca `SHEET_TU`, `PROP_KEY`, atau `DIVISI_ID` di top-level file `services/*.js`. Semua referensi konstanta wajib berada di dalam badan fungsi. |
| **Batas Kuota Harian `MailApp`** | Akun Google Workspace/Gmail memiliki batas kuota email harian (100/hari untuk Gmail gratis, 1.500/hari untuk Workspace). Gunakan **1 email digest harian** berisi tabel semua kendaraan yang jatuh tempo, bukan 1 email per kendaraan. |
| **Performa Batch Import pada Spreadsheet Besar** | Wajib gunakan `sheet.getRange(startRow, 1, rows.length, cols.length).setValues(rows)` dalam 1 panggilan API, hindari `sheet.appendRow()` berulang. |
| **Format Tanggal Excel (Serial Number) dari SheetJS** | Saat parsing Excel Pak Hamzah di client-side, tangani baik `Date` object, string `DD/MM/YYYY`, maupun Excel serial number (`XLSX.SSF.parse_date_code`) lalu konversi ke ISO `yyyy-mm-dd` sebelum dikirim ke backend. |
| **Strategi Rollback** | Kolom baru pada `TX_Paket_Progres` ditempatkan di ujung kanan (kolom 20–31) sehingga pembaca kode lama tetap berjalan. Jika cron email STNK bermasalah, cukup ubah `STNK_EMAIL_ENABLED = 'false'` di Admin Panel tanpa redeploy. |
