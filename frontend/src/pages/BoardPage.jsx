import { useState, useEffect, useRef } from 'react';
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
import { getBoardById, reorderLists, reorderCards, getMembers, updateBoard } from '../api';
import BoardList from '../components/BoardList';
import AddList from '../components/AddList';
import CardModal from '../components/CardModal';
import FilterBar from '../components/FilterBar';
import CardItem from '../components/CardItem';

const WALLPAPER_OPTIONS = [
  'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1506318137071-a8e063b4bec0?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1444703686981-a3abbc4d4fe3?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1454789548928-9efd52dc4031?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1477346611705-65d1883cee1e?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1443890923422-7819ed4101c0?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=1600&q=80',
];

const GRADIENT_OPTIONS = [
  { value: 'linear-gradient(135deg, #1d3b70 0%, #2f6ec9 100%)', icon: '❄️' },
  { value: 'linear-gradient(135deg, #1f4aa8 0%, #1e7be6 100%)', icon: '🌊' },
  { value: 'linear-gradient(135deg, #6554c0 0%, #f06aa7 100%)', icon: '🌈' },
  { value: 'linear-gradient(135deg, #f95d6a 0%, #ffa600 100%)', icon: '🔥' },
  { value: 'linear-gradient(135deg, #e35d9d 0%, #f58f7a 100%)', icon: '🌸' },
  { value: 'linear-gradient(135deg, #146b8c 0%, #53b89f 100%)', icon: '🌍' },
  { value: 'linear-gradient(135deg, #334d73 0%, #4a68a1 100%)', icon: '👽' },
  { value: 'linear-gradient(135deg, #4b2b2b 0%, #b04b37 100%)', icon: '🧗' },
];

const SOLID_COLOR_OPTIONS = ['#0f172a', '#d0932f', '#4f9a37', '#b84c35', '#89609e', '#cc5a93', '#51c271', '#1da9c7', '#89939d'];

function readCustomBackgrounds() {
  return JSON.parse(localStorage.getItem('flowboard-custom-backgrounds') || '{}');
}

function clearCustomBackground(boardId, setLocalCustomBackground) {
  const customByBoard = readCustomBackgrounds();
  if (!customByBoard[boardId]) return;

  delete customByBoard[boardId];
  localStorage.setItem('flowboard-custom-backgrounds', JSON.stringify(customByBoard));
  setLocalCustomBackground('');
}

function saveCustomBackground(boardId, value, setLocalCustomBackground) {
  const customByBoard = readCustomBackgrounds();
  customByBoard[boardId] = value;
  localStorage.setItem('flowboard-custom-backgrounds', JSON.stringify(customByBoard));
  setLocalCustomBackground(value);
}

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
  const [showBackgroundMenu, setShowBackgroundMenu] = useState(false);
  const [backgroundTab, setBackgroundTab] = useState('photos');
  const [localCustomBackground, setLocalCustomBackground] = useState('');
  const [isUpdatingBackground, setIsUpdatingBackground] = useState(false);
  const backgroundMenuRef = useRef(null);

  // Require at least 5px of movement before a drag starts
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  useEffect(() => {
    fetchBoard();
    fetchMembers();
  }, [id]);

  useEffect(() => {
    const customByBoard = readCustomBackgrounds();
    setLocalCustomBackground(customByBoard[id] || '');
  }, [id]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (!backgroundMenuRef.current) return;
      if (!backgroundMenuRef.current.contains(event.target)) {
        setShowBackgroundMenu(false);
      }
    }

    if (showBackgroundMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showBackgroundMenu]);

  async function fetchBoard() {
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

  async function fetchMembers() {
    try {
      const res = await getMembers();
      setAllMembers(res.data);
    } catch (err) {
      console.error('Failed to load members:', err);
    }
  }

  async function refreshBoard() {
    try {
      const res = await getBoardById(id);
      setBoard(res.data);
      setLists(res.data.lists || []);
    } catch (err) {
      console.error('Failed to refresh board:', err);
    }
  }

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

  async function updateBackground(data) {
    if (!board) return;

    setIsUpdatingBackground(true);
    try {
      const res = await updateBoard(board.id, data);
      setBoard((prev) => ({ ...prev, ...res.data }));
    } catch (err) {
      console.error('Failed to update board background:', err);
    } finally {
      setIsUpdatingBackground(false);
    }
  }

  async function setBackgroundFromUrl(imageUrl) {
    clearCustomBackground(id, setLocalCustomBackground);
    await updateBackground({ background_image: imageUrl, background_color: '#101820' });
  }

  async function setBackgroundColor(color) {
    clearCustomBackground(id, setLocalCustomBackground);
    await updateBackground({ background_color: color, background_image: null });
  }

  function handleCustomBackgroundUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) return;
    if (file.size > 2 * 1024 * 1024) {
      alert('Please upload an image smaller than 2MB for custom wallpaper.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (!dataUrl) return;

      saveCustomBackground(id, dataUrl, setLocalCustomBackground);
    };
    reader.readAsDataURL(file);
  }

  const resolvedBackgroundImage = localCustomBackground || board?.background_image || '';

  // ─── Render ───────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-sm" style={{ color: '#8c9bab' }}>Loading board...</p>
      </div>
    );
  }

  const filteredLists = getFilteredLists();

  const boardBackground = resolvedBackgroundImage
    ? {
        backgroundImage: `linear-gradient(rgba(0,0,0,0.22), rgba(0,0,0,0.28)), url(${resolvedBackgroundImage})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }
    : board?.background_color?.startsWith('linear-gradient')
      ? { background: board.background_color }
      : { backgroundColor: board?.background_color || '#6B3FA0' };

  return (
    <div className="flex flex-col flex-1 min-h-0" style={boardBackground}>

      {/* Board header */}
      <div
        className="px-3 md:px-4 py-2 flex flex-wrap md:flex-nowrap items-center gap-2 md:gap-3 shrink-0"
        style={{ backgroundColor: 'rgba(0,0,0,0.25)', backdropFilter: 'blur(4px)' }}
      >
        <h1 className="text-white font-bold text-base md:text-lg truncate max-w-[70vw] md:max-w-none">{board?.title}</h1>

        <div className="hidden md:block w-px h-5 bg-white/30" />

        {/* Board member avatars */}
        <div className="flex -space-x-1 order-3 md:order-0">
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

        <div className="ml-auto flex items-center gap-2 w-full md:w-auto justify-end order-2 md:order-0">
          <FilterBar
            board={board}
            allMembers={allMembers}
            filters={filters}
            setFilters={setFilters}
          />

          <div className="relative" ref={backgroundMenuRef}>
            <button
              onClick={() => setShowBackgroundMenu((prev) => !prev)}
              className="flex items-center justify-center w-9 h-9 rounded text-white transition-colors hover:bg-white/30"
              style={{ backgroundColor: showBackgroundMenu ? 'rgba(255,255,255,0.26)' : 'rgba(255,255,255,0.2)' }}
              title="Change background"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="5" cy="12" r="1.5" />
                <circle cx="12" cy="12" r="1.5" />
                <circle cx="19" cy="12" r="1.5" />
              </svg>
            </button>

            {showBackgroundMenu && (
              <div
                className="absolute right-0 top-full mt-2 w-85 max-w-[94vw] rounded-xl shadow-2xl p-3 z-50 fade-in"
                style={{ backgroundColor: '#2a2d34', border: '1px solid rgba(255,255,255,0.1)' }}
              >
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-base font-semibold" style={{ color: '#dfe1e6' }}>Change background</h3>
                  <button
                    onClick={() => setShowBackgroundMenu(false)}
                    className="hover:text-white transition-colors"
                    style={{ color: '#8c9bab' }}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M18 6 6 18M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <div className="flex mb-3 rounded-lg overflow-hidden" style={{ backgroundColor: '#1f2329' }}>
                  <button
                    onClick={() => setBackgroundTab('photos')}
                    className="flex-1 py-1.5 text-sm font-medium transition-colors"
                    style={{ color: backgroundTab === 'photos' ? '#ffffff' : '#8c9bab', backgroundColor: backgroundTab === 'photos' ? 'rgba(87,157,255,0.3)' : 'transparent' }}
                  >
                    Photos
                  </button>
                  <button
                    onClick={() => setBackgroundTab('colors')}
                    className="flex-1 py-1.5 text-sm font-medium transition-colors"
                    style={{ color: backgroundTab === 'colors' ? '#ffffff' : '#8c9bab', backgroundColor: backgroundTab === 'colors' ? 'rgba(87,157,255,0.3)' : 'transparent' }}
                  >
                    Colors
                  </button>
                </div>

                <div className="mb-3">
                  <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: '#8c9bab' }}>Custom</p>
                  <label
                    className="h-14 rounded-lg border flex items-center justify-center cursor-pointer transition-colors hover:bg-white/5"
                    style={{ borderColor: 'rgba(255,255,255,0.15)', backgroundColor: '#34373d', color: '#dfe1e6' }}
                  >
                    <input type="file" accept="image/*" className="hidden" onChange={handleCustomBackgroundUpload} />
                    <span className="text-2xl leading-none">+</span>
                  </label>
                  <p className="text-[11px] mt-1" style={{ color: '#8c9bab' }}>
                    Upload custom wallpaper (stored locally on this browser).
                  </p>
                </div>

                {backgroundTab === 'photos' ? (
                  <div className="grid grid-cols-2 gap-2 mb-2">
                      {WALLPAPER_OPTIONS.map((url, index) => (
                        <button
                          key={url}
                          disabled={isUpdatingBackground}
                          onClick={() => setBackgroundFromUrl(url)}
                          className="h-20 rounded-lg overflow-hidden border transition-all hover:scale-[1.02] disabled:opacity-50"
                          style={{ borderColor: 'rgba(255,255,255,0.12)' }}
                          title={`Wallpaper ${index + 1}`}
                        >
                          <img src={url} alt={`Wallpaper ${index + 1}`} className="w-full h-full object-cover" loading="lazy" />
                        </button>
                      ))}
                    </div>
                ) : (
                  <>
                    <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: '#8c9bab' }}>Gradients</p>
                    <div className="grid grid-cols-2 gap-2 mb-3">
                      {GRADIENT_OPTIONS.map((gradient) => (
                        <button
                          key={gradient.value}
                          disabled={isUpdatingBackground}
                          onClick={() => setBackgroundColor(gradient.value)}
                          className="h-16 rounded-lg border transition-transform hover:scale-[1.02] disabled:opacity-50 flex items-end p-2"
                          style={{ background: gradient.value, borderColor: 'rgba(255,255,255,0.2)' }}
                          title={gradient.value}
                        >
                          <span className="text-sm">{gradient.icon}</span>
                        </button>
                      ))}
                    </div>

                    <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: '#8c9bab' }}>Solid colors</p>
                    <div className="grid grid-cols-5 gap-2">
                      {SOLID_COLOR_OPTIONS.map((color) => (
                        <button
                          key={color}
                          disabled={isUpdatingBackground}
                          onClick={() => setBackgroundColor(color)}
                          className="h-10 rounded-lg border transition-transform hover:scale-105 disabled:opacity-50"
                          style={{ backgroundColor: color, borderColor: 'rgba(255,255,255,0.2)' }}
                          title={color}
                        />
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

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
      <div className="flex-1 overflow-x-auto overflow-y-hidden p-2 md:p-3">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
        >
          <div className="flex gap-2 md:gap-3 h-full items-start pb-2 md:pb-0">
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
