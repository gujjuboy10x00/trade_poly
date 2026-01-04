import { NextRequest, NextResponse } from 'next/server';
import { getPositionsCollection } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const traderAddress = searchParams.get('trader');

    const collection = await getPositionsCollection();
    const query: any = {};
    
    if (status) {
      query.status = status;
    }
    
    if (traderAddress) {
      query.traderAddress = traderAddress;
    }

    const positions = await collection
      .find(query)
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray();

    return NextResponse.json(positions);
  } catch (error) {
    console.error('Error fetching positions:', error);
    return NextResponse.json(
      { error: 'Failed to fetch positions' },
      { status: 500 }
    );
  }
}

