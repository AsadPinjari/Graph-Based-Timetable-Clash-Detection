import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, CalendarDays, GitGraph,
  FileText, Plus, Menu, X, Wifi, WifiOff,
  AlertTriangle, Zap
} from 'lucide-react';
import { useTimetable } from '../../hooks/useTimetable';

const NAV = [
  { path: '/',          label: 'Dashboard',  icon: LayoutDashboard },
  { path: '/add',       label: 'Add Class',  icon: Plus },
  { path: '/timetable', label: 'Timetable',  icon: CalendarDays },
  { path: '/graph',     label: 'Graph View', icon: GitGraph },
  { path: '/pdf',       label: 'PDF Upload', icon: FileText },
];

export default function Layout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();
  const { clashes, classes, serverOnline } = useTimetable();

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* ── Sidebar ──────────────────────────────────────────────────────── */}
      <aside className={`
        flex flex-col bg-white border-r border-slate-200 transition-all duration-300
        ${sidebarOpen ? 'w-56' : 'w-16'}
        flex-shrink-0 z-10
      `}>
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-4 py-4 border-b border-slate-100">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center flex-shrink-0">
            <Zap size={16} className="text-white" />
          </div>
          {sidebarOpen && (
            <div className="overflow-hidden">
              <p className="text-sm font-700 text-slate-900 font-semibold leading-none">TimetableIQ</p>
              <p className="text-xs text-slate-400 mt-0.5">Clash Detector</p>
            </div>
          )}
          <button
            onClick={() => setSidebarOpen(o => !o)}
            className="ml-auto text-slate-400 hover:text-slate-600 transition-colors"
          >
            {sidebarOpen ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto">
          {NAV.map(({ path, label, icon: Icon }) => {
            const active = location.pathname === path;
            return (
              <button
                key={path}
                onClick={() => navigate(path)}
                className={`nav-item w-full ${active ? 'active' : ''} ${!sidebarOpen ? 'justify-center px-2' : ''}`}
                title={!sidebarOpen ? label : undefined}
              >
                <Icon size={18} className="flex-shrink-0" />
                {sidebarOpen && <span>{label}</span>}
                {sidebarOpen && path === '/add' && (
                  <span className="ml-auto w-5 h-5 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center">+</span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Clash summary pill */}
        {sidebarOpen && (
          <div className="p-3 border-t border-slate-100 space-y-2">
            {/* Stats */}
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-slate-50 p-2 text-center">
                <p className="text-lg font-semibold text-slate-800">{classes.length}</p>
                <p className="text-xs text-slate-500">Classes</p>
              </div>
              <div className={`rounded-lg p-2 text-center ${clashes.length > 0 ? 'bg-red-50' : 'bg-green-50'}`}>
                <p className={`text-lg font-semibold ${clashes.length > 0 ? 'text-red-600' : 'text-green-600'}`}>
                  {clashes.length}
                </p>
                <p className={`text-xs ${clashes.length > 0 ? 'text-red-400' : 'text-green-400'}`}>Clashes</p>
              </div>
            </div>

            {/* Server status */}
            <div className={`flex items-center gap-1.5 text-xs px-2 py-1 rounded ${serverOnline ? 'text-green-600' : 'text-amber-600'}`}>
              {serverOnline
                ? <><Wifi size={12} /><span>Server online</span></>
                : <><WifiOff size={12} /><span>Server offline</span></>
              }
            </div>
          </div>
        )}
      </aside>

      {/* ── Main content ─────────────────────────────────────────────────── */}
      <main className="flex-1 overflow-y-auto">
        {/* Top bar */}
        <header className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-between">
          <div>
            <h1 className="text-base font-semibold text-slate-900">
              {NAV.find(n => n.path === location.pathname)?.label || 'TimetableIQ'}
            </h1>
            <p className="text-xs text-slate-500">Graph-Based Clash Detection System</p>
          </div>

          {clashes.length > 0 && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5">
              <AlertTriangle size={14} className="text-red-500" />
              <span className="text-xs font-medium text-red-700">
                {clashes.length} clash{clashes.length > 1 ? 'es' : ''} detected
              </span>
            </div>
          )}
        </header>

        {/* Page content */}
        <div className="p-6">
          {children}
        </div>
      </main>
    </div>
  );
}
