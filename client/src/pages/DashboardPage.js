import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen, AlertTriangle, CheckCircle2,
  Plus, GitGraph, Palette, Clock, ArrowRight,
  TrendingUp, Calendar
} from 'lucide-react';
import { useTimetable } from '../hooks/useTimetable';
import { DAYS, timeToMinutes } from '../utils/clashDetector';

// Sample data seeder
const SAMPLE_CLASSES = [
  { subject: 'Mathematics',       code: 'MA101', day: 'Monday',    startTime: '09:00', endTime: '10:30', instructor: 'Dr. Patel',   room: 'A-101', type: 'Lecture', color: '#3B82F6' },
  { subject: 'Physics',           code: 'PH101', day: 'Monday',    startTime: '10:00', endTime: '11:30', instructor: 'Dr. Singh',   room: 'B-202', type: 'Lecture', color: '#10B981' },
  { subject: 'Data Structures',   code: 'CS201', day: 'Tuesday',   startTime: '09:00', endTime: '10:30', instructor: 'Prof. Kumar', room: 'C-301', type: 'Lecture', color: '#8B5CF6' },
  { subject: 'Algorithms',        code: 'CS202', day: 'Tuesday',   startTime: '10:00', endTime: '11:30', instructor: 'Prof. Roy',   room: 'C-302', type: 'Lecture', color: '#F59E0B' },
  { subject: 'Database Systems',  code: 'CS301', day: 'Wednesday', startTime: '14:00', endTime: '15:30', instructor: 'Dr. Sharma',  room: 'A-201', type: 'Lecture', color: '#EF4444' },
  { subject: 'Operating Systems', code: 'CS302', day: 'Thursday',  startTime: '11:00', endTime: '12:30', instructor: 'Dr. Gupta',  room: 'B-101', type: 'Lecture', color: '#06B6D4' },
  { subject: 'Chemistry Lab',     code: 'CH101', day: 'Friday',    startTime: '13:00', endTime: '15:00', instructor: 'Dr. Iyer',   room: 'Lab-1', type: 'Lab',     color: '#F97316' },
];

function StatCard({ label, value, icon: Icon, color, bg, onClick }) {
  return (
    <div
      className={`card p-4 cursor-pointer hover:shadow-md transition-shadow ${onClick ? 'hover:border-slate-300' : ''}`}
      onClick={onClick}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-slate-500">{label}</p>
          <p className={`text-3xl font-bold mt-1 ${color}`}>{value}</p>
        </div>
        <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center`}>
          <Icon size={20} className={color} />
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const { classes, clashes, clashingIds, loading, addClass, deleteAllClasses } = useTimetable();

  const safeCount = classes.length - clashingIds.size;

  // Next upcoming class (by day order today → onwards)
  const nextClass = (() => {
    if (!classes.length) return null;
    const todayIdx = new Date().getDay(); // 0=Sun
    const jsToApp = [6, 0, 1, 2, 3, 4, 5]; // convert JS day to our DAYS index
    const dayIdx = jsToApp[todayIdx];
    const today = DAYS[dayIdx];

    const todaysClasses = classes
      .filter(c => c.day === today)
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

    return todaysClasses[0] || classes[0];
  })();

  const handleSeedData = async () => {
    for (const cls of SAMPLE_CLASSES) {
      await addClass(cls);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl animate-fade-in">
      {/* Hero banner */}
      <div className="card p-5 bg-gradient-to-r from-blue-600 to-indigo-600 border-0 text-white">
        <h2 className="text-lg font-semibold">Graph-Based Timetable Clash Detection</h2>
        <p className="text-sm text-blue-100 mt-1">
          Mathematical interval model · Graph theory · Greedy coloring · PDF analysis
        </p>
        <div className="flex gap-2 mt-4">
          <button onClick={() => navigate('/add')} className="btn bg-white text-blue-700 hover:bg-blue-50 text-xs">
            <Plus size={14} /> Add Class
          </button>
          <button onClick={() => navigate('/graph')} className="btn bg-blue-500/40 text-white hover:bg-blue-500/60 text-xs">
            <GitGraph size={14} /> View Graph
          </button>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total Classes"  value={classes.length}     icon={BookOpen}     color="text-blue-600"  bg="bg-blue-50"  onClick={() => navigate('/timetable')} />
        <StatCard label="Clashes"        value={clashes.length}     icon={AlertTriangle} color={clashes.length > 0 ? 'text-red-600' : 'text-slate-400'} bg={clashes.length > 0 ? 'bg-red-50' : 'bg-slate-50'} onClick={() => navigate('/timetable')} />
        <StatCard label="Safe Classes"   value={safeCount}          icon={CheckCircle2}  color="text-green-600" bg="bg-green-50" />
        <StatCard label="Days Scheduled" value={new Set(classes.map(c => c.day)).size} icon={Calendar} color="text-violet-600" bg="bg-violet-50" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Quick actions */}
        <div className="card p-4">
          <h3 className="text-sm font-semibold text-slate-800 mb-3">Quick Actions</h3>
          <div className="space-y-2">
            {[
              { label: 'Add a new class',        icon: Plus,         path: '/add',       color: 'text-blue-600' },
              { label: 'View weekly timetable',  icon: Calendar,     path: '/timetable', color: 'text-violet-600' },
              { label: 'Explore conflict graph', icon: GitGraph,     path: '/graph',     color: 'text-amber-600' },
              { label: 'Upload PDF timetable',   icon: TrendingUp,   path: '/pdf',       color: 'text-green-600' },
            ].map(({ label, icon: Icon, path, color }) => (
              <button
                key={path}
                onClick={() => navigate(path)}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-slate-50 transition-colors group"
              >
                <div className="flex items-center gap-2.5">
                  <Icon size={16} className={color} />
                  <span className="text-sm text-slate-700">{label}</span>
                </div>
                <ArrowRight size={14} className="text-slate-300 group-hover:text-slate-500 transition-colors" />
              </button>
            ))}
          </div>
        </div>

        {/* Recent clashes or empty state */}
        <div className="card p-4">
          <h3 className="text-sm font-semibold text-slate-800 mb-3 flex items-center gap-2">
            {clashes.length > 0
              ? <><AlertTriangle size={14} className="text-red-500" /> Recent Clashes</>
              : <><CheckCircle2 size={14} className="text-green-500" /> Schedule Status</>
            }
          </h3>

          {clashes.length > 0 ? (
            <div className="space-y-2">
              {clashes.slice(0, 3).map((clash, i) => (
                <div key={i} className="flex items-start gap-2 p-2.5 bg-red-50 rounded-lg border border-red-100">
                  <AlertTriangle size={12} className="text-red-400 mt-0.5 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-800 truncate">
                      {clash.classA.subject} ↔ {clash.classB.subject}
                    </p>
                    <p className="text-xs text-red-500">
                      {clash.day} · {clash.overlapMinutes}min overlap
                    </p>
                  </div>
                </div>
              ))}
              {clashes.length > 3 && (
                <button onClick={() => navigate('/timetable')} className="text-xs text-blue-600 hover:underline">
                  +{clashes.length - 3} more clashes →
                </button>
              )}
            </div>
          ) : classes.length > 0 ? (
            <div className="flex flex-col items-center justify-center py-6 text-center">
              <CheckCircle2 size={32} className="text-green-400 mb-2" />
              <p className="text-sm font-medium text-slate-700">All clear!</p>
              <p className="text-xs text-slate-400">No scheduling conflicts</p>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">No classes yet. Try loading sample data:</p>
              <button onClick={handleSeedData} className="btn-outline text-xs w-full justify-center">
                <Plus size={12} /> Load Sample Timetable
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Next class card */}
      {nextClass && (
        <div className="card p-4 flex items-center gap-4">
          <div
            className="w-10 h-10 rounded-xl flex-shrink-0 flex items-center justify-center text-white text-sm font-bold"
            style={{ backgroundColor: nextClass.color || '#3B82F6' }}
          >
            {nextClass.subject.charAt(0)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs text-slate-400">Next class</p>
            <p className="text-sm font-semibold text-slate-800 truncate">{nextClass.subject}</p>
            <div className="flex items-center gap-1 text-xs text-slate-500 mt-0.5">
              <Clock size={10} />
              {nextClass.day} · {nextClass.startTime}–{nextClass.endTime}
              {nextClass.room && ` · ${nextClass.room}`}
            </div>
          </div>
          {clashingIds.has(String(nextClass._id)) && (
            <span className="badge-clash flex-shrink-0">
              <AlertTriangle size={10} /> Clash
            </span>
          )}
        </div>
      )}

      {/* Math model info card */}
      <div className="card p-4 border-blue-100 bg-blue-50/40">
        <div className="flex items-center gap-2 mb-2">
          <Palette size={14} className="text-blue-600" />
          <p className="text-sm font-semibold text-blue-800">Mathematical Model</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="bg-white rounded-lg p-2.5 border border-blue-100">
            <p className="font-medium text-slate-700">Clash Formula</p>
            <p className="text-slate-500 mt-1 font-mono text-[11px]">(S1 &lt; E2) AND (S2 &lt; E1)</p>
          </div>
          <div className="bg-white rounded-lg p-2.5 border border-blue-100">
            <p className="font-medium text-slate-700">Graph Structure</p>
            <p className="text-slate-500 mt-1">Interval graph · nodes = classes, edges = clashes</p>
          </div>
          <div className="bg-white rounded-lg p-2.5 border border-blue-100">
            <p className="font-medium text-slate-700">Greedy Coloring</p>
            <p className="text-slate-500 mt-1">χ(G) = minimum conflict-free time slots</p>
          </div>
        </div>
      </div>
    </div>
  );
}
