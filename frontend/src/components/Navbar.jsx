import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { searchCards } from '../api';

export default function Navbar() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [showResults, setShowResults] = useState(false);
  const searchTimer = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => () => clearTimeout(searchTimer.current), []);

  function runSearch(value) {
    clearTimeout(searchTimer.current);

    const term = value.trim();
    if (term.length < 2) {
      setResults([]);
      setShowResults(false);
      return;
    }

    searchTimer.current = setTimeout(async () => {
      try {
        const res = await searchCards({ q: term });
        setResults(res.data || []);
        setShowResults(true);
      } catch (err) {
        console.error('Search failed:', err);
        setResults([]);
        setShowResults(true);
      }
    }, 200);
  }

  function handleSearch(e) {
    const value = e.target.value;
    setQuery(value);
    runSearch(value);
  }

  function handleSubmit(e) {
    e.preventDefault();
    runSearch(query);
  }

  function handleBlur() {
    // small delay so clicking a result still fires before hiding
    setTimeout(() => setShowResults(false), 200);
  }

  function handleFocus() {
    if (results.length > 0) setShowResults(true);
  }

  return (
    <nav
      className="flex items-center gap-2 px-3 h-12 shrink-0 z-40 relative"
      style={{ backgroundColor: '#1d2125', borderBottom: '1px solid rgba(255,255,255,0.08)' }}
    >
      {/* Logo */}
      <Link
        to="/"
        className="flex items-center gap-1.5 px-2 py-1 rounded hover:bg-white/10 transition-colors"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="#579DFF">
          <rect x="2" y="2" width="9" height="14" rx="2" />
          <rect x="13" y="2" width="9" height="9" rx="2" />
        </svg>
        <span className="text-white font-bold text-lg tracking-tight">FlowBoard</span>
      </Link>

      <div className="flex flex-1 items-center justify-center gap-2 px-4 min-w-0">

        {/* Search bar */}
        <div className="relative w-full max-w-xs min-w-0">
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 rounded px-3 py-1.5"
            style={{ backgroundColor: '#282e33', border: '1px solid rgba(255,255,255,0.15)' }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8c9bab" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search"
              value={query}
              onChange={handleSearch}
              onBlur={handleBlur}
              onFocus={handleFocus}
              className="bg-transparent text-sm outline-none w-full"
              style={{ color: '#b6c2cf' }}
            />
          </form>

          {/* Search results dropdown */}
          {showResults && query.trim().length >= 2 && (
            <div
              className="absolute top-full left-0 right-0 mt-1 rounded-lg shadow-2xl z-50 max-h-80 overflow-y-auto"
              style={{ backgroundColor: '#282e33', border: '1px solid rgba(255,255,255,0.1)' }}
            >
              {results.length > 0 ? results.map((card) => (
                <button
                  key={card.id}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    if (card.board_id) navigate(`/board/${card.board_id}`);
                    setShowResults(false);
                    setQuery('');
                  }}
                  className="w-full text-left px-4 py-3 hover:bg-white/5 border-b transition-colors"
                  style={{ borderColor: 'rgba(255,255,255,0.06)' }}
                >
                  <p className="text-sm font-medium" style={{ color: '#b6c2cf' }}>{card.title}</p>
                  <p className="text-xs mt-0.5" style={{ color: '#8c9bab' }}>
                    {card.board_title} · {card.list_title}
                  </p>
                </button>
              )) : (
                <div className="px-4 py-3 text-sm" style={{ color: '#8c9bab' }}>
                  No cards found
                </div>
              )}
            </div>
          )}
        </div>
        {/* Create button */}
        <button
          onClick={() => navigate('/', { state: { openCreateForm: true } })}
          className="px-3 py-1.5 rounded text-sm font-semibold text-white cursor-pointer transition-colors hover:opacity-90"
          style={{ backgroundColor: '#579DFF' }}
        >
          Create
        </button>
      </div>

      {/* Right side icons */}
      <div className="flex items-center gap-1 ml-2">
        {/* Notification bell */}
        <button className="p-2 rounded-full hover:bg-white/10 transition-colors" style={{ color: '#b6c2cf' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
        </button>

        {/* Help icon */}
        <button className="p-2 rounded-full hover:bg-white/10 transition-colors" style={{ color: '#b6c2cf' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        </button>

        {/* User avatar — seeded sample user */}
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white ml-1 cursor-pointer hover:opacity-80"
          style={{ backgroundColor: '#0079BF' }}
          title="Anuj Jaiswal"
        >
          AJ
        </div>
      </div>
    </nav>
  );
}
