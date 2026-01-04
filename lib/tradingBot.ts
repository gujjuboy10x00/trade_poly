/**
 * Purple Alpha Bot - Sniper Strategy
 * Converted from Python to TypeScript
 */
import WebSocket from 'ws';
import axios from 'axios';
import { PolymarketClient, OrderArgs } from './polymarketClient';
import { tradeLimiter, generalLimiter } from './rateLimiter';
import {
  getPositionsCollection,
  getTradesCollection,
  getConfigCollection,
  Position,
  Trade,
} from './db';

// Configuration Constants
const GAMMA_API = 'https://gamma-api.polymarket.com/events/slug';
const BINANCE_WS = 'wss://stream.binance.com:9443/ws/btcusdt@aggTrade';
const CLOB_API = 'https://clob.polymarket.com';

// Trading Parameters (will be loaded from config)
interface BotConfig {
  bankroll: number;
  riskPerTrade: number;
  maxOpenPositions: number;
  maxTotalExposurePct: number;
  minROITarget: number;
  certaintyWindow: number;
  minTimeLeft: number;
  minBTCGap: number;
  maxPairCost: number;
  dailyStopLoss: number;
  dailyProfitGoal: number;
  frontrunBuffer: number;
  dryRun: boolean;
}

const DEFAULT_CONFIG: BotConfig = {
  bankroll: 100.0,
  riskPerTrade: 2.0,
  maxOpenPositions: 10,
  maxTotalExposurePct: 0.2,
  minROITarget: 0.05,
  certaintyWindow: 240, // 4 minutes
  minTimeLeft: 15,
  minBTCGap: 10.0,
  maxPairCost: 0.85,
  dailyStopLoss: -20.0,
  dailyProfitGoal: 50.0,
  frontrunBuffer: 0.001,
  dryRun: true,
};

export class PurpleAlphaBot {
  private client: PolymarketClient;
  private config: BotConfig = DEFAULT_CONFIG;
  private binancePrice: number = 0;
  private activeMarket: {
    slug: string;
    start: number;
    expiry: number;
    tokens: { Up?: string; Down?: string };
  } = { slug: '', start: 0, expiry: 0, tokens: {} };
  private openPositions: Map<number, any> = new Map();
  private seenTrades: Set<string> = new Set();
  private totalTrades: number = 0;
  private marketDelta: number = 0;
  private orderBooks: Map<string, { asks: any[]; bids: any[] }> = new Map();
  private pendingSettlements: any[] = [];
  private settledPositions: any[] = [];
  private totalPnL: number = 0;
  private marketInventory: {
    Up: { qty: number; avgPrice: number };
    Down: { qty: number; avgPrice: number };
  } = { Up: { qty: 0, avgPrice: 0 }, Down: { qty: 0, avgPrice: 0 } };
  private minMaticThreshold: number = 0.5;
  private isRunning: boolean = false;
  private binanceWs?: WebSocket;
  private polymarketWs?: WebSocket;
  private intervals: NodeJS.Timeout[] = [];

  constructor(
    privateKey: string,
    funder: string,
    apiKey?: string,
    apiSecret?: string,
    apiPassphrase?: string
  ) {
    this.client = new PolymarketClient(
      privateKey,
      funder,
      apiKey,
      apiSecret,
      apiPassphrase
    );
  }

  /**
   * Load configuration from database
   */
  async loadConfig(): Promise<void> {
    try {
      const configCollection = await getConfigCollection();
      const dbConfig = await configCollection.findOne({});
      if (dbConfig) {
        this.config = {
          ...DEFAULT_CONFIG,
          bankroll: dbConfig.bankroll,
          riskPerTrade: dbConfig.riskPerTrade,
          maxOpenPositions: dbConfig.maxOpenPositions,
          maxTotalExposurePct: dbConfig.maxTotalExposurePct,
          dailyStopLoss: dbConfig.dailyStopLoss,
          dailyProfitGoal: dbConfig.dailyProfitGoal,
          dryRun: false, // Set to false when config is loaded
        };
      }
    } catch (error) {
      console.error('Error loading config:', error);
    }
  }

  /**
   * Generate current market slug for upcoming 15-minute expiration
   */
  generateCurrentMarketSlug(): string {
    const currentTime = Math.floor(Date.now() / 1000);
    const nextInterval = ((Math.floor(currentTime / 900) + 1) * 900);
    return `btc-updown-15m-${nextInterval}`;
  }

  /**
   * Fetch market data from Gamma API
   */
  async fetchMarketData(slug: string): Promise<boolean> {
    try {
      await generalLimiter.wait();
      const response = await axios.get(`${GAMMA_API}/${slug}`);
      if (response.status !== 200) return false;

      const event = response.data;
      const markets = event.markets || [];
      if (!markets.length) return false;

      const market = markets[0];
      const match = slug.match(/-(\d{10})$/);
      if (match) {
        this.activeMarket.expiry = parseInt(match[1]);
      }

      const tokenIds = JSON.parse(market.clobTokenIds || '[]');
      if (tokenIds.length >= 2) {
        this.activeMarket.tokens = { Up: tokenIds[0], Down: tokenIds[1] };
        this.activeMarket.slug = slug;
      }

      // Fetch historical start price from Binance
      const startTime = (this.activeMarket.expiry - 900) * 1000;
      const histResponse = await axios.get('https://api.binance.com/api/v3/klines', {
        params: {
          symbol: 'BTCUSDT',
          interval: '1m',
          startTime,
          limit: 1,
        },
      });

      if (histResponse.data && histResponse.data.length > 0) {
        this.activeMarket.start = parseFloat(histResponse.data[0][1]);
        if (this.binancePrice === 0) {
          console.log('⚠️ Waiting for Binance price before syncing delta...');
          return false;
        }
        this.marketDelta = this.binancePrice - this.activeMarket.start;
        console.log(`✅ Market Loaded: ${slug}`);
        console.log(`   Start: $${this.activeMarket.start.toFixed(2)}`);
        console.log(`   Sync Delta: $${this.marketDelta.toFixed(2)}`);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error fetching market:', error);
      return false;
    }
  }

  /**
   * Calculate fair value from BTC movement
   */
  calculateFairValue(btcMove: number): number {
    if (btcMove > 15) return 0.98;
    if (btcMove < -15) return 0.02;
    return Math.max(0.01, Math.min(0.99, 0.5 + btcMove / 40));
  }

  /**
   * Get sweep ROI for a token
   */
  async getSweepROI(tokenId: string, fairValue: number): Promise<[number, number]> {
    try {
      let book = this.orderBooks.get(tokenId);
      if (!book || !book.asks || book.asks.length === 0) {
        const orderBook = await this.client.getOrderBook(tokenId);
        book = {
          asks: orderBook.asks || [],
          bids: orderBook.bids || [],
        };
        this.orderBooks.set(tokenId, book);
      }

      const asks = book.asks || [];
      if (!asks.length) return [0, 1.0];

      let shares = 0;
      let cost = 0;
      for (const level of asks) {
        const p = parseFloat(level.price);
        const q = parseFloat(level.size);
        const take = Math.min(q, (this.config.riskPerTrade - cost) / p);
        shares += take;
        cost += take * p;
        if (cost >= this.config.riskPerTrade) break;
      }

      const avgPrice = shares > 0 ? cost / shares : 1.0;
      const roi = avgPrice < fairValue ? (fairValue - avgPrice) / avgPrice : 0;
      return [roi, avgPrice];
    } catch (error) {
      console.error('Error getting sweep ROI:', error);
      return [0, 1.0];
    }
  }

  /**
   * Check wallet health (MATIC and USDC)
   */
  async checkWalletHealth(): Promise<boolean> {
    try {
      await generalLimiter.wait();
      const maticBal = parseFloat(await this.client.getNativeBalance());
      const balances = await this.client.getBalances();
      const usdcBal = balances.usdc || 0;

      if (maticBal < this.minMaticThreshold || usdcBal < this.config.riskPerTrade) {
        console.log(
          `🛑 WALLET DEPLETED: ${maticBal.toFixed(2)} MATIC | $${usdcBal.toFixed(2)} USDC`
        );
        return false;
      }
      return true;
    } catch (error) {
      return true; // Fallback to avoid stopping bot on API lag
    }
  }

  /**
   * Execute asymmetric strike
   */
  async executeAsymmetricStrike(
    side: 'Up' | 'Down',
    tokenId: string,
    price: number,
    timeLeft: number,
    fairValue: number,
    roi: number,
    isPairLock: boolean = false,
    risk?: number,
    targetShares?: number
  ): Promise<void> {
    const maxSlippagePrice = Math.round((price + 0.005) * 1000) / 1000;
    const frontrunPrice = Math.min(
      price + this.config.frontrunBuffer,
      maxSlippagePrice,
      0.99
    );

    let shares: number;
    let riskToUse: number;

    if (targetShares) {
      shares = targetShares;
      riskToUse = shares * frontrunPrice;
    } else {
      riskToUse = risk || this.config.riskPerTrade;
      shares = Math.round((riskToUse / frontrunPrice) * 10000) / 10000;
    }

    const tradeId = `${tokenId}:${timeLeft}`;
    if (this.seenTrades.has(tradeId)) return;
    this.seenTrades.add(tradeId);

    console.log(`\n${'='.repeat(80)}`);
    console.log(`${isPairLock ? '💎 PAIR-LOCK' : '🎯 PURPLE ALPHA STRIKE'}!`);
    console.log(`${'='.repeat(80)}`);
    console.log(`  Side: ${side}`);
    console.log(`  Fair Value: ${fairValue.toFixed(3)}`);
    console.log(`  Avg Entry: $${price.toFixed(3)}`);
    console.log(`  Frontrun Price: $${frontrunPrice.toFixed(3)}`);
    console.log(`  ROI: ${(roi * 100).toFixed(1)}%`);
    console.log(`  Shares: ${shares}`);
    console.log(`  Risk: $${riskToUse.toFixed(2)}`);

    if (this.config.dryRun) {
      console.log(`  [DRY RUN - NO REAL ORDER PLACED]`);
      await this.savePositionToDB(side, tokenId, frontrunPrice, shares, riskToUse, fairValue, roi, isPairLock);
      return;
    }

    try {
      await tradeLimiter.wait();
      const order = await this.client.createOrder({
        price: frontrunPrice,
        size: shares,
        side: 'BUY',
        token_id: tokenId,
      });
      const resp = await this.client.postOrder(order, 'GTC');

      if (resp.success) {
        console.log(`  ✅ Order Placed: ${resp.orderID}`);
        await this.savePositionToDB(side, tokenId, frontrunPrice, shares, riskToUse, fairValue, roi, isPairLock);
        
        // Auto-cancel stale orders after 2 seconds
        setTimeout(async () => {
          try {
            const orders = await this.client.getOrders();
            const stillOpen = orders.some(
              (o: any) => o.orderID === resp.orderID || o.id === resp.orderID
            );
            if (stillOpen) {
              console.log(`  ⚠️  Order ${resp.orderID} stale - Cancelling.`);
              await this.client.cancel(resp.orderID);
            }
          } catch (error) {
            // Silently handle - order may have filled
          }
        }, 2000);
      }
    } catch (error) {
      console.error(`  ❌ Order failed:`, error);
    }
  }

  /**
   * Save position to MongoDB
   */
  private async savePositionToDB(
    side: 'Up' | 'Down',
    tokenId: string,
    price: number,
    shares: number,
    risk: number,
    fairValue: number,
    roi: number,
    isPairLock: boolean
  ): Promise<void> {
    try {
      const positionsCollection = await getPositionsCollection();
      const position: Position = {
        traderAddress: 'BOT', // Bot-generated trade
        marketSlug: this.activeMarket.slug,
        tokenId,
        side,
        entryPrice: price,
        shares,
        risk,
        status: 'open',
        type: isPairLock ? 'PAIR-LOCK' : 'SNIPE',
        createdAt: new Date(),
      };
      await positionsCollection.insertOne(position);

      // Update market inventory
      const currentQty = this.marketInventory[side].qty;
      const currentAvg = this.marketInventory[side].avgPrice;
      const newQty = currentQty + shares;
      const newAvg =
        newQty > 0
          ? (currentAvg * currentQty + price * shares) / newQty
          : price;
      this.marketInventory[side] = { qty: newQty, avgPrice: newAvg };

      this.totalTrades++;
      this.openPositions.set(Date.now(), position);
      this.pendingSettlements.push(position);
    } catch (error) {
      console.error('Error saving position to DB:', error);
    }
  }

  /**
   * Check trading opportunity
   */
  async checkTradingOpportunity(): Promise<void> {
    if (!this.binancePrice || this.marketDelta === 0) return;
    if (!this.activeMarket.start) return;
    if (!(await this.checkWalletHealth())) return;
    if (this.openPositions.size >= this.config.maxOpenPositions) return;

    // Circuit breaker
    if (
      this.totalPnL <= this.config.dailyStopLoss ||
      this.totalPnL >= this.config.dailyProfitGoal
    ) {
      console.log(`🚫 CIRCUIT BREAKER TRIGGERED. PnL: $${this.totalPnL.toFixed(2)}`);
      return;
    }

    const timeLeft = this.activeMarket.expiry - Math.floor(Date.now() / 1000);
    if (timeLeft > this.config.certaintyWindow || timeLeft < this.config.minTimeLeft) {
      return;
    }

    const btcMove =
      this.binancePrice - this.activeMarket.start - this.marketDelta;
    const currentROITarget =
      timeLeft < 60 ? 0.01 : this.config.minROITarget;
    const dynamicBTCGap =
      timeLeft > 120
        ? this.config.minBTCGap
        : timeLeft > 60
        ? 5.0
        : 2.0;

    const fvUp = this.calculateFairValue(btcMove);
    const fvDown = 1.0 - fvUp;

    for (const [side, fv] of [
      ['Up', fvUp],
      ['Down', fvDown],
    ] as Array<['Up' | 'Down', number]>) {
      const tokenId = this.activeMarket.tokens[side];
      if (!tokenId) continue;

      const otherSide = side === 'Up' ? 'Down' : 'Up';
      const [roi, currentPrice] = await this.getSweepROI(tokenId, fv);

      // Pair-lock check
      if (this.marketInventory[otherSide].qty > 0) {
        const costOfHeldSide = this.marketInventory[otherSide].avgPrice;
        const totalPairCost = currentPrice + costOfHeldSide;
        if (totalPairCost < 0.95) {
          const sharesToBuy = this.marketInventory[otherSide].qty;
          const currentExposure = Array.from(this.openPositions.values()).reduce(
            (sum, p) => sum + p.risk,
            0
          );
          if (
            currentExposure + sharesToBuy * currentPrice <=
            this.config.bankroll * this.config.maxTotalExposurePct
          ) {
            await this.executeAsymmetricStrike(
              side,
              tokenId,
              currentPrice,
              timeLeft,
              fv,
              roi,
              true,
              undefined,
              sharesToBuy
            );
            continue;
          }
        }
      }

      // Sniper strike
      if (roi >= currentROITarget && fv > 0.85 && Math.abs(btcMove) > dynamicBTCGap) {
        let dynamicRisk = this.config.riskPerTrade;
        if (roi > 0.3) {
          dynamicRisk = this.config.riskPerTrade * 3;
        } else if (roi > 0.15) {
          dynamicRisk = this.config.riskPerTrade * 2;
        }

        const currentExposure = Array.from(this.openPositions.values()).reduce(
          (sum, p) => sum + p.risk,
          0
        );
        if (
          currentExposure + dynamicRisk <=
          this.config.bankroll * this.config.maxTotalExposurePct
        ) {
          await this.executeAsymmetricStrike(
            side,
            tokenId,
            currentPrice,
            timeLeft,
            fv,
            roi,
            false,
            dynamicRisk
          );
        }
      }
    }
  }

  /**
   * Market sync loop
   */
  private marketSyncLoop(): void {
    const loop = async () => {
      while (this.isRunning) {
        const slug = this.generateCurrentMarketSlug();
        if (slug !== this.activeMarket.slug) {
          if (await this.fetchMarketData(slug)) {
            this.marketInventory = {
              Up: { qty: 0, avgPrice: 0 },
              Down: { qty: 0, avgPrice: 0 },
            };
            console.log(`🔄 SWITCHED TO: ${slug}`);
          }
        }
        await new Promise((resolve) => setTimeout(resolve, 60000)); // Every 60 seconds
      }
    };
    loop().catch((error) => console.error('Market sync loop error:', error));
  }

  /**
   * Binance WebSocket stream
   */
  private binanceStream(): void {
    const connect = async () => {
      while (this.isRunning) {
        try {
          const ws = new WebSocket(BINANCE_WS);
          this.binanceWs = ws;
          
          ws.on('message', (data: WebSocket.Data) => {
            try {
              const msg = JSON.parse(data.toString());
              this.binancePrice = parseFloat(msg.p);
              this.checkTradingOpportunity().catch((error) =>
                console.error('Error checking trading opportunity:', error)
              );
            } catch (error) {
              console.error('Error parsing Binance message:', error);
            }
          });
          
          ws.on('error', (error) => {
            console.error('Binance WS error:', error);
          });
          
          ws.on('close', () => {
            console.log('Binance WS closed, reconnecting...');
            if (this.isRunning) {
              setTimeout(connect, 5000);
            }
          });

          await new Promise<void>((resolve, reject) => {
            ws.on('open', () => {
              console.log('✅ Connected to Binance WebSocket');
              resolve();
            });
            ws.on('error', reject);
          });

          // Wait for connection to close before reconnecting
          await new Promise<void>((resolve) => {
            ws.on('close', resolve);
          });
          
          if (this.isRunning) {
            await new Promise((resolve) => setTimeout(resolve, 5000));
          }
        } catch (error) {
          console.error('Binance stream error:', error);
          if (this.isRunning) {
            await new Promise((resolve) => setTimeout(resolve, 5000));
          }
        }
      }
    };
    connect();
  }

  /**
   * Polymarket order book WebSocket stream
   */
  private polymarketBookStream(): void {
    const connect = async () => {
      while (this.isRunning) {
        try {
          const ws = new WebSocket('wss://ws-subscriptions-clob.polymarket.com/ws/market');
          this.polymarketWs = ws;
          const tokenIds = Object.values(this.activeMarket.tokens).filter(Boolean) as string[];

          ws.on('open', () => {
            if (tokenIds.length > 0) {
              ws.send(
                JSON.stringify({
                  type: 'market',
                  assets_ids: tokenIds,
                  operation: 'subscribe',
                })
              );
              console.log(`📡 Real-Time WebSocket: Subscribed to ${this.activeMarket.slug}`);
            }
          });

          ws.on('message', (data: WebSocket.Data) => {
            try {
              const events = JSON.parse(data.toString());
              const eventList = Array.isArray(events) ? events : [events];
              for (const event of eventList) {
                if (event.event_type === 'book') {
                  this.orderBooks.set(event.asset_id, {
                    asks: event.asks || [],
                    bids: event.bids || [],
                  });
                }
              }
            } catch (error) {
              console.error('Error parsing Polymarket WS message:', error);
            }
          });

          ws.on('error', (error) => {
            console.error('Polymarket WS error:', error);
          });

          ws.on('close', () => {
            console.log('Polymarket WS closed, reconnecting...');
            if (this.isRunning) {
              setTimeout(connect, 5000);
            }
          });

          await new Promise<void>((resolve, reject) => {
            ws.on('open', resolve);
            ws.on('error', reject);
          });

          // Wait for connection to close before reconnecting
          await new Promise<void>((resolve) => {
            ws.on('close', resolve);
          });
          
          if (this.isRunning) {
            await new Promise((resolve) => setTimeout(resolve, 5000));
          }
        } catch (error) {
          console.error('Polymarket stream error:', error);
          if (this.isRunning) {
            await new Promise((resolve) => setTimeout(resolve, 5000));
          }
        }
      }
    };
    connect();
  }

  /**
   * Settlement watcher
   */
  private settlementWatcher(): void {
    const watch = async () => {
      while (this.isRunning) {
        for (const trade of [...this.pendingSettlements]) {
          try {
            const match = trade.marketSlug.match(/-(\d{10})$/);
            if (!match) continue;

            const expiry = parseInt(match[1]);
            if (Date.now() / 1000 > expiry + 60) {
              await generalLimiter.wait();
              const response = await axios.get(`${GAMMA_API}/${trade.marketSlug}`);
              const market = response.data.markets[0];

              if (market.resolved) {
                const outcomes = market.outcomes || [];
                const tokenIds = JSON.parse(market.clobTokenIds || '[]');
                let winnerToken: string | undefined;

                for (let i = 0; i < outcomes.length; i++) {
                  if (outcomes[i].winner) {
                    winnerToken = tokenIds[i];
                    break;
                  }
                }

                const isWin = winnerToken === trade.tokenId;
                const payout = isWin ? trade.shares : 0;
                const netPayout = isWin ? payout * 0.98 : 0; // 2% fee
                const pnl = netPayout - trade.entryPrice * trade.shares;
                const finalROI =
                  trade.entryPrice * trade.shares > 0
                    ? (pnl / (trade.entryPrice * trade.shares)) * 100
                    : 0;

                // Save to trades collection
                const tradesCollection = await getTradesCollection();
                const tradeRecord: Trade = {
                  traderAddress: 'BOT',
                  marketSlug: trade.marketSlug,
                  tokenId: trade.tokenId,
                  side: trade.side,
                  entryPrice: trade.entryPrice,
                  shares: trade.shares,
                  pnl,
                  roi: finalROI,
                  result: isWin ? 'WIN' : 'LOSS',
                  type: trade.type,
                  timestamp: new Date(),
                };
                await tradesCollection.insertOne(tradeRecord);

                // Update position status
                const positionsCollection = await getPositionsCollection();
                await positionsCollection.updateOne(
                  { _id: trade._id },
                  {
                    $set: {
                      status: 'settled',
                      pnl,
                      roi: finalROI,
                      closedAt: new Date(),
                    },
                  }
                );

                this.totalPnL += pnl;
                this.pendingSettlements = this.pendingSettlements.filter(
                  (t) => t._id !== trade._id
                );
                const positionEntry = Array.from(this.openPositions.entries()).find(
                  ([_, v]) => v.tokenId === trade.tokenId
                );
                if (positionEntry) {
                  this.openPositions.delete(positionEntry[0]);
                }

                console.log(
                  `💰 SETTLEMENT: ${trade.marketSlug} | ${trade.side} | PnL: ${pnl >= 0 ? '+' : ''}$${pnl.toFixed(2)} (${finalROI >= 0 ? '+' : ''}${finalROI.toFixed(1)}%)`
                );
              }
            }
          } catch (error) {
            // Silently continue
          }
        }
        await new Promise((resolve) => setTimeout(resolve, 60000)); // Check every minute
      }
    };
    watch().catch((error) => console.error('Settlement watcher error:', error));
  }

  /**
   * Start the bot
   */
  async start(): Promise<void> {
    if (this.isRunning) {
      console.log('Bot is already running');
      return;
    }

    await this.loadConfig();
    this.isRunning = true;
    console.log('🤖 Bot starting...');

    // Start all async loops
    this.marketSyncLoop();
    this.binanceStream();
    this.polymarketBookStream();
    this.settlementWatcher();
  }

  /**
   * Stop the bot
   */
  async stop(): Promise<void> {
    this.isRunning = false;
    if (this.binanceWs) this.binanceWs.close();
    if (this.polymarketWs) this.polymarketWs.close();
    this.intervals.forEach((interval) => clearInterval(interval));
    this.intervals = [];
    console.log('🛑 Bot stopped');
  }

  /**
   * Get bot status
   */
  getStatus(): {
    isRunning: boolean;
    totalTrades: number;
    totalPnL: number;
    openPositions: number;
    pendingSettlements: number;
  } {
    return {
      isRunning: this.isRunning,
      totalTrades: this.totalTrades,
      totalPnL: this.totalPnL,
      openPositions: this.openPositions.size,
      pendingSettlements: this.pendingSettlements.length,
    };
  }
}

// Singleton instance
let botInstance: PurpleAlphaBot | null = null;

export function getBotInstance(): PurpleAlphaBot | null {
  return botInstance;
}

export function createBotInstance(
  privateKey: string,
  funder: string,
  apiKey?: string,
  apiSecret?: string,
  apiPassphrase?: string
): PurpleAlphaBot {
  botInstance = new PurpleAlphaBot(privateKey, funder, apiKey, apiSecret, apiPassphrase);
  return botInstance;
}

