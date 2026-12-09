const env = require('./config/env');
const connectDB = require('./config/db');
const app = require('./app');
const { startRetentionScheduler } = require('./services/retentionService');

async function startServer() {
  await connectDB(env.MONGO_URI);
  startRetentionScheduler();

  app.listen(env.PORT, () => {
    console.log(`DocuCheck API running in ${env.NODE_ENV} mode on port ${env.PORT}`);
  });
}

startServer();
