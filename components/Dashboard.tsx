'use client';

import { useEffect, useState } from 'react';
import StatsCards from './StatsCards';
import TraderList from './TraderList';
import PositionsTable from './PositionsTable';
import RecentTrades from './RecentTrades';
import BotControl from './BotControl';
import { Activity, TrendingUp, Users, DollarSign } from 'lucide-react';

export default function Dashboard() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/stats');
      const data = await res.json();
      setStats(data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Polymarket Copy Trading Dashboard
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Monitor and manage your automated copy trading bot
          </p>
        </div>

        {/* Bot Control */}
        <div className="mb-8">
          <BotControl onStatusChange={fetchStats} />
        </div>

        {/* Stats Cards */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 animate-pulse"
              >
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-4"></div>
                <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
              </div>
            ))}
          </div>
        ) : (
          <StatsCards stats={stats} />
        )}

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Traders List */}
          <div className="lg:col-span-1">
            <TraderList />
          </div>

          {/* Recent Trades */}
          <div className="lg:col-span-2">
            <RecentTrades />
          </div>
        </div>

        {/* Positions Table */}
        <div className="mb-8">
          <PositionsTable />
        </div>
      </div>
    </div>
  );
}

