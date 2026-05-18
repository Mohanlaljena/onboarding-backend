const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db/connection');
const authMiddleware = require('../middleware/auth');

router.post('/create-employee', authMiddleware, 
async (req, res) => {
  try {
    const { name, email, joining_date } = req.body;
    if (req.user.role !== 'hr') 
      return res.status(403).json({ msg: 'HR only' });
    const [existing] = await db.query(
      'SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) 
      return res.status(400)
             .json({ msg: 'Email already exists' });
    const [result] = await db.query(
      'INSERT INTO users (name, email, joining_date, role) VALUES (?, ?, ?, ?)',
      [name, email, joining_date, 'employee']
    );
    const userId = result.insertId;
    await db.query(
      'INSERT INTO employee_profiles (user_id) VALUES (?)', 
      [userId]);
    const [items] = await db.query(
      'SELECT id FROM checklist_items');
    for (const item of items) {
      await db.query(
        'INSERT INTO checklist_progress (user_id, checklist_item_id) VALUES (?, ?)',
        [userId, item.id]
      );
    }
    res.json({ success: true, msg: 'Employee created' });
  } catch (err) {
    res.status(500).json({ msg: 'Error', 
                           error: err.message });
  }
});

router.post('/setup', async (req, res) => {
  try {
    const { email, password } = req.body;
    const [users] = await db.query(
      'SELECT * FROM users WHERE email = ?', [email]);
    if (users.length === 0) 
      return res.status(400)
             .json({ msg: 'User not found' });
    const user = users[0];
    const hashed = await bcrypt.hash(password, 10);
    await db.query(
      'UPDATE users SET password = ?, first_login = FALSE, status = ? WHERE id = ?',
      [hashed, 'active', user.id]
    );
    const token = jwt.sign(
      { id: user.id, role: user.role, 
        email: user.email },
      process.env.JWT_SECRET, 
      { expiresIn: '7d' }
    );
    res.json({ token, user: { id: user.id, 
      name: user.name, email: user.email, 
      role: user.role } });
  } catch (err) {
    res.status(500).json({ msg: 'Setup failed' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const [users] = await db.query(
      'SELECT * FROM users WHERE email = ?', [email]);
    if (users.length === 0) 
      return res.status(400)
             .json({ msg: 'Invalid credentials' });
    const user = users[0];
    if (!user.password) 
      return res.json({ firstLogin: true, 
                        email: user.email });
    const match = await bcrypt.compare(
      password, user.password);
    if (!match) 
      return res.status(400)
             .json({ msg: 'Invalid credentials' });
    const token = jwt.sign(
      { id: user.id, role: user.role, 
        email: user.email },
      process.env.JWT_SECRET, 
      { expiresIn: '7d' }
    );
    res.json({ token, user: { id: user.id, 
      name: user.name, email, 
      role: user.role } });
  } catch (err) {
    res.status(500).json({ msg: 'Login failed' });
  }
});

module.exports = router;