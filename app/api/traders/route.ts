import { NextRequest, NextResponse } from 'next/server';
import { getTradersCollection } from '@/lib/db';
import { traderSchema } from '@/lib/validations';

export async function GET() {
  try {
    const collection = await getTradersCollection();
    const traders = await collection.find({}).sort({ createdAt: -1 }).toArray();
    return NextResponse.json(traders);
  } catch (error) {
    console.error('Error fetching traders:', error);
    return NextResponse.json(
      { error: 'Failed to fetch traders' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = traderSchema.parse(body);

    const collection = await getTradersCollection();
    
    // Check if trader already exists
    const existing = await collection.findOne({ address: validated.address });
    if (existing) {
      return NextResponse.json(
        { error: 'Trader already exists' },
        { status: 400 }
      );
    }

    const trader = {
      ...validated,
      createdAt: new Date(),
      updatedAt: new Date(),
      stats: {
        totalTrades: 0,
        winRate: 0,
        totalPnL: 0,
      },
    };

    const result = await collection.insertOne(trader);
    return NextResponse.json({ _id: result.insertedId, ...trader }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Invalid input', details: error },
        { status: 400 }
      );
    }
    console.error('Error creating trader:', error);
    return NextResponse.json(
      { error: 'Failed to create trader' },
      { status: 500 }
    );
  }
}

