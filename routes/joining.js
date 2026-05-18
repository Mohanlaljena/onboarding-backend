const express = require('express');
const router = express.Router();
const db = require('../db/connection');
const auth = require('../middleware/auth');

router.post('/confirm', auth, async (req, res) => {
  try {
    const [users] = await db.query(
      'SELECT profile_complete FROM users WHERE id = ?', 
      [req.user.id]);
    if (!users[0].profile_complete) 
      return res.status(400).json({ 
        msg: 'Complete profile first' });
    const [mandatoryDocs] = await db.query(
      'SELECT id FROM document_types WHERE mandatory = TRUE');
    for (const docType of mandatoryDocs) {
      const [approved] = await db.query(
        'SELECT id FROM documents WHERE user_id = ? AND document_type_id = ? AND status = ?',
        [req.user.id, docType.id, 'Approved']
      );
      if (approved.length === 0) 
        return res.status(400).json({ 
          msg: 'All mandatory docs must be approved first' });
    }
    await db.query(
      'UPDATE users SET status = ? WHERE id = ?', 
      ['completed', req.user.id]);
    res.json({ success: true, 
               msg: 'Joining confirmed! Onboarding complete!' });
  } catch (err) {
    res.status(500).json({ msg: 'Error', 
                           error: err.message });
  }
});

module.exports = router;