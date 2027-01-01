import express from 'express';
import {google} from 'googleapis';
import VideoJob from './models/VideoJob.js';

const router = express.Router();

router.post('/jobs', async (req, res, next) => {
  try {
    const {theme, durationSeconds, backgroundLullabyPath, title, description, tags, items} = req.body;
    if (!['high-contrast-sensory', 'toddler-flashcards'].includes(theme)) {
      return res.status(400).json({error: 'theme must be high-contrast-sensory or toddler-flashcards'});
    }
    if (!title?.trim()) return res.status(400).json({error: 'title is required'});
    const numericDuration = Number(durationSeconds);
    if (!Number.isInteger(numericDuration) || numericDuration < 3 || numericDuration > 300) {
      return res.status(400).json({error: 'durationSeconds must be an integer from 3 to 300'});
    }
    const normalizedTags = (Array.isArray(tags) ? tags : [])
      .map((tag) => String(tag).trim())
      .filter(Boolean)
      .slice(0, 20);
    const job = await VideoJob.create({
      theme,
      durationSeconds: numericDuration,
      backgroundLullabyPath: backgroundLullabyPath || '',
      title: title.trim(),
      description: typeof description === 'string' ? description : '',
      tags: normalizedTags,
      items: Array.isArray(items) ? items : [
        {label: 'Red', icon: 'circle', color: '#ef4444'},
        {label: 'Sun', icon: 'sun', color: '#facc15'},
        {label: 'Star', icon: 'star', color: '#60a5fa'},
        {label: 'Heart', icon: 'heart', color: '#f472b6'}
      ]
    });
    res.status(201).json(job);
  } catch (error) {
    next(error);
  }
});

router.get('/jobs', async (_req, res, next) => {
  try {
    res.json(await VideoJob.find().sort({createdAt: -1}).limit(100).lean());
  } catch (error) {
    next(error);
  }
});

router.get('/jobs/summary/status', async (_req, res, next) => {
  try {
    const counts = await VideoJob.aggregate([
      {$group: {_id: '$status', count: {$sum: 1}}}
    ]);
    res.json(Object.fromEntries(counts.map(({_id, count}) => [_id, count])));
  } catch (error) {
    next(error);
  }
});

router.get('/jobs/:id', async (req, res, next) => {
  try {
    const job = await VideoJob.findById(req.params.id).lean();
    if (!job) return res.status(404).json({error: 'Video job not found'});
    res.json(job);
  } catch (error) {
    if (error.name === 'CastError') return res.status(404).json({error: 'Video job not found'});
    next(error);
  }
});

router.post('/jobs/:id/retry', async (req, res, next) => {
  try {
    const job = await VideoJob.findOneAndUpdate(
      {_id: req.params.id, status: 'failed'},
      {$set: {status: 'queued', errorLog: '', youtubeVideoId: ''}},
      {new: true}
    );
    if (!job) return res.status(404).json({error: 'Failed video job not found'});
    res.json(job);
  } catch (error) {
    if (error.name === 'CastError') return res.status(404).json({error: 'Failed video job not found'});
    next(error);
  }
});

function createOAuthClient() {
  return new google.auth.OAuth2(
    process.env.YOUTUBE_CLIENT_ID,
    process.env.YOUTUBE_CLIENT_SECRET,
    process.env.YOUTUBE_REDIRECT_URI
  );
}

router.get('/oauth/url', (_req, res) => {
  const oauth2Client = createOAuthClient();
  const url = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: ['https://www.googleapis.com/auth/youtube.upload']
  });
  res.json({url});
});

router.get('/oauth/callback', async (req, res, next) => {
  try {
    const code = String(req.query.code || '');
    if (!code) throw new Error('Missing OAuth code');
    const oauth2Client = createOAuthClient();
    const {tokens} = await oauth2Client.getToken(code);
    if (!tokens.refresh_token) throw new Error('No refresh token returned. Revoke prior access and reconnect.');
    res.send(`<h1>YouTube OAuth complete</h1><p>Add this refresh token to server/.env:</p><pre>${tokens.refresh_token}</pre>`);
  } catch (error) {
    next(error);
  }
});

export default router;
