# DANH SÁCH NHIỆM VỤ DỰ ÁN CHAT VOICE AI (Ollama + VieNeu SDK)

---

## 🛠️ P0: CÁC NHIỆM VỤ CỐT LÕI (Core Features)

### 1. LLM Integration (Ollama)
- [x] Cài đặt model `mistral:latest` và Ollama Local.
- [x] Tạo `backend/ollama.js` xử lý hội thoại multi-turn chat.
- [x] Tích hợp Ollama vào endpoint `/api/chat` của Node.js Express.

### 2. TTS Bridge Integration (VieNeu SDK)
- [x] Tạo `backend/tts_sdk_server.py` khởi chạy VieNeu-TTS SDK bằng Python FastAPI.
- [x] Chốt sử dụng model **VieNeu-TTS-0.3B-q4-gguf** để tối ưu tốc độ xử lý trên CPU.
- [x] Cấu hình Dynamic Voice Loading (Tải giọng nói theo yêu cầu của User).
- [x] Đồng bộ Node.js với Python Bridge tại Port 23334.

### 3. Frontend & Voice Selection
- [x] Thêm Dropdown chọn giọng nói (Voice List) lấy trực tiếp từ SDK.
- [x] Xử lý sự kiện gửi Voice ID khi Chat `/api/chat`.
- [x] Giao diện Chat Container hiên đại, responsive.

---

## ⚡ P1: TỐI ƯU HÓA & HIỆU NĂNG (Optimization)

### 1. Ứng dụng & Backend
- [x] Xoá bỏ hoàn toàn các file cũ (gemini.js, VieNeu Docker logic).
- [x] Tăng timeout backend lên 30s cho các câu trả lời dài.
### 1. Ứng dụng & Backend
- [x] Xoá bỏ hoàn toàn các file cũ (gemini.js, VieNeu Docker logic).
- [x] Tăng timeout backend lên 30s cho các câu trả lời dài.
- [x] Xử lý dọn dẹp các tệp audio cũ sau 1 tiếng để tiết kiệm dung lượng đĩa.

### 2. Trải nghiệm người dùng (UX)
- [x] Thêm hiệu ứng sóng âm (Visualizer) nhỏ gọn và hiện đại.
- [x] Hiển thị trạng thái chi tiết: "Đang nghe...", "Đang suy nghĩ...", "Bot chuẩn bị giọng nói...".
- [x] Tích hợp phím tắt **Space** để bật/tắt Micro nhanh.

---

## 🔬 P2: MỞ RỘNG (Expansion)

### 1. STT Cao cấp (Speech-to-Text)
- [x] Tích hợp **Faster-Whisper** vào `tts_sdk_server.py` để hoạt động Offline hoàn toàn.

### 2. Chế độ học tập (Teaching Mode)
- [ ] Thêm nút lưu lại đoạn thoại (Bookmarks) - ĐANG XEM XÉT.
- [ ] Tích hợp giải thích ngữ pháp từ vựng tiếng Việt - KẾ HOẠCH TƯƠNG LAI.


---

## 📝 NHẬT KÝ THAY ĐỔI (Changelog)
- **2026-03-28**: Chuyển hoàn toàn từ Gemini (Cloud) sang Ollama (Local).
- **2026-03-28**: Thay thế VieNeu Docker bằng VieNeu Python SDK Bridge sử dụng model GGUF Q4.
- **2026-03-28**: Thêm danh sách chọn giọng nói động từ SDK (Dropdown UI).
