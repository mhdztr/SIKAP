/**
 * utils/Constants.js
 * PATRA (Pengelolaan Anggaran dan Persuratan Tata Usaha) — Subbag Tata Usaha Dit. POA
 */
var SS_NAME = {
  MASTER: 'RadarPOA_Master_DB',
  TU: 'RadarPOA_PATRA_DB',
  PATRA: 'RadarPOA_PATRA_DB'
};

var SHEET_TU = {
  TATA_USAHA: 'TX_TataUsaha',
  PAKET_PROGRES: 'TX_Paket_Progres',
  PEGAWAI: 'TX_TU_Pegawai',
  ANGGARAN_RO: 'TX_Anggaran_RO',
  PEGAWAI_MASTER: 'Master_Pegawai_POA',
  STANDAR_PELATIHAN: 'Master_Standar_Pelatihan',
  PELATIHAN_PEGAWAI: 'TX_TU_Pelatihan_Pegawai',
  BMN_ASET: 'TX_BMN_Aset',
  BMN_PENGHAPUSAN: 'TX_BMN_Penghapusan',
  BMN_PENGHAPUSAN_DETAIL: 'TX_BMN_Penghapusan_Detail',
  BMN_REKAP_SAKTI: 'TX_BMN_Rekap_Sakti',
  BMN_NERACA: 'TX_BMN_Neraca',
  MASTER_LOKASI_UPT: 'Master_Lokasi_UPT',
  MASTER_BMN_KATEGORI: 'Master_BMN_Kategori',
  MASTER_PAKET: 'Master_Paket',
  EVIDENCE: 'TX_Evidence',
  NASKAH_DINAS: 'TX_TU_NaskahDinas'
};

var SHEET_TX = SHEET_TU;

var SHEET_MASTER = {
  USERS: 'Users',
  DIVISI: 'Divisi',
  OPSI: 'Opsi'
};

var SHEET_LOG = {
  APPROVAL_QUEUE: 'Approval_Queue',
  AUDIT_LOG: 'Audit_Log',
  NOTIFICATIONS: 'Notifications'
};

var STD_COLS = [
  'RowID', 'DivisiID', 'Periode', 'SubmittedBy', 'Timestamp',
  'Status', 'SupersedesRowID', 'VoidReason', 'VoidedBy', 'VoidedAt'
];

var ROLE = {
  SUPERADMIN: 'SUPERADMIN',
  DIREKTUR: 'DIREKTUR',
  KADIV: 'KADIV',
  STAF: 'STAF'
};

var USER_STATUS = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  NONAKTIF: 'NONAKTIF'
};

var ROW_STATUS = {
  ACTIVE: 'ACTIVE',
  SUPERSEDED: 'SUPERSEDED',
  VOID: 'VOID'
};

var DIVISI_ID = {
  TU: 'DIV-TU'
};

var PROP_KEY = {
  MASTER_SS_ID: 'MASTER_SS_ID',
  TU_SS_ID: 'TU_SS_ID',
  PATRA_SS_ID: 'PATRA_SS_ID',
  LOG_SS_ID: 'LOG_SS_ID',
  SETUP_COMPLETED: 'SETUP_COMPLETED',
  STNK_PIC_EMAILS: 'STNK_PIC_EMAILS',
  STNK_EMAIL_ENABLED: 'STNK_EMAIL_ENABLED',
  STNK_EMAIL_TRIGGER_ID: 'STNK_EMAIL_TRIGGER_ID',
  STNK_EMAIL_LAST_SENT_DATE: 'STNK_EMAIL_LAST_SENT_DATE',
  STNK_LEAD_DAYS_PAJAK: 'STNK_LEAD_DAYS_PAJAK',
  STNK_LEAD_DAYS_STNK: 'STNK_LEAD_DAYS_STNK',
  REALISASI_SOURCE_ID: 'PATRA_REALISASI_SOURCE_ID',
  REALISASI_SOURCE_URL: 'PATRA_REALISASI_SOURCE_URL',
  REALISASI_LAST_MODIFIED: 'PATRA_REALISASI_LAST_MODIFIED',
  REALISASI_LAST_SYNC_AT: 'PATRA_REALISASI_LAST_SYNC_AT',
  REALISASI_LAST_CHECK_AT: 'PATRA_REALISASI_LAST_CHECK_AT',
  REALISASI_LAST_SYNC_STATUS: 'PATRA_REALISASI_LAST_SYNC_STATUS',
  REALISASI_SYNC_TRIGGER_ID: 'PATRA_REALISASI_SYNC_TRIGGER_ID'
};

var DEFAULT_REALISASI_SOURCE_ID = '1P8fDEJlisQcvH4LdnReZmyoSgSn6PDEe';
var DEFAULT_REALISASI_SOURCE_URL = 'https://docs.google.com/spreadsheets/d/1P8fDEJlisQcvH4LdnReZmyoSgSn6PDEe/edit?usp=sharing&ouid=115880566160181588851&rtpof=true&sd=true';

var EVIDENCE_ROOT_FOLDER = 'POA_Evidence_PATRA';
var EVIDENCE_LIMIT_BYTES = {
  FILE: 15 * 1024 * 1024,
  VIDEO: 50 * 1024 * 1024
};

function getSpreadsheetIds() {
  var props = PropertiesService.getScriptProperties();
  var masterId = props.getProperty(PROP_KEY.MASTER_SS_ID);
  var tuId = props.getProperty(PROP_KEY.TU_SS_ID) || props.getProperty(PROP_KEY.PATRA_SS_ID);

  if (!tuId && !masterId) {
    if (typeof ensureTuSpreadsheet === 'function') {
      try {
        tuId = ensureTuSpreadsheet();
      } catch (e) {
        Logger.log('[getSpreadsheetIds] ensureTuSpreadsheet: ' + e.message);
      }
    }
  }

  var resolvedMaster = masterId || tuId;
  var resolvedTu = tuId || masterId;
  var logId = props.getProperty(PROP_KEY.LOG_SS_ID) || resolvedMaster;

  if (!resolvedMaster && !resolvedTu) {
    throw new Error('[PATRA] Spreadsheet ID belum tersimpan.');
  }

  return {
    masterId: resolvedMaster,
    transaksiId: resolvedTu,
    logId: logId,
    tuId: resolvedTu
  };
}
