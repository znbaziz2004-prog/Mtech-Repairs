require('dotenv').config();

const app = require('./app');
const { connectDB } = require('./config/db');
const { runMigrations } = require('./config/migrate');

const PORT = process.env.PORT || 5000;

connectDB().then(async () => {
  await runMigrations();
  app.listen(PORT, () => {
    console.log(`[server] Mtech & Repairs API running on port ${PORT}`);
  });
});