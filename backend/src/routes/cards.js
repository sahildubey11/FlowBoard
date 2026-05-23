const express = require('express');
const router = express.Router();
const {
  getCardById, createCard, updateCard, deleteCard, reorderCards,
  addLabel, removeLabel, addMember, removeMember,
  addChecklist, deleteChecklist, addChecklistItem, updateChecklistItem, deleteChecklistItem,
  searchCards
} = require('../controllers/cardController');

router.get('/search', searchCards);
router.get('/:id', getCardById);
router.post('/', createCard);
router.put('/reorder', reorderCards);
router.put('/:id', updateCard);
router.delete('/:id', deleteCard);

// Labels
router.post('/:id/labels', addLabel);
router.delete('/:id/labels/:label_id', removeLabel);

// Members
router.post('/:id/members', addMember);
router.delete('/:id/members/:member_id', removeMember);

// Checklists
router.post('/:id/checklists', addChecklist);
router.delete('/:id/checklists/:checklist_id', deleteChecklist);

// Checklist items
router.post('/checklists/:checklist_id/items', addChecklistItem);
router.put('/checklists/items/:item_id', updateChecklistItem);
router.delete('/checklists/items/:item_id', deleteChecklistItem);

module.exports = router;
