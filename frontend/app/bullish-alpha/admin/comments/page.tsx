'use client';

import { getApiUrl } from '@/lib/api';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import axios from 'axios';
import { Flag, Trash2, RefreshCw, MessageSquare, AlertTriangle } from 'lucide-react';



interface Comment {
  id: string;
  post_id: string;
  post_title: string;
  author: string;
  content: string;
  created_at: string;
  deleted: string;
  flagged?: string;
  flag_reason?: string;
  flagged_by?: string;
  flagged_at?: string;
}

interface ModerationStats {
  total: number;
  active: number;
  deleted: number;
  flagged: number;
}

export default function AdminCommentsPage() {
  const router = useRouter();
  const [comments, setComments] = useState<Comment[]>([]);
  const [stats, setStats] = useState<ModerationStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'deleted' | 'flagged'>('flagged');
  const [flagDialogOpen, setFlagDialogOpen] = useState(false);
  const [selectedCommentId, setSelectedCommentId] = useState('');
  const [flagReason, setFlagReason] = useState('');

  useEffect(() => {
    // Auth check is now handled by AuthContext via HttpOnly cookies
    // Admin role verification happens on backend endpoints
    fetchStats();
    fetchComments();
  }, [filter]);

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${getApiUrl()}/api/inews/comments/admin/stats`, {
        withCredentials: true
      });

      setStats(response.data.stats);
    } catch (err: any) {
      console.error('Failed to load stats:', err);
    }
  };

  const fetchComments = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${getApiUrl()}/api/inews/comments/admin/all`, {
        params: { filter, limit: 100 },
        withCredentials: true
      });

      setComments(response.data.comments || []);
    } catch (err: any) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        router.push('/news/auth/login');
      } else {
        setError('Failed to load comments');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleFlag = async (commentId: string, reason: string) => {
    try {
      await axios.post(`${getApiUrl()}/api/inews/comments/admin/flag/${commentId}`, 
        { reason },
        { withCredentials: true }
      );
      
      setFlagDialogOpen(false);
      setFlagReason('');
      fetchComments();
      fetchStats();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to flag comment');
    }
  };

  const handleUnflag = async (commentId: string) => {
    try {
      await axios.post(`${getApiUrl()}/api/inews/comments/admin/unflag/${commentId}`, {}, {
        withCredentials: true
      });
      
      fetchComments();
      fetchStats();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to unflag comment');
    }
  };

  const handleDelete = async (commentId: string) => {
    if (!confirm('Are you sure you want to delete this comment?')) {
      return;
    }

    try {
      await axios.delete(`${getApiUrl()}/api/inews/comments/comment/${commentId}`, {
        withCredentials: true
      });
      
      fetchComments();
      fetchStats();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to delete comment');
    }
  };

  const handleRestore = async (commentId: string) => {
    try {
      await axios.post(`${getApiUrl()}/api/inews/comments/admin/restore/${commentId}`, {}, {
        withCredentials: true
      });
      
      fetchComments();
      fetchStats();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to restore comment');
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      {/* Header */}
      <div className="border-b border-red-600 bg-gradient-to-r from-black via-red-950/20 to-black">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-white flex items-center gap-3">
                  <MessageSquare className="text-red-500" size={32} />
                  Comment Moderation
                </h1>
                <p className="text-gray-400 mt-1">Manage user comments and discussions</p>
              </div>
              <Link
                href="/bullish-alpha/admin"
                className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded text-sm transition-all"
              >
                Back to Admin
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-gradient-to-br from-white/5 to-white/[0.02] border border-white/10 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Total Comments</p>
                  <p className="text-2xl font-bold text-white mt-1">{stats.total}</p>
                </div>
                <MessageSquare className="text-gray-500" size={24} />
              </div>
            </div>

            <div className="bg-gradient-to-br from-lime-500/10 to-lime-500/5 border border-lime-500/20 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Active</p>
                  <p className="text-2xl font-bold text-lime-400 mt-1">{stats.active}</p>
                </div>
                <MessageSquare className="text-lime-500" size={24} />
              </div>
            </div>

            <div className="bg-gradient-to-br from-red-500/10 to-red-500/5 border border-red-500/20 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Flagged</p>
                  <p className="text-2xl font-bold text-red-400 mt-1">{stats.flagged}</p>
                </div>
                <AlertTriangle className="text-red-500" size={24} />
              </div>
            </div>

            <div className="bg-gradient-to-br from-gray-500/10 to-gray-500/5 border border-gray-500/20 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Deleted</p>
                  <p className="text-2xl font-bold text-gray-400 mt-1">{stats.deleted}</p>
                </div>
                <Trash2 className="text-gray-500" size={24} />
              </div>
            </div>
          </div>
        )}

        {/* Filter Tabs */}
        <div className="flex gap-2 mb-6 border-b border-white/10 pb-4">
          {(['all', 'active', 'flagged', 'deleted'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-4 py-2 rounded-t text-sm font-medium transition-all ${
                filter === tab
                  ? 'bg-red-600 text-white'
                  : 'bg-white/5 text-gray-400 hover:bg-white/10'
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {/* Comments Table */}
        {loading ? (
          <div className="text-center py-12 text-gray-400">
            Loading comments...
          </div>
        ) : error ? (
          <div className="text-center py-12 text-red-400">{error}</div>
        ) : comments.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            No comments found for this filter.
          </div>
        ) : (
          <div className="space-y-4">
            {comments.map((comment) => (
              <div
                key={comment.id}
                className={`bg-gradient-to-r from-white/5 to-white/[0.02] border rounded-lg p-6 ${
                  comment.flagged === 'true'
                    ? 'border-red-500/50'
                    : comment.deleted === 'true'
                    ? 'border-gray-500/50'
                    : 'border-white/10'
                }`}
              >
                {/* Comment Header */}
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="text-white font-medium">{comment.author}</span>
                      <span className="text-gray-500">•</span>
                      <span className="text-gray-500 text-sm">{formatDate(comment.created_at)}</span>
                      
                      {comment.deleted === 'true' && (
                        <span className="px-2 py-1 bg-gray-500/20 text-gray-400 text-xs rounded">
                          DELETED
                        </span>
                      )}
                      
                      {comment.flagged === 'true' && (
                        <span className="px-2 py-1 bg-red-500/20 text-red-400 text-xs rounded flex items-center gap-1">
                          <AlertTriangle size={12} />
                          FLAGGED
                        </span>
                      )}
                    </div>
                    
                    <Link
                      href={`/bullish-alpha/blog/view/${comment.post_id}`}
                      className="text-lime-400 hover:text-lime-300 text-sm"
                      target="_blank"
                    >
                      {comment.post_title || 'View Post'}
                    </Link>
                  </div>
                </div>

                {/* Comment Content */}
                <p className="text-gray-300 mb-4 leading-relaxed">{comment.content}</p>

                {/* Flag Reason */}
                {comment.flagged === 'true' && comment.flag_reason && (
                  <div className="bg-red-500/10 border border-red-500/20 rounded p-3 mb-4">
                    <p className="text-red-300 text-sm">
                      <strong>Flag Reason:</strong> {comment.flag_reason}
                    </p>
                    <p className="text-red-400/60 text-xs mt-1">
                      Flagged by {comment.flagged_by} on {comment.flagged_at ? formatDate(comment.flagged_at) : 'Unknown'}
                    </p>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex gap-2 flex-wrap">
                  {comment.flagged !== 'true' && comment.deleted !== 'true' && (
                    <button
                      onClick={() => {
                        setSelectedCommentId(comment.id);
                        setFlagDialogOpen(true);
                      }}
                      className="px-3 py-1.5 bg-yellow-500/20 hover:bg-yellow-500/30 text-yellow-400 border border-yellow-500/30 rounded text-sm transition-all flex items-center gap-2"
                    >
                      <Flag size={14} />
                      Flag
                    </button>
                  )}

                  {comment.flagged === 'true' && (
                    <button
                      onClick={() => handleUnflag(comment.id)}
                      className="px-3 py-1.5 bg-lime-500/20 hover:bg-lime-500/30 text-lime-400 border border-lime-500/30 rounded text-sm transition-all flex items-center gap-2"
                    >
                      <Flag size={14} />
                      Unflag
                    </button>
                  )}

                  {comment.deleted !== 'true' && (
                    <button
                      onClick={() => handleDelete(comment.id)}
                      className="px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/30 rounded text-sm transition-all flex items-center gap-2"
                    >
                      <Trash2 size={14} />
                      Delete
                    </button>
                  )}

                  {comment.deleted === 'true' && (
                    <button
                      onClick={() => handleRestore(comment.id)}
                      className="px-3 py-1.5 bg-lime-500/20 hover:bg-lime-500/30 text-lime-400 border border-lime-500/30 rounded text-sm transition-all flex items-center gap-2"
                    >
                      <RefreshCw size={14} />
                      Restore
                    </button>
                  )}

                  <Link
                    href={`/bullish-alpha/blog/view/${comment.post_id}`}
                    target="_blank"
                    className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-gray-400 border border-white/10 rounded text-sm transition-all"
                  >
                    View Post
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Flag Dialog */}
      {flagDialogOpen && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-[#1a1a1a] border border-red-500/30 rounded-lg p-6 max-w-md w-full">
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <AlertTriangle className="text-red-500" size={24} />
              Flag Comment
            </h3>
            
            <textarea
              value={flagReason}
              onChange={(e) => setFlagReason(e.target.value)}
              placeholder="Enter reason for flagging (required)"
              className="w-full h-32 bg-black/50 border border-white/10 rounded px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-red-500 resize-none"
            />

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  if (flagReason.trim()) {
                    handleFlag(selectedCommentId, flagReason);
                  } else {
                    alert('Please provide a reason for flagging');
                  }
                }}
                className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded font-medium transition-all"
              >
                Flag Comment
              </button>
              <button
                onClick={() => {
                  setFlagDialogOpen(false);
                  setFlagReason('');
                }}
                className="flex-1 px-4 py-2 bg-white/5 hover:bg-white/10 text-gray-400 border border-white/10 rounded transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
