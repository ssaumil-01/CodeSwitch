const mongoose = require('mongoose');
const config = require('./config');
const app = require('./app');

async function start() {
  await mongoose.connect(config.mongoUri);
  console.log('[db] connected');
  app.listen(config.port, () => console.log(`[server] listening on http://localhost:${config.port}`));
}

start().catch((err) => {
  console.error('[server] failed to start:', err.message);
  process.exit(1);
});
