import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// ─── Boards ───────────────────────────────────────────────────────────────────

export function getBoards() {
  return api.get('/boards');
}

export function getBoardById(id) {
  return api.get(`/boards/${id}`);
}

export function createBoard(data) {
  return api.post('/boards', data);
}

export function updateBoard(id, data) {
  return api.put(`/boards/${id}`, data);
}

export function deleteBoard(id) {
  return api.delete(`/boards/${id}`);
}

// ─── Lists ────────────────────────────────────────────────────────────────────

export function createList(data) {
  return api.post('/lists', data);
}

export function updateList(id, data) {
  return api.put(`/lists/${id}`, data);
}

export function deleteList(id) {
  return api.delete(`/lists/${id}`);
}

export function reorderLists(lists) {
  return api.put('/lists/reorder', { lists });
}

// ─── Cards ────────────────────────────────────────────────────────────────────

export function getCardById(id) {
  return api.get(`/cards/${id}`);
}

export function createCard(data) {
  return api.post('/cards', data);
}

export function updateCard(id, data) {
  return api.put(`/cards/${id}`, data);
}

export function deleteCard(id) {
  return api.delete(`/cards/${id}`);
}

export function reorderCards(cards) {
  return api.put('/cards/reorder', { cards });
}

export function searchCards(params) {
  return api.get('/cards/search', { params });
}

// ─── Card Labels ──────────────────────────────────────────────────────────────

export function addLabelToCard(cardId, labelId) {
  return api.post(`/cards/${cardId}/labels`, { label_id: labelId });
}

export function removeLabelFromCard(cardId, labelId) {
  return api.delete(`/cards/${cardId}/labels/${labelId}`);
}

// ─── Card Members ─────────────────────────────────────────────────────────────

export function addMemberToCard(cardId, memberId) {
  return api.post(`/cards/${cardId}/members`, { member_id: memberId });
}

export function removeMemberFromCard(cardId, memberId) {
  return api.delete(`/cards/${cardId}/members/${memberId}`);
}

// ─── Checklists ───────────────────────────────────────────────────────────────

export function addChecklist(cardId, title) {
  return api.post(`/cards/${cardId}/checklists`, { title });
}

export function deleteChecklist(cardId, checklistId) {
  return api.delete(`/cards/${cardId}/checklists/${checklistId}`);
}

// ─── Checklist Items ──────────────────────────────────────────────────────────

export function addChecklistItem(checklistId, title) {
  return api.post(`/cards/checklists/${checklistId}/items`, { title });
}

export function updateChecklistItem(itemId, data) {
  return api.put(`/cards/checklists/items/${itemId}`, data);
}

export function deleteChecklistItem(itemId) {
  return api.delete(`/cards/checklists/items/${itemId}`);
}

// ─── Members ──────────────────────────────────────────────────────────────────

export function getMembers() {
  return api.get('/members');
}

export function createMember(data) {
  return api.post('/members', data);
}

// ─── Labels ───────────────────────────────────────────────────────────────────

export function getLabelsByBoard(boardId) {
  return api.get(`/labels/board/${boardId}`);
}

export function createLabel(data) {
  return api.post('/labels', data);
}

export function updateLabel(id, data) {
  return api.put(`/labels/${id}`, data);
}

export function deleteLabel(id) {
  return api.delete(`/labels/${id}`);
}

export default api;
