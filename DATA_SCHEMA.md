# DATA_SCHEMA.md — Skema Basis Data Relasional: PATRA
**Pengelolaan Anggaran dan Persuratan Tata Usaha**  
*Subbag Tata Usaha — Direktorat Pemantauan dan Operasi Armada (Dit. POA)*  
*Database Satelit:* `RadarPOA_PATRA_DB` | *Database Master:* `RadarPOA_Master_DB`

---

## 1. Konvensi Kolom Standar Relasional (Relational Audit Columns)

Setiap tabel transaksi (`TX_*`) pada basis data PATRA secara wajib mewarisi 10 kolom standar audit berikut pada posisi kolom terdepan:

| # | Nama Kolom | Tipe Data | Format / Nilai | Nullable | Deskripsi & Aturan Bisnis |
|---|---|---|---|:---:|---|
| 1 | `RowID` | Text (PK) | `TU-YYYY-XXXXX`<br>`BMN-UUID`<br>`HPS-YYYY-XXXX` | Tidak | Primary key unik immutable untuk setiap baris transaksi. |
| 2 | `DivisiID` | Text (FK) | `DIV-TU` | Tidak | Mengidentifikasi kepemilikan data (selalu `DIV-TU` untuk PATRA). |
| 3 | `Periode` | Text | `YYYY-MM-WW` atau `YYYY-MM` | Tidak | Penanda periode pelaporan mingguan atau bulanan. |
| 4 | `SubmittedBy` | Text (FK) | `UserID` (Ref: `Users`) | Tidak | Identitas akun staf/pejabat pembuat data. |
| 5 | `Timestamp` | DateTime | `YYYY-MM-DDTHH:mm:ssZ` | Tidak | Waktu persis penulisan data ke spreadsheet. |
| 6 | `Status` | Enum | `ACTIVE`<br>`SUPERSEDED`<br>`VOID` | Tidak | Status daur hidup baris data dalam model non-destruktif. |
| 7 | `SupersedesRowID`| Text (FK) | `RowID` (Self) | Ya | Berisi `RowID` lama jika baris ini merupakan revisi pengganti. |
| 8 | `VoidReason` | Text | Teks Bebas | Ya | Alasan resmi pembatalan entri (wajib diisi jika `Status = 'VOID'`). |
| 9 | `VoidedBy` | Text (FK) | `UserID` (Ref: `Users`) | Ya | Akun pejabat (Kadiv/Direktur) yang menganulir data. |
| 10| `VoidedAt` | DateTime | `YYYY-MM-DDTHH:mm:ssZ` | Ya | Waktu pencatatan pembatalan data. |

---

## 2. Tabel Transaksi Satelit `RadarPOA_PATRA_DB`

### 2.1 `TX_TataUsaha` — Realisasi Anggaran (SP2D & Akrual)
Mencatat pelaporan mingguan serapan DIPA Subbag Tata Usaha berbasis matriks 2x2.

| # | Nama Kolom | Tipe Data | Nullable | Contoh Nilai | Aturan Bisnis & Validasi |
|---|---|---|:---:|---|---|
| 1-10 | *(Kolom Standar)* | — | — | — | `RowID` format `TU-YYYY-XXXXX`. |
| 11 | `PaguReguler` | Number (IDR) | Tidak | `15000000000` | Pagu tahunan DIPA Induk reguler. Wajib $\ge 0$. |
| 12 | `PaguABT` | Number (IDR) | Tidak | `2500000000` | Pagu Anggaran Belanja Tambahan. Wajib $\ge 0$. |
| 13 | `RealisasiSP2D_Minggu` | Number (IDR) | Tidak | `350000000` | Konsolidasi kas cair SP2D minggu ini (`Reguler + ABT`). |
| 14 | `RealisasiAkrual_Minggu`| Number (IDR) | Tidak | `420000000` | Konsolidasi capaian fisik minggu ini (`Reguler + ABT`). |
| 15 | `RealisasiSP2D_Reguler_Minggu` | Number (IDR) | Tidak | `300000000` | Kas cair SP2D bersumber dari Pagu Reguler minggu ini. |
| 16 | `RealisasiSP2D_ABT_Minggu` | Number (IDR) | Tidak | `50000000` | Kas cair SP2D bersumber dari Pagu ABT minggu ini. |
| 17 | `RealisasiAkrual_Reguler_Minggu`| Number (IDR) | Tidak | `380000000` | Komitmen fisik bersumber dari Pagu Reguler minggu ini. |
| 18 | `RealisasiAkrual_ABT_Minggu` | Number (IDR) | Tidak | `40000000` | Komitmen fisik bersumber dari Pagu ABT minggu ini. |
| 19 | `CatatanRevisiPagu` | Text | Ya | `Revisi DIPA Ke-2 Hal III` | Wajib diisi jika nilai `PaguReguler` atau `PaguABT` berbeda dari laporan sebelumnya. |

---

### 2.2 `TX_Paket_Progres` — Monitoring Siklus Pengadaan Paket
Merekam kemajuan fisik dan keuangan paket pengadaan barang/jasa lintas divisi.

| # | Nama Kolom | Tipe Data | Nullable | Contoh Nilai | Aturan Bisnis & Validasi |
|---|---|---|:---:|---|---|
| 1-10 | *(Kolom Standar)* | — | — | — | `RowID` format `PKT-YYYY-XXXXX`. |
| 11 | `PaketID` | Text (FK) | Tidak | `PKT-2026-001` | Mengacu pada `Master_Paket.PaketID`. |
| 12 | `TahapPekerjaan` | Enum | Tidak | `PELAKSANAAN` | Nilai: `PERSIAPAN`, `PEMILIHAN`, `KONTRAK`, `PELAKSANAAN`, `BAST`, `SELESAI`. |
| 13 | `NilaiKontrak` | Number (IDR) | Ya | `850000000` | Nominal perjanjian kontrak. Wajib jika tahap $\ge$ `KONTRAK`. |
| 14 | `RekananPenyedia` | Text | Ya | `PT Bahari Nusantara` | Nama vendor resmi. Wajib jika tahap $\ge$ `KONTRAK`. |
| 15 | `NomorKontrak` | Text | Ya | `SPK/01/TU/III/2026` | Nomor kontrak dinas. Wajib jika tahap $\ge$ `KONTRAK`. |
| 16 | `ProgresFisikPct` | Number (%) | Tidak | `75.5` | Persentase capaian pekerjaan riil di lapangan (`0.0` s.d. `100.0`). |
| 17 | `RealisasiKeuangan` | Number (IDR) | Tidak | `637500000` | Kas negara yang telah dibayarkan kepada rekanan. |
| 18 | `KendalaKeterangan` | Text | Ya | `Menunggu suplai material` | Catatan kendala teknis atau deviasi kurva S. |
| 19 | `EvidenceUrl` | Text (URL) | Ya | `https://drive.google.com/...`| Tautan berkas kontrak atau dokumentasi fisik di Google Drive. |

---

### 2.3 `TX_TU_Pegawai` — Snapshot Headcount Kepegawaian
Mencatat struktur sumber daya manusia aparatur di Subbag Tata Usaha.

| # | Nama Kolom | Tipe Data | Nullable | Contoh Nilai | Aturan Bisnis & Validasi |
|---|---|---|:---:|---|---|
| 1-10 | *(Kolom Standar)* | — | — | — | `RowID` format `PEG-YYYY-XXXXX`. |
| 11 | `Kategori` | Enum | Tidak | `P3K_PARUH_WAKTU` | Nilai: `PNS`, `P3K`, `P3K_PARUH_WAKTU`, `PJLP`, `MAGANG`. |
| 12 | `Jumlah` | Integer | Tidak | `14` | Jumlah personil aparatur aktif pada kategori terkait ($\ge 0$). |
| 13 | `Keterangan` | Text | Ya | `2 orang mutasi ke Pangkalan Batam` | Catatan dinamika rotasi, promosi, mutasi, atau pensiun. |

---

### 2.3.1 `Master_Pegawai_POA` — Direktori Personel & Awak Kapal Pengawas
Menyimpan data master profil seluruh personel aktif Direktorat Pengawasan Operasional Armada (Dit. POA) dan seluruh Awak Kapal Pengawas di armada PSDKP (tersinkronisasi dua arah dengan `RadarPOA_Nakhoda_DB`).

| # | Nama Kolom | Tipe Data | Format Sheet | Nullable | Contoh Nilai | Aturan Bisnis & Validasi |
|---|---|---|---|:---:|---|---|
| 1 | `PegawaiID` | Text (PK) | Plain Text (`CENTER`) | Tidak | `PEG-0042` | Format unik `PEG-XXXX` 4 digit urut. |
| 2 | `NIP` | Text | Plain Text `@` (`CENTER`) | Kondisional | `198504122010121002` | **Wajib 18 digit angka** untuk `PNS`, `P3K`, `P3K_PARUH_WAKTU`. **Opsional/Kosong** untuk `PJLP` & `MAGANG`. |
| 3 | `Nama` | Text | Text (`LEFT`) | Tidak | `SLAMET RIYADI` | **Wajib HURUF BESAR (`A-Z` & spasi tunggal saja)**, tanpa gelar, tanda petik (`'`), titik, koma, atau angka (`sanitizeNamaPersonel`). |
| 4 | `UnitKerja` | Text | Text (`LEFT`) | Tidak | `Dit. POA — KP. Orca 01` | Unit kerja asal / lokasi penugasan *human-readable* (mis. `"AKP Pusat Diperbantukan di KP. Hiu 01 — Pangkalan PSDKP Jakarta"`). |
| 5 | `LingkupData` | Enum | Text (`CENTER`) | Tidak | `AWAK_KAPAL_ARMADA` | `DIT_POA` (Kantor Pusat), `AWAK_KAPAL_ARMADA`, atau `EKSPANSI`. |
| 6 | `KelompokJabatan` | Text | Text (`LEFT`) | Tidak | `Nahkoda` | Termasuk jabatan awak kapal `Juru Masak (Koki)` & `Juru Minyak (Oiler)` bagi PJLP/P3K. |
| 7 | `JabatanLengkap` | Text | Text (`LEFT`) | Ya | `Nakhoda Kapal Kelas II` | Nomenklatur jabatan formal TU (dapat di-generate otomatis atau dilengkapi TU bila ada disparitas kiriman Nakhoda). |
| 8 | `TingkatKelas` | Enum | Text (`CENTER`) | Tidak | `KELAS II` | `KELAS I` s.d `KELAS IV`, `AHLI_MADYA`, `AHLI_MUDA`, `TERAMPIL`, `NON_KELAS`. |
| 9 | `KategoriRumpun` | Enum | Text (`CENTER`) | Tidak | `AWAK_DEK` | `AWAK_DEK`, `AWAK_MESIN`, `PENUNJANG`, `PENGAWAS`, `MANAJEMEN`. |
| 10 | `StatusKepegawaian`| Enum | Text (`CENTER`) | Tidak | `PNS` | `PNS`, `P3K`, `P3K_PARUH_WAKTU`, `PJLP`, `MAGANG`. |
| 11 | `StatusAktif` | Enum | Text (`CENTER`) | Tidak | `AKTIF` | `AKTIF`, `CUTI`, `TUGAS_BELAJAR`, `MUTASI_KELUAR`, `PENSIUN`, `NONAKTIF`. |
| 12 | `SubJenisSDM` | Text | Text (`CENTER`) | Ya | `PJLP_KAPAL` | Sub-klasifikasi SDM (opsional). |
| 13 | `NomorIdentitas` | Text | Plain Text `@` (`CENTER`) | Ya | `3171010101900001` | NIK 16 digit atau NRP — **Opsional (*diisi bila ada*)**. |
| 14 | `InstitusiAsal` | Text | Text (`LEFT`) | Ya | `Poltek KP Sidoarjo` | Khusus Magang / penugasan instansi asal. |
| 15 | `TanggalMulai` | Date | `yyyy-mm-dd` (`CENTER`) | Ya | `2024-01-15` | Tanggal mulai penempatan/kontrak (wajib pilih kalender). |
| 16 | `TanggalSelesai` | Date | `yyyy-mm-dd` (`CENTER`) | Ya | `2026-12-31` | Tanggal berakhir masa kontrak/magang (wajib pilih kalender). |
| 17 | `MentorPembimbing` | Text | Text (`LEFT`) | Ya | `BUDI SANTOSO` | Pembimbing (khusus Magang). |
| 18 | `CatatanTambahan` | Text | Wrap Text (`LEFT`) | Ya | `Penempatan SK Pusat di KP. Hiu 01` | Narasi keterangan formal *human-readable*. |
| 19 | `DokumenSK_URL` | Text (URL) | Text (`LEFT`) | Ya | `https://drive.google.com/...` | URL berkas SK Penempatan / Surat Tugas (**Opsional — diisi bila ada**). |
| 20 | `DokumenSK_EvidenceID`| Text | Plain Text (`CENTER`) | Ya | `1A2b3C...` | ID File Google Drive SK Penempatan (**Opsional**). |
| 21 | `StatusPenempatan` | Enum | Text (`CENTER`) | Ya | `PUSAT_POA` | `PUSAT_POA` (Organik Dit. POA) atau `DIPERBANTUKAN_UPT` (AKP Pusat diperbantukan di UPT berdasar ST/SK). |
| 22 | `KapalPenempatan` | Text | Text (`LEFT`) | Ya | `KP. HIU 01` | Nama/ID kapal tempat bertugas saat ini (tersinkron otomatis dari NAKHODA). |
| 23 | `UkuranBaju` | Enum | Text (`CENTER`) | Ya | `L` | Opsional: `S`, `M`, `L`, `XL`, `XXL`, `XXXL`. |
| 24 | `UkuranSepatu` | Text | Plain Text `@` (`CENTER`) | Ya | `42` | Opsional: `37` s.d. `46`. |
| 25 | `SumberSinkronisasi`| Enum | Text (`CENTER`) | Ya | `PUSH_NAKHODA` | `MANUAL_TU` atau `PUSH_NAKHODA`. |
| 26 | `StatusKelengkapanTU`| Enum | Text (`CENTER`) | Ya | `DISPARITAS_NAKHODA` | `LENGKAP` atau `DISPARITAS_NAKHODA` (memicu banner notifikasi di PATRA agar TU melengkapi nomenklatur/atribut TU). |
| 27 | `CatatanDisparitas`| Text | Wrap Text (`LEFT`) | Ya | `Kiriman Nakhoda: Kelompok Jabatan [Juru Mudi - KELAS II] belum dilengkapi Jabatan Lengkap TU` | Rincian disparitas yang perlu ditindaklanjuti operator TU. |
| 28 | `UpdatedAt` | DateTime | `yyyy-mm-dd hh:mm:ss` (`CENTER`) | Tidak | `2026-11-17 09:00:00` | Timestamp pembaruan data terakhir. |
| 29 | `UpdatedBy` | Text | Text (`LEFT`) | Tidak | `USR-STAF-TU-001` | User atau sistem yang melakukan perubahan. |

*(Catatan: Input `Pangkat / Golongan Ruang` dihapus dari form PATRA karena dinamis mengikuti E-Pegawai pusat.)*

---

### 2.3.2 `Master_Standar_Pelatihan` — Kurikulum Standar Kompetensi Jabatan (SKJ)
Katalog resmi standar pelatihan, sertifikasi kepelautan (STCW-F), kompetensi teknis, fungsional, dan manajerial untuk 38 kelompok jabatan di lingkungan Dit. POA dan Pengawasan SDKP.

| # | Nama Kolom | Tipe Data | Nullable | Contoh Nilai | Aturan Bisnis & Validasi |
|---|---|---|:---:|---|---|
| 1 | `KodePelatihan` | Text (PK) | Tidak | `TRN-NKH-01` | Format unik `TRN-[KODE_JABATAN]-[NOMOR]`. |
| 2 | `KelompokJabatan` | Text | Tidak | `Nahkoda` | Rumpun jabatan pemilik kurikulum (38 kelompok). |
| 3 | `TingkatKelas` | Enum | Tidak | `ALL` | `ALL`, `KELAS_I`, `KELAS_II`, `AHLI_MUDA`, dll. |
| 4 | `Kategori` | Enum | Tidak | `SERTIFIKASI_LAUT` | `SERTIFIKASI_LAUT`, `TEKNIS`, `FUNGSIONAL`, `MANAJERIAL`. |
| 5 | `NamaPelatihan` | Text | Tidak | `Sertifikat ANKAPIN Tingkat I / II` | Nama resmi pelatihan/sertifikat yang dipersyaratkan. |
| 6 | `Wajib` | Boolean | Tidak | `true` | `true` jika mutlak dipersyaratkan untuk kelayakan jabatan. |
| 7 | `Urutan` | Integer | Tidak | `1` | Urutan penomoran tampil di checklist UI. |

---

### 2.3.3 `TX_TU_Pelatihan_Pegawai` — Register Kelulusan & Bukti Fisik Sertifikat
Mencatat pemenuhan sertifikat pelatihan tiap pegawai, dilengkapi nomor sertifikat, tahun, masa kedaluwarsa, dan tautan dokumen bukti fisik di Google Drive.

| # | Nama Kolom | Tipe Data | Nullable | Contoh Nilai | Aturan Bisnis & Validasi |
|---|---|---|:---:|---|---|
| 1 | `RecordID` | Text (PK) | Tidak | `CERT-20261103-120015-842` | Format unik `CERT-YYYYMMDD-HHMMSS-XXX`. |
| 2 | `PegawaiID` | Text (FK) | Tidak | `PEG-0042` | Ref: `Master_Pegawai_POA.PegawaiID`. |
| 3 | `NIP` | Text | Tidak | `198504122010121002` | NIP personel pemilik sertifikat. |
| 4 | `KodePelatihan` | Text (FK) | Tidak | `TRN-NKH-01` | Ref: `Master_Standar_Pelatihan.KodePelatihan`. |
| 5 | `NamaPelatihan` | Text | Tidak | `Sertifikat ANKAPIN Tingkat I` | Nama pelatihan / sertifikat yang ditempuh. |
| 6 | `StatusKelulusan`| Enum | Tidak | `SUDAH_LULUS` | `SUDAH_LULUS`, `BELUM`, `PERLU_PEMBARUAN`. |
| 7 | `NomorSertifikat`| Text | Ya | `62.01.2023.001928` | Nomor registrasi seri sertifikat / STTPP. |
| 8 | `TahunPelatihan` | Integer | Ya | `2023` | Tahun kelulusan diklat ($\ge 1980$). |
| 9 | `BerlakuSampai` | Date | Ya | `2028-05-14` | Tanggal kedaluwarsa (khusus sertifikat laut berkala 5 tahun). |
| 10 | `FileEvidenceID` | Text | Ya | `1A2B3C4D5E...` | Google Drive File ID bukti fisik dokumen/foto. |
| 11 | `FileEvidenceURL`| Text | Ya | `https://drive.google.com/...` | Link lihat/preview file bukti di Google Drive. |
| 12 | `UpdatedAt` | DateTime | Tidak | `2026-11-03T12:00:00Z` | Timestamp waktu rekam / pembaruan. |
| 13 | `UpdatedBy` | Text | Tidak | `admin@kkp.go.id` | User pencatat/pengunggah dokumen. |

---

### 2.4 `TX_BMN_Aset` — Register Inventaris Fisik Granular (Anti-Jebret)
Tabel induk seluruh aset fisik individual BMN. Setiap baris mewakili 1 unit fisik nyata (1 item = 1 baris).

| # | Nama Kolom | Tipe Data | Nullable | Contoh Nilai | Aturan Bisnis & Validasi |
|---|---|---|:---:|---|---|
| 1-10 | *(Kolom Standar)* | — | — | — | `RowID` format `BMN-` + UUID 14 karakter. |
| 11 | `AsetID` | Text (UUID) | Tidak | `BMN-A1B2C3D4E5F6` | ID fisik permanen dan stabil dari inventaris. |
| 12 | `KodeBarang` | Text | Tidak | `3050104001` | Kode katalog 10 digit resmi Kementerian Keuangan. |
| 13 | `NUP` | Text / Int | Tidak | `1` | Nomor Urut Pendaftaran fisik unik per KodeBarang. |
| 14 | `NamaBarang` | Text | Tidak | `Laptop HP EliteBook G8`| Deskripsi nama resmi aset inventaris. |
| 15 | `MerekTipe` | Text | Ya | `Core i7 16GB SSD 512GB`| Spesifikasi detail pabrikan/tipe. |
| 16 | `KategoriPencatatan` | Enum | Tidak | `BUKU` | `BUKU` (Intrakomptabel $\ge$ kapitalisasi) vs `REGULER` (Ekstrakomptabel). |
| 17 | `KodeKategori` | Text (FK) | Tidak | `KAT-TIK` | Ref: `Master_BMN_Kategori.KodeKategori`. |
| 18 | `TanggalPerolehan` | Date | Tidak | `2023-05-14` | Tanggal pembelian / perolehan BAST pertama kali. |
| 19 | `NilaiPerolehan` | Number (IDR) | Tidak | `22500000` | Nilai beli kotor saat pengadaan awal. Wajib $\ge 0$. |
| 20 | `NilaiBuku` | Number (IDR) | Tidak | `13500000` | Nilai buku akuntansi terkini setelah penyusutan SAKTI. |
| 21 | `Kondisi` | Enum | Tidak | `BAIK` | Status fisik: `BAIK`, `RUSAK_RINGAN`, `RUSAK_BERAT`. |
| 22 | `LokasiID` | Text (FK) | Tidak | `UPT-JKT` | Ref: `Master_Lokasi_UPT.LokasiID` (UPT penanggung jawab). |
| 23 | `LokasiDetailRuangan`| Text | Ya | `Ruang Server Lantai 3` | Spesifikasi ruangan, anjungan kapal, atau gedung penempatan. |
| 24 | `Latitude` | Number | Ya | `-6.175392` | Lintang koordinat penempatan geotagging (-90 s.d. 90). |
| 25 | `Longitude` | Number | Ya | `106.827153` | Bujur koordinat penempatan geotagging (-180 s.d. 180). |
| 26 | `SumberLokasi` | Enum | Tidak | `EXIF_GPS` | Asal koordinat: `EXIF_GPS`, `GPS_PENGUNGGAH`, `PROFIL_PENGUNGGAH`, `MANUAL`, `IMPOR_SAKTI`. |
| 27 | `JarakKeUPT_Km` | Number | Ya | `4.25` | Jarak dalam kilometer ke UPT terdekat hasil kalkulasi Haversine. |
| 28 | `TanggalVerifikasi` | Date | Ya | `2026-10-20` | Tanggal verifikasi fisik lapangan terakhir oleh tim BMN. |
| 29 | `FotoEvidenceID` | Text | Ya | `EV-F1E2D3C4B5A6` | Ref: `TX_Evidence.EvidenceID` (file foto fisik aset). |
| 30 | `StatusAset` | Enum | Tidak | `AKTIF` | Daur hidup aset: `AKTIF`, `DALAM_PENGHAPUSAN`, `DIHAPUS`. |
| 31 | `PenghapusanID` | Text (FK) | Ya | `HPS-2026-0004` | Ref: `TX_BMN_Penghapusan.PenghapusanID` jika sedang diajukan hapus. |
| 32 | `KapalID` | Text | Ya | `KP-HIU-01` | Diisi jika inventaris melekat pada kapal pengawas armada. |
| 33 | `ImportBatchID` | Text | Ya | `BATCH-20261026-01` | Penanda batch impor jika bersumber dari Smart Bulk Import SAKTI. |
| 34 | `Keterangan` | Text | Ya | `Unit operasional staf anggaran` | Catatan tambahan kondisi fisik atau riwayat perbaikan. |
| 35 | `KodeAkunNeraca` | Text | Ya | `132111` | Kode akun neraca 6-digit SAKTI (mis. 132111 Peralatan & Mesin). |
| 36 | `NoPolisi` | Text | Ya | `B 1042 PQA` | Nomor plat polisi (khusus aset armada kendaraan dinas). |
| 37 | `TglPajakTahunan` | Date | Ya | `2026-11-20` | Tanggal jatuh tempo perpanjangan PKB / pajak tahunan. |
| 38 | `TglStnkLimaTahunan` | Date | Ya | `2029-11-20` | Tanggal jatuh tempo perpanjangan STNK 5 tahunan (pergantian plat nomor). |
| 39 | `FotoStnkEvidenceID`| Text | Ya | `EV-S1T2N3K4` | Ref: `TX_Evidence.EvidenceID` (lampiran scan/foto berkas STNK). |
| 40 | `NoDokumenSumber` | Text | Ya | `SK/2026/09/POA` | Nomor SK pengadaan, kontrak, atau BAST sumber pencatatan awal. |
| 41 | `StnkVerified` | Enum | Tidak | `YA` | Verifikasi visual integritas dokumen STNK (`YA`, `TIDAK`). |
| 42 | `JenisKendaraan` | Enum | Ya | `RODA_4` | Klasifikasi kendaraan bermotor dinas: `RODA_4`, `RODA_2`. |
| 43 | `PemegangPegawaiID` | Text (FK) | Ya | `PEG-0012` | Opsional FK ke `Master_Pegawai_POA` pemegang kendaraan. |
| 44 | `PemegangNama` | Text | Ya | `BUDI SANTOSO` | Nama lengkap pemegang / penanggung jawab kendaraan dinas. |
| 45 | `PemegangJabatan` | Text | Ya | `Pengemudi / Staf TU` | Jabatan atau unit kerja pemegang kendaraan. |
| 46 | `PemegangNoHP` | Text | Ya | `081234567890` | Nomor HP/WA pemegang untuk koordinasi pajak/STNK. |
| 47 | `NomorRangka` | Text | Ya | `MHFJW8EM...` | Nomor rangka / VIN kendaraan sesuai STNK. |
| 48 | `NomorMesin` | Text | Ya | `2NRFE12345` | Nomor mesin kendaraan sesuai STNK. |
| 49 | `TahunPembuatan` | Integer | Ya | `2022` | Tahun perakitan/pembuatan kendaraan. |
| 50 | `NomorBPKB` | Text | Ya | `P-01234567` | Nomor BPKB atau arsip kepemilikan kendaraan. |
| 51 | `WarnaKendaraan` | Text | Ya | `Hitam Metalik · 1500cc` | Warna, isi silinder, atau jenis BBM kendaraan sesuai STNK. |

---

### 2.5 `TX_BMN_Rekap_Sakti` — Buku Daftar Barang 11 Kolom SAKTI Kemenkeu
Mencatat agregasi saldo dan mutasi buku daftar barang SAKTI (Intrakomptabel $\ge$ Rp 2 Jt, Ekstrakomptabel $<$ Rp 2 Jt, dan komputasi Gabungan).

| # | Nama Kolom | Tipe Data | Nullable | Contoh Nilai | Aturan Bisnis & Validasi |
|---|---|---|:---:|---|---|
| 1 | `RekapID` | Text (PK) | Tidak | `SAKTI-INTRA-3050104001` | ID unik gabungan jenis dan kode barang. |
| 2 | `PeriodeLaporan` | Text | Tidak | `2026-09-30` | Tanggal cut-off periode laporan SAKTI (mis. Semester / Triwulan). |
| 3 | `JenisLaporan` | Enum | Tidak | `INTRA` | Kategori kapitalisasi: `INTRA`, `EKSTRA`, `GABUNGAN`. |
| 4 | `KodeAkun` | Text | Tidak | `132111` | Kode akun neraca 6 digit Kemenkeu. |
| 5 | `UraianAkun` | Text | Tidak | `Peralatan dan Mesin` | Nama akun neraca induk. |
| 6 | `KodeBarang` | Text | Tidak | `3050104001` | Kode katalog 10 digit barang BMN. |
| 7 | `UraianBarang` | Text | Tidak | `Laptop / Notebook` | Deskripsi jenis kelompok barang. |
| 8 | `Satuan` | Text | Tidak | `Unit` | Satuan pengukuran fisik (Unit, Buah, Set, dsb). |
| 9 | `KuantitasAwal` | Number | Tidak | `14` | Jumlah unit fisik saldo awal periode. |
| 10 | `NilaiAwal` | Number (IDR) | Tidak | `210000000` | Nilai perolehan saldo awal (Rp). |
| 11 | `KuantitasTambah` | Number | Tidak | `2` | Mutasi bertambah unit periode berjalan. |
| 12 | `NilaiTambah` | Number (IDR) | Tidak | `30000000` | Nilai mutasi bertambah (Rp) dari pembelian/hibah. |
| 13 | `KuantitasKurang` | Number | Tidak | `1` | Mutasi berkurang unit periode berjalan (penghapusan/transfer). |
| 14 | `NilaiKurang` | Number (IDR) | Tidak | `15000000` | Nilai mutasi berkurang (Rp). |
| 15 | `KuantitasAkhir` | Number | Tidak | `15` | Saldo akhir unit fisik ($= Awal + Tambah - Kurang$). |
| 16 | `NilaiAkhir` | Number (IDR) | Tidak | `225000000` | Saldo akhir nilai pembukuan ($= Awal + Tambah - Kurang$). |
| 17 | `SumberDokumen` | Text | Ya | `Laporan_Barang_Intrakomptabel_September_2026.pdf` | Nama file PDF hasil cetak SAKTI sumber sinkronisasi. |
| 18 | `UpdatedAt` | DateTime | Tidak | `2026-11-10T10:00:00Z` | Timestamp terakhir sinkronisasi PDF SAKTI. |

---

### 2.6 `TX_BMN_Neraca` — Posisi Akun BMN di Neraca SAKTI
Mencatat 14 akun posisi neraca BMN Dit. POA (Aset Tetap Bruto, Akumulasi Penyusutan, Persediaan, Aset Tak Berwujud).

| # | Nama Kolom | Tipe Data | Nullable | Contoh Nilai | Aturan Bisnis & Validasi |
|---|---|---|:---:|---|---|
| 1 | `NeracaID` | Text (PK) | Tidak | `NRC-132111` | ID akun neraca (`NRC-` + KodeAkun). |
| 2 | `KodeAkun` | Text | Tidak | `132111` | Kode akun neraca 6 digit resmi Kemenkeu. |
| 3 | `UraianAkun` | Text | Tidak | `Peralatan dan Mesin` | Nama akun neraca standar akuntansi pemerintah. |
| 4 | `JumlahNilai` | Number (IDR) | Tidak | `3827419840` | Jumlah saldo nilai pembukuan neraca (Rp). |
| 5 | `KategoriNeraca` | Enum | Tidak | `ASET_TETAP` | Klasifikasi: `ASET_TETAP`, `AKUMULASI_PENYUSUTAN`, `PERSEDIAAN`, `ASET_TAK_BERWUJUD`, `ASET_NON_OPERASIONAL`. |
| 6 | `PeriodeLaporan` | Text | Tidak | `2026-09-30` | Tanggal posisi neraca SAKTI. |
| 7 | `SumberDokumen` | Text | Ya | `Laporan_Posisi_BMN_di_Neraca_September_2026.pdf` | Nama file PDF laporan neraca SAKTI. |
| 8 | `UpdatedAt` | DateTime | Tidak | `2026-11-10T10:00:00Z` | Waktu rekam sinkronisasi PDF. |

---

### 2.5 `TX_BMN_Penghapusan` — Berkas Usulan Penghapusan Kemenkeu
Mencatat berkas usulan legal penghapusan/pemusnahan BMN menuju DJKN/KPKNL Kemenkeu.

| # | Nama Kolom | Tipe Data | Nullable | Contoh Nilai | Aturan Bisnis & Validasi |
|---|---|---|:---:|---|---|
| 1-10 | *(Kolom Standar)* | — | — | — | `RowID` format `HPS-YYYY-XXXXX`. |
| 11 | `PenghapusanID` | Text (PK) | Tidak | `HPS-2026-0004` | Nomor registrasi berkas usulan penghapusan. |
| 12 | `Tahap` | Enum | Tidak | `DRAFT_USULAN` | State machine: `DRAFT_USULAN`, `SURAT_USULAN`, `PERSETUJUAN_KEMENKEU`, `SK_PENGHAPUSAN`, `BAST_SELESAI`, `DITOLAK`, `VOID`. |
| 13 | `AlasanPenghapusan` | Enum | Tidak | `RUSAK_BERAT` | Kategori: `RUSAK_BERAT`, `KADALUWARSA`, `HILANG`, `HIBAH`, `PENJUALAN_LELANG`. |
| 14 | `KeteranganAlasan` | Text | Tidak | `Biaya perbaikan melebihi nilai perolehan (tidak ekonomis)` | Pertimbangan hukum/teknis penghapusan. |
| 15 | `NomorSuratUsulan` | Text | Ya | `B.145/DJPSDKP/TU/2026` | Nomor surat pengantar Satker ke Pengelola Barang. |
| 16 | `TanggalSuratUsulan`| Date | Ya | `2026-10-15` | Tanggal surat usulan Satker. |
| 17 | `EvidenceSuratUsulan`| Text (URL) | Ya | `https://drive.google.com/...`| Link PDF scan surat usulan bertandatangan di Drive. |
| 18 | `NomorSuratPersetujuan`| Text | Ya | `S-234/MK.6/WKN.07/2026`| Nomor surat persetujuan dari KPKNL / DJKN Kemenkeu. |
| 19 | `TanggalSuratPersetujuan`| Date | Ya | `2026-11-02` | Tanggal persetujuan resmi dari Kemenkeu. |
| 20 | `InstansiKemenkeu` | Text | Ya | `KPKNL Jakarta I` | Nama kantor vertikal Kemenkeu yang menerbitkan izin. |
| 21 | `EvidenceSuratPersetujuan`| Text (URL)| Ya | `https://drive.google.com/...`| Link PDF surat izin persetujuan Kemenkeu di Drive. |
| 22 | `NomorSK` | Text | Ya | `KEP.45/PSDKP/2026` | Nomor Keputusan Penghapusan oleh Pengguna Barang KKP. |
| 23 | `TanggalSK` | Date | Ya | `2026-11-10` | Tanggal penetapan Keputusan Penghapusan KKP. |
| 24 | `EvidenceSK` | Text (URL) | Ya | `https://drive.google.com/...`| Link PDF dokumen SK Penghapusan resmi di Drive. |
| 25 | `EvidenceBAST` | Text (URL) | Ya | `https://drive.google.com/...`| Link PDF Berita Acara Pemusnahan / Risalah Lelang KPKNL. |
| 26 | `TotalUnit` | Integer | Tidak | `24` | Total unit aset yang dimasukkan ke dalam berkas usulan. |
| 27 | `TotalNilaiPerolehan`| Number (IDR)| Tidak | `340000000` | Akumulasi nilai perolehan kotor dari seluruh aset dalam berkas. |
| 28 | `TotalNilaiBuku` | Number (IDR)| Tidak | `0` | Akumulasi nilai buku terkini dari seluruh aset dalam berkas. |

---

### 2.6 `TX_BMN_Penghapusan_Detail` — Rincian Aset dalam Berkas Penghapusan
Tabel relasi many-to-many (junction table) antara berkas penghapusan dan aset individual.

| # | Nama Kolom | Tipe Data | Nullable | Contoh Nilai | Aturan Bisnis & Validasi |
|---|---|---|:---:|---|---|
| 1-10 | *(Kolom Standar)* | — | — | — | `RowID` format `HPD-YYYY-XXXXX`. |
| 11 | `ParentRowID` | Text (FK) | Tidak | `HPS-2026-0004` | Mengacu pada `TX_BMN_Penghapusan.RowID`. |
| 12 | `PenghapusanID` | Text (FK) | Tidak | `HPS-2026-0004` | Nomor berkas usulan penghapusan. |
| 13 | `AsetID` | Text (FK) | Tidak | `BMN-A1B2C3D4E5F6` | Mengacu pada `TX_BMN_Aset.AsetID`. |
| 14 | `KondisiSaatUsul` | Enum | Tidak | `RUSAK_BERAT` | Rekaman kondisi aset pada saat berkas usulan dibuat. |
| 15 | `NilaiBukuSaatUsul`| Number (IDR)| Tidak | `0` | Rekaman nilai buku pada saat usulan diajukan. |

---

### 2.7 `TX_Evidence` — Metadata Lampiran Berkas Google Drive
Menyimpan riwayat dan indexing berkas evidence yang diunggah ke Google Drive `POA_Evidence_PATRA`.

| # | Nama Kolom | Tipe Data | Nullable | Contoh Nilai | Aturan Bisnis & Validasi |
|---|---|---|:---:|---|---|
| 1 | `EvidenceID` | Text (PK) | Tidak | `EV-A1B2C3D4E5F6` | ID unik lampiran dokumen/foto. |
| 2 | `RefSheet` | Text | Tidak | `TX_BMN_Aset` | Nama sheet tujuan relasi bukti. |
| 3 | `RefRowID` | Text | Tidak | `BMN-A1B2C3D4E5F6` | `RowID` atau `AsetID` baris tujuan. |
| 4 | `DriveFileID` | Text | Tidak | `1A2b3C4d5E...` | File ID unik di Google Drive. |
| 5 | `FileName` | Text | Tidak | `Foto_Fisik_Laptop_NUP1.jpg`| Nama asli berkas yang diunggah. |
| 6 | `FileType` | Text | Tidak | `image/jpeg` | MIME-type berkas (`image/jpeg`, `application/pdf`, dsb). |
| 7 | `SourceMode` | Enum | Tidak | `UPLOAD` | Mode simpan: `UPLOAD` (base64) atau `DRIVE_LINK_COPY`. |
| 8 | `UploadedBy` | Text (FK) | Tidak | `usr-staf-bmn` | UserID staf pengunggah. |
| 9 | `UploadedAt` | DateTime | Tidak | `2026-10-29T08:15:00Z`| Waktu pengunggahan file ke Drive. |
| 10 | `Status` | Enum | Tidak | `ACTIVE` | Status berkas: `ACTIVE`, `DELETED`. |
| 11 | `Catatan` | Text | Ya | `Bukti foto fisik kondisi engsel patah` | Keterangan tambahan lampiran. |

---

## 3. Tabel Master Data `RadarPOA_Master_DB` (Read-Only)

### 3.1 `Master_Lokasi_UPT` — Pangkalan & Stasiun UPT PSDKP Seluruh Indonesia
Menyediakan daftar referensi geospasial 15 UPT PSDKP untuk Haversine distance matching.

| Nama Kolom | Tipe Data | Contoh Nilai | Keterangan |
|---|---|---|---|
| `LokasiID` (PK) | Text | `UPT-BTM` | Kode unik pangkalan / stasiun UPT. |
| `NamaLokasi` | Text | `Pangkalan PSDKP Batam` | Nama resmi instansi vertikal PSDKP. |
| `JenisLokasi` | Enum | `PANGKALAN` | Kategori: `PUSAT`, `PANGKALAN`, `STASIUN`, `SATWAS`. |
| `Latitude` | Number | `1.082828` | Lintang koordinat dermaga/kantor UPT. |
| `Longitude` | Number | `103.955618` | Bujur koordinat dermaga/kantor UPT. |
| `RadiusVerifikasiKm`| Number | `15.0` | Radius toleransi verifikasi kedekatan fisik (km). |
| `StatusAktif` | Boolean | `TRUE` | Menandakan pangkalan aktif beroperasi. |

### 3.2 `Master_BMN_Kategori` — Katalog Kategori BMN SIMAK / SAKTI
Klasifikasi kelompok aset inventaris berdasarkan katalog BMN pemerintah.

| Nama Kolom | Tipe Data | Contoh Nilai | Keterangan |
|---|---|---|---|
| `KodeKategori` (PK)| Text | `KAT-TIK` | Kode unik kelompok kategori. |
| `NamaKategori` | Text | `Peralatan Komputer & TIK` | Deskripsi kelompok barang BMN. |
| `Golongan` | Text | `Peralatan dan Mesin` | Golongan Aset Tetap Neraca. |
| `MasaManfaatTahun` | Integer | `4` | Standar masa manfaat penyusutan Kemenkeu (tahun). |

### 3.3 `Master_Paket` — Katalog Paket Pengadaan
Daftar seluruh paket pengadaan yang dialokasikan dalam DIPA tahun berjalan.

| Nama Kolom | Tipe Data | Contoh Nilai | Keterangan |
|---|---|---|---|
| `PaketID` (PK) | Text | `PKT-2026-001` | ID paket pengadaan RUP. |
| `NamaPaket` | Text | `Pemeliharaan Radar Maritim VTS`| Uraian nama pekerjaan pengadaan. |
| `DivisiID` | Text (FK) | `DIV-TU` | Unit kerja pengelola anggaran paket. |
| `TahunAnggaran` | Integer | `2026` | Tahun anggaran DIPA. |
| `PaguAnggaran` | Number | `1200000000` | Pagu alokasi dana paket (Rp). |
| `JenisPengadaan` | Enum | `JASA_LAINNYA` | `BARANG`, `KONSTRUKSI`, `KONSULTANSI`, `JASA_LAINNYA`. |

---

## 4. Integritas Relasional & Diagram Kardinalitas

```mermaid
erDiagram
    Users ||--o{ TX_TataUsaha : submits
    Users ||--o{ TX_Paket_Progres : submits
    Users ||--o{ TX_TU_Pegawai : submits
    Users ||--o{ TX_BMN_Aset : registers
    Users ||--o{ TX_BMN_Penghapusan : proposes
    
    Master_Paket ||--o{ TX_Paket_Progres : tracks
    Master_BMN_Kategori ||--o{ TX_BMN_Aset : classifies
    Master_Lokasi_UPT ||--o{ TX_BMN_Aset : locates
    
    TX_BMN_Aset ||--o{ TX_Evidence : has_photo
    TX_BMN_Aset ||--o{ TX_BMN_Penghapusan_Detail : included_in
    TX_BMN_Penghapusan ||--|{ TX_BMN_Penghapusan_Detail : contains
```

### Aturan Cascade, Integritas, & Format Fisik Spreadsheet (`SheetFormatter`)
1. **Proteksi Hapus Aset (`TX_BMN_Aset`):** Aset fisik yang telah terhubung ke berkas usulan penghapusan aktif (`TX_BMN_Penghapusan_Detail`) berstatus `DALAM_PENGHAPUSAN` dan tidak dapat diubah kondisinya maupun didaftarkan ke berkas usulan lain.
2. **Karantina Otomatis:** Saat usulan penghapusan disetujui tuntas (`BAST_SELESAI`), seluruh relasi di `TX_BMN_Aset` terkunci permanen pada status `DIHAPUS`.
3. **Rollback Bersyarat:** Jika berkas di `TX_BMN_Penghapusan` dianulir (`Status = 'VOID'`) atau ditolak oleh Kemenkeu (`Tahap = 'DITOLAK'`), sistem otomatis memulihkan seluruh aset anak di `TX_BMN_Aset` kembali ke status `AKTIF`.
4. **Standar Google Sheet Formal & *Human-Readable* (`applyFormalSheetFormatting`):**
   - Seluruh sheet di `RadarPOA_PATRA_DB` diformat dengan header resmi (`#0F172A`, teks putih tebal, tinggi `34px`, baris beku `setFrozenRows(1)`), baris data `26px` *zebra banding* (`#FFFFFF` / `#F8FAFC`), garis batas `#E2E8F0`, serta lebar kolom proporsional.
   - Kolom kode angka panjang (`NIP`, `NomorIdentitas`, `NomorSertifikat`, `KodeBarang`, `NUP`, `UkuranSepatu`) wajib berformat Plain Text (`@`) agar tidak berubah menjadi notasi ilmiah, sedangkan tanggal memakai ISO bersih `yyyy-mm-dd`.
