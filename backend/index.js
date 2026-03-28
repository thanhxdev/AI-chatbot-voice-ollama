require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const path    = require('path');
const fs      = require('fs');
const multer  = require('multer');
const axios   = require('axios');
const FormData = require('form-data');

const { getOllamaResponse, getOllamaStream, listOllamaModels } = require('./ollama');
const { getTTSAudio }     = require('./vieneu');
const { convertAudioToText } = require('./stt');

// ─── Constants ────────────────────────────────────────────────────────────────
const app       = express();
const PORT      = process.env.PORT || 5000;
const BRIDGE    = 'http://127.0.0.1:23334';
const AUDIO_DIR = path.join(__dirname, 'public', 'audio');
const UPLOADS_DIR = path.join(__dirname, 'uploads');

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use('/audio', express.static(AUDIO_DIR));

// Multer upload (memory-safe: 50 MB limit)
const upload = multer({
  dest: UPLOADS_DIR,
  limits: { fileSize: 50 * 1024 * 1024 }
});

// Create dirs
[AUDIO_DIR, UPLOADS_DIR].forEach(d => { if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true }); });

// ─── Helpers ──────────────────────────────────────────────────────────────────
function safeUnlink(filePath) {
  try { if (fs.existsSync(filePath)) fs.unlinkSync(filePath); } catch (_) {}
}

// ─── Routes ───────────────────────────────────────────────────────────────────

// Health check
app.get('/', (req, res) => res.json({ status: 'ok', service: 'Chat Voice AI Backend v2.0' }));

// Models (Ollama)
app.get('/api/models', async (req, res) => {
  try {
    const models = await listOllamaModels();
    res.json({ models });
  } catch (error) {
    console.error('[Models Error]', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Voices (VieNeu via Python Bridge)
app.get('/api/voices', async (req, res) => {
  try {
    const response = await axios.get(`${BRIDGE}/v1/audio/voices`, { timeout: 5000 });
    res.json(response.data);
  } catch (error) {
    console.warn('[Voices] Bridge unavailable, returning defaults:', error.message);
    res.json({
      voices: [
        { id: 'male_south',   name: 'Nam miền Nam (mặc định)' },
        { id: 'female_north', name: 'Nữ miền Bắc' },
        { id: 'male_north',   name: 'Nam miền Bắc' },
      ]
    });
  }
});

// STT (Speech-to-Text)
app.post('/api/stt', upload.single('audio'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No audio file provided' });
  try {
    const text = await convertAudioToText(req.file.path);
    res.json({ text });
  } catch (error) {
    console.error('[STT Error]', error.message);
    res.status(500).json({ error: error.message });
  } finally {
    safeUnlink(req.file.path);
  }
});

// TTS (Text-to-Speech)
app.post('/api/tts', async (req, res) => {
  const { text, voice, emotion } = req.body;
  if (!text) return res.status(400).json({ error: 'Text is required' });
  try {
    const audioUrl = await getTTSAudio(text, voice, emotion);
    if (!audioUrl) return res.status(500).json({ error: 'TTS failed: no audio returned' });
    res.json({ audio_url: audioUrl });
  } catch (error) {
    console.error('[TTS Error]', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Voice Cloning (proxied to Python bridge)
app.post('/api/clone', upload.single('audio'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No audio file provided' });
  }
  console.log(`[Clone] ${req.file.originalname} (${(req.file.size / 1024).toFixed(0)} KB)`);
  try {
    const form = new FormData();
    form.append('file', fs.createReadStream(req.file.path));

    const response = await axios.post(`${BRIDGE}/v1/audio/clone`, form, {
      headers: form.getHeaders(),
      timeout: 120000 // 2 min for large audio
    });

    console.log(`[Clone OK] voice_id=${response.data.voice_id}`);
    res.json(response.data);
  } catch (error) {
    console.error('[Clone Error]', error.message);
    res.status(500).json({ error: error.message });
  } finally {
    safeUnlink(req.file.path);
  }
});

// Chat Streaming (Ollama)
app.post('/api/chat-stream', async (req, res) => {
  const { text, history, model } = req.body;
  if (!text) return res.status(400).json({ error: 'Text is required' });

  try {
    const stream = await getOllamaStream(text, history || [], model);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Transfer-Encoding', 'chunked');
    res.setHeader('X-Accel-Buffering', 'no'); // Disable nginx buffering

    stream.on('data', chunk => {
      const lines = chunk.toString().split('\n').filter(l => l.trim());
      for (const line of lines) {
        try {
          const json = JSON.parse(line);
          if (json.message?.content) res.write(json.message.content);
          if (json.done) res.end();
        } catch (_) { /* ignore partial JSON */ }
      }
    });

    stream.on('error', err => {
      console.error('[Stream Error]', err.message);
      if (!res.headersSent) res.status(500).end();
    });

    stream.on('end', () => { if (!res.writableEnded) res.end(); });

  } catch (error) {
    console.error('[Chat-Stream Error]', error.message);
    if (!res.headersSent) res.status(500).json({ error: error.message });
  }
});

// ─── Cleanup Task ─────────────────────────────────────────────────────────────
const ONE_HOUR = 3_600_000;
setInterval(() => {
  if (!fs.existsSync(AUDIO_DIR)) return;
  fs.readdir(AUDIO_DIR, (err, files) => {
    if (err) return;
    const cutoff = Date.now() - ONE_HOUR;
    files.forEach(file => {
      const fp = path.join(AUDIO_DIR, file);
      fs.stat(fp, (err, stats) => {
        if (!err && stats.mtimeMs < cutoff) {
          fs.unlink(fp, () => { /* silent */ });
        }
      });
    });
  });
}, 30 * 60 * 1000); // every 30 min

// ─── Start ────────────────────────────────────────────────────────────────────
app.listen(PORT, '127.0.0.1', () => {
  console.log(`[✅ Backend] Running at http://127.0.0.1:${PORT}`);
  console.log(`[🔗 Bridge]  ${BRIDGE}`);
});

process.on('uncaughtException',     err => console.error('[UNCAUGHT]', err));
process.on('unhandledRejection', reason => console.error('[REJECTION]', reason));
