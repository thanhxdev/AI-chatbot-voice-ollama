# Kế hoạch Triển khai Dự án Chat Voice AI (Ollama + VieNeu SDK)

Dựa trên tài liệu [spec.md](file:///c:/Users/ASUS%20NUC/Desktop/Code/Chat%20Voice%20AI/docs/spec.md), kế hoạch triển khai đã được điều chỉnh từ mô hình Cloud sang mô hình 100% Local.

## Lộ trình phát triển đã thực hiện

### 🛠️ Giai đoạn 0: Thiết lập Hạ tầng Local
Khởi tạo cấu trúc dự án Monorepo và môi trường Python cho VieNeu.
- [x] Tạo cấu trúc `backend/` (Node.js) và `frontend/` (Next.js).
- [x] Cài đặt **Ollama** và pull model `mistral:latest`.
- [x] Thiết lập môi trường Python (`uv`) trong thư mục `VieNeu-TTS` đồng bộ với project chính.

### 🚀 Giai đoạn 1: MVP Local LLM (P0) - [HOÀN THÀNH]
Mục tiêu: Chat văn bản với Ollama ổn định.
- [x] Backend: Cấu hình `ollama.js` để gọi API Port 11434.
- [x] Frontend: Giao diện ChatContainer với Tailwind CSS.
- [x] Tích hợp lịch sử hội thoại (History) để AI ghi nhớ ngữ cảnh.

### 🎤 Giai đoạn 2: Voice & TTS SDK Integration (P0) - [HOÀN THÀNH]
Mục tiêu: Chuyển từ Docker sang Python SDK để tăng tốc hiệu năng.
- [x] **Python Bridge**: Viết `tts_sdk_server.py` khởi tạo model **VieNeu-TTS-0.3B GGUF** (Port 23334).
- [x] **Backend Bridge**: Cập nhật `vieneu.js` để Node.js gọi trực tiếp sang Python SDK Bridge.
- [x] **Voice Selection**: Thêm Dropdown chọn giọng nói động tại Frontend.

### ⚡ Giai đoạn 3: UX & Performance Optimization (P1) - [DANG THỰC HIỆN]
Mục tiêu: Nâng cao trải nghiệm và giảm độ trễ.
- [x] Chuyển sang model **GGUF Q4** để tổng hợp tiếng Việt nhanh gấp 5 lần trên CPU.
- [ ] Tích hợp **Streaming Text-to-Speech** (Xử lý âm thanh từng đoạn).
- [ ] Thay thế Mock STT bằng **Faster-Whisper** chạy local 100%.

---

## Kiểm thử & Xác minh (Verification Plan)

### Kiểm thử hệ thống Local:
- [x] **Kiểm thử Ollama**: `curl http://localhost:11434/api/chat` đảm bảo AI trả lời đúng.
- [x] **Kiểm thử TTS Bridge**: `POST /v1/audio/speech` đảm bảo file `.wav` được tạo thành công.
- [x] **Kiểm thử Voice List**: Đảm bảo Dropdown trên UI hiện đúng danh sách giọng (Tuyen, male_south...).

### Hiệu năng:
- [x] Tổng thời gian phản hồi: < 2 giây với câu chat ngắn (Test trên CPU i7/8GB RAM).
- [x] Độ ổn định: Chat 10 lượt liên tục không xuất hiện lỗi treo luồng (Timeout).

---

## Danh sách công việc tiếp theo (Backlog)
1. Thêm tính năng **Voice Cloning** (Clone giọng của người dùng chỉ qua 5s ghi âm).
2. Tích hợp giao diện **Waveform Realtime** (Hiển thị sóng âm khi bot đang nói).
3. Đóng gói bộ cài đặt một cú click (One-click installer) cho người dùng cuối.
