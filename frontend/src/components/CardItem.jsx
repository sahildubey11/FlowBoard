import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { format, isPast, isWithinInterval, addDays } from 'date-fns';

export default function CardItem({ card, boardLabels, onClick, isDragging }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging: isSortableDragging,
  } = useSortable({
    id: card.id,
    data: { type: 'card' },
  });

  const dragStyle = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isSortableDragging ? 0.4 : 1,
  };

  // Due date status
  const hasDueDate = !!card.due_date;
  const dueDate = hasDueDate ? new Date(card.due_date) : null;
  const isOverdue = dueDate && isPast(dueDate);
  const isDueSoon =
    dueDate &&
    !isOverdue &&
    isWithinInterval(dueDate, { start: new Date(), end: addDays(new Date(), 3) });

  // Checklist progress
  const checklistTotal = parseInt(card.checklist_total) || 0;
  const checklistDone = parseInt(card.checklist_done) || 0;
  const checklistComplete = checklistTotal > 0 && checklistDone === checklistTotal;

  const cardBody = (
    <div
      className={`rounded-lg cursor-pointer transition-all ${
        isDragging ? 'shadow-2xl rotate-2' : 'hover:brightness-125'
      }`}
      style={{ backgroundColor: '#1d2125', border: '1px solid rgba(255,255,255,0.06)' }}
      onClick={onClick}
    >
      {/* Colored cover strip */}
      {card.cover_color && (
        <div className="h-8 rounded-t-lg" style={{ backgroundColor: card.cover_color }} />
      )}

      <div className="px-3 py-2.5">
        {/* Label dots */}
        {card.labels && card.labels.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2">
            {card.labels.map((label) => (
              <span
                key={label.id}
                className="h-2 w-10 rounded-full inline-block"
                style={{ backgroundColor: label.color }}
                title={label.name}
              />
            ))}
          </div>
        )}

        {/* Card title */}
        <p className="text-sm leading-snug" style={{ color: '#b6c2cf' }}>
          {card.title}
        </p>

        {/* Badges row */}
        <div className="flex items-center gap-1.5 mt-2 flex-wrap">
          {/* Due date badge */}
          {hasDueDate && (
            <span
              className={`flex items-center gap-1 text-xs px-1.5 py-0.5 rounded font-medium ${
                isOverdue
                  ? 'bg-red-900/60 text-red-300'
                  : isDueSoon
                  ? 'bg-yellow-900/60 text-yellow-300'
                  : 'bg-white/10 text-[#8c9bab]'
              }`}
            >
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 6v6l4 2" />
              </svg>
              {format(dueDate, 'MMM d')}
            </span>
          )}

          {/* Checklist badge */}
          {checklistTotal > 0 && (
            <span
              className={`flex items-center gap-1 text-xs px-1.5 py-0.5 rounded ${
                checklistComplete
                  ? 'bg-green-900/60 text-green-300'
                  : 'bg-white/10 text-[#8c9bab]'
              }`}
            >
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="9 11 12 14 22 4" />
                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
              </svg>
              {checklistDone}/{checklistTotal}
            </span>
          )}

          {/* Description indicator */}
          {card.description && (
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#8c9bab"
              strokeWidth="2"
              title="Has description"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
            </svg>
          )}

          {/* Assigned member avatars */}
          {card.members && card.members.length > 0 && (
            <div className="flex -space-x-1 ml-auto">
              {card.members.slice(0, 3).map((member) => (
                <div
                  key={member.id}
                  className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white border border-[#1d2125]"
                  style={{ backgroundColor: member.avatar_color }}
                  title={member.name}
                >
                  {member.initials[0]}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  // When used as a drag overlay, skip the sortable wrapper
  if (isDragging) return cardBody;

  return (
    <div ref={setNodeRef} style={dragStyle} {...attributes} {...listeners}>
      {cardBody}
    </div>
  );
}
