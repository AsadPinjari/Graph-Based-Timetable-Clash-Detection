const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/clashController');

router.get('/detect',     ctrl.detectClashes);
router.get('/free-slots', ctrl.getFreeSlots);

module.exports = router;
