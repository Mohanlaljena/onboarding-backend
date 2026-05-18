const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const db = require('../db/connection');
const auth = require('../middleware/auth');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = process.env.UPLOAD_PATH 
                || './uploads';
    if (!fs.existsSync(dir)) 
      fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(
      file.originalname).toLowerCase();
    cb(null, uuidv4() + ext);
  }
});

const fileFilter = (req, file, cb) => {
  const allowed = ['.pdf','.jpg',
                   '.jpeg','.png'];
  const ext = path.extname(
    file.originalname).toLowerCase();
  if (allowed.includes(ext)) cb(null, true);
  else cb(new Error('Only pdf,jpg,png allowed'), 
          false);
};

const upload = multer({ 
  storage, fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }
});

router.post('/upload', auth, 
upload.single('document'), async (req, res) => {
  try {
    const { document_type_id } = req.body;
    if (!req.file) 
      return res.status(400)
             .json({ msg: 'No file uploaded' });
    const [users] = await db.query(
      'SELECT profile_complete FROM users WHERE id = ?', 
      [req.user.id]);
    if (!users[0].profile_complete) 
      return res.status(400).json({ 
        msg: 'Complete profile first' });
    const [existing] = await db.query(
      'SELECT * FROM documents WHERE user_id = ? AND document_type_id = ? AND status = ?',
      [req.user.id, document_type_id, 'Approved']
    );
    if (existing.length > 0) 
      return res.status(400).json({ 
        msg: 'Already approved. Contact HR.' });
    await db.query(
      'INSERT INTO documents (user_id, document_type_id, file_path) VALUES (?, ?, ?)',
      [req.user.id, document_type_id, 
       req.file.filename]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ msg: 'Upload failed', 
                           error: err.message });
  }
});

router.get('/my', auth, async (req, res) => {
  try {
    const [docs] = await db.query(
      `SELECT d.id, dt.name as doc_type, 
       d.status, d.remark, d.uploaded_at
       FROM documents d
       JOIN document_types dt 
       ON d.document_type_id = dt.id
       WHERE d.user_id = ?`,
      [req.user.id]
    );
    res.json(docs);
  } catch (err) {
    res.status(500).json({ msg: 'Error' });
  }
});

module.exports = router;