import { NextRequest, NextResponse } from 'next/server';
import { getTradersCollection } from '@/lib/db';
import { traderSchema } from '@/lib/validations';

export async function PUT(
  request: NextRequest,
  { params }: { params: { address: string } }
) {
  try {
    const body = await request.json();
    const validated = traderSchema.partial().parse(body);

    const collection = await getTradersCollection();
    const result = await collection.findOneAndUpdate(
      { address: params.address },
      {
        $set: {
          ...validated,
          updatedAt: new Date(),
        },
      },
      { returnDocument: 'after' }
    );

    if (!result) {
      return NextResponse.json(
        { error: 'Trader not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error('Error updating trader:', error);
    return NextResponse.json(
      { error: 'Failed to update trader' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { address: string } }
) {
  try {
    const collection = await getTradersCollection();
    const result = await collection.deleteOne({ address: params.address });

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { error: 'Trader not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting trader:', error);
    return NextResponse.json(
      { error: 'Failed to delete trader' },
      { status: 500 }
    );
  }
}

