const test = require('node:test');
const assert = require('node:assert/strict');

const {
  _tuNormalizeTahapPaket,
  _tuNormalizeIsoDate,
  _tuComputeKontrakDeadline,
  tataUsaha_getPaket,
  tataUsaha_submitPaket,
  tataUsaha_importPaketBatch
} = require('../services/TataUsahaService.js');

const { _ensurePaketProgresColumns } = require('../data/SheetAccess.js');

function createKontrakMockEnv(initialPaketRows = [], initialMasterRows = []) {
  const baseHeaders = [
    'RowID', 'DivisiID', 'Periode', 'SubmittedBy', 'Timestamp',
    'Status', 'SupersedesRowID', 'VoidReason', 'VoidedBy', 'VoidedAt',
    'PaketID', 'TahapPekerjaan', 'NilaiKontrak', 'RekananPenyedia', 'NomorKontrak',
    'ProgresFisikPct', 'RealisasiKeuangan', 'KendalaKeterangan', 'EvidenceUrl',
    'NamaPaket', 'PPK', 'PIC_Kontrak', 'TglKontrak', 'TglMulai',
    'TglSelesaiKontrak', 'TglTargetBAST', 'NomorBAST', 'TglBAST',
    'EvidenceBAST', 'SumberDana', 'AdendumKe'
  ];
  const masterHeaders = ['PaketID', 'NamaPaket', 'DivisiID', 'TahunAnggaran', 'PaguAnggaran', 'JenisPengadaan'];

  function makeSheet(name, headers, initObjs) {
    const rows = [headers.slice()];
    (initObjs || []).forEach((obj) => {
      rows.push(headers.map((h) => (obj[h] !== undefined ? obj[h] : '')));
    });
    return {
      rows,
      getName: () => name,
      getLastColumn: () => rows[0].length,
      getLastRow: () => rows.length,
      getRange(r, c, nr = 1, nc = 1) {
        return {
          getValues() {
            const out = [];
            for (let ri = r - 1; ri < r - 1 + nr; ri++) {
              const src = rows[ri] || [];
              const line = [];
              for (let ci = c - 1; ci < c - 1 + nc; ci++) {
                line.push(src[ci] !== undefined ? src[ci] : '');
              }
              out.push(line);
            }
            return out;
          },
          setValues(vals) {
            for (let ri = 0; ri < vals.length; ri++) {
              const targetR = r - 1 + ri;
              if (!rows[targetR]) rows[targetR] = [];
              for (let ci = 0; ci < vals[ri].length; ci++) {
                rows[targetR][c - 1 + ci] = vals[ri][ci];
              }
            }
          },
          setValue(v) {
            if (!rows[r - 1]) rows[r - 1] = [];
            rows[r - 1][c - 1] = v;
          }
        };
      }
    };
  }

  const paketSheet = makeSheet('TX_Paket_Progres', baseHeaders, initialPaketRows);
  const masterSheet = makeSheet('Master_Paket', masterHeaders, initialMasterRows);
  const auditLogs = [];
  let uuidSeq = 1;

  global.SHEET_TU = { PAKET_PROGRES: 'TX_Paket_Progres', MASTER_PAKET: 'Master_Paket' };
  global.ROW_STATUS = { ACTIVE: 'ACTIVE', SUPERSEDED: 'SUPERSEDED', VOID: 'VOID' };
  global.ROLE = { SUPERADMIN: 'SUPERADMIN', DIREKTUR: 'DIREKTUR', KADIV: 'KADIV', STAF: 'STAF' };
  global.USER_STATUS = { APPROVED: 'APPROVED' };
  global.DIVISI_ID = { TU: 'DIV-TU' };
  global.LockService = {
    getScriptLock: () => ({
      waitLock: () => true,
      releaseLock: () => {}
    })
  };
  global.Utilities = {
    getUuid: () => 'UUID' + String(uuidSeq++).padStart(8, '0'),
    formatDate: (dt) => {
      const y = dt.getFullYear();
      const m = String(dt.getMonth() + 1).padStart(2, '0');
      const d = String(dt.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
  };
  global.Logger = { log: () => {} };
  global.getCurrentPeriode = () => '2026-12-W1';
  global.CacheService = {
    getScriptCache: () => ({
      get: (k) => (k === 'sess_TOK' ? JSON.stringify({
        userId: 'USR-TU-01',
        role: 'STAF',
        divisiId: 'DIV-TU',
        status: 'APPROVED'
      }) : null),
      put: () => {}
    })
  };
  global._requireSession = () => ({
    userId: 'USR-TU-01',
    role: 'STAF',
    divisiId: 'DIV-TU',
    status: 'APPROVED'
  });
  global.assertScope = () => {};
  global.openTuSheet = (name) => (name === 'Master_Paket' ? masterSheet : paketSheet);
  global.sheetToObjects = (sheet) => {
    const hdr = sheet.rows[0];
    return sheet.rows.slice(1).map((r) => {
      const o = {};
      hdr.forEach((h, i) => { o[h] = r[i]; });
      return o;
    });
  };
  global.appendRowData = (sheet, obj) => {
    const hdr = sheet.rows[0];
    sheet.rows.push(hdr.map((h) => (obj[h] !== undefined ? obj[h] : '')));
  };
  global.logAudit = (userId, aksi, target, rowId, detail) => {
    auditLogs.push({ userId, aksi, target, rowId, detail });
  };
  global.bumpTxVersion = () => {};
  global._ensurePaketProgresColumns = () => {};
  global._normalizeSikapWriteValue = (col, val) => val;

  return { paketSheet, masterSheet, auditLogs };
}

test('SIKAP Kontrak — normalisasi tahap & tanggal ISO', () => {
  assert.equal(_tuNormalizeTahapPaket('Serah Terima (BAST)'), 'BAST');
  assert.equal(_tuNormalizeTahapPaket('Pekerjaan Selesai 100%'), 'SELESAI');
  assert.equal(_tuNormalizeTahapPaket('Tender / E-Katalog'), 'PEMILIHAN');
  assert.equal(_tuNormalizeTahapPaket('SPK ditandatangani'), 'KONTRAK');
  assert.equal(_tuNormalizeTahapPaket('Sedang Berjalan'), 'PELAKSANAAN');

  assert.equal(_tuNormalizeIsoDate('07/12/2026'), '2026-12-07');
  assert.equal(_tuNormalizeIsoDate('2026-12-01T10:00:00Z'), '2026-12-01');
  assert.equal(_tuNormalizeIsoDate(new Date(2026, 11, 5)), '2026-12-05');
  assert.equal(_tuNormalizeIsoDate(''), '');
});

test('SIKAP Kontrak — kalkulasi tenggat BAST (TERLAMBAT, KRITIS, ON_TRACK, SELESAI_BAST)', () => {
  const today = new Date(2026, 11, 7); // 2026-12-07
  assert.equal(
    _tuComputeKontrakDeadline({ TahapPekerjaan: 'PELAKSANAAN', TglTargetBAST: '2026-12-02' }, 14, today).statusTenggat,
    'TERLAMBAT'
  );
  assert.equal(
    _tuComputeKontrakDeadline({ TahapPekerjaan: 'PELAKSANAAN', TglTargetBAST: '2026-12-15' }, 14, today).statusTenggat,
    'KRITIS'
  );
  assert.equal(
    _tuComputeKontrakDeadline({ TahapPekerjaan: 'KONTRAK', TglTargetBAST: '2026-12-30' }, 14, today).statusTenggat,
    'ON_TRACK'
  );
  assert.equal(
    _tuComputeKontrakDeadline({ TahapPekerjaan: 'BAST', NomorBAST: 'BAST/01', TglBAST: '2026-12-01', TglTargetBAST: '2026-12-01' }, 14, today).statusTenggat,
    'SELESAI_BAST'
  );
  assert.equal(
    _tuComputeKontrakDeadline({ TahapPekerjaan: 'PERSIAPAN' }, 14, today).statusTenggat,
    'TANPA_TARGET'
  );
});

test('SIKAP Kontrak — tataUsaha_submitPaket wajib Nomor/Tgl BAST saat tahap BAST/SELESAI', () => {
  createKontrakMockEnv();

  const missingBast = tataUsaha_submitPaket('TOK', {
    namaPaket: 'Pengadaan Alat Navigasi',
    tahap: 'BAST',
    noKontrak: 'SPK-01/2026',
    rekanan: 'PT Bahari',
    nilaiKontrak: 100000000,
    progresFisik: 100,
    realisasiKeuangan: 100000000
  });
  assert.equal(missingBast.success, false);
  assert.match(missingBast.error, /Nomor BAST/i);

  const ok = tataUsaha_submitPaket('TOK', {
    namaPaket: 'Pengadaan Alat Navigasi',
    tahap: 'SELESAI',
    picKontrak: 'Pak Hamzah',
    ppk: 'Pak Nanang',
    sumberDana: 'RM',
    adendumKe: 1,
    noKontrak: 'SPK-01/2026',
    rekanan: 'PT Bahari',
    nilaiKontrak: 100000000,
    tglKontrak: '2026-06-01',
    tglMulai: '2026-06-05',
    tglSelesaiKontrak: '2026-12-05',
    tglTargetBAST: '2026-12-05',
    nomorBAST: 'BAST/100/POA/2026',
    tglBAST: '2026-12-04',
    progresFisik: 100,
    realisasiKeuangan: 100000000
  });
  assert.equal(ok.success, true);

  const list = tataUsaha_getPaket('TOK', {});
  assert.equal(list.success, true);
  assert.equal(list.data.selesaiBastCount, 1);
  assert.equal(list.data.adendumCount, 1);
  assert.deepEqual(list.data.picOptions, ['Pak Hamzah', 'Pak Nanang']);
  assert.equal(list.data.items[0].statusTenggat, 'SELESAI_BAST');
});

test('SIKAP Kontrak — tataUsaha_importPaketBatch UPSERT & APPEND_NEW_ONLY', () => {
  const { paketSheet, masterSheet, auditLogs } = createKontrakMockEnv([{
    RowID: 'PKT-2026-OLD01',
    DivisiID: 'DIV-TU',
    Periode: '2026-11-W4',
    SubmittedBy: 'USR-TU-01',
    Timestamp: '2026-11-25T10:00:00Z',
    Status: 'ACTIVE',
    PaketID: 'PKT-2026-001',
    NamaPaket: 'Pemeliharaan KP. Orca 02',
    TahapPekerjaan: 'PELAKSANAAN',
    NomorKontrak: '042/SPK/POA/2026',
    RekananPenyedia: 'PT Samudra',
    NilaiKontrak: 500000000,
    ProgresFisikPct: 60,
    RealisasiKeuangan: 250000000
  }], [{
    PaketID: 'PKT-2026-001',
    NamaPaket: 'Pemeliharaan KP. Orca 02',
    DivisiID: 'DIV-TU',
    TahunAnggaran: 2026,
    PaguAnggaran: 550000000,
    JenisPengadaan: 'JASA_LAINNYA'
  }]);

  const resUpsert = tataUsaha_importPaketBatch('TOK', {
    mode: 'UPSERT',
    sourceFileName: 'Kontrak_Pak_Hamzah.xlsx',
    rows: [
      {
        paketId: 'PKT-2026-001',
        namaPaket: 'Pemeliharaan KP. Orca 02',
        picKontrak: 'Pak Hamzah',
        ppk: 'Pak Nanang',
        tahap: 'BAST',
        noKontrak: '042/SPK/POA/2026',
        rekanan: 'PT Samudra',
        nilaiKontrak: 500000000,
        progresFisik: 100,
        realisasiKeuangan: 500000000,
        nomorBAST: 'BAST/042/XII/2026',
        tglBAST: '05/12/2026',
        tglTargetBAST: '2026-12-06'
      },
      {
        namaPaket: 'Pengadaan Sparepart Radar',
        picKontrak: 'Pak Oji',
        tahap: 'Pelaksanaan',
        noKontrak: '099/SPK/POA/2026',
        rekanan: 'CV Bahari Jaya',
        nilaiKontrak: 200000000,
        progresFisik: 75,
        realisasiKeuangan: 100000000,
        tglTargetBAST: '2026-12-01'
      }
    ]
  });

  assert.equal(resUpsert.success, true);
  assert.equal(resUpsert.data.updated, 1);
  assert.equal(resUpsert.data.inserted, 1);
  assert.equal(paketSheet.rows.length, 4); // 1 header + 1 superseded + 2 active
  assert.equal(paketSheet.rows[1][5], 'SUPERSEDED'); // Baris lama ditandai SUPERSEDED
  assert.equal(masterSheet.rows.length, 3); // Paket baru ikut masuk Master_Paket
  assert.equal(auditLogs[0].aksi, 'IMPORT_PAKET_BATCH');

  const resSkip = tataUsaha_importPaketBatch('TOK', {
    mode: 'APPEND_NEW_ONLY',
    rows: [{ namaPaket: 'Pengadaan Sparepart Radar', noKontrak: '099/SPK/POA/2026', tahap: 'SELESAI' }]
  });
  assert.equal(resSkip.success, true);
  assert.equal(resSkip.data.skipped, 1);
  assert.equal(resSkip.data.inserted, 0);
});

test('SIKAP Self-Healing — _ensurePaketProgresColumns mendukung sheet legacy', () => {
  const legacyHeaders = [
    'RowID', 'DivisiID', 'Periode', 'SubmittedBy', 'Timestamp',
    'Status', 'SupersedesRowID', 'VoidReason', 'VoidedBy', 'VoidedAt',
    'PaketID', 'TahapPekerjaan', 'NilaiKontrak', 'RekananPenyedia', 'NomorKontrak',
    'ProgresFisikPct', 'RealisasiKeuangan', 'KendalaKeterangan', 'EvidenceUrl'
  ];
  const rows = [legacyHeaders.slice()];
  const mockSheet = {
    getLastColumn: () => rows[0].length,
    getLastRow: () => rows.length,
    getName: () => 'TX_Paket_Progres',
    getRange: (r, c, nr, nc) => ({
      getValues: () => [rows[r - 1].slice(c - 1, c - 1 + nc)],
      setValues: (vals) => {
        for (let ci = 0; ci < vals[0].length; ci++) {
          rows[r - 1][c - 1 + ci] = vals[0][ci];
        }
      }
    })
  };
  global.CacheService = undefined;
  global.SHEET_TU = { PAKET_PROGRES: 'TX_Paket_Progres' };
  _ensurePaketProgresColumns(mockSheet);
  assert.ok(rows[0].includes('TglTargetBAST'));
  assert.ok(rows[0].includes('NomorBAST'));
  assert.ok(rows[0].includes('PIC_Kontrak'));
});
