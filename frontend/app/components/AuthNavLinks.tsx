'use client';

import Link from 'next/link';

interface AuthNavLink {
  label: string;
  href: string;
  icon: string;
  variant?: 'primary' | 'secondary' | 'accent';
}

interface AuthNavLinksProps {
  links: AuthNavLink[];
}

export default function AuthNavLinks({ links }: AuthNavLinksProps) {
  return (
    <div className="mt-6">
      <div 
        style={{
          backgroundColor: 'rgba(17, 24, 39, 0.7)',
          borderRadius: '20px',
          padding: '16px',
          boxShadow: '0 10px 40px rgba(0, 0, 0, 0.5)',
          border: '1px solid rgba(255, 255, 255, 0.05)',
          WebkitBackdropFilter: 'blur(40px)',
          backdropFilter: 'blur(40px)',
        }}
      >
        <div style={{ 
          display: 'grid',
          gridTemplateColumns: links.length === 1 ? '1fr' : links.length === 2 ? 'repeat(2, 1fr)' : 'repeat(auto-fit, minmax(140px, 1fr))',
          gap: '12px',
        }}>
          {links.map((link, index) => {
            let bgColor = 'rgba(255, 255, 255, 0.05)';
            let hoverBgColor = 'rgba(255, 255, 255, 0.1)';
            let textColor = '#9ca3af';
            
            if (link.variant === 'primary') {
              bgColor = 'rgba(250, 204, 21, 0.15)';
              hoverBgColor = 'rgba(250, 204, 21, 0.25)';
              textColor = '#facc15';
            } else if (link.variant === 'accent') {
              bgColor = 'rgba(34, 197, 94, 0.15)';
              hoverBgColor = 'rgba(34, 197, 94, 0.25)';
              textColor = '#22c55e';
            }

            return (
              <Link
                key={index}
                href={link.href}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '16px 12px',
                  backgroundColor: bgColor,
                  borderRadius: '16px',
                  border: '1px solid rgba(255, 255, 255, 0.05)',
                  textDecoration: 'none',
                  transition: 'all 0.3s',
                  cursor: 'pointer',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = hoverBgColor;
                  e.currentTarget.style.transform = 'scale(1.02)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = bgColor;
                  e.currentTarget.style.transform = 'scale(1)';
                }}
                onTouchStart={(e) => {
                  e.currentTarget.style.transform = 'scale(0.95)';
                }}
                onTouchEnd={(e) => {
                  e.currentTarget.style.transform = 'scale(1)';
                }}
              >
                <span style={{
                  fontSize: '28px',
                  marginBottom: '8px',
                  lineHeight: 1,
                }}>
                  {link.icon}
                </span>
                <span style={{
                  fontSize: '13px',
                  fontWeight: 600,
                  color: textColor,
                  textAlign: 'center',
                  lineHeight: 1.2,
                }}>
                  {link.label}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
