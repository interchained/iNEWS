'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface Topic {
  id: string;
  title: string;
  description: string;
  prompt: string;
}

const ECOSYSTEM_TOPICS: Topic[] = [
  { id: 'itc', title: 'ITC Layer-1', description: 'Yespower mining & DGW-Nova', prompt: 'Explain the ITC blockchain technology - Yespower mining, DGW-Nova difficulty, and how it differs from Bitcoin' },
  { id: 'itsl', title: 'ITSL Tokens', description: 'Native token subsystem', prompt: 'What is ITSL (Interchained Token Subsystem Layer) and how do I create tokens on ITC?' },
  { id: 'inews', title: 'iNEWS Platform', description: 'Creator economy & USDx', prompt: 'How does iNEWS work? Explain the creator economy, USDx wallet, and earning through content' },
  { id: 'ifund', title: 'iFUND LaunchPad', description: 'Crypto crowdfunding', prompt: 'What is iFUND LaunchPad and how can I launch a project or contribute to campaigns?' },
  { id: 'inop', title: 'iNOP Protocol', description: 'Node operators network', prompt: 'How does the Interchained Node Operators Protocol (iNOP) work? Explain rewards and monitoring' },
  { id: 'ihost', title: 'iHOST Hosting', description: 'Crypto-powered VPS', prompt: 'How does iHOST work for crypto-powered web hosting and VPS services?' },
  { id: 'tokenomics', title: 'Tokenomics', description: '1.1M supply + tail emission', prompt: 'Explain ITC tokenomics - the 1.1 million cap, tail emission, and monetary policy' },
  { id: 'witc', title: 'wITC Bridge', description: 'BSC cross-chain', prompt: 'How do I wrap ITC to wITC on BSC? Explain the bridge and PancakeSwap trading' },
  { id: 'wallets', title: 'Elara Wallet', description: 'Non-custodial wallet', prompt: 'What is Elara Wallet and how do I use it for ITC and ITSL tokens?' },
  { id: 'governance', title: 'IGP Governance', description: 'On-chain voting', prompt: 'How does the Interchained Governance Protocol (IGP) work for community decisions?' },
  { id: 'ambassador', title: 'Ambassador Program', description: 'iHUB network', prompt: 'How do I become an Interchained ambassador and earn through the iHUB program?' },
  { id: 'roadmap', title: '10-Year Vision', description: 'Long-term roadmap', prompt: 'What is the 10-year roadmap for Interchained and what major milestones are planned?' },
];

const MAX_MESSAGES = 10;

export default function OracleV2Page() {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [rateLimitInfo, setRateLimitInfo] = useState<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    const savedData = localStorage.getItem('oracle-v2-chat-history');
    if (savedData) {
      try {
        const { messages: savedMessages, savedAt } = JSON.parse(savedData);
        const twentyFourHoursAgo = Date.now() - (24 * 60 * 60 * 1000);
        if (savedAt && savedAt > twentyFourHoursAgo) {
          setMessages(savedMessages.map((msg: any) => ({
            ...msg,
            timestamp: new Date(msg.timestamp)
          })));
        } else {
          localStorage.removeItem('oracle-v2-chat-history');
        }
      } catch (e) {
        localStorage.removeItem('oracle-v2-chat-history');
      }
    }
  }, []);

  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem('oracle-v2-chat-history', JSON.stringify({
        messages,
        savedAt: Date.now()
      }));
    }
  }, [messages]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const clearChat = () => {
    setMessages([]);
    localStorage.removeItem('oracle-v2-chat-history');
  };

  const sendMessage = async (messageText?: string) => {
    const textToSend = messageText || input.trim();
    if (!textToSend || isLoading) return;

    const userMessage: Message = {
      role: 'user',
      content: textToSend,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage].slice(-MAX_MESSAGES));
    setInput('');
    setIsLoading(true);

    const assistantMessage: Message = {
      role: 'assistant',
      content: '',
      timestamp: new Date()
    };

    setMessages(prev => [...prev, assistantMessage].slice(-MAX_MESSAGES));

    try {
      const token = localStorage.getItem('token');
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      abortControllerRef.current = new AbortController();

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/api/oracle/chat`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message: textToSend,
          conversation_history: messages.slice(-4).map(m => ({ role: m.role, content: m.content }))
        }),
        signal: abortControllerRef.current.signal
      });

      if (!response.ok) {
        const errorData = await response.json();
        if (response.status === 429) {
          throw new Error('Rate limit reached. Please wait a moment before trying again.');
        }
        throw new Error(errorData.detail || 'Failed to get response');
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let accumulatedText = '';

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6));
                if (data.chunk) {
                  accumulatedText += data.chunk;
                  setMessages(prev => {
                    const newMessages = [...prev];
                    newMessages[newMessages.length - 1] = {
                      ...newMessages[newMessages.length - 1],
                      content: accumulatedText
                    };
                    return newMessages;
                  });
                }
                if (data.done && data.rate_limit) {
                  setRateLimitInfo(data.rate_limit);
                }
              } catch (e) {}
            }
          }
        }
      }
    } catch (error: any) {
      if (error.name === 'AbortError') return;
      setMessages(prev => {
        const newMessages = [...prev];
        newMessages[newMessages.length - 1] = {
          ...newMessages[newMessages.length - 1],
          content: `Error: ${error.message || 'Connection failed'}`
        };
        return newMessages;
      });
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage();
  };

  const containerStyle: React.CSSProperties = {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #0a0a0f 0%, #0d1117 50%, #0a0a0f 100%)',
    color: '#e4e4e7',
    display: 'flex',
    flexDirection: 'column',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    position: 'relative',
    overflow: 'hidden'
  };

  const portalOverlayStyle: React.CSSProperties = {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'radial-gradient(circle at 50% 30%, rgba(234, 179, 8, 0.06) 0%, transparent 50%)',
    pointerEvents: 'none',
    zIndex: 0
  };

  const gridOverlayStyle: React.CSSProperties = {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundImage: 'linear-gradient(rgba(234, 179, 8, 0.015) 1px, transparent 1px), linear-gradient(90deg, rgba(234, 179, 8, 0.015) 1px, transparent 1px)',
    backgroundSize: '40px 40px',
    pointerEvents: 'none',
    zIndex: 0
  };

  const headerStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '16px 24px',
    borderBottom: '1px solid rgba(63, 63, 70, 0.5)',
    background: 'rgba(10, 10, 15, 0.9)',
    backdropFilter: 'blur(20px)',
    position: 'sticky',
    top: 0,
    zIndex: 10
  };

  const logoContainerStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: '12px'
  };

  const portalIconStyle: React.CSSProperties = {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #eab308 0%, #f59e0b 50%, #d97706 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 0 20px rgba(234, 179, 8, 0.4)',
    animation: 'pulse 2s ease-in-out infinite'
  };

  const titleStyle: React.CSSProperties = {
    fontSize: '20px',
    fontWeight: 600,
    background: 'linear-gradient(135deg, #eab308, #fbbf24)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text'
  };

  const subtitleStyle: React.CSSProperties = {
    fontSize: '12px',
    color: '#71717a',
    marginTop: '2px'
  };

  const headerActionsStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: '12px'
  };

  const buttonStyle: React.CSSProperties = {
    padding: '8px 16px',
    borderRadius: '8px',
    border: '1px solid rgba(63, 63, 70, 0.5)',
    background: 'rgba(39, 39, 42, 0.5)',
    color: '#a1a1aa',
    fontSize: '14px',
    cursor: 'pointer',
    transition: 'all 0.2s',
    display: 'flex',
    alignItems: 'center',
    gap: '6px'
  };

  const mainStyle: React.CSSProperties = {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    maxWidth: '900px',
    width: '100%',
    margin: '0 auto',
    padding: '0 16px',
    position: 'relative',
    zIndex: 1
  };

  const messagesContainerStyle: React.CSSProperties = {
    flex: 1,
    overflowY: 'auto',
    padding: '24px 0',
    display: 'flex',
    flexDirection: 'column',
    gap: '24px'
  };

  const welcomeStyle: React.CSSProperties = {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'flex-start',
    textAlign: 'center',
    padding: '40px 20px',
    overflowY: 'auto'
  };

  const welcomeIconStyle: React.CSSProperties = {
    width: '80px',
    height: '80px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, rgba(234, 179, 8, 0.2), rgba(245, 158, 11, 0.2))',
    border: '2px solid rgba(234, 179, 8, 0.3)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '24px',
    boxShadow: '0 0 40px rgba(234, 179, 8, 0.2)',
    animation: 'float 3s ease-in-out infinite'
  };

  const welcomeTitleStyle: React.CSSProperties = {
    fontSize: '28px',
    fontWeight: 600,
    marginBottom: '12px',
    background: 'linear-gradient(135deg, #e4e4e7, #a1a1aa)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text'
  };

  const welcomeDescStyle: React.CSSProperties = {
    fontSize: '15px',
    color: '#71717a',
    maxWidth: '500px',
    lineHeight: 1.6,
    marginBottom: '32px'
  };

  const suggestionsGridStyle: React.CSSProperties = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
    gap: '12px',
    width: '100%',
    maxWidth: '800px'
  };

  const suggestionCardStyle: React.CSSProperties = {
    padding: '14px 16px',
    borderRadius: '12px',
    border: '1px solid rgba(63, 63, 70, 0.4)',
    background: 'rgba(24, 24, 27, 0.6)',
    cursor: 'pointer',
    transition: 'all 0.2s',
    textAlign: 'left'
  };

  const suggestionTitleStyle: React.CSSProperties = {
    fontSize: '14px',
    fontWeight: 500,
    color: '#e4e4e7',
    marginBottom: '4px'
  };

  const suggestionDescStyle: React.CSSProperties = {
    fontSize: '12px',
    color: '#71717a'
  };

  const messageRowStyle = (isUser: boolean): React.CSSProperties => ({
    display: 'flex',
    gap: '16px',
    alignItems: 'flex-start',
    flexDirection: isUser ? 'row-reverse' : 'row'
  });

  const avatarStyle = (isUser: boolean): React.CSSProperties => ({
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    background: isUser 
      ? 'linear-gradient(135deg, #3f3f46, #52525b)' 
      : 'linear-gradient(135deg, #eab308, #f59e0b)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '14px',
    fontWeight: 600,
    color: isUser ? '#fff' : '#000',
    flexShrink: 0,
    boxShadow: isUser ? 'none' : '0 0 15px rgba(234, 179, 8, 0.3)'
  });

  const messageBubbleStyle = (isUser: boolean): React.CSSProperties => ({
    maxWidth: '75%',
    padding: '14px 18px',
    borderRadius: isUser ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
    background: isUser 
      ? 'linear-gradient(135deg, rgba(234, 179, 8, 0.15), rgba(245, 158, 11, 0.1))'
      : 'rgba(39, 39, 42, 0.6)',
    border: isUser 
      ? '1px solid rgba(234, 179, 8, 0.2)'
      : '1px solid rgba(63, 63, 70, 0.3)',
    fontSize: '15px',
    lineHeight: 1.7,
    color: '#e4e4e7'
  });

  const inputContainerStyle: React.CSSProperties = {
    padding: '16px 0 24px',
    background: 'linear-gradient(to top, rgba(10, 10, 15, 1), transparent)',
    position: 'sticky',
    bottom: 0
  };

  const inputWrapperStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px 16px',
    borderRadius: '16px',
    border: '1px solid rgba(63, 63, 70, 0.5)',
    background: 'rgba(24, 24, 27, 0.8)',
    backdropFilter: 'blur(10px)',
    transition: 'all 0.2s',
    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)'
  };

  const inputStyle: React.CSSProperties = {
    flex: 1,
    background: 'transparent',
    border: 'none',
    outline: 'none',
    fontSize: '15px',
    color: '#e4e4e7',
    padding: '8px 0'
  };

  const sendButtonStyle: React.CSSProperties = {
    width: '40px',
    height: '40px',
    borderRadius: '10px',
    border: 'none',
    background: isLoading || !input.trim()
      ? 'rgba(63, 63, 70, 0.5)'
      : 'linear-gradient(135deg, #eab308, #f59e0b)',
    cursor: isLoading || !input.trim() ? 'not-allowed' : 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.2s',
    boxShadow: isLoading || !input.trim() ? 'none' : '0 4px 15px rgba(234, 179, 8, 0.3)'
  };

  const loadingDotsStyle: React.CSSProperties = {
    display: 'flex',
    gap: '4px',
    alignItems: 'center'
  };

  const dotStyle = (delay: number): React.CSSProperties => ({
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #eab308, #f59e0b)',
    animation: `bounce 1s ease-in-out ${delay}ms infinite`
  });

  return (
    <>
      <style>{`
        @keyframes pulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.05); opacity: 0.8; }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        @keyframes bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-8px); }
        }
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        .suggestion-card:hover {
          background: rgba(39, 39, 42, 0.8) !important;
          border-color: rgba(234, 179, 8, 0.3) !important;
          transform: translateY(-2px);
        }
        .header-btn:hover {
          background: rgba(63, 63, 70, 0.8) !important;
          border-color: rgba(234, 179, 8, 0.3) !important;
        }
        .input-wrapper:focus-within {
          border-color: rgba(234, 179, 8, 0.4) !important;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3), 0 0 0 2px rgba(234, 179, 8, 0.1) !important;
        }
        .markdown-content p { margin: 0 0 12px 0; }
        .markdown-content p:last-child { margin: 0; }
        .markdown-content ul, .markdown-content ol { margin: 8px 0; padding-left: 20px; }
        .markdown-content li { margin: 4px 0; }
        .markdown-content code { 
          background: rgba(0, 0, 0, 0.3); 
          padding: 2px 6px; 
          border-radius: 4px; 
          font-size: 13px;
          color: #fbbf24;
        }
        .markdown-content pre { 
          background: rgba(0, 0, 0, 0.4); 
          padding: 12px; 
          border-radius: 8px; 
          overflow-x: auto;
          margin: 12px 0;
          border: 1px solid rgba(63, 63, 70, 0.3);
        }
        .markdown-content pre code { background: transparent; padding: 0; }
        .markdown-content strong { color: #fbbf24; }
        .markdown-content a { color: #fbbf24; text-decoration: underline; }
        .markdown-content h1, .markdown-content h2, .markdown-content h3 { 
          color: #e4e4e7; 
          margin: 16px 0 8px 0;
          font-weight: 600;
        }
      `}</style>

      <div style={containerStyle}>
        <div style={portalOverlayStyle} />
        <div style={gridOverlayStyle} />

        <header style={headerStyle}>
          <div style={logoContainerStyle}>
            <div style={portalIconStyle}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="black" strokeWidth="2">
                <circle cx="12" cy="12" r="3" />
                <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
              </svg>
            </div>
            <div>
              <div style={titleStyle}>Oracle V2</div>
              <div style={subtitleStyle}>Interchained Ecosystem Portal</div>
            </div>
          </div>

          <div style={headerActionsStyle}>
            {messages.length > 0 && (
              <button 
                style={buttonStyle} 
                className="header-btn"
                onClick={clearChat}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                </svg>
                Clear
              </button>
            )}
            <Link href="/oracle" style={{ textDecoration: 'none' }}>
              <button style={buttonStyle} className="header-btn">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#eab308" strokeWidth="2">
                  <path d="M12 2a10 10 0 1010 10A10 10 0 0012 2z" />
                  <path d="M12 6v6l4 2" />
                </svg>
                Classic
              </button>
            </Link>
          </div>
        </header>

        <main style={mainStyle}>
          {messages.length === 0 ? (
            <div style={welcomeStyle}>
              <div style={welcomeIconStyle}>
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#eab308" strokeWidth="1.5">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
                </svg>
              </div>
              <h1 style={welcomeTitleStyle}>Explore the Interchained Ecosystem</h1>
              <p style={welcomeDescStyle}>
                Ask about ITC blockchain, ITSL tokens, iNEWS, iFUND, iNOP, iHOST, governance, and the complete Interchained ecosystem.
              </p>
              <div style={suggestionsGridStyle}>
                {ECOSYSTEM_TOPICS.map((topic) => (
                  <div
                    key={topic.id}
                    style={suggestionCardStyle}
                    className="suggestion-card"
                    onClick={() => sendMessage(topic.prompt)}
                  >
                    <div style={suggestionTitleStyle}>{topic.title}</div>
                    <div style={suggestionDescStyle}>{topic.description}</div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div style={messagesContainerStyle}>
              {messages.map((message, index) => (
                <div key={index} style={messageRowStyle(message.role === 'user')}>
                  <div style={avatarStyle(message.role === 'user')}>
                    {message.role === 'user' ? 'U' : (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="black" strokeWidth="2">
                        <circle cx="12" cy="12" r="3" />
                        <path d="M12 1v2M12 21v2" />
                      </svg>
                    )}
                  </div>
                  <div style={messageBubbleStyle(message.role === 'user')}>
                    {message.content ? (
                      <div className="markdown-content">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {message.content}
                        </ReactMarkdown>
                      </div>
                    ) : (
                      <div style={loadingDotsStyle}>
                        <div style={dotStyle(0)} />
                        <div style={dotStyle(150)} />
                        <div style={dotStyle(300)} />
                      </div>
                    )}
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
          )}

          <div style={inputContainerStyle}>
            <form onSubmit={handleSubmit}>
              <div style={inputWrapperStyle} className="input-wrapper">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about ITC, ITSL, iNEWS, iFUND, iNOP, iHOST..."
                  style={inputStyle}
                  disabled={isLoading}
                />
                <button
                  type="submit"
                  disabled={isLoading || !input.trim()}
                  style={sendButtonStyle}
                >
                  {isLoading ? (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" style={{ animation: 'spin 1s linear infinite' }}>
                      <path d="M21 12a9 9 0 11-6.219-8.56" />
                    </svg>
                  ) : (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="black" strokeWidth="2">
                      <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
                    </svg>
                  )}
                </button>
              </div>
            </form>
            <div style={{ textAlign: 'center', marginTop: '12px', fontSize: '12px', color: '#52525b' }}>
              Trained on Interchained Whitepaper v1.0 Investor Edition
            </div>
          </div>
        </main>
      </div>
    </>
  );
}
