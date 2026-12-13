import { app } from './app.js';
import { config } from './config/env.js';
import { connectDb, disconnectDb } from './config/db.js';

await connectDb();

const server = app.listen(config.PORT, () => {
  console.log(`VenueDesk API listening at http://localhost:${config.PORT}`);
});

async function shutdown() {
  server.close(async () => {
    await disconnectDb();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
