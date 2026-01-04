import { NextRequest, NextResponse } from 'next/server';
import { getConfigCollection } from '@/lib/db';
import { configSchema } from '@/lib/validations';

export async function GET() {
  try {
    const collection = await getConfigCollection();
    const config = await collection.findOne({});
    
    if (!config) {
      // Return default config if none exists
      return NextResponse.json({
        bankroll: parseFloat(process.env.DEFAULT_BANKROLL || '100'),
        riskPerTrade: parseFloat(process.env.DEFAULT_RISK_PER_TRADE || '2'),
        tradeMultiplier: parseFloat(process.env.DEFAULT_TRADE_MULTIPLIER || '1'),
        maxOpenPositions: parseInt(process.env.DEFAULT_MAX_OPEN_POSITIONS || '10'),
        maxTotalExposurePct: parseFloat(process.env.DEFAULT_MAX_TOTAL_EXPOSURE_PCT || '0.2'),
        dailyStopLoss: -20,
        dailyProfitGoal: 50,
        isActive: false,
      });
    }

    return NextResponse.json(config);
  } catch (error) {
    console.error('Error fetching config:', error);
    return NextResponse.json(
      { error: 'Failed to fetch config' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = configSchema.parse(body);

    const collection = await getConfigCollection();
    
    // Update or create config
    const result = await collection.findOneAndUpdate(
      {},
      {
        $set: {
          ...validated,
          updatedAt: new Date(),
        },
      },
      {
        upsert: true,
        returnDocument: 'after',
      }
    );

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof Error && error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Invalid input', details: error },
        { status: 400 }
      );
    }
    console.error('Error updating config:', error);
    return NextResponse.json(
      { error: 'Failed to update config' },
      { status: 500 }
    );
  }
}

