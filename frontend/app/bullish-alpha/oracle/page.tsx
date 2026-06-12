'use client';

import { getApiUrl } from '@/lib/api';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import axios from 'axios';
import ReactMarkdown from 'react-markdown';
import { useAuth } from '@/app/bullish-alpha/context/AuthContext';



interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export default function OracleAIPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (authLoading) return;
    
    if (!user) {
      router.push('/news/auth/login');
      return;
    }
    
    setLoading(false);
  }, [user, router, authLoading]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const exampleQueries = [
    "What's the current Bitcoin price?",
    "Show me arbitrage opportunities for ETH",
    "What's the combined order book for BNB?",
    "Compare prices across all exchanges for BTC"
  ];

  const handleSend = async () => {
    if (!input.trim() || sending) return;

    const userMessage: Message = {
      role: 'user',
      content: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setSending(true);
    setError('');

    try {
      const response = await axios.post(`${getApiUrl()}/api/inews/oracle/chat`, 
        { message: input },
        { withCredentials: true }
      );

      const assistantMessage: Message = {
        role: 'assistant',
        content: response.data.response,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to send message');
      const errorMessage: Message = {
        role: 'assistant',
        content: `⚠️ Error: ${err.response?.data?.detail || 'Failed to process your request'}`,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setSending(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ color: 'white', fontSize: '18px', fontWeight: '700' }}>Loading...</div>
      </div>
    );
  }

  return (
    <div style={{ height: '100vh', background: '#000000', color: 'white', fontFamily: 'system-ui, -apple-system, sans-serif', display: 'flex', flexDirection: 'column' }}>
      
      {/* TOP BAR */}
      <div style={{ 
        background: 'linear-gradient(135deg, #1a1a3e, #000000)',
        borderBottom: '3px solid #3b82f6',
        flexShrink: 0
      }}>
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between',
          padding: '12px 30px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <Link href="/bullish-alpha/dashboard" style={{ textDecoration: 'none' }}>
              <div style={{ fontSize: '28px', fontWeight: '900', letterSpacing: '-2px', color: 'white' }}>
                i<span style={{ color: '#3b82f6' }}>NEWS</span>
              </div>
            </Link>
            <div style={{ 
              background: '#3b82f6',
              color: 'white',
              padding: '6px 15px',
              fontWeight: '900',
              fontSize: '11px',
              letterSpacing: '1.5px'
            }}>
              ORACLE AI
            </div>
            <div style={{ fontSize: '13px', color: '#999999', fontWeight: '600' }}>
              Real-time market intelligence assistant
            </div>
          </div>
          <div style={{
            fontSize: '12px',
            color: '#3b82f6',
            fontWeight: '800',
            background: 'rgba(59, 130, 246, 0.1)',
            padding: '8px 18px',
            border: '1px solid #3b82f6',
            letterSpacing: '0.5px'
          }}>
            {user?.role === 'admin' ? '∞ UNLIMITED' : '10 QUERIES/HOUR'}
          </div>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        
        {/* Messages Area */}
        <div style={{ 
          flex: 1,
          overflowY: 'auto',
          padding: '30px',
          maxWidth: '1200px',
          width: '100%',
          margin: '0 auto'
        }}>
          {/* Welcome Message */}
          {messages.length === 0 && (
            <div style={{ textAlign: 'center', paddingTop: '80px' }}>
              <div style={{ fontSize: '72px', marginBottom: '25px' }}>🤖</div>
              <h1 style={{ fontSize: '42px', fontWeight: '900', marginBottom: '20px', letterSpacing: '-1px' }}>
                Oracle AI Assistant
              </h1>
              <p style={{ fontSize: '16px', color: '#999999', marginBottom: '40px', maxWidth: '600px', margin: '0 auto 40px', fontWeight: '600', lineHeight: '1.6' }}>
                Ask me anything about cryptocurrency markets. I have real-time access to pricing data, order books, and arbitrage opportunities across 67+ global exchanges.
              </p>

              {/* Example Queries */}
              <div style={{ marginTop: '50px' }}>
                <div style={{ fontSize: '13px', color: '#666666', marginBottom: '20px', fontWeight: '800', letterSpacing: '1px' }}>
                  TRY ASKING:
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '15px', maxWidth: '800px', margin: '0 auto' }}>
                  {exampleQueries.map((query, i) => (
                    <button
                      key={i}
                      onClick={() => setInput(query)}
                      style={{
                        padding: '18px 25px',
                        background: '#1a1a1a',
                        border: '1px solid #333333',
                        borderLeft: '3px solid #3b82f6',
                        color: 'white',
                        fontSize: '14px',
                        fontWeight: '600',
                        textAlign: 'left',
                        cursor: 'pointer',
                        transition: 'all 0.2s'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = '#252525';
                        e.currentTarget.style.borderLeftColor = '#60a5fa';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = '#1a1a1a';
                        e.currentTarget.style.borderLeftColor = '#3b82f6';
                      }}
                    >
                      {query}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Messages */}
          {messages.map((msg, i) => (
            <div
              key={i}
              style={{
                marginBottom: '25px',
                display: 'flex',
                justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start'
              }}
            >
              <div style={{ maxWidth: '75%' }}>
                {/* Message Header */}
                <div style={{
                  fontSize: '12px',
                  color: '#666666',
                  marginBottom: '8px',
                  fontWeight: '700',
                  letterSpacing: '0.5px'
                }}>
                  {msg.role === 'user' ? (
                    <span>YOU • {msg.timestamp.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</span>
                  ) : (
                    <span style={{ color: '#3b82f6' }}>ORACLE AI • {msg.timestamp.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</span>
                  )}
                </div>

                {/* Message Content */}
                <div style={{
                  padding: '20px 25px',
                  background: msg.role === 'user' ? '#1a1a3e' : '#1a1a1a',
                  border: `1px solid ${msg.role === 'user' ? '#3b82f6' : '#333333'}`,
                  borderLeft: `4px solid ${msg.role === 'user' ? '#3b82f6' : '#FFD700'}`,
                  fontSize: '15px',
                  lineHeight: '1.7',
                  fontWeight: '500'
                }}>
                  {msg.role === 'assistant' ? (
                    <div className="markdown-content">
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    </div>
                  ) : (
                    msg.content
                  )}
                </div>
              </div>
            </div>
          ))}

          {/* Sending Indicator */}
          {sending && (
            <div style={{ marginBottom: '25px' }}>
              <div style={{ fontSize: '12px', color: '#3b82f6', marginBottom: '8px', fontWeight: '700', letterSpacing: '0.5px' }}>
                ORACLE AI • TYPING...
              </div>
              <div style={{
                padding: '20px 25px',
                background: '#1a1a1a',
                border: '1px solid #333333',
                borderLeft: '4px solid #FFD700',
                maxWidth: '150px'
              }}>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <div style={{ width: '10px', height: '10px', background: '#FFD700', borderRadius: '50%', animation: 'pulse 1.5s infinite' }}></div>
                  <div style={{ width: '10px', height: '10px', background: '#FFD700', borderRadius: '50%', animation: 'pulse 1.5s infinite 0.3s' }}></div>
                  <div style={{ width: '10px', height: '10px', background: '#FFD700', borderRadius: '50%', animation: 'pulse 1.5s infinite 0.6s' }}></div>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div style={{ 
          borderTop: '2px solid #222222',
          background: '#0a0a0a',
          padding: '25px 30px',
          flexShrink: 0
        }}>
          <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
            {error && (
              <div style={{
                background: 'rgba(220, 38, 38, 0.1)',
                border: '1px solid #D4A017',
                borderLeft: '4px solid #D4A017',
                padding: '12px 18px',
                marginBottom: '15px',
                fontSize: '13px',
                fontWeight: '600',
                color: '#D4A017'
              }}>
                {error}
              </div>
            )}

            <div style={{ display: 'flex', gap: '15px', alignItems: 'flex-end' }}>
              <div style={{ flex: 1 }}>
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Ask Oracle AI about market data, prices, arbitrage opportunities..."
                  disabled={sending}
                  rows={3}
                  style={{
                    width: '100%',
                    padding: '18px 20px',
                    background: '#1a1a1a',
                    border: '2px solid #333333',
                    color: 'white',
                    fontSize: '15px',
                    fontWeight: '500',
                    lineHeight: '1.6',
                    outline: 'none',
                    resize: 'none',
                    fontFamily: 'system-ui, -apple-system, sans-serif',
                    transition: 'border-color 0.2s'
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
                  onBlur={(e) => e.target.style.borderColor = '#333333'}
                />
              </div>
              <button
                onClick={handleSend}
                disabled={!input.trim() || sending}
                style={{
                  padding: '18px 40px',
                  background: (!input.trim() || sending) ? '#333333' : '#3b82f6',
                  border: 'none',
                  color: 'white',
                  fontSize: '14px',
                  fontWeight: '900',
                  letterSpacing: '0.5px',
                  cursor: (!input.trim() || sending) ? 'not-allowed' : 'pointer',
                  opacity: (!input.trim() || sending) ? 0.5 : 1,
                  whiteSpace: 'nowrap',
                  height: '100%'
                }}
              >
                {sending ? 'SENDING...' : 'SEND →'}
              </button>
            </div>

            <div style={{ fontSize: '12px', color: '#666666', marginTop: '12px', fontWeight: '600' }}>
              Press Enter to send, Shift+Enter for new line
            </div>
          </div>
        </div>
      </div>

      {/* CSS Animations */}
      <style jsx global>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.3; transform: scale(0.8); }
        }
        
        .markdown-content h3 {
          font-size: 18px;
          font-weight: 800;
          margin-top: 20px;
          margin-bottom: 12px;
          color: white;
        }
        .markdown-content p {
          margin-bottom: 15px;
        }
        .markdown-content ul, .markdown-content ol {
          margin-bottom: 15px;
          padding-left: 25px;
        }
        .markdown-content li {
          margin-bottom: 8px;
        }
        .markdown-content strong {
          font-weight: 800;
          color: #FFD700;
        }
        .markdown-content code {
          background: #0a0a0a;
          padding: 2px 6px;
          border-radius: 3px;
          font-family: 'Courier New', monospace;
          font-size: 14px;
          color: #3b82f6;
        }
        .markdown-content table {
          width: 100%;
          border-collapse: collapse;
          margin: 15px 0;
        }
        .markdown-content th {
          background: #0a0a0a;
          padding: 10px;
          border: 1px solid #333333;
          font-weight: 800;
          text-align: left;
        }
        .markdown-content td {
          padding: 10px;
          border: 1px solid #333333;
        }
      `}</style>
    </div>
  );
}
