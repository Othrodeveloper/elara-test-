import 'dotenv/config';
import http from 'http';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { initSchema } from './server/db.ts';
import { seedDatabase } from './server/seed.ts';
import { startPeriodicFeedSync } from './server/feeds.ts';
import { apiRouter } from './server/routes.ts';
import { setupElaraLiveWebSocket } from './server/ai.ts';

async function startServer() {
  initSchema();
  seedDatabase();
  startPeriodicFeedSync();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '25mb' }));

  app.use('/api', apiRouter);

  const server = http.createServer(app);
  setupElaraLiveWebSocket(server);

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  server.listen(port, '0.0.0.0', () => {
    console.log(`SmartOthro+ server running on http://0.0.0.0:${port}`);
  });
}

startServer();
