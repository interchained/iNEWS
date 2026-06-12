'use client';

import { useState } from 'react';
import Link from 'next/link';
import ContactModal from './ContactModal';
import ThemeToggle from './ThemeToggle';

export default function Footer() {
  const [showContactModal, setShowContactModal] = useState(false);

  return (
    <>
      <footer className="mt-12 mb-0 md:mb-6 pb-0 md:pb-6">
        <div className="mining-card p-6">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="text-center md:text-left">
              <p className="text-gray-200 text-sm">
                © 2025 Interchained. All rights reserved.
              </p>
              <p className="text-gray-300 text-xs mt-1">
                Bitcoin Fork • Professional Node Infrastructure
              </p>
              <div className="mt-2">
                <Link href="/resources">
                  <button className="mining-btn-secondary px-4 py-2 text-xs">
                    📚 Documentation & Resources
                  </button>
                </Link>
              </div>
            </div>
            
            <div className="flex flex-wrap gap-3 justify-center">
              <ThemeToggle variant="footer" />
              <Link
                href="/terms"
                className="mining-btn-secondary px-6 py-2 flex items-center gap-2"
              >
                Terms
              </Link>
              <Link
                href="/privacy"
                className="mining-btn-secondary px-6 py-2 flex items-center gap-2"
              >
                Privacy
              </Link>
              <button
                onClick={() => setShowContactModal(true)}
                className="mining-btn-secondary px-6 py-2 flex items-center gap-2"
              >
                <span>📞</span>
                Contact & Social
              </button>
              <a
                href="https://interchained.org"
                target="_blank"
                rel="noopener noreferrer"
                className="mining-btn-secondary px-6 py-2 flex items-center gap-2"
              >
                <span>🌐</span>
                interchained.org
              </a>
            </div>
          </div>
        </div>
      </footer>

      <ContactModal 
        isOpen={showContactModal}
        onClose={() => setShowContactModal(false)}
      />
    </>
  );
}
