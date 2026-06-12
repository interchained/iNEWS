'use client';

import { getApiUrl } from '@/lib/api';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import axios from 'axios';



export default function EditBlogPage() {
  const router = useRouter();
  const params = useParams();
  const postId = params.slug;
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    category: 'analysis'
  });

  useEffect(() => {
    fetchPost();
  }, [postId]);

  const fetchPost = async () => {
    try {
      const response = await axios.get(`${getApiUrl()}/api/inews/blog/post/${postId}`, {
        withCredentials: true
      });

      const post = response.data.post || response.data;
      setFormData({
        title: post.title,
        content: post.content,
        category: post.category
      });
    } catch (err: any) {
      setError('Failed to load blog post');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      await axios.put(`${getApiUrl()}/api/inews/blog/post/${postId}`, formData, {
        withCredentials: true
      });

      setSuccess('Blog post updated successfully! Redirecting...');
      setTimeout(() => router.push('/news/blog/manage'), 2000);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to update blog post');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this blog post? This action cannot be undone.')) {
      return;
    }

    setDeleting(true);
    setError('');

    try {
      await axios.delete(`${getApiUrl()}/api/inews/blog/post/${postId}`, {
        withCredentials: true
      });

      alert('Blog post deleted successfully!');
      router.push('/news/blog/manage');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to delete blog post');
      setDeleting(false);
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
    <div style={{ minHeight: '100vh', background: '#000000', color: 'white', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      
      {/* TOP BAR */}
      <div style={{ 
        background: '#7C3AED',
        borderBottom: '3px solid #A89670',
        padding: '15px 30px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <Link href="/alpha-desk/blog" style={{ textDecoration: 'none' }}>
            <div style={{ fontSize: '28px', fontWeight: '900', letterSpacing: '-2px', color: 'white' }}>
              i<span style={{ color: 'white' }}>NEWS</span>
            </div>
          </Link>
          <div style={{ fontSize: '11px', fontWeight: '800', color: 'white', letterSpacing: '1px' }}>
            EDIT BLOG POST
          </div>
        </div>
      </div>

      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 30px' }}>
        
        {/* Header */}
        <div style={{ marginBottom: '35px' }}>
          <h1 style={{ fontSize: '36px', fontWeight: '900', marginBottom: '10px', letterSpacing: '-1px' }}>
            Edit Blog Post
          </h1>
          <p style={{ color: '#999999', fontSize: '15px', fontWeight: '600' }}>
            Update your article and resubmit for review
          </p>
        </div>

        {/* Alert Messages */}
        {error && (
          <div style={{
            background: 'rgba(220, 38, 38, 0.1)',
            border: '1px solid #7C3AED',
            borderLeft: '4px solid #7C3AED',
            padding: '15px 20px',
            marginBottom: '25px',
            fontSize: '14px',
            fontWeight: '600',
            color: '#7C3AED'
          }}>
            ⚠️ {error}
          </div>
        )}

        {success && (
          <div style={{
            background: 'rgba(132, 204, 22, 0.1)',
            border: '1px solid #C9B896',
            borderLeft: '4px solid #C9B896',
            padding: '15px 20px',
            marginBottom: '25px',
            fontSize: '14px',
            fontWeight: '600',
            color: '#C9B896'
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
                style={{
                  width: '100%',
                  padding: '15px 20px',
                  background: '#0a0a0a',
                  border: '2px solid #333333',
                  color: 'white',
                  fontSize: '16px',
                  fontWeight: '600',
                  outline: 'none'
                }}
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
              </select>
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
                  fontFamily: 'ui-monospace, monospace'
                }}
              />
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: '15px', paddingTop: '20px', borderTop: '1px solid #333333' }}>
              <button
                type="submit"
                disabled={saving || deleting}
                style={{
                  padding: '15px 40px',
                  background: (saving || deleting) ? '#666666' : '#7C3AED',
                  border: 'none',
                  color: 'white',
                  fontSize: '13px',
                  fontWeight: '800',
                  letterSpacing: '0.5px',
                  cursor: (saving || deleting) ? 'not-allowed' : 'pointer',
                  opacity: (saving || deleting) ? 0.6 : 1
                }}
              >
                {saving ? 'SAVING...' : 'UPDATE POST'}
              </button>

              <button
                type="button"
                onClick={handleDelete}
                disabled={saving || deleting}
                style={{
                  padding: '15px 40px',
                  background: (saving || deleting) ? '#333333' : 'transparent',
                  border: '2px solid #7C3AED',
                  color: (saving || deleting) ? '#666666' : '#7C3AED',
                  fontSize: '13px',
                  fontWeight: '800',
                  letterSpacing: '0.5px',
                  cursor: (saving || deleting) ? 'not-allowed' : 'pointer'
                }}
              >
                {deleting ? 'DELETING...' : 'DELETE POST'}
              </button>

              <Link href="/alpha-desk/blog" style={{ textDecoration: 'none' }}>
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
      </div>
    </div>
  );
}
