import { NextResponse } from 'next/server';
import { getTradesCollection, getPositionsCollection, getTradersCollection } from '@/lib/db';

export async function GET() {
  try {
    const tradesCollection = await getTradesCollection();
    const positionsCollection = await getPositionsCollection();
    const tradersCollection = await getTradersCollection();

    // Get all trades
    const allTrades = await tradesCollection.find({}).toArray();
    const totalTrades = allTrades.length;
    const wins = allTrades.filter((t: any) => t.result === 'WIN').length;
    const winRate = totalTrades > 0 ? (wins / totalTrades) * 100 : 0;
    
    const totalPnL = allTrades.reduce((sum: number, t: any) => sum + t.pnl, 0);
    const avgROI = totalTrades > 0 
      ? allTrades.reduce((sum: number, t: any) => sum + t.roi, 0) / totalTrades 
      : 0;

    // Get open positions
    const openPositions = await positionsCollection.countDocuments({ status: 'open' });
    const totalExposure = (await positionsCollection
      .find({ status: 'open' })
      .toArray())
      .reduce((sum: number, p: any) => sum + p.risk, 0);

    // Get active traders
    const activeTraders = await tradersCollection.countDocuments({ enabled: true });
    const totalTraders = await tradersCollection.countDocuments({});

    // Recent performance (last 24 hours)
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentTrades = allTrades.filter((t: any) => new Date(t.timestamp) > oneDayAgo);
    const recentPnL = recentTrades.reduce((sum: number, t: any) => sum + t.pnl, 0);

    return NextResponse.json({
      totalTrades,
      wins,
      winRate: parseFloat(winRate.toFixed(2)),
      totalTrades,
      totalPnL: parseFloat(totalPnL.toFixed(2)),
      avgROI: parseFloat(avgROI.toFixed(2)),
      openPositions,
      totalExposure: parseFloat(totalExposure.toFixed(2)),
      activeTraders,
      totalTraders,
      recentPnL: parseFloat(recentPnL.toFixed(2)),
      recentTradesCount: recentTrades.length,
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    return NextResponse.json(
      { error: 'Failed to fetch stats' },
      { status: 500 }
    );
  }
}

