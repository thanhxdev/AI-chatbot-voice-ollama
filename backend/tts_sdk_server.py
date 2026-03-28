import sys
import os
import tempfile
import logging

# Thêm VieNeu-TTS vào PYTHONPATH
sys.path.append(os.path.join(os.path.dirname(__file__), '..', 'VieNeu-TTS', 'src'))

from fastapi import FastAPI, Request, UploadFile, File
from fastapi.responses import Response, JSONResponse
import uvicorn
from vieneu import Vieneu
from faster_whisper import WhisperModel
import torch

# --- Logging ---
logging.basicConfig(level=logging.INFO, format="%(levelname)s:%(name)s: %(message)s")
logger = logging.getLogger("AI-Bridge")
logging.getLogger("httpx").setLevel(logging.WARNING)
logging.getLogger("huggingface_hub").setLevel(logging.WARNING)

app = FastAPI(title="Chat Voice AI Bridge", version="2.0")

# --- Device Setup ---
device = "cuda" if torch.cuda.is_available() else "cpu"
logger.info(f"💻 Device: {device.upper()}")

# --- TTS Engine ---
logger.info("🚀 Initializing VieNeu-TTS (GGUF Optimized Mode)...")
try:
    tts = Vieneu(
        backbone_repo="pnnbao-ump/VieNeu-TTS-0.3B-q4-gguf",
        backbone_device=device,
        codec_device=device
    )
    logger.info("✅ VieNeu-TTS ready.")
except Exception as e:
    logger.error(f"❌ TTS init failed: {e}")
    sys.exit(1)

# --- STT Engine ---
stt_model = None
logger.info("🎤 Initializing Faster-Whisper (base)...")
try:
    compute_type = "float16" if device == "cuda" else "int8"
    stt_model = WhisperModel("base", device=device, compute_type=compute_type)
    logger.info("✅ Faster-Whisper STT ready.")
except Exception as e:
    logger.warning(f"⚠️ STT init failed (STT disabled): {e}")

# --- In-memory voice store ---
# { voice_id: { "path": str, "text": str } }
cloned_voices: dict = {}

# -----------------------------------------------------------------------
# Health check
# -----------------------------------------------------------------------
@app.get("/health")
async def health():
    return {
        "status": "ok",
        "tts": "ready",
        "stt": "ready" if stt_model else "unavailable",
        "device": device,
        "cloned_voices": len(cloned_voices)
    }

# -----------------------------------------------------------------------
# Voices list
# -----------------------------------------------------------------------
@app.get("/v1/audio/voices")
async def get_voices():
    """Lấy danh sách preset voices từ SDK"""
    try:
        raw = tts.list_preset_voices()
        voice_list = [{"id": v[1], "name": v[0]} for v in raw]
        voice_list += [{"id": vid, "name": f"Cloned: {vdata['text'][:15]}..."} for vid, vdata in cloned_voices.items()]
        return JSONResponse(content={"voices": voice_list})
    except Exception as e:
        logger.error(f"list_voices error: {e}")
        return JSONResponse(status_code=500, content={"error": str(e)})

# -----------------------------------------------------------------------
# Voice Cloning
# -----------------------------------------------------------------------
@app.post("/v1/audio/clone")
async def clone_voice(file: UploadFile = File(...)):
    """Clone giọng nói từ file âm thanh mẫu (5-10 giây)"""
    logger.info(f"🧬 [Clone] Received: {file.filename}")

    suffix = os.path.splitext(file.filename)[1] if file.filename else ".wav"
    with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
        tmp.write(await file.read())
        tmp_path = tmp.name

    try:
        # Bắt buộc transcribe để lấy ref_text cho VieNeu SDK
        if not stt_model:
            ref_text = "Xin chào bạn, tôi rất vui được gặp bạn hôm nay."
            logger.warning("⚠️ STT unavailable, using fallback ref_text")
        else:
            logger.info("🎤 Transcribing sample for ref_text...")
            segments, _ = stt_model.transcribe(tmp_path, beam_size=3, language="vi")
            ref_text = " ".join([s.text for s in segments]).strip()
            if not ref_text:
                ref_text = "Xin chào bạn, tôi rất vui được gặp bạn hôm nay."
                logger.warning("⚠️ Empty transcription, using fallback ref_text")

        voice_id = f"cloned_{os.urandom(6).hex()}"
        cloned_voices[voice_id] = {"path": tmp_path, "text": ref_text}

        display_name = f"🎤 {os.path.splitext(file.filename)[0][:15]}" if file.filename else "Cloned Voice"
        logger.info(f"✅ [Clone OK] ID: {voice_id} | ref_text: \"{ref_text[:40]}\"")
        return JSONResponse(content={"voice_id": voice_id, "name": display_name})

    except Exception as e:
        logger.error(f"❌ [Clone Error] {e}")
        if os.path.exists(tmp_path):
            os.remove(tmp_path)
        return JSONResponse(status_code=500, content={"error": str(e)})

# -----------------------------------------------------------------------
# Text-to-Speech
# -----------------------------------------------------------------------
EMOTION_CONFIG = {
    "happy":   {"prefix": "[HAPPY] ",  "temperature": 1.15},
    "sad":     {"prefix": "[SAD] ",    "temperature": 0.88},
    "angry":   {"prefix": "[ANGRY] ",  "temperature": 1.25},
    "neutral": {"prefix": "",          "temperature": 1.0},
}

@app.post("/v1/audio/speech")
async def text_to_speech(request: Request):
    data = await request.json()
    text = data.get("input", "").strip()
    voice_id = data.get("voice", "male_south")
    emotion = data.get("emotion", "neutral")

    if not text:
        return JSONResponse(status_code=400, content={"error": "No text provided"})

    # Áp dụng emotion
    cfg = EMOTION_CONFIG.get(emotion, EMOTION_CONFIG["neutral"])
    text = cfg["prefix"] + text
    temperature = float(data.get("temperature", cfg["temperature"]))

    logger.info(f"🎙️ [TTS] voice={voice_id} emotion={emotion} len={len(text)}")

    try:
        voice_data = None
        ref_audio = None
        ref_text = None

        if voice_id in cloned_voices:
            ref_audio = cloned_voices[voice_id]["path"]
            ref_text  = cloned_voices[voice_id]["text"]
        else:
            try:
                voice_data = tts.get_preset_voice(voice_id)
            except Exception:
                available = tts.list_preset_voices()
                if available:
                    voice_data = tts.get_preset_voice(available[0][1])
                    logger.warning(f"⚠️ Voice '{voice_id}' not found, using '{available[0][1]}'")

        audio_spec = tts.infer(
            text=text,
            voice=voice_data,
            ref_audio=ref_audio,
            ref_text=ref_text,
            temperature=temperature
        )

        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
            tmp_path = tmp.name

        tts.save(audio_spec, tmp_path)

        with open(tmp_path, "rb") as f:
            audio_bytes = f.read()

        os.remove(tmp_path)
        logger.info(f"✅ [TTS OK] {len(audio_bytes):,} bytes")
        return Response(content=audio_bytes, media_type="audio/wav")

    except Exception as e:
        logger.error(f"❌ [TTS Error] {e}")
        return JSONResponse(status_code=500, content={"error": str(e)})

# -----------------------------------------------------------------------
# Speech-to-Text
# -----------------------------------------------------------------------
@app.post("/v1/audio/transcriptions")
async def transcribe(file: UploadFile = File(...)):
    """Chuyển giọng nói -> văn bản tiếng Việt qua Faster-Whisper"""
    if not stt_model:
        return JSONResponse(status_code=503, content={"error": "STT engine not available"})

    suffix = os.path.splitext(file.filename)[1] if file.filename else ".webm"
    with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
        tmp.write(await file.read())
        tmp_path = tmp.name

    try:
        segments, _ = stt_model.transcribe(tmp_path, beam_size=5, language="vi")
        text_result = " ".join([s.text for s in segments]).strip()
        logger.info(f"📝 [STT OK] \"{text_result[:60]}\"")
        return JSONResponse(content={"text": text_result})
    except Exception as e:
        logger.error(f"❌ [STT Error] {e}")
        return JSONResponse(status_code=500, content={"error": str(e)})
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)

# -----------------------------------------------------------------------
if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=23334, log_level="warning")
