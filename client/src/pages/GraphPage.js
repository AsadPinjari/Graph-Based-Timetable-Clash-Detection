import React, { useEffect, useState } from 'react';
import { RefreshCw, Info, ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';
import { useTimetable } from '../hooks/useTimetable';
import IntervalGraph from '../components/graph/IntervalGraph';
import GraphStats from '../components/graph/GraphStats';

export default function GraphPage() {
  const { graphData, graphLoading, classes, refreshGraph } = useTimetable();
  const [selectedNode, setSelectedNode] = useState(null);
  const [showInfo, setShowInfo] = useState(false);

  useEffect(() => {
    if (classes.length > 0) {
      refreshGraph();
    }
  }, [classes.length]);  // eslint-disable-line

  if (classes.length === 0) {
    return (
      <div className="card flex flex-col items-center justify-center py-20 text-center animate-fade-in">
        <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
          <span className="text-3xl">🕸</span>
        </div>
        <p className="text-base font-semibold text-slate-700">No graph to display</p>
        <p className="text-sm text-slate-400 mt-1">Add classes to visualize the interval graph</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fade-in h-full">
      {/* Header */}
      <div className="flex items-center gap-3 flex-wrap">
        <div>
          <h2 className="text-sm font-semibold text-slate-800">Interval Graph Visualization</h2>
          <p className="text-xs text-slate-500">
            Nodes = classes · Red edges = clashes · Node size ∝ degree · Colors = conflict-free slots
          </p>
        </div>
        <div className="flex-1" />
        <button
          onClick={() => setShowInfo(i => !i)}
          className={`btn-ghost text-xs ${showInfo ? 'bg-blue-50 text-blue-600' : ''}`}
        >
          <Info size={14} /> About
        </button>
        <button
          onClick={refreshGraph}
          disabled={graphLoading}
          className="btn-outline text-xs"
        >
          <RefreshCw size={14} className={graphLoading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* About panel */}
      {showInfo && (
        <div className="card p-4 bg-blue-50 border-blue-200 animate-fade-in">
          <p className="text-xs font-semibold text-blue-800 mb-2">Graph Theory Implementation</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-blue-700">
            <div><strong>Interval Graph:</strong> Each class is a node. An edge connects two classes if and only if their time intervals overlap on the same day.</div>
            <div><strong>Greedy Coloring:</strong> Assigns each node the smallest color not used by its neighbors. The number of colors needed = minimum conflict-free time slots χ(G).</div>
            <div><strong>Degree:</strong> A node's degree = number of clashing classes. The highest-degree node is the most problematic and shown with a dashed ring.</div>
          </div>
        </div>
      )}

      <div className="flex gap-4">
        {/* Graph canvas */}
        <div className="flex-1 card overflow-hidden" style={{ height: '520px' }}>
          {graphLoading ? (
            <div className="flex items-center justify-center h-full">
              <div className="flex flex-col items-center gap-3">
                <RefreshCw size={24} className="text-slate-300 animate-spin" />
                <p className="text-sm text-slate-400">Building graph...</p>
              </div>
            </div>
          ) : graphData ? (
            <IntervalGraph
              graphData={graphData}
              onNodeClick={setSelectedNode}
            />
          ) : null}

          {/* Zoom hint */}
          <div className="absolute bottom-3 left-3 flex items-center gap-2 bg-white/80 rounded-lg px-2 py-1 text-xs text-slate-500 pointer-events-none">
            <ZoomIn size={12} /> Scroll to zoom · Drag to pan · Click node for details
          </div>
        </div>

        {/* Stats panel */}
        <div className="w-60 flex-shrink-0 space-y-3">
          {graphData && <GraphStats graphData={graphData} />}

          {/* Selected node detail */}
          {selectedNode && (
            <div className="card p-3 border-blue-200 bg-blue-50 animate-fade-in">
              <p className="text-xs font-semibold text-blue-800 mb-2">Selected Node</p>
              <div
                className="w-full h-1.5 rounded mb-2"
                style={{ backgroundColor: selectedNode.colorHex }}
              />
              <p className="text-sm font-semibold text-slate-800">{selectedNode.label}</p>
              {selectedNode.code && <p className="text-xs text-slate-500">{selectedNode.code}</p>}
              <div className="mt-2 space-y-1 text-xs text-slate-600">
                <p>📅 {selectedNode.day}</p>
                <p>⏰ {selectedNode.startTime}–{selectedNode.endTime}</p>
                {selectedNode.instructor && <p>👤 {selectedNode.instructor}</p>}
                {selectedNode.room && <p>📍 {selectedNode.room}</p>}
                <p className={selectedNode.degree > 0 ? 'text-red-600 font-medium' : 'text-green-600 font-medium'}>
                  {selectedNode.degree > 0 ? `⚠ ${selectedNode.degree} clash${selectedNode.degree > 1 ? 'es' : ''}` : '✓ No conflicts'}
                </p>
                <p>🎨 Slot {selectedNode.colorIndex + 1}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Coloring table */}
      {graphData?.scheduleSuggestion?.length > 0 && (
        <div className="card overflow-hidden">
          <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex items-center gap-2">
            <span className="text-sm font-semibold text-slate-700">Graph Coloring — Suggested Schedule Slots</span>
            <span className="text-xs text-slate-400">· χ(G) = {graphData.chromaticNumber} minimum slots</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="text-left px-4 py-2 text-slate-500 font-medium">Slot</th>
                  <th className="text-left px-4 py-2 text-slate-500 font-medium">Color</th>
                  <th className="text-left px-4 py-2 text-slate-500 font-medium">Classes in this slot</th>
                  <th className="text-left px-4 py-2 text-slate-500 font-medium">Count</th>
                </tr>
              </thead>
              <tbody>
                {graphData.scheduleSuggestion.map(slot => (
                  <tr key={slot.slotIndex} className="border-b border-slate-50 hover:bg-slate-50">
                    <td className="px-4 py-2 font-medium text-slate-700">{slot.slotName}</td>
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 rounded" style={{ backgroundColor: slot.color }} />
                        <span className="text-slate-400">{slot.color}</span>
                      </div>
                    </td>
                    <td className="px-4 py-2 text-slate-600">
                      {slot.classes.map(c => c.label || c.subject).join(', ')}
                    </td>
                    <td className="px-4 py-2">
                      <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                        {slot.classCount}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
