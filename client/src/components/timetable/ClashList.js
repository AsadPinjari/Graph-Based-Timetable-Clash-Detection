import React from 'react';
import { AlertTriangle, Clock, Calendar, CheckCircle2 } from 'lucide-react';
import { useTimetable } from '../../hooks/useTimetable';

export default function ClashList() {
  const { clashes } = useTimetable();

  if (clashes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-center">
        <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center mb-3">
          <CheckCircle2 size={24} className="text-green-500" />
        </div>
        <p className="text-sm font-medium text-slate-700">No clashes detected!</p>
        <p className="text-xs text-slate-400 mt-1">Your timetable is conflict-free</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-sm font-medium text-red-700 bg-red-50 rounded-lg px-3 py-2">
        <AlertTriangle size={14} />
        <span>{clashes.length} scheduling conflict{clashes.length > 1 ? 's' : ''} found</span>
      </div>

      {clashes.map((clash, i) => (
        <div
          key={i}
          className="border border-red-200 rounded-xl bg-red-50/50 p-3 animate-fade-in"
        >
          <div className="flex items-start gap-2 mb-2">
            <AlertTriangle size={14} className="text-red-500 mt-0.5 flex-shrink-0" />
            <p className="text-xs font-semibold text-red-700">Clash #{i + 1}</p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {[clash.classA, clash.classB].map((cls, j) => (
              <div key={j} className="bg-white rounded-lg p-2 border border-red-100">
                <p className="text-xs font-medium text-slate-800 truncate">{cls.subject}</p>
                <div className="flex items-center gap-1 mt-1 text-xs text-slate-500">
                  <Clock size={10} />{cls.startTime}–{cls.endTime}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-2 flex items-center gap-1.5 text-xs text-red-600">
            <Calendar size={10} />
            <span>
              {clash.day} · Overlap {clash.overlapStart}–{clash.overlapEnd}
              {' '}({clash.overlapMinutes} min)
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
