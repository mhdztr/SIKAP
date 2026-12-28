/**
 * tests/stnk_ocr_parser.test.js
 * Verifies Indonesian STNK & TBPKP OCR parsing, bilingual sub-label filtering,
 * ISO 3779 VIN normalization, fuel/color/CC/BPKB extraction, wheel detection,
 * and UI field population from real production code in html/Script_Main.html.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');

function loadStnkOcrHarness() {
  const html = fs.readFileSync(path.join(ROOT, 'html/Script_Main.html'), 'utf8');
  const scriptSrc = html.replace(/^\s*<script>\s*/i, '').replace(/\s*<\/script>\s*$/i, '');

  // Ensure entire Script_Main.html parses with zero syntax errors
  new vm.Script(scriptSrc, { filename: 'html/Script_Main.html' });

  const startMarker = '// ── STNK OCR ENGINE (MULTI-PASS, PDF/IMAGE, INDONESIAN PARSER) ──';
  const endMarker = 'function _bmnHandleStnkFile(e)';
  const sIdx = scriptSrc.indexOf(startMarker);
  const eIdx = scriptSrc.indexOf(endMarker);
  assert.ok(sIdx !== -1 && eIdx > sIdx, 'STNK OCR block markers must exist in Script_Main.html');
  const blockSrc = scriptSrc.slice(sIdx, eIdx);

  const elements = {};
  function makeEl(id, initVal) {
    const classes = new Set();
    const listeners = {};
    const el = {
      id,
      value: initVal || '',
      textContent: '',
      innerHTML: '',
      checked: false,
      disabled: false,
      style: {},
      dataset: {},
      classList: {
        add(c) { classes.add(c); },
        remove(c) { classes.delete(c); },
        contains(c) { return classes.has(c); }
      },
      querySelector() { return null; },
      addEventListener(evt, fn) {
        listeners[evt] = listeners[evt] || [];
        listeners[evt].push(fn);
      },
      dispatch(evt) {
        (listeners[evt] || []).forEach((fn) => fn({ target: el }));
      },
      focus() {}
    };
    elements[id] = el;
    return el;
  }

  // Register elements for 'kendaraan' context
  [
    'knd-f-file-stnk', 'knd-stnk-preview-wrap', 'knd-stnk-preview-img', 'knd-stnk-placeholder',
    'knd-btn-scan-stnk', 'knd-stnk-scanning-box', 'knd-stnk-ocr-status', 'knd-stnk-conf-badge',
    'knd-stnk-ocr-missing', 'knd-stnk-ocr-detail', 'knd-f-nopol', 'knd-f-tgl-pajak',
    'knd-f-tgl-stnk', 'knd-flag-nopol', 'knd-flag-pajak', 'knd-flag-stnk',
    'knd-f-stnk-verified', 'knd-f-merek', 'knd-f-nama', 'knd-f-rangka',
    'knd-f-mesin', 'knd-f-tahun', 'knd-f-warna', 'knd-f-bpkb',
    'knd-f-pemegang-nama', 'knd-f-np', 'knd-f-kode', 'knd-f-jenis'
  ].forEach((id) => makeEl(id, ''));

  const wheelCalls = [];
  const sandbox = {
    console,
    Date,
    Math,
    RegExp,
    Array,
    Object,
    String,
    Number,
    parseInt,
    parseFloat,
    isNaN,
    setInterval: () => 1,
    clearInterval: () => {},
    Promise,
    window: {},
    document: {
      getElementById(id) { return elements[id] || null; },
      createElement() { return { getContext() { return {}; } }; }
    },
    _esc(s) {
      return String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    },
    _simanpoaSetFormWheel(wheel, updateKode) {
      wheelCalls.push({ wheel, updateKode });
      elements['knd-f-jenis'].value = wheel;
      if (updateKode) {
        const curKode = elements['knd-f-kode'].value;
        if (!curKode || curKode === '3020102003' || curKode === '3020104001') {
          elements['knd-f-kode'].value = wheel === 'RODA_2' ? '3020104001' : '3020102003';
        }
      }
    }
  };
  vm.createContext(sandbox);
  vm.runInContext(blockSrc, sandbox, { filename: 'stnk_ocr_block.js' });

  return { sandbox, elements, wheelCalls };
}

test('Case 1: Parses real columnar Google Drive OCR STNK (B 5594 TJC) without English sub-label pollution', () => {
  const { sandbox, elements, wheelCalls } = loadStnkOcrHarness();
  const rawUserOcr = [
    'KEPOLISIAN NEGARA REPUBLIK INDONESIA INDONESIAN NATIONAL POLICE',
    'JANKARIA. ON BEHALF OF HEAD REGIONAL POLICE',
    '04 NOP',
    'M10184035/MJ/202 OREKTUR LALU LINTAS',
    'No.',
    'SURAT TANDA NOMOR KENDARAAN BERMOTOR VEHICLE REGISTRATION CERTIFICATE',
    'B 5594 TJC',
    'YUNAN KURNIA EDY',
    'NIK/NPWP/NIB/KITAS/KITAP',
    'ID CARD NUMBER/COMPANY REGISTRATION NUMBER',
    'TRAFFIC POLICE DIRECTOR',
    'METROUSE JAYA',
    '31790906056*****',
    'X18',
    'KEPALA',
    'PUT',
    'RAT',
    'LALU LINT',
    'ANA',
    'ST',
    'STNK',
    'PENGESAHAN VALIDATION',
    'FIRMAN DARMANSYAH, S.I.K. KOMBI & POL NRP 74120667',
    '1',
    '2',
    '3',
    '4',
    'NRKB',
    'VEHICLE REGISTRATION NUMBER',
    'NAMA PEMILIK',
    'NAME OF OWNER',
    'ALAMAT',
    'ADDRESS',
    'MEREK',
    'BRAND',
    'TIPE & TIPE DAGANG',
    'TYPE',
    'JENIS',
    'CATEGORY',
    'MODEL',
    'MODEL',
    'TAHUN PEMBUATAN',
    'MANUFACTURED YEAR',
    'ISI SILINDER/DAYA LISTRIK',
    'CYLINDER CAPACITY/ELECTRICAL POWER',
    'JL DALANG NO.37 RT8/5 MUNJUL JAKTIM',
    'HONDA',
    'V1J02032L1 AT SEPEDA MOTOR SPD. MOTOR',
    '2021',
    'POLR',
    '00157 CC',
    'NOMOR RANGKA/NIK/VIN: MHIKF7117MK152918',
    'VEHICLE IDENTITY NUMBER',
    'NOMOR MESINMOTOR PENGGERAK: KF71E1152826',
    'ENGINE NUMBER',
    'PO',
    'WARNA',
    'COLOR',
    'WARNA TNKP',
    'TAHUN REGISTRASI C',
    'PUTIH',
    '2021',
    'BAILAN BAKAR/SUMBER ENERGI BENES',
    'FUEL TYPE/ENERGY SOURCE',
    'LICENSE PLATE COLOR',
    'REGISTRATION YEAR',
    'NOMOR BPKB',
    'VEHICLE OWNERSHIP COWBERR02399390',
    'NOMOR PENDATTATAN',
    'REGISTRATION QUEUE NUMBER',
    '0205/U16/011121',
    'OLEE',
    'STNK',
    'KODE LOKASD4906MW1111Y',
    'LOCATION CODE',
    'BERLAKU SAMPAI DATE OF EXPIRE',
    '01-11-2031',
    'DAL'
  ].join('\n');

  const parsed = sandbox._stnkMergeParsed(null, sandbox._stnkParseIndonesianText(rawUserOcr, null));
  parsed.ocrEngine = 'Google Drive Vision OCR';

  assert.equal(parsed.docContext, 'STNK');
  assert.equal(parsed.noPolisi, 'B 5594 TJC');
  assert.equal(parsed.namaPemilik, 'YUNAN KURNIA EDY');
  assert.equal(parsed.merk, 'HONDA');
  assert.equal(parsed.tipe, 'V1J02032L1 AT');
  assert.equal(parsed.jenis, 'SEPEDA MOTOR');
  assert.equal(parsed.model, 'SPD. MOTOR');
  assert.equal(parsed.tahunPembuatan, '2021');
  assert.equal(parsed.isiSilinder, '157 CC');
  assert.equal(parsed.noRangka, 'MH1KF7117MK152918');
  assert.equal(parsed.noMesin, 'KF71E1152826');
  assert.equal(parsed.noBpkb, 'R02399390');
  assert.equal(parsed.warna, 'PUTIH');
  assert.equal(parsed.warnaTnkb, 'PUTIH');
  assert.equal(parsed.bahanBakar, 'BENSIN');
  assert.equal(parsed.tglStnkLimaTahunan, '2031-11-01');
  assert.match(parsed.tglPajakTahunan, /^\d{4}-11-01$/);
  assert.equal(parsed.tglPajakTahunanDerivedFromStnk, true);

  elements['knd-f-kode'].value = '3020102003';
  sandbox._stnkApplyResultToUi('kendaraan', parsed, null);

  assert.equal(elements['knd-f-nopol'].value, 'B 5594 TJC');
  assert.equal(elements['knd-f-nama'].value, 'SEPEDA MOTOR HONDA V1J02032L1 AT');
  assert.equal(elements['knd-f-merek'].value, 'HONDA V1J02032L1 AT');
  assert.equal(elements['knd-f-rangka'].value, 'MH1KF7117MK152918');
  assert.equal(elements['knd-f-mesin'].value, 'KF71E1152826');
  assert.equal(elements['knd-f-tahun'].value, '2021');
  assert.equal(elements['knd-f-warna'].value, 'PUTIH · 157 CC · BENSIN');
  assert.equal(elements['knd-f-bpkb'].value, 'R02399390');
  assert.equal(elements['knd-f-tgl-stnk'].value, '2031-11-01');
  assert.equal(elements['knd-f-kode'].value, '3020104001');
  assert.equal(elements['knd-f-stnk-verified'].checked, true);
  assert.equal(wheelCalls.at(-1).wheel, 'RODA_2');
  assert.ok(elements['knd-stnk-conf-badge'].textContent.includes('Terbaca Lengkap'));
  assert.ok(elements['knd-stnk-ocr-detail'].innerHTML.includes('R02399390'));
});

test('Case 2: Inline Mobil Dinas STNK does not confuse header print date or MOTOR PENGGERAK', () => {
  const { sandbox, elements } = loadStnkOcrHarness();
  const rawCar = [
    'KEPOLISIAN NEGARA REPUBLIK INDONESIA',
    'JAKARTA, 15 MEI 2024',
    'SURAT TANDA NOMOR KENDARAAN BERMOTOR',
    'NRKB : B 1042 PQA',
    'VEHICLE REGISTRATION NUMBER',
    'NAMA PEMILIK : DITJEN PSDKP KKP',
    'NAME OF OWNER',
    'ALAMAT : JL MEDAN MERDEKA TIMUR NO 16',
    'ADDRESS',
    'MEREK : TOYOTA',
    'BRAND',
    'TIPE & TIPE DAGANG : KIJANG INNOVA 2.4 G A/T',
    'TYPE',
    'JENIS : MOBIL PENUMPANG',
    'CATEGORY',
    'MODEL : MINIBUS',
    'MODEL',
    'TAHUN PEMBUATAN : 2023',
    'MANUFACTURED YEAR',
    'ISI SILINDER/DAYA LISTRIK : 02393 CC',
    'NOMOR RANGKA/NIK/VIN : MHFJW8EM5P1234567',
    'NOMOR MESIN/MOTOR PENGGERAK : 2GDC123456',
    'WARNA : HITAM METALIK',
    'COLOR',
    'BAHAN BAKAR/SUMBER ENERGI : SOLAR',
    'WARNA TNKB : MERAH',
    'TAHUN REGISTRASI : 2023',
    'NOMOR BPKB : S-09876543',
    'BERLAKU SAMPAI/DATE OF EXPIRE : 15-05-2029'
  ].join('\n');

  const parsed = sandbox._stnkMergeParsed(null, sandbox._stnkParseIndonesianText(rawCar, null));
  assert.equal(parsed.docContext, 'STNK');
  assert.equal(parsed.noPolisi, 'B 1042 PQA');
  assert.equal(parsed.namaPemilik, 'DITJEN PSDKP KKP');
  assert.equal(parsed.merk, 'TOYOTA');
  assert.equal(parsed.tipe, 'KIJANG INNOVA 2.4 G A/T');
  assert.equal(parsed.jenis, 'MOBIL PENUMPANG');
  assert.equal(parsed.model, 'MINIBUS');
  assert.equal(parsed.tahunPembuatan, '2023');
  assert.equal(parsed.isiSilinder, '2393 CC');
  assert.equal(parsed.noRangka, 'MHFJW8EM5P1234567');
  assert.equal(parsed.noMesin, '2GDC123456');
  assert.equal(parsed.noBpkb, 'S-09876543');
  assert.equal(parsed.warna, 'HITAM METALIK');
  assert.equal(parsed.bahanBakar, 'SOLAR');
  assert.equal(parsed.warnaTnkb, 'MERAH');
  assert.equal(parsed.tglStnkLimaTahunan, '2029-05-15');
  assert.match(parsed.tglPajakTahunan, /^\d{4}-05-15$/);
  assert.equal(parsed.tglPajakTahunanDerivedFromStnk, true);

  elements['knd-f-kode'].value = '3020102003';
  sandbox._stnkApplyResultToUi('kendaraan', parsed, null);
  assert.equal(elements['knd-f-jenis'].value, 'RODA_4');
  assert.equal(elements['knd-f-kode'].value, '3020102003');
  assert.equal(elements['knd-f-warna'].value, 'HITAM METALIK · 2393 CC · SOLAR');
});

test('Case 3: Electric Vehicle STNK & TBPKP Notice Pajak parsing', () => {
  const { sandbox } = loadStnkOcrHarness();
  const evRaw = [
    'SURAT TANDA NOMOR KENDARAAN BERMOTOR',
    'NRKB : B 1888 EV',
    'MEREK',
    'BRAND',
    'HYUNDAI',
    'TIPE & TIPE DAGANG',
    'TYPE',
    'IONIQ 5 SIGNATURE',
    'JENIS : MOBIL PENUMPANG',
    'TAHUN PEMBUATAN : 2024',
    'ISI SILINDER/DAYA LISTRIK : 160 KW',
    'BAHAN BAKAR/SUMBER ENERGI : LISTRIK',
    'WARNA : PUTIH',
    'WARNA TNKB : HITAM',
    'BERLAKU SAMPAI : 10-08-2029'
  ].join('\n');

  const evParsed = sandbox._stnkMergeParsed(null, sandbox._stnkParseIndonesianText(evRaw, null));
  assert.equal(evParsed.merk, 'HYUNDAI');
  assert.equal(evParsed.tipe, 'IONIQ 5 SIGNATURE');
  assert.equal(evParsed.isiSilinder, '160 KW');
  assert.equal(evParsed.bahanBakar, 'LISTRIK');
  assert.equal(evParsed.tglStnkLimaTahunan, '2029-08-10');

  const tbpkpRaw = [
    'PEMERINTAH PROVINSI DKI JAKARTA',
    'SURAT KETETAPAN PAJAK DAERAH PKB/BBN-KB DAN SWDKLLJ',
    'TANDA BUKTI PELUNASAN KEWAJIBAN PEMBAYARAN',
    'NO. KOHIR : 12345678',
    'NOMOR POLISI : B 1042 PQA',
    'NAMA PEMILIK : KEMENTERIAN KELAUTAN DAN PERIKANAN',
    'MERK / TYPE : DAIHATSU / F601RV-GMMFJJ',
    'TAHUN BUAT : 2020',
    'ISI SILINDER : 1496 CC',
    'WARNA : HITAM',
    'BAHAN BAKAR : BENSIN',
    'NO. RANGKA : MHKM5EA3JJK012345',
    'NO. MESIN : 2NRFE12345',
    'JUMLAH YANG HARUS DIBAYAR : Rp 3.450.000',
    'BERLAKU SAMPAI : 20-08-2027'
  ].join('\n');

  const tbpkpParsed = sandbox._stnkMergeParsed(null, sandbox._stnkParseIndonesianText(tbpkpRaw, null));
  assert.equal(tbpkpParsed.docContext, 'TBPKP');
  assert.equal(tbpkpParsed.noPolisi, 'B 1042 PQA');
  assert.equal(tbpkpParsed.merk, 'DAIHATSU');
  assert.equal(tbpkpParsed.tipe, 'F601RV-GMMFJJ');
  assert.equal(tbpkpParsed.tahunPembuatan, '2020');
  assert.equal(tbpkpParsed.isiSilinder, '1496 CC');
  assert.equal(tbpkpParsed.noRangka, 'MHKM5EA3JJK012345');
  assert.equal(tbpkpParsed.noMesin, '2NRFE12345');
  assert.equal(tbpkpParsed.totalPajakRp, 'Rp 3.450.000');
  assert.equal(tbpkpParsed.tglPajakTahunan, '2027-08-20');
  assert.equal(tbpkpParsed.tglStnkLimaTahunan, '');
});

test('Case 4: Re-scanning updates OCR-filled fields while preserving manual user edits', () => {
  const { sandbox, elements } = loadStnkOcrHarness();
  const parsed1 = sandbox._stnkMergeParsed(null, sandbox._stnkParseIndonesianText([
    'SURAT TANDA NOMOR KENDARAAN BERMOTOR',
    'NRKB : B 1111 AAA',
    'MEREK : HONDA',
    'TIPE : BEAT',
    'JENIS : SEPEDA MOTOR',
    'TAHUN PEMBUATAN : 2020',
    'ISI SILINDER : 110 CC',
    'BAHAN BAKAR : BENSIN',
    'WARNA : HITAM',
    'NOMOR RANGKA : MH1JF1234KK000001',
    'NOMOR MESIN : JF12E0000001',
    'BERLAKU SAMPAI : 01-02-2030'
  ].join('\n'), null));

  sandbox._stnkApplyResultToUi('kendaraan', parsed1, null);
  assert.equal(elements['knd-f-merek'].value, 'HONDA BEAT');
  assert.equal(elements['knd-f-tahun'].value, '2020');

  // User manually edits merek, leaves tahun untouched (still OCR-filled)
  elements['knd-f-merek'].value = 'HONDA BEAT DELUXE CUSTOM';
  elements['knd-f-merek'].dispatch('input');

  const parsed2 = sandbox._stnkMergeParsed(null, sandbox._stnkParseIndonesianText([
    'SURAT TANDA NOMOR KENDARAAN BERMOTOR',
    'NRKB : B 5594 TJC',
    'MEREK : HONDA',
    'TIPE : V1J02Q32L1 AT',
    'JENIS : SEPEDA MOTOR',
    'TAHUN PEMBUATAN : 2021',
    'ISI SILINDER : 00157 CC',
    'BAHAN BAKAR : BENSIN',
    'WARNA : PUTIH',
    'NOMOR RANGKA : MH1KF7117MK152918',
    'NOMOR MESIN : KF71E1152826',
    'BERLAKU SAMPAI : 01-11-2031'
  ].join('\n'), null));

  sandbox._stnkApplyResultToUi('kendaraan', parsed2, null);
  assert.equal(elements['knd-f-merek'].value, 'HONDA BEAT DELUXE CUSTOM');
  assert.equal(elements['knd-f-tahun'].value, '2021');
  assert.equal(elements['knd-f-rangka'].value, 'MH1KF7117MK152918');
});
