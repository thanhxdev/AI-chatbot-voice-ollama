import { ChatContainer } from "@/components/Chat/ChatContainer";

export default function Home() {
  return (
    <main className="min-h-screen flex items-center justify-center p-4 md:p-8">
      <div className="w-full flex flex-col items-center gap-8">
        <div className="text-center space-y-2">
          <h1 className="text-4xl md:text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-500">
            Gemini Voice Assistant
          </h1>
          <p className="text-white/40 max-w-md">
            Trò chuyện thông minh bằng giọng nói với sức mạnh từ mô hình Gemini 1.5 Flash.
          </p>
        </div>
        
        <ChatContainer />
        
        <footer className="text-white/20 text-xs">
          © 2026 Chat Voice AI • Powered by Google Gemini & VieNeu TTS
        </footer>
      </div>
    </main>
  );
}
