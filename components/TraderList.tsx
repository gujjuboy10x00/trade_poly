'use client';

import { useState, useEffect } from 'react';
import { Plus, X, Edit2, ToggleLeft, ToggleRight } from 'lucide-react';
import { formatAddress, formatCurrency, formatPercentage } from '@/lib/utils';

interface Trader {
  _id?: string;
  address: string;
  name?: string;
  multiplier: number;
  enabled: boolean;
  stats?: {
    totalTrades: number;
    winRate: number;
    totalPnL: number;
  };
}

export default function TraderList() {
  const [traders, setTraders] = useState<Trader[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    address: '',
    name: '',
    multiplier: 1.0,
  });

  useEffect(() => {
    fetchTraders();
  }, []);

  const fetchTraders = async () => {
    try {
      const res = await fetch('/api/traders');
      const data = await res.json();
      setTraders(data);
    } catch (error) {
      console.error('Error fetching traders:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/traders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          enabled: true,
        }),
      });
      if (res.ok) {
        setShowAddForm(false);
        setFormData({ address: '', name: '', multiplier: 1.0 });
        fetchTraders();
      } else {
        const error = await res.json();
        alert(error.error || 'Failed to add trader');
      }
    } catch (error) {
      console.error('Error adding trader:', error);
      alert('Failed to add trader');
    }
  };

  const handleToggle = async (address: string, enabled: boolean) => {
    try {
      const res = await fetch(`/api/traders/${address}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: !enabled }),
      });
      if (res.ok) {
        fetchTraders();
      }
    } catch (error) {
      console.error('Error toggling trader:', error);
    }
  };

  const handleDelete = async (address: string) => {
    if (!confirm('Are you sure you want to remove this trader?')) return;
    try {
      const res = await fetch(`/api/traders/${address}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        fetchTraders();
      }
    } catch (error) {
      console.error('Error deleting trader:', error);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
          Traders ({traders.length})
        </h2>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Trader
        </button>
      </div>

      {showAddForm && (
        <form onSubmit={handleAdd} className="mb-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Wallet Address
              </label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="0x..."
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Name (optional)
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Trader name"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Multiplier
              </label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                max="10"
                value={formData.multiplier}
                onChange={(e) =>
                  setFormData({ ...formData, multiplier: parseFloat(e.target.value) })
                }
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                required
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark"
              >
                Add
              </button>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500"
              >
                Cancel
              </button>
            </div>
          </div>
        </form>
      )}

      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-16 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"
            ></div>
          ))}
        </div>
      ) : traders.length === 0 ? (
        <p className="text-gray-500 dark:text-gray-400 text-center py-8">
          No traders added yet. Click &quot;Add Trader&quot; to get started.
        </p>
      ) : (
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {traders.map((trader) => (
            <div
              key={trader.address}
              className="flex items-center justify-between p-3 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-medium text-gray-900 dark:text-white truncate">
                    {trader.name || formatAddress(trader.address)}
                  </p>
                  <span
                    className={`px-2 py-0.5 text-xs rounded ${
                      trader.enabled
                        ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                        : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-400'
                    }`}
                  >
                    {trader.multiplier}x
                  </span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                  {trader.address}
                </p>
                {trader.stats && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {trader.stats.totalTrades} trades •{' '}
                    {formatPercentage(trader.stats.winRate)} win rate •{' '}
                    {formatCurrency(trader.stats.totalPnL)} P&L
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleToggle(trader.address, trader.enabled)}
                  className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded"
                  title={trader.enabled ? 'Disable' : 'Enable'}
                >
                  {trader.enabled ? (
                    <ToggleRight className="h-5 w-5 text-green-600" />
                  ) : (
                    <ToggleLeft className="h-5 w-5 text-gray-400" />
                  )}
                </button>
                <button
                  onClick={() => handleDelete(trader.address)}
                  className="p-1 hover:bg-red-100 dark:hover:bg-red-900/30 rounded"
                  title="Remove"
                >
                  <X className="h-4 w-4 text-red-600" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

