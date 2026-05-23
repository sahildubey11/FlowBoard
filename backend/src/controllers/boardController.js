const pool = require('../db');

// GET all boards
const getAllBoards = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT b.*, 
        COALESCE(json_agg(DISTINCT jsonb_build_object('id', m.id, 'name', m.name, 'initials', m.initials, 'avatar_color', m.avatar_color)) 
          FILTER (WHERE m.id IS NOT NULL), '[]') AS members
       FROM boards b
       LEFT JOIN board_members bm ON b.id = bm.board_id
       LEFT JOIN members m ON bm.member_id = m.id
       GROUP BY b.id
       ORDER BY b.created_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch boards' });
  }
};

// GET single board with lists and cards
const getBoardById = async (req, res) => {
  const { id } = req.params;
  try {
    const boardResult = await pool.query(
      `SELECT b.*, 
        COALESCE(json_agg(DISTINCT jsonb_build_object('id', m.id, 'name', m.name, 'initials', m.initials, 'avatar_color', m.avatar_color)) 
          FILTER (WHERE m.id IS NOT NULL), '[]') AS members
       FROM boards b
       LEFT JOIN board_members bm ON b.id = bm.board_id
       LEFT JOIN members m ON bm.member_id = m.id
       WHERE b.id = $1
       GROUP BY b.id`,
      [id]
    );

    if (boardResult.rows.length === 0) {
      return res.status(404).json({ error: 'Board not found' });
    }

    const listsResult = await pool.query(
      `SELECT * FROM lists WHERE board_id = $1 AND archived = FALSE ORDER BY position ASC`,
      [id]
    );

    const cardsResult = await pool.query(
      `SELECT c.*,
        COALESCE(json_agg(DISTINCT jsonb_build_object('id', l.id, 'name', l.name, 'color', l.color)) 
          FILTER (WHERE l.id IS NOT NULL), '[]') AS labels,
        COALESCE(json_agg(DISTINCT jsonb_build_object('id', m.id, 'name', m.name, 'initials', m.initials, 'avatar_color', m.avatar_color)) 
          FILTER (WHERE m.id IS NOT NULL), '[]') AS members,
        (SELECT COUNT(*) FROM checklists ch WHERE ch.card_id = c.id) AS checklist_count,
        (SELECT COUNT(*) FROM checklists ch 
          JOIN checklist_items ci ON ci.checklist_id = ch.id 
          WHERE ch.card_id = c.id) AS checklist_total,
        (SELECT COUNT(*) FROM checklists ch 
          JOIN checklist_items ci ON ci.checklist_id = ch.id 
          WHERE ch.card_id = c.id AND ci.completed = TRUE) AS checklist_done
       FROM cards c
       LEFT JOIN card_labels cl ON c.id = cl.card_id
       LEFT JOIN labels l ON cl.label_id = l.id
       LEFT JOIN card_members cm ON c.id = cm.card_id
       LEFT JOIN members m ON cm.member_id = m.id
       WHERE c.list_id = ANY($1::uuid[]) AND c.archived = FALSE
       GROUP BY c.id
       ORDER BY c.position ASC`,
      [listsResult.rows.map(l => l.id)]
    );

    const labelsResult = await pool.query(
      `SELECT * FROM labels WHERE board_id = $1`,
      [id]
    );

    const board = boardResult.rows[0];
    board.lists = listsResult.rows.map(list => ({
      ...list,
      cards: cardsResult.rows.filter(card => card.list_id === list.id)
    }));
    board.labels = labelsResult.rows;

    res.json(board);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch board' });
  }
};

// POST create board
const createBoard = async (req, res) => {
  const { title, background_color, background_image } = req.body;
  if (!title) return res.status(400).json({ error: 'Title is required' });

  try {
    const result = await pool.query(
      `INSERT INTO boards (title, background_color, background_image) VALUES ($1, $2, $3) RETURNING *`,
      [title, background_color || '#0079BF', background_image || null]
    );
    // Add default member (Anuj as admin)
    await pool.query(
      `INSERT INTO board_members (board_id, member_id, role) VALUES ($1, 'a1b2c3d4-0001-4001-8001-000000000001', 'admin') ON CONFLICT DO NOTHING`,
      [result.rows[0].id]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create board' });
  }
};

// PUT update board
const updateBoard = async (req, res) => {
  const { id } = req.params;
  const { title, background_color, background_image } = req.body;
  const hasBackgroundImage = Object.prototype.hasOwnProperty.call(req.body, 'background_image');
  try {
    const result = await pool.query(
      `UPDATE boards SET title = COALESCE($1, title), background_color = COALESCE($2, background_color), 
       background_image = CASE WHEN $5 THEN $3 ELSE background_image END, updated_at = NOW()
       WHERE id = $4 RETURNING *`,
      [title, background_color, background_image, id, hasBackgroundImage]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Board not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update board' });
  }
};

// DELETE board
const deleteBoard = async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query(`DELETE FROM boards WHERE id = $1`, [id]);
    res.json({ message: 'Board deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete board' });
  }
};

module.exports = { getAllBoards, getBoardById, createBoard, updateBoard, deleteBoard };
