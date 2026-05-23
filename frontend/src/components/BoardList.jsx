import { useState, useRef } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { updateList, deleteList, createCard } from '../api';
import CardItem from './CardItem';

// ─── SortableList ─────────────────────────────────────────────────────────────
// Wraps the list container so it can be dragged to reorder columns

function SortableList({ list, children, onRename, onDelete }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: list.id,
    data: { type: 'list' },
  });

  const dragStyle = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div ref={setNodeRef} style={dragStyle} className="shrink-0 w-[85vw] sm:w-72 max-w-88">
      <div
        className="rounded-xl flex flex-col max-h-[calc(100vh-160px)] sm:max-h-[calc(100vh-130px)]"
        style={{ backgroundColor: '#101204' }}
      >
        {/* Drag handle area — the whole header is draggable */}
        <div
          {...attributes}
          {...listeners}
          className="flex items-center justify-between px-3 py-2.5 cursor-grab active:cursor-grabbing"
        >
          <ListTitle list={list} onRename={onRename} />

          <button
            onPointerDown={(e) => e.stopPropagation()}
            onClick={onDelete}
            className="p-1 rounded transition-colors hover:bg-white/10"
            style={{ color: '#8c9bab' }}
            title="Delete list"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}

// ─── ListTitle ────────────────────────────────────────────────────────────────
// Click to edit the list name inline

function ListTitle({ list, onRename }) {
  const [isEditing, setIsEditing] = useState(false);
  const [titleValue, setTitleValue] = useState(list.title);

  function handleBlur() {
    setIsEditing(false);
    if (titleValue.trim() && titleValue !== list.title) {
      onRename(titleValue.trim());
    } else {
      setTitleValue(list.title);
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter') handleBlur();
    if (e.key === 'Escape') {
      setTitleValue(list.title);
      setIsEditing(false);
    }
  }

  if (isEditing) {
    return (
      <input
        autoFocus
        value={titleValue}
        onChange={(e) => setTitleValue(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        onPointerDown={(e) => e.stopPropagation()}
        className="font-semibold text-sm rounded px-2 py-0.5 outline-none w-full"
        style={{ backgroundColor: '#1d2125', border: '1px solid #579DFF', color: '#b6c2cf' }}
      />
    );
  }

  return (
    <h3
      className="font-semibold text-sm cursor-text flex-1 px-1 py-0.5 rounded hover:bg-white/5 transition-colors"
      style={{ color: '#b6c2cf' }}
      onClick={() => setIsEditing(true)}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {list.title}
      <span className="ml-1.5 text-xs font-normal" style={{ color: '#8c9bab' }}>
        {list.cards?.length || 0}
      </span>
    </h3>
  );
}

// ─── BoardList ────────────────────────────────────────────────────────────────
// The main exported component — renders a full list with its cards

export default function BoardList({ list, boardLabels, onCardClick, onRefresh }) {
  const [isAddingCard, setIsAddingCard] = useState(false);
  const [newCardTitle, setNewCardTitle] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const textareaRef = useRef(null);

  // Makes this list a valid drop target for cards
  const { setNodeRef } = useDroppable({ id: list.id, data: { type: 'list' } });

  async function handleRename(newTitle) {
    try {
      await updateList(list.id, { title: newTitle });
      onRefresh();
    } catch (err) {
      console.error('Failed to rename list:', err);
    }
  }

  async function handleDelete() {
    if (!confirm(`Delete list "${list.title}" and all its cards?`)) return;
    try {
      await deleteList(list.id);
      onRefresh();
    } catch (err) {
      console.error('Failed to delete list:', err);
    }
  }

  async function handleAddCard(e) {
    e.preventDefault();
    if (!newCardTitle.trim()) return;

    setIsSaving(true);
    try {
      await createCard({ list_id: list.id, title: newCardTitle.trim() });
      setNewCardTitle('');
      onRefresh();
      // Keep the form open so users can quickly add multiple cards
      setTimeout(() => textareaRef.current?.focus(), 100);
    } catch (err) {
      console.error('Failed to add card:', err);
    } finally {
      setIsSaving(false);
    }
  }

  function cancelAddCard() {
    setIsAddingCard(false);
    setNewCardTitle('');
  }

  const cardIds = (list.cards || []).map((c) => c.id);

  return (
    <SortableList list={list} onRename={handleRename} onDelete={handleDelete}>
      {/* Card list — also a drop zone */}
      <div ref={setNodeRef} className="px-2 py-1 overflow-y-scroll flex-1 space-y-2">
        <SortableContext items={cardIds} strategy={verticalListSortingStrategy}>
          {(list.cards || []).map((card) => (
            <CardItem
              key={card.id}
              card={card}
              boardLabels={boardLabels}
              onClick={() => onCardClick(card.id)}
            />
          ))}
        </SortableContext>
      </div>

      {/* Add card section */}
      <div className="px-2 pb-2 pt-1">
        {isAddingCard ? (
          <form onSubmit={handleAddCard}>
            <textarea
              ref={textareaRef}
              autoFocus
              value={newCardTitle}
              onChange={(e) => setNewCardTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleAddCard(e);
                }
                if (e.key === 'Escape') cancelAddCard();
              }}
              placeholder="Enter a title for this card..."
              rows={3}
              className="w-full rounded-lg px-3 py-2 text-sm outline-none resize-none"
              style={{ backgroundColor: '#1d2125', border: '1px solid #579DFF', color: '#b6c2cf' }}
            />
            <div className="flex items-center gap-2 mt-1.5">
              <button
                type="submit"
                disabled={isSaving || !newCardTitle.trim()}
                className="px-3 py-1.5 rounded text-sm font-semibold text-white disabled:opacity-40 transition-colors hover:opacity-90"
                style={{ backgroundColor: '#579DFF' }}
              >
                Add card
              </button>
              <button
                type="button"
                onClick={cancelAddCard}
                className="text-xl leading-none hover:text-white transition-colors"
                style={{ color: '#8c9bab' }}
              >
                ✕
              </button>
            </div>
          </form>
        ) : (
          <button
            onClick={() => setIsAddingCard(true)}
            className="w-full text-left flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-sm transition-colors hover:bg-white/10"
            style={{ color: '#8c9bab' }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Add a card
          </button>
        )}
      </div>
    </SortableList>
  );
}
