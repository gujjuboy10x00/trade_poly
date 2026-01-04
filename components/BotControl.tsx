'use client';

import { useState, useEffect } from 'react';
import { Play, Square, Loader2 } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

interface BotControlProps {
  onStatusChange?: () => void;
}

export default function BotControl({ onStatusChange }: BotControlProps) {
  const [isActive, setIsActive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [config, setConfig] = useState<any>(null);

  useEffect(() => {
    fetchStatus();
  }, []);

  const fetchStatus = async () => {
    try {
      const [statusRes, configRes, botStatusRes] = await Promise.all([
        fetch('/api/config'),
        fetch('/api/stats'),
        fetch('/api/bot/status'),
      ]);
      const statusData = await statusRes.json();
      const statsData = await configRes.json();
      const botStatus = await botStatusRes.json();
      setIsActive(botStatus.isActive || statusData.isActive || false);
      setConfig(statusData);
    } catch (error) {
      console.error('Error fetching bot status:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async () => {
    setActionLoading(true);
    try {
      const action = isActive ? 'stop' : 'start';
      const res = await fetch('/api/bot/control', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      setIsActive(data.isActive);
      if (onStatusChange) {
        onStatusChange();
      }
    } catch (error) {
      console.error('Error toggling bot:', error);
      alert('Failed to toggle bot. Please try again.');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/4 mb-4"></div>
          <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded w-32"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
            Bot Status
          </h2>
          <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
            <span>
              Status:{' '}
              <span
                className={`font-medium ${
                  isActive ? 'text-green-600' : 'text-gray-500'
                }`}
              >
                {isActive ? 'Active' : 'Stopped'}
              </span>
            </span>
            {config && (
              <>
                <span>•</span>
                <span>Bankroll: {formatCurrency(config.bankroll || 0)}</span>
                <span>•</span>
                <span>Risk/Trade: {formatCurrency(config.riskPerTrade || 0)}</span>
              </>
            )}
          </div>
        </div>
        <button
          onClick={handleToggle}
          disabled={actionLoading}
          className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-colors ${
            isActive
              ? 'bg-red-600 hover:bg-red-700 text-white'
              : 'bg-green-600 hover:bg-green-700 text-white'
          } disabled:opacity-50 disabled:cursor-not-allowed`}
        >
          {actionLoading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : isActive ? (
            <>
              <Square className="h-5 w-5" />
              Stop Bot
            </>
          ) : (
            <>
              <Play className="h-5 w-5" />
              Start Bot
            </>
          )}
        </button>
      </div>
    </div>
  );
}

