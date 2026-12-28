/**
 * docs/manual/capture_screenshots.js
 * Captures authentic 2x Retina screenshots of PATRA UI screens & modals
 * using realistic, anonymized dummy data for the PATRA User Manual.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
let pw;
for (const p of ['/tmp/patra-pw/node_modules/playwright', '/home/pinefeast/node_modules/playwright', 'playwright']) {
  try { pw = require(p); break; } catch (_) {}
}
if (!pw) throw new Error('Playwright tidak ditemukan.');

const PORT = 4388;
const ROOT_DIR = path.resolve(__dirname, '../..');
const OUT_DIR = path.join(__dirname, 'screenshots');
fs.mkdirSync(OUT_DIR, { recursive: true });

function buildMockHtml() {
  let indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'html/Index.html'), 'utf8');

  const mockHeadScript = `
  <script>
    (function() {
      var UPT_LIST = [
        { lokasiId: 'UPT-PUSAT-POA', namaLokasi: 'Kantor Pusat Dit. POA (GMB IV Jakarta)', jenis: 'PUSAT', wilayah: 'DKI Jakarta', latitude: -6.1783, longitude: 106.8344, alamat: 'Jl. Medan Merdeka Timur No. 16, Jakarta Pusat' },
        { lokasiId: 'UPT-JKT', namaLokasi: 'Pangkalan PSDKP Jakarta', jenis: 'PANGKALAN', wilayah: 'DKI Jakarta', latitude: -6.1072, longitude: 106.8012, alamat: 'Pelabuhan Perikanan Samudera Nizam Zachman' },
        { lokasiId: 'UPT-BTM', namaLokasi: 'Pangkalan PSDKP Batam', jenis: 'PANGKALAN', wilayah: 'Kepulauan Riau', latitude: 1.0456, longitude: 104.0305, alamat: 'Barelang, Kota Batam' },
        { lokasiId: 'UPT-BTG', namaLokasi: 'Pangkalan PSDKP Bitung', jenis: 'PANGKALAN', wilayah: 'Sulawesi Utara', latitude: 1.4404, longitude: 125.1825, alamat: 'Aertembaga, Kota Bitung' },
        { lokasiId: 'UPT-CLP', namaLokasi: 'Stasiun PSDKP Cilacap', jenis: 'STASIUN', wilayah: 'Jawa Tengah', latitude: -7.7279, longitude: 109.0059, alamat: 'Jl. Lingkar Selatan, Cilacap' },
        { lokasiId: 'UPT-BNO', namaLokasi: 'Pangkalan PSDKP Benoa', jenis: 'PANGKALAN', wilayah: 'Bali', latitude: -8.7453, longitude: 115.2116, alamat: 'Pelabuhan Benoa, Denpasar' }
      ];

      var KAT_LIST = [
        { kodeKategori: 'KAT-KOMPUTER', namaKategori: 'Peralatan Komputer & TI', masaManfaatTahun: 4, akunModal: '532111', akunBarang: '521211' },
        { kodeKategori: 'KAT-KENDARAAN', namaKategori: 'Alat Angkutan Darat Bermotor', masaManfaatTahun: 7, akunModal: '532111', akunBarang: '' },
        { kodeKategori: 'KAT-ELEKTRONIK', namaKategori: 'Peralatan Elektronik & Komunikasi', masaManfaatTahun: 5, akunModal: '532111', akunBarang: '521211' },
        { kodeKategori: 'KAT-MEUBELAIR', namaKategori: 'Alat Kantor & Rumah Tangga', masaManfaatTahun: 5, akunModal: '532111', akunBarang: '521211' },
        { kodeKategori: 'KAT-MARITIM', namaKategori: 'Peralatan Navigasi & Operasi Armada', masaManfaatTahun: 8, akunModal: '532111', akunBarang: '' }
      ];

      var ASET_ITEMS = [
        {
          rowId: 'ROW-BMN-01', asetId: 'BMN-2026-0001', kodeBarang: '3100102001', nup: '14',
          namaBarang: 'Laptop Workstation Operasional', merekTipe: 'ThinkPad P14s Gen 5',
          kategoriPencatatan: 'BUKU', kodeKategori: 'KAT-KOMPUTER', tanggalPerolehan: '2025-04-12',
          nilaiPerolehan: 24500000, nilaiBuku: 18375000, kondisi: 'BAIK',
          lokasiId: 'UPT-PUSAT-POA', namaLokasi: 'Kantor Pusat Dit. POA (GMB IV Jakarta)', lokasiDetailRuangan: 'Ruang Subbag TU Lt. 14',
          latitude: -6.1783, longitude: 106.8344, sumberLokasi: 'EXIF_GPS', jarakKeUptKm: 0.12,
          statusAset: 'AKTIF', penghapusanId: '', umurTahun: 1, umurBulan: 8, sisaManfaatTahun: 3, isExpired: false, isKendaraan: false
        },
        {
          rowId: 'ROW-BMN-02', asetId: 'BMN-2026-0002', kodeBarang: '3060101012', nup: '3',
          namaBarang: 'Radio Komunikasi HF/VHF Marine', merekTipe: 'Icom IC-M803',
          kategoriPencatatan: 'BUKU', kodeKategori: 'KAT-MARITIM', tanggalPerolehan: '2023-08-20',
          nilaiPerolehan: 38200000, nilaiBuku: 22920000, kondisi: 'BAIK',
          lokasiId: 'UPT-BTM', namaLokasi: 'Pangkalan PSDKP Batam', lokasiDetailRuangan: 'Anjungan KP. Orca 02',
          latitude: 1.0458, longitude: 104.0310, sumberLokasi: 'EXIF_GPS', jarakKeUptKm: 0.08,
          statusAset: 'AKTIF', penghapusanId: '', umurTahun: 3, umurBulan: 4, sisaManfaatTahun: 5, isExpired: false, isKendaraan: false
        },
        {
          rowId: 'ROW-BMN-03', asetId: 'BMN-2026-0003', kodeBarang: '3050204004', nup: '27',
          namaBarang: 'Printer Multifungsi Laser Warna', merekTipe: 'HP Color LaserJet Pro M479fdw',
          kategoriPencatatan: 'BUKU', kodeKategori: 'KAT-ELEKTRONIK', tanggalPerolehan: '2022-03-14',
          nilaiPerolehan: 11800000, nilaiBuku: 2360000, kondisi: 'RUSAK_RINGAN',
          lokasiId: 'UPT-JKT', namaLokasi: 'Pangkalan PSDKP Jakarta', lokasiDetailRuangan: 'Ruang Tata Usaha Pangkalan',
          latitude: -6.1074, longitude: 106.8015, sumberLokasi: 'GPS_PENGUNGGAH', jarakKeUptKm: 0.05,
          statusAset: 'AKTIF', penghapusanId: '', umurTahun: 4, umurBulan: 9, sisaManfaatTahun: 1, isExpired: false, isKendaraan: false
        },
        {
          rowId: 'ROW-BMN-04', asetId: 'BMN-2026-0004', kodeBarang: '3100102002', nup: '8',
          namaBarang: 'PC Desktop Monitoring AIS', merekTipe: 'Dell OptiPlex 7070',
          kategoriPencatatan: 'BUKU', kodeKategori: 'KAT-KOMPUTER', tanggalPerolehan: '2019-06-11',
          nilaiPerolehan: 17500000, nilaiBuku: 0, kondisi: 'RUSAK_BERAT',
          lokasiId: 'UPT-PUSAT-POA', namaLokasi: 'Kantor Pusat Dit. POA (GMB IV Jakarta)', lokasiDetailRuangan: 'Gudang Arsip BMN Lt. 14',
          latitude: -6.1782, longitude: 106.8342, sumberLokasi: 'EXIF_GPS', jarakKeUptKm: 0.04,
          statusAset: 'AKTIF', penghapusanId: '', umurTahun: 7, umurBulan: 6, sisaManfaatTahun: 0, isExpired: true, isKendaraan: false
        },
        {
          rowId: 'ROW-BMN-05', asetId: 'BMN-2026-0005', kodeBarang: '3050105007', nup: '19',
          namaBarang: 'Kursi Kerja Ergonomis', merekTipe: 'Chitose Caesar N',
          kategoriPencatatan: 'REGULER', kodeKategori: 'KAT-MEUBELAIR', tanggalPerolehan: '2024-09-02',
          nilaiPerolehan: 950000, nilaiBuku: 950000, kondisi: 'BAIK',
          lokasiId: 'UPT-CLP', namaLokasi: 'Stasiun PSDKP Cilacap', lokasiDetailRuangan: 'Ruang Rapat Stasiun',
          latitude: -7.7280, longitude: 109.0061, sumberLokasi: 'GPS_PENGUNGGAH', jarakKeUptKm: 0.03,
          statusAset: 'AKTIF', penghapusanId: '', umurTahun: 2, umurBulan: 3, sisaManfaatTahun: 3, isExpired: false, isKendaraan: false
        },
        {
          rowId: 'ROW-BMN-06', asetId: 'BMN-2026-0006', kodeBarang: '3060201005', nup: '4',
          namaBarang: 'Server Penyimpanan Data VMS Lama', merekTipe: 'HPE ProLiant DL360 Gen9',
          kategoriPencatatan: 'BUKU', kodeKategori: 'KAT-KOMPUTER', tanggalPerolehan: '2017-10-18',
          nilaiPerolehan: 92000000, nilaiBuku: 0, kondisi: 'RUSAK_BERAT',
          lokasiId: 'UPT-PUSAT-POA', namaLokasi: 'Kantor Pusat Dit. POA (GMB IV Jakarta)', lokasiDetailRuangan: 'Ruang Server Lama GMB IV',
          latitude: -6.1783, longitude: 106.8344, sumberLokasi: 'PROFIL_PENGUNGGAH', jarakKeUptKm: 0.01,
          statusAset: 'DALAM_PENGHAPUSAN', penghapusanId: 'HPS-2026-0002', umurTahun: 9, umurBulan: 2, sisaManfaatTahun: 0, isExpired: true, isKendaraan: false
        },
        {
          rowId: 'ROW-BMN-07', asetId: 'BMN-2026-0007', kodeBarang: '3060101018', nup: '6',
          namaBarang: 'Drone Pemantauan Pesisir', merekTipe: 'DJI Matrice 30T',
          kategoriPencatatan: 'BUKU', kodeKategori: 'KAT-MARITIM', tanggalPerolehan: '2024-11-05',
          nilaiPerolehan: 148000000, nilaiBuku: 118400000, kondisi: 'BAIK',
          lokasiId: 'UPT-BTG', namaLokasi: 'Pangkalan PSDKP Bitung', lokasiDetailRuangan: 'Gudang Peralatan Operasi',
          latitude: 1.4406, longitude: 125.1828, sumberLokasi: 'EXIF_GPS', jarakKeUptKm: 0.04,
          statusAset: 'AKTIF', penghapusanId: '', umurTahun: 2, umurBulan: 1, sisaManfaatTahun: 6, isExpired: false, isKendaraan: false
        },
        {
          rowId: 'ROW-BMN-08', asetId: 'BMN-2026-0008', kodeBarang: '3050204006', nup: '11',
          namaBarang: 'Scanner Dokumen Arsip Kecepatan Tinggi', merekTipe: 'Fujitsu fi-8170',
          kategoriPencatatan: 'BUKU', kodeKategori: 'KAT-ELEKTRONIK', tanggalPerolehan: '2025-02-17',
          nilaiPerolehan: 15200000, nilaiBuku: 12160000, kondisi: 'BAIK',
          lokasiId: 'UPT-BNO', namaLokasi: 'Pangkalan PSDKP Benoa', lokasiDetailRuangan: 'Ruang Tata Usaha Benoa',
          latitude: -8.7455, longitude: 115.2119, sumberLokasi: 'EXIF_GPS', jarakKeUptKm: 0.05,
          statusAset: 'AKTIF', penghapusanId: '', umurTahun: 1, umurBulan: 10, sisaManfaatTahun: 4, isExpired: false, isKendaraan: false
        }
      ];

      var VEHICLES = [
        {
          rowId: 'ROW-VEH-1', asetId: 'BMN-VEH-001', kodeBarang: '3020102003', nup: '1',
          namaBarang: 'Kendaraan Dinas Operasional', merekTipe: 'Toyota Innova Zenix G',
          jenisKendaraan: 'RODA_4', noPolisi: 'B 1420 PQA', lokasiId: 'UPT-PUSAT-POA',
          lokasiDetailRuangan: 'Parkir GMB IV Basement 1', pemegangNama: 'HENDRA GUNAWAN',
          pemegangJabatan: 'Pengemudi Subbag TU', pemegangNoHp: '081280001122',
          nomorRangka: 'MHFJW8EM5P001420', nomorMesin: 'M20A1048291', tahunPembuatan: '2024',
          nomorBpkb: 'U-0842190', warnaKendaraan: 'Hitam Metalik', kategoriPencatatan: 'BUKU',
          kodeKategori: 'KAT-KENDARAAN', tanggalPerolehan: '2024-03-15', nilaiPerolehan: 432000000,
          nilaiBuku: 345600000, kondisi: 'BAIK', statusAset: 'AKTIF', penghapusanId: '',
          tglPajakTahunan: '2027-01-03', tglStnkLimaTahunan: '2029-01-03', stnkVerified: 'YA',
          stnkStatus: { statusReminder: 'SEGERA_JATUH_TEMPO', diffPajak: 6, diffStnk: 737, minDays: 6, milestoneStage: 'H_7', milestoneLabel: 'H-6 Pajak', alertMessage: 'Pajak tahunan B 1420 PQA jatuh tempo 6 hari lagi (2027-01-03).' }
        },
        {
          rowId: 'ROW-VEH-2', asetId: 'BMN-VEH-002', kodeBarang: '3020102003', nup: '2',
          namaBarang: 'Kendaraan Dinas Lapangan 4x4', merekTipe: 'Mitsubishi Triton GLS',
          jenisKendaraan: 'RODA_4', noPolisi: 'B 9104 POA', lokasiId: 'UPT-JKT',
          lokasiDetailRuangan: 'Garasi Pangkalan Jakarta', pemegangNama: 'ARIF HIDAYAT',
          pemegangJabatan: 'Koordinator Logistik Armada', pemegangNoHp: '081377220911',
          nomorRangka: 'MMBJNKL10LH009104', nomorMesin: '4N15UC29104', tahunPembuatan: '2022',
          nomorBpkb: 'S-0428114', warnaKendaraan: 'Putih', kategoriPencatatan: 'BUKU',
          kodeKategori: 'KAT-KENDARAAN', tanggalPerolehan: '2022-07-10', nilaiPerolehan: 468000000,
          nilaiBuku: 280800000, kondisi: 'BAIK', statusAset: 'AKTIF', penghapusanId: '',
          tglPajakTahunan: '2026-12-24', tglStnkLimaTahunan: '2027-07-10', stnkVerified: 'YA',
          stnkStatus: { statusReminder: 'LEWAT_TENGGAT', diffPajak: -4, diffStnk: 194, minDays: -4, milestoneStage: 'LEWAT_TENGGAT_HARIAN', milestoneLabel: 'Lewat 4 Hari', alertMessage: 'Pajak tahunan B 9104 POA lewat 4 hari dari tanggal jatuh tempo (2026-12-24).' }
        },
        {
          rowId: 'ROW-VEH-3', asetId: 'BMN-VEH-003', kodeBarang: '3020102003', nup: '3',
          namaBarang: 'Kendaraan Dinas Roda 4', merekTipe: 'Toyota Avanza 1.5 G',
          jenisKendaraan: 'RODA_4', noPolisi: 'B 1882 TUC', lokasiId: 'UPT-PUSAT-POA',
          lokasiDetailRuangan: 'Parkir GMB IV', pemegangNama: 'DEDI KURNIAWAN',
          pemegangJabatan: 'Staf Operasional TU', pemegangNoHp: '081211998822',
          nomorRangka: 'MHKM5FA3JNK01882', nomorMesin: '2NRVE88201', tahunPembuatan: '2023',
          nomorBpkb: 'T-0912832', warnaKendaraan: 'Silver', kategoriPencatatan: 'BUKU',
          kodeKategori: 'KAT-KENDARAAN', tanggalPerolehan: '2023-05-12', nilaiPerolehan: 274000000,
          nilaiBuku: 195700000, kondisi: 'BAIK', statusAset: 'AKTIF', penghapusanId: '',
          tglPajakTahunan: '2027-05-12', tglStnkLimaTahunan: '2028-05-12', stnkVerified: 'YA',
          stnkStatus: { statusReminder: 'AMAN', diffPajak: 135, diffStnk: 501, minDays: 135, milestoneLabel: 'Aman' }
        },
        {
          rowId: 'ROW-VEH-4', asetId: 'BMN-VEH-004', kodeBarang: '3020104001', nup: '1',
          namaBarang: 'Sepeda Motor Kurir Persuratan', merekTipe: 'Honda Vario 160 ABS',
          jenisKendaraan: 'RODA_2', noPolisi: 'B 5412 PQA', lokasiId: 'UPT-PUSAT-POA',
          lokasiDetailRuangan: 'Parkir Motor GMB IV', pemegangNama: 'RUDI HARTONO',
          pemegangJabatan: 'Caraka / Kurir TU', pemegangNoHp: '085611223344',
          nomorRangka: 'MH1KF0112RK05412', nomorMesin: 'KF01E54120', tahunPembuatan: '2024',
          nomorBpkb: 'U-1102944', warnaKendaraan: 'Hitam Doff', kategoriPencatatan: 'BUKU',
          kodeKategori: 'KAT-KENDARAAN', tanggalPerolehan: '2024-02-20', nilaiPerolehan: 30500000,
          nilaiBuku: 22875000, kondisi: 'BAIK', statusAset: 'AKTIF', penghapusanId: '',
          tglPajakTahunan: '2027-02-20', tglStnkLimaTahunan: '2029-02-20', stnkVerified: 'YA',
          stnkStatus: { statusReminder: 'AMAN', diffPajak: 54, diffStnk: 785, minDays: 54, milestoneLabel: 'Aman' }
        },
        {
          rowId: 'ROW-VEH-5', asetId: 'BMN-VEH-005', kodeBarang: '3020104001', nup: '2',
          namaBarang: 'Sepeda Motor Patroli Pangkalan', merekTipe: 'Yamaha NMAX 155',
          jenisKendaraan: 'RODA_2', noPolisi: 'B 4981 POA', lokasiId: 'UPT-BTM',
          lokasiDetailRuangan: 'Pos Jaga Pangkalan Batam', pemegangNama: 'FAJAR NUGROHO',
          pemegangJabatan: 'Petugas BMN Pangkalan', pemegangNoHp: '081266554433',
          nomorRangka: 'MH3SG5620PK04981', nomorMesin: 'G3L8E04981', tahunPembuatan: '2023',
          nomorBpkb: 'T-0774129', warnaKendaraan: 'Biru Tua', kategoriPencatatan: 'BUKU',
          kodeKategori: 'KAT-KENDARAAN', tanggalPerolehan: '2023-09-01', nilaiPerolehan: 32800000,
          nilaiBuku: 21320000, kondisi: 'BAIK', statusAset: 'AKTIF', penghapusanId: '',
          tglPajakTahunan: '2027-09-01', tglStnkLimaTahunan: '2028-09-01', stnkVerified: 'YA',
          stnkStatus: { statusReminder: 'AMAN', diffPajak: 247, diffStnk: 613, minDays: 247, milestoneLabel: 'Aman' }
        }
      ];

      var PENGHAPUSAN_LIST = [
        {
          rowId: 'ROW-HPS-01', penghapusanId: 'HPS-2026-0003', tahap: 'DRAFT_USULAN',
          alasanPenghapusan: 'RUSAK_BERAT', keteranganAlasan: 'Usulan penghapusan perangkat TI & printer kedaluwarsa 2018-2019 (kondisi rusak berat)',
          nomorSuratUsulan: '', tanggalSuratUsulan: '', evidenceSuratUsulan: '',
          nomorSuratPersetujuan: '', tanggalSuratPersetujuan: '', instansiKemenkeu: '', evidenceSuratPersetujuan: '',
          nomorSK: '', tanggalSK: '', evidenceSK: '', evidenceBAST: '',
          totalUnit: 3, totalNilaiPerolehan: 46500000, totalNilaiBuku: 0, submittedBy: 'RAMA PRATAMA', timestamp: '2026-12-20T09:15:00Z'
        },
        {
          rowId: 'ROW-HPS-02', penghapusanId: 'HPS-2026-0002', tahap: 'PERSETUJUAN_KEMENKEU',
          alasanPenghapusan: 'RUSAK_BERAT', keteranganAlasan: 'Penghapusan perangkat server VMS generasi lama & UPS tidak ekonomis diperbaiki',
          nomorSuratUsulan: 'B.412/DJPSDKP.3/PL.310/IX/2026', tanggalSuratUsulan: '2026-09-14', evidenceSuratUsulan: 'https://drive.google.com/file/d/demo-usulan-02',
          nomorSuratPersetujuan: 'S-184/MK.6/KNL.0701/2026', tanggalSuratPersetujuan: '2026-11-18', instansiKemenkeu: 'KPKNL Jakarta I', evidenceSuratPersetujuan: 'https://drive.google.com/file/d/demo-djkn-02',
          nomorSK: '', tanggalSK: '', evidenceSK: '', evidenceBAST: '',
          totalUnit: 4, totalNilaiPerolehan: 184000000, totalNilaiBuku: 0, submittedBy: 'RAMA PRATAMA', timestamp: '2026-11-19T14:20:00Z'
        },
        {
          rowId: 'ROW-HPS-03', penghapusanId: 'HPS-2026-0001', tahap: 'BAST_SELESAI',
          alasanPenghapusan: 'LELANG_KPKNL', keteranganAlasan: 'Penghapusan melalui lelang terbuka KPKNL terhadap 6 unit peralatan elektronik rusak berat',
          nomorSuratUsulan: 'B.108/DJPSDKP.3/PL.310/III/2026', tanggalSuratUsulan: '2026-03-11', evidenceSuratUsulan: 'https://drive.google.com/file/d/demo-usulan-01',
          nomorSuratPersetujuan: 'S-072/MK.6/KNL.0701/2026', tanggalSuratPersetujuan: '2026-05-06', instansiKemenkeu: 'KPKNL Jakarta I', evidenceSuratPersetujuan: 'https://drive.google.com/file/d/demo-djkn-01',
          nomorSK: 'KEP-144/SJ/2026', tanggalSK: '2026-06-22', evidenceSK: 'https://drive.google.com/file/d/demo-sk-01', evidenceBAST: 'https://drive.google.com/file/d/demo-bast-01',
          totalUnit: 6, totalNilaiPerolehan: 128500000, totalNilaiBuku: 0, submittedBy: 'RAMA PRATAMA', timestamp: '2026-07-15T11:05:00Z'
        }
      ];

      var NASKAH_ITEMS = [
        {
          naskahId: 'ND-2026-0142', nomorUrut: 142, nomorNaskah: 'B.142/DJPSDKP.3/TU.210/XII/2026',
          jenisNaskah: 'NOTA_DINAS', jenisLabel: 'Nota Dinas', sifat: 'BIASA',
          kodeUnit: 'DJPSDKP.3', kodeKlasifikasi: 'TU.210', tanggalNaskah: '2026-12-22',
          perihal: 'Laporan Realisasi Anggaran dan Progres Kontrak Minggu III Desember 2026',
          tujuanYth: 'Direktur Pengendalian Operasi Armada', dari: 'Kepala Subbagian Tata Usaha',
          penandatanganNama: 'IRFAN MAULANA', penandatanganJabatan: 'Kepala Subbagian Tata Usaha',
          statusNaskah: 'FINAL_TTE', sumberModul: 'ANGGARAN', sumberRefId: 'TU-2026-W51',
          draftDocUrl: 'https://docs.google.com/document/d/demo-142', finalPdfUrl: 'https://drive.google.com/file/d/demo-142-tte'
        },
        {
          naskahId: 'ND-2026-0141', nomorUrut: 141, nomorNaskah: 'BA-141/DJPSDKP.3/PL.110/XII/2026',
          jenisNaskah: 'BAST_PAKET', jenisLabel: 'BAST & BAPP Paket', sifat: 'BIASA',
          kodeUnit: 'DJPSDKP.3', kodeKlasifikasi: 'PL.110', tanggalNaskah: '2026-12-19',
          perihal: 'Berita Acara Serah Terima Pengadaan Suku Cadang Mesin Induk KP. Orca 02',
          tujuanYth: 'Pejabat Pembuat Komitmen Dit. POA', dari: 'PT Samudera Teknik Nusantara',
          penandatanganNama: 'NANANG SUPRIATNA', penandatanganJabatan: 'Pejabat Pembuat Komitmen Direktorat POA',
          statusNaskah: 'MENUNGGU_TTE', sumberModul: 'PAKET', sumberRefId: 'PKT-2026-002',
          draftDocUrl: 'https://docs.google.com/document/d/demo-141', finalPdfUrl: ''
        },
        {
          naskahId: 'ND-2026-0140', nomorUrut: 140, nomorNaskah: 'B.140/DJPSDKP.3/PL.210/XII/2026',
          jenisNaskah: 'NODIN_STNK', jenisLabel: 'Nodin Pajak / STNK', sifat: 'SEGERA',
          kodeUnit: 'DJPSDKP.3', kodeKlasifikasi: 'PL.210', tanggalNaskah: '2026-12-18',
          perihal: 'Pengajuan Biaya Perpanjangan Pajak Tahunan Kendaraan Dinas B 1420 PQA',
          tujuanYth: 'Pejabat Pembuat Komitmen Direktorat POA', dari: 'Kepala Subbagian Tata Usaha',
          penandatanganNama: 'IRFAN MAULANA', penandatanganJabatan: 'Kepala Subbagian Tata Usaha',
          statusNaskah: 'MENUNGGU_TTE', sumberModul: 'BMN', sumberRefId: 'BMN-VEH-001',
          draftDocUrl: 'https://docs.google.com/document/d/demo-140', finalPdfUrl: ''
        },
        {
          naskahId: 'ND-2026-0139', nomorUrut: 139, nomorNaskah: 'ST-139/DJPSDKP.3/KP.210/XII/2026',
          jenisNaskah: 'SURAT_TUGAS', jenisLabel: 'Surat Tugas (ST)', sifat: 'BIASA',
          kodeUnit: 'DJPSDKP.3', kodeKlasifikasi: 'KP.210', tanggalNaskah: '2026-12-15',
          perihal: 'Penugasan Verifikasi Fisik BMN dan Rekonsiliasi Data Awak Kapal di Pangkalan Batam',
          tujuanYth: 'Tim Verifikasi Subbagian Tata Usaha', dari: 'Direktur Pengendalian Operasi Armada',
          penandatanganNama: 'DR. HENDRO PRAKOSO', penandatanganJabatan: 'Direktur Pengendalian Operasi Armada',
          statusNaskah: 'DRAFT', sumberModul: 'KEPEGAWAIAN', sumberRefId: '',
          draftDocUrl: '', finalPdfUrl: ''
        },
        {
          naskahId: 'ND-2026-0138', nomorUrut: 138, nomorNaskah: 'B.138/DJPSDKP.3/TU.330/XII/2026',
          jenisNaskah: 'UNDANGAN', jenisLabel: 'Surat Undangan Rapat', sifat: 'PENTING',
          kodeUnit: 'DJPSDKP.3', kodeKlasifikasi: 'TU.330', tanggalNaskah: '2026-12-12',
          perihal: 'Undangan Rapat Evaluasi Serapan DIPA Triwulan IV dan Penutupan Buku Tahun 2026',
          tujuanYth: 'Para Ketua Tim Kerja Lingkup Direktorat POA', dari: 'Kepala Subbagian Tata Usaha',
          penandatanganNama: 'IRFAN MAULANA', penandatanganJabatan: 'Kepala Subbagian Tata Usaha',
          statusNaskah: 'FINAL_TTE', sumberModul: 'UMUM', sumberRefId: '',
          draftDocUrl: 'https://docs.google.com/document/d/demo-138', finalPdfUrl: 'https://drive.google.com/file/d/demo-138-tte'
        }
      ];

      var rpcHandlers = {
        auth_getDivisiList: function() {
          var self = this;
          setTimeout(function() {
            self._onSuccess({
              success: true,
              data: [
                { divisiId: 'DIV-TU', namaResmi: 'Subbagian Tata Usaha', namaDashboard: 'Tata Usaha', kode: 'TU' },
                { divisiId: 'DIV-OPS', namaResmi: 'Tim Kerja Operasi Armada', namaDashboard: 'Operasi Armada', kode: 'OPS' },
                { divisiId: 'DIV-HAR', namaResmi: 'Tim Kerja Pemeliharaan Kapal', namaDashboard: 'Pemeliharaan', kode: 'HAR' }
              ]
            });
          }, 5);
        },
        auth_getSessionInfo: function() {
          var self = this;
          setTimeout(function() {
            self._onSuccess({
              success: true,
              data: {
                userId: 'USR-ADMIN-001',
                nama: 'RAMA PRATAMA',
                nip: '198905142015031002',
                email: 'rama.tu@patra.go.id',
                role: 'SUPERADMIN',
                divisiId: 'DIV-TU',
                status: 'APPROVED'
              }
            });
          }, 5);
        },
        app_getSyncState: function() {
          var self = this;
          setTimeout(function() { self._onSuccess({ success: true, data: { revision: '20261228-01', lastSync: '2026-12-28T09:15:00+07:00' } }); }, 5);
        },
        notifikasi_getRingkasan: function() {
          var self = this;
          setTimeout(function() {
            self._onSuccess({
              success: true,
              data: {
                unreadCount: 2,
                items: [
                  { notifId: 'N-01', judul: '2 Data Disparitas Kiriman NAKHODA', pesan: 'Personel awak kapal baru menunggu pelengkapan Jabatan Lengkap TU.', kategori: 'KEPEGAWAIAN', dibaca: false, timestamp: '2026-12-28T08:30:00Z' },
                  { notifId: 'N-02', judul: 'Peringatan Pajak STNK B 1420 PQA', pesan: 'Pajak tahunan jatuh tempo dalam 6 hari (3 Jan 2027).', kategori: 'BMN', dibaca: false, timestamp: '2026-12-27T10:00:00Z' }
                ]
              }
            });
          }, 5);
        },
        auth_getPendingApprovals: function() {
          var self = this;
          setTimeout(function() {
            self._onSuccess({
              success: true,
              data: [
                { userId: 'USR-PEND-01', nama: 'SITI RAHMAWATI', email: 'siti.rahmawati@kkp.go.id', nip: '199308192019022003', role: 'STAF', divisiId: 'DIV-TU', namaDivisi: 'Subbagian Tata Usaha', status: 'PENDING', registeredAt: '2026-12-27T07:45:00Z' },
                { userId: 'USR-PEND-02', nama: 'BAYU SETIAWAN', email: 'bayu.setiawan@kkp.go.id', nip: '199104222018011001', role: 'STAF', divisiId: 'DIV-TU', namaDivisi: 'Subbagian Tata Usaha', status: 'PENDING', registeredAt: '2026-12-26T14:10:00Z' }
              ]
            });
          }, 5);
        },
        admin_getUsers: function() {
          var self = this;
          setTimeout(function() {
            self._onSuccess({
              success: true,
              data: [
                { userId: 'USR-ADMIN-001', nama: 'RAMA PRATAMA', email: 'rama.tu@patra.go.id', nip: '198905142015031002', role: 'SUPERADMIN', divisiId: 'DIV-TU', namaDivisi: 'Tata Usaha', status: 'APPROVED', registeredAt: '2026-01-05T08:00:00Z' },
                { userId: 'USR-KADIV-001', nama: 'IRFAN MAULANA', email: 'irfan.maulana@kkp.go.id', nip: '198205152008011002', role: 'KADIV', divisiId: 'DIV-TU', namaDivisi: 'Tata Usaha', status: 'APPROVED', registeredAt: '2026-01-05T08:05:00Z' },
                { userId: 'USR-STAF-001', nama: 'NISA AULIA', email: 'nisa.aulia@kkp.go.id', nip: '199207102018022001', role: 'STAF', divisiId: 'DIV-TU', namaDivisi: 'Tata Usaha', status: 'APPROVED', registeredAt: '2026-01-12T09:30:00Z' },
                { userId: 'USR-STAF-002', nama: 'MARWAN HAKIM', email: 'marwan.bmn@kkp.go.id', nip: '198711032014021001', role: 'STAF', divisiId: 'DIV-TU', namaDivisi: 'Tata Usaha', status: 'APPROVED', registeredAt: '2026-01-15T10:00:00Z' },
                { userId: 'USR-DIR-001', nama: 'HENDRO PRAKOSO', email: 'direktur.poa@kkp.go.id', nip: '197501012000031001', role: 'DIREKTUR', divisiId: '', namaDivisi: 'Direktorat POA', status: 'APPROVED', registeredAt: '2026-01-05T08:00:00Z' }
              ]
            });
          }, 5);
        },
        admin_getAuditLog: function() {
          var self = this;
          setTimeout(function() {
            self._onSuccess({
              success: true,
              data: [
                { logId: 'LOG-105', aksi: 'SUBMIT', sheetTarget: 'TX_TataUsaha', rowIdTarget: 'TU-2026-W51', alasan: 'Input realisasi anggaran Minggu III Desember 2026', timestamp: '2026-12-22T15:12:00Z', userId: 'USR-STAF-001', userName: 'NISA AULIA', userRole: 'STAF' },
                { logId: 'LOG-104', aksi: 'UPDATE', sheetTarget: 'TX_BMN_Penghapusan', rowIdTarget: 'HPS-2026-0002', alasan: 'Unggah surat persetujuan KPKNL Jakarta I', timestamp: '2026-12-19T11:40:00Z', userId: 'USR-KADIV-001', userName: 'IRFAN MAULANA', userRole: 'KADIV' },
                { logId: 'LOG-103', aksi: 'CREATE', sheetTarget: 'TX_TU_NaskahDinas', rowIdTarget: 'ND-2026-0141', alasan: 'Penerbitan draf BAST Paket Pengadaan Suku Cadang', timestamp: '2026-12-19T09:05:00Z', userId: 'USR-STAF-001', userName: 'NISA AULIA', userRole: 'STAF' },
                { logId: 'LOG-102', aksi: 'REVISI', sheetTarget: 'TX_TataUsaha', rowIdTarget: 'TU-2026-W49', alasan: 'Penyesuaian angka akrual ABT pasca rekonsiliasi SAKTI', timestamp: '2026-12-14T16:22:00Z', userId: 'USR-STAF-001', userName: 'NISA AULIA', userRole: 'STAF' }
              ]
            });
          }, 5);
        },
        notifikasi_getReminderSettings: function() {
          var self = this;
          setTimeout(function() { self._onSuccess({ success: true, data: { aktif: true, jadwal: 'Setiap Jumat pukul 14.00 WIB', lastSent: '2026-12-25 14:00' } }); }, 5);
        },
        admin_getStnkNotifConfig: function() {
          var self = this;
          setTimeout(function() {
            self._onSuccess({
              success: true,
              data: {
                enabled: true,
                picEmails: ['marwan.bmn@kkp.go.id', 'pancar.bmn@kkp.go.id'],
                picEmailsText: 'marwan.bmn@kkp.go.id, pancar.bmn@kkp.go.id',
                leadDaysPajak: 7,
                leadDaysStnk: 30,
                lastRunAt: '2026-12-28 07:00 WIB'
              }
            });
          }, 5);
        },
        admin_getCartoKey: function() {
          var self = this;
          setTimeout(function() { self._onSuccess(''); }, 5);
        },
        tataUsaha_getRealisasiSourceStatus: function() {
          var self = this;
          setTimeout(function() {
            self._onSuccess({
              success: true,
              data: { sourceType: 'EXCEL_UPLOAD', lastSyncAt: '2026-12-22 15:10 WIB', fileName: 'FA_Detail_DitPOA_Des2026.xlsx', sheetCount: 12 }
            });
          }, 5);
        },
        tataUsaha_getKPI: function() {
          var self = this;
          setTimeout(function() {
            self._onSuccess({
              success: true,
              data: {
                paguReguler: 42500000000, paguABT: 6200000000, paguTotal: 48700000000, revisiPagu: 3,
                realisasiSP2D: 37986000000, realisasiAkrual: 40908000000,
                realisasiSP2D_Reguler: 33450000000, realisasiSP2D_ABT: 4536000000,
                sisaSP2D_Reguler: 9050000000, sisaSP2D_ABT: 1664000000,
                pctSP2D_Reguler: 78.7, pctSP2D_ABT: 73.2,
                realisasiSP2DReguler: 33450000000, realisasiSP2DABT: 4536000000,
                realisasiAkrualReguler: 35890000000, realisasiAkrualABT: 5018000000,
                sisaSP2D: 10714000000, sisaAkrual: 7792000000,
                pctSP2D: 78.0, pctAkrual: 84.0,
                periodeLabel: 'Desember 2026 (s.d. Minggu III)',
                catatanRevisiTerakhir: 'Revisi POK ke-3: Optimalisasi dukungan BBM & pemeliharaan kapal pengawas'
              }
            });
          }, 5);
        },
        tataUsaha_getTren: function() {
          var self = this;
          setTimeout(function() {
            self._onSuccess({
              success: true,
              data: {
                months: ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'],
                sp2dBulanan:   [1450000000, 2100000000, 2850000000, 3100000000, 3400000000, 3950000000, 3250000000, 3600000000, 3880000000, 3450000000, 3756000000, 3200000000],
                akrualBulanan: [1650000000, 2320000000, 3050000000, 3380000000, 3720000000, 4210000000, 3510000000, 3890000000, 4120000000, 3780000000, 3978000000, 3300000000],
                sp2dYtd:       [1450000000, 3550000000, 6400000000, 9500000000, 12900000000, 16850000000, 20100000000, 23700000000, 27580000000, 31030000000, 34786000000, 37986000000],
                akrualYtd:     [1650000000, 3970000000, 7020000000, 10400000000, 14120000000, 18330000000, 21840000000, 25730000000, 29850000000, 33630000000, 37608000000, 40908000000],
                paguReguler: 42500000000,
                paguABT: 6200000000
              }
            });
          }, 5);
        },
        tataUsaha_getAnggaranRO: function() {
          var self = this;
          setTimeout(function() {
            self._onSuccess({
              success: true,
              data: {
                bulan: '2026-12',
                tanggalCutOff: '2026-12-22',
                availableMonths: ['2026-10', '2026-11', '2026-12'],
                items: [
                  { kodeRO: '2350.QMA.001', parentRO: '', level: 'OUTPUT', kodeKegiatan: '2350', namaUraian: 'Operasi Pengawasan Armada Kapal Pengawas (BBM & Bekal)', sumberDana: 'MIXED', pagu: 26500000000, sp2d: 21450000000, akrual: 23100000000, sisaSp2d: 5050000000, pctSp2d: 80.9, pctAkrual: 87.2 },
                  { kodeRO: '2350.QMA.001.051', parentRO: '2350.QMA.001', level: 'KOMPONEN', kodeKegiatan: '2350', namaUraian: 'Pengadaan BBM Kapal Pengawas (Reguler)', sumberDana: 'REGULER', pagu: 20300000000, sp2d: 16914000000, akrual: 18082000000, sisaSp2d: 3386000000, pctSp2d: 83.3, pctAkrual: 89.1 },
                  { kodeRO: '2350.QMA.001.052', parentRO: '2350.QMA.001', level: 'KOMPONEN', kodeKegiatan: '2350', namaUraian: 'Dukungan Operasi Tambahan Wilayah Natuna (ABT)', sumberDana: 'ABT', pagu: 6200000000, sp2d: 4536000000, akrual: 5018000000, sisaSp2d: 1664000000, pctSp2d: 73.2, pctAkrual: 80.9 },
                  { kodeRO: '2351.BMA.002', parentRO: '', level: 'OUTPUT', kodeKegiatan: '2351', namaUraian: 'Pemeliharaan & Docking Berkala Armada Kapal Pengawas', sumberDana: 'REGULER', pagu: 14200000000, sp2d: 10650000000, akrual: 11480000000, sisaSp2d: 3550000000, pctSp2d: 75.0, pctAkrual: 80.8 },
                  { kodeRO: '2352.EBA.994', parentRO: '', level: 'OUTPUT', kodeKegiatan: '2352', namaUraian: 'Layanan Perkantoran, Perangkat TI & Tata Usaha Dit. POA', sumberDana: 'REGULER', pagu: 8000000000, sp2d: 5886000000, akrual: 6328000000, sisaSp2d: 2114000000, pctSp2d: 73.6, pctAkrual: 79.1 }
                ],
                totals: { paguReg: 42500000000, paguAbt: 6200000000, paguTotal: 48700000000, sp2dReg: 33450000000, sp2dAbt: 4536000000, sp2dTotal: 37986000000, akruReg: 35890000000, akruAbt: 5018000000, akruTotal: 40908000000 }
              }
            });
          }, 5);
        },
        tataUsaha_getHistory: function() {
          var self = this;
          setTimeout(function() {
            self._onSuccess({
              success: true,
              data: [
                { rowId: 'TU-2026-W51', periode: '2026-12-W3', paguReguler: 42500000000, paguABT: 6200000000, paguTotal: 48700000000, realisasiSP2D_Reguler: 1850000000, realisasiSP2D_ABT: 420000000, realisasiSP2D: 2270000000, realisasiAkrual_Reguler: 1980000000, realisasiAkrual_ABT: 480000000, realisasiAkrual: 2460000000, status: 'ACTIVE', catatanRevisiPagu: '', submittedBy: 'NISA AULIA', timestamp: '2026-12-22T15:12:00Z' },
                { rowId: 'TU-2026-W50', periode: '2026-12-W2', paguReguler: 42500000000, paguABT: 6200000000, paguTotal: 48700000000, realisasiSP2D_Reguler: 930000000, realisasiSP2D_ABT: 0, realisasiSP2D: 930000000, realisasiAkrual_Reguler: 840000000, realisasiAkrual_ABT: 0, realisasiAkrual: 840000000, status: 'ACTIVE', catatanRevisiPagu: '', submittedBy: 'NISA AULIA', timestamp: '2026-12-15T11:20:00Z' },
                { rowId: 'TU-2026-W49-R1', periode: '2026-12-W1', paguReguler: 42500000000, paguABT: 6200000000, paguTotal: 48700000000, realisasiSP2D_Reguler: 1420000000, realisasiSP2D_ABT: 310000000, realisasiSP2D: 1730000000, realisasiAkrual_Reguler: 1600000000, realisasiAkrual_ABT: 360000000, realisasiAkrual: 1960000000, status: 'ACTIVE', catatanRevisiPagu: 'Revisi POK ke-3 disahkan', submittedBy: 'NISA AULIA', timestamp: '2026-12-14T16:22:00Z' },
                { rowId: 'TU-2026-W49', periode: '2026-12-W1', paguReguler: 42500000000, paguABT: 6200000000, paguTotal: 48700000000, realisasiSP2D_Reguler: 1420000000, realisasiSP2D_ABT: 0, realisasiSP2D: 1420000000, realisasiAkrual_Reguler: 1500000000, realisasiAkrual_ABT: 0, realisasiAkrual: 1500000000, status: 'SUPERSEDED', catatanRevisiPagu: '', submittedBy: 'NISA AULIA', timestamp: '2026-12-08T10:15:00Z' },
                { rowId: 'TU-2026-W48-V', periode: '2026-11-W4', paguReguler: 42500000000, paguABT: 5800000000, paguTotal: 48300000000, realisasiSP2D_Reguler: 999000000, realisasiSP2D_ABT: 0, realisasiSP2D: 999000000, realisasiAkrual_Reguler: 999000000, realisasiAkrual_ABT: 0, realisasiAkrual: 999000000, status: 'VOID', voidReason: 'Salah pilih periode minggu input', submittedBy: 'NISA AULIA', timestamp: '2026-11-28T09:00:00Z' }
              ]
            });
          }, 5);
        },
        tataUsaha_getPaket: function() {
          var self = this;
          setTimeout(function() {
            var items = [
              { rowId: 'PKT-R1', periode: '2026-12-W3', divisiId: 'DIV-HAR', namaPaket: 'Pengadaan Suku Cadang Mesin Induk KP. Orca 02', paketId: 'PKT-2026-001', tahap: 'BAST', noKontrak: 'KTR-088/DJPSDKP.3/PPK/V/2026', rekanan: 'PT Samudera Teknik Nusantara', nilaiKontrak: 1850000000, progresFisik: 100, realisasiKeuangan: 1757500000, kendala: 'Menunggu pencairan retensi 5%', ppk: 'Nanang Supriatna', picKontrak: 'Hamzah', tglKontrak: '2026-05-14', tglMulai: '2026-05-18', tglSelesaiKontrak: '2026-12-18', tglTargetBAST: '2026-12-18', nomorBAST: 'BA-141/DJPSDKP.3/PL.110/XII/2026', tglBAST: '2026-12-19', sumberDana: 'RM', adendumKe: 1, sisaHariKontrak: 0, statusTenggat: 'SELESAI_BAST', statusTenggatLabel: 'Selesai BAST', status: 'ACTIVE', timestamp: '2026-12-19T13:00:00Z' },
              { rowId: 'PKT-R2', periode: '2026-12-W3', divisiId: 'DIV-OPS', namaPaket: 'Pemeliharaan Berkala Sistem Radar & AIS Kapal Pengawas', paketId: 'PKT-2026-002', tahap: 'PELAKSANAAN', noKontrak: 'KTR-104/DJPSDKP.3/PPK/VII/2026', rekanan: 'PT Elektronika Maritim Mandiri', nilaiKontrak: 1240000000, progresFisik: 82, realisasiKeuangan: 744000000, kendala: 'Uji terima unit terakhir di Pangkalan Bitung', ppk: 'Nanang Supriatna', picKontrak: 'Oji', tglKontrak: '2026-07-08', tglMulai: '2026-07-12', tglSelesaiKontrak: '2027-01-05', tglTargetBAST: '2027-01-05', nomorBAST: '', tglBAST: '', sumberDana: 'RM', adendumKe: 0, sisaHariKontrak: 8, statusTenggat: 'KRITIS', statusTenggatLabel: 'Kritis (H-8)', status: 'ACTIVE', timestamp: '2026-12-21T10:30:00Z' },
              { rowId: 'PKT-R3', periode: '2026-12-W3', divisiId: 'DIV-TU', namaPaket: 'Pengadaan Seragam Dinas & Perlengkapan Awak Kapal', paketId: 'PKT-2026-003', tahap: 'SELESAI', noKontrak: 'KTR-042/DJPSDKP.3/PPK/III/2026', rekanan: 'CV Karya Bahari Konveksi', nilaiKontrak: 685000000, progresFisik: 100, realisasiKeuangan: 685000000, kendala: '', ppk: 'Nanang Supriatna', picKontrak: 'Hamzah', tglKontrak: '2026-03-10', tglMulai: '2026-03-15', tglSelesaiKontrak: '2026-09-30', tglTargetBAST: '2026-09-30', nomorBAST: 'BA-095/DJPSDKP.3/PL.110/IX/2026', tglBAST: '2026-09-28', sumberDana: 'RM', adendumKe: 0, sisaHariKontrak: 0, statusTenggat: 'SELESAI_BAST', statusTenggatLabel: 'Selesai BAST', status: 'ACTIVE', timestamp: '2026-10-02T09:00:00Z' },
              { rowId: 'PKT-R4', periode: '2026-12-W3', divisiId: 'DIV-OPS', namaPaket: 'Langganan Bandwidth Komunikasi Satelit VSAT Armada', paketId: 'PKT-2026-004', tahap: 'KONTRAK', noKontrak: 'KTR-119/DJPSDKP.3/PPK/X/2026', rekanan: 'PT Telekomunikasi Satelit Indonesia', nilaiKontrak: 960000000, progresFisik: 45, realisasiKeuangan: 288000000, kendala: '', ppk: 'Nanang Supriatna', picKontrak: 'Oji', tglKontrak: '2026-10-05', tglMulai: '2026-10-10', tglSelesaiKontrak: '2027-02-28', tglTargetBAST: '2027-02-28', nomorBAST: '', tglBAST: '', sumberDana: 'ABT', adendumKe: 0, sisaHariKontrak: 62, statusTenggat: 'ON_TRACK', statusTenggatLabel: 'Sesuai Jadwal', status: 'ACTIVE', timestamp: '2026-12-18T14:00:00Z' },
              { rowId: 'PKT-R5', periode: '2026-12-W3', divisiId: 'DIV-TU', namaPaket: 'Pengadaan Perangkat Workstation & Scanner Arsip TU', paketId: 'PKT-2026-005', tahap: 'PEMILIHAN', noKontrak: '', rekanan: '', nilaiKontrak: 345000000, progresFisik: 20, realisasiKeuangan: 0, kendala: 'Proses negosiasi e-Katalog LKPP', ppk: 'Nanang Supriatna', picKontrak: 'Hamzah', tglKontrak: '', tglMulai: '', tglSelesaiKontrak: '', tglTargetBAST: '2027-03-15', nomorBAST: '', tglBAST: '', sumberDana: 'RM', adendumKe: 0, sisaHariKontrak: 77, statusTenggat: 'ON_TRACK', statusTenggatLabel: 'Sesuai Jadwal', status: 'ACTIVE', timestamp: '2026-12-16T08:45:00Z' },
              { rowId: 'PKT-R6', periode: '2026-12-W3', divisiId: 'DIV-HAR', namaPaket: 'Jasa Konsultansi Review Dokumen Docking TA 2027', paketId: 'PKT-2026-006', tahap: 'PERSIAPAN', noKontrak: '', rekanan: '', nilaiKontrak: 215000000, progresFisik: 10, realisasiKeuangan: 0, kendala: 'Finalisasi HPS dan KAK', ppk: 'Nanang Supriatna', picKontrak: 'Oji', tglKontrak: '', tglMulai: '', tglSelesaiKontrak: '', tglTargetBAST: '2027-04-30', nomorBAST: '', tglBAST: '', sumberDana: 'RM', adendumKe: 0, sisaHariKontrak: 123, statusTenggat: 'ON_TRACK', statusTenggatLabel: 'Sesuai Jadwal', status: 'ACTIVE', timestamp: '2026-12-10T11:20:00Z' }
            ];
            self._onSuccess({
              success: true,
              data: {
                totalPaket: items.length,
                totalNilaiKontrak: 5295000000,
                totalRealisasiKeu: 3474500000,
                avgProgresFisik: 59.5,
                selesaiBastCount: 2,
                terlambatCount: 0,
                kritisCount: 1,
                onTrackCount: 3,
                adendumCount: 1,
                criticalDays: 14,
                picOptions: ['Hamzah', 'Nanang Supriatna', 'Oji'],
                items: items
              }
            });
          }, 5);
        },
        tataUsaha_getPegawai: function() {
          var self = this;
          setTimeout(function() {
            self._onSuccess({
              success: true,
              data: {
                totalPegawai: 504,
                totalDitPoa: 108,
                totalAwakArmada: 396,
                breakdown: {
                  PNS: { count: 310, percentage: 61.5 },
                  P3K: { count: 140, percentage: 27.8 },
                  P3K_PARUH_WAKTU: { count: 20, percentage: 4.0 },
                  PJLP: { count: 24, percentage: 4.8 },
                  MAGANG: { count: 10, percentage: 2.0 }
                },
                counts: { PNS: 310, P3K: 140, P3K_PARUH_WAKTU: 20, PJLP: 24, MAGANG: 10 },
                history: []
              }
            });
          }, 5);
        },
        tataUsaha_getKompetensi: function() {
          var self = this;
          setTimeout(function() {
            self._onSuccess({
              success: true,
              data: {
                disparitasCount: 2,
                disparitasList: [
                  { pegawaiId: 'PEG-9001', nama: 'MARUF', kelompokJabatan: 'Juru Masak', tingkatKelas: 'KELAS_II', kapalPenempatan: 'KP. Hiu 01', statusPenempatan: 'DIPERBANTUKAN_UPT', catatanDisparitas: 'Kiriman NAKHODA [2026-12-20]: Personel baru Juru Masak KELAS II — perlu lengkapi Jabatan Lengkap TU.' },
                  { pegawaiId: 'PEG-9002', nama: 'AGUS SALIM', kelompokJabatan: 'Juru Minyak', tingkatKelas: 'KELAS_I', kapalPenempatan: 'KP. Orca 03', statusPenempatan: 'DIPERBANTUKAN_UPT', catatanDisparitas: 'Kiriman NAKHODA [2026-12-22]: Mutasi kapal dari KP. Hiu 04 ke KP. Orca 03 — perlu verifikasi TU.' }
                ],
                periodeLabel: 'Semua Periode',
                kpi: {
                  totalPersonel: 6, totalDitPoa: 2, totalAwakArmada: 4,
                  totalAwakDek: 2, totalAwakMesin: 1, totalAwakPenunjang: 1,
                  avgKompetensiPct: 75.0, totalEvidenceFiles: 7, totalTrainingNeeds: 3, disparitasCount: 2
                },
                standarByGroup: {
                  'Juru Masak': [
                    { kode: 'TRN-JMK-01', nama: 'Basic Safety Training Fisheries (BST / BST-F)', kategori: 'SERTIFIKASI_LAUT', wajib: true },
                    { kode: 'TRN-JMK-02', nama: 'Sertifikat Koki Kapal / Ship Cook', kategori: 'SERTIFIKASI_LAUT', wajib: true }
                  ],
                  'Juru Minyak': [
                    { kode: 'TRN-JMY-01', nama: 'Basic Safety Training Fisheries (BST / BST-F)', kategori: 'SERTIFIKASI_LAUT', wajib: true },
                    { kode: 'TRN-JMY-02', nama: 'ATKAPIN III / Rating Mesin', kategori: 'SERTIFIKASI_LAUT', wajib: true }
                  ],
                  'Nahkoda': [
                    { kode: 'TRN-NKH-01', nama: 'ANKAPIN I / ANT-II', kategori: 'SERTIFIKASI_LAUT', wajib: true },
                    { kode: 'TRN-NKH-02', nama: 'Radar Simulator & ARPA', kategori: 'SERTIFIKASI_LAUT', wajib: true }
                  ],
                  'Arsiparis': [
                    { kode: 'TRN-ARS-01', nama: 'Diklat Fungsional Arsiparis Tingkat Ahli', kategori: 'TEKNIS_TU', wajib: true }
                  ]
                },
                filters: {
                  units: ['Dit. POA', 'Pangkalan PSDKP Jakarta', 'Pangkalan PSDKP Batam', 'Pangkalan PSDKP Bitung'],
                  kelompokJabatanList: ['Nahkoda', 'Juru Masak', 'Juru Minyak', 'Arsiparis', 'Analis Anggaran'],
                  rumpunList: ['MANAJEMEN', 'AWAK_DEK', 'AWAK_MESIN', 'PENUNJANG']
                },
                pegawaiList: [
                  { pegawaiId: 'PEG-9001', nip: '', nama: 'MARUF', unitKerja: 'AKP Pusat Diperbantukan — Pangkalan PSDKP Jakarta', lingkupData: 'AWAK_KAPAL_ARMADA', kelompokJabatan: 'Juru Masak', jabatanLengkap: 'Juru Masak', tingkatKelas: 'KELAS_II', rumpun: 'PENUNJANG', statusKepegawaian: 'PJLP', statusAktif: 'AKTIF', statusPenempatan: 'DIPERBANTUKAN_UPT', kapalPenempatan: 'KP. Hiu 01', ukuranBaju: 'XL', ukuranSepatu: '42', sumberSinkronisasi: 'PUSH_NAKHODA', statusKelengkapanTU: 'DISPARITAS_NAKHODA', catatanDisparitas: 'Kiriman NAKHODA [2026-12-20]: Personel baru Juru Masak — perlu lengkapi Jabatan Lengkap TU.', totalStandar: 2, totalLulus: 1, totalEvidence: 1, pctKompetensi: 50, statusGap: 'PROSES', isNonSkj: false, certifications: { 'TRN-JMK-01': { status: 'SUDAH_LULUS', nomorSertifikat: 'BST-2024-0912', tahun: 2024 } } },
                  { pegawaiId: 'PEG-9002', nip: '199103152023211004', nama: 'AGUS SALIM', unitKerja: 'Pangkalan PSDKP Batam', lingkupData: 'AWAK_KAPAL_ARMADA', kelompokJabatan: 'Juru Minyak', jabatanLengkap: 'Juru Minyak', tingkatKelas: 'KELAS_I', rumpun: 'AWAK_MESIN', statusKepegawaian: 'P3K_PARUH_WAKTU', statusAktif: 'AKTIF', statusPenempatan: 'DIPERBANTUKAN_UPT', kapalPenempatan: 'KP. Orca 03', ukuranBaju: 'L', ukuranSepatu: '41', sumberSinkronisasi: 'PUSH_NAKHODA', statusKelengkapanTU: 'DISPARITAS_NAKHODA', catatanDisparitas: 'Kiriman NAKHODA [2026-12-22]: Mutasi kapal ke KP. Orca 03 — perlu verifikasi TU.', totalStandar: 2, totalLulus: 1, totalEvidence: 1, pctKompetensi: 50, statusGap: 'PROSES', isNonSkj: false, certifications: { 'TRN-JMY-01': { status: 'SUDAH_LULUS', nomorSertifikat: 'BST-2023-4410', tahun: 2023 } } },
                  { pegawaiId: 'PEG-0001', nip: '198501012010011001', nama: 'SLAMET RIYADI', unitKerja: 'Pangkalan PSDKP Batam', lingkupData: 'AWAK_KAPAL_ARMADA', kelompokJabatan: 'Nahkoda', jabatanLengkap: 'Nakhoda Kapal Kelas I Kapal Pengawas Kelautan dan Perikanan', tingkatKelas: 'KELAS_I', rumpun: 'AWAK_DEK', statusKepegawaian: 'PNS', statusAktif: 'AKTIF', statusPenempatan: 'DIPERBANTUKAN_UPT', kapalPenempatan: 'KP. Orca 01', ukuranBaju: 'L', ukuranSepatu: '43', sumberSinkronisasi: 'MANUAL_TU', statusKelengkapanTU: 'LENGKAP', catatanDisparitas: '', totalStandar: 2, totalLulus: 2, totalEvidence: 2, pctKompetensi: 100, statusGap: 'LENGKAP', isNonSkj: false, certifications: { 'TRN-NKH-01': { status: 'SUDAH_LULUS', nomorSertifikat: 'ANK-I-2021-018', tahun: 2021 }, 'TRN-NKH-02': { status: 'SUDAH_LULUS', nomorSertifikat: 'RDR-2024-112', tahun: 2024 } } },
                  { pegawaiId: 'PEG-0002', nip: '198806242014022002', nama: 'DEWI ANGGRAINI', unitKerja: 'Dit. POA', lingkupData: 'DIT_POA', kelompokJabatan: 'Arsiparis', jabatanLengkap: 'Arsiparis Ahli Muda Subbagian Tata Usaha', tingkatKelas: '', rumpun: 'MANAJEMEN', statusKepegawaian: 'PNS', statusAktif: 'AKTIF', statusPenempatan: 'PUSAT_POA', kapalPenempatan: '', ukuranBaju: 'M', ukuranSepatu: '38', sumberSinkronisasi: 'MANUAL_TU', statusKelengkapanTU: 'LENGKAP', catatanDisparitas: '', totalStandar: 1, totalLulus: 1, totalEvidence: 1, pctKompetensi: 100, statusGap: 'LENGKAP', isNonSkj: false, certifications: { 'TRN-ARS-01': { status: 'SUDAH_LULUS', nomorSertifikat: 'ANRI-2023-882', tahun: 2023 } } },
                  { pegawaiId: 'PEG-0003', nip: '199009122022211007', nama: 'FAHMI AKBAR', unitKerja: 'Dit. POA', lingkupData: 'DIT_POA', kelompokJabatan: 'Analis Anggaran', jabatanLengkap: 'Analis Pengelolaan Keuangan APBN Ahli Pertama', tingkatKelas: '', rumpun: 'MANAJEMEN', statusKepegawaian: 'P3K', statusAktif: 'AKTIF', statusPenempatan: 'PUSAT_POA', kapalPenempatan: '', ukuranBaju: 'XL', ukuranSepatu: '42', sumberSinkronisasi: 'MANUAL_TU', statusKelengkapanTU: 'LENGKAP', catatanDisparitas: '', totalStandar: 1, totalLulus: 1, totalEvidence: 1, pctKompetensi: 100, statusGap: 'LENGKAP', isNonSkj: false, certifications: {} },
                  { pegawaiId: 'PEG-0004', nip: '', nama: 'NABILA PUTRI', unitKerja: 'Dit. POA', lingkupData: 'DIT_POA', kelompokJabatan: 'Taruna Magang', jabatanLengkap: 'Peserta Magang Administrasi Tata Usaha', tingkatKelas: '', rumpun: 'MANAJEMEN', statusKepegawaian: 'MAGANG', statusAktif: 'AKTIF', statusPenempatan: 'PUSAT_POA', kapalPenempatan: '', ukuranBaju: 'S', ukuranSepatu: '37', sumberSinkronisasi: 'MANUAL_TU', statusKelengkapanTU: 'LENGKAP', catatanDisparitas: '', totalStandar: 0, totalLulus: 0, totalEvidence: 0, pctKompetensi: 100, statusGap: 'LENGKAP', isNonSkj: true, certifications: {} }
                ]
              }
            });
          }, 5);
        },
        bmn_getMasters: function() {
          var self = this;
          setTimeout(function() { self._onSuccess({ success: true, data: { uptList: UPT_LIST, kategoriList: KAT_LIST } }); }, 5);
        },
        bmn_getSummary: function() {
          var self = this;
          setTimeout(function() {
            self._onSuccess({
              success: true,
              data: {
                totalUnit: 8, totalAsetGross: 332950000, totalNilaiBuku: 175155000,
                pctKelaikanFisik: 68.8, antreanHapusCount: 1, rusakBeratKandidatHapus: 1,
                pencatatan: { buku: { count: 7, nilaiBuku: 174205000 }, reguler: { count: 1, nilaiPerolehan: 950000 } },
                kondisi: { baik: { count: 5, pct: 62.5 }, rusakRingan: { count: 1, pct: 12.5 }, rusakBerat: { count: 2, pct: 25.0 } },
                uptCounts: { 'UPT-PUSAT-POA': 3, 'UPT-BTM': 1, 'UPT-JKT': 1, 'UPT-CLP': 1, 'UPT-BTG': 1, 'UPT-BNO': 1 },
                uptList: UPT_LIST.map(function(u, idx) {
                  return Object.assign({}, u, { total: idx === 0 ? 3 : 1, baik: idx === 0 ? 1 : 1, rusakRingan: idx === 1 ? 1 : 0, rusakBerat: idx === 0 ? 2 : 0, nilaiGross: idx === 0 ? 134000000 : 40000000, nilaiBuku: idx === 0 ? 18375000 : 30000000, antreanHapus: idx === 0 ? 1 : 0 });
                }),
                kendaraanSummary: {
                  totalKendaraan: 5, jatuhTempoCount: 2,
                  dueAlerts: [VEHICLES[1], VEHICLES[0]]
                }
              }
            });
          }, 5);
        },
        bmn_getAsetList: function() {
          var self = this;
          setTimeout(function() {
            self._onSuccess({ success: true, data: { items: ASET_ITEMS, totalCount: ASET_ITEMS.length, page: 1, pageSize: 25, totalPages: 1 } });
          }, 5);
        },
        bmn_getSaktiWorkspace: function() {
          var self = this;
          setTimeout(function() {
            var neracaItems = [
              { neracaId: 'NR-01', periodeLaporan: '2026-11-30', kodeAkun: '117111', uraianAkun: 'Barang Konsumsi & Persediaan Operasional', jumlahNilai: 412500000, kategoriNeraca: 'PERSEDIAAN', sumberDokumen: 'Neraca_SAKTI_Nov2026.pdf' },
              { neracaId: 'NR-02', periodeLaporan: '2026-11-30', kodeAkun: '132111', uraianAkun: 'Peralatan dan Mesin (Kapal, Navigasi, TI, Kendaraan)', jumlahNilai: 184250000000, kategoriNeraca: 'ASET_TETAP', sumberDokumen: 'Neraca_SAKTI_Nov2026.pdf' },
              { neracaId: 'NR-03', periodeLaporan: '2026-11-30', kodeAkun: '137111', uraianAkun: 'Akumulasi Penyusutan Peralatan dan Mesin', jumlahNilai: -72680000000, kategoriNeraca: 'AKUMULASI_PENYUSUTAN', sumberDokumen: 'Neraca_SAKTI_Nov2026.pdf' },
              { neracaId: 'NR-04', periodeLaporan: '2026-11-30', kodeAkun: '162151', uraianAkun: 'Software & Lisensi Sistem Pemantauan Armada', jumlahNilai: 2850000000, kategoriNeraca: 'ASET_TAK_BERWUJUD', sumberDokumen: 'Neraca_SAKTI_Nov2026.pdf' }
            ];
            var intraItems = [
              { rekapId: 'RK-01', periodeLaporan: '2026-11-30', jenisLaporan: 'INTRA', kodeAkun: '132111', uraianAkun: 'Peralatan dan Mesin', kodeBarang: '3020301001', uraianBarang: 'Kapal Pengawas Perikanan Kelas I-IV', satuan: 'Unit', kuantitasAwal: 34, nilaiAwal: 162400000000, kuantitasTambah: 1, nilaiTambah: 8500000000, kuantitasKurang: 0, nilaiKurang: 0, kuantitasAkhir: 35, nilaiAkhir: 170900000000 },
              { rekapId: 'RK-02', periodeLaporan: '2026-11-30', jenisLaporan: 'INTRA', kodeAkun: '132111', uraianAkun: 'Peralatan dan Mesin', kodeBarang: '3020102003', uraianBarang: 'Kendaraan Dinas Bermotor Perorangan & Operasional', satuan: 'Unit', kuantitasAwal: 14, nilaiAwal: 4120000000, kuantitasTambah: 2, nilaiTambah: 864000000, kuantitasKurang: 0, nilaiKurang: 0, kuantitasAkhir: 16, nilaiAkhir: 4984000000 },
              { rekapId: 'RK-03', periodeLaporan: '2026-11-30', jenisLaporan: 'INTRA', kodeAkun: '132111', uraianAkun: 'Peralatan dan Mesin', kodeBarang: '3100102001', uraianBarang: 'Komputer Unit & Perangkat Monitoring VMS', satuan: 'Unit', kuantitasAwal: 118, nilaiAwal: 3420000000, kuantitasTambah: 12, nilaiTambah: 312000000, kuantitasKurang: 6, nilaiKurang: 128500000, kuantitasAkhir: 124, nilaiAkhir: 3603500000 }
            ];
            var ekstraItems = [
              { rekapId: 'RK-04', periodeLaporan: '2026-11-30', jenisLaporan: 'EKSTRA', kodeAkun: '132111', uraianAkun: 'Peralatan dan Mesin (Ekstrakomptabel)', kodeBarang: '3050105007', uraianBarang: 'Meubelair & Kursi Kerja Kantor', satuan: 'Unit', kuantitasAwal: 86, nilaiAwal: 68800000, kuantitasTambah: 14, nilaiTambah: 13300000, kuantitasKurang: 4, nilaiKurang: 3200000, kuantitasAkhir: 96, nilaiAkhir: 78900000 }
            ];
            self._onSuccess({
              success: true,
              data: {
                periodeLaporan: '2026-11-30',
                neraca: {
                  items: neracaItems,
                  totals: {
                    persediaan: 412500000,
                    asetTetapBruto: 184250000000,
                    akumulasiPenyusutan: -72680000000,
                    asetTakBerwujudBruto: 2850000000,
                    nonOperasionalBruto: 0,
                    neracaBersih: 114832500000
                  }
                },
                rekapSakti: {
                  intra: intraItems,
                  ekstra: ekstraItems,
                  gabungan: intraItems.concat(ekstraItems),
                  totals: {
                    intra: { qAwal: 166, nAwal: 169940000000, qTambah: 15, nTambah: 9676000000, qKurang: 6, nKurang: 128500000, qAkhir: 175, nAkhir: 179487500000 },
                    ekstra: { qAwal: 86, nAwal: 68800000, qTambah: 14, nTambah: 13300000, qKurang: 4, nKurang: 3200000, qAkhir: 96, nAkhir: 78900000 }
                  }
                },
                kendaraan: {
                  items: VEHICLES,
                  dueAlerts: [VEHICLES[1], VEHICLES[0]],
                  totalCount: 5, roda4Count: 3, roda2Count: 2, dueCount: 2
                }
              }
            });
          }, 5);
        },
        bmn_getPenghapusanList: function() {
          var self = this;
          setTimeout(function() { self._onSuccess({ success: true, data: PENGHAPUSAN_LIST }); }, 5);
        },
        bmn_getHapusList: function() {
          var self = this;
          setTimeout(function() { self._onSuccess({ success: true, data: PENGHAPUSAN_LIST }); }, 5);
        },
        bmn_getAsetEligibleHapus: function() {
          var self = this;
          setTimeout(function() {
            self._onSuccess({
              success: true,
              data: [
                ASET_ITEMS[3],
                { asetId: 'BMN-2026-0011', kodeBarang: '3050204004', nup: '5', namaBarang: 'Printer Dot Matrix Lama', merekTipe: 'Epson LQ-2190', nilaiPerolehan: 8400000, nilaiBuku: 0, kondisi: 'RUSAK_BERAT', namaLokasi: 'Kantor Pusat Dit. POA (GMB IV Jakarta)', statusAset: 'AKTIF' }
              ]
            });
          }, 5);
        },
        bmn_getPenghapusanDetail: function(token, hpsId) {
          var self = this;
          var found = PENGHAPUSAN_LIST.find(function(x) { return x.penghapusanId === hpsId; }) || PENGHAPUSAN_LIST[1];
          setTimeout(function() {
            self._onSuccess({
              success: true,
              data: Object.assign({}, found, {
                usulan: found,
                items: [
                  { detailRowId: 'DTL-1', asetId: 'BMN-2026-0006', kodeBarang: '3060201005', nup: '4', namaBarang: 'Server Penyimpanan Data VMS Lama', merekTipe: 'HPE ProLiant DL360 Gen9', namaLokasi: 'Kantor Pusat Dit. POA', kondisiSaatUsul: 'RUSAK_BERAT', nilaiBukuSaatUsul: 0, statusAset: 'DALAM_PENGHAPUSAN' },
                  { detailRowId: 'DTL-2', asetId: 'BMN-2026-0014', kodeBarang: '3060201009', nup: '2', namaBarang: 'UPS Rak Server 6 kVA', merekTipe: 'APC Smart-UPS RT 6000', namaLokasi: 'Kantor Pusat Dit. POA', kondisiSaatUsul: 'RUSAK_BERAT', nilaiBukuSaatUsul: 0, statusAset: 'DALAM_PENGHAPUSAN' }
                ]
              })
            });
          }, 5);
        },
        nd_getInitData: function() {
          var self = this;
          setTimeout(function() {
            self._onSuccess({
              success: true,
              data: {
                config: {
                  unitPengolah: 'DJPSDKP.3',
                  namaKementerian: 'KEMENTERIAN KELAUTAN DAN PERIKANAN',
                  namaEselon1: 'DIREKTORAT JENDERAL PENGAWASAN SUMBER DAYA KELAUTAN DAN PERIKANAN',
                  namaEselon2: 'DIREKTORAT PENGENDALIAN OPERASI ARMADA',
                  alamatKop: 'JALAN MEDAN MERDEKA TIMUR NOMOR 16\\nJAKARTA 10110 KOTAK POS 4130 JKP 10041\\nTELEPON (021) 3519070 (LACAK), FAKSIMILE (021) 3520346\\nLAMAN www.kkp.go.id, SUREL ditjenpsdkp@kkp.go.id',
                  kotaSurat: 'Jakarta',
                  defaultDari: 'Kepala Subbagian Tata Usaha'
                },
                signers: [
                  { id: 'DIREKTUR_POA', label: 'Direktur Pengendalian Operasi Armada', jabatan: 'Direktur Pengendalian Operasi Armada', nama: 'DR. HENDRO PRAKOSO', nip: '197501012000031001', delegasiDefault: 'LANGSUNG' },
                  { id: 'KASUBBAG_TU', label: 'Kepala Subbagian Tata Usaha', jabatan: 'Kepala Subbagian Tata Usaha', nama: 'IRFAN MAULANA', nip: '198205152008011002', delegasiDefault: 'LANGSUNG' },
                  { id: 'PPK_POA', label: 'Pejabat Pembuat Komitmen (PPK)', jabatan: 'Pejabat Pembuat Komitmen Direktorat POA', nama: 'NANANG SUPRIATNA', nip: '198409202009121003', delegasiDefault: 'LANGSUNG' }
                ],
                klasifikasi: [
                  { kode: 'TU.210', label: 'TU.210 — Persuratan & Nota Dinas Umum', grup: 'Ketatausahaan' },
                  { kode: 'TU.330', label: 'TU.330 — Penyelenggaraan Rapat / Undangan', grup: 'Ketatausahaan' },
                  { kode: 'KU.210', label: 'KU.210 — Perbendaharaan, Tagihan & SPJ', grup: 'Keuangan' },
                  { kode: 'KP.210', label: 'KP.210 — Penugasan, Mutasi & Penempatan SDM', grup: 'Kepegawaian' },
                  { kode: 'PL.110', label: 'PL.110 — Pengadaan Barang/Jasa & BAST Paket', grup: 'Perlengkapan & BMN' },
                  { kode: 'PL.210', label: 'PL.210 — Pemeliharaan Sarpras & Pajak Kendaraan (STNK)', grup: 'Perlengkapan & BMN' },
                  { kode: 'PL.310', label: 'PL.310 — Inventarisasi, Penempatan & Penghapusan BMN', grup: 'Perlengkapan & BMN' }
                ],
                jenisMeta: {
                  NOTA_DINAS: { label: 'Nota Dinas', defaultKlasifikasi: 'TU.210', defaultSifat: 'BIASA', derajatPrefix: 'B' },
                  SURAT_DINAS: { label: 'Surat Dinas Keluar', defaultKlasifikasi: 'TU.210', defaultSifat: 'BIASA', derajatPrefix: 'B' },
                  UNDANGAN: { label: 'Surat Undangan Rapat', defaultKlasifikasi: 'TU.330', defaultSifat: 'PENTING', derajatPrefix: 'B' },
                  SURAT_TUGAS: { label: 'Surat Tugas (ST)', defaultKlasifikasi: 'KP.210', defaultSifat: 'BIASA', derajatPrefix: 'ST' },
                  BAST_PAKET: { label: 'BAST & BAPP Paket', defaultKlasifikasi: 'PL.110', defaultSifat: 'BIASA', derajatPrefix: 'BA' },
                  BAST_BMN: { label: 'BAST Penempatan BMN', defaultKlasifikasi: 'PL.310', defaultSifat: 'BIASA', derajatPrefix: 'BA' },
                  NODIN_STNK: { label: 'Nodin Pajak / STNK', defaultKlasifikasi: 'PL.210', defaultSifat: 'SEGERA', derajatPrefix: 'B' },
                  SPJ_BUNDLE: { label: 'Bundel SPJ & Kuitansi', defaultKlasifikasi: 'KU.210', defaultSifat: 'BIASA', derajatPrefix: 'B' }
                },
                kpi: { totalTahunIni: 142, draftCount: 18, menungguTteCount: 9, finalTteCount: 115 },
                nextNomorUrut: 143
              }
            });
          }, 5);
        },
        nd_getList: function() {
          var self = this;
          setTimeout(function() {
            self._onSuccess({
              success: true,
              data: { items: NASKAH_ITEMS, total: NASKAH_ITEMS.length, kpi: { totalAktif: 142, draftCount: 18, menungguTteCount: 9, finalTteCount: 115 } }
            });
          }, 5);
        },
        nd_getNextNumberPreview: function() {
          var self = this;
          setTimeout(function() {
            self._onSuccess({ success: true, data: { nomorNaskah: 'B.143/DJPSDKP.3/TU.210/XII/2026', nomorUrut: 143 } });
          }, 5);
        }
      };

      function createRunner(onSuccess, onFailure) {
        var runner = { _onSuccess: onSuccess || function(){}, _onFailure: onFailure || function(){} };
        runner.withSuccessHandler = function(f) { return createRunner(f, this._onFailure); };
        runner.withFailureHandler = function(f) { return createRunner(this._onSuccess, f); };
        Object.keys(rpcHandlers).forEach(function(fn) {
          runner[fn] = function() {
            rpcHandlers[fn].apply(runner, Array.prototype.slice.call(arguments));
          };
        });
        return new Proxy(runner, {
          get: function(target, prop) {
            if (prop in target) return target[prop];
            return function() {
              console.warn('[MOCK UNHANDLED RPC]', prop);
              setTimeout(function() { target._onSuccess({ success: true, data: [] }); }, 5);
            };
          }
        });
      }

      window.google = { script: { run: createRunner() } };
    })();
  </script>
  `;

  indexHtml = indexHtml.replace('<head>', '<head>' + mockHeadScript);
  const includeRegex = /<\?!=\s*html_include\(['"]([^'"]+)['"]\);\s*\?>/g;
  indexHtml = indexHtml.replace(includeRegex, (match, relPath) => {
    const fullPath = path.join(ROOT_DIR, relPath.endsWith('.html') ? relPath : relPath + '.html');
    return fs.existsSync(fullPath) ? fs.readFileSync(fullPath, 'utf8') : '';
  });
  return indexHtml;
}

async function waitQuiet(page, ms = 500) {
  await page.waitForTimeout(ms);
}

async function snap(page, filename, opts = {}) {
  const filePath = path.join(OUT_DIR, filename);
  if (opts.selector) {
    const el = page.locator(opts.selector).first();
    await el.waitFor({ state: 'visible', timeout: 8000 });
    await page.waitForTimeout(250);
    await el.screenshot({ path: filePath });
  } else {
    await page.screenshot({ path: filePath, fullPage: !!opts.fullPage, clip: opts.clip });
  }
  console.log('  [OK] ' + filename);
}

async function main() {
  const htmlContent = buildMockHtml();
  const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(htmlContent);
  });

  await new Promise((resolve) => server.listen(PORT, resolve));
  const browser = await pw.chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 2
    });
    const page = await context.newPage();
    page.on('pageerror', (e) => console.error('[PAGEERROR]', e.message));

    const fix3 = process.argv.includes('--fix3');
    if (fix3) {
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.evaluate(() => { sessionStorage.setItem('patra_token', 'DEMO-TOKEN-MANUAL'); });
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => {});
      await page.waitForSelector('#mod-nav-pegawai', { timeout: 15000 });

      // Fix 13 & 15 (Kepegawaian Modals)
      await page.click('#mod-nav-pegawai');
      await waitQuiet(page, 1000);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.evaluate(() => {
        if (typeof _tuOpenPegawaiMasterModal === 'function') _tuOpenPegawaiMasterModal('PEG-9001');
      });
      await waitQuiet(page, 500);
      await page.locator('#modal-tu-pegawai-master:not(.n-hidden) .n-modal, #page-content #modal-tu-pegawai-master:not(.n-hidden) .n-modal').first().screenshot({ path: path.join(OUT_DIR, '13_modal_pegawai_master.png') });
      console.log('  [OK] 13_modal_pegawai_master.png');
      await page.evaluate(() => { if (typeof closeModal === 'function') closeModal('modal-tu-pegawai-master'); });
      await waitQuiet(page, 250);

      await page.evaluate(() => {
        if (typeof _tuOpenPegawaiDetailModal === 'function') _tuOpenPegawaiDetailModal('PEG-0001');
      });
      await waitQuiet(page, 550);
      await page.locator('#modal-tu-pegawai-detail:not(.n-hidden) .n-modal, #page-content #modal-tu-pegawai-detail:not(.n-hidden) .n-modal').first().screenshot({ path: path.join(OUT_DIR, '15_modal_pegawai_detail.png') });
      console.log('  [OK] 15_modal_pegawai_detail.png');
      await page.evaluate(() => { if (typeof closeModal === 'function') closeModal('modal-tu-pegawai-detail'); });

      // Fix 23 (Detail Usulan Penghapusan 5-Tahap)
      await page.click('#mod-nav-bmn');
      await waitQuiet(page, 1000);
      await page.evaluate(() => {
        if (typeof _simanpoaSwitchPillar === 'function') _simanpoaSwitchPillar('pengelolaan');
        setTimeout(() => { document.querySelector('#page-content #simanpoa-subtab-usulan')?.click(); }, 150);
      });
      await waitQuiet(page, 900);
      await page.evaluate(() => {
        if (typeof _bmnOpenDetailHapusModal === 'function') _bmnOpenDetailHapusModal('HPS-2026-0002');
      });
      await waitQuiet(page, 600);
      await page.locator('#modal-bmn-detail-hapus:not(.n-hidden) .n-modal, #page-content #modal-bmn-detail-hapus:not(.n-hidden) .n-modal').first().screenshot({ path: path.join(OUT_DIR, '23_modal_detail_hapus.png') });
      console.log('  [OK] 23_modal_detail_hapus.png');
      console.log('FIX3 SCREENSHOTS UPDATED!');
      return;
    }

    const adminOnly = process.argv.includes('--admin-only');
    if (adminOnly) {
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.evaluate(() => { sessionStorage.setItem('patra_token', 'DEMO-TOKEN-MANUAL'); });
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => {});
      await page.waitForSelector('#mod-nav-anggaran', { timeout: 15000 });
      await waitQuiet(page, 600);
      await page.evaluate(() => { if (typeof _handleMenuNav === 'function') _handleMenuNav('kelola-akun'); });
      await waitQuiet(page, 1000);
      await snap(page, '27_admin_panel.png', { clip: { x: 0, y: 0, width: 1440, height: 860 } });
      await page.evaluate(() => { if (typeof _adnSwitch === 'function') _adnSwitch('reminder'); });
      await waitQuiet(page, 700);
      await snap(page, '27b_admin_stnk_config.png', { clip: { x: 0, y: 0, width: 1440, height: 860 } });
      console.log('ADMIN SCREENSHOTS UPDATED!');
      return;
    }

    // 1. Auth screens (before session token)
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => {});
    await waitQuiet(page, 800);
    await page.evaluate(() => {
      document.getElementById('n-loading')?.classList.add('n-hidden');
      document.getElementById('auth-wrapper')?.classList.remove('n-hidden');
      if (typeof showAuthView === 'function') showAuthView('login');
    });
    await waitQuiet(page, 400);
    await snap(page, '01_login.png', { clip: { x: 220, y: 80, width: 1000, height: 740 } });

    await page.evaluate(() => { if (typeof showAuthView === 'function') showAuthView('register'); });
    await waitQuiet(page, 400);
    await snap(page, '02_register.png', { clip: { x: 220, y: 40, width: 1000, height: 820 } });

    // 2. Authenticated Session — Dashboard Realisasi Anggaran
    await page.evaluate(() => {
      sessionStorage.setItem('patra_token', 'DEMO-TOKEN-MANUAL');
    });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => {});
    await page.waitForSelector('#mod-nav-anggaran', { timeout: 15000 });
    await waitQuiet(page, 1800);

    async function snapModal(overlayId, filename, openerFn) {
      await page.evaluate(openerFn);
      await waitQuiet(page, 500);
      const sel = `#${overlayId}:not(.n-hidden) .n-modal, #page-content #${overlayId}:not(.n-hidden) .n-modal`;
      const loc = page.locator(sel).first();
      await loc.waitFor({ state: 'visible', timeout: 8000 });
      await waitQuiet(page, 250);
      await loc.screenshot({ path: path.join(OUT_DIR, filename) });
      console.log('  [OK] ' + filename);
      await page.evaluate((id) => {
        if (typeof closeModal === 'function') closeModal(id);
        document.querySelectorAll('#' + id).forEach((el) => el.classList.add('n-hidden'));
      }, overlayId);
      await waitQuiet(page, 200);
    }

    // Topbar & Hero Dashboard Anggaran
    await snap(page, '03_topbar_nav.png', { clip: { x: 0, y: 0, width: 1440, height: 175 } });
    await snap(page, '04_anggaran_dashboard.png', { clip: { x: 0, y: 0, width: 1440, height: 900 } });

    // Scroll down to show Kurva-S charts cleanly
    await page.evaluate(() => {
      const el = document.querySelector('#page-content #tu-chart-tren');
      if (el) el.closest('.content-section')?.scrollIntoView({ block: 'start' });
      else window.scrollTo(0, 420);
    });
    await waitQuiet(page, 600);
    await snap(page, '04b_anggaran_kurva.png', { clip: { x: 0, y: 120, width: 1440, height: 740 } });
    await page.evaluate(() => window.scrollTo(0, 0));
    await waitQuiet(page, 300);

    // Modals Anggaran
    await snapModal('modal-tu-pagu', '05_modal_pagu.png', () => {
      if (typeof tuOpenPaguModal === 'function') tuOpenPaguModal();
      else if (typeof openModal === 'function') openModal('modal-tu-pagu');
    });
    await snapModal('modal-tu-form', '06_modal_realisasi.png', () => {
      if (typeof tuOpenForm === 'function') tuOpenForm();
      else if (typeof openModal === 'function') openModal('modal-tu-form');
    });
    await snapModal('modal-tu-import-realisasi', '07_modal_import_realisasi.png', () => {
      if (typeof _tuOpenImportRealisasiModal === 'function') _tuOpenImportRealisasiModal();
      else if (typeof openModal === 'function') openModal('modal-tu-import-realisasi');
    });
    await snapModal('modal-tu-revisi', '08_modal_revisi.png', () => {
      if (typeof tuOpenRevisi === 'function') tuOpenRevisi('TU-2026-W51');
      else if (typeof openModal === 'function') openModal('modal-tu-revisi');
    });

    // 3. Modul Paket Pengadaan
    await page.click('#mod-nav-paket');
    await waitQuiet(page, 1000);
    await snap(page, '09_paket_dashboard.png', { clip: { x: 0, y: 0, width: 1440, height: 900 } });

    await snapModal('modal-tu-paket-form', '10_modal_paket_form.png', () => {
      if (typeof tuOpenPaketForm === 'function') tuOpenPaketForm();
      else if (typeof _tuOpenPaketForm === 'function') _tuOpenPaketForm();
      else if (typeof openModal === 'function') openModal('modal-tu-paket-form');
    });
    await snapModal('modal-tu-paket-import', '11_modal_paket_import.png', () => {
      if (typeof tuOpenPaketImport === 'function') tuOpenPaketImport();
      else if (typeof _tuOpenPaketImportModal === 'function') _tuOpenPaketImportModal();
      else if (typeof openModal === 'function') openModal('modal-tu-paket-import');
    });

    // 4. Modul Kepegawaian
    await page.click('#mod-nav-pegawai');
    await waitQuiet(page, 1100);
    await snap(page, '12_pegawai_dashboard.png', { clip: { x: 0, y: 0, width: 1440, height: 900 } });

    await page.evaluate(() => {
      const b = document.querySelector('#page-content #tu-nakhoda-disparity-banner');
      if (b) {
        const y = b.getBoundingClientRect().top + window.scrollY - 190;
        window.scrollTo(0, Math.max(0, y));
      }
    });
    await waitQuiet(page, 400);
    await snap(page, '14_pegawai_disparitas.png', { clip: { x: 0, y: 155, width: 1440, height: 700 } });
    await page.evaluate(() => window.scrollTo(0, 0));

    await snapModal('modal-tu-pegawai-master', '13_modal_pegawai_master.png', () => {
      const btn = document.querySelector('#page-content #tu-peg-dir-tbody button');
      if (typeof _tuOpenPegawaiMasterModal === 'function') _tuOpenPegawaiMasterModal('PEG-9001');
      else if (btn) btn.click();
      else if (typeof openModal === 'function') openModal('modal-tu-pegawai-master');
    });
    await snapModal('modal-tu-pegawai-detail', '15_modal_pegawai_detail.png', () => {
      if (typeof _tuOpenPegawaiDetail === 'function') _tuOpenPegawaiDetail('PEG-0001');
      else if (typeof openModal === 'function') openModal('modal-tu-pegawai-detail');
    });

    // 5. Modul SIMANPOA (BMN)
    await page.click('#mod-nav-bmn');
    await waitQuiet(page, 1200);

    await page.evaluate(() => { document.querySelector('#page-content #simanpoa-subtab-neraca')?.click(); });
    await waitQuiet(page, 600);
    await snap(page, '16_simanpoa_neraca.png', { clip: { x: 0, y: 0, width: 1440, height: 900 } });

    await snapModal('modal-simanpoa-sakti-pdf', '17_modal_sakti_sync.png', () => {
      if (typeof _simanpoaOpenSaktiSyncModal === 'function') _simanpoaOpenSaktiSyncModal();
      else if (typeof openModal === 'function') openModal('modal-simanpoa-sakti-pdf');
    });

    await page.evaluate(() => { document.querySelector('#page-content #simanpoa-subtab-register')?.click(); });
    await waitQuiet(page, 1000);
    await snap(page, '18_simanpoa_register.png', { clip: { x: 0, y: 0, width: 1440, height: 900 } });

    await snapModal('modal-bmn-form', '19_modal_bmn_form.png', () => {
      if (typeof _bmnSwitchView === 'function') _bmnSwitchView('form');
      else if (typeof openModal === 'function') openModal('modal-bmn-form');
    });

    await page.evaluate(() => { document.querySelector('#page-content #simanpoa-subtab-kendaraan')?.click(); });
    await waitQuiet(page, 700);
    await snap(page, '20_simanpoa_kendaraan.png', { clip: { x: 0, y: 0, width: 1440, height: 900 } });

    await snapModal('modal-simanpoa-kendaraan-form', '21_modal_kendaraan_ocr.png', () => {
      if (typeof _simanpoaOpenKendaraanForm === 'function') _simanpoaOpenKendaraanForm();
      else if (typeof _simanpoaOpenKendaraanModal === 'function') _simanpoaOpenKendaraanModal();
      else if (typeof openModal === 'function') openModal('modal-simanpoa-kendaraan-form');
    });

    await page.evaluate(() => {
      if (typeof _simanpoaSwitchPillar === 'function') _simanpoaSwitchPillar('pengelolaan');
      setTimeout(() => { document.querySelector('#page-content #simanpoa-subtab-usulan')?.click(); }, 150);
    });
    await waitQuiet(page, 900);
    await snap(page, '22_simanpoa_usulan_hapus.png', { clip: { x: 0, y: 0, width: 1440, height: 900 } });

    await snapModal('modal-bmn-detail-hapus', '23_modal_detail_hapus.png', () => {
      if (typeof _bmnOpenDetailHapus === 'function') _bmnOpenDetailHapus('HPS-2026-0002');
      else if (typeof openModal === 'function') openModal('modal-bmn-detail-hapus');
    });

    // 6. Modul Persuratan & Naskah Dinas (keluar dulu dari mode workspace SIMANPOA)
    await page.evaluate(() => {
      if (typeof _simanpoaExitToPatra === 'function') _simanpoaExitToPatra();
    });
    await waitQuiet(page, 400);
    await page.click('#mod-nav-naskah');
    await waitQuiet(page, 1000);
    await snap(page, '25_naskah_dashboard.png', { clip: { x: 0, y: 0, width: 1440, height: 900 } });

    await snapModal('modal-nd-config', '24_modal_nd_config.png', () => {
      if (typeof _ndOpenConfigModal === 'function') _ndOpenConfigModal();
      else if (typeof openModal === 'function') openModal('modal-nd-config');
    });

    await snapModal('modal-nd-composer', '26_modal_nd_composer.png', () => {
      if (typeof _ndOpenComposer === 'function') _ndOpenComposer('NOTA_DINAS');
      else if (typeof openModal === 'function') openModal('modal-nd-composer');
      setTimeout(() => {
        const yth = document.querySelector('#modal-nd-composer #nd-c-tujuan, #nd-c-tujuan');
        const hal = document.querySelector('#modal-nd-composer #nd-c-perihal, #nd-c-perihal');
        const isi = document.querySelector('#modal-nd-composer #nd-c-isi, #nd-c-isi');
        if (yth) yth.value = 'Direktur Pengendalian Operasi Armada';
        if (hal) hal.value = 'Laporan Realisasi Anggaran dan Progres Paket Minggu IV Desember 2026';
        if (isi) isi.value = 'Sehubungan dengan pelaksanaan kegiatan Subbagian Tata Usaha Direktorat POA Tahun Anggaran 2026, bersama ini kami sampaikan ringkasan capaian realisasi anggaran SP2D sebesar 78,0% dan penyelesaian 2 paket pengadaan melalui BAST.';
        if (typeof _ndRenderLivePreview === 'function') _ndRenderLivePreview();
      }, 200);
    });

    // 7. Panel Administrasi
    await page.evaluate(() => {
      if (typeof _handleMenuNav === 'function') _handleMenuNav('kelola-akun');
    });
    await waitQuiet(page, 900);
    await snap(page, '27_admin_panel.png', { clip: { x: 0, y: 0, width: 1440, height: 860 } });

    await page.evaluate(() => { if (typeof _adnSwitch === 'function') _adnSwitch('reminder'); });
    await waitQuiet(page, 700);
    await snap(page, '27b_admin_stnk_config.png', { clip: { x: 0, y: 0, width: 1440, height: 860 } });

    console.log('ALL SCREENSHOTS CAPTURED SUCCESSFULLY!');
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
