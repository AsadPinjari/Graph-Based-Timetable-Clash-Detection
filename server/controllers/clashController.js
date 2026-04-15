/**
 * Clash Controller
 * Detect and report scheduling clashes
 */

const Class = require('../models/Class');
const { detectAllClashes, findFreeSlots } = require('../utils/clashDetector');

exports.detectClashes = async (req, res) => {
  try {
    const { userId = 'default' } = req.query;
    const classes = await Class.find({ userId });
    const clashes = detectAllClashes(classes);

    res.json({
      success: true,
      hasClashes: clashes.length > 0,
      totalClashes: clashes.length,
      clashingClassCount: new Set(
        clashes.flatMap((c) => [String(c.classA.id), String(c.classB.id)])
      ).size,
      data: clashes,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Clash detection failed', error: err.message });
  }
};

exports.getFreeSlots = async (req, res) => {
  try {
    const { userId = 'default', day } = req.query;
    const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

    const targetDays = day ? [day] : DAYS;
    const results = {};

    for (const d of targetDays) {
      const dayClasses = await Class.find({ userId, day: d });
      results[d] = findFreeSlots(dayClasses);
    }

    res.json({ success: true, data: results });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to find free slots', error: err.message });
  }
};
