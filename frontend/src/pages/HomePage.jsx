import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { getBoards, createBoard, deleteBoard, getMembers, createMember } from '../api';

const BOARD_COLORS = [
  '#0079BF', '#D29034', '#519839', '#B04632',
  '#89609E', '#CD5A91', '#4BBF6B', '#00AECC',
  '#838C91', '#172B4D',
];

const BOARD_GRADIENTS = [
  'linear-gradient(135deg, #6B3FA0, #C850C0)',
  'linear-gradient(135deg, #0079BF, #00C2E0)',
  'linear-gradient(135deg, #519839, #4BBF6B)',
  'linear-gradient(135deg, #B04632, #FF9F1A)',
  'linear-gradient(135deg, #172B4D, #0079BF)',
];

export default function HomePage() {
  const [boards, setBoards] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMembers, setLoadingMembers] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showMemberForm, setShowMemberForm] = useState(false);
  const [newBoardTitle, setNewBoardTitle] = useState('');
  const [newBoardColor, setNewBoardColor] = useState('#0079BF');
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberColor, setNewMemberColor] = useState('#579DFF');
  const [isCreating, setIsCreating] = useState(false);
  const [isCreatingMember, setIsCreatingMember] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    let mounted = true;

    async function loadHomeData() {
      try {
        const [boardsRes, membersRes] = await Promise.all([getBoards(), getMembers()]);
        if (!mounted) return;
        setBoards(boardsRes.data);
        setMembers(membersRes.data);
      } catch (err) {
        console.error('Failed to load home data:', err);
      } finally {
        if (mounted) {
          setLoading(false);
          setLoadingMembers(false);
        }
      }
    }

    loadHomeData();

    return () => {
      mounted = false;
    };
  }, []);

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

  async function handleCreateMember(e) {
    e.preventDefault();
    if (!newMemberName.trim() || !newMemberEmail.trim()) return;

    setIsCreatingMember(true);
    try {
      const res = await createMember({
        name: newMemberName.trim(),
        email: newMemberEmail.trim(),
        avatar_color: newMemberColor,
      });
      setMembers((prev) => [...prev, res.data].sort((a, b) => a.name.localeCompare(b.name)));
      setNewMemberName('');
      setNewMemberEmail('');
      setNewMemberColor('#579DFF');
      setShowMemberForm(false);
    } catch (err) {
      console.error('Failed to create member:', err);
    } finally {
      setIsCreatingMember(false);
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
    <div className="flex flex-col md:flex-row h-full" style={{ backgroundColor: '#1d2125' }}>
      <main className="order-1 md:order-2 flex-1 overflow-y-scroll p-3 sm:p-4 md:p-8">
        <div
          className="mb-6 md:mb-8 rounded-3xl p-4 md:p-6 relative overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, rgba(87,157,255,0.18), rgba(20,20,24,0.96) 55%)',
            border: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <div className="absolute right-0 top-0 h-32 w-32 rounded-full blur-3xl" style={{ backgroundColor: 'rgba(87,157,255,0.18)' }} />
          <div className="absolute -right-6 bottom-0 h-24 w-24 rounded-full blur-3xl" style={{ backgroundColor: 'rgba(75,191,107,0.16)' }} />

          <div className="relative flex items-start justify-between gap-4 flex-wrap">
            <div className="max-w-2xl">
              <p className="text-xs uppercase tracking-[0.22em] mb-2" style={{ color: '#8c9bab' }}>FlowBoard workspace</p>
              <h1 className="text-3xl md:text-4xl font-bold leading-tight" style={{ color: '#f5f6f8' }}>
                Boards, members, and work in one calm place.
              </h1>
              <p className="text-sm md:text-base mt-2 max-w-xl" style={{ color: '#b6c2cf' }}>
                Keep the home screen focused on what matters. On phones, the extra workspace chrome stays hidden so the content gets the room.
              </p>
            </div>

            <div className="hidden md:flex items-center gap-2 rounded-2xl p-2" style={{ backgroundColor: 'rgba(255,255,255,0.04)' }}>
              <button className="px-3 py-1.5 rounded-xl text-sm font-semibold text-white" style={{ backgroundColor: '#579DFF' }}>
                Boards
              </button>
              <button className="px-3 py-1.5 rounded-xl text-sm font-semibold transition-colors hover:bg-white/10" style={{ color: '#b6c2cf' }}>
                Members
              </button>
              <button className="px-3 py-1.5 rounded-xl text-sm font-semibold transition-colors hover:bg-white/10" style={{ color: '#b6c2cf' }}>
                Settings
              </button>
            </div>
          </div>
        </div>

        <h2 className="text-sm font-semibold uppercase tracking-wider mb-3 md:mb-4" style={{ color: '#8c9bab' }}>
          Recently viewed
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-4 mb-8">
          {boards.map((board, index) => (
            <BoardTile
              key={board.id + '-recent'}
              board={board}
              gradient={BOARD_GRADIENTS[(index + 2) % BOARD_GRADIENTS.length]}
              onClick={() => navigate(`/board/${board.id}`)}
            />
          ))}
        </div>

        <h2 className="text-sm font-semibold uppercase tracking-wider mb-3 md:mb-4" style={{ color: '#8c9bab' }}>
          ★ Starred boards
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-4 mb-6 md:mb-8">
          {boards.map((board, index) => (
            <BoardTile
              key={board.id}
              board={board}
              gradient={BOARD_GRADIENTS[index % BOARD_GRADIENTS.length]}
              onClick={() => navigate(`/board/${board.id}`)}
              onDelete={(e) => handleDeleteBoard(e, board.id)}
            />
          ))}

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

        <div className="mt-8 rounded-3xl p-4 md:p-6" style={{ backgroundColor: '#17191c', border: '1px solid rgba(255,255,255,0.06)' }}>
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] mb-1" style={{ color: '#8c9bab' }}>Workspace members</p>
              <h2 className="text-lg md:text-xl font-bold" style={{ color: '#f5f6f8' }}>
                Collaborators ({members.length})
              </h2>
            </div>
            <button
              onClick={() => setShowMemberForm((prev) => !prev)}
              className="px-3 py-1.5 rounded text-sm font-semibold text-white transition-colors hover:opacity-90"
              style={{ backgroundColor: '#579DFF' }}
            >
              Invite member
            </button>
          </div>

          {showMemberForm && (
            <form onSubmit={handleCreateMember} className="grid grid-cols-1 md:grid-cols-4 gap-2 mb-4">
              <input
                autoFocus
                value={newMemberName}
                onChange={(e) => setNewMemberName(e.target.value)}
                placeholder="Full name"
                className="rounded px-3 py-2 text-sm outline-none"
                style={{ backgroundColor: '#1d2125', border: '1px solid rgba(255,255,255,0.12)', color: '#b6c2cf' }}
              />
              <input
                value={newMemberEmail}
                onChange={(e) => setNewMemberEmail(e.target.value)}
                placeholder="Email address"
                className="rounded px-3 py-2 text-sm outline-none"
                style={{ backgroundColor: '#1d2125', border: '1px solid rgba(255,255,255,0.12)', color: '#b6c2cf' }}
              />
              <input
                value={newMemberColor}
                onChange={(e) => setNewMemberColor(e.target.value)}
                placeholder="#579DFF"
                className="rounded px-3 py-2 text-sm outline-none uppercase"
                style={{ backgroundColor: '#1d2125', border: '1px solid rgba(255,255,255,0.12)', color: '#b6c2cf' }}
              />
              <button
                type="submit"
                disabled={isCreatingMember || !newMemberName.trim() || !newMemberEmail.trim()}
                className="rounded px-3 py-2 text-sm font-semibold text-white disabled:opacity-40 transition-colors hover:opacity-90"
                style={{ backgroundColor: '#579DFF' }}
              >
                {isCreatingMember ? 'Adding...' : 'Add'}
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {loadingMembers ? (
              <div className="text-sm" style={{ color: '#8c9bab' }}>Loading members...</div>
            ) : (
              members.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center gap-3 rounded-2xl px-3 py-3 border transition-colors hover:bg-white/5"
                  style={{ backgroundColor: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.05)' }}
                >
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-white shrink-0"
                    style={{ backgroundColor: member.avatar_color }}
                    title={member.name}
                  >
                    {member.initials?.[0] || member.name?.[0]}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold truncate" style={{ color: '#f5f6f8' }}>{member.name}</p>
                    <p className="text-xs truncate" style={{ color: '#8c9bab' }}>{member.email}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </main>

      <aside
        className="hidden md:block md:order-1 w-full md:w-64 shrink-0 p-3 md:p-4 border-t md:border-t-0 md:border-r overflow-y-scroll"
        style={{ borderColor: 'rgba(255,255,255,0.08)', backgroundColor: '#17191c' }}
      >
        <div className="flex items-center gap-2 mb-3 md:mb-4 rounded-2xl p-2" style={{ backgroundColor: 'rgba(255,255,255,0.04)' }}>
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold text-white"
            style={{ backgroundColor: '#579DFF' }}
          >
            T
          </div>
          <div>
            <p className="text-sm font-semibold" style={{ color: '#b6c2cf' }}>FlowBoard Workspace</p>
            <p className="text-xs" style={{ color: '#8c9bab' }}>Free</p>
          </div>
        </div>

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
                className="w-6 h-6 rounded shrink-0 overflow-hidden"
                style={board.background_image ? {
                  backgroundImage: `url(${board.background_image})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                } : { backgroundColor: board.background_color }}
              />
              <span className="truncate">{board.title}</span>
            </button>
          ))}
        </div>
      </aside>
    </div>
  );
}

function BoardTile({ board, gradient, onClick, onDelete }) {
  const tileStyle = board.background_image
    ? {
        backgroundImage: `linear-gradient(rgba(0,0,0,0.2), rgba(0,0,0,0.38)), url(${board.background_image})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }
    : board.background_color?.startsWith('linear-gradient')
      ? { background: board.background_color }
      : { backgroundColor: board.background_color || gradient };

  return (
    <div
      onClick={onClick}
      className="relative h-24 rounded-lg cursor-pointer group overflow-hidden"
      style={tileStyle}
    >
      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />
      <div className="absolute inset-x-0 bottom-0 h-12 bg-linear-to-t from-black/55 to-transparent" />

      <div className="p-3 relative">
        <h3 className="text-white font-bold text-sm leading-tight">{board.title}</h3>
      </div>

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
