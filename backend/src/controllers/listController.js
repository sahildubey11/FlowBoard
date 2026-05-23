const pool = require('../db');

// POST create list
const createList = async (req, res) => {
  const { board_id, title } = req.body;
  if (!board_id || !title) return res.status(400).json({ error: 'board_id and title are required' });

  try {
    const posResult = await pool.query(
      `SELECT COALESCE(MAX(position), -1) + 1 AS next_pos FROM lists WHERE board_id = $1`,
      [board_id]
    );
    const position = posResult.rows[0].next_pos;

    const result = await pool.query(
      `INSERT INTO lists (board_id, title, position) VALUES ($1, $2, $3) RETURNING *`,
      [board_id, title, position]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create list' });
  }
};

// PUT update list
const updateList = async (req, res) => {
  const { id } = req.params;
  const { title, archived } = req.body;
  try {
    const result = await pool.query(
      `UPDATE lists SET title = COALESCE($1, title), archived = COALESCE($2, archived), updated_at = NOW()
       WHERE id = $3 RETURNING *`,
      [title, archived, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'List not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update list' });
  }
};

// DELETE list
const deleteList = async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query(`DELETE FROM lists WHERE id = $1`, [id]);
    res.json({ message: 'List deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete list' });
  }
};

// PUT reorder lists (drag and drop)
const reorderLists = async (req, res) => {
  const { lists } = req.body; // [{ id, position }]
  if (!lists || !Array.isArray(lists)) return res.status(400).json({ error: 'lists array required' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const list of lists) {
      await client.query(
        `UPDATE lists SET position = $1, updated_at = NOW() WHERE id = $2`,
        [list.position, list.id]
      );
    }
    await client.query('COMMIT');
    res.json({ message: 'Lists reordered' });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Failed to reorder lists' });
  } finally {
    client.release();
  }
};

module.exports = { createList, updateList, deleteList, reorderLists };
