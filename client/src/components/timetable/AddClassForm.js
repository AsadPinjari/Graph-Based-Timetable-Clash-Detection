import React, { useState, useEffect } from 'react';
import { AlertTriangle, CheckCircle2, Clock, BookOpen, User, MapPin, Tag } from 'lucide-react';
import { useTimetable } from '../../hooks/useTimetable';
import { doClassesClash, DAYS, CLASS_COLORS } from '../../utils/clashDetector';

const TYPES = ['Lecture', 'Lab', 'Tutorial', 'Seminar', 'Workshop', 'Other'];

const EMPTY = {
  subject: '', code: '', instructor: '', room: '',
  day: 'Monday', startTime: '09:00', endTime: '10:00',
  type: 'Lecture', color: CLASS_COLORS[0],
};

export default function AddClassForm({ editData = null, onSuccess = null }) {
  const [form, setForm]           = useState(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [preview, setPreview]     = useState([]); // real-time clash preview

  const { addClass, updateClass, classes } = useTimetable();

  // Pre-fill form when editing
  useEffect(() => {
    if (editData) {
      setForm({ ...EMPTY, ...editData });
    }
  }, [editData]);

  // Real-time clash preview
  useEffect(() => {
    if (!form.subject || !form.startTime || !form.endTime || !form.day) {
      setPreview([]);
      return;
    }
    const candidate = { ...form, _id: editData?._id || '__preview__' };
    const conflicts = classes
      .filter(c => String(c._id) !== String(editData?._id))
      .filter(c => doClassesClash(candidate, c));
    setPreview(conflicts);
  }, [form, classes, editData]);

  const set = (field, value) => setForm(f => ({ ...f, [field]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate times
    const [sh, sm] = form.startTime.split(':').map(Number);
    const [eh, em] = form.endTime.split(':').map(Number);
    if (eh * 60 + em <= sh * 60 + sm) {
      return; // TODO: show inline error
    }

    setSubmitting(true);
    let result;
    if (editData) {
      result = await updateClass(editData._id, form);
    } else {
      result = await addClass(form);
      if (result.success) setForm(EMPTY);
    }
    setSubmitting(false);

    if (result?.success && onSuccess) onSuccess(result.data);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Real-time clash warning */}
      {preview.length > 0 && (
        <div className="flex items-start gap-3 p-3 bg-red-50 border border-red-200 rounded-xl animate-fade-in">
          <AlertTriangle size={16} className="text-red-500 mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm font-medium text-red-700">Scheduling conflict detected</p>
            <p className="text-xs text-red-500 mt-0.5">
              Overlaps with: {preview.map(c => c.subject).join(', ')}
            </p>
          </div>
        </div>
      )}

      {preview.length === 0 && form.subject && (
        <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-xl animate-fade-in">
          <CheckCircle2 size={16} className="text-green-500" />
          <p className="text-sm text-green-700">No scheduling conflicts</p>
        </div>
      )}

      {/* Subject + Code row */}
      <div className="grid grid-cols-3 gap-3">
        <div className="col-span-2">
          <label className="form-label">
            <BookOpen size={12} className="inline mr-1" /> Subject *
          </label>
          <input
            className="form-input"
            placeholder="e.g. Data Structures"
            value={form.subject}
            onChange={e => set('subject', e.target.value)}
            required
          />
        </div>
        <div>
          <label className="form-label">
            <Tag size={12} className="inline mr-1" /> Code
          </label>
          <input
            className="form-input"
            placeholder="CS301"
            value={form.code}
            onChange={e => set('code', e.target.value.toUpperCase())}
          />
        </div>
      </div>

      {/* Instructor + Room */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="form-label">
            <User size={12} className="inline mr-1" /> Instructor
          </label>
          <input
            className="form-input"
            placeholder="Dr. Smith"
            value={form.instructor}
            onChange={e => set('instructor', e.target.value)}
          />
        </div>
        <div>
          <label className="form-label">
            <MapPin size={12} className="inline mr-1" /> Room
          </label>
          <input
            className="form-input"
            placeholder="Hall B-104"
            value={form.room}
            onChange={e => set('room', e.target.value)}
          />
        </div>
      </div>

      {/* Day + Type */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="form-label">Day *</label>
          <select
            className="form-input"
            value={form.day}
            onChange={e => set('day', e.target.value)}
          >
            {DAYS.map(d => <option key={d}>{d}</option>)}
          </select>
        </div>
        <div>
          <label className="form-label">Type</label>
          <select
            className="form-input"
            value={form.type}
            onChange={e => set('type', e.target.value)}
          >
            {TYPES.map(t => <option key={t}>{t}</option>)}
          </select>
        </div>
      </div>

      {/* Times */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="form-label">
            <Clock size={12} className="inline mr-1" /> Start Time *
          </label>
          <input
            type="time"
            className="form-input"
            value={form.startTime}
            onChange={e => set('startTime', e.target.value)}
            required
          />
        </div>
        <div>
          <label className="form-label">
            <Clock size={12} className="inline mr-1" /> End Time *
          </label>
          <input
            type="time"
            className="form-input"
            value={form.endTime}
            onChange={e => set('endTime', e.target.value)}
            required
          />
        </div>
      </div>

      {/* Color picker */}
      <div>
        <label className="form-label">Color Label</label>
        <div className="flex gap-2 flex-wrap">
          {CLASS_COLORS.map(color => (
            <button
              key={color}
              type="button"
              onClick={() => set('color', color)}
              className={`w-7 h-7 rounded-full border-2 transition-transform hover:scale-110 ${
                form.color === color ? 'border-slate-800 scale-110' : 'border-transparent'
              }`}
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      </div>

      {/* Preview card */}
      {form.subject && (
        <div
          className="rounded-lg px-3 py-2.5 border-l-4 text-sm"
          style={{
            borderColor: form.color,
            backgroundColor: form.color + '18',
          }}
        >
          <p className="font-medium" style={{ color: form.color }}>{form.subject}</p>
          <p className="text-xs text-slate-500 mt-0.5">
            {form.day} · {form.startTime}–{form.endTime}
            {form.code && ` · ${form.code}`}
          </p>
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="btn-primary w-full justify-center"
      >
        {submitting
          ? 'Saving...'
          : editData ? 'Update Class' : 'Add Class'
        }
      </button>
    </form>
  );
}
