import { NextRequest, NextResponse } from 'next/server';
import { getConfigCollection } from '@/lib/db';
import {
  getBotInstance,
  createBotInstance,
} from '@/lib/tradingBot';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action } = body;

    if (action !== 'start' && action !== 'stop') {
      return NextResponse.json(
        { error: 'Invalid action. Use "start" or "stop"' },
        { status: 400 }
      );
    }

    // Check environment variables
    const privateKey = process.env.POLYMARKET_PRIVATE_KEY;
    const funder = process.env.POLYMARKET_FUNDER;
    const apiKey = process.env.POLY_API_KEY;
    const apiSecret = process.env.POLY_API_SECRET;
    const apiPassphrase = process.env.POLY_API_PASSPHRASE;

    if (action === 'start') {
      if (!privateKey || !funder) {
        return NextResponse.json(
          { error: 'Missing POLYMARKET_PRIVATE_KEY or POLYMARKET_FUNDER in environment variables' },
          { status: 400 }
        );
      }

      // Get or create bot instance
      let bot = getBotInstance();
      if (!bot) {
        bot = createBotInstance(
          privateKey,
          funder,
          apiKey,
          apiSecret,
          apiPassphrase
        );
      }

      // Start bot (non-blocking)
      bot.start().catch((error) => {
        console.error('Error starting bot:', error);
      });

      // Update config
      const collection = await getConfigCollection();
      await collection.findOneAndUpdate(
        {},
        {
          $set: {
            isActive: true,
            updatedAt: new Date(),
          },
        },
        {
          upsert: true,
          returnDocument: 'after',
        }
      );

      return NextResponse.json({
        success: true,
        isActive: true,
        message: 'Bot started successfully',
      });
    } else {
      // Stop bot
      const bot = getBotInstance();
      if (bot) {
        await bot.stop();
      }

      // Update config
      const collection = await getConfigCollection();
      await collection.findOneAndUpdate(
        {},
        {
          $set: {
            isActive: false,
            updatedAt: new Date(),
          },
        },
        {
          upsert: true,
          returnDocument: 'after',
        }
      );

      return NextResponse.json({
        success: true,
        isActive: false,
        message: 'Bot stopped successfully',
      });
    }
  } catch (error) {
    console.error('Error controlling bot:', error);
    return NextResponse.json(
      { error: 'Failed to control bot', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

