import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import mongoose from 'mongoose';
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';
import {google} from 'googleapis';
import VideoJob from './models/VideoJob.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const remotionDir = path.resolve(__dirname, '../../remotion');
const renderedDir = path.resolve(__dirname, '../../rendered');
const publicDir = path.resolve(remotionDir, 'public');

fs.mkdirSync(renderedDir, {recursive: true});
fs.mkdirSync(publicDir, {recursive: true});

function createYouTubeClient() {
  if (!process.env.YOUTUBE_REFRESH_TOKEN) return null;
  const auth = new google.auth.OAuth2(
    process.env.YOUTUBE_CLIENT_ID,
    process.env.YOUTUBE_CLIENT_SECRET,
    process.env.YOUTUBE_REDIRECT_URI
  );
  auth.setCredentials({refresh_token: process.env.YOUTUBE_REFRESH_TOKEN});
  return google.youtube({version: 'v3', auth});
}

function getYouTubePrivacyStatus() {
  const configuredStatus = String(process.env.YOUTUBE_PRIVACY_STATUS || 'private').toLowerCase();
  return ['private', 'unlisted', 'public'].includes(configuredStatus)
    ? configuredStatus
    : 'private';
}

async function uploadToYouTube(job, renderedFilePath) {
  const youtube = createYouTubeClient();
  if (!youtube) throw new Error('YOUTUBE_REFRESH_TOKEN is not configured');

  const privacyStatus = getYouTubePrivacyStatus();

  const response = await youtube.videos.insert({
    part: ['snippet', 'status'],
    requestBody: {
      snippet: {
        title: job.title,
        description: job.description,
        categoryId: '27',
        tags: job.tags
      },
      status: {
        privacyStatus,
        selfDeclaredMadeForKids: true
      }
    },
    media: {mimeType: 'video/mp4', body: fs.createReadStream(renderedFilePath)}
  });
  return response.data.id;
}

async function processJob(job) {
  console.log(`[worker] Starting ${job._id}: ${job.title}`);
  try {
    await VideoJob.updateOne({_id: job._id}, {status: 'rendering', errorLog: ''});

    const durationInFrames = Math.max(90, job.durationSeconds * 30);
    const compositionId = job.theme === 'high-contrast-sensory' ? 'SensoryShapes' : 'ToddlerFlashcards';

    let bundledAudioFile = '';
    if (job.backgroundLullabyPath) {
      const source = path.resolve(job.backgroundLullabyPath);
      if (!fs.existsSync(source)) throw new Error(`Lullaby audio not found: ${source}`);
      bundledAudioFile = `lullaby-${job._id}${path.extname(source) || '.mp3'}`;
      fs.copyFileSync(source, path.resolve(publicDir, bundledAudioFile));
    }

    const bundleLocation = await bundle({
      entryPoint: path.resolve(remotionDir, 'src/index.ts'),
      webpackOverride: (config) => config
    });

    const inputProps = {
      theme: job.theme,
      items: job.items,
      audioFile: bundledAudioFile,
      durationInFrames
    };

    const composition = await selectComposition({
      serveUrl: bundleLocation,
      id: compositionId,
      inputProps
    });

    const finalComposition = {
      ...composition,
      durationInFrames,
      fps: 30,
      width: 1920,
      height: 1080
    };

    const outputPath = path.resolve(renderedDir, `${job._id}.mp4`);
    await renderMedia({
      composition: finalComposition,
      serveUrl: bundleLocation,
      codec: 'h264',
      outputLocation: outputPath,
      inputProps,
      onProgress: ({progress}) => {
        const percent = Math.floor(progress * 100);
        if (percent === 0 || percent % 20 === 0) {
          console.log(`[worker] Render ${job._id}: ${percent}%`);
        }
      }
    });

    if (!fs.existsSync(outputPath) || fs.statSync(outputPath).size === 0) {
      throw new Error(`Remotion did not produce a valid MP4: ${outputPath}`);
    }

    await VideoJob.updateOne({_id: job._id}, {renderedFilePath: outputPath, status: 'uploading'});
    const youtubeVideoId = await uploadToYouTube(job, outputPath);
    await VideoJob.updateOne({_id: job._id}, {youtubeVideoId, status: 'completed', errorLog: ''});
    console.log(`[worker] Completed ${job._id}: YouTube ${youtubeVideoId}`);
  } catch (error) {
    const message = error instanceof Error ? `${error.message}\n${error.stack || ''}` : String(error);
    await VideoJob.updateOne({_id: job._id}, {status: 'failed', errorLog: message});
    console.error(`[worker] Failed ${job._id}:`, error);
  }
}

async function workerLoop() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/kids-video-creator');
  const resetResult = await VideoJob.updateMany(
    {status: {$in: ['rendering', 'uploading']}},
    {$set: {status: 'queued', errorLog: 'Requeued after worker restart'}}
  );
  if (resetResult.modifiedCount > 0) {
    console.log(`[worker] Requeued ${resetResult.modifiedCount} interrupted job(s)`);
  }
  console.log('[worker] Connected to MongoDB');
  const configuredPollInterval = Number(process.env.WORKER_POLL_INTERVAL_MS || 5000);
  const pollInterval = Number.isFinite(configuredPollInterval)
    ? Math.max(1000, configuredPollInterval)
    : 5000;

  while (true) {
    try {
      const job = await VideoJob.findOneAndUpdate(
        {status: 'queued'},
        {$set: {status: 'rendering'}},
        {sort: {createdAt: 1}, new: true}
      );
      if (job) await processJob(job);
    } catch (error) {
      console.error('[worker] Worker loop error:', error);
    }
    await new Promise((resolve) => setTimeout(resolve, pollInterval));
  }
}

workerLoop();

async function shutdown(signal) {
  console.log(`[worker] Received ${signal}; shutting down`);
  await mongoose.disconnect();
  process.exit(0);
}

process.once('SIGINT', () => void shutdown('SIGINT'));
process.once('SIGTERM', () => void shutdown('SIGTERM'));
