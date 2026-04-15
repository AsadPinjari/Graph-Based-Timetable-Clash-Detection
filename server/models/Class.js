/**
 * Class Model
 * Represents a timetable entry (class/lecture/lab)
 */

const mongoose = require('mongoose');

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const classSchema = new mongoose.Schema({
  subject: {
    type: String,
    required: [true, 'Subject name is required'],
    trim: true,
    maxlength: [100, 'Subject name cannot exceed 100 characters'],
  },
  code: {
    type: String,
    trim: true,
    uppercase: true,
    maxlength: [20, 'Class code cannot exceed 20 characters'],
    default: '',
  },
  instructor: {
    type: String,
    trim: true,
    maxlength: [100, 'Instructor name cannot exceed 100 characters'],
    default: '',
  },
  room: {
    type: String,
    trim: true,
    maxlength: [50, 'Room cannot exceed 50 characters'],
    default: '',
  },
  day: {
    type: String,
    required: [true, 'Day is required'],
    enum: {
      values: DAYS,
      message: '{VALUE} is not a valid day',
    },
  },
  startTime: {
    type: String,
    required: [true, 'Start time is required'],
    match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'Start time must be in HH:MM format'],
  },
  endTime: {
    type: String,
    required: [true, 'End time is required'],
    match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'End time must be in HH:MM format'],
  },
  color: {
    type: String,
    default: '#3B82F6', // Default blue
  },
  type: {
    type: String,
    enum: ['Lecture', 'Lab', 'Tutorial', 'Seminar', 'Workshop', 'Other'],
    default: 'Lecture',
  },
  userId: {
    type: String,
    default: 'default', // For multi-user support extension
  },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// ─── Virtuals ─────────────────────────────────────────────────────────────────

/** Convert HH:MM to minutes for math */
classSchema.virtual('startMinutes').get(function () {
  const [h, m] = this.startTime.split(':').map(Number);
  return h * 60 + m;
});

classSchema.virtual('endMinutes').get(function () {
  const [h, m] = this.endTime.split(':').map(Number);
  return h * 60 + m;
});

/** Duration in minutes */
classSchema.virtual('duration').get(function () {
  return this.endMinutes - this.startMinutes;
});

// ─── Validation ───────────────────────────────────────────────────────────────
classSchema.pre('save', function (next) {
  const start = this.startMinutes;
  const end = this.endMinutes;
  if (end <= start) {
    return next(new Error('End time must be after start time'));
  }
  next();
});

// ─── Indexes ──────────────────────────────────────────────────────────────────
classSchema.index({ day: 1, userId: 1 });
classSchema.index({ userId: 1 });

const Class = mongoose.model('Class', classSchema);
module.exports = Class;
