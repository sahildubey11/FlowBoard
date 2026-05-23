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

const createMember = async (req, res) => {
  const { name, email, initials, avatar_color } = req.body;

  if (!name || !email) {
    return res.status(400).json({ error: 'name and email are required' });
  }

  const finalInitials = initials || name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  const finalColor = avatar_color || '#579DFF';

  try {
    const result = await pool.query(
      `INSERT INTO members (name, email, initials, avatar_color)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [name.trim(), email.trim(), finalInitials, finalColor]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    if (err.code === '23505') {
      return res.status(409).json({ error: 'A member with that email already exists' });
    }
    res.status(500).json({ error: 'Failed to create member' });
  }
};

module.exports = { getAllMembers, createMember };
