import { NextResponse } from 'next/server';
import { getBotInstance } from '@/lib/tradingBot';
import { getConfigCollection } from '@/lib/db';

export async function GET() {
  try {
    const bot = getBotInstance();
    const configCollection = await getConfigCollection();
    const config = await configCollection.findOne({});

    if (!bot) {
      return NextResponse.json({
        isRunning: false,
        isActive: config?.isActive || false,
        message: 'Bot instance not initialized',
      });
    }

    const status = bot.getStatus();
    return NextResponse.json({
      ...status,
      isActive: config?.isActive || false,
    });
  } catch (error) {
    console.error('Error fetching bot status:', error);
    return NextResponse.json(
      { error: 'Failed to fetch bot status' },
      { status: 500 }
    );
  }
}

