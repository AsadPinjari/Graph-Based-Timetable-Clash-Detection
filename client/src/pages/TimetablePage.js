import React, { useState } from 'react';
import { List, Grid3X3, Trash2, Download, AlertTriangle, CheckCircle2, Edit2, X } from 'lucide-react';
import { useTimetable } from '../hooks/useTimetable';
import { pdfAPI, downloadBlob } from '../services/api';
import WeeklyGrid from '../components/timetable/WeeklyGrid';
import AddClassForm from '../components/timetable/AddClassForm';
import ClashList from '../components/timetable/ClashList';
import toast from 'react-hot-toast';
import { DAYS } from '../utils/clashDetector';

export default function TimetablePage() {
  const [view, setView]       = useState('grid'); // 'grid' | 'list'
  const [editClass, setEdit]  = useState(null);
  const [downloading, setDL]  = useState(false);

  const { classes, clashes, clashingIds, deleteClass, deleteAllClasses } = useTimetable();

  const handleDownloadPDF = async () => {
    setDL(true);
    try {
      const res = await pdfAPI.generateAnnotated();
      downloadBlob(res.data, 'timetable_report.pdf');
      toast.success('PDF downloaded!');
    } catch {
      toast.error('PDF generation failed');
    } finally {
      setDL(false);
    }
  };

  const handleConfirmDeleteAll = () => {
    if (window.confirm('Delete all classes? This cannot be undone.')) {
      deleteAllClasses();
    }
  };

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Toolbar */}
      <div className="flex items-center gap-2 flex-wrap">
        {/* View toggle */}
        <div className="flex bg-slate-100 rounded-lg p-0.5">
          {[['grid', Grid3X3], ['list', List]].map(([v, Icon]) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                view === v ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <Icon size={14} /> {v.charAt(0).toUpperCase() + v.slice(1)}
            </button>
          ))}
        </div>

        <div className="flex-1" />

        {/* Legend */}
        <div className="hidden md:flex items-center gap-3 text-xs text-slate-500">
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-red-400" /> Clash
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-green-400" /> Safe
          </span>
        </div>

        <button
          onClick={handleDownloadPDF}
          disabled={downloading || classes.length === 0}
          className="btn-outline text-xs"
        >
          <Download size={14} />
          {downloading ? 'Generating...' : 'Export PDF'}
        </button>

        {classes.length > 0 && (
          <button onClick={handleConfirmDeleteAll} className="btn-danger text-xs">
            <Trash2 size={14} /> Clear All
          </button>
        )}
      </div>

      {/* Clash summary bar */}
      {clashes.length > 0 && (
        <div className="flex items-center gap-2 px-3 py-2 bg-red-50 border border-red-200 rounded-xl text-sm">
          <AlertTriangle size={14} className="text-red-500" />
          <span className="text-red-700 font-medium">{clashes.length} clash{clashes.length > 1 ? 'es' : ''} detected</span>
          <span className="text-red-400">·</span>
          <span className="text-red-500">{clashingIds.size} affected class{clashingIds.size !== 1 ? 'es' : ''}</span>
        </div>
      )}

      {classes.length === 0 ? (
        <div className="card flex flex-col items-center justify-center py-16 text-center">
          <Grid3X3 size={40} className="text-slate-200 mb-3" />
          <p className="text-sm font-medium text-slate-500">No classes scheduled yet</p>
          <p className="text-xs text-slate-400 mt-1">Add classes or load sample data from the dashboard</p>
        </div>
      ) : view === 'grid' ? (
        <WeeklyGrid
          onEdit={(cls) => setEdit(cls)}
          onDelete={(id) => deleteClass(id)}
        />
      ) : (
        // List view
        <div className="space-y-2">
          {DAYS.filter(d => classes.some(c => c.day === d)).map(day => (
            <div key={day} className="card overflow-hidden">
              <div className="bg-slate-50 px-4 py-2 border-b border-slate-100 flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-700">{day}</p>
                <p className="text-xs text-slate-400">{classes.filter(c => c.day === day).length} classes</p>
              </div>
              <div className="divide-y divide-slate-100">
                {classes
                  .filter(c => c.day === day)
                  .sort((a, b) => a.startTime.localeCompare(b.startTime))
                  .map(cls => {
                    const clashing = clashingIds.has(String(cls._id));
                    return (
                      <div
                        key={cls._id}
                        className={`flex items-center gap-3 px-4 py-3 hover:bg-slate-50 transition-colors ${clashing ? 'bg-red-50/50' : ''}`}
                      >
                        <div
                          className="w-3 h-3 rounded-full flex-shrink-0"
                          style={{ backgroundColor: clashing ? '#ef4444' : cls.color }}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium text-slate-800 truncate">{cls.subject}</p>
                            {cls.code && <span className="text-xs text-slate-400">{cls.code}</span>}
                            {clashing
                              ? <span className="badge-clash"><AlertTriangle size={10} /> Clash</span>
                              : <span className="badge-safe"><CheckCircle2 size={10} /> Safe</span>
                            }
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {cls.startTime}–{cls.endTime}
                            {cls.instructor && ` · ${cls.instructor}`}
                            {cls.room && ` · ${cls.room}`}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => setEdit(cls)}
                            className="p-1.5 rounded hover:bg-slate-200 text-slate-400"
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            onClick={() => deleteClass(cls._id)}
                            className="p-1.5 rounded hover:bg-red-100 text-red-400"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit modal */}
      {editClass && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setEdit(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-5 animate-fade-in" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-slate-800">Edit Class</h3>
              <button onClick={() => setEdit(null)} className="p-1 rounded hover:bg-slate-100">
                <X size={16} className="text-slate-500" />
              </button>
            </div>
            <AddClassForm
              editData={editClass}
              onSuccess={() => setEdit(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
