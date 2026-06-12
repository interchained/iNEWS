'use client';

import { getApiUrl } from '@/lib/api';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import axios from 'axios';



interface BlogPost {
  id: string;
  title: string;
  subtitle: string;
  slug: string;
  content: string;
  category: string;
  status: string;
  is_published: boolean;
  author_username: string;
  created_at: string;
  updated_at: string;
}

export default function AdminEditBlogPage() {
  const router = useRouter();
  const params = useParams();
  const postId = params.slug as string;

  const [post, setPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [slug, setSlug] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('Platform Updates');
  const [isPublished, setIsPublished] = useState(false);

  useEffect(() => {
    fetchPost();
  }, [postId]);

  const fetchPost = async () => {
    try {
      const response = await axios.get(`${getApiUrl()}/api/inews/blog/post/${postId}`, {
        withCredentials: true
      });

      const postData = response.data;
      setPost(postData);
      setTitle(postData.title || '');
      setSubtitle(postData.subtitle || '');
      setSlug(postData.slug || '');
      setContent(postData.content || '');
      setCategory(postData.category || 'Platform Updates');
      setIsPublished(postData.is_published || false);
    } catch (err: any) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        router.push('/news/auth/login');
      } else if (err.response?.status === 404) {
        setError('Blog post not found');
      } else {
        setError('Failed to load blog post');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!title.trim() || !content.trim()) {
      alert('Title and content are required');
      return;
    }

    setSaving(true);
    try {
      await axios.put(
        `${getApiUrl()}/api/inews/blog/post/${postId}`,
        {
          title: title.trim(),
          subtitle: subtitle.trim(),
          slug: slug.trim() || undefined,
          content: content.trim(),
          category,
          is_published: isPublished
        },
        { withCredentials: true }
      );

      alert('Blog post updated successfully!');
      router.push('/news/admin/blog');
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to update blog post');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this blog post? This action cannot be undone.')) {
      return;
    }

    try {
      await axios.delete(`${getApiUrl()}/api/inews/blog/post/${postId}`, {
        withCredentials: true
      });

      alert('Blog post deleted successfully!');
      router.push('/news/admin/blog');
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to delete post');
    }
  };

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
        padding: '40px 20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <div style={{ color: '#84cc16', fontSize: '18px' }}>Loading post...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
        padding: '40px 20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
        gap: '20px'
      }}>
        <div style={{ color: '#ef4444', fontSize: '18px' }}>{error}</div>
        <button
          onClick={() => router.push('/news/admin/blog')}
          style={{
            background: '#84cc16',
            color: '#000',
            border: 'none',
            padding: '12px 30px',
            fontSize: '15px',
            fontWeight: '700',
            borderRadius: '8px',
            cursor: 'pointer'
          }}
        >
          ← Back to Admin
        </button>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
      padding: '40px 20px'
    }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '30px',
          flexWrap: 'wrap',
          gap: '20px'
        }}>
          <h1 style={{
            fontSize: '32px',
            fontWeight: '900',
            color: '#ffffff',
            margin: 0
          }}>
            ✏️ Edit Blog Post
          </h1>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              onClick={() => router.push('/news/admin/blog')}
              style={{
                background: 'rgba(255, 255, 255, 0.1)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                color: '#fff',
                padding: '10px 20px',
                fontSize: '14px',
                fontWeight: '600',
                borderRadius: '8px',
                cursor: 'pointer'
              }}
            >
              ← Cancel
            </button>

            <button
              onClick={handleDelete}
              style={{
                background: '#dc2626',
                border: 'none',
                color: '#fff',
                padding: '10px 20px',
                fontSize: '14px',
                fontWeight: '700',
                borderRadius: '8px',
                cursor: 'pointer'
              }}
            >
              🗑️ Delete
            </button>

            <button
              onClick={handleSave}
              disabled={saving}
              style={{
                background: '#84cc16',
                border: 'none',
                color: '#000',
                padding: '10px 30px',
                fontSize: '14px',
                fontWeight: '700',
                borderRadius: '8px',
                cursor: saving ? 'not-allowed' : 'pointer',
                opacity: saving ? 0.6 : 1
              }}
            >
              {saving ? '💾 Saving...' : '💾 Save Changes'}
            </button>
          </div>
        </div>

        {/* Edit Form */}
        <div style={{
          background: 'rgba(255, 255, 255, 0.05)',
          border: '1px solid rgba(132, 204, 22, 0.2)',
          borderRadius: '16px',
          padding: '30px',
          backdropFilter: 'blur(10px)'
        }}>
          {/* Title */}
          <div style={{ marginBottom: '25px' }}>
            <label style={{
              display: 'block',
              color: '#84cc16',
              fontSize: '13px',
              fontWeight: '700',
              marginBottom: '8px',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>
              Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter blog post title..."
              style={{
                width: '100%',
                background: 'rgba(0, 0, 0, 0.3)',
                border: '1px solid rgba(132, 204, 22, 0.3)',
                borderRadius: '8px',
                padding: '12px 16px',
                color: '#fff',
                fontSize: '16px',
                outline: 'none'
              }}
            />
          </div>

          {/* Subtitle */}
          <div style={{ marginBottom: '25px' }}>
            <label style={{
              display: 'block',
              color: '#84cc16',
              fontSize: '13px',
              fontWeight: '700',
              marginBottom: '8px',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>
              Subtitle
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Optional subtitle..."
              style={{
                width: '100%',
                background: 'rgba(0, 0, 0, 0.3)',
                border: '1px solid rgba(132, 204, 22, 0.3)',
                borderRadius: '8px',
                padding: '12px 16px',
                color: '#fff',
                fontSize: '16px',
                outline: 'none'
              }}
            />
          </div>

          {/* Slug */}
          <div style={{ marginBottom: '25px' }}>
            <label style={{
              display: 'block',
              color: '#84cc16',
              fontSize: '13px',
              fontWeight: '700',
              marginBottom: '8px',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>
              URL Slug (auto-generated if empty)
            </label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="url-friendly-slug"
              style={{
                width: '100%',
                background: 'rgba(0, 0, 0, 0.3)',
                border: '1px solid rgba(132, 204, 22, 0.3)',
                borderRadius: '8px',
                padding: '12px 16px',
                color: '#fff',
                fontSize: '16px',
                outline: 'none',
                fontFamily: 'monospace'
              }}
            />
          </div>

          {/* Category */}
          <div style={{ marginBottom: '25px' }}>
            <label style={{
              display: 'block',
              color: '#84cc16',
              fontSize: '13px',
              fontWeight: '700',
              marginBottom: '8px',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              style={{
                width: '100%',
                background: 'rgba(0, 0, 0, 0.3)',
                border: '1px solid rgba(132, 204, 22, 0.3)',
                borderRadius: '8px',
                padding: '12px 16px',
                color: '#fff',
                fontSize: '16px',
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              <option value="Platform Updates">Platform Updates</option>
              <option value="Technical Deep Dive">Technical Deep Dive</option>
              <option value="Community Spotlight">Community Spotlight</option>
              <option value="Announcements">Announcements</option>
              <option value="Tutorials">Tutorials</option>
              <option value="Market Analysis">Market Analysis</option>
            </select>
          </div>

          {/* Content */}
          <div style={{ marginBottom: '25px' }}>
            <label style={{
              display: 'block',
              color: '#84cc16',
              fontSize: '13px',
              fontWeight: '700',
              marginBottom: '8px',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>
              Content (Markdown) *
            </label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your content in Markdown format..."
              style={{
                width: '100%',
                minHeight: '400px',
                background: 'rgba(0, 0, 0, 0.3)',
                border: '1px solid rgba(132, 204, 22, 0.3)',
                borderRadius: '8px',
                padding: '16px',
                color: '#fff',
                fontSize: '15px',
                outline: 'none',
                fontFamily: 'monospace',
                lineHeight: '1.6',
                resize: 'vertical'
              }}
            />
          </div>

          {/* Published Toggle */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '16px',
            background: 'rgba(132, 204, 22, 0.1)',
            border: '1px solid rgba(132, 204, 22, 0.3)',
            borderRadius: '8px'
          }}>
            <input
              type="checkbox"
              id="published"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              style={{
                width: '20px',
                height: '20px',
                cursor: 'pointer'
              }}
            />
            <label
              htmlFor="published"
              style={{
                color: '#84cc16',
                fontSize: '14px',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              ✅ Published (visible to public)
            </label>
          </div>
        </div>

        {/* Post Info */}
        {post && (
          <div style={{
            marginTop: '20px',
            padding: '15px',
            background: 'rgba(255, 255, 255, 0.03)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '8px',
            color: '#94a3b8',
            fontSize: '13px'
          }}>
            <div><strong>Post ID:</strong> {post.id}</div>
            <div><strong>Author:</strong> {post.author_username}</div>
            <div><strong>Created:</strong> {new Date(post.created_at).toLocaleString()}</div>
            <div><strong>Updated:</strong> {new Date(post.updated_at).toLocaleString()}</div>
          </div>
        )}
      </div>
    </div>
  );
}
