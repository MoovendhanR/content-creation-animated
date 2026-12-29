import express from 'express';
import path from 'node:path';
import {google} from 'googleapis';
import VideoJob from './models/VideoJob.js';

const router = express.Router();

router.post('/jobs', async (req, res, next) => {
  try {
    const {theme, durationSeconds, backgroundLullabyPath, title, description, tags, items} = req.body;
    const job = await VideoJob.create({
      theme,
      durationSeconds,
      backgroundLullabyPath: backgroundLullabyPath || '',
      title,
      description,
      tags: Array.isArray(tags) ? tags : [],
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
    res.json(await VideoJob.find().sort({createdAt: -1}).limit(100));
  } catch (error) {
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
