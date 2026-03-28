# HƯỚNG DẪN SỬ DỤNG DỰ ÁN CHAT VOICE AI (LOCAL 100%)

Tài liệu này hướng dẫn bạn cách khởi chạy và trải nghiệm trợ lý ảo tích hợp Ollama và VieNeu-TTS SDK.

---

## 1. ⚙️ Yêu cầu hệ thống
- **Ollama**: Đã cài đặt và đang chạy (Tải tại ollama.com).
- **Node.js**: Phiên bản 20 trở lên.
- **Python 3.12**: Cùng với công cụ `uv` trong thư mục `VieNeu-TTS`.
- **eSpeak-NG**: Cần thiết cho phonemizer của VieNeu (Đã có hướng dẫn trong `VieNeu-TTS/README.md`).

---

## 2. 🚀 Các bước khởi chạy (Cần 3 Terminal)

### Terminal 1: Khởi động Ollama (LLM)
Mở terminal và đảm bảo model `mistral` đã được tải:
```bash
ollama serve
ollama pull mistral
```

### Terminal 2: Khởi động Python TTS Bridge (SDK Bridge)
Điều hướng tới dự án chính và chạy Bridge Server bằng môi trường Python của VieNeu:
```powershell
# Từ thư mục gốc "Chat Voice AI"
cd "c:\Users\ASUS NUC\Desktop\Code\Chat Voice AI"
.\VieNeu-TTS\.venv\Scripts\python.exe backend\tts_sdk_server.py
```
*Lưu ý: Đảm bảo bạn thấy dòng "✅ VieNeu-TTS Optimized Engine ready."*

### Terminal 3: Khởi động Backend & Frontend
Mở dự án trên VS Code và chạy các script npm:

**Backend (Port 5000):**
```bash
cd backend
npm run dev
```

**Frontend (Port 3000):**
```bash
cd frontend
npm run dev
```

---

## 3. 🎤 Trải nghiệm ứng dụng
1. Truy cập: `http://localhost:3000`.
2. **Chọn giọng nói**: Tìm danh sách chọn (Dropdown) cạnh logo "Chat Voice AI" để chọn giọng bot yêu thích (Tuyen, male_south, female_south...).
3. **Trò chuyện**:
    - Nhấn giữ biểu tượng 🎤 để nói (STT Mock đang được dùng).
    - Hoặc nhập văn bản vào ô `Nhập nội dung...` rồi nhấn Enter.
4. **Nghe phản hồi**: Bot sẽ suy nghĩ (qua Ollama) và tự động phát audio tiếng Việt cực chuẩn (qua VieNeu SDK) ngay khi trả lời xong.

---

## 4. 🛠️ Xử lý sự cố thường gặp (Troubleshooting)

### Không nghe thấy tiếng Bot?
- Kiểm tra terminal Python Bridge xem có hiện log `✅ [Done] Sent XXX bytes` không.
- Kiểm tra file tại `backend/public/audio/` xem có được tạo mới hay không.
- Đảm bảo terminal backend không bị lỗi **Timeout** (Hiện tại timeout đã được tăng lên 30s cho CPU yếu).

### Bot trả lời quá chậm?
- Đảm bảo bạn đang sử dụng model **GGUF Q4** trong `tts_sdk_server.py`.
- Nếu có GPU NVIDIA, hãy cài đặt `cuda` cho môi trường Python của VieNeu để đạt tốc độ tối đa.

---

## 📅 Roadmap tiếp theo
- Hỗ trợ **Faster-Whisper** để bỏ qua Mock STT.
- Hỗ trợ **Streaming Audio** để nghe Bot nói ngay khi nó đang suy nghĩ.
