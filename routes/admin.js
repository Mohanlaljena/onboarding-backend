const express = require('express');
const router = express.Router();
const db = require('../db/connection');
const auth = require('../middleware/auth');
const hrOnly = require('../middleware/role');

router.get('/onboarding/overview', auth, hrOnly, 
async (req, res) => {
  try {
    const [employees] = await db.query(
      `SELECT u.id, u.name, u.email, 
       u.joining_date, u.status, 
       u.profile_complete,
       COUNT(cp.id) as total_tasks,
       SUM(cp.completed) as completed_tasks
       FROM users u
       LEFT JOIN checklist_progress cp 
       ON u.id = cp.user_id
       WHERE u.role = 'employee'
       GROUP BY u.id`
    );
    const result = employees.map(emp => ({
      ...emp,
      progress_percent: emp.total_tasks > 0
        ? Math.round((emp.completed_tasks / 
                      emp.total_tasks)*100) : 0
    }));
    res.json(result);
  } catch (err) {
    res.status(500).json({ msg: 'Error' });
  }
});

router.get('/documents/:userId', auth, hrOnly, 
async (req, res) => {
  try {
    const [docs] = await db.query(
      `SELECT d.id, dt.name as doc_type, 
       d.status, d.remark, d.uploaded_at
       FROM documents d
       JOIN document_types dt 
       ON d.document_type_id = dt.id
       WHERE d.user_id = ?`,
      [req.params.userId]
    );
    res.json(docs);
  } catch (err) {
    res.status(500).json({ msg: 'Error' });
  }
});

router.patch('/documents/:id/verify', auth, hrOnly, 
async (req, res) => {
  try {
    const { status, remark } = req.body;
    if (!['Approved','Rejected']
        .includes(status)) 
      return res.status(400)
             .json({ msg: 'Invalid status' });
    if (status === 'Rejected' && !remark) 
      return res.status(400).json({ 
        msg: 'Remark required for rejection' });
    await db.query(
      'UPDATE documents SET status=?, remark=?, verified_at=NOW(), verified_by=? WHERE id=?',
      [status, remark||null, 
       req.user.id, req.params.id]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ msg: 'Error' });
  }
});

module.exports = router;