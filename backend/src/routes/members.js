const express = require('express');
const router = express.Router();
const { getAllMembers, createMember } = require('../controllers/memberController');

router.get('/', getAllMembers);
router.post('/', createMember);

module.exports = router;
