const fs       = require('fs');
const axios    = require('axios');
const FormData = require('form-data');

const BRIDGE = 'http://127.0.0.1:23334';

/**
 * Convert an audio file to Vietnamese text via Faster-Whisper (offline).
 * @param {string} filePath - Absolute path to the audio file.
 * @returns {Promise<string>} Transcribed text.
 */
async function convertAudioToText(filePath) {
  try {
    console.log(`[STT] Transcribing: ${filePath}`);
    const form = new FormData();
    form.append('file', fs.createReadStream(filePath));

    const res = await axios.post(`${BRIDGE}/v1/audio/transcriptions`, form, {
      headers: form.getHeaders(),
      timeout: 60_000
    });

    const text = res.data?.text ?? '';
    console.log(`[STT OK] "${text.slice(0, 60)}"`);
    return text;
  } catch (error) {
    console.error('[STT Error]', error.message);
    if (error.code === 'ECONNREFUSED') {
      console.error('[STT] Make sure tts_sdk_server.py is running on port 23334.');
    }
    return '';
  }
}

module.exports = { convertAudioToText };
