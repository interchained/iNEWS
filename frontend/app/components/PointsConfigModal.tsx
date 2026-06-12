'use client';

import { getApiUrl } from '@/lib/api';

import { useState, useEffect } from 'react';
import axios from 'axios';

interface PointsConfigModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

export default function PointsConfigModal({ onClose, onSuccess }: PointsConfigModalProps) {
  const [pointsPerHour, setPointsPerHour] = useState('100');
  const [uptimeBonus, setUptimeBonus] = useState(true);
  const [referralBonusPercentage, setReferralBonusPercentage] = useState('10');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  

  useEffect(() => {
    loadCurrentConfig();
  }, []);

  const loadCurrentConfig = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${getApiUrl()}/api/points/config`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const config = response.data;
      setPointsPerHour(config.points_per_hour?.toString() || '100');
      setUptimeBonus(config.uptime_bonus_enabled);
      setReferralBonusPercentage(config.referral_bonus_percentage?.toString() || '10');
    } catch (err) {
      console.error('Failed to load config', err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const token = localStorage.getItem('token');
      
      await axios.post(
        `${getApiUrl()}/api/points/config`,
        {
          points_per_hour: parseFloat(pointsPerHour),
          uptime_bonus_enabled: uptimeBonus,
          referral_bonus_percentage: parseFloat(referralBonusPercentage)
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to update configuration');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div 
        className="modal-content max-w-2xl w-full mx-3 sm:mx-4 max-h-[95vh] sm:max-h-[90vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Fixed Header */}
        <div className="flex justify-between items-center mb-4 sm:mb-6 flex-shrink-0 pb-4 border-b border-gray-700/50">
          <h2 className="text-xl sm:text-2xl font-bold gradient-text">⚙️ IGP Config</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-3xl sm:text-2xl leading-none w-8 h-8 flex items-center justify-center">×</button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto flex-1 pr-2 -mr-2">
          <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-5 pb-6">
          {/* IGP Rate Display */}
          <div className="bg-gradient-to-r from-yellow-500/20 to-orange-500/20 p-2.5 sm:p-4 rounded-lg border border-yellow-500/30">
            <p className="text-xs text-gray-400 mb-0.5">P2P Online Rate</p>
            <p className="text-xl sm:text-3xl font-bold gradient-text">{parseFloat(pointsPerHour || '0').toFixed(1)} IGP/hr</p>
            <p className="text-xs text-gray-400 mt-1">
              Per active P2P node
            </p>
          </div>

          {/* IGP Rate Input */}
          <div>
            <label className="block text-xs sm:text-sm font-medium text-gray-300 mb-2">
              Points Per Hour (P2P Online)
            </label>
            <input
              type="number"
              step="0.1"
              value={pointsPerHour}
              onChange={(e) => setPointsPerHour(e.target.value)}
              className="w-full p-2.5 sm:p-3 bg-black/30 border border-gray-700 rounded text-gray-300 text-sm sm:text-base"
              required
            />
            <p className="text-xs text-gray-500 mt-1">IGP earned per hour when P2P is online</p>
          </div>

          {/* Referral Bonus Percentage */}
          <div>
            <label className="block text-xs sm:text-sm font-medium text-gray-300 mb-2">
              🎁 Referral Bonus Percentage
            </label>
            <input
              type="number"
              step="0.1"
              min="0"
              max="100"
              value={referralBonusPercentage}
              onChange={(e) => setReferralBonusPercentage(e.target.value)}
              className="w-full p-2.5 sm:p-3 bg-black/30 border border-gray-700 rounded text-gray-300 text-sm sm:text-base"
              required
            />
            <p className="text-xs text-gray-500 mt-1">Percentage of referral points earned by referrer (premium subscribers only)</p>
          </div>

          {/* Uptime Bonus Toggle */}
          <div className="flex items-center justify-between p-3 sm:p-5 bg-gradient-to-br from-gray-900/50 to-black/30 rounded-xl border border-gray-700/50 hover:border-yellow-500/30 transition-all duration-300">
            <div className="flex-1 pr-3">
              <label className="block text-sm sm:text-base font-semibold text-gray-200 mb-0.5 sm:mb-1.5">
                ⚡ Uptime Bonus
              </label>
              <p className="text-xs sm:text-sm text-gray-400">Reward by uptime ratio</p>
            </div>
            <button
              type="button"
              onClick={() => setUptimeBonus(!uptimeBonus)}
              className={`relative inline-flex h-8 w-14 flex-shrink-0 items-center rounded-full transition-all duration-300 ease-in-out focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 ${
                uptimeBonus 
                  ? 'bg-gradient-to-r from-green-500 to-emerald-500 focus:ring-green-500 shadow-lg shadow-green-500/50' 
                  : 'bg-gray-600 focus:ring-gray-500'
              }`}
            >
              <span className="sr-only">Toggle uptime bonus</span>
              <span
                className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-lg transition-all duration-300 ease-in-out ${
                  uptimeBonus ? 'translate-x-7 scale-110' : 'translate-x-1'
                }`}
              >
                <span className={`flex items-center justify-center h-full text-xs transition-opacity duration-200 ${
                  uptimeBonus ? 'opacity-100' : 'opacity-0'
                }`}>
                  ✓
                </span>
              </span>
            </button>
          </div>
          
          {uptimeBonus && (
            <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-2 sm:p-3 animate-fadeIn">
              <p className="text-xs sm:text-sm text-green-400 flex items-center gap-1.5">
                <span>✅</span>
                <span>Uptime bonus <strong>enabled</strong></span>
              </p>
            </div>
          )}

          {error && (
            <div className="bg-red-500/10 border border-red-500 text-red-500 p-2 sm:p-3 rounded text-xs sm:text-sm">
              {error}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 mt-4">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:flex-1 py-2.5 sm:py-3 bg-gray-700 hover:bg-gray-600 rounded text-white font-medium transition-colors text-sm sm:text-base"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="w-full sm:flex-1 py-2.5 sm:py-3 bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600 rounded text-black font-bold transition-all hover:scale-105 disabled:opacity-50 text-sm sm:text-base"
            >
              {loading ? 'Updating...' : 'Save Config'}
            </button>
          </div>
        </form>
        </div>
      </div>
    </div>
  );
}
