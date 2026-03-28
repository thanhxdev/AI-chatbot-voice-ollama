const axios    = require('axios');
const fs       = require('fs');
const path     = require('path');

const BRIDGE   = 'http://127.0.0.1:23334';
const AUDIO_DIR = path.join(__dirname, 'public', 'audio');

function ensureAudioDir() {
  if (!fs.existsSync(AUDIO_DIR)) fs.mkdirSync(AUDIO_DIR, { recursive: true });
}

/**
 * Converts text to speech via the Python AI-Bridge.
 * @returns {Promise<string|null>} Public URL of the generated audio, or null on failure.
 */
async function getTTSAudio(text, voice = 'male_south', emotion = 'neutral') {
  ensureAudioDir();

  const fileName = `tts_${Date.now()}.wav`;
  const filePath = path.join(AUDIO_DIR, fileName);

  try {
    console.log(`[TTS] ${text.slice(0, 40)}... [voice=${voice}] [emotion=${emotion}]`);

    const response = await axios.post(`${BRIDGE}/v1/audio/speech`, {
      input: text,
      voice,
      emotion
    }, {
      responseType: 'arraybuffer',
      timeout: 60_000
    });

    const buffer = Buffer.from(response.data);

    // Sanity check: a valid WAV is at least 44 bytes (header only)
    if (buffer.byteLength < 50) {
      console.warn(`[TTS] Received suspiciously small audio (${buffer.byteLength} bytes) — skipping.`);
      return null;
    }

    fs.writeFileSync(filePath, buffer);
    console.log(`[TTS OK] ${buffer.byteLength.toLocaleString()} bytes → ${fileName}`);
    return `http://localhost:5000/audio/${fileName}`;

  } catch (error) {
    console.error(`[TTS Fail] ${error.message}`);
    return null;
  }
}

module.exports = { getTTSAudio };
