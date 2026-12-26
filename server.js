import 'dotenv/config';
import app from './app.js';
import { pool } from './config/db.js';

const PORT = process.env.PORT || 3000;

pool
  .query('SELECT NOW()')
  .then((res) => {
    console.log('Database connected:', res.rows[0].now);
  })
  .catch((err) => {
    console.error('Database connection failed:', err.message);
  });

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
