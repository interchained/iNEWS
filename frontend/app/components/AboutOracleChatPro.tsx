"use client";

import { useState, useRef, useEffect } from "react";
import { Send, Sparkles, Loader2 } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { motion, AnimatePresence } from "framer-motion";

interface Message {
  role: "user" | "assistant" | "system";
  content: string;
}

export default function AboutOracleChat() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "system",
      content:
        "🌌 Oracle link established. Ask what you wish to know about the Interchained realm...",
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  };
  useEffect(scrollToBottom, [messages]);

  useEffect(() => {
    const orb = document.getElementById("oracle-orb");
    if (!orb) return;
    orb.animate(
      [
        { filter: "drop-shadow(0 0 15px #84cc16)", transform: "scale(1)" },
        { filter: "drop-shadow(0 0 25px #bef264)", transform: "scale(1.1)" },
        { filter: "drop-shadow(0 0 15px #84cc16)", transform: "scale(1)" },
      ],
      { duration: 4000, iterations: Infinity },
    );
  }, []);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: userMessage }]);
    setIsLoading(true);

    try {
      const API_BASE =
        process.env.NEXT_PUBLIC_API_URL || window.location.origin;
      const response = await fetch(`${API_BASE}/api/about/oracle/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMessage,
          conversation_history: messages.slice(-10),
        }),
      });

      if (!response.ok) throw new Error("Oracle unreachable");
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) throw new Error("No stream");

      let assistantMessage = "";
      setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value);
        const lines = chunk.split("\n");

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.chunk) {
                assistantMessage += data.chunk;
                setMessages((prev) => {
                  const newMsgs = [...prev];
                  newMsgs[newMsgs.length - 1] = {
                    role: "assistant",
                    content: assistantMessage + "▮",
                  };
                  return newMsgs;
                });
              }
            } catch {
              // ignore malformed chunks
            }
          }
        }
      }

      // remove cursor when complete
      setMessages((prev) => {
        const newMsgs = [...prev];
        newMsgs[newMsgs.length - 1].content = assistantMessage;
        return newMsgs;
      });
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "⚠️ The Oracle fades... please try again.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const quickQuestions = [
    "What is iNEWS?",
    "Tell me about iHOST",
    "How does INOP work?",
    "What is USDx?",
  ];

  return (
    <div className="relative w-full max-w-4xl mx-auto overflow-hidden">
      {/* background animation */}
      <div className="absolute inset-0 bg-gradient-to-br from-black via-gray-900 to-lime-900 bg-[length:200%_200%] animate-[bgShift_12s_infinite_alternate]" />

      {/* glowing orb */}
      <div
        id="oracle-orb"
        className="absolute top-[-40px] left-1/2 -translate-x-1/2 w-20 h-20 rounded-full bg-gradient-to-tr from-lime-400 to-green-500 blur-md opacity-60"
      />

      <div className="relative z-10 bg-black/70 backdrop-blur-xl border border-lime-500/30 rounded-2xl shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-center py-4 border-b border-lime-500/20 text-lime-400 font-semibold tracking-wider uppercase text-sm">
          <Sparkles className="w-4 h-4 mr-2 animate-pulse" />
          Oracle AI — Interchained Interface
        </div>

        {/* Messages */}
        <div ref={chatContainerRef} className="h-[60vh] md:h-[500px] overflow-y-auto p-6 space-y-6 scrollbar-thin scrollbar-thumb-lime-500/40 scrollbar-track-gray-900/40">
          <AnimatePresence>
            {messages.map((msg, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`relative max-w-[80%] rounded-2xl px-4 py-3 shadow-md transition-all duration-300 ${
                    msg.role === "user"
                      ? "bg-gradient-to-br from-lime-500 to-green-600 text-white"
                      : msg.role === "assistant"
                        ? "bg-gradient-to-r from-gray-900/90 to-gray-800/80 border border-lime-500/30 text-gray-100"
                        : "text-gray-400 italic text-sm"
                  }`}
                >
                  {msg.role === "assistant" && (
                    <div className="flex items-center gap-2 mb-2 text-lime-400">
                      <Sparkles className="w-3 h-3 animate-pulse" />
                      <span className="text-xs font-bold uppercase">
                        Oracle
                      </span>
                    </div>
                  )}

                  {/* ✅ FIX: No className prop directly on ReactMarkdown */}
                  <div className="prose prose-invert prose-sm max-w-none leading-relaxed">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {msg.content}
                    </ReactMarkdown>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-gray-900/80 border border-lime-500/30 rounded-2xl p-3 flex items-center gap-2">
                <Loader2 className="w-4 h-4 text-lime-400 animate-spin" />
                <span className="text-sm text-gray-400">
                  The Oracle is communing...
                </span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick questions */}
        {messages.length <= 2 && (
          <div className="px-6 pb-3">
            <p className="text-xs text-gray-500 mb-2">Try asking:</p>
            <div className="flex flex-wrap gap-2">
              {quickQuestions.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setInput(q);
                    handleSend();
                  }}
                  className="text-xs px-3 py-1 bg-lime-500/10 hover:bg-lime-500/20 border border-lime-500/30 rounded-full text-lime-400 transition-all hover:scale-105"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input */}
        <form
          onSubmit={handleSend}
          className="border-t border-lime-500/20 bg-gray-900/70 p-4 flex gap-3 items-center"
        >
          <span className="text-lime-500 text-lg font-mono">{">"}</span>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Speak to the Oracle..."
            className="flex-1 bg-transparent border-none text-white placeholder-gray-500 focus:outline-none focus:ring-0"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="bg-gradient-to-r from-lime-500 to-green-600 hover:from-lime-600 hover:to-green-700 text-white rounded-xl px-5 py-2 font-semibold transition-all duration-200 hover:scale-105 flex items-center gap-2 disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>

      {/* footer */}
      <div className="relative z-10 text-center mt-4 text-xs text-gray-600">
        Powered by{" "}
        <span className="text-lime-400 font-semibold">
          Google Gemini 2.0 Flash
        </span>
      </div>

      <style jsx global>{`
        @keyframes bgShift {
          0% {
            background-position: 0% 50%;
          }
          100% {
            background-position: 100% 50%;
          }
        }
      `}</style>
    </div>
  );
}
