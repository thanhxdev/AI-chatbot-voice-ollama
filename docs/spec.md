# 📌 SPECIFICATION DOCUMENT (spec.md)
## Dự án: Chat Voice AI - Kiến trúc 100% Local (Ollama + VieNeu SDK)

---

## 1. 🎯 Mục tiêu dự án
Xây dựng một ứng dụng trợ lý giọng nói hoạt động hoàn toàn cục bộ (Offline), không phụ thuộc vào Cloud API trả phí (như Gemini hay Google TTS), đảm bảo tính riêng tư và tốc độ phản hồi cao.

### Tính năng chính:
- **STT (Speech-to-Text)**: Chuyển giọng nói người dùng thành văn bản (Hiện tại dùng Mock/Web Speech API).
- **LLM (Ollama)**: Sử dụng model `mistral:latest` chạy local để xử lý hội thoại.
- **TTS (VieNeu SDK)**: Chuyển văn bản thành giọng nói tiếng Việt tự nhiên qua SDK chạy trực tiếp (không dùng Docker).
- **Voice Selection**: Cho phép người dùng tùy chọn danh sách giọng nói đa dạng (Nam/Nữ, vùng miền).
- **Giao diện hiện đại**: Chat bubble, sóng âm thanh, trạng thái phản hồi thời gian thực.

---

## 2. 🧱 Kiến trúc hệ thống

### 2.1 Tổng quan (100% Local)
```
[User Voice] 
     ↓
[Frontend (Next.js)] 
     ↓
[Backend (Node.js Express)] 
     ↓ 
[LLM: Ollama (mistral)] ← Port 11434
     ↓
[TTS: Python SDK Bridge] ← Port 23334 (VieNeu-TTS 0.3B GGUF)
     ↓
[Audio File Output] 
     ↓
[Frontend Player]
```

---

## 3. 🧩 Thành phần hệ thống

### 3.1 Frontend (Next.js 16+)
- **Công nghệ**: React, Tailwind CSS, Lucide Icons.
- **Tính năng**:
    - Ghi âm giọng nói (MediaRecorder API).
    - Danh sách chọn giọng nói động (Fetch từ SDK).
    - Hiển thị Text và Audio đồng bộ.
    - Quản lý lịch sử hội thoại (Context).

### 3.2 Backend (Node.js/Express)
- **Cổng**: 5000
- **Nhiệm vụ**: Điều phối luồng dữ liệu giữa Frontend, Ollama và TTS Bridge.
- **Lưu trữ**: Lưu file audio tạm thời tại `public/audio/`.

### 3.3 LLM Engine (Ollama)
- **Model**: `mistral:latest`
- **Địa chỉ**: `http://localhost:11434`
- **Nhiệm vụ**: Hiểu ngữ cảnh tiếng Việt và sinh văn bản trả lời.

### 3.4 TTS Engine (VieNeu-TTS Python SDK)
- **Model**: `VieNeu-TTS-0.3B-q4-gguf` (Tối ưu cho CPU).
- **Địa chỉ Bridge**: `http://127.0.0.1:23334`
- **Nhiệm vụ**: Tổng hợp giọng nói tiếng Việt tự nhiên từ văn bản.

---

## 4. 🔄 Luồng xử lý (Flow)

1. **User Voice**: Frontend ghi âm và gửi blob tới `/api/stt`.
2. **STT Processing**: Chuyển giọng nói thành text.
3. **LLM Request**: Text được gửi tới `/api/chat`.
4. **Ollama Inference**: Ollama sinh câu trả lời text.
5. **TTS Synthesis**: Text từ Ollama được gửi tới Python SDK Bridge kèm theo `voice_id` đã chọn.
6. **Audio Delivery**: Link file audio (`.wav`) và nội dung text được trả về Frontend để phát tự động.

---

## 5. 📡 API Design

### 5.1 Chat Endpoint
`POST /api/chat`
- **Input**: `{ text: string, history: Array, voice: string }`
- **Output**: `{ text: string, audio_url: string, session_id: string }`

### 5.2 Voices Endpoint
`GET /api/voices`
- **Output**: `{ voices: [{id: string, name: string}] }`

---

## 6. ⚙️ Yêu cầu kỹ thuật & Hiệu năng
- **Hardware**: Yêu cầu tối thiểu 8GB RAM, đề xuất GPU NVIDIA (nếu có) để tổng hợp giọng nói < 1s.
- **Software**: 
    - Ollama desktop installed.
    - Python environment (uv) cho VieNeu-TTS.
    - Node.js 20+.
- **Latency**: Phản hồi tổng thể (Text + Audio) mục tiêu < 3s trên máy cấu hình trung bình.
