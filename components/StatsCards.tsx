'use client';

import { TrendingUp, TrendingDown, Activity, DollarSign, Target, Users } from 'lucide-react';
import { formatCurrency, formatPercentage } from '@/lib/utils';

interface StatsCardsProps {
  stats: {
    totalTrades?: number;
    wins?: number;
    winRate?: number;
    totalPnL?: number;
    avgROI?: number;
    openPositions?: number;
    totalExposure?: number;
    activeTraders?: number;
    totalTraders?: number;
    recentPnL?: number;
  } | null;
}

export default function StatsCards({ stats }: StatsCardsProps) {
  if (!stats) return null;

  const cards = [
    {
      title: 'Total P&L',
      value: formatCurrency(stats.totalPnL || 0),
      change: stats.recentPnL || 0,
      icon: DollarSign,
      color: stats.totalPnL && stats.totalPnL >= 0 ? 'text-green-600' : 'text-red-600',
      bgColor: stats.totalPnL && stats.totalPnL >= 0 ? 'bg-green-50 dark:bg-green-900/20' : 'bg-red-50 dark:bg-red-900/20',
    },
    {
      title: 'Win Rate',
      value: `${stats.winRate?.toFixed(1) || 0}%`,
      subtitle: `${stats.wins || 0} / ${stats.totalTrades || 0} trades`,
      icon: Target,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50 dark:bg-blue-900/20',
    },
    {
      title: 'Open Positions',
      value: stats.openPositions || 0,
      subtitle: formatCurrency(stats.totalExposure || 0) + ' exposure',
      icon: Activity,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50 dark:bg-purple-900/20',
    },
    {
      title: 'Active Traders',
      value: stats.activeTraders || 0,
      subtitle: `${stats.totalTraders || 0} total`,
      icon: Users,
      color: 'text-indigo-600',
      bgColor: 'bg-indigo-50 dark:bg-indigo-900/20',
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {cards.map((card, index) => {
        const Icon = card.icon;
        return (
          <div
            key={index}
            className={`${card.bgColor} rounded-lg shadow-sm p-6 border border-gray-200 dark:border-gray-700`}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
                {card.title}
              </h3>
              <Icon className={`h-5 w-5 ${card.color}`} />
            </div>
            <div className="flex items-baseline">
              <p className={`text-2xl font-bold ${card.color} dark:text-white`}>
                {card.value}
              </p>
              {card.change !== undefined && card.change !== 0 && (
                <span
                  className={`ml-2 text-sm flex items-center ${
                    card.change >= 0 ? 'text-green-600' : 'text-red-600'
                  }`}
                >
                  {card.change >= 0 ? (
                    <TrendingUp className="h-4 w-4 mr-1" />
                  ) : (
                    <TrendingDown className="h-4 w-4 mr-1" />
                  )}
                  {formatCurrency(Math.abs(card.change))}
                </span>
              )}
            </div>
            {card.subtitle && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {card.subtitle}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

