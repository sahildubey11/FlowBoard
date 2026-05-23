import { useState } from 'react';
import { createList } from '../api';

export default function AddList({ boardId, onListAdded }) {
  const [isAdding, setIsAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim()) return;

    setIsSaving(true);
    try {
      await createList({ board_id: boardId, title: title.trim() });
      setTitle('');
      onListAdded();
    } catch (err) {
      console.error('Failed to create list:', err);
    } finally {
      setIsSaving(false);
    }
  }

  function handleCancel() {
    setIsAdding(false);
    setTitle('');
  }

  if (!isAdding) {
    return (
      <button
        onClick={() => setIsAdding(true)}
        className="flex-shrink-0 w-72 h-10 rounded-xl flex items-center gap-2 px-4 text-sm font-medium text-white transition-colors hover:bg-white/25"
        style={{ backgroundColor: 'rgba(255,255,255,0.15)' }}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
        Add another list
      </button>
    );
  }

  return (
    <div className="flex-shrink-0 w-72 rounded-xl p-2" style={{ backgroundColor: '#101204' }}>
      <form onSubmit={handleSubmit}>
        <input
          autoFocus
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === 'Escape' && handleCancel()}
          placeholder="Enter list title..."
          className="w-full rounded-lg px-3 py-2 text-sm outline-none mb-2"
          style={{ backgroundColor: '#1d2125', border: '1px solid #579DFF', color: '#b6c2cf' }}
        />
        <div className="flex items-center gap-2">
          <button
            type="submit"
            disabled={isSaving || !title.trim()}
            className="px-3 py-1.5 rounded text-sm font-semibold text-white disabled:opacity-40 transition-colors hover:opacity-90"
            style={{ backgroundColor: '#579DFF' }}
          >
            Add list
          </button>
          <button
            type="button"
            onClick={handleCancel}
            className="text-xl leading-none hover:text-white transition-colors"
            style={{ color: '#8c9bab' }}
          >
            ✕
          </button>
        </div>
      </form>
    </div>
  );
}
