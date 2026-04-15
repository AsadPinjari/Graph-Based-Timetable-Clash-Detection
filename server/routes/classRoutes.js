// routes/classRoutes.js
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/classController');

router.get('/',       ctrl.getAllClasses);
router.get('/:id',    ctrl.getClassById);
router.post('/',      ctrl.createClass);
router.post('/bulk',  ctrl.bulkCreateClasses);
router.put('/:id',    ctrl.updateClass);
router.delete('/',    ctrl.deleteAllClasses);
router.delete('/:id', ctrl.deleteClass);

module.exports = router;
