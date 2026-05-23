const express = require('express');
const router = express.Router();
const { createList, updateList, deleteList, reorderLists } = require('../controllers/listController');

router.post('/', createList);
router.put('/reorder', reorderLists);
router.put('/:id', updateList);
router.delete('/:id', deleteList);

module.exports = router;
