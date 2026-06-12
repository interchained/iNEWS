'use client';

interface UltimateEliteBadgeProps {
  tierName: string;
  expiresAt: string;
  subscriptionId: string;
  currentNodes?: number;
  maxNodes?: number;
  dailyAirdrop?: number;
  pointsBoost?: number;
}

export default function UltimateEliteBadge({ tierName, expiresAt, subscriptionId, currentNodes = 0, maxNodes = 999, dailyAirdrop, pointsBoost }: UltimateEliteBadgeProps) {
  const expiryDate = expiresAt ? new Date(expiresAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }) : 'N/A';

  const memberId = subscriptionId ? subscriptionId.slice(-8).toUpperCase() : 'XXXXXXXX';

  // Determine rank and benefits based on tier
  const getTierInfo = () => {
    const tier = (tierName || '').toLowerCase();
    if (tier.includes('vip') || tier.includes('30')) {
      return { rank: 'VIP', airdrop: 100, color: 'from-purple-300 via-purple-400 to-purple-500', border: 'border-purple-500/50' };
    } else if (tier.includes('premium') || tier.includes('14')) {
      return { rank: 'Premium', airdrop: 50, color: 'from-blue-300 via-blue-400 to-blue-500', border: 'border-blue-500/50' };
    } else if (tier.includes('starter') || tier.includes('7')) {
      return { rank: 'Starter', airdrop: 25, color: 'from-green-300 via-green-400 to-green-500', border: 'border-green-500/50' };
    }
    return { rank: tierName, airdrop: 0, color: 'from-yellow-300 via-amber-400 to-yellow-500', border: 'border-yellow-500/50' };
  };

  const { rank, airdrop: fallbackAirdrop, color, border } = getTierInfo();
  
  // Use actual tier data if provided, otherwise fall back to hardcoded values
  const airdrop = dailyAirdrop !== undefined ? dailyAirdrop : fallbackAirdrop;
  const boost = pointsBoost !== undefined ? pointsBoost : 5;

  return (
    <div className="relative w-full max-w-4xl mx-auto flex items-center min-h-[60vh]">
      <div className="w-full">
        {/* Background glow effect */}
        <div className="absolute inset-0 bg-gradient-to-r from-yellow-500/20 via-amber-500/20 to-yellow-500/20 blur-xl rounded-2xl" />
        
        {/* Main card */}
        <div className={`relative bg-gradient-to-br from-gray-900 via-black to-gray-900 border-2 ${border} rounded-2xl overflow-hidden shadow-2xl`}>
        {/* Animated border shine */}
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-yellow-500/20 to-transparent" />
        
        {/* Content */}
        <div className="relative p-8">
          {/* Top row: Genesis metadata */}
          <div className="flex items-center justify-center gap-2 mb-6">
            <span className="px-3 py-1 text-xs font-black tracking-wider bg-yellow-600/30 text-yellow-300 rounded-md border border-yellow-500/50">
              ITC
            </span>
            <span className="text-yellow-600">•</span>
            <span className="px-3 py-1 text-xs font-bold tracking-wider bg-amber-700/30 text-amber-300 rounded-md border border-amber-600/40">
              wITC
            </span>
            <span className="text-yellow-600">•</span>
            <span className="px-3 py-1 text-xs font-black tracking-wider bg-yellow-600/30 text-yellow-400 rounded-md border border-yellow-500/50">
              GENESIS
            </span>
          </div>

          {/* Main content - Centered layout */}
          <div className="flex flex-col items-center justify-center">
            {/* Center: Main title, status, and benefits */}
            <div className="flex flex-col items-center justify-center space-y-4 w-full max-w-md mx-auto">
              <div>
                <h2 className={`text-5xl font-black bg-gradient-to-br ${color} bg-clip-text text-transparent mb-2 text-center`}>
                  {rank.toUpperCase()}
                </h2>
                <p className="text-2xl font-bold bg-gradient-to-br from-yellow-200 via-amber-300 to-yellow-400 bg-clip-text text-transparent text-center">
                  RANK
                </p>
              </div>
              
              {/* Active badge */}
              <div className="inline-flex px-6 py-2 bg-gradient-to-r from-green-500/30 to-emerald-600/30 backdrop-blur-sm border border-green-400/60 rounded-full">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                  <span className="text-sm font-black text-green-300 tracking-wider">ACTIVE</span>
                </div>
              </div>

              {/* Tier name */}
              <p className="text-base font-semibold text-amber-500/90 mb-2">{tierName}</p>
              
              {/* Benefits underneath - Centered */}
              <div className="flex flex-col gap-3 w-full max-w-xs mx-auto pb-[3%]">
                <div className="flex flex-col items-center justify-center gap-2 p-2.5 pb-[1%] bg-yellow-500/10 rounded-lg border border-yellow-500/30">
                  <span className="text-xl">⚡</span>
                  <div className="text-center">
                    <div className="text-xs font-bold text-yellow-400">+{boost}% Boost</div>
                    <div className="text-[10px] text-gray-400">IGP Multiplier</div>
                  </div>
                </div>
                <div className="flex flex-col items-center justify-center gap-2 p-2.5 pb-[1%] bg-cyan-500/10 rounded-lg border border-cyan-500/30">
                  <span className="text-xl">💎</span>
                  <div className="text-center">
                    <div className="text-xs font-bold text-cyan-400">{airdrop} ITC</div>
                    <div className="text-[10px] text-gray-400">Daily Airdrop</div>
                  </div>
                </div>
                <div className="flex flex-col items-center justify-center gap-2 p-2.5 pb-[1%] bg-purple-500/10 rounded-lg border border-purple-500/30">
                  <span className="text-xl">👑</span>
                  <div className="text-center">
                    <div className="text-xs font-bold text-purple-400">{rank} Status</div>
                    <div className="text-[10px] text-gray-400">Elite Member</div>
                  </div>
                </div>
                <div className="flex flex-col items-center justify-center gap-2 p-2.5 pb-[1%] bg-blue-500/10 rounded-lg border border-blue-500/30">
                  <span className="text-xl">🖥️</span>
                  <div className="text-center">
                    <div className="text-xs font-bold text-blue-400">{currentNodes}/{maxNodes} Nodes</div>
                    <div className="text-[10px] text-gray-400">Node Capacity</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom row: Member info */}
          <div className="mt-8 pt-6 pt-[1%] border-t border-yellow-500/20">
            <div className="flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-12">
              <div className="text-center">
                <p className="text-xs text-yellow-700 uppercase tracking-wider mb-1">Valid Until</p>
                <p className="text-sm font-bold text-yellow-400">{expiryDate}</p>
              </div>
              <div className="hidden sm:block w-px h-10 bg-yellow-700/30" />
              <div className="text-center">
                <p className="text-xs text-yellow-700 uppercase tracking-wider mb-1">Status</p>
                <p className="text-sm font-bold text-green-400">Premium Active</p>
              </div>
              <div className="hidden sm:block w-px h-10 bg-yellow-700/30" />
              <div className="text-center">
                <p className="text-xs text-yellow-700 uppercase tracking-wider mb-1">Member ID</p>
                <p className="text-sm font-mono font-bold text-amber-400">{memberId}</p>
              </div>
            </div>
          </div>
        </div>

          {/* Corner decorations */}
          <div className="absolute top-4 left-4 w-3 h-3 border-l-2 border-t-2 border-yellow-500/50" />
          <div className="absolute top-4 right-4 w-3 h-3 border-r-2 border-t-2 border-yellow-500/50" />
          <div className="absolute bottom-4 left-4 w-3 h-3 border-l-2 border-b-2 border-yellow-500/50" />
          <div className="absolute bottom-4 right-4 w-3 h-3 border-r-2 border-b-2 border-yellow-500/50" />
        </div>
      </div>
    </div>
  );
}
