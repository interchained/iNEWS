'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import { apiUrl } from '@/lib/api';

interface CrashSettings {
  min_bet: number;
  max_bet: number;
  house_edge: number;
  min_players: number;
  round_duration: number;
  is_paused: boolean;
}

interface BankrollInfo {
  total_bankroll: number;
  reserved_for_bets: number;
  available: number;
}

export default function CrashGameAdminPage() {
  const [settings, setSettings] = useState<CrashSettings | null>(null);
  const [bankroll, setBankroll] = useState<BankrollInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [minBet, setMinBet] = useState('');
  const [maxBet, setMaxBet] = useState('');
  const [houseEdge, setHouseEdge] = useState('');
  const [minPlayers, setMinPlayers] = useState('');
  const [roundDuration, setRoundDuration] = useState('');

  useEffect(() => {
    loadSettings();
    const interval = setInterval(loadSettings, 10000);
    return () => clearInterval(interval);
  }, []);

  const loadSettings = async () => {
    try {
      const response = await axios.get(apiUrl('/api/inews/crash/settings'), {
        withCredentials: true
      });

      const s = response.data.settings;
      const b = response.data.bankroll;

      setSettings(s);
      setBankroll(b);

      setMinBet(s.min_bet?.toString() || '');
      setMaxBet(s.max_bet?.toString() || '');
      setHouseEdge((s.house_edge * 100)?.toString() || '');
      setMinPlayers(s.min_players?.toString() || '');
      setRoundDuration(s.round_duration?.toString() || '');

      setLoading(false);
    } catch (error: any) {
      console.error('Failed to load crash settings:', error);
      setMessage({ type: 'error', text: error.response?.data?.detail || 'Failed to load settings' });
      setLoading(false);
    }
  };

  const updateSettings = async () => {
    setSaving(true);
    setMessage(null);

    try {
      const updates: any = {};

      if (minBet) updates.min_bet = parseInt(minBet);
      if (maxBet) updates.max_bet = parseInt(maxBet);
      if (houseEdge) updates.house_edge = parseFloat(houseEdge) / 100;
      if (minPlayers) updates.min_players = parseInt(minPlayers);
      if (roundDuration) updates.round_duration = parseInt(roundDuration);

      await axios.post(apiUrl('/api/inews/crash/settings'), updates, {
        withCredentials: true
      });

      setMessage({ type: 'success', text: '✓ Settings updated successfully' });
      await loadSettings();
    } catch (error: any) {
      setMessage({ type: 'error', text: error.response?.data?.detail || 'Failed to update settings' });
    } finally {
      setSaving(false);
    }
  };

  const togglePause = async () => {
    setSaving(true);
    setMessage(null);

    try {
      const endpoint = settings?.is_paused ? '/api/inews/crash/resume' : '/api/inews/crash/pause';

      await axios.post(apiUrl(endpoint), {}, {
        withCredentials: true
      });

      setMessage({ 
        type: 'success', 
        text: settings?.is_paused ? '✓ Game resumed' : '✓ Game paused' 
      });
      await loadSettings();
    } catch (error: any) {
      setMessage({ type: 'error', text: error.response?.data?.detail || 'Failed to toggle pause' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 p-6">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-center h-48">
            <div className="loading-spinner"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">🎮 Crash Game Administration</h1>
          <p className="text-gray-400">Manage crash game settings and monitor bankroll</p>
        </div>

        <div className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-xl rounded-2xl border border-gray-700/50 overflow-hidden">
          <div className="p-6 border-b border-gray-700/50 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h2 className="text-2xl font-bold text-white">Game Controls</h2>
              <p className="text-sm text-gray-400 mt-1">Configure game parameters and pause/resume</p>
            </div>
            <button
              onClick={togglePause}
              disabled={saving}
              className={`px-6 py-3 rounded-xl font-semibold transition-all hover:scale-105 disabled:opacity-50 shadow-lg ${
                settings?.is_paused
                  ? 'text-white'
                  : 'text-white'
              }`}
              style={
                settings?.is_paused
                  ? {
                      backgroundImage: 'linear-gradient(135deg, #10b981, #059669)',
                      boxShadow: '0 4px 20px rgba(16, 185, 129, 0.3)'
                    }
                  : {
                      backgroundImage: 'linear-gradient(135deg, #ef4444, #7C3AED)',
                      boxShadow: '0 4px 20px rgba(239, 68, 68, 0.3)'
                    }
              }
            >
              {settings?.is_paused ? '▶ Resume Game' : '⏸ Pause Game'}
            </button>
          </div>
          
          <div className="p-6">
            {message && (
              <div
                className={`p-4 rounded-xl mb-6 backdrop-blur-sm ${
                  message.type === 'success'
                    ? 'bg-green-500/10 border border-green-500/30 text-green-400'
                    : 'bg-red-500/10 border border-red-500/30 text-red-400'
                }`}
              >
                <p className="font-semibold">{message.text}</p>
              </div>
            )}

            {bankroll && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                <div 
                  className="relative overflow-hidden rounded-xl p-5 backdrop-blur-md border"
                  style={{
                    background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.1), rgba(217, 119, 6, 0.1))',
                    borderColor: 'rgba(245, 158, 11, 0.3)',
                    boxShadow: '0 4px 16px rgba(245, 158, 11, 0.1)'
                  }}
                >
                  <div className="text-xs font-medium text-gray-400 mb-2 uppercase tracking-wide">Total Bankroll</div>
                  <div 
                    className="text-3xl font-bold mb-1"
                    style={{
                      backgroundImage: 'linear-gradient(to right, #f59e0b, #d97706)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent'
                    }}
                  >
                    ${(bankroll.total_bankroll || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <div className="text-sm text-gray-500">USDx</div>
                </div>
                
                <div 
                  className="relative overflow-hidden rounded-xl p-5 backdrop-blur-md border"
                  style={{
                    background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.1), rgba(147, 51, 234, 0.1))',
                    borderColor: 'rgba(59, 130, 246, 0.3)',
                    boxShadow: '0 4px 16px rgba(59, 130, 246, 0.1)'
                  }}
                >
                  <div className="text-xs font-medium text-gray-400 mb-2 uppercase tracking-wide">Reserved (Active Bets)</div>
                  <div className="text-3xl font-bold text-blue-400 mb-1">
                    ${(bankroll.reserved_for_bets || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <div className="text-sm text-gray-500">USDx</div>
                </div>
                
                <div 
                  className="relative overflow-hidden rounded-xl p-5 backdrop-blur-md border"
                  style={{
                    background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1), rgba(5, 150, 105, 0.1))',
                    borderColor: 'rgba(16, 185, 129, 0.3)',
                    boxShadow: '0 4px 16px rgba(16, 185, 129, 0.1)'
                  }}
                >
                  <div className="text-xs font-medium text-gray-400 mb-2 uppercase tracking-wide">Available</div>
                  <div className="text-3xl font-bold text-green-400 mb-1">
                    ${(bankroll.available || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <div className="text-sm text-gray-500">USDx</div>
                </div>
              </div>
            )}

            {settings?.is_paused && (
              <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-lg mb-6">
                <div className="flex items-center gap-2 text-red-400">
                  <span className="text-2xl">⏸</span>
                  <div>
                    <div className="font-bold">Game is Paused</div>
                    <div className="text-sm text-gray-400">No new rounds will start until resumed</div>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">
                    Minimum Bet (USDx)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={minBet}
                    onChange={(e) => setMinBet(e.target.value)}
                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500/50"
                    placeholder="1.00"
                    min="0.01"
                  />
                  <div className="text-xs text-gray-500 mt-1">
                    Current: ${settings?.min_bet?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || 'N/A'}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">
                    Maximum Bet (USDx)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={maxBet}
                    onChange={(e) => setMaxBet(e.target.value)}
                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500/50"
                    placeholder="1000.00"
                    min="0.01"
                  />
                  <div className="text-xs text-gray-500 mt-1">
                    Current: ${settings?.max_bet?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || 'N/A'}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">
                    House Edge (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={houseEdge}
                    onChange={(e) => setHouseEdge(e.target.value)}
                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500/50"
                    placeholder="2.0"
                    min="0"
                    max="10"
                  />
                  <div className="text-xs text-gray-500 mt-1">
                    Current: {((settings?.house_edge || 0) * 100).toFixed(1)}%
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">
                    Minimum Players
                  </label>
                  <input
                    type="number"
                    value={minPlayers}
                    onChange={(e) => setMinPlayers(e.target.value)}
                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500/50"
                    placeholder="0"
                    min="0"
                  />
                  <div className="text-xs text-gray-500 mt-1">
                    Current: {settings?.min_players || 'N/A'}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">
                    Round Duration (seconds)
                  </label>
                  <input
                    type="number"
                    value={roundDuration}
                    onChange={(e) => setRoundDuration(e.target.value)}
                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500/50"
                    placeholder="60"
                    min="10"
                    max="300"
                  />
                  <div className="text-xs text-gray-500 mt-1">
                    Current: {settings?.round_duration || 'N/A'}s
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-6">
                <button
                  onClick={updateSettings}
                  disabled={saving}
                  className="px-10 py-4 rounded-xl font-bold text-lg text-white transition-all hover:scale-105 disabled:opacity-50 shadow-lg"
                  style={{
                    backgroundImage: 'linear-gradient(135deg, #f59e0b, #d97706)',
                    boxShadow: '0 6px 24px rgba(245, 158, 11, 0.3)'
                  }}
                >
                  {saving ? '⏳ Saving...' : '💾 Save Settings'}
                </button>
              </div>
            </div>

            <div 
              className="mt-8 p-5 rounded-xl backdrop-blur-sm border"
              style={{
                background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.1), rgba(147, 51, 234, 0.1))',
                borderColor: 'rgba(59, 130, 246, 0.3)'
              }}
            >
              <div className="text-sm text-gray-300">
                <div className="font-bold text-blue-400 mb-3 flex items-center gap-2">
                  <span className="text-xl">ℹ️</span>
                  <span>Settings Information</span>
                </div>
                <ul className="space-y-1 text-xs">
                  <li>• Min bet must be at least $0.01 USDx</li>
                  <li>• Max bet recommended: $1,000 USDx or less</li>
                  <li>• House edge range: 0-10%</li>
                  <li>• Changes apply to new rounds immediately</li>
                  <li>• Pausing stops new rounds but doesn't affect active ones</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
