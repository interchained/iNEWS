'use client';

import { useState, useRef, useEffect } from 'react';
import { Send, Sparkles, Loader2 } from 'lucide-react';
import axios from 'axios';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { getApiUrl } from '@/lib/api';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface OracleAIProps {
  onClose?: () => void;
}

export default function OracleAI({ onClose }: OracleAIProps = {}) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: "👋 **Hey there!** I'm **Oracle**, your iNEWS AI assistant.\n\nI can help you with:\n- ✍️ Writing & publishing posts\n- 💰 Creator earnings & tips\n- 👥 Following creators\n- 📊 Platform features\n\n**What would you like to know?**"
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Prevent body scroll when Oracle is open on mobile
  useEffect(() => {
    if (isMobile) {
      // Save original styles
      const originalOverflow = document.body.style.overflow;
      const originalPosition = document.body.style.position;
      const originalTop = document.body.style.top;
      const scrollY = window.scrollY;

      // Lock scroll
      document.body.style.overflow = 'hidden';
      document.body.style.position = 'fixed';
      document.body.style.top = `-${scrollY}px`;
      document.body.style.width = '100%';

      return () => {
        // Restore original styles
        document.body.style.overflow = originalOverflow;
        document.body.style.position = originalPosition;
        document.body.style.top = originalTop;
        document.body.style.width = '';
        window.scrollTo(0, scrollY);
      };
    }
  }, [isMobile]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (e?: React.FormEvent) => {
    // Prevent any default scroll behavior
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    try {
      // Call actual Oracle AI API
      const response = await axios.post(`${getApiUrl()}/api/inews/oracle/chat`, {
        message: userMessage,
        conversation_history: messages.slice(-10) // Last 10 messages for context
      }, {
        withCredentials: true
      });
      
      const aiResponse = response.data.response;
      setMessages(prev => [...prev, { role: 'assistant', content: aiResponse }]);
    } catch (error: any) {
      const errorMsg = error.response?.data?.detail || error.message || 'Something went wrong. Please try again!';
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `⚠️ ${errorMsg}`
      }]);
    } finally {
      setIsLoading(false);
    }
  };


  const handleQuickQuestion = (question: string) => {
    setInput(question);
  };

  const quickQuestions = [
    "How do I earn money?",
    "How do I publish a post?",
    "What's the tipping system?",
    "How do I follow creators?"
  ];

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        height: '100%',
        paddingTop: isMobile ? 'env(safe-area-inset-top, 0px)' : 0,
        paddingBottom: isMobile ? 'env(safe-area-inset-bottom, 0px)' : 0,
        background: 'linear-gradient(135deg, rgba(20, 20, 20, 0.98), rgba(30, 30, 30, 0.98))',
        border: isMobile ? 'none' : '2px solid #C9B896',
        borderRadius: isMobile ? 0 : '16px',
        boxShadow: isMobile ? 'none' : '0 20px 60px rgba(132, 204, 22, 0.4)',
        overflow: 'hidden'
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: isMobile ? '12px 16px' : '16px',
          background: 'linear-gradient(135deg, rgba(132, 204, 22, 0.2), rgba(132, 204, 22, 0.05))',
          borderBottom: '1px solid rgba(132, 204, 22, 0.3)',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          position: 'relative'
        }}
      >
        <div
          style={{
            width: isMobile ? '36px' : '40px',
            height: isMobile ? '36px' : '40px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #C9B896, #65a30d)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 20px rgba(132, 204, 22, 0.5)',
            animation: 'pulse 2s infinite',
            flexShrink: 0
          }}
        >
          <Sparkles style={{ width: isMobile ? '18px' : '20px', height: isMobile ? '18px' : '20px', color: '#000' }} />
        </div>
        <div style={{ flex: 1 }}>
          <h3 style={{ fontSize: isMobile ? '14px' : '16px', fontWeight: '700', color: '#fff', margin: 0 }}>
            Oracle AI
          </h3>
          <p style={{ fontSize: isMobile ? '11px' : '12px', color: '#C9B896', margin: 0 }}>
            Your iNEWS Assistant
          </p>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            style={{
              width: isMobile ? '32px' : '36px',
              height: isMobile ? '32px' : '36px',
              borderRadius: '8px',
              background: 'rgba(132, 204, 22, 0.1)',
              border: '1px solid rgba(132, 204, 22, 0.3)',
              color: '#C9B896',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
              fontSize: '20px',
              fontWeight: '700',
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => {
              if (!isMobile) {
                e.currentTarget.style.background = 'rgba(132, 204, 22, 0.2)';
                e.currentTarget.style.transform = 'scale(1.05)';
              }
            }}
            onMouseLeave={(e) => {
              if (!isMobile) {
                e.currentTarget.style.background = 'rgba(132, 204, 22, 0.1)';
                e.currentTarget.style.transform = 'scale(1)';
              }
            }}
            onTouchStart={(e) => {
              e.currentTarget.style.background = 'rgba(132, 204, 22, 0.2)';
              e.currentTarget.style.transform = 'scale(0.95)';
            }}
            onTouchEnd={(e) => {
              e.currentTarget.style.background = 'rgba(132, 204, 22, 0.1)';
              e.currentTarget.style.transform = 'scale(1)';
            }}
          >
            ×
          </button>
        )}
      </div>

      {/* Messages */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: isMobile ? '12px' : '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          WebkitOverflowScrolling: 'touch' // Smooth scrolling on iOS
        }}
      >
        {messages.map((msg, idx) => (
          <div
            key={idx}
            style={{
              alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
              maxWidth: '80%'
            }}
          >
            <div
              style={{
                padding: '12px 16px',
                borderRadius: '12px',
                background: msg.role === 'user'
                  ? 'linear-gradient(135deg, #C9B896, #65a30d)'
                  : 'rgba(132, 204, 22, 0.1)',
                color: msg.role === 'user' ? '#000' : '#fff',
                fontSize: '14px',
                lineHeight: '1.6',
                border: msg.role === 'assistant' ? '1px solid rgba(132, 204, 22, 0.2)' : 'none'
              }}
              className="oracle-message"
            >
              {msg.role === 'user' ? (
                <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                  {msg.content}
                </div>
              ) : (
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    p: ({ children }) => <p style={{ marginBottom: '8px' }}>{children}</p>,
                    strong: ({ children }) => <strong style={{ fontWeight: '700', color: '#C9B896' }}>{children}</strong>,
                    em: ({ children }) => <em style={{ fontStyle: 'italic' }}>{children}</em>,
                    ul: ({ children }) => <ul style={{ marginLeft: '20px', marginBottom: '8px', listStyleType: 'disc' }}>{children}</ul>,
                    ol: ({ children }) => <ol style={{ marginLeft: '20px', marginBottom: '8px', listStyleType: 'decimal' }}>{children}</ol>,
                    li: ({ children }) => <li style={{ marginBottom: '4px' }}>{children}</li>,
                    code: ({ inline, children }: any) => 
                      inline ? (
                        <code style={{ 
                          background: 'rgba(132, 204, 22, 0.15)', 
                          padding: '2px 6px', 
                          borderRadius: '4px',
                          fontFamily: 'monospace',
                          fontSize: '13px'
                        }}>{children}</code>
                      ) : (
                        <code style={{ 
                          display: 'block',
                          background: 'rgba(132, 204, 22, 0.15)', 
                          padding: '12px', 
                          borderRadius: '8px',
                          fontFamily: 'monospace',
                          fontSize: '13px',
                          marginBottom: '8px',
                          overflowX: 'auto'
                        }}>{children}</code>
                      ),
                    a: ({ children, href }) => <a href={href} target="_blank" rel="noopener noreferrer" style={{ color: '#C9B896', textDecoration: 'underline' }}>{children}</a>,
                    h1: ({ children }) => <h1 style={{ fontSize: '20px', fontWeight: '700', marginBottom: '12px', color: '#C9B896' }}>{children}</h1>,
                    h2: ({ children }) => <h2 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '10px', color: '#C9B896' }}>{children}</h2>,
                    h3: ({ children }) => <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '8px', color: '#C9B896' }}>{children}</h3>,
                    blockquote: ({ children }) => <blockquote style={{ borderLeft: '3px solid #C9B896', paddingLeft: '12px', marginBottom: '8px', opacity: 0.8 }}>{children}</blockquote>,
                  }}
                >
                  {msg.content}
                </ReactMarkdown>
              )}
            </div>
          </div>
        ))}
        
        {isLoading && (
          <div style={{ alignSelf: 'flex-start' }}>
            <div
              style={{
                padding: '12px 16px',
                borderRadius: '12px',
                background: 'rgba(132, 204, 22, 0.1)',
                border: '1px solid rgba(132, 204, 22, 0.2)',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                color: '#C9B896'
              }}
            >
              <Loader2 style={{ width: '16px', height: '16px', animation: 'spin 1s linear infinite' }} />
              <span style={{ fontSize: '14px' }}>Oracle is thinking...</span>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Questions */}
      {messages.length === 1 && (
        <div
          style={{
            padding: '0 16px 12px',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '8px'
          }}
        >
          {quickQuestions.map((q, idx) => (
            <button
              key={idx}
              onClick={() => handleQuickQuestion(q)}
              style={{
                padding: '6px 12px',
                background: 'rgba(132, 204, 22, 0.1)',
                border: '1px solid rgba(132, 204, 22, 0.3)',
                borderRadius: '16px',
                color: '#C9B896',
                fontSize: '12px',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(132, 204, 22, 0.2)';
                e.currentTarget.style.transform = 'scale(1.05)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(132, 204, 22, 0.1)';
                e.currentTarget.style.transform = 'scale(1)';
              }}
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div
        style={{
          padding: isMobile ? '12px' : '16px',
          paddingBottom: isMobile ? 'max(12px, env(safe-area-inset-bottom))' : '16px',
          borderTop: '1px solid rgba(132, 204, 22, 0.2)',
          background: 'rgba(0, 0, 0, 0.3)'
        }}
      >
        <form
          onSubmit={handleSend}
          style={{
            display: 'flex',
            gap: '8px',
            alignItems: 'center'
          }}
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Oracle anything..."
            disabled={isLoading}
            autoComplete="off"
            style={{
              flex: 1,
              padding: '12px 16px',
              background: 'rgba(132, 204, 22, 0.05)',
              border: '1px solid rgba(132, 204, 22, 0.3)',
              borderRadius: '12px',
              color: '#fff',
              fontSize: '14px',
              outline: 'none',
            }}
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            style={{
              padding: '12px 16px',
              background: 'linear-gradient(135deg, #C9B896, #65a30d)',
              border: 'none',
              borderRadius: '12px',
              color: '#000',
              cursor: input.trim() && !isLoading ? 'pointer' : 'not-allowed',
              opacity: input.trim() && !isLoading ? 1 : 0.5,
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={(e) => {
              if (input.trim() && !isLoading) {
                e.currentTarget.style.transform = 'scale(1.05)';
                e.currentTarget.style.boxShadow = '0 0 20px rgba(132, 204, 22, 0.5)';
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'scale(1)';
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            <Send style={{ width: '18px', height: '18px' }} />
          </button>
        </form>
      </div>

      <style jsx>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.8; transform: scale(1.05); }
        }
        
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
