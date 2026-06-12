'use client';

export default function Loading() {
  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0a0a12 0%, #12101a 50%, #0a0a12 100%)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
      position: 'relative',
      overflow: 'hidden',
    }}>
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '32px',
        zIndex: 10,
      }}>
        <div style={{
          position: 'relative',
          width: '100px',
          height: '100px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <div style={{
            position: 'absolute',
            width: '100px',
            height: '100px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(212, 175, 100, 0.2) 0%, transparent 70%)',
            filter: 'blur(20px)',
            animation: 'pulse 2s ease-in-out infinite',
          }} />
          
          <div style={{
            position: 'absolute',
            width: '80px',
            height: '80px',
            border: '2px solid rgba(212, 175, 100, 0.15)',
            borderTop: '2px solid #D4AF63',
            borderRadius: '50%',
            animation: 'spin 1.2s linear infinite',
          }} />
          
          <img
            src="/alpha-desk-logo.png"
            alt="Alpha Desk"
            style={{
              position: 'relative',
              width: '50px',
              height: '50px',
              objectFit: 'contain',
              filter: 'drop-shadow(0 0 15px rgba(212, 175, 100, 0.4))',
              borderRadius: '10px',
              zIndex: 1,
            }}
          />
        </div>

        <div style={{
          textAlign: 'center',
        }}>
          <div style={{
            fontSize: '20px',
            fontWeight: '700',
            background: 'linear-gradient(90deg, #D4AF63, #E8D5B7)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            letterSpacing: '4px',
            marginBottom: '12px',
          }}>
            ALPHA DESK
          </div>
          <div style={{
            fontSize: '10px',
            color: 'rgba(212, 175, 100, 0.5)',
            letterSpacing: '3px',
            textTransform: 'uppercase',
          }}>
            Loading...
          </div>
        </div>

        <div style={{
          display: 'flex',
          gap: '8px',
          alignItems: 'center',
        }}>
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: '#D4AF63',
                opacity: 0.3,
                animation: `dotPulse 1.2s ease-in-out ${i * 0.2}s infinite`,
              }}
            />
          ))}
        </div>
      </div>

      <style jsx>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 0.5; transform: scale(1); }
          50% { opacity: 0.8; transform: scale(1.05); }
        }
        @keyframes dotPulse {
          0%, 100% { opacity: 0.3; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.2); }
        }
      `}</style>
    </div>
  );
}
