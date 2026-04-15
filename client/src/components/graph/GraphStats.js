import React from 'react';
import { Network, GitBranch, Palette, TrendingUp, AlertTriangle, CheckCircle2 } from 'lucide-react';

export default function GraphStats({ graphData }) {
  if (!graphData) return null;
  const { stats, chromaticNumber, colorPalette, scheduleSuggestion } = graphData;

  const statItems = [
    { label: 'Nodes (Classes)', value: stats.nodeCount, icon: Network,      color: 'text-blue-600',   bg: 'bg-blue-50' },
    { label: 'Edges (Clashes)', value: stats.edgeCount, icon: GitBranch,    color: 'text-red-600',    bg: 'bg-red-50'  },
    { label: 'Min Time Slots',  value: chromaticNumber, icon: Palette,      color: 'text-violet-600', bg: 'bg-violet-50' },
    { label: 'Max Degree',      value: stats.maxDegree, icon: TrendingUp,   color: 'text-amber-600',  bg: 'bg-amber-50' },
  ];

  return (
    <div className="space-y-4">
      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3">
        {statItems.map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className={`rounded-xl p-3 ${bg} border border-slate-100`}>
            <div className="flex items-center gap-2 mb-1">
              <Icon size={14} className={color} />
              <span className="text-xs text-slate-500">{label}</span>
            </div>
            <p className={`text-2xl font-bold ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      {/* Graph density */}
      <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
        <p className="text-xs text-slate-500 mb-1">Graph Density</p>
        <div className="flex items-center gap-2">
          <div className="flex-1 bg-slate-200 rounded-full h-1.5">
            <div
              className="h-1.5 rounded-full bg-blue-500 transition-all"
              style={{ width: `${(stats.density || 0) * 100}%` }}
            />
          </div>
          <span className="text-xs font-medium text-slate-700">
            {((stats.density || 0) * 100).toFixed(1)}%
          </span>
        </div>
      </div>

      {/* Most conflicting node */}
      {stats.mostConflictingNode && (
        <div className="rounded-xl p-3 bg-red-50 border border-red-200">
          <div className="flex items-center gap-1.5 mb-1">
            <AlertTriangle size={12} className="text-red-500" />
            <p className="text-xs font-medium text-red-700">Most Conflicting</p>
          </div>
          <p className="text-sm font-semibold text-slate-800">{stats.mostConflictingNode.label}</p>
          <p className="text-xs text-red-500">{stats.maxDegree} clash{stats.maxDegree !== 1 ? 'es' : ''}</p>
        </div>
      )}

      {/* Isolated (safe) nodes */}
      {stats.isolatedNodes?.length > 0 && (
        <div className="rounded-xl p-3 bg-green-50 border border-green-200">
          <div className="flex items-center gap-1.5 mb-2">
            <CheckCircle2 size={12} className="text-green-500" />
            <p className="text-xs font-medium text-green-700">Conflict-Free Classes</p>
          </div>
          <div className="flex flex-wrap gap-1">
            {stats.isolatedNodes.map(n => (
              <span key={n.id} className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                {n.label}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Graph coloring legend */}
      {scheduleSuggestion?.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-slate-700 mb-2">Graph Coloring — Schedule Slots</p>
          <div className="space-y-1.5">
            {scheduleSuggestion.map(slot => (
              <div key={slot.slotIndex} className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-full flex-shrink-0"
                  style={{ backgroundColor: slot.color }}
                />
                <div className="flex-1 min-w-0">
                  <span className="text-xs text-slate-600">{slot.slotName}: </span>
                  <span className="text-xs text-slate-400 truncate">
                    {slot.classes.map(c => c.label || c.subject).join(', ')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
