'use client';

import { apiUrl } from '../../lib/api';
import { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import gsap from 'gsap';

interface Message {
  id: string;
  username: string;
  message: string;
  role: string;
  subscription_tier?: string;
  timestamp: number;
}

interface TrollboxProps {
  token: string;
  currentUser: string;
  userRole: string;
}

const EMOJI_CATEGORIES = {
  people: {
    name: 'Smileys & People',
    icon: '😀',
    emojis: ['😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂', '🙂', '🙃', '😉', '😊', '😇', '🥰', '😍', '🤩', '😘', '😗', '😚', '😙', '🥲', '😋', '😛', '😜', '🤪', '😝', '🤑', '🤗', '🤭', '🤫', '🤔', '🤐', '🤨', '😐', '😑', '😶', '😏', '😒', '🙄', '😬', '🤥', '😌', '😔', '😪', '🤤', '😴', '😷', '🤒', '🤕', '🤢', '🤮', '🤧', '🥵', '🥶', '🥴', '😵', '🤯', '🤠', '🥳', '😎', '🤓', '🧐', '😕', '😟', '🙁', '☹️', '😮', '😯', '😲', '😳', '🥺', '😦', '😧', '😨', '😰', '😥', '😢', '😭', '😱', '😖', '😣', '😞', '😓', '😩', '😫', '🥱', '😤', '😡', '😠', '🤬', '👍', '👎', '👋', '🤚', '🖐️', '✋', '🖖', '👌', '🤏', '✌️', '🤞', '🤟', '🤘', '🤙', '👈', '👉', '👆', '🖕', '👇', '☝️', '👏', '🙌', '👐', '🤲', '🤝', '🙏']
  },
  activities: {
    name: 'Activities',
    icon: '⚽',
    emojis: ['⚽', '🏀', '🏈', '⚾', '🥎', '🎾', '🏐', '🏉', '🥏', '🎱', '🪀', '🏓', '🏸', '🏒', '🏑', '🥍', '🏏', '🥅', '⛳', '🪁', '🏹', '🎣', '🤿', '🥊', '🥋', '🎽', '🛹', '🛼', '🛷', '⛸️', '🥌', '🎿', '⛷️', '🏂', '🪂', '🏋️', '🤼', '🤸', '🤺', '⛹️', '🤾', '🏌️', '🏇', '🧘', '🏊', '🚴', '🚵', '🎯', '🎲', '🎰', '🎮', '🕹️', '🎳', '🎪', '🎭', '🎨', '🎬', '🎤', '🎧', '🎼', '🎹', '🥁', '🎷', '🎺', '🎸', '🪕', '🎻']
  },
  food: {
    name: 'Food & Drink',
    icon: '🍕',
    emojis: ['🍇', '🍈', '🍉', '🍊', '🍋', '🍌', '🍍', '🥭', '🍎', '🍏', '🍐', '🍑', '🍒', '🍓', '🥝', '🍅', '🥥', '🥑', '🍆', '🥔', '🥕', '🌽', '🌶️', '🥒', '🥬', '🥦', '🧄', '🧅', '🍄', '🥜', '🌰', '🍞', '🥐', '🥖', '🥨', '🥯', '🥞', '🧇', '🧀', '🍖', '🍗', '🥩', '🥓', '🍔', '🍟', '🍕', '🌭', '🥪', '🌮', '🌯', '🥙', '🧆', '🥚', '🍳', '🥘', '🍲', '🥣', '🥗', '🍿', '🧈', '🧂', '🥫', '🍱', '🍘', '🍙', '🍚', '🍛', '🍜', '🍝', '🍠', '🍢', '🍣', '🍤', '🍥', '🥮', '🍡', '🥟', '🥠', '🥡', '🦀', '🦞', '🦐', '🦑', '🦪', '🍦', '🍧', '🍨', '🍩', '🍪', '🎂', '🍰', '🧁', '🥧', '🍫', '🍬', '🍭', '🍮', '🍯']
  },
  nature: {
    name: 'Animals & Nature',
    icon: '🐶',
    emojis: ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐽', '🐸', '🐵', '🙈', '🙉', '🙊', '🐒', '🐔', '🐧', '🐦', '🐤', '🐣', '🐥', '🦆', '🦅', '🦉', '🦇', '🐺', '🐗', '🐴', '🦄', '🐝', '🐛', '🦋', '🐌', '🐞', '🐜', '🦟', '🦗', '🕷️', '🕸️', '🦂', '🐢', '🐍', '🦎', '🦖', '🦕', '🐙', '🦑', '🦐', '🦞', '🦀', '🐡', '🐠', '🐟', '🐬', '🐳', '🐋', '🦈', '🐊', '🐅', '🐆', '🦓', '🦍', '🦧', '🐘', '🦛', '🦏', '🐪', '🐫', '🦒', '🦘', '🐃', '🐂', '🐄', '🐎', '🐖', '🐏', '🐑', '🦙', '🐐', '🦌', '🐕', '🐩', '🦮', '🐈', '🐓', '🦃', '🦚', '🦜', '🦢', '🦩', '🕊️', '🐇', '🦝', '🦨', '🦡', '🦦', '🦥', '🐁', '🐀', '🐿️', '🦔']
  },
  objects: {
    name: 'Objects',
    icon: '💡',
    emojis: ['⌚', '📱', '📲', '💻', '⌨️', '🖥️', '🖨️', '🖱️', '🖲️', '🕹️', '🗜️', '💾', '💿', '📀', '📼', '📷', '📸', '📹', '🎥', '📽️', '🎞️', '📞', '☎️', '📟', '📠', '📺', '📻', '🎙️', '🎚️', '🎛️', '🧭', '⏱️', '⏲️', '⏰', '🕰️', '⌛', '⏳', '📡', '🔋', '🔌', '💡', '🔦', '🕯️', '🪔', '🧯', '🛢️', '💸', '💵', '💴', '💶', '💷', '💰', '💳', '💎', '⚖️', '🧰', '🔧', '🔨', '⚒️', '🛠️', '⛏️', '🔩', '⚙️', '🧱', '⛓️', '🧲', '🔫', '💣', '🧨', '🪓', '🔪', '🗡️', '⚔️', '🛡️', '🚬', '⚰️', '⚱️', '🏺', '🔮', '📿', '🧿', '💈', '⚗️', '🔭', '🔬', '🕳️', '🩹', '🩺', '💊', '💉', '🩸', '🧬', '🦠', '🧫', '🧪', '🌡️', '🧹', '🧺', '🧻', '🚽', '🚰', '🚿', '🛁', '🛀', '🧼', '🪒', '🧽', '🧴', '🛎️', '🔑', '🗝️', '🚪', '🪑', '🛋️', '🛏️', '🛌', '🧸', '🖼️', '🛍️', '🛒', '🎁', '🎈', '🎏', '🎀', '🎊', '🎉', '🎎', '🏮', '🎐', '🧧']
  },
  symbols: {
    name: 'Symbols',
    icon: '❤️',
    emojis: ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💟', '☮️', '✝️', '☪️', '🕉️', '☸️', '✡️', '🔯', '🕎', '☯️', '☦️', '🛐', '⛎', '♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓', '🆔', '⚛️', '🉑', '☢️', '☣️', '📴', '📳', '🈶', '🈚', '🈸', '🈺', '🈷️', '✴️', '🆚', '💮', '🉐', '㊙️', '㊗️', '🈴', '🈵', '🈹', '🈲', '🅰️', '🅱️', '🆎', '🆑', '🅾️', '🆘', '❌', '⭕', '🛑', '⛔', '📛', '🚫', '💯', '💢', '♨️', '🚷', '🚯', '🚳', '🚱', '🔞', '📵', '🚭', '❗', '❕', '❓', '❔', '‼️', '⁉️', '🔅', '🔆', '〽️', '⚠️', '🚸', '🔱', '⚜️', '🔰', '♻️', '✅', '🈯', '💹', '❇️', '✳️', '❎', '🌐', '💠', '🌀', '➿', '🌈', '🔗', '🔚', '🔙', '🔛', '🔝', '🔜', '✔️', '☑️', '🔘', '⚪', '⚫', '🔴', '🔵', '🟢', '🟡', '🟣', '🟤', '⭐', '🌟', '✨', '⚡', '💥', '🔥', '☄️']
  },
  travel: {
    name: 'Travel & Places',
    icon: '🚗',
    emojis: ['🚗', '🚕', '🚙', '🚌', '🚎', '🏎️', '🚓', '🚑', '🚒', '🚐', '🛻', '🚚', '🚛', '🚜', '🦯', '🦽', '🦼', '🛴', '🚲', '🛵', '🏍️', '🛺', '🚨', '🚔', '🚍', '🚘', '🚖', '🚡', '🚠', '🚟', '🚃', '🚋', '🚞', '🚝', '🚄', '🚅', '🚈', '🚂', '🚆', '🚇', '🚊', '🚉', '✈️', '🛫', '🛬', '🛩️', '💺', '🛰️', '🚀', '🛸', '🚁', '🛶', '⛵', '🚤', '🛥️', '🛳️', '⛴️', '🚢', '⚓', '⛽', '🚧', '🚦', '🚥', '🚏', '🗺️', '🗿', '🗽', '🗼', '🏰', '🏯', '🏟️', '🎡', '🎢', '🎠', '⛲', '⛱️', '🏖️', '🏝️', '🏜️', '🌋', '⛰️', '🏔️', '🗻', '🏕️', '⛺', '🏠', '🏡', '🏘️', '🏚️', '🏗️', '🏭', '🏢', '🏬', '🏣', '🏤', '🏥', '🏦', '🏨', '🏪', '🏫', '🏩', '💒', '🏛️', '⛪', '🕌', '🕍', '🛕', '🕋', '⛩️', '🛤️', '🛣️', '🗾', '🎑', '🏞️', '🌅', '🌄', '🌠', '🎇', '🎆', '🌇', '🌆', '🏙️', '🌃', '🌌', '🌉', '🌁']
  }
};

export default function Trollbox({ token, currentUser, userRole }: TrollboxProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [emojiCategory, setEmojiCategory] = useState<keyof typeof EMOJI_CATEGORIES>('people');
  const [isMobile, setIsMobile] = useState(false);
  const [selectedUser, setSelectedUser] = useState<{ username: string; role: string; messageId: string } | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [isSending, setIsSending] = useState(false);
  
  // Modal states
  const [tipModal, setTipModal] = useState<{ show: boolean; username: string; amount: string }>({ show: false, username: '', amount: '' });
  const [silenceModal, setSilenceModal] = useState<{ show: boolean; username: string; duration: string }>({ show: false, username: '', duration: '60' });
  const [confirmModal, setConfirmModal] = useState<{ show: boolean; title: string; message: string; onConfirm: () => void }>({ show: false, title: '', message: '', onConfirm: () => {} });
  
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const borderRef = useRef<HTMLDivElement>(null);
  const isAdmin = userRole === 'super_admin' || userRole === 'moderator';

  // Detect mobile screen size
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 640);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const loadMessages = useCallback(async () => {
    if (!token || token.trim() === '') {
      return;
    }
    
    try {
      const response = await axios.get(apiUrl('/api/chat/messages?limit=5'), {
        headers: { Authorization: `Bearer ${token}` }
      });

      const newMessages = response.data.messages;
      
      // Always keep exactly the newest 5 messages, sorted by timestamp descending
      setMessages(newMessages.sort((a, b) => b.timestamp - a.timestamp).slice(0, 5));
    } catch (error) {
      console.error('Failed to load messages:', error);
    }
  }, [token]);

  useEffect(() => {
    if (!token || token.trim() === '') {
      return;
    }
    
    loadMessages();
    const interval = setInterval(loadMessages, 3000);
    return () => clearInterval(interval);
  }, [token, loadMessages]);

  const sendMessage = async () => {
    if (!inputMessage.trim() || cooldownSeconds > 0 || isSending) return;

    setIsSending(true);
    try {
      await axios.post(
        apiUrl('/api/chat/send'),
        { message: inputMessage },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setInputMessage('');
      
      // Start 5-second cooldown on successful send
      startCooldown();
      
      await loadMessages();
      setTimeout(() => {
        if (messagesContainerRef.current) {
          messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
        }
      }, 100);
    } catch (error: any) {
      // Start cooldown even on rate limit error (429) to prevent spam
      if (error.response?.status === 429) {
        startCooldown();
      }
      
      setConfirmModal({
        show: true,
        title: '❌ Error',
        message: error.response?.data?.detail || 'Failed to send message',
        onConfirm: () => setConfirmModal({ ...confirmModal, show: false })
      });
    } finally {
      setIsSending(false);
    }
  };

  const startCooldown = () => {
    setCooldownSeconds(5);
    const cooldownInterval = setInterval(() => {
      setCooldownSeconds(prev => {
        if (prev <= 1) {
          clearInterval(cooldownInterval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const submitTip = async () => {
    const amount = parseFloat(tipModal.amount);
    if (isNaN(amount) || amount <= 0) {
      setConfirmModal({
        show: true,
        title: '⚠️ Invalid Amount',
        message: 'Please enter a valid positive number',
        onConfirm: () => setConfirmModal({ ...confirmModal, show: false })
      });
      return;
    }

    try {
      await axios.post(
        apiUrl('/api/chat/tip'),
        { recipient_username: tipModal.username, amount },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setTipModal({ show: false, username: '', amount: '' });
      setConfirmModal({
        show: true,
        title: '✅ Success',
        message: `Successfully tipped ${amount} IGP to ${tipModal.username}!`,
        onConfirm: () => setConfirmModal({ ...confirmModal, show: false })
      });
      loadMessages();
    } catch (error: any) {
      setConfirmModal({
        show: true,
        title: '❌ Error',
        message: error.response?.data?.detail || 'Failed to send tip',
        onConfirm: () => setConfirmModal({ ...confirmModal, show: false })
      });
    }
  };

  const submitSilence = async () => {
    const duration = parseInt(silenceModal.duration);
    if (isNaN(duration) || duration <= 0) {
      setConfirmModal({
        show: true,
        title: '⚠️ Invalid Duration',
        message: 'Please enter a valid positive number of minutes',
        onConfirm: () => setConfirmModal({ ...confirmModal, show: false })
      });
      return;
    }

    try {
      await axios.post(
        apiUrl('/api/chat/silence'),
        { target_username: silenceModal.username, duration_minutes: duration },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSilenceModal({ show: false, username: '', duration: '60' });
      setConfirmModal({
        show: true,
        title: '✅ Success',
        message: `User ${silenceModal.username} silenced for ${duration} minutes`,
        onConfirm: () => setConfirmModal({ ...confirmModal, show: false })
      });
    } catch (error: any) {
      setConfirmModal({
        show: true,
        title: '❌ Error',
        message: error.response?.data?.detail || 'Failed to silence user',
        onConfirm: () => setConfirmModal({ ...confirmModal, show: false })
      });
    }
  };

  const deleteMessage = async (messageId: string) => {
    try {
      await axios.delete(apiUrl('/api/chat/message/${messageId}'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      loadMessages();
    } catch (error) {
      setConfirmModal({
        show: true,
        title: '❌ Error',
        message: 'Failed to delete message',
        onConfirm: () => setConfirmModal({ ...confirmModal, show: false })
      });
    }
  };

  const banUser = async (username: string) => {
    try {
      await axios.post(
        apiUrl('/api/chat/ban'),
        { target_username: username },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setConfirmModal({
        show: true,
        title: '✅ Success',
        message: `User ${username} banned from chat`,
        onConfirm: () => setConfirmModal({ ...confirmModal, show: false })
      });
      loadMessages();
    } catch (error) {
      setConfirmModal({
        show: true,
        title: '❌ Error',
        message: 'Failed to ban user',
        onConfirm: () => setConfirmModal({ ...confirmModal, show: false })
      });
    }
  };

  const addEmoji = (emoji: string) => {
    setInputMessage(prev => prev + emoji);
  };

  const getRoleBadge = (role: string, subscriptionTier?: string) => {
    if (role === 'super_admin') {
      return (
        <span 
          className="px-2 py-0.5 text-xs font-bold text-red-400 rounded"
          style={{
            backgroundColor: 'rgba(0, 0, 0, 0)',
            border: '2px solid #dc2626',
            boxShadow: '0 0 8px rgba(220, 38, 38, 0.5), inset 0 0 8px rgba(220, 38, 38, 0.1)'
          }}
        >
          ADMIN
        </span>
      );
    }
    if (role === 'moderator') {
      return (
        <span 
          className="px-2 py-0.5 text-xs font-bold text-blue-400 rounded"
          style={{
            backgroundColor: 'rgba(0, 0, 0, 0)',
            border: '2px solid #3b82f6',
            boxShadow: '0 0 8px rgba(59, 130, 246, 0.5), inset 0 0 8px rgba(59, 130, 246, 0.1)'
          }}
        >
          MOD
        </span>
      );
    }
    if (role === 'operator' && subscriptionTier) {
      return (
        <span 
          className="px-2 py-0.5 text-xs font-bold rounded"
          style={{
            backgroundColor: 'rgba(0, 0, 0, 0)',
            border: '2px solid #f0b90b',
            boxShadow: '0 0 8px rgba(240, 185, 11, 0.6), inset 0 0 8px rgba(240, 185, 11, 0.15)',
            color: '#FFD700',
            textShadow: '0 0 2px rgba(255, 255, 255, 0.3)'
          }}
        >
          {subscriptionTier}
        </span>
      );
    }
    if (role === 'operator') {
      return (
        <span 
          className="px-2 py-0.5 text-xs font-bold rounded"
          style={{
            backgroundColor: 'rgba(0, 0, 0, 0)',
            border: '2px solid #6b7280',
            boxShadow: '0 0 8px rgba(107, 116, 128, 0.5), inset 0 0 8px rgba(107, 116, 128, 0.1)',
            color: '#9ca3af'
          }}
        >
          OPERATOR
        </span>
      );
    }
    return null;
  };

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp * 1000);
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="w-full max-w-full mx-auto mb-8 px-2 sm:px-0">
      {/* Container */}
      <div className="bg-black/60 backdrop-blur-md rounded-2xl overflow-hidden relative z-10 border border-gray-800/50">
          {/* Header */}
          <div className="bg-black/80 backdrop-blur-sm border-b border-yellow-500/30 px-4 sm:px-6 py-4 relative z-20">
            <div className="flex items-center gap-3">
              <span className="text-3xl">💬</span>
              <h3 className="font-black text-yellow-300 text-xl sm:text-2xl tracking-wide">TROLLBOX</h3>
              <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
              <span className="ml-auto text-sm text-gray-400">{messages.length} messages</span>
            </div>
          </div>

          {/* Messages Container */}
          <div className="bg-black/70 backdrop-blur-sm relative z-10">
            {/* Messages */}
            <div ref={messagesContainerRef} className="h-[280px] sm:h-[320px] overflow-y-scroll overflow-x-hidden p-3 sm:p-6 space-y-3" style={{
              scrollbarWidth: 'auto',
              scrollbarColor: '#CA8A04 #1a1a1a'
            }}>
              {messages.length === 0 ? (
                <div className="text-center text-gray-500 py-12">
                  <p className="text-4xl sm:text-5xl mb-3">💭</p>
                  <p className="text-sm sm:text-base text-gray-400">No messages yet. Start the conversation!</p>
                </div>
              ) : (
                [...messages].reverse().map((msg) => (
                  <div
                    key={msg.id}
                    className="bg-black/60 backdrop-blur border border-gray-700/50 rounded-xl p-4 sm:p-5 hover:bg-black/80 hover:border-yellow-500/40 transition-all relative z-20"
                  >
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2 flex-wrap min-w-0">
                        <button
                          onClick={() => setSelectedUser({ username: msg.username, role: msg.role, messageId: msg.id })}
                          className={`font-bold text-sm sm:text-base truncate hover:opacity-90 transition-all px-3 py-1 rounded-lg ${
                            msg.role === 'super_admin' ? 'text-red-400' :
                            msg.role === 'moderator' ? 'text-blue-400' :
                            ''
                          }`}
                          style={msg.role === 'super_admin' ? {
                            backgroundColor: 'rgba(0, 0, 0, 0)',
                            border: '2px solid #dc2626',
                            boxShadow: '0 0 8px rgba(220, 38, 38, 0.5), inset 0 0 8px rgba(220, 38, 38, 0.1)'
                          } : msg.role === 'moderator' ? {
                            backgroundColor: 'rgba(0, 0, 0, 0)',
                            border: '2px solid #3b82f6',
                            boxShadow: '0 0 8px rgba(59, 130, 246, 0.5), inset 0 0 8px rgba(59, 130, 246, 0.1)'
                          } : {
                            backgroundColor: 'rgba(0, 0, 0, 0)',
                            border: '2px solid #f0b90b',
                            boxShadow: '0 0 8px rgba(240, 185, 11, 0.6), inset 0 0 8px rgba(240, 185, 11, 0.15)',
                            color: '#FFD700',
                            textShadow: '0 0 2px rgba(255, 255, 255, 0.3)',
                            WebkitTextStroke: '0.5px rgba(255, 255, 255, 0.15)'
                          }}
                        >
                          {msg.username}
                        </button>
                        <button onClick={() => setSelectedUser({ username: msg.username, role: msg.role, messageId: msg.id })}>
                          {getRoleBadge(msg.role, msg.subscription_tier)}
                        </button>
                        <span className="text-xs text-gray-400">{formatTime(msg.timestamp)}</span>
                      </div>
                    </div>
                    <p className="text-sm sm:text-base text-gray-100 break-words leading-relaxed font-medium">{msg.message}</p>
                  </div>
                ))
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Emoji Picker */}
            {showEmojiPicker && (
              <div className="border-t border-yellow-500/30 bg-black/80 backdrop-blur-sm relative z-10">
                <div className="px-4 py-3 bg-black/60 border-b border-gray-700">
                  <h4 className="text-sm font-semibold text-gray-200">{EMOJI_CATEGORIES[emojiCategory].name}</h4>
                </div>

                <div className="p-2 max-h-64 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-black/40">
                  <div className="flex flex-wrap justify-start items-start gap-0.5">
                    {EMOJI_CATEGORIES[emojiCategory].emojis.map((emoji, index) => (
                      <button
                        key={index}
                        onClick={() => addEmoji(emoji)}
                        className="text-2xl hover:scale-125 transition-transform p-1.5 hover:bg-yellow-500/20 rounded active:scale-110 flex-shrink-0"
                        style={{ width: '36px', height: '36px' }}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-t border-gray-700 bg-black/70 p-2">
                  <div className="flex justify-around items-center gap-1">
                    {(Object.keys(EMOJI_CATEGORIES) as Array<keyof typeof EMOJI_CATEGORIES>).map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setEmojiCategory(cat)}
                        className={`text-2xl sm:text-3xl p-2 rounded-lg transition-all ${
                          emojiCategory === cat
                            ? 'bg-yellow-500/30 scale-110'
                            : 'hover:bg-gray-800 hover:scale-110'
                        }`}
                      >
                        {EMOJI_CATEGORIES[cat].icon}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Input Area */}
            <div className="border-t border-yellow-500/30 p-3 sm:p-6 bg-black/70 backdrop-blur-sm relative z-10">
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                <button
                  onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                  className={`px-3 sm:px-4 py-2 sm:py-3 rounded-xl text-xl sm:text-2xl transition-all flex-shrink-0 ${
                    showEmojiPicker
                      ? 'bg-yellow-500/30 text-yellow-400 shadow-lg shadow-yellow-500/20'
                      : 'bg-gray-800/50 text-gray-400 hover:bg-gray-800 hover:text-yellow-400'
                  }`}
                  title="Emojis"
                >
                  😀
                </button>
                
                <div className="flex-1 flex gap-2 sm:gap-3 min-w-0">
                  <input
                    type="text"
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                    placeholder="Type your message..."
                    maxLength={500}
                    className="flex-1 px-3 sm:px-4 py-2 sm:py-3 bg-gray-100 border-2 border-gray-300 rounded-xl placeholder-gray-500 focus:outline-none focus:border-yellow-500 focus:bg-white transition-all font-medium text-sm sm:text-base min-w-0"
                    style={{ color: '#000000' }}
                  />
                  <button
                    onClick={sendMessage}
                    disabled={!inputMessage.trim() || cooldownSeconds > 0 || isSending}
                    className="px-4 sm:px-6 py-2 sm:py-3 bg-gradient-to-r from-yellow-600 to-amber-600 hover:from-yellow-500 hover:to-amber-500 disabled:from-gray-700 disabled:to-gray-700 disabled:cursor-not-allowed text-white font-bold rounded-xl transition-all shadow-lg hover:shadow-yellow-500/30 active:scale-95 flex-shrink-0 min-w-[80px] sm:min-w-[100px]"
                  >
                    {cooldownSeconds > 0 ? `${cooldownSeconds}s` : isSending ? '...' : 'Send'}
                  </button>
                </div>
              </div>
              
              <div className="flex justify-between items-center mt-2 sm:mt-3 text-xs text-gray-600">
                <span>Press Enter to send</span>
                <span>{inputMessage.length}/500</span>
              </div>
            </div>
          </div>
        </div>

        {/* User Actions Modal */}
        {selectedUser && (
          <div
            className="fixed inset-0 bg-black/90 backdrop-blur-md z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fadeIn"
            onClick={() => setSelectedUser(null)}
          >
            <div
              className="bg-gradient-to-br from-gray-900 via-black to-gray-900 border-t sm:border border-yellow-500/60 rounded-t-3xl sm:rounded-3xl shadow-2xl shadow-yellow-500/30 max-w-md w-full overflow-hidden animate-slideUp sm:animate-scaleIn"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="h-1 bg-gradient-to-r from-transparent via-yellow-500 to-transparent"></div>
              
              <div className="text-center p-4 sm:p-6 bg-gradient-to-b from-yellow-500/5 to-transparent border-b border-gray-800">
                <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-3 rounded-full bg-gradient-to-br from-yellow-500/20 to-amber-600/20 border-2 border-yellow-500/40 flex items-center justify-center text-3xl sm:text-4xl shadow-lg shadow-yellow-500/20">
                  {selectedUser.role === 'super_admin' ? '👑' :
                   selectedUser.role === 'moderator' ? '🛡️' :
                   '👤'}
                </div>
                <h3 className={`text-xl sm:text-2xl font-black mb-2 ${
                  selectedUser.role === 'super_admin' ? 'text-red-400' :
                  selectedUser.role === 'moderator' ? 'text-blue-400' :
                  'text-yellow-400'
                }`} style={{
                  textShadow: '0 0 20px rgba(255, 215, 0, 0.3)'
                }}>
                  {selectedUser.username}
                </h3>
                <div className="flex justify-center">
                  {getRoleBadge(selectedUser.role, messages.find(m => m.username === selectedUser.username)?.subscription_tier)}
                </div>
              </div>

              <div className="p-4 sm:p-6 space-y-2 sm:space-y-3 max-h-[60vh] sm:max-h-none overflow-y-auto">
                {selectedUser.username !== currentUser && (
                  <button
                    onClick={() => {
                      setTipModal({ show: true, username: selectedUser.username, amount: '' });
                      setSelectedUser(null);
                    }}
                    className="w-full flex items-center justify-center gap-2 sm:gap-3 px-4 sm:px-6 py-3 sm:py-4 bg-gradient-to-r from-green-600/20 to-emerald-600/20 hover:from-green-600/30 hover:to-emerald-600/30 border border-green-500/50 text-green-400 rounded-xl transition-all font-bold text-sm sm:text-base shadow-lg shadow-green-500/10 hover:shadow-green-500/20 active:scale-95"
                  >
                    <span className="text-xl sm:text-2xl">💰</span>
                    <span>Send IGP Tip</span>
                  </button>
                )}
                
                {isAdmin && selectedUser.username !== currentUser && (
                  <>
                    <button
                      onClick={() => {
                        setConfirmModal({
                          show: true,
                          title: '🗑️ Delete Message',
                          message: 'Are you sure you want to delete this message?',
                          onConfirm: () => {
                            deleteMessage(selectedUser.messageId);
                            setConfirmModal({ ...confirmModal, show: false });
                          }
                        });
                        setSelectedUser(null);
                      }}
                      className="w-full flex items-center justify-center gap-2 sm:gap-3 px-4 sm:px-6 py-3 sm:py-4 bg-gradient-to-r from-red-600/20 to-rose-600/20 hover:from-red-600/30 hover:to-rose-600/30 border border-red-500/50 text-red-400 rounded-xl transition-all font-bold text-sm sm:text-base shadow-lg shadow-red-500/10 hover:shadow-red-500/20 active:scale-95"
                    >
                      <span className="text-xl sm:text-2xl">🗑️</span>
                      <span>Delete Message</span>
                    </button>
                    
                    <button
                      onClick={() => {
                        setSilenceModal({ show: true, username: selectedUser.username, duration: '60' });
                        setSelectedUser(null);
                      }}
                      className="w-full flex items-center justify-center gap-2 sm:gap-3 px-4 sm:px-6 py-3 sm:py-4 bg-gradient-to-r from-orange-600/20 to-amber-600/20 hover:from-orange-600/30 hover:to-amber-600/30 border border-orange-500/50 text-orange-400 rounded-xl transition-all font-bold text-sm sm:text-base shadow-lg shadow-orange-500/10 hover:shadow-orange-500/20 active:scale-95"
                    >
                      <span className="text-xl sm:text-2xl">🔇</span>
                      <span>Silence User</span>
                    </button>
                    
                    <button
                      onClick={() => {
                        setConfirmModal({
                          show: true,
                          title: '🚫 Ban User',
                          message: `Are you sure you want to permanently ban ${selectedUser.username} from chat?`,
                          onConfirm: () => {
                            banUser(selectedUser.username);
                            setConfirmModal({ ...confirmModal, show: false });
                          }
                        });
                        setSelectedUser(null);
                      }}
                      className="w-full flex items-center justify-center gap-2 sm:gap-3 px-4 sm:px-6 py-3 sm:py-4 bg-gradient-to-r from-gray-600/20 to-slate-600/20 hover:from-gray-600/30 hover:to-slate-600/30 border border-gray-500/50 text-gray-400 rounded-xl transition-all font-bold text-sm sm:text-base shadow-lg shadow-gray-500/10 hover:shadow-gray-500/20 active:scale-95"
                    >
                      <span className="text-xl sm:text-2xl">🚫</span>
                      <span>Ban User</span>
                    </button>
                  </>
                )}

                <button
                  onClick={() => setSelectedUser(null)}
                  className="w-full px-4 sm:px-6 py-2 sm:py-3 mt-2 bg-gray-800/50 hover:bg-gray-800/70 border border-gray-700 text-gray-300 rounded-xl transition-all font-semibold active:scale-95 text-sm sm:text-base"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tip Modal */}
        {tipModal.show && (
          <div
            className="fixed inset-0 bg-black/90 backdrop-blur-md z-[110] flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fadeIn"
            onClick={() => setTipModal({ show: false, username: '', amount: '' })}
          >
            <div
              className="bg-gradient-to-br from-gray-900 via-black to-gray-900 border-t sm:border border-green-500/60 rounded-t-3xl sm:rounded-3xl shadow-2xl shadow-green-500/30 max-w-md w-full overflow-hidden animate-slideUp sm:animate-scaleIn"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="h-1 bg-gradient-to-r from-transparent via-green-500 to-transparent"></div>
              
              <div className="p-6 sm:p-8">
                <div className="text-center mb-6">
                  <div className="text-5xl sm:text-6xl mb-4">💰</div>
                  <h3 className="text-2xl sm:text-3xl font-black text-green-400 mb-2">Send IGP Tip</h3>
                  <p className="text-gray-400 text-sm sm:text-base">to <span className="text-yellow-400 font-bold">{tipModal.username}</span></p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-300 mb-2">Amount (IGP)</label>
                    <input
                      type="number"
                      value={tipModal.amount}
                      onChange={(e) => setTipModal({ ...tipModal, amount: e.target.value })}
                      placeholder="Enter amount..."
                      min="0"
                      step="0.01"
                      className="w-full px-4 py-3 bg-gray-900 border-2 border-green-500/30 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-green-500 transition-all text-lg font-bold text-center"
                      autoFocus
                    />
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={() => setTipModal({ show: false, username: '', amount: '' })}
                      className="flex-1 px-6 py-3 bg-gray-800/50 hover:bg-gray-800/70 border border-gray-700 text-gray-300 rounded-xl transition-all font-semibold active:scale-95"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={submitTip}
                      className="flex-1 px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white font-bold rounded-xl transition-all shadow-lg shadow-green-500/30 active:scale-95"
                    >
                      Send Tip
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Silence Modal */}
        {silenceModal.show && (
          <div
            className="fixed inset-0 bg-black/90 backdrop-blur-md z-[110] flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fadeIn"
            onClick={() => setSilenceModal({ show: false, username: '', duration: '60' })}
          >
            <div
              className="bg-gradient-to-br from-gray-900 via-black to-gray-900 border-t sm:border border-orange-500/60 rounded-t-3xl sm:rounded-3xl shadow-2xl shadow-orange-500/30 max-w-md w-full overflow-hidden animate-slideUp sm:animate-scaleIn"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="h-1 bg-gradient-to-r from-transparent via-orange-500 to-transparent"></div>
              
              <div className="p-6 sm:p-8">
                <div className="text-center mb-6">
                  <div className="text-5xl sm:text-6xl mb-4">🔇</div>
                  <h3 className="text-2xl sm:text-3xl font-black text-orange-400 mb-2">Silence User</h3>
                  <p className="text-gray-400 text-sm sm:text-base"><span className="text-yellow-400 font-bold">{silenceModal.username}</span></p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-300 mb-2">Duration (minutes)</label>
                    <input
                      type="number"
                      value={silenceModal.duration}
                      onChange={(e) => setSilenceModal({ ...silenceModal, duration: e.target.value })}
                      placeholder="60"
                      min="1"
                      className="w-full px-4 py-3 bg-gray-900 border-2 border-orange-500/30 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-orange-500 transition-all text-lg font-bold text-center"
                      autoFocus
                    />
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={() => setSilenceModal({ show: false, username: '', duration: '60' })}
                      className="flex-1 px-6 py-3 bg-gray-800/50 hover:bg-gray-800/70 border border-gray-700 text-gray-300 rounded-xl transition-all font-semibold active:scale-95"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={submitSilence}
                      className="flex-1 px-6 py-3 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white font-bold rounded-xl transition-all shadow-lg shadow-orange-500/30 active:scale-95"
                    >
                      Silence
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Confirmation Modal */}
        {confirmModal.show && (
          <div
            className="fixed inset-0 bg-black/90 backdrop-blur-md z-[120] flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fadeIn"
            onClick={() => setConfirmModal({ ...confirmModal, show: false })}
          >
            <div
              className="bg-gradient-to-br from-gray-900 via-black to-gray-900 border-t sm:border border-yellow-500/60 rounded-t-3xl sm:rounded-3xl shadow-2xl shadow-yellow-500/30 max-w-md w-full overflow-hidden animate-slideUp sm:animate-scaleIn"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="h-1 bg-gradient-to-r from-transparent via-yellow-500 to-transparent"></div>
              
              <div className="p-6 sm:p-8 text-center">
                <h3 className="text-2xl sm:text-3xl font-black text-yellow-400 mb-4">{confirmModal.title}</h3>
                <p className="text-gray-300 mb-6 text-sm sm:text-base">{confirmModal.message}</p>

                <button
                  onClick={() => {
                    confirmModal.onConfirm();
                    setConfirmModal({ ...confirmModal, show: false });
                  }}
                  className="w-full px-6 py-3 bg-gradient-to-r from-yellow-600 to-amber-600 hover:from-yellow-500 hover:to-amber-500 text-white font-bold rounded-xl transition-all shadow-lg shadow-yellow-500/30 active:scale-95"
                >
                  OK
                </button>
              </div>
            </div>
          </div>
        )}
    </div>
  );
}
