import http from 'node:http';
import { MongoMemoryServer } from 'mongodb-memory-server';

const PROJECTS = ['frigo', 'regali', 'spese', 'pingpong', 'valigia', 'sanremo', 'appunti','tombola','segnapunti','dividi','garage','casa','abbonamenti','ricette','serate','obiettivi','prestiti','fantagruppo','dadi','lista'];
const PORT = 8080;

const mongo = await MongoMemoryServer.create({
  binary: { version: '7.0.24' },
  instance: { storageEngine: 'wiredTiger', args: ['--nounixsocket'] },
});

process.env.NODE_ENV = 'test';
process.env.ALBI_BROWSER_TESTS = '1';
process.env.PORT = String(PORT);
process.env.MONGO_URI = mongo.getUri('albi_hub_browser_e2e');
process.env.JWT_ACCESS_SECRET = 'browser-e2e-access-secret-long-enough';
process.env.JWT_REFRESH_SECRET = 'browser-e2e-refresh-secret-long-enough';
process.env.PROJECT_KEYS = PROJECTS.join(',');
process.env.CORS_ORIGIN = 'http://127.0.0.1:4200,http://localhost:4200,http://127.0.0.1:8080';

const mongoose = (await import('mongoose')).default;
const { buildApp } = await import('../src/app.js');
const { ensureAppIndexes } = await import('../src/config/indexes.js');
const { initSocket } = await import('../src/socket.js');
const { registerChatSocket } = await import('../src/modules/shared/chat/chat.socket.js');
const { registerNotificationSocket } = await import('../src/modules/shared/notifications/notifications.socket.js');
const { User } = await import('../src/modules/shared/models/User.js');
const { hashPassword } = await import('../src/modules/shared/services/auth.service.js');

await mongoose.connect(process.env.MONGO_URI, { autoIndex: true });
await ensureAppIndexes();
const {installCategories}=await import("../src/modules/projects/spese/defaults.js"); await installCategories();
await User.create({
  email: 'admin.browser@albi.test',
  passwordHash: await hashPassword('AdminBrowser!123'),
  role: 'admin',
  allowedProjects: PROJECTS,
  projectRoles: Object.fromEntries(PROJECTS.map((key) => [key, 'admin'])),
});

const {PingpongPlayer}=await import("../src/modules/projects/pingpong/models/pingpongPlayer.model.js");
await PingpongPlayer.create(["Ada","Leo","Teo","Mia"].map(username=>({username,userId:new mongoose.Types.ObjectId()})));
const app = buildApp();
const server = http.createServer(app);
const io = initSocket(server, app);
const { startGame } = await import('../src/game/index.js');
await startGame(app, io);
registerChatSocket(io);
registerNotificationSocket(io);

await new Promise((resolve, reject) => {
  server.once('error', reject);
  server.listen(PORT, '127.0.0.1', resolve);
});
console.log(`[e2e-browser] API pronta su http://127.0.0.1:${PORT}`);

let stopping = false;
async function stop(exitCode = 0) {
  if (stopping) return;
  stopping = true;
  await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
  await mongo.stop();
  process.exit(exitCode);
}

process.on('SIGINT', () => void stop(0));
process.on('SIGTERM', () => void stop(0));
process.on('uncaughtException', (error) => {
  console.error('[e2e-browser] errore non gestito', error);
  void stop(1);
});
process.on('unhandledRejection', (error) => {
  console.error('[e2e-browser] promise rifiutata', error);
  void stop(1);
});
