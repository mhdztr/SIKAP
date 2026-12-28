/**
 * tests/kendaraan_delete.test.js
 * Memverifikasi fitur Hapus Kendaraan Dinas (bmn_deleteKendaraan):
 *  1. Non-destructive VOID pada TX_BMN_Aset (Status='VOID', VoidReason, VoidedBy, VoidedAt) & logAudit
 *  2. Kendaraan yang dihapus hilang dari bmn_getSaktiWorkspace, bmn_getAsetList, bmn_getSummary, & email STNK
 *  3. RBAC: SUPERADMIN, DIREKTUR, KADIV (DIV-TU), & STAF (DIV-TU) diizinkan; divisi lain & akun non-aktif ditolak
 *  4. Validasi: alasan wajib >= 3 karakter, ID wajib, tolak aset non-kendaraan
 *  5. Proteksi karantina StatusAset DALAM_PENGHAPUSAN & DIHAPUS + filter DIHAPUS di bmn_getSaktiWorkspace
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');

function addDaysYmd(offsetDays) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function makeSheet(name, headers, initialRows = []) {
  const rows = [headers.slice()].concat(
    initialRows.map((o) => headers.map((h) => (o[h] !== undefined ? o[h] : '')))
  );
  return {
    rows,
    getName: () => name,
    getLastColumn: () => headers.length,
    getLastRow: () => rows.length,
    getDataRange: () => ({ getValues: () => rows.map((r) => r.slice()) }),
    getRange(row, col, numRows = 1, numCols = 1) {
      return {
        getValues() {
          const out = [];
          for (let r = 0; r < numRows; r++) {
            const line = [];
            for (let c = 0; c < numCols; c++) {
              line.push((rows[row - 1 + r] && rows[row - 1 + r][col - 1 + c]) ?? '');
            }
            out.push(line);
          }
          return out;
        },
        setValue(val) {
          while (rows.length < row) rows.push(new Array(headers.length).fill(''));
          rows[row - 1][col - 1] = val;
        },
        setValues(vals) {
          for (let r = 0; r < vals.length; r++) {
            while (rows.length < row + r) rows.push(new Array(headers.length).fill(''));
            for (let c = 0; c < vals[r].length; c++) {
              rows[row - 1 + r][col - 1 + c] = vals[r][c];
            }
          }
        }
      };
    }
  };
}

function createBmnSandbox(initialAsetRows = []) {
  const asetHeaders = [
    'RowID', 'DivisiID', 'Periode', 'SubmittedBy', 'Timestamp',
    'Status', 'SupersedesRowID', 'VoidReason', 'VoidedBy', 'VoidedAt',
    'AsetID', 'KodeBarang', 'NUP', 'NamaBarang', 'MerekTipe',
    'KategoriPencatatan', 'KodeKategori', 'TanggalPerolehan', 'NilaiPerolehan', 'NilaiBuku',
    'Kondisi', 'LokasiID', 'LokasiDetailRuangan', 'Latitude', 'Longitude',
    'SumberLokasi', 'JarakKeUPT_Km', 'TanggalVerifikasi', 'FotoEvidenceID', 'StatusAset',
    'PenghapusanID', 'KapalID', 'ImportBatchID', 'Keterangan', 'KodeAkunNeraca',
    'NoPolisi', 'TglPajakTahunan', 'TglStnkLimaTahunan', 'FotoStnkEvidenceID', 'NoDokumenSumber',
    'StnkVerified', 'JenisKendaraan', 'PemegangPegawaiID', 'PemegangNama', 'PemegangJabatan',
    'PemegangNoHP', 'NomorRangka', 'NomorMesin', 'TahunPembuatan', 'NomorBPKB', 'WarnaKendaraan'
  ];

  const asetSheet = makeSheet('TX_BMN_Aset', asetHeaders, initialAsetRows);
  const neracaSheet = makeSheet('TX_BMN_Neraca', ['NeracaID', 'KodeAkun', 'UraianAkun', 'JumlahNilai', 'KategoriNeraca', 'PeriodeLaporan', 'SumberDokumen']);
  const rekapSheet = makeSheet('TX_BMN_Rekap_Sakti', ['RekapID', 'PeriodeLaporan', 'JenisLaporan', 'KodeAkun', 'UraianAkun', 'KodeBarang', 'UraianBarang', 'Satuan', 'KuantitasAwal', 'NilaiAwal', 'KuantitasTambah', 'NilaiTambah', 'KuantitasKurang', 'NilaiKurang', 'KuantitasAkhir', 'NilaiAkhir', 'SumberDokumen']);
  const uptSheet = makeSheet('Master_Lokasi_UPT', ['LokasiID', 'NamaLokasi', 'Jenis', 'Wilayah', 'Latitude', 'Longitude', 'Alamat', 'Status'], [
    { LokasiID: 'UPT-PUSAT-POA', NamaLokasi: 'Dit. POA (Pusat KKP Jakarta)', Jenis: 'PUSAT', Wilayah: 'PUSAT', Latitude: -6.175392, Longitude: 106.827153, Alamat: 'GMB IV', Status: 'AKTIF' }
  ]);
  const katSheet = makeSheet('Master_BMN_Kategori', ['KodeKategori', 'NamaKategori', 'MasaManfaatTahun', 'AkunBelanjaModal', 'AkunBelanjaBarang', 'Status'], [
    { KodeKategori: 'KAT-KENDARAAN', NamaKategori: 'Kendaraan Dinas Operasional', MasaManfaatTahun: 7, AkunBelanjaModal: '532112', AkunBelanjaBarang: '521811', Status: 'AKTIF' },
    { KodeKategori: 'KAT-TIK', NamaKategori: 'Peralatan Komputer & TIK', MasaManfaatTahun: 4, AkunBelanjaModal: '532111', AkunBelanjaBarang: '521811', Status: 'AKTIF' }
  ]);

  const auditLogs = [];
  const sentEmails = [];
  const propsStore = new Map();

  function sheetToObjects(sheet) {
    const vals = sheet.getDataRange().getValues();
    if (!vals || vals.length < 2) return [];
    const h = vals[0];
    return vals.slice(1).map((r) => {
      const obj = {};
      h.forEach((col, i) => { obj[col] = r[i] !== undefined ? r[i] : ''; });
      return obj;
    });
  }

  const sessions = {
    'TOK-SA': { userId: 'USR-SA', role: 'SUPERADMIN', status: 'APPROVED', divisiId: 'DIV-TU' },
    'TOK-DIR': { userId: 'USR-DIR', role: 'DIREKTUR', status: 'APPROVED', divisiId: 'DIV-TU' },
    'TOK-KADIV-TU': { userId: 'USR-KD-TU', role: 'KADIV', status: 'APPROVED', divisiId: 'DIV-TU' },
    'TOK-STAF-TU': { userId: 'USR-ST-TU', role: 'STAF', status: 'APPROVED', divisiId: 'DIV-TU' },
    'TOK-STAF-OPS': { userId: 'USR-ST-OPS', role: 'STAF', status: 'APPROVED', divisiId: 'DIV-OPS' },
    'TOK-PENDING': { userId: 'USR-PEND', role: 'STAF', status: 'PENDING', divisiId: 'DIV-TU' }
  };

  const sandbox = {
    console, Date, Math, Array, Object, String, Number, Boolean, RegExp, Error, JSON, parseInt, parseFloat, isNaN,
    Logger: { log() {} },
    Utilities: {
      DigestAlgorithm: { SHA_256: 'SHA_256' },
      Charset: { UTF_8: 'UTF_8' },
      computeDigest() { return [1, 2]; },
      formatDate(dt) {
        const d = new Date(dt);
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      }
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k) => (propsStore.has(k) ? propsStore.get(k) : null),
        setProperty: (k, v) => propsStore.set(k, String(v))
      })
    },
    LockService: {
      getScriptLock: () => ({ waitLock() {}, releaseLock() {} })
    },
    MailApp: { sendEmail: (msg) => sentEmails.push(msg) },
    openTuSheet(name) {
      if (name === 'TX_BMN_Aset') return asetSheet;
      if (name === 'TX_BMN_Neraca') return neracaSheet;
      if (name === 'TX_BMN_Rekap_Sakti') return rekapSheet;
      if (name === 'Master_Lokasi_UPT') return uptSheet;
      if (name === 'Master_BMN_Kategori') return katSheet;
      return makeSheet(name, []);
    },
    openMasterSheet: () => makeSheet('Users', ['UserID', 'Nama', 'Email', 'Role', 'Status']),
    openLogSheet: () => makeSheet('Notifications', ['NotifID', 'UserID', 'Jenis', 'Pesan', 'IsRead', 'CreatedAt']),
    sheetToObjects,
    _ensureBmnAsetColumns: () => {},
    _getSession: (token) => sessions[token] || null,
    logAudit: (uid, aksi, sheet, rowId, detail) => auditLogs.push({ uid, aksi, sheet, rowId, detail })
  };

  vm.createContext(sandbox);
  ['utils/Constants.js', 'data/SheetAccess.js', 'services/BMNService.js'].forEach((rel) => {
    vm.runInContext(fs.readFileSync(path.join(ROOT, rel), 'utf8'), sandbox, { filename: rel });
  });

  // Override GAS sheet I/O hooks after SheetAccess.js defines them, keeping real assertScope()
  sandbox.openTuSheet = function (name) {
    if (name === 'TX_BMN_Aset') return asetSheet;
    if (name === 'TX_BMN_Neraca') return neracaSheet;
    if (name === 'TX_BMN_Rekap_Sakti') return rekapSheet;
    if (name === 'Master_Lokasi_UPT') return uptSheet;
    if (name === 'Master_BMN_Kategori') return katSheet;
    return makeSheet(name, []);
  };
  sandbox.openMasterSheet = () => makeSheet('Users', ['UserID', 'Nama', 'Email', 'Role', 'Status']);
  sandbox.openLogSheet = () => makeSheet('Notifications', ['NotifID', 'UserID', 'Jenis', 'Pesan', 'IsRead', 'CreatedAt']);
  sandbox.sheetToObjects = sheetToObjects;
  sandbox._ensureBmnAsetColumns = () => {};
  sandbox._getSession = (token) => sessions[token] || null;
  sandbox.logAudit = (uid, aksi, sheet, rowId, detail) => auditLogs.push({ uid, aksi, sheet, rowId, detail });

  return { vm: sandbox, asetSheet, auditLogs, sentEmails, propsStore };
}

test('1. bmn_deleteKendaraan menandai VOID & menghapus kendaraan dari workspace, register, summary, dan alert STNK', () => {
  const sb = createBmnSandbox([
    {
      RowID: 'ROW-V1', Status: 'ACTIVE', StatusAset: 'AKTIF', AsetID: 'BMN-VEH-001',
      KodeBarang: '3020102003', NUP: '1', NamaBarang: 'Mobil Dinas Operasional', MerekTipe: 'Toyota Innova',
      KategoriPencatatan: 'BUKU', KodeKategori: 'KAT-KENDARAAN', TanggalPerolehan: '2023-05-10',
      NilaiPerolehan: 420000000, NilaiBuku: 310000000, Kondisi: 'BAIK', LokasiID: 'UPT-PUSAT-POA',
      NoPolisi: 'B 1042 PQA', JenisKendaraan: 'RODA_4', TglPajakTahunan: addDaysYmd(3), TglStnkLimaTahunan: addDaysYmd(365)
    },
    {
      RowID: 'ROW-V2', Status: 'ACTIVE', StatusAset: 'AKTIF', AsetID: 'BMN-VEH-002',
      KodeBarang: '3020104001', NUP: '1', NamaBarang: 'Sepeda Motor Patroli', MerekTipe: 'Honda Vario 160',
      KategoriPencatatan: 'BUKU', KodeKategori: 'KAT-KENDARAAN', TanggalPerolehan: '2024-02-01',
      NilaiPerolehan: 28000000, NilaiBuku: 21000000, Kondisi: 'BAIK', LokasiID: 'UPT-PUSAT-POA',
      NoPolisi: 'B 5594 TJC', JenisKendaraan: 'RODA_2', TglPajakTahunan: addDaysYmd(90), TglStnkLimaTahunan: addDaysYmd(700)
    },
    {
      RowID: 'ROW-V3-DISPOSED', Status: 'ACTIVE', StatusAset: 'DIHAPUS', AsetID: 'BMN-VEH-003',
      KodeBarang: '3020102003', NUP: '2', NamaBarang: 'Mobil Tua Lelang', MerekTipe: 'Kijang Kapsul',
      KategoriPencatatan: 'BUKU', KodeKategori: 'KAT-KENDARAAN', TanggalPerolehan: '2012-01-01',
      NilaiPerolehan: 150000000, NilaiBuku: 0, Kondisi: 'RUSAK_BERAT', LokasiID: 'UPT-PUSAT-POA',
      NoPolisi: 'B 1111 POA', JenisKendaraan: 'RODA_4', PenghapusanID: 'HPS-2026-0001'
    }
  ]);

  // Sebelum hapus: V1 & V2 aktif (V3 berstatus DIHAPUS tidak muncul di daftar armada aktif)
  const beforeWs = sb.vm.bmn_getSaktiWorkspace('TOK-STAF-TU', {});
  assert.equal(beforeWs.success, true);
  assert.equal(beforeWs.data.kendaraan.totalCount, 2);
  assert.equal(beforeWs.data.kendaraan.dueCount, 1);

  // Hapus V1 sebagai STAF DIV-TU
  const delRes = sb.vm.bmn_deleteKendaraan('TOK-STAF-TU', {
    asetId: 'BMN-VEH-001',
    rowId: 'ROW-V1',
    alasan: 'Data ganda saat uji migrasi'
  });
  assert.equal(delRes.success, true);
  assert.equal(delRes.data.asetId, 'BMN-VEH-001');
  assert.match(delRes.message, /B 1042 PQA/);

  // Cek baris di sheet tetap ada (non-destruktif) tapi Status = VOID + metadata lengkap
  const rows = sb.vm.sheetToObjects(sb.asetSheet);
  const v1Row = rows.find((r) => r.RowID === 'ROW-V1');
  assert.equal(v1Row.Status, 'VOID');
  assert.equal(v1Row.VoidReason, 'Data ganda saat uji migrasi');
  assert.equal(v1Row.VoidedBy, 'USR-ST-TU');
  assert.ok(v1Row.VoidedAt);

  // Audit Log tercatat
  assert.equal(sb.auditLogs.length, 1);
  assert.equal(sb.auditLogs[0].aksi, 'HAPUS_KENDARAAN');
  assert.equal(sb.auditLogs[0].detail.noPolisi, 'B 1042 PQA');

  // Workspace, Register BMN, Summary, & STNK Alert tidak lagi menyertakan V1
  const afterWs = sb.vm.bmn_getSaktiWorkspace('TOK-STAF-TU', {});
  assert.equal(afterWs.data.kendaraan.totalCount, 1);
  assert.equal(afterWs.data.kendaraan.roda4Count, 0);
  assert.equal(afterWs.data.kendaraan.roda2Count, 1);
  assert.equal(afterWs.data.kendaraan.dueCount, 0);
  assert.equal(afterWs.data.kendaraan.items[0].asetId, 'BMN-VEH-002');

  const asetList = sb.vm.bmn_getAsetList('TOK-STAF-TU', {});
  assert.equal(asetList.data.items.some((it) => it.asetId === 'BMN-VEH-001'), false);

  const summary = sb.vm.bmn_getSummary('TOK-STAF-TU', {});
  assert.equal(summary.data.kendaraanSummary.totalKendaraan, 1);
  assert.equal(summary.data.kendaraanSummary.jatuhTempoCount, 0);

  sb.propsStore.set('STNK_EMAIL_ENABLED', 'true');
  sb.propsStore.set('STNK_PIC_EMAILS', 'marwan@kkp.go.id');
  const emailRes = sb.vm.bmn_sendStnkEmailAlerts({ forceSend: true });
  assert.equal(emailRes.skipped, true);
  assert.equal(emailRes.reason, 'NO_DUE_VEHICLES');
  assert.equal(emailRes.count, 0);
  assert.equal(sb.sentEmails.length, 0);
});

test('2. RBAC: menolak divisi lain & akun belum disetujui; mengizinkan SUPERADMIN, DIREKTUR, KADIV TU, & STAF TU', () => {
  const mkRows = () => ([
    {
      RowID: 'ROW-R1', Status: 'ACTIVE', StatusAset: 'AKTIF', AsetID: 'BMN-V-SA',
      KodeBarang: '3020102003', NUP: '1', NamaBarang: 'Mobil 1', KodeKategori: 'KAT-KENDARAAN', NoPolisi: 'B 1001 POA'
    },
    {
      RowID: 'ROW-R2', Status: 'ACTIVE', StatusAset: 'AKTIF', AsetID: 'BMN-V-DIR',
      KodeBarang: '3020102003', NUP: '2', NamaBarang: 'Mobil 2', KodeKategori: 'KAT-KENDARAAN', NoPolisi: 'B 1002 POA'
    },
    {
      RowID: 'ROW-R3', Status: 'ACTIVE', StatusAset: 'AKTIF', AsetID: 'BMN-V-KD',
      KodeBarang: '3020102003', NUP: '3', NamaBarang: 'Mobil 3', KodeKategori: 'KAT-KENDARAAN', NoPolisi: 'B 1003 POA'
    }
  ]);

  const sb = createBmnSandbox(mkRows());

  const deniedOps = sb.vm.bmn_deleteKendaraan('TOK-STAF-OPS', { asetId: 'BMN-V-SA', alasan: 'Coba hapus lintas divisi' });
  assert.equal(deniedOps.success, false);
  assert.match(deniedOps.error, /FORBIDDEN/i);

  const deniedPending = sb.vm.bmn_deleteKendaraan('TOK-PENDING', { asetId: 'BMN-V-SA', alasan: 'Akun pending' });
  assert.equal(deniedPending.success, false);
  assert.match(deniedPending.error, /UNAUTHORIZED|FORBIDDEN/i);

  const deniedAnon = sb.vm.bmn_deleteKendaraan('TOK-INVALID', { asetId: 'BMN-V-SA', alasan: 'Token palsu' });
  assert.equal(deniedAnon.success, false);
  assert.match(deniedAnon.error, /UNAUTHORIZED/i);

  assert.equal(sb.vm.bmn_deleteKendaraan('TOK-SA', { asetId: 'BMN-V-SA', alasan: 'Koreksi data' }).success, true);
  assert.equal(sb.vm.bmn_deleteKendaraan('TOK-DIR', { asetId: 'BMN-V-DIR', alasan: 'Persetujuan pimpinan' }).success, true);
  assert.equal(sb.vm.bmn_deleteKendaraan('TOK-KADIV-TU', { asetId: 'BMN-V-KD', alasan: 'Duplikat NUP' }).success, true);
});

test('3. Validasi input & proteksi non-kendaraan serta karantina penghapusan resmi BMN', () => {
  const sb = createBmnSandbox([
    {
      RowID: 'ROW-LAP', Status: 'ACTIVE', StatusAset: 'AKTIF', AsetID: 'BMN-LAP-001',
      KodeBarang: '3050104001', NUP: '1', NamaBarang: 'Laptop HP EliteBook', KodeKategori: 'KAT-TIK'
    },
    {
      RowID: 'ROW-QUAR', Status: 'ACTIVE', StatusAset: 'DALAM_PENGHAPUSAN', AsetID: 'BMN-VEH-QUAR',
      KodeBarang: '3020102003', NUP: '4', NamaBarang: 'Mobil Patroli Rusak Berat', KodeKategori: 'KAT-KENDARAAN',
      NoPolisi: 'B 4444 POA', PenghapusanID: 'HPS-2026-0009'
    },
    {
      RowID: 'ROW-DISP', Status: 'ACTIVE', StatusAset: 'DIHAPUS', AsetID: 'BMN-VEH-DISP',
      KodeBarang: '3020102003', NUP: '5', NamaBarang: 'Mobil Lelang Selesai', KodeKategori: 'KAT-KENDARAAN',
      NoPolisi: 'B 5555 POA', PenghapusanID: 'HPS-2026-0001'
    }
  ]);

  // Alasan kosong / terlalu pendek
  const shortReason = sb.vm.bmn_deleteKendaraan('TOK-STAF-TU', { asetId: 'BMN-VEH-QUAR', alasan: 'ab' });
  assert.equal(shortReason.success, false);
  assert.match(shortReason.error, /Alasan penghapusan kendaraan wajib diisi/);

  // ID kosong
  const noId = sb.vm.bmn_deleteKendaraan('TOK-STAF-TU', { alasan: 'Salah input' });
  assert.equal(noId.success, false);

  // Bukan kendaraan (laptop)
  const nonVeh = sb.vm.bmn_deleteKendaraan('TOK-STAF-TU', { asetId: 'BMN-LAP-001', alasan: 'Bukan kendaraan' });
  assert.equal(nonVeh.success, false);
  assert.match(nonVeh.error, /bukan termasuk data kendaraan dinas/);

  // Sedang dikarantina dalam usulan penghapusan Kemenkeu
  const quar = sb.vm.bmn_deleteKendaraan('TOK-STAF-TU', { asetId: 'BMN-VEH-QUAR', alasan: 'Coba hapus paksa' });
  assert.equal(quar.success, false);
  assert.match(quar.error, /HPS-2026-0009/);

  // Sudah berstatus DIHAPUS permanen
  const disp = sb.vm.bmn_deleteKendaraan('TOK-STAF-TU', { asetId: 'BMN-VEH-DISP', alasan: 'Coba hapus arsip' });
  assert.equal(disp.success, false);
  assert.match(disp.error, /DIHAPUS/);
});
