import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import {
  getCardById,
  updateCard,
  deleteCard,
  addLabelToCard,
  removeLabelFromCard,
  addMemberToCard,
  removeMemberFromCard,
  addChecklist,
  deleteChecklist,
  addChecklistItem,
  updateChecklistItem,
  deleteChecklistItem,
} from '../api';

const COVER_COLORS = [
  '#EB5A46', '#FF9F1A', '#F2D600', '#61BD4F',
  '#0079BF', '#C377E0', '#FF78CB', '#00C2E0',
  '#51E898', '#344563',
];

export default function CardModal({ cardId, boardId, boardLabels, allMembers, onClose }) {
  const [card, setCard] = useState(null);
  const [loading, setLoading] = useState(true);

  // Inline editing state
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleValue, setTitleValue] = useState('');
  const [isEditingDesc, setIsEditingDesc] = useState(false);
  const [descValue, setDescValue] = useState('');
  const [dueDateValue, setDueDateValue] = useState('');

  // Sidebar picker visibility
  const [showLabels, setShowLabels] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showCoverPicker, setShowCoverPicker] = useState(false);
  const [showChecklistForm, setShowChecklistForm] = useState(false);
  const [newChecklistTitle, setNewChecklistTitle] = useState('');

  // Per-checklist new item text
  const [newItemText, setNewItemText] = useState({});

  useEffect(() => {
    loadCard();
  }, [cardId]);

  async function loadCard() {
    try {
      const res = await getCardById(cardId);
      const data = res.data;
      setCard(data);
      setTitleValue(data.title);
      setDescValue(data.description || '');
      setDueDateValue(
        data.due_date ? format(new Date(data.due_date), "yyyy-MM-dd'T'HH:mm") : ''
      );
    } catch (err) {
      console.error('Failed to load card:', err);
    } finally {
      setLoading(false);
    }
  }

  // ─── Card field updates ───────────────────────────────────────────────────

  async function saveTitle() {
    if (!titleValue.trim()) return;
    setIsEditingTitle(false);
    try {
      await updateCard(cardId, { title: titleValue.trim() });
      setCard((prev) => ({ ...prev, title: titleValue.trim() }));
    } catch (err) {
      console.error('Failed to update title:', err);
    }
  }

  async function saveDescription() {
    setIsEditingDesc(false);
    try {
      await updateCard(cardId, { description: descValue });
      setCard((prev) => ({ ...prev, description: descValue }));
    } catch (err) {
      console.error('Failed to update description:', err);
    }
  }

  async function saveDueDate() {
    setShowDatePicker(false);
    try {
      await updateCard(cardId, { due_date: dueDateValue || null });
      setCard((prev) => ({ ...prev, due_date: dueDateValue || null }));
    } catch (err) {
      console.error('Failed to update due date:', err);
    }
  }

  async function removeDueDate() {
    setDueDateValue('');
    setShowDatePicker(false);
    try {
      await updateCard(cardId, { due_date: null });
      setCard((prev) => ({ ...prev, due_date: null }));
    } catch (err) {
      console.error('Failed to remove due date:', err);
    }
  }

  async function setCoverColor(color) {
    setShowCoverPicker(false);
    try {
      await updateCard(cardId, { cover_color: color });
      setCard((prev) => ({ ...prev, cover_color: color }));
    } catch (err) {
      console.error('Failed to set cover:', err);
    }
  }

  async function archiveCard() {
    if (!confirm('Archive this card?')) return;
    try {
      await updateCard(cardId, { archived: true });
      onClose();
    } catch (err) {
      console.error('Failed to archive card:', err);
    }
  }

  async function handleDeleteCard() {
    if (!confirm('Permanently delete this card?')) return;
    try {
      await deleteCard(cardId);
      onClose();
    } catch (err) {
      console.error('Failed to delete card:', err);
    }
  }

  // ─── Labels ───────────────────────────────────────────────────────────────

  async function toggleLabel(labelId) {
    const alreadyAdded = card.labels?.some((l) => l.id === labelId);
    try {
      if (alreadyAdded) {
        await removeLabelFromCard(cardId, labelId);
        setCard((prev) => ({ ...prev, labels: prev.labels.filter((l) => l.id !== labelId) }));
      } else {
        await addLabelToCard(cardId, labelId);
        const label = boardLabels.find((l) => l.id === labelId);
        setCard((prev) => ({ ...prev, labels: [...(prev.labels || []), label] }));
      }
    } catch (err) {
      console.error('Failed to toggle label:', err);
    }
  }

  // ─── Members ──────────────────────────────────────────────────────────────

  async function toggleMember(memberId) {
    const alreadyAdded = card.members?.some((m) => m.id === memberId);
    try {
      if (alreadyAdded) {
        await removeMemberFromCard(cardId, memberId);
        setCard((prev) => ({ ...prev, members: prev.members.filter((m) => m.id !== memberId) }));
      } else {
        await addMemberToCard(cardId, memberId);
        const member = allMembers.find((m) => m.id === memberId);
        setCard((prev) => ({ ...prev, members: [...(prev.members || []), member] }));
      }
    } catch (err) {
      console.error('Failed to toggle member:', err);
    }
  }

  // ─── Checklists ───────────────────────────────────────────────────────────

  async function handleAddChecklist(e) {
    e.preventDefault();
    if (!newChecklistTitle.trim()) return;
    try {
      const res = await addChecklist(cardId, newChecklistTitle.trim());
      setCard((prev) => ({ ...prev, checklists: [...(prev.checklists || []), res.data] }));
      setNewChecklistTitle('');
      setShowChecklistForm(false);
    } catch (err) {
      console.error('Failed to add checklist:', err);
    }
  }

  async function handleDeleteChecklist(checklistId) {
    try {
      await deleteChecklist(cardId, checklistId);
      setCard((prev) => ({
        ...prev,
        checklists: prev.checklists.filter((cl) => cl.id !== checklistId),
      }));
    } catch (err) {
      console.error('Failed to delete checklist:', err);
    }
  }

  async function handleAddItem(e, checklistId) {
    e.preventDefault();
    const text = newItemText[checklistId] || '';
    if (!text.trim()) return;
    try {
      const res = await addChecklistItem(checklistId, text.trim());
      setCard((prev) => ({
        ...prev,
        checklists: prev.checklists.map((cl) =>
          cl.id === checklistId
            ? { ...cl, items: [...(cl.items || []), res.data] }
            : cl
        ),
      }));
      setNewItemText((prev) => ({ ...prev, [checklistId]: '' }));
    } catch (err) {
      console.error('Failed to add checklist item:', err);
    }
  }

  async function handleToggleItem(checklistId, itemId, currentState) {
    try {
      const res = await updateChecklistItem(itemId, { completed: !currentState });
      setCard((prev) => ({
        ...prev,
        checklists: prev.checklists.map((cl) =>
          cl.id === checklistId
            ? { ...cl, items: cl.items.map((item) => (item.id === itemId ? res.data : item)) }
            : cl
        ),
      }));
    } catch (err) {
      console.error('Failed to toggle item:', err);
    }
  }

  async function handleDeleteItem(checklistId, itemId) {
    try {
      await deleteChecklistItem(itemId);
      setCard((prev) => ({
        ...prev,
        checklists: prev.checklists.map((cl) =>
          cl.id === checklistId
            ? { ...cl, items: cl.items.filter((item) => item.id !== itemId) }
            : cl
        ),
      }));
    } catch (err) {
      console.error('Failed to delete item:', err);
    }
  }

  function getChecklistProgress(checklist) {
    const total = checklist.items?.length || 0;
    const done = checklist.items?.filter((i) => i.completed).length || 0;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    return { total, done, pct };
  }

  // ─── Render ───────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="modal-backdrop" onClick={onClose}>
        <div className="rounded-xl p-8 w-full max-w-2xl mx-4" style={{ backgroundColor: '#282e33' }}>
          <p style={{ color: '#8c9bab' }}>Loading...</p>
        </div>
      </div>
    );
  }

  if (!card) return null;

  const isOverdue = card.due_date && new Date(card.due_date) < new Date();

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="rounded-xl w-full max-w-2xl mx-4 mb-8 shadow-2xl fade-in overflow-hidden"
        style={{ backgroundColor: '#282e33' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cover color bar */}
        {card.cover_color && (
          <div className="h-32" style={{ backgroundColor: card.cover_color }} />
        )}

        <div className="p-6 relative">
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-lg transition-colors hover:bg-white/10"
            style={{ color: '#8c9bab' }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>

          <div className="flex gap-6">
            {/* ── Left column: main content ── */}
            <div className="flex-1 min-w-0">

              {/* Title */}
              <div className="mb-4">
                {isEditingTitle ? (
                  <textarea
                    autoFocus
                    rows={2}
                    value={titleValue}
                    onChange={(e) => setTitleValue(e.target.value)}
                    onBlur={saveTitle}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        saveTitle();
                      }
                    }}
                    className="w-full text-xl font-bold rounded-lg px-3 py-2 outline-none resize-none"
                    style={{ backgroundColor: '#1d2125', border: '1px solid #579DFF', color: '#b6c2cf' }}
                  />
                ) : (
                  <h2
                    className="text-xl font-bold cursor-pointer rounded-lg px-2 py-1 -mx-2 hover:bg-white/5 transition-colors"
                    style={{ color: '#b6c2cf' }}
                    onClick={() => setIsEditingTitle(true)}
                  >
                    {card.title}
                  </h2>
                )}
              </div>

              {/* Labels */}
              {card.labels && card.labels.length > 0 && (
                <div className="mb-4">
                  <h4 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: '#8c9bab' }}>
                    Labels
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {card.labels.map((label) => (
                      <span
                        key={label.id}
                        onClick={() => toggleLabel(label.id)}
                        className="px-3 py-1 rounded text-white text-xs font-semibold cursor-pointer hover:opacity-80 transition-opacity"
                        style={{ backgroundColor: label.color }}
                        title="Click to remove"
                      >
                        {label.name || label.color}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Members */}
              {card.members && card.members.length > 0 && (
                <div className="mb-4">
                  <h4 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: '#8c9bab' }}>
                    Members
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {card.members.map((member) => (
                      <div
                        key={member.id}
                        onClick={() => toggleMember(member.id)}
                        className="flex items-center gap-1.5 rounded-full pl-1 pr-2 py-0.5 cursor-pointer hover:opacity-80 transition-opacity"
                        style={{ backgroundColor: 'rgba(255,255,255,0.1)' }}
                        title="Click to remove"
                      >
                        <div
                          className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white"
                          style={{ backgroundColor: member.avatar_color }}
                        >
                          {member.initials[0]}
                        </div>
                        <span className="text-xs" style={{ color: '#b6c2cf' }}>{member.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Due date */}
              {card.due_date && (
                <div className="mb-4">
                  <h4 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: '#8c9bab' }}>
                    Due Date
                  </h4>
                  <span
                    onClick={() => setShowDatePicker(true)}
                    className={`inline-flex items-center gap-1.5 text-sm px-2.5 py-1 rounded-lg cursor-pointer ${
                      isOverdue ? 'bg-red-900/50 text-red-300' : 'text-[#b6c2cf]'
                    }`}
                    style={!isOverdue ? { backgroundColor: 'rgba(255,255,255,0.1)' } : {}}
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="10" />
                      <path d="M12 6v6l4 2" />
                    </svg>
                    {format(new Date(card.due_date), 'MMM d, yyyy h:mm a')}
                  </span>
                </div>
              )}

              {/* Description */}
              <div className="mb-4">
                <div className="flex items-center gap-2 mb-2">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8c9bab" strokeWidth="2">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                  </svg>
                  <h4 className="font-semibold text-sm" style={{ color: '#b6c2cf' }}>Description</h4>
                </div>

                {isEditingDesc ? (
                  <div>
                    <textarea
                      autoFocus
                      rows={4}
                      value={descValue}
                      onChange={(e) => setDescValue(e.target.value)}
                      placeholder="Add a more detailed description..."
                      className="w-full rounded-lg px-3 py-2 text-sm outline-none resize-none"
                      style={{ backgroundColor: '#1d2125', border: '1px solid #579DFF', color: '#b6c2cf' }}
                    />
                    <div className="flex gap-2 mt-1.5">
                      <button
                        onClick={saveDescription}
                        className="px-3 py-1.5 rounded text-sm font-semibold text-white hover:opacity-90"
                        style={{ backgroundColor: '#579DFF' }}
                      >
                        Save
                      </button>
                      <button
                        onClick={() => { setIsEditingDesc(false); setDescValue(card.description || ''); }}
                        className="px-2 py-1.5 text-sm hover:text-white transition-colors"
                        style={{ color: '#8c9bab' }}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    onClick={() => setIsEditingDesc(true)}
                    className="min-h-[60px] rounded-lg px-3 py-2 text-sm cursor-pointer transition-colors hover:bg-white/5"
                    style={{
                      backgroundColor: 'rgba(255,255,255,0.05)',
                      color: descValue ? '#b6c2cf' : '#8c9bab',
                    }}
                  >
                    {descValue || 'Add a more detailed description...'}
                  </div>
                )}
              </div>

              {/* Checklists */}
              {(card.checklists || []).map((checklist) => {
                const { done, total, pct } = getChecklistProgress(checklist);
                return (
                  <div key={checklist.id} className="mb-4">
                    <div className="flex items-center gap-2 mb-2">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8c9bab" strokeWidth="2">
                        <polyline points="9 11 12 14 22 4" />
                        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                      </svg>
                      <h4 className="font-semibold text-sm flex-1" style={{ color: '#b6c2cf' }}>
                        {checklist.title}
                      </h4>
                      <button
                        onClick={() => handleDeleteChecklist(checklist.id)}
                        className="text-xs px-2 py-1 rounded transition-colors hover:bg-white/10"
                        style={{ color: '#8c9bab' }}
                      >
                        Delete
                      </button>
                    </div>

                    {/* Progress bar */}
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-xs w-8 text-right" style={{ color: '#8c9bab' }}>{pct}%</span>
                      <div className="flex-1 rounded-full h-1.5" style={{ backgroundColor: 'rgba(255,255,255,0.1)' }}>
                        <div
                          className="h-1.5 rounded-full transition-all"
                          style={{ width: `${pct}%`, backgroundColor: pct === 100 ? '#61BD4F' : '#579DFF' }}
                        />
                      </div>
                    </div>

                    {/* Items */}
                    {(checklist.items || []).map((item) => (
                      <div key={item.id} className="flex items-start gap-2 py-1 group/item">
                        <input
                          type="checkbox"
                          checked={item.completed}
                          onChange={() => handleToggleItem(checklist.id, item.id, item.completed)}
                          className="mt-0.5 cursor-pointer"
                          style={{ accentColor: '#579DFF' }}
                        />
                        <span
                          className={`text-sm flex-1 ${item.completed ? 'line-through' : ''}`}
                          style={{ color: item.completed ? '#8c9bab' : '#b6c2cf' }}
                        >
                          {item.title}
                        </span>
                        <button
                          onClick={() => handleDeleteItem(checklist.id, item.id)}
                          className="opacity-0 group-hover/item:opacity-100 transition-opacity hover:text-red-400"
                          style={{ color: '#8c9bab' }}
                        >
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M18 6 6 18M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    ))}

                    {/* Add item form */}
                    <form onSubmit={(e) => handleAddItem(e, checklist.id)} className="mt-1.5">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newItemText[checklist.id] || ''}
                          onChange={(e) =>
                            setNewItemText((prev) => ({ ...prev, [checklist.id]: e.target.value }))
                          }
                          placeholder="Add an item..."
                          className="flex-1 rounded-lg px-2 py-1.5 text-sm outline-none"
                          style={{
                            backgroundColor: '#1d2125',
                            border: '1px solid rgba(255,255,255,0.15)',
                            color: '#b6c2cf',
                          }}
                        />
                        <button
                          type="submit"
                          disabled={!(newItemText[checklist.id] || '').trim()}
                          className="px-2 py-1.5 rounded-lg text-sm disabled:opacity-40 transition-colors hover:bg-white/10"
                          style={{ backgroundColor: 'rgba(255,255,255,0.1)', color: '#b6c2cf' }}
                        >
                          Add
                        </button>
                      </div>
                    </form>
                  </div>
                );
              })}

              {/* New checklist form */}
              {showChecklistForm && (
                <form onSubmit={handleAddChecklist} className="mb-4">
                  <input
                    autoFocus
                    type="text"
                    value={newChecklistTitle}
                    onChange={(e) => setNewChecklistTitle(e.target.value)}
                    placeholder="Checklist title..."
                    className="w-full rounded-lg px-3 py-2 text-sm outline-none mb-2"
                    style={{ backgroundColor: '#1d2125', border: '1px solid #579DFF', color: '#b6c2cf' }}
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded text-sm font-semibold text-white hover:opacity-90"
                      style={{ backgroundColor: '#579DFF' }}
                    >
                      Add
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowChecklistForm(false)}
                      className="px-2 py-1.5 text-sm hover:text-white transition-colors"
                      style={{ color: '#8c9bab' }}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* ── Right column: sidebar actions ── */}
            <div className="w-40 shrink-0">
              <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: '#8c9bab' }}>
                Add to card
              </p>
              <div className="flex flex-col gap-1">
                <SidebarButton icon="👤" label="Members" onClick={() => setShowMembers((p) => !p)} />
                <SidebarButton icon="🏷️" label="Labels" onClick={() => setShowLabels((p) => !p)} />
                <SidebarButton icon="✅" label="Checklist" onClick={() => setShowChecklistForm(true)} />
                <SidebarButton icon="📅" label="Due Date" onClick={() => setShowDatePicker((p) => !p)} />
                <SidebarButton icon="🎨" label="Cover" onClick={() => setShowCoverPicker((p) => !p)} />
              </div>

              <p className="text-xs font-semibold uppercase tracking-wider mb-2 mt-4" style={{ color: '#8c9bab' }}>
                Actions
              </p>
              <div className="flex flex-col gap-1">
                <SidebarButton icon="📦" label="Archive" onClick={archiveCard} />
                <SidebarButton icon="🗑️" label="Delete" onClick={handleDeleteCard} danger />
              </div>

              {/* Label picker */}
              {showLabels && (
                <Picker title="Labels" onClose={() => setShowLabels(false)}>
                  {boardLabels.map((label) => {
                    const isActive = card.labels?.some((l) => l.id === label.id);
                    return (
                      <div
                        key={label.id}
                        onClick={() => toggleLabel(label.id)}
                        className="flex items-center gap-2 cursor-pointer rounded-lg px-2 py-1.5 mb-1 hover:bg-white/5 transition-colors"
                      >
                        <div className="w-8 h-5 rounded" style={{ backgroundColor: label.color }} />
                        <span className="text-xs flex-1" style={{ color: '#b6c2cf' }}>{label.name}</span>
                        {isActive && <span className="text-green-400 text-xs">✓</span>}
                      </div>
                    );
                  })}
                </Picker>
              )}

              {/* Member picker */}
              {showMembers && (
                <Picker title="Members" onClose={() => setShowMembers(false)}>
                  {allMembers.map((member) => {
                    const isActive = card.members?.some((m) => m.id === member.id);
                    return (
                      <div
                        key={member.id}
                        onClick={() => toggleMember(member.id)}
                        className="flex items-center gap-2 cursor-pointer rounded-lg px-1 py-1.5 mb-1 hover:bg-white/5 transition-colors"
                      >
                        <div
                          className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                          style={{ backgroundColor: member.avatar_color }}
                        >
                          {member.initials[0]}
                        </div>
                        <span className="text-xs flex-1" style={{ color: '#b6c2cf' }}>{member.name}</span>
                        {isActive && <span className="text-green-400 text-xs">✓</span>}
                      </div>
                    );
                  })}
                </Picker>
              )}

              {/* Due date picker */}
              {showDatePicker && (
                <Picker title="Due Date" onClose={() => setShowDatePicker(false)}>
                  <input
                    type="datetime-local"
                    value={dueDateValue}
                    onChange={(e) => setDueDateValue(e.target.value)}
                    className="w-full rounded-lg px-2 py-1.5 text-xs outline-none mb-2"
                    style={{
                      backgroundColor: '#1d2125',
                      border: '1px solid rgba(255,255,255,0.15)',
                      color: '#b6c2cf',
                    }}
                  />
                  <div className="flex gap-1">
                    <button
                      onClick={saveDueDate}
                      className="px-2 py-1 rounded text-xs text-white hover:opacity-90"
                      style={{ backgroundColor: '#579DFF' }}
                    >
                      Save
                    </button>
                    <button
                      onClick={removeDueDate}
                      className="px-2 py-1 rounded text-xs transition-colors hover:bg-white/10"
                      style={{ backgroundColor: 'rgba(255,255,255,0.1)', color: '#b6c2cf' }}
                    >
                      Remove
                    </button>
                  </div>
                </Picker>
              )}

              {/* Cover color picker */}
              {showCoverPicker && (
                <Picker title="Cover Color" onClose={() => setShowCoverPicker(false)}>
                  <div className="grid grid-cols-5 gap-1">
                    {COVER_COLORS.map((color) => (
                      <button
                        key={color}
                        onClick={() => setCoverColor(color)}
                        className="w-6 h-6 rounded hover:scale-110 transition-transform"
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                  {card.cover_color && (
                    <button
                      onClick={() => setCoverColor(null)}
                      className="mt-2 text-xs w-full text-center hover:text-white transition-colors"
                      style={{ color: '#8c9bab' }}
                    >
                      Remove cover
                    </button>
                  )}
                </Picker>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Helper components ────────────────────────────────────────────────────────

function SidebarButton({ icon, label, onClick, danger }) {
  return (
    <button
      onClick={onClick}
      className="w-full text-left flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-colors hover:bg-white/10"
      style={{
        backgroundColor: 'rgba(255,255,255,0.08)',
        color: danger ? '#f87171' : '#b6c2cf',
      }}
    >
      <span>{icon}</span>
      <span>{label}</span>
    </button>
  );
}

function Picker({ title, onClose, children }) {
  return (
    <div
      className="mt-2 rounded-xl p-3 fade-in"
      style={{ backgroundColor: '#1d2125', border: '1px solid rgba(255,255,255,0.1)' }}
    >
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs font-semibold" style={{ color: '#8c9bab' }}>{title}</p>
        <button
          onClick={onClose}
          className="hover:text-white transition-colors"
          style={{ color: '#8c9bab' }}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>
      {children}
    </div>
  );
}
