'use client';

import { useEffect, useState } from 'react';

interface EliteHeaderBadgeProps {
  username: string;
  tierName: string;
  expiresAt: string;
  pointsBoost?: number;
  airdropAmount?: number;
  subscriptionId?: string;
  currentNodes?: number;
  maxNodes?: number;
}

export default function EliteHeaderBadge({ username, tierName, expiresAt, pointsBoost = 5, airdropAmount = 0, subscriptionId, currentNodes = 0, maxNodes = 999 }: EliteHeaderBadgeProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const memberNumber = subscriptionId?.substring(0, 8).toUpperCase() || username.substring(0, 6).toUpperCase();
  const expiryDate = new Date(expiresAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  return (
    <div className="elite-stats-card">
      <div className="elite-header">
        <div className="elite-crown">👑</div>
        <div className="elite-title">
          <span className="elite-member-text">ELITE MEMBER</span>
          <span className="elite-id">#{memberNumber}</span>
        </div>
        <div className="elite-status">ACTIVE</div>
      </div>
      
      <table className="elite-table">
        <tbody>
          <tr>
            <td className="elite-label">Member ID</td>
            <td className="elite-value elite-member-id">#{memberNumber}</td>
          </tr>
          <tr>
            <td className="elite-label">Operator</td>
            <td className="elite-value">{username}</td>
          </tr>
          <tr>
            <td className="elite-label">Tier</td>
            <td className="elite-value elite-tier">{tierName}</td>
          </tr>
          <tr>
            <td className="elite-label">IGP Boost</td>
            <td className="elite-value elite-boost">+{pointsBoost}%</td>
          </tr>
          <tr>
            <td className="elite-label">Daily Airdrop</td>
            <td className="elite-value elite-airdrop">{airdropAmount} ITC</td>
          </tr>
          <tr>
            <td className="elite-label">Node Slots</td>
            <td className="elite-value elite-nodes">{currentNodes}/{maxNodes} Used</td>
          </tr>
          <tr>
            <td className="elite-label">Expires</td>
            <td className="elite-value">{expiryDate}</td>
          </tr>
        </tbody>
      </table>

      <style jsx>{`
        .elite-stats-card {
          background: linear-gradient(135deg, #1a1a1a 0%, #000 100%);
          border: 2px solid #d4af37;
          border-radius: 8px;
          padding: 12px;
          box-shadow: 0 0 30px rgba(212, 175, 55, 0.4), inset 0 0 20px rgba(212, 175, 55, 0.05);
          min-width: 240px;
          animation: glow-pulse 3s ease-in-out infinite;
        }

        @keyframes glow-pulse {
          0%, 100% {
            box-shadow: 0 0 30px rgba(212, 175, 55, 0.4), inset 0 0 20px rgba(212, 175, 55, 0.05);
          }
          50% {
            box-shadow: 0 0 40px rgba(212, 175, 55, 0.6), inset 0 0 25px rgba(212, 175, 55, 0.1);
          }
        }

        .elite-header {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 10px;
          padding-bottom: 8px;
          border-bottom: 1px solid rgba(212, 175, 55, 0.3);
        }

        .elite-crown {
          font-size: 20px;
          animation: float 3s ease-in-out infinite;
        }

        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-3px); }
        }

        .elite-title {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .elite-member-text {
          font-size: 11px;
          font-weight: bold;
          color: #d4af37;
          text-transform: uppercase;
          letter-spacing: 1px;
        }

        .elite-id {
          font-size: 9px;
          color: #888;
          font-weight: 600;
        }

        .elite-status {
          background: linear-gradient(135deg, #00ff00, #00cc00);
          color: #000;
          font-size: 8px;
          font-weight: bold;
          padding: 3px 8px;
          border-radius: 10px;
          letter-spacing: 0.5px;
          animation: pulse 2s ease-in-out infinite;
        }

        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.8; }
        }

        .elite-table {
          width: 100%;
          border-collapse: collapse;
        }

        .elite-table tr {
          border-bottom: 1px solid rgba(255, 255, 255, 0.05);
        }

        .elite-table tr:last-child {
          border-bottom: none;
        }

        .elite-label {
          font-size: 10px;
          color: #888;
          padding: 6px 0;
          text-align: left;
          font-weight: 500;
        }

        .elite-value {
          font-size: 11px;
          color: #fff;
          padding: 6px 0;
          text-align: right;
          font-weight: 600;
        }

        .elite-tier {
          color: #d4af37;
          text-transform: uppercase;
          font-size: 10px;
          letter-spacing: 0.5px;
        }

        .elite-boost {
          color: #00ff00;
          font-weight: bold;
          text-shadow: 0 0 10px rgba(0, 255, 0, 0.5);
        }

        .elite-airdrop {
          color: #ffd700;
          font-weight: bold;
          text-shadow: 0 0 10px rgba(255, 215, 0, 0.5);
        }

        .elite-member-id {
          color: #888;
          font-family: monospace;
          font-size: 10px;
          letter-spacing: 0.5px;
        }

        .elite-nodes {
          color: #4ac3ff;
          font-weight: bold;
          text-shadow: 0 0 10px rgba(74, 195, 255, 0.5);
        }
      `}</style>
    </div>
  );
}
