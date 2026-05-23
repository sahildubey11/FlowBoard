import { useState } from 'react';

const FILTER_FIELDS = [
  {
    key: 'label',
    label: 'Label',
    getOptions: (board) =>
      (board?.labels || []).map((l) => ({ value: l.id, label: l.name || l.color })),
  },
  {
    key: 'member',
    label: 'Member',
    getOptions: (_, members) =>
      members.map((m) => ({ value: m.id, label: m.name })),
  },
  {
    key: 'due',
    label: 'Due Date',
    getOptions: () => [
      { value: 'overdue', label: 'Overdue' },
      { value: 'soon', label: 'Due in next 3 days' },
    ],
  },
];

export default function FilterBar({ board, allMembers, filters, setFilters }) {
  const [isOpen, setIsOpen] = useState(false);

  const hasActiveFilters = filters.label || filters.member || filters.due;

  function clearFilters() {
    setFilters({ label: '', member: '', due: '' });
  }

  function updateFilter(key, value) {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <div className="relative">
      <div className="flex items-center gap-2">
        {hasActiveFilters && (
          <button
            onClick={clearFilters}
            className="text-xs px-2 py-1 rounded text-white transition-colors hover:bg-white/25"
            style={{ backgroundColor: 'rgba(255,255,255,0.15)' }}
          >
            Clear filters
          </button>
        )}

        <button
          onClick={() => setIsOpen((prev) => !prev)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded text-sm font-medium text-white transition-colors hover:opacity-90"
          style={{ backgroundColor: hasActiveFilters ? '#579DFF' : 'rgba(255,255,255,0.2)' }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
          </svg>
          Filters
        </button>
      </div>

      {isOpen && (
        <div
          className="absolute right-0 top-full mt-2 rounded-xl shadow-2xl p-4 w-72 z-50 fade-in"
          style={{ backgroundColor: '#282e33', border: '1px solid rgba(255,255,255,0.1)' }}
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-sm" style={{ color: '#b6c2cf' }}>Filter Cards</h3>
            <button
              onClick={() => setIsOpen(false)}
              className="hover:text-white transition-colors"
              style={{ color: '#8c9bab' }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>

          {FILTER_FIELDS.map(({ key, label, getOptions }) => (
            <div key={key} className="mb-3">
              <label
                className="text-xs font-semibold uppercase tracking-wider block mb-1.5"
                style={{ color: '#8c9bab' }}
              >
                {label}
              </label>
              <select
                value={filters[key]}
                onChange={(e) => updateFilter(key, e.target.value)}
                className="w-full rounded-lg px-3 py-2 text-sm outline-none"
                style={{
                  backgroundColor: '#1d2125',
                  border: '1px solid rgba(255,255,255,0.15)',
                  color: '#b6c2cf',
                }}
              >
                <option value="">All</option>
                {getOptions(board, allMembers).map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          ))}

          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="w-full text-center text-sm py-1.5 rounded-lg transition-colors hover:bg-white/10"
              style={{ color: '#8c9bab' }}
            >
              Clear all filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}
