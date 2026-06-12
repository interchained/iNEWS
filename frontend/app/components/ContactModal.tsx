'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ContactModal({ isOpen, onClose }: ContactModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen && modalRef.current && overlayRef.current) {
      gsap.fromTo(
        overlayRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.3 }
      );
      
      gsap.fromTo(
        modalRef.current,
        { opacity: 0, scale: 0.9, y: 50 },
        { opacity: 1, scale: 1, y: 0, duration: 0.5, ease: "power3.out" }
      );
    }
  }, [isOpen]);

  const handleClose = () => {
    if (modalRef.current && overlayRef.current) {
      gsap.to(overlayRef.current, { opacity: 0, duration: 0.2 });
      gsap.to(modalRef.current, {
        opacity: 0,
        scale: 0.9,
        y: 50,
        duration: 0.3,
        ease: "power2.in",
        onComplete: onClose
      });
    }
  };

  if (!isOpen) return null;

  const socialLinks = [
    {
      name: 'Website',
      url: 'https://interchained.org',
      icon: '🌐',
      color: 'text-yellow-500',
      bg: 'bg-yellow-500/10',
      border: 'border-yellow-500/30'
    },
    {
      name: 'VWAP Charts',
      url: 'https://vwap.interchained.org',
      icon: '📊',
      color: 'text-green-500',
      bg: 'bg-green-500/10',
      border: 'border-green-500/30'
    },
    {
      name: 'GitHub',
      url: 'https://github.com/interchained',
      icon: '💻',
      color: 'text-purple-500',
      bg: 'bg-purple-500/10',
      border: 'border-purple-500/30'
    },
    {
      name: 'X (Twitter)',
      url: 'https://x.com/interchained',
      icon: '🐦',
      color: 'text-blue-500',
      bg: 'bg-blue-500/10',
      border: 'border-blue-500/30'
    },
    {
      name: 'Telegram',
      url: 'https://t.me/interchained_itc',
      icon: '✈️',
      color: 'text-cyan-500',
      bg: 'bg-cyan-500/10',
      border: 'border-cyan-500/30'
    }
  ];

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div 
        ref={overlayRef}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={handleClose}
      />
      
      <div 
        ref={modalRef}
        className="mining-card w-full max-w-2xl p-6 md:p-8 relative z-[10000]"
      >
        <div className="flex justify-between items-start mb-6">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold gradient-text mb-2">
              📞 Contact & Social
            </h2>
            <p className="text-gray-400 text-sm md:text-base">
              Connect with Interchained on all platforms
            </p>
          </div>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-white transition-colors p-2 hover:bg-gray-800 rounded-lg"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          {socialLinks.map((link, index) => (
            <a
              key={index}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`stat-card p-4 hover-lift flex items-center gap-4 border ${link.border} ${link.bg} group`}
            >
              <div className="text-4xl">{link.icon}</div>
              <div className="flex-1">
                <p className="text-sm text-gray-400 mb-1">{link.name}</p>
                <p className={`font-semibold ${link.color} text-sm md:text-base truncate group-hover:text-yellow-500 transition-colors`}>
                  {link.url.replace('https://', '')}
                </p>
              </div>
              <svg className="w-5 h-5 text-gray-500 group-hover:text-yellow-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </a>
          ))}
        </div>

        <div className="mining-card p-4 border border-yellow-500/20 bg-yellow-500/5">
          <div className="flex items-start gap-3">
            <span className="text-2xl">ℹ️</span>
            <div>
              <h3 className="font-semibold text-yellow-500 mb-1">Corporate Information</h3>
              <p className="text-sm text-gray-400">
                Interchained is a Bitcoin fork blockchain network with professional infrastructure services. 
                Join our community for updates, support, and node operator discussions.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            onClick={handleClose}
            className="mining-btn-secondary px-6 py-2"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
