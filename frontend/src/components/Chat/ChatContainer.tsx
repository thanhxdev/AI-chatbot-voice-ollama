"use client";

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Message } from './Message';
import { Send, Mic, Settings, Trash2, Eye, EyeOff, Activity, Volume2, VolumeX } from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────
interface ChatMessage {
  text: string;
  role: 'user' | 'ai';
  isStreaming?: boolean;
}

interface VoiceEntry  { id: string; name: string; }
interface ModelEntry  { name: string; model?: string; }

const API = 'http://localhost:5000';
const EMOTIONS = ['neutral', 'happy', 'sad', 'angry'] as const;
type Emotion = typeof EMOTIONS[number];

// ─── Component ────────────────────────────────────────────────────────────────
export const ChatContainer: React.FC = () => {

  // ------ State ---------------------------------------------------------------
  const [messages,       setMessages]       = useState<ChatMessage[]>([]);
  const [input,          setInput]          = useState('');
  const [isLoading,      setIsLoading]      = useState(false);
  const [isRecording,    setIsRecording]    = useState(false);
  const [isPlaying,      setIsPlaying]      = useState(false);
  const [isCloning,      setIsCloning]      = useState(false);
  const [isTtsEnabled,   setIsTtsEnabled]   = useState(true);
  const [showSubtitles,  setShowSubtitles]  = useState(false);
  const [activeTab,      setActiveTab]      = useState<'chat' | 'settings'>('chat');
  const [status,         setStatus]         = useState('');
  const [currentCaption, setCurrentCaption] = useState('');
  const [audioData,      setAudioData]      = useState<number[]>(new Array(15).fill(4));

  const [voices,         setVoices]         = useState<VoiceEntry[]>([]);
  const [selectedVoice,  setSelectedVoice]  = useState('male_south');
  const [ollamaModels,   setOllamaModels]   = useState<ModelEntry[]>([]);
  const [selectedModel,  setSelectedModel]  = useState('mistral:latest');
  const [selectedEmotion, setSelectedEmotion] = useState<Emotion>('neutral');

  // ------ Refs ----------------------------------------------------------------
  const scrollRef           = useRef<HTMLDivElement>(null);
  const mediaRecorderRef    = useRef<MediaRecorder | null>(null);
  const audioChunksRef      = useRef<Blob[]>([]);
  const audioRef            = useRef<HTMLAudioElement | null>(null);
  const analyserRef         = useRef<AnalyserNode | null>(null);
  const animationRef        = useRef<number>(0);
  const audioQueueRef       = useRef<string[]>([]);
  const isPlayingRef        = useRef(false);
  const processedRef        = useRef(0);
  const isTtsEnabledRef     = useRef(isTtsEnabled);

  // Keep ref in sync with state for use inside closures
  useEffect(() => { isTtsEnabledRef.current = isTtsEnabled; }, [isTtsEnabled]);

  // ------ Init ----------------------------------------------------------------
  useEffect(() => {
    const fetchVoices = async () => {
      try {
        const res  = await fetch(`${API}/api/voices`);
        const data = await res.json();
        if (data.voices?.length) {
          setVoices(data.voices);
          setSelectedVoice(data.voices[0].id);
        }
      } catch {
        setVoices([
          { id: 'male_south',   name: 'Nam miền Nam (mặc định)' },
          { id: 'female_north', name: 'Nữ miền Bắc' },
        ]);
      }
    };

    const fetchModels = async () => {
      try {
        const res  = await fetch(`${API}/api/models`);
        const data = await res.json();
        if (data.models?.length) {
          setOllamaModels(data.models);
          const first = data.models[0];
          setSelectedModel(typeof first === 'string' ? first : (first.name ?? first.model ?? 'mistral:latest'));
        }
      } catch {
        setOllamaModels([{ name: 'mistral:latest' }, { name: 'llama3:latest' }]);
      }
    };

    fetchVoices();
    fetchModels();
  }, []);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  // ------ Audio Queue ---------------------------------------------------------
  const playNextInQueue = useCallback(() => {
    if (isPlayingRef.current || audioQueueRef.current.length === 0) return;
    isPlayingRef.current = true;
    setIsPlaying(true);

    const nextUrl = audioQueueRef.current.shift()!;
    const audio   = new Audio(nextUrl);
    audioRef.current = audio;
    audio.crossOrigin = 'anonymous';
    initVisualizer(audio);

    audio.play().catch(() => {
      isPlayingRef.current = false;
      setIsPlaying(false);
      playNextInQueue();
    });

    audio.onended = () => {
      stopVisualizer();
      isPlayingRef.current = false;
      setIsPlaying(false);
      playNextInQueue();
    };
  }, []);

  const addToAudioQueue = useCallback((url: string) => {
    audioQueueRef.current.push(url);
    if (!isPlayingRef.current) playNextInQueue();
  }, [playNextInQueue]);

  // ------ TTS -----------------------------------------------------------------
  const fetchTTS = useCallback(async (text: string) => {
    if (!isTtsEnabledRef.current) return;
    try {
      const res  = await fetch(`${API}/api/tts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voice: selectedVoice, emotion: selectedEmotion }),
      });
      const data = await res.json();
      if (data.audio_url) addToAudioQueue(data.audio_url);
    } catch (e) {
      console.warn('[TTS]', e);
    }
  }, [selectedVoice, selectedEmotion, addToAudioQueue]);

  const processStreamingText = useCallback((fullText: string, isFinal = false) => {
    if (!isTtsEnabledRef.current) return;
    const sentences = fullText.split(/(?<=[.!?。！？])\s+|\n+/).filter(s => s.trim().length > 3);
    const limit     = isFinal ? sentences.length : sentences.length - 1;
    for (let i = processedRef.current; i < limit; i++) {
      fetchTTS(sentences[i].trim());
      processedRef.current = i + 1;
    }
  }, [fetchTTS]);

  // ------ Visualizer ----------------------------------------------------------
  const initVisualizer = (source: MediaStream | HTMLAudioElement) => {
    try {
      const ctx      = new (window.AudioContext || (window as any).webkitAudioContext)();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      const node = source instanceof MediaStream
        ? ctx.createMediaStreamSource(source)
        : ctx.createMediaElementSource(source);
      if (!(source instanceof MediaStream)) node.connect(ctx.destination);
      node.connect(analyser);
      analyserRef.current = analyser;

      const tick = () => {
        if (!analyserRef.current) return;
        const arr = new Uint8Array(analyserRef.current.frequencyBinCount);
        analyserRef.current.getByteFrequencyData(arr);
        setAudioData(Array.from(arr.slice(0, 15)).map(v => Math.max(3, v / 6)));
        animationRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch { /* ignore AudioContext errors */ }
  };

  const stopVisualizer = () => {
    cancelAnimationFrame(animationRef.current);
    setAudioData(new Array(15).fill(4));
  };

  // ------ Mic (Toggle) --------------------------------------------------------
  const toggleRecording = async () => {
    if (isRecording) { stopRecording(); return; }

    // Clear audio state
    if (audioRef.current) audioRef.current.pause();
    audioQueueRef.current = [];
    isPlayingRef.current  = false;
    setIsPlaying(false);
    processedRef.current  = 0;
    setCurrentCaption('');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      initVisualizer(stream);

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      audioChunksRef.current   = [];

      recorder.ondataavailable = e => audioChunksRef.current.push(e.data);
      recorder.onstop = async () => {
        stopVisualizer();
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        await handleVoiceUpload(blob);
        stream.getTracks().forEach(t => t.stop());
      };

      recorder.start();
      setIsRecording(true);
      setStatus('🎙️ Đang nghe...');
    } catch (err: any) {
      const msg = err?.name === 'NotFoundError' ? '❌ Không tìm thấy Micro!' : '❌ Lỗi truy cập Micro!';
      setStatus(msg);
      setTimeout(() => setStatus(''), 4000);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current?.state !== 'inactive') {
      mediaRecorderRef.current!.stop();
      setIsRecording(false);
      setStatus('');
    }
  };

  // ------ STT -----------------------------------------------------------------
  const handleVoiceUpload = async (blob: Blob) => {
    setIsLoading(true);
    setStatus('💬 Đang nhận diện giọng nói...');
    const form = new FormData();
    form.append('audio', blob, 'recording.webm');
    try {
      const res  = await fetch(`${API}/api/stt`, { method: 'POST', body: form });
      const data = await res.json();
      if (data.text) { setStatus(''); await sendMessage(data.text); }
      else setStatus('❌ Không nhận diện được giọng nói');
    } catch {
      setStatus('❌ Lỗi kết nối STT');
    } finally {
      setIsLoading(false);
      setTimeout(() => setStatus(''), 3000);
    }
  };

  // ------ Voice Cloning -------------------------------------------------------
  const handleCloneUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return;
    setIsCloning(true);
    const form = new FormData();
    form.append('audio', e.target.files[0]);
    try {
      const res  = await fetch(`${API}/api/clone`, { method: 'POST', body: form });
      const data = await res.json();
      if (data.voice_id) {
        const newVoice = { id: data.voice_id, name: data.name ?? 'Giọng Clone' };
        setVoices(prev => [newVoice, ...prev]);
        setSelectedVoice(data.voice_id);
        setStatus('✅ Clone giọng nói thành công!');
      } else {
        setStatus('❌ Clone thất bại: ' + (data.error ?? 'Lỗi không xác định'));
      }
    } catch {
      setStatus('❌ Lỗi kết nối khi Clone');
    } finally {
      setIsCloning(false);
      setTimeout(() => setStatus(''), 5000);
    }
    e.target.value = ''; // reset input
  };

  // ------ Chat ----------------------------------------------------------------
  const sendMessage = async (text: string) => {
    if (!text.trim()) return;
    setMessages(prev => [...prev, { text, role: 'user' }]);
    setIsLoading(true);
    setStatus('🤔 Đang suy nghĩ...');
    processedRef.current = 0;
    let fullContent = '';

    try {
      const res = await fetch(`${API}/api/chat-stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          model: selectedModel,
          history: messages.slice(-20).map(m => ({
            role: m.role === 'user' ? 'user' : 'assistant',
            content: m.text
          }))
        }),
      });

      if (!res.body) throw new Error('No response body');
      const reader  = res.body.getReader();
      const decoder = new TextDecoder();

      setMessages(prev => [...prev, { text: '', role: 'ai', isStreaming: true }]);
      setIsLoading(false);
      setStatus('');

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        fullContent += decoder.decode(value, { stream: true });
        if (showSubtitles) setCurrentCaption(fullContent);
        setMessages(prev => {
          const msgs = [...prev];
          const last = msgs[msgs.length - 1];
          if (last?.role === 'ai') last.text = fullContent;
          return msgs;
        });
        processStreamingText(fullContent);
      }

      // Final pass
      processStreamingText(fullContent, true);
      setMessages(prev => {
        const msgs = [...prev];
        const last = msgs[msgs.length - 1];
        if (last) last.isStreaming = false;
        return msgs;
      });

    } catch (error) {
      console.error('[Chat Error]', error);
      setIsLoading(false);
      setStatus('');
      setMessages(prev => [...prev, { text: `❌ Lỗi: ${error instanceof Error ? error.message : 'Có lỗi xảy ra.'}`, role: 'ai' }]);
    }
  };

  const handleSend = () => { sendMessage(input); setInput(''); };
  const handleKeyDown = (e: React.KeyboardEvent) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } };

  const clearChat = () => {
    setMessages([]);
    setCurrentCaption('');
    audioQueueRef.current = [];
    if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
  };

  // ------ Model name helper ---------------------------------------------------
  const modelName = (m: ModelEntry | string) => typeof m === 'string' ? m : (m.name ?? m.model ?? '');

  // ─── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="relative flex flex-col h-[650px] w-full max-w-2xl glass overflow-hidden shadow-2xl">
      {/* Subtitles */}
      {showSubtitles && currentCaption && (
        <div className="subtitle-box">{currentCaption}</div>
      )}

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="p-4 border-b border-white/10 flex justify-between items-center bg-white/5 relative">
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-2">
            <div className={`w-2.5 h-2.5 rounded-full ${isLoading ? 'bg-yellow-500 animate-pulse' : 'bg-green-500'}`} />
            <h2 className="font-semibold text-white/90 text-sm">Chat Voice AI</h2>
            {(isRecording || isPlaying) && (
              <div className="visualizer-container ml-2">
                {audioData.map((h, i) => (
                  <div key={i} className="visualizer-bar" style={{ height: `${h}px`, background: isRecording ? '#ef4444' : '#3b82f6' }} />
                ))}
              </div>
            )}
          </div>
          {status && (
            <div className="status-indicator">
              <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-ping" />
              {status}
            </div>
          )}
        </div>

        <div className="flex gap-1.5 items-center">
          {/* TTS Toggle */}
          <button
            onClick={() => setIsTtsEnabled(v => !v)}
            className={`p-2 rounded-lg transition-all ${isTtsEnabled ? 'text-green-400 bg-green-400/10' : 'text-white/30 hover:text-white'}`}
            title={isTtsEnabled ? 'Tắt âm thanh TTS' : 'Bật âm thanh TTS'}
          >
            {isTtsEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
          {/* Settings */}
          <button
            onClick={() => setActiveTab(t => t === 'chat' ? 'settings' : 'chat')}
            className={`p-2 rounded-lg transition-all ${activeTab === 'settings' ? 'bg-blue-500 text-white' : 'text-white/40 hover:text-white'}`}
            title="Cài đặt"
          >
            <Settings size={18} />
          </button>
          {/* Subtitles */}
          <button
            onClick={() => setShowSubtitles(v => !v)}
            className={`p-2 rounded-lg transition-all ${showSubtitles ? 'text-blue-400 bg-blue-400/10' : 'text-white/40 hover:text-white'}`}
            title="Phụ đề"
          >
            {showSubtitles ? <Eye size={18} /> : <EyeOff size={18} />}
          </button>
          {/* Clear */}
          <button
            onClick={clearChat}
            className="p-2 text-white/40 hover:text-red-400 hover:bg-red-400/5 rounded-lg transition-all"
            title="Xóa cuộc trò chuyện"
          >
            <Trash2 size={18} />
          </button>
        </div>
      </div>

      {activeTab === 'chat' ? (
        <>
          {/* ── Messages ─────────────────────────────────────────────────── */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 scroll-smooth bg-black/10">
            {messages.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-white/15 gap-3">
                <Activity size={40} className="animate-pulse opacity-10" />
                <p className="text-sm font-light italic">Sẵn sàng để nghe bạn nói...</p>
              </div>
            )}
            {messages.map((msg, idx) => (
              <Message key={idx} text={msg.text} role={msg.role} />
            ))}
            {isLoading && (
              <div className="flex justify-start animate-fade-in">
                <div className="bg-white/5 p-3 rounded-2xl flex gap-1">
                  <span className="w-1 h-1 bg-white/40 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-1 h-1 bg-white/40 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-1 h-1 bg-white/40 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            )}
          </div>

          {/* ── Input Bar ────────────────────────────────────────────────── */}
          <div className="p-4 bg-white/5 border-t border-white/10 flex gap-3 items-center">
            <button
              onClick={toggleRecording}
              className={`p-4 rounded-full transition-all active:scale-95 ${isRecording ? 'bg-red-500 shadow-lg shadow-red-500/30' : 'bg-white/5 hover:bg-white/10 text-white/40 hover:text-white'}`}
              title={isRecording ? 'Dừng ghi âm' : 'Bắt đầu ghi âm'}
            >
              <Mic size={22} className={isRecording ? 'animate-pulse text-white' : ''} />
            </button>
            <div className="flex-1 relative">
              <input
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Nhập tin nhắn hoặc nhấn Micro..."
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500/50 transition-all"
              />
              <button
                onClick={handleSend}
                disabled={!input.trim()}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-blue-400 hover:text-blue-300 disabled:opacity-0 transition-all"
              >
                <Send size={18} />
              </button>
            </div>
          </div>
        </>
      ) : (
        /* ── Settings Tab ────────────────────────────────────────────────── */
        <div className="flex-1 overflow-y-auto p-6 space-y-8 bg-black/20 animate-fade-in">
          {/* Model & Voice */}
          <section className="space-y-4">
            <h3 className="text-[10px] font-bold text-white/30 uppercase tracking-[0.2em]">Cấu hình Model & Giọng nói</h3>
            <div className="grid grid-cols-1 gap-4">
              <div className="space-y-2">
                <label className="text-xs text-white/40">🤖 Ollama LLM Model</label>
                <select
                  value={selectedModel}
                  onChange={e => setSelectedModel(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500/50"
                >
                  {ollamaModels.map((m, i) => (
                    <option key={i} value={modelName(m)} className="bg-slate-900">{modelName(m)}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-xs text-white/40">🎤 VieNeu TTS Voice</label>
                <select
                  value={selectedVoice}
                  onChange={e => setSelectedVoice(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500/50"
                >
                  {voices.map((v, i) => (
                    <option key={i} value={v.id} className="bg-slate-900">{v.name}</option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Emotion */}
          <section className="space-y-4">
            <h3 className="text-[10px] font-bold text-white/30 uppercase tracking-[0.2em]">Cảm xúc & Sắc thái giọng nói</h3>
            <div className="flex flex-wrap gap-2">
              {EMOTIONS.map(emo => (
                <button
                  key={emo}
                  onClick={() => setSelectedEmotion(emo)}
                  className={`px-5 py-2.5 rounded-xl text-xs font-semibold transition-all border ${
                    selectedEmotion === emo
                      ? 'bg-blue-500 border-blue-400 shadow-lg shadow-blue-500/20 text-white'
                      : 'bg-white/5 border-white/10 text-white/40 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {{ neutral: '😐 Trung tính', happy: '😊 Vui vẻ', sad: '😢 Buồn bã', angry: '😠 Tức giận' }[emo]}
                </button>
              ))}
            </div>
          </section>

          {/* Voice Cloning */}
          <section className="space-y-4">
            <h3 className="text-[10px] font-bold text-white/30 uppercase tracking-[0.2em]">Voice Cloning (AI Nhân bản giọng nói)</h3>
            <div className={`p-8 border-2 border-dashed rounded-2xl flex flex-col items-center gap-4 transition-all ${
              isCloning ? 'border-blue-500/60 bg-blue-500/5' : 'border-white/10 hover:border-white/20 bg-white/3'
            }`}>
              <div className={`w-12 h-12 rounded-full flex items-center justify-center ${isCloning ? 'bg-blue-500 animate-pulse' : 'bg-white/5'}`}>
                <Mic size={24} className={isCloning ? 'text-white' : 'text-white/20'} />
              </div>
              <div className="text-center">
                <p className="text-sm text-white/70 font-medium">
                  {isCloning ? '⏳ Đang phân tích mẫu giọng...' : 'Tải lên mẫu giọng nói (5-10 giây)'}
                </p>
                <p className="text-[11px] text-white/30 mt-1">Hỗ trợ: MP3 · WAV · M4A · WEBM</p>
              </div>
              <label className={`cursor-pointer px-6 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                isCloning ? 'bg-blue-500/50 text-white/50 pointer-events-none' : 'bg-white/10 hover:bg-white/20 text-white'
              }`}>
                {isCloning ? 'Đang xử lý...' : 'Chọn tệp tin'}
                <input type="file" accept="audio/*,.m4a" onChange={handleCloneUpload} className="hidden" disabled={isCloning} />
              </label>
            </div>
          </section>

          <button
            onClick={() => setActiveTab('chat')}
            className="w-full py-4 bg-white text-black rounded-2xl font-bold text-sm hover:bg-white/90 active:scale-[0.99] transition-all shadow-xl"
          >
            ✅ LƯU & QUAY LẠI CHAT
          </button>
        </div>
      )}
    </div>
  );
};
