const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const FIXTURE = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/realisasi_2026.json'), 'utf8'));

function matrixToObjs(matrix) {
  const hdr = matrix[0];
  return matrix.slice(1).map((r) => {
    const o = {};
    hdr.forEach((h, i) => { o[h] = r[i]; });
    return o;
  });
}

function makeSheet(name, matrix) {
  const rows = matrix.map((r) => r.slice());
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
            const tr = r - 1 + ri;
            if (!rows[tr]) rows[tr] = [];
            for (let ci = 0; ci < vals[ri].length; ci++) {
              rows[tr][c - 1 + ci] = vals[ri][ci];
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

function createSikapSandbox(opts = {}) {
  const tuMatrix = opts.empty ? [FIXTURE.TX_TataUsaha[0]] : FIXTURE.TX_TataUsaha;
  const roMatrix = opts.empty ? [FIXTURE.TX_Anggaran_RO[0]] : FIXTURE.TX_Anggaran_RO;
  const tuSheet = makeSheet('TX_TataUsaha', tuMatrix);
  const roSheet = makeSheet('TX_Anggaran_RO', roMatrix);
  const cacheMap = new Map();
  cacheMap.set('sess_TOK', JSON.stringify({
    userId: 'USR-TU-01',
    role: 'STAF',
    divisiId: 'DIV-TU',
    status: 'APPROVED'
  }));
  const auditLogs = [];

  const ctx = {
    console,
    Date,
    Math,
    Number,
    String,
    Boolean,
    Array,
    Object,
    JSON,
    RegExp,
    Error,
    parseInt,
    parseFloat,
    isNaN,
    Logger: { log: () => {} },
    SpreadsheetApp: { flush: () => {} },
    LockService: {
      getScriptLock: () => ({
        tryLock: () => true,
        waitLock: () => true,
        releaseLock: () => {}
      })
    },
    CacheService: {
      getScriptCache: () => ({
        get: (k) => (cacheMap.has(k) ? cacheMap.get(k) : null),
        put: (k, v) => cacheMap.set(k, String(v))
      })
    },
    Utilities: {
      getUuid: () => '1234567890ABCDEF1234567890ABCDEF',
      formatDate: (d) => {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
      }
    },
    assertScope: () => {},
    ensureTataUsahaColumns: () => {},
    bumpTxVersion: () => {},
    _normalizeSikapWriteValue: (_c, v) => v,
    openTuSheet: (name) => (name === 'TX_Anggaran_RO' ? roSheet : tuSheet),
    openLogSheet: () => ({}),
    appendRowData: (_s, obj) => auditLogs.push(obj),
    sheetToObjects: (sheet) => matrixToObjs(sheet.rows)
  };

  vm.createContext(ctx);
  ['utils/Constants.js', 'utils/DateUtil.js', 'utils/Lock.js', 'services/TataUsahaService.js']
    .forEach((rel) => {
      vm.runInContext(fs.readFileSync(path.join(ROOT, rel), 'utf8'), ctx, { filename: rel });
    });

  return { ctx, tuSheet, roSheet, auditLogs };
}

test('1. tataUsaha_getKPI: Pagu per bulan tanpa lookahead, penyesuaian akrual negatif, & Des eksak PDF 11 Des', () => {
  const { ctx } = createSikapSandbox();

  // Agustus 2026: Pagu 408.772.488.000
  const kpiAug = ctx.tataUsaha_getKPI('TOK', { mode: 'monthly', month: 8, year: 2026 });
  assert.equal(kpiAug.success, true);
  assert.equal(kpiAug.data.paguTotal, 408772488000);
  assert.equal(kpiAug.data.realisasiSP2D, 177931709008);
  assert.equal(kpiAug.data.realisasiAkrual, 339177321425);

  // September 2026: akrual minggu negatif (-30.286.699.692) harus mengurangi YTD dengan tepat
  const kpiSep = ctx.tataUsaha_getKPI('TOK', { mode: 'monthly', month: 9, year: 2026 });
  assert.equal(kpiSep.success, true);
  assert.equal(kpiSep.data.paguTotal, 408772488000);
  assert.equal(kpiSep.data.realisasiSP2D, 241772059228);
  assert.equal(kpiSep.data.realisasiAkrual, 308890621733);

  // Oktober 2026: Pagu turun ke 392.671.146.000 (tidak boleh bocor ke Pagu Nov/Des 422.642.402.000)
  const kpiOct = ctx.tataUsaha_getKPI('TOK', { mode: 'monthly', month: 10, year: 2026 });
  assert.equal(kpiOct.success, true);
  assert.equal(kpiOct.data.paguTotal, 392671146000);
  assert.equal(kpiOct.data.realisasiSP2D, 319686728973);
  assert.equal(kpiOct.data.realisasiAkrual, 363365288257);

  // November 2026: Revisi ke-3 naik ke 422.642.402.000
  const kpiNov = ctx.tataUsaha_getKPI('TOK', { mode: 'monthly', month: 11, year: 2026 });
  assert.equal(kpiNov.success, true);
  assert.equal(kpiNov.data.paguTotal, 422642402000);
  assert.equal(kpiNov.data.realisasiSP2D, 371868642121);
  assert.equal(kpiNov.data.realisasiAkrual, 413538225308);

  // Desember 2026: Cocok eksak hingga rupiah dengan PDF 11 Desember 2026
  const kpiDec = ctx.tataUsaha_getKPI('TOK', { mode: 'monthly', month: 12, year: 2026 });
  assert.equal(kpiDec.success, true);
  assert.equal(kpiDec.data.paguReguler, 308150954000);
  assert.equal(kpiDec.data.paguABT, 114491448000);
  assert.equal(kpiDec.data.paguTotal, 422642402000);
  assert.equal(kpiDec.data.realisasiSP2D, 378592995733);
  assert.equal(kpiDec.data.sisaSP2D, 44049406267);
  assert.equal(kpiDec.data.pctSP2D, 89.58);
  assert.equal(kpiDec.data.realisasiAkrual, 415457285564);
  assert.equal(kpiDec.data.pctAkrual, 98.3);
  assert.equal(kpiDec.data.ketersediaanDana, 7185116436);
  assert.equal(kpiDec.data.revisiKeAktif, 'Revisi 3');
  assert.equal(kpiDec.data.kegiatanSummary.length, 3);
  assert.equal(kpiDec.data.kegiatanSummary[0].kode, '2350');
  assert.equal(kpiDec.data.kegiatanSummary[0].pagu, 417458565000);
});

test('2. tataUsaha_getTren: kurva-S memuat penurunan akrual September dengan akurat', () => {
  const { ctx } = createSikapSandbox();
  const res = ctx.tataUsaha_getTren('TOK', { mode: 'monthly', month: 12, year: 2026 });
  assert.equal(res.success, true);
  const idxSep = res.data.months.indexOf('2026-09');
  const idxDec = res.data.months.indexOf('2026-12');
  assert.equal(res.data.akrualBulanan[idxSep], -30286699692);
  assert.equal(res.data.sp2dYtd[idxDec], 378592995733);
  assert.equal(res.data.akrualYtd[idxDec], 415457285564);
  assert.equal(res.data.paguReguler + res.data.paguABT, 422642402000);
});

test('3. tataUsaha_getAnggaranRO: pengelompokan Kegiatan 2350/2352/2355 tanpa double-count komponen', () => {
  const { ctx } = createSikapSandbox();
  const res = ctx.tataUsaha_getAnggaranRO('TOK', { mode: 'monthly', month: 12, year: 2026 });
  assert.equal(res.success, true);
  assert.equal(res.data.bulan, '2026-12');
  assert.deepEqual(Array.from(res.data.availableMonths), ['2026-08', '2026-09', '2026-10', '2026-11', '2026-12']);
  assert.equal(res.data.rows.length, 24);
  assert.equal(res.data.total.pagu, 422642402000);
  assert.equal(res.data.total.sp2d, 378592995733);
  assert.equal(res.data.total.akrual, 415457285564);
  assert.equal(res.data.total.ketersediaanDana, 7185116436);

  const g2350 = res.data.kegiatanGroups.find((g) => g.kode === '2350');
  const g2352 = res.data.kegiatanGroups.find((g) => g.kode === '2352');
  const g2355 = res.data.kegiatanGroups.find((g) => g.kode === '2355');
  assert.equal(g2350.pagu, 417458565000);
  assert.equal(g2352.pagu, 3941606000);
  assert.equal(g2355.pagu, 1242231000);
});

test('4. tataUsaha_importRealisasiExcel: impor ulang idempoten, supersede bulan sama, & hitung delta tepat', () => {
  const { ctx, roSheet, tuSheet } = createSikapSandbox({ empty: true });

  const augObjs = matrixToObjs(FIXTURE.TX_Anggaran_RO).filter((r) => r.Bulan === '2026-08').map((r) => ({
    kodeKegiatan: r.KodeKegiatan,
    kodeRO: r.KodeRO,
    parentKode: r.ParentKode,
    level: r.Level,
    namaUraian: r.NamaUraian,
    pagu: r.PaguAnggaran,
    sp2d: r.RealisasiSP2D,
    akrual: r.RealisasiAkrual
  }));
  const sepObjs = matrixToObjs(FIXTURE.TX_Anggaran_RO).filter((r) => r.Bulan === '2026-09').map((r) => ({
    kodeKegiatan: r.KodeKegiatan,
    kodeRO: r.KodeRO,
    parentKode: r.ParentKode,
    level: r.Level,
    namaUraian: r.NamaUraian,
    pagu: r.PaguAnggaran,
    sp2d: r.RealisasiSP2D,
    akrual: r.RealisasiAkrual
  }));

  const res1 = ctx.tataUsaha_importRealisasiExcel('TOK', {
    snapshots: [
      { bulan: '2026-08', tanggalCutOff: '2026-08-31', revisiKe: 'Awal', rows: augObjs },
      { bulan: '2026-09', tanggalCutOff: '2026-09-26', revisiKe: 'Awal', rows: sepObjs }
    ]
  });
  assert.equal(res1.success, true);
  assert.deepEqual(Array.from(res1.data.importedMonths), ['2026-08', '2026-09']);
  assert.equal(res1.data.totalRoRows, 36);

  const kpiSep = ctx.tataUsaha_getKPI('TOK', { mode: 'monthly', month: 9, year: 2026 });
  assert.equal(kpiSep.data.paguABT, 114491448000);
  assert.equal(kpiSep.data.realisasiSP2D, 241772059228);
  assert.equal(kpiSep.data.realisasiAkrual, 308890621733);

  // Re-impor bulan September saja: baris Sept sebelumnya harus SUPERSEDED, total tidak berlipat ganda
  const res2 = ctx.tataUsaha_importRealisasiExcel('TOK', {
    snapshots: [
      { bulan: '2026-09', tanggalCutOff: '2026-09-26', revisiKe: 'Awal', rows: sepObjs }
    ]
  });
  assert.equal(res2.success, true);
  const activeRoSep = matrixToObjs(roSheet.rows).filter((r) => r.Bulan === '2026-09' && r.Status === 'ACTIVE');
  const supersededRoSep = matrixToObjs(roSheet.rows).filter((r) => r.Bulan === '2026-09' && r.Status === 'SUPERSEDED');
  assert.equal(activeRoSep.length, 18);
  assert.equal(supersededRoSep.length, 18);
  const activeTu = matrixToObjs(tuSheet.rows).filter((r) => r.Status === 'ACTIVE');
  assert.equal(activeTu.length, 2);

  const kpiSepAfter = ctx.tataUsaha_getKPI('TOK', { mode: 'monthly', month: 9, year: 2026 });
  assert.equal(kpiSepAfter.data.realisasiSP2D, 241772059228);
  assert.equal(kpiSepAfter.data.realisasiAkrual, 308890621733);
});

test('5. tataUsaha_importRealisasiExcel: deduplikasi banyak sheet per bulan & tolak sheet template kosong (6 Nov)', () => {
  const { ctx, tuSheet, roSheet } = createSikapSandbox({ empty: true });

  const toRows = (bulan) => matrixToObjs(FIXTURE.TX_Anggaran_RO)
    .filter((r) => r.Bulan === bulan)
    .map((r) => ({
      kodeKegiatan: r.KodeKegiatan,
      kodeRO: r.KodeRO,
      parentKode: r.ParentKode,
      level: r.Level,
      namaUraian: r.NamaUraian,
      pagu: r.PaguAnggaran,
      sp2d: r.RealisasiSP2D,
      akrual: r.RealisasiAkrual
    }));

  const augObjs = toRows('2026-08');
  const sepEarlyObjs = toRows('2026-09').map((r) => ({
    ...r,
    sp2d: Math.round(r.sp2d * 0.5),
    akrual: Math.round(r.akrual * 0.5)
  }));
  const sepLateObjs = toRows('2026-09');
  const novBlankTemplateObjs = toRows('2026-11').map((r, idx) => ({
    ...r,
    sp2d: idx === 0 ? 29409000 : 0,
    akrual: 0
  }));

  const res = ctx.tataUsaha_importRealisasiExcel('TOK', {
    sumberInput: 'IMPORT_EXCEL',
    snapshots: [
      { bulan: '2026-08', tanggalCutOff: '2026-08-31', revisiKe: 'Awal', rows: augObjs },
      { bulan: '2026-09', tanggalCutOff: '2026-09-05', revisiKe: 'Awal', rows: sepEarlyObjs },
      { bulan: '2026-09', tanggalCutOff: '2026-09-26', revisiKe: 'Awal', rows: sepLateObjs },
      { bulan: '2026-11', tanggalCutOff: '2026-11-06', revisiKe: 'Revisi 2', rows: novBlankTemplateObjs }
    ]
  });

  assert.equal(res.success, true);
  assert.deepEqual(Array.from(res.data.importedMonths), ['2026-08', '2026-09']);
  const activeTu = matrixToObjs(tuSheet.rows).filter((r) => r.Status === 'ACTIVE');
  assert.equal(activeTu.length, 2);
  assert.equal(activeTu.some((r) => r.Bulan === '2026-11'), false);
  const activeRoNov = matrixToObjs(roSheet.rows).filter((r) => r.Bulan === '2026-11' && r.Status === 'ACTIVE');
  assert.equal(activeRoNov.length, 0);

  const kpiSep = ctx.tataUsaha_getKPI('TOK', { mode: 'monthly', month: 9, year: 2026 });
  assert.equal(kpiSep.data.realisasiSP2D, 241772059228);
  assert.equal(kpiSep.data.realisasiAkrual, 308890621733);
});

test('6. tataUsaha_submitRealisasiRO: submit manual per-sheet memperbarui bulan terkait & menghitung ulang delta bulan berikutnya', () => {
  const { ctx, tuSheet } = createSikapSandbox();
  const kpiNovBefore = ctx.tataUsaha_getKPI('TOK', { mode: 'monthly', month: 11, year: 2026 });
  const decBefore = matrixToObjs(tuSheet.rows).find((r) => String(r.Periode || '').startsWith('2026-12') && r.Status === 'ACTIVE');
  assert.ok(decBefore);

  const novRows = matrixToObjs(FIXTURE.TX_Anggaran_RO)
    .filter((r) => r.Bulan === '2026-11')
    .map((r) => ({
      kodeKegiatan: r.KodeKegiatan,
      kodeRO: r.KodeRO,
      parentKode: r.ParentKode,
      level: r.Level,
      namaUraian: r.NamaUraian,
      pagu: r.PaguAnggaran,
      sp2d: r.RealisasiSP2D,
      akrual: r.RealisasiAkrual
    }));

  // Validasi penolakan jika SP2D melebihi pagu pada baris berpagu > 0
  const invalidRows = novRows.map((r, i) => (i === 0 ? { ...r, sp2d: r.pagu + 1000 } : r));
  const errRes = ctx.tataUsaha_submitRealisasiRO('TOK', {
    bulan: '2026-11',
    tanggalCutOff: '2026-11-28',
    revisiKe: 'Revisi 2',
    rows: invalidRows
  });
  assert.equal(errRes.success, false);
  assert.match(errRes.error, /melebihi Pagu Anggaran/i);

  // Ubah SP2D salah satu baris komponen (+1.000.000) dan submit ulang 2026-11
  const editedRows = novRows.map((r) => ({ ...r }));
  const compIdx = editedRows.findIndex((r) => r.level === 'KOMPONEN' && r.sp2d + 1000000 <= r.pagu);
  assert.ok(compIdx >= 0);
  const comp = editedRows[compIdx];
  comp.sp2d += 1000000;
  // Sinkronkan parent RO jika perlu
  if (comp.parentKode) {
    const parent = editedRows.find((r) => r.kodeRO === comp.parentKode);
    if (parent) parent.sp2d += 1000000;
  }

  const resSubmit = ctx.tataUsaha_submitRealisasiRO('TOK', {
    bulan: '2026-11',
    tanggalCutOff: '2026-11-28',
    revisiKe: 'Revisi 2',
    catatanRevisi: 'Koreksi input manual sheet November',
    rows: editedRows
  });
  assert.equal(resSubmit.success, true);
  assert.deepEqual(Array.from(resSubmit.data.importedMonths), ['2026-11']);
  assert.equal(resSubmit.data.summary.bulan, '2026-11');

  // KPI November naik +1.000.000 SP2D dan delta Desember TX_TataUsaha menyesuaikan (-1.000.000)
  // sehingga KPI Desember YTD harus tetap presisi
  const kpiNovEdited = ctx.tataUsaha_getKPI('TOK', { mode: 'monthly', month: 11, year: 2026 });
  assert.equal(kpiNovEdited.data.realisasiSP2D, kpiNovBefore.data.realisasiSP2D + 1000000);
  const activeDecTu = matrixToObjs(tuSheet.rows).filter((r) => String(r.Periode || '').startsWith('2026-12') && r.Status === 'ACTIVE');
  assert.equal(activeDecTu.length, 1);
  assert.equal(activeDecTu[0].RealisasiSP2D_Minggu, decBefore.RealisasiSP2D_Minggu - 1000000);
  const kpiDec = ctx.tataUsaha_getKPI('TOK', { mode: 'monthly', month: 12, year: 2026 });
  assert.equal(kpiDec.data.realisasiSP2D, 378592995733);
  assert.equal(kpiDec.data.realisasiAkrual, 415457285564);
  assert.equal(kpiDec.data.ketersediaanDana, 7185116436);
});
