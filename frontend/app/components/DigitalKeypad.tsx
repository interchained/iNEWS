'use client';

interface DigitalKeypadProps {
  code: string;
  onDigitClick: (digit: string) => void;
  onDelete: () => void;
  onBack?: () => void;
  loading?: boolean;
  accentColor?: string;
}

export default function DigitalKeypad({ 
  code, 
  onDigitClick, 
  onDelete, 
  onBack,
  loading = false,
  accentColor = '#F0B90B'
}: DigitalKeypadProps) {
  return (
    <div>
      {/* PIN Display */}
      <div className="flex justify-center gap-3 mb-10">
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <div
            key={index}
            style={{
              width: '12px',
              height: '12px',
              borderRadius: '50%',
              backgroundColor: code[index] ? accentColor : 'rgba(255, 255, 255, 0.2)',
              boxShadow: code[index] ? `0 0 10px ${accentColor}99` : 'none',
              transition: 'all 0.2s'
            }}
          />
        ))}
      </div>

      {/* Hidden input for keyboard entry */}
      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        value={code}
        onChange={(e) => {
          const value = e.target.value.replace(/[^0-9]/g, '');
          if (value.length <= 6) {
            // Handle via parent component
          }
        }}
        style={{ opacity: 0, position: 'absolute', pointerEvents: 'none' }}
        autoFocus
        maxLength={6}
      />

      {/* Circular Keypad */}
      <div style={{ maxWidth: '280px', margin: '0 auto' }}>
        {/* Row 1: 1 2 3 */}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
          {[1, 2, 3].map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => onDigitClick(num.toString())}
              disabled={loading}
              className="keypad-btn"
            >
              {num}
            </button>
          ))}
        </div>

        {/* Row 2: 4 5 6 */}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
          {[4, 5, 6].map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => onDigitClick(num.toString())}
              disabled={loading}
              className="keypad-btn"
            >
              {num}
            </button>
          ))}
        </div>

        {/* Row 3: 7 8 9 */}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
          {[7, 8, 9].map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => onDigitClick(num.toString())}
              disabled={loading}
              className="keypad-btn"
            >
              {num}
            </button>
          ))}
        </div>

        {/* Row 4: back 0 delete */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="keypad-btn-small"
            >
              ← Back
            </button>
          ) : (
            <div style={{ width: '75px' }}></div>
          )}
          
          <button
            type="button"
            onClick={() => onDigitClick('0')}
            disabled={loading}
            className="keypad-btn"
          >
            0
          </button>
          
          <button
            type="button"
            onClick={onDelete}
            disabled={loading || code.length === 0}
            style={{ opacity: (loading || code.length === 0) ? 0.3 : 1 }}
            className="keypad-btn-icon"
          >
            <svg style={{ width: '28px', height: '28px', color: '#fff' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2M3 12l6.414 6.414a2 2 0 001.414.586H19a2 2 0 002-2V7a2 2 0 00-2-2h-8.172a2 2 0 00-1.414.586L3 12z" />
            </svg>
          </button>
        </div>
      </div>

      <style jsx>{`
        .keypad-btn {
          width: 75px;
          height: 75px;
          border-radius: 50%;
          background: rgba(60, 60, 67, 0.9);
          border: none;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
          font-size: 28px;
          font-weight: 300;
          color: #fff;
          cursor: pointer;
          transition: all 0.15s;
          -webkit-tap-highlight-color: transparent;
          touch-action: manipulation;
          user-select: none;
        }
        
        .keypad-btn:disabled {
          opacity: 0.5;
        }
        
        .keypad-btn:hover:not(:disabled) {
          background: rgba(70, 70, 77, 1);
        }
        
        .keypad-btn:active:not(:disabled) {
          transform: scale(0.95);
        }

        .keypad-btn-small {
          width: 75px;
          height: 75px;
          border-radius: 50%;
          background: rgba(60, 60, 67, 0.9);
          border: none;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
          font-size: 11px;
          color: #fff;
          cursor: pointer;
          transition: all 0.15s;
          -webkit-tap-highlight-color: transparent;
          touch-action: manipulation;
          user-select: none;
        }
        
        .keypad-btn-small:hover {
          background: rgba(70, 70, 77, 1);
        }
        
        .keypad-btn-small:active {
          transform: scale(0.95);
        }

        .keypad-btn-icon {
          width: 75px;
          height: 75px;
          border-radius: 50%;
          background: rgba(60, 60, 67, 0.9);
          border: none;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.15s;
          -webkit-tap-highlight-color: transparent;
          touch-action: manipulation;
          user-select: none;
        }
        
        .keypad-btn-icon:hover:not(:disabled) {
          background: rgba(70, 70, 77, 1);
        }
        
        .keypad-btn-icon:active:not(:disabled) {
          transform: scale(0.95);
        }
      `}</style>
    </div>
  );
}
