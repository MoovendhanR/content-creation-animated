import {FormEvent, useEffect, useState} from 'react';

type Theme = 'high-contrast-sensory' | 'toddler-flashcards';
type Job = {
  _id: string;
  title: string;
  description: string;
  theme: Theme;
  durationSeconds: number;
  status: 'queued' | 'rendering' | 'uploading' | 'completed' | 'failed';
  renderedFilePath?: string;
  youtubeVideoId?: string;
  errorLog?: string;
};

const statusStyles: Record<Job['status'], string> = {
  queued: 'bg-slate-100 text-slate-700',
  rendering: 'bg-amber-100 text-amber-800',
  uploading: 'bg-blue-100 text-blue-800',
  completed: 'bg-emerald-100 text-emerald-800',
  failed: 'bg-red-100 text-red-800'
};

export default function App() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [theme, setTheme] = useState<Theme>('toddler-flashcards');
  const [title, setTitle] = useState('My First Shapes');
  const [description, setDescription] = useState('A gentle, family-friendly learning video.');
  const [tags, setTags] = useState('kids,toddler,learning');
  const [durationSeconds, setDurationSeconds] = useState(15);
  const [audioFile, setAudioFile] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [pollError, setPollError] = useState('');
  const [loadingJobs, setLoadingJobs] = useState(true);

  const loadJobs = async () => {
    setLoadingJobs(true);
    try {
      const response = await fetch('/api/jobs');
      if (!response.ok) throw new Error('Could not refresh video jobs');
      setJobs(await response.json());
      setPollError('');
    } catch (error) {
      setPollError(error instanceof Error ? error.message : 'Could not refresh video jobs');
    } finally {
      setLoadingJobs(false);
    }
  };

  useEffect(() => {
    loadJobs();
    const timer = window.setInterval(loadJobs, 3000);
    return () => window.clearInterval(timer);
  }, []);

  const retryJob = async (id: string) => {
    setSubmitError('');
    const response = await fetch(`/api/jobs/${id}/retry`, {method: 'POST'});
    if (!response.ok) {
      const body = await response.json();
      setSubmitError(body.error || 'Could not retry job');
      return;
    }
    await loadJobs();
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setSubmitError('');
    try {
      const response = await fetch('/api/jobs', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          theme, title, description, durationSeconds,
          backgroundLullabyPath: audioFile,
          tags: tags.split(',').map((tag) => tag.trim()).filter(Boolean)
        })
      });
      if (!response.ok) throw new Error((await response.json()).error || 'Could not create job');
      await loadJobs();
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Could not create job');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-6xl p-6">
      <header className="mb-6">
        <h1 className="text-3xl font-bold text-slate-900">Kids Video Creator</h1>
        <p className="text-slate-600">Create, render, and upload safe kids-first videos.</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <form onSubmit={submit} className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-xl font-semibold">New video job</h2>
          <label className="mb-3 block text-sm font-medium">Theme
            <select value={theme} onChange={(e) => setTheme(e.target.value as Theme)} className="mt-1 w-full rounded-lg border p-2">
              <option value="high-contrast-sensory">High-contrast sensory</option>
              <option value="toddler-flashcards">Toddler flashcards</option>
            </select>
          </label>
          <label className="mb-3 block text-sm font-medium">Title
            <input value={title} onChange={(e) => setTitle(e.target.value)} required className="mt-1 w-full rounded-lg border p-2" />
          </label>
          <label className="mb-3 block text-sm font-medium">Description
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} className="mt-1 h-20 w-full rounded-lg border p-2" />
          </label>
          <label className="mb-3 block text-sm font-medium">Tags
            <input value={tags} onChange={(e) => setTags(e.target.value)} className="mt-1 w-full rounded-lg border p-2" />
          </label>
          <label className="mb-3 block text-sm font-medium">Duration (seconds)
            <input type="number" min="3" max="300" value={durationSeconds} onChange={(e) => setDurationSeconds(Number(e.target.value))} className="mt-1 w-full rounded-lg border p-2" />
          </label>
          <label className="mb-4 block text-sm font-medium">Background lullaby audio path
            <input value={audioFile} onChange={(e) => setAudioFile(e.target.value)} placeholder="C:\\audio\\lullaby.mp3" className="mt-1 w-full rounded-lg border p-2" />
          </label>
          <button disabled={submitting} className="w-full rounded-lg bg-violet-600 px-4 py-3 font-semibold text-white disabled:opacity-50">
            {submitting ? 'Creating...' : 'Create video'}
          </button>
          {submitError && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{submitError}</p>}
        </form>

        <section>
          <h2 className="mb-3 text-xl font-semibold">Job queue</h2>
          {pollError && <p role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{pollError}</p>}
          {loadingJobs && jobs.length === 0 && <p className="mb-3 text-sm text-slate-500">Loading jobs...</p>}
          <div className="space-y-3">
            {jobs.map((job) => (
              <article key={job._id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold">{job.title}</h3>
                    <p className="text-sm text-slate-500">{job.theme} · {job.durationSeconds}s</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusStyles[job.status]}`}>{job.status}</span>
                </div>
                {job.youtubeVideoId && <p className="mt-2 text-sm text-slate-600">YouTube: <code>{job.youtubeVideoId}</code></p>}
                {job.renderedFilePath && <video controls className="mt-3 aspect-video w-full rounded-lg bg-black" src={`/files/${encodeURIComponent(job.renderedFilePath.split(/[/\\\\]/).pop() || '')}`} />}
                {job.errorLog && <p className="mt-2 rounded bg-red-50 p-2 text-sm text-red-700">{job.errorLog}</p>}
                {job.status === 'failed' && (
                  <button type="button" onClick={() => void retryJob(job._id)} className="mt-3 rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700">
                    Retry job
                  </button>
                )}
              </article>
            ))}
            {jobs.length === 0 && <p className="rounded-xl border border-dashed p-8 text-center text-slate-500">No video jobs yet.</p>}
          </div>
        </section>
      </div>
    </main>
  );
}
