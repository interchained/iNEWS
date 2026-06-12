'use client';

import { useState } from 'react';
import { X, AlertCircle, CheckCircle, Loader } from 'lucide-react';

interface PayoutInfo {
  username: string;
  wallet_address: string;
  amount: number;
}

interface TransactionInfo {
  total_payout: number;
  fee: number;
  total: number;
  change: number;
  recipient_count: number;
  input_count: number;
  estimated_size: number;
}

interface PayoutPSBTModalProps {
  isOpen: boolean;
  onClose: () => void;
  payouts: PayoutInfo[];
  transactionHex: string;
  transactionInfo: TransactionInfo;
  walletBalance: number;
  onBroadcast: () => Promise<void>;
  broadcasting: boolean;
}

export default function PayoutPSBTModal({
  isOpen,
  onClose,
  payouts,
  transactionHex,
  transactionInfo,
  walletBalance,
  onBroadcast,
  broadcasting
}: PayoutPSBTModalProps) {
  if (!isOpen) return null;

  const sufficientFunds = walletBalance >= transactionInfo.total;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-gradient-to-br from-gray-900 via-black to-gray-900 border-2 border-yellow-500/30 rounded-xl w-full max-w-4xl max-h-[90vh] overflow-hidden shadow-2xl">
        <div className="binance-card-header flex justify-between items-center px-6 py-4 border-b border-yellow-500/20">
          <h2 className="text-xl font-bold gradient-text">
            📤 Review Payout Transaction
          </h2>
          <button
            onClick={onClose}
            disabled={broadcasting}
            className="text-gray-400 hover:text-white transition-colors disabled:opacity-50"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto max-h-[calc(90vh-180px)]">
          {/* Balance Check */}
          <div className={`mb-6 p-4 rounded-lg ${sufficientFunds ? 'bg-green-500/10 border border-green-500/30' : 'bg-red-500/10 border border-red-500/30'}`}>
            <div className="flex items-center gap-3">
              {sufficientFunds ? (
                <CheckCircle className="w-6 h-6 text-green-500" />
              ) : (
                <AlertCircle className="w-6 h-6 text-red-500" />
              )}
              <div className="flex-1">
                <p className="font-semibold text-white">
                  {sufficientFunds ? '✅ Sufficient Balance' : '⚠️ Insufficient Balance'}
                </p>
                <p className="text-sm text-gray-400">
                  Wallet Balance: <span className="text-yellow-500 font-mono">{walletBalance.toFixed(8)} ITC</span>
                  {' | '}
                  Required: <span className="text-yellow-500 font-mono">{transactionInfo.total.toFixed(8)} ITC</span>
                </p>
              </div>
            </div>
          </div>

          {/* Transaction Summary */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="stat-card p-4">
              <p className="text-xs text-gray-400 mb-1">Total Payout</p>
              <p className="text-lg font-bold text-yellow-500">
                {transactionInfo.total_payout.toFixed(8)} ITC
              </p>
            </div>
            <div className="stat-card p-4">
              <p className="text-xs text-gray-400 mb-1">Network Fee</p>
              <p className="text-lg font-bold text-gray-300">
                {transactionInfo.fee.toFixed(8)} ITC
              </p>
            </div>
            <div className="stat-card p-4">
              <p className="text-xs text-gray-400 mb-1">Recipients</p>
              <p className="text-lg font-bold text-white">{transactionInfo.recipient_count}</p>
            </div>
            <div className="stat-card p-4">
              <p className="text-xs text-gray-400 mb-1">TX Size</p>
              <p className="text-lg font-bold text-white">{transactionInfo.estimated_size} bytes</p>
            </div>
          </div>

          {/* Payouts Table */}
          <div className="mb-6">
            <h3 className="text-lg font-semibold mb-3 text-white">Payout Recipients</h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-800/50">
                  <tr className="text-left text-xs text-gray-400">
                    <th className="py-3 px-4">Username</th>
                    <th className="py-3 px-4">Wallet Address</th>
                    <th className="py-3 px-4 text-right">Amount (ITC)</th>
                  </tr>
                </thead>
                <tbody>
                  {payouts.map((payout, index) => (
                    <tr key={index} className="border-b border-gray-800 hover:bg-gray-800/30 transition-colors">
                      <td className="py-3 px-4 text-white">{payout.username}</td>
                      <td className="py-3 px-4 font-mono text-sm text-gray-400">
                        {payout.wallet_address}
                      </td>
                      <td className="py-3 px-4 text-right text-yellow-500 font-semibold">
                        {payout.amount.toFixed(8)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-gray-800/50 font-semibold">
                  <tr className="text-white">
                    <td colSpan={2} className="py-3 px-4">Total</td>
                    <td className="py-3 px-4 text-right text-yellow-500 text-lg">
                      {transactionInfo.total_payout.toFixed(8)} ITC
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Transaction Hex (Collapsible) */}
          <details className="mb-4">
            <summary className="cursor-pointer text-sm text-gray-400 hover:text-white mb-2">
              View Raw Transaction (Hex)
            </summary>
            <div className="bg-black/50 p-4 rounded-lg overflow-x-auto">
              <code className="text-xs text-green-400 font-mono break-all">
                {transactionHex}
              </code>
            </div>
          </details>
        </div>

        {/* Footer Actions */}
        <div className="binance-card-header px-6 py-4 border-t border-yellow-500/20 flex flex-col sm:flex-row gap-3 justify-end">
          <button
            onClick={onClose}
            disabled={broadcasting}
            className="px-6 py-3 rounded-lg bg-gray-700 hover:bg-gray-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Cancel
          </button>
          <button
            onClick={onBroadcast}
            disabled={broadcasting || !sufficientFunds}
            className="px-6 py-3 rounded-lg bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed font-semibold flex items-center gap-2 justify-center"
          >
            {broadcasting ? (
              <>
                <Loader className="w-5 h-5 animate-spin" />
                Broadcasting...
              </>
            ) : (
              <>
                📡 Broadcast Transaction
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
