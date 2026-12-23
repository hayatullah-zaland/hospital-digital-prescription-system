import 'dotenv/config';
import mongoose from 'mongoose';
import app from './app.js';
import { initializeAdmin } from './controller/initialAdmin.js';

const port = Number(process.env.PORT || 5000);

async function startServer() {
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid PORT');
  if (!process.env.MONGO_URI || !process.env.JWT_SECRET) throw new Error('Missing server environment');
  await mongoose.connect(process.env.MONGO_URI);
  // Unique indexes او لومړنی اډمین تر requests مخکې چمتو کوو.
  await Promise.all(Object.values(mongoose.models).map(model => model.init()));
  await initializeAdmin();
  console.log('MongoDB connected successfully');
  app.listen(port, '0.0.0.0', () => console.log('Server running on port ' + port));
}

startServer().catch(async () => {
  // پټ connection string او پاسورډ په logs کې نه خپروو.
  console.error('Server startup failed. Check the database connection, network access and environment settings.');
  await mongoose.disconnect();
  process.exitCode = 1;
});
