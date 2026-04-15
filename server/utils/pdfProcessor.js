/**
 * PDF Processor Utility
 *
 * Features:
 *   1. Extract timetable data from uploaded PDF using pattern matching
 *   2. Generate a new annotated PDF with clash entries highlighted in RED
 *
 * Uses:
 *   - pdf-parse  : text extraction
 *   - pdf-lib    : PDF generation & annotation
 */

const { PDFDocument, rgb, StandardFonts, PageSizes } = require('pdf-lib');
const { detectAllClashes, timeToMinutes } = require('./clashDetector');

// ─── Parsing Helpers ──────────────────────────────────────────────────────────

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** Regex to find time patterns like 8:00, 08:00, 8:00am, 2:30 PM */
const TIME_REGEX = /\b(\d{1,2}):(\d{2})\s*(am|pm|AM|PM)?\b/g;

/**
 * Normalize a 12-hr or 24-hr time string to HH:MM 24-hr
 * @param {string} timeStr
 * @returns {string} HH:MM
 */
const normalizeTime = (timeStr) => {
  const cleaned = timeStr.replace(/\s+/g, '').toLowerCase();
  const match = cleaned.match(/^(\d{1,2}):(\d{2})(am|pm)?$/);
  if (!match) return null;

  let [, h, m, meridiem] = match;
  h = parseInt(h);
  m = parseInt(m);

  if (meridiem === 'pm' && h < 12) h += 12;
  if (meridiem === 'am' && h === 12) h = 0;

  if (h > 23 || m > 59) return null;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

/**
 * Extract timetable entries from raw PDF text.
 *
 * Supported line format examples:
 *   "Mathematics  Monday  09:00  11:00"
 *   "CS101 | Physics Lab | Tuesday | 14:00 - 16:00"
 *   "Wednesday, Data Structures, 10:00-12:00"
 *
 * @param {string} text - raw extracted text from PDF
 * @returns {Array} parsed class objects
 */
const extractTimetableFromText = (text) => {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const entries = [];

  for (const line of lines) {
    // Find day in the line
    const dayFound = DAYS.find((d) => line.toLowerCase().includes(d.toLowerCase()));
    if (!dayFound) continue;

    // Find all times in the line
    const allTimes = [];
    let match;
    const regex = /(\d{1,2}:\d{2}\s*(?:am|pm|AM|PM)?)/g;
    while ((match = regex.exec(line)) !== null) {
      const normalized = normalizeTime(match[1]);
      if (normalized) allTimes.push(normalized);
    }

    if (allTimes.length < 2) continue;

    // Subject: remove the day and time tokens, trim punctuation
    let subject = line
      .replace(new RegExp(dayFound, 'i'), '')
      .replace(/\d{1,2}:\d{2}\s*(?:am|pm|AM|PM)?/gi, '')
      .replace(/[-|,;]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (!subject) subject = 'Unknown Subject';

    entries.push({
      subject,
      day: dayFound,
      startTime: allTimes[0],
      endTime: allTimes[1],
      code: '',
      instructor: '',
      room: '',
      type: 'Lecture',
    });
  }

  return entries;
};

// ─── PDF Generation ───────────────────────────────────────────────────────────

/**
 * Generate an annotated PDF with clashing entries highlighted in RED
 * and safe entries in GREEN.
 *
 * @param {Array} classes  - all class objects
 * @param {Array} clashes  - detected clash pairs
 * @returns {Buffer} PDF binary buffer
 */
const generateAnnotatedPDF = async (classes, clashes) => {
  console.log('🏗️ [pdfProcessor] Creating PDF Document...');
  const pdfDoc = await PDFDocument.create();
  console.log('🏗️ [pdfProcessor] Embedding fonts...');
  const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);

  // ─── Colors ────────────────────────────────────────────────────────────────
  const COLOR = {
    BLACK:      rgb(0.1,  0.1,  0.1),
    WHITE:      rgb(1,    1,    1),
    RED_BG:     rgb(1,    0.92, 0.92),
    RED_TEXT:   rgb(0.8,  0.1,  0.1),
    RED_BORDER: rgb(0.9,  0.2,  0.2),
    GREEN_BG:   rgb(0.92, 1,    0.94),
    GREEN_TEXT: rgb(0.05, 0.6,  0.25),
    GREEN_BORDER:rgb(0.1, 0.75, 0.3),
    GRAY:       rgb(0.5,  0.5,  0.5),
    LIGHT_GRAY: rgb(0.95, 0.95, 0.95),
    HEADER_BG:  rgb(0.15, 0.25, 0.65),
    ACCENT:     rgb(0.2,  0.4,  0.9),
  };

  // Collect clashing IDs
  const clashingIds = new Set();
  clashes.forEach(({ classA, classB }) => {
    clashingIds.add(String(classA.id));
    clashingIds.add(String(classB.id));
  });

  // ─── Page 1: Cover / Summary ───────────────────────────────────────────────
  const coverPage = pdfDoc.addPage(PageSizes.A4);
  const { width, height } = coverPage.getSize();

  // Header band
  coverPage.drawRectangle({ x: 0, y: height - 100, width, height: 100, color: COLOR.HEADER_BG });

  // Title
  coverPage.drawText('Timetable Clash Detection Report', {
    x: 40, y: height - 52,
    font: helveticaBold, size: 20, color: COLOR.WHITE,
  });
  coverPage.drawText(`Generated: ${new Date().toLocaleString()}`, {
    x: 40, y: height - 74,
    font: helvetica, size: 10, color: rgb(0.8, 0.85, 1),
  });

  // Summary boxes
  const summaryY = height - 160;
  const boxW = 110;
  const boxGap = 20;
  const startX = 40;

  const summaryItems = [
    { label: 'Total Classes', value: String(classes.length), color: COLOR.ACCENT },
    { label: 'Clashing', value: String(clashingIds.size), color: COLOR.RED_TEXT },
    { label: 'Clash Pairs', value: String(clashes.length), color: COLOR.RED_TEXT },
    { label: 'Safe Classes', value: String(classes.length - clashingIds.size), color: COLOR.GREEN_TEXT },
  ];

  summaryItems.forEach((item, i) => {
    const bx = startX + i * (boxW + boxGap);
    coverPage.drawRectangle({ x: bx, y: summaryY - 50, width: boxW, height: 60, color: COLOR.LIGHT_GRAY, borderColor: item.color, borderWidth: 2 });
    coverPage.drawText(item.value, { x: bx + boxW / 2 - 10, y: summaryY - 15, font: helveticaBold, size: 22, color: item.color });
    coverPage.drawText(item.label, { x: bx + 8, y: summaryY - 34, font: helvetica, size: 9, color: COLOR.GRAY });
  });

  // Legend
  const legendY = height - 250;
  coverPage.drawText('Color Legend:', { x: 40, y: legendY, font: helveticaBold, size: 12, color: COLOR.BLACK });
  coverPage.drawRectangle({ x: 40, y: legendY - 30, width: 14, height: 14, color: COLOR.RED_BG, borderColor: COLOR.RED_BORDER, borderWidth: 1 });
  coverPage.drawText('Clashing entry (scheduling conflict)', { x: 62, y: legendY - 24, font: helvetica, size: 10, color: COLOR.BLACK });
  coverPage.drawRectangle({ x: 40, y: legendY - 52, width: 14, height: 14, color: COLOR.GREEN_BG, borderColor: COLOR.GREEN_BORDER, borderWidth: 1 });
  coverPage.drawText('Safe entry (no conflicts)', { x: 62, y: legendY - 46, font: helvetica, size: 10, color: COLOR.BLACK });

  // Clash pairs list on cover
  if (clashes.length > 0) {
    let cy = legendY - 90;
    coverPage.drawText('Detected Clash Pairs:', { x: 40, y: cy, font: helveticaBold, size: 12, color: COLOR.RED_TEXT });
    cy -= 20;
    clashes.forEach((clash, i) => {
      if (cy < 60) return; // overflow guard
      
      // Sanitize text for standard fonts (remove non-encodable characters)
      const subjectA = (clash.classA.subject || '').replace(/[^\x00-\x7F]/g, '');
      const subjectB = (clash.classB.subject || '').replace(/[^\x00-\x7F]/g, '');
      
      coverPage.drawText(
        `${i + 1}. ${subjectA} <-> ${subjectB} [${clash.day}, ${clash.overlapStart}-${clash.overlapEnd}]`,
        { x: 50, y: cy, font: helvetica, size: 9, color: COLOR.BLACK }
      );
      cy -= 16;
    });
  }

  // ─── Page 2: Full Annotated Timetable ─────────────────────────────────────
  const tablePage = pdfDoc.addPage(PageSizes.A4);

  // Header band
  tablePage.drawRectangle({ x: 0, y: height - 70, width, height: 70, color: COLOR.HEADER_BG });
  tablePage.drawText('Annotated Timetable', { x: 40, y: height - 35, font: helveticaBold, size: 16, color: COLOR.WHITE });
  tablePage.drawText('Entries highlighted in RED indicate scheduling clashes', { x: 40, y: height - 55, font: helvetica, size: 9, color: rgb(0.8, 0.85, 1) });

  // Table header row
  const TABLE_TOP = height - 100;
  const ROW_H = 36;
  const COL = { subject: 40, day: 200, start: 280, end: 350, status: 430 };
  const COL_W = { subject: 155, day: 75, start: 65, end: 75, status: 100 };

  // Header cells
  tablePage.drawRectangle({ x: 35, y: TABLE_TOP - 22, width: width - 70, height: 22, color: rgb(0.2, 0.3, 0.55) });
  [
    ['Subject / Class', COL.subject],
    ['Day', COL.day],
    ['Start', COL.start],
    ['End', COL.end],
    ['Status', COL.status],
  ].forEach(([label, x]) => {
    tablePage.drawText(label, { x: x + 2, y: TABLE_TOP - 16, font: helveticaBold, size: 9, color: COLOR.WHITE });
  });

  // Sort classes by day then start time
  const dayOrder = { Monday: 0, Tuesday: 1, Wednesday: 2, Thursday: 3, Friday: 4, Saturday: 5, Sunday: 6 };
  const sortedClasses = [...classes].sort((a, b) => {
    const dayDiff = (dayOrder[a.day] || 0) - (dayOrder[b.day] || 0);
    if (dayDiff !== 0) return dayDiff;
    return timeToMinutes(a.startTime) - timeToMinutes(b.startTime);
  });

  let rowY = TABLE_TOP - 22;

  for (let i = 0; i < sortedClasses.length; i++) {
    const cls = sortedClasses[i];
    const isClashing = clashingIds.has(String(cls._id || cls.id));

    rowY -= ROW_H;

    // Add a new page if needed
    if (rowY < 60) {
      const newPage = pdfDoc.addPage(PageSizes.A4);
      rowY = newPage.getSize().height - 60;
      // Re-draw header on new page
      newPage.drawRectangle({ x: 35, y: rowY, width: width - 70, height: 22, color: rgb(0.2, 0.3, 0.55) });
      [
        ['Subject / Class', COL.subject],
        ['Day', COL.day],
        ['Start', COL.start],
        ['End', COL.end],
        ['Status', COL.status],
      ].forEach(([label, x]) => {
        newPage.drawText(label, { x: x + 2, y: rowY + 6, font: helveticaBold, size: 9, color: COLOR.WHITE });
      });
      rowY -= ROW_H;
    }

    // Get the current drawing page
    const page = pdfDoc.getPages()[pdfDoc.getPageCount() - 1];

    // Row background
    const rowBg = isClashing ? COLOR.RED_BG : (i % 2 === 0 ? COLOR.WHITE : COLOR.LIGHT_GRAY);
    const rowBorder = isClashing ? COLOR.RED_BORDER : rgb(0.85, 0.85, 0.85);
    page.drawRectangle({ x: 35, y: rowY, width: width - 70, height: ROW_H - 2, color: rowBg, borderColor: rowBorder, borderWidth: isClashing ? 1.5 : 0.5 });

    const textColor = isClashing ? COLOR.RED_TEXT : COLOR.BLACK;
    const textY = rowY + ROW_H / 2 - 5;
    const font = isClashing ? helveticaBold : helvetica;

    // Cell values
    const subjectRaw = cls.subject || '';
    const subjectClean = subjectRaw.replace(/[^\x00-\x7F]/g, '');
    const subjectTrunc = subjectClean.length > 22 ? subjectClean.substring(0, 20) + '...' : subjectClean;
    
    page.drawText(subjectTrunc || '', { x: COL.subject, y: textY, font, size: 9, color: textColor });
    page.drawText(cls.day || '', { x: COL.day, y: textY, font: helvetica, size: 9, color: textColor });
    page.drawText(cls.startTime || '', { x: COL.start, y: textY, font: helvetica, size: 9, color: textColor });
    page.drawText(cls.endTime || '', { x: COL.end, y: textY, font: helvetica, size: 9, color: textColor });

    // Status badge
    if (isClashing) {
      page.drawRectangle({ x: COL.status, y: rowY + 6, width: 60, height: 16, color: COLOR.RED_BORDER, borderColor: COLOR.RED_BORDER, borderWidth: 0.5 });
      page.drawText('(!) CLASH', { x: COL.status + 4, y: rowY + 12, font: helveticaBold, size: 8, color: COLOR.WHITE });
    } else {
      page.drawRectangle({ x: COL.status, y: rowY + 6, width: 48, height: 16, color: COLOR.GREEN_TEXT, borderColor: COLOR.GREEN_BORDER, borderWidth: 0.5 });
      page.drawText('OK SAFE', { x: COL.status + 4, y: rowY + 12, font: helveticaBold, size: 8, color: COLOR.WHITE });
    }
  }

  // Footer
  const allPages = pdfDoc.getPages();
  allPages.forEach((pg, i) => {
    pg.drawText(`Page ${i + 1} of ${allPages.length}  |  Timetable Clash Detection System`, {
      x: 40, y: 20, font: helvetica, size: 8, color: COLOR.GRAY,
    });
  });

  console.log('🏗️ [pdfProcessor] Finalizing PDF...');
  const pdfBytes = await pdfDoc.save();
  console.log('🏗️ [pdfProcessor] PDF saved successfully.');
  return Buffer.from(pdfBytes);
};

module.exports = {
  extractTimetableFromText,
  generateAnnotatedPDF,
  normalizeTime,
};
