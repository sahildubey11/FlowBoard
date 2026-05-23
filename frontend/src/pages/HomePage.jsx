import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { getBoards, createBoard, deleteBoard } from '../api';

const BOARD_COLORS = [
  '#0079BF', '#D29034', '#519839', '#B04632',
  '#89609E', '#CD5A91', '#4BBF6B', '#00AECC',
  '#838C91', '#172B4D',
];

// Gradient backgrounds used for board tiles on the home page
const BOARD_GRADIENTS = [
  'linear-gradient(135deg, #6B3FA0, #C850C0)',
  'linear-gradient(135deg, #0079BF, #00C2E0)',
  'linear-gradient(135deg, #519839, #4BBF6B)',
  'linear-gradient(135deg, #B04632, #FF9F1A)',
  'linear-gradient(135deg, #172B4D, #0079BF)',
];

export default function HomePage() {
  const [boards, setBoards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newBoardTitle, setNewBoardTitle] = useState('');
  const [newBoardColor, setNewBoardColor] = useState('#0079BF');
  const [isCreating, setIsCreating] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  const loadBoards = useCallback(async () => {
    try {
      const res = await getBoards();
      setBoards(res.data);
    } catch (err) {
      console.error('Failed to load boards:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadBoards();
    }, 0);

    return () => clearTimeout(timer);
  }, [loadBoards]);

  useEffect(() => {
    if (location.state?.openCreateForm) {
      const timer = setTimeout(() => setShowCreateForm(true), 0);
      navigate(location.pathname, { replace: true, state: {} });
      return () => clearTimeout(timer);
    }
  }, [location.state, location.pathname, navigate]);

  async function handleCreateBoard(e) {
    e.preventDefault();
    if (!newBoardTitle.trim()) return;

    setIsCreating(true);
    try {
      const res = await createBoard({
        title: newBoardTitle.trim(),
        background_color: newBoardColor,
      });
      setBoards((prev) => [res.data, ...prev]);
      setNewBoardTitle('');
      setNewBoardColor('#0079BF');
      setShowCreateForm(false);
      navigate(`/board/${res.data.id}`);
    } catch (err) {
      console.error('Failed to create board:', err);
    } finally {
      setIsCreating(false);
    }
  }

  async function handleDeleteBoard(e, boardId) {
    e.stopPropagation();
    if (!confirm('Delete this board and all its content?')) return;

    try {
      await deleteBoard(boardId);
      setBoards((prev) => prev.filter((b) => b.id !== boardId));
    } catch (err) {
      console.error('Failed to delete board:', err);
    }
  }

  function cancelCreate() {
    setShowCreateForm(false);
    setNewBoardTitle('');
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-sm" style={{ color: '#8c9bab' }}>Loading boards...</p>
      </div>
    );
  }

  return (
    <div className="flex h-full" style={{ backgroundColor: '#1d2125' }}>

      {/* ── Sidebar ── */}
      <aside
        className="w-64 shrink-0 p-4 border-r overflow-y-auto"
        style={{ borderColor: 'rgba(255,255,255,0.08)' }}
      >
        {/* Workspace header */}
        <div className="flex items-center gap-2 mb-4">
          <div
            className="w-8 h-8 rounded flex items-center justify-center text-xs font-bold text-white"
            style={{ backgroundColor: '#579DFF' }}
          >
            T
          </div>
          <div>
            <p className="text-sm font-semibold" style={{ color: '#b6c2cf' }}>FlowBoard Workspace</p>
            <p className="text-xs" style={{ color: '#8c9bab' }}>Free</p>
          </div>
        </div>

        {/* Board list */}
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#8c9bab' }}>
            Your boards
          </span>
          <button
            onClick={() => setShowCreateForm(true)}
            className="text-lg leading-none hover:text-white transition-colors"
            style={{ color: '#8c9bab' }}
          >
            +
          </button>
        </div>

        <div className="space-y-0.5">
          {boards.map((board) => (
            <button
              key={board.id}
              onClick={() => navigate(`/board/${board.id}`)}
              className="w-full flex items-center gap-2 px-3 py-2 rounded text-sm transition-colors hover:bg-white/10"
              style={{ color: '#b6c2cf' }}
            >
              <div
                className="w-6 h-6 rounded shrink-0"
                style={{ backgroundColor: board.background_color }}
              />
              <span className="truncate">{board.title}</span>
            </button>
          ))}
        </div>
      </aside>

      {/* ── Main content ── */}
      <main className="flex-1 overflow-y-auto p-8">

        {/* Starred boards */}
        <h2 className="text-sm font-semibold uppercase tracking-wider mb-4" style={{ color: '#8c9bab' }}>
          ★ Starred boards
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4 mb-8">
          {boards.map((board, index) => (
            <BoardTile
              key={board.id}
              board={board}
              gradient={BOARD_GRADIENTS[index % BOARD_GRADIENTS.length]}
              onClick={() => navigate(`/board/${board.id}`)}
              onDelete={(e) => handleDeleteBoard(e, board.id)}
            />
          ))}

          {/* Create new board tile */}
          {showCreateForm ? (
            <CreateBoardForm
              title={newBoardTitle}
              color={newBoardColor}
              isCreating={isCreating}
              onTitleChange={(val) => setNewBoardTitle(val)}
              onColorChange={(val) => setNewBoardColor(val)}
              onSubmit={handleCreateBoard}
              onCancel={cancelCreate}
              colors={BOARD_COLORS}
            />
          ) : (
            <button
              onClick={() => setShowCreateForm(true)}
              className="h-24 rounded-lg flex items-center justify-center text-sm font-medium transition-colors hover:bg-white/10"
              style={{ backgroundColor: 'rgba(255,255,255,0.08)', color: '#b6c2cf' }}
            >
              Create new board
            </button>
          )}
        </div>

        {/* Recently viewed */}
        <h2 className="text-sm font-semibold uppercase tracking-wider mb-4" style={{ color: '#8c9bab' }}>
          Recently viewed
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4">
          {boards.map((board, index) => (
            <BoardTile
              key={board.id + '-recent'}
              board={board}
              gradient={BOARD_GRADIENTS[(index + 2) % BOARD_GRADIENTS.length]}
              onClick={() => navigate(`/board/${board.id}`)}
            />
          ))}
        </div>
      </main>
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function BoardTile({ board, gradient, onClick, onDelete }) {
  return (
    <div
      onClick={onClick}
      className="relative h-24 rounded-lg cursor-pointer group overflow-hidden"
      style={{ background: gradient }}
    >
      {/* Hover overlay */}
      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />

      <div className="p-3 relative">
        <h3 className="text-white font-bold text-sm leading-tight">{board.title}</h3>
      </div>

      {/* Member avatars */}
      <div className="absolute bottom-2 left-2 flex -space-x-1">
        {(board.members || []).slice(0, 3).map((member) => (
          <div
            key={member.id}
            className="w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold text-white border border-white/30"
            style={{ backgroundColor: member.avatar_color }}
            title={member.name}
          >
            {member.initials[0]}
          </div>
        ))}
      </div>

      {/* Delete button — only shown on hover */}
      {onDelete && (
        <button
          onClick={onDelete}
          className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-black/30 hover:bg-black/50 text-white rounded p-0.5"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      )}
    </div>
  );
}

function CreateBoardForm({ title, color, isCreating, onTitleChange, onColorChange, onSubmit, onCancel, colors }) {
  return (
    <form
      onSubmit={onSubmit}
      className="h-auto rounded-lg p-3 flex flex-col gap-2"
      style={{ backgroundColor: '#282e33', border: '1px solid rgba(255,255,255,0.1)' }}
    >
      <input
        autoFocus
        type="text"
        placeholder="Board title..."
        value={title}
        onChange={(e) => onTitleChange(e.target.value)}
        className="rounded px-2 py-1.5 text-sm outline-none"
        style={{ backgroundColor: '#1d2125', border: '1px solid rgba(255,255,255,0.2)', color: '#b6c2cf' }}
      />

      {/* Color picker */}
      <div className="flex flex-wrap gap-1">
        {colors.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => onColorChange(c)}
            className="w-5 h-5 rounded cursor-pointer transition-transform hover:scale-110"
            style={{
              backgroundColor: c,
              outline: color === c ? '2px solid #579DFF' : 'none',
              outlineOffset: '1px',
            }}
          />
        ))}
      </div>

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={isCreating || !title.trim()}
          className="px-3 py-1.5 rounded text-sm font-semibold text-white disabled:opacity-40 transition-colors hover:opacity-90"
          style={{ backgroundColor: '#579DFF' }}
        >
          {isCreating ? 'Creating...' : 'Create'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="text-lg leading-none hover:text-white transition-colors"
          style={{ color: '#8c9bab' }}
        >
          ✕
        </button>
      </div>
    </form>
  );
}
