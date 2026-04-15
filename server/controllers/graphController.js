/**
 * Graph Controller
 * Build and return interval graph data for visualization
 */

const Class = require('../models/Class');
const { buildFullGraph } = require('../utils/graphBuilder');

exports.getGraph = async (req, res) => {
  try {
    const { userId = 'default' } = req.query;
    const classes = await Class.find({ userId });

    if (classes.length === 0) {
      return res.json({
        success: true,
        data: {
          nodes: [], edges: [], adjacencyList: {},
          coloring: {}, colorGroups: {}, chromaticNumber: 0,
          colorPalette: [], stats: { nodeCount: 0, edgeCount: 0 },
          scheduleSuggestion: [],
        },
      });
    }

    const graphData = buildFullGraph(classes);
    res.json({ success: true, data: graphData });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Graph build failed', error: err.message });
  }
};
