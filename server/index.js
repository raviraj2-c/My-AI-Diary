const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const mongoose = require('mongoose');
const app = require('./app');
const connectDB = require('./config/database');

const PORT = process.env.PORT || 5000;

// Connect to MongoDB and start HTTP listener if not running in test suite
let server = null;
if (require.main === module && process.env.NODE_ENV !== 'test') {
  connectDB().then(() => {
    server = app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      const { verifyModelHealth } = require('./services/llmClient');
      void verifyModelHealth();
    });
  }).catch((err) => {
    console.error('❌ Failed to start server:', err?.message || err);
    process.exit(1);
  });
}

// Graceful Shutdown
const gracefulShutdown = (signal) => {
  console.log(`${signal} received, shutting down gracefully`);
  const closeDb = () => mongoose.connection.close(false).catch(() => {}).finally(() => process.exit(0));
  if (server) {
    server.close(closeDb);
    // Force-exit if open connections keep the server from closing in time
    setTimeout(() => process.exit(0), 10000).unref();
  } else {
    closeDb();
  }
};
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('uncaughtException', (err) => {
  console.error('💥 Uncaught Exception:', err?.message || String(err));
  process.exit(1);
});
process.on('unhandledRejection', (err) => {
  console.error('💥 Unhandled Rejection:', err?.message || String(err));
});

module.exports = app;
