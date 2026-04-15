/**
 * PDF Controller
 * Handle PDF upload, extraction, and annotated PDF generation
 */

const fs = require('fs');
const path = require('path');
const Class = require('../models/Class');
const { detectAllClashes } = require('../utils/clashDetector');
const { extractTimetableFromText, generateAnnotatedPDF } = require('../utils/pdfProcessor');

/**
 * Upload and parse a timetable PDF, return extracted entries
 */
exports.uploadAndParse = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No PDF file uploaded' });
    }

    // Dynamically import pdf-parse to avoid issues on some Node versions
    let pdfParse;
    try {
      pdfParse = require('pdf-parse');
    } catch {
      return res.status(500).json({ success: false, message: 'pdf-parse module not available' });
    }

    const fileBuffer = fs.readFileSync(req.file.path);
    const pdfData = await pdfParse(fileBuffer);
    const rawText = pdfData.text;

    // Clean up uploaded temp file
    fs.unlinkSync(req.file.path);

    const extractedClasses = extractTimetableFromText(rawText);
    const clashes = detectAllClashes(extractedClasses.map((c, i) => ({ ...c, _id: `temp_${i}`, id: `temp_${i}` })));

    res.json({
      success: true,
      message: `Extracted ${extractedClasses.length} class entries`,
      rawText: rawText.substring(0, 2000), // preview
      data: extractedClasses,
      clashes,
      hasClashes: clashes.length > 0,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'PDF parsing failed', error: err.message });
  }
};

/**
 * Generate annotated PDF from current timetable stored in DB
 */
exports.generateAnnotatedPDF = async (req, res) => {
  try {
    const { userId = 'default' } = req.query;
    const classes = await Class.find({ userId });

    if (classes.length === 0) {
      return res.status(400).json({ success: false, message: 'No classes found to generate PDF' });
    }

    const clashes = detectAllClashes(classes);
    const pdfBuffer = await generateAnnotatedPDF(classes, clashes);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="timetable_clash_report.pdf"');
    res.setHeader('Content-Length', pdfBuffer.length);
    res.send(pdfBuffer);
  } catch (err) {
    res.status(500).json({ success: false, message: 'PDF generation failed', error: err.message });
  }
};

/**
 * Generate annotated PDF from provided JSON classes (for PDF-extracted data)
 */
exports.generateFromData = async (req, res) => {
  try {
    const { classes } = req.body;
    if (!Array.isArray(classes) || classes.length === 0) {
      return res.status(400).json({ success: false, message: 'No class data provided' });
    }

    const classesWithIds = classes.map((c, i) => ({ ...c, _id: c.id || `pdf_${i}`, id: c.id || `pdf_${i}` }));
    const clashes = detectAllClashes(classesWithIds);
    const pdfBuffer = await generateAnnotatedPDF(classesWithIds, clashes);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="timetable_annotated.pdf"');
    res.setHeader('Content-Length', pdfBuffer.length);
    res.send(pdfBuffer);
  } catch (err) {
    res.status(500).json({ success: false, message: 'PDF generation failed', error: err.message });
  }
};
