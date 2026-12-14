const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ndSvc = require('../services/NaskahDinasService.js');

function loadNDPrint() {
  const html = fs.readFileSync(path.join(__dirname, '..', 'html', 'Script_Print.html'), 'utf8');
  const m = html.match(/<script>([\s\S]*)<\/script>/);
  assert.ok(m, 'Script_Print.html harus memiliki tag <script>');
  const sandbox = { window: {}, globalThis: {} };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(m[1], sandbox, { filename: 'Script_Print.html' });
  return sandbox.NDPrint;
}

test('NaskahDinas — konversi bulan Romawi & format nomor baku Permen KP 13/2025 + 9/2021', () => {
  assert.equal(ndSvc.nd_monthToRoman(1), 'I');
  assert.equal(ndSvc.nd_monthToRoman(8), 'VIII');
  assert.equal(ndSvc.nd_monthToRoman(12), 'XII');

  assert.equal(
    ndSvc.nd_formatNomorNaskah('UNDANGAN', 'PENTING', 1, 'DJPSDKP.3', 'TU.330', '2026-12-14'),
    'B.001/DJPSDKP.3/TU.330/XII/2026'
  );
  assert.equal(
    ndSvc.nd_formatNomorNaskah('SURAT_TUGAS', 'BIASA', 12, 'PSDKP.2', 'KP.210', '2026-04-05'),
    'ST-012/PSDKP.2/KP.210/IV/2026'
  );
  assert.equal(
    ndSvc.nd_formatNomorNaskah('BAST_PAKET', 'BIASA', 5, 'DJPSDKP.3', 'PL.110', '2026-08-20'),
    'BA-005/DJPSDKP.3/PL.110/VIII/2026'
  );
  assert.equal(
    ndSvc.nd_formatNomorNaskah('SURAT_DINAS', 'RAHASIA', 2, 'DJPSDKP.3', 'PW.340', '2026-11-01'),
    'R.002/DJPSDKP.3/PW.340/XI/2026'
  );
});

test('NaskahDinas — terbilang Rupiah akurat untuk nominal SPJ & kontrak', () => {
  assert.equal(ndSvc.nd_terbilangRupiah(0), 'Nol Rupiah');
  assert.equal(ndSvc.nd_terbilangRupiah(1079000), 'Satu Juta Tujuh Puluh Sembilan Ribu Rupiah');
  assert.equal(ndSvc.nd_terbilangRupiah(1395000000), 'Satu Miliar Tiga Ratus Sembilan Puluh Lima Juta Rupiah');
});

test('NaskahDinas — validator kronologi tanggal SPJ mendeteksi urutan tidak sah', () => {
  const ok = ndSvc.nd_validateSpjChronology({
    tglNodin: '2026-11-01',
    tglSuratTugas: '2026-11-02',
    tglKontrak: '2026-11-02',
    tglBast: '2026-11-10',
    tglKuitansi: '2026-11-11'
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.errors.length, 0);

  const badNodin = ndSvc.nd_validateSpjChronology({
    tglNodin: '2026-11-15',
    tglSuratTugas: '2026-11-10',
    tglKuitansi: '2026-11-16'
  });
  assert.equal(badNodin.valid, false);
  assert.ok(badNodin.errors.some(e => e.includes('Nota Dinas')));

  const badBast = ndSvc.nd_validateSpjChronology({
    tglKontrak: '2026-11-10',
    tglBast: '2026-11-05'
  });
  assert.equal(badBast.valid, false);
  assert.ok(badBast.errors.some(e => e.includes('BAST')));

  const warnKuitansi = ndSvc.nd_validateSpjChronology({
    tglKontrak: '2026-11-01',
    tglBast: '2026-11-10',
    tglKuitansi: '2026-11-08'
  });
  assert.equal(warnKuitansi.valid, true);
  assert.ok(warnKuitansi.warnings.length > 0);
});

test('NDPrint — render 8 jenis naskah baku Permen KP 13/2025 tanpa bocoran enum mentah', () => {
  const NDPrint = loadNDPrint();
  const cfg = {
    unitPengolah: 'DJPSDKP.3',
    namaKementerian: 'KEMENTERIAN KELAUTAN DAN PERIKANAN',
    namaEselon1: 'DIREKTORAT JENDERAL PENGAWASAN SUMBER DAYA KELAUTAN DAN PERIKANAN',
    namaEselon2: 'DIREKTORAT PENGENDALIAN OPERASI ARMADA',
    kotaSurat: 'Jakarta'
  };

  const cases = [
    { jenisNaskah: 'NOTA_DINAS', nomorNaskah: 'B.001/DJPSDKP.3/TU.210/XII/2026', perihal: 'Laporan Mingguan', tanggalNaskah: '2026-12-14', expected: 'NOTA DINAS' },
    { jenisNaskah: 'SURAT_DINAS', nomorNaskah: 'B.002/DJPSDKP.3/TU.210/XII/2026', perihal: 'Koordinasi Operasional', tanggalNaskah: '2026-12-14', tujuanYth: 'Kepala Pangkalan PSDKP Batam', expected: 'Kepala Pangkalan PSDKP Batam' },
    { jenisNaskah: 'UNDANGAN', nomorNaskah: 'B.003/DJPSDKP.3/TU.330/XII/2026', perihal: 'Rapat Evaluasi DIPA', tanggalNaskah: '2026-12-14', payload: { tglAcara: '2026-12-16', waktuAcara: '09.00 WIB', peserta: [{ nama: 'BUDI SANTOSO', jabatan: 'Analis Anggaran' }] }, expected: 'PEJABAT/PEGAWAI YANG DIUNDANG' },
    { jenisNaskah: 'SURAT_TUGAS', nomorNaskah: 'ST-004/DJPSDKP.3/KP.210/XII/2026', perihal: 'Supervisi BMN', tanggalNaskah: '2026-12-14', payload: { peserta: [{ nama: 'YUNAN KURNIA EDY', nip: '198801012014021001', jabatan: 'Staf TU' }], lokasiTugas: 'Pangkalan PSDKP Bitung' }, expected: 'MEMBERI TUGAS' },
    { jenisNaskah: 'BAST_PAKET', nomorNaskah: 'BA-005/DJPSDKP.3/PL.110/XII/2026', perihal: 'Pengadaan BBM', tanggalNaskah: '2026-12-14', payload: { namaPaket: 'Pengadaan BBM KP', rekanan: 'PT Pertamina', nilaiKontrak: 100000000 }, expected: 'Seratus Juta Rupiah' },
    { jenisNaskah: 'BAST_BMN', nomorNaskah: 'BA-006/DJPSDKP.3/PL.310/XII/2026', perihal: 'Penempatan Laptop', tanggalNaskah: '2026-12-14', payload: { items: [{ kodeBarang: '3100102001', nup: '1', namaBarang: 'Laptop', kondisi: 'RUSAK_BERAT', nilaiPerolehan: 15000000 }] }, expected: 'Rusak Berat' },
    { jenisNaskah: 'NODIN_STNK', nomorNaskah: 'B.007/DJPSDKP.3/PL.210/XII/2026', perihal: 'Biaya Pajak B 5594 TJC', tanggalNaskah: '2026-12-14', payload: { noPolisi: 'B 5594 TJC', estimasiBiaya: 1079000, tglPajakTahunan: '2027-11-01' }, expected: 'B 5594 TJC' },
    { jenisNaskah: 'USULAN_PENGHAPUSAN', nomorNaskah: 'B.008/DJPSDKP.3/PL.310/XII/2026', perihal: 'Usulan Penghapusan', tanggalNaskah: '2026-12-14', payload: { items: [{ kodeBarang: '3050101', nup: '2', namaBarang: 'Kursi Rusak', kondisi: 'RUSAK_BERAT', nilaiPerolehan: 1200000, nilaiBuku: 0 }] }, expected: 'Usulan Penghapusan' },
    { jenisNaskah: 'SPJ_BUNDLE', nomorNaskah: 'B.009/DJPSDKP.3/KU.210/XII/2026', perihal: 'Pembayaran Rapat', tanggalNaskah: '2026-12-14', payload: { nominalSpj: 5500000, penerimaBayar: 'Hotel Bahari' }, expected: 'Lima Juta Lima Ratus Ribu Rupiah' }
  ];

  for (const c of cases) {
    const out = NDPrint.buildDocumentHtml(c, cfg);
    assert.ok(out.includes('KEMENTERIAN KELAUTAN DAN PERIKANAN'), `Kop KKP wajib muncul pada ${c.jenisNaskah}`);
    assert.ok(out.includes(c.expected), `Teks "${c.expected}" wajib muncul pada ${c.jenisNaskah}`);
    assert.ok(!out.includes('RUSAK_BERAT'), `Enum mentah RUSAK_BERAT tidak boleh bocor pada ${c.jenisNaskah}`);
  }
});
