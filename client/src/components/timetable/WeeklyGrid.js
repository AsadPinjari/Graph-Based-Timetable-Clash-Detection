import React, { useState, useMemo } from 'react';
import { Edit2, Trash2, AlertTriangle, Clock } from 'lucide-react';
import { useTimetable } from '../../hooks/useTimetable';
import { timeToMinutes, DAYS } from '../../utils/clashDetector';

const HOUR_SLOTS = Array.from({ length: 14 }, (_, i) => i + 7); // 7:00 – 20:00

const formatHour = (h) => {
  const suffix = h >= 12 ? 'PM' : 'AM';
  const display = h > 12 ? h - 12 : h;
  return `${display}${suffix}`;
};

function ClassCard({ cls, isClashing, onEdit, onDelete }) {
  const [hover, setHover] = useState(false);

  const startM = timeToMinutes(cls.startTime);
  const endM   = timeToMinutes(cls.endTime);
  const top    = ((startM - 7 * 60) / 60) * 56; // 56px per hour
  const height = Math.max(((endM - startM) / 60) * 56, 24);

  return (
    <div
      className={`absolute left-0.5 right-0.5 rounded overflow-hidden cursor-pointer transition-all duration-150 group ${
        isClashing ? 'ring-1 ring-red-400' : ''
      }`}
      style={{
        top,
        height,
        backgroundColor: isClashing ? '#fef2f2' : cls.color + '20',
        borderLeft: `3px solid ${isClashing ? '#ef4444' : cls.color}`,
        zIndex: hover ? 20 : 10,
      }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <div className="px-1.5 py-0.5 h-full flex flex-col justify-between overflow-hidden">
        <div className="flex items-start justify-between gap-1">
          <p
            className="text-xs font-medium leading-tight truncate"
            style={{ color: isClashing ? '#b91c1c' : cls.color }}
          >
            {isClashing && '⚠ '}
            {cls.subject}
          </p>

          {/* Action buttons on hover */}
          {hover && (
            <div className="flex gap-0.5 flex-shrink-0">
              <button
                onClick={(e) => { e.stopPropagation(); onEdit(cls); }}
                className="p-0.5 rounded hover:bg-slate-200 text-slate-500"
              >
                <Edit2 size={10} />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); onDelete(cls._id); }}
                className="p-0.5 rounded hover:bg-red-100 text-red-400"
              >
                <Trash2 size={10} />
              </button>
            </div>
          )}
        </div>

        {height > 32 && (
          <p className="text-xs text-slate-400 leading-none">
            {cls.startTime}–{cls.endTime}
          </p>
        )}
      </div>

      {/* Tooltip on hover */}
      {hover && (
        <div className="absolute z-50 left-full ml-2 top-0 w-48 bg-white rounded-lg shadow-xl border border-slate-200 p-2.5 text-xs pointer-events-none">
          <p className="font-semibold text-slate-800">{cls.subject}</p>
          {cls.code && <p className="text-slate-500">{cls.code}</p>}
          <div className="mt-1.5 space-y-0.5 text-slate-500">
            <div className="flex items-center gap-1"><Clock size={10} />{cls.startTime} – {cls.endTime}</div>
            {cls.instructor && <p>👤 {cls.instructor}</p>}
            {cls.room && <p>📍 {cls.room}</p>}
            <p>📚 {cls.type}</p>
          </div>
          {isClashing && (
            <p className="mt-1.5 text-red-600 font-medium flex items-center gap-1">
              <AlertTriangle size={10} /> Clash detected
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default function WeeklyGrid({ onEdit, onDelete }) {
  const { classes, clashingIds } = useTimetable();

  const classesByDay = useMemo(() => {
    const map = {};
    DAYS.forEach(d => { map[d] = []; });
    classes.forEach(c => {
      if (map[c.day]) map[c.day].push(c);
    });
    return map;
  }, [classes]);

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <div className="min-w-[800px]">
        {/* Day headers */}
        <div className="grid border-b border-slate-200" style={{ gridTemplateColumns: '56px repeat(7, 1fr)' }}>
          <div className="p-2" />
          {DAYS.map(day => (
            <div key={day} className="py-2 px-1 text-center border-l border-slate-100">
              <p className="text-xs font-semibold text-slate-700">{day.slice(0, 3).toUpperCase()}</p>
              <p className="text-xs text-slate-400">{classesByDay[day].length} class{classesByDay[day].length !== 1 ? 'es' : ''}</p>
            </div>
          ))}
        </div>

        {/* Time grid */}
        <div className="grid relative" style={{ gridTemplateColumns: '56px repeat(7, 1fr)' }}>
          {/* Time labels column */}
          <div className="border-r border-slate-100">
            {HOUR_SLOTS.map(hour => (
              <div key={hour} className="h-14 flex items-start justify-end pr-2 pt-0.5">
                <span className="text-xs text-slate-400">{formatHour(hour)}</span>
              </div>
            ))}
          </div>

          {/* Day columns */}
          {DAYS.map(day => (
            <div
              key={day}
              className="border-l border-slate-100 relative"
              style={{ height: `${HOUR_SLOTS.length * 56}px` }}
            >
              {/* Hour lines */}
              {HOUR_SLOTS.map((_, i) => (
                <div
                  key={i}
                  className="absolute w-full border-t border-slate-100"
                  style={{ top: i * 56 }}
                />
              ))}

              {/* Class cards */}
              {classesByDay[day].map(cls => (
                <ClassCard
                  key={cls._id}
                  cls={cls}
                  isClashing={clashingIds.has(String(cls._id))}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
