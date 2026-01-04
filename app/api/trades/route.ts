import { NextRequest, NextResponse } from 'next/server';
import { getTradesCollection } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '50');
    const traderAddress = searchParams.get('trader');

    const collection = await getTradesCollection();
    const query: any = {};
    
    if (traderAddress) {
      query.traderAddress = traderAddress;
    }

    const trades = await collection
      .find(query)
      .sort({ timestamp: -1 })
      .limit(limit)
      .toArray();

    return NextResponse.json(trades);
  } catch (error) {
    console.error('Error fetching trades:', error);
    return NextResponse.json(
      { error: 'Failed to fetch trades' },
      { status: 500 }
    );
  }
}

