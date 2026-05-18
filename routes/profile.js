const express = require('express');
const router = express.Router();
const db = require('../db/connection');
const auth = require('../middleware/auth');

router.get('/', auth, async (req, res) => {
  try {
    const [users] = await db.query(
      'SELECT id, name, email, joining_date, status, profile_complete FROM users WHERE id = ?', 
      [req.user.id]);
    const [profiles] = await db.query(
      'SELECT * FROM employee_profiles WHERE user_id = ?', 
      [req.user.id]);
    res.json({ user: users[0], 
               profile: profiles[0] || {} });
  } catch (err) {
    res.status(500).json({ msg: 'Error' });
  }
});

router.put('/', auth, async (req, res) => {
  try {
    const { dob, gender, phone, address, 
            emergency_contact, bank_account, 
            pan, education_json } = req.body;
    await db.query(
      `UPDATE employee_profiles SET 
       dob=?, gender=?, phone=?, address=?, 
       emergency_contact=?, bank_account=?, 
       pan=?, education_json=? 
       WHERE user_id=?`,
      [dob, gender, phone, address, 
       emergency_contact, bank_account, 
       pan, education_json, req.user.id]
    );
    await db.query(
      'UPDATE users SET profile_complete = TRUE WHERE id = ?', 
      [req.user.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ msg: 'Error', 
                           error: err.message });
  }
});

module.exports = router;