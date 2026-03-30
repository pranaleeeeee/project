const express = require('express');
const cors = require('cors');
const path = require('path');
const { sql, poolPromise } = require('./db');

const app = express();
const port = 3000;

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const candidateRoutes = require('./routes/candidates');
app.use('/api/candidates', candidateRoutes);

app.get('/test-db', async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query('SELECT TOP 5 * FROM Candidates');
    res.json(result.recordset);
  } catch (err) {
    console.error('Query error:', err);
    res.status(500).send('Query failed');
  }
});

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
