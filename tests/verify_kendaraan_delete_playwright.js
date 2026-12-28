/**
 * tests/verify_kendaraan_delete_playwright.js
 * End-to-End Playwright Verification for Hapus Kendaraan Dinas feature
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('node:assert/strict');
const pw = require('/home/pinefeast/node_modules/playwright');

const PORT = 4323;
const ROOT_DIR = path.resolve(__dirname, '..');

function buildHtml() {
  let indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'html/Index.html'), 'utf8');

  const mockHeadScript = `
  <script>
    (function() {
      var vehicleStore = [
        {
          rowId: 'ROW-VEH-1',
          asetId: 'BMN-VEH-001',
          kodeBarang: '3020102003',
          nup: '1',
          namaBarang: 'Mobil Dinas Operasional',
          merekTipe: 'Toyota Innova Zenix',
          jenisKendaraan: 'RODA_4',
          noPolisi: 'B 1042 PQA',
          lokasiId: 'UPT-PUSAT-POA',
          lokasiDetailRuangan: 'Garasi GMB IV',
          pemegangNama: 'BUDI SANTOSO',
          pemegangJabatan: 'Pengemudi TU',
          pemegangNoHp: '081234567890',
          nomorRangka: 'MHFJW8EM00001',
          nomorMesin: '2NRFE00001',
          tahunPembuatan: '2023',
          nomorBpkb: 'P-012345',
          warnaKendaraan: 'Hitam',
          kategoriPencatatan: 'BUKU',
          kodeKategori: 'KAT-KENDARAAN',
          tanggalPerolehan: '2023-05-10',
          nilaiPerolehan: 420000000,
          nilaiBuku: 310000000,
          kondisi: 'BAIK',
          statusAset: 'AKTIF',
          penghapusanId: '',
          tglPajakTahunan: '2027-06-15',
          tglStnkLimaTahunan: '2029-06-15',
          fotoStnkEvidenceId: '',
          stnkVerified: 'YA',
          stnkStatus: { statusReminder: 'AMAN', diffPajak: 180, minDays: 180 }
        },
        {
          rowId: 'ROW-VEH-2',
          asetId: 'BMN-VEH-002',
          kodeBarang: '3020104001',
          nup: '1',
          namaBarang: 'Sepeda Motor Patroli',
          merekTipe: 'Honda Vario 160',
          jenisKendaraan: 'RODA_2',
          noPolisi: 'B 5594 TJC',
          lokasiId: 'UPT-PUSAT-POA',
          lokasiDetailRuangan: 'Parkir Motor GMB IV',
          pemegangNama: 'ANDI WIJAYA',
          pemegangJabatan: 'Staf TU',
          pemegangNoHp: '081298765432',
          nomorRangka: 'MH1KF00002',
          nomorMesin: 'KF00002',
          tahunPembuatan: '2024',
          nomorBpkb: 'P-098765',
          warnaKendaraan: 'Putih',
          kategoriPencatatan: 'BUKU',
          kodeKategori: 'KAT-KENDARAAN',
          tanggalPerolehan: '2024-02-10',
          nilaiPerolehan: 28000000,
          nilaiBuku: 21000000,
          kondisi: 'BAIK',
          statusAset: 'AKTIF',
          penghapusanId: '',
          tglPajakTahunan: '2027-08-20',
          tglStnkLimaTahunan: '2029-08-20',
          fotoStnkEvidenceId: '',
          stnkVerified: 'YA',
          stnkStatus: { statusReminder: 'AMAN', diffPajak: 245, minDays: 245 }
        },
        {
          rowId: 'ROW-VEH-3',
          asetId: 'BMN-VEH-003',
          kodeBarang: '3020102003',
          nup: '2',
          namaBarang: 'Mobil Operasional Lama',
          merekTipe: 'Daihatsu Terios',
          jenisKendaraan: 'RODA_4',
          noPolisi: 'B 9999 POA',
          lokasiId: 'UPT-PUSAT-POA',
          lokasiDetailRuangan: 'Gudang BMN',
          pemegangNama: '',
          pemegangJabatan: '',
          pemegangNoHp: '',
          nomorRangka: '',
          nomorMesin: '',
          tahunPembuatan: '2015',
          nomorBpkb: '',
          warnaKendaraan: 'Silver',
          kategoriPencatatan: 'BUKU',
          kodeKategori: 'KAT-KENDARAAN',
          tanggalPerolehan: '2015-03-01',
          nilaiPerolehan: 210000000,
          nilaiBuku: 0,
          kondisi: 'RUSAK_BERAT',
          statusAset: 'DALAM_PENGHAPUSAN',
          penghapusanId: 'HPS-2026-0009',
          tglPajakTahunan: '2026-12-30',
          tglStnkLimaTahunan: '2027-12-30',
          fotoStnkEvidenceId: '',
          stnkVerified: 'YA',
          stnkStatus: { statusReminder: 'SEGERA_JATUH_TEMPO', diffPajak: 13, minDays: 13, milestoneLabel: 'H-13' }
        }
      ];

      window.__deletedCalls = [];

      function buildWorkspacePayload() {
        return {
          success: true,
          data: {
            periodeLaporan: '2026-12-17',
            neraca: { items: [], totals: { asetTetapBruto: 0, akumulasiPenyusutan: 0, persediaan: 0, asetTakBerwujudBruto: 0, neracaBersih: 0 } },
            rekapSakti: { intra: [], ekstra: [], gabungan: [] },
            kendaraan: {
              items: vehicleStore.slice(),
              dueAlerts: [],
              totalCount: vehicleStore.length,
              roda4Count: vehicleStore.filter(function (v) { return v.jenisKendaraan === 'RODA_4'; }).length,
              roda2Count: vehicleStore.filter(function (v) { return v.jenisKendaraan === 'RODA_2'; }).length,
              dueCount: 0
            }
          }
        };
      }

      const rpcHandlers = {
        auth_getDivisiList: function () {
          var self = this;
          setTimeout(function () {
            self._onSuccess({ success: true, data: [{ divisiId: 'DIV-TU', namaResmi: 'Subbagian Tata Usaha', namaDashboard: 'Tata Usaha', kode: 'TU' }] });
          }, 5);
        },
        auth_getSessionInfo: function () {
          var self = this;
          setTimeout(function () {
            self._onSuccess({
              success: true,
              data: { userId: 'USR-STAF-TU-001', nama: 'MARWAN', nip: '198804122015032001', email: 'marwan@kkp.go.id', role: 'STAF', divisiId: 'DIV-TU', status: 'APPROVED' }
            });
          }, 5);
        },
        notifikasi_getRingkasan: function () { var self = this; setTimeout(function () { self._onSuccess({ success: true, data: { items: [], unreadCount: 0 } }); }, 5); },
        auth_getPendingApprovals: function () { var self = this; setTimeout(function () { self._onSuccess({ success: true, data: [] }); }, 5); },
        tataUsaha_getKPI: function () { var self = this; setTimeout(function () { self._onSuccess({ success: true, data: { paguReguler: 1000, paguABT: 0, paguTotal: 1000, revisiPagu: 0, realisasiSP2D: 500, realisasiAkrual: 500, sisaSP2D: 500, sisaAkrual: 500, pctSP2D: 50, pctAkrual: 50 } }); }, 5); },
        tataUsaha_getTren: function () { var self = this; setTimeout(function () { self._onSuccess({ success: true, data: { months: ['2026-01'], sp2dBulanan: [100], akrualBulanan: [100], sp2dYtd: [100], akrualYtd: [100], paguReguler: 1000, paguABT: 0 } }); }, 5); },
        tataUsaha_getHistory: function () { var self = this; setTimeout(function () { self._onSuccess({ success: true, data: [] }); }, 5); },
        tataUsaha_getAnggaranRO: function () { var self = this; setTimeout(function () { self._onSuccess({ success: true, data: { items: [], months: [], summary: {} } }); }, 5); },
        app_getSyncState: function () { var self = this; setTimeout(function () { self._onSuccess({ success: true, data: { version: '1', updatedAt: new Date().toISOString() } }); }, 5); },
        bmn_getMasters: function () {
          var self = this;
          setTimeout(function () {
            self._onSuccess({
              success: true,
              data: {
                uptList: [{ lokasiId: 'UPT-PUSAT-POA', namaLokasi: 'Dit. POA (Pusat KKP Jakarta)', latitude: -6.175392, longitude: 106.827153 }],
                kategoriList: [{ kodeKategori: 'KAT-KENDARAAN', namaKategori: 'Kendaraan Dinas Operasional', masaManfaatTahun: 7 }]
              }
            });
          }, 5);
        },
        bmn_getSummary: function () {
          var self = this;
          setTimeout(function () {
            self._onSuccess({
              success: true,
              data: {
                totalAsetGross: 0, totalNilaiBuku: 0, totalUnit: vehicleStore.length,
                countBuku: vehicleStore.length, nilaiBukuSum: 0, countReguler: 0, nilaiRegSum: 0,
                kondisiCounts: { BAIK: vehicleStore.length, RUSAK_RINGAN: 0, RUSAK_BERAT: 0 },
                pctLaik: 100, antreanHapusCount: 1, rusakBeratKandidatHapus: 0, uptMarkers: [],
                kendaraanSummary: { totalKendaraan: vehicleStore.length, jatuhTempoCount: 0, dueAlerts: [] }
              }
            });
          }, 5);
        },
        bmn_getAsetList: function () {
          var self = this;
          setTimeout(function () {
            self._onSuccess({ success: true, data: { items: vehicleStore.slice(), totalCount: vehicleStore.length, page: 1, pageSize: 25, totalPages: 1 } });
          }, 5);
        },
        bmn_getSaktiWorkspace: function () {
          var self = this;
          setTimeout(function () { self._onSuccess(buildWorkspacePayload()); }, 5);
        },
        bmn_deleteKendaraan: function (token, params) {
          var self = this;
          setTimeout(function () {
            window.__deletedCalls.push(params);
            var idx = vehicleStore.findIndex(function (v) { return v.asetId === params.asetId; });
            if (idx === -1) {
              self._onSuccess({ success: false, error: 'Data kendaraan dinas tidak ditemukan.' });
              return;
            }
            var target = vehicleStore[idx];
            if (target.statusAset === 'DALAM_PENGHAPUSAN') {
              self._onSuccess({ success: false, error: 'Kendaraan sedang dikarantina dalam berkas usulan penghapusan ' + target.penghapusanId });
              return;
            }
            vehicleStore.splice(idx, 1);
            self._onSuccess({
              success: true,
              data: { asetId: target.asetId, rowId: target.rowId, noPolisi: target.noPolisi },
              message: 'Kendaraan dinas ' + target.namaBarang + ' (' + target.noPolisi + ') berhasil dihapus dari daftar armada.'
            });
          }, 15);
        },
        evidence_list: function () { var self = this; setTimeout(function () { self._onSuccess({ success: true, data: [] }); }, 5); },
        tataUsaha_getKompetensi: function () { var self = this; setTimeout(function () { self._onSuccess({ success: true, data: { pegawaiList: [] } }); }, 5); }
      };

      function createRunner(onSuccess, onFailure) {
        const runner = { _onSuccess: onSuccess || function () {}, _onFailure: onFailure || function () {} };
        runner.withSuccessHandler = function (f) { return createRunner(f, this._onFailure); };
        runner.withFailureHandler = function (f) { return createRunner(this._onSuccess, f); };
        for (var k in rpcHandlers) {
          (function (fn) {
            runner[fn] = function () { rpcHandlers[fn].apply(runner, Array.prototype.slice.call(arguments)); };
          })(k);
        }
        return runner;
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

function startServer() {
  const htmlContent = buildHtml();
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(htmlContent);
    });
    server.listen(PORT, () => resolve(server));
  });
}

async function runTests() {
  const server = await startServer();
  const browser = await pw.chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message || String(err)));

    await page.goto(`http://localhost:${PORT}`);
    await page.evaluate(() => { sessionStorage.setItem('patra_token', 'mock-patra-token'); });
    await page.goto(`http://localhost:${PORT}`);

    // Buka tab BMN lalu subtab Kendaraan
    await page.waitForSelector('#mod-nav-bmn', { timeout: 10000 });
    await page.click('#mod-nav-bmn');
    await page.waitForSelector('#page-content #simanpoa-subtab-kendaraan', { timeout: 10000 });
    await page.click('#page-content #simanpoa-subtab-kendaraan');
    await page.waitForSelector('#page-content #simanpoa-tbody-kendaraan tr', { timeout: 10000 });
    await page.waitForTimeout(300);

    // 1. Verifikasi daftar awal 3 kendaraan + tinggi tombol Hapus = 26px (SM tier)
    const initialCheck = await page.evaluate(() => {
      const root = document.getElementById('page-content');
      const rows = root.querySelectorAll('#simanpoa-tbody-kendaraan tr');
      const hapusBtn = root.querySelector('#simanpoa-tbody-kendaraan button.btn-danger');
      return {
        rowCount: rows.length,
        totalText: root.querySelector('#simanpoa-knd-total')?.textContent,
        hapusText: hapusBtn?.textContent?.trim(),
        hapusHeight: hapusBtn ? hapusBtn.getBoundingClientRect().height : 0
      };
    });
    assert.equal(initialCheck.rowCount, 3);
    assert.equal(initialCheck.totalText, '3 unit');
    assert.equal(initialCheck.hapusText, 'Hapus');
    assert.equal(Math.round(initialCheck.hapusHeight), 26);

    // 2. Uji hapus dari Detail Modal (klik baris pertama B 1042 PQA -> tombol Hapus Kendaraan -> buka modal delete)
    await page.click('#page-content #simanpoa-tbody-kendaraan tr:first-child td:nth-child(2)');
    await page.waitForSelector('#modal-hd:not(.n-hidden)', { timeout: 5000 });
    const detailBtn = await page.locator('#hd-actions button:has-text("Hapus Kendaraan")').count();
    assert.equal(detailBtn, 1);
    await page.click('#hd-actions button:has-text("Hapus Kendaraan")');
    await page.waitForSelector('#page-content #modal-simanpoa-kendaraan-delete:not(.n-hidden)', { timeout: 5000 });

    // Tolak alasan kosong
    await page.click('#page-content #knd-del-btn-confirm');
    const emptyErr = await page.innerText('#page-content #knd-del-msg');
    assert.match(emptyErr, /wajib diisi/);

    // Tutup modal lalu uji buka dari Edit Modal
    await page.click('#page-content #modal-simanpoa-kendaraan-delete button:has-text("Batal")');
    await page.waitForTimeout(150);
    await page.click('#page-content #simanpoa-tbody-kendaraan tr:first-child button:has-text("Edit")');
    await page.waitForSelector('#page-content #modal-simanpoa-kendaraan-form:not(.n-hidden)', { timeout: 5000 });
    const editDelVisible = await page.locator('#page-content #knd-btn-delete:not(.n-hidden)').count();
    assert.equal(editDelVisible, 1);
    await page.click('#page-content #knd-btn-delete');
    await page.waitForSelector('#page-content #modal-simanpoa-kendaraan-delete:not(.n-hidden)', { timeout: 5000 });

    // Isi alasan & konfirmasi hapus B 1042 PQA
    await page.fill('#page-content #knd-del-reason', 'Salah input data duplikat');
    await page.click('#page-content #knd-del-btn-confirm');
    await page.waitForTimeout(300);

    const afterDelete = await page.evaluate(() => {
      const root = document.getElementById('page-content');
      const rows = root.querySelectorAll('#simanpoa-tbody-kendaraan tr');
      return {
        modalHidden: root.querySelector('#modal-simanpoa-kendaraan-delete')?.classList.contains('n-hidden'),
        rowCount: rows.length,
        totalText: root.querySelector('#simanpoa-knd-total')?.textContent,
        tbodyText: root.querySelector('#simanpoa-tbody-kendaraan')?.innerText || '',
        msgText: root.querySelector('#simanpoa-knd-msg')?.innerText || '',
        deletedCalls: window.__deletedCalls
      };
    });
    assert.equal(afterDelete.modalHidden, true);
    assert.equal(afterDelete.rowCount, 2);
    assert.equal(afterDelete.totalText, '2 unit');
    assert.equal(afterDelete.tbodyText.includes('B 1042 PQA'), false);
    assert.match(afterDelete.msgText, /berhasil dihapus/);
    assert.equal(afterDelete.deletedCalls.length, 1);
    assert.equal(afterDelete.deletedCalls[0].asetId, 'BMN-VEH-001');
    assert.equal(afterDelete.deletedCalls[0].alasan, 'Salah input data duplikat');

    // 3. Uji klik Hapus langsung pada kendaraan yang sedang DALAM_PENGHAPUSAN (B 9999 POA) -> harus tampil peringatan karantina & tombol konfirmasi disabled + 40px LG control height
    await page.locator('#page-content #simanpoa-tbody-kendaraan tr', { hasText: 'B 9999 POA' }).locator('button:has-text("Hapus")').click();
    await page.waitForSelector('#page-content #modal-simanpoa-kendaraan-delete:not(.n-hidden)', { timeout: 5000 });
    await page.waitForTimeout(260);
    const quarState = await page.evaluate(() => {
      const root = document.getElementById('page-content');
      const btn = root.querySelector('#knd-del-btn-confirm');
      const inp = root.querySelector('#knd-del-reason');
      return {
        quarText: root.querySelector('#knd-del-quarantine')?.textContent || '',
        reasonDisabled: inp?.disabled,
        btnDisabled: btn?.disabled,
        btnHeight: btn ? Math.round(btn.getBoundingClientRect().height) : 0,
        inpHeight: inp ? Math.round(inp.getBoundingClientRect().height) : 0
      };
    });
    assert.match(quarState.quarText, /HPS-2026-0009/);
    assert.equal(quarState.reasonDisabled, true);
    assert.equal(quarState.btnDisabled, true);
    assert.equal(quarState.btnHeight, 40);
    assert.equal(quarState.inpHeight, 40);
    await page.click('#page-content #modal-simanpoa-kendaraan-delete button:has-text("Batal")');
    await page.waitForTimeout(150);

    // 4. Uji hapus langsung dari tombol Hapus di baris tabel (B 5594 TJC) dengan tekan Enter di input alasan
    await page.locator('#page-content #simanpoa-tbody-kendaraan tr', { hasText: 'B 5594 TJC' }).locator('button:has-text("Hapus")').click();
    await page.waitForSelector('#page-content #modal-simanpoa-kendaraan-delete:not(.n-hidden)', { timeout: 5000 });
    await page.fill('#page-content #knd-del-reason', 'Mutasi ke pangkalan lain');
    await page.press('#page-content #knd-del-reason', 'Enter');
    await page.waitForTimeout(300);

    const afterRowDelete = await page.evaluate(() => {
      const root = document.getElementById('page-content');
      return {
        rowCount: root.querySelectorAll('#simanpoa-tbody-kendaraan tr').length,
        totalText: root.querySelector('#simanpoa-knd-total')?.textContent,
        hasV2: (root.querySelector('#simanpoa-tbody-kendaraan')?.innerText || '').includes('B 5594 TJC')
      };
    });
    assert.equal(afterRowDelete.rowCount, 1);
    assert.equal(afterRowDelete.totalText, '1 unit');
    assert.equal(afterRowDelete.hasV2, false);

    // 5. Uji RBAC frontend: jika role STAF divisi lain (DIV-OPS), tombol Hapus tidak ditampilkan
    const opsHapusCount = await page.evaluate(() => {
      APP.user = { userId: 'USR-OPS', nama: 'OPS', role: 'STAF', divisiId: 'DIV-OPS', status: 'APPROVED' };
      _simanpoaFilterKendaraan();
      return document.querySelectorAll('#page-content #simanpoa-tbody-kendaraan button.btn-danger').length;
    });
    assert.equal(opsHapusCount, 0);

    assert.equal(pageErrors.length, 0, 'Page errors: ' + pageErrors.join(' | '));
    console.log('KENDARAAN DELETE PLAYWRIGHT VERIFICATION PASSED (Row action, Detail modal, Edit modal, Quarantine lock, Enter submit, RBAC UI, 3-tier heights)!');
  } finally {
    await browser.close();
    server.close();
  }
}

runTests().catch((err) => {
  console.error('Kendaraan Delete Playwright Verification Error:', err);
  process.exit(1);
});
