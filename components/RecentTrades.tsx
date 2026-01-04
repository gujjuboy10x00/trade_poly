'use client';

import { useState, useEffect } from 'react';
import { formatCurrency, formatDate, formatAddress } from '@/lib/utils';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface Trade {
  _id?: string;
  traderAddress: string;
  marketSlug: string;
  side: 'Up' | 'Down';
  entryPrice: number;
  shares: number;
  pnl: number;
  roi: number;
  result: 'WIN' | 'LOSS';
  timestamp: Date | string;
  type: 'SNIPE' | 'PAIR-LOCK' | 'COPY';
}

export default function RecentTrades() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTrades();
    const interval = setInterval(fetchTrades, 15000); // Refresh every 15 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchTrades = async () => {
    try {
      const res = await fetch('/api/trades?limit=10');
      const data = await res.json();
      setTrades(data);
    } catch (error) {
      console.error('Error fetching trades:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
        Recent Trades
      </h2>

      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-12 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"
            ></div>
          ))}
        </div>
      ) : trades.length === 0 ? (
        <p className="text-gray-500 dark:text-gray-400 text-center py-8">
          No trades yet.
        </p>
      ) : (
        <div className="space-y-2">
          {trades.map((trade) => (
            <div
              key={trade._id}
              className="flex items-center justify-between p-3 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-medium ${
                      trade.side === 'Up'
                        ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                        : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                    }`}
                  >
                    {trade.side}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-medium ${
                      trade.result === 'WIN'
                        ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                        : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                    }`}
                  >
                    {trade.result}
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {trade.type}
                  </span>
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-400 truncate">
                  {trade.marketSlug}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-500">
                  {formatAddress(trade.traderAddress)} • {formatDate(trade.timestamp)}
                </p>
              </div>
              <div className="text-right ml-4">
                <div
                  className={`flex items-center justify-end gap-1 text-sm font-semibold ${
                    trade.pnl >= 0
                      ? 'text-green-600 dark:text-green-400'
                      : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  {trade.pnl >= 0 ? (
                    <TrendingUp className="h-4 w-4" />
                  ) : (
                    <TrendingDown className="h-4 w-4" />
                  )}
                  {formatCurrency(trade.pnl)}
                </div>
                <p
                  className={`text-xs ${
                    trade.roi >= 0
                      ? 'text-green-600 dark:text-green-400'
                      : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  {trade.roi >= 0 ? '+' : ''}
                  {trade.roi.toFixed(2)}% ROI
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Entry: {formatCurrency(trade.entryPrice)}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

