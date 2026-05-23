const pool = require('../db');

const getAllMembers = async (req, res) => {
  try {
    const result = await pool.query(`SELECT * FROM members ORDER BY name ASC`);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch members' });
  }
};

module.exports = { getAllMembers };
