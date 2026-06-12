'use client';

import { getApiUrl } from '@/lib/api';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import axios from 'axios';
import INewsLogo from '@/app/news/components/INewsLogo';



export default function CreateBlogPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    category: 'analysis',
    thread_slug: ''
  });
  const [isPremium, setIsPremium] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showAIModal, setShowAIModal] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiGenerating, setAiGenerating] = useState(false);
  const [threads, setThreads] = useState<any[]>([]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      await axios.post(`${getApiUrl()}/api/inews/blog/create`, {
        title: formData.title,
        content: formData.content,
        category: formData.category,
        thread_slug: formData.thread_slug || null,
        tags: []
      }, {
        withCredentials: true
      });

      setSuccess('Post published! Redirecting to your feed...');
      setTimeout(() => router.push('/news/dashboard'), 1500);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to create blog post');
    } finally {
      setLoading(false);
    }
  };

  const handleAIGenerate = async () => {
    if (!aiPrompt.trim()) {
      setError('Please describe what you want to write about');
      return;
    }

    setAiGenerating(true);
    setError('');

    try {
      const response = await axios.post(
        `${getApiUrl()}/api/inews/blog/admin/generate-ai`,
        {
          context: aiPrompt,
          category: formData.category
        },
        { withCredentials: true }
      );

      const generated = response.data.generated;
      setFormData({
        title: generated.title,
        content: generated.content,
        category: generated.category,
        thread_slug: formData.thread_slug
      });

      setShowAIModal(false);
      setAiPrompt('');
      setSuccess('Content generated! Review and edit before publishing.');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to generate content');
    } finally {
      setAiGenerating(false);
    }
  };

  useEffect(() => {
    // Check subscription status and role
    const checkAccess = async () => {
      try {
        // Get user info to check role
        const userResponse = await axios.get(`${getApiUrl()}/api/inews/auth/me`, {
          withCredentials: true
        });

        console.log('[AI Button] User response:', userResponse.data);
        const userIsAdmin = userResponse.data.user?.role === 'admin' || userResponse.data.user?.role === 'super_admin';
        console.log('[AI Button] Is admin?', userIsAdmin, 'Role:', userResponse.data.user?.role);
        
        // Set admin state
        setIsAdmin(userIsAdmin);

        // Check subscription status
        const subResponse = await axios.get(`${getApiUrl()}/api/inews/subscription/status`, {
          withCredentials: true
        });

        console.log('[AI Button] Subscription response:', subResponse.data);
        console.log('[AI Button] Is premium?', subResponse.data.status?.is_premium);

        // AI generator available for admins or premium subscribers
        const shouldShow = userIsAdmin || subResponse.data.status?.is_premium || false;
        console.log('[AI Button] Final decision - show button?', shouldShow);
        setIsPremium(shouldShow);
      } catch (error) {
        console.error('[AI Button] Failed to check access:', error);
        setIsPremium(false);
      }
    };

    // Fetch available threads
    const fetchThreads = async () => {
      try {
        const response = await axios.get(`${getApiUrl()}/api/inews/threads/browse?limit=100`, {
          withCredentials: true
        });
        setThreads(response.data || []);
      } catch (error) {
        console.error('Failed to fetch threads:', error);
      }
    };

    checkAccess();
    fetchThreads();
  }, []);

  return (
    <div style={{ minHeight: '100vh', background: '#000000', color: 'white', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      
      {/* TOP BAR */}
      <div style={{ 
        background: '#D4A017',
        borderBottom: '3px solid #8B5CF6',
        padding: '15px 30px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <Link href="/bullish-alpha/dashboard" style={{ textDecoration: 'none' }}>
            <INewsLogo size="medium" />
          </Link>
          <div style={{ fontSize: '11px', fontWeight: '800', color: 'white', letterSpacing: '1px' }}>
            CREATE BLOG POST
          </div>
        </div>
      </div>

      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 30px' }}>
        
        {/* Header */}
        <div style={{ marginBottom: '35px' }}>
          <h1 style={{ fontSize: '36px', fontWeight: '900', marginBottom: '10px', letterSpacing: '-1px' }}>
            Create New Blog Post
          </h1>
          <div style={{ color: '#999999', fontSize: '15px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px' }}>
            Share your market analysis with the <INewsLogo size="small" /> community
          </div>
        </div>

        {/* Alert Messages */}
        {error && (
          <div style={{
            background: 'rgba(220, 38, 38, 0.1)',
            border: '1px solid #D4A017',
            borderLeft: '4px solid #D4A017',
            padding: '15px 20px',
            marginBottom: '25px',
            fontSize: '14px',
            fontWeight: '600',
            color: '#D4A017'
          }}>
            ⚠️ {error}
          </div>
        )}

        {success && (
          <div style={{
            background: 'rgba(132, 204, 22, 0.1)',
            border: '1px solid #FFD700',
            borderLeft: '4px solid #FFD700',
            padding: '15px 20px',
            marginBottom: '25px',
            fontSize: '14px',
            fontWeight: '600',
            color: '#FFD700'
          }}>
            ✓ {success}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div style={{
            background: '#1a1a1a',
            border: '1px solid #333333',
            padding: '40px'
          }}>
            
            {/* Title */}
            <div style={{ marginBottom: '30px' }}>
              <label style={{
                display: 'block',
                fontSize: '13px',
                fontWeight: '800',
                textTransform: 'uppercase',
                letterSpacing: '1px',
                marginBottom: '12px',
                color: '#cccccc'
              }}>
                Article Title
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                required
                placeholder="Enter a compelling headline..."
                style={{
                  width: '100%',
                  padding: '15px 20px',
                  background: '#0a0a0a',
                  border: '2px solid #333333',
                  color: 'white',
                  fontSize: '16px',
                  fontWeight: '600',
                  outline: 'none',
                  transition: 'border-color 0.2s'
                }}
                onFocus={(e) => e.target.style.borderColor = '#D4A017'}
                onBlur={(e) => e.target.style.borderColor = '#333333'}
              />
            </div>

            {/* Category */}
            <div style={{ marginBottom: '30px' }}>
              <label style={{
                display: 'block',
                fontSize: '13px',
                fontWeight: '800',
                textTransform: 'uppercase',
                letterSpacing: '1px',
                marginBottom: '12px',
                color: '#cccccc'
              }}>
                Category
              </label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                style={{
                  width: '100%',
                  padding: '15px 20px',
                  background: '#0a0a0a',
                  border: '2px solid #333333',
                  color: 'white',
                  fontSize: '16px',
                  fontWeight: '600',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="analysis">Market Analysis</option>
                <option value="news">Breaking News</option>
                <option value="tutorial">Tutorial</option>
                <option value="opinion">Opinion</option>
                <option value="research">Research</option>
                <option value="technology">Technology</option>
                <option value="markets">Markets</option>
                <option value="defi">DeFi</option>
                <option value="bitcoin">Bitcoin</option>
              </select>
            </div>

            {/* Thread */}
            <div style={{ marginBottom: '30px' }}>
              <label style={{
                display: 'block',
                fontSize: '13px',
                fontWeight: '800',
                textTransform: 'uppercase',
                letterSpacing: '1px',
                marginBottom: '12px',
                color: '#cccccc'
              }}>
                Thread (Optional)
              </label>
              <select
                value={formData.thread_slug}
                onChange={(e) => setFormData({ ...formData, thread_slug: e.target.value })}
                style={{
                  width: '100%',
                  padding: '15px 20px',
                  background: '#0a0a0a',
                  border: '2px solid #333333',
                  color: 'white',
                  fontSize: '16px',
                  fontWeight: '600',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="">📰 Main Feed (No Thread)</option>
                {threads.map((thread) => (
                  <option key={thread.slug} value={thread.slug}>
                    🧵 {thread.name} ({thread.member_count} members)
                  </option>
                ))}
              </select>
              <div style={{ fontSize: '12px', color: '#666666', marginTop: '10px', fontWeight: '600' }}>
                Leave empty to post to main feed, or select a thread to post to a specific community
              </div>
            </div>

            {/* Content */}
            <div style={{ marginBottom: '30px' }}>
              <label style={{
                display: 'block',
                fontSize: '13px',
                fontWeight: '800',
                textTransform: 'uppercase',
                letterSpacing: '1px',
                marginBottom: '12px',
                color: '#cccccc'
              }}>
                Article Content (Markdown Supported)
              </label>
              <textarea
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                required
                placeholder="Write your article content here... Markdown formatting is supported."
                rows={20}
                style={{
                  width: '100%',
                  padding: '20px',
                  background: '#0a0a0a',
                  border: '2px solid #333333',
                  color: 'white',
                  fontSize: '15px',
                  fontWeight: '500',
                  lineHeight: '1.8',
                  outline: 'none',
                  resize: 'vertical',
                  fontFamily: 'ui-monospace, monospace',
                  transition: 'border-color 0.2s'
                }}
                onFocus={(e) => e.target.style.borderColor = '#D4A017'}
                onBlur={(e) => e.target.style.borderColor = '#333333'}
              />
              <div style={{ fontSize: '12px', color: '#666666', marginTop: '10px', fontWeight: '600' }}>
                Use Markdown formatting: **bold**, *italic*, # headings, [links](url), etc.
              </div>
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: '15px', paddingTop: '20px', borderTop: '1px solid #333333', flexWrap: 'wrap' }}>
              {isPremium && (
                <button
                  type="button"
                  onClick={() => setShowAIModal(true)}
                  style={{
                    padding: '15px 40px',
                    background: 'linear-gradient(135deg, #3b82f6, #1e40af)',
                    border: 'none',
                    color: 'white',
                    fontSize: '13px',
                    fontWeight: '800',
                    letterSpacing: '0.5px',
                    cursor: 'pointer'
                  }}
                >
                  🤖 AI GENERATE
                </button>
              )}
              
              <button
                type="submit"
                disabled={loading}
                style={{
                  padding: '15px 40px',
                  background: loading ? '#666666' : '#D4A017',
                  border: 'none',
                  color: 'white',
                  fontSize: '13px',
                  fontWeight: '800',
                  letterSpacing: '0.5px',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  opacity: loading ? 0.6 : 1
                }}
              >
                {loading ? (isAdmin ? 'PUBLISHING...' : 'SUBMITTING...') : (isAdmin ? 'PUBLISH' : 'SUBMIT FOR REVIEW')}
              </button>

              <Link href="/bullish-alpha/blog" style={{ textDecoration: 'none' }}>
                <button
                  type="button"
                  style={{
                    padding: '15px 40px',
                    background: 'transparent',
                    border: '2px solid #666666',
                    color: '#cccccc',
                    fontSize: '13px',
                    fontWeight: '800',
                    letterSpacing: '0.5px',
                    cursor: 'pointer'
                  }}
                >
                  CANCEL
                </button>
              </Link>
            </div>
          </div>
        </form>

        {/* Info Panel */}
        <div style={{
          marginTop: '30px',
          background: '#1a1a1a',
          border: '1px solid #333333',
          borderLeft: '4px solid #3b82f6',
          padding: '25px'
        }}>
          <div style={{ fontSize: '14px', fontWeight: '800', marginBottom: '15px', color: '#3b82f6', letterSpacing: '0.5px' }}>
            📝 SUBMISSION GUIDELINES
          </div>
          <ul style={{ fontSize: '13px', color: '#cccccc', lineHeight: '2', paddingLeft: '20px', fontWeight: '600' }}>
            <li>All blog posts must be reviewed by an admin before publishing</li>
            <li>Focus on quality market analysis and insights</li>
            <li>Use proper formatting and check for spelling errors</li>
            <li>Include data sources and citations where applicable</li>
            <li>Avoid promotional content or spam</li>
          </ul>
        </div>
      </div>

      {/* AI Generation Modal */}
      {showAIModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.9)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '20px'
        }} onClick={() => !aiGenerating && setShowAIModal(false)}>
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#1a1a1a',
              border: '2px solid #3b82f6',
              maxWidth: '600px',
              width: '100%',
              padding: '40px'
            }}
          >
            <h2 style={{ fontSize: '24px', fontWeight: '900', marginBottom: '15px', color: '#3b82f6' }}>
              🤖 AI Content Generator
            </h2>
            <p style={{ fontSize: '14px', color: '#999999', marginBottom: '25px', fontWeight: '600' }}>
              Describe what you want to write about and our AI will generate a complete, SEO-optimized crypto news article for you to review and publish.
            </p>

            <div style={{ marginBottom: '25px' }}>
              <label style={{
                display: 'block',
                fontSize: '13px',
                fontWeight: '800',
                textTransform: 'uppercase',
                letterSpacing: '1px',
                marginBottom: '12px',
                color: '#cccccc'
              }}>
                What would you like to write about?
              </label>
              <textarea
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="e.g., Bitcoin price breaks $110K, analyze market conditions and what this means for traders..."
                rows={6}
                disabled={aiGenerating}
                style={{
                  width: '100%',
                  padding: '15px',
                  background: '#0a0a0a',
                  border: '2px solid #333333',
                  color: 'white',
                  fontSize: '14px',
                  fontWeight: '500',
                  lineHeight: '1.6',
                  outline: 'none',
                  resize: 'vertical'
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '15px' }}>
              <button
                onClick={handleAIGenerate}
                disabled={aiGenerating}
                style={{
                  flex: 1,
                  padding: '15px',
                  background: aiGenerating ? '#666666' : 'linear-gradient(135deg, #3b82f6, #1e40af)',
                  border: 'none',
                  color: 'white',
                  fontSize: '13px',
                  fontWeight: '800',
                  letterSpacing: '0.5px',
                  cursor: aiGenerating ? 'not-allowed' : 'pointer'
                }}
              >
                {aiGenerating ? '🔄 GENERATING...' : '✨ GENERATE CONTENT'}
              </button>

              <button
                onClick={() => setShowAIModal(false)}
                disabled={aiGenerating}
                style={{
                  padding: '15px 30px',
                  background: 'transparent',
                  border: '2px solid #666666',
                  color: '#cccccc',
                  fontSize: '13px',
                  fontWeight: '800',
                  letterSpacing: '0.5px',
                  cursor: aiGenerating ? 'not-allowed' : 'pointer'
                }}
              >
                CANCEL
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
