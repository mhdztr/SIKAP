/**
 * services/NaskahDinasService.js
 * Modul Persuratan, Generator Naskah Dinas (Permen KP No. 13 Tahun 2025 & Klasifikasi Arsip
 * Permen KP No. 9 Tahun 2021), Buku Agenda Nomor Surat, & Bundel SPJ Otomatis — Subbag TU Dit. POA.
 *
 * Ekspor Google Docs & unduh .docx menggunakan Drive REST API v3 (scope auth/drive +
 * script.external_request yang sudah aktif di appsscript.json — tanpa izin OAuth tambahan).
 */

var _ND_DEFAULT_CONFIG = {
  unitPengolah: 'DJPSDKP.3',
  namaKementerian: 'KEMENTERIAN KELAUTAN DAN PERIKANAN',
  namaEselon1: 'DIREKTORAT JENDERAL PENGAWASAN SUMBER DAYA KELAUTAN DAN PERIKANAN',
  namaEselon2: 'DIREKTORAT PENGENDALIAN OPERASI ARMADA',
  alamatKop: 'JALAN MEDAN MERDEKA TIMUR NOMOR 16\nJAKARTA 10110 KOTAK POS 4130 JKP 10041\nTELEPON (021) 3519070 (LACAK), FAKSIMILE (021) 3520346\nLAMAN www.kkp.go.id, SUREL ditjenpsdkp@kkp.go.id',
  kotaSurat: 'Jakarta',
  defaultDari: 'Kepala Subbagian Tata Usaha'
};

var _ND_DEFAULT_SIGNERS = [
  { id: 'DIREKTUR_POA', label: 'Direktur Pengendalian Operasi Armada', jabatan: 'Direktur Pengendalian Operasi Armada', nama: 'Nama Direktur POA', nip: '197501012000031001', delegasiDefault: 'LANGSUNG' },
  { id: 'KASUBBAG_TU', label: 'Kepala Subbagian Tata Usaha', jabatan: 'Kepala Subbagian Tata Usaha', nama: 'Nama Kasubbag Tata Usaha', nip: '198205152008011002', delegasiDefault: 'LANGSUNG' },
  { id: 'PPK_POA', label: 'Pejabat Pembuat Komitmen (PPK)', jabatan: 'Pejabat Pembuat Komitmen Direktorat POA', nama: 'Nama PPK Dit. POA', nip: '198409202009121003', delegasiDefault: 'LANGSUNG' },
  { id: 'PENGURUS_BMN', label: 'Pengurus Barang / Operator BMN', jabatan: 'Pengurus Barang Unit Direktorat POA', nama: 'Nama Pengurus Barang', nip: '198811102014021004', delegasiDefault: 'LANGSUNG' }
];

var _ND_KLASIFIKASI_CATALOG = [
  { kode: 'TU.210', label: 'TU.210 — Persuratan & Nota Dinas Umum', grup: 'Ketatausahaan' },
  { kode: 'TU.330', label: 'TU.330 — Penyelenggaraan Rapat / Undangan', grup: 'Ketatausahaan' },
  { kode: 'KU.110', label: 'KU.110 — Pelaksanaan & Revisi Anggaran', grup: 'Keuangan' },
  { kode: 'KU.210', label: 'KU.210 — Perbendaharaan, Tagihan & SPJ', grup: 'Keuangan' },
  { kode: 'KP.210', label: 'KP.210 — Penugasan, Mutasi & Penempatan SDM', grup: 'Kepegawaian' },
  { kode: 'KP.440', label: 'KP.440 — Pengembangan Kompetensi & Diklat (TNA)', grup: 'Kepegawaian' },
  { kode: 'PL.110', label: 'PL.110 — Pengadaan Barang/Jasa & BAST Paket', grup: 'Perlengkapan & BMN' },
  { kode: 'PL.210', label: 'PL.210 — Pemeliharaan Sarpras & Pajak Kendaraan (STNK)', grup: 'Perlengkapan & BMN' },
  { kode: 'PL.310', label: 'PL.310 — Inventarisasi, Penempatan & Penghapusan BMN', grup: 'Perlengkapan & BMN' },
  { kode: 'PW.340', label: 'PW.340 — Dukungan Operasi Armada / Kapal Pengawas', grup: 'Pengawasan' }
];

var _ND_JENIS_META = {
  NOTA_DINAS: { label: 'Nota Dinas', defaultKlasifikasi: 'TU.210', defaultSifat: 'BIASA', derajatPrefix: 'B' },
  SURAT_DINAS: { label: 'Surat Dinas Keluar', defaultKlasifikasi: 'TU.210', defaultSifat: 'BIASA', derajatPrefix: 'B' },
  UNDANGAN: { label: 'Surat Undangan Rapat', defaultKlasifikasi: 'TU.330', defaultSifat: 'PENTING', derajatPrefix: 'B' },
  SURAT_TUGAS: { label: 'Surat Tugas (ST)', defaultKlasifikasi: 'KP.210', defaultSifat: 'BIASA', derajatPrefix: 'ST' },
  BAST_PAKET: { label: 'BAST & BAPP Paket', defaultKlasifikasi: 'PL.110', defaultSifat: 'BIASA', derajatPrefix: 'BA' },
  BAST_BMN: { label: 'BAST Penempatan BMN', defaultKlasifikasi: 'PL.310', defaultSifat: 'BIASA', derajatPrefix: 'BA' },
  NODIN_STNK: { label: 'Nodin Pajak / STNK', defaultKlasifikasi: 'PL.210', defaultSifat: 'SEGERA', derajatPrefix: 'B' },
  USULAN_PENGHAPUSAN: { label: 'Surat Usulan Penghapusan BMN', defaultKlasifikasi: 'PL.310', defaultSifat: 'PENTING', derajatPrefix: 'B' },
  SPJ_BUNDLE: { label: 'Bundel SPJ & Kuitansi', defaultKlasifikasi: 'KU.210', defaultSifat: 'BIASA', derajatPrefix: 'B' }
};

var _ND_PROP_CONFIG = 'ND_CONFIG_JSON';
var _ND_PROP_SIGNERS = 'ND_SIGNERS_JSON';

// ── PURE HELPERS (UNIT-TESTABLE IN NODE & GAS) ─────────────

function nd_monthToRoman(month1to12) {
  var romans = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  var idx = parseInt(month1to12, 10) - 1;
  return (idx >= 0 && idx < 12) ? romans[idx] : 'I';
}

function nd_formatNomorNaskah(jenisNaskah, sifat, nomorUrut, kodeUnit, kodeKlasifikasi, tanggalIso) {
  var meta = _ND_JENIS_META[jenisNaskah] || _ND_JENIS_META.NOTA_DINAS;
  var pref = meta.derajatPrefix || 'B';
  if (pref === 'B' && String(sifat || '').toUpperCase() === 'RAHASIA') pref = 'R';
  var numInt = Math.max(1, parseInt(nomorUrut, 10) || 1);
  var padded = numInt < 10 ? ('00' + numInt) : (numInt < 100 ? ('0' + numInt) : String(numInt));

  var dtStr = String(tanggalIso || '');
  var yr = new Date().getFullYear();
  var mo = new Date().getMonth() + 1;
  var mIso = dtStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (mIso) {
    yr = parseInt(mIso[1], 10);
    mo = parseInt(mIso[2], 10);
  }
  var unit = String(kodeUnit || _ND_DEFAULT_CONFIG.unitPengolah).trim().toUpperCase();
  var klas = String(kodeKlasifikasi || meta.defaultKlasifikasi || 'TU.210').trim().toUpperCase();

  var sep = (pref === 'ST' || pref === 'BA') ? '-' : '.';
  return pref + sep + padded + '/' + unit + '/' + klas + '/' + nd_monthToRoman(mo) + '/' + yr;
}

function nd_terbilangRupiah(angka) {
  var n = Math.floor(Math.abs(Number(angka) || 0));
  if (n === 0) return 'Nol Rupiah';
  var satuan = ['', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas'];

  function _say(x) {
    if (x < 12) return satuan[x];
    if (x < 20) return _say(x - 10) + ' Belas';
    if (x < 100) return _say(Math.floor(x / 10)) + ' Puluh' + (x % 10 ? ' ' + _say(x % 10) : '');
    if (x < 200) return 'Seratus' + (x - 100 ? ' ' + _say(x - 100) : '');
    if (x < 1000) return _say(Math.floor(x / 100)) + ' Ratus' + (x % 100 ? ' ' + _say(x % 100) : '');
    if (x < 2000) return 'Seribu' + (x - 1000 ? ' ' + _say(x - 1000) : '');
    if (x < 1000000) return _say(Math.floor(x / 1000)) + ' Ribu' + (x % 1000 ? ' ' + _say(x % 1000) : '');
    if (x < 1000000000) return _say(Math.floor(x / 1000000)) + ' Juta' + (x % 1000000 ? ' ' + _say(x % 1000000) : '');
    if (x < 1000000000000) return _say(Math.floor(x / 1000000000)) + ' Miliar' + (x % 1000000000 ? ' ' + _say(x % 1000000000) : '');
    return _say(Math.floor(x / 1000000000000)) + ' Triliun' + (x % 1000000000000 ? ' ' + _say(x % 1000000000000) : '');
  }

  return _say(n).replace(/\s+/g, ' ').trim() + ' Rupiah';
}

function nd_validateSpjChronology(dates) {
  dates = dates || {};
  var errors = [];
  var warnings = [];
  var tNodin = String(dates.tglNodin || '').trim();
  var tSt = String(dates.tglSuratTugas || '').trim();
  var tKontrak = String(dates.tglKontrak || '').trim();
  var tBast = String(dates.tglBast || '').trim();
  var tKuitansi = String(dates.tglKuitansi || '').trim();

  if (tNodin && tSt && tNodin > tSt) {
    errors.push('Tanggal Nota Dinas (' + tNodin + ') tidak boleh lebih lambat dari Tanggal Surat Tugas (' + tSt + ').');
  }
  if (tNodin && tKontrak && tNodin > tKontrak) {
    warnings.push('Tanggal Nota Dinas (' + tNodin + ') lebih lambat dari Tanggal SPK/Kontrak (' + tKontrak + '); pastikan sesuai kronologi pengajuan.');
  }
  if (tKontrak && tBast && tBast < tKontrak) {
    errors.push('Tanggal BAST (' + tBast + ') tidak boleh mendahului Tanggal Kontrak/SPK (' + tKontrak + ').');
  }
  if (tSt && tKuitansi && tKuitansi < tSt) {
    errors.push('Tanggal Kuitansi (' + tKuitansi + ') tidak boleh mendahului Tanggal Surat Tugas (' + tSt + ').');
  }
  if (tBast && tKuitansi && tKuitansi < tBast) {
    warnings.push('Tanggal Kuitansi (' + tKuitansi + ') lebih awal daripada Tanggal BAST (' + tBast + '); lazimnya kuitansi diterbitkan pada/setelah tanggal BAST.');
  }

  return {
    valid: errors.length === 0,
    errors: errors,
    warnings: warnings
  };
}

// ── INTERNAL SESSION & CONFIG HELPERS ──────────────────────

function _ndRequireSession(token) {
  var session = _getSession(token);
  if (!session || session.status !== USER_STATUS.APPROVED) {
    throw new Error('UNAUTHORIZED: Sesi tidak valid atau belum disetujui.');
  }
  return session;
}

function _ndAssertWrite(session) {
  var allowed = [ROLE.SUPERADMIN, ROLE.KADIV, ROLE.STAF];
  if (allowed.indexOf(session.role) === -1) {
    throw new Error('FORBIDDEN: Peran Anda hanya memiliki akses baca pada modul Persuratan.');
  }
}

function _ndAssertAdmin(session) {
  if (session.role !== ROLE.SUPERADMIN && session.role !== ROLE.KADIV) {
    throw new Error('FORBIDDEN: Hanya Superadmin atau Kepala Subbag TU yang dapat mengubah konfigurasi kop & penandatangan.');
  }
}

function _ndLoadConfig() {
  var cfg = Object.assign({}, _ND_DEFAULT_CONFIG);
  var signers = _ND_DEFAULT_SIGNERS.slice();
  try {
    var props = PropertiesService.getScriptProperties();
    var rawCfg = props.getProperty(_ND_PROP_CONFIG);
    if (rawCfg) {
      var parsedCfg = JSON.parse(rawCfg);
      if (parsedCfg && typeof parsedCfg === 'object') {
        cfg = Object.assign(cfg, parsedCfg);
      }
    }
    var rawSig = props.getProperty(_ND_PROP_SIGNERS);
    if (rawSig) {
      var parsedSig = JSON.parse(rawSig);
      if (Array.isArray(parsedSig) && parsedSig.length > 0) {
        signers = parsedSig;
      }
    }
  } catch (e) {
    Logger.log('[_ndLoadConfig] Notice: ' + e.message);
  }
  return {
    config: cfg,
    signers: signers,
    klasifikasi: _ND_KLASIFIKASI_CATALOG,
    jenisMeta: _ND_JENIS_META
  };
}

function _ndRowToDto(r) {
  var payload = {};
  try {
    if (r['PayloadJSON']) payload = JSON.parse(String(r['PayloadJSON']));
  } catch (e) { payload = {}; }

  var docId = String(r['DraftDocID'] || '').trim();
  return {
    naskahId: String(r['NaskahID'] || ''),
    nomorUrut: Number(r['NomorUrut'] || 0),
    nomorNaskah: String(r['NomorNaskah'] || ''),
    jenisNaskah: String(r['JenisNaskah'] || 'NOTA_DINAS'),
    jenisLabel: (_ND_JENIS_META[String(r['JenisNaskah'] || '')] || {}).label || String(r['JenisNaskah'] || ''),
    sifat: String(r['Sifat'] || 'BIASA'),
    kodeUnit: String(r['KodeUnit'] || _ND_DEFAULT_CONFIG.unitPengolah),
    kodeKlasifikasi: String(r['KodeKlasifikasi'] || 'TU.210'),
    tanggalNaskah: _formatPatraIsoDate(r['TanggalNaskah']),
    perihal: String(r['Perihal'] || ''),
    tujuanYth: String(r['TujuanYth'] || ''),
    dariJabatan: String(r['DariJabatan'] || ''),
    lampiran: String(r['Lampiran'] || '-'),
    delegasiMode: String(r['DelegasiMode'] || 'LANGSUNG'),
    penandatanganJabatan: String(r['PenandatanganJabatan'] || ''),
    penandatanganNama: String(r['PenandatanganNama'] || ''),
    penandatanganNip: String(r['PenandatanganNIP'] || ''),
    sumberModul: String(r['SumberModul'] || 'UMUM'),
    sumberRefId: String(r['SumberRefID'] || ''),
    payload: payload,
    draftDocId: docId,
    draftDocUrl: String(r['DraftDocURL'] || ''),
    docxExportUrl: docId ? ('https://docs.google.com/document/d/' + encodeURIComponent(docId) + '/export?format=docx') : '',
    finalSrikandiUrl: String(r['FinalSrikandiURL'] || ''),
    statusNaskah: String(r['StatusNaskah'] || 'DRAFT'),
    createdBy: String(r['CreatedBy'] || ''),
    createdAt: String(r['CreatedAt'] || ''),
    updatedAt: String(r['UpdatedAt'] || ''),
    voidReason: String(r['VoidReason'] || '')
  };
}

function _ndComputeNextSeq(rows, tahun) {
  var maxSeq = 0;
  var yrStr = String(tahun || new Date().getFullYear());
  for (var i = 0; i < rows.length; i++) {
    var tgl = _formatPatraIsoDate(rows[i]['TanggalNaskah']);
    if (tgl && tgl.substring(0, 4) === yrStr) {
      var seq = parseInt(rows[i]['NomorUrut'], 10) || 0;
      if (seq > maxSeq) maxSeq = seq;
    }
  }
  return maxSeq + 1;
}

// ── PUBLIC ENDPOINTS (google.script.run) ───────────────────

function nd_getInitData(token) {
  try {
    _ndRequireSession(token);
    var bundle = _ndLoadConfig();
    var sheet = openTuSheet(SHEET_TU.NASKAH_DINAS);
    var rows = sheetToObjects(sheet);
    var curYear = String(new Date().getFullYear());

    var kpi = { totalTahunIni: 0, draftCount: 0, menungguTteCount: 0, finalTteCount: 0 };
    rows.forEach(function (r) {
      var st = String(r['StatusNaskah'] || 'DRAFT');
      if (st === 'BATAL') return;
      var tgl = _formatPatraIsoDate(r['TanggalNaskah']);
      if (!tgl || tgl.substring(0, 4) === curYear) kpi.totalTahunIni++;
      if (st === 'DRAFT') kpi.draftCount++;
      else if (st === 'MENUNGGU_TTE') kpi.menungguTteCount++;
      else if (st === 'FINAL_TTE') kpi.finalTteCount++;
    });

    return {
      success: true,
      data: {
        config: bundle.config,
        signers: bundle.signers,
        klasifikasi: bundle.klasifikasi,
        jenisMeta: bundle.jenisMeta,
        kpi: kpi,
        nextNomorUrut: _ndComputeNextSeq(rows, curYear)
      }
    };
  } catch (e) {
    Logger.log('[nd_getInitData] ' + e.message);
    return { success: false, error: e.message };
  }
}

function nd_saveConfig(token, payload) {
  try {
    var session = _ndRequireSession(token);
    _ndAssertAdmin(session);
    payload = payload || {};

    return withLock(function () {
      var props = PropertiesService.getScriptProperties();
      var current = _ndLoadConfig();
      var nextCfg = Object.assign({}, current.config, {
        unitPengolah: String(payload.unitPengolah || current.config.unitPengolah).trim().toUpperCase(),
        namaKementerian: String(payload.namaKementerian || current.config.namaKementerian).trim().toUpperCase(),
        namaEselon1: String(payload.namaEselon1 || current.config.namaEselon1).trim().toUpperCase(),
        namaEselon2: String(payload.namaEselon2 || current.config.namaEselon2).trim().toUpperCase(),
        alamatKop: String(payload.alamatKop || current.config.alamatKop).trim(),
        kotaSurat: String(payload.kotaSurat || current.config.kotaSurat).trim(),
        defaultDari: String(payload.defaultDari || current.config.defaultDari).trim()
      });

      props.setProperty(_ND_PROP_CONFIG, JSON.stringify(nextCfg));

      var nextSigners = current.signers;
      if (Array.isArray(payload.signers) && payload.signers.length > 0) {
        nextSigners = payload.signers.map(function (s, idx) {
          return {
            id: String(s.id || ('SIGNER_' + (idx + 1))).trim(),
            label: String(s.label || s.jabatan || 'Pejabat Penandatangan').trim(),
            jabatan: String(s.jabatan || '').trim(),
            nama: String(s.nama || '').trim(),
            nip: String(s.nip || '').replace(/\D+/g, '').substring(0, 18),
            delegasiDefault: String(s.delegasiDefault || 'LANGSUNG').trim()
          };
        }).filter(function (s) { return !!s.jabatan; });
        if (nextSigners.length > 0) {
          props.setProperty(_ND_PROP_SIGNERS, JSON.stringify(nextSigners));
        }
      }

      if (typeof appendAuditLog === 'function') {
        try {
          appendAuditLog(session.userId, 'ND_SAVE_CONFIG', 'Opsi/ND_CONFIG', nextCfg.unitPengolah, 'Pembaruan konfigurasi kop & penandatangan Naskah Dinas.');
        } catch (ignore) {}
      }

      return {
        success: true,
        message: 'Konfigurasi kop dan penandatangan Tata Naskah Dinas berhasil disimpan.',
        data: { config: nextCfg, signers: nextSigners }
      };
    });
  } catch (e) {
    Logger.log('[nd_saveConfig] ' + e.message);
    return { success: false, error: e.message };
  }
}

function nd_getList(token, filter) {
  try {
    _ndRequireSession(token);
    filter = filter || {};
    var sheet = openTuSheet(SHEET_TU.NASKAH_DINAS);
    var rows = sheetToObjects(sheet);
    var items = rows.map(_ndRowToDto);

    var q = String(filter.query || '').trim().toLowerCase();
    var fJenis = String(filter.jenisNaskah || '').trim().toUpperCase();
    var fStatus = String(filter.statusNaskah || '').trim().toUpperCase();
    var fSumber = String(filter.sumberModul || '').trim().toUpperCase();
    var fTahun = String(filter.tahun || '').trim();

    var kpi = { totalAktif: 0, draftCount: 0, menungguTteCount: 0, finalTteCount: 0 };
    var filtered = items.filter(function (it) {
      if (fTahun && it.tanggalNaskah && it.tanggalNaskah.substring(0, 4) !== fTahun) return false;
      if (it.statusNaskah !== 'BATAL') {
        kpi.totalAktif++;
        if (it.statusNaskah === 'DRAFT') kpi.draftCount++;
        else if (it.statusNaskah === 'MENUNGGU_TTE') kpi.menungguTteCount++;
        else if (it.statusNaskah === 'FINAL_TTE') kpi.finalTteCount++;
      }
      if (fJenis && it.jenisNaskah !== fJenis) return false;
      if (fStatus && it.statusNaskah !== fStatus) return false;
      if (fSumber && it.sumberModul !== fSumber) return false;
      if (q) {
        var hay = [it.naskahId, it.nomorNaskah, it.perihal, it.tujuanYth, it.jenisLabel, it.sumberRefId, it.kodeKlasifikasi].join(' ').toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    filtered.sort(function (a, b) {
      var cmp = String(b.tanggalNaskah || '').localeCompare(String(a.tanggalNaskah || ''));
      if (cmp !== 0) return cmp;
      return (b.nomorUrut || 0) - (a.nomorUrut || 0);
    });

    return {
      success: true,
      data: {
        items: filtered,
        total: filtered.length,
        kpi: kpi
      }
    };
  } catch (e) {
    Logger.log('[nd_getList] ' + e.message);
    return { success: false, error: e.message };
  }
}

function nd_getDetail(token, naskahId) {
  try {
    _ndRequireSession(token);
    var sheet = openTuSheet(SHEET_TU.NASKAH_DINAS);
    var rows = sheetToObjects(sheet);
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i]['NaskahID']) === String(naskahId)) {
        return { success: true, data: _ndRowToDto(rows[i]) };
      }
    }
    return { success: false, error: 'Naskah dinas tidak ditemukan (' + naskahId + ').' };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

function nd_getNextNumberPreview(token, params) {
  try {
    _ndRequireSession(token);
    params = params || {};
    var bundle = _ndLoadConfig();
    var sheet = openTuSheet(SHEET_TU.NASKAH_DINAS);
    var rows = sheetToObjects(sheet);
    var tgl = _formatPatraIsoDate(params.tanggalNaskah || new Date());
    var yr = tgl ? tgl.substring(0, 4) : String(new Date().getFullYear());
    var nextSeq = _ndComputeNextSeq(rows, yr);
    var nomor = nd_formatNomorNaskah(
      params.jenisNaskah || 'NOTA_DINAS',
      params.sifat || 'BIASA',
      nextSeq,
      params.kodeUnit || bundle.config.unitPengolah,
      params.kodeKlasifikasi || 'TU.210',
      tgl
    );
    return { success: true, data: { nomorUrut: nextSeq, nomorNaskah: nomor } };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

function nd_saveNaskah(token, payload) {
  try {
    var session = _ndRequireSession(token);
    _ndAssertWrite(session);
    payload = payload || {};

    var jenis = String(payload.jenisNaskah || 'NOTA_DINAS').trim().toUpperCase();
    if (!_ND_JENIS_META[jenis]) throw new Error('Jenis naskah dinas tidak dikenali: ' + jenis);

    var perihal = String(payload.perihal || '').trim();
    if (perihal.length < 3) throw new Error('Perihal / judul naskah wajib diisi minimal 3 karakter.');

    var tglNaskah = _formatPatraIsoDate(payload.tanggalNaskah || new Date());
    if (!tglNaskah) throw new Error('Tanggal naskah tidak valid.');

    var docBody = (payload.payload && typeof payload.payload === 'object') ? payload.payload : {};
    if (jenis === 'SPJ_BUNDLE' && docBody.chronology) {
      var chk = nd_validateSpjChronology(docBody.chronology);
      if (!chk.valid) {
        throw new Error('Kronologi tanggal SPJ tidak valid: ' + chk.errors.join(' '));
      }
    }

    return withLock(function () {
      var bundle = _ndLoadConfig();
      var sheet = openTuSheet(SHEET_TU.NASKAH_DINAS);
      var rows = sheetToObjects(sheet);
      var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
      var nowIso = new Date().toISOString();

      var kodeUnit = String(payload.kodeUnit || bundle.config.unitPengolah).trim().toUpperCase();
      var kodeKlas = String(payload.kodeKlasifikasi || _ND_JENIS_META[jenis].defaultKlasifikasi).trim().toUpperCase();
      var sifat = String(payload.sifat || _ND_JENIS_META[jenis].defaultSifat).trim().toUpperCase();

      var existingRowIdx = -1;
      var existingObj = null;
      if (payload.naskahId) {
        for (var i = 0; i < rows.length; i++) {
          if (String(rows[i]['NaskahID']) === String(payload.naskahId)) {
            existingRowIdx = i + 2;
            existingObj = rows[i];
            break;
          }
        }
      }

      var yr = tglNaskah.substring(0, 4);
      var seq = existingObj ? (parseInt(existingObj['NomorUrut'], 10) || 1) : _ndComputeNextSeq(rows, yr);
      var naskahId = existingObj
        ? String(existingObj['NaskahID'])
        : ('ND-' + yr + '-' + (seq < 10 ? '000' + seq : (seq < 100 ? '00' + seq : (seq < 1000 ? '0' + seq : seq))));

      var manualNomor = String(payload.nomorNaskah || '').trim();
      var nomorNaskah = manualNomor || nd_formatNomorNaskah(jenis, sifat, seq, kodeUnit, kodeKlas, tglNaskah);

      var recordMap = {
        NaskahID: naskahId,
        NomorUrut: seq,
        NomorNaskah: nomorNaskah,
        JenisNaskah: jenis,
        Sifat: sifat,
        KodeUnit: kodeUnit,
        KodeKlasifikasi: kodeKlas,
        TanggalNaskah: tglNaskah,
        Perihal: perihal,
        TujuanYth: String(payload.tujuanYth || '').trim(),
        DariJabatan: String(payload.dariJabatan || bundle.config.defaultDari).trim(),
        Lampiran: String(payload.lampiran || '-').trim(),
        DelegasiMode: String(payload.delegasiMode || 'LANGSUNG').trim().toUpperCase(),
        PenandatanganJabatan: String(payload.penandatanganJabatan || '').trim(),
        PenandatanganNama: String(payload.penandatanganNama || '').trim(),
        PenandatanganNIP: String(payload.penandatanganNip || '').replace(/\D+/g, '').substring(0, 18),
        SumberModul: String(payload.sumberModul || 'UMUM').trim().toUpperCase(),
        SumberRefID: String(payload.sumberRefId || '').trim(),
        PayloadJSON: JSON.stringify(docBody),
        DraftDocID: existingObj ? String(existingObj['DraftDocID'] || '') : '',
        DraftDocURL: existingObj ? String(existingObj['DraftDocURL'] || '') : '',
        FinalSrikandiURL: existingObj ? String(existingObj['FinalSrikandiURL'] || '') : '',
        StatusNaskah: existingObj ? String(existingObj['StatusNaskah'] || 'DRAFT') : 'DRAFT',
        CreatedBy: existingObj ? String(existingObj['CreatedBy'] || session.nama) : (session.nama || session.email || session.userId),
        CreatedAt: existingObj ? String(existingObj['CreatedAt'] || nowIso) : nowIso,
        UpdatedAt: nowIso,
        VoidReason: existingObj ? String(existingObj['VoidReason'] || '') : ''
      };

      var rowVals = headers.map(function (h) {
        return _normalizePatraWriteValue(h, recordMap[h]);
      });

      if (existingRowIdx > 0) {
        sheet.getRange(existingRowIdx, 1, 1, headers.length).setValues([rowVals]);
      } else {
        sheet.appendRow(rowVals);
      }
      applyFormalSheetFormatting(sheet, SHEET_TU.NASKAH_DINAS);

      if (typeof appendAuditLog === 'function') {
        try {
          appendAuditLog(session.userId, existingObj ? 'ND_UPDATE' : 'ND_CREATE', SHEET_TU.NASKAH_DINAS, naskahId, nomorNaskah + ' — ' + perihal);
        } catch (ignore) {}
      }

      return {
        success: true,
        message: existingObj
          ? ('Naskah dinas ' + nomorNaskah + ' berhasil diperbarui.')
          : ('Naskah dinas ' + nomorNaskah + ' berhasil disimpan ke Buku Agenda.'),
        data: _ndRowToDto(recordMap)
      };
    });
  } catch (e) {
    Logger.log('[nd_saveNaskah] ' + e.message);
    return { success: false, error: e.message };
  }
}

function _ndGetOrCreateDriveFolder(yearStr) {
  var rootName = (typeof EVIDENCE_ROOT_FOLDER !== 'undefined' && EVIDENCE_ROOT_FOLDER) ? EVIDENCE_ROOT_FOLDER : 'POA_Evidence_PATRA';
  var roots = DriveApp.getFoldersByName(rootName);
  var rootFolder = roots.hasNext() ? roots.next() : DriveApp.createFolder(rootName);

  var ndIter = rootFolder.getFoldersByName('Naskah_Dinas');
  var ndFolder = ndIter.hasNext() ? ndIter.next() : rootFolder.createFolder('Naskah_Dinas');

  var yrName = String(yearStr || new Date().getFullYear());
  var yrIter = ndFolder.getFoldersByName(yrName);
  return yrIter.hasNext() ? yrIter.next() : ndFolder.createFolder(yrName);
}

function nd_exportToGoogleDoc(token, params) {
  try {
    var session = _ndRequireSession(token);
    _ndAssertWrite(session);
    params = params || {};

    var naskahId = String(params.naskahId || '').trim();
    var renderedHtml = String(params.renderedHtml || '').trim();
    if (!naskahId) throw new Error('NaskahID wajib disertakan sebelum ekspor ke Google Docs.');
    if (!renderedHtml || renderedHtml.length < 30) throw new Error('Konten HTML naskah kosong.');

    var sheet = openTuSheet(SHEET_TU.NASKAH_DINAS);
    var rows = sheetToObjects(sheet);
    var foundIdx = -1;
    var foundObj = null;
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i]['NaskahID']) === naskahId) {
        foundIdx = i + 2;
        foundObj = rows[i];
        break;
      }
    }
    if (!foundObj) throw new Error('Naskah dinas tidak ditemukan di Buku Agenda (' + naskahId + ').');

    var yr = _formatPatraIsoDate(foundObj['TanggalNaskah']).substring(0, 4) || String(new Date().getFullYear());
    var folder = _ndGetOrCreateDriveFolder(yr);
    var safeTitle = String(params.fileName || (foundObj['NomorNaskah'] + ' - ' + foundObj['Perihal']))
      .replace(/[\\\/:*?"<>|]/g, '_')
      .substring(0, 120);

    var oauthToken = ScriptApp.getOAuthToken();
    var boundary = '-------PATRA_ND_DOC_' + Date.now();
    var meta = JSON.stringify({
      name: safeTitle,
      mimeType: 'application/vnd.google-apps.document',
      parents: [folder.getId()]
    });

    var fullHtml = '<!DOCTYPE html><html><head><meta charset="UTF-8"><style>' +
      'body{font-family:Arial,sans-serif;font-size:12pt;color:#000000;line-height:1.45;}' +
      'table{border-collapse:collapse;width:100%;} th,td{vertical-align:top;}' +
      '</style></head><body>' + renderedHtml + '</body></html>';

    var payload =
      '--' + boundary + '\r\n' +
      'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
      meta + '\r\n' +
      '--' + boundary + '\r\n' +
      'Content-Type: text/html; charset=UTF-8\r\n\r\n' +
      fullHtml + '\r\n' +
      '--' + boundary + '--';

    var resp = UrlFetchApp.fetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink',
      {
        method: 'post',
        contentType: 'multipart/related; boundary=' + boundary,
        headers: { Authorization: 'Bearer ' + oauthToken },
        payload: Utilities.newBlob(payload, 'multipart/related').getBytes(),
        muteHttpExceptions: true
      }
    );

    var code = resp.getResponseCode();
    if (code < 200 || code >= 300) {
      throw new Error('Gagal membuat Google Docs (HTTP ' + code + '): ' + resp.getContentText().slice(0, 180));
    }

    var created = JSON.parse(resp.getContentText() || '{}');
    var docId = created.id || '';
    if (!docId) throw new Error('Google Drive tidak mengembalikan ID dokumen.');

    var docUrl = created.webViewLink || ('https://docs.google.com/document/d/' + docId + '/edit');
    var docxExportUrl = 'https://docs.google.com/document/d/' + encodeURIComponent(docId) + '/export?format=docx';

    withLock(function () {
      var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
      var colDocId = headers.indexOf('DraftDocID') + 1;
      var colDocUrl = headers.indexOf('DraftDocURL') + 1;
      var colStatus = headers.indexOf('StatusNaskah') + 1;
      var colUpd = headers.indexOf('UpdatedAt') + 1;

      if (colDocId > 0) sheet.getRange(foundIdx, colDocId).setValue(docId);
      if (colDocUrl > 0) sheet.getRange(foundIdx, colDocUrl).setValue(docUrl);
      if (colStatus > 0 && String(foundObj['StatusNaskah']) === 'DRAFT') {
        sheet.getRange(foundIdx, colStatus).setValue('MENUNGGU_TTE');
      }
      if (colUpd > 0) sheet.getRange(foundIdx, colUpd).setValue(new Date().toISOString());
    });

    return {
      success: true,
      message: 'Draf Google Docs berhasil dibuat dan siap diunduh sebagai .docx untuk SRIKANDI.',
      data: {
        naskahId: naskahId,
        draftDocId: docId,
        draftDocUrl: docUrl,
        docxExportUrl: docxExportUrl,
        statusNaskah: String(foundObj['StatusNaskah']) === 'FINAL_TTE' ? 'FINAL_TTE' : 'MENUNGGU_TTE'
      }
    };
  } catch (e) {
    Logger.log('[nd_exportToGoogleDoc] ' + e.message);
    return { success: false, error: e.message };
  }
}

function nd_attachSrikandiFinal(token, params) {
  try {
    var session = _ndRequireSession(token);
    _ndAssertWrite(session);
    params = params || {};

    var naskahId = String(params.naskahId || '').trim();
    var finalUrl = String(params.finalSrikandiUrl || '').trim();
    var nomorFinal = String(params.nomorFinal || '').trim();
    if (!naskahId) throw new Error('NaskahID wajib diisi.');
    if (!finalUrl || !/^https?:\/\//i.test(finalUrl)) {
      throw new Error('Tautan berkas final TTE SRIKANDI wajib berupa URL valid (https://...).');
    }

    return withLock(function () {
      var sheet = openTuSheet(SHEET_TU.NASKAH_DINAS);
      var rows = sheetToObjects(sheet);
      var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
      var foundIdx = -1;
      var foundObj = null;
      for (var i = 0; i < rows.length; i++) {
        if (String(rows[i]['NaskahID']) === naskahId) {
          foundIdx = i + 2;
          foundObj = rows[i];
          break;
        }
      }
      if (!foundObj) throw new Error('Naskah tidak ditemukan (' + naskahId + ').');

      var colFinal = headers.indexOf('FinalSrikandiURL') + 1;
      var colStatus = headers.indexOf('StatusNaskah') + 1;
      var colNomor = headers.indexOf('NomorNaskah') + 1;
      var colUpd = headers.indexOf('UpdatedAt') + 1;

      if (colFinal > 0) sheet.getRange(foundIdx, colFinal).setValue(finalUrl);
      if (colStatus > 0) sheet.getRange(foundIdx, colStatus).setValue('FINAL_TTE');
      if (nomorFinal && colNomor > 0) sheet.getRange(foundIdx, colNomor).setValue(nomorFinal);
      if (colUpd > 0) sheet.getRange(foundIdx, colUpd).setValue(new Date().toISOString());

      return {
        success: true,
        message: 'Berkas final bertanda TTE SRIKANDI berhasil ditautkan dan status diperbarui ke FINAL_TTE.'
      };
    });
  } catch (e) {
    Logger.log('[nd_attachSrikandiFinal] ' + e.message);
    return { success: false, error: e.message };
  }
}

function nd_voidNaskah(token, params) {
  try {
    var session = _ndRequireSession(token);
    _ndAssertWrite(session);
    params = params || {};

    var naskahId = String(params.naskahId || '').trim();
    var reason = String(params.reason || '').trim();
    if (!naskahId) throw new Error('NaskahID wajib diisi.');
    if (reason.length < 5) throw new Error('Alasan pembatalan naskah wajib diisi minimal 5 karakter.');

    return withLock(function () {
      var sheet = openTuSheet(SHEET_TU.NASKAH_DINAS);
      var rows = sheetToObjects(sheet);
      var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
      var foundIdx = -1;
      for (var i = 0; i < rows.length; i++) {
        if (String(rows[i]['NaskahID']) === naskahId) {
          foundIdx = i + 2;
          break;
        }
      }
      if (foundIdx < 0) throw new Error('Naskah dinas tidak ditemukan (' + naskahId + ').');

      var colSt = headers.indexOf('StatusNaskah') + 1;
      var colReason = headers.indexOf('VoidReason') + 1;
      var colUpd = headers.indexOf('UpdatedAt') + 1;
      if (colSt > 0) sheet.getRange(foundIdx, colSt).setValue('BATAL');
      if (colReason > 0) sheet.getRange(foundIdx, colReason).setValue(reason);
      if (colUpd > 0) sheet.getRange(foundIdx, colUpd).setValue(new Date().toISOString());

      return { success: true, message: 'Naskah dinas dibatalkan dan tetap tercatat di Buku Agenda sebagai arsip.' };
    });
  } catch (e) {
    return { success: false, error: e.message };
  }
}

function nd_getSourcePrefill(token, sourceModule, refId) {
  try {
    _ndRequireSession(token);
    var mod = String(sourceModule || '').trim().toUpperCase();
    var id = String(refId || '').trim();
    if (!mod || !id) return { success: false, error: 'Parameter sumberModul dan refId wajib diisi.' };

    if (mod === 'PAKET') {
      var pRows = sheetToObjects(openTuSheet(SHEET_TU.PAKET_PROGRES));
      var found = null;
      for (var i = pRows.length - 1; i >= 0; i--) {
        if (String(pRows[i]['Status']) === ROW_STATUS.ACTIVE &&
          (String(pRows[i]['PaketID']) === id || String(pRows[i]['RowID']) === id)) {
          found = pRows[i];
          break;
        }
      }
      if (!found) return { success: false, error: 'Data paket tidak ditemukan.' };
      return {
        success: true,
        data: {
          sumberModul: 'PAKET',
          sumberRefId: String(found['PaketID'] || id),
          namaPaket: String(found['NamaPaket'] || found['PaketID'] || ''),
          rekanan: String(found['RekananPenyedia'] || ''),
          nomorKontrak: String(found['NomorKontrak'] || ''),
          nilaiKontrak: Number(found['NilaiKontrak'] || 0),
          progresFisikPct: Number(found['ProgresFisikPct'] || 0),
          realisasiKeuangan: Number(found['RealisasiKeuangan'] || 0),
          ppk: String(found['PPK'] || ''),
          tglKontrak: _formatPatraIsoDate(found['TglKontrak']),
          tglBast: _formatPatraIsoDate(found['TglBAST'] || found['TglTargetBAST'])
        }
      };
    }

    if (mod === 'BMN' || mod === 'STNK') {
      var aRows = sheetToObjects(openTuSheet(SHEET_TU.BMN_ASET));
      var aset = null;
      for (var j = 0; j < aRows.length; j++) {
        if (String(aRows[j]['AsetID']) === id || String(aRows[j]['RowID']) === id) {
          aset = aRows[j];
          break;
        }
      }
      if (!aset) return { success: false, error: 'Data aset BMN tidak ditemukan.' };
      var _ndTglStnk = _formatPatraIsoDate(aset['TglStnkLimaTahunan']);
      var _ndTglPajak = _formatPatraIsoDate(aset['TglPajakTahunan']);
      if (!_ndTglPajak && _ndTglStnk && typeof _bmnDeriveAnnualPajakDueDate === 'function') {
        _ndTglPajak = _bmnDeriveAnnualPajakDueDate(_ndTglStnk);
      }
      return {
        success: true,
        data: {
          sumberModul: mod,
          sumberRefId: String(aset['AsetID'] || id),
          kodeBarang: String(aset['KodeBarang'] || ''),
          nup: String(aset['NUP'] || ''),
          namaBarang: String(aset['NamaBarang'] || ''),
          merekTipe: String(aset['MerekTipe'] || ''),
          nilaiPerolehan: Number(aset['NilaiPerolehan'] || 0),
          nilaiBuku: Number(aset['NilaiBuku'] || 0),
          kondisi: String(aset['Kondisi'] || 'BAIK'),
          lokasiId: String(aset['LokasiID'] || ''),
          lokasiDetail: String(aset['LokasiDetailRuangan'] || ''),
          noPolisi: String(aset['NoPolisi'] || ''),
          jenisKendaraan: String(aset['JenisKendaraan'] || ''),
          pemegangNama: String(aset['PemegangNama'] || ''),
          pemegangJabatan: String(aset['PemegangJabatan'] || ''),
          pemegangNoHp: (typeof _bmnNormPhoneStr === 'function') ? _bmnNormPhoneStr(aset['PemegangNoHP']) : String(aset['PemegangNoHP'] || ''),
          nomorRangka: String(aset['NomorRangka'] || ''),
          nomorMesin: String(aset['NomorMesin'] || ''),
          tahunPembuatan: aset['TahunPembuatan'] ? String(aset['TahunPembuatan']) : '',
          tglPajakTahunan: _ndTglPajak,
          tglStnkLimaTahunan: _ndTglStnk
        }
      };
    }

    if (mod === 'PENGHAPUSAN') {
      var hRows = sheetToObjects(openTuSheet(SHEET_TU.BMN_PENGHAPUSAN));
      var hps = null;
      for (var k = 0; k < hRows.length; k++) {
        if (String(hRows[k]['PenghapusanID']) === id) { hps = hRows[k]; break; }
      }
      if (!hps) return { success: false, error: 'Data usulan penghapusan tidak ditemukan.' };
      var dRows = sheetToObjects(openTuSheet(SHEET_TU.BMN_PENGHAPUSAN_DETAIL)).filter(function (d) {
        return String(d['PenghapusanID']) === id && String(d['Status']) === ROW_STATUS.ACTIVE;
      });
      var aMap = {};
      sheetToObjects(openTuSheet(SHEET_TU.BMN_ASET)).forEach(function (a) { aMap[String(a['AsetID'])] = a; });
      var asetList = dRows.map(function (d) {
        var a = aMap[String(d['AsetID'])] || {};
        return {
          asetId: String(d['AsetID'] || ''),
          kodeBarang: String(a['KodeBarang'] || ''),
          nup: String(a['NUP'] || ''),
          namaBarang: String(a['NamaBarang'] || ''),
          merekTipe: String(a['MerekTipe'] || ''),
          nilaiPerolehan: Number(a['NilaiPerolehan'] || 0),
          nilaiBuku: Number(d['NilaiBukuSaatUsul'] || a['NilaiBuku'] || 0),
          kondisi: String(d['KondisiSaatUsul'] || a['Kondisi'] || 'RUSAK_BERAT')
        };
      });
      return {
        success: true,
        data: {
          sumberModul: 'PENGHAPUSAN',
          sumberRefId: id,
          alasan: String(hps['AlasanPenghapusan'] || ''),
          keteranganAlasan: String(hps['KeteranganAlasan'] || ''),
          totalUnit: Number(hps['TotalUnit'] || asetList.length),
          totalNilaiPerolehan: Number(hps['TotalNilaiPerolehan'] || 0),
          totalNilaiBuku: Number(hps['TotalNilaiBuku'] || 0),
          items: asetList
        }
      };
    }

    return { success: false, error: 'Modul sumber tidak didukung: ' + mod };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    nd_monthToRoman: nd_monthToRoman,
    nd_formatNomorNaskah: nd_formatNomorNaskah,
    nd_terbilangRupiah: nd_terbilangRupiah,
    nd_validateSpjChronology: nd_validateSpjChronology
  };
}
