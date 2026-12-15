/**
 * tests/stnk_email.test.js
 * Priority #2 (PATRA S-2):
 *   1. Email sent exclusively to STNK_PIC_EMAILS (never Session.getActiveUser().getEmail())
 *   2. Empty STNK_PIC_EMAILS skips without calling MailApp.sendEmail (NO_PIC_EMAILS)
 *   3. Daily deduplication prevents duplicate send on same day unless forceSend: true
 *   4. Vehicle filter includes H-5 pajak, H-20 STNK 5-tahunan, overdue vehicles; excludes non-vehicles & H+60 future vehicles
 *   5. admin_saveStnkNotifConfig validates emails/thresholds and manages daily 07:00 WIB trigger cleanly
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
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function createStnkSandbox(initialAsetRows = [], initialUsers = []) {
  const propsStore = new Map();
  const sentEmails = [];
  const triggers = [];
  const auditLogs = [];
  const notifRows = [];
  let seq = 1;

  const asetHeaders = [
    'RowID', 'DivisiID', 'Periode', 'SubmittedBy', 'Timestamp', 'Status', 'SupersedesRowID', 'VoidReason', 'VoidedBy', 'VoidedAt',
    'AsetID', 'KodeBarang', 'NUP', 'NamaBarang', 'MerekTipe', 'KodeKategori', 'StatusAset',
    'LokasiID', 'LokasiDetailRuangan', 'NoPolisi', 'TglPajakTahunan', 'TglStnkLimaTahunan'
  ];

  const asetSheet = {
    rows: [asetHeaders].concat(initialAsetRows.map((o) => asetHeaders.map((h) => (o[h] !== undefined ? o[h] : '')))),
    getName: () => 'TX_BMN_Aset',
    getDataRange() { return { getValues: () => this.rows }; }
  };

  const userHeaders = ['UserID', 'Nama', 'Email', 'Role', 'Status'];
  const usersSheet = {
    rows: [userHeaders].concat(initialUsers.map((o) => userHeaders.map((h) => (o[h] !== undefined ? o[h] : '')))),
    getName: () => 'Users',
    getDataRange() { return { getValues: () => this.rows }; }
  };

  const notifSheet = {
    rows: [['NotifID', 'UserID', 'Jenis', 'Pesan', 'IsRead', 'CreatedAt']],
    getName: () => 'Notifications',
    appendRow(arr) { notifRows.push(arr.slice()); }
  };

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
    Session: {
      getActiveUser: () => ({ getEmail: () => 'staff.dummy@test.local' })
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k) => (propsStore.has(k) ? propsStore.get(k) : null),
        setProperty: (k, v) => propsStore.set(k, String(v)),
        deleteProperty: (k) => propsStore.delete(k)
      })
    },
    LockService: {
      getScriptLock: () => ({
        waitLock() {},
        releaseLock() {}
      })
    },
    MailApp: {
      sendEmail(msg) { sentEmails.push(msg); }
    },
    ScriptApp: {
      getProjectTriggers: () => triggers.slice(),
      deleteTrigger(t) {
        const idx = triggers.indexOf(t);
        if (idx !== -1) triggers.splice(idx, 1);
      },
      newTrigger(fnName) {
        const builder = {
          _tz: 'UTC',
          _hour: 0,
          timeBased() { return builder; },
          everyDays() { return builder; },
          atHour(h) { builder._hour = h; return builder; },
          inTimezone(tz) { builder._tz = tz; return builder; },
          create() {
            const id = 'TRG-' + (seq++);
            const trg = {
              getUniqueId: () => id,
              getHandlerFunction: () => fnName,
              hour: builder._hour,
              tz: builder._tz
            };
            triggers.push(trg);
            return trg;
          }
        };
        return builder;
      }
    },
    openTuSheet: (name) => (name === 'TX_BMN_Aset' ? asetSheet : { getDataRange: () => ({ getValues: () => [[]] }) }),
    openMasterSheet: (name) => (name === 'Users' ? usersSheet : { getDataRange: () => ({ getValues: () => [[]] }) }),
    openLogSheet: (name) => (name === 'Notifications' ? notifSheet : { appendRow() {} }),
    sheetToObjects,
    _ensureBmnAsetColumns: () => {},
    _requireSession: (token) => {
      if (token === 'TOK-SA') return { userId: 'USR-SA', role: 'SUPERADMIN', status: 'APPROVED' };
      if (token === 'TOK-STAF') return { userId: 'USR-STAF', role: 'STAF', status: 'APPROVED', divisiId: 'DIV-TU' };
      throw new Error('UNAUTHORIZED');
    },
    assertScope: (session, allowed) => {
      if (allowed && allowed.indexOf(session.role) === -1) throw new Error('FORBIDDEN');
    },
    logAudit: (uid, aksi, sheet, rowId, detail) => auditLogs.push({ uid, aksi, sheet, rowId, detail })
  };

  vm.createContext(sandbox);
  ['utils/Constants.js', 'services/BMNService.js', 'services/AdminService.js'].forEach((rel) => {
    vm.runInContext(fs.readFileSync(path.join(ROOT, rel), 'utf8'), sandbox, { filename: rel });
  });

  return { vm: sandbox, propsStore, sentEmails, triggers, auditLogs, notifRows };
}

test('1 & 4. bmn_sendStnkEmailAlerts sends exclusively to STNK_PIC_EMAILS & filters due vehicles accurately', () => {
  const sb = createStnkSandbox([
    {
      RowID: 'R1', Status: 'ACTIVE', StatusAset: 'AKTIF', AsetID: 'AST-1',
      KodeBarang: '3020102003', KodeKategori: 'KAT-KENDARAAN', NamaBarang: 'Mobil Dinas Innova',
      NoPolisi: 'B 1234 KKP', LokasiDetailRuangan: 'Pool Dit. POA',
      TglPajakTahunan: addDaysYmd(5), TglStnkLimaTahunan: addDaysYmd(200)
    },
    {
      RowID: 'R2', Status: 'ACTIVE', StatusAset: 'AKTIF', AsetID: 'AST-2',
      KodeBarang: '3020102003', KodeKategori: 'KAT-KENDARAAN', NamaBarang: 'Motor Patroli NMAX',
      NoPolisi: 'B 9999 POA', LokasiDetailRuangan: 'UPT Jakarta',
      TglPajakTahunan: addDaysYmd(150), TglStnkLimaTahunan: addDaysYmd(20)
    },
    {
      RowID: 'R3', Status: 'ACTIVE', StatusAset: 'AKTIF', AsetID: 'AST-3',
      KodeBarang: '3020102003', KodeKategori: 'KAT-KENDARAAN', NamaBarang: 'Mobil Operasional Avanza',
      NoPolisi: 'B 7777 POA', LokasiDetailRuangan: 'Pool Dit. POA',
      TglPajakTahunan: addDaysYmd(-3), TglStnkLimaTahunan: addDaysYmd(300)
    },
    {
      RowID: 'R4', Status: 'ACTIVE', StatusAset: 'AKTIF', AsetID: 'AST-4',
      KodeBarang: '3020102003', KodeKategori: 'KAT-KENDARAAN', NamaBarang: 'Mobil Cadangan Hilux',
      NoPolisi: 'B 8888 POA', LokasiDetailRuangan: 'Pool Dit. POA',
      TglPajakTahunan: addDaysYmd(60), TglStnkLimaTahunan: addDaysYmd(400)
    },
    {
      RowID: 'R5', Status: 'ACTIVE', StatusAset: 'AKTIF', AsetID: 'AST-5',
      KodeBarang: '3050201001', KodeKategori: 'KAT-ELEKTRONIK', NamaBarang: 'Laptop Kantor',
      NoPolisi: '', TglPajakTahunan: addDaysYmd(2), TglStnkLimaTahunan: ''
    }
  ], [
    { UserID: 'USR-MRW', Nama: 'Pak Marwan', Email: 'marwan@kkp.go.id', Role: 'STAF', Status: 'APPROVED' },
    { UserID: 'USR-DMY', Nama: 'Dummy Login', Email: 'staff.dummy@test.local', Role: 'STAF', Status: 'APPROVED' }
  ]);

  sb.propsStore.set('STNK_EMAIL_ENABLED', 'true');
  sb.propsStore.set('STNK_PIC_EMAILS', 'marwan@kkp.go.id, pancar@kkp.go.id');
  sb.propsStore.set('STNK_LEAD_DAYS_PAJAK', '7');
  sb.propsStore.set('STNK_LEAD_DAYS_STNK', '30');

  const res = sb.vm.bmn_sendStnkEmailAlerts();
  assert.equal(res.success, true);
  assert.equal(res.skipped, false);
  assert.equal(res.sentCount, 3); // R3 (H-3 overdue), R1 (H-5 pajak), R2 (H-20 STNK)
  assert.equal(sb.sentEmails.length, 1);

  const mail = sb.sentEmails[0];
  assert.equal(mail.to, 'marwan@kkp.go.id,pancar@kkp.go.id');
  assert.equal(mail.to.includes('staff.dummy@test.local'), false);
  assert.match(mail.htmlBody, /B 7777 POA/);
  assert.match(mail.htmlBody, /B 1234 KKP/);
  assert.match(mail.htmlBody, /B 9999 POA/);
  assert.equal(mail.htmlBody.includes('B 8888 POA'), false);
  assert.equal(mail.htmlBody.includes('Laptop Kantor'), false);

  // In-app notification must only target PIC BMN user, not staff.dummy
  assert.equal(sb.notifRows.length, 1);
  assert.equal(sb.notifRows[0][1], 'USR-MRW');
});

test('2. Empty STNK_PIC_EMAILS never sends email or falls back to Session user', () => {
  const sb = createStnkSandbox([
    {
      RowID: 'R1', Status: 'ACTIVE', StatusAset: 'AKTIF', AsetID: 'AST-1',
      KodeBarang: '3020102003', KodeKategori: 'KAT-KENDARAAN', NamaBarang: 'Mobil Dinas',
      NoPolisi: 'B 1234 KKP', TglPajakTahunan: addDaysYmd(3)
    }
  ]);
  sb.propsStore.set('STNK_EMAIL_ENABLED', 'true');

  const res = sb.vm.bmn_sendStnkEmailAlerts();
  assert.equal(res.success, false);
  assert.equal(res.skipped, true);
  assert.equal(res.reason, 'NO_PIC_EMAILS');
  assert.equal(sb.sentEmails.length, 0);
});

test('3. Daily deduplication prevents duplicate send unless forceSend is true', () => {
  const sb = createStnkSandbox([
    {
      RowID: 'R1', Status: 'ACTIVE', StatusAset: 'AKTIF', AsetID: 'AST-1',
      KodeBarang: '3020102003', KodeKategori: 'KAT-KENDARAAN', NamaBarang: 'Mobil Dinas',
      NoPolisi: 'B 1234 KKP', TglPajakTahunan: addDaysYmd(3)
    }
  ]);
  sb.propsStore.set('STNK_EMAIL_ENABLED', 'true');
  sb.propsStore.set('STNK_PIC_EMAILS', 'marwan@kkp.go.id');

  const first = sb.vm.bmn_sendStnkEmailAlerts();
  assert.equal(first.skipped, false);
  assert.equal(sb.sentEmails.length, 1);

  const second = sb.vm.bmn_sendStnkEmailAlerts();
  assert.equal(second.success, true);
  assert.equal(second.skipped, true);
  assert.equal(second.reason, 'ALREADY_SENT_TODAY');
  assert.equal(sb.sentEmails.length, 1);

  const forced = sb.vm.bmn_sendStnkEmailAlerts({ forceSend: true, isTest: true });
  assert.equal(forced.success, true);
  assert.equal(forced.skipped, false);
  assert.equal(sb.sentEmails.length, 2);
  assert.match(sb.sentEmails[1].subject, /^\[UJI COBA\]/);
});

test('5. admin_saveStnkNotifConfig validates emails & manages 07:00 WIB trigger lifecycle', () => {
  const sb = createStnkSandbox();

  // RBAC rejects STAF
  const denied = sb.vm.admin_saveStnkNotifConfig('TOK-STAF', { enabled: true, picEmails: 'marwan@kkp.go.id', leadDaysPajak: 7, leadDaysStnk: 30 });
  assert.equal(denied.success, false);
  assert.match(denied.error, /FORBIDDEN/);

  // Invalid email rejected
  const badEmail = sb.vm.admin_saveStnkNotifConfig('TOK-SA', { enabled: true, picEmails: 'marwan@kkp.go.id, bukan-email', leadDaysPajak: 7, leadDaysStnk: 30 });
  assert.equal(badEmail.success, false);
  assert.match(badEmail.error, /bukan-email/);

  // Enabling without any email rejected
  const emptyEn = sb.vm.admin_saveStnkNotifConfig('TOK-SA', { enabled: true, picEmails: '', leadDaysPajak: 7, leadDaysStnk: 30 });
  assert.equal(emptyEn.success, false);

  // Valid enable creates 07:00 Asia/Jakarta trigger
  const saved = sb.vm.admin_saveStnkNotifConfig('TOK-SA', {
    enabled: true,
    picEmails: 'Marwan@kkp.go.id; pancar@kkp.go.id',
    leadDaysPajak: 10,
    leadDaysStnk: 45
  });
  assert.equal(saved.success, true);
  assert.equal(saved.data.enabled, true);
  assert.equal(saved.data.picEmails, 'marwan@kkp.go.id,pancar@kkp.go.id');
  assert.equal(saved.data.leadDaysPajak, 10);
  assert.equal(saved.data.leadDaysStnk, 45);
  assert.equal(saved.data.triggerActive, true);
  assert.equal(sb.triggers.length, 1);
  assert.equal(sb.triggers[0].hour, 7);
  assert.equal(sb.triggers[0].tz, 'Asia/Jakarta');

  // Test email RPC sends exclusively to saved PIC emails
  const tested = sb.vm.admin_testStnkEmailAlert('TOK-SA');
  assert.equal(tested.success, true);
  assert.equal(sb.sentEmails.length, 1);
  assert.equal(sb.sentEmails[0].to, 'marwan@kkp.go.id,pancar@kkp.go.id');

  // Disabling removes trigger
  const disabled = sb.vm.admin_saveStnkNotifConfig('TOK-SA', {
    enabled: false,
    picEmails: 'marwan@kkp.go.id,pancar@kkp.go.id',
    leadDaysPajak: 10,
    leadDaysStnk: 45
  });
  assert.equal(disabled.success, true);
  assert.equal(disabled.data.triggerActive, false);
  assert.equal(sb.triggers.length, 0);
});

test('6. Pajak tahunan otomatis diturunkan dari tanggal & bulan STNK 5 tahunan', () => {
  const sb = createStnkSandbox([
    {
      RowID: 'R10', Status: 'ACTIVE', StatusAset: 'AKTIF', AsetID: 'AST-10',
      KodeBarang: '3020102003', KodeKategori: 'KAT-KENDARAAN', NamaBarang: 'Mobil Dinas Hilux',
      NoPolisi: 'B 5594 TJC', LokasiDetailRuangan: 'Pool Dit. POA',
      TglPajakTahunan: '', TglStnkLimaTahunan: '2031-11-01'
    }
  ]);

  // Hari ini 2026-12-15 -> anniversary berikutnya dengan tanggal & bulan sama (01 Nov) adalah 2027-11-01
  const todayMid = new Date(2026, 11, 15).getTime();
  const derived = sb.vm._bmnDeriveAnnualPajakDueDate('2031-11-01', todayMid);
  assert.equal(derived, '2027-11-01');

  // Jika hari ini sudah lewat 2027-11-01 (mis. 2027-12-01) -> otomatis geser ke 2028-11-01
  const nextCycleMid = new Date(2027, 11, 1).getTime();
  assert.equal(sb.vm._bmnDeriveAnnualPajakDueDate('2031-11-01', nextCycleMid), '2028-11-01');

  // Jika tahun sudah melampaui STNK 5 tahunan -> cap di 2031-11-01
  const nearEndMid = new Date(2031, 9, 1).getTime();
  assert.equal(sb.vm._bmnDeriveAnnualPajakDueDate('2031-11-01', nearEndMid), '2031-11-01');

  // _bmnComputeStnkStatus saat TglPajakTahunan kosong harus mengisi tglPajak dari TglStnkLimaTahunan
  const st = sb.vm._bmnComputeStnkStatus('', '2031-11-01', 'B 5594 TJC', 'Mobil Dinas Hilux');
  assert.equal(st.hasStnkData, true);
  assert.equal(st.pajakDerivedFromStnk, true);
  assert.match(st.tglPajak, /^\d{4}-11-01$/);

  // Bila hari/bulan STNK 5 tahunan jatuh tempo dalam H-5 (tahun 5 tahunan di masa depan),
  // pajak tahunan otomatis ikut terjaring sebagai due alert
  const fiveDaysFromNow = addDaysYmd(5); // YYYY-MM-DD
  const parts = fiveDaysFromNow.split('-');
  const futureFiveYr = `${parseInt(parts[0], 10) + 4}-${parts[1]}-${parts[2]}`;
  const sbDue = createStnkSandbox([
    {
      RowID: 'R11', Status: 'ACTIVE', StatusAset: 'AKTIF', AsetID: 'AST-11',
      KodeBarang: '3020102003', KodeKategori: 'KAT-KENDARAAN', NamaBarang: 'Motor Dinas',
      NoPolisi: 'B 1111 POA', LokasiDetailRuangan: 'Pool',
      TglPajakTahunan: '', TglStnkLimaTahunan: futureFiveYr
    }
  ]);
  const dueList = sbDue.vm._bmnCollectDueStnkVehicles(7, 30);
  assert.equal(dueList.length, 1);
  assert.equal(dueList[0].tglPajakTahunan, fiveDaysFromNow);
  assert.equal(dueList[0].daysToPajak, 5);
});
