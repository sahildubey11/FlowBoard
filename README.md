# Trello Clone — Project Management Tool

A Kanban-style project management web app that replicates Trello's design and UX.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite, Tailwind CSS v4, @dnd-kit (drag & drop), React Router v6 |
| Backend | Node.js + Express.js |
| Database | PostgreSQL |
| HTTP Client | Axios |

## Features

### Core
- **Board Management** — Create, view, and delete boards with custom background colors
- **List Management** — Create, rename, delete lists; drag-and-drop to reorder
- **Card Management** — Create, edit, delete, archive cards; drag-and-drop between lists and within lists
- **Card Details** — Labels, due dates, checklists with progress, member assignment, cover colors, description
- **Search** — Search cards by title from the navbar
- **Filter** — Filter cards by label, member, or due date status

### Bonus
- Responsive design (mobile, tablet, desktop)
- Multiple boards support
- Card cover colors
- Board background customization

## Database Schema

```
members          — Sample users (no auth required)
boards           — Kanban boards
board_members    — Many-to-many: boards ↔ members
lists            — Columns within a board (ordered by position)
cards            — Tasks within a list (ordered by position)
labels           — Colored tags scoped to a board
card_labels      — Many-to-many: cards ↔ labels
card_members     — Many-to-many: cards ↔ members
checklists       — Checklists within a card
checklist_items  — Individual items within a checklist
```

## Setup Instructions

### Prerequisites
- Node.js 18+
- PostgreSQL 14+

### 1. Database Setup

```bash
# Create the database
psql -U postgres -c "CREATE DATABASE trello_clone;"

# Run schema
psql -U postgres -d trello_clone -f backend/src/db/schema.sql

# Seed sample data
psql -U postgres -d trello_clone -f backend/src/db/seed.sql
```

### 2. Backend Setup

```bash
cd backend
cp .env.example .env
# Edit .env with your PostgreSQL credentials

npm install
npm run dev   # runs on http://localhost:5000
```

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev   # runs on http://localhost:5173
```

Open http://localhost:5173 in your browser.

## Assumptions

- No authentication required — Alice Johnson is the default logged-in user
- Sample data includes 3 boards, 5 members, 4 lists, 8 cards with labels, members, and checklists pre-seeded
- Drag-and-drop uses @dnd-kit for smooth, accessible interactions
- The frontend proxies `/api` requests to the backend at port 5000 via Vite's dev proxy
