// routes/graphRoutes.js
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/graphController');

router.get('/', ctrl.getGraph);

module.exports = router;
