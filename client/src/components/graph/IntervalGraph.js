import React, { useEffect, useRef, useCallback } from 'react';
import * as d3 from 'd3';

/**
 * IntervalGraph
 * D3 force-directed graph: nodes = classes, edges = clashes
 * Node color = graph coloring assignment (conflict-free slot)
 * Node size  = proportional to degree (more clashes → bigger)
 * Red edge   = clash
 */
export default function IntervalGraph({ graphData, onNodeClick }) {
  const svgRef = useRef(null);
  const simRef = useRef(null);

  const draw = useCallback(() => {
    if (!graphData || !svgRef.current) return;

    const { nodes, edges, colorPalette } = graphData;
    const container = svgRef.current.parentElement;
    const W = container.clientWidth  || 700;
    const H = container.clientHeight || 500;

    // Clear previous
    d3.select(svgRef.current).selectAll('*').remove();

    const svg = d3.select(svgRef.current)
      .attr('width', W)
      .attr('height', H);

    // ── Defs: arrowhead marker ────────────────────────────────────────────
    svg.append('defs').append('marker')
      .attr('id', 'arrowhead')
      .attr('viewBox', '0 -4 8 8')
      .attr('refX', 18)
      .attr('markerWidth', 6)
      .attr('markerHeight', 6)
      .attr('orient', 'auto')
      .append('path')
      .attr('d', 'M0,-4L8,0L0,4')
      .attr('fill', '#ef4444')
      .attr('opacity', 0.6);

    // ── Zoom ──────────────────────────────────────────────────────────────
    const g = svg.append('g');
    svg.call(
      d3.zoom()
        .scaleExtent([0.3, 3])
        .on('zoom', (event) => g.attr('transform', event.transform))
    );

    // ── Build node/edge data copies ────────────────────────────────────────
    const nodeData = nodes.map(n => ({ ...n, x: W / 2, y: H / 2 }));
    const nodeMap  = Object.fromEntries(nodeData.map(n => [n.id, n]));

    const edgeData = edges.map(e => ({
      ...e,
      source: nodeMap[e.source] || e.source,
      target: nodeMap[e.target] || e.target,
    }));

    // ── Force simulation ──────────────────────────────────────────────────
    simRef.current = d3.forceSimulation(nodeData)
      .force('link', d3.forceLink(edgeData).id(d => d.id).distance(120).strength(0.5))
      .force('charge', d3.forceManyBody().strength(-280))
      .force('center', d3.forceCenter(W / 2, H / 2))
      .force('collision', d3.forceCollide().radius(d => getRadius(d) + 8));

    // ── Edges ─────────────────────────────────────────────────────────────
    const link = g.append('g')
      .selectAll('line')
      .data(edgeData)
      .join('line')
      .attr('class', 'link')
      .attr('stroke', '#ef4444')
      .attr('stroke-opacity', 0.5)
      .attr('stroke-width', 2)
      .attr('marker-end', 'url(#arrowhead)');

    // Clash label on edge
    const edgeLabel = g.append('g')
      .selectAll('text')
      .data(edgeData)
      .join('text')
      .attr('text-anchor', 'middle')
      .attr('font-size', 9)
      .attr('fill', '#ef4444')
      .attr('opacity', 0.7)
      .text('clash');

    // ── Nodes ─────────────────────────────────────────────────────────────
    const node = g.append('g')
      .selectAll('g')
      .data(nodeData)
      .join('g')
      .attr('cursor', 'pointer')
      .call(
        d3.drag()
          .on('start', (event, d) => {
            if (!event.active) simRef.current.alphaTarget(0.3).restart();
            d.fx = d.x; d.fy = d.y;
          })
          .on('drag', (event, d) => { d.fx = event.x; d.fy = event.y; })
          .on('end', (event, d) => {
            if (!event.active) simRef.current.alphaTarget(0);
            d.fx = null; d.fy = null;
          })
      )
      .on('click', (_, d) => onNodeClick && onNodeClick(d));

    // Glow ring for most-conflicted node
    node.filter(d => d.isMostConflicted)
      .append('circle')
      .attr('r', d => getRadius(d) + 6)
      .attr('fill', 'none')
      .attr('stroke', '#ef4444')
      .attr('stroke-width', 2)
      .attr('stroke-dasharray', '4 2')
      .attr('opacity', 0.6);

    // Main circle
    node.append('circle')
      .attr('r', d => getRadius(d))
      .attr('fill', d => colorPalette[d.colorIndex] || '#94a3b8')
      .attr('fill-opacity', 0.85)
      .attr('stroke', d => d.isConflicted ? '#ef4444' : '#fff')
      .attr('stroke-width', d => d.isConflicted ? 2.5 : 2);

    // Label text
    node.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', d => getRadius(d) + 14)
      .attr('font-size', 11)
      .attr('font-weight', 500)
      .attr('fill', '#334155')
      .text(d => d.label.length > 12 ? d.label.slice(0, 11) + '…' : d.label);

    // Degree badge
    node.filter(d => d.degree > 0)
      .append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', 4)
      .attr('font-size', 11)
      .attr('font-weight', 700)
      .attr('fill', '#fff')
      .text(d => d.degree);

    // ── Simulation tick ───────────────────────────────────────────────────
    simRef.current.on('tick', () => {
      link
        .attr('x1', d => d.source.x)
        .attr('y1', d => d.source.y)
        .attr('x2', d => d.target.x)
        .attr('y2', d => d.target.y);

      edgeLabel
        .attr('x', d => (d.source.x + d.target.x) / 2)
        .attr('y', d => (d.source.y + d.target.y) / 2 - 4);

      node.attr('transform', d => `translate(${d.x},${d.y})`);
    });

    // Tooltip on hover
    const tooltip = d3.select('body').selectAll('.graph-tooltip').data([1]).join('div')
      .attr('class', 'graph-tooltip')
      .style('position', 'fixed')
      .style('background', '#fff')
      .style('border', '1px solid #e2e8f0')
      .style('border-radius', '8px')
      .style('padding', '8px 12px')
      .style('font-size', '12px')
      .style('pointer-events', 'none')
      .style('box-shadow', '0 4px 12px rgba(0,0,0,0.12)')
      .style('opacity', 0)
      .style('z-index', 9999);

    node
      .on('mouseenter', (event, d) => {
        tooltip
          .html(`
            <div style="font-weight:600;color:#0f172a">${d.label}</div>
            ${d.code ? `<div style="color:#64748b">${d.code}</div>` : ''}
            <div style="color:#64748b;margin-top:4px">${d.day} · ${d.startTime}–${d.endTime}</div>
            <div style="margin-top:4px;color:${d.degree > 0 ? '#ef4444' : '#22c55e'};font-weight:500">
              ${d.degree > 0 ? `⚠ ${d.degree} clash${d.degree > 1 ? 'es' : ''}` : '✓ No clashes'}
            </div>
            <div style="color:#94a3b8;margin-top:2px">Slot ${d.colorIndex + 1}</div>
          `)
          .style('opacity', 1)
          .style('left', `${event.clientX + 14}px`)
          .style('top',  `${event.clientY - 10}px`);
      })
      .on('mousemove', (event) => {
        tooltip
          .style('left', `${event.clientX + 14}px`)
          .style('top',  `${event.clientY - 10}px`);
      })
      .on('mouseleave', () => {
        tooltip.style('opacity', 0);
      });

  }, [graphData, onNodeClick]);

  useEffect(() => {
    draw();
    return () => {
      if (simRef.current) simRef.current.stop();
    };
  }, [draw]);

  // Redraw on resize
  useEffect(() => {
    const observer = new ResizeObserver(() => draw());
    if (svgRef.current?.parentElement) {
      observer.observe(svgRef.current.parentElement);
    }
    return () => observer.disconnect();
  }, [draw]);

  return <svg ref={svgRef} className="w-full h-full" />;
}

function getRadius(d) {
  return 16 + Math.min(d.degree * 4, 20);
}
