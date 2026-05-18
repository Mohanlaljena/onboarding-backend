const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const profileRoutes = require('./routes/profile');
const documentRoutes = require('./routes/documents');
const checklistRoutes = require('./routes/checklist');
const joiningRoutes = require('./routes/joining');
const adminRoutes = require('./routes/admin');

const app = express();

app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/checklist', checklistRoutes);
app.use('/api/joining', joiningRoutes);
app.use('/api/admin', adminRoutes);

app.get('/', (req, res) => {
  res.send('Onboarding Portal API Running! 🚀');
});

app.listen(process.env.PORT || 3001, () => {
  console.log(`Server running on port ${process.env.PORT || 3001}`);
});