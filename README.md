# 🎙️ Chat Voice AI

> Ứng dụng chat giọng nói thời gian thực tích hợp Ollama LLM + VieNeu TTS (tiếng Việt).

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

---

## ✨ Tính năng

- 🤖 **Multi-Model LLM** — Kết nối với bất kỳ model nào đang chạy trên Ollama (Mistral, LLaMA 3, Phi-3…)
- 🎤 **Speech-to-Text** (offline) — Faster-Whisper nhận diện tiếng Việt trực tiếp trên máy
- 🔊 **Text-to-Speech** (offline) — VieNeu-TTS phát âm tiếng Việt tự nhiên, thời gian thực
- 🧬 **Voice Cloning** — Upload mẫu giọng nói 5-10s, AI sẽ bắt chước giọng đó
- 😄 **Emotion Control** — Điều chỉnh cảm xúc giọng nói: Trung tính / Vui / Buồn / Tức
- 📡 **Streaming** — Phản hồi và âm thanh xuất hiện ngay lập tức (chunk-by-chunk)
- 🌊 **Audio Visualizer** — Sóng âm hiển thị theo thời gian thực trên giao diện

---

## 🏗️ Kiến trúc hệ thống

```
Browser (Next.js)
    │  fetch / EventStream
    ▼
Node.js Backend (Express · port 5000)
    │  /api/chat-stream  →  Ollama (port 11434)
    │  /api/tts          ─┐
    │  /api/stt          ─┤→  Python AI-Bridge (FastAPI · port 23334)
    │  /api/clone        ─┘     ├── VieNeu-TTS (GGUF)
    │                           └── Faster-Whisper
    └── /audio  (static WAV files)
```

---

## 📦 Yêu cầu

| Thành phần | Phiên bản |
|------------|-----------|
| Node.js    | ≥ 18 |
| Python     | ≥ 3.10 |
| Ollama     | ≥ 0.3 |
| FFmpeg     | Bất kỳ (cần thiết cho M4A) |

---

## 🚀 Cài đặt & Chạy

### 1. Clone repo
```bash
git clone https://github.com/thanhxdev/AI-chat-voice.git
cd AI-chat-voice
```

### 2. Cài VieNeu-TTS SDK
```bash
git clone https://github.com/pnnbao97/VieNeu-TTS.git
cd VieNeu-TTS
pip install -e .
cd ..
```

### 3. Backend (Node.js)
```bash
cd backend
npm install
cp .env.example .env   # chỉnh sửa PORT, OLLAMA_BASE_URL…
npm run dev
```

### 4. Python AI-Bridge
```bash
cd backend
pip install fastapi uvicorn faster-whisper torch
python tts_sdk_server.py
```

### 5. Frontend (Next.js)
```bash
cd frontend
npm install
npm run dev
# Mở: http://localhost:3000
```

### 6. Ollama
```bash
ollama serve
ollama pull mistral   # hoặc llama3, phi3…
```

---

## ⚙️ Biến môi trường (`backend/.env`)

```env
PORT=5000
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=mistral:latest
```

---

## 📁 Cấu trúc thư mục

```
Chat Voice AI/
├── backend/
│   ├── index.js            # Express API gateway
│   ├── ollama.js           # Ollama LLM client
│   ├── vieneu.js           # TTS bridge client
│   ├── stt.js              # STT bridge client
│   ├── tts_sdk_server.py   # Python FastAPI bridge
│   └── public/audio/       # Generated WAV files (auto-cleaned)
├── frontend/
│   └── src/
│       └── components/Chat/
│           ├── ChatContainer.tsx
│           └── Message.tsx
└── docs/
```

---

## 📝 License

MIT © 2026 thanhxdev
