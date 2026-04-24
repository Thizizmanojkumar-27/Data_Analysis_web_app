require('dotenv').config();
const express = require('express');
const path = require('path');
const cors = require('cors');
const api = require('./routes/api');
const auth = require('./routes/auth');
const { initDB } = require('./db');
const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Initialize DB
initDB();

app.use('/api', api);
app.use('/auth', auth);

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '..', 'frontend', 'dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'frontend', 'dist', 'index.html'));
  });
}

app.listen(PORT, () => console.log(`Server listening on ${PORT}`));
