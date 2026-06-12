"use client";

import { useState, useRef, useEffect } from "react";
import { Send, Sparkles, Loader2, X } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface Message {
  role: "user" | "assistant";
  content: string;
}

export default function AboutOracleChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [hasAutoPlayed, setHasAutoPlayed] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    // Only auto-scroll if user is near the bottom or hasn't scrolled yet
    const container = messagesEndRef.current?.parentElement;
    if (container) {
      const isNearBottom =
        container.scrollHeight - container.scrollTop - container.clientHeight <
        200;
      if (isNearBottom || messages.length <= 1) {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Auto-stream the Interchained story cinematically on mount
  useEffect(() => {
    if (!hasAutoPlayed) {
      setHasAutoPlayed(true);

      // Slight delay for cinematic effect
      setTimeout(() => {
        streamStory();
      }, 500);
    }
  }, [hasAutoPlayed]);

  const streamStory = async () => {
    setIsLoading(true);

    try {
      const API_BASE = process.env.NEXT_PUBLIC_API_URL || "";
      const response = await fetch(`${API_BASE}/api/about/oracle/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message:
            "Tell me the Interchained origin story and what this ecosystem is about.",
          conversation_history: [],
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to get response from Oracle");
      }

      let assistantMessage = "";
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) throw new Error("No response stream");

      // Add empty assistant message to start streaming
      setMessages([{ role: "assistant", content: "" }]);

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
                setMessages([
                  {
                    role: "assistant",
                    content: assistantMessage,
                  },
                ]);
              }

              if (data.done) {
                break;
              }
            } catch (e) {
              // Skip invalid JSON
            }
          }
        }
      }
    } catch (error) {
      setMessages([
        {
          role: "assistant",
          content: `⚠️ Unable to stream the story. Please refresh the page.`,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSend = async (e?: React.FormEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: userMessage }]);
    setIsLoading(true);

    try {
      const API_BASE = process.env.NEXT_PUBLIC_API_URL || "";
      const response = await fetch(`${API_BASE}/api/about/oracle/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: userMessage,
          conversation_history: messages.slice(-10),
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to get response from Oracle");
      }

      let assistantMessage = "";
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) throw new Error("No response stream");

      // Add empty assistant message to start streaming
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
                  const newMessages = [...prev];
                  newMessages[newMessages.length - 1] = {
                    role: "assistant",
                    content: assistantMessage,
                  };
                  return newMessages;
                });
              }

              if (data.done) {
                break;
              }
            } catch (e) {
              // Skip invalid JSON
            }
          }
        }
      }
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `⚠️ Something went wrong. Please try again!`,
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
    <div className="w-full max-w-4xl mx-auto">
      {/* Hero Title */}
      <div className="text-center mb-6">
        <div className="flex items-center justify-center gap-3 mb-3">
          <Sparkles className="w-8 h-8 text-lime-400 animate-pulse" />
          <h2 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-lime-400 via-lime-500 to-green-400 bg-clip-text text-transparent">
            Ask Oracle AI
          </h2>
          <Sparkles className="w-8 h-8 text-lime-400 animate-pulse" />
        </div>
        <p className="text-gray-400 text-sm md:text-base">
          Your intelligent guide to the Interchained ecosystem
        </p>
      </div>

      {/* Chat Window */}
      <div className="relative">
        {/* Glowing border effect */}
        <div className="absolute inset-0 bg-gradient-to-r from-lime-500/20 via-green-500/20 to-lime-500/20 rounded-2xl blur-xl"></div>

        <div className="relative bg-black/80 backdrop-blur-xl border border-lime-500/30 rounded-2xl shadow-2xl overflow-hidden">
          {/* Messages Area */}
          <div className="h-[500px] overflow-y-auto p-6 space-y-4 scrollbar-thin scrollbar-thumb-lime-500/50 scrollbar-track-gray-900/50">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl p-4 ${
                    msg.role === "user"
                      ? "bg-gradient-to-br from-lime-500 to-green-600 text-white"
                      : "bg-gray-900/80 border border-lime-500/20 text-gray-100"
                  }`}
                >
                  {msg.role === "assistant" && (
                    <div className="flex items-center gap-2 mb-2">
                      <Sparkles className="w-4 h-4 text-lime-400" />
                      <span className="text-xs font-semibold text-lime-400">
                        Oracle AI
                      </span>
                    </div>
                  )}
                  <div className="prose prose-invert prose-sm max-w-none">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {msg.content}
                    </ReactMarkdown>
                  </div>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-gray-900/80 border border-lime-500/20 rounded-2xl p-4">
                  <div className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 text-lime-400 animate-spin" />
                    <span className="text-sm text-gray-400">
                      Oracle is thinking...
                    </span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Questions */}
          {messages.length === 1 && (
            <div className="px-6 pb-4">
              <p className="text-xs text-gray-500 mb-2">Quick questions:</p>
              <div className="flex flex-wrap gap-2">
                {quickQuestions.map((q, idx) => (
                  <button
                    key={idx}
                    onClick={() => setInput(q)}
                    className="text-xs px-3 py-1.5 bg-lime-500/10 hover:bg-lime-500/20 border border-lime-500/30 rounded-full text-lime-400 transition-all duration-200 hover:scale-105"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input Area */}
          <form
            onSubmit={handleSend}
            className="border-t border-lime-500/20 bg-gray-900/50 p-4"
          >
            <div className="flex gap-3">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask me anything about Interchained..."
                className="flex-1 bg-white border border-lime-500/30 rounded-xl px-4 py-3 text-black placeholder-gray-500 focus:outline-none focus:border-lime-500/60 text-black focus:ring-2 focus:ring-lime-500/20 transition-all"
                disabled={isLoading}
                style={{ color: "black" }}
              />
              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                className="bg-gradient-to-r from-lime-500 to-green-600 hover:from-lime-600 hover:to-green-700 rounded-xl px-6 py-3 font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed text-black flex items-center gap-2"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">Send</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Powered by badge */}
      <div className="text-center mt-4">
        <p className="text-xs text-gray-600">
          Powered by{" "}
          <span className="text-lime-400">Local & Remote LLM inferences</span>
        </p>
      </div>
    </div>
  );
}
