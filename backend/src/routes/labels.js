const express = require('express');
const router = express.Router();
const { getLabelsByBoard, createLabel, updateLabel, deleteLabel } = require('../controllers/labelController');

router.get('/board/:board_id', getLabelsByBoard);
router.post('/', createLabel);
router.put('/:id', updateLabel);
router.delete('/:id', deleteLabel);

module.exports = router;
