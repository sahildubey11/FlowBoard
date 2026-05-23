const pool = require('../db');

const getLabelsByBoard = async (req, res) => {
  const { board_id } = req.params;
  try {
    const result = await pool.query(`SELECT * FROM labels WHERE board_id = $1`, [board_id]);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch labels' });
  }
};

const createLabel = async (req, res) => {
  const { board_id, name, color } = req.body;
  if (!board_id || !color) return res.status(400).json({ error: 'board_id and color are required' });
  try {
    const result = await pool.query(
      `INSERT INTO labels (board_id, name, color) VALUES ($1, $2, $3) RETURNING *`,
      [board_id, name || '', color]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create label' });
  }
};

const updateLabel = async (req, res) => {
  const { id } = req.params;
  const { name, color } = req.body;
  try {
    const result = await pool.query(
      `UPDATE labels SET name = COALESCE($1, name), color = COALESCE($2, color) WHERE id = $3 RETURNING *`,
      [name, color, id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update label' });
  }
};

const deleteLabel = async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query(`DELETE FROM labels WHERE id = $1`, [id]);
    res.json({ message: 'Label deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete label' });
  }
};

module.exports = { getLabelsByBoard, createLabel, updateLabel, deleteLabel };
