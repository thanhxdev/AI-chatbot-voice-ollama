# DANH SÁCH NHIỆM VỤ DỰ ÁN CHAT VOICE AI (Ollama + VieNeu SDK)

---

## 🧭 LỘ TRÌNH PHÁT TRIỂN (Roadmap)

### 🔴 P0: CÁC NHIỆM VỤ CỐT LÕI (Core Features) - [HOÀN THÀNH]
- [x] **LLM Local**: Tích hợp Ollama với model `mistral:latest`.
- [x] **TTS Local SDK**: Chuyển từ Docker sang Python SDK Bridge (Port 23334).
- [x] **Model Optimization**: Sử dụng bản **VieNeu-TTS GGUF Q4** để chạy mượt trên CPU.
- [x] **Backend Bridge**: Kết nối Node.js Express với Python Bridge.
- [x] **Voice Selection UI**: Dropdown chọn giọng nói động từ SDK trên Frontend.

### 🟡 P1: TỐI ƯU HÓA & UX (Performance & Experience) - [HOÀN THÀNH]
- [x] **Cleanup**: Xoá bỏ mã nguồn cũ (Gemini, Docker logic).
- [x] **Timeout Tuning**: Tăng thời gian chờ lên 30s để xử lý câu dài Offline.
- [x] **STT Offline**: Thay thế Mock bằng **Faster-Whisper** chạy cục bộ qua AI-Bridge.
- [x] **Visualizer**: Thêm sóng âm thanh (Waveform) khi Bot đang nói hoặc User đang thu âm.
- [x] **Streaming Text**: Hiển thị văn bản Ollama theo thời gian thực (chunk-by-chunk).
- [x] **Subtitles**: Bật/tắt phụ đề hiển thị nội dung AI phản hồi.


### 🟢 P2: NÂNG CAO (Advanced) - [HOÀN THÀNH]
- [x] **Streaming TTS (Audio Chunking)**: Chia nhỏ văn bản thành từng câu để tổng hợp và phát âm thanh ngay lập tức (Giảm 80% thời gian chờ).
- [x] **Voice Cloning**: Clone giọng người dùng chỉ từ 5 giây mẫu audio.
- [x] **Emotion Control**: Điều chỉnh cảm xúc giọng nói (Vui/Buồn/Giận dữ).
- [x] **Multi-Model Support**: Hỗ trợ chuyển đổi giữa nhiều model Ollama khác nhau từ cấu hình Settings.


---

## 📊 THEO DÕI TIẾN ĐỘ CHI TIẾT

### 1. Backend (Node.js)
- [x] Refactor `ollama.js` thay thế `gemini.js`.
- [x] Refactor `vieneu.js` gọi sang Python Bridge thay vì Docker.
- [x] Endpoint `/api/voices` lấy danh sách giọng nói.
- [x] Endpoint `/api/chat` hỗ trợ tham số `voice`.

### 2. Bridge Server (Python)
- [x] Khởi tạo `VieNeuTTS` model GGUF.
- [x] API `/v1/audio/speech` trả về buffer âm thanh.
- [x] API `/v1/audio/voices` trả về danh sách preset voices.

### 3. Frontend (Next.js)
- [x] ChatContainer tích hợp fetch Voice List.
- [x] AudioPlayer tích hợp auto-play khi nhận URL mới.
- [x] Voice Selector Dropdown UI.

---

## 📝 NHẬT KÝ THAY ĐỔI
- **2026-03-28**: Hoàn thành chuyển đổi kiến trúc sang 100% Local (Ollama + VieNeu SDK).
- **2026-03-28**: Tối ưu hóa tốc độ inference bằng model GGUF Q4.
- **2026-03-28**: Cập nhật bộ tài liệu Spec, Plan, Task, Walkthrough.
