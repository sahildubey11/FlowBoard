import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  DndContext,
  DragOverlay,
  closestCorners,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import { getBoardById, reorderLists, reorderCards, getMembers } from '../api';
import BoardList from '../components/BoardList';
import AddList from '../components/AddList';
import CardModal from '../components/CardModal';
import FilterBar from '../components/FilterBar';
import CardItem from '../components/CardItem';

export default function BoardPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [board, setBoard] = useState(null);
  const [lists, setLists] = useState([]);
  const [allMembers, setAllMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCard, setActiveCard] = useState(null);
  const [activeList, setActiveList] = useState(null);
  const [selectedCardId, setSelectedCardId] = useState(null);
  const [filters, setFilters] = useState({ label: '', member: '', due: '' });

  // Require at least 5px of movement before a drag starts
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  useEffect(() => {
    loadBoard();
    loadMembers();
  }, [id]);

  async function loadBoard() {
    try {
      const res = await getBoardById(id);
      setBoard(res.data);
      setLists(res.data.lists || []);
    } catch (err) {
      console.error('Failed to load board:', err);
      navigate('/');
    } finally {
      setLoading(false);
    }
  }

  async function loadMembers() {
    try {
      const res = await getMembers();
      setAllMembers(res.data);
    } catch (err) {
      console.error('Failed to load members:', err);
    }
  }

  // Re-fetch the board after any mutation (card move, rename, etc.)
  const refreshBoard = useCallback(async () => {
    try {
      const res = await getBoardById(id);
      setBoard(res.data);
      setLists(res.data.lists || []);
    } catch (err) {
      console.error('Failed to refresh board:', err);
    }
  }, [id]);

  // Find which list a given card belongs to
  function findListByCardId(cardId) {
    return lists.find((list) => list.cards?.some((card) => card.id === cardId));
  }

  // ─── Drag handlers ────────────────────────────────────────────────────────

  function handleDragStart(event) {
    const { active } = event;
    const type = active.data.current?.type;

    if (type === 'card') {
      const parentList = findListByCardId(active.id);
      const card = parentList?.cards?.find((c) => c.id === active.id);
      setActiveCard(card || null);
    } else if (type === 'list') {
      const list = lists.find((l) => l.id === active.id);
      setActiveList(list || null);
    }
  }

  function handleDragOver(event) {
    const { active, over } = event;
    if (!over) return;
    if (active.data.current?.type !== 'card') return;

    const sourceList = findListByCardId(active.id);
    if (!sourceList) return;

    // Figure out which list we're hovering over
    let targetListId;
    if (over.data.current?.type === 'card') {
      targetListId = findListByCardId(over.id)?.id;
    } else {
      targetListId = over.id;
    }

    if (!targetListId || sourceList.id === targetListId) return;

    // Optimistically move the card to the target list
    setLists((prev) => {
      const updated = prev.map((l) => ({ ...l, cards: [...(l.cards || [])] }));
      const src = updated.find((l) => l.id === sourceList.id);
      const dst = updated.find((l) => l.id === targetListId);
      if (!src || !dst) return prev;

      const cardIndex = src.cards.findIndex((c) => c.id === active.id);
      if (cardIndex === -1) return prev;

      const [movedCard] = src.cards.splice(cardIndex, 1);
      movedCard.list_id = targetListId;
      dst.cards.push(movedCard);

      return updated;
    });
  }

  async function handleDragEnd(event) {
    const { active, over } = event;
    setActiveCard(null);
    setActiveList(null);

    if (!over) return;

    const type = active.data.current?.type;

    if (type === 'list') {
      const oldIndex = lists.findIndex((l) => l.id === active.id);
      const newIndex = lists.findIndex((l) => l.id === over.id);

      if (oldIndex !== newIndex) {
        const reordered = arrayMove(lists, oldIndex, newIndex);
        setLists(reordered);

        try {
          await reorderLists(reordered.map((l, i) => ({ id: l.id, position: i })));
        } catch (err) {
          console.error('Failed to save list order:', err);
          refreshBoard();
        }
      }
      return;
    }

    if (type === 'card') {
      // Build a flat list of all cards with their new positions
      const allCards = [];
      lists.forEach((list) => {
        (list.cards || []).forEach((card, index) => {
          allCards.push({ id: card.id, list_id: list.id, position: index });
        });
      });

      try {
        await reorderCards(allCards);
      } catch (err) {
        console.error('Failed to save card order:', err);
        refreshBoard();
      }
    }
  }

  // ─── Filtering ────────────────────────────────────────────────────────────

  function getFilteredLists() {
    const { label, member, due } = filters;
    if (!label && !member && !due) return lists;

    return lists.map((list) => ({
      ...list,
      cards: (list.cards || []).filter((card) => {
        if (label && !card.labels?.some((l) => l.id === label)) return false;
        if (member && !card.members?.some((m) => m.id === member)) return false;

        if (due) {
          if (!card.due_date) return false;
          const dueDate = new Date(card.due_date);
          const now = new Date();

          if (due === 'overdue' && dueDate >= now) return false;
          if (due === 'soon') {
            const daysUntilDue = (dueDate - now) / (1000 * 60 * 60 * 24);
            if (daysUntilDue < 0 || daysUntilDue > 3) return false;
          }
        }

        return true;
      }),
    }));
  }

  // ─── Render ───────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-sm" style={{ color: '#8c9bab' }}>Loading board...</p>
      </div>
    );
  }

  const filteredLists = getFilteredLists();

  const boardBackground = board?.background_color?.startsWith('linear-gradient')
    ? { background: board.background_color }
    : { backgroundColor: board?.background_color || '#6B3FA0' };

  return (
    <div className="flex flex-col flex-1 min-h-0" style={boardBackground}>

      {/* Board header */}
      <div
        className="px-4 py-2 flex items-center gap-3 shrink-0"
        style={{ backgroundColor: 'rgba(0,0,0,0.25)', backdropFilter: 'blur(4px)' }}
      >
        <h1 className="text-white font-bold text-lg">{board?.title}</h1>

        <div className="w-px h-5 bg-white/30" />

        {/* Board member avatars */}
        <div className="flex -space-x-1">
          {(board?.members || []).map((member) => (
            <div
              key={member.id}
              className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white border-2 border-white/30"
              style={{ backgroundColor: member.avatar_color }}
              title={member.name}
            >
              {member.initials}
            </div>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-2">
          <FilterBar
            board={board}
            allMembers={allMembers}
            filters={filters}
            setFilters={setFilters}
          />

          <button
            className="flex items-center gap-1.5 px-3 py-1.5 rounded text-sm font-semibold text-white transition-colors hover:bg-white/30"
            style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
              <polyline points="16 6 12 2 8 6" />
              <line x1="12" y1="2" x2="12" y2="15" />
            </svg>
            Share
          </button>
        </div>
      </div>

      {/* Lists area */}
      <div className="flex-1 overflow-x-auto overflow-y-hidden p-3">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
        >
          <div className="flex gap-3 h-full items-start">
            {filteredLists.map((list) => (
              <BoardList
                key={list.id}
                list={list}
                boardId={id}
                boardLabels={board?.labels || []}
                allMembers={allMembers}
                onCardClick={setSelectedCardId}
                onRefresh={refreshBoard}
              />
            ))}
            <AddList boardId={id} onListAdded={refreshBoard} />
          </div>

          {/* Ghost element shown while dragging */}
          <DragOverlay>
            {activeCard && (
              <div className="rotate-2 opacity-90">
                <CardItem card={activeCard} boardLabels={board?.labels || []} isDragging />
              </div>
            )}
            {activeList && (
              <div
                className="opacity-90 w-72 rounded-xl p-2 shadow-2xl"
                style={{ backgroundColor: '#101204' }}
              >
                <p className="font-semibold text-sm px-2 py-1" style={{ color: '#b6c2cf' }}>
                  {activeList.title}
                </p>
              </div>
            )}
          </DragOverlay>
        </DndContext>
      </div>

      {/* Card detail modal */}
      {selectedCardId && (
        <CardModal
          cardId={selectedCardId}
          boardId={id}
          boardLabels={board?.labels || []}
          allMembers={allMembers}
          onClose={() => {
            setSelectedCardId(null);
            refreshBoard();
          }}
        />
      )}
    </div>
  );
}
