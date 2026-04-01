'use strict';

require('dotenv').config();

const app                   = require('./app');
const { testConnection }    = require('./config/db');

const PORT = parseInt(process.env.PORT, 10) || 3000;

async function startServer() {
  // Validate DB connectivity before accepting traffic.
  await testConnection();

  app.listen(PORT, () => {
    console.log(`\n🚀  zorvyn-finance-api listening on port ${PORT}`);
    console.log(`   Environment : ${process.env.NODE_ENV || 'development'}`);
    console.log(`   Health      : http://localhost:${PORT}/health`);
    console.log(`   API base    : http://localhost:${PORT}/api\n`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
