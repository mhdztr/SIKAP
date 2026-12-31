/**
 * services/TataUsahaService.js
 * Modul Tata Usaha — anggaran SP2D dan Akrual.
 *
 * Fungsi publik (google.script.run):
 *   tataUsaha_getKPI(token, filter)
 *   tataUsaha_getHistory(token, filter)
 *   tataUsaha_submitMingguan(token, params)
 *   tataUsaha_revisi(token, params)
 *   tataUsaha_anulir(token, params)
 *
 * RBAC (sesuai PRD §7 + konfirmasi 15 Sep 2026):
 *   Baca    : semua APPROVED (SUPERADMIN/DIREKTUR cross-divisi; KADIV/STAF hanya DIV-TU)
 *   Submit  : SUPERADMIN + KADIV(DIV-TU) + STAF(DIV-TU)
 *   Revisi  : SUPERADMIN + KADIV(DIV-TU) + STAF(DIV-TU)
 *   Anulir  : SUPERADMIN + DIREKTUR + KADIV(DIV-TU)  [Staf tidak bisa anulir]
 *
 * Kalkulasi on-read (tidak disimpan ke sheet, sesuai DATA_SCHEMA.md):
 *   PaguTotal, RealisasiAkumulatif SP2D & Akrual, Sisa SP2D & Akrual, %SP2D, %Akrual.
 *
 * Void (anulir) — PRD §7 aturan:
 *   - VoidReason wajib, tidak bisa kosong.
 *   - Setelah void, periode tersebut terbuka kembali untuk submit baru.
 *   - Duplikat-cek hanya memblokir jika ada baris ACTIVE; baris VOID tidak menghalangi.
 */

var _TU_DIVISI_ID = 'DIV-TU';

var _TU_KEGIATAN_NAMES = {
  '2350': 'Pengendalian Operasi Armada Pengawasan',
  '2352': 'Pemantauan Sumber Daya Kelautan dan Perikanan',
  '2355': 'Dukungan Manajemen Direktorat POA'
};

function _tuDateToYm(dt) {
  if (!dt) return '';
  var d = dt instanceof Date ? dt : new Date(dt);
  if (isNaN(d.getTime())) return '';
  var m = d.getMonth() + 1;
  return d.getFullYear() + '-' + (m < 10 ? '0' + m : String(m));
}

function _tuFormatYmd(val) {
  if (!val) return '';
  if (val instanceof Date && !isNaN(val.getTime())) {
    var m = val.getMonth() + 1;
    var day = val.getDate();
    return val.getFullYear() + '-' + (m < 10 ? '0' + m : String(m)) + '-' + (day < 10 ? '0' + day : String(day));
  }
  var s = String(val).trim();
  return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.substring(0, 10) : s;
}

function _tuBuildRoHierarchyData(roRows, targetBulan) {
  var filtered = roRows.filter(function (r) {
    return String(r['Status']) === ROW_STATUS.ACTIVE &&
           (!targetBulan || String(r['Bulan'] || '').trim() === targetBulan);
  });

  var groupsMap = {};
  var groupOrder = [];
  var outRows = [];
  var totalPagu = 0, totalSp2d = 0, totalAkrual = 0;

  filtered.forEach(function (r) {
    var keg = String(r['KodeKegiatan'] || '').trim() || 'LAINNYA';
    var kodeRO = String(r['KodeRO'] || '').trim();
    var parentKode = String(r['ParentKode'] || '').trim();
    var level = String(r['Level'] || 'OUTPUT').toUpperCase().trim() || 'OUTPUT';
    var nama = String(r['NamaUraian'] || '').trim();
    var sumber = String(r['SumberDana'] || 'REGULER').toUpperCase().trim() || 'REGULER';
    var pagu = _num(r['PaguAnggaran']);
    var sp2d = _num(r['RealisasiSP2D']);
    var akrual = _num(r['RealisasiAkrual']);
    var ketersediaan = r['KetersediaanDana'] !== '' && r['KetersediaanDana'] !== undefined && r['KetersediaanDana'] !== null
      ? _num(r['KetersediaanDana'])
      : (pagu - akrual);
    var pctSP2D = pagu > 0 ? _round((sp2d / pagu) * 100, 2) : 0;
    var pctAkrual = pagu > 0 ? _round((akrual / pagu) * 100, 2) : 0;
    var sisaSP2D = pagu - sp2d;

    var item = {
      rowId: String(r['RowID'] || ''),
      bulan: String(r['Bulan'] || '').trim(),
      tanggalCutOff: _tuFormatYmd(r['TanggalCutOff']),
      kodeKegiatan: keg,
      kodeRO: kodeRO,
      parentKode: parentKode,
      level: level,
      namaUraian: nama,
      sumberDana: sumber,
      pagu: pagu,
      sp2d: sp2d,
      akrual: akrual,
      pctSP2D: pctSP2D,
      pctAkrual: pctAkrual,
      sisaSP2D: sisaSP2D,
      ketersediaanDana: ketersediaan,
      selisihAkrualSp2d: akrual - sp2d
    };
    outRows.push(item);

    if (!groupsMap[keg]) {
      groupsMap[keg] = {
        kode: keg,
        nama: _TU_KEGIATAN_NAMES[keg] || ('Kegiatan ' + keg),
        rows: [],
        outputRows: [],
        pagu: 0, sp2d: 0, akrual: 0,
        pctSP2D: 0, pctAkrual: 0, sisaSP2D: 0, ketersediaanDana: 0
      };
      groupOrder.push(keg);
    }
    groupsMap[keg].rows.push(item);
    if (level === 'OUTPUT') {
      groupsMap[keg].outputRows.push(item);
    }
  });

  var kegiatanGroups = groupOrder.map(function (keg) {
    var g = groupsMap[keg];
    // Anti double-counting: jumlahkan hanya Level === OUTPUT (fallback ke semua baris bila tidak ada OUTPUT)
    var sourceForSum = g.outputRows.length > 0 ? g.outputRows : g.rows;
    sourceForSum.forEach(function (it) {
      g.pagu += it.pagu;
      g.sp2d += it.sp2d;
      g.akrual += it.akrual;
    });
    g.sisaSP2D = g.pagu - g.sp2d;
    g.ketersediaanDana = g.pagu - g.akrual;
    g.pctSP2D = g.pagu > 0 ? _round((g.sp2d / g.pagu) * 100, 2) : 0;
    g.pctAkrual = g.pagu > 0 ? _round((g.akrual / g.pagu) * 100, 2) : 0;

    totalPagu += g.pagu;
    totalSp2d += g.sp2d;
    totalAkrual += g.akrual;

    return {
      kode: g.kode,
      nama: g.nama,
      pagu: g.pagu,
      sp2d: g.sp2d,
      akrual: g.akrual,
      pctSP2D: g.pctSP2D,
      pctAkrual: g.pctAkrual,
      sisaSP2D: g.sisaSP2D,
      ketersediaanDana: g.ketersediaanDana,
      rows: g.rows
    };
  });

  var cutOff = outRows.length ? outRows[0].tanggalCutOff : '';

  return {
    bulan: targetBulan || '',
    tanggalCutOff: cutOff,
    kegiatanGroups: kegiatanGroups,
    rows: outRows,
    total: {
      pagu: totalPagu,
      sp2d: totalSp2d,
      akrual: totalAkrual,
      pctSP2D: totalPagu > 0 ? _round((totalSp2d / totalPagu) * 100, 2) : 0,
      pctAkrual: totalPagu > 0 ? _round((totalAkrual / totalPagu) * 100, 2) : 0,
      sisaSP2D: totalPagu - totalSp2d,
      ketersediaanDana: totalPagu - totalAkrual
    }
  };
}

function _tuReadRoRowsSafe() {
  try {
    if (typeof SHEET_TU === 'undefined' || !SHEET_TU.ANGGARAN_RO) return [];
    var roSheet = openTuSheet(SHEET_TU.ANGGARAN_RO);
    return sheetToObjects(roSheet) || [];
  } catch (e) {
    Logger.log('[_tuReadRoRowsSafe] ' + e.message);
    return [];
  }
}

function _tuExtractAvailableRoMonths(roRows) {
  var seen = {};
  (roRows || []).forEach(function (r) {
    if (String(r['Status']) !== ROW_STATUS.ACTIVE) return;
    var b = String(r['Bulan'] || '').trim();
    if (/^\d{4}-\d{2}$/.test(b)) seen[b] = true;
  });
  return Object.keys(seen).sort();
}

/**
 * Berapa kali Pagu sudah direvisi.
 *
 * Definisi: jumlah TRANSISI nilai (PaguReguler, PaguABT) pada baris ACTIVE
 * yang berbeda dari baris ACTIVE sebelumnya, dibaca kronologis. Baris
 * pertama tidak dihitung — itu pagu awal, bukan revisi.
 *
 * Menghitung seluruh riwayat, bukan hanya rantai Supersedes satu periode,
 * karena Pagu bersifat kumulatif: nilainya diwarisi laporan minggu
 * sebelumnya, jadi revisi bisa terjadi di periode mana pun.
 *
 * Dihitung dari perubahan NILAI, bukan dari `CatatanRevisiPagu` yang terisi:
 * `tataUsaha_revisi` mewajibkan alasan revisi tapi tidak memaksa Catatan
 * Revisi Pagu walau Pagu berubah, jadi menghitung dari kolom catatan akan
 * understated.
 *
 * @param {Array<Object>} activeRows Baris TX_TataUsaha berstatus ACTIVE.
 * @returns {number} jumlah revisi pagu yang sudah terjadi.
 */
function _tuHitungRevisiPagu(activeRows) {
  var urut = activeRows.slice().sort(function (a, b) {
    return new Date(a['Timestamp']) - new Date(b['Timestamp']);
  });
  var jumlah = 0;
  var prev = null;
  for (var i = 0; i < urut.length; i++) {
    var cur = { r: _num(urut[i]['PaguReguler']), a: _num(urut[i]['PaguABT']) };
    if (prev && (cur.r !== prev.r || cur.a !== prev.a)) jumlah++;
    prev = cur;
  }
  return jumlah;
}

// ── BACA KPI ─────────────────────────────────────────────

/**
 * KPI aggregate Tata Usaha untuk periode yang dipilih.
 *
 * @param {string} token
 * @param {{mode:string, month:number, year:number, dateFrom:string, dateTo:string}} filter
 * @returns {{success:boolean, data:{
 *   paguReguler: number, paguABT: number, paguTotal: number,
 *   revisiPagu: number,   // berapa kali pagu sudah direvisi (seluruh riwayat)
 *   realisasiSP2D: number, realisasiAkrual: number,
 *   sisaSP2D: number, sisaAkrual: number,
 *   pctSP2D: number, pctAkrual: number,
 *   mingguTerakhirSubmit: string, periodeAktif: string
 * }}}
 */
function tataUsaha_getKPI(token, filter) {
  try {
    var session = _tuRequireSession(token);
    _tuAssertRead(session);

    try {
      _tuAutoSyncIfStale();
    } catch (syncErr) {
      Logger.log('[tataUsaha_getKPI autoSync] ' + syncErr.message);
    }

    var sheet  = openTuSheet(SHEET_TU.TATA_USAHA);
    var rows   = sheetToObjects(sheet);
    var range  = filterToDateRange(filter || { mode: 'monthly', month: new Date().getMonth()+1, year: new Date().getFullYear() });

    // Baris ACTIVE dalam range filter
    var activeInRange = rows.filter(function (r) {
      return String(r['Status']) === ROW_STATUS.ACTIVE &&
             isInRange(new Date(r['Timestamp']), range);
    });

    // Pagu: ambil dari baris ACTIVE terbaru s.d. range.endDate agar revisi pagu di bulan depan tidak bocor ke masa lalu
    var activeAll = rows.filter(function (r) { return String(r['Status']) === ROW_STATUS.ACTIVE; });
    var activeUpToEnd = activeAll.filter(function (r) {
      var ts = new Date(r['Timestamp']);
      return !isNaN(ts.getTime()) && ts <= range.endDate;
    });
    activeUpToEnd.sort(function (a, b) { return new Date(b['Timestamp']) - new Date(a['Timestamp']); });
    activeAll.sort(function (a, b) { return new Date(b['Timestamp']) - new Date(a['Timestamp']); });
    var latestActive = activeUpToEnd[0] || activeAll[0] || null;
    var revisiScopeRows = activeUpToEnd.length > 0 ? activeUpToEnd : activeAll;

    var paguReguler = latestActive ? _num(latestActive['PaguReguler']) : 0;
    var paguABT     = latestActive ? _num(latestActive['PaguABT'])     : 0;
    var paguTotal   = paguReguler + paguABT;

    // Realisasi akumulatif = SUM dari baris ACTIVE secara YTD (1 Jan s.d. batas akhir filter)
    var tahunRef = range.startDate.getFullYear();
    var ytdStart = new Date(tahunRef, 0, 1);

    var realisasiSP2D_Reguler   = 0;
    var realisasiSP2D_ABT       = 0;
    var realisasiAkrual_Reguler = 0;
    var realisasiAkrual_ABT     = 0;

    rows.forEach(function (r) {
      if (String(r['Status']) !== ROW_STATUS.ACTIVE) return;
      var ts = new Date(r['Timestamp']);
      if (ts >= ytdStart && ts <= range.endDate) {
        var sp2dReg = _num(r['RealisasiSP2D_Reguler_Minggu']);
        var sp2dAbt = _num(r['RealisasiSP2D_ABT_Minggu']);
        var akruReg = _num(r['RealisasiAkrual_Reguler_Minggu']);
        var akruAbt = _num(r['RealisasiAkrual_ABT_Minggu']);
        var legSP2D = _num(r['RealisasiSP2D_Minggu']);
        var legAkru = _num(r['RealisasiAkrual_Minggu']);

        if (sp2dReg !== 0 || sp2dAbt !== 0) {
          realisasiSP2D_Reguler += sp2dReg;
          realisasiSP2D_ABT     += sp2dAbt;
        } else {
          // Fallback legacy row
          realisasiSP2D_Reguler += legSP2D;
        }

        if (akruReg !== 0 || akruAbt !== 0) {
          realisasiAkrual_Reguler += akruReg;
          realisasiAkrual_ABT     += akruAbt;
        } else {
          // Fallback legacy row
          realisasiAkrual_Reguler += legAkru;
        }
      }
    });

    var realisasiSP2D_Total   = realisasiSP2D_Reguler + realisasiSP2D_ABT;
    var realisasiAkrual_Total = realisasiAkrual_Reguler + realisasiAkrual_ABT;

    // Sisa Pagu (Pagu - Realisasi SP2D)
    var sisaSP2D_Reguler = paguReguler - realisasiSP2D_Reguler;
    var sisaSP2D_ABT     = paguABT     - realisasiSP2D_ABT;
    var sisaSP2D_Total   = paguTotal   - realisasiSP2D_Total;

    var sisaAkrual_Reguler = paguReguler - realisasiAkrual_Reguler;
    var sisaAkrual_ABT     = paguABT     - realisasiAkrual_ABT;
    var sisaAkrual_Total   = paguTotal   - realisasiAkrual_Total;

    // Persentase Serapan Konsolidasi Nasional yang sah: (Total SP2D Reguler + ABT) / (Total Pagu) * 100
    var pctSP2D_Reguler    = paguReguler > 0 ? _round((realisasiSP2D_Reguler / paguReguler) * 100, 2) : 0;
    var pctSP2D_ABT        = paguABT     > 0 ? _round((realisasiSP2D_ABT     / paguABT)     * 100, 2) : 0;
    var pctSerapanNasional = paguTotal   > 0 ? _round((realisasiSP2D_Total   / paguTotal)   * 100, 2) : 0;

    var pctAkrual_Reguler = paguReguler > 0 ? _round((realisasiAkrual_Reguler / paguReguler) * 100, 2) : 0;
    var pctAkrual_ABT     = paguABT     > 0 ? _round((realisasiAkrual_ABT     / paguABT)     * 100, 2) : 0;
    var pctAkrual_Total   = paguTotal   > 0 ? _round((realisasiAkrual_Total   / paguTotal)   * 100, 2) : 0;

    // Minggu terakhir submit (ACTIVE terbaru dalam range)
    var latest = activeInRange.slice().sort(function (a, b) {
      return new Date(b['Timestamp']) - new Date(a['Timestamp']);
    })[0];

    var endYm = _tuDateToYm(range.endDate);
    var roRows = _tuReadRoRowsSafe();
    var roMonths = _tuExtractAvailableRoMonths(roRows);
    var roMonthsLeq = roMonths.filter(function (m) { return !endYm || m <= endYm; });
    var roTargetBulan = roMonthsLeq.length ? roMonthsLeq[roMonthsLeq.length - 1] : '';
    var kegiatanSummary = [];
    if (roTargetBulan) {
      var roAgg = _tuBuildRoHierarchyData(roRows, roTargetBulan);
      kegiatanSummary = roAgg.kegiatanGroups.map(function (g) {
        return {
          kode: g.kode,
          nama: g.nama,
          pagu: g.pagu,
          sp2d: g.sp2d,
          akrual: g.akrual,
          pctSP2D: g.pctSP2D,
          pctAkrual: g.pctAkrual,
          ketersediaanDana: g.ketersediaanDana
        };
      });
    }

    return {
      success: true,
      data: {
        paguReguler:             paguReguler,
        paguABT:                 paguABT,
        paguTotal:               paguTotal,
        revisiPagu:              _tuHitungRevisiPagu(revisiScopeRows),
        revisiKeAktif:           latestActive && latestActive['RevisiKeAktif'] ? String(latestActive['RevisiKeAktif']) : '',
        tanggalCutOff:           latestActive && latestActive['TanggalCutOff'] ? _tuFormatYmd(latestActive['TanggalCutOff']) : (latestActive ? _tuFormatYmd(latestActive['Timestamp']) : ''),
        realisasiSP2D:           realisasiSP2D_Total,
        realisasiSP2D_Reguler:   realisasiSP2D_Reguler,
        realisasiSP2D_ABT:       realisasiSP2D_ABT,
        realisasiAkrual:         realisasiAkrual_Total,
        realisasiAkrual_Reguler: realisasiAkrual_Reguler,
        realisasiAkrual_ABT:     realisasiAkrual_ABT,
        sisaSP2D:                sisaSP2D_Total,
        sisaSP2D_Reguler:        sisaSP2D_Reguler,
        sisaSP2D_ABT:            sisaSP2D_ABT,
        sisaAkrual:              sisaAkrual_Total,
        sisaAkrual_Reguler:      sisaAkrual_Reguler,
        sisaAkrual_ABT:          sisaAkrual_ABT,
        ketersediaanDana:        sisaAkrual_Total,
        ketersediaanDana_Reguler: sisaAkrual_Reguler,
        ketersediaanDana_ABT:    sisaAkrual_ABT,
        pctSP2D:                 pctSerapanNasional,
        pctSP2D_Reguler:         pctSP2D_Reguler,
        pctSP2D_ABT:             pctSP2D_ABT,
        pctSerapanNasional:      pctSerapanNasional,
        pctAkrual:               pctAkrual_Total,
        pctAkrual_Reguler:       pctAkrual_Reguler,
        pctAkrual_ABT:           pctAkrual_ABT,
        kegiatanSummary:         kegiatanSummary,
        roBulan:                 roTargetBulan,
        mingguTerakhirSubmit:    latest ? String(latest['Periode']) : null,
        periodeAktif:            getCurrentPeriode()
      }
    };
  } catch (e) {
    Logger.log('[tataUsaha_getKPI] ' + e.message);
    return { success: false, error: e.message };
  }
}

// ── RIWAYAT ───────────────────────────────────────────────

/**
 * Riwayat baris transaksi (semua status) dalam range filter.
 * Termasuk VoidReason — visible ke seluruh divisi (PRD §7).
 *
 * @param {string} token
 * @param {Object} filter
 */
function tataUsaha_getHistory(token, filter) {
  try {
    var session = _tuRequireSession(token);
    _tuAssertRead(session);

    var sheet = openTuSheet(SHEET_TU.TATA_USAHA);
    var rows  = sheetToObjects(sheet);
    var range = filterToDateRange(filter || { mode: 'monthly', month: new Date().getMonth()+1, year: new Date().getFullYear() });

    var filtered = rows.filter(function (r) {
      return isInRange(new Date(r['Timestamp']), range);
    });

    // Urutkan terbaru di atas
    filtered.sort(function (a, b) { return new Date(b['Timestamp']) - new Date(a['Timestamp']); });

    var data = filtered.map(function (r) {
      var paguReguler = _num(r['PaguReguler']);
      var paguABT     = _num(r['PaguABT']);
      var sp2dReg     = _num(r['RealisasiSP2D_Reguler_Minggu']);
      var sp2dAbt     = _num(r['RealisasiSP2D_ABT_Minggu']);
      var akruReg     = _num(r['RealisasiAkrual_Reguler_Minggu']);
      var akruAbt     = _num(r['RealisasiAkrual_ABT_Minggu']);
      var sp2dTot     = (sp2dReg !== 0 || sp2dAbt !== 0) ? (sp2dReg + sp2dAbt) : _num(r['RealisasiSP2D_Minggu']);
      var akruTot     = (akruReg !== 0 || akruAbt !== 0) ? (akruReg + akruAbt) : _num(r['RealisasiAkrual_Minggu']);

      return {
        rowId:                   String(r['RowID']),
        periode:                 String(r['Periode']),
        submittedBy:             String(r['SubmittedBy']),
        timestamp:               r['Timestamp'] ? new Date(r['Timestamp']).toISOString() : null,
        status:                  String(r['Status']),
        paguReguler:             paguReguler,
        paguABT:                 paguABT,
        paguTotal:               paguReguler + paguABT,
        realisasiSP2D:           sp2dTot,
        realisasiSP2D_Reguler:   sp2dReg,
        realisasiSP2D_ABT:       sp2dAbt,
        realisasiAkrual:         akruTot,
        realisasiAkrual_Reguler: akruReg,
        realisasiAkrual_ABT:     akruAbt,
        catatanRevisiPagu:       String(r['CatatanRevisiPagu'] || ''),
        supersedesRowId:         String(r['SupersedesRowID'] || ''),
        // Komentar anulir — visible ke seluruh divisi (PRD §7)
        voidReason:              String(r['VoidReason']  || ''),
        voidedBy:                String(r['VoidedBy']    || ''),
        voidedAt:                r['VoidedAt'] ? new Date(r['VoidedAt']).toISOString() : null
      };
    });

    return { success: true, data: data };
  } catch (e) {
    Logger.log('[tataUsaha_getHistory] ' + e.message);
    return { success: false, error: e.message };
  }
}

// ── SUBMIT MINGGUAN ───────────────────────────────────────

/**
 * Submit laporan mingguan baru.
 *
 * @param {string} token
 * @param {{
 *   periode: string,          // "YYYY-MM-WW"; opsional, default: getCurrentPeriode()
 *   paguReguler: number,
 *   paguABT: number,
 *   realisasiSP2D: number,
 *   realisasiAkrual: number,
 *   realisasiSP2D_Reguler?: number,
 *   realisasiSP2D_ABT?: number,
 *   realisasiAkrual_Reguler?: number,
 *   realisasiAkrual_ABT?: number,
 *   catatanRevisiPagu: string  // opsional; wajib jika Pagu berubah dari sebelumnya
 * }} params
 */
function tataUsaha_submitMingguan(token, params) {
  try {
    return withLock(function () {
      var session = _tuRequireSession(token);
      _tuAssertWrite(session);

      var periode         = (params.periode || getCurrentPeriode()).trim();
      var paguReguler     = _numParam(params.paguReguler,    'Pagu Reguler');
      var paguABT         = _numParam(params.paguABT,        'Pagu ABT');

      // Matriks 2x2 Realisasi: Reguler & ABT
      var sp2dReg = params.realisasiSP2D_Reguler !== undefined && params.realisasiSP2D_Reguler !== '' ? _numParam(params.realisasiSP2D_Reguler, 'Realisasi SP2D Reguler') : null;
      var sp2dAbt = params.realisasiSP2D_ABT !== undefined && params.realisasiSP2D_ABT !== '' ? _numParam(params.realisasiSP2D_ABT, 'Realisasi SP2D ABT') : null;
      var akruReg = params.realisasiAkrual_Reguler !== undefined && params.realisasiAkrual_Reguler !== '' ? _numParam(params.realisasiAkrual_Reguler, 'Realisasi Akrual Reguler') : null;
      var akruAbt = params.realisasiAkrual_ABT !== undefined && params.realisasiAkrual_ABT !== '' ? _numParam(params.realisasiAkrual_ABT, 'Realisasi Akrual ABT') : null;

      var realisasiSP2D, realisasiAkrual;
      if (sp2dReg !== null || sp2dAbt !== null) {
        sp2dReg = sp2dReg || 0;
        sp2dAbt = sp2dAbt || 0;
        realisasiSP2D = sp2dReg + sp2dAbt;
      } else {
        realisasiSP2D = _numParam(params.realisasiSP2D, 'Realisasi SP2D');
        sp2dReg = realisasiSP2D;
        sp2dAbt = 0;
      }

      if (akruReg !== null || akruAbt !== null) {
        akruReg = akruReg || 0;
        akruAbt = akruAbt || 0;
        realisasiAkrual = akruReg + akruAbt;
      } else {
        realisasiAkrual = _numParam(params.realisasiAkrual, 'Realisasi Akrual');
        akruReg = realisasiAkrual;
        akruAbt = 0;
      }

      var catatanRevisi   = (params.catatanRevisiPagu || '').trim();

      // Validasi format periode
      if (!parsePeriode(periode)) {
        return { success: false, error: 'Format Periode tidak valid. Gunakan YYYY-MM-WW.' };
      }

      var sheet = openTuSheet(SHEET_TU.TATA_USAHA);
      var rows  = sheetToObjects(sheet);

      // Cek duplikat: blokir hanya jika ada ACTIVE untuk periode yang sama
      var existingActive = rows.filter(function (r) {
        return String(r['Status'])  === ROW_STATUS.ACTIVE &&
               String(r['Periode']) === periode;
      });
      if (existingActive.length > 0) {
        return {
          success: false,
          error: 'Laporan untuk periode ' + periode + ' sudah ada. Gunakan fitur Revisi untuk memperbarui data.'
        };
      }

      // Ambil Pagu terbaru (untuk carry-forward atau cek perubahan)
      var activeAll = rows.filter(function (r) { return String(r['Status']) === ROW_STATUS.ACTIVE; });
      activeAll.sort(function (a, b) { return new Date(b['Timestamp']) - new Date(a['Timestamp']); });
      var prevActive = activeAll[0] || null;

      // Jika laporan realisasi mingguan menggunakan pagu berjalan secara otomatis
      if (prevActive && paguReguler === 0 && paguABT === 0 && !catatanRevisi) {
        paguReguler = _num(prevActive['PaguReguler']);
        paguABT     = _num(prevActive['PaguABT']);
      }

      // Validasi: jika Pagu berubah dari sebelumnya, wajib isi catatan
      if (prevActive) {
        var prevReguler = _num(prevActive['PaguReguler']);
        var prevABT     = _num(prevActive['PaguABT']);
        if ((paguReguler !== prevReguler || paguABT !== prevABT) && !catatanRevisi) {
          return {
            success: false,
            error: 'Pagu berbeda dari laporan sebelumnya. Wajib isi Catatan Revisi Pagu.'
          };
        }
      }

      var totalPaguMinggu = paguReguler + paguABT;
      if (totalPaguMinggu <= 0 && (realisasiSP2D > 0 || realisasiAkrual > 0)) {
        return {
          success: false,
          error: 'Pagu DIPA aktif belum ditetapkan (> Rp 0). Tetapkan Pagu DIPA terlebih dahulu sebelum mengisi realisasi.'
        };
      }
      if (totalPaguMinggu > 0 && (realisasiSP2D > totalPaguMinggu || realisasiAkrual > totalPaguMinggu)) {
        return {
          success: false,
          error: 'Realisasi SP2D maupun Akrual minggu ini tidak boleh melebihi total Pagu DIPA aktif.'
        };
      }

      var now   = new Date();
      var rowId = 'TU-' + Utilities.getUuid().replace(/-/g, '').substring(0, 14).toUpperCase();

      appendRowData(sheet, {
        'RowID':                          rowId,
        'DivisiID':                       _TU_DIVISI_ID,
        'Periode':                        periode,
        'SubmittedBy':                    session.userId,
        'Timestamp':                      now,
        'Status':                         ROW_STATUS.ACTIVE,
        'SupersedesRowID':                '',
        'VoidReason':                     '',
        'VoidedBy':                       '',
        'VoidedAt':                       '',
        'PaguReguler':                    paguReguler,
        'PaguABT':                        paguABT,
        'RealisasiSP2D_Minggu':           realisasiSP2D,
        'RealisasiAkrual_Minggu':         realisasiAkrual,
        'RealisasiSP2D_Reguler_Minggu':   sp2dReg,
        'RealisasiSP2D_ABT_Minggu':       sp2dAbt,
        'RealisasiAkrual_Reguler_Minggu': akruReg,
        'RealisasiAkrual_ABT_Minggu':     akruAbt,
        'CatatanRevisiPagu':              catatanRevisi
      });

      _tuAuditLog(session.userId, 'CREATE', rowId, '');

      return {
        success: true,
        data: { rowId: rowId, message: 'Laporan realisasi mingguan berhasil disimpan.' }
      };
    });
  } catch (e) {
    Logger.log('[tataUsaha_submitMingguan] ' + e.message);
    return { success: false, error: e.message };
  }
}

// ── PENETAPAN & REVISI PAGU ANGGARAN (DEDICATED FORM) ─────

/**
 * Menetapkan Pagu Awal DIPA atau menyimpan Revisi Pagu DIPA secara terpisah dari input realisasi mingguan.
 *
 * @param {string} token
 * @param {{
 *   paguReguler: number,
 *   paguABT: number,
 *   catatanRevisiPagu: string,
 *   verified: boolean
 * }} params
 */
function tataUsaha_submitPagu(token, params) {
  try {
    return withLock(function () {
      var session = _tuRequireSession(token);
      _tuAssertWrite(session);

      var paguReguler   = _numParam(params.paguReguler, 'Pagu Reguler (DIPA Induk)');
      var paguABT       = _numParam(params.paguABT,     'Pagu Belanja Tambahan (ABT)');
      var catatanRevisi = String(params.catatanRevisiPagu || '').trim();
      var isVerified    = !!params.verified;

      if (paguReguler + paguABT <= 0) {
        return {
          success: false,
          error: 'Total alokasi Pagu DIPA (Reguler + ABT) harus lebih besar dari Rp 0.'
        };
      }

      if (!isVerified) {
        return {
          success: false,
          error: 'Konfirmasi verifikasi dokumen DIPA/POK wajib dicentang sebelum menyimpan Pagu.'
        };
      }

      var sheet = openTuSheet(SHEET_TU.TATA_USAHA);
      var rows  = sheetToObjects(sheet);

      var activeAll = rows.filter(function (r) { return String(r['Status']) === ROW_STATUS.ACTIVE; });
      activeAll.sort(function (a, b) { return new Date(b['Timestamp']) - new Date(a['Timestamp']); });
      var prevActive = activeAll[0] || null;

      var prevReg = prevActive ? _num(prevActive['PaguReguler']) : 0;
      var prevAbt = prevActive ? _num(prevActive['PaguABT'])     : 0;
      var hasExistingPagu = (prevReg + prevAbt) > 0;

      if (hasExistingPagu) {
        if (paguReguler === prevReg && paguABT === prevAbt) {
          return {
            success: false,
            error: 'Nominal Pagu Reguler dan Pagu ABT sama dengan Pagu aktif saat ini. Tidak ada perubahan untuk direvisi.'
          };
        }
        if (!catatanRevisi) {
          return {
            success: false,
            error: 'Dasar hukum / Catatan Revisi Pagu DIPA wajib diisi saat melakukan perubahan Pagu.'
          };
        }
      } else {
        if (!catatanRevisi) {
          catatanRevisi = 'Penetapan Pagu Awal DIPA';
        }
      }

      var revCount = _tuHitungRevisiPagu(activeAll);
      var basePeriode = getCurrentPeriode();
      var labelPeriode = hasExistingPagu
        ? (basePeriode + ' (Revisi Pagu #' + (revCount + 1) + ')')
        : (basePeriode + ' (Pagu Awal)');

      var now   = new Date();
      var rowId = 'TU-' + Utilities.getUuid().replace(/-/g, '').substring(0, 14).toUpperCase();

      appendRowData(sheet, {
        'RowID':                          rowId,
        'DivisiID':                       _TU_DIVISI_ID,
        'Periode':                        labelPeriode,
        'SubmittedBy':                    session.userId,
        'Timestamp':                      now,
        'Status':                         ROW_STATUS.ACTIVE,
        'SupersedesRowID':                '',
        'VoidReason':                     '',
        'VoidedBy':                       '',
        'VoidedAt':                       '',
        'PaguReguler':                    paguReguler,
        'PaguABT':                        paguABT,
        'RealisasiSP2D_Minggu':           0,
        'RealisasiAkrual_Minggu':         0,
        'RealisasiSP2D_Reguler_Minggu':   0,
        'RealisasiSP2D_ABT_Minggu':       0,
        'RealisasiAkrual_Reguler_Minggu': 0,
        'RealisasiAkrual_ABT_Minggu':     0,
        'CatatanRevisiPagu':              catatanRevisi
      });

      _tuAuditLog(
        session.userId,
        hasExistingPagu ? 'REVISI_PAGU' : 'SET_PAGU_AWAL',
        rowId,
        catatanRevisi
      );

      return {
        success: true,
        data: {
          rowId: rowId,
          message: hasExistingPagu
            ? 'Revisi Pagu DIPA berhasil disimpan (Revisi ke-' + (revCount + 1) + ').'
            : 'Penetapan Pagu Awal DIPA berhasil disimpan.'
        }
      };
    });
  } catch (e) {
    Logger.log('[tataUsaha_submitPagu] ' + e.message);
    return { success: false, error: e.message };
  }
}

// ── REVISI ────────────────────────────────────────────────

/**
 * Revisi laporan: insert baris baru, mark baris lama SUPERSEDED.
 *
 * @param {string} token
 * @param {{
 *   targetRowId: string,       // RowID baris ACTIVE yang akan direvisi
 *   paguReguler: number,
 *   paguABT: number,
 *   realisasiSP2D: number,
 *   realisasiAkrual: number,
 *   realisasiSP2D_Reguler?: number,
 *   realisasiSP2D_ABT?: number,
 *   realisasiAkrual_Reguler?: number,
 *   realisasiAkrual_ABT?: number,
 *   alasanRevisi: string,       // wajib
 *   catatanRevisiPagu: string   // opsional
 * }} params
 */
function tataUsaha_revisi(token, params) {
  try {
    return withLock(function () {
      var session = _tuRequireSession(token);
      _tuAssertWrite(session);

      var targetRowId     = (params.targetRowId || '').trim();
      var alasanRevisi    = (params.alasanRevisi || '').trim();
      var paguReguler     = _numParam(params.paguReguler,    'Pagu Reguler');
      var paguABT         = _numParam(params.paguABT,        'Pagu ABT');

      // Matriks 2x2 Realisasi: Reguler & ABT
      var sp2dReg = params.realisasiSP2D_Reguler !== undefined && params.realisasiSP2D_Reguler !== '' ? _numParam(params.realisasiSP2D_Reguler, 'Realisasi SP2D Reguler') : null;
      var sp2dAbt = params.realisasiSP2D_ABT !== undefined && params.realisasiSP2D_ABT !== '' ? _numParam(params.realisasiSP2D_ABT, 'Realisasi SP2D ABT') : null;
      var akruReg = params.realisasiAkrual_Reguler !== undefined && params.realisasiAkrual_Reguler !== '' ? _numParam(params.realisasiAkrual_Reguler, 'Realisasi Akrual Reguler') : null;
      var akruAbt = params.realisasiAkrual_ABT !== undefined && params.realisasiAkrual_ABT !== '' ? _numParam(params.realisasiAkrual_ABT, 'Realisasi Akrual ABT') : null;

      var realisasiSP2D, realisasiAkrual;
      if (sp2dReg !== null || sp2dAbt !== null) {
        sp2dReg = sp2dReg || 0;
        sp2dAbt = sp2dAbt || 0;
        realisasiSP2D = sp2dReg + sp2dAbt;
      } else {
        realisasiSP2D = _numParam(params.realisasiSP2D, 'Realisasi SP2D');
        sp2dReg = realisasiSP2D;
        sp2dAbt = 0;
      }

      if (akruReg !== null || akruAbt !== null) {
        akruReg = akruReg || 0;
        akruAbt = akruAbt || 0;
        realisasiAkrual = akruReg + akruAbt;
      } else {
        realisasiAkrual = _numParam(params.realisasiAkrual, 'Realisasi Akrual');
        akruReg = realisasiAkrual;
        akruAbt = 0;
      }

      var catatanRevisi   = (params.catatanRevisiPagu || '').trim();

      if (!targetRowId) return { success: false, error: 'targetRowId wajib diisi.' };
      if (!alasanRevisi) return { success: false, error: 'Alasan revisi wajib diisi.' };
      var totalPaguRv = paguReguler + paguABT;
      if (totalPaguRv > 0 && (realisasiSP2D > totalPaguRv || realisasiAkrual > totalPaguRv)) {
        return { success: false, error: 'Realisasi SP2D maupun Akrual tidak boleh melebihi total Pagu DIPA.' };
      }

      var sheet   = openTuSheet(SHEET_TU.TATA_USAHA);
      var oldRow  = findRowByField(sheet, 'RowID', targetRowId);
      if (!oldRow || String(oldRow.obj['Status']) !== ROW_STATUS.ACTIVE) {
        return { success: false, error: 'Baris tidak ditemukan atau bukan status ACTIVE.' };
      }

      var now      = new Date();
      var newRowId = 'TU-' + Utilities.getUuid().replace(/-/g, '').substring(0, 14).toUpperCase();

      // Insert baris baru
      appendRowData(sheet, {
        'RowID':                          newRowId,
        'DivisiID':                       _TU_DIVISI_ID,
        'Periode':                        String(oldRow.obj['Periode']),
        'SubmittedBy':                    session.userId,
        'Timestamp':                      now,
        'Status':                         ROW_STATUS.ACTIVE,
        'SupersedesRowID':                targetRowId,
        'VoidReason':                     '',
        'VoidedBy':                       '',
        'VoidedAt':                       '',
        'PaguReguler':                    paguReguler,
        'PaguABT':                        paguABT,
        'RealisasiSP2D_Minggu':           realisasiSP2D,
        'RealisasiAkrual_Minggu':         realisasiAkrual,
        'RealisasiSP2D_Reguler_Minggu':   sp2dReg,
        'RealisasiSP2D_ABT_Minggu':       sp2dAbt,
        'RealisasiAkrual_Reguler_Minggu': akruReg,
        'RealisasiAkrual_ABT_Minggu':     akruAbt,
        'CatatanRevisiPagu':              catatanRevisi
      });

      // Tandai baris lama SUPERSEDED
      updateRowCells(sheet, oldRow.rowIndex, { 'Status': ROW_STATUS.SUPERSEDED });

      _tuAuditLog(session.userId, 'UPDATE', newRowId, 'Revisi dari ' + targetRowId + ': ' + alasanRevisi);

      return {
        success: true,
        data: { rowId: newRowId, message: 'Revisi berhasil disimpan.' }
      };
    });
  } catch (e) {
    Logger.log('[tataUsaha_revisi] ' + e.message);
    return { success: false, error: e.message };
  }
}

// ── ANULIR ────────────────────────────────────────────────

/**
 * Anulir laporan: tandai baris VOID + simpan komentar.
 *
 * Aturan (PRD §7, dikonfirmasi 15 Sep 2026):
 * - VoidReason WAJIB — tidak ada pengecualian.
 * - VoidReason VISIBLE ke seluruh anggota divisi di tabel riwayat.
 * - Setelah void, periode terbuka kembali untuk submit baru.
 * - Kewenangan: SUPERADMIN + DIREKTUR (cross-divisi) + KADIV (divisinya).
 *
 * @param {string} token
 * @param {{
 *   targetRowId: string,
 *   voidReason: string    // komentar wajib, tampil ke semua anggota divisi
 * }} params
 */
function tataUsaha_anulir(token, params) {
  try {
    return withLock(function () {
      var session     = _tuRequireSession(token);
      _tuAssertAnulir(session);

      var targetRowId = (params.targetRowId || '').trim();
      var voidReason  = (params.voidReason  || '').trim();

      if (!targetRowId) return { success: false, error: 'targetRowId wajib diisi.' };
      if (!voidReason) {
        return {
          success: false,
          error: 'Komentar anulir wajib diisi. Staf perlu mengetahui apa yang perlu diperbaiki sebelum dapat mengunggah laporan baru.'
        };
      }

      var sheet  = openTuSheet(SHEET_TU.TATA_USAHA);
      var target = findRowByField(sheet, 'RowID', targetRowId);
      if (!target) {
        return { success: false, error: 'Baris tidak ditemukan.' };
      }
      if (String(target.obj['Status']) === ROW_STATUS.VOID) {
        return { success: false, error: 'Baris sudah dalam status VOID.' };
      }
      if (String(target.obj['Status']) === ROW_STATUS.SUPERSEDED) {
        return { success: false, error: 'Baris berstatus SUPERSEDED tidak dapat dianulir langsung — anulir baris ACTIVE-nya.' };
      }

      var now = new Date();
      updateRowCells(sheet, target.rowIndex, {
        'Status':    ROW_STATUS.VOID,
        'VoidReason': voidReason,
        'VoidedBy':   session.userId,
        'VoidedAt':   now
      });

      _tuAuditLog(session.userId, 'VOID', targetRowId, voidReason);

      // Notifikasi ke publisher (SubmittedBy) jika bukan self-void
      var publisherId = String(target.obj['SubmittedBy']);
      if (publisherId && publisherId !== session.userId) {
        _tuNotifyVoid(publisherId, targetRowId, String(target.obj['Periode']), voidReason, session.userId);
      }

      return {
        success: true,
        data: {
          message: 'Laporan berhasil dianulir. Komentar Anda akan terlihat oleh seluruh anggota divisi.',
          periode: String(target.obj['Periode'])
        }
      };
    });
  } catch (e) {
    Logger.log('[tataUsaha_anulir] ' + e.message);
    return { success: false, error: e.message };
  }
}

// ── RBAC HELPER ───────────────────────────────────────────

function _tuRequireSession(token) {
  var raw = CacheService.getScriptCache().get('sess_' + token);
  if (!raw) throw new Error('UNAUTHORIZED: Sesi tidak valid atau sudah berakhir.');
  try { return JSON.parse(raw); } catch (e) { throw new Error('UNAUTHORIZED: Sesi tidak dapat dibaca.'); }
}

/** Baca: semua APPROVED. KADIV/STAF dibatasi hanya bisa lihat DIV-TU (server-side; cross-divisi untuk Superadmin/Direktur). */
function _tuAssertRead(session) {
  if (!session || session.status !== 'APPROVED') {
    throw new Error('UNAUTHORIZED: Akun belum aktif.');
  }
  // SUPERADMIN dan DIREKTUR boleh baca cross-divisi — tidak perlu pembatasan.
  // Untuk KADIV/STAF dari divisi lain: service sudah hanya query DivisiID=DIV-TU,
  // jadi data yang dikembalikan tetap aman meski mereka bisa memanggil fungsi ini.
  // assertScope akan memblokir aksi write.
}

/** Write (submit/revisi): SUPERADMIN + KADIV(DIV-TU) + STAF(DIV-TU). */
function _tuAssertWrite(session) {
  assertScope(session, [ROLE.SUPERADMIN, ROLE.KADIV, ROLE.STAF], _TU_DIVISI_ID);
}

/** Submit profil pegawai / sertifikat / data operasional TU (alias _tuAssertWrite). */
function _tuAssertSubmit(session) {
  _tuAssertWrite(session);
}

/**
 * Anulir: SUPERADMIN + DIREKTUR + KADIV(DIV-TU).
 * DIREKTUR diizinkan cross-divisi; Staf tidak bisa anulir.
 */
function _tuAssertAnulir(session) {
  if (!session || session.status !== 'APPROVED') {
    throw new Error('UNAUTHORIZED: Akun belum aktif.');
  }
  if (session.role === ROLE.SUPERADMIN || session.role === ROLE.DIREKTUR) return;
  if (session.role === ROLE.KADIV && session.divisiId === _TU_DIVISI_ID) return;
  throw new Error('UNAUTHORIZED: Anda tidak memiliki izin untuk menganulir laporan ini.');
}

/** Alias _tuAssertVoid untuk pembatalan/anulir paket & transaksi. */
function _tuAssertVoid(session) {
  _tuAssertAnulir(session);
}

// ── LOG & NOTIFIKASI ──────────────────────────────────────

function _tuAuditLog(userId, aksi, rowId, alasan) {
  try {
    appendRowData(openLogSheet(SHEET_LOG.AUDIT_LOG), {
      'LogID':       'LOG-' + Utilities.getUuid().replace(/-/g,'').substring(0,12).toUpperCase(),
      'UserID':      userId,
      'Aksi':        aksi,
      'SheetTarget': SHEET_TU.TATA_USAHA,
      'RowIDTarget': rowId,
      'Alasan':      alasan,
      'Timestamp':   new Date()
    });
  } catch (e) { Logger.log('[_tuAuditLog] ' + e.message); }
}

/** Notifikasi ke publisher bahwa laporannya dianulir + alasan. */
function _tuNotifyVoid(toUserId, rowId, periode, voidReason, voidedByUserId) {
  try {
    appendRowData(openLogSheet(SHEET_LOG.NOTIFICATIONS), {
      'NotifID':  'NTF-' + Utilities.getUuid().replace(/-/g,'').substring(0,12).toUpperCase(),
      'UserID':   toUserId,
      'Jenis':    'DATA_VOIDED',
      'Pesan':    'Laporan Tata Usaha periode ' + periode + ' (ID: ' + rowId + ') telah dianulir. ' +
                  'Alasan: ' + voidReason + ' — Segera buat laporan baru setelah perbaikan.',
      'IsRead':   false,
      'CreatedAt': new Date()
    });
  } catch (e) { Logger.log('[_tuNotifyVoid] ' + e.message); }
}

// ── NUMERIK HELPER ────────────────────────────────────────

function _num(v)  { return parseFloat(v) || 0; }
function _round(v, d) { var m = Math.pow(10, d); return Math.round(v * m) / m; }

function _numParam(val, label) {
  var n = parseFloat(val);
  if (isNaN(n) || n < 0) throw new Error(label + ' harus berupa angka non-negatif.');
  return n;
}

// ── TREN BULANAN (FASE 8 — chart konteks anggaran) ─────────
// Semua kalkulasi server-side (prinsip ARCHITECTURE.md). Baris dikelompokkan
// per bulan lewat prefix "YYYY-MM" dari kolom Periode. Siklus YTD mengikuti
// rentang filter (Jan s/d bulan/dateTo terpilih).

function tataUsaha_getTren(token, filter) {
  try {
    var session = _tuRequireSession(token);
    _tuAssertRead(session);

    var sheet = openTuSheet(SHEET_TU.TATA_USAHA);
    var rows  = sheetToObjects(sheet);
    var months = utils_getTrendMonths(filter);

    var sp2dBulanan = [], akrualBulanan = [];
    for (var i = 0; i < months.length; i++) { sp2dBulanan.push(0); akrualBulanan.push(0); }
    var idx = {};
    months.forEach(function (m, mi) { idx[m] = mi; });

    for (var j = 0; j < rows.length; j++) {
      var r = rows[j];
      if (String(r['Status']) !== ROW_STATUS.ACTIVE) continue;
      var mm = String(r['Periode'] || '').substring(0, 7);
      if (idx[mm] === undefined) continue;
      var sp2dReg = _num(r['RealisasiSP2D_Reguler_Minggu']);
      var sp2dAbt = _num(r['RealisasiSP2D_ABT_Minggu']);
      var akruReg = _num(r['RealisasiAkrual_Reguler_Minggu']);
      var akruAbt = _num(r['RealisasiAkrual_ABT_Minggu']);
      var sp2dRow = (sp2dReg !== 0 || sp2dAbt !== 0) ? (sp2dReg + sp2dAbt) : _num(r['RealisasiSP2D_Minggu']);
      var akruRow = (akruReg !== 0 || akruAbt !== 0) ? (akruReg + akruAbt) : _num(r['RealisasiAkrual_Minggu']);

      sp2dBulanan[idx[mm]] += sp2dRow;
      akrualBulanan[idx[mm]] += akruRow;
    }

    var sp2dYtd = [], akrualYtd = [], cs = 0, ca = 0;
    for (var k = 0; k < months.length; k++) {
      cs += sp2dBulanan[k];
      ca += akrualBulanan[k];
      sp2dYtd.push(cs);
      akrualYtd.push(ca);
    }

    // Pagu terbaru hingga bulan terakhir pada grafik tren (fallback ke terbaru global)
    var endYm = months.length ? months[months.length - 1] : '';
    var latInRange = null;
    var latAll = null;
    for (var l = 0; l < rows.length; l++) {
      if (String(rows[l]['Status']) !== ROW_STATUS.ACTIVE) continue;
      var tsL = new Date(rows[l]['Timestamp']);
      if (!latAll || tsL > new Date(latAll['Timestamp'])) latAll = rows[l];
      var mmL = _tuDateToYm(tsL) || String(rows[l]['Periode'] || '').substring(0, 7);
      if (!endYm || mmL <= endYm) {
        if (!latInRange || tsL > new Date(latInRange['Timestamp'])) latInRange = rows[l];
      }
    }
    var lat = latInRange || latAll;

    return { success: true, data: {
      months:        months,
      sp2dBulanan:   sp2dBulanan,
      akrualBulanan: akrualBulanan,
      sp2dYtd:       sp2dYtd,
      akrualYtd:     akrualYtd,
      paguReguler:   lat ? _num(lat['PaguReguler']) : 0,
      paguABT:       lat ? _num(lat['PaguABT']) : 0
    } };
  } catch (e) {
    Logger.log('[tataUsaha_getTren] ' + e.message);
    return { success: false, error: e.message };
  }
}

// ── RINCIAN RO/OUTPUT/KOMPONEN & IMPOR EXCEL REALISASI ────

function _tuClassifySumberLeaf(kodeRO, namaUraian) {
  var k = String(kodeRO || '').toUpperCase();
  var n = String(namaUraian || '');
  if (k.indexOf('QHD.001.054') !== -1 || k.indexOf('QHD.003') !== -1 || /\bABT\b/i.test(n)) {
    return 'ABT';
  }
  return 'REGULER';
}

function _tuNormalizeSnapshotRows(rawRows) {
  var items = (rawRows || []).map(function (r) {
    var kodeRO = String(r.kodeRO || r['KodeRO'] || '').trim();
    var kodeKegiatan = String(r.kodeKegiatan || r['KodeKegiatan'] || '').trim();
    if (!kodeKegiatan && /^\d{4}\./.test(kodeRO)) {
      kodeKegiatan = kodeRO.substring(0, 4);
    }
    var parentKode = String(r.parentKode || r['ParentKode'] || '').trim();
    var level = String(r.level || r['Level'] || (parentKode ? 'KOMPONEN' : 'OUTPUT')).toUpperCase().trim();
    var namaUraian = String(r.namaUraian || r['NamaUraian'] || '').trim();
    var explicitSumber = String(r.sumberDana || r['SumberDana'] || '').toUpperCase().trim();
    var pagu = _num(r.pagu !== undefined ? r.pagu : (r.paguAnggaran !== undefined ? r.paguAnggaran : r['PaguAnggaran']));
    var sp2d = _num(r.sp2d !== undefined ? r.sp2d : (r.realisasiSP2D !== undefined ? r.realisasiSP2D : r['RealisasiSP2D']));
    var akrual = _num(r.akrual !== undefined ? r.akrual : (r.realisasiAkrual !== undefined ? r.realisasiAkrual : r['RealisasiAkrual']));
    return {
      kodeKegiatan: kodeKegiatan,
      kodeRO: kodeRO,
      parentKode: parentKode,
      level: level,
      namaUraian: namaUraian,
      sumberDana: explicitSumber,
      pagu: pagu,
      sp2d: sp2d,
      akrual: akrual,
      ketersediaanDana: pagu - akrual
    };
  }).filter(function (it) { return Boolean(it.kodeRO || it.namaUraian); });

  var childrenByParent = {};
  items.forEach(function (it) {
    if (it.level === 'KOMPONEN' && it.parentKode) {
      if (!childrenByParent[it.parentKode]) childrenByParent[it.parentKode] = [];
      childrenByParent[it.parentKode].push(it);
    }
  });

  // Auto-classify SumberDana (leaf first, then OUTPUT parent = MIXED/ABT/REGULER)
  items.forEach(function (it) {
    if (!it.sumberDana) {
      it.sumberDana = _tuClassifySumberLeaf(it.kodeRO, it.namaUraian);
    }
  });

  items.forEach(function (it) {
    if (it.level === 'OUTPUT' && childrenByParent[it.kodeRO] && childrenByParent[it.kodeRO].length > 0) {
      var hasAbt = false, hasReg = false;
      childrenByParent[it.kodeRO].forEach(function (ch) {
        if (ch.sumberDana === 'ABT') hasAbt = true;
        else hasReg = true;
      });
      if (hasAbt && hasReg) it.sumberDana = 'MIXED';
      else if (hasAbt) it.sumberDana = 'ABT';
      else it.sumberDana = 'REGULER';
    }
  });

  // Hitung kumulatif Reguler vs ABT tanpa double-counting parent OUTPUT + child KOMPONEN
  var paguReg = 0, paguAbt = 0, sp2dReg = 0, sp2dAbt = 0, akruReg = 0, akruAbt = 0;
  items.forEach(function (it) {
    if (it.level !== 'OUTPUT') return;
    var children = childrenByParent[it.kodeRO];
    var leaves = (children && children.length > 0) ? children : [it];
    leaves.forEach(function (lf) {
      if (lf.sumberDana === 'ABT') {
        paguAbt += lf.pagu;
        sp2dAbt += lf.sp2d;
        akruAbt += lf.akrual;
      } else {
        paguReg += lf.pagu;
        sp2dReg += lf.sp2d;
        akruReg += lf.akrual;
      }
    });
  });

  return {
    items: items,
    totals: {
      paguReg: paguReg,
      paguAbt: paguAbt,
      paguTotal: paguReg + paguAbt,
      sp2dReg: sp2dReg,
      sp2dAbt: sp2dAbt,
      sp2dTotal: sp2dReg + sp2dAbt,
      akruReg: akruReg,
      akruAbt: akruAbt,
      akruTotal: akruReg + akruAbt
    }
  };
}

/**
 * Mengembalikan rincian anggaran hierarkis (Kegiatan -> Output -> Komponen) untuk satu bulan cut-off.
 */
function tataUsaha_getAnggaranRO(token, filter) {
  try {
    var session = _tuRequireSession(token);
    _tuAssertRead(session);

    var roRows = _tuReadRoRowsSafe();
    var availableMonths = _tuExtractAvailableRoMonths(roRows);
    var requestedBulan = (filter && filter.bulan) ? String(filter.bulan).trim() : '';

    var targetBulan = '';
    if (requestedBulan && availableMonths.indexOf(requestedBulan) !== -1) {
      targetBulan = requestedBulan;
    } else if (availableMonths.length > 0) {
      var range = filterToDateRange(filter || { mode: 'monthly', month: new Date().getMonth() + 1, year: new Date().getFullYear() });
      var endYm = _tuDateToYm(range.endDate);
      var leq = availableMonths.filter(function (m) { return !endYm || m <= endYm; });
      targetBulan = leq.length ? leq[leq.length - 1] : availableMonths[availableMonths.length - 1];
    }

    var built = _tuBuildRoHierarchyData(roRows, targetBulan);
    built.availableMonths = availableMonths;

    return { success: true, data: built };
  } catch (e) {
    Logger.log('[tataUsaha_getAnggaranRO] ' + e.message);
    return { success: false, error: e.message };
  }
}

function _tuExtractRowSplits(r) {
  var sReg = _num(r['RealisasiSP2D_Reguler_Minggu']);
  var sAbt = _num(r['RealisasiSP2D_ABT_Minggu']);
  var aReg = _num(r['RealisasiAkrual_Reguler_Minggu']);
  var aAbt = _num(r['RealisasiAkrual_ABT_Minggu']);
  if (sReg === 0 && sAbt === 0) sReg = _num(r['RealisasiSP2D_Minggu']);
  if (aReg === 0 && aAbt === 0) aReg = _num(r['RealisasiAkrual_Minggu']);
  return { sReg: sReg, sAbt: sAbt, aReg: aReg, aAbt: aAbt };
}

function _tuBatchMarkSuperseded(sheet, rowIndices, headers) {
  if (!rowIndices || rowIndices.length === 0) return;
  var statusColIdx = headers.indexOf('Status') + 1;
  if (statusColIdx < 1) return;
  rowIndices.forEach(function (rowIdx) {
    sheet.getRange(rowIdx, statusColIdx).setValue(ROW_STATUS.SUPERSEDED);
  });
}

function _tuBatchAppendObjects(sheet, headers, objs) {
  if (!objs || objs.length === 0) return;
  var startRow = Math.max(sheet.getLastRow() + 1, 2);
  var normFn = (typeof _normalizePatraWriteValue === 'function') ? _normalizePatraWriteValue : function (_c, v) { return v; };
  var matrix = objs.map(function (obj) {
    return headers.map(function (h) {
      var colName = String(h || '').trim();
      var val = obj[colName] !== undefined ? obj[colName] : '';
      return normFn(colName, val);
    });
  });
  sheet.getRange(startRow, 1, matrix.length, headers.length).setValues(matrix);
}

/**
 * Inti atomik untuk menyimpan snapshot realisasi bulanan ke TX_Anggaran_RO dan menyinkronkan
 * delta bulanan pada TX_TataUsaha. Dipakai oleh impor manual maupun auto-sync Google Drive.
 */
function _tuApplyRealisasiSnapshots(rawSnapshotsInput, sumberInputRaw, actorUserId) {
  return withLock(function () {
    if (!Array.isArray(rawSnapshotsInput) || rawSnapshotsInput.length === 0) {
      return { success: false, error: 'Payload snapshots kosong. Pilih minimal satu sheet bulanan untuk diimpor.' };
    }

    var sumberInput = String(sumberInputRaw || 'IMPORT_EXCEL').trim().toUpperCase();
    var rawSnapshots = rawSnapshotsInput.slice().sort(function (a, b) {
      var bCmp = String(a.bulan || '').localeCompare(String(b.bulan || ''));
      if (bCmp !== 0) return bCmp;
      return String(a.tanggalCutOff || '').localeCompare(String(b.tanggalCutOff || ''));
    });

    for (var sIdx = 0; sIdx < rawSnapshots.length; sIdx++) {
      var spCheck = rawSnapshots[sIdx];
      if (!/^\d{4}-\d{2}$/.test(String(spCheck.bulan || '').trim())) {
        return { success: false, error: 'Format bulan snapshot tidak valid: ' + spCheck.bulan + ' (harus YYYY-MM).' };
      }
      if (!Array.isArray(spCheck.rows) || spCheck.rows.length === 0) {
        return { success: false, error: 'Snapshot bulan ' + spCheck.bulan + ' tidak memiliki baris rincian RO.' };
      }
    }

    // Deduplikasi snapshot per bulan (simpan tanggalCutOff paling akhir untuk bulan yang sama)
    var dedupMap = {};
    rawSnapshots.forEach(function (sp) {
      var bKey = String(sp.bulan || '').trim();
      var normCheck = _tuNormalizeSnapshotRows(sp.rows);
      if (sumberInput !== 'INPUT_MANUAL_RO' &&
          normCheck.totals.paguTotal > 1000000000 &&
          normCheck.totals.sp2dTotal < 100000000 &&
          normCheck.totals.akruTotal < 100000000) {
        return; // Lewati sheet template kosong (mis. 6 Nov 2026)
      }
      dedupMap[bKey] = {
        bulan: bKey,
        tanggalCutOff: _tuFormatYmd(sp.tanggalCutOff) || (bKey + '-28'),
        catatanRevisi: sp.catatanRevisi || '',
        revisiKe: sp.revisiKe || '',
        rows: sp.rows,
        norm: normCheck
      };
    });

    var importedBulanList = Object.keys(dedupMap).sort();
    if (importedBulanList.length === 0) {
      return { success: false, error: 'Tidak ada snapshot realisasi yang valid (seluruh sheet terdeteksi kosong atau belum terisi).' };
    }
    var snapshots = importedBulanList.map(function (bKey) { return dedupMap[bKey]; });

    var roSheet = openTuSheet(SHEET_TU.ANGGARAN_RO);
    var tuSheet = openTuSheet(SHEET_TU.TATA_USAHA);
    if (typeof ensureTataUsahaColumns === 'function') ensureTataUsahaColumns(tuSheet);

    var roHeaders = roSheet.getRange(1, 1, 1, roSheet.getLastColumn()).getValues()[0];
    var tuHeaders = tuSheet.getRange(1, 1, 1, tuSheet.getLastColumn()).getValues()[0];

    var existingRoRows = sheetToObjects(roSheet);
    var existingTuRows = sheetToObjects(tuSheet);

    var importBulanSet = {};
    var minByYear = {};
    snapshots.forEach(function (sp) {
      importBulanSet[sp.bulan] = true;
      var y = sp.bulan.substring(0, 4);
      if (!minByYear[y] || sp.bulan < minByYear[y]) minByYear[y] = sp.bulan;
    });

    // Supersede baris RO aktif untuk bulan yang masuk di batch ini;
    // simpan pula baris RO aktif bulan lebih akhir pada tahun sama agar delta TU ikut tersinkron
    var roSupersedeRows = [];
    var existingLaterRoByBulan = {};
    existingRoRows.forEach(function (r, idx) {
      if (String(r['Status']) !== ROW_STATUS.ACTIVE) return;
      var b = String(r['Bulan'] || '').trim();
      if (importBulanSet[b]) {
        roSupersedeRows.push(idx + 2);
      } else if (/^\d{4}-\d{2}$/.test(b)) {
        var y = b.substring(0, 4);
        if (minByYear[y] && b > minByYear[y]) {
          if (!existingLaterRoByBulan[b]) existingLaterRoByBulan[b] = [];
          existingLaterRoByBulan[b].push(r);
        }
      }
    });
    _tuBatchMarkSuperseded(roSheet, roSupersedeRows, roHeaders);

    var recomputeBulanSet = Object.assign({}, importBulanSet);
    Object.keys(existingLaterRoByBulan).forEach(function (b) {
      recomputeBulanSet[b] = true;
    });

    var tuSupersedeRows = [];
    var activePriorTuRows = [];
    var oldTuMetaByBulan = {};
    existingTuRows.forEach(function (r, idx) {
      if (String(r['Status']) !== ROW_STATUS.ACTIVE) return;
      var ym = String(r['Periode'] || '').substring(0, 7) || _tuDateToYm(r['Timestamp']);
      if (recomputeBulanSet[ym]) {
        tuSupersedeRows.push(idx + 2);
        oldTuMetaByBulan[ym] = {
          catatanRevisi: String(r['CatatanRevisiPagu'] || '').trim(),
          revisiKe: String(r['RevisiKeAktif'] || '').trim(),
          tanggalCutOff: _tuFormatYmd(r['TanggalCutOff']) || _tuFormatYmd(r['Timestamp'])
        };
      } else {
        activePriorTuRows.push(r);
      }
    });
    _tuBatchMarkSuperseded(tuSheet, tuSupersedeRows, tuHeaders);

    // Rekam ringkasan delta per bulan dari bulan existing (di luar recomputeBulanSet)
    var monthlyByYm = {};
    activePriorTuRows.forEach(function (r) {
      var ym = String(r['Periode'] || '').substring(0, 7) || _tuDateToYm(r['Timestamp']);
      if (!/^\d{4}-\d{2}$/.test(ym)) return;
      var sp = _tuExtractRowSplits(r);
      if (!monthlyByYm[ym]) monthlyByYm[ym] = { sp2dReg: 0, sp2dAbt: 0, akruReg: 0, akruAbt: 0 };
      monthlyByYm[ym].sp2dReg += sp.sReg;
      monthlyByYm[ym].sp2dAbt += sp.sAbt;
      monthlyByYm[ym].akruReg += sp.aReg;
      monthlyByYm[ym].akruAbt += sp.aAbt;
    });

    var roObjectsToAppend = [];
    var tuObjectsToAppend = [];
    var importedMonths = [];
    var lastSummary = null;
    var lastTuRowId = '';

    var timelineBulan = Object.keys(recomputeBulanSet).sort();
    timelineBulan.forEach(function (bulan) {
      var isImportedNow = Boolean(dedupMap[bulan]);
      var yearPrefix = bulan.substring(0, 4);
      var norm, cutOff, catatanRev, revisiKe;

      if (isImportedNow) {
        var sp = dedupMap[bulan];
        norm = sp.norm;
        cutOff = sp.tanggalCutOff;
        catatanRev = String(sp.catatanRevisi || (sumberInput === 'INPUT_MANUAL_RO' ? ('Input Realisasi per ' + cutOff) : ('Impor Realisasi Excel per ' + cutOff))).trim();
        revisiKe = String(sp.revisiKe || '').trim();
        var ymCompact = bulan.replace('-', '');

        norm.items.forEach(function (it, i) {
          var rowId = 'RO-' + ymCompact + '-' + String(i + 1).padStart(3, '0');
          roObjectsToAppend.push({
            'RowID': rowId,
            'DivisiID': _TU_DIVISI_ID,
            'Periode': bulan + '-W04',
            'SubmittedBy': actorUserId,
            'Timestamp': cutOff,
            'Status': ROW_STATUS.ACTIVE,
            'SupersedesRowID': '',
            'VoidReason': '',
            'VoidedBy': '',
            'VoidedAt': '',
            'Bulan': bulan,
            'TanggalCutOff': cutOff,
            'KodeKegiatan': it.kodeKegiatan,
            'KodeRO': it.kodeRO,
            'ParentKode': it.parentKode,
            'Level': it.level,
            'NamaUraian': it.namaUraian,
            'SumberDana': it.sumberDana,
            'PaguAnggaran': it.pagu,
            'RealisasiSP2D': it.sp2d,
            'RealisasiAkrual': it.akrual,
            'KetersediaanDana': it.ketersediaanDana
          });
        });
      } else {
        var laterRows = existingLaterRoByBulan[bulan] || [];
        norm = _tuNormalizeSnapshotRows(laterRows);
        var prevMeta = oldTuMetaByBulan[bulan] || {};
        cutOff = prevMeta.tanggalCutOff || _tuFormatYmd(laterRows[0] && laterRows[0]['TanggalCutOff']) || (bulan + '-28');
        catatanRev = prevMeta.catatanRevisi || ('Penyesuaian delta otomatis per ' + cutOff);
        revisiKe = prevMeta.revisiKe || '';
      }

      // Hitung YTD sebelum bulan ini pada tahun yang sama
      var priorSp2dReg = 0, priorSp2dAbt = 0, priorAkruReg = 0, priorAkruAbt = 0;
      Object.keys(monthlyByYm).sort().forEach(function (mKey) {
        if (mKey.substring(0, 4) === yearPrefix && mKey < bulan) {
          priorSp2dReg += monthlyByYm[mKey].sp2dReg;
          priorSp2dAbt += monthlyByYm[mKey].sp2dAbt;
          priorAkruReg += monthlyByYm[mKey].akruReg;
          priorAkruAbt += monthlyByYm[mKey].akruAbt;
        }
      });

      var dSp2dReg = norm.totals.sp2dReg - priorSp2dReg;
      var dSp2dAbt = norm.totals.sp2dAbt - priorSp2dAbt;
      var dAkruReg = norm.totals.akruReg - priorAkruReg;
      var dAkruAbt = norm.totals.akruAbt - priorAkruAbt;

      monthlyByYm[bulan] = {
        sp2dReg: dSp2dReg,
        sp2dAbt: dSp2dAbt,
        akruReg: dAkruReg,
        akruAbt: dAkruAbt
      };

      var dayNum = parseInt(cutOff.substring(8, 10), 10) || 28;
      var weekNum = Math.min(5, Math.max(1, Math.ceil(dayNum / 7)));
      var periodeStr = bulan + '-W' + (weekNum < 10 ? '0' + weekNum : String(weekNum));
      var tuRowId = 'TU-' + bulan;

      tuObjectsToAppend.push({
        'RowID': tuRowId,
        'DivisiID': _TU_DIVISI_ID,
        'Periode': periodeStr,
        'SubmittedBy': actorUserId,
        'Timestamp': cutOff,
        'Status': ROW_STATUS.ACTIVE,
        'SupersedesRowID': '',
        'VoidReason': '',
        'VoidedBy': '',
        'VoidedAt': '',
        'PaguReguler': norm.totals.paguReg,
        'PaguABT': norm.totals.paguAbt,
        'RealisasiSP2D_Minggu': dSp2dReg + dSp2dAbt,
        'RealisasiAkrual_Minggu': dAkruReg + dAkruAbt,
        'RealisasiSP2D_Reguler_Minggu': dSp2dReg,
        'RealisasiSP2D_ABT_Minggu': dSp2dAbt,
        'RealisasiAkrual_Reguler_Minggu': dAkruReg,
        'RealisasiAkrual_ABT_Minggu': dAkruAbt,
        'CatatanRevisiPagu': catatanRev,
        'RevisiKeAktif': revisiKe,
        'SumberInput': isImportedNow ? sumberInput : 'IMPORT_EXCEL',
        'TanggalCutOff': cutOff
      });

      if (isImportedNow) {
        importedMonths.push(bulan);
        lastTuRowId = tuRowId;
        lastSummary = {
          bulan: bulan,
          tanggalCutOff: cutOff,
          paguTotal: norm.totals.paguTotal,
          sp2dTotal: norm.totals.sp2dTotal,
          akruTotal: norm.totals.akruTotal,
          ketersediaanDana: norm.totals.paguTotal - norm.totals.akruTotal
        };
      }
    });

    _tuBatchAppendObjects(roSheet, roHeaders, roObjectsToAppend);
    _tuBatchAppendObjects(tuSheet, tuHeaders, tuObjectsToAppend);

    if (typeof bumpTxVersion === 'function') {
      bumpTxVersion(SHEET_TU.TATA_USAHA);
    }
    if (typeof SpreadsheetApp !== 'undefined' && SpreadsheetApp && typeof SpreadsheetApp.flush === 'function') {
      SpreadsheetApp.flush();
    }

    var auditAct = sumberInput === 'INPUT_MANUAL_RO'
      ? 'INPUT_REALISASI_RO'
      : (sumberInput === 'SYNC_GDRIVE' ? 'SYNC_REALISASI_GDRIVE' : 'IMPORT_REALISASI_EXCEL');
    _tuAuditLog(
      actorUserId,
      auditAct,
      importedMonths.join(','),
      'Simpan ' + roObjectsToAppend.length + ' baris RO untuk bulan: ' + importedMonths.join(', ')
    );

    return {
      success: true,
      data: {
        rowId: lastTuRowId,
        importedMonths: importedMonths,
        totalRoRows: roObjectsToAppend.length,
        summary: lastSummary,
        message: 'Realisasi anggaran bulan ' + importedMonths.join(', ') + ' berhasil disimpan.'
      }
    };
  });
}

/**
 * Mengimpor 1 atau lebih snapshot bulanan dari workbook Excel Realisasi Anggaran ke TX_Anggaran_RO
 * sekaligus menyinkronkan ringkasan delta bulanan pada TX_TataUsaha.
 */
function tataUsaha_importRealisasiExcel(token, payload) {
  try {
    var session = _tuRequireSession(token);
    _tuAssertWrite(session);
    return _tuApplyRealisasiSnapshots(
      payload && payload.snapshots,
      (payload && payload.sumberInput) || 'IMPORT_EXCEL',
      session.userId
    );
  } catch (e) {
    Logger.log('[tataUsaha_importRealisasiExcel] ' + e.message);
    return { success: false, error: e.message };
  }
}

/**
 * Menyimpan input realisasi anggaran manual berbentuk tabel sheet POA (per RO/Komponen)
 * untuk suatu tanggal cut-off / bulan, menyinkronkan TX_Anggaran_RO & TX_TataUsaha secara atomik.
 */
function tataUsaha_submitRealisasiRO(token, params) {
  try {
    var session = _tuRequireSession(token);
    _tuAssertWrite(session);

    var p = params || {};
    var tanggalCutOff = _tuFormatYmd(p.tanggalCutOff);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggalCutOff)) {
      return { success: false, error: 'Tanggal cut-off wajib dipilih dengan format YYYY-MM-DD.' };
    }
    var bulan = String(p.bulan || tanggalCutOff.substring(0, 7)).trim();
    if (!/^\d{4}-\d{2}$/.test(bulan)) {
      return { success: false, error: 'Bulan realisasi tidak valid.' };
    }
    if (!Array.isArray(p.rows) || p.rows.length === 0) {
      return { success: false, error: 'Daftar rincian Output / Komponen tidak boleh kosong.' };
    }

    for (var i = 0; i < p.rows.length; i++) {
      var r = p.rows[i];
      var pagu = _numParam(r.pagu, 'Pagu (' + (r.kodeRO || (i + 1)) + ')');
      var sp2d = _numParam(r.sp2d, 'Realisasi SP2D (' + (r.kodeRO || (i + 1)) + ')');
      var akrual = _numParam(r.akrual, 'Realisasi Akrual (' + (r.kodeRO || (i + 1)) + ')');
      if (pagu > 0 && (sp2d > pagu || akrual > pagu)) {
        return {
          success: false,
          error: 'Realisasi SP2D maupun Akrual pada ' + (r.kodeRO || r.namaUraian || ('baris ' + (i + 1))) + ' tidak boleh melebihi Pagu Anggaran.'
        };
      }
    }

    return tataUsaha_importRealisasiExcel(token, {
      sumberInput: 'INPUT_MANUAL_RO',
      snapshots: [{
        bulan: bulan,
        tanggalCutOff: tanggalCutOff,
        revisiKe: String(p.revisiKe || '').trim(),
        catatanRevisi: String(p.catatanRevisi || '').trim(),
        rows: p.rows
      }]
    });
  } catch (e) {
    Logger.log('[tataUsaha_submitRealisasiRO] ' + e.message);
    return { success: false, error: e.message };
  }
}

// ===========================================================================
// SINKRONISASI OTOMATIS SUMBER REALISASI ANGGARAN (GOOGLE DRIVE / EXCEL / SHEETS)
// ===========================================================================

function _tuExtractDriveFileId(urlOrId) {
  var raw = String(urlOrId || '').trim();
  if (!raw) return '';
  var mPath = raw.match(/\/d\/([a-zA-Z0-9_-]{15,})/);
  if (mPath && mPath[1]) return mPath[1];
  var mQuery = raw.match(/[?&]id=([a-zA-Z0-9_-]{15,})/);
  if (mQuery && mQuery[1]) return mQuery[1];
  if (/^[a-zA-Z0-9_-]{15,}$/.test(raw)) return raw;
  return '';
}

function _tuGetRealisasiSourceConfig() {
  var defId = (typeof DEFAULT_REALISASI_SOURCE_ID !== 'undefined') ? String(DEFAULT_REALISASI_SOURCE_ID || '').trim() : '';
  var defUrl = (typeof DEFAULT_REALISASI_SOURCE_URL !== 'undefined' && DEFAULT_REALISASI_SOURCE_URL)
    ? String(DEFAULT_REALISASI_SOURCE_URL).trim()
    : (defId ? ('https://docs.google.com/spreadsheets/d/' + defId + '/edit') : '');
  if (typeof PropertiesService === 'undefined') {
    return {
      fileId: defId,
      sourceUrl: defUrl,
      lastModified: '',
      lastSyncAt: '',
      lastCheckAt: '',
      lastStatus: '',
      triggerId: ''
    };
  }
  var props = PropertiesService.getScriptProperties();
  var fileId = String(props.getProperty(PROP_KEY.REALISASI_SOURCE_ID) || '').trim() || defId;
  var sourceUrl = String(props.getProperty(PROP_KEY.REALISASI_SOURCE_URL) || '').trim() || defUrl;
  return {
    fileId: fileId,
    sourceUrl: sourceUrl,
    lastModified: String(props.getProperty(PROP_KEY.REALISASI_LAST_MODIFIED) || '').trim(),
    lastSyncAt: String(props.getProperty(PROP_KEY.REALISASI_LAST_SYNC_AT) || '').trim(),
    lastCheckAt: String(props.getProperty(PROP_KEY.REALISASI_LAST_CHECK_AT) || '').trim(),
    lastStatus: String(props.getProperty(PROP_KEY.REALISASI_LAST_SYNC_STATUS) || '').trim(),
    triggerId: String(props.getProperty(PROP_KEY.REALISASI_SYNC_TRIGGER_ID) || '').trim()
  };
}

function _tuDetectSheetMonthInfoServer(sheetName, fallbackYear) {
  var s = String(sheetName || '').trim();
  if (!s) return null;
  var mMap = [
    { re: /agust|aguat|aug/i, mm: '08', lastDay: 31 },
    { re: /sept|sep/i, mm: '09', lastDay: 30 },
    { re: /okt|oct/i, mm: '10', lastDay: 31 },
    { re: /nov/i, mm: '11', lastDay: 30 },
    { re: /des|dec/i, mm: '12', lastDay: 31 },
    { re: /jan/i, mm: '01', lastDay: 31 },
    { re: /feb/i, mm: '02', lastDay: 28 },
    { re: /mar/i, mm: '03', lastDay: 31 },
    { re: /apr/i, mm: '04', lastDay: 30 },
    { re: /mei|may/i, mm: '05', lastDay: 31 },
    { re: /jun/i, mm: '06', lastDay: 30 },
    { re: /jul/i, mm: '07', lastDay: 31 }
  ];
  var mm = '';
  var lastDay = 28;
  for (var i = 0; i < mMap.length; i++) {
    if (mMap[i].re.test(s)) {
      mm = mMap[i].mm;
      lastDay = mMap[i].lastDay;
      break;
    }
  }
  if (!mm) return null;

  var yMatch = s.match(/(20\d{2})/);
  var yearNum = yMatch ? parseInt(yMatch[1], 10) : (parseInt(fallbackYear, 10) || new Date().getFullYear());
  if (mm === '02' && ((yearNum % 4 === 0 && yearNum % 100 !== 0) || yearNum % 400 === 0)) {
    lastDay = 29;
  }
  var dMatch = s.match(/^\s*(\d{1,2})\b/);
  var day = dMatch ? Math.min(lastDay, Math.max(1, parseInt(dMatch[1], 10))) : lastDay;
  var dd = day < 10 ? ('0' + day) : String(day);
  return {
    bulan: yearNum + '-' + mm,
    tanggalCutOff: yearNum + '-' + mm + '-' + dd
  };
}

function _tuCleanRoCodeServer(raw) {
  return String(raw || '')
    .replace(/\s*\.\.+\s*/g, '.')
    .replace(/\s*\.\s*/g, '.')
    .replace(/\s+/g, ' ')
    .replace(/\.$/, '')
    .trim();
}

function _tuSplitEarlyRoCodeNameServer(raw) {
  var s = String(raw || '').replace(/\s+/g, ' ').trim();
  var m = s.match(/^(\d{4}(?:[\s.]*[A-Z]{2,4})?(?:[\s.]*\d{2,3}[A-Z]?)?(?:[\s.]*0\d{2}(?:\.[A-Z](?:-[A-Z](?:,\s*[A-Z]\s*dan\s*[A-Z]|\s*dan\s*[A-Z])?)?)?)?)\s*(.*)$/);
  if (!m) return { kode: '', nama: s };
  var rawCode = m[1].replace(/\s*\.\.+\s*/g, '.').replace(/\s*\.\s*/g, '.').replace(/\.$/, '').trim();
  var rest = (m[2] || '').trim();
  return { kode: rawCode, nama: rest || rawCode };
}

function _tuParseCellNumServer(val) {
  if (typeof val === 'number') return isFinite(val) ? val : 0;
  if (val === null || val === undefined || val === '') return 0;
  var s = String(val).trim().replace(/^Rp\s*/i, '').replace(/\s+/g, '');
  if (!s || /^#/.test(s)) return 0;
  if (/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(s)) {
    var nDirect = parseFloat(s);
    return isFinite(nDirect) ? nDirect : 0;
  }
  // Format Indonesia: 1.234.567,89
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) {
    s = s.replace(/\./g, '').replace(',', '.');
  } else {
    s = s.replace(/,/g, '');
  }
  var n = parseFloat(s);
  return isFinite(n) ? n : 0;
}

function _tuParseSpreadsheetAoa(sheetName, aoa, fallbackYear) {
  var info = _tuDetectSheetMonthInfoServer(sheetName, fallbackYear);
  if (!info) return null;
  if (!Array.isArray(aoa) || aoa.length < 5) return null;

  var canonicalNames = {
    '2350.QHD.001': 'Operasi Kapal Pengawas',
    '2350.QHD.001.051.A': 'Perencanaan Operasi Kapal Pengawas',
    '2350.QHD.001.052.A-F dan K': 'Pelaksanaan Operasi Kapal Pengawas',
    '2350.QHD.001.052.A-F, K dan R': 'Pelaksanaan Operasi Kapal Pengawas',
    '2350.QHD.001.053.A': 'Monitoring dan Evaluasi Kegiatan Operasi Kapal Pengawas',
    '2350.QHD.001.054.A': 'Penyediaan Logistik Kapal Pengawas dan Awak Kapal'
  };

  var headerIdx = -1;
  var colMap = null;
  for (var r = 0; r < Math.min(10, aoa.length); r++) {
    var row = aoa[r] || [];
    var normCells = row.map(function (c) { return String(c || '').replace(/\s+/g, ' ').toUpperCase().trim(); });
    var hasAnggaran = normCells.some(function (t) { return t === 'ANGGARAN' || t === 'PAGU ANGGARAN'; });
    if (!hasAnggaran) continue;

    var idxPagu = normCells.findIndex(function (t) { return t === 'ANGGARAN' || t === 'PAGU ANGGARAN'; });
    var idxSp2d = normCells.findIndex(function (t) { return t.indexOf('REALISASI SP2D') !== -1; });
    var idxAkru = normCells.findIndex(function (t) { return t.indexOf('REALISASI AKRUAL') !== -1; });
    var idxKodeOut = normCells.findIndex(function (t) { return t.indexOf('KODE OUTPUT') !== -1; });
    var idxNamaOut = normCells.findIndex(function (t) { return t.indexOf('NAMA OUTPUT') !== -1 || t.indexOf('RINCIAN KEGIATAN') !== -1; });
    var idxRincian = normCells.findIndex(function (t) { return t === 'RINCIAN OUTPUT'; });

    if (idxPagu >= 0 && idxSp2d >= 0 && idxAkru >= 0 && (idxKodeOut >= 0 || idxRincian >= 0)) {
      headerIdx = r;
      colMap = {
        hierarchical: idxKodeOut >= 0,
        kode: idxKodeOut >= 0 ? idxKodeOut : idxRincian,
        nama: idxNamaOut >= 0 ? idxNamaOut : -1,
        pagu: idxPagu,
        sp2d: idxSp2d,
        akrual: idxAkru
      };
      break;
    }
  }
  if (headerIdx === -1 || !colMap) return null;

  var rows = [];
  var curKeg = '2350';
  var lastOutputKode = '';
  var totalOutputPagu = 0;
  var totalOutputSp2d = 0;
  var totalOutputAkrual = 0;

  for (var ri = headerIdx + 1; ri < aoa.length; ri++) {
    var line = aoa[ri] || [];
    var c0 = String(line[0] === undefined || line[0] === null ? '' : line[0]).trim();
    var c0Clean = c0.replace(/\.0$/, '');
    var c0Up = c0Clean.toUpperCase();
    if (/^(SUB\.?\s*TOTAL|SUB\s*JUMLAH|TOTAL)/.test(c0Up)) continue;
    if (/^\d{4}$/.test(c0Clean)) {
      curKeg = c0Clean;
      continue;
    }

    var rawKodeCell = String(line[colMap.kode] === undefined || line[colMap.kode] === null ? '' : line[colMap.kode]).trim();
    if (!rawKodeCell) continue;

    var kodeRO = '';
    var namaUraian = '';
    if (colMap.hierarchical) {
      kodeRO = _tuCleanRoCodeServer(rawKodeCell);
      namaUraian = colMap.nama >= 0 ? String(line[colMap.nama] || '').replace(/\s+/g, ' ').trim() : '';
    } else {
      var split = _tuSplitEarlyRoCodeNameServer(rawKodeCell);
      kodeRO = split.kode || _tuCleanRoCodeServer(rawKodeCell);
      namaUraian = canonicalNames[kodeRO] || split.nama || kodeRO;
    }

    if (!/^\d{4}\./.test(kodeRO)) continue;
    var kodeKeg = kodeRO.substring(0, 4) || curKeg;
    var pagu = _tuParseCellNumServer(line[colMap.pagu]);
    var sp2d = _tuParseCellNumServer(line[colMap.sp2d]);
    var akrual = _tuParseCellNumServer(line[colMap.akrual]);

    var isNumbered = /^\d+$/.test(c0Clean);
    var isChildKomp = !isNumbered && lastOutputKode && kodeRO.indexOf(lastOutputKode + '.') === 0;
    var level = isChildKomp ? 'KOMPONEN' : 'OUTPUT';
    var parentKode = isChildKomp ? lastOutputKode : '';
    if (level === 'OUTPUT') {
      lastOutputKode = kodeRO;
      totalOutputPagu += pagu;
      totalOutputSp2d += sp2d;
      totalOutputAkrual += akrual;
    }

    rows.push({
      kodeKegiatan: kodeKeg,
      kodeRO: kodeRO,
      parentKode: parentKode,
      level: level,
      namaUraian: namaUraian,
      pagu: pagu,
      sp2d: sp2d,
      akrual: akrual
    });
  }

  if (rows.length < 5 || totalOutputPagu < 100000000 || (totalOutputSp2d < 100000000 && totalOutputAkrual < 100000000)) {
    return null;
  }

  return {
    sheetName: sheetName,
    bulan: info.bulan,
    tanggalCutOff: info.tanggalCutOff,
    catatanRevisi: 'Sinkronisasi Live Drive (' + sheetName + ')',
    rows: rows,
    totalPagu: totalOutputPagu,
    totalSp2d: totalOutputSp2d,
    totalAkrual: totalOutputAkrual
  };
}

function _tuOpenAndParseSourceFile(fileId) {
  var file = DriveApp.getFileById(fileId);
  var mime = String(file.getMimeType() || '');
  var fileName = String(file.getName() || '');
  var modifiedIso = file.getLastUpdated() ? file.getLastUpdated().toISOString() : '';
  var fallbackYear = file.getLastUpdated() ? file.getLastUpdated().getFullYear() : new Date().getFullYear();

  var tempFileId = null;
  try {
    var ss;
    if (mime === 'application/vnd.google-apps.spreadsheet') {
      ss = SpreadsheetApp.openById(fileId);
    } else {
      // File Excel (.xlsx / .xls) di Google Drive -> konversi sementara ke Google Spreadsheet via Drive API v3
      var copyUrl = 'https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(fileId) + '/copy?supportsAllDrives=true';
      var resp = UrlFetchApp.fetch(copyUrl, {
        method: 'post',
        contentType: 'application/json',
        headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
        payload: JSON.stringify({
          name: '_PATRA_TEMP_REALISASI_' + Date.now(),
          mimeType: 'application/vnd.google-apps.spreadsheet'
        }),
        muteHttpExceptions: true
      });
      var code = resp.getResponseCode();
      var body = {};
      try { body = JSON.parse(resp.getContentText() || '{}'); } catch (_) {}
      if (code < 200 || code >= 300 || !body.id) {
        throw new Error('Gagal membaca file Excel sumber di Google Drive (HTTP ' + code + '). Pastikan file dibagikan ke akun deploy.');
      }
      tempFileId = body.id;
      ss = SpreadsheetApp.openById(tempFileId);
    }

    var sheets = ss.getSheets();
    var snapshots = [];
    for (var i = 0; i < sheets.length; i++) {
      var sh = sheets[i];
      var lastRow = Math.min(sh.getLastRow(), 150);
      var lastCol = Math.min(sh.getLastColumn(), 15);
      if (lastRow < 5 || lastCol < 4) continue;
      var aoa = sh.getRange(1, 1, lastRow, lastCol).getValues();
      var parsed = _tuParseSpreadsheetAoa(sh.getName(), aoa, fallbackYear);
      if (parsed) snapshots.push(parsed);
    }

    return {
      fileId: fileId,
      fileName: fileName,
      mimeType: mime,
      modifiedTime: modifiedIso,
      snapshots: snapshots
    };
  } finally {
    if (tempFileId) {
      try {
        DriveApp.getFileById(tempFileId).setTrashed(true);
      } catch (cleanErr) {
        Logger.log('[_tuOpenAndParseSourceFile cleanup] ' + cleanErr.message);
      }
    }
  }
}

function _tuSyncFromSourceInternal(force, actorUserId) {
  if (typeof DriveApp === 'undefined' || typeof SpreadsheetApp === 'undefined') {
    return { success: false, error: 'Layanan Drive/Spreadsheet tidak tersedia di lingkungan ini.' };
  }

  var cfg = _tuGetRealisasiSourceConfig();
  var fileId = cfg.fileId;
  if (!fileId) {
    return { success: false, error: 'ID file sumber Realisasi Anggaran belum dikonfigurasi.' };
  }

  var props = (typeof PropertiesService !== 'undefined') ? PropertiesService.getScriptProperties() : null;
  var nowIso = new Date().toISOString();
  var file = DriveApp.getFileById(fileId);
  var currentMod = file.getLastUpdated() ? file.getLastUpdated().toISOString() : '';

  if (props) {
    props.setProperty(PROP_KEY.REALISASI_LAST_CHECK_AT, nowIso);
  }

  if (!force && cfg.lastModified && currentMod && cfg.lastModified === currentMod) {
    return {
      success: true,
      data: {
        synced: false,
        upToDate: true,
        fileId: fileId,
        fileName: file.getName(),
        modifiedTime: currentMod,
        lastSyncAt: cfg.lastSyncAt,
        message: 'Data realisasi anggaran sudah mutakhir sesuai berkas sumber.'
      }
    };
  }

  var parsedPack = _tuOpenAndParseSourceFile(fileId);
  if (!parsedPack.snapshots || parsedPack.snapshots.length === 0) {
    if (props) {
      props.setProperty(PROP_KEY.REALISASI_LAST_SYNC_STATUS, 'ERROR: Tidak ada sheet realisasi valid yang terbaca');
    }
    return { success: false, error: 'Tidak ada sheet realisasi valid yang terbaca dari berkas sumber.' };
  }

  var applyRes = _tuApplyRealisasiSnapshots(
    parsedPack.snapshots,
    'SYNC_GDRIVE',
    actorUserId || 'SYSTEM_AUTO_SYNC'
  );

  if (!applyRes || !applyRes.success) {
    if (props) {
      props.setProperty(PROP_KEY.REALISASI_LAST_SYNC_STATUS, 'ERROR: ' + ((applyRes && applyRes.error) || 'Gagal menyimpan snapshot'));
    }
    return applyRes;
  }

  var statusText = 'OK (' + applyRes.data.importedMonths.join(', ') + ')';
  if (props) {
    props.setProperty(PROP_KEY.REALISASI_SOURCE_ID, fileId);
    if (!props.getProperty(PROP_KEY.REALISASI_SOURCE_URL)) {
      props.setProperty(PROP_KEY.REALISASI_SOURCE_URL, cfg.sourceUrl);
    }
    props.setProperty(PROP_KEY.REALISASI_LAST_MODIFIED, parsedPack.modifiedTime || currentMod);
    props.setProperty(PROP_KEY.REALISASI_LAST_SYNC_AT, nowIso);
    props.setProperty(PROP_KEY.REALISASI_LAST_CHECK_AT, nowIso);
    props.setProperty(PROP_KEY.REALISASI_LAST_SYNC_STATUS, statusText);
  }

  return {
    success: true,
    data: {
      synced: true,
      upToDate: false,
      fileId: fileId,
      fileName: parsedPack.fileName,
      modifiedTime: parsedPack.modifiedTime || currentMod,
      lastSyncAt: nowIso,
      importedMonths: applyRes.data.importedMonths,
      totalRoRows: applyRes.data.totalRoRows,
      summary: applyRes.data.summary,
      message: 'Berhasil menyinkronkan ' + applyRes.data.importedMonths.length + ' bulan dari "' + parsedPack.fileName + '".'
    }
  };
}

function _tuAutoSyncIfStale() {
  if (typeof DriveApp === 'undefined' || typeof SpreadsheetApp === 'undefined' || typeof PropertiesService === 'undefined') {
    return;
  }
  var cfg = _tuGetRealisasiSourceConfig();
  if (!cfg.fileId) return;

  // Cooldown pengecekan Drive 60 detik agar perpindahan tab tetap cepat
  if (cfg.lastCheckAt) {
    var lastCheckMs = Date.parse(cfg.lastCheckAt);
    if (!isNaN(lastCheckMs) && (Date.now() - lastCheckMs) < 60000) {
      return;
    }
  }
  _tuSyncFromSourceInternal(false, 'SYSTEM_AUTO_SYNC');
}

/**
 * Memastikan trigger periodik 15 menit untuk sinkronisasi otomatis realisasi anggaran aktif.
 */
function tataUsaha_ensureRealisasiSyncTrigger() {
  if (typeof ScriptApp === 'undefined' || typeof PropertiesService === 'undefined') {
    return { active: false };
  }
  var props = PropertiesService.getScriptProperties();
  var savedId = props.getProperty(PROP_KEY.REALISASI_SYNC_TRIGGER_ID);
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'tataUsaha_syncRealisasiSourceTrigger') {
      props.setProperty(PROP_KEY.REALISASI_SYNC_TRIGGER_ID, triggers[i].getUniqueId());
      return { active: true, triggerId: triggers[i].getUniqueId() };
    }
  }
  var trig = ScriptApp.newTrigger('tataUsaha_syncRealisasiSourceTrigger')
    .timeBased()
    .everyMinutes(15)
    .create();
  props.setProperty(PROP_KEY.REALISASI_SYNC_TRIGGER_ID, trig.getUniqueId());
  return { active: true, triggerId: trig.getUniqueId(), previousId: savedId || '' };
}

/**
 * Entry point time-driven trigger (setiap 15 menit) agar realisasi anggaran selalu mutakhir.
 */
function tataUsaha_syncRealisasiSourceTrigger() {
  try {
    return _tuSyncFromSourceInternal(false, 'SYSTEM_AUTO_SYNC');
  } catch (e) {
    Logger.log('[tataUsaha_syncRealisasiSourceTrigger] ' + e.message);
    return { success: false, error: e.message };
  }
}

/**
 * Mengambil status konfigurasi sumber link Google Drive/Sheets Realisasi Anggaran.
 */
function tataUsaha_getRealisasiSourceStatus(token) {
  try {
    var session = _tuRequireSession(token);
    _tuAssertRead(session);
    var cfg = _tuGetRealisasiSourceConfig();
    var fileName = '';
    var driveModified = cfg.lastModified;
    if (typeof DriveApp !== 'undefined' && cfg.fileId) {
      try {
        var f = DriveApp.getFileById(cfg.fileId);
        fileName = f.getName();
        driveModified = f.getLastUpdated() ? f.getLastUpdated().toISOString() : driveModified;
      } catch (fErr) {
        fileName = '(Akses Drive terbatas: ' + fErr.message + ')';
      }
    }
    var triggerActive = false;
    if (typeof ScriptApp !== 'undefined') {
      var trigs = ScriptApp.getProjectTriggers();
      triggerActive = trigs.some(function (t) { return t.getHandlerFunction() === 'tataUsaha_syncRealisasiSourceTrigger'; });
    }
    return {
      success: true,
      data: {
        fileId: cfg.fileId,
        sourceUrl: cfg.sourceUrl,
        fileName: fileName,
        lastModified: driveModified,
        lastSyncAt: cfg.lastSyncAt,
        lastStatus: cfg.lastStatus,
        autoTriggerActive: triggerActive
      }
    };
  } catch (e) {
    Logger.log('[tataUsaha_getRealisasiSourceStatus] ' + e.message);
    return { success: false, error: e.message };
  }
}

/**
 * Mengatur link sumber Google Sheets/Excel Realisasi Anggaran dan langsung menyinkronkan + mengaktifkan trigger 15 menit.
 */
function tataUsaha_setRealisasiSource(token, params) {
  try {
    var session = _tuRequireSession(token);
    _tuAssertWrite(session);
    var url = String((params && params.sourceUrl) || '').trim();
    var fileId = _tuExtractDriveFileId(url);
    if (!fileId) {
      return { success: false, error: 'URL atau File ID Google Drive/Spreadsheet tidak valid.' };
    }
    var props = PropertiesService.getScriptProperties();
    props.setProperty(PROP_KEY.REALISASI_SOURCE_ID, fileId);
    props.setProperty(PROP_KEY.REALISASI_SOURCE_URL, url);
    props.deleteProperty(PROP_KEY.REALISASI_LAST_MODIFIED);

    try { tataUsaha_ensureRealisasiSyncTrigger(); } catch (_) {}
    return _tuSyncFromSourceInternal(true, session.userId);
  } catch (e) {
    Logger.log('[tataUsaha_setRealisasiSource] ' + e.message);
    return { success: false, error: e.message };
  }
}

/**
 * Memicu sinkronisasi manual segera dari sumber link yang terpasang.
 */
function tataUsaha_syncRealisasiNow(token, params) {
  try {
    var session = _tuRequireSession(token);
    _tuAssertWrite(session);
    var force = !(params && params.force === false);
    try { tataUsaha_ensureRealisasiSyncTrigger(); } catch (_) {}
    return _tuSyncFromSourceInternal(force, session.userId);
  } catch (e) {
    Logger.log('[tataUsaha_syncRealisasiNow] ' + e.message);
    return { success: false, error: e.message };
  }
}

// ===========================================================================
// SUB-MODUL KEPEGAWAIAN TATA USAHA (5 KATEGORI)
// ===========================================================================

var _TU_KATEGORI_PEGAWAI = ['PNS', 'P3K', 'P3K_PARUH_WAKTU', 'PJLP', 'MAGANG'];

/**
 * Mengambil data ringkasan kepegawaian (headcount 5 kategori, persentase, dan riwayat).
 *
 * @param {string} token - session token
 * @param {Object} filter - opsional
 * @returns {{success:boolean, data:{
 *   totalPegawai: number,
 *   breakdown: Object,
 *   counts: Object,
 *   lastUpdated: string,
 *   latestKeterangan: string,
 *   history: Array
 * }}}
 */
function tataUsaha_getPegawai(token, filter) {
  try {
    var session = _tuRequireSession(token);
    _tuAssertRead(session);

    var sheet = openTuSheet(SHEET_TU.PEGAWAI);
    var rows  = sheetToObjects(sheet);

    // Ambil baris ACTIVE
    var activeRows = rows.filter(function (r) {
      return String(r['Status']) === ROW_STATUS.ACTIVE;
    });

    // Urutkan kronologis ascending untuk proses snapshot carry-forward
    activeRows.sort(function (a, b) {
      return new Date(a['Timestamp']) - new Date(b['Timestamp']);
    });

    // Cari nilai headcount terkini per kategori
    var latestCounts = {
      PNS: 0,
      P3K: 0,
      P3K_PARUH_WAKTU: 0,
      PJLP: 0,
      MAGANG: 0
    };

    var latestTimestamp = null;
    var latestKeterangan = '';

    for (var i = 0; i < activeRows.length; i++) {
      var r = activeRows[i];
      var kat = String(r['Kategori'] || '').toUpperCase();
      if (latestCounts.hasOwnProperty(kat)) {
        latestCounts[kat] = _num(r['Jumlah']);
        latestTimestamp = r['Timestamp'];
        if (r['Keterangan']) latestKeterangan = String(r['Keterangan']);
      }
    }

    // Hitung jumlah pegawai per status kepegawaian otomatis dari Master Data Pegawai
    var masterCounts = {
      PNS: 0,
      P3K: 0,
      P3K_PARUH_WAKTU: 0,
      PJLP: 0,
      MAGANG: 0
    };
    var totalMasterAktif = 0;
    var totalDitPoaMaster = 0;
    var totalAwakArmadaMaster = 0;

    try {
      if (typeof ensurePegawaiPelatihanSeeded === 'function') {
        try { ensurePegawaiPelatihanSeeded(); } catch (eSeed) {}
      }
      var pSheet = openTuSheet(SHEET_TU.PEGAWAI_MASTER);
      _healMasterPegawaiNamaAndSchemaOnce(pSheet);
      var pRows = sheetToObjects(pSheet);
      var todayStr = new Date().toISOString().slice(0, 10);

      for (var p = 0; p < pRows.length; p++) {
        var rPeg = pRows[p];
        var sAktif = String(rPeg['StatusAktif'] || 'AKTIF').trim().toUpperCase();
        var sPeg = String(rPeg['StatusKepegawaian'] || '').trim().toUpperCase();

        if (sAktif === 'MAGANG' || sAktif === 'PJLP' || sAktif === 'P3K' || sAktif === 'P3K_PARUH_WAKTU') {
          if (!sPeg || sPeg === 'PNS' || sPeg === 'NON_ASN') {
            sPeg = sAktif;
          }
          sAktif = 'AKTIF';
        }
        if (sAktif === 'NON_AKTIF') continue;

        var u = String(rPeg['UnitKerja'] || '').trim().toLowerCase();
        var isPoa = (u === 'dit. poa' || u === 'dit poa' || u.indexOf('pengendalian operasi armada') !== -1 || (u.indexOf('poa') !== -1 && u.indexOf('armada') === -1));
        var cleanNipPeg = String(rPeg['NIP'] || '').replace(/[^0-9]/g, '');
        if (/^\d{12}21\d{4}$/.test(cleanNipPeg) && (!sPeg || sPeg === 'PNS' || sPeg === 'NON_ASN')) {
          sPeg = 'P3K';
        }
        if (!sPeg) {
          sPeg = isPoa ? 'PNS' : (cleanNipPeg ? 'PNS' : 'NON_ASN');
        }

        // Cek kedaluwarsa magang / kontrak
        var tglSelesai = String(rPeg['TanggalSelesai'] || '').trim();
        var isExpired = tglSelesai && tglSelesai < todayStr;

        var statusP = sPeg;
        if (statusP === 'PPPK_FUNGSIONAL' || statusP === 'PPPK_PELAKSANA') statusP = 'P3K';
        if (statusP === 'PPPK_PARUH_WAKTU') statusP = 'P3K_PARUH_WAKTU';
        sPeg = statusP;

        var rmp = String(rPeg['KategoriRumpun'] || '').toUpperCase();
        var lkp = String(rPeg['LingkupData'] || '').toUpperCase();
        var isAwak = (rmp === 'AWAK_DEK' || rmp === 'AWAK_MESIN' || rmp === 'PENUNJANG' || lkp === 'AWAK_KAPAL_ARMADA');
        if (isAwak) {
          totalAwakArmadaMaster++;
        } else if (isPoa) {
          totalDitPoaMaster++;
        }

        if (sPeg === 'PNS') {
          masterCounts.PNS++;
        } else if (sPeg === 'P3K') {
          masterCounts.P3K++;
        } else if (sPeg === 'P3K_PARUH_WAKTU') {
          masterCounts.P3K_PARUH_WAKTU++;
        } else if (sPeg === 'PJLP') {
          masterCounts.PJLP++;
        } else if (sPeg === 'MAGANG') {
          if (!isExpired) {
            masterCounts.MAGANG++;
          }
        }
        totalMasterAktif++;
      }
    } catch (eMaster) {
      Logger.log('[tataUsaha_getPegawai] Master count notice: ' + eMaster.message);
    }

    // Gunakan master data sebagai single source of truth
    if (masterCounts.PNS > 0 || masterCounts.P3K > 0 || masterCounts.P3K_PARUH_WAKTU > 0 || masterCounts.PJLP > 0 || masterCounts.MAGANG > 0) {
      latestCounts = masterCounts;
    }

    var totalPegawai = 0;
    _TU_KATEGORI_PEGAWAI.forEach(function (k) {
      totalPegawai += latestCounts[k];
    });

    var breakdown = {};
    _TU_KATEGORI_PEGAWAI.forEach(function (k) {
      var count = latestCounts[k];
      var pct   = totalPegawai > 0 ? Math.round((count / totalPegawai) * 1000) / 10 : 0;
      breakdown[k] = {
        count: count,
        percentage: pct
      };
    });

    // Riwayat log perubahan (diurutkan desc)
    var history = rows.slice().sort(function (a, b) {
      return new Date(b['Timestamp']) - new Date(a['Timestamp']);
    }).map(function (r) {
      return {
        rowId:       String(r['RowID'] || ''),
        periode:     String(r['Periode'] || ''),
        timestamp:   r['Timestamp'] ? new Date(r['Timestamp']).toISOString() : null,
        kategori:    String(r['Kategori'] || ''),
        jumlah:      _num(r['Jumlah']),
        keterangan:  String(r['Keterangan'] || ''),
        status:      String(r['Status'] || ''),
        submittedBy: String(r['SubmittedBy'] || ''),
        voidReason:  String(r['VoidReason'] || '')
      };
    });

    return {
      success: true,
      data: {
        totalPegawai: totalPegawai,
        breakdown: breakdown,
        counts: latestCounts,
        lastUpdated: latestTimestamp ? new Date(latestTimestamp).toISOString() : null,
        latestKeterangan: latestKeterangan,
        history: history
      }
    };
  } catch (e) {
    Logger.log('[tataUsaha_getPegawai] ' + e.message);
    return { success: false, error: e.message };
  }
}

/**
 * Submit pembaruan headcount kepegawaian TU.
 *
 * @param {string} token
 * @param {{
 *   counts: { PNS: number, P3K: number, P3K_PARUH_WAKTU: number, PJLP: number, MAGANG: number },
 *   keterangan: string,
 *   periode: string
 * }} params
 */
function tataUsaha_submitPegawai(token, params) {
  try {
    var session = _tuRequireSession(token);
    _tuAssertWrite(session);

    if (!params || !params.counts) {
      throw new Error('Data jumlah pegawai tidak valid.');
    }

    var periode = params.periode || getCurrentPeriode();
    var keterangan = (params.keterangan || '').trim();
    var counts = params.counts;

    var lock = LockService.getScriptLock();
    lock.waitLock(10000);

    try {
      var sheet = openTuSheet(SHEET_TU.PEGAWAI);
      var now = new Date();
      var newRows = [];

      _TU_KATEGORI_PEGAWAI.forEach(function (kat) {
        var val = counts[kat] !== undefined && counts[kat] !== '' ? _num(counts[kat]) : null;
        if (val !== null && val >= 0) {
          var rowId = Utilities.getUuid();
          newRows.push([
            rowId,
            _TU_DIVISI_ID,
            periode,
            session.userId,
            now,
            ROW_STATUS.ACTIVE,
            '', // SupersedesRowID
            '', // VoidReason
            '', // VoidedBy
            '', // VoidedAt
            kat,
            val,
            keterangan
          ]);
        }
      });

      if (newRows.length === 0) {
        throw new Error('Minimal satu kategori pegawai harus diisi dengan angka non-negatif.');
      }

      var lastRow = sheet.getLastRow();
      sheet.getRange(lastRow + 1, 1, newRows.length, newRows[0].length).setValues(newRows);

      logAudit(session.userId, 'SUBMIT_PEGAWAI', 'TU_Pegawai', newRows[0][0], {
        kategoriUpdated: _TU_KATEGORI_PEGAWAI.filter(function(k){ return counts[k] !== undefined; }),
        periode: periode,
        keterangan: keterangan
      });

      return { success: true, message: 'Data kepegawaian berhasil diperbarui.' };
    } finally {
      lock.releaseLock();
    }
  } catch (e) {
    Logger.log('[tataUsaha_submitPegawai] ' + e.message);
    return { success: false, error: e.message };
  }
}

/**
 * Anulir entri mutasi pegawai.
 */
function tataUsaha_anulirPegawai(token, params) {
  try {
    var session = _tuRequireSession(token);
    _tuAssertAnulir(session);

    if (!params || !params.rowId || !params.alasan) {
      throw new Error('RowID dan Alasan Anulir wajib diisi.');
    }

    var lock = LockService.getScriptLock();
    lock.waitLock(10000);

    try {
      var sheet = openTuSheet(SHEET_TU.PEGAWAI);
      var rows  = sheetToObjects(sheet);
      var targetIdx = -1;

      for (var i = 0; i < rows.length; i++) {
        if (rows[i]['RowID'] === params.rowId && String(rows[i]['Status']) === ROW_STATUS.ACTIVE) {
          targetIdx = i + 2; // +2 for header row & 1-based index
          break;
        }
      }

      if (targetIdx === -1) {
        throw new Error('Data tidak ditemukan atau sudah tidak aktif.');
      }

      var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
      var colStatus = headers.indexOf('Status') + 1;
      var colReason = headers.indexOf('VoidReason') + 1;
      var colBy     = headers.indexOf('VoidedBy') + 1;
      var colAt     = headers.indexOf('VoidedAt') + 1;

      sheet.getRange(targetIdx, colStatus).setValue(ROW_STATUS.VOID);
      sheet.getRange(targetIdx, colReason).setValue(params.alasan);
      sheet.getRange(targetIdx, colBy).setValue(session.userId);
      sheet.getRange(targetIdx, colAt).setValue(new Date());

      logAudit(session.userId, 'ANULIR_PEGAWAI', 'TU_Pegawai', params.rowId, {
        alasan: params.alasan
      });

      return { success: true, message: 'Entri berhasil dianulir.' };
    } finally {
      lock.releaseLock();
    }
  } catch (e) {
    Logger.log('[tataUsaha_anulirPegawai] ' + e.message);
    return { success: false, error: e.message };
  }
}

// ===========================================================================
// SUB-MODUL B: MONITORING PAKET PENGADAAN & PEKERJAAN (PRD §3.2)
// ===========================================================================

var _TU_TAHAP_PAKET = ['PERSIAPAN', 'PEMILIHAN', 'KONTRAK', 'PELAKSANAAN', 'BAST', 'SELESAI'];

/**
 * Normalisasi variasi teks tahap pengadaan (termasuk label Excel manual) ke token baku.
 */
function _tuNormalizeTahapPaket(raw) {
  var t = String(raw || '').toUpperCase().trim();
  if (!t) return 'PERSIAPAN';
  if (/SELESAI|LUNAS|TUNTAS|100/.test(t)) return 'SELESAI';
  if (/BAST|SERAH\s*TERIMA|PHO|FHO/.test(t)) return 'BAST';
  if (/PELAKSANAAN|BERJALAN|PROGRES|KONSTRUKSI|PENGIRIMAN/.test(t)) return 'PELAKSANAAN';
  if (/KONTRAK|SPK|SPPBJ|PERJANJIAN/.test(t)) return 'KONTRAK';
  if (/PEMILIHAN|TENDER|LELANG|KATALOG|PENGADAAN\s*LANGSUNG|SELEKSI/.test(t)) return 'PEMILIHAN';
  if (/PERSIAPAN|RUP|HPS|SPEK|PERENCANAAN/.test(t)) return 'PERSIAPAN';
  return _TU_TAHAP_PAKET.indexOf(t) !== -1 ? t : 'PERSIAPAN';
}

/**
 * Normalisasi berbagai format tanggal (Date object, ISO, DD/MM/YYYY, DD-MM-YYYY) ke yyyy-MM-dd.
 */
function _tuNormalizeIsoDate(raw) {
  if (!raw && raw !== 0) return '';
  if (Object.prototype.toString.call(raw) === '[object Date]') {
    if (isNaN(raw.getTime())) return '';
    if (typeof Utilities !== 'undefined' && Utilities && typeof Utilities.formatDate === 'function') {
      return Utilities.formatDate(raw, 'GMT+7', 'yyyy-MM-dd');
    }
    var y = raw.getFullYear();
    var m = raw.getMonth() + 1;
    var d = raw.getDate();
    return y + '-' + (m < 10 ? '0' + m : m) + '-' + (d < 10 ? '0' + d : d);
  }
  var s = String(raw).trim();
  if (!s) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.substring(0, 10);
  var dmy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmy) {
    var dd = ('0' + parseInt(dmy[1], 10)).slice(-2);
    var mm = ('0' + parseInt(dmy[2], 10)).slice(-2);
    var yyyy = dmy[3];
    var dt = new Date(yyyy + '-' + mm + '-' + dd + 'T00:00:00');
    if (!isNaN(dt.getTime())) return yyyy + '-' + mm + '-' + dd;
  }
  var parsed = new Date(s);
  if (!isNaN(parsed.getTime())) {
    return _tuNormalizeIsoDate(parsed);
  }
  return '';
}

function _tuGetKontrakCriticalDays() {
  try {
    if (typeof readOpsiRows === 'function') {
      var rows = readOpsiRows();
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        if (String(r['Kode'] || '').toUpperCase() === 'KONTRAK_KRITIS_HARI' &&
            String(r['Aktif'] || 'true').toLowerCase() !== 'false') {
          var v = parseInt(r['Label'] || r['LabelTampil'], 10);
          if (!isNaN(v) && v > 0) return v;
        }
      }
    }
  } catch (e) {}
  return 14;
}

/**
 * Menghitung sisa hari & status tenggat kontrak menuju target BAST / selesai kontrak.
 */
function _tuComputeKontrakDeadline(row, criticalDays, todayDate) {
  var crit = Number(criticalDays) > 0 ? Number(criticalDays) : 14;
  var now = todayDate instanceof Date && !isNaN(todayDate.getTime()) ? todayDate : new Date();
  var tahap = String((row && row['TahapPekerjaan']) || '').toUpperCase().trim();
  var noBast = String((row && row['NomorBAST']) || '').trim();
  var tglBast = _tuNormalizeIsoDate(row && row['TglBAST']);

  if (tahap === 'SELESAI' || (tahap === 'BAST' && noBast && tglBast)) {
    return { sisaHari: null, statusTenggat: 'SELESAI_BAST', statusTenggatLabel: 'Selesai BAST' };
  }

  var targetStr = _tuNormalizeIsoDate(row && row['TglTargetBAST']) ||
                  _tuNormalizeIsoDate(row && row['TglSelesaiKontrak']);
  if (!targetStr) {
    return { sisaHari: null, statusTenggat: 'TANPA_TARGET', statusTenggatLabel: 'Jadwal Belum Diisi' };
  }

  var parts = targetStr.split('-');
  var tMidnight = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10)).getTime();
  var nowMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  var sisa = Math.round((tMidnight - nowMidnight) / 86400000);

  if (sisa < 0) {
    return { sisaHari: sisa, statusTenggat: 'TERLAMBAT', statusTenggatLabel: 'Terlambat ' + Math.abs(sisa) + ' hari' };
  }
  if (sisa <= crit) {
    return { sisaHari: sisa, statusTenggat: 'KRITIS', statusTenggatLabel: 'Kritis (H-' + sisa + ')' };
  }
  return { sisaHari: sisa, statusTenggat: 'ON_TRACK', statusTenggatLabel: 'Sesuai Jadwal (H-' + sisa + ')' };
}

/**
 * Mengambil ringkasan & riwayat progres paket pengadaan.
 * @param {string} token
 * @param {Object} filter
 */
function tataUsaha_getPaket(token, filter) {
  try {
    var session = _tuRequireSession(token);
    _tuAssertRead(session);

    var sheet = openTuSheet(SHEET_TU.PAKET_PROGRES);
    if (typeof _ensurePaketProgresColumns === 'function') _ensurePaketProgresColumns(sheet);
    var rows = sheetToObjects(sheet);
    var criticalDays = _tuGetKontrakCriticalDays();
    var today = new Date();

    var activeRows = rows.filter(function (r) {
      return String(r['Status']) === ROW_STATUS.ACTIVE;
    });

    var totalNilaiKontrak = 0;
    var totalRealisasiKeu = 0;
    var totalProgresFisik = 0;
    var selesaiBastCount = 0;
    var terlambatCount = 0;
    var kritisCount = 0;
    var onTrackCount = 0;
    var adendumCount = 0;
    var picSeen = {};

    activeRows.forEach(function (r) {
      totalNilaiKontrak += _num(r['NilaiKontrak']);
      totalRealisasiKeu += _num(r['RealisasiKeuangan']);
      totalProgresFisik += _num(r['ProgresFisikPct']);
      if ((parseInt(r['AdendumKe'], 10) || 0) > 0) adendumCount++;

      var pic = String(r['PIC_Kontrak'] || '').trim();
      var ppk = String(r['PPK'] || '').trim();
      if (pic) picSeen[pic] = true;
      if (ppk) picSeen[ppk] = true;

      var dl = _tuComputeKontrakDeadline(r, criticalDays, today);
      if (dl.statusTenggat === 'SELESAI_BAST') selesaiBastCount++;
      else if (dl.statusTenggat === 'TERLAMBAT') terlambatCount++;
      else if (dl.statusTenggat === 'KRITIS') kritisCount++;
      else if (dl.statusTenggat === 'ON_TRACK') onTrackCount++;
    });

    var avgProgresFisik = activeRows.length > 0
      ? Math.round((totalProgresFisik / activeRows.length) * 10) / 10
      : 0;

    // Riwayat diurutkan descending
    var history = rows.slice().sort(function (a, b) {
      return new Date(b['Timestamp'] || 0) - new Date(a['Timestamp'] || 0);
    }).map(function (r) {
      var dl = _tuComputeKontrakDeadline(r, criticalDays, today);
      return {
        rowId: String(r['RowID'] || ''),
        periode: String(r['Periode'] || ''),
        divisiId: String(r['DivisiID'] || ''),
        namaPaket: String(r['NamaPaket'] || r['PaketID'] || ''),
        paketId: String(r['PaketID'] || ''),
        tahap: String(r['TahapPekerjaan'] || ''),
        noKontrak: String(r['NomorKontrak'] || ''),
        rekanan: String(r['RekananPenyedia'] || ''),
        nilaiKontrak: _num(r['NilaiKontrak']),
        progresFisik: _num(r['ProgresFisikPct']),
        realisasiKeuangan: _num(r['RealisasiKeuangan']),
        kendala: String(r['KendalaKeterangan'] || ''),
        evidenceUrl: String(r['EvidenceUrl'] || ''),
        ppk: String(r['PPK'] || ''),
        picKontrak: String(r['PIC_Kontrak'] || ''),
        tglKontrak: _tuNormalizeIsoDate(r['TglKontrak']),
        tglMulai: _tuNormalizeIsoDate(r['TglMulai']),
        tglSelesaiKontrak: _tuNormalizeIsoDate(r['TglSelesaiKontrak']),
        tglTargetBAST: _tuNormalizeIsoDate(r['TglTargetBAST']),
        nomorBAST: String(r['NomorBAST'] || ''),
        tglBAST: _tuNormalizeIsoDate(r['TglBAST']),
        evidenceBAST: String(r['EvidenceBAST'] || ''),
        sumberDana: String(r['SumberDana'] || ''),
        adendumKe: parseInt(r['AdendumKe'], 10) || 0,
        sisaHariKontrak: dl.sisaHari,
        statusTenggat: dl.statusTenggat,
        statusTenggatLabel: dl.statusTenggatLabel,
        status: String(r['Status'] || ''),
        supersedesRowId: String(r['SupersedesRowID'] || ''),
        submittedBy: String(r['SubmittedBy'] || ''),
        timestamp: r['Timestamp'] instanceof Date ? r['Timestamp'].toISOString() : String(r['Timestamp'] || '')
      };
    });

    var picOptions = Object.keys(picSeen).sort(function (a, b) {
      return a.localeCompare(b);
    });

    return {
      success: true,
      data: {
        totalPaket: activeRows.length,
        totalNilaiKontrak: totalNilaiKontrak,
        totalRealisasiKeu: totalRealisasiKeu,
        avgProgresFisik: avgProgresFisik,
        selesaiBastCount: selesaiBastCount,
        terlambatCount: terlambatCount,
        kritisCount: kritisCount,
        onTrackCount: onTrackCount,
        adendumCount: adendumCount,
        criticalDays: criticalDays,
        picOptions: picOptions,
        items: history
      }
    };
  } catch (e) {
    Logger.log('[tataUsaha_getPaket] ' + e.message);
    return { success: false, error: e.message };
  }
}

/**
 * Mencatat / memperbarui progres paket pekerjaan pengadaan.
 * Mendukung siklus hidup pemutakhiran 6 tahap pekerjaan dengan mekanisme
 * row versioning (baris lama aktif di-SUPERSEDED, baris baru aktif di-append).
 * @param {string} token
 * @param {Object} payload
 */
function tataUsaha_submitPaket(token, payload) {
  try {
    var session = _tuRequireSession(token);
    _tuAssertWrite(session);

    if (!payload) throw new Error('Data payload tidak boleh kosong.');
    var namaPaket = String(payload.namaPaket || '').trim();
    var tahap = String(payload.tahap || '').toUpperCase();
    var divisiId = String(payload.divisiId || _TU_DIVISI_ID).trim();
    var progresFisik = parseFloat(payload.progresFisik);

    if (!namaPaket) throw new Error('Nama paket pekerjaan wajib diisi.');
    if (_TU_TAHAP_PAKET.indexOf(tahap) === -1) throw new Error('Tahap pekerjaan tidak valid.');
    if (isNaN(progresFisik) || progresFisik < 0 || progresFisik > 100) {
      throw new Error('Progres fisik harus berada di antara 0 dan 100%.');
    }

    var tahapIdx = _TU_TAHAP_PAKET.indexOf(tahap);
    var noKontrak = String(payload.noKontrak || '').trim();
    var rekanan = String(payload.rekanan || '').trim();
    var nilaiKontrak = Number(payload.nilaiKontrak) || 0;
    var realisasiKeuangan = Number(payload.realisasiKeuangan) || 0;
    var ppk = String(payload.ppk || '').trim();
    var picKontrak = String(payload.picKontrak || '').trim();
    var tglKontrak = _tuNormalizeIsoDate(payload.tglKontrak);
    var tglMulai = _tuNormalizeIsoDate(payload.tglMulai);
    var tglSelesaiKontrak = _tuNormalizeIsoDate(payload.tglSelesaiKontrak);
    var tglTargetBAST = _tuNormalizeIsoDate(payload.tglTargetBAST);
    var nomorBAST = String(payload.nomorBAST || '').trim();
    var tglBAST = _tuNormalizeIsoDate(payload.tglBAST);
    var evidenceBAST = String(payload.evidenceBAST || '').trim();
    var sumberDana = String(payload.sumberDana || '').trim().toUpperCase();
    var adendumKe = parseInt(payload.adendumKe, 10);
    if (isNaN(adendumKe) || adendumKe < 0) adendumKe = 0;

    if (nilaiKontrak < 0 || realisasiKeuangan < 0) {
      throw new Error('Nilai Kontrak dan Realisasi Keuangan tidak boleh bernilai negatif.');
    }
    if (tahapIdx < 2 && realisasiKeuangan > 0) {
      throw new Error('Realisasi Keuangan harus Rp 0 saat paket masih pada tahap ' + tahap + '.');
    }
    if (tahapIdx >= 2) {
      if (!noKontrak) throw new Error('Nomor Kontrak wajib diisi untuk tahap ' + tahap + '.');
      if (!rekanan) throw new Error('Rekanan Penyedia wajib diisi untuk tahap ' + tahap + '.');
      if (nilaiKontrak <= 0) throw new Error('Nilai Kontrak wajib lebih dari Rp 0 untuk tahap ' + tahap + '.');
    }
    if (nilaiKontrak > 0 && realisasiKeuangan > nilaiKontrak) {
      throw new Error('Realisasi Keuangan tidak boleh melebihi Nilai Kontrak.');
    }
    if (tglMulai && tglSelesaiKontrak && tglSelesaiKontrak < tglMulai) {
      throw new Error('Tanggal Selesai Kontrak tidak boleh lebih awal dari Tanggal Mulai.');
    }
    if (tahap === 'BAST' || tahap === 'SELESAI') {
      if (!nomorBAST) throw new Error('Nomor BAST wajib diisi untuk tahap ' + tahap + '.');
      if (!tglBAST) throw new Error('Tanggal BAST wajib diisi untuk tahap ' + tahap + '.');
    }
    if (tahap === 'SELESAI' && progresFisik < 100) {
      throw new Error('Paket berstatus SELESAI wajib memiliki progres fisik 100%.');
    }
    if (evidenceBAST && !/^https?:\/\/\S+/i.test(evidenceBAST)) {
      throw new Error('Tautan Dokumen BAST harus berupa URL valid (http:// atau https://).');
    }

    var lock = LockService.getScriptLock();
    lock.waitLock(15000);

    try {
      var sheet = openTuSheet(SHEET_TU.PAKET_PROGRES);
      if (typeof _ensurePaketProgresColumns === 'function') _ensurePaketProgresColumns(sheet);
      var rows = sheetToObjects(sheet);
      var periode = String(payload.periode || getCurrentPeriode()).trim();
      var ts = new Date();
      var rowId = 'PKT-' + ts.getFullYear() + '-' + Utilities.getUuid().substring(0, 8).toUpperCase();

      var oldRowId = '';
      var targetIdx = -1;
      var targetRowId = String(payload.targetRowId || payload.rowId || '').trim();
      var paketId = String(payload.paketId || '').trim();

      // 1. Cari baris yang akan di-supersede jika ada targetRowId spesifik
      if (targetRowId) {
        for (var i = 0; i < rows.length; i++) {
          if (rows[i]['RowID'] === targetRowId && String(rows[i]['Status']) === ROW_STATUS.ACTIVE) {
            targetIdx = i + 2;
            oldRowId = rows[i]['RowID'];
            if (!paketId && rows[i]['PaketID']) paketId = rows[i]['PaketID'];
            break;
          }
        }
      }

      // 2. Jika tidak ada targetRowId, cek apakah paket ini sudah pernah dicatat aktif
      if (targetIdx === -1) {
        for (var j = 0; j < rows.length; j++) {
          var r = rows[j];
          if (String(r['Status']) === ROW_STATUS.ACTIVE) {
            var matchPaketId = Boolean(paketId && String(r['PaketID']) === paketId);
            var matchNama = String(r['NamaPaket'] || '').toLowerCase() === namaPaket.toLowerCase() ||
                            String(r['PaketID'] || '').toLowerCase() === namaPaket.toLowerCase();
            if (matchPaketId || matchNama) {
              targetIdx = j + 2;
              oldRowId = r['RowID'];
              if (!paketId && r['PaketID']) paketId = r['PaketID'];
              break;
            }
          }
        }
      }

      // Jika belum memiliki PaketID, buat ID baru berurutan / terstandar
      if (!paketId) {
        paketId = 'PKT-' + ts.getFullYear() + '-' + Utilities.getUuid().substring(0, 5).toUpperCase();
      }

      var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
      var colStatus = headers.indexOf('Status') + 1;

      // Jika baris sebelumnya ditemukan aktif, tandai sebagai SUPERSEDED
      if (targetIdx > 1 && colStatus > 0) {
        sheet.getRange(targetIdx, colStatus).setValue(ROW_STATUS.SUPERSEDED);
      }

      var newRow = {
        RowID: rowId,
        DivisiID: divisiId,
        Periode: periode,
        SubmittedBy: session.userId,
        Timestamp: ts,
        Status: ROW_STATUS.ACTIVE,
        SupersedesRowID: oldRowId,
        VoidReason: '',
        VoidedBy: '',
        VoidedAt: '',
        PaketID: paketId,
        NamaPaket: namaPaket,
        TahapPekerjaan: tahap,
        NomorKontrak: noKontrak,
        NilaiKontrak: _num(payload.nilaiKontrak),
        RekananPenyedia: rekanan,
        ProgresFisikPct: progresFisik,
        RealisasiKeuangan: _num(payload.realisasiKeuangan),
        KendalaKeterangan: String(payload.kendala || '').trim(),
        EvidenceUrl: String(payload.evidenceUrl || '').trim(),
        PPK: ppk,
        PIC_Kontrak: picKontrak,
        TglKontrak: tglKontrak,
        TglMulai: tglMulai,
        TglSelesaiKontrak: tglSelesaiKontrak,
        TglTargetBAST: tglTargetBAST,
        NomorBAST: nomorBAST,
        TglBAST: tglBAST,
        EvidenceBAST: evidenceBAST,
        SumberDana: sumberDana,
        AdendumKe: adendumKe
      };

      appendRowData(sheet, newRow);
      if (typeof bumpTxVersion === 'function') bumpTxVersion('PAKET_PROGRES');

      logAudit(session.userId, oldRowId ? 'UPDATE_PAKET_PROGRES' : 'SUBMIT_PAKET', 'TX_Paket_Progres', rowId, {
        oldRowId: oldRowId,
        paketId: paketId,
        tahap: tahap,
        namaPaket: namaPaket,
        progresFisik: progresFisik,
        nomorBAST: nomorBAST
      });

      return {
        success: true,
        message: oldRowId
          ? 'Status dan progres paket berhasil dimutakhirkan ke tahap ' + tahap + '.'
          : 'Progres paket baru berhasil disimpan.',
        rowId: rowId,
        isUpdate: Boolean(oldRowId)
      };
    } finally {
      lock.releaseLock();
    }
  } catch (e) {
    Logger.log('[tataUsaha_submitPaket] ' + e.message);
    return { success: false, error: e.message };
  }
}

/**
 * Impor massal progres kontrak & BAST dari Excel/CSV (migrasi data Pak Hamzah).
 * Menggunakan batch write Range.setValues() tunggal di dalam LockService.
 *
 * @param {string} token
 * @param {{ rows: Array<Object>, mode?: string, sourceFileName?: string }} payload
 */
function tataUsaha_importPaketBatch(token, payload) {
  try {
    var session = _tuRequireSession(token);
    _tuAssertWrite(session);

    if (!payload || !Array.isArray(payload.rows) || payload.rows.length === 0) {
      throw new Error('Tidak ada baris data kontrak untuk diimpor.');
    }
    if (payload.rows.length > 500) {
      throw new Error('Maksimal 500 baris per sesi impor agar eksekusi tetap stabil.');
    }

    var mode = payload.mode === 'APPEND_NEW_ONLY' ? 'APPEND_NEW_ONLY' : 'UPSERT';
    var sourceFileName = String(payload.sourceFileName || 'Excel_Kontrak').trim();

    var lock = LockService.getScriptLock();
    var locked = lock.waitLock(25000);
    if (!locked) {
      return { success: false, error: 'Sistem sedang memproses transaksi lain. Silakan coba beberapa detik lagi.' };
    }

    try {
      var sheet = openTuSheet(SHEET_TU.PAKET_PROGRES);
      if (typeof _ensurePaketProgresColumns === 'function') _ensurePaketProgresColumns(sheet);
      var existingRows = sheetToObjects(sheet);
      var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
      var colStatus = headers.indexOf('Status') + 1;

      var activeByPaketId = {};
      var activeByKontrak = {};
      var activeByNama = {};

      for (var i = 0; i < existingRows.length; i++) {
        var er = existingRows[i];
        if (String(er['Status']) !== ROW_STATUS.ACTIVE) continue;
        var entry = { rowIdx: i + 2, rowId: String(er['RowID'] || ''), paketId: String(er['PaketID'] || '') };
        if (entry.paketId) activeByPaketId[entry.paketId.toUpperCase()] = entry;
        var nk = String(er['NomorKontrak'] || '').trim().toUpperCase();
        if (nk) activeByKontrak[nk] = entry;
        var nm = String(er['NamaPaket'] || '').trim().toLowerCase();
        if (nm) activeByNama[nm] = entry;
      }

      var masterSheet = openTuSheet(SHEET_TU.MASTER_PAKET);
      var masterRows = sheetToObjects(masterSheet);
      var masterHeaders = masterSheet.getRange(1, 1, 1, masterSheet.getLastColumn()).getValues()[0];
      var masterKnown = {};
      for (var m = 0; m < masterRows.length; m++) {
        var mpid = String(masterRows[m]['PaketID'] || '').trim().toUpperCase();
        if (mpid) masterKnown[mpid] = true;
      }

      var ts = new Date();
      var periodeDefault = getCurrentPeriode();
      var yearNow = ts.getFullYear();

      var toSupersede = [];
      var newSheetRows = [];
      var newMasterRows = [];
      var inserted = 0;
      var updated = 0;
      var skipped = 0;
      var warnings = [];
      var errors = [];

      for (var idx = 0; idx < payload.rows.length; idx++) {
        var raw = payload.rows[idx] || {};
        var lineNo = idx + 1;
        var namaPaket = String(raw.namaPaket || '').trim();
        if (!namaPaket) {
          errors.push('Baris ' + lineNo + ': Nama paket kosong, dilewati.');
          continue;
        }

        var tahap = _tuNormalizeTahapPaket(raw.tahap);
        var noKontrak = String(raw.noKontrak || '').trim();
        var rekanan = String(raw.rekanan || '').trim();
        var nilaiKontrak = Math.max(0, _num(raw.nilaiKontrak));
        var paguAnggaran = Math.max(0, _num(raw.paguAnggaran)) || nilaiKontrak;
        var realisasiKeu = Math.max(0, _num(raw.realisasiKeuangan));
        var progresFisik = Math.min(100, Math.max(0, _num(raw.progresFisik)));
        if (tahap === 'SELESAI' && progresFisik < 100) {
          progresFisik = 100;
          warnings.push('Baris ' + lineNo + ' (' + namaPaket + '): Progres fisik disesuaikan ke 100% karena tahap SELESAI.');
        }

        var nomorBAST = String(raw.nomorBAST || '').trim();
        var tglBAST = _tuNormalizeIsoDate(raw.tglBAST);
        if ((tahap === 'BAST' || tahap === 'SELESAI') && (!nomorBAST || !tglBAST)) {
          warnings.push('Baris ' + lineNo + ' (' + namaPaket + '): Tahap ' + tahap + ' namun Nomor/Tanggal BAST belum lengkap.');
        }

        var rawPaketId = String(raw.paketId || '').trim();
        var matched = null;
        if (rawPaketId && activeByPaketId[rawPaketId.toUpperCase()]) {
          matched = activeByPaketId[rawPaketId.toUpperCase()];
        } else if (noKontrak && activeByKontrak[noKontrak.toUpperCase()]) {
          matched = activeByKontrak[noKontrak.toUpperCase()];
        } else if (activeByNama[namaPaket.toLowerCase()]) {
          matched = activeByNama[namaPaket.toLowerCase()];
        }

        var oldRowId = '';
        var paketId = rawPaketId;
        if (matched) {
          if (mode === 'APPEND_NEW_ONLY') {
            skipped++;
            continue;
          }
          oldRowId = matched.rowId;
          paketId = matched.paketId || paketId;
          toSupersede.push(matched.rowIdx);
          updated++;
        } else {
          inserted++;
        }

        if (!paketId) {
          paketId = 'PKT-' + yearNow + '-' + Utilities.getUuid().substring(0, 5).toUpperCase();
        }
        var rowId = 'PKT-' + yearNow + '-' + Utilities.getUuid().substring(0, 8).toUpperCase();

        var adendumKe = parseInt(raw.adendumKe, 10);
        if (isNaN(adendumKe) || adendumKe < 0) adendumKe = 0;

        var obj = {
          RowID: rowId,
          DivisiID: String(raw.divisiId || _TU_DIVISI_ID).trim(),
          Periode: String(raw.periode || periodeDefault).trim(),
          SubmittedBy: session.userId,
          Timestamp: ts,
          Status: ROW_STATUS.ACTIVE,
          SupersedesRowID: oldRowId,
          VoidReason: '',
          VoidedBy: '',
          VoidedAt: '',
          PaketID: paketId,
          NamaPaket: namaPaket,
          TahapPekerjaan: tahap,
          NilaiKontrak: nilaiKontrak,
          RekananPenyedia: rekanan,
          NomorKontrak: noKontrak,
          ProgresFisikPct: progresFisik,
          RealisasiKeuangan: realisasiKeu,
          KendalaKeterangan: String(raw.kendala || '').trim(),
          EvidenceUrl: String(raw.evidenceUrl || '').trim(),
          PPK: String(raw.ppk || '').trim(),
          PIC_Kontrak: String(raw.picKontrak || '').trim(),
          TglKontrak: _tuNormalizeIsoDate(raw.tglKontrak),
          TglMulai: _tuNormalizeIsoDate(raw.tglMulai),
          TglSelesaiKontrak: _tuNormalizeIsoDate(raw.tglSelesaiKontrak),
          TglTargetBAST: _tuNormalizeIsoDate(raw.tglTargetBAST),
          NomorBAST: nomorBAST,
          TglBAST: tglBAST,
          EvidenceBAST: String(raw.evidenceBAST || '').trim(),
          SumberDana: String(raw.sumberDana || '').trim().toUpperCase(),
          AdendumKe: adendumKe
        };

        var rowArr = headers.map(function (h) {
          var v = obj[h] !== undefined ? obj[h] : '';
          return typeof _normalizePatraWriteValue === 'function' ? _normalizePatraWriteValue(h, v) : v;
        });
        newSheetRows.push(rowArr);

        // Pastikan terdaftar di Master_Paket untuk kompatibilitas Radar POA
        if (!masterKnown[paketId.toUpperCase()]) {
          masterKnown[paketId.toUpperCase()] = true;
          var mObj = {
            PaketID: paketId,
            NamaPaket: namaPaket,
            DivisiID: obj.DivisiID,
            TahunAnggaran: parseInt(raw.tahunAnggaran, 10) || yearNow,
            PaguAnggaran: paguAnggaran,
            JenisPengadaan: String(raw.jenisPengadaan || 'PENGADAAN_BARANG').trim().toUpperCase()
          };
          newMasterRows.push(masterHeaders.map(function (mh) {
            return mObj[mh] !== undefined ? mObj[mh] : '';
          }));
        }

        var regEntry = { rowIdx: -1, rowId: rowId, paketId: paketId };
        activeByPaketId[paketId.toUpperCase()] = regEntry;
        if (noKontrak) activeByKontrak[noKontrak.toUpperCase()] = regEntry;
        activeByNama[namaPaket.toLowerCase()] = regEntry;
      }

      if (colStatus > 0) {
        for (var s = 0; s < toSupersede.length; s++) {
          if (toSupersede[s] > 1) {
            sheet.getRange(toSupersede[s], colStatus).setValue(ROW_STATUS.SUPERSEDED);
          }
        }
      }

      if (newSheetRows.length > 0) {
        sheet.getRange(sheet.getLastRow() + 1, 1, newSheetRows.length, headers.length).setValues(newSheetRows);
      }
      if (newMasterRows.length > 0) {
        masterSheet.getRange(masterSheet.getLastRow() + 1, 1, newMasterRows.length, masterHeaders.length).setValues(newMasterRows);
      }
      if (typeof bumpTxVersion === 'function') bumpTxVersion('PAKET_PROGRES');

      logAudit(session.userId, 'IMPORT_PAKET_BATCH', 'TX_Paket_Progres', sourceFileName, {
        mode: mode,
        inserted: inserted,
        updated: updated,
        skipped: skipped,
        errorCount: errors.length
      });

      return {
        success: true,
        data: {
          inserted: inserted,
          updated: updated,
          skipped: skipped,
          warnings: warnings,
          errors: errors
        },
        message: 'Impor kontrak selesai: ' + inserted + ' paket baru, ' + updated + ' diperbarui' +
          (skipped > 0 ? (', ' + skipped + ' dilewati') : '') + '.'
      };
    } finally {
      lock.releaseLock();
    }
  } catch (e) {
    Logger.log('[tataUsaha_importPaketBatch] ' + e.message);
    return { success: false, error: e.message };
  }
}

/**
 * Menganulir entri progres paket.
 * @param {string} token
 * @param {Object} params
 */
function tataUsaha_anulirPaket(token, params) {
  try {
    var session = _tuRequireSession(token);
    _tuAssertVoid(session);

    if (!params || (!params.rowId && !params.targetRowId)) throw new Error('RowID paket wajib diisi.');
    var rowIdTarget = String(params.rowId || params.targetRowId || '').trim();
    var alasan = String(params.alasan || params.voidReason || '').trim();
    if (!alasan) throw new Error('Alasan anulir wajib diisi.');

    var lock = LockService.getScriptLock();
    lock.waitLock(15000);

    try {
      var sheet = openTuSheet(SHEET_TU.PAKET_PROGRES);
      var rows = sheetToObjects(sheet);
      var targetIdx = -1;

      for (var i = 0; i < rows.length; i++) {
        if (rows[i]['RowID'] === rowIdTarget && String(rows[i]['Status']) === ROW_STATUS.ACTIVE) {
          targetIdx = i + 2;
          break;
        }
      }

      if (targetIdx === -1) throw new Error('Data paket tidak ditemukan atau sudah tidak aktif.');

      var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
      var colStatus = headers.indexOf('Status') + 1;
      var colReason = headers.indexOf('VoidReason') + 1;
      var colBy     = headers.indexOf('VoidedBy') + 1;
      var colAt     = headers.indexOf('VoidedAt') + 1;

      sheet.getRange(targetIdx, colStatus).setValue(ROW_STATUS.VOID);
      sheet.getRange(targetIdx, colReason).setValue(alasan);
      sheet.getRange(targetIdx, colBy).setValue(session.userId);
      sheet.getRange(targetIdx, colAt).setValue(new Date());

      logAudit(session.userId, 'ANULIR_PAKET', 'TX_Paket_Progres', rowIdTarget, {
        alasan: alasan
      });

      return { success: true, message: 'Progres paket berhasil dianulir.' };
    } finally {
      lock.releaseLock();
    }
  } catch (e) {
    Logger.log('[tataUsaha_anulirPaket] ' + e.message);
    return { success: false, error: e.message };
  }
}

// ===========================================================================
// SUB-MODUL KEPEGAWAIAN, STANDAR KOMPETENSI (SKJ) & SERTIFIKASI AWAK KAPAL
// ===========================================================================

/**
 * Membaca data kepegawaian, kurikulum standar pelatihan, riwayat sertifikat,
 * dan kalkulasi analitik kesenjangan (HCDP / Training Gap) secara server-side.
 *
 * @param {string} token
 * @param {Object} [filter] - { search: string, rumpun: string, kelompokJabatan: string, unitKerja: string, lingkup: string }
 * @returns {{success:boolean, data:{
 *   pegawaiList: Array,
 *   standarByGroup: Object,
 *   kpi: Object,
 *   topTrainingGaps: Array,
 *   filters: { units: Array, kelompokJabatanList: Array, rumpunList: Array }
 * }}}
 */
/**
 * Helper internal: normalisasi nama kelompok jabatan agar cocok dengan katalog Master_Standar_Pelatihan.
 */
function _normalizeStandarGroupPatra(rawGroup) {
  var g = String(rawGroup || '').trim();
  if (!g) return '';
  var low = g.toLowerCase();
  if (low.indexOf('nakhoda') !== -1 || low.indexOf('nahkoda') !== -1) return 'Nahkoda';
  if (low.indexOf('mualim') !== -1) return 'Mualim';
  if (low.indexOf('kkm') !== -1 || low.indexOf('kepala kamar mesin') !== -1) return 'Kepala Kamar Mesin Kapal';
  if (low.indexOf('masinis') !== -1) return 'Masinis';
  if (low.indexOf('markonis') !== -1 || low.indexOf('operator radio') !== -1) return 'Markonis';
  if (low.indexOf('serang') !== -1) return 'Serang';
  if (low.indexOf('juru mudi') !== -1) return 'Juru Mudi';
  if (low.indexOf('kelasi') !== -1) return 'Kelasi Kapal';
  if (low.indexOf('juru minyak') !== -1 || low.indexOf('oiler') !== -1) return 'Juru Minyak';
  if (low.indexOf('juru masak') !== -1 || low.indexOf('koki') !== -1) return 'Juru Masak';
  return g;
}

/**
 * Helper internal: menyimpulkan StatusPenempatan (PUSAT_POA vs DIPERBANTUKAN_UPT).
 */
function _inferStatusPenempatanPatra(unitKerja, rawStatusPenempatan) {
  var st = String(rawStatusPenempatan || '').toUpperCase().trim();
  if (st === 'PUSAT_POA' || st === 'DIPERBANTUKAN_UPT') return st;
  var u = String(unitKerja || '').toLowerCase();
  if (u.indexOf('diperbantukan') !== -1 || u.indexOf('pangkalan') !== -1 ||
      u.indexOf('stasiun') !== -1 || u.indexOf('upt') !== -1) {
    return 'DIPERBANTUKAN_UPT';
  }
  return 'PUSAT_POA';
}

/**
 * Helper internal: menentukan rumpun SDM berdasarkan status kepegawaian, lingkup, & kelompok jabatan.
 */
function _resolveKategoriRumpunPatra(statusPeg, kelompokJabatan, lingkup, rawRumpun) {
  var r = String(rawRumpun || '').toUpperCase().trim();
  if (r === 'AWAK_DEK' || r === 'AWAK_MESIN' || r === 'PENUNJANG' || r === 'PENGAWAS' || r === 'MANAJEMEN') {
    return r;
  }
  if (statusPeg === 'MAGANG') return 'MAGANG';
  var kLower = String(kelompokJabatan || '').toLowerCase();
  if (kLower.indexOf('juru masak') !== -1 || kLower.indexOf('koki') !== -1) {
    return 'PENUNJANG';
  }
  if (kLower.indexOf('kamar mesin') !== -1 || kLower.indexOf('kkm') !== -1 ||
      kLower.indexOf('masinis') !== -1 || kLower.indexOf('minyak') !== -1 ||
      kLower.indexOf('oiler') !== -1 || kLower.indexOf('juru mesin') !== -1) {
    return 'AWAK_MESIN';
  }
  if (kLower.indexOf('nakhoda') !== -1 || kLower.indexOf('nahkoda') !== -1 ||
      kLower.indexOf('mualim') !== -1 || kLower.indexOf('markonis') !== -1 ||
      kLower.indexOf('radio') !== -1 || kLower.indexOf('serang') !== -1 ||
      kLower.indexOf('juru mudi') !== -1 || kLower.indexOf('kelasi') !== -1) {
    return 'AWAK_DEK';
  }
  if (kLower.indexOf('pengawas') !== -1) return 'PENGAWAS';
  if (statusPeg === 'PJLP' && String(lingkup || '').toUpperCase() !== 'AWAK_KAPAL_ARMADA') {
    return 'PJLP';
  }
  return 'MANAJEMEN';
}

var _PATRA_DUPLICATE_SEED_IDS = {
  'PEG-0044': true,
  'PEG-0123': true,
  'PEG-0300': true,
  'PEG-0362': true
};

function _buildPatraSeedRowObj(peg, nowStr) {
  var rawNip = String(peg.nip || '').trim();
  var isP3k = /^\d{12}21\d{4}$/.test(rawNip);
  var sPeg = peg.statusKepegawaian || (isP3k ? 'P3K' : ((peg.unit === 'Dit. POA' || peg.lingkup === 'DIT_POA') ? 'PNS' : (rawNip && rawNip !== '-' ? 'PNS' : 'NON_ASN')));
  if (sPeg === 'PPPK_FUNGSIONAL' || sPeg === 'PPPK_PELAKSANA') sPeg = 'P3K';
  if (sPeg === 'PPPK_PARUH_WAKTU') sPeg = 'P3K_PARUH_WAKTU';
  var cleanNama = typeof sanitizeNamaPersonel === 'function' ? sanitizeNamaPersonel(peg.nama) : String(peg.nama || '').toUpperCase().trim();
  return {
    PegawaiID: String(peg.pegawaiId || ''),
    NIP: (sPeg === 'PJLP' || sPeg === 'MAGANG' || rawNip === '-') ? '' : rawNip,
    Nama: cleanNama,
    UnitKerja: String(peg.unit || ''),
    LingkupData: String(peg.lingkup || ''),
    KelompokJabatan: String(peg.kelompokJabatan || ''),
    JabatanLengkap: String(peg.jabatanLengkap || ''),
    TingkatKelas: String(peg.tingkatKelas || 'NON_JENJANG'),
    KategoriRumpun: String(peg.rumpun || 'MANAJEMEN'),
    StatusKepegawaian: sPeg,
    StatusAktif: String(peg.statusAktif || 'AKTIF'),
    SubJenisSDM: String(peg.subJenisSDM || ''),
    NomorIdentitas: String(peg.nomorIdentitas || ''),
    InstitusiAsal: String(peg.institusiAsal || ''),
    TanggalMulai: String(peg.tanggalMulai || ''),
    TanggalSelesai: String(peg.tanggalSelesai || ''),
    MentorPembimbing: String(peg.mentorPembimbing || ''),
    CatatanTambahan: String(peg.catatanTambahan || ''),
    DokumenSK_URL: String(peg.dokumenSkUrl || ''),
    DokumenSK_EvidenceID: String(peg.dokumenSkEvidenceId || ''),
    StatusPenempatan: peg.statusPenempatan || _inferStatusPenempatanPatra(peg.unit, ''),
    KapalPenempatan: String(peg.kapalPenempatan || ''),
    UkuranBaju: String(peg.ukuranBaju || ''),
    UkuranSepatu: String(peg.ukuranSepatu || ''),
    SumberSinkronisasi: 'MANUAL_TU',
    StatusKelengkapanTU: 'LENGKAP',
    CatatanDisparitas: '',
    UpdatedAt: nowStr,
    UpdatedBy: 'SYSTEM_SEED_SKP'
  };
}

/**
 * Helper internal (idempoten): self-healing kolom baru, perbaikan record korup,
 * rekonsiliasi seed SKP terbaru, nama kanonik HURUF BESAR, kategori P3K, dan append personel baru.
 */
var _EXEC_HEAL_PEG_DONE = false;
function _healMasterPegawaiNamaAndSchemaOnce(pSheet) {
  try {
    if (!pSheet || _EXEC_HEAL_PEG_DONE) return;
    _EXEC_HEAL_PEG_DONE = true;

    var props = PropertiesService.getScriptProperties();
    var healFlag = props ? props.getProperty('PATRA_MASTER_PEGAWAI_CANON_V2_SKP') : '';
    if (healFlag === 'DONE') return;

    if (typeof ensurePegawaiMasterColumns === 'function') {
      ensurePegawaiMasterColumns();
    }

    var seedList = (typeof SEED_PEGAWAI_POA_AWAK !== 'undefined' && Array.isArray(SEED_PEGAWAI_POA_AWAK))
      ? SEED_PEGAWAI_POA_AWAK : [];
    var seedById = {};
    for (var sIdx = 0; sIdx < seedList.length; sIdx++) {
      if (seedList[sIdx].pegawaiId) seedById[String(seedList[sIdx].pegawaiId)] = seedList[sIdx];
    }

    var existingIdSet = {};
    var existingNipSet = {};
    var lastRow = pSheet.getLastRow();
    var lastCol = pSheet.getLastColumn();
    var headers = lastCol >= 1 ? pSheet.getRange(1, 1, 1, lastCol).getValues()[0] : [];

    if (lastRow >= 2 && lastCol >= 1) {
      var col = {};
      for (var h = 0; h < headers.length; h++) {
        col[String(headers[h])] = h;
      }

      var vals = pSheet.getRange(2, 1, lastRow - 1, lastCol).getValues();
      var dirty = false;

      for (var r = 0; r < vals.length; r++) {
        var row = vals[r];
        var pId = col.PegawaiID >= 0 ? String(row[col.PegawaiID] || '').trim() : '';

        // 1. Perbaiki Nama <-> NIP yang tertukar (mis. PEG-0163, PEG-0164)
        if (col.Nama >= 0 && col.NIP >= 0) {
          var rawNmPre = String(row[col.Nama] || '').trim();
          var rawNpPre = String(row[col.NIP] || '').trim();
          if (/^\d{10,}$/.test(rawNmPre) && rawNpPre && !/^\d+$/.test(rawNpPre)) {
            row[col.NIP] = rawNmPre;
            row[col.Nama] = rawNpPre;
            dirty = true;
          }
        }

        // 2. Perbaiki NIP 18 digit yang tergeser ke JabatanLengkap (mis. PEG-0460..0469)
        if (col.JabatanLengkap >= 0) {
          var rawJab = String(row[col.JabatanLengkap] || '').trim();
          if (/^\d{18}$/.test(rawJab)) {
            if (col.NIP >= 0 && (!String(row[col.NIP] || '').replace(/[^0-9]/g, '') || pId === 'PEG-0465')) {
              row[col.NIP] = rawJab;
            }
            row[col.JabatanLengkap] = 'Pengelola Layanan Operasional';
            dirty = true;
          }
        }

        if (col.Nama >= 0) {
          var rawNm = String(row[col.Nama] || '');
          var cleanNm = typeof sanitizeNamaPersonel === 'function' ? sanitizeNamaPersonel(rawNm) : rawNm.toUpperCase().trim();
          if (cleanNm && cleanNm !== rawNm) {
            row[col.Nama] = cleanNm;
            dirty = true;
          }
        }

        var curSt = col.StatusKepegawaian >= 0 ? String(row[col.StatusKepegawaian] || '').toUpperCase().trim() : '';
        if (col.StatusKepegawaian >= 0) {
          if (curSt === 'PPPK_FUNGSIONAL' || curSt === 'PPPK_PELAKSANA') {
            row[col.StatusKepegawaian] = 'P3K';
            curSt = 'P3K';
            dirty = true;
          } else if (curSt === 'PPPK_PARUH_WAKTU') {
            row[col.StatusKepegawaian] = 'P3K_PARUH_WAKTU';
            curSt = 'P3K_PARUH_WAKTU';
            dirty = true;
          }
        }

        if (col.NIP >= 0) {
          var nipRaw = String(row[col.NIP] || '').trim();
          if (nipRaw === '-' || ((curSt === 'PJLP' || curSt === 'MAGANG') && nipRaw !== '')) {
            row[col.NIP] = '';
            dirty = true;
          }
        }

        // 3. Rekonsiliasi terhadap seed SKP terbaru
        if (pId && _PATRA_DUPLICATE_SEED_IDS[pId]) {
          if (col.StatusAktif >= 0 && String(row[col.StatusAktif] || '').toUpperCase().trim() !== 'NON_AKTIF') {
            row[col.StatusAktif] = 'NON_AKTIF';
            dirty = true;
          }
        } else if (pId && seedById[pId]) {
          var seed = seedById[pId];
          var seedNip = String(seed.nip || '').trim() === '-' ? '' : String(seed.nip || '').trim();
          var curNipClean = col.NIP >= 0 ? String(row[col.NIP] || '').replace(/[^0-9]/g, '') : '';
          if (col.NIP >= 0 && /^\d{18}$/.test(seedNip) && (!curNipClean || pId === 'PEG-0465')) {
            if (String(row[col.NIP] || '').trim() !== seedNip) {
              row[col.NIP] = seedNip;
              dirty = true;
            }
          }
          var cleanSeedNama = typeof sanitizeNamaPersonel === 'function' ? sanitizeNamaPersonel(seed.nama) : String(seed.nama || '').toUpperCase().trim();
          var seedStatus = seed.statusKepegawaian || (/^\d{12}21\d{4}$/.test(seedNip || curNipClean) ? 'P3K' : 'PNS');
          var syncFields = [
            ['Nama', cleanSeedNama],
            ['UnitKerja', seed.unit],
            ['LingkupData', seed.lingkup],
            ['KelompokJabatan', seed.kelompokJabatan],
            ['JabatanLengkap', seed.jabatanLengkap],
            ['TingkatKelas', seed.tingkatKelas],
            ['KategoriRumpun', seed.rumpun],
            ['StatusKepegawaian', seedStatus]
          ];
          var unitChanged = false;
          for (var sf = 0; sf < syncFields.length; sf++) {
            var fKey = syncFields[sf][0];
            var fVal = syncFields[sf][1];
            var fIdx = col[fKey];
            if (fIdx >= 0 && fVal !== undefined && fVal !== '' && String(row[fIdx] || '') !== String(fVal)) {
              row[fIdx] = fVal;
              if (fKey === 'UnitKerja') unitChanged = true;
              dirty = true;
            }
          }
          if (col.KapalPenempatan >= 0 && seed.kapalPenempatan && !String(row[col.KapalPenempatan] || '').trim()) {
            row[col.KapalPenempatan] = seed.kapalPenempatan;
            dirty = true;
          }
          if (col.StatusPenempatan >= 0 && (unitChanged || !String(row[col.StatusPenempatan] || '').trim())) {
            var newStPen = _inferStatusPenempatanPatra(col.UnitKerja >= 0 ? row[col.UnitKerja] : '', '');
            if (String(row[col.StatusPenempatan] || '').trim() !== newStPen) {
              row[col.StatusPenempatan] = newStPen;
              dirty = true;
            }
          }
        }

        if (col.StatusPenempatan >= 0 && !String(row[col.StatusPenempatan] || '').trim()) {
          row[col.StatusPenempatan] = _inferStatusPenempatanPatra(col.UnitKerja >= 0 ? row[col.UnitKerja] : '', '');
          dirty = true;
        }
        if (col.SumberSinkronisasi >= 0 && !String(row[col.SumberSinkronisasi] || '').trim()) {
          row[col.SumberSinkronisasi] = 'MANUAL_TU';
          dirty = true;
        }
        if (col.StatusKelengkapanTU >= 0 && !String(row[col.StatusKelengkapanTU] || '').trim()) {
          row[col.StatusKelengkapanTU] = 'LENGKAP';
          dirty = true;
        }
        if (col.KategoriRumpun >= 0 && col.KelompokJabatan >= 0 && String(row[col.KelompokJabatan] || '').toLowerCase().indexOf('juru masak') !== -1) {
          if (String(row[col.KategoriRumpun] || '').toUpperCase() !== 'PENUNJANG') {
            row[col.KategoriRumpun] = 'PENUNJANG';
            dirty = true;
          }
        }

        if (pId) existingIdSet[pId] = true;
        var finalNip = col.NIP >= 0 ? String(row[col.NIP] || '').replace(/[^0-9]/g, '') : '';
        if (/^\d{18}$/.test(finalNip)) existingNipSet[finalNip] = true;
      }

      if (dirty) {
        pSheet.getRange(2, 1, lastRow - 1, lastCol).setValues(vals);
      }

      // 4. Append personel baru dari SEED_PEGAWAI_POA_AWAK yang belum ada di sheet
      if (seedList.length > 0 && lastCol >= 1) {
        var nowAppendStr = new Date().toISOString();
        var toAppend = [];
        for (var a = 0; a < seedList.length; a++) {
          var peg = seedList[a];
          var sPid = String(peg.pegawaiId || '').trim();
          var sNipClean = String(peg.nip || '').replace(/[^0-9]/g, '');
          if ((sPid && existingIdSet[sPid]) || (/^\d{18}$/.test(sNipClean) && existingNipSet[sNipClean])) continue;
          var obj = _buildPatraSeedRowObj(peg, nowAppendStr);
          toAppend.push(headers.map(function (hdr) {
            return obj[hdr] !== undefined ? obj[hdr] : '';
          }));
        }
        if (toAppend.length > 0) {
          pSheet.getRange(lastRow + 1, 1, toAppend.length, lastCol).setValues(toAppend);
        }
      }
    }

    if (typeof applyFormalSheetFormatting === 'function') {
      applyFormalSheetFormatting(pSheet, SHEET_TU.PEGAWAI_MASTER);
    }
    if (props) props.setProperty('PATRA_MASTER_PEGAWAI_CANON_V2_SKP', 'DONE');
  } catch (eHeal) {
    Logger.log('[_healMasterPegawaiNamaAndSchemaOnce] Notice: ' + eHeal.message);
  }
}

function tataUsaha_getKompetensi(token, filter) {
  try {
    var session = _tuRequireSession(token);
    _tuAssertRead(session);

    // Pastikan data awal ter-seed jika sheet masih kosong
    if (typeof ensurePegawaiPelatihanSeeded === 'function') {
      try { ensurePegawaiPelatihanSeeded(); } catch (eSeed) {
        Logger.log('[tataUsaha_getKompetensi] seed notice: ' + eSeed.message);
      }
    }

    var pSheet = openTuSheet(SHEET_TU.PEGAWAI_MASTER);
    _healMasterPegawaiNamaAndSchemaOnce(pSheet);

    var sSheet = openTuSheet(SHEET_TU.STANDAR_PELATIHAN);
    var tSheet = openTuSheet(SHEET_TU.PELATIHAN_PEGAWAI);

    var pRows = sheetToObjects(pSheet);
    var sRows = sheetToObjects(sSheet);
    var tRows = sheetToObjects(tSheet);

    // 1. Petakan standar pelatihan per KelompokJabatan
    var standarByGroup = {};
    for (var s = 0; s < sRows.length; s++) {
      var itm = sRows[s];
      var grp = String(itm['KelompokJabatan'] || '').trim();
      if (!grp) continue;
      if (!standarByGroup[grp]) standarByGroup[grp] = [];
      standarByGroup[grp].push({
        kode: String(itm['KodePelatihan'] || ''),
        kelompok: grp,
        tingkat: String(itm['TingkatKelas'] || 'ALL'),
        kategori: String(itm['Kategori'] || 'TEKNIS'),
        nama: String(itm['NamaPelatihan'] || ''),
        wajib: String(itm['Wajib']).toLowerCase() === 'true' || itm['Wajib'] === true,
        urutan: _num(itm['Urutan']) || (standarByGroup[grp].length + 1)
      });
    }

    for (var g in standarByGroup) {
      standarByGroup[g].sort(function (a, b) { return a.urutan - b.urutan; });
    }

    // 2. Petakan riwayat pelatihan per PegawaiID
    var certByPegawai = {};
    var totalEvidenceFiles = 0;
    for (var t = 0; t < tRows.length; t++) {
      var cert = tRows[t];
      var pid = String(cert['PegawaiID'] || '').trim();
      var kode = String(cert['KodePelatihan'] || '').trim();
      if (!pid || !kode) continue;
      if (!certByPegawai[pid]) certByPegawai[pid] = {};

      var hasFile = !!(cert['FileEvidenceURL'] || cert['FileEvidenceID']);
      if (hasFile) totalEvidenceFiles++;

      certByPegawai[pid][kode] = {
        recordId: String(cert['RecordID'] || ''),
        kode: kode,
        nama: String(cert['NamaPelatihan'] || ''),
        status: String(cert['StatusKelulusan'] || 'BELUM'),
        nomorSertifikat: String(cert['NomorSertifikat'] || ''),
        tahun: _num(cert['TahunPelatihan']) || null,
        berlakuSampai: cert['BerlakuSampai'] ? String(cert['BerlakuSampai']).substring(0, 10) : '',
        fileEvidenceId: String(cert['FileEvidenceID'] || ''),
        fileEvidenceUrl: String(cert['FileEvidenceURL'] || ''),
        updatedAt: cert['UpdatedAt'] ? new Date(cert['UpdatedAt']).toISOString() : null,
        updatedBy: String(cert['UpdatedBy'] || '')
      };
    }

    // 3. Bangun daftar pegawai, deteksi disparitas NAKHODA, dan hitung metrik server-side
    var fSearch = filter && filter.search ? String(filter.search).toLowerCase().trim() : '';
    var fRumpun = filter && filter.rumpun ? String(filter.rumpun).trim() : '';
    var fGroup = filter && filter.kelompokJabatan ? String(filter.kelompokJabatan).trim() : '';
    var fUnit = filter && filter.unitKerja ? String(filter.unitKerja).trim() : '';
    var fLingkup = filter && filter.lingkup ? String(filter.lingkup).trim() : '';
    var fPenempatan = filter && filter.statusPenempatan ? String(filter.statusPenempatan).toUpperCase().trim() : '';
    var fDisparitasOnly = !!(filter && filter.hanyaDisparitas);

    var pMode = filter && (filter.periodeMode || filter.mode) ? String(filter.periodeMode || filter.mode).toUpperCase().trim() : 'ALL';
    var hasPeriodeFilter = pMode !== '' && pMode !== 'ALL' && pMode !== 'MONTHLY' && (pMode === 'CUSTOM' || /^TW[1-4]$/.test(pMode) || /^SEM[12]$/.test(pMode));
    var periodeWin = (hasPeriodeFilter && typeof resolvePeriodeWindow === 'function')
      ? resolvePeriodeWindow({
          periodeMode: pMode,
          tahun: filter.tahun,
          startDate: filter.startDate,
          endDate: filter.endDate
        })
      : null;

    var pegawaiList = [];
    var disparitasList = [];
    var unitSet = {};
    var groupSet = {};
    var rumpunSet = {};

    var totalLulusGlobal = 0;
    var totalStandarGlobal = 0;
    var gapCounter = {};

    var countDitPoa = 0;
    var countAwakArmada = 0;
    var countAwakDek = 0;
    var countAwakMesin = 0;
    var countAwakPenunjang = 0;
    var todayStr = new Date().toISOString().slice(0, 10);

    for (var p = 0; p < pRows.length; p++) {
      var peg = pRows[p];
      var pid = String(peg['PegawaiID'] || '').trim();
      if (!pid) continue;

      var statusAktif = String(peg['StatusAktif'] || 'AKTIF').trim().toUpperCase();
      var statusPeg = String(peg['StatusKepegawaian'] || '').trim().toUpperCase();
      if (statusPeg === 'PPPK_FUNGSIONAL' || statusPeg === 'PPPK_PELAKSANA') statusPeg = 'P3K';
      if (statusPeg === 'PPPK_PARUH_WAKTU') statusPeg = 'P3K_PARUH_WAKTU';

      if (statusAktif === 'MAGANG' || statusAktif === 'PJLP' || statusAktif === 'P3K' || statusAktif === 'P3K_PARUH_WAKTU') {
        if (!statusPeg || statusPeg === 'PNS' || statusPeg === 'NON_ASN') {
          statusPeg = statusAktif;
        }
        statusAktif = 'AKTIF';
      }

      if (statusAktif === 'NON_AKTIF' && (!filter || !filter.includeNonAktif)) continue;

      var rawNama = String(peg['Nama'] || '').trim();
      var nama = typeof sanitizeNamaPersonel === 'function' ? sanitizeNamaPersonel(rawNama) : rawNama.toUpperCase();
      var rawNip = String(peg['NIP'] || '').trim();
      var nip = (statusPeg === 'PJLP' || statusPeg === 'MAGANG' || rawNip === '-') ? '' : rawNip;
      var unit = String(peg['UnitKerja'] || '').trim();
      var uLow = unit.toLowerCase();
      if (uLow === 'dit. poa' || uLow === 'dit poa' || uLow.indexOf('pengendalian operasi armada') !== -1 || (uLow.indexOf('poa') !== -1 && uLow.indexOf('armada') === -1 && uLow.indexOf('diperbantukan') === -1)) {
        unit = 'Dit. POA';
      }

      var grp = String(peg['KelompokJabatan'] || '').trim();
      var jabatan = String(peg['JabatanLengkap'] || '').trim();
      var tingkat = String(peg['TingkatKelas'] || 'NON_JENJANG').trim();
      var lingkup = String(peg['LingkupData'] || '').trim();
      if (!lingkup) {
        lingkup = (unit === 'Dit. POA') ? 'DIT_POA' : 'AWAK_KAPAL_ARMADA';
      }
      var cleanNipKomp = String(nip || '').replace(/[^0-9]/g, '');
      if (/^\d{12}21\d{4}$/.test(cleanNipKomp) && (!statusPeg || statusPeg === 'PNS' || statusPeg === 'NON_ASN')) {
        statusPeg = 'P3K';
      }
      if (!statusPeg) {
        statusPeg = (unit === 'Dit. POA') ? 'PNS' : (nip ? 'PNS' : 'PJLP');
      }
      var rumpun = _resolveKategoriRumpunPatra(statusPeg, grp || jabatan, lingkup, peg['KategoriRumpun']);

      var subJenis = String(peg['SubJenisSDM'] || '').trim();
      var noIdentitas = String(peg['NomorIdentitas'] || '').trim();
      var asalKampus = String(peg['InstitusiAsal'] || '').trim();
      var tglMulai = peg['TanggalMulai'] ? String(peg['TanggalMulai']).trim().substring(0, 10) : '';
      var tglSelesai = peg['TanggalSelesai'] ? String(peg['TanggalSelesai']).trim().substring(0, 10) : '';
      var mentor = String(peg['MentorPembimbing'] || '').trim();
      var catatan = String(peg['CatatanTambahan'] || '').trim();
      var docSkUrl = String(peg['DokumenSK_URL'] || '').trim();
      var docSkEvId = String(peg['DokumenSK_EvidenceID'] || '').trim();

      var statusPenempatan = _inferStatusPenempatanPatra(unit, peg['StatusPenempatan']);
      var kapalPenempatan = String(peg['KapalPenempatan'] || '').trim();
      var ukuranBaju = String(peg['UkuranBaju'] || '').trim().toUpperCase();
      var ukuranSepatu = String(peg['UkuranSepatu'] || '').trim();
      var sumberSinkronisasi = String(peg['SumberSinkronisasi'] || 'MANUAL_TU').trim().toUpperCase();
      var statusKelengkapanTU = String(peg['StatusKelengkapanTU'] || 'LENGKAP').trim().toUpperCase();
      var catatanDisparitas = String(peg['CatatanDisparitas'] || '').trim();

      var stdGroupKey = _normalizeStandarGroupPatra(grp);
      var isAwakPersonel = (rumpun === 'AWAK_DEK' || rumpun === 'AWAK_MESIN' || rumpun === 'PENUNJANG' || lingkup === 'AWAK_KAPAL_ARMADA');
      var isNonSkj = (statusPeg === 'MAGANG') || (statusPeg === 'PJLP' && !isAwakPersonel);

      var isExpired = tglSelesai && tglSelesai < todayStr;
      var statusDisplay = statusAktif;
      if (statusAktif === 'AKTIF' && statusPeg === 'MAGANG' && isExpired) {
        statusDisplay = 'SELESAI';
      }

      if (unit) unitSet[unit] = true;
      if (grp) groupSet[grp] = true;
      if (rumpun) rumpunSet[rumpun] = true;

      if (statusAktif === 'AKTIF') {
        if (isAwakPersonel) {
          countAwakArmada++;
          if (rumpun === 'AWAK_DEK') countAwakDek++;
          else if (rumpun === 'AWAK_MESIN') countAwakMesin++;
          else if (rumpun === 'PENUNJANG') countAwakPenunjang++;
        } else if (unit === 'Dit. POA') {
          countDitPoa++;
        }

        if (statusKelengkapanTU === 'DISPARITAS_NAKHODA') {
          disparitasList.push({
            pegawaiId: pid,
            nama: nama,
            kelompokJabatan: grp,
            tingkatKelas: tingkat,
            kapalPenempatan: kapalPenempatan,
            statusPenempatan: statusPenempatan,
            catatanDisparitas: catatanDisparitas || 'Data baru/diperbarui dari NAKHODA, perlu verifikasi Jabatan Lengkap TU.'
          });
        }
      }

      // Filter periode TW / Semester / Rentang Kalender
      if (periodeWin && (periodeWin.startDateStr || periodeWin.endDateStr)) {
        var winStart = periodeWin.startDateStr;
        var winEnd = periodeWin.endDateStr;
        if (tglMulai && winEnd && tglMulai > winEnd) continue;
        if (tglSelesai && winStart && tglSelesai < winStart) continue;
      }

      var standards = isNonSkj ? [] : (standarByGroup[stdGroupKey] || standarByGroup[grp] || []);
      var pCerts = certByPegawai[pid] || {};

      var totalStandar = standards.length;
      var totalLulus = 0;
      var totalEvidence = 0;

      if (!isNonSkj) {
        for (var sIdx = 0; sIdx < standards.length; sIdx++) {
          var st = standards[sIdx];
          var cData = pCerts[st.kode];
          var isLulus = cData && (cData.status === 'SUDAH_LULUS' || cData.status === 'LULUS');
          if (isLulus) {
            totalLulus++;
            if (cData.fileEvidenceUrl || cData.fileEvidenceId) totalEvidence++;
          }

          if (!gapCounter[st.kode]) {
            gapCounter[st.kode] = {
              kode: st.kode,
              nama: st.nama,
              kelompok: stdGroupKey || grp,
              kategori: st.kategori,
              wajib: st.wajib,
              gapCount: 0,
              lulusCount: 0,
              targetCount: 0
            };
          }
          gapCounter[st.kode].targetCount++;
          if (isLulus) gapCounter[st.kode].lulusCount++;
          else gapCounter[st.kode].gapCount++;
        }

        totalStandarGlobal += totalStandar;
        totalLulusGlobal += totalLulus;
      }

      var pctKompetensi = totalStandar > 0 ? Math.round((totalLulus / totalStandar) * 100) : (isNonSkj ? null : 0);
      var statusGap = isNonSkj ? 'NON_SKJ' : (pctKompetensi === 100 ? 'LENGKAP' : (pctKompetensi > 0 ? 'PARSIAL' : 'BELUM'));

      var pass = true;
      if (fSearch) {
        var haystack = (nama + ' ' + nip + ' ' + jabatan + ' ' + unit + ' ' + grp + ' ' + kapalPenempatan + ' ' + asalKampus + ' ' + subJenis).toLowerCase();
        if (haystack.indexOf(fSearch) === -1) pass = false;
      }
      if (pass && fRumpun && rumpun !== fRumpun) pass = false;
      if (pass && fGroup && grp !== fGroup) pass = false;
      if (pass && fUnit && unit !== fUnit) pass = false;
      if (pass && fLingkup && lingkup !== fLingkup) pass = false;
      if (pass && fPenempatan && statusPenempatan !== fPenempatan) pass = false;
      if (pass && fDisparitasOnly && statusKelengkapanTU !== 'DISPARITAS_NAKHODA') pass = false;

      if (pass) {
        pegawaiList.push({
          pegawaiId: pid,
          nip: nip,
          nama: nama,
          unitKerja: unit,
          lingkupData: lingkup,
          kelompokJabatan: grp,
          jabatanLengkap: jabatan || grp,
          tingkatKelas: tingkat,
          rumpun: rumpun,
          statusKepegawaian: statusPeg,
          statusAktif: statusAktif,
          statusDisplay: statusDisplay,
          subJenisSDM: subJenis,
          nomorIdentitas: noIdentitas,
          institusiAsal: asalKampus,
          tanggalMulai: tglMulai,
          tanggalSelesai: tglSelesai,
          mentorPembimbing: mentor,
          catatanTambahan: catatan,
          isExpired: isExpired,
          isNonSkj: isNonSkj,
          dokumenSkUrl: docSkUrl,
          dokumenSkEvidenceId: docSkEvId,
          statusPenempatan: statusPenempatan,
          kapalPenempatan: kapalPenempatan,
          ukuranBaju: ukuranBaju,
          ukuranSepatu: ukuranSepatu,
          sumberSinkronisasi: sumberSinkronisasi,
          statusKelengkapanTU: statusKelengkapanTU,
          catatanDisparitas: catatanDisparitas,
          totalStandar: totalStandar,
          totalLulus: totalLulus,
          totalEvidence: totalEvidence,
          pctKompetensi: pctKompetensi,
          statusGap: statusGap,
          certifications: pCerts
        });
      }
    }

    pegawaiList.sort(function (a, b) {
      if (a.statusKelengkapanTU !== b.statusKelengkapanTU) {
        return a.statusKelengkapanTU === 'DISPARITAS_NAKHODA' ? -1 : 1;
      }
      if (a.lingkupData !== b.lingkupData) {
        return a.lingkupData === 'DIT_POA' ? -1 : 1;
      }
      return a.nama.localeCompare(b.nama);
    });

    var topGaps = [];
    for (var k in gapCounter) {
      if (gapCounter.hasOwnProperty(k)) {
        var gItem = gapCounter[k];
        if (gItem.targetCount > 0) {
          gItem.pctGap = Math.round((gItem.gapCount / gItem.targetCount) * 100);
          topGaps.push(gItem);
        }
      }
    }
    topGaps.sort(function (a, b) {
      if (a.wajib !== b.wajib) return a.wajib ? -1 : 1;
      return b.gapCount - a.gapCount;
    });

    var avgPct = totalStandarGlobal > 0 ? Math.round((totalLulusGlobal / totalStandarGlobal) * 1000) / 10 : 0;

    return {
      success: true,
      data: {
        pegawaiList: pegawaiList,
        standarByGroup: standarByGroup,
        disparitasCount: disparitasList.length,
        disparitasList: disparitasList,
        periodeLabel: periodeWin ? periodeWin.label : 'Semua Periode',
        kpi: {
          totalPersonel: pRows.length,
          totalDitPoa: countDitPoa,
          totalAwakArmada: countAwakArmada,
          totalAwakDek: countAwakDek,
          totalAwakMesin: countAwakMesin,
          totalAwakPenunjang: countAwakPenunjang,
          avgKompetensiPct: avgPct,
          totalEvidenceFiles: totalEvidenceFiles,
          totalTrainingNeeds: topGaps.length,
          disparitasCount: disparitasList.length
        },
        topTrainingGaps: topGaps.slice(0, 10),
        filters: {
          units: Object.keys(unitSet).sort(),
          kelompokJabatanList: Object.keys(groupSet).sort(),
          rumpunList: Object.keys(rumpunSet).sort()
        }
      }
    };
  } catch (e) {
    Logger.log('[tataUsaha_getKompetensi] ' + e.message);
    return { success: false, error: e.message };
  }
}

/**
 * Menyimpan atau memperbarui data sertifikat pelatihan pegawai beserta file bukti (Evidence).
 *
 * @param {string} token
 * @param {{
 *   pegawaiId: string,
 *   kodePelatihan: string,
 *   namaPelatihan?: string,
 *   statusKelulusan: string,
 *   nomorSertifikat?: string,
 *   tahunPelatihan?: number,
 *   berlakuSampai?: string,
 *   fileBase64?: string,
 *   fileName?: string,
 *   mimeType?: string
 * }} params
 */
function tataUsaha_saveSertifikat(token, params) {
  try {
    var session = _tuRequireSession(token);
    _tuAssertSubmit(session);

    if (!params || !params.pegawaiId) throw new Error('ID Pegawai wajib diisi.');
    if (!params.kodePelatihan) throw new Error('Kode Pelatihan wajib diisi.');

    var lock = LockService.getScriptLock();
    lock.waitLock(20000);

    try {
      var pSheet = openTuSheet(SHEET_TU.PEGAWAI_MASTER);
      var pFound = findRowById(pSheet, params.pegawaiId);
      if (!pFound) throw new Error('Pegawai dengan ID ' + params.pegawaiId + ' tidak ditemukan.');
      var peg = pFound.obj;

      var tSheet = openTuSheet(SHEET_TU.PELATIHAN_PEGAWAI);
      var tRows = sheetToObjects(tSheet);

      var existingIdx = -1;
      var existingRow = null;
      for (var i = 0; i < tRows.length; i++) {
        if (String(tRows[i]['PegawaiID']) === String(params.pegawaiId) &&
            String(tRows[i]['KodePelatihan']) === String(params.kodePelatihan)) {
          existingIdx = i + 2; // header is row 1
          existingRow = tRows[i];
          break;
        }
      }

      var recordId = existingRow ? String(existingRow['RecordID']) : ('CERT-' + Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyyMMdd-HHmmss') + '-' + Math.floor(100 + Math.random() * 900));

      var evidenceId = existingRow ? String(existingRow['FileEvidenceID'] || '') : '';
      var evidenceUrl = existingRow ? String(existingRow['FileEvidenceURL'] || '') : '';

      // Upload file jika ada
      if (params.fileBase64 && params.fileName) {
        var uploadRes = evidence_upload(token, {
          refSheet: SHEET_TU.PELATIHAN_PEGAWAI,
          refRowId: recordId,
          fileName: params.fileName,
          mimeType: params.mimeType || 'application/pdf',
          dataBase64: params.fileBase64
        });
        if (!uploadRes.success) throw new Error('Gagal mengunggah sertifikat: ' + uploadRes.error);
        evidenceId = uploadRes.driveFileId;
        evidenceUrl = uploadRes.url || uploadRes.viewUrl;
      }

      var status = String(params.statusKelulusan || 'SUDAH_LULUS').toUpperCase();
      var noSert = String(params.nomorSertifikat || '').trim();
      var currentYr = new Date().getFullYear();
      var tahun = params.tahunPelatihan ? Math.round(_num(params.tahunPelatihan)) : currentYr;
      if (tahun < 1980 || tahun > currentYr + 1) {
        throw new Error('Tahun pelatihan harus berada pada rentang wajar (1980 s/d ' + (currentYr + 1) + ').');
      }
      var expDate = String(params.berlakuSampai || '').trim();
      if (expDate && parseInt(expDate.substring(0, 4), 10) < tahun) {
        throw new Error('Tanggal berlaku sertifikat tidak boleh lebih awal dari tahun pelatihan.');
      }
      var namaPel = String(params.namaPelatihan || '').trim();
      var nowStr = new Date().toISOString();

      if (existingIdx !== -1) {
        // Update existing row
        var headers = tSheet.getRange(1, 1, 1, tSheet.getLastColumn()).getValues()[0];
        var colStatus = headers.indexOf('StatusKelulusan') + 1;
        var colNo = headers.indexOf('NomorSertifikat') + 1;
        var colThn = headers.indexOf('TahunPelatihan') + 1;
        var colExp = headers.indexOf('BerlakuSampai') + 1;
        var colEvId = headers.indexOf('FileEvidenceID') + 1;
        var colEvUrl = headers.indexOf('FileEvidenceURL') + 1;
        var colUpAt = headers.indexOf('UpdatedAt') + 1;
        var colUpBy = headers.indexOf('UpdatedBy') + 1;

        if (colStatus > 0) tSheet.getRange(existingIdx, colStatus).setValue(status);
        if (colNo > 0 && noSert) tSheet.getRange(existingIdx, colNo).setValue(noSert);
        if (colThn > 0 && tahun) tSheet.getRange(existingIdx, colThn).setValue(tahun);
        if (colExp > 0) tSheet.getRange(existingIdx, colExp).setValue(expDate);
        if (colEvId > 0 && evidenceId) tSheet.getRange(existingIdx, colEvId).setValue(evidenceId);
        if (colEvUrl > 0 && evidenceUrl) tSheet.getRange(existingIdx, colEvUrl).setValue(evidenceUrl);
        if (colUpAt > 0) tSheet.getRange(existingIdx, colUpAt).setValue(nowStr);
        if (colUpBy > 0) tSheet.getRange(existingIdx, colUpBy).setValue(session.userId);
      } else {
        // Insert new row
        tSheet.appendRow([
          recordId,
          params.pegawaiId,
          peg['NIP'] || '-',
          params.kodePelatihan,
          namaPel,
          status,
          noSert,
          tahun,
          expDate,
          evidenceId,
          evidenceUrl,
          nowStr,
          session.userId
        ]);
      }

      if (typeof applyFormalSheetFormatting === 'function') {
        applyFormalSheetFormatting(tSheet, SHEET_TU.PELATIHAN_PEGAWAI);
      }

      logAudit(session.userId, 'SAVE_SERTIFIKAT', 'TX_TU_Pelatihan_Pegawai', recordId, {
        pegawaiId: params.pegawaiId,
        kodePelatihan: params.kodePelatihan,
        status: status,
        hasEvidence: !!evidenceUrl
      });

      return {
        success: true,
        message: 'Data sertifikat berhasil disimpan.',
        recordId: recordId,
        fileUrl: evidenceUrl
      };
    } finally {
      lock.releaseLock();
    }
  } catch (e) {
    Logger.log('[tataUsaha_saveSertifikat] ' + e.message);
    return { success: false, error: e.message };
  }
}

/**
 * Validasi & normalisasi payload profil Master Pegawai POA (dapat diuji unit-test).
 * - Nama wajib & dinormalisasi menjadi HURUF BESAR (A-Z + spasi)
 * - NIP wajib 18 digit angka untuk PNS, P3K, dan P3K_PARUH_WAKTU; tidak wajib/dikosongkan untuk PJLP & MAGANG
 * - NIK (NomorIdentitas) dan SK Penempatan bersifat opsional (diisi bila ada)
 * - PJLP & P3K_PARUH_WAKTU awak kapal tetap dapat menyimpan KelompokJabatan kapal (Juru Masak, Juru Minyak, dll.)
 */
function validatePegawaiMasterPayload(params) {
  if (!params || !params.nama) throw new Error('Nama pegawai wajib diisi.');
  if (!params.unitKerja) throw new Error('Unit kerja wajib diisi.');

  var cleanNama = typeof sanitizeNamaPersonel === 'function'
    ? sanitizeNamaPersonel(String(params.nama))
    : String(params.nama).toUpperCase().replace(/[^A-Z\s]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleanNama) {
    throw new Error('Nama pegawai wajib menggunakan huruf A-Z tanpa simbol/angka saja.');
  }

  var stPeg = String(params.statusKepegawaian || 'PNS').toUpperCase().trim();
  if (stPeg === 'PPPK_FUNGSIONAL' || stPeg === 'PPPK_PELAKSANA') stPeg = 'P3K';
  if (stPeg === 'PPPK_PARUH_WAKTU') stPeg = 'P3K_PARUH_WAKTU';

  var rawNip = String(params.nip || '').replace(/[^0-9]/g, '');
  var requiresNip = (stPeg === 'PNS' || stPeg === 'P3K' || stPeg === 'P3K_PARUH_WAKTU');
  if (requiresNip) {
    if (!/^\d{18}$/.test(rawNip)) {
      throw new Error('NIP wajib terdiri dari tepat 18 digit angka untuk personel PNS, P3K, dan P3K Paruh Waktu.');
    }
  } else {
    rawNip = '';
  }

  var nikVal = String(params.nomorIdentitas || params.noIdentitas || '').trim();
  if (nikVal && !/^[A-Za-z0-9\-\s]{4,30}$/.test(nikVal)) {
    throw new Error('Format Nomor Identitas (NIK/NIM/NRP) tidak valid.');
  }

  var tglMulai = String(params.tanggalMulai || params.tglMulaiKontrak || '').trim().substring(0, 10);
  var tglSelesai = String(params.tanggalSelesai || params.tglSelesaiKontrak || '').trim().substring(0, 10);
  if (tglMulai && tglSelesai && tglSelesai < tglMulai) {
    throw new Error('Tanggal selesai masa kerja/magang tidak boleh lebih awal dari tanggal mulai.');
  }

  var cleanUnit = String(params.unitKerja || '').trim();
  var uLow = cleanUnit.toLowerCase();
  if (uLow === 'dit. poa' || uLow === 'dit poa' || uLow.indexOf('pengendalian operasi armada') !== -1 ||
      (uLow.indexOf('poa') !== -1 && uLow.indexOf('armada') === -1 && uLow.indexOf('diperbantukan') === -1)) {
    cleanUnit = 'Dit. POA';
  }

  var lingkup = String(params.lingkupData || '').toUpperCase().trim();
  if (!lingkup) {
    lingkup = cleanUnit === 'Dit. POA' ? 'DIT_POA' : 'AWAK_KAPAL_ARMADA';
  }

  var kelompok = String(params.kelompokJabatan || '').trim();
  if (stPeg === 'MAGANG') {
    kelompok = 'Non-Kompetensi';
  } else if (!kelompok) {
    if (stPeg === 'PJLP') {
      kelompok = (lingkup === 'AWAK_KAPAL_ARMADA') ? 'Juru Masak' : 'PJLP';
    } else {
      throw new Error('Kelompok jabatan wajib dipilih.');
    }
  }

  var statusPenempatan = _inferStatusPenempatanPatra(cleanUnit, params.statusPenempatan);
  var rumpun = _resolveKategoriRumpunPatra(stPeg, kelompok, lingkup, params.rumpun);
  if (rumpun === 'AWAK_DEK' || rumpun === 'AWAK_MESIN' || rumpun === 'PENUNJANG') {
    lingkup = 'AWAK_KAPAL_ARMADA';
  }

  var tingkatKelas = String(params.tingkatKelas || 'NON_KELAS').trim() || 'NON_KELAS';
  var jabatanLengkap = String(params.jabatanLengkap || '').trim();
  if (!jabatanLengkap) {
    if (stPeg === 'MAGANG') {
      jabatanLengkap = 'Peserta ' + (params.subJenisSDM || 'Magang');
    } else if (lingkup === 'AWAK_KAPAL_ARMADA' && tingkatKelas && tingkatKelas !== 'NON_KELAS' && tingkatKelas !== 'NON_JENJANG') {
      jabatanLengkap = kelompok + ' ' + tingkatKelas.replace(/_/g, ' ');
    } else {
      jabatanLengkap = kelompok;
    }
  }

  return {
    nama: cleanNama,
    nip: rawNip,
    statusKepegawaian: stPeg,
    unitKerja: cleanUnit,
    lingkupData: lingkup,
    kelompokJabatan: kelompok,
    jabatanLengkap: jabatanLengkap,
    tingkatKelas: tingkatKelas,
    rumpun: rumpun,
    statusPenempatan: statusPenempatan,
    kapalPenempatan: String(params.kapalPenempatan || '').trim(),
    ukuranBaju: String(params.ukuranBaju || '').trim().toUpperCase(),
    ukuranSepatu: String(params.ukuranSepatu || '').trim(),
    subJenisSDM: String(params.subJenisSDM || '').trim(),
    nomorIdentitas: nikVal,
    institusiAsal: String(params.institusiAsal || '').trim(),
    tanggalMulai: tglMulai,
    tanggalSelesai: tglSelesai,
    mentorPembimbing: String(params.mentorPembimbing || '').trim(),
    catatanTambahan: String(params.catatanTambahan || '').trim()
  };
}

/**
 * Menambah personel baru atau memperbarui profil pegawai yang sudah ada,
 * sekaligus menuntaskan status DISPARITAS_NAKHODA -> LENGKAP ketika dilengkapi oleh Subbag TU.
 */
function tataUsaha_savePegawaiMaster(token, params) {
  try {
    var session = _tuRequireSession(token);
    _tuAssertSubmit(session);

    var v = validatePegawaiMasterPayload(params);

    var lock = LockService.getScriptLock();
    lock.waitLock(20000);

    try {
      ensurePegawaiMasterColumns();
      var sheet = openTuSheet(SHEET_TU.PEGAWAI_MASTER);
      var rows = sheetToObjects(sheet);
      var nowIso = Utilities.formatDate(new Date(), 'GMT+7', 'yyyy-MM-dd HH:mm:ss');

      var isEdit = !!(params.pegawaiId && String(params.pegawaiId).trim());
      var targetIdx = -1;
      var existingRow = null;

      if (isEdit) {
        for (var i = 0; i < rows.length; i++) {
          if (String(rows[i]['PegawaiID']) === String(params.pegawaiId)) {
            targetIdx = i + 2;
            existingRow = rows[i];
            break;
          }
        }
        if (targetIdx === -1) throw new Error('Pegawai dengan ID ' + params.pegawaiId + ' tidak ditemukan.');
      }

      var pid = isEdit ? String(params.pegawaiId).trim() : ('PEG-' + ('0000' + (rows.length + 1)).slice(-4));

      // Proses upload berkas dokumen SK Penempatan / Surat Tugas (Opsional)
      var docUrl = String(params.dokumenSkUrl || (existingRow ? existingRow['DokumenSK_URL'] : '') || '');
      var docEvId = String(params.dokumenSkEvidenceId || (existingRow ? existingRow['DokumenSK_EvidenceID'] : '') || '');
      if (params.docFile && params.docFile.base64) {
        try {
          var evRes = evidence_upload(token, {
            refSheet: SHEET_TU.PEGAWAI_MASTER,
            refRowId: pid,
            fileName: params.docFile.fileName || ('Dokumen_' + pid + '.pdf'),
            mimeType: params.docFile.mimeType || 'application/pdf',
            dataBase64: params.docFile.base64
          });
          if (evRes && evRes.success && evRes.data) {
            docEvId = evRes.data.evidenceId;
            docUrl = 'https://drive.google.com/file/d/' + evRes.data.driveFileId + '/view';
          }
        } catch (eEv) {
          Logger.log('[tataUsaha_savePegawaiMaster] evidence err: ' + eEv.message);
        }
      }

      var dataPayload = {
        'PegawaiID': pid,
        'NIP': v.nip,
        'Nama': v.nama,
        'UnitKerja': v.unitKerja,
        'LingkupData': v.lingkupData,
        'KelompokJabatan': v.kelompokJabatan,
        'JabatanLengkap': v.jabatanLengkap,
        'TingkatKelas': v.tingkatKelas,
        'KategoriRumpun': v.rumpun,
        'StatusKepegawaian': v.statusKepegawaian,
        'StatusAktif': params.statusAktif || 'AKTIF',
        'SubJenisSDM': v.subJenisSDM,
        'NomorIdentitas': v.nomorIdentitas,
        'InstitusiAsal': v.institusiAsal,
        'TanggalMulai': v.tanggalMulai,
        'TanggalSelesai': v.tanggalSelesai,
        'MentorPembimbing': v.mentorPembimbing,
        'CatatanTambahan': v.catatanTambahan,
        'DokumenSK_URL': docUrl,
        'DokumenSK_EvidenceID': docEvId,
        'StatusPenempatan': v.statusPenempatan,
        'KapalPenempatan': v.kapalPenempatan,
        'UkuranBaju': v.ukuranBaju,
        'UkuranSepatu': v.ukuranSepatu,
        'SumberSinkronisasi': existingRow && existingRow['SumberSinkronisasi'] ? String(existingRow['SumberSinkronisasi']) : 'MANUAL_TU',
        'StatusKelengkapanTU': 'LENGKAP',
        'CatatanDisparitas': '',
        'UpdatedAt': nowIso,
        'UpdatedBy': session.userId
      };

      if (isEdit) {
        updateRowCells(sheet, targetIdx, dataPayload);
      } else {
        appendRowData(sheet, dataPayload);
      }

      if (typeof applyFormalSheetFormatting === 'function') {
        applyFormalSheetFormatting(sheet, SHEET_TU.PEGAWAI_MASTER);
      }

      logAudit(session.userId, isEdit ? 'UPDATE_PEGAWAI' : 'ADD_PEGAWAI', 'Master_Pegawai_POA', pid, {
        nama: v.nama,
        unit: v.unitKerja,
        status: v.statusKepegawaian,
        jabatan: v.kelompokJabatan,
        disparitasResolved: existingRow ? String(existingRow['StatusKelengkapanTU'] || '') === 'DISPARITAS_NAKHODA' : false
      });

      return {
        success: true,
        message: 'Profil personel ' + v.nama + ' berhasil ' + (isEdit ? 'diperbarui & status disparitas diselesaikan.' : 'didaftarkan.'),
        pegawaiId: pid
      };
    } finally {
      lock.releaseLock();
    }
  } catch (e) {
    Logger.log('[tataUsaha_savePegawaiMaster] Error: ' + e.message);
    return { success: false, error: 'Gagal menyimpan profil personel: ' + e.message };
  }
}

/**
 * tataUsaha_deletePegawaiMaster
 * Soft delete personel Master Pegawai POA (StatusAktif: NON_AKTIF).
 */
function tataUsaha_deletePegawaiMaster(token, pegawaiId) {
  try {
    var session = _tuRequireSession(token);
    _tuAssertWrite(session);

    if (!pegawaiId) {
      return { success: false, error: 'ID Personel tidak valid.' };
    }

    var lock = LockService.getScriptLock();
    lock.waitLock(10000);

    try {
      var sheet = openTuSheet(SHEET_TU.PEGAWAI_MASTER);
      var rows = sheetToObjects(sheet);
      var targetIdx = -1;
      var currentPeg = null;

      for (var i = 0; i < rows.length; i++) {
        if (String(rows[i]['PegawaiID'] || '').trim() === String(pegawaiId).trim()) {
          targetIdx = i + 2;
          currentPeg = rows[i];
          break;
        }
      }

      if (targetIdx === -1) {
        return { success: false, error: 'Data personel tidak ditemukan.' };
      }

      var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
      var nowStr = new Date().toISOString();

      if (headers.indexOf('StatusAktif') !== -1) {
        sheet.getRange(targetIdx, headers.indexOf('StatusAktif') + 1).setValue('NON_AKTIF');
      }
      if (headers.indexOf('UpdatedAt') !== -1) {
        sheet.getRange(targetIdx, headers.indexOf('UpdatedAt') + 1).setValue(nowStr);
      }
      if (headers.indexOf('UpdatedBy') !== -1) {
        sheet.getRange(targetIdx, headers.indexOf('UpdatedBy') + 1).setValue(session.userId);
      }

      logAudit(session.userId, 'SOFT_DELETE_PEGAWAI', 'Master_Pegawai_POA', pegawaiId, {
        nama: currentPeg ? currentPeg['Nama'] : '',
        statusSebelum: currentPeg ? currentPeg['StatusAktif'] : 'AKTIF',
        statusSesudah: 'NON_AKTIF'
      });

      return {
        success: true,
        message: 'Personel ' + (currentPeg ? currentPeg['Nama'] : pegawaiId) + ' berhasil dinonaktifkan (soft delete).'
      };
    } finally {
      lock.releaseLock();
    }
  } catch (e) {
    Logger.log('[tataUsaha_deletePegawaiMaster] Error: ' + e.message);
    return { success: false, error: 'Gagal menonaktifkan personel: ' + e.message };
  }
}

/**
 * Menyimpan batch checklist status pelatihan (misalnya tanda kelulusan cepat).
 *
 * @param {string} token
 * @param {{
 *   pegawaiId: string,
 *   items: Array<{ kodePelatihan: string, statusKelulusan: string, namaPelatihan?: string }>
 * }} params
 */
function tataUsaha_toggleChecklistPelatihanBatch(token, params) {
  try {
    var session = _tuRequireSession(token);
    _tuAssertSubmit(session);

    if (!params || !params.pegawaiId) throw new Error('PegawaiID wajib diisi.');
    if (!params.items || !params.items.length) throw new Error('Daftar item pelatihan kosong.');

    var lock = LockService.getScriptLock();
    lock.waitLock(25000);

    try {
      var pSheet = openTuSheet(SHEET_TU.PEGAWAI_MASTER);
      var pFound = findRowById(pSheet, params.pegawaiId);
      if (!pFound) throw new Error('Pegawai tidak ditemukan.');
      var peg = pFound.obj;

      var tSheet = openTuSheet(SHEET_TU.PELATIHAN_PEGAWAI);
      var tRows = sheetToObjects(tSheet);
      var headers = tSheet.getRange(1, 1, 1, tSheet.getLastColumn()).getValues()[0];
      var nowStr = new Date().toISOString();

      var mapExisting = {};
      for (var i = 0; i < tRows.length; i++) {
        if (String(tRows[i]['PegawaiID']) === String(params.pegawaiId)) {
          var kd = String(tRows[i]['KodePelatihan'] || '').trim();
          mapExisting[kd] = { rowIdx: i + 2, data: tRows[i] };
        }
      }

      var colStatus = headers.indexOf('StatusKelulusan') + 1;
      var colUpAt = headers.indexOf('UpdatedAt') + 1;
      var colUpBy = headers.indexOf('UpdatedBy') + 1;

      for (var it = 0; it < params.items.length; it++) {
        var item = params.items[it];
        var kode = String(item.kodePelatihan || '').trim();
        var status = String(item.statusKelulusan || 'SUDAH_LULUS').toUpperCase();
        var nama = String(item.namaPelatihan || '').trim();

        if (mapExisting[kode]) {
          var targetRow = mapExisting[kode].rowIdx;
          tSheet.getRange(targetRow, colStatus).setValue(status);
          tSheet.getRange(targetRow, colUpAt).setValue(nowStr);
          tSheet.getRange(targetRow, colUpBy).setValue(session.userId);
        } else {
          var recId = 'CERT-' + Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyyMMdd-HHmmss') + '-' + Math.floor(100 + Math.random() * 900);
          tSheet.appendRow([
            recId,
            params.pegawaiId,
            peg['NIP'] || '-',
            kode,
            nama,
            status,
            '',
            new Date().getFullYear(),
            '',
            '',
            '',
            nowStr,
            session.userId
          ]);
        }
      }

      logAudit(session.userId, 'BATCH_CHECKLIST_PELATIHAN', 'TX_TU_Pelatihan_Pegawai', params.pegawaiId, {
        itemCount: params.items.length
      });

      return { success: true, message: 'Checklist pelatihan berhasil diperbarui.' };
    } finally {
      lock.releaseLock();
    }
  } catch (e) {
    Logger.log('[tataUsaha_toggleChecklistPelatihanBatch] ' + e.message);
    return { success: false, error: e.message };
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    validatePegawaiMasterPayload: validatePegawaiMasterPayload,
    _inferStatusPenempatanPatra: _inferStatusPenempatanPatra,
    _resolveKategoriRumpunPatra: _resolveKategoriRumpunPatra,
    _normalizeStandarGroupPatra: _normalizeStandarGroupPatra,
    _tuNormalizeTahapPaket: _tuNormalizeTahapPaket,
    _tuNormalizeIsoDate: _tuNormalizeIsoDate,
    _tuComputeKontrakDeadline: _tuComputeKontrakDeadline,
    tataUsaha_getPaket: tataUsaha_getPaket,
    tataUsaha_submitPaket: tataUsaha_submitPaket,
    tataUsaha_importPaketBatch: tataUsaha_importPaketBatch,
    tataUsaha_getKPI: tataUsaha_getKPI,
    tataUsaha_getTren: tataUsaha_getTren,
    tataUsaha_getAnggaranRO: tataUsaha_getAnggaranRO,
    tataUsaha_importRealisasiExcel: tataUsaha_importRealisasiExcel,
    tataUsaha_submitRealisasiRO: tataUsaha_submitRealisasiRO,
    _tuNormalizeSnapshotRows: _tuNormalizeSnapshotRows,
    _tuExtractDriveFileId: _tuExtractDriveFileId,
    _tuDetectSheetMonthInfoServer: _tuDetectSheetMonthInfoServer,
    _tuParseSpreadsheetAoa: _tuParseSpreadsheetAoa,
    _tuApplyRealisasiSnapshots: _tuApplyRealisasiSnapshots,
    tataUsaha_getRealisasiSourceStatus: tataUsaha_getRealisasiSourceStatus,
    tataUsaha_setRealisasiSource: tataUsaha_setRealisasiSource,
    tataUsaha_syncRealisasiNow: tataUsaha_syncRealisasiNow
  };
}

