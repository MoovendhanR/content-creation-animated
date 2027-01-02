import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import routes from './routes.js';

const app = express();
const port = Number(process.env.PORT || 5000);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const renderedDir = path.resolve(__dirname, '../../rendered');

const corsOrigin = process.env.CLIENT_ORIGIN;
app.use(cors(corsOrigin ? {origin: corsOrigin} : undefined));
app.use(express.json({limit: '1mb'}));
app.use('/api', routes);
app.use('/files', express.static(renderedDir));

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    uptimeSeconds: Math.floor(process.uptime())
  });
});

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(error.status || 500).json({error: error.message || 'Server error'});
});

await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/kids-video-creator');
console.log('Connected to MongoDB');
const server = app.listen(port, () => console.log(`API listening on http://localhost:${port}`));

async function shutdown(signal) {
  console.log(`Received ${signal}; closing API`);
  await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
  process.exit(0);
}

process.once('SIGINT', () => void shutdown('SIGINT'));
process.once('SIGTERM', () => void shutdown('SIGTERM'));
