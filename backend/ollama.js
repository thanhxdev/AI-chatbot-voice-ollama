const axios    = require('axios');
const OLLAMA   = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
const DEFAULT_MODEL = process.env.OLLAMA_MODEL || 'mistral:latest';

const SYSTEM_PROMPT = [
  "Bạn là trợ lý AI thông minh tên Chat Voice AI.",
  "Hỗ trợ người dùng bằng tiếng Việt.",
  "Phản hồi ngắn gọn, tự nhiên, phù hợp để chuyển thành giọng nói.",
  "Không dùng markdown, emoji, hay dấu đầu dòng trừ khi được yêu cầu."
].join(' ');

function buildMessages(text, history = []) {
  return [
    { role: 'system', content: SYSTEM_PROMPT },
    ...history.map(m => ({ role: m.role, content: m.content || '' })),
    { role: 'user', content: text }
  ];
}

async function getOllamaStream(text, history = [], model = DEFAULT_MODEL) {
  const res = await axios.post(`${OLLAMA}/api/chat`, {
    model,
    messages: buildMessages(text, history),
    stream: true
  }, { responseType: 'stream', timeout: 120_000 });
  return res.data;
}

async function getOllamaResponse(text, history = [], model = DEFAULT_MODEL) {
  const res = await axios.post(`${OLLAMA}/api/chat`, {
    model,
    messages: buildMessages(text, history),
    stream: false
  }, { timeout: 120_000 });
  return res.data?.message?.content ?? '';
}

async function listOllamaModels() {
  try {
    const res = await axios.get(`${OLLAMA}/api/tags`, { timeout: 6000 });
    const models = res.data?.models ?? [];
    console.log(`[Ollama] ${models.length} model(s) found.`);
    return models;
  } catch (e) {
    console.warn('[Ollama] Cannot reach server, returning defaults:', e.message);
    return [{ name: 'mistral:latest' }, { name: 'llama3:latest' }, { name: 'phi3:latest' }];
  }
}

module.exports = { getOllamaResponse, getOllamaStream, listOllamaModels };
