/**
 * Class Controller
 * CRUD operations for timetable classes
 */

const Class = require('../models/Class');
const { detectAllClashes } = require('../utils/clashDetector');

// ─── CREATE ───────────────────────────────────────────────────────────────────

exports.createClass = async (req, res) => {
  try {
    const { subject, code, instructor, room, day, startTime, endTime, type, color } = req.body;

    const newClass = new Class({
      subject, code, instructor, room,
      day, startTime, endTime, type, color,
      userId: req.body.userId || 'default',
    });

    await newClass.save();

    // Check for immediate clashes with existing classes
    const existingClasses = await Class.find({ userId: newClass.userId, _id: { $ne: newClass._id } });
    const allClasses = [...existingClasses, newClass];
    const clashes = detectAllClashes(allClasses);
    const newClassClashes = clashes.filter(
      (c) => String(c.classA.id) === String(newClass._id) || String(c.classB.id) === String(newClass._id)
    );

    res.status(201).json({
      success: true,
      message: 'Class created successfully',
      data: newClass,
      clashInfo: {
        hasClash: newClassClashes.length > 0,
        clashes: newClassClashes,
      },
    });
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: err.message });
    }
    res.status(500).json({ success: false, message: 'Failed to create class', error: err.message });
  }
};

// ─── READ ALL ─────────────────────────────────────────────────────────────────

exports.getAllClasses = async (req, res) => {
  try {
    const { userId = 'default', day, type } = req.query;
    const filter = { userId };
    if (day) filter.day = day;
    if (type) filter.type = type;

    const classes = await Class.find(filter).sort({ day: 1, startTime: 1 });
    res.json({ success: true, count: classes.length, data: classes });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch classes', error: err.message });
  }
};

// ─── READ ONE ─────────────────────────────────────────────────────────────────

exports.getClassById = async (req, res) => {
  try {
    const cls = await Class.findById(req.params.id);
    if (!cls) return res.status(404).json({ success: false, message: 'Class not found' });
    res.json({ success: true, data: cls });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch class', error: err.message });
  }
};

// ─── UPDATE ───────────────────────────────────────────────────────────────────

exports.updateClass = async (req, res) => {
  try {
    const { subject, code, instructor, room, day, startTime, endTime, type, color } = req.body;

    const updated = await Class.findByIdAndUpdate(
      req.params.id,
      { subject, code, instructor, room, day, startTime, endTime, type, color },
      { new: true, runValidators: true }
    );

    if (!updated) return res.status(404).json({ success: false, message: 'Class not found' });

    res.json({ success: true, message: 'Class updated successfully', data: updated });
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: err.message });
    }
    res.status(500).json({ success: false, message: 'Failed to update class', error: err.message });
  }
};

// ─── DELETE ───────────────────────────────────────────────────────────────────

exports.deleteClass = async (req, res) => {
  try {
    const deleted = await Class.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: 'Class not found' });
    res.json({ success: true, message: 'Class deleted successfully', data: deleted });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to delete class', error: err.message });
  }
};

// ─── BULK CREATE (for seeding / PDF import) ───────────────────────────────────

exports.bulkCreateClasses = async (req, res) => {
  try {
    const { classes, userId = 'default' } = req.body;
    if (!Array.isArray(classes) || classes.length === 0) {
      return res.status(400).json({ success: false, message: 'No classes provided' });
    }

    const toInsert = classes.map((c) => ({ ...c, userId }));
    const inserted = await Class.insertMany(toInsert, { ordered: false });

    res.status(201).json({ success: true, message: `${inserted.length} classes created`, data: inserted });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Bulk create failed', error: err.message });
  }
};

// ─── DELETE ALL (for a user) ──────────────────────────────────────────────────

exports.deleteAllClasses = async (req, res) => {
  try {
    const { userId = 'default' } = req.query;
    const result = await Class.deleteMany({ userId });
    res.json({ success: true, message: `Deleted ${result.deletedCount} classes` });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to delete classes', error: err.message });
  }
};
