const express = require('express');
const router = express.Router();
const db = require('../db/connection');
const auth = require('../middleware/auth');

router.get('/', auth, async (req, res) => {
  try {
    const [items] = await db.query(
      `SELECT ci.id, ci.title, ci.description, 
       ci.mandatory, cp.completed, cp.completed_at
       FROM checklist_items ci
       LEFT JOIN checklist_progress cp 
       ON ci.id = cp.checklist_item_id 
       AND cp.user_id = ?
       ORDER BY ci.sort_order`,
      [req.user.id]
    );
    const total = items.length;
    const done = items.filter(
      i => i.completed).length;
    const percent = total > 0 
      ? Math.round((done/total)*100) : 0;
    res.json({ items, 
               progress:{done,total,percent} });
  } catch (err) {
    res.status(500).json({ msg: 'Error' });
  }
});

router.patch('/:id', auth, async (req, res) => {
  try {
    await db.query(
      'UPDATE checklist_progress SET completed = TRUE, completed_at = NOW() WHERE user_id = ? AND checklist_item_id = ?',
      [req.user.id, req.params.id]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ msg: 'Error' });
  }
});

module.exports = router;