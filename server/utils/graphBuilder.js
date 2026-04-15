/**
 * Graph Builder Utility
 * 
 * Constructs an Interval Graph from the timetable:
 *   - Each class = a NODE
 *   - Each clash (overlap) between two classes = an EDGE
 *
 * Graph Coloring:
 *   Uses greedy graph coloring to assign the minimum number of
 *   "time slots" (colors) such that no two adjacent (clashing) nodes
 *   share the same color. This gives a valid conflict-free schedule.
 *
 * The chromatic number χ(G) represents the minimum rooms/time slots needed.
 */

const { doClassesClash } = require('./clashDetector');

/**
 * Build adjacency list representation of the interval graph
 * @param {Array} classes
 * @returns {Object} { nodes, edges, adjacencyList }
 */
const buildIntervalGraph = (classes) => {
  const nodes = classes.map((cls, idx) => ({
    id: String(cls._id || cls.id),
    label: cls.subject,
    subject: cls.subject,
    code: cls.code,
    day: cls.day,
    startTime: cls.startTime,
    endTime: cls.endTime,
    instructor: cls.instructor,
    room: cls.room,
    type: cls.type,
    index: idx,
  }));

  const edges = [];
  const adjacencyList = {}; // { nodeId: Set of neighbor nodeIds }

  // Initialize adjacency list
  nodes.forEach((node) => {
    adjacencyList[node.id] = new Set();
  });

  // Find all clash pairs → edges
  for (let i = 0; i < classes.length; i++) {
    for (let j = i + 1; j < classes.length; j++) {
      if (doClassesClash(classes[i], classes[j])) {
        const idA = nodes[i].id;
        const idB = nodes[j].id;

        edges.push({
          id: `${idA}-${idB}`,
          source: idA,
          target: idB,
          sourceLabel: nodes[i].label,
          targetLabel: nodes[j].label,
          day: classes[i].day,
        });

        adjacencyList[idA].add(idB);
        adjacencyList[idB].add(idA);
      }
    }
  }

  // Convert Sets to Arrays for serialization
  const adjListSerialized = {};
  Object.entries(adjacencyList).forEach(([key, val]) => {
    adjListSerialized[key] = Array.from(val);
  });

  return { nodes, edges, adjacencyList: adjListSerialized };
};

/**
 * Greedy Graph Coloring Algorithm
 * 
 * Strategy: Process nodes in descending order of degree (most connected first)
 *           This heuristic typically produces near-optimal colorings.
 *
 * Time complexity: O(V² + E)  where V = nodes, E = edges
 *
 * @param {Array} nodes
 * @param {Object} adjacencyList
 * @returns {Object} { coloring, colorGroups, chromaticNumber, colorPalette }
 */
const greedyColorGraph = (nodes, adjacencyList) => {
  if (nodes.length === 0) {
    return { coloring: {}, colorGroups: {}, chromaticNumber: 0, colorPalette: [] };
  }

  // Sort nodes by degree (descending) for better coloring
  const sortedNodes = [...nodes].sort(
    (a, b) => (adjacencyList[b.id]?.length || 0) - (adjacencyList[a.id]?.length || 0)
  );

  const coloring = {}; // { nodeId: colorIndex }

  for (const node of sortedNodes) {
    const neighbors = adjacencyList[node.id] || [];
    const neighborColors = new Set(neighbors.map((nId) => coloring[nId]).filter((c) => c !== undefined));

    // Find the smallest non-negative integer not used by neighbors
    let color = 0;
    while (neighborColors.has(color)) {
      color++;
    }
    coloring[node.id] = color;
  }

  // Group nodes by color
  const colorGroups = {};
  Object.entries(coloring).forEach(([nodeId, color]) => {
    if (!colorGroups[color]) colorGroups[color] = [];
    colorGroups[color].push(nodeId);
  });

  const chromaticNumber = Object.keys(colorGroups).length;

  // Generate a distinct color palette for visualization
  const colorPalette = generateColorPalette(chromaticNumber);

  return { coloring, colorGroups, chromaticNumber, colorPalette };
};

/**
 * Generate a visually distinct color palette for graph coloring
 * @param {number} count - number of colors needed
 * @returns {Array} array of hex color strings
 */
const generateColorPalette = (count) => {
  const baseColors = [
    '#3B82F6', // blue
    '#10B981', // emerald
    '#F59E0B', // amber
    '#8B5CF6', // violet
    '#EF4444', // red
    '#06B6D4', // cyan
    '#F97316', // orange
    '#EC4899', // pink
    '#14B8A6', // teal
    '#84CC16', // lime
    '#6366F1', // indigo
    '#A78BFA', // purple
  ];

  if (count <= baseColors.length) {
    return baseColors.slice(0, count);
  }

  // Generate additional colors using HSL rotation
  const colors = [...baseColors];
  for (let i = baseColors.length; i < count; i++) {
    const hue = Math.round((i * 137.508) % 360); // Golden angle
    colors.push(`hsl(${hue}, 70%, 55%)`);
  }
  return colors;
};

/**
 * Calculate graph statistics
 * @param {Array} nodes
 * @param {Array} edges
 * @param {Object} adjacencyList
 * @param {Object} coloring
 * @returns {Object} stats
 */
const computeGraphStats = (nodes, edges, adjacencyList, coloring) => {
  if (nodes.length === 0) {
    return {
      nodeCount: 0,
      edgeCount: 0,
      clashCount: edges.length,
      maxDegree: 0,
      avgDegree: 0,
      mostConflictingNode: null,
      isolatedNodes: [],
      density: 0,
    };
  }

  // Compute degrees
  const degrees = nodes.map((node) => ({
    ...node,
    degree: (adjacencyList[node.id] || []).length,
  }));

  const maxDegreeNode = degrees.reduce((max, n) => (n.degree > max.degree ? n : max), degrees[0]);
  const totalDegree = degrees.reduce((sum, n) => sum + n.degree, 0);
  const avgDegree = totalDegree / nodes.length;

  // Graph density: |E| / (|V| * (|V|-1) / 2)
  const maxEdges = (nodes.length * (nodes.length - 1)) / 2;
  const density = maxEdges > 0 ? edges.length / maxEdges : 0;

  // Isolated nodes (degree 0 = no clashes)
  const isolatedNodes = degrees.filter((n) => n.degree === 0);

  return {
    nodeCount: nodes.length,
    edgeCount: edges.length,
    clashCount: edges.length,
    maxDegree: maxDegreeNode.degree,
    avgDegree: Math.round(avgDegree * 100) / 100,
    mostConflictingNode: maxDegreeNode.degree > 0 ? maxDegreeNode : null,
    isolatedNodes: isolatedNodes.map((n) => ({ id: n.id, label: n.label })),
    density: Math.round(density * 1000) / 1000,
  };
};

/**
 * Build the full graph data structure for visualization and analysis
 * @param {Array} classes
 * @returns {Object} complete graph data
 */
const buildFullGraph = (classes) => {
  const { nodes, edges, adjacencyList } = buildIntervalGraph(classes);
  const { coloring, colorGroups, chromaticNumber, colorPalette } = greedyColorGraph(nodes, adjacencyList);
  const stats = computeGraphStats(nodes, edges, adjacencyList, coloring);

  // Attach coloring info to nodes for visualization
  const coloredNodes = nodes.map((node) => ({
    ...node,
    colorIndex: coloring[node.id] ?? 0,
    colorHex: colorPalette[coloring[node.id] ?? 0] || '#9CA3AF',
    degree: (adjacencyList[node.id] || []).length,
    isConflicted: (adjacencyList[node.id] || []).length > 0,
    isMostConflicted: stats.mostConflictingNode?.id === node.id,
  }));

  // Build schedule suggestion from coloring
  const scheduleSuggestion = buildScheduleSuggestion(coloredNodes, colorGroups, colorPalette);

  return {
    nodes: coloredNodes,
    edges,
    adjacencyList,
    coloring,
    colorGroups,
    chromaticNumber,
    colorPalette,
    stats,
    scheduleSuggestion,
  };
};

/**
 * Build human-readable schedule suggestion from graph coloring
 * @param {Array} coloredNodes
 * @param {Object} colorGroups  { colorIndex: [nodeIds] }
 * @param {Array} colorPalette
 * @returns {Array} schedule groups with names
 */
const buildScheduleSuggestion = (coloredNodes, colorGroups, colorPalette) => {
  const nodeMap = {};
  coloredNodes.forEach((n) => { nodeMap[n.id] = n; });

  return Object.entries(colorGroups).map(([colorIdx, nodeIds]) => ({
    slotIndex: Number(colorIdx),
    slotName: `Time Slot ${Number(colorIdx) + 1}`,
    color: colorPalette[Number(colorIdx)] || '#9CA3AF',
    classes: nodeIds.map((id) => nodeMap[id]).filter(Boolean),
    classCount: nodeIds.length,
  }));
};

module.exports = {
  buildIntervalGraph,
  greedyColorGraph,
  computeGraphStats,
  buildFullGraph,
  generateColorPalette,
};
