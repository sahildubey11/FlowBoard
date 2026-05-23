const pool = require('../db');

// GET card by id with full details
const getCardById = async (req, res) => {
  const { id } = req.params;
  try {
    const cardResult = await pool.query(
      `SELECT c.*,
        COALESCE(json_agg(DISTINCT jsonb_build_object('id', l.id, 'name', l.name, 'color', l.color)) 
          FILTER (WHERE l.id IS NOT NULL), '[]') AS labels,
        COALESCE(json_agg(DISTINCT jsonb_build_object('id', m.id, 'name', m.name, 'initials', m.initials, 'avatar_color', m.avatar_color)) 
          FILTER (WHERE m.id IS NOT NULL), '[]') AS members
       FROM cards c
       LEFT JOIN card_labels cl ON c.id = cl.card_id
       LEFT JOIN labels l ON cl.label_id = l.id
       LEFT JOIN card_members cm ON c.id = cm.card_id
       LEFT JOIN members m ON cm.member_id = m.id
       WHERE c.id = $1
       GROUP BY c.id`,
      [id]
    );

    if (cardResult.rows.length === 0) return res.status(404).json({ error: 'Card not found' });

    const checklistsResult = await pool.query(
      `SELECT ch.*, 
        COALESCE(json_agg(ci ORDER BY ci.position ASC) FILTER (WHERE ci.id IS NOT NULL), '[]') AS items
       FROM checklists ch
       LEFT JOIN checklist_items ci ON ci.checklist_id = ch.id
       WHERE ch.card_id = $1
       GROUP BY ch.id
       ORDER BY ch.created_at ASC`,
      [id]
    );

    const card = cardResult.rows[0];
    card.checklists = checklistsResult.rows;
    res.json(card);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch card' });
  }
};

// POST create card
const createCard = async (req, res) => {
  const { list_id, title } = req.body;
  if (!list_id || !title) return res.status(400).json({ error: 'list_id and title are required' });

  try {
    const posResult = await pool.query(
      `SELECT COALESCE(MAX(position), -1) + 1 AS next_pos FROM cards WHERE list_id = $1`,
      [list_id]
    );
    const position = posResult.rows[0].next_pos;

    const result = await pool.query(
      `INSERT INTO cards (list_id, title, position) VALUES ($1, $2, $3) RETURNING *`,
      [list_id, title, position]
    );
    res.status(201).json({ ...result.rows[0], labels: [], members: [] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create card' });
  }
};

// PUT update card
const updateCard = async (req, res) => {
  const { id } = req.params;
  const { title, description, due_date, cover_color, archived, list_id } = req.body;
  try {
    const result = await pool.query(
      `UPDATE cards SET 
        title = COALESCE($1, title),
        description = COALESCE($2, description),
        due_date = $3,
        cover_color = COALESCE($4, cover_color),
        archived = COALESCE($5, archived),
        list_id = COALESCE($6, list_id),
        updated_at = NOW()
       WHERE id = $7 RETURNING *`,
      [title, description, due_date !== undefined ? due_date : null, cover_color, archived, list_id, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Card not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update card' });
  }
};

// DELETE card
const deleteCard = async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query(`DELETE FROM cards WHERE id = $1`, [id]);
    res.json({ message: 'Card deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete card' });
  }
};

// PUT reorder/move cards
const reorderCards = async (req, res) => {
  const { cards } = req.body; // [{ id, list_id, position }]
  if (!cards || !Array.isArray(cards)) return res.status(400).json({ error: 'cards array required' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const card of cards) {
      await client.query(
        `UPDATE cards SET list_id = $1, position = $2, updated_at = NOW() WHERE id = $3`,
        [card.list_id, card.position, card.id]
      );
    }
    await client.query('COMMIT');
    res.json({ message: 'Cards reordered' });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Failed to reorder cards' });
  } finally {
    client.release();
  }
};

// POST add label to card
const addLabel = async (req, res) => {
  const { id } = req.params;
  const { label_id } = req.body;
  try {
    await pool.query(
      `INSERT INTO card_labels (card_id, label_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [id, label_id]
    );
    res.json({ message: 'Label added' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to add label' });
  }
};

// DELETE remove label from card
const removeLabel = async (req, res) => {
  const { id, label_id } = req.params;
  try {
    await pool.query(`DELETE FROM card_labels WHERE card_id = $1 AND label_id = $2`, [id, label_id]);
    res.json({ message: 'Label removed' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to remove label' });
  }
};

// POST add member to card
const addMember = async (req, res) => {
  const { id } = req.params;
  const { member_id } = req.body;
  try {
    await pool.query(
      `INSERT INTO card_members (card_id, member_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [id, member_id]
    );
    res.json({ message: 'Member added' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to add member' });
  }
};

// DELETE remove member from card
const removeMember = async (req, res) => {
  const { id, member_id } = req.params;
  try {
    await pool.query(`DELETE FROM card_members WHERE card_id = $1 AND member_id = $2`, [id, member_id]);
    res.json({ message: 'Member removed' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to remove member' });
  }
};

// POST add checklist
const addChecklist = async (req, res) => {
  const { id } = req.params;
  const { title } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO checklists (card_id, title) VALUES ($1, $2) RETURNING *`,
      [id, title || 'Checklist']
    );
    res.status(201).json({ ...result.rows[0], items: [] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to add checklist' });
  }
};

// DELETE checklist
const deleteChecklist = async (req, res) => {
  const { checklist_id } = req.params;
  try {
    await pool.query(`DELETE FROM checklists WHERE id = $1`, [checklist_id]);
    res.json({ message: 'Checklist deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete checklist' });
  }
};

// POST add checklist item
const addChecklistItem = async (req, res) => {
  const { checklist_id } = req.params;
  const { title } = req.body;
  try {
    const posResult = await pool.query(
      `SELECT COALESCE(MAX(position), -1) + 1 AS next_pos FROM checklist_items WHERE checklist_id = $1`,
      [checklist_id]
    );
    const result = await pool.query(
      `INSERT INTO checklist_items (checklist_id, title, position) VALUES ($1, $2, $3) RETURNING *`,
      [checklist_id, title, posResult.rows[0].next_pos]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to add checklist item' });
  }
};

// PUT update checklist item
const updateChecklistItem = async (req, res) => {
  const { item_id } = req.params;
  const { title, completed } = req.body;
  try {
    const result = await pool.query(
      `UPDATE checklist_items SET title = COALESCE($1, title), completed = COALESCE($2, completed) WHERE id = $3 RETURNING *`,
      [title, completed, item_id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update checklist item' });
  }
};

// DELETE checklist item
const deleteChecklistItem = async (req, res) => {
  const { item_id } = req.params;
  try {
    await pool.query(`DELETE FROM checklist_items WHERE id = $1`, [item_id]);
    res.json({ message: 'Item deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete checklist item' });
  }
};

// GET search cards
const searchCards = async (req, res) => {
  const { q, board_id, label_id, member_id, due } = req.query;
  try {
    let query = `
      SELECT c.id, c.title, c.due_date, c.cover_color, c.archived,
        li.id AS list_id, li.title AS list_title,
        b.id AS board_id, b.title AS board_title
       FROM cards c
       JOIN lists li ON c.list_id = li.id
       JOIN boards b ON li.board_id = b.id
       WHERE c.archived = FALSE
    `;
    const params = [];
    let idx = 1;

    if (board_id) {
      query += ` AND li.board_id = $${idx++}`;
      params.push(board_id);
    }
    if (q) {
      query += ` AND c.title ILIKE $${idx++}`;
      params.push(`%${q}%`);
    }
    if (label_id) {
      query += ` AND EXISTS (SELECT 1 FROM card_labels WHERE card_id = c.id AND label_id = $${idx++})`;
      params.push(label_id);
    }
    if (member_id) {
      query += ` AND EXISTS (SELECT 1 FROM card_members WHERE card_id = c.id AND member_id = $${idx++})`;
      params.push(member_id);
    }
    if (due === 'overdue') {
      query += ` AND c.due_date < NOW()`;
    } else if (due === 'soon') {
      query += ` AND c.due_date BETWEEN NOW() AND NOW() + INTERVAL '3 days'`;
    }

    query += ` ORDER BY c.updated_at DESC, c.created_at DESC LIMIT 50`;

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Search failed' });
  }
};

module.exports = {
  getCardById, createCard, updateCard, deleteCard, reorderCards,
  addLabel, removeLabel, addMember, removeMember,
  addChecklist, deleteChecklist, addChecklistItem, updateChecklistItem, deleteChecklistItem,
  searchCards
};
