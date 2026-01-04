'use client';

import { useState, useEffect } from 'react';
import { Save, Loader2 } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [config, setConfig] = useState({
    bankroll: 100,
    riskPerTrade: 2,
    tradeMultiplier: 1.0,
    maxOpenPositions: 10,
    maxTotalExposurePct: 0.2,
    dailyStopLoss: -20,
    dailyProfitGoal: 50,
  });

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      const res = await fetch('/api/config');
      const data = await res.json();
      setConfig(data);
    } catch (error) {
      console.error('Error fetching config:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });
      if (res.ok) {
        alert('Settings saved successfully!');
      } else {
        const error = await res.json();
        alert(error.error || 'Failed to save settings');
      }
    } catch (error) {
      console.error('Error saving config:', error);
      alert('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="animate-pulse text-gray-500">Loading settings...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Trading Configuration
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Configure your bot&apos;s trading parameters and risk management settings
          </p>
        </div>

        <form onSubmit={handleSave} className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="space-y-6">
            {/* Bankroll */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Bankroll (USDC)
              </label>
              <input
                type="number"
                step="0.01"
                min="1"
                value={config.bankroll}
                onChange={(e) =>
                  setConfig({ ...config, bankroll: parseFloat(e.target.value) })
                }
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                required
              />
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Total capital available for trading
              </p>
            </div>

            {/* Risk Per Trade */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Risk Per Trade (USDC)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={config.riskPerTrade}
                onChange={(e) =>
                  setConfig({ ...config, riskPerTrade: parseFloat(e.target.value) })
                }
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                required
              />
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Maximum amount to risk on a single trade
              </p>
            </div>

            {/* Trade Multiplier */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Trade Multiplier
              </label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                max="10"
                value={config.tradeMultiplier}
                onChange={(e) =>
                  setConfig({ ...config, tradeMultiplier: parseFloat(e.target.value) })
                }
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                required
              />
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Multiplier applied to copied trades (1.0 = same size, 2.0 = double size)
              </p>
            </div>

            {/* Max Open Positions */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Max Open Positions
              </label>
              <input
                type="number"
                step="1"
                min="1"
                max="50"
                value={config.maxOpenPositions}
                onChange={(e) =>
                  setConfig({ ...config, maxOpenPositions: parseInt(e.target.value) })
                }
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                required
              />
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Maximum number of concurrent open positions
              </p>
            </div>

            {/* Max Total Exposure */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Max Total Exposure (%)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                max="1"
                value={config.maxTotalExposurePct}
                onChange={(e) =>
                  setConfig({ ...config, maxTotalExposurePct: parseFloat(e.target.value) })
                }
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                required
              />
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Maximum percentage of bankroll that can be at risk simultaneously (
                {formatCurrency(config.bankroll * config.maxTotalExposurePct)})
              </p>
            </div>

            {/* Daily Stop Loss */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Daily Stop Loss (USDC)
              </label>
              <input
                type="number"
                step="0.01"
                max="0"
                value={config.dailyStopLoss}
                onChange={(e) =>
                  setConfig({ ...config, dailyStopLoss: parseFloat(e.target.value) })
                }
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                required
              />
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Stop trading if daily P&L reaches this threshold (negative value)
              </p>
            </div>

            {/* Daily Profit Goal */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Daily Profit Goal (USDC)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={config.dailyProfitGoal}
                onChange={(e) =>
                  setConfig({ ...config, dailyProfitGoal: parseFloat(e.target.value) })
                }
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                required
              />
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Stop trading if daily P&L reaches this profit target
              </p>
            </div>

            <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-5 w-5" />
                    Save Settings
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

