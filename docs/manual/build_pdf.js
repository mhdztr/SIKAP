/**
 * docs/manual/build_pdf.js
 * Two-pass HTML/CSS -> Chromium PDF generator for Panduan Pengguna PATRA (v1.0, 2026).
 * Clean editorial book typography: Roman chapters (I, II, III), numeric subsections (2.1, 2.2),
 * structured index columns, generous header breathing room, and compact balanced page flow.
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

let pw;
for (const p of ['/tmp/patra-pw/node_modules/playwright', '/home/pinefeast/node_modules/playwright', 'playwright']) {
  try { pw = require(p); break; } catch (_) { }
}
if (!pw) throw new Error('Playwright tidak ditemukan.');

const ROOT_DIR = path.resolve(__dirname, '../..');
const MANUAL_DIR = __dirname;
const OUTPUT_PDF = path.join(MANUAL_DIR, 'Panduan_Pengguna_PATRA_v1.0_2026.pdf');
const TMP_FILES = {
  pass1Front: path.join(MANUAL_DIR, '.pass1_front_tmp.pdf'),
  pass1Body: path.join(MANUAL_DIR, '.pass1_body_tmp.pdf'),
  pass2Cover: path.join(MANUAL_DIR, '.pass2_cover_tmp.pdf'),
  pass2Front: path.join(MANUAL_DIR, '.pass2_front_tmp.pdf'),
  pass2Body: path.join(MANUAL_DIR, '.pass2_body_tmp.pdf')
};

function toLowerRoman(num) {
  const numerals = [
    [1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'],
    [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'],
    [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']
  ];
  let n = num;
  let out = '';
  for (const [val, sym] of numerals) {
    while (n >= val) {
      out += sym;
      n -= val;
    }
  }
  return out || String(num);
}

const manualData = require('./content/sections.js');

// -----------------------------------------------------------------------------
// 1. Extract Authentic Assets Directly From PATRA Source Files
// -----------------------------------------------------------------------------
function extractPatraAssets() {
  const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'html/Index.html'), 'utf8');
  const styleHtml = fs.readFileSync(path.join(ROOT_DIR, 'html/Style.html'), 'utf8');

  const psdkpMatch = indexHtml.match(/src="(data:image\/png;base64,[^"]+)"/);
  const batikDarkMatch = styleHtml.match(/\.auth-screen::after[\s\S]*?background-image:\s*url\("(data:image\/svg\+xml,[^"]+)"\)/);
  const batikWhiteMatch = styleHtml.match(/\.topbar-inner::before[\s\S]*?background-image:\s*url\("(data:image\/svg\+xml,[^"]+)"\)/);

  const editorialPath = path.join(MANUAL_DIR, 'assets/cover_editorial.jpg');
  const coverEditorialUri = fs.existsSync(editorialPath)
    ? 'data:image/jpeg;base64,' + fs.readFileSync(editorialPath).toString('base64')
    : '';

  return {
    psdkpLogo: psdkpMatch ? psdkpMatch[1] : '',
    batikDarkUri: batikDarkMatch ? batikDarkMatch[1] : '',
    batikWhiteUri: batikWhiteMatch ? batikWhiteMatch[1] : '',
    coverEditorialUri
  };
}

function imgToDataUri(relPath) {
  const full = path.join(MANUAL_DIR, relPath);
  if (!fs.existsSync(full)) {
    console.warn('[WARN] Missing screenshot:', full);
    return '';
  }
  const ext = path.extname(full).toLowerCase() === '.jpg' ? 'jpeg' : 'png';
  return `data:image/${ext};base64,${fs.readFileSync(full).toString('base64')}`;
}

// -----------------------------------------------------------------------------
// 2. Parse Sections to Build Structured Index Metadata & Inject Anchors
// -----------------------------------------------------------------------------
function prepareDocumentStructure(sections) {
  const tocEntries = [];
  const tableEntries = [];
  const figureEntries = [];

  let tableNum = 0;
  let figNum = 0;

  const processedSections = sections.map((sec) => {
    tocEntries.push({
      anchor: `TOC_${sec.id}`,
      level: 1,
      code: sec.roman || '',
      title: sec.tocTitle
    });

    let body = sec.body;

    body = body.replace(/src="(screenshots\/[^"]+)"/g, (m, rel) => {
      const uri = imgToDataUri(rel);
      return uri ? `src="${uri}"` : m;
    });

    body = body.replace(
      /<h3\s+id="([^"]+)"\s+data-toc-code="([^"]+)"\s+data-toc-title="([^"]+)">([\s\S]*?)<\/h3>/g,
      (m, id, code, title) => {
        const anchor = `TOC_${id}`;
        tocEntries.push({ anchor, level: 2, code, title });
        return `<h3 id="${id}" data-anchor="${anchor}"><span class="sub-num">${code}</span>${title}</h3>`;
      }
    );

    body = body.replace(
      /<div class="table-block" data-table-title="([^"]+)">/g,
      (m, title) => {
        tableNum++;
        const anchor = `TBL_${tableNum}`;
        tableEntries.push({ anchor, code: `Tabel ${tableNum}`, title });
        return `<div class="table-block" data-anchor="${anchor}">`;
      }
    );

    body = body.replace(
      /<div class="figure-block" data-figure-title="([^"]+)">/g,
      (m, title) => {
        figNum++;
        const anchor = `FIG_${figNum}`;
        figureEntries.push({ anchor, code: `Gambar ${figNum}`, title });
        return `<div class="figure-block" data-anchor="${anchor}">`;
      }
    );

    return Object.assign({}, sec, { body });
  });

  return { processedSections, tocEntries, tableEntries, figureEntries };
}

// -----------------------------------------------------------------------------
// 3. Render HTML Document Part ('cover' | 'front' | 'body')
// -----------------------------------------------------------------------------
function renderHtml(assets, doc, pageMap, includeMarkers, mode) {
  const { meta } = manualData;
  const heroShot = imgToDataUri('screenshots/04_anggaran_dashboard.png');
  const secondaryShot = imgToDataUri('screenshots/26_modal_nd_composer.png');

  const markerHtml = (anchor) =>
    includeMarkers ? `<span class="pdf-anchor-marker">@@${anchor}@@</span>` : '';

  const pnum = (anchor, fallback = '00') =>
    pageMap && pageMap[anchor] ? String(pageMap[anchor]) : fallback;

  const frontTocRows = [
    { code: '', label: 'Daftar Isi', level: 0, page: pnum('FRONT_TOC', 'i') },
    { code: '', label: 'Daftar Tabel', level: 0, page: pnum('FRONT_TABLES', 'ii') },
    { code: '', label: 'Daftar Gambar', level: 0, page: pnum('FRONT_FIGURES', 'iii') },
    ...doc.tocEntries.map((e) => ({
      code: e.code,
      label: e.title,
      level: e.level,
      page: pnum(e.anchor, '00')
    }))
  ];

  const renderTocRows = (rows) =>
    rows
      .map((r) => {
        if (r.level === 0) {
          return `
      <div class="toc-row toc-lvl-0">
        <span class="toc-label">${r.label}</span>
        <span class="toc-dots"></span>
        <span class="toc-page">${r.page}</span>
      </div>`;
        }
        if (r.level === 1) {
          return `
      <div class="toc-row toc-lvl-1">
        <span class="toc-code toc-code-ch">${r.code}</span>
        <span class="toc-label">${r.label}</span>
        <span class="toc-dots"></span>
        <span class="toc-page">${r.page}</span>
      </div>`;
        }
        return `
      <div class="toc-row toc-lvl-2">
        <span class="toc-code toc-code-sub">${r.code}</span>
        <span class="toc-label">${r.label}</span>
        <span class="toc-dots"></span>
        <span class="toc-page">${r.page}</span>
      </div>`;
      })
      .join('');

  const renderRefRows = (rows, codeClass) =>
    rows
      .map(
        (r) => `
      <div class="toc-row toc-ref-row">
        <span class="toc-code ${codeClass}">${r.code}</span>
        <span class="toc-label">${r.title}</span>
        <span class="toc-dots"></span>
        <span class="toc-page">${pnum(r.anchor, '00')}</span>
      </div>`
      )
      .join('');

  const sectionsHtml = doc.processedSections
    .map((sec, idx) => {
      let body = sec.body;
      if (includeMarkers) {
        body = body.replace(/data-anchor="([^"]+)">/g, (m, anc) => `${m}${markerHtml(anc)}`);
      }
      const needsBreak = idx > 0 && sec.pageBreakBefore;
      return `
      <section class="chapter ${needsBreak ? 'page-break' : ''}">
        <h2 class="chapter-title">${markerHtml('TOC_' + sec.id)}<span class="ch-num">${sec.roman}</span>${sec.heading}</h2>
        ${body}
      </section>`;
    })
    .join('\n');

  const pageCounterExpr = mode === 'front' ? 'counter(page, lower-roman)' : 'counter(page)';
  const pageRuleCss = mode === 'cover'
    ? `
    @page {
      size: A4 portrait;
      margin: 0;
      @top-right { content: none; }
      @bottom-left { content: none; border: none; }
      @bottom-right { content: none; border: none; }
    }`
    : `
    @page {
      size: A4 portrait;
      margin: 26mm 21mm 23mm 21mm;

      @top-right {
        content: "Panduan Pengguna PATRA";
        font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
        font-size: 7.8pt;
        font-weight: 500;
        color: #94A3B8;
        margin-top: 9mm;
        margin-bottom: 10mm;
        vertical-align: top;
        white-space: nowrap;
      }

      @bottom-left {
        content: "Subbagian Tata Usaha, Direktorat POA";
        font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
        font-size: 7.9pt;
        font-weight: 500;
        color: #64748B;
        border-top: 0.5pt solid #CBD5E1;
        padding-top: 5.5pt;
        margin-bottom: 9mm;
        width: 152mm;
        vertical-align: top;
        white-space: nowrap;
      }

      @bottom-right {
        content: ${pageCounterExpr};
        font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
        font-size: 9pt;
        font-weight: 700;
        color: #064E3B;
        border-top: 1.8pt solid #D97706;
        padding-top: 4.5pt;
        margin-bottom: 9mm;
        width: 16mm;
        text-align: right;
        vertical-align: top;
        white-space: nowrap;
      }
    }

    @page backcover {
      size: A4 portrait;
      margin: 0;
      @top-right { content: none; }
      @bottom-left { content: none; border: none; }
      @bottom-right { content: none; border: none; }
    }`;

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <title>Panduan Pengguna PATRA (v1.0, 2026)</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400;1,500&display=swap" rel="stylesheet">
  <style>
    :root {
      --jade-dark: #043225;
      --jade: #064E3B;
      --jade-mid: #065F46;
      --teal: #0D9488;
      --gold: #D97706;
      --ink: #0F172A;
      --ink-sec: #334155;
      --ink-muted: #64748B;
      --rule: #E2E8F0;
      --rule-strong: #CBD5E1;
      --paper: #FFFFFF;
    }

    * { box-sizing: border-box; }

    /* ================================================================
       PAGE GEOMETRY & BREATHABLE EDITORIAL HEADER / FOOTER
       ================================================================ */
    ${pageRuleCss}

    html, body {
      margin: 0;
      padding: 0;
      font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      color: var(--ink);
      font-size: 9.5pt;
      line-height: 1.6;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    .pdf-anchor-marker {
      position: absolute;
      left: 0;
      top: 0;
      font-size: 4pt;
      color: #FEFEFE;
      line-height: 1;
      letter-spacing: 0;
      font-weight: 400;
      pointer-events: none;
    }
    .chapter-title, h3, .table-block, .figure-block, .front-title {
      position: relative;
    }

    /* ================================================================
       COVER: RESTRAINED EDITORIAL PATRA COVER (UNNUMBERED)
       ================================================================ */
    .cover-page {
      position: relative;
      width: 210mm;
      height: 297mm;
      overflow: hidden;
      background: #FFFFFF;
      display: flex;
      flex-direction: column;
    }

    .cover-top {
      position: relative;
      height: 122mm;
      background: #064E3B;
      color: #FFFFFF;
      padding: 15mm 18mm 14mm 18mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      overflow: hidden;
      flex-shrink: 0;
    }

    .cover-top-batik {
      position: absolute;
      inset: 0;
      background-image: url("${assets.batikWhiteUri}");
      background-size: 72px 72px;
      background-repeat: repeat;
      opacity: 0.50;
      -webkit-mask-image: linear-gradient(112deg, rgba(0,0,0,0.68) 0%, rgba(0,0,0,0.24) 52%, transparent 88%);
      mask-image: linear-gradient(112deg, rgba(0,0,0,0.68) 0%, rgba(0,0,0,0.24) 52%, transparent 88%);
      z-index: 0;
    }

    /* Large Half-Bleed Faded Editorial Emblem at Right Edge */
    .cover-editorial-art {
      position: absolute;
      top: 50%;
      right: -68mm;
      transform: translateY(-50%);
      width: 168mm;
      height: 168mm;
      object-fit: contain;
      opacity: 0.44;
      z-index: 1;
      pointer-events: none;
      -webkit-mask-image: radial-gradient(circle at 58% 50%, rgba(0,0,0,1) 26%, rgba(0,0,0,0.62) 56%, transparent 84%);
      mask-image: radial-gradient(circle at 58% 50%, rgba(0,0,0,1) 26%, rgba(0,0,0,0.62) 56%, transparent 84%);
    }

    .cover-brand {
      position: relative;
      z-index: 2;
      display: flex;
      align-items: center;
      gap: 4mm;
    }
    .cover-crest {
      height: 14.5mm;
      width: auto;
      display: block;
      object-fit: contain;
      filter: url(#psdkp-crest-outline);
    }
    .cover-org-main {
      font-size: 9.6pt;
      font-weight: 700;
      color: #FFFFFF;
      line-height: 1.3;
    }
    .cover-org-sub {
      font-size: 8.2pt;
      font-weight: 400;
      color: rgba(236, 253, 245, 0.85);
      line-height: 1.3;
    }

    .cover-title-block {
      position: relative;
      z-index: 2;
      max-width: 140mm;
    }
    .cover-wordmark {
      font-size: 54pt;
      font-weight: 800;
      letter-spacing: -0.035em;
      line-height: 0.96;
      color: #FFFFFF;
      margin: 0 0 3.2mm 0;
    }
    .cover-subtitle {
      font-size: 13.5pt;
      font-weight: 500;
      color: #ECFDF5;
      line-height: 1.36;
      margin: 0 0 5mm 0;
    }
    .cover-doc-meta {
      font-size: 8.8pt;
      font-weight: 500;
      color: rgba(236, 253, 245, 0.80);
      font-variant-numeric: tabular-nums;
    }

    .cover-gold-rule {
      height: 1.6pt;
      width: 100%;
      background: #D97706;
      flex-shrink: 0;
    }

    .cover-bottom {
      position: relative;
      flex: 1;
      padding: 11mm 18mm 11mm 18mm;
      background: #FAFBF9;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      overflow: hidden;
    }
    .cover-bottom-batik {
      position: absolute;
      inset: 0;
      background-image: url("${assets.batikDarkUri}");
      background-size: 80px 80px;
      background-repeat: repeat;
      opacity: 0.56;
      -webkit-mask-image: radial-gradient(ellipse 84% 76% at 12% 90%, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.34) 55%, transparent 94%);
      mask-image: radial-gradient(ellipse 84% 76% at 12% 90%, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.34) 55%, transparent 94%);
      z-index: 0;
    }

    .cover-showcase {
      position: relative;
      z-index: 2;
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: center;
    }
    .cover-lead {
      font-size: 9.5pt;
      color: var(--ink-sec);
      line-height: 1.58;
      max-width: 148mm;
      margin: 0 0 7mm 0;
    }

    /* Layered Editorial UI Showcase (Primary Dashboard + Secondary Peek Card) */
    .cover-stage-stack {
      position: relative;
      width: 100%;
      height: 109mm;
    }
    .cover-screen-secondary {
      position: absolute;
      top: 0;
      right: 0;
      width: 64%;
      background: #FFFFFF;
      border: 0.75pt solid #CBD5E1;
      border-radius: 6px;
      overflow: hidden;
      box-shadow: 0 12px 28px -10px rgba(4, 50, 37, 0.14);
      z-index: 1;
    }
    .cover-screen-secondary img {
      display: block;
      width: 100%;
      height: 62mm;
      object-fit: cover;
      object-position: top center;
    }
    .cover-screen-primary {
      position: absolute;
      bottom: 0;
      left: 0;
      width: 82%;
      background: #FFFFFF;
      border: 0.8pt solid #CBD5E1;
      border-radius: 6px;
      overflow: hidden;
      box-shadow: 0 20px 42px -12px rgba(4, 50, 37, 0.20), 0 2px 6px rgba(15, 23, 42, 0.05);
      z-index: 2;
    }
    .cover-screen-primary img {
      display: block;
      width: 100%;
      height: auto;
      max-height: 89mm;
      object-fit: contain;
      object-position: top center;
      background: #FFFFFF;
    }

    .cover-foot {
      position: relative;
      z-index: 2;
      padding-top: 4.5mm;
      border-top: 0.6pt solid #CBD5E1;
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      font-size: 8.6pt;
    }
    .cover-foot-unit {
      font-weight: 600;
      color: var(--jade);
    }
    .cover-foot-year {
      font-weight: 600;
      color: var(--ink-muted);
      font-variant-numeric: tabular-nums;
    }

    /* ================================================================
       FRONT MATTER — STRUCTURED COLUMNS WITH DISTINCT PREFIXES
       ================================================================ */
    .front-page + .front-page {
      page-break-before: always;
    }
    .front-title {
      font-size: 15pt;
      font-weight: 800;
      color: var(--jade);
      letter-spacing: -0.02em;
      margin: 0 0 6.5mm 0;
      padding-bottom: 2.5mm;
      border-bottom: 0.8pt solid #CBD5E1;
    }

    .toc-list {
      display: flex;
      flex-direction: column;
      gap: 1.7mm;
    }
    .toc-list-compact {
      gap: 0.95mm;
    }
    .toc-row {
      display: flex;
      align-items: baseline;
      font-size: 8.85pt;
      line-height: 1.4;
    }
    .toc-lvl-0 {
      font-weight: 700;
      color: var(--ink);
    }
    .toc-lvl-1 {
      font-weight: 700;
      color: var(--ink);
      margin-top: 1.15mm;
    }
    .toc-lvl-2 {
      padding-left: 9.5mm;
      font-weight: 400;
      color: var(--ink-sec);
    }
    .toc-ref-row {
      font-weight: 400;
      color: var(--ink-sec);
    }

    /* Distinct Bold/Colored Index Prefix Columns with Clear Separation */
    .toc-code {
      flex-shrink: 0;
      font-variant-numeric: tabular-nums;
      display: inline-block;
    }
    .toc-code-ch {
      width: 9.5mm;
      font-weight: 800;
      color: var(--jade);
    }
    .toc-code-sub {
      width: 9.5mm;
      font-weight: 700;
      color: var(--teal);
      font-size: 8.6pt;
    }
    .toc-code-tbl {
      width: 19mm;
      font-weight: 700;
      color: var(--jade);
    }
    .toc-code-fig {
      width: 23mm;
      font-weight: 700;
      color: var(--jade);
    }

    .toc-label {
      flex-shrink: 1;
      padding-right: 5px;
    }
    .toc-dots {
      flex: 1;
      border-bottom: 1px dotted #94A3B8;
      margin: 0 5px 3px 5px;
      min-width: 12px;
    }
    .toc-page {
      flex-shrink: 0;
      font-weight: 700;
      color: var(--ink);
      font-variant-numeric: tabular-nums;
      min-width: 6mm;
      text-align: right;
    }

    /* ================================================================
       BODY PAGES — BALANCED VERTICAL RHYTHM & ZERO AWKWARD WHITE GAPS
       ================================================================ */
    .page-break {
      page-break-before: always;
    }
    .chapter-title {
      font-size: 14.2pt;
      font-weight: 800;
      color: var(--jade);
      text-align: left;
      letter-spacing: -0.02em;
      margin: 0 0 4.5mm 0;
      padding-bottom: 2.2mm;
      border-bottom: 0.8pt solid #CBD5E1;
      line-height: 1.26;
      page-break-after: avoid;
      break-after: avoid;
    }
    .ch-num {
      color: var(--gold);
      margin-right: 2.8mm;
      font-weight: 800;
    }
    h3 {
      font-size: 10.4pt;
      font-weight: 700;
      color: var(--ink);
      margin: 4.8mm 0 1.8mm 0;
      page-break-after: avoid;
      break-after: avoid;
    }
    .sub-num {
      color: var(--teal);
      font-weight: 700;
      margin-right: 2.2mm;
      font-variant-numeric: tabular-nums;
    }
    p {
      margin: 0 0 2.6mm 0;
      text-align: justify;
      color: var(--ink);
    }
    code {
      font-family: 'JetBrains Mono', 'Fira Code', ui-monospace, monospace;
      font-size: 8.2pt;
      background: #F1F5F9;
      color: #064E3B;
      padding: 0.8px 3.5px;
      border-radius: 3px;
    }

    .step-list, .manual-list {
      margin: 1.2mm 0 3.2mm 0;
      padding-left: 5.5mm;
    }
    .step-list li, .manual-list li {
      margin-bottom: 1.4mm;
      text-align: justify;
    }

    .note-box {
      border-left: 2.2pt solid var(--gold);
      background: #FAF8F3;
      padding: 2.4mm 3.8mm;
      margin: 2.8mm 0 3.6mm 0;
      font-size: 8.8pt;
      line-height: 1.5;
      color: var(--ink-sec);
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .note-box strong {
      color: var(--ink);
    }

    /* Proportionally Tuned Figures so Text + Screenshots Flow Cleanly Without Empty Page Bottoms */
    .figure-block {
      margin: 3.2mm 0 4.2mm 0;
      text-align: center;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .screenshot-frame {
      display: inline-block;
      width: 96%;
      border: 0.7pt solid #CBD5E1;
      border-radius: 4px;
      overflow: hidden;
      background: #FFFFFF;
    }
    .screenshot-frame.frame-narrow {
      width: 64%;
    }
    .screenshot-frame.frame-modal {
      width: 74%;
    }
    .screenshot-frame.frame-strip {
      width: 100%;
    }
    .screenshot-frame img {
      display: block;
      width: 100%;
      height: auto;
      max-height: 77mm;
      object-fit: contain;
      background: #FFFFFF;
    }
    .screenshot-frame.frame-narrow img {
      max-height: 68mm;
    }
    .screenshot-frame.frame-modal img {
      max-height: 73mm;
    }
    .screenshot-frame.frame-compact {
      width: 84%;
    }
    .screenshot-frame.frame-compact img {
      max-height: 52mm;
    }

    .caption {
      font-size: 8.3pt;
      font-style: italic;
      color: var(--ink-muted);
      margin-top: 1.8mm;
      text-align: center;
    }
    .cap-label {
      font-style: normal;
      font-weight: 700;
      color: var(--jade);
      margin-right: 1.5mm;
    }

    /* Reference Tables */
    .table-block {
      margin: 3.2mm 0 4.4mm 0;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .doc-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 8.45pt;
      line-height: 1.44;
    }
    .doc-table thead th {
      background: #064E3B;
      color: #FFFFFF;
      font-weight: 700;
      text-align: left;
      padding: 2.2mm 2.6mm;
      border: 0.6pt solid #064E3B;
    }
    .doc-table tbody td {
      padding: 2mm 2.6mm;
      border: 0.6pt solid #CBD5E1;
      vertical-align: top;
      color: var(--ink);
    }
    .doc-table tbody tr:nth-child(even) td {
      background: #F8FAFC;
    }

    .st {
      display: inline;
      font-size: 8pt;
      font-weight: 700;
      white-space: nowrap;
    }
    .st-green  { color: #047857; }
    .st-amber  { color: #B45309; }
    .st-red    { color: #BE123C; }
    .st-purple { color: #6D28D9; }
    .st-slate  { color: #475569; }

    /* Contact Block in Bab X. Penutup */
    .contact-card {
      margin: 3mm 0 5mm 0;
      padding: 3.5mm 5mm;
      background: #F8FAFC;
      border: 0.6pt solid #CBD5E1;
      border-left: 2.4pt solid var(--jade);
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .contact-row {
      display: flex;
      align-items: baseline;
      gap: 4mm;
      padding: 1.6mm 0;
      border-bottom: 0.5pt solid #E2E8F0;
      font-size: 8.8pt;
      line-height: 1.48;
    }
    .contact-row:last-child {
      border-bottom: none;
      padding-bottom: 0;
    }
    .contact-k {
      width: 30mm;
      flex-shrink: 0;
      font-weight: 700;
      color: var(--jade);
    }
    .contact-v {
      color: var(--ink);
    }

    /* ================================================================
       LAST PAGE: MATCHING BACK COVER (FULL-BLEED FOREST JADE)
       ================================================================ */
    .back-cover-page {
      page: backcover;
      page-break-before: always;
      position: relative;
      width: 210mm;
      height: 297mm;
      background: #064E3B;
      color: #FFFFFF;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      padding: 26mm 24mm 20mm 24mm;
      text-align: center;
    }
    .back-cover-batik {
      position: absolute;
      inset: 0;
      background-image: url("${assets.batikWhiteUri}");
      background-size: 76px 76px;
      background-repeat: repeat;
      opacity: 0.42;
      -webkit-mask-image: radial-gradient(ellipse 75% 75% at 50% 50%, rgba(0,0,0,0.18) 0%, rgba(0,0,0,0.72) 65%, rgba(0,0,0,0.95) 100%);
      mask-image: radial-gradient(ellipse 75% 75% at 50% 50%, rgba(0,0,0,0.18) 0%, rgba(0,0,0,0.72) 65%, rgba(0,0,0,0.95) 100%);
      z-index: 0;
    }
    .back-cover-top-rule {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 2pt;
      background: #D97706;
      z-index: 3;
    }
    .back-cover-center {
      position: relative;
      z-index: 2;
      margin: auto 0;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    .back-cover-art {
      width: 74mm;
      height: 74mm;
      object-fit: contain;
      margin-bottom: 6mm;
      -webkit-mask-image: radial-gradient(circle at 50% 50%, rgba(0,0,0,1) 52%, rgba(0,0,0,0.8) 70%, transparent 92%);
      mask-image: radial-gradient(circle at 50% 50%, rgba(0,0,0,1) 52%, rgba(0,0,0,0.8) 70%, transparent 92%);
    }
    .back-cover-wordmark {
      font-size: 32pt;
      font-weight: 800;
      letter-spacing: -0.03em;
      color: #FFFFFF;
      margin: 0 0 2mm 0;
    }
    .back-cover-sub {
      font-size: 10.5pt;
      font-weight: 500;
      color: #ECFDF5;
      margin: 0 0 6mm 0;
    }
    .back-cover-divider {
      width: 22mm;
      height: 1.5pt;
      background: #D97706;
      margin: 0 auto 6mm auto;
    }
    .back-cover-note {
      font-size: 8.6pt;
      color: rgba(236, 253, 245, 0.78);
      line-height: 1.6;
      max-width: 112mm;
    }
    .back-cover-footer {
      position: relative;
      z-index: 2;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2.5mm;
    }
    .back-cover-crest {
      height: 13mm;
      width: auto;
      object-fit: contain;
      filter: url(#psdkp-crest-outline);
      margin-bottom: 1.5mm;
    }
    .back-cover-org {
      font-size: 9pt;
      font-weight: 700;
      color: #FFFFFF;
    }
    .back-cover-addr {
      font-size: 7.9pt;
      color: rgba(236, 253, 245, 0.78);
      line-height: 1.55;
    }
  </style>
</head>
<body>

  <!-- Exact PATRA SVG White Contour Filter for Official Ditjen PSDKP Crest -->
  <svg width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden;" aria-hidden="true">
    <defs>
      <filter id="psdkp-crest-outline" x="-28%" y="-28%" width="156%" height="156%" color-interpolation-filters="sRGB">
        <feMorphology in="SourceAlpha" operator="dilate" radius="2.2" result="dilated" />
        <feGaussianBlur in="dilated" stdDeviation="0.55" result="smoothed" />
        <feComponentTransfer in="smoothed" result="solidAlpha">
          <feFuncA type="table" tableValues="0 0.85 1 1" />
        </feComponentTransfer>
        <feFlood flood-color="#FFFFFF" flood-opacity="0.96" result="whiteFill" />
        <feComposite in="whiteFill" in2="solidAlpha" operator="in" result="whiteOutline" />
        <feDropShadow in="whiteOutline" dx="0" dy="2" stdDeviation="2.5" flood-color="#021810" flood-opacity="0.34" result="outlinedShadow" />
        <feMerge>
          <feMergeNode in="outlinedShadow" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
  </svg>

  ${mode === 'cover' ? `
  <!-- ================= COVER (UNNUMBERED) ================= -->
  <div class="cover-page">
    <div class="cover-top">
      <div class="cover-top-batik"></div>
      ${assets.coverEditorialUri ? `<img class="cover-editorial-art" src="${assets.coverEditorialUri}" alt="Ilustrasi Editorial PATRA">` : ''}

      <div class="cover-brand">
        ${assets.psdkpLogo ? `<img class="cover-crest" src="${assets.psdkpLogo}" alt="Logo Ditjen PSDKP">` : ''}
        <div>
          <div class="cover-org-main">Direktorat Pemantauan dan Operasi Armada</div>
          <div class="cover-org-sub">Ditjen PSDKP, Kementerian Kelautan dan Perikanan</div>
        </div>
      </div>

      <div class="cover-title-block">
        <h1 class="cover-wordmark">${meta.appShort}</h1>
        <div class="cover-subtitle">Pengelolaan Anggaran dan<br>Persuratan Tata Usaha</div>
        <div class="cover-doc-meta">Buku Panduan Pengguna  |  Versi 1.0, 2026</div>
      </div>
    </div>

    <div class="cover-gold-rule"></div>

    <div class="cover-bottom">
      <div class="cover-bottom-batik"></div>

      <div class="cover-showcase">
        <p class="cover-lead">${meta.coverTagline}</p>
        <div class="cover-stage-stack">
          ${secondaryShot ? `<div class="cover-screen-secondary"><img src="${secondaryShot}" alt="Penyusun Naskah Dinas PATRA"></div>` : ''}
          ${heroShot ? `<div class="cover-screen-primary"><img src="${heroShot}" alt="Tampilan Utama PATRA"></div>` : ''}
        </div>
      </div>

      <div class="cover-foot">
        <span class="cover-foot-unit">Subbagian Tata Usaha, Direktorat POA</span>
        <span class="cover-foot-year">2026</span>
      </div>
    </div>
  </div>
  ` : ''}

  ${mode === 'front' ? `
  <!-- ================= FRONT MATTER: DAFTAR ISI (i), DAFTAR TABEL (ii), DAFTAR GAMBAR (iii) ================= -->
  <div class="front-page">
    <h2 class="front-title">${markerHtml('FRONT_TOC')}Daftar Isi</h2>
    <div class="toc-list toc-list-compact">
      ${renderTocRows(frontTocRows)}
    </div>
  </div>

  <div class="front-page">
    <h2 class="front-title">${markerHtml('FRONT_TABLES')}Daftar Tabel</h2>
    <div class="toc-list">
      ${renderRefRows(doc.tableEntries, 'toc-code-tbl')}
    </div>
  </div>

  <div class="front-page">
    <h2 class="front-title">${markerHtml('FRONT_FIGURES')}Daftar Gambar</h2>
    <div class="toc-list toc-list-compact">
      ${renderRefRows(doc.figureEntries, 'toc-code-fig')}
    </div>
  </div>
  ` : ''}

  ${mode === 'body' ? `
  <!-- ================= BODY CHAPTERS (STARTING AT PAGE 1) ================= -->
  ${sectionsHtml}

  <!-- ================= LAST PAGE: BACK COVER (UNNUMBERED) ================= -->
  <div class="back-cover-page">
    <div class="back-cover-top-rule"></div>
    <div class="back-cover-batik"></div>

    <div class="back-cover-center">
      ${assets.coverEditorialUri ? `<img class="back-cover-art" src="${assets.coverEditorialUri}" alt="Emblem Editorial PATRA">` : ''}
      <div class="back-cover-wordmark">${meta.appShort}</div>
      <div class="back-cover-sub">${meta.appFull}</div>
      <div class="back-cover-divider"></div>
      <div class="back-cover-note">
        Dokumen panduan internal ini diterbitkan untuk mendukung tertib administrasi anggaran, pengadaan, kepegawaian, penatausahaan BMN, dan persuratan di lingkungan Direktorat Pemantauan dan Operasi Armada.
      </div>
    </div>

    <div class="back-cover-footer">
      ${assets.psdkpLogo ? `<img class="back-cover-crest" src="${assets.psdkpLogo}" alt="Logo Ditjen PSDKP">` : ''}
      <div class="back-cover-org">Subbagian Tata Usaha, Direktorat Pemantauan dan Operasi Armada</div>
      <div class="back-cover-addr">
        Direktorat Jenderal PSDKP, Kementerian Kelautan dan Perikanan RI<br>
        Gedung Mina Bahari IV Lantai 14, Jl. Medan Merdeka Timur No. 16, Jakarta Pusat 10110<br>
        Telepon (021) 3519070 | ditjenpsdkp@kkp.go.id | www.kkp.go.id
      </div>
    </div>
  </div>
  ` : ''}

</body>
</html>`;
}

// -----------------------------------------------------------------------------
// 4. Two-Pass PDF Export & Exact Anchor Page Measurement
// -----------------------------------------------------------------------------
function extractPageMapFromPdf(pdfPath) {
  const rawText = execFileSync('pdftotext', [pdfPath, '-'], { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
  const pages = rawText.split('\f');
  const map = {};
  const re = /@@([A-Za-z0-9_\-]+)@@/g;
  pages.forEach((pageText, idx) => {
    const pageNumber = idx + 1;
    let m;
    while ((m = re.exec(pageText)) !== null) {
      if (!map[m[1]]) map[m[1]] = pageNumber;
    }
  });
  return { map, totalPages: pages.filter((p) => p.trim().length > 0).length };
}

async function renderPdfFile(browser, htmlStr, outPath) {
  const page = await browser.newPage({ viewport: { width: 794, height: 1123 } });
  await page.setContent(htmlStr, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => { });
  await page.evaluate(() => document.fonts ? document.fonts.ready : Promise.resolve());
  await page.waitForTimeout(300);
  await page.pdf({
    path: outPath,
    format: 'A4',
    printBackground: true,
    preferCSSPageSize: true
  });
  await page.close();
}

async function main() {
  const assets = extractPatraAssets();
  const doc = prepareDocumentStructure(manualData.sections);

  const browser = await pw.chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  try {
    console.log('[Pass 1] Rendering front matter & body drafts to measure exact anchor pages...');
    await renderPdfFile(browser, renderHtml(assets, doc, null, true, 'front'), TMP_FILES.pass1Front);
    await renderPdfFile(browser, renderHtml(assets, doc, null, true, 'body'), TMP_FILES.pass1Body);

    const { map: frontMapRaw, totalPages: frontPages } = extractPageMapFromPdf(TMP_FILES.pass1Front);
    const { map: bodyMapRaw, totalPages: bodyPages } = extractPageMapFromPdf(TMP_FILES.pass1Body);

    const pageMap = {};
    for (const [k, v] of Object.entries(frontMapRaw)) {
      pageMap[k] = toLowerRoman(v);
    }
    for (const [k, v] of Object.entries(bodyMapRaw)) {
      pageMap[k] = String(v);
    }
    console.log(`[Pass 1] Measured ${Object.keys(pageMap).length} anchors (front: ${frontPages} pages [i..${toLowerRoman(frontPages)}], body+back: ${bodyPages} pages).`);

    console.log('[Pass 2] Rendering cover (unnumbered), front matter (i..), and body (1..) PDFs...');
    await renderPdfFile(browser, renderHtml(assets, doc, pageMap, false, 'cover'), TMP_FILES.pass2Cover);
    await renderPdfFile(browser, renderHtml(assets, doc, pageMap, false, 'front'), TMP_FILES.pass2Front);
    await renderPdfFile(browser, renderHtml(assets, doc, pageMap, false, 'body'), TMP_FILES.pass2Body);

    execFileSync('pdfunite', [
      TMP_FILES.pass2Cover,
      TMP_FILES.pass2Front,
      TMP_FILES.pass2Body,
      OUTPUT_PDF
    ]);

    const infoOut = execFileSync('pdfinfo', [OUTPUT_PDF], { encoding: 'utf8' });
    const pageMatch = infoOut.match(/Pages:\s+(\d+)/);
    const finalPages = pageMatch ? parseInt(pageMatch[1], 10) : (1 + frontPages + bodyPages);
    console.log(`[DONE] Saved ${OUTPUT_PDF} (${finalPages} pages).`);
  } finally {
    await browser.close();
    for (const f of Object.values(TMP_FILES)) {
      if (fs.existsSync(f)) fs.unlinkSync(f);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
