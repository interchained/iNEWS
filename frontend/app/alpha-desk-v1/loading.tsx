'use client';

export default function Loading() {
  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #000000 0%, #0a0a0a 100%)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
    }}>
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '24px',
      }}>
        {/* Pulse Logo with Spinner Ring */}
        <div style={{
          position: 'relative',
          width: '120px',
          height: '120px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          {/* Outer glow effect */}
          <div style={{
            position: 'absolute',
            width: '120px',
            height: '120px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(132, 204, 22, 0.3) 0%, rgba(220, 38, 38, 0.2) 50%, transparent 70%)',
            filter: 'blur(20px)',
            animation: 'pulse 2s ease-in-out infinite',
          }} />
          
          {/* Spinning ring - the brilliant animation! */}
          <div style={{
            position: 'absolute',
            width: '100px',
            height: '100px',
            border: '3px solid rgba(132, 204, 22, 0.2)',
            borderTop: '3px solid #C9B896',
            borderRight: '3px solid rgba(220, 38, 38, 0.6)',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
          }} />
          
          {/* Pulse heartbeat logo in center */}
          <img
            src="/inews-pulse-logo.png"
            alt="iNEWS"
            style={{
              position: 'relative',
              width: '70px',
              height: '70px',
              objectFit: 'contain',
              filter: 'drop-shadow(0 0 20px rgba(132, 204, 22, 0.6)) drop-shadow(0 0 40px rgba(220, 38, 38, 0.4))',
              animation: 'breathe 2s ease-in-out infinite',
              zIndex: 1,
            }}
          />
        </div>
      </div>

      <style jsx>{`
        @keyframes spin {
          0% {
            transform: rotate(0deg);
          }
          100% {
            transform: rotate(360deg);
          }
        }
        @keyframes pulse {
          0%, 100% {
            opacity: 0.6;
            transform: scale(1);
          }
          50% {
            opacity: 1;
            transform: scale(1.1);
          }
        }
        @keyframes breathe {
          0%, 100% {
            transform: scale(1);
          }
          50% {
            transform: scale(1.05);
          }
        }
      `}</style>
    </div>
  );
}
