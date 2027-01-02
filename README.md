# Kids Video Creator

A modular MERN and Remotion application for generating toddler-friendly animated videos.

## Structure

- `client/` - React + Vite + Tailwind dashboard
- `server/` - Express API, MongoDB model, OAuth, and render/upload worker
- `remotion/` - `SensoryShapes` and `ToddlerFlashcards` compositions

## Setup

1. Install dependencies: `npm install`
2. Start MongoDB locally or set `MONGO_URI`.
3. Copy `server/.env.example` to `server/.env` and fill in Google OAuth credentials.
4. Start everything: `npm run dev`
5. Start the worker in another terminal: `npm run worker`

The API runs at `http://localhost:5000`; the dashboard runs at `http://localhost:5173`.

## Verify the system

Check API availability with:

```powershell
Invoke-RestMethod http://localhost:5000/health
```

Build the dashboard and Remotion bundles with:

```powershell
npm run build
```

## API endpoints

- `POST /api/jobs` creates a render job.
- `GET /api/jobs` lists recent jobs.
- `GET /api/jobs/:id` returns one job.
- `GET /api/jobs/summary/status` aggregates jobs by status.
- `POST /api/jobs/:id/retry` requeues a failed job.
- `GET /health` reports API and MongoDB readiness.

## Generated output

Rendered MP4 files are stored in `rendered/` and served by the API at `/files/<filename>`. Worker restart recovery requeues interrupted render and upload jobs.

## YouTube OAuth

Create a Google OAuth web client and enable YouTube Data API v3. Set `YOUTUBE_REDIRECT_URI` to `http://localhost:5000/api/oauth/callback`, then open:

`http://localhost:5000/api/oauth/url`

Authorize the app and copy the returned refresh token into `server/.env`. Every upload explicitly sets `selfDeclaredMadeForKids: true`. Privacy defaults to `private` and may be set to `unlisted` or `public` in `YOUTUBE_PRIVACY_STATUS`.

## Audio

Provide an absolute path to an MP3 or WAV lullaby in the dashboard. The worker copies it into the Remotion public directory before rendering. No paid assets are required.
