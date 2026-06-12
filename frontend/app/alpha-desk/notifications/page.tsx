'use client';

import { getApiUrl } from '@/lib/api';

import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, Heart, MessageCircle, DollarSign, TrendingUp, UserPlus, AtSign, Check, CheckCheck, Trash2, Loader2, Reply, X, Zap, ArrowRight } from 'lucide-react';



interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  actor_username: string | null;
  actor_display_name: string | null;
  actor_avatar: string | null;
  post_id: string | null;
  post_slug: string | null;
  amount: number | null;
  metadata: Record<string, any>;
  read: boolean;
  created_at: string;
}

interface GroupedNotification {
  key: string;
  type: string;
  post_id: string | null;
  post_slug: string | null;
  post_title: string | null;
  actors: Array<{
    username: string;
    display_name: string;
    avatar: string | null;
  }>;
  count: number;
  total_amount: number | null;
  read: boolean;
  latest_timestamp: string;
  notifications: Notification[];
}

export default function NotificationsPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [markingRead, setMarkingRead] = useState<string | null>(null);
  const [hoveredGroup, setHoveredGroup] = useState<string | null>(null);

  // Check auth with cookie-based authentication
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch(`${getApiUrl()}/api/inews/auth/me`, {
          credentials: 'include'
        });
        if (response.ok) {
          const data = await response.json();
          setUser(data.user || data);
          setAuthLoading(false);
        } else {
          router.push('/news/auth/login');
        }
      } catch (error) {
        console.error('Auth check failed:', error);
        router.push('/news/auth/login');
      }
    };

    checkAuth();
  }, [router]);

  const fetchNotifications = async () => {
    try {
      const response = await fetch(`${getApiUrl()}/api/inews/notifications/list`, {
        credentials: 'include'
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setNotifications(data.notifications);
          setUnreadCount(data.unread_count);
        }
      } else if (response.status === 401) {
        router.push('/news/auth/login');
      }
    } catch (err: any) {
      console.error('Failed to fetch notifications:', err);
      setError('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && !authLoading) {
      fetchNotifications();
    }
  }, [user, authLoading]);

  // Intelligent grouping algorithm - groups reactions on same post within 24h window
  const groupedNotifications = useMemo(() => {
    const groups = new Map<string, GroupedNotification>();
    const oneDay = 24 * 60 * 60 * 1000;

    notifications.forEach(notif => {
      // Group reactions (like, dislike, comment) by post
      const isGroupable = ['like', 'dislike', 'comment'].includes(notif.type) && notif.post_id;
      
      if (isGroupable) {
        const groupKey = `${notif.type}_${notif.post_id}`;
        
        const existing = groups.get(groupKey);
        if (existing) {
          // Check if within time window (24h from latest)
          const timeDiff = new Date(existing.latest_timestamp).getTime() - new Date(notif.created_at).getTime();
          
          if (Math.abs(timeDiff) < oneDay) {
            // Add to existing group
            existing.notifications.push(notif);
            existing.count++;
            if (!notif.read) existing.read = false;
            
            // Add actor if not already in list (max 3 shown)
            if (notif.actor_username && existing.actors.length < 3) {
              const alreadyExists = existing.actors.some(a => a.username === notif.actor_username);
              if (!alreadyExists) {
                existing.actors.push({
                  username: notif.actor_username,
                  display_name: notif.actor_display_name || notif.actor_username,
                  avatar: notif.actor_avatar
                });
              }
            }
            
            // Update latest timestamp if newer
            if (new Date(notif.created_at) > new Date(existing.latest_timestamp)) {
              existing.latest_timestamp = notif.created_at;
            }
            return;
          }
        }
        
        // Create new group
        groups.set(groupKey, {
          key: groupKey,
          type: notif.type,
          post_id: notif.post_id,
          post_slug: notif.post_slug,
          post_title: notif.metadata?.post_title || null,
          actors: notif.actor_username ? [{
            username: notif.actor_username,
            display_name: notif.actor_display_name || notif.actor_username,
            avatar: notif.actor_avatar
          }] : [],
          count: 1,
          total_amount: notif.amount,
          read: notif.read,
          latest_timestamp: notif.created_at,
          notifications: [notif]
        });
      } else {
        // Non-groupable (tips, follows, mentions) - create individual groups
        const groupKey = `individual_${notif.id}`;
        groups.set(groupKey, {
          key: groupKey,
          type: notif.type,
          post_id: notif.post_id,
          post_slug: notif.post_slug,
          post_title: notif.metadata?.post_title || null,
          actors: notif.actor_username ? [{
            username: notif.actor_username,
            display_name: notif.actor_display_name || notif.actor_username,
            avatar: notif.actor_avatar
          }] : [],
          count: 1,
          total_amount: notif.amount,
          read: notif.read,
          latest_timestamp: notif.created_at,
          notifications: [notif]
        });
      }
    });

    // Sort by latest timestamp
    return Array.from(groups.values()).sort((a, b) => 
      new Date(b.latest_timestamp).getTime() - new Date(a.latest_timestamp).getTime()
    );
  }, [notifications]);

  const markAsRead = async (notificationIds: string[]) => {
    try {
      for (const id of notificationIds) {
        await fetch(`${getApiUrl()}/api/inews/notifications/mark-read`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ notification_id: id })
        });
      }
      
      setNotifications(prev =>
        prev.map(n => notificationIds.includes(n.id) ? { ...n, read: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - notificationIds.filter(id => 
        notifications.find(n => n.id === id && !n.read)
      ).length));
    } catch (err) {
      console.error('Failed to mark as read:', err);
    }
  };

  const markAllAsRead = async () => {
    try {
      await fetch(`${getApiUrl()}/api/inews/notifications/mark-all-read`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
      
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Failed to mark all as read:', err);
    }
  };

  const deleteGroup = async (group: GroupedNotification) => {
    try {
      for (const notif of group.notifications) {
        await fetch(`${getApiUrl()}/api/inews/notifications/delete/${notif.id}`, {
          method: 'DELETE',
          credentials: 'include'
        });
      }
      
      const ids = group.notifications.map(n => n.id);
      setNotifications(prev => prev.filter(n => !ids.includes(n.id)));
      
      const unreadInGroup = group.notifications.filter(n => !n.read).length;
      setUnreadCount(prev => Math.max(0, prev - unreadInGroup));
    } catch (err) {
      console.error('Failed to delete notifications:', err);
    }
  };

  const getGroupIcon = (type: string) => {
    const iconClass = "w-4 h-4";
    switch (type) {
      case 'like':
        return <Heart className={iconClass} fill="#FFD700" color="#FFD700" />;
      case 'dislike':
        return <Heart className={iconClass} fill="#ef4444" color="#ef4444" />;
      case 'comment':
        return <MessageCircle className={iconClass} color="#FFD700" />;
      case 'tip':
        return <DollarSign className={iconClass} color="#FFD700" />;
      case 'earning':
        return <TrendingUp className={iconClass} color="#FFD700" />;
      case 'follow':
        return <UserPlus className={iconClass} color="#FFD700" />;
      case 'mention':
        return <AtSign className={iconClass} color="#FFD700" />;
      default:
        return <Bell className={iconClass} color="#FFD700" />;
    }
  };

  const getGroupMessage = (group: GroupedNotification) => {
    const { type, count, actors, post_title } = group;
    const actorNames = actors.slice(0, 3).map(a => a.display_name);
    
    let message = '';
    if (count === 1 && actorNames.length === 1) {
      message = actorNames[0];
    } else if (count === 2 && actorNames.length === 2) {
      message = `${actorNames[0]} and ${actorNames[1]}`;
    } else if (count > 1) {
      const others = count - 1;
      message = `${actorNames[0]} and ${others} ${others === 1 ? 'other' : 'others'}`;
    }

    const action = type === 'like' ? 'liked' : 
                   type === 'dislike' ? 'disliked' :
                   type === 'comment' ? 'commented on' : 
                   type === 'tip' ? 'tipped you on' :
                   type === 'follow' ? 'followed you' :
                   type === 'mention' ? 'mentioned you in' : 'interacted with';

    if (type === 'follow') {
      return message;
    }

    const postText = post_title || 'your post';
    return `${message} ${action} ${postText}`;
  };

  const handleGroupClick = (group: GroupedNotification) => {
    if (!group.read) {
      markAsRead(group.notifications.map(n => n.id));
    }

    if (group.post_slug) {
      router.push(`/news/post/${group.post_slug}`);
    }
  };

  const formatTimeAgo = (timestamp: string) => {
    const now = new Date();
    const date = new Date(timestamp);
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (seconds < 60) return 'just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)}d`;
    return date.toLocaleDateString();
  };

  if (authLoading || loading) {
    return (
      <div 
        style={{
          minHeight: '100vh',
          background: 'linear-gradient(180deg, #000000 0%, #0a0a0a 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <div
            style={{
              width: '60px',
              height: '60px',
              margin: '0 auto 20px',
              border: '3px solid transparent',
              borderTop: '3px solid #FFD700',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite'
            }}
          />
          <p style={{ color: '#FFD700', fontSize: '14px', fontWeight: '500' }}>
            Loading notifications...
          </p>
        </div>
        <style jsx>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(180deg, #000000 0%, #0a0a0a 100%)',
        paddingBottom: '80px'
      }}
    >
      {/* EPIC Header with gradient border */}
      <div
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 40,
          background: 'linear-gradient(135deg, rgba(0,0,0,0.95) 0%, rgba(10,10,10,0.95) 100%)',
          borderBottom: '1px solid rgba(132, 204, 22, 0.2)',
          boxShadow: '0 4px 30px rgba(132, 204, 22, 0.1)',
          backdropFilter: 'blur(20px)',
        }}
      >
        <div style={{ maxWidth: '680px', margin: '0 auto', padding: '16px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <button
                onClick={() => router.back()}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#9ca3af',
                  fontSize: '24px',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  padding: '4px 8px'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = '#FFD700';
                  e.currentTarget.style.transform = 'translateX(-4px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = '#9ca3af';
                  e.currentTarget.style.transform = 'translateX(0)';
                }}
              >
                ←
              </button>
              <h1 
                style={{ 
                  fontSize: '24px', 
                  fontWeight: '700', 
                  color: 'white',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  margin: 0
                }}
              >
                <div
                  style={{
                    background: 'linear-gradient(135deg, #FFD700 0%, #65a30d 100%)',
                    padding: '8px',
                    borderRadius: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 4px 20px rgba(132, 204, 22, 0.3)'
                  }}
                >
                  <Bell style={{ width: '20px', height: '20px', color: 'black' }} />
                </div>
                Activity
              </h1>
              {unreadCount > 0 && (
                <div
                  style={{
                    background: 'linear-gradient(135deg, #FFD700 0%, #65a30d 100%)',
                    boxShadow: '0 0 20px rgba(132, 204, 22, 0.6), 0 0 40px rgba(132, 204, 22, 0.3)',
                    padding: '4px 12px',
                    borderRadius: '999px',
                    fontSize: '12px',
                    fontWeight: '700',
                    color: 'black',
                    animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite'
                  }}
                >
                  {unreadCount}
                </div>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                style={{
                  background: 'transparent',
                  border: '1px solid rgba(132, 204, 22, 0.3)',
                  color: '#FFD700',
                  padding: '8px 16px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  transition: 'all 0.3s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'rgba(132, 204, 22, 0.1)';
                  e.currentTarget.style.borderColor = '#FFD700';
                  e.currentTarget.style.transform = 'scale(1.05)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent';
                  e.currentTarget.style.borderColor = 'rgba(132, 204, 22, 0.3)';
                  e.currentTarget.style.transform = 'scale(1)';
                }}
              >
                <CheckCheck style={{ width: '16px', height: '16px' }} />
                Clear all
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Notifications Timeline */}
      <div style={{ maxWidth: '680px', margin: '0 auto', padding: '24px 20px' }}>
        {error && (
          <div
            style={{
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.5)',
              borderRadius: '12px',
              padding: '16px',
              marginBottom: '16px'
            }}
          >
            <p style={{ color: '#f87171', textAlign: 'center', margin: 0 }}>{error}</p>
          </div>
        )}

        {groupedNotifications.length === 0 ? (
          <div style={{ textAlign: 'center', paddingTop: '80px', paddingBottom: '80px' }}>
            <div
              style={{
                width: '80px',
                height: '80px',
                margin: '0 auto 20px',
                background: 'linear-gradient(135deg, rgba(132, 204, 22, 0.1) 0%, rgba(132, 204, 22, 0.05) 100%)',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <Bell style={{ width: '40px', height: '40px', color: '#4b5563' }} />
            </div>
            <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#6b7280', marginBottom: '8px' }}>
              No activity yet
            </h2>
            <p style={{ fontSize: '14px', color: '#4b5563', margin: 0 }}>
              When people interact with your content, you'll see it here
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {groupedNotifications.map((group) => (
              <div
                key={group.key}
                onClick={() => handleGroupClick(group)}
                onMouseEnter={() => setHoveredGroup(group.key)}
                onMouseLeave={() => setHoveredGroup(null)}
                style={{
                  position: 'relative',
                  background: group.read
                    ? 'rgba(17, 17, 17, 0.6)'
                    : 'linear-gradient(135deg, rgba(132, 204, 22, 0.08) 0%, rgba(0, 0, 0, 0.6) 100%)',
                  borderRadius: '16px',
                  border: group.read
                    ? '1px solid rgba(132, 204, 22, 0.08)'
                    : '1px solid rgba(132, 204, 22, 0.25)',
                  backdropFilter: 'blur(10px)',
                  padding: '16px',
                  cursor: 'pointer',
                  transition: 'all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)',
                  transform: hoveredGroup === group.key ? 'translateY(-4px) scale(1.01)' : 'translateY(0) scale(1)',
                  boxShadow: hoveredGroup === group.key 
                    ? '0 20px 40px rgba(132, 204, 22, 0.15), 0 0 0 1px rgba(132, 204, 22, 0.3)'
                    : '0 2px 8px rgba(0, 0, 0, 0.3)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                  {/* Avatar Cluster */}
                  <div style={{ position: 'relative', flexShrink: 0, width: '48px', height: '48px' }}>
                    {group.actors.length === 1 ? (
                      group.actors[0].avatar ? (
                        <img
                          src={group.actors[0].avatar}
                          alt={group.actors[0].display_name}
                          style={{
                            width: '48px',
                            height: '48px',
                            borderRadius: '50%',
                            border: '2px solid rgba(132, 204, 22, 0.5)',
                            objectFit: 'cover'
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            width: '48px',
                            height: '48px',
                            borderRadius: '50%',
                            background: 'linear-gradient(135deg, #FFD700 0%, #65a30d 100%)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxShadow: '0 4px 12px rgba(132, 204, 22, 0.3)'
                          }}
                        >
                          {getGroupIcon(group.type)}
                        </div>
                      )
                    ) : (
                      // Avatar stack for multiple actors
                      <div style={{ position: 'relative', width: '48px', height: '48px' }}>
                        {group.actors.slice(0, 3).map((actor, index) => (
                          <div
                            key={actor.username}
                            style={{
                              position: 'absolute',
                              left: `${index * 12}px`,
                              top: 0,
                              width: '32px',
                              height: '32px',
                              borderRadius: '50%',
                              border: '2px solid #000',
                              background: actor.avatar 
                                ? `url(${actor.avatar}) center/cover`
                                : 'linear-gradient(135deg, #FFD700 0%, #65a30d 100%)',
                              zIndex: 3 - index,
                              transition: 'transform 0.3s ease',
                              transform: hoveredGroup === group.key ? `translateX(${index * 4}px) scale(1.1)` : 'translateX(0) scale(1)'
                            }}
                          />
                        ))}
                        {group.count > 3 && (
                          <div
                            style={{
                              position: 'absolute',
                              right: 0,
                              bottom: 0,
                              width: '20px',
                              height: '20px',
                              borderRadius: '50%',
                              background: 'linear-gradient(135deg, #FFD700 0%, #65a30d 100%)',
                              border: '2px solid #000',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '10px',
                              fontWeight: '700',
                              color: 'black'
                            }}
                          >
                            +{group.count - 3}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ marginBottom: '4px' }}>
                      <span style={{ color: 'white', fontSize: '15px', fontWeight: '600', lineHeight: '1.4' }}>
                        {getGroupMessage(group)}
                      </span>
                    </div>
                    
                    {group.total_amount && (
                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          background: 'linear-gradient(135deg, rgba(132, 204, 22, 0.2) 0%, rgba(132, 204, 22, 0.1) 100%)',
                          padding: '4px 10px',
                          borderRadius: '8px',
                          marginTop: '6px'
                        }}
                      >
                        <Zap style={{ width: '14px', height: '14px', color: '#FFD700' }} />
                        <span style={{ color: '#FFD700', fontSize: '13px', fontWeight: '700' }}>
                          +${group.total_amount.toFixed(2)} USDx
                        </span>
                      </div>
                    )}
                    
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '8px' }}>
                      <span style={{ color: '#6b7280', fontSize: '12px', fontWeight: '500' }}>
                        {formatTimeAgo(group.latest_timestamp)}
                      </span>
                      {group.post_slug && (
                        <>
                          <span style={{ color: '#374151' }}>•</span>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                              color: '#FFD700',
                              fontSize: '12px',
                              fontWeight: '600',
                              opacity: hoveredGroup === group.key ? 1 : 0.7,
                              transition: 'opacity 0.3s ease'
                            }}
                          >
                            View post
                            <ArrowRight style={{ width: '12px', height: '12px' }} />
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      opacity: hoveredGroup === group.key ? 1 : 0,
                      transition: 'opacity 0.3s ease'
                    }}
                  >
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteGroup(group);
                      }}
                      style={{
                        background: 'rgba(239, 68, 68, 0.1)',
                        border: '1px solid rgba(239, 68, 68, 0.3)',
                        padding: '8px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'all 0.3s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'rgba(239, 68, 68, 0.2)';
                        e.currentTarget.style.transform = 'scale(1.1)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)';
                        e.currentTarget.style.transform = 'scale(1)';
                      }}
                      title="Delete"
                    >
                      <X style={{ width: '14px', height: '14px', color: '#f87171' }} />
                    </button>
                  </div>

                  {/* Unread Pulse Indicator */}
                  {!group.read && (
                    <div
                      style={{
                        position: 'absolute',
                        right: '16px',
                        top: '16px',
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, #FFD700 0%, #65a30d 100%)',
                        boxShadow: '0 0 0 0 rgba(132, 204, 22, 1)',
                        animation: 'ping 2s cubic-bezier(0, 0, 0.2, 1) infinite'
                      }}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <style jsx>{`
        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.7;
          }
        }
        
        @keyframes ping {
          75%, 100% {
            transform: scale(2);
            opacity: 0;
          }
        }
      `}</style>
    </div>
  );
}
